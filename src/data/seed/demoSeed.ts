import type {
  ExchangeCode,
  TickerRowData,
} from '@/components/types/uiModels';
import {
  computePriceBands,
  normalizeExchangeCode,
  roundToValidTick,
} from '@/components/utils/vnMarketRules';
import type {
  CorporateAction,
  FundamentalFact,
  InstrumentProfile,
  LiveQuote,
  OhlcvBar,
  Quote,
  RatiosResponse,
} from '@/types';

/**
 * Deterministic Demo Seed extensions used only when `dataSourceMode === 'demo_seed'`.
 * Original values and bar counts for HOSE:VNM (24 bars), HOSE:FPT (24 bars),
 * and edge-case UPCOM:ABC (no quote) are preserved verbatim for milestone verification.
 */

export const DEMO_EXTRA_PROFILES: InstrumentProfile[] = [
  {
    symbol: 'HOSE:VIC',
    company_name: 'Vingroup JSC',
    instrument_type: 'stock',
    exchange_code: 'HOSE',
    country_code: 'VN',
    currency: 'VND',
    sector: 'Real Estate',
    industry: 'Real Estate Development',
    website: 'https://vingroup.net',
    listing_status: 'listed',
    profile_as_of: '2026-12-14',
    data_revision: 1,
  },
  {
    symbol: 'HOSE:SSI',
    company_name: 'Công ty Cổ phần Chứng khoán SSI',
    instrument_type: 'stock',
    exchange_code: 'HOSE',
    country_code: 'VN',
    currency: 'VND',
    sector: 'Financials',
    industry: 'Brokerage & Capital Markets',
    website: 'https://www.ssi.com.vn',
    listing_status: 'listed',
    profile_as_of: '2026-12-14',
    data_revision: 1,
  },
  {
    symbol: 'HOSE:HPG',
    company_name: 'Công ty Cổ phần Tập đoàn Hòa Phát',
    instrument_type: 'stock',
    exchange_code: 'HOSE',
    country_code: 'VN',
    currency: 'VND',
    sector: 'Materials',
    industry: 'Steel & Metals',
    website: 'https://www.hoaphat.com.vn',
    listing_status: 'listed',
    profile_as_of: '2026-12-14',
    data_revision: 1,
  },
  {
    symbol: 'HOSE:NVL',
    company_name: 'Công ty Cổ phần Tập đoàn Đầu tư Địa ốc No Va',
    instrument_type: 'stock',
    exchange_code: 'HOSE',
    country_code: 'VN',
    currency: 'VND',
    sector: 'Real Estate',
    industry: 'Residential Property',
    website: 'https://www.novaland.com.vn',
    listing_status: 'listed',
    profile_as_of: '2026-12-14',
    data_revision: 1,
  },
  {
    symbol: 'HNX:PVS',
    company_name: 'Tổng Công ty Cổ phần Dịch vụ Kỹ thuật Dầu khí Việt Nam',
    instrument_type: 'stock',
    exchange_code: 'HNX',
    country_code: 'VN',
    currency: 'VND',
    sector: 'Energy',
    industry: 'Oil & Gas Services',
    website: 'https://www.ptsc.com.vn',
    listing_status: 'listed',
    profile_as_of: '2026-12-14',
    data_revision: 1,
  },
  {
    symbol: 'UPCOM:ACV',
    company_name:
      'Tổng Công ty Cảng hàng không Việt Nam - Công ty Cổ phần Hạ tầng Hàng không Quốc tế',
    instrument_type: 'stock',
    exchange_code: 'UPCOM',
    country_code: 'VN',
    currency: 'VND',
    sector: 'Industrials',
    industry: 'Airport Infrastructure',
    website: 'https://www.vietnamairport.vn',
    listing_status: 'listed',
    profile_as_of: '2026-12-14',
    data_revision: 1,
  },
  {
    symbol: 'UPCOM:ABC',
    company_name: 'Example Listed Company',
    instrument_type: 'stock',
    exchange_code: 'UPCOM',
    country_code: 'VN',
    currency: 'VND',
    sector: 'Industrials',
    industry: 'Diversified Industrials',
    website: '',
    listing_status: 'listed',
    profile_as_of: '2026-12-14',
    data_revision: 1,
  },
];

function makeLiveSeedQuote(params: {
  symbol: string;
  exchange: ExchangeCode;
  refPrice: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}): LiveQuote {
  const bands = computePriceBands(params.refPrice, params.exchange);
  const diff = params.close - params.refPrice;
  const pct = params.refPrice > 0 ? (diff / params.refPrice) * 100 : 0;
  return {
    symbol: params.symbol,
    interval: '1d',
    bar_start: '2026-12-14T02:00:00Z',
    price_basis: 'unadjusted',
    currency: 'VND',
    open: String(params.open),
    high: String(params.high),
    low: String(params.low),
    close: String(params.close),
    volume: String(params.volume),
    refPrice: String(params.refPrice),
    ceilingPrice: bands ? String(bands.ceiling) : undefined,
    floorPrice: bands ? String(bands.floor) : undefined,
    priceChange: String(diff),
    percentPriceChange: pct.toFixed(2),
    source: 'snapshot',
    data_revision: 1,
  };
}

export const DEMO_SEED_QUOTES: Record<string, LiveQuote> = {
  'HNX:IDC': makeLiveSeedQuote({
    symbol: 'HNX:IDC',
    exchange: 'HNX',
    refPrice: 54200,
    open: 54200,
    high: 54900,
    low: 53700,
    close: 53900,
    volume: 1840000,
  }),
  'HOSE:VIC': makeLiveSeedQuote({
    symbol: 'HOSE:VIC',
    exchange: 'HOSE',
    refPrice: 41500,
    open: 41500,
    high: 42300,
    low: 41400,
    close: 42100,
    volume: 4210000,
  }),
  // Ceiling (tím) on HOSE (+6.98%)
  'HOSE:SSI': makeLiveSeedQuote({
    symbol: 'HOSE:SSI',
    exchange: 'HOSE',
    refPrice: 26500,
    open: 26800,
    high: 28350,
    low: 26700,
    close: 28350,
    volume: 24850000,
  }),
  // Reference (vàng) on HOSE (0.00%)
  'HOSE:HPG': makeLiveSeedQuote({
    symbol: 'HOSE:HPG',
    exchange: 'HOSE',
    refPrice: 27200,
    open: 27300,
    high: 27500,
    low: 27000,
    close: 27200,
    volume: 18940000,
  }),
  // Floor (xanh lơ) on HOSE (-6.82%)
  'HOSE:NVL': makeLiveSeedQuote({
    symbol: 'HOSE:NVL',
    exchange: 'HOSE',
    refPrice: 11000,
    open: 10850,
    high: 10900,
    low: 10250,
    close: 10250,
    volume: 31420000,
  }),
  // Down (đỏ) on HNX
  'HNX:PVS': makeLiveSeedQuote({
    symbol: 'HNX:PVS',
    exchange: 'HNX',
    refPrice: 36500,
    open: 36500,
    high: 36700,
    low: 35600,
    close: 35800,
    volume: 3120000,
  }),
  // Up (xanh lá) on UPCOM with long company name for 1-line ellipsis test
  'UPCOM:ACV': makeLiveSeedQuote({
    symbol: 'UPCOM:ACV',
    exchange: 'UPCOM',
    refPrice: 122000,
    open: 122500,
    high: 127400,
    low: 122000,
    close: 126500,
    volume: 945000,
  }),
};

export interface SymbolReferenceMeta {
  refPrice: number;
  ceilPrice: number;
  floorPrice: number;
  sparklinePoints: number[];
}

export const DEMO_SYMBOL_META: Record<string, SymbolReferenceMeta> = {
  'HOSE:VNM': {
    refPrice: 68200,
    ceilPrice: computePriceBands(68200, 'HOSE')?.ceiling ?? 72900,
    floorPrice: computePriceBands(68200, 'HOSE')?.floor ?? 63500,
    sparklinePoints: [68200, 68100, 68300, 68400, 68300, 68500, 68600],
  },
  'HOSE:FPT': {
    refPrice: 148000,
    ceilPrice: computePriceBands(148000, 'HOSE')?.ceiling ?? 158300,
    floorPrice: computePriceBands(148000, 'HOSE')?.floor ?? 137700,
    sparklinePoints: [148000, 148200, 148600, 148400, 149000, 149200, 149500],
  },
  'HNX:IDC': {
    refPrice: 54200,
    ceilPrice: computePriceBands(54200, 'HNX')?.ceiling ?? 59600,
    floorPrice: computePriceBands(54200, 'HNX')?.floor ?? 48800,
    sparklinePoints: [54200, 54400, 54300, 54100, 54000, 53800, 53900],
  },
  'HOSE:VIC': {
    refPrice: 41500,
    ceilPrice: computePriceBands(41500, 'HOSE')?.ceiling ?? 44400,
    floorPrice: computePriceBands(41500, 'HOSE')?.floor ?? 38600,
    sparklinePoints: [41500, 41550, 41700, 41850, 41950, 42000, 42100],
  },
  'HOSE:SSI': {
    refPrice: 26500,
    ceilPrice: computePriceBands(26500, 'HOSE')?.ceiling ?? 28350,
    floorPrice: computePriceBands(26500, 'HOSE')?.floor ?? 24650,
    sparklinePoints: [26500, 26900, 27300, 27650, 27950, 28200, 28350],
  },
  'HOSE:HPG': {
    refPrice: 27200,
    ceilPrice: computePriceBands(27200, 'HOSE')?.ceiling ?? 29100,
    floorPrice: computePriceBands(27200, 'HOSE')?.floor ?? 25300,
    sparklinePoints: [27200, 27250, 27300, 27150, 27200, 27250, 27200],
  },
  'HOSE:NVL': {
    refPrice: 11000,
    ceilPrice: computePriceBands(11000, 'HOSE')?.ceiling ?? 11750,
    floorPrice: computePriceBands(11000, 'HOSE')?.floor ?? 10250,
    sparklinePoints: [11000, 10850, 10700, 10550, 10400, 10300, 10250],
  },
  'HNX:PVS': {
    refPrice: 36500,
    ceilPrice: computePriceBands(36500, 'HNX')?.ceiling ?? 40100,
    floorPrice: computePriceBands(36500, 'HNX')?.floor ?? 32900,
    sparklinePoints: [36500, 36400, 36200, 36100, 35900, 35700, 35800],
  },
  'UPCOM:ACV': {
    refPrice: 122000,
    ceilPrice: computePriceBands(122000, 'UPCOM')?.ceiling ?? 140300,
    floorPrice: computePriceBands(122000, 'UPCOM')?.floor ?? 103700,
    sparklinePoints: [122000, 122800, 123600, 124400, 125200, 126000, 126500],
  },
};

/**
 * Maps an existing InstrumentProfile + Quote/LiveQuote to a UI Kit TickerRowData
 * without mutating any legacy store/API contracts.
 */
export function mapProfileAndQuoteToTickerRow(
  profile: InstrumentProfile,
  quote: Quote | LiveQuote | null | undefined,
  options?: { isWatched?: boolean; sparklinePoints?: number[] }
): TickerRowData {
  const ticker = profile.symbol.includes(':')
    ? profile.symbol.split(':')[1]
    : profile.symbol;
  const exchange = normalizeExchangeCode(profile.exchange_code);
  const live = quote as LiveQuote | null | undefined;
  const meta = DEMO_SYMBOL_META[profile.symbol];

  const closeNum = quote ? Number(quote.close) : null;
  const refNum = live?.refPrice
    ? Number(live.refPrice)
    : meta?.refPrice ?? (quote ? Number(quote.open) : null);

  const computedBands =
    refNum && refNum > 0 ? computePriceBands(refNum, exchange) : null;

  const ceilNum = live?.ceilingPrice
    ? Number(live.ceilingPrice)
    : meta?.ceilPrice ?? computedBands?.ceiling ?? null;
  const floorNum = live?.floorPrice
    ? Number(live.floorPrice)
    : meta?.floorPrice ?? computedBands?.floor ?? null;

  const changeNum =
    closeNum !== null && refNum !== null && Number.isFinite(closeNum) && Number.isFinite(refNum)
      ? closeNum - refNum
      : null;
  const changePct =
    changeNum !== null && refNum !== null && refNum > 0
      ? Number(((changeNum / refNum) * 100).toFixed(2))
      : null;

  return {
    symbol: profile.symbol,
    ticker,
    exchange,
    companyName: profile.company_name,
    sector: profile.sector,
    price: closeNum,
    refPrice: refNum,
    ceilPrice: ceilNum,
    floorPrice: floorNum,
    change: changeNum,
    changePercent: changePct,
    volume: quote ? Number(quote.volume) : null,
    isWatched: options?.isWatched,
    previousPrice: refNum,
    sparklinePoints: options?.sparklinePoints ?? meta?.sparklinePoints,
  };
}

function buildHistoricalBars(
  symbol: string,
  baseClose: number,
  baseVolume: number,
  seedOffset: number,
  sessionCount = 21
): OhlcvBar[] {
  const bars: OhlcvBar[] = [];
  const exchange = symbol.includes(':') ? symbol.split(':')[0] : 'HOSE';
  const tradingDates: string[] = [];

  // Deterministic weekdays prior to 2026-12-10
  const cursor = new Date('2026-12-09T02:00:00Z');
  while (tradingDates.length < sessionCount) {
    const day = cursor.getUTCDay();
    if (day !== 0 && day !== 6) {
      tradingDates.unshift(cursor.toISOString().slice(0, 10));
    }
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }

  let prevClose = roundToValidTick(baseClose * 0.96, exchange, 'nearest');
  for (let i = 0; i < tradingDates.length; i++) {
    const date = tradingDates[i];
    const wave = Math.sin((i + seedOffset) * 0.65) * 0.012 + 0.002;
    const open = prevClose;
    const close = roundToValidTick(open * (1 + wave), exchange, 'nearest');
    const high =
      Math.max(open, close) +
      roundToValidTick(open * 0.008, exchange, 'nearest');
    const low =
      Math.min(open, close) -
      roundToValidTick(open * 0.007, exchange, 'nearest');
    const volume = Math.round(
      baseVolume * (0.8 + ((i + seedOffset) % 5) * 0.12)
    );

    bars.push({
      symbol,
      interval: '1d',
      bar_start: `${date}T02:00:00Z`,
      bar_end: `${date}T09:00:00Z`,
      session_date: date,
      price_basis: 'unadjusted',
      adjustment_version: '',
      currency: 'VND',
      open: String(open),
      high: String(high),
      low: String(low),
      close: String(close),
      volume: String(volume),
      is_complete: 1,
      data_revision: 1,
    });
    prevClose = close;
  }
  return bars;
}

// IMPORTANT: Keep HOSE:VNM (21 + 3 official = 24) and HOSE:FPT (21 + 3 = 24)
// counts unchanged to preserve existing milestone verification suites.
export const DEMO_SEED_EXTRA_OHLCV: Record<string, OhlcvBar[]> = {
  'HOSE:VNM': buildHistoricalBars('HOSE:VNM', 67400, 2600000, 1, 21),
  'HOSE:FPT': [
    ...buildHistoricalBars('HOSE:FPT', 148000, 4400000, 3, 21),
    {
      symbol: 'HOSE:FPT',
      interval: '1d',
      bar_start: '2026-12-10T02:00:00Z',
      bar_end: '2026-12-10T09:00:00Z',
      session_date: '2026-12-10',
      price_basis: 'unadjusted',
      adjustment_version: '',
      currency: 'VND',
      open: '146200',
      high: '147800',
      low: '145500',
      close: '147200',
      volume: '4650000',
      is_complete: 1,
      data_revision: 1,
    },
    {
      symbol: 'HOSE:FPT',
      interval: '1d',
      bar_start: '2026-12-11T02:00:00Z',
      bar_end: '2026-12-11T09:00:00Z',
      session_date: '2026-12-11',
      price_basis: 'unadjusted',
      adjustment_version: '',
      currency: 'VND',
      open: '147200',
      high: '148500',
      low: '146900',
      close: '148000',
      volume: '4890000',
      is_complete: 1,
      data_revision: 1,
    },
    {
      symbol: 'HOSE:FPT',
      interval: '1d',
      bar_start: '2026-12-14T02:00:00Z',
      bar_end: '2026-12-14T09:00:00Z',
      session_date: '2026-12-14',
      price_basis: 'unadjusted',
      adjustment_version: '',
      currency: 'VND',
      open: '148000',
      high: '150200',
      low: '147500',
      close: '149500',
      volume: '5120000',
      is_complete: 1,
      data_revision: 1,
    },
  ],
  'HNX:IDC': [
    ...buildHistoricalBars('HNX:IDC', 54200, 1650000, 5, 21),
    {
      symbol: 'HNX:IDC',
      interval: '1d',
      bar_start: '2026-12-14T02:00:00Z',
      bar_end: '2026-12-14T09:00:00Z',
      session_date: '2026-12-14',
      price_basis: 'unadjusted',
      adjustment_version: '',
      currency: 'VND',
      open: '54200',
      high: '54900',
      low: '53700',
      close: '53900',
      volume: '1840000',
      is_complete: 1,
      data_revision: 1,
    },
  ],
  'HOSE:VIC': [
    ...buildHistoricalBars('HOSE:VIC', 41500, 3800000, 7, 21),
    {
      symbol: 'HOSE:VIC',
      interval: '1d',
      bar_start: '2026-12-14T02:00:00Z',
      bar_end: '2026-12-14T09:00:00Z',
      session_date: '2026-12-14',
      price_basis: 'unadjusted',
      adjustment_version: '',
      currency: 'VND',
      open: '41500',
      high: '42300',
      low: '41400',
      close: '42100',
      volume: '4210000',
      is_complete: 1,
      data_revision: 1,
    },
  ],
  'HOSE:SSI': buildHistoricalBars('HOSE:SSI', 28350, 18500000, 9, 24),
  'HOSE:HPG': buildHistoricalBars('HOSE:HPG', 27200, 16400000, 11, 24),
  'HOSE:NVL': buildHistoricalBars('HOSE:NVL', 10250, 22400000, 13, 24),
  'HNX:PVS': buildHistoricalBars('HNX:PVS', 35800, 2900000, 15, 24),
  'UPCOM:ACV': buildHistoricalBars('UPCOM:ACV', 126500, 820000, 17, 24),
};

export const DEMO_SEED_RATIOS: Record<string, RatiosResponse> = {
  'HOSE:FPT': {
    symbol: 'HOSE:FPT',
    as_of: '2026-12-14T09:00:00Z',
    data_status: 'available',
    formula_version: 'v1',
    ratios: [
      { code: 'eps_ttm', value: '5850', unit: 'VND/share', reason: null },
      { code: 'pe_ttm', value: '25.56', unit: 'x', reason: null },
      { code: 'pb', value: '6.40', unit: 'x', reason: null },
      { code: 'roe_ttm', value: '26.4', unit: '%', reason: null },
      { code: 'roa_ttm', value: '11.8', unit: '%', reason: null },
      { code: 'gross_margin_ttm', value: '38.5', unit: '%', reason: null },
      { code: 'net_margin_ttm', value: '13.4', unit: '%', reason: null },
      { code: 'revenue_growth_yoy', value: '19.6', unit: '%', reason: null },
      { code: 'net_income_growth_yoy', value: '21.2', unit: '%', reason: null },
    ],
  },
  'HNX:IDC': {
    symbol: 'HNX:IDC',
    as_of: '2026-12-14T09:00:00Z',
    data_status: 'available',
    formula_version: 'v1',
    ratios: [
      { code: 'eps_ttm', value: '4900', unit: 'VND/share', reason: null },
      { code: 'pe_ttm', value: '11.00', unit: 'x', reason: null },
      { code: 'pb', value: '2.65', unit: 'x', reason: null },
      { code: 'roe_ttm', value: '24.1', unit: '%', reason: null },
      { code: 'roa_ttm', value: '9.8', unit: '%', reason: null },
      { code: 'gross_margin_ttm', value: '34.0', unit: '%', reason: null },
      { code: 'net_margin_ttm', value: '18.2', unit: '%', reason: null },
      { code: 'revenue_growth_yoy', value: '11.4', unit: '%', reason: null },
      { code: 'net_income_growth_yoy', value: '14.5', unit: '%', reason: null },
    ],
  },
  'HOSE:VIC': {
    symbol: 'HOSE:VIC',
    as_of: '2026-12-14T09:00:00Z',
    data_status: 'available',
    formula_version: 'v1',
    ratios: [
      { code: 'eps_ttm', value: '1850', unit: 'VND/share', reason: null },
      { code: 'pe_ttm', value: '22.76', unit: 'x', reason: null },
      { code: 'pb', value: '1.35', unit: 'x', reason: null },
      { code: 'roe_ttm', value: '6.2', unit: '%', reason: null },
      { code: 'roa_ttm', value: '1.4', unit: '%', reason: null },
      { code: 'gross_margin_ttm', value: '21.5', unit: '%', reason: null },
      { code: 'net_margin_ttm', value: '4.1', unit: '%', reason: null },
      { code: 'revenue_growth_yoy', value: '8.9', unit: '%', reason: null },
      { code: 'net_income_growth_yoy', value: '-3.2', unit: '%', reason: null },
    ],
  },
  'HOSE:SSI': {
    symbol: 'HOSE:SSI',
    as_of: '2026-12-14T09:00:00Z',
    data_status: 'available',
    formula_version: 'v1',
    ratios: [
      { code: 'eps_ttm', value: '1720', unit: 'VND/share', reason: null },
      { code: 'pe_ttm', value: '16.48', unit: 'x', reason: null },
      { code: 'pb', value: '2.18', unit: 'x', reason: null },
      { code: 'roe_ttm', value: '13.9', unit: '%', reason: null },
      { code: 'roa_ttm', value: '4.8', unit: '%', reason: null },
      { code: 'gross_margin_ttm', value: '56.2', unit: '%', reason: null },
      { code: 'net_margin_ttm', value: '36.4', unit: '%', reason: null },
      { code: 'revenue_growth_yoy', value: '24.5', unit: '%', reason: null },
      { code: 'net_income_growth_yoy', value: '29.1', unit: '%', reason: null },
    ],
  },
  'HOSE:HPG': {
    symbol: 'HOSE:HPG',
    as_of: '2026-12-14T09:00:00Z',
    data_status: 'available',
    formula_version: 'v1',
    ratios: [
      { code: 'eps_ttm', value: '1980', unit: 'VND/share', reason: null },
      { code: 'pe_ttm', value: '13.74', unit: 'x', reason: null },
      { code: 'pb', value: '1.58', unit: 'x', reason: null },
      { code: 'roe_ttm', value: '12.1', unit: '%', reason: null },
      { code: 'roa_ttm', value: '6.3', unit: '%', reason: null },
      { code: 'gross_margin_ttm', value: '14.8', unit: '%', reason: null },
      { code: 'net_margin_ttm', value: '8.9', unit: '%', reason: null },
      { code: 'revenue_growth_yoy', value: '16.2', unit: '%', reason: null },
      { code: 'net_income_growth_yoy', value: '41.0', unit: '%', reason: null },
    ],
  },
};

export const DEMO_SEED_FUNDAMENTALS: Record<string, FundamentalFact[]> = {
  'HOSE:VNM': [
    {
      symbol: 'HOSE:VNM',
      metric_code: 'revenue',
      period_type: 'quarter',
      fiscal_period: '2026-Q2',
      period_start: '2026-04-01',
      period_end: '2026-06-30',
      published_at: '2026-07-29T09:00:00Z',
      published_at_known: 1,
      currency: 'VND',
      unit_code: 'VND',
      dimensions: '{}',
      dimensions_hash: 'base',
      metric_value: '16620000000000',
      data_revision: 1,
    },
    {
      symbol: 'HOSE:VNM',
      metric_code: 'net_income_attributable',
      period_type: 'quarter',
      fiscal_period: '2026-Q2',
      period_start: '2026-04-01',
      period_end: '2026-06-30',
      published_at: '2026-07-29T09:00:00Z',
      published_at_known: 1,
      currency: 'VND',
      unit_code: 'VND',
      dimensions: '{}',
      dimensions_hash: 'base',
      metric_value: '2680000000000',
      data_revision: 1,
    },
    {
      symbol: 'HOSE:VNM',
      metric_code: 'revenue',
      period_type: 'quarter',
      fiscal_period: '2026-Q1',
      period_start: '2026-01-01',
      period_end: '2026-03-31',
      published_at: '2026-04-28T09:00:00Z',
      published_at_known: 1,
      currency: 'VND',
      unit_code: 'VND',
      dimensions: '{}',
      dimensions_hash: 'base',
      metric_value: '14850000000000',
      data_revision: 1,
    },
    {
      symbol: 'HOSE:VNM',
      metric_code: 'net_income_attributable',
      period_type: 'quarter',
      fiscal_period: '2026-Q1',
      period_start: '2026-01-01',
      period_end: '2026-03-31',
      published_at: '2026-04-28T09:00:00Z',
      published_at_known: 1,
      currency: 'VND',
      unit_code: 'VND',
      dimensions: '{}',
      dimensions_hash: 'base',
      metric_value: '2210000000000',
      data_revision: 1,
    },
  ],
  'HOSE:FPT': [
    {
      symbol: 'HOSE:FPT',
      metric_code: 'revenue',
      period_type: 'quarter',
      fiscal_period: '2026-Q3',
      period_start: '2026-07-01',
      period_end: '2026-09-30',
      published_at: '2026-10-24T09:00:00Z',
      published_at_known: 1,
      currency: 'VND',
      unit_code: 'VND',
      dimensions: '{}',
      dimensions_hash: 'base',
      metric_value: '17400000000000',
      data_revision: 1,
    },
    {
      symbol: 'HOSE:FPT',
      metric_code: 'net_income_attributable',
      period_type: 'quarter',
      fiscal_period: '2026-Q3',
      period_start: '2026-07-01',
      period_end: '2026-09-30',
      published_at: '2026-10-24T09:00:00Z',
      published_at_known: 1,
      currency: 'VND',
      unit_code: 'VND',
      dimensions: '{}',
      dimensions_hash: 'base',
      metric_value: '2340000000000',
      data_revision: 1,
    },
  ],
  'HNX:IDC': [
    {
      symbol: 'HNX:IDC',
      metric_code: 'revenue',
      period_type: 'quarter',
      fiscal_period: '2026-Q3',
      period_start: '2026-07-01',
      period_end: '2026-09-30',
      published_at: '2026-10-30T09:00:00Z',
      published_at_known: 1,
      currency: 'VND',
      unit_code: 'VND',
      dimensions: '{}',
      dimensions_hash: 'base',
      metric_value: '2450000000000',
      data_revision: 1,
    },
    {
      symbol: 'HNX:IDC',
      metric_code: 'net_income_attributable',
      period_type: 'quarter',
      fiscal_period: '2026-Q3',
      period_start: '2026-07-01',
      period_end: '2026-09-30',
      published_at: '2026-10-30T09:00:00Z',
      published_at_known: 1,
      currency: 'VND',
      unit_code: 'VND',
      dimensions: '{}',
      dimensions_hash: 'base',
      metric_value: '445000000000',
      data_revision: 1,
    },
  ],
};

export const DEMO_SEED_ACTIONS: Record<string, CorporateAction[]> = {
  'HNX:IDC': [
    {
      symbol: 'HNX:IDC',
      action_id: 'IDC-CASH-2026-01',
      action_type: 'cash_dividend',
      ex_date: '2026-06-12',
      record_date: '2026-06-15',
      payable_date: '2026-06-30',
      announced_at: '2026-05-25T09:00:00Z',
      split_numerator: '0',
      split_denominator: '1',
      cash_amount: '2000',
      currency: 'VND',
      data_revision: 1,
    },
  ],
};
