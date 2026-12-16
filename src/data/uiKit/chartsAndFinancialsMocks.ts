import type {
  CandleDatum,
  FinancialBarDatum,
  FinancialMetricItem,
  FundamentalPeriodData,
  LineAreaPoint,
  ScoreHighlightChip,
} from '@/components/types/uiModels';
import { roundToValidTick } from '@/components/utils/vnMarketRules';

function generateCandleSeries(params: {
  exchange: 'HOSE' | 'HNX' | 'UPCOM';
  startPrice: number;
  baseVolume: number;
  barsCount: number;
  seed: number;
}): CandleDatum[] {
  const result: CandleDatum[] = [];
  const dates: string[] = [];
  const cursor = new Date('2026-12-14T02:00:00Z');
  while (dates.length < params.barsCount) {
    const day = cursor.getUTCDay();
    if (day !== 0 && day !== 6) {
      dates.unshift(cursor.toISOString().slice(0, 10));
    }
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }

  let prevClose = roundToValidTick(params.startPrice, params.exchange, 'nearest');
  for (let i = 0; i < dates.length; i++) {
    const drift =
      Math.sin((i + params.seed) * 0.42) * 0.014 +
      Math.cos((i + params.seed) * 0.17) * 0.008 +
      0.0018;
    const open = prevClose;
    const close = roundToValidTick(open * (1 + drift), params.exchange, 'nearest');
    const spreadHigh = Math.max(
      roundToValidTick(open * 0.009, params.exchange, 'up'),
      100
    );
    const spreadLow = Math.max(
      roundToValidTick(open * 0.008, params.exchange, 'up'),
      100
    );
    const high = Math.max(open, close) + spreadHigh;
    const low = Math.max(100, Math.min(open, close) - spreadLow);
    const volume = Math.round(
      params.baseVolume * (0.75 + ((i * 3 + params.seed) % 7) * 0.11)
    );

    result.push({
      time: dates[i],
      open,
      high,
      low,
      close,
      volume,
      isComplete: true,
    });
    prevClose = close;
  }

  return result;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function isMarketIndexCode(symbol: string): boolean {
  const clean = symbol.trim().toUpperCase();
  return (
    clean === 'VN-INDEX' ||
    clean === 'VN30' ||
    clean === 'HNX-INDEX' ||
    clean === 'UPCOM-INDEX'
  );
}

const INDEX_DEFAULT_QUOTES: Record<
  string,
  { targetClose: number; baseVolume: number; seed: number }
> = {
  'VN-INDEX': { targetClose: 1284.62, baseVolume: 720_000_000, seed: 11 },
  VN30: { targetClose: 1342.15, baseVolume: 295_000_000, seed: 17 },
  'HNX-INDEX': { targetClose: 229.48, baseVolume: 88_000_000, seed: 23 },
  'UPCOM-INDEX': { targetClose: 93.84, baseVolume: 46_000_000, seed: 31 },
};

function generateIndexCandleSeries(params: {
  targetClose: number;
  baseVolume: number;
  barsCount: number;
  seed: number;
  volatilityScale?: number;
}): CandleDatum[] {
  const result: CandleDatum[] = [];
  const dates: string[] = [];
  const cursor = new Date('2026-12-14T02:00:00Z');
  while (dates.length < params.barsCount) {
    const day = cursor.getUTCDay();
    if (day !== 0 && day !== 6) {
      dates.unshift(cursor.toISOString().slice(0, 10));
    }
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }

  const volScale = params.volatilityScale ?? 1;
  let prevClose = round2(params.targetClose * 0.945);
  for (let i = 0; i < dates.length; i++) {
    const isLast = i === dates.length - 1;
    const drift =
      (Math.sin((i + params.seed) * 0.44) * 0.0085 +
        Math.cos((i + params.seed) * 0.19) * 0.005 +
        0.0011) *
      volScale;
    const open = prevClose;
    const close = isLast
      ? round2(params.targetClose)
      : round2(Math.max(10, open * (1 + drift)));
    const wickUp = round2(Math.max(0.15, open * 0.0045 * volScale));
    const wickDown = round2(Math.max(0.15, open * 0.004 * volScale));
    const high = round2(Math.max(open, close) + wickUp);
    const low = round2(Math.max(10, Math.min(open, close) - wickDown));
    const volume = Math.round(
      params.baseVolume * (0.76 + ((i * 3 + params.seed) % 7) * 0.09)
    );

    result.push({
      time: dates[i],
      open,
      high,
      low,
      close,
      volume,
      isComplete: true,
    });
    prevClose = close;
  }

  return result;
}

/**
 * 60 trading-session OHLCV series rounded to valid exchange tick sizes
 * for CandlestickChart & technical analysis views (stocks & Vietnam market indices).
 */
export const MOCK_OHLCV_60_BARS: Record<string, CandleDatum[]> = {
  'VN-INDEX': generateIndexCandleSeries({
    targetClose: 1284.62,
    baseVolume: 720_000_000,
    barsCount: 60,
    seed: 11,
  }),
  VN30: generateIndexCandleSeries({
    targetClose: 1342.15,
    baseVolume: 295_000_000,
    barsCount: 60,
    seed: 17,
  }),
  'HNX-INDEX': generateIndexCandleSeries({
    targetClose: 229.48,
    baseVolume: 88_000_000,
    barsCount: 60,
    seed: 23,
  }),
  'UPCOM-INDEX': generateIndexCandleSeries({
    targetClose: 93.84,
    baseVolume: 46_000_000,
    barsCount: 60,
    seed: 31,
  }),
  'HOSE:VNM': generateCandleSeries({
    exchange: 'HOSE',
    startPrice: 63200,
    baseVolume: 2800000,
    barsCount: 60,
    seed: 2,
  }),
  'HOSE:FPT': generateCandleSeries({
    exchange: 'HOSE',
    startPrice: 136500,
    baseVolume: 4600000,
    barsCount: 60,
    seed: 5,
  }),
  'HOSE:SSI': generateCandleSeries({
    exchange: 'HOSE',
    startPrice: 24100,
    baseVolume: 21000000,
    barsCount: 60,
    seed: 9,
  }),
  'HNX:IDC': generateCandleSeries({
    exchange: 'HNX',
    startPrice: 51200,
    baseVolume: 1750000,
    barsCount: 60,
    seed: 4,
  }),
  'UPCOM:ACV': generateCandleSeries({
    exchange: 'UPCOM',
    startPrice: 114000,
    baseVolume: 880000,
    barsCount: 60,
    seed: 7,
  }),
};

function generateIntradayLine(
  refPrice: number,
  exchange: 'HOSE' | 'HNX' | 'UPCOM',
  driftBias: number
): { refPrice: number; points: LineAreaPoint[] } {
  const slots = [
    '09:00', '09:15', '09:30', '09:45', '10:00', '10:15', '10:30', '10:45',
    '11:00', '11:15', '11:30', '13:00', '13:15', '13:30', '13:45', '14:00',
    '14:15', '14:30', '14:45',
  ];

  const points: LineAreaPoint[] = slots.map((label, idx) => {
    const pct =
      idx === 0
        ? 0
        : driftBias * (idx / (slots.length - 1)) +
          Math.sin(idx * 0.7) * 0.004;
    return {
      label,
      value: roundToValidTick(refPrice * (1 + pct), exchange, 'nearest'),
    };
  });

  return { refPrice, points };
}

export const MOCK_INTRADAY_LINE_SERIES: Record<
  string,
  { refPrice: number; points: LineAreaPoint[] }
> = {
  'VN-INDEX': {
    refPrice: 1276.18,
    points: [
      { label: '09:00', value: 1276.18 },
      { label: '09:15', value: 1277.45 },
      { label: '09:30', value: 1278.9 },
      { label: '09:45', value: 1277.82 },
      { label: '10:00', value: 1279.15 },
      { label: '10:30', value: 1280.42 },
      { label: '11:00', value: 1281.3 },
      { label: '11:30', value: 1280.88 },
      { label: '13:00', value: 1281.6 },
      { label: '13:30', value: 1282.74 },
      { label: '14:00', value: 1283.12 },
      { label: '14:15', value: 1284.05 },
      { label: '14:30', value: 1283.9 },
      { label: '14:45', value: 1284.62 },
    ],
  },
  'HOSE:FPT': generateIntradayLine(148000, 'HOSE', 0.01),
  'HOSE:VNM': generateIntradayLine(68200, 'HOSE', 0.006),
  'HOSE:SSI': generateIntradayLine(26500, 'HOSE', 0.069),
  'HNX:IDC': generateIntradayLine(54200, 'HNX', -0.006),
};

export const MOCK_FINANCIAL_BAR_SERIES: Record<
  string,
  { quarterly: FinancialBarDatum[]; annual: FinancialBarDatum[] }
> = {
  'HOSE:FPT': {
    quarterly: [
      { period: 'Q4/25', revenue: 16_120_000_000_000, netIncome: 2_080_000_000_000 },
      { period: 'Q1/26', revenue: 15_450_000_000_000, netIncome: 2_120_000_000_000 },
      { period: 'Q2/26', revenue: 16_820_000_000_000, netIncome: 2_250_000_000_000 },
      { period: 'Q3/26', revenue: 17_400_000_000_000, netIncome: 2_340_000_000_000 },
    ],
    annual: [
      { period: '2023', revenue: 52_618_000_000_000, netIncome: 6_465_000_000_000 },
      { period: '2024', revenue: 62_849_000_000_000, netIncome: 7_849_000_000_000 },
      { period: '2025', revenue: 71_420_000_000_000, netIncome: 9_110_000_000_000 },
      { period: 'TTM', revenue: 75_890_000_000_000, netIncome: 9_890_000_000_000 },
    ],
  },
  'HOSE:VNM': {
    quarterly: [
      { period: 'Q4/25', revenue: 15_620_000_000_000, netIncome: 2_310_000_000_000 },
      { period: 'Q1/26', revenue: 14_850_000_000_000, netIncome: 2_210_000_000_000 },
      { period: 'Q2/26', revenue: 16_620_000_000_000, netIncome: 2_680_000_000_000 },
      { period: 'Q3/26', revenue: 16_180_000_000_000, netIncome: 2_540_000_000_000 },
    ],
    annual: [
      { period: '2023', revenue: 60_369_000_000_000, netIncome: 8_874_000_000_000 },
      { period: '2024', revenue: 61_783_000_000_000, netIncome: 9_392_000_000_000 },
      { period: '2025', revenue: 63_410_000_000_000, netIncome: 9_720_000_000_000 },
      { period: 'TTM', revenue: 63_270_000_000_000, netIncome: 9_740_000_000_000 },
    ],
  },
};

export const MOCK_EXTENDED_FINANCIAL_METRICS: Record<
  string,
  FinancialMetricItem[]
> = {
  'HOSE:FPT': [
    {
      code: 'PE',
      label: 'P/E (TTM)',
      value: 25.56,
      unit: 'x',
      description: 'Hệ số giá trên thu nhập 4 quý gần nhất',
      highlightTone: 'brand',
    },
    {
      code: 'PB',
      label: 'P/B',
      value: 6.4,
      unit: 'x',
      description: 'Hệ số giá trên giá trị sổ sách',
      highlightTone: 'neutral',
    },
    {
      code: 'EPS',
      label: 'EPS (TTM)',
      value: 5850,
      unit: 'đ',
      description: 'Lợi nhuận trên mỗi cổ phiếu',
      highlightTone: 'up',
    },
    {
      code: 'ROE',
      label: 'ROE (TTM)',
      value: 26.4,
      unit: '%',
      description: 'Tỷ suất sinh lời trên vốn chủ sở hữu',
      highlightTone: 'up',
    },
    {
      code: 'ROA',
      label: 'ROA (TTM)',
      value: 11.8,
      unit: '%',
      description: 'Tỷ suất sinh lời trên tổng tài sản',
      highlightTone: 'up',
    },
    {
      code: 'BETA',
      label: 'Beta',
      value: 0.92,
      description: 'Độ nhạy biến động so với VN-Index',
      highlightTone: 'neutral',
    },
    {
      code: 'FOREIGN_ROOM',
      label: 'Room ngoại còn lại',
      value: '2.15%',
      description: 'Tỷ lệ sở hữu khối ngoại tối đa 49.0% (hiện tại 46.85%)',
      highlightTone: 'brand',
    },
  ],
  'HOSE:VNM': [
    {
      code: 'PE',
      label: 'P/E (TTM)',
      value: 16.33,
      unit: 'x',
      description: 'Hệ số giá trên thu nhập 4 quý gần nhất',
      highlightTone: 'brand',
    },
    {
      code: 'PB',
      label: 'P/B',
      value: 3.1,
      unit: 'x',
      description: 'Hệ số giá trên giá trị sổ sách',
      highlightTone: 'neutral',
    },
    {
      code: 'EPS',
      label: 'EPS (TTM)',
      value: 4200,
      unit: 'đ',
      description: 'Lợi nhuận trên mỗi cổ phiếu',
      highlightTone: 'up',
    },
    {
      code: 'ROE',
      label: 'ROE (TTM)',
      value: 19.8,
      unit: '%',
      description: 'Tỷ suất sinh lời trên vốn chủ sở hữu',
      highlightTone: 'up',
    },
    {
      code: 'ROA',
      label: 'ROA (TTM)',
      value: 12.4,
      unit: '%',
      description: 'Tỷ suất sinh lời trên tổng tài sản',
      highlightTone: 'up',
    },
    {
      code: 'BETA',
      label: 'Beta',
      value: 0.64,
      description: 'Độ nhạy biến động so với VN-Index',
      highlightTone: 'neutral',
    },
    {
      code: 'FOREIGN_ROOM',
      label: 'Room ngoại còn lại',
      value: '48.20%',
      description: 'Đã nới room ngoại tối đa 100%',
      highlightTone: 'up',
    },
  ],
};

export const MOCK_FUNDAMENTAL_PERIODS: Record<string, FundamentalPeriodData[]> = {
  'HOSE:FPT': [
    {
      fiscalPeriod: '2026-Q3',
      revenue: 17_400_000_000_000,
      netIncome: 2_340_000_000_000,
      publishedAt: '2026-10-24T09:00:00Z',
      publishedKnown: true,
    },
    {
      fiscalPeriod: '2026-Q2',
      revenue: 16_820_000_000_000,
      netIncome: 2_250_000_000_000,
      publishedAt: '2026-07-24T09:00:00Z',
      publishedKnown: true,
    },
    {
      fiscalPeriod: '2026-Q1',
      revenue: 15_450_000_000_000,
      netIncome: 2_120_000_000_000,
      publishedAt: '2026-04-22T09:00:00Z',
      publishedKnown: true,
    },
  ],
  'HOSE:VNM': [
    {
      fiscalPeriod: '2026-Q2',
      revenue: 16_620_000_000_000,
      netIncome: 2_680_000_000_000,
      publishedAt: '2026-07-29T09:00:00Z',
      publishedKnown: true,
    },
    {
      fiscalPeriod: '2026-Q1',
      revenue: 14_850_000_000_000,
      netIncome: 2_210_000_000_000,
      publishedAt: '2026-04-28T09:00:00Z',
      publishedKnown: true,
    },
  ],
};

export const MOCK_FUNDAMENTAL_BADGES: Record<string, ScoreHighlightChip[]> = {
  'HOSE:FPT': [
    { key: 'roe', label: 'ROE > 25%', tone: 'up' },
    { key: 'growth', label: 'LNST +21.2% YoY', tone: 'up' },
    { key: 'tech', label: 'Đầu ngành CNTT', tone: 'brand' },
  ],
  'HOSE:VNM': [
    { key: 'div', label: 'Cổ tức tiền đều đặn', tone: 'up' },
    { key: 'cash', label: 'Tiền mặt ròng cao', tone: 'brand' },
    { key: 'low-beta', label: 'Phòng thủ (Beta 0.64)', tone: 'muted' },
  ],
};

export function getMockOhlcvBars(
  symbol: string,
  fallbackPrice = 50_000,
  exchange: 'HOSE' | 'HNX' | 'UPCOM' = 'HOSE'
): CandleDatum[] {
  const upper = symbol.trim().toUpperCase();
  if (MOCK_OHLCV_60_BARS[symbol]) {
    return MOCK_OHLCV_60_BARS[symbol];
  }
  if (MOCK_OHLCV_60_BARS[upper]) {
    return MOCK_OHLCV_60_BARS[upper];
  }
  if (isMarketIndexCode(upper)) {
    const meta = INDEX_DEFAULT_QUOTES[upper] ?? {
      targetClose: fallbackPrice > 10 ? fallbackPrice : 1200,
      baseVolume: 450_000_000,
      seed: upper.length * 5,
    };
    return generateIndexCandleSeries({
      targetClose: meta.targetClose,
      baseVolume: meta.baseVolume,
      barsCount: 60,
      seed: meta.seed,
    });
  }
  return generateCandleSeries({
    exchange,
    startPrice: Math.max(1000, Math.round(fallbackPrice * 0.92)),
    baseVolume: 3_500_000,
    barsCount: 60,
    seed: symbol.length * 3,
  });
}

function toYmdLocal(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getMockOhlcvBarsForTimeframe(
  symbol: string,
  fallbackPrice = 50_000,
  exchange: 'HOSE' | 'HNX' | 'UPCOM' = 'HOSE',
  timeframe = '1D'
): CandleDatum[] {
  const base = getMockOhlcvBars(symbol, fallbackPrice, exchange);
  const upper = symbol.trim().toUpperCase();
  const isIndex = isMarketIndexCode(upper);
  const idxMeta = INDEX_DEFAULT_QUOTES[upper];

  switch (timeframe) {
    case '1m':
      return base.slice(-18);
    case '5m':
      return base.slice(-24);
    case '15m':
      return base.slice(-30);
    case '1h':
    case '1H':
      return base.slice(-40);
    case 'W':
    case '1W':
      if (isIndex && idxMeta) {
        return generateIndexCandleSeries({
          targetClose: idxMeta.targetClose,
          baseVolume: Math.round(idxMeta.baseVolume * 4.5),
          barsCount: 54,
          seed: idxMeta.seed + 2,
          volatilityScale: 1.5,
        });
      }
      return generateCandleSeries({
        exchange,
        startPrice: Math.max(1000, Math.round(fallbackPrice * 0.84)),
        baseVolume: 14_500_000,
        barsCount: 54,
        seed: symbol.length * 5 + 2,
      });
    case '1M':
      if (isIndex && idxMeta) {
        return generateIndexCandleSeries({
          targetClose: idxMeta.targetClose,
          baseVolume: Math.round(idxMeta.baseVolume * 18),
          barsCount: 24,
          seed: idxMeta.seed + 5,
          volatilityScale: 2.1,
        });
      }
      return generateCandleSeries({
        exchange,
        startPrice: Math.max(1000, Math.round(fallbackPrice * 0.72)),
        baseVolume: 48_000_000,
        barsCount: 24,
        seed: symbol.length * 7 + 3,
      });
    case '1Y':
      if (isIndex && idxMeta) {
        return generateIndexCandleSeries({
          targetClose: idxMeta.targetClose,
          baseVolume: Math.round(idxMeta.baseVolume * 65),
          barsCount: 16,
          seed: idxMeta.seed + 9,
          volatilityScale: 2.8,
        });
      }
      return generateCandleSeries({
        exchange,
        startPrice: Math.max(1000, Math.round(fallbackPrice * 0.58)),
        baseVolume: 180_000_000,
        barsCount: 16,
        seed: symbol.length * 11 + 1,
      });
    case 'D':
    case '1D':
    default:
      return base;
  }
}

export function getMockOhlcvBarsForRange(params: {
  symbol: string;
  fallbackPrice?: number;
  exchange?: 'HOSE' | 'HNX' | 'UPCOM';
  fromDate: Date;
  toDate: Date;
}): CandleDatum[] {
  const {
    symbol,
    fallbackPrice = 50_000,
    exchange = 'HOSE',
    fromDate,
    toDate,
  } = params;
  const fromYmd = toYmdLocal(fromDate);
  const toYmd = toYmdLocal(toDate);

  const base = getMockOhlcvBars(symbol, fallbackPrice, exchange);
  const filtered = base.filter((b) => b.time >= fromYmd && b.time <= toYmd);
  if (filtered.length >= 2) {
    return filtered;
  }

  // Safe deterministic fallback when mock 60-bar dates don't cover the selected range
  const startDay = new Date(
    fromDate.getFullYear(),
    fromDate.getMonth(),
    fromDate.getDate()
  );
  const endDay = new Date(
    toDate.getFullYear(),
    toDate.getMonth(),
    toDate.getDate()
  );
  const diffDays = Math.max(
    1,
    Math.round((endDay.getTime() - startDay.getTime()) / 86_400_000) + 1
  );
  const count = Math.min(60, Math.max(10, diffDays));
  const generated = generateCandleSeries({
    exchange,
    startPrice: Math.max(1000, Math.round(fallbackPrice * 0.91)),
    baseVolume: 3_200_000,
    barsCount: count,
    seed: symbol.length * 4 + diffDays,
  });

  return generated.map((bar, idx) => {
    const offsetDays =
      count <= 1
        ? 0
        : Math.round((idx / (count - 1)) * Math.max(0, diffDays - 1));
    const d = new Date(
      startDay.getFullYear(),
      startDay.getMonth(),
      startDay.getDate() + offsetDays
    );
    return {
      ...bar,
      time: toYmdLocal(d),
    };
  });
}

export function getMockIntradayLine(
  symbol: string,
  refPrice = 50_000,
  exchange: 'HOSE' | 'HNX' | 'UPCOM' = 'HOSE',
  currentPrice?: number
): { refPrice: number; points: LineAreaPoint[] } {
  if (MOCK_INTRADAY_LINE_SERIES[symbol]) {
    return MOCK_INTRADAY_LINE_SERIES[symbol];
  }
  const bias =
    currentPrice && refPrice > 0 ? (currentPrice - refPrice) / refPrice : 0.012;
  return generateIntradayLine(refPrice, exchange, bias);
}

export function getMockFinancialBars(symbol: string) {
  return (
    MOCK_FINANCIAL_BAR_SERIES[symbol] ?? MOCK_FINANCIAL_BAR_SERIES['HOSE:FPT']
  );
}

export function getMockFinancialMetrics(symbol: string): FinancialMetricItem[] {
  return (
    MOCK_EXTENDED_FINANCIAL_METRICS[symbol] ??
    MOCK_EXTENDED_FINANCIAL_METRICS['HOSE:FPT']
  );
}

export function getMockFundamentalPeriods(
  symbol: string
): FundamentalPeriodData[] {
  return (
    MOCK_FUNDAMENTAL_PERIODS[symbol] ?? MOCK_FUNDAMENTAL_PERIODS['HOSE:FPT']
  );
}

export function getMockFundamentalBadges(symbol: string): ScoreHighlightChip[] {
  return MOCK_FUNDAMENTAL_BADGES[symbol] ?? MOCK_FUNDAMENTAL_BADGES['HOSE:FPT'];
}
