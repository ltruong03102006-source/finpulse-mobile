import instrumentsRaw from '@/data/mocks/instruments.json';
import instrumentDetailRaw from '@/data/mocks/instrument-detail.json';
import quotesRaw from '@/data/mocks/quotes.json';
import ohlcvRaw from '@/data/mocks/ohlcv.json';
import fundamentalsRaw from '@/data/mocks/fundamentals.json';
import ratiosRaw from '@/data/mocks/ratios.json';
import corporateActionsRaw from '@/data/mocks/corporate-actions.json';
import healthRaw from '@/data/mocks/health.json';
import readinessRaw from '@/data/mocks/readiness.json';

import emptyInstrumentsRaw from '@/data/mocks/scenarios/empty-instruments.json';
import emptyQuotesRaw from '@/data/mocks/scenarios/empty-quotes.json';
import emptyOhlcvRaw from '@/data/mocks/scenarios/empty-ohlcv.json';
import emptyFundamentalsRaw from '@/data/mocks/scenarios/empty-fundamentals.json';
import emptyRatiosRaw from '@/data/mocks/scenarios/empty-ratios.json';
import emptyCorporateActionsRaw from '@/data/mocks/scenarios/empty-corporate-actions.json';
import instrumentWithoutQuoteRaw from '@/data/mocks/scenarios/instrument-without-quote.json';
import corporateActionNullDatesRaw from '@/data/mocks/scenarios/corporate-action-null-dates.json';
import nextPageRaw from '@/data/mocks/scenarios/next-page.json';
import error404Raw from '@/data/mocks/scenarios/error-404-instrument.json';
import errors400Raw from '@/data/mocks/scenarios/errors-400.json';
import errors503Raw from '@/data/mocks/scenarios/errors-503.json';

import {
  DEMO_EXTRA_PROFILES,
  DEMO_SEED_ACTIONS,
  DEMO_SEED_EXTRA_OHLCV,
  DEMO_SEED_FUNDAMENTALS,
  DEMO_SEED_QUOTES,
  DEMO_SEED_RATIOS,
} from '@/data/seed/demoSeed';
import { useScenarioStore } from '@/store/useScenarioStore';
import {
  ApiHttpError,
  type ApiErrorCode,
  type CorporateAction,
  type CorporateActionsQueryParams,
  type FundamentalFact,
  type FundamentalsQueryParams,
  type HealthStatus,
  type InstrumentDetailResponse,
  type InstrumentProfile,
  type InstrumentQueryParams,
  type MarketInterval,
  type OhlcvBar,
  type OhlcvQueryParams,
  type PaginatedResponse,
  type Quote,
  type RatiosResponse,
  type ReadinessStatus,
} from '@/types';
import { sanitizePayload } from '@/utils/sanitizeBrand';
import { computeQuoteMetrics, safeBig } from '@/utils/stockMath';
import type { IMarketApi } from './types';

const NEXT_PAGE_CURSOR = 'VklDOkhPU0U6VklD';

/**
 * Simulates realistic network latency so Skeleton loading states are exercised.
 */
export async function simulateDelay(minMs = 180, maxMs = 420): Promise<void> {
  const duration = Math.floor(Math.random() * (maxMs - minMs + 1)) + minMs;
  await new Promise<void>((resolve) => setTimeout(resolve, duration));
}

function clean<T>(raw: T): T {
  return sanitizePayload(raw, { stripMeta: true });
}

function throwScenarioHttpError(scenario: string): void {
  if (scenario === 'error_503') {
    const first = errors503Raw.cases[0];
    throw new ApiHttpError(
      first._http_status,
      first.code as ApiErrorCode
    );
  }
  if (scenario === 'error_400') {
    const first = errors400Raw.cases[0];
    throw new ApiHttpError(
      first._http_status,
      first.code as ApiErrorCode
    );
  }
}

function buildQuoteLookup(): Record<string, Quote> {
  const { dataSourceMode } = useScenarioStore.getState();
  const baseQuotes = clean(quotesRaw as PaginatedResponse<Quote>).data;
  const map: Record<string, Quote> = {};

  for (const q of baseQuotes) {
    map[q.symbol] = q;
  }

  if (dataSourceMode === 'demo_seed') {
    for (const [symbol, q] of Object.entries(DEMO_SEED_QUOTES)) {
      if (!map[symbol]) {
        map[symbol] = clean(q);
      }
    }
  }

  return map;
}

function buildAllProfiles(): InstrumentProfile[] {
  const { dataSourceMode, scenario } = useScenarioStore.getState();
  const base = clean(instrumentsRaw as PaginatedResponse<InstrumentProfile>).data;

  if (dataSourceMode === 'strict_fixture') {
    if (scenario === 'next_page') {
      return base;
    }
    const nextItems = clean(
      nextPageRaw as PaginatedResponse<InstrumentProfile>
    ).data;
    const withoutQuoteProfile = clean(
      instrumentWithoutQuoteRaw as InstrumentDetailResponse
    ).profile;
    return [...base, ...nextItems, withoutQuoteProfile];
  }

  const seen = new Set(base.map((p) => p.symbol));
  const merged = [...base];
  for (const extra of DEMO_EXTRA_PROFILES) {
    if (!seen.has(extra.symbol)) {
      merged.push(clean(extra));
      seen.add(extra.symbol);
    }
  }
  return merged;
}

class MockMarketApi implements IMarketApi {
  async listInstruments(
    params: InstrumentQueryParams = {}
  ): Promise<PaginatedResponse<InstrumentProfile>> {
    await simulateDelay();
    const { scenario, dataSourceMode } = useScenarioStore.getState();

    throwScenarioHttpError(scenario);
    if (scenario === 'empty_instruments') {
      return clean(emptyInstrumentsRaw as PaginatedResponse<InstrumentProfile>);
    }

    if (scenario === 'next_page') {
      if (params.cursor === NEXT_PAGE_CURSOR) {
        const page2 = clean(nextPageRaw as PaginatedResponse<InstrumentProfile>);
        return {
          ...page2,
          next_cursor: null,
        };
      }
      if (params.cursor && params.cursor !== NEXT_PAGE_CURSOR) {
        throw new ApiHttpError(400, 'invalid_cursor');
      }
      const page1 = clean(
        instrumentsRaw as PaginatedResponse<InstrumentProfile>
      );
      return {
        ...page1,
        next_cursor: NEXT_PAGE_CURSOR,
      };
    }

    let items = buildAllProfiles();
    const quotesMap = buildQuoteLookup();

    if (params.q && params.q.trim().length > 0) {
      const q = params.q.trim().toLowerCase();
      items = items.filter(
        (item) =>
          item.symbol.toLowerCase().includes(q) ||
          item.company_name.toLowerCase().includes(q) ||
          item.sector.toLowerCase().includes(q)
      );
    }

    if (params.exchange && params.exchange !== 'ALL') {
      items = items.filter((item) => item.exchange_code === params.exchange);
    }

    if (params.sector && params.sector !== 'ALL') {
      items = items.filter((item) => item.sector === params.sector);
    }

    if (params.hasQuoteOnly) {
      items = items.filter((item) => Boolean(quotesMap[item.symbol]));
    }

    const sortBy = params.sortBy ?? 'symbol';
    const dir = params.sortDir === 'desc' ? -1 : 1;

    items = [...items].sort((a, b) => {
      if (sortBy === 'symbol') {
        return a.symbol.localeCompare(b.symbol) * dir;
      }
      const qa = quotesMap[a.symbol] ?? null;
      const qb = quotesMap[b.symbol] ?? null;

      if (sortBy === 'close') {
        const va = safeBig(qa?.close)?.toNumber() ?? -1;
        const vb = safeBig(qb?.close)?.toNumber() ?? -1;
        return (va - vb) * dir;
      }
      if (sortBy === 'volume') {
        const va = safeBig(qa?.volume)?.toNumber() ?? -1;
        const vb = safeBig(qb?.volume)?.toNumber() ?? -1;
        return (va - vb) * dir;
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

    if (
      dataSourceMode === 'strict_fixture' &&
      params.cursor &&
      params.cursor !== NEXT_PAGE_CURSOR
    ) {
      throw new ApiHttpError(400, 'invalid_cursor');
    }

    return {
      data: items,
      next_cursor: null,
      meta: {
        data_status: items.length > 0 ? 'available' : 'no_data',
      },
    };
  }

  async getInstrumentDetail(symbol: string): Promise<InstrumentDetailResponse> {
    await simulateDelay();
    const { scenario } = useScenarioStore.getState();

    throwScenarioHttpError(scenario);

    if (scenario === 'error_404') {
      throw new ApiHttpError(
        error404Raw._http_status,
        error404Raw.code as ApiErrorCode
      );
    }

    if (
      scenario === 'instrument_without_quote' ||
      symbol === 'UPCOM:ABC'
    ) {
      const noQuoteDetail = clean(
        instrumentWithoutQuoteRaw as InstrumentDetailResponse
      );
      if (symbol !== 'UPCOM:ABC') {
        const match = buildAllProfiles().find((p) => p.symbol === symbol);
        if (match) {
          return { profile: match, latest_quote: null };
        }
      }
      return noQuoteDetail;
    }

    if (symbol === 'HOSE:VNM') {
      return clean(instrumentDetailRaw as InstrumentDetailResponse);
    }

    const profile = buildAllProfiles().find((p) => p.symbol === symbol);
    if (!profile) {
      throw new ApiHttpError(404, 'instrument_not_found');
    }

    const quotesMap = buildQuoteLookup();
    return {
      profile,
      latest_quote: quotesMap[symbol] ?? null,
    };
  }

  async getQuotes(
    symbols: string[],
    interval: MarketInterval = '1d'
  ): Promise<PaginatedResponse<Quote>> {
    await simulateDelay();
    const { scenario } = useScenarioStore.getState();

    throwScenarioHttpError(scenario);
    if (scenario === 'empty_quotes') {
      return clean(emptyQuotesRaw as PaginatedResponse<Quote>);
    }

    const unique = new Set(symbols);
    if (unique.size !== symbols.length) {
      throw new ApiHttpError(400, 'duplicate_symbols');
    }

    const quotesMap = buildQuoteLookup();
    const data: Quote[] = [];

    for (const sym of symbols) {
      const found = quotesMap[sym];
      if (found) {
        data.push({ ...found, interval });
      }
    }

    return {
      data,
      next_cursor: null,
      meta: {
        data_status: data.length > 0 ? 'available' : 'no_data',
      },
    };
  }

  async getOhlcv(params: OhlcvQueryParams): Promise<PaginatedResponse<OhlcvBar>> {
    await simulateDelay();
    const { scenario, dataSourceMode } = useScenarioStore.getState();

    throwScenarioHttpError(scenario);
    if (scenario === 'empty_ohlcv') {
      return clean(emptyOhlcvRaw as PaginatedResponse<OhlcvBar>);
    }

    const officialVnm = clean(ohlcvRaw as PaginatedResponse<OhlcvBar>).data;

    if (dataSourceMode === 'strict_fixture') {
      if (params.symbol === 'HOSE:VNM') {
        return {
          data: officialVnm,
          next_cursor: null,
          meta: { data_status: 'available' },
        };
      }
      return clean(emptyOhlcvRaw as PaginatedResponse<OhlcvBar>);
    }

    let bars: OhlcvBar[] = [];
    if (params.symbol === 'HOSE:VNM') {
      const extra = clean(DEMO_SEED_EXTRA_OHLCV['HOSE:VNM'] ?? []);
      bars = [...extra, ...officialVnm];
    } else if (DEMO_SEED_EXTRA_OHLCV[params.symbol]) {
      bars = clean(DEMO_SEED_EXTRA_OHLCV[params.symbol]);
    }

    return {
      data: bars,
      next_cursor: null,
      meta: {
        data_status: bars.length > 0 ? 'available' : 'no_data',
      },
    };
  }

  async getFundamentals(
    params: FundamentalsQueryParams
  ): Promise<PaginatedResponse<FundamentalFact>> {
    await simulateDelay();
    const { scenario, dataSourceMode } = useScenarioStore.getState();

    throwScenarioHttpError(scenario);
    if (scenario === 'empty_fundamentals') {
      return clean(
        emptyFundamentalsRaw as PaginatedResponse<FundamentalFact>
      );
    }

    const officialVnm = clean(
      fundamentalsRaw as PaginatedResponse<FundamentalFact>
    ).data;

    if (dataSourceMode === 'strict_fixture') {
      if (params.symbol === 'HOSE:VNM') {
        return {
          data: officialVnm,
          next_cursor: null,
          meta: { data_status: 'available' },
        };
      }
      return clean(
        emptyFundamentalsRaw as PaginatedResponse<FundamentalFact>
      );
    }

    let facts: FundamentalFact[] = [];
    if (params.symbol === 'HOSE:VNM') {
      facts = [
        ...officialVnm,
        ...clean(DEMO_SEED_FUNDAMENTALS['HOSE:VNM'] ?? []),
      ];
    } else if (DEMO_SEED_FUNDAMENTALS[params.symbol]) {
      facts = clean(DEMO_SEED_FUNDAMENTALS[params.symbol]);
    }

    if (params.periodType) {
      facts = facts.filter((f) => f.period_type === params.periodType);
    }

    return {
      data: facts,
      next_cursor: null,
      meta: {
        data_status: facts.length > 0 ? 'available' : 'no_data',
      },
    };
  }

  async getRatios(symbol: string): Promise<RatiosResponse> {
    await simulateDelay();
    const { scenario, dataSourceMode } = useScenarioStore.getState();

    throwScenarioHttpError(scenario);
    if (scenario === 'empty_ratios' || symbol === 'UPCOM:ABC') {
      const empty = clean(emptyRatiosRaw as RatiosResponse);
      return { ...empty, symbol };
    }

    if (symbol === 'HOSE:VNM') {
      return clean(ratiosRaw as RatiosResponse);
    }

    if (dataSourceMode === 'demo_seed' && DEMO_SEED_RATIOS[symbol]) {
      return clean(DEMO_SEED_RATIOS[symbol]);
    }

    const empty = clean(emptyRatiosRaw as RatiosResponse);
    return { ...empty, symbol };
  }

  async getCorporateActions(
    params: CorporateActionsQueryParams = {}
  ): Promise<PaginatedResponse<CorporateAction>> {
    await simulateDelay();
    const { scenario, dataSourceMode } = useScenarioStore.getState();

    throwScenarioHttpError(scenario);
    if (scenario === 'empty_corporate_actions') {
      return clean(
        emptyCorporateActionsRaw as PaginatedResponse<CorporateAction>
      );
    }

    if (scenario === 'corporate_action_null_dates') {
      return clean(
        corporateActionNullDatesRaw as PaginatedResponse<CorporateAction>
      );
    }

    const vnmActions = clean(
      corporateActionsRaw as PaginatedResponse<CorporateAction>
    ).data;
    const fptNullDates = clean(
      corporateActionNullDatesRaw as PaginatedResponse<CorporateAction>
    ).data;

    let allActions: CorporateAction[] = [...vnmActions, ...fptNullDates];
    if (dataSourceMode === 'demo_seed') {
      allActions = [
        ...allActions,
        ...clean(DEMO_SEED_ACTIONS['HNX:IDC'] ?? []),
      ];
    }

    if (params.symbol) {
      allActions = allActions.filter((a) => a.symbol === params.symbol);
    }
    if (params.from) {
      allActions = allActions.filter((a) => a.ex_date >= params.from!);
    }
    if (params.to) {
      allActions = allActions.filter((a) => a.ex_date <= params.to!);
    }

    return {
      data: allActions,
      next_cursor: null,
      meta: {
        data_status: allActions.length > 0 ? 'available' : 'no_data',
      },
    };
  }

  async getHealth(): Promise<HealthStatus> {
    await simulateDelay(80, 180);
    const { scenario } = useScenarioStore.getState();
    throwScenarioHttpError(scenario);
    return clean(healthRaw as HealthStatus);
  }

  async getReadiness(): Promise<ReadinessStatus> {
    await simulateDelay(80, 180);
    const { scenario } = useScenarioStore.getState();
    throwScenarioHttpError(scenario);
    return clean(readinessRaw as ReadinessStatus);
  }
}

export const marketApi = new MockMarketApi();
