import type {
  GlobalSearchResultItem,
  HeatmapTile,
  MarketIndexItem,
  TickerRowData,
  TopMoverItem,
} from '@/components/types/uiModels';
import { computePriceBands, roundToValidTick } from '@/components/utils/vnMarketRules';

function buildTickerRow(params: {
  symbol: string;
  exchange: 'HOSE' | 'HNX' | 'UPCOM';
  companyName: string;
  sector: string;
  refPrice: number;
  price: number;
  volume: number;
  isWatched?: boolean;
  sparklinePoints?: number[];
}): TickerRowData {
  const ticker = params.symbol.split(':')[1] ?? params.symbol;
  const bands = computePriceBands(params.refPrice, params.exchange);
  const ceilPrice = bands?.ceiling ?? params.refPrice;
  const floorPrice = bands?.floor ?? params.refPrice;
  const validPrice = Math.max(
    floorPrice,
    Math.min(
      ceilPrice,
      roundToValidTick(params.price, params.exchange, 'nearest')
    )
  );
  const change = validPrice - params.refPrice;
  const changePercent =
    params.refPrice > 0
      ? Number(((change / params.refPrice) * 100).toFixed(2))
      : 0;

  return {
    symbol: params.symbol,
    ticker,
    exchange: params.exchange,
    companyName: params.companyName,
    sector: params.sector,
    price: validPrice,
    refPrice: params.refPrice,
    ceilPrice,
    floorPrice,
    change,
    changePercent,
    volume: params.volume,
    isWatched: params.isWatched ?? false,
    previousPrice: params.refPrice,
    sparklinePoints: params.sparklinePoints ?? [
      params.refPrice,
      Math.round((params.refPrice + validPrice) / 2),
      validPrice,
    ],
  };
}

/**
 * Full Market Watchlist / Screener TickerRowData items covering:
 * - All 5 Vietnam exchange price tones (ceiling, floor, reference, up, down)
 * - All 3 exchanges (HOSE, HNX, UPCOM)
 * - Long company names to verify 1-line ellipsis truncation
 */
export const MOCK_TICKER_ROWS: TickerRowData[] = [
  // 1. CEILING (Tím) - HOSE
  buildTickerRow({
    symbol: 'HOSE:SSI',
    exchange: 'HOSE',
    companyName: 'Công ty Cổ phần Chứng khoán SSI',
    sector: 'Chứng khoán',
    refPrice: 26500,
    price: 28350, // exact HOSE ceiling (+6.98%)
    volume: 24850000,
    isWatched: true,
    sparklinePoints: [26500, 26850, 27200, 27600, 27950, 28200, 28350],
  }),
  // 2. UP (Xanh lá) - HOSE
  buildTickerRow({
    symbol: 'HOSE:FPT',
    exchange: 'HOSE',
    companyName: 'Công ty Cổ phần FPT',
    sector: 'Công nghệ',
    refPrice: 148000,
    price: 149500,
    volume: 5120000,
    isWatched: true,
    sparklinePoints: [148000, 148300, 148700, 148500, 149100, 149300, 149500],
  }),
  // 3. UP (Xanh lá) - HOSE
  buildTickerRow({
    symbol: 'HOSE:VNM',
    exchange: 'HOSE',
    companyName: 'Công ty Cổ phần Sữa Việt Nam',
    sector: 'Hàng tiêu dùng',
    refPrice: 68200,
    price: 68600,
    volume: 3245000,
    isWatched: true,
    sparklinePoints: [68200, 68100, 68300, 68400, 68350, 68500, 68600],
  }),
  // 4. REFERENCE (Vàng) - HOSE
  buildTickerRow({
    symbol: 'HOSE:HPG',
    exchange: 'HOSE',
    companyName: 'Công ty Cổ phần Tập đoàn Hòa Phát',
    sector: 'Thép & Vật liệu',
    refPrice: 27200,
    price: 27200,
    volume: 18940000,
    isWatched: true,
    sparklinePoints: [27200, 27250, 27300, 27150, 27200, 27250, 27200],
  }),
  // 5. FLOOR (Xanh lơ) - HOSE
  buildTickerRow({
    symbol: 'HOSE:NVL',
    exchange: 'HOSE',
    companyName: 'Công ty Cổ phần Tập đoàn Đầu tư Địa ốc No Va',
    sector: 'Bất động sản',
    refPrice: 11000,
    price: 10250, // exact HOSE floor (-6.82%)
    volume: 31420000,
    isWatched: false,
    sparklinePoints: [11000, 10850, 10700, 10550, 10400, 10300, 10250],
  }),
  // 6. DOWN (Đỏ) - HNX
  buildTickerRow({
    symbol: 'HNX:IDC',
    exchange: 'HNX',
    companyName: 'Tổng Công ty IDICO - CTCP',
    sector: 'BĐS Khu công nghiệp',
    refPrice: 54200,
    price: 53900,
    volume: 1840000,
    isWatched: true,
    sparklinePoints: [54200, 54400, 54300, 54100, 54000, 53800, 53900],
  }),
  // 7. CEILING (Tím) - HNX (+9.89%)
  buildTickerRow({
    symbol: 'HNX:SHS',
    exchange: 'HNX',
    companyName: 'Công ty Cổ phần Chứng khoán Sài Gòn - Hà Nội',
    sector: 'Chứng khoán',
    refPrice: 18200,
    price: 20000, // exact HNX ceiling
    volume: 14600000,
    isWatched: false,
    sparklinePoints: [18200, 18600, 18900, 19300, 19600, 19900, 20000],
  }),
  // 8. DOWN (Đỏ) - HNX
  buildTickerRow({
    symbol: 'HNX:PVS',
    exchange: 'HNX',
    companyName: 'Tổng Công ty Cổ phần Dịch vụ Kỹ thuật Dầu khí Việt Nam',
    sector: 'Dầu khí',
    refPrice: 36500,
    price: 35800,
    volume: 3120000,
    isWatched: false,
    sparklinePoints: [36500, 36400, 36200, 36100, 35900, 35700, 35800],
  }),
  // 9. UP (Xanh lá) - UPCOM + very long company name for 1-line ellipsis test
  buildTickerRow({
    symbol: 'UPCOM:ACV',
    exchange: 'UPCOM',
    companyName:
      'Tổng Công ty Cảng hàng không Việt Nam - Công ty Cổ phần Hạ tầng Hàng không Quốc tế Miền Nam',
    sector: 'Hạ tầng & Vận tải',
    refPrice: 122000,
    price: 126500,
    volume: 945000,
    isWatched: true,
    sparklinePoints: [122000, 122800, 123600, 124400, 125200, 126000, 126500],
  }),
  // 10. UP (Xanh lá) - HOSE Banking (< 50k tier test: 50 VND tick)
  buildTickerRow({
    symbol: 'HOSE:MBB',
    exchange: 'HOSE',
    companyName: 'Ngân hàng Thương mại Cổ phần Quân Đội',
    sector: 'Ngân hàng',
    refPrice: 25100,
    price: 25550,
    volume: 19300000,
    isWatched: false,
    sparklinePoints: [25100, 25200, 25250, 25350, 25400, 25500, 25550],
  }),
  // 11. REFERENCE (Vàng) - UPCOM + low price (< 10k tier)
  buildTickerRow({
    symbol: 'UPCOM:BSR',
    exchange: 'UPCOM',
    companyName: 'Công ty Cổ phần Lọc hóa dầu Bình Sơn',
    sector: 'Dầu khí',
    refPrice: 21400,
    price: 21400,
    volume: 6750000,
    isWatched: false,
    sparklinePoints: [21400, 21500, 21400, 21300, 21400, 21400, 21400],
  }),
];

export const MOCK_MARKET_INDICES: MarketIndexItem[] = [
  {
    code: 'VN-INDEX',
    label: 'VN-Index',
    value: 1284.62,
    refValue: 1276.18,
    change: 8.44,
    changePercent: 0.66,
    tradingValueVnd: 18_420_000_000_000,
    sparklinePoints: [1276.2, 1278.4, 1277.9, 1280.5, 1282.1, 1283.8, 1284.62],
  },
  {
    code: 'VN30',
    label: 'VN30',
    value: 1342.15,
    refValue: 1331.4,
    change: 10.75,
    changePercent: 0.81,
    tradingValueVnd: 9_860_000_000_000,
    sparklinePoints: [1331.4, 1333.2, 1335.8, 1337.0, 1339.6, 1341.1, 1342.15],
  },
  {
    code: 'HNX-INDEX',
    label: 'HNX-Index',
    value: 229.48,
    refValue: 230.12,
    change: -0.64,
    changePercent: -0.28,
    tradingValueVnd: 1_540_000_000_000,
    sparklinePoints: [230.1, 230.3, 229.9, 229.6, 229.4, 229.3, 229.48],
  },
  {
    code: 'UPCOM-INDEX',
    label: 'UPCOM-Index',
    value: 93.84,
    refValue: 93.22,
    change: 0.62,
    changePercent: 0.67,
    tradingValueVnd: 785_000_000_000,
    sparklinePoints: [93.22, 93.35, 93.41, 93.55, 93.62, 93.78, 93.84],
  },
];

export interface MarketBreadthSummary {
  advancers: number;
  unchanged: number;
  decliners: number;
  title?: string;
}

export const MOCK_MARKET_BREADTH: MarketBreadthSummary = {
  advancers: 248,
  unchanged: 74,
  decliners: 162,
  title: 'Độ rộng thị trường HOSE',
};

export const MOCK_SECTOR_HEATMAP: HeatmapTile[] = [
  {
    symbol: 'HOSE:VCB',
    ticker: 'VCB',
    weight: 42,
    changePercent: 1.45,
  },
  {
    symbol: 'HOSE:FPT',
    ticker: 'FPT',
    weight: 34,
    changePercent: 1.01,
  },
  {
    symbol: 'HOSE:SSI',
    ticker: 'SSI',
    weight: 28,
    changePercent: 6.98,
    isCeiling: true,
  },
  {
    symbol: 'HOSE:HPG',
    ticker: 'HPG',
    weight: 30,
    changePercent: 0.0,
  },
  {
    symbol: 'HOSE:MBB',
    ticker: 'MBB',
    weight: 24,
    changePercent: 1.79,
  },
  {
    symbol: 'HOSE:VNM',
    ticker: 'VNM',
    weight: 22,
    changePercent: 0.59,
  },
  {
    symbol: 'HOSE:VIC',
    ticker: 'VIC',
    weight: 25,
    changePercent: 1.45,
  },
  {
    symbol: 'HNX:IDC',
    ticker: 'IDC',
    weight: 16,
    changePercent: -0.55,
  },
  {
    symbol: 'HOSE:NVL',
    ticker: 'NVL',
    weight: 18,
    changePercent: -6.82,
    isFloor: true,
  },
];

export const MOCK_TOP_MOVERS: TopMoverItem[] = [
  {
    symbol: 'HOSE:SSI',
    ticker: 'SSI',
    exchange: 'HOSE',
    companyName: 'Công ty Cổ phần Chứng khoán SSI',
    price: 28350,
    refPrice: 26500,
    ceilPrice: 28350,
    floorPrice: 24650,
    changePercent: 6.98,
    volume: 24850000,
    foreignNetVolume: 3420000,
  },
  {
    symbol: 'HNX:SHS',
    ticker: 'SHS',
    exchange: 'HNX',
    companyName: 'Công ty Cổ phần Chứng khoán Sài Gòn - Hà Nội',
    price: 20000,
    refPrice: 18200,
    ceilPrice: 20000,
    floorPrice: 16400,
    changePercent: 9.89,
    volume: 14600000,
    foreignNetVolume: 820000,
  },
  {
    symbol: 'UPCOM:ACV',
    ticker: 'ACV',
    exchange: 'UPCOM',
    companyName: 'Tổng Công ty Cảng hàng không Việt Nam',
    price: 126500,
    refPrice: 122000,
    ceilPrice: 140300,
    floorPrice: 103700,
    changePercent: 3.69,
    volume: 945000,
    foreignNetVolume: 185000,
  },
  {
    symbol: 'HOSE:MBB',
    ticker: 'MBB',
    exchange: 'HOSE',
    companyName: 'Ngân hàng TMCP Quân Đội',
    price: 25550,
    refPrice: 25100,
    ceilPrice: 26850,
    floorPrice: 23350,
    changePercent: 1.79,
    volume: 19300000,
    foreignNetVolume: 1950000,
  },
  {
    symbol: 'HOSE:NVL',
    ticker: 'NVL',
    exchange: 'HOSE',
    companyName: 'Tập đoàn Đầu tư Địa ốc No Va',
    price: 10250,
    refPrice: 11000,
    ceilPrice: 11750,
    floorPrice: 10250,
    changePercent: -6.82,
    volume: 31420000,
    foreignNetVolume: -2140000,
  },
];

export const MOCK_VN30_SYMBOLS: string[] = [
  'HOSE:FPT',
  'HOSE:VNM',
  'HOSE:HPG',
  'HOSE:SSI',
  'HOSE:MBB',
];

export const MOCK_GLOBAL_SEARCH_RESULTS: GlobalSearchResultItem[] = [
  ...MOCK_TICKER_ROWS.map((item) => ({
    id: item.symbol,
    type: 'SYMBOL' as const,
    title: item.ticker,
    subtitle: item.companyName,
    exchange: item.exchange,
  })),
  {
    id: 'feat-order-ticket',
    type: 'FEATURE',
    title: 'Đặt lệnh nhanh & Sổ lệnh 10 bước giá',
    subtitle: 'Giao dịch cổ phiếu lô chẵn / lô lẻ HOSE, HNX, UPCOM',
  },
  {
    id: 'feat-vietqr',
    type: 'FEATURE',
    title: 'Nộp tiền nhanh VietQR',
    subtitle: 'Chuyển khoản 24/7 vào tiểu khoản chứng khoán',
  },
  {
    id: 'feat-margin',
    type: 'FEATURE',
    title: 'Kiểm tra sức khỏe ký quỹ (RTT)',
    subtitle: 'Theo dõi ngưỡng Call Margin & Force Sell',
  },
];
