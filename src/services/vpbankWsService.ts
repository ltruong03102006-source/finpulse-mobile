import wsConnectedRaw from '@/data/mocks/scenarios/websocket-connected.json';
import wsQuoteEventRaw from '@/data/mocks/scenarios/websocket-quote-event.json';
import wsResyncRaw from '@/data/mocks/scenarios/websocket-resync-required.json';
import { useLiveQuoteStore } from '@/store/useLiveQuoteStore';
import { useScenarioStore } from '@/store/useScenarioStore';
import type {
  LiveQuote,
  MockWsMessage,
  VpbankAuthRequest,
  VpbankAuthResponse,
  VpbankStockInfoPayload,
  VpbankSubRequest,
} from '@/types';
import { extractTicker } from '@/utils/formatters';
import { sanitizePayload } from '@/utils/sanitizeBrand';
import { marketApi } from './mockApi';
import type { IVpbankWsService } from './types';

const DEFAULT_VPBANKS_WS_URL =
  'ws://neoapi.vpbanks.com.vn/stock-stream/broker';
const HEARTBEAT_INTERVAL_MS = 25_000;
const MOCK_TICK_INTERVAL_MS = 2_500;
const MAX_BACKOFF_MS = 30_000;

/**
 * VPBankS NEO OpenAPI WebSocket Adapter (docs/VPBANKS_WS_DOCS.md).
 * Manages JWT auth handshake, dynamic `stockInfo` subscriptions,
 * heartbeat, exponential backoff reconnect, and graceful OFFLINE/MOCK fallback.
 */
class VpbankWsService implements IVpbankWsService {
  private socket: WebSocket | null = null;
  private isAuthenticated = false;
  private intentionalClose = false;
  private reconnectAttempts = 0;

  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private heartbeatTimer: ReturnType<typeof setInterval> | null = null;
  private mockTimer: ReturnType<typeof setInterval> | null = null;

  private activeSymbols = new Set<string>();
  private subscribedTickers = new Set<string>();
  private tickerToSymbol = new Map<string, string>();

  private getWsUrl(): string {
    return (
      process.env.EXPO_PUBLIC_VPBANKS_WS_URL?.trim() || DEFAULT_VPBANKS_WS_URL
    );
  }

  private getJwtToken(): string {
    return process.env.EXPO_PUBLIC_VPBANKS_JWT_TOKEN?.trim() || '';
  }

  private getStreamMode(): 'auto' | 'mock' | 'offline' {
    const scenarioState = useScenarioStore.getState();
    if (
      scenarioState.mockLiveTickerEnabled ||
      scenarioState.scenario === 'ws_resync'
    ) {
      return 'mock';
    }
    const envMode = process.env.EXPO_PUBLIC_STREAM_MODE?.trim().toLowerCase();
    if (envMode === 'mock' || envMode === 'offline') {
      return envMode;
    }
    return 'auto';
  }

  public connect(): void {
    const mode = this.getStreamMode();
    const store = useLiveQuoteStore.getState();

    this.clearTimers();

    if (mode === 'offline') {
      store.setStreamState('OFFLINE', null);
      return;
    }

    if (mode === 'mock') {
      this.startMockStream();
      return;
    }

    const token = this.getJwtToken();
    if (!token) {
      // No JWT token/key configured in .env -> gracefully fall back to MOCK stream
      this.startMockStream('Chưa cấu hình JWT token trong .env — đang chạy MOCK');
      return;
    }

    if (
      this.socket &&
      (this.socket.readyState === WebSocket.OPEN ||
        this.socket.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }

    this.intentionalClose = false;
    this.isAuthenticated = false;
    store.setStreamState(
      this.reconnectAttempts > 0 ? 'RECONNECTING' : 'CONNECTING',
      null
    );

    try {
      const ws = new WebSocket(this.getWsUrl());
      this.socket = ws;

      ws.onopen = () => {
        // Step 1 (Section 6.1): Send JWT auth payload
        const authMsg: VpbankAuthRequest = {
          action: 'auth',
          data: token,
        };
        ws.send(JSON.stringify(authMsg));
      };

      ws.onmessage = (event) => {
        this.handleRawMessage(String(event.data));
      };

      ws.onerror = () => {
        useLiveQuoteStore
          .getState()
          .setStreamState('ERROR', 'Lỗi kết nối VPBankS WebSocket');
      };

      ws.onclose = () => {
        this.socket = null;
        this.isAuthenticated = false;
        this.subscribedTickers.clear();
        this.stopHeartbeat();

        if (this.intentionalClose) {
          useLiveQuoteStore.getState().setStreamState('OFFLINE', null);
          return;
        }
        this.scheduleReconnect();
      };
    } catch {
      this.scheduleReconnect();
    }
  }

  public disconnect(): void {
    this.intentionalClose = true;
    this.clearTimers();
    this.subscribedTickers.clear();

    if (this.socket) {
      try {
        this.socket.close();
      } catch {
        // Ignore close errors during teardown
      }
      this.socket = null;
    }

    this.isAuthenticated = false;
    useLiveQuoteStore.getState().setStreamState('OFFLINE', null);
  }

  public subscribe(symbols: string[]): void {
    for (const sym of symbols) {
      this.activeSymbols.add(sym);
      this.tickerToSymbol.set(extractTicker(sym), sym);
    }
    this.flushSubscriptions();
  }

  public unsubscribe(symbols: string[]): void {
    const tickersToUnsub: string[] = [];
    for (const sym of symbols) {
      this.activeSymbols.delete(sym);
      const ticker = extractTicker(sym);
      if (this.subscribedTickers.has(ticker)) {
        tickersToUnsub.push(ticker);
        this.subscribedTickers.delete(ticker);
      }
    }
    useLiveQuoteStore
      .getState()
      .setSubscribedSymbols(Array.from(this.activeSymbols));

    if (
      tickersToUnsub.length > 0 &&
      this.socket?.readyState === WebSocket.OPEN &&
      this.isAuthenticated
    ) {
      const msg: VpbankSubRequest = {
        type: 'unsub',
        channel: 'stockInfo',
        listId: tickersToUnsub,
      };
      this.socket.send(JSON.stringify(msg));
    }
  }

  /**
   * Synchronizes active subscriptions with the exact list of symbols currently visible on screen.
   */
  public syncSubscriptions(visibleSymbols: string[]): void {
    const nextSet = new Set(visibleSymbols);
    const toRemove = Array.from(this.activeSymbols).filter(
      (sym) => !nextSet.has(sym)
    );
    const toAdd = visibleSymbols.filter((sym) => !this.activeSymbols.has(sym));

    if (toRemove.length > 0) {
      this.unsubscribe(toRemove);
    }
    if (toAdd.length > 0) {
      this.subscribe(toAdd);
    } else {
      useLiveQuoteStore
        .getState()
        .setSubscribedSymbols(Array.from(this.activeSymbols));
    }
  }

  /**
   * Simulates the `resync_required` recovery flow defined in scenarios/websocket-resync-required.json.
   */
  public async triggerMockResync(): Promise<void> {
    const store = useLiveQuoteStore.getState();
    const resyncMsg = sanitizePayload(wsResyncRaw as MockWsMessage, {
      stripMeta: true,
    });
    if (resyncMsg.type === 'resync_required') {
      store.setStreamState('RECONNECTING', 'Đang đồng bộ snapshot REST...');
      const targets =
        this.activeSymbols.size > 0
          ? Array.from(this.activeSymbols)
          : ['HOSE:VNM', 'HOSE:FPT'];
      try {
        const snapshot = await marketApi.getQuotes(targets, '1d');
        const liveQuotes: LiveQuote[] = snapshot.data.map((q) => ({
          ...q,
          source: 'snapshot',
          updatedAt: new Date().toISOString(),
        }));
        store.upsertManyQuotes(liveQuotes);
        store.setStreamState(
          this.getStreamMode() === 'mock' ? 'MOCK' : 'LIVE',
          null
        );
      } catch {
        store.setStreamState('OFFLINE', 'Không thể đồng bộ lại snapshot');
      }
    }
  }

  private handleRawMessage(raw: string): void {
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return;
    }

    const safeData = sanitizePayload(parsed, { stripMeta: true }) as Record<
      string,
      unknown
    >;

    if (safeData.type === 'auth') {
      const authRes = safeData as unknown as VpbankAuthResponse;
      if (authRes.status === 'success') {
        this.isAuthenticated = true;
        this.reconnectAttempts = 0;
        useLiveQuoteStore.getState().setStreamState('LIVE', null);
        this.startHeartbeat();
        this.flushSubscriptions();
      } else {
        this.isAuthenticated = false;
        useLiveQuoteStore
          .getState()
          .setStreamState('ERROR', authRes.data || 'Xác thực WS thất bại');
      }
      return;
    }

    // Handle `stockInfo` tick payload (direct object or `{ channel: 'stockInfo', data: ... }`)
    const payload =
      safeData.channel === 'stockInfo' &&
      safeData.data &&
      typeof safeData.data === 'object'
        ? (safeData.data as VpbankStockInfoPayload)
        : typeof safeData.symbol === 'string'
          ? (safeData as unknown as VpbankStockInfoPayload)
          : null;

    if (payload && payload.symbol) {
      const normalized = this.normalizeStockInfo(payload);
      if (normalized) {
        useLiveQuoteStore.getState().upsertQuote(normalized);
      }
    }
  }

  private normalizeStockInfo(payload: VpbankStockInfoPayload): LiveQuote | null {
    const rawSymbol = String(payload.symbol).trim();
    if (!rawSymbol) {
      return null;
    }

    const qualifiedSymbol = rawSymbol.includes(':')
      ? rawSymbol
      : (this.tickerToSymbol.get(rawSymbol) ?? `HOSE:${rawSymbol}`);

    const existing = useLiveQuoteStore.getState().quotesBySymbol[qualifiedSymbol];
    const closePrice = toDecimalStr(payload.closePrice) ?? existing?.close;
    if (!closePrice) {
      return null;
    }

    return {
      symbol: qualifiedSymbol,
      interval: '1m',
      bar_start: new Date().toISOString(),
      price_basis: 'unadjusted',
      currency: 'VND',
      open: toDecimalStr(payload.openPrice) ?? existing?.open ?? closePrice,
      high: toDecimalStr(payload.highPrice) ?? existing?.high ?? closePrice,
      low: toDecimalStr(payload.lowPrice) ?? existing?.low ?? closePrice,
      close: closePrice,
      volume:
        toDecimalStr(payload.totalTradingVolume) ?? existing?.volume ?? '0',
      data_revision: (existing?.data_revision ?? 0) + 1,
      refPrice: toDecimalStr(payload.refPrice) ?? existing?.refPrice,
      ceilingPrice:
        toDecimalStr(payload.ceilingPrice) ?? existing?.ceilingPrice,
      floorPrice: toDecimalStr(payload.floorPrice) ?? existing?.floorPrice,
      priceChange: toDecimalStr(payload.priceChange) ?? existing?.priceChange,
      percentPriceChange:
        toDecimalStr(payload.percentPriceChange) ??
        existing?.percentPriceChange,
      totalTradingValue:
        toDecimalStr(payload.totalTradingValue) ?? existing?.totalTradingValue,
      bidPrice1: toDecimalStr(payload.bidPrice1) ?? existing?.bidPrice1,
      bidVol1: toDecimalStr(payload.bidVol1) ?? existing?.bidVol1,
      askPrice1: toDecimalStr(payload.askPrice1) ?? existing?.askPrice1,
      askVol1: toDecimalStr(payload.askVol1) ?? existing?.askVol1,
      source: 'ws_live',
      updatedAt: new Date().toISOString(),
    };
  }

  private flushSubscriptions(): void {
    const activeList = Array.from(this.activeSymbols);
    useLiveQuoteStore.getState().setSubscribedSymbols(activeList);

    if (
      !this.socket ||
      this.socket.readyState !== WebSocket.OPEN ||
      !this.isAuthenticated
    ) {
      return;
    }

    const tickersToSub: string[] = [];
    for (const sym of activeList) {
      const ticker = extractTicker(sym);
      if (!this.subscribedTickers.has(ticker)) {
        tickersToSub.push(ticker);
        this.subscribedTickers.add(ticker);
      }
    }

    if (tickersToSub.length > 0) {
      const msg: VpbankSubRequest = {
        type: 'sub',
        channel: 'stockInfo',
        listId: tickersToSub,
      };
      this.socket.send(JSON.stringify(msg));
    }
  }

  private startHeartbeat(): void {
    this.stopHeartbeat();
    this.heartbeatTimer = setInterval(() => {
      if (this.socket?.readyState === WebSocket.OPEN && this.isAuthenticated) {
        try {
          this.socket.send(JSON.stringify({ type: 'ping' }));
        } catch {
          // Next close event will trigger reconnect
        }
      }
    }, HEARTBEAT_INTERVAL_MS);
  }

  private stopHeartbeat(): void {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  private scheduleReconnect(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
    }
    const baseDelay = Math.min(
      1000 * Math.pow(2, this.reconnectAttempts),
      MAX_BACKOFF_MS
    );
    const jitter = Math.floor(Math.random() * 500);
    this.reconnectAttempts += 1;

    useLiveQuoteStore
      .getState()
      .setStreamState(
        'RECONNECTING',
        `Đang thử kết nối lại (lần ${this.reconnectAttempts})...`
      );

    this.reconnectTimer = setTimeout(() => {
      if (!this.intentionalClose) {
        this.connect();
      }
    }, baseDelay + jitter);
  }

  private startMockStream(notice: string | null = null): void {
    const store = useLiveQuoteStore.getState();
    const connectedMsg = sanitizePayload(wsConnectedRaw as MockWsMessage, {
      stripMeta: true,
    });
    if (connectedMsg.type === 'connected') {
      store.setStreamState('MOCK', notice);
    } else {
      store.setStreamState('MOCK', notice);
    }

    const baseQuoteEvent = sanitizePayload(wsQuoteEventRaw as MockWsMessage, {
      stripMeta: true,
    });
    if (baseQuoteEvent.type === 'quote') {
      store.upsertQuote({
        ...baseQuoteEvent.data,
        source: 'mock_stream',
        updatedAt: new Date().toISOString(),
      });
    }

    if (this.mockTimer) {
      clearInterval(this.mockTimer);
    }

    this.mockTimer = setInterval(() => {
      const currentState = useLiveQuoteStore.getState();
      const targets =
        this.activeSymbols.size > 0
          ? Array.from(this.activeSymbols)
          : ['HOSE:VNM', 'HOSE:FPT'];

      for (const symbol of targets) {
        if (symbol === 'UPCOM:ABC') {
          continue;
        }
        const existing = currentState.quotesBySymbol[symbol];
        if (!existing) {
          continue;
        }
        const closeNum = Number(existing.close);
        if (!Number.isFinite(closeNum) || closeNum <= 0) {
          continue;
        }
        const stepDelta = (Math.floor(Math.random() * 5) - 2) * 100;
        const nextClose = Math.max(1000, closeNum + stepDelta);
        const nextHigh = Math.max(Number(existing.high) || nextClose, nextClose);
        const nextLow = Math.min(Number(existing.low) || nextClose, nextClose);
        const nextVol = (Number(existing.volume) || 0) + 12500;

        currentState.upsertQuote({
          ...existing,
          interval: '1m',
          bar_start: new Date().toISOString(),
          close: String(nextClose),
          high: String(nextHigh),
          low: String(nextLow),
          volume: String(nextVol),
          data_revision: existing.data_revision + 1,
          source: 'mock_stream',
          updatedAt: new Date().toISOString(),
        });
      }
    }, MOCK_TICK_INTERVAL_MS);
  }

  private clearTimers(): void {
    this.stopHeartbeat();
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.mockTimer) {
      clearInterval(this.mockTimer);
      this.mockTimer = null;
    }
  }
}

function toDecimalStr(val: number | string | null | undefined): string | undefined {
  if (val === null || val === undefined || val === '') {
    return undefined;
  }
  return String(val);
}

export const vpbankWsService = new VpbankWsService();
