import type { Quote } from './market';

export type StreamConnectionState =
  | 'LIVE'
  | 'CONNECTING'
  | 'RECONNECTING'
  | 'OFFLINE'
  | 'MOCK'
  | 'ERROR';

/**
 * VPBankS NEO OpenAPI WebSocket Contracts
 * Reference: D:\market\docs\VPBANKS_WS_DOCS.md (Section 6.1 & 6.2)
 */
export type VpbankChannel =
  | 'marketInfo'
  | 'marketSession'
  | 'marketVolume'
  | 'stockInfo';

export interface VpbankAuthRequest {
  action: 'auth';
  data: string;
}

export interface VpbankAuthSuccessResponse {
  type: 'auth';
  status: 'success';
  data: {
    username: string;
    channels: string[];
    connectionId: string;
  };
}

export interface VpbankAuthErrorResponse {
  type: 'auth';
  status: 'error';
  data: string;
}

export type VpbankAuthResponse =
  | VpbankAuthSuccessResponse
  | VpbankAuthErrorResponse;

export interface VpbankSubRequest {
  type: 'sub' | 'unsub';
  channel: VpbankChannel;
  listId: string[];
}

export interface VpbankStockInfoPayload {
  symbol: string;
  ceilingPrice?: number | string;
  floorPrice?: number | string;
  refPrice?: number | string;
  bidPrice1?: number | string | null;
  bidVol1?: number | string | null;
  bidPrice2?: number | string | null;
  bidVol2?: number | string | null;
  bidPrice3?: number | string | null;
  bidVol3?: number | string | null;
  askPrice1?: number | string | null;
  askVol1?: number | string | null;
  askPrice2?: number | string | null;
  askVol2?: number | string | null;
  askPrice3?: number | string | null;
  askVol3?: number | string | null;
  closePrice?: number | string;
  closeVol?: number | string;
  priceChange?: number | string;
  percentPriceChange?: number | string;
  openPrice?: number | string;
  highPrice?: number | string;
  lowPrice?: number | string;
  averagePrice?: number | string;
  totalTradingVolume?: number | string;
  totalTradingValue?: number | string;
  foreignBuyVolume?: number | string;
  foreignSellVolume?: number | string;
  foreignNetValue?: number | string;
  foreignRemain?: number | string;
  foreignRoom?: number | string;
}

export interface VpbankMarketInfoPayload {
  dateString: string;
  indexCode: string;
  indexValue: string;
  indexChange: number;
  indexTime: string;
  indexPercentChange: number;
  totalVolume: number;
  totalValue: number;
  marketStatus: string;
  advances: number;
  declines: number;
  noChange: number;
  numberOfCe: number;
  numberOfFl: number;
  marketCode: string;
}

export interface VpbankMarketSessionPayload {
  marketCode: string;
  rawMarketCode: string;
  marketStatus: string;
  rawMarketStatus: string;
  time: string;
}

export interface VpbankMarketVolumePayload {
  indexCode: string;
  indexValue: string;
  indexTime: string;
  totalVolume: number;
  volume: number;
}

/**
 * Mock scenario WebSocket message envelopes (scenarios/websocket-*.json)
 */
export type MockWsMessage =
  | { type: 'connected'; recovery: string }
  | { type: 'quote'; data: Quote }
  | { type: 'resync_required'; recovery: string };
