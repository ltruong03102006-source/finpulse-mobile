import { useLiveQuoteStore } from '@/store/useLiveQuoteStore';
import { useScenarioStore } from '@/store/useScenarioStore';
import type {
  CorporateAction,
  CorporateActionsQueryParams,
  FundamentalFact,
  FundamentalsQueryParams,
  HealthStatus,
  InstrumentDetailResponse,
  InstrumentProfile,
  InstrumentQueryParams,
  LiveQuote,
  MarketInterval,
  OhlcvBar,
  OhlcvQueryParams,
  PaginatedResponse,
  Quote,
  RatiosResponse,
  ReadinessStatus,
} from '@/types';
import { computeQuoteMetrics, safeBig } from '@/utils/stockMath';
import { marketApi } from './mockApi';
import type { IMarketApi } from './types';
import { vpbankRestService } from './vpbankRestService';

/**
 * Hybrid Market Data Coordinator.
 * - Uses VPBankS NEO OpenAPI REST (`vpbankRestService`) for live market list, quotes,
 *   and events whenever .env credentials/token are configured and not in QA/Strict mode.
 * - Automatically falls back to `mockApi` when offline, unauthenticated, or in Strict/QA mode.
 * - Appends/updates the active live session bar onto OHLCV series so charts and technical
 *   indicators reflect real-time price updates immediately.
 */
class HybridMarketDataService implements IMarketApi {
  public isLiveRestActive(): boolean {
    const { scenario, dataSourceMode } = useScenarioStore.getState();
    if (scenario !== 'default' || dataSourceMode === 'strict_fixture') {
      return false;
    }
    return vpbankRestService.hasAuthConfig();
  }

  async listInstruments(
    params: InstrumentQueryParams = {}
  ): Promise<PaginatedResponse<InstrumentProfile>> {
    const store = useLiveQuoteStore.getState();
    if (!this.isLiveRestActive()) {
      store.setRestStatus(
        'FALLBACK_MOCK',
        vpbankRestService.hasAuthConfig()
          ? 'Đang sử dụng dữ liệu mô phỏng (chế độ kiểm thử).'
          : 'Chưa thiết lập thông tin kết nối dữ liệu trực tuyến — đang hiển thị dữ liệu mẫu.'
      );
      return marketApi.listInstruments(params);
    }

    try {
      const marketCode =
        params.exchange && params.exchange !== 'ALL'
          ? params.exchange
          : 'ALL';
      const pageNo = params.cursor ? Math.max(1, Number(params.cursor) || 1) : 1;

      const isSearching = Boolean(params.q && params.q.trim().length > 0);
      const { items, last } = await vpbankRestService.fetchStockList({
        marketCode,
        pageNo,
        pageSize: isSearching ? 3000 : 300,
      });

      store.setRestStatus('LIVE_REST', null);

      let filtered = items;
      if (params.q && params.q.trim().length > 0) {
        const q = params.q.trim().toLowerCase();
        filtered = filtered.filter(
          (item) =>
            item.symbol.toLowerCase().includes(q) ||
            item.company_name.toLowerCase().includes(q)
        );
      }

      if (params.sector && params.sector !== 'ALL') {
        filtered = filtered.filter((item) => item.sector === params.sector);
      }

      const quotesMap = useLiveQuoteStore.getState().quotesBySymbol;
      if (params.hasQuoteOnly) {
        filtered = filtered.filter((item) => Boolean(quotesMap[item.symbol]));
      }

      const sortBy = params.sortBy ?? 'symbol';
      const dir = params.sortDir === 'desc' ? -1 : 1;
      filtered = [...filtered].sort((a, b) => {
        if (sortBy === 'symbol') {
          return a.symbol.localeCompare(b.symbol) * dir;
        }
        const qa = quotesMap[a.symbol];
        const qb = quotesMap[b.symbol];
        if (sortBy === 'close') {
          return (
            ((safeBig(qa?.close)?.toNumber() ?? -1) -
              (safeBig(qb?.close)?.toNumber() ?? -1)) *
            dir
          );
        }
        if (sortBy === 'volume') {
          return (
            ((safeBig(qa?.volume)?.toNumber() ?? -1) -
              (safeBig(qb?.volume)?.toNumber() ?? -1)) *
            dir
          );
        }
        if (sortBy === 'change_pct') {
          const pa =
            safeBig(computeQuoteMetrics(qa).changePercent)?.toNumber() ?? -999;
          const pb =
            safeBig(computeQuoteMetrics(qb).changePercent)?.toNumber() ?? -999;
          return (pa - pb) * dir;
        }
        return 0;
      });

      return {
        data: filtered,
        next_cursor: last ? null : String(pageNo + 1),
        meta: {
          data_status: filtered.length > 0 ? 'available' : 'no_data',
        },
      };
    } catch (err) {
      const reason =
        err instanceof Error
          ? err.message
          : 'Không thể kết nối máy chủ dữ liệu thị trường';
      store.setRestStatus(
        'FALLBACK_MOCK',
        `${reason}. Hệ thống tạm chuyển sang bộ dữ liệu mẫu (5 mã) để bạn tiếp tục sử dụng.`
      );
      return marketApi.listInstruments(params);
    }
  }

  async getInstrumentDetail(symbol: string): Promise<InstrumentDetailResponse> {
    if (!this.isLiveRestActive()) {
      return marketApi.getInstrumentDetail(symbol);
    }

    try {
      const { profiles, quotes } = await vpbankRestService.fetchStockDetails({
        symbols: [symbol],
      });
      if (profiles.length > 0) {
        const quote = quotes[0] ?? null;
        if (quote) {
          useLiveQuoteStore.getState().upsertQuote(quote, { countAsTick: false });
        }
        return {
          profile: profiles[0],
          latest_quote: quote,
        };
      }
    } catch {
      // Fallback to mockApi below
    }

    return marketApi.getInstrumentDetail(symbol);
  }

  async getQuotes(
    symbols: string[],
    interval: MarketInterval = '1d'
  ): Promise<PaginatedResponse<Quote>> {
    if (!this.isLiveRestActive() || symbols.length === 0) {
      return marketApi.getQuotes(symbols, interval);
    }

    try {
      const { quotes } = await vpbankRestService.fetchStockDetails({
        symbols,
        pageSize: Math.max(symbols.length, 20),
      });
      if (quotes.length > 0) {
        useLiveQuoteStore.getState().upsertManyQuotes(quotes);
        return {
          data: quotes,
          next_cursor: null,
          meta: { data_status: 'available' },
        };
      }
    } catch {
      // Fallback to mockApi below
    }

    return marketApi.getQuotes(symbols, interval);
  }

  async getOhlcv(params: OhlcvQueryParams): Promise<PaginatedResponse<OhlcvBar>> {
    const { scenario, dataSourceMode } = useScenarioStore.getState();

    // Option 1 (100% real VPBankS data when Live REST is active):
    // Build the single active session bar strictly from VPBankS stockDetail/WS without mixing mock history.
    if (this.isLiveRestActive()) {
      let liveQuote: LiveQuote | undefined =
        useLiveQuoteStore.getState().quotesBySymbol[params.symbol];

      if (!liveQuote) {
        try {
          const { quotes } = await vpbankRestService.fetchStockDetails({
            symbols: [params.symbol],
          });
          if (quotes[0]) {
            liveQuote = quotes[0];
            useLiveQuoteStore
              .getState()
              .upsertQuote(liveQuote, { countAsTick: false });
          }
        } catch {
          // Fall through safely
        }
      }

      if (liveQuote) {
        const sessionDate = (
          liveQuote.bar_start || new Date().toISOString()
        ).slice(0, 10);
        const liveBar: OhlcvBar = {
          ...liveQuote,
          bar_end: new Date().toISOString(),
          session_date: sessionDate,
          adjustment_version: '',
          is_complete: 0,
        };
        return {
          data: [liveBar],
          next_cursor: null,
          meta: { data_status: 'available' },
        };
      }

      return {
        data: [],
        next_cursor: null,
        meta: { data_status: 'no_data' },
      };
    }

    const base = await marketApi.getOhlcv(params);
    if (scenario !== 'default' || dataSourceMode === 'strict_fixture') {
      return base;
    }

    const liveQuote = useLiveQuoteStore.getState().quotesBySymbol[params.symbol];
    if (!liveQuote) {
      return base;
    }

    const sessionDate = (liveQuote.bar_start || new Date().toISOString()).slice(
      0,
      10
    );
    const liveBar: OhlcvBar = {
      ...liveQuote,
      bar_end: new Date().toISOString(),
      session_date: sessionDate,
      adjustment_version: '',
      is_complete: 0,
    };

    const existingBars = [...base.data];
    const matchIdx = existingBars.findIndex(
      (b) => b.session_date === sessionDate
    );
    if (matchIdx >= 0) {
      existingBars[matchIdx] = {
        ...existingBars[matchIdx],
        ...liveBar,
        is_complete: 0,
      };
    } else if (existingBars.length > 0) {
      existingBars.push(liveBar);
    } else {
      existingBars.push(liveBar);
    }

    return {
      data: existingBars,
      next_cursor: base.next_cursor,
      meta: {
        data_status: existingBars.length > 0 ? 'available' : 'no_data',
      },
    };
  }

  async getFundamentals(
    params: FundamentalsQueryParams
  ): Promise<PaginatedResponse<FundamentalFact>> {
    if (this.isLiveRestActive()) {
      return {
        data: [],
        next_cursor: null,
        meta: { data_status: 'no_data' },
      };
    }
    return marketApi.getFundamentals(params);
  }

  async getRatios(symbol: string): Promise<RatiosResponse> {
    if (this.isLiveRestActive()) {
      return {
        symbol,
        as_of: new Date().toISOString(),
        data_status: 'no_data',
        formula_version: 'v1',
        ratios: [],
      };
    }
    return marketApi.getRatios(symbol);
  }

  async getCorporateActions(
    params: CorporateActionsQueryParams = {}
  ): Promise<PaginatedResponse<CorporateAction>> {
    if (this.isLiveRestActive()) {
      try {
        if (params.symbol) {
          const { events } = await vpbankRestService.fetchStockDetails({
            symbols: [params.symbol],
          });
          return {
            data: events,
            next_cursor: null,
            meta: { data_status: events.length > 0 ? 'available' : 'no_data' },
          };
        }
        const { events } = await vpbankRestService.fetchStockDetailsByIndex({
          indexCode: 'VN30',
          pageSize: 30,
        });
        return {
          data: events,
          next_cursor: null,
          meta: { data_status: events.length > 0 ? 'available' : 'no_data' },
        };
      } catch {
        // Fallback to mockApi
      }
    }
    return marketApi.getCorporateActions(params);
  }

  async getHealth(): Promise<HealthStatus> {
    return marketApi.getHealth();
  }

  async getReadiness(): Promise<ReadinessStatus> {
    if (this.isLiveRestActive()) {
      try {
        await vpbankRestService.fetchMarketStatus('HOSE');
        return { status: 'ready' };
      } catch {
        return { status: 'degraded' };
      }
    }
    return marketApi.getReadiness();
  }
}

export const marketDataService = new HybridMarketDataService();
