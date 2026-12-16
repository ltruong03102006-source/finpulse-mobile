import type {
  CorporateAction,
  ExchangeCode,
  InstrumentProfile,
  LiveQuote,
} from '@/types';
import { extractTicker } from '@/utils/formatters';
import { sanitizePayload } from '@/utils/sanitizeBrand';

/**
 * Local Mock-Only mode flag: keeps VPBankS REST dormant without network requests.
 */
const VPBANKS_REST_DORMANT = true;

const DEFAULT_API_BASE_URL = 'https://neoapi.vpbanks.com.vn/neo-api';
const DEFAULT_AUTH_URL = 'https://external.vpbanks.com.vn/auth/token';

interface VpbankApiEnvelope<T> {
  status: number;
  code: string;
  message: string;
  timestamp?: string;
  data: T;
}

interface VpbankTokenData {
  access_token: string;
  token_type: string;
  refresh_token?: string;
  expires_in?: number;
}

interface VpbankPage<T> {
  content: T[];
  totalPages: number;
  totalElements: number;
  first: boolean;
  last: boolean;
  empty: boolean;
}

interface VpbankStockListItem {
  symbol: string;
  stockName?: string;
  orgShortName?: string;
  marketCode?: string;
  exchangeCode?: string;
  otherName?: string | null;
  stockType?: string;
}

interface VpbankStockEventItem {
  eventId?: string | null;
  eventTitle?: string;
  evenTitle?: string;
  publicDate?: string | null;
  recordDate?: string | null;
  exrightDate?: string | null;
  issueDate?: string | null;
  eventListCode?: string | null;
  eventName?: string | null;
}

interface VpbankStockDetailItem {
  symbol: string;
  stockName?: string;
  tradingDate?: string;
  marketCode?: string;
  exchangeCode?: string;
  stockType?: string;
  ceilingPrice?: number | null;
  floorPrice?: number | null;
  refPrice?: number | null;
  bidPrice1?: number | string | null;
  bidVol1?: number | null;
  askPrice1?: number | string | null;
  askVol1?: number | null;
  closePrice?: number | null;
  priceChange?: number | null;
  percentPriceChange?: number | null;
  openPrice?: number | null;
  highPrice?: number | null;
  lowPrice?: number | null;
  totalTradingVolume?: number | null;
  totalTradingValue?: number | null;
  tradingStatus?: string;
  events?: VpbankStockEventItem[] | null;
}

export interface VpbankMarketStatusItem {
  marketCode: string;
  indexCode: string;
  marketStatus: string;
}

interface CachedToken {
  accessToken: string;
  refreshToken: string | null;
  expiresAtMs: number;
}

function mapStockType(raw?: string): string {
  switch (raw) {
    case 'ST':
      return 'stock';
    case 'EF':
      return 'etf';
    case 'CW':
      return 'warrant';
    case 'BO':
      return 'bond';
    default:
      return 'stock';
  }
}

function toQualifiedSymbol(
  ticker: string,
  exchangeCode?: string,
  marketCode?: string
): string {
  if (ticker.includes(':')) {
    return ticker;
  }
  const ex = (exchangeCode || marketCode || 'HOSE').toUpperCase();
  return `${ex}:${ticker}`;
}

function toOptStr(val: number | string | null | undefined): string | undefined {
  if (val === null || val === undefined || val === '') {
    return undefined;
  }
  return String(val);
}

/**
 * VPBankS NEO OpenAPI REST Client (docs/VPBANKS_REST_DOCS.md).
 * Handles automatic JWT login/refresh via .env credentials, shares the valid
 * access_token with `vpbankWsService`, and normalizes responses via `sanitizePayload`.
 */
class VpbankRestService {
  private cachedToken: CachedToken | null = null;
  private pendingTokenPromise: Promise<string | null> | null = null;
  private lastRequestAtMs = 0;
  private rateLimitQueue: Promise<void> = Promise.resolve();

  private async waitRateLimitSlot(): Promise<void> {
    const minIntervalMs = 220; // Keep safely below VPBankS 5 RPS limit
    const run = this.rateLimitQueue.then(async () => {
      const elapsed = Date.now() - this.lastRequestAtMs;
      if (elapsed < minIntervalMs) {
        await new Promise<void>((resolve) =>
          setTimeout(resolve, minIntervalMs - elapsed)
        );
      }
      this.lastRequestAtMs = Date.now();
    });
    this.rateLimitQueue = run.catch(() => {});
    await run;
  }

  private getApiBaseUrl(): string {
    return (
      process.env.EXPO_PUBLIC_VPBANKS_API_BASE_URL?.trim() ||
      DEFAULT_API_BASE_URL
    );
  }

  private getAuthUrl(): string {
    return (
      process.env.EXPO_PUBLIC_VPBANKS_AUTH_URL?.trim() || DEFAULT_AUTH_URL
    );
  }

  private getDeviceId(): string {
    return (
      process.env.EXPO_PUBLIC_VPBANKS_DEVICE_ID?.trim() || 'finpulse-mobile'
    );
  }

  private getDeviceType(): string {
    const raw = process.env.EXPO_PUBLIC_VPBANKS_DEVICE_TYPE?.trim();
    if (!raw || raw.toLowerCase() === 'mobile') {
      return 'chrome';
    }
    return raw;
  }

  private getEnvCredentials(): {
    username: string;
    password: string;
    staticToken: string;
  } {
    return {
      username: process.env.EXPO_PUBLIC_VPBANKS_USERNAME?.trim() || '',
      password: process.env.EXPO_PUBLIC_VPBANKS_PASSWORD?.trim() || '',
      staticToken: process.env.EXPO_PUBLIC_VPBANKS_JWT_TOKEN?.trim() || '',
    };
  }

  /**
   * Returns true if either login credentials or a static JWT token is configured in .env.
   * Disabled in Mock-Only mode so no external REST requests are issued.
   */
  public hasAuthConfig(): boolean {
    if (VPBANKS_REST_DORMANT) {
      return false;
    }
    const { username, password, staticToken } = this.getEnvCredentials();
    return Boolean((username && password) || staticToken);
  }

  /**
   * Acquires or refreshes a valid JWT access_token. Deduplicates concurrent calls.
   */
  public async getValidAccessToken(
    forceRefresh = false
  ): Promise<string | null> {
    if (VPBANKS_REST_DORMANT) {
      return null;
    }
    const { username, password, staticToken } = this.getEnvCredentials();

    if (
      !forceRefresh &&
      this.cachedToken &&
      Date.now() < this.cachedToken.expiresAtMs - 60_000
    ) {
      return this.cachedToken.accessToken;
    }

    if (username && password) {
      if (!this.pendingTokenPromise) {
        this.pendingTokenPromise = this.loginWithCredentials(
          username,
          password
        ).finally(() => {
          this.pendingTokenPromise = null;
        });
      }
      const token = await this.pendingTokenPromise;
      if (token) {
        return token;
      }
    }

    if (staticToken) {
      return staticToken;
    }

    return null;
  }

  private async loginWithCredentials(
    username: string,
    password: string
  ): Promise<string | null> {
    try {
      const response = await fetch(this.getAuthUrl(), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username, password }),
      });

      if (!response.ok) {
        return null;
      }

      const json = (await response.json()) as VpbankApiEnvelope<VpbankTokenData>;
      if (json.status !== 1 || !json.data?.access_token) {
        return null;
      }

      const ttlSec = json.data.expires_in ?? 10800;
      this.cachedToken = {
        accessToken: json.data.access_token,
        refreshToken: json.data.refresh_token ?? null,
        expiresAtMs: Date.now() + ttlSec * 1000,
      };
      return this.cachedToken.accessToken;
    } catch {
      return null;
    }
  }

  private async getJson<T>(
    path: string,
    query: Record<string, string | number | undefined> = {},
    allowRetry = true
  ): Promise<T> {
    const token = await this.getValidAccessToken(false);
    if (!token) {
      throw new Error('Phiên xác thực dữ liệu thị trường không khả dụng');
    }

    const search = new URLSearchParams();
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== '') {
        search.set(k, String(v));
      }
    }
    const qs = search.toString();
    const url = `${this.getApiBaseUrl()}${path}${qs ? `?${qs}` : ''}`;

    await this.waitRateLimitSlot();

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        'x-device': this.getDeviceId(),
        'x-devicetype': this.getDeviceType(),
      },
    });

    if (response.status === 401 && allowRetry) {
      this.cachedToken = null;
      await this.getValidAccessToken(true);
      return this.getJson<T>(path, query, false);
    }

    if (response.status === 429 && allowRetry) {
      await new Promise<void>((resolve) => setTimeout(resolve, 1000));
      return this.getJson<T>(path, query, false);
    }

    if (!response.ok) {
      throw new Error(`Máy chủ dữ liệu phản hồi lỗi (HTTP ${response.status})`);
    }

    const raw = (await response.json()) as VpbankApiEnvelope<T>;
    if (raw.status !== 1) {
      throw new Error(raw.message || raw.code || 'Lỗi phản hồi từ máy chủ dữ liệu');
    }

    return sanitizePayload(raw.data);
  }

  public async fetchStockList(params: {
    marketCode?: string;
    pageNo?: number;
    pageSize?: number;
  } = {}): Promise<{
    items: InstrumentProfile[];
    totalPages: number;
    totalElements: number;
    last: boolean;
  }> {
    const page = await this.getJson<VpbankPage<VpbankStockListItem>>(
      '/stock/stockList',
      {
        marketCode: params.marketCode ?? 'ALL',
        pageNo: params.pageNo ?? 1,
        pageSize: params.pageSize ?? 500,
      }
    );

    const today = new Date().toISOString().slice(0, 10);
    const items: InstrumentProfile[] = (page.content ?? []).map((item) => {
      const exchange = (item.exchangeCode || item.marketCode || 'HOSE') as ExchangeCode;
      return {
        symbol: toQualifiedSymbol(item.symbol, item.exchangeCode, item.marketCode),
        company_name: item.stockName || item.orgShortName || item.symbol,
        instrument_type: mapStockType(item.stockType),
        exchange_code: exchange,
        country_code: 'VN',
        currency: 'VND',
        sector: item.stockType === 'ST' ? 'Cổ phiếu' : item.stockType || 'Khác',
        industry: item.orgShortName || '',
        website: '',
        listing_status: 'listed',
        profile_as_of: today,
        data_revision: 1,
      };
    });

    return {
      items,
      totalPages: page.totalPages ?? 1,
      totalElements: page.totalElements ?? items.length,
      last: Boolean(page.last),
    };
  }

  public async fetchStockDetails(params: {
    marketCode?: string;
    symbols?: string[];
    stockType?: string;
    pageNo?: number;
    pageSize?: number;
  } = {}): Promise<{
    profiles: InstrumentProfile[];
    quotes: LiveQuote[];
    events: CorporateAction[];
  }> {
    const tickers = params.symbols?.map(extractTicker).filter(Boolean);
    const page = await this.getJson<VpbankPage<VpbankStockDetailItem>>(
      '/stock/stockDetail',
      {
        marketCode: params.marketCode ?? 'ALL',
        symbols: tickers && tickers.length > 0 ? tickers.join(',') : undefined,
        stockType: params.stockType,
        pageNo: params.pageNo ?? 1,
        pageSize: params.pageSize ?? 100,
      }
    );

    return this.mapStockDetailItems(page.content ?? []);
  }

  public async fetchStockDetailsByIndex(params: {
    indexCode?: string;
    pageNo?: number;
    pageSize?: number;
  } = {}): Promise<{
    profiles: InstrumentProfile[];
    quotes: LiveQuote[];
    events: CorporateAction[];
  }> {
    const page = await this.getJson<VpbankPage<VpbankStockDetailItem>>(
      '/stock/stockDetailByIndex',
      {
        indexCode: params.indexCode ?? 'VN30',
        pageNo: params.pageNo ?? 1,
        pageSize: params.pageSize ?? 100,
      }
    );

    return this.mapStockDetailItems(page.content ?? []);
  }

  public async fetchMarketStatus(
    marketCode = 'ALL'
  ): Promise<VpbankMarketStatusItem[]> {
    const data = await this.getJson<
      VpbankMarketStatusItem[] | VpbankMarketStatusItem
    >('/market/marketStatus', { marketCode });
    return Array.isArray(data) ? data : [data];
  }

  private mapStockDetailItems(rows: VpbankStockDetailItem[]): {
    profiles: InstrumentProfile[];
    quotes: LiveQuote[];
    events: CorporateAction[];
  } {
    const nowIso = new Date().toISOString();
    const todayYmd = nowIso.slice(0, 10);

    const profiles: InstrumentProfile[] = [];
    const quotes: LiveQuote[] = [];
    const events: CorporateAction[] = [];

    for (const row of rows) {
      const qSymbol = toQualifiedSymbol(
        row.symbol,
        row.exchangeCode,
        row.marketCode
      );
      const exchange = (row.exchangeCode || row.marketCode || 'HOSE') as ExchangeCode;

      profiles.push({
        symbol: qSymbol,
        company_name: row.stockName || row.symbol,
        instrument_type: mapStockType(row.stockType),
        exchange_code: exchange,
        country_code: 'VN',
        currency: 'VND',
        sector: row.stockType === 'ST' ? 'Cổ phiếu' : row.stockType || 'Khác',
        industry: '',
        website: '',
        listing_status:
          row.tradingStatus === 'NORMAL' || !row.tradingStatus
            ? 'listed'
            : row.tradingStatus.toLowerCase(),
        profile_as_of: todayYmd,
        data_revision: 1,
      });

      const closeStr =
        toOptStr(row.closePrice) ?? toOptStr(row.refPrice) ?? toOptStr(row.openPrice);
      if (closeStr) {
        quotes.push({
          symbol: qSymbol,
          interval: '1d',
          bar_start: nowIso,
          price_basis: 'unadjusted',
          currency: 'VND',
          open: toOptStr(row.openPrice) ?? toOptStr(row.refPrice) ?? closeStr,
          high: toOptStr(row.highPrice) ?? closeStr,
          low: toOptStr(row.lowPrice) ?? closeStr,
          close: closeStr,
          volume: toOptStr(row.totalTradingVolume) ?? '0',
          data_revision: 1,
          refPrice: toOptStr(row.refPrice),
          ceilingPrice: toOptStr(row.ceilingPrice),
          floorPrice: toOptStr(row.floorPrice),
          priceChange: toOptStr(row.priceChange),
          percentPriceChange: toOptStr(row.percentPriceChange),
          totalTradingValue: toOptStr(row.totalTradingValue),
          bidPrice1: toOptStr(row.bidPrice1),
          bidVol1: toOptStr(row.bidVol1),
          askPrice1: toOptStr(row.askPrice1),
          askVol1: toOptStr(row.askVol1),
          source: 'snapshot',
          updatedAt: nowIso,
        });
      }

      if (Array.isArray(row.events)) {
        for (let idx = 0; idx < row.events.length; idx++) {
          const ev = row.events[idx];
          const title = ev.eventTitle || ev.evenTitle || ev.eventName || 'Sự kiện';
          const isCash = title.toLowerCase().includes('tiền');
          events.push({
            symbol: qSymbol,
            action_id: title,
            action_type: isCash ? 'cash_dividend' : 'stock_dividend',
            ex_date: (ev.exrightDate || ev.issueDate || todayYmd).slice(0, 10),
            record_date: ev.recordDate ? ev.recordDate.slice(0, 10) : null,
            payable_date: ev.issueDate ? ev.issueDate.slice(0, 10) : null,
            announced_at: ev.publicDate ?? null,
            split_numerator: '0',
            split_denominator: '1',
            cash_amount: '0',
            currency: 'VND',
            data_revision: 1,
          });
        }
      }
    }

    return { profiles, quotes, events };
  }
}

export const vpbankRestService = new VpbankRestService();
