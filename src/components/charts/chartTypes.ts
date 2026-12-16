import type { CandleDatum, TechnicalIndicatorKey } from '../types/uiModels';

export type ChartRenderMode = 'candle' | 'line';

export type ChartDrawingTool =
  | 'NONE'
  | 'HORIZONTAL_LINE'
  | 'TRENDLINE'
  | 'PRICE_RANGE';

export interface ChartDrawingAnchor {
  time: string | number;
  price: number;
}

export interface ChartDrawingItem {
  id: string;
  tool: Exclude<ChartDrawingTool, 'NONE'>;
  points: ChartDrawingAnchor[];
  color?: string;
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
  sma20?: ChartIndicatorLinePoint[];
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
        indicators?: ChartIndicatorsPayload;
        markers?: NormalizedChartMarker[];
        drawings?: ChartDrawingItem[];
        drawingTool?: ChartDrawingTool;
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
