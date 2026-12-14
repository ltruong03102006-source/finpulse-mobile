import type {
  CorporateAction,
  CorporateActionsQueryParams,
  FundamentalFact,
  FundamentalsQueryParams,
  HealthStatus,
  InstrumentDetailResponse,
  InstrumentProfile,
  InstrumentQueryParams,
  MarketInterval,
  OhlcvBar,
  OhlcvQueryParams,
  PaginatedResponse,
  Quote,
  RatiosResponse,
  ReadinessStatus,
} from '@/types';

export interface IMarketApi {
  listInstruments(
    params?: InstrumentQueryParams
  ): Promise<PaginatedResponse<InstrumentProfile>>;
  getInstrumentDetail(symbol: string): Promise<InstrumentDetailResponse>;
  getQuotes(
    symbols: string[],
    interval?: MarketInterval
  ): Promise<PaginatedResponse<Quote>>;
  getOhlcv(params: OhlcvQueryParams): Promise<PaginatedResponse<OhlcvBar>>;
  getFundamentals(
    params: FundamentalsQueryParams
  ): Promise<PaginatedResponse<FundamentalFact>>;
  getRatios(symbol: string): Promise<RatiosResponse>;
  getCorporateActions(
    params?: CorporateActionsQueryParams
  ): Promise<PaginatedResponse<CorporateAction>>;
  getHealth(): Promise<HealthStatus>;
  getReadiness(): Promise<ReadinessStatus>;
}

export interface IVpbankWsService {
  connect(): void;
  disconnect(): void;
  subscribe(symbols: string[]): void;
  unsubscribe(symbols: string[]): void;
  syncSubscriptions(visibleSymbols: string[]): void;
  triggerMockResync(): void;
}
