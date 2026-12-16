import type {
  CandleDatum,
  ExchangeCode,
  SessionPhase,
  TechnicalIndicatorKey,
} from '../types/uiModels';

export type ChartRenderMode = 'candle' | 'line';

export type ChartDrawingTool =
  | 'NONE'
  | 'HORIZONTAL_LINE'
  | 'VERTICAL_LINE'
  | 'TRENDLINE'
  | 'RAY'
  | 'RECTANGLE'
  | 'ELLIPSE'
  | 'PARALLEL_CHANNEL'
  | 'FIB_RETRACEMENT'
  | 'LONG_POSITION'
  | 'SHORT_POSITION'
  | 'TEXT_NOTE'
  | 'BRUSH'
  | 'PRICE_RANGE'
  | 'RULER';

export type ChartDateRangePreset =
  | '1D'
  | '5D'
  | '1M'
  | '3M'
  | '6M'
  | 'YTD'
  | '1Y'
  | 'ALL';

export interface CustomDateRange {
  fromDate: string; // YYYY-MM-DD
  toDate: string;   // YYYY-MM-DD
  fromTime?: string; // HH:mm (e.g. '09:00')
  toTime?: string;   // HH:mm (e.g. '15:00')
  fromDateTime?: string; // ISO string YYYY-MM-DDTHH:mm:00+07:00
  toDateTime?: string;   // ISO string YYYY-MM-DDTHH:mm:59+07:00
}

export interface ChartDrawingAnchor {
  time: string | number;
  price: number;
}

export interface ChartDrawingItem {
  id: string;
  tool: Exclude<ChartDrawingTool, 'NONE'>;
  points: ChartDrawingAnchor[];
  color?: string;
  text?: string;
}

export interface ChartThemePalette {
  mode: 'light' | 'dark';
  bg: string;
  text: string;
  textMuted: string;
  grid: string;
  border: string;
  up: string;
  down: string;
  ref: string;
  brand: string;
}

export interface ChartCrosshairEvent {
  index: number | null;
  bar: CandleDatum | null;
}

export interface ChartMarkerItem {
  time: string;
  side: 'BUY' | 'SELL';
  text?: string;
  price?: number;
}

export interface NormalizedChartMarker {
  time: string | number;
  side: 'BUY' | 'SELL';
  text?: string;
}

export interface ChartIndicatorLinePoint {
  time: string | number;
  value: number;
}

export interface ChartIndicatorHistogramPoint {
  time: string | number;
  value: number;
  isPositive: boolean;
}

export interface ChartIndicatorsPayload {
  activeIndicators: TechnicalIndicatorKey[];
  sma5?: ChartIndicatorLinePoint[];
  sma10?: ChartIndicatorLinePoint[];
  sma20?: ChartIndicatorLinePoint[];
  sma50?: ChartIndicatorLinePoint[];
  ema12?: ChartIndicatorLinePoint[];
  ema26?: ChartIndicatorLinePoint[];
  boll?: {
    upper: ChartIndicatorLinePoint[];
    middle: ChartIndicatorLinePoint[];
    lower: ChartIndicatorLinePoint[];
  };
  rsi14?: ChartIndicatorLinePoint[];
  macd?: {
    macdLine: ChartIndicatorLinePoint[];
    signalLine: ChartIndicatorLinePoint[];
    histogram: ChartIndicatorHistogramPoint[];
  };
  volumeMa20?: ChartIndicatorLinePoint[];
}

export interface NormalizedChartBar {
  index: number;
  raw: CandleDatum;
  chartTime: string | number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export type ChartBridgeInboundCommand =
  | {
      type: 'SET_DATA';
      payload: {
        bars: Array<{
          time: string | number;
          open: number;
          high: number;
          low: number;
          close: number;
          volume: number;
        }>;
        mode: ChartRenderMode;
        referencePrice: number | null;
        separateVolumePane?: boolean;
        indicators?: ChartIndicatorsPayload;
        markers?: NormalizedChartMarker[];
        drawings?: ChartDrawingItem[];
        drawingTool?: ChartDrawingTool;
        magnetEnabled?: boolean;
        drawingsLocked?: boolean;
        drawingsHidden?: boolean;
        autoScale?: boolean;
        showGrid?: boolean;
        panEnabled?: boolean;
        watermarkText?: string;
        fitContent: boolean;
      };
    }
  | {
      type: 'UPDATE_TICK';
      payload: {
        bar: {
          time: string | number;
          open: number;
          high: number;
          low: number;
          close: number;
          volume: number;
        };
        mode: ChartRenderMode;
        separateVolumePane?: boolean;
        indicators?: ChartIndicatorsPayload;
        markers?: NormalizedChartMarker[];
      };
    }
  | {
      type: 'SET_INDICATORS';
      payload: {
        indicators: ChartIndicatorsPayload;
      };
    }
  | {
      type: 'SET_MARKERS';
      payload: {
        markers: NormalizedChartMarker[];
      };
    }
  | {
      type: 'SET_DRAWING_TOOL';
      payload: {
        tool: ChartDrawingTool;
      };
    }
  | {
      type: 'SET_DRAWINGS';
      payload: {
        drawings: ChartDrawingItem[];
      };
    }
  | {
      type: 'SET_MAGNET';
      payload: {
        enabled: boolean;
      };
    }
  | {
      type: 'SET_DRAWING_LOCKED';
      payload: {
        locked: boolean;
      };
    }
  | {
      type: 'SET_DRAWINGS_HIDDEN';
      payload: {
        hidden: boolean;
      };
    }
  | {
      type: 'SET_AUTO_SCALE';
      payload: {
        autoScale: boolean;
      };
    }
  | {
      type: 'SET_GRID';
      payload: {
        visible: boolean;
      };
    }
  | {
      type: 'SET_PAN_ENABLED';
      payload: {
        enabled: boolean;
      };
    }
  | {
      type: 'SET_WATERMARK';
      payload: {
        text: string;
      };
    }
  | {
      type: 'SET_VISIBLE_RANGE';
      payload: {
        from?: number;
        to?: number;
        fromDate?: string;
        toDate?: string;
        fromTime?: string;
        toTime?: string;
        fromDateTime?: string;
        toDateTime?: string;
        fitContent?: boolean;
      };
    }
  | {
      type: 'SET_MODE';
      payload: {
        mode: ChartRenderMode;
        referencePrice: number | null;
      };
    }
  | {
      type: 'SET_THEME';
      payload: {
        theme: ChartThemePalette;
      };
    }
  | {
      type: 'FIT_CONTENT';
    };

export type ChartBridgeOutboundMessage =
  | { type: 'READY' }
  | { type: 'CROSSHAIR'; time: string | number | null }
  | { type: 'DRAWINGS_CHANGE'; drawings: ChartDrawingItem[] }
  | { type: 'DRAWING_DRAFT'; step: 0 | 1; tool: ChartDrawingTool }
  | { type: 'RANGE_CLAMPED'; message: string }
  | { type: 'ERROR'; message: string };

export interface CandlestickChartProps {
  bars: CandleDatum[];
  initialMode?: ChartRenderMode;
  mode?: ChartRenderMode;
  onModeChange?: (mode: ChartRenderMode) => void;
  showModeToggle?: boolean;
  referencePrice?: number | null;
  height?: number;
  activeIndicators?: TechnicalIndicatorKey[];
  markers?: ChartMarkerItem[];
  drawings?: ChartDrawingItem[];
  onDrawingsChange?: (items: ChartDrawingItem[]) => void;
  preferWebView?: boolean;
  variant?: 'card' | 'flat';
  onSelectCandle?: (candle: CandleDatum, index: number) => void;
}

export interface FullScreenTradingChartProps {
  symbol: string;
  exchange?: ExchangeCode | string;
  sessionPhase?: SessionPhase;
  bars: CandleDatum[];
  latestTick?: CandleDatum | null;
  referencePrice?: number | null;
  openSymbols?: string[];
  timeframe?: string;
  onSelectTimeframe?: (timeframe: string) => void;
  onSelectSymbol?: (symbol: string) => void;
  onAddSymbol?: () => void;
  onClose?: () => void;
  initialMode?: ChartRenderMode;
  activeIndicators?: TechnicalIndicatorKey[];
  onToggleIndicator?: (indicator: TechnicalIndicatorKey) => void;
  markers?: ChartMarkerItem[];
  drawings?: ChartDrawingItem[];
  onDrawingsChange?: (items: ChartDrawingItem[]) => void;
}

export interface AnalysisCompactChartProps {
  symbol: string;
  exchange?: ExchangeCode | string;
  sessionPhase?: SessionPhase;
  bars: CandleDatum[];
  latestTick?: CandleDatum | null;
  referencePrice?: number | null;
  ceilPrice?: number | null;
  floorPrice?: number | null;
  timeframe?: string;
  onSelectTimeframe?: (timeframe: string) => void;
  activeIndicators?: TechnicalIndicatorKey[];
  onToggleIndicator?: (indicator: TechnicalIndicatorKey) => void;
  markers?: ChartMarkerItem[];
  showAiMarkers?: boolean;
  onToggleAiMarkers?: (next: boolean) => void;
  onExpandFullscreen?: () => void;
  height?: number;
}
