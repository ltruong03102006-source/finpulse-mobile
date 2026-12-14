import type {
  ExchangeCode,
  MarketInterval,
  PeriodType,
  PriceBasis,
} from './market';

export type ApiErrorCode =
  | 'invalid_query'
  | 'invalid_filter'
  | 'invalid_symbol'
  | 'invalid_symbols'
  | 'duplicate_symbols'
  | 'invalid_interval'
  | 'invalid_time_range'
  | 'invalid_price_basis'
  | 'invalid_adjustment_version'
  | 'invalid_limit'
  | 'invalid_cursor'
  | 'instrument_not_found'
  | 'market_store_unavailable'
  | 'origin_not_allowed'
  | 'connection_limit_reached';

export interface ApiErrorBody {
  code: ApiErrorCode;
}

export class ApiHttpError extends Error {
  public readonly status: number;
  public readonly code: ApiErrorCode;

  constructor(status: number, code: ApiErrorCode, message?: string) {
    super(message ?? `HTTP ${status}: ${code}`);
    this.name = 'ApiHttpError';
    this.status = status;
    this.code = code;
  }
}

export type DataSourceMode = 'demo_seed' | 'strict_fixture';

export type QaScenarioId =
  | 'default'
  | 'empty_instruments'
  | 'empty_quotes'
  | 'empty_ohlcv'
  | 'empty_fundamentals'
  | 'empty_ratios'
  | 'empty_corporate_actions'
  | 'instrument_without_quote'
  | 'corporate_action_null_dates'
  | 'next_page'
  | 'error_400'
  | 'error_404'
  | 'error_503'
  | 'ws_resync';

export type InstrumentSortField = 'symbol' | 'close' | 'change_pct' | 'volume';
export type SortDirection = 'asc' | 'desc';

export interface InstrumentQueryParams {
  q?: string;
  exchange?: ExchangeCode | 'ALL';
  sector?: string | 'ALL';
  hasQuoteOnly?: boolean;
  sortBy?: InstrumentSortField;
  sortDir?: SortDirection;
  cursor?: string | null;
  limit?: number;
}

export interface OhlcvQueryParams {
  symbol: string;
  interval?: MarketInterval;
  priceBasis?: PriceBasis;
  from?: string;
  to?: string;
}

export interface FundamentalsQueryParams {
  symbol: string;
  periodType?: PeriodType;
}

export interface CorporateActionsQueryParams {
  symbol?: string;
  from?: string;
  to?: string;
}
