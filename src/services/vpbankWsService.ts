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
import { vpbankRestService } from './vpbankRestService';

/**
 * Mock-Only dormant guard: prevents opening live VPBankS WebSocket connections.
 */
const VPBANKS_WS_DORMANT = true;

const DEFAULT_VPBANKS_WS_URL =
  'wss://neoapi.vpbanks.com.vn/stock-stream/broker';
const HEARTBEAT_INTERVAL_MS = 25_000;
const MOCK_TICK_INTERVAL_MS = 2_000;
const MAX_BACKOFF_MS = 30_000;

function redactTokenInText(text: string, token?: string): string {
  let out = text;
  if (token && token.length > 6) {
    out = out.split(token).join('***REDACTED***');
  }
  return out.replace(
    /eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.?[A-Za-z0-9_-]*/g,
    '***JWT***'
  );
}

/**
 * VPBankS NEO OpenAPI WebSocket Adapter (docs/VPBANKS_WS_DOCS.md).
 * Manages JWT auth handshake, dynamic `stockInfo` subscriptions,
 * heartbeat, exponential backoff reconnect, and graceful MOCK/OFFLINE fallback.
 */
class VpbankWsService implements IVpbankWsService {
  private socket: WebSocket | null = null;
  private isAuthenticated = false;
  private intentionalClose = false;
  private forcedMockOverride = false;
  private reconnectAttempts = 0;

  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private connectTimeoutTimer: ReturnType<typeof setTimeout> | null = null;
  private silentAuthConfirmTimer: ReturnType<typeof setTimeout> | null = null;
  private heartbeatTimer: ReturnType<typeof setInterval> | null = null;
  private mockTimer: ReturnType<typeof setInterval> | null = null;

  private activeSymbols = new Set<string>();
  private subscribedTickers = new Set<string>();
  private tickerToSymbol = new Map<string, string>();

  private getWsUrl(): string {
    const raw =
      process.env.EXPO_PUBLIC_VPBANKS_WS_URL?.trim() || DEFAULT_VPBANKS_WS_URL;
    if (raw.startsWith('ws://neoapi.vpbanks.com.vn')) {
      return raw.replace('ws://', 'wss://');
    }
    return raw;
  }

  private getJwtToken(): string {
    return process.env.EXPO_PUBLIC_VPBANKS_JWT_TOKEN?.trim() || '';
  }

  private getStreamMode(): 'auto' | 'mock' | 'offline' {
    if (this.forcedMockOverride) {
      return 'mock';
    }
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

  private log(message: string): void {
    const safe = redactTokenInText(message, this.getJwtToken());
    useLiveQuoteStore.getState().appendLog(safe);
  }

  public connect(): void {
    const mode = this.getStreamMode();
    const store = useLiveQuoteStore.getState();

    this.clearTimers();

    if (mode === 'offline') {
      store.setStreamState('OFFLINE', null);
      this.log('Stream mode: OFFLINE');
      return;
    }

    if (VPBANKS_WS_DORMANT || mode === 'mock') {
      this.startMockStream();
      return;
    }

    if (!vpbankRestService.hasAuthConfig()) {
      this.startMockStream('Chưa thiết lập thông tin kết nối trực tuyến — đang dùng dữ liệu mô phỏng.');
      return;
    }

    store.setStreamState('CONNECTING', 'Đang xác thực kết nối dữ liệu trực tuyến...');
    this.log('Acquiring access_token via restService...');
    vpbankRestService
      .getValidAccessToken()
      .then((freshToken) => {
        if (this.intentionalClose || this.forcedMockOverride) {
          return;
        }
        if (!freshToken) {
          this.startMockStream('Không thể khởi tạo phiên kết nối — tạm dùng dữ liệu mô phỏng.');
          return;
        }
        this.openWebSocketWithToken(freshToken);
      })
      .catch(() => {
        this.startMockStream('Xác thực kết nối thất bại — tạm dùng dữ liệu mô phỏng.');
      });
  }

  private openWebSocketWithToken(token: string): void {
    if (VPBANKS_WS_DORMANT) {
      this.startMockStream();
      return;
    }
    const store = useLiveQuoteStore.getState();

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
    this.log(`Connecting WS: ${this.getWsUrl()}`);

    try {
      const ws = new WebSocket(this.getWsUrl());
      this.socket = ws;

      if (this.connectTimeoutTimer) {
        clearTimeout(this.connectTimeoutTimer);
      }
      this.connectTimeoutTimer = setTimeout(() => {
        if (!this.isAuthenticated && !this.intentionalClose) {
          this.log('WS connect/auth timeout (10s) -> fallback MOCK');
          try {
            ws.close();
          } catch {
            // Ignore
          }
          this.startMockStream('Kết nối trực tuyến quá thời gian phản hồi — tạm dùng dữ liệu mô phỏng.');
        }
      }, 10_000);

      ws.onopen = () => {
        if (this.connectTimeoutTimer) {
          clearTimeout(this.connectTimeoutTimer);
          this.connectTimeoutTimer = null;
        }
        const authMsg: VpbankAuthRequest = {
          action: 'auth',
          data: token,
        };
        this.log('WS open -> sent auth (token: ***REDACTED***)');
        ws.send(JSON.stringify(authMsg));

        // stock-stream/broker accepts auth silently without echoing an auth-success JSON frame.
        // Confirm readiness after 600ms if socket stays open and no auth error arrives.
        if (this.silentAuthConfirmTimer) {
          clearTimeout(this.silentAuthConfirmTimer);
        }
        this.silentAuthConfirmTimer = setTimeout(() => {
          if (
            !this.isAuthenticated &&
            !this.intentionalClose &&
            this.socket === ws &&
            ws.readyState === WebSocket.OPEN
          ) {
            this.isAuthenticated = true;
            this.reconnectAttempts = 0;
            useLiveQuoteStore.getState().setStreamState('LIVE', null);
            this.log('WS connected (awaiting live ticks)');
            this.startHeartbeat();
            this.flushSubscriptions();
          }
        }, 600);
      };

      ws.onmessage = (event) => {
        this.handleRawMessage(String(event.data));
      };

      ws.onerror = () => {
        if (!this.isAuthenticated) {
          const msg = 'Không thể duy trì kết nối dữ liệu trực tuyến.';
          useLiveQuoteStore.getState().setStreamState('ERROR', msg);
          this.log(`WS error: ${msg}`);
        } else {
          this.log('WS connection interrupted -> will reconnect');
        }
      };

      ws.onclose = (event) => {
        this.socket = null;
        this.isAuthenticated = false;
        this.subscribedTickers.clear();
        this.stopHeartbeat();

        if (this.intentionalClose) {
          this.log('WS closed intentionally');
          if (!this.forcedMockOverride) {
            useLiveQuoteStore.getState().setStreamState('OFFLINE', null);
          }
          return;
        }
        this.log(`WS closed (code=${event?.code ?? 'unknown'})`);
        this.scheduleReconnect();
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'WS init failed';
      this.log(`WS exception: ${msg}`);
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

  public reconnectLive(): void {
    this.forcedMockOverride = false;
    useScenarioStore.getState().setMockLiveTickerEnabled(false);
    this.reconnectAttempts = 0;
    this.disconnect();
    this.log('Manual Reconnect WS triggered');
    this.connect();
  }

  public forceMockMode(): void {
    this.forcedMockOverride = true;
    this.intentionalClose = true;
    this.clearTimers();
    this.subscribedTickers.clear();

    if (this.socket) {
      try {
        this.socket.close();
      } catch {
        // Ignore
      }
      this.socket = null;
    }

    this.isAuthenticated = false;
    this.log('Forced MOCK mode enabled');
    this.startMockStream('Đã chuyển sang chế độ dữ liệu mô phỏng.');
  }

  public toggleDemoTicker(): boolean {
    const scenarioStore = useScenarioStore.getState();
    const next = !scenarioStore.mockLiveTickerEnabled;
    scenarioStore.setMockLiveTickerEnabled(next);

    if (next) {
      this.forcedMockOverride = true;
      if (this.socket) {
        this.intentionalClose = true;
        try {
          this.socket.close();
        } catch {
          // Ignore
        }
        this.socket = null;
      }
      this.log('Demo Ticker ON (2s interval)');
      this.startMockStream('Chế độ mô phỏng biến động giá đang bật (cập nhật mỗi 2 giây).');
    } else {
      if (this.mockTimer) {
        clearInterval(this.mockTimer);
        this.mockTimer = null;
      }
      this.log('Demo Ticker PAUSED');
    }
    return next;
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
      this.log(`Unsubscribed stockInfo: ${tickersToUnsub.join(', ')}`);
    }
  }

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

  public async triggerMockResync(): Promise<void> {
    const store = useLiveQuoteStore.getState();
    const resyncMsg = sanitizePayload(wsResyncRaw as MockWsMessage, {
      stripMeta: true,
    });
    if (resyncMsg.type === 'resync_required') {
      store.setStreamState('RECONNECTING', 'Đang đồng bộ lại dữ liệu thị trường mới nhất...');
      this.log('WS resync_required -> fetching REST /quotes snapshot');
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
        this.log(`Snapshot restored (${liveQuotes.length} quotes)`);
      } catch {
        store.setStreamState('OFFLINE', 'Không thể đồng bộ dữ liệu thị trường lúc này.');
        this.log('Snapshot resync failed -> OFFLINE');
      }
    }
  }

  public handleRawMessage(raw: string): void {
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
        if (this.connectTimeoutTimer) {
          clearTimeout(this.connectTimeoutTimer);
          this.connectTimeoutTimer = null;
        }
        if (this.silentAuthConfirmTimer) {
          clearTimeout(this.silentAuthConfirmTimer);
          this.silentAuthConfirmTimer = null;
        }
        if (!this.isAuthenticated) {
          this.isAuthenticated = true;
          this.reconnectAttempts = 0;
          useLiveQuoteStore.getState().setStreamState('LIVE', null);
          this.log(
            `WS auth success (conn=${authRes.data?.connectionId ?? 'ok'})`
          );
          this.startHeartbeat();
          this.flushSubscriptions();
        }
      } else {
        if (this.silentAuthConfirmTimer) {
          clearTimeout(this.silentAuthConfirmTimer);
          this.silentAuthConfirmTimer = null;
        }
        this.isAuthenticated = false;
        const reason = String(authRes.data || 'Xác thực kết nối trực tuyến không thành công.');
        useLiveQuoteStore.getState().setStreamState('ERROR', reason);
        this.log(`WS auth error: ${reason}`);
      }
      return;
    }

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
        if (this.isAuthenticated) {
          this.log(
            `WS tick ${payload.symbol}: ${normalized.close} (${normalized.percentPriceChange ?? '--'}%)`
          );
        }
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
      this.log(`Subscribed stockInfo: ${tickersToSub.join(', ')}`);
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
      1500 * Math.pow(2, this.reconnectAttempts),
      MAX_BACKOFF_MS
    );
    const jitter = Math.floor(Math.random() * 500);
    this.reconnectAttempts += 1;

    if (this.reconnectAttempts >= 4) {
      this.log('WS reconnect limit reached -> fallback MOCK');
      this.startMockStream('Kết nối trực tuyến bị gián đoạn — tạm chuyển sang dữ liệu mô phỏng.');
      return;
    }

    const msg = `Đang khôi phục kết nối dữ liệu (lần ${this.reconnectAttempts})...`;
    useLiveQuoteStore.getState().setStreamState('RECONNECTING', msg);
    this.log(msg);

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
      store.upsertQuote(
        {
          ...baseQuoteEvent.data,
          source: 'mock_stream',
          updatedAt: new Date().toISOString(),
        },
        { countAsTick: false }
      );
    }

    this.log(notice ?? 'MOCK stream initialized');

    if (this.mockTimer) {
      clearInterval(this.mockTimer);
      this.mockTimer = null;
    }

    if (!useScenarioStore.getState().mockLiveTickerEnabled) {
      return;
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
      this.log(`Mock ticker updated ${targets.length} symbols`);
    }, MOCK_TICK_INTERVAL_MS);
  }

  private clearTimers(): void {
    this.stopHeartbeat();
    if (this.connectTimeoutTimer) {
      clearTimeout(this.connectTimeoutTimer);
      this.connectTimeoutTimer = null;
    }
    if (this.silentAuthConfirmTimer) {
      clearTimeout(this.silentAuthConfirmTimer);
      this.silentAuthConfirmTimer = null;
    }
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
