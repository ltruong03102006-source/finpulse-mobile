import type {
  ConditionalOrderPayload,
  ExchangeCode,
  IntradayOrderItem,
  MatchedTradeTick,
  OrderBookData,
  OrderBookLevel,
  PriceTone,
} from '@/components/types/uiModels';
import {
  computePriceBands,
  stepPriceByTick,
} from '@/components/utils/vnMarketRules';

function resolveBookPriceTone(
  price: number,
  refPrice: number,
  ceilPrice: number | null,
  floorPrice: number | null
): PriceTone {
  if (ceilPrice !== null && price >= ceilPrice) return 'ceil';
  if (floorPrice !== null && price <= floorPrice) return 'floor';
  if (price > refPrice) return 'up';
  if (price < refPrice) return 'down';
  return 'ref';
}

function buildOrderBook(params: {
  symbol: string;
  exchange: ExchangeCode;
  refPrice: number;
  bestBidPrice: number;
  bestAskPrice: number;
  levelsCount: 3 | 10;
  baseLotVolume: number;
}): OrderBookData {
  const bands = computePriceBands(params.refPrice, params.exchange);
  const ceilPrice = bands?.ceiling ?? null;
  const floorPrice = bands?.floor ?? null;

  const bids: OrderBookLevel[] = [];
  const asks: OrderBookLevel[] = [];
  let totalBidVolume = 0;
  let totalAskVolume = 0;

  for (let i = 0; i < params.levelsCount; i++) {
    const bidPrice = stepPriceByTick(
      params.bestBidPrice,
      params.exchange,
      -i,
      { floorPrice, ceilPrice }
    );
    const bidVol = Math.round(params.baseLotVolume * (1.2 + i * 0.45) / 100) * 100;
    totalBidVolume += bidVol;
    bids.push({
      price: bidPrice,
      volume: bidVol,
      tone: resolveBookPriceTone(bidPrice, params.refPrice, ceilPrice, floorPrice),
    });

    const askPrice = stepPriceByTick(
      params.bestAskPrice,
      params.exchange,
      i,
      { floorPrice, ceilPrice }
    );
    const askVol = Math.round(params.baseLotVolume * (1.0 + i * 0.4) / 100) * 100;
    totalAskVolume += askVol;
    asks.push({
      price: askPrice,
      volume: askVol,
      tone: resolveBookPriceTone(askPrice, params.refPrice, ceilPrice, floorPrice),
    });
  }

  return {
    symbol: params.symbol,
    bids,
    asks,
    totalBidVolume,
    totalAskVolume,
  };
}

export const MOCK_ORDER_BOOKS_3_LEVELS: Record<string, OrderBookData> = {
  'HOSE:FPT': buildOrderBook({
    symbol: 'HOSE:FPT',
    exchange: 'HOSE',
    refPrice: 148000,
    bestBidPrice: 149500,
    bestAskPrice: 149600,
    levelsCount: 3,
    baseLotVolume: 14200,
  }),
  'HOSE:VNM': buildOrderBook({
    symbol: 'HOSE:VNM',
    exchange: 'HOSE',
    refPrice: 68200,
    bestBidPrice: 68500,
    bestAskPrice: 68600,
    levelsCount: 3,
    baseLotVolume: 18500,
  }),
  'HNX:IDC': buildOrderBook({
    symbol: 'HNX:IDC',
    exchange: 'HNX',
    refPrice: 54200,
    bestBidPrice: 53800,
    bestAskPrice: 53900,
    levelsCount: 3,
    baseLotVolume: 9600,
  }),
  'UPCOM:ACV': buildOrderBook({
    symbol: 'UPCOM:ACV',
    exchange: 'UPCOM',
    refPrice: 122000,
    bestBidPrice: 126400,
    bestAskPrice: 126500,
    levelsCount: 3,
    baseLotVolume: 3400,
  }),
};

export const MOCK_ORDER_BOOKS_10_LEVELS: Record<string, OrderBookData> = {
  'HOSE:FPT': buildOrderBook({
    symbol: 'HOSE:FPT',
    exchange: 'HOSE',
    refPrice: 148000,
    bestBidPrice: 149500,
    bestAskPrice: 149600,
    levelsCount: 10,
    baseLotVolume: 14200,
  }),
  'HOSE:VNM': buildOrderBook({
    symbol: 'HOSE:VNM',
    exchange: 'HOSE',
    refPrice: 68200,
    bestBidPrice: 68500,
    bestAskPrice: 68600,
    levelsCount: 10,
    baseLotVolume: 18500,
  }),
  'HNX:IDC': buildOrderBook({
    symbol: 'HNX:IDC',
    exchange: 'HNX',
    refPrice: 54200,
    bestBidPrice: 53800,
    bestAskPrice: 53900,
    levelsCount: 10,
    baseLotVolume: 9600,
  }),
  'HOSE:SSI': buildOrderBook({
    symbol: 'HOSE:SSI',
    exchange: 'HOSE',
    refPrice: 26500,
    bestBidPrice: 28350,
    bestAskPrice: 28350,
    levelsCount: 10,
    baseLotVolume: 52000,
  }),
};

function buildTwentyMatchedTrades(params: {
  symbol: string;
  exchange: ExchangeCode;
  refPrice: number;
  basePrice: number;
}): MatchedTradeTick[] {
  const bands = computePriceBands(params.refPrice, params.exchange);
  const ceilPrice = bands?.ceiling ?? null;
  const floorPrice = bands?.floor ?? null;
  const trades: MatchedTradeTick[] = [];

  for (let i = 0; i < 20; i++) {
    const secTotal = 14 * 3600 + 29 * 60 + 55 - i * 9;
    const hh = String(Math.floor(secTotal / 3600)).padStart(2, '0');
    const mm = String(Math.floor((secTotal % 3600) / 60)).padStart(2, '0');
    const ss = String(secTotal % 60).padStart(2, '0');

    const stepOffset = i % 4 === 0 ? 1 : i % 4 === 2 ? -1 : 0;
    const price = stepPriceByTick(params.basePrice, params.exchange, stepOffset, {
      floorPrice,
      ceilPrice,
    });
    const side: MatchedTradeTick['side'] =
      i === 19 ? 'ATO' : i === 0 ? 'M' : i % 3 === 1 ? 'B' : 'M';

    trades.push({
      id: `${params.symbol}-tick-${i + 1}`,
      time: `${hh}:${mm}:${ss}`,
      price,
      volume: ((i % 7) + 1) * 500 + (i % 3) * 200,
      side,
    });
  }

  return trades;
}

export const MOCK_TIME_AND_SALES_BY_SYMBOL: Record<string, MatchedTradeTick[]> = {
  'HOSE:FPT': buildTwentyMatchedTrades({
    symbol: 'HOSE:FPT',
    exchange: 'HOSE',
    refPrice: 148000,
    basePrice: 149500,
  }),
  'HOSE:VNM': buildTwentyMatchedTrades({
    symbol: 'HOSE:VNM',
    exchange: 'HOSE',
    refPrice: 68200,
    basePrice: 68600,
  }),
  'HNX:IDC': buildTwentyMatchedTrades({
    symbol: 'HNX:IDC',
    exchange: 'HNX',
    refPrice: 54200,
    basePrice: 53900,
  }),
  'UPCOM:ACV': buildTwentyMatchedTrades({
    symbol: 'UPCOM:ACV',
    exchange: 'UPCOM',
    refPrice: 122000,
    basePrice: 126500,
  }),
};

/**
 * Sample intraday order book covering all 5 Vietnam OrderStatus states:
 * PENDING, PARTIAL, FILLED, CANCELLED, REJECTED.
 */
export const MOCK_INTRADAY_ORDERS: IntradayOrderItem[] = [
  {
    id: 'ORD-20261215-001',
    symbol: 'HOSE:FPT',
    ticker: 'FPT',
    exchange: 'HOSE',
    subAccountCode: '06',
    side: 'BUY',
    orderType: 'LO',
    orderPrice: 149200,
    matchedPrice: null,
    quantity: 1000,
    matchedQty: 0,
    status: 'PENDING',
    placedAt: '14:22:18',
  },
  {
    id: 'ORD-20261215-002',
    symbol: 'HOSE:VNM',
    ticker: 'VNM',
    exchange: 'HOSE',
    subAccountCode: '01',
    side: 'BUY',
    orderType: 'LO',
    orderPrice: 68500,
    matchedPrice: 68500,
    quantity: 2000,
    matchedQty: 1200,
    status: 'PARTIAL',
    placedAt: '13:45:04',
  },
  {
    id: 'ORD-20261215-003',
    symbol: 'HOSE:SSI',
    ticker: 'SSI',
    exchange: 'HOSE',
    subAccountCode: '06',
    side: 'SELL',
    orderType: 'LO',
    orderPrice: 28350,
    matchedPrice: 28350,
    quantity: 5000,
    matchedQty: 5000,
    status: 'FILLED',
    placedAt: '10:31:49',
  },
  {
    id: 'ORD-20261215-004',
    symbol: 'HNX:IDC',
    ticker: 'IDC',
    exchange: 'HNX',
    subAccountCode: '01',
    side: 'BUY',
    orderType: 'MTL',
    orderPrice: 54000,
    matchedPrice: null,
    quantity: 1500,
    matchedQty: 0,
    status: 'CANCELLED',
    placedAt: '09:50:11',
  },
  {
    id: 'ORD-20261215-005',
    symbol: 'HOSE:NVL',
    ticker: 'NVL',
    exchange: 'HOSE',
    subAccountCode: '01',
    side: 'BUY',
    orderType: 'LO',
    orderPrice: 12500,
    matchedPrice: null,
    quantity: 1000,
    matchedQty: 0,
    status: 'REJECTED',
    rejectReason: 'Giá đặt vượt biên độ Trần/Sàn trong phiên.',
    placedAt: '09:16:02',
  },
];

export const MOCK_CONDITIONAL_ORDERS: Array<
  ConditionalOrderPayload & { id: string; status: 'ACTIVE' | 'TRIGGERED' }
> = [
  {
    id: 'COND-SL-01',
    symbol: 'HOSE:FPT',
    side: 'SELL',
    strategy: 'STOP_LOSS',
    triggerPrice: 144500,
    trailingDelta: 0,
    orderPrice: 144000,
    quantity: 500,
    validFrom: '2026-12-15',
    validTo: '2027-01-15',
    status: 'ACTIVE',
  },
  {
    id: 'COND-TP-02',
    symbol: 'HOSE:VNM',
    side: 'SELL',
    strategy: 'TAKE_PROFIT',
    triggerPrice: 72000,
    trailingDelta: 0,
    orderPrice: 71800,
    quantity: 800,
    validFrom: '2026-12-15',
    validTo: '2027-02-15',
    status: 'ACTIVE',
  },
  {
    id: 'COND-TR-03',
    symbol: 'HNX:IDC',
    side: 'SELL',
    strategy: 'TRAILING_STOP',
    triggerPrice: 53900,
    trailingDelta: 1500,
    orderPrice: 52400,
    quantity: 1000,
    validFrom: '2026-12-10',
    validTo: '2027-01-10',
    status: 'ACTIVE',
  },
];

export function getMockOrderBookForSymbol(params: {
  symbol: string;
  exchange: ExchangeCode;
  refPrice: number;
  currentPrice: number;
  levelsCount: 3 | 10;
}): OrderBookData {
  if (params.levelsCount === 3 && MOCK_ORDER_BOOKS_3_LEVELS[params.symbol]) {
    return MOCK_ORDER_BOOKS_3_LEVELS[params.symbol];
  }
  if (params.levelsCount === 10 && MOCK_ORDER_BOOKS_10_LEVELS[params.symbol]) {
    return MOCK_ORDER_BOOKS_10_LEVELS[params.symbol];
  }
  const bands = computePriceBands(params.refPrice, params.exchange);
  const ceilPrice = bands?.ceiling ?? null;
  const floorPrice = bands?.floor ?? null;
  const bestAsk = stepPriceByTick(params.currentPrice, params.exchange, 1, {
    floorPrice,
    ceilPrice,
  });
  return buildOrderBook({
    symbol: params.symbol,
    exchange: params.exchange,
    refPrice: params.refPrice,
    bestBidPrice: params.currentPrice,
    bestAskPrice: bestAsk,
    levelsCount: params.levelsCount,
    baseLotVolume: 12000,
  });
}

export function getMockTimeAndSalesForSymbol(params: {
  symbol: string;
  exchange: ExchangeCode;
  refPrice: number;
  currentPrice: number;
}): MatchedTradeTick[] {
  if (MOCK_TIME_AND_SALES_BY_SYMBOL[params.symbol]) {
    return MOCK_TIME_AND_SALES_BY_SYMBOL[params.symbol];
  }
  return buildTwentyMatchedTrades({
    symbol: params.symbol,
    exchange: params.exchange,
    refPrice: params.refPrice,
    basePrice: params.currentPrice,
  });
}
