/**
 * Core Market Domain & REST Contract Types for FinPulse.
 * Decimal quantities (prices, volumes, financial metrics) remain strings
 * at the API boundary to preserve exact precision.
 */

export type DataStatus = 'available' | 'no_data';

export interface ResponseMeta {
  data_status: DataStatus;
}

export interface PaginatedResponse<T> {
  data: T[];
  next_cursor: string | null;
  meta: ResponseMeta;
}

export type ExchangeCode = 'HOSE' | 'HNX' | 'UPCOM' | (string & {});
export type InstrumentType = 'stock' | (string & {});
export type ListingStatus = 'listed' | (string & {});

export interface InstrumentProfile {
  symbol: string;
  company_name: string;
  instrument_type: InstrumentType;
  exchange_code: ExchangeCode;
  country_code: string;
  currency: string;
  sector: string;
  industry: string;
  website: string;
  listing_status: ListingStatus;
  profile_as_of: string;
  data_revision: number;
}

export type MarketInterval = '1m' | '1d' | (string & {});
export type PriceBasis = 'unadjusted' | (string & {});
export type BinaryFlag = 0 | 1;

export interface Quote {
  symbol: string;
  interval: MarketInterval;
  bar_start: string;
  price_basis: PriceBasis;
  currency: string;
  open: string;
  high: string;
  low: string;
  close: string;
  volume: string;
  data_revision: number;
}

/**
 * Unified quote model supporting both REST/Mock snapshots and
 * real-time VPBankS stockInfo fields (refPrice, ceilingPrice, floorPrice).
 */
export interface LiveQuote extends Quote {
  refPrice?: string;
  ceilingPrice?: string;
  floorPrice?: string;
  priceChange?: string;
  percentPriceChange?: string;
  totalTradingValue?: string;
  bidPrice1?: string;
  bidVol1?: string;
  askPrice1?: string;
  askVol1?: string;
  source?: 'ws_live' | 'mock_stream' | 'snapshot';
  updatedAt?: string;
}

export interface InstrumentDetailResponse {
  profile: InstrumentProfile;
  latest_quote: Quote | null;
}

export interface OhlcvBar extends Quote {
  bar_end: string;
  session_date: string;
  adjustment_version: string;
  is_complete: BinaryFlag;
}

export type PeriodType = 'quarter' | 'annual' | (string & {});
export type FundamentalMetricCode = 'revenue' | 'net_income_attributable' | (string & {});

export interface FundamentalFact {
  symbol: string;
  metric_code: FundamentalMetricCode;
  period_type: PeriodType;
  fiscal_period: string;
  period_start: string;
  period_end: string;
  published_at: string;
  published_at_known: BinaryFlag;
  currency: string;
  unit_code: string;
  dimensions: string;
  dimensions_hash: string;
  metric_value: string;
  data_revision: number;
}

export type RatioCode =
  | 'eps_ttm'
  | 'pe_ttm'
  | 'pb'
  | 'roe_ttm'
  | 'roa_ttm'
  | 'gross_margin_ttm'
  | 'net_margin_ttm'
  | 'revenue_growth_yoy'
  | 'net_income_growth_yoy';

export type RatioUnit = 'VND/share' | 'x' | '%';

export interface FinancialRatio {
  code: RatioCode;
  value: string | null;
  unit: RatioUnit;
  reason: string | null;
}

export interface RatiosResponse {
  symbol: string;
  as_of: string;
  data_status: DataStatus;
  formula_version: string;
  ratios: FinancialRatio[];
}

export type CorporateActionType = 'cash_dividend' | 'stock_dividend' | (string & {});

export interface CorporateAction {
  symbol: string;
  action_id: string;
  action_type: CorporateActionType;
  ex_date: string;
  record_date: string | null;
  payable_date: string | null;
  announced_at: string | null;
  split_numerator: string;
  split_denominator: string;
  cash_amount: string;
  currency: string;
  data_revision: number;
}

export interface HealthStatus {
  status: 'ok' | (string & {});
}

export interface ReadinessStatus {
  status: 'ready' | (string & {});
}
