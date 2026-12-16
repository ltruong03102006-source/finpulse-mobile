import type {
  IPrimitivePaneRenderer,
  IPrimitivePaneView,
  ISeriesPrimitive,
  ISeriesPrimitiveAxisView,
  PrimitivePaneViewZOrder,
  SeriesAttachedParameter,
  Time,
} from 'lightweight-charts';

import type {
  ChartDrawingAnchor,
  ChartDrawingItem,
  ChartDrawingTool,
  ChartThemePalette,
} from './chartTypes';

export type { ChartDrawingAnchor, ChartDrawingItem, ChartDrawingTool };

export interface PriceRangeStats {
  priceDiff: number;
  percentDiff: number;
  barCount: number;
  isUp: boolean;
}

export function pointToSegmentDistance(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) {
    return Math.hypot(px - x1, py - y1);
  }
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  const projX = x1 + t * dx;
  const projY = y1 + t * dy;
  return Math.hypot(px - projX, py - projY);
}

export function computePriceRangeStats(
  p1: ChartDrawingAnchor,
  p2: ChartDrawingAnchor,
  orderedTimes: ReadonlyArray<string | number>
): PriceRangeStats {
  const priceDiff = p2.price - p1.price;
  const percentDiff = p1.price !== 0 ? (priceDiff / p1.price) * 100 : 0;
  const idx1 = orderedTimes.indexOf(p1.time);
  const idx2 = orderedTimes.indexOf(p2.time);
  const barCount =
    idx1 >= 0 && idx2 >= 0 ? Math.abs(idx2 - idx1) + 1 : 1;
  return {
    priceDiff,
    percentDiff,
    barCount,
    isUp: priceDiff >= 0,
  };
}

type CanvasTarget2D = Parameters<IPrimitivePaneRenderer['draw']>[0];

function formatPriceLabel(price: number): string {
  if (!Number.isFinite(price)) return '';
  if (Math.abs(price) >= 1_000_000_000) {
    const val = (price / 1_000_000_000).toFixed(2).replace(/\.?0+$/, '');
    return `${val}b`;
  }
  if (Math.abs(price) >= 1_000_000) {
    const val = (price / 1_000_000).toFixed(2).replace(/\.?0+$/, '');
    return `${val}m`;
  }
  if (Math.abs(price) >= 1000) {
    return Math.round(price).toLocaleString('en-US');
  }
  return price.toFixed(2);
}

function buildTwoPointAxisViews(
  selected: boolean,
  p1: ChartDrawingAnchor,
  p2: ChartDrawingAnchor,
  y1: number | null,
  y2: number | null,
  color: string
): readonly ISeriesPrimitiveAxisView[] {
  if (!selected) return [];
  try {
    const entries: Array<{ price: number; rawY: number; fixedY?: number }> = [];
    if (y1 !== null && Number.isFinite(y1)) {
      entries.push({ price: p1.price, rawY: y1 });
    }
    if (y2 !== null && Number.isFinite(y2)) {
      let fixedY: number | undefined;
      if (y1 !== null && Number.isFinite(y1) && Math.abs(y2 - y1) < 18) {
        fixedY = y2 >= y1 ? y1 + 18 : y1 - 18;
      }
      entries.push({ price: p2.price, rawY: y2, fixedY });
    }
    return entries.map((entry) => ({
      coordinate: () => entry.rawY,
      fixedCoordinate: () => entry.fixedY,
      text: () => formatPriceLabel(entry.price),
      textColor: () => '#FFFFFF',
      backColor: () => color,
      visible: () => true,
      tickVisible: () => true,
    }));
  } catch {
    return [];
  }
}

/**
 * TypeScript ISeriesPrimitive implementation for a Horizontal Support/Resistance line
 * anchored to price with a right-axis price badge when selected.
 */
export class HorizontalLinePrimitive implements ISeriesPrimitive<Time> {
  private _price: number;
  private _color: string;
  private _selected: boolean;
  private _y: number | null = null;
  private _param: SeriesAttachedParameter<Time> | null = null;

  constructor(price: number, color: string, selected = false) {
    this._price = price;
    this._color = color;
    this._selected = selected;
  }

  attached(param: SeriesAttachedParameter<Time>): void {
    this._param = param;
    this.updateAllViews();
  }

  detached(): void {
    this._param = null;
  }

  setSelected(selected: boolean): void {
    this._selected = selected;
    this._param?.requestUpdate();
  }

  updateAllViews(): void {
    try {
      if (!this._param) return;
      const coord = this._param.series.priceToCoordinate(this._price);
      this._y = coord === null ? null : Number(coord);
    } catch {
      this._y = null;
    }
  }

  paneViews(): readonly IPrimitivePaneView[] {
    return [
      {
        zOrder: (): PrimitivePaneViewZOrder => 'top',
        renderer: (): IPrimitivePaneRenderer | null => {
          const y = this._y;
          if (y === null || !Number.isFinite(y)) return null;
          const color = this._color;
          const selected = this._selected;
          return {
            draw(target: CanvasTarget2D) {
              try {
                target.useMediaCoordinateSpace(({ context, mediaSize }) => {
                  context.save();
                  context.strokeStyle = color;
                  context.lineWidth = selected ? 2.4 : 1.5;
                  context.setLineDash([6, 4]);
                  context.beginPath();
                  context.moveTo(0, y);
                  context.lineTo(mediaSize.width, y);
                  context.stroke();
                  if (selected) {
                    const midX = mediaSize.width * 0.5;
                    context.setLineDash([3, 3]);
                    context.lineWidth = 1.5;
                    context.beginPath();
                    context.arc(midX, y, 6, 0, Math.PI * 2);
                    context.stroke();
                  }
                  context.restore();
                });
              } catch {
                // Keep canvas render loop resilient
              }
            },
          };
        },
      },
    ];
  }

  priceAxisViews(): readonly ISeriesPrimitiveAxisView[] {
    if (!this._selected || this._y === null || !Number.isFinite(this._y)) {
      return [];
    }
    const y = this._y;
    const price = this._price;
    const color = this._color;
    return [
      {
        coordinate: () => y,
        text: () => formatPriceLabel(price),
        textColor: () => '#FFFFFF',
        backColor: () => color,
        visible: () => true,
        tickVisible: () => true,
      },
    ];
  }
}

/**
 * TypeScript ISeriesPrimitive implementation for a two-point Trendline
 * with endpoint anchor circles, dashed midpoint handle, and right-axis badges when selected.
 */
export class TrendlinePrimitive implements ISeriesPrimitive<Time> {
  private _p1: ChartDrawingAnchor;
  private _p2: ChartDrawingAnchor;
  private _color: string;
  private _selected: boolean;
  private _x1: number | null = null;
  private _y1: number | null = null;
  private _x2: number | null = null;
  private _y2: number | null = null;
  private _param: SeriesAttachedParameter<Time> | null = null;

  constructor(
    p1: ChartDrawingAnchor,
    p2: ChartDrawingAnchor,
    color: string,
    selected = false
  ) {
    this._p1 = p1;
    this._p2 = p2;
    this._color = color;
    this._selected = selected;
  }

  attached(param: SeriesAttachedParameter<Time>): void {
    this._param = param;
    this.updateAllViews();
  }

  detached(): void {
    this._param = null;
  }

  setSelected(selected: boolean): void {
    this._selected = selected;
    this._param?.requestUpdate();
  }

  updateAllViews(): void {
    try {
      if (!this._param) return;
      const ts = this._param.chart.timeScale();
      const x1 = ts.timeToCoordinate(this._p1.time as Time);
      const x2 = ts.timeToCoordinate(this._p2.time as Time);
      const y1 = this._param.series.priceToCoordinate(this._p1.price);
      const y2 = this._param.series.priceToCoordinate(this._p2.price);
      this._x1 = x1 === null ? null : Number(x1);
      this._x2 = x2 === null ? null : Number(x2);
      this._y1 = y1 === null ? null : Number(y1);
      this._y2 = y2 === null ? null : Number(y2);
    } catch {
      this._x1 = null;
      this._y1 = null;
      this._x2 = null;
      this._y2 = null;
    }
  }

  paneViews(): readonly IPrimitivePaneView[] {
    return [
      {
        zOrder: (): PrimitivePaneViewZOrder => 'top',
        renderer: (): IPrimitivePaneRenderer | null => {
          const { _x1: x1, _y1: y1, _x2: x2, _y2: y2 } = this;
          if (x1 === null || y1 === null || x2 === null || y2 === null) {
            return null;
          }
          const color = this._color;
          const selected = this._selected;
          return {
            draw(target: CanvasTarget2D) {
              try {
                target.useMediaCoordinateSpace(({ context }) => {
                  context.save();
                  context.strokeStyle = color;
                  context.lineWidth = selected ? 2.6 : 1.8;
                  context.lineCap = 'round';
                  context.beginPath();
                  context.moveTo(x1, y1);
                  context.lineTo(x2, y2);
                  context.stroke();
                  if (selected) {
                    const mx = (x1 + x2) / 2;
                    const my = (y1 + y2) / 2;
                    context.save();
                    context.setLineDash([3, 3]);
                    context.lineWidth = 1.5;
                    context.beginPath();
                    context.arc(mx, my, 6, 0, Math.PI * 2);
                    context.stroke();
                    context.restore();

                    for (const [ax, ay] of [
                      [x1, y1],
                      [x2, y2],
                    ]) {
                      context.beginPath();
                      context.arc(ax, ay, 5.5, 0, Math.PI * 2);
                      context.fillStyle = '#FFFFFF';
                      context.fill();
                      context.lineWidth = 2;
                      context.strokeStyle = color;
                      context.stroke();
                    }
                  }
                  context.restore();
                });
              } catch {
                // Ignore transient canvas errors
              }
            },
          };
        },
      },
    ];
  }

  priceAxisViews(): readonly ISeriesPrimitiveAxisView[] {
    return buildTwoPointAxisViews(
      this._selected,
      this._p1,
      this._p2,
      this._y1,
      this._y2,
      this._color
    );
  }
}

/**
 * TypeScript ISeriesPrimitive implementation for Price & Percentage Range ruler
 * showing shaded zone, diff badge, and right-axis price badges when selected.
 */
export class PriceRangePrimitive implements ISeriesPrimitive<Time> {
  private _p1: ChartDrawingAnchor;
  private _p2: ChartDrawingAnchor;
  private _orderedTimes: ReadonlyArray<string | number>;
  private _upColor: string;
  private _downColor: string;
  private _selected: boolean;
  private _x1: number | null = null;
  private _y1: number | null = null;
  private _x2: number | null = null;
  private _y2: number | null = null;
  private _param: SeriesAttachedParameter<Time> | null = null;

  constructor(
    p1: ChartDrawingAnchor,
    p2: ChartDrawingAnchor,
    orderedTimes: ReadonlyArray<string | number>,
    palette: Pick<ChartThemePalette, 'up' | 'down'>,
    selected = false
  ) {
    this._p1 = p1;
    this._p2 = p2;
    this._orderedTimes = orderedTimes;
    this._upColor = palette.up;
    this._downColor = palette.down;
    this._selected = selected;
  }

  attached(param: SeriesAttachedParameter<Time>): void {
    this._param = param;
    this.updateAllViews();
  }

  detached(): void {
    this._param = null;
  }

  setSelected(selected: boolean): void {
    this._selected = selected;
    this._param?.requestUpdate();
  }

  updateAllViews(): void {
    try {
      if (!this._param) return;
      const ts = this._param.chart.timeScale();
      const x1 = ts.timeToCoordinate(this._p1.time as Time);
      const x2 = ts.timeToCoordinate(this._p2.time as Time);
      const y1 = this._param.series.priceToCoordinate(this._p1.price);
      const y2 = this._param.series.priceToCoordinate(this._p2.price);
      this._x1 = x1 === null ? null : Number(x1);
      this._x2 = x2 === null ? null : Number(x2);
      this._y1 = y1 === null ? null : Number(y1);
      this._y2 = y2 === null ? null : Number(y2);
    } catch {
      this._x1 = null;
      this._y1 = null;
      this._x2 = null;
      this._y2 = null;
    }
  }

  paneViews(): readonly IPrimitivePaneView[] {
    return [
      {
        zOrder: (): PrimitivePaneViewZOrder => 'top',
        renderer: (): IPrimitivePaneRenderer | null => {
          const { _x1: x1, _y1: y1, _x2: x2, _y2: y2 } = this;
          if (x1 === null || y1 === null || x2 === null || y2 === null) {
            return null;
          }
          const stats = computePriceRangeStats(
            this._p1,
            this._p2,
            this._orderedTimes
          );
          const stroke = stats.isUp ? this._upColor : this._downColor;
          const selected = this._selected;
          return {
            draw(target: CanvasTarget2D) {
              try {
                target.useMediaCoordinateSpace(({ context }) => {
                  const left = Math.min(x1, x2);
                  const top = Math.min(y1, y2);
                  const width = Math.max(2, Math.abs(x2 - x1));
                  const height = Math.max(2, Math.abs(y2 - y1));

                  context.save();
                  context.globalAlpha = selected ? 0.2 : 0.14;
                  context.fillStyle = stroke;
                  context.fillRect(left, top, width, height);

                  context.globalAlpha = 1;
                  context.strokeStyle = stroke;
                  context.lineWidth = selected ? 2.2 : 1.4;
                  context.strokeRect(left, top, width, height);

                  const sign = stats.isUp ? '+' : '';
                  const label = `${sign}${formatPriceLabel(stats.priceDiff)} (${sign}${stats.percentDiff.toFixed(2)}%) · ${stats.barCount}n`;
                  context.font = '600 11px -apple-system, BlinkMacSystemFont, sans-serif';
                  const tw = context.measureText(label).width + 14;
                  const bh = 22;
                  const bx = left + width / 2 - tw / 2;
                  const by = stats.isUp ? top - bh - 6 : top + height + 6;
                  context.fillStyle = stroke;
                  context.fillRect(bx, by, tw, bh);
                  context.fillStyle = '#FFFFFF';
                  context.textAlign = 'center';
                  context.textBaseline = 'middle';
                  context.fillText(label, left + width / 2, by + bh / 2);
                  context.restore();
                });
              } catch {
                // Ignore transient canvas errors
              }
            },
          };
        },
      },
    ];
  }

  priceAxisViews(): readonly ISeriesPrimitiveAxisView[] {
    const stats = computePriceRangeStats(
      this._p1,
      this._p2,
      this._orderedTimes
    );
    const stroke = stats.isUp ? this._upColor : this._downColor;
    return buildTwoPointAxisViews(
      this._selected,
      this._p1,
      this._p2,
      this._y1,
      this._y2,
      stroke
    );
  }
}

/**
 * TypeScript ISeriesPrimitive implementation for a shaded Support/Resistance Zone Rectangle.
 */
export class RectanglePrimitive implements ISeriesPrimitive<Time> {
  private _p1: ChartDrawingAnchor;
  private _p2: ChartDrawingAnchor;
  private _color: string;
  private _selected: boolean;
  private _x1: number | null = null;
  private _y1: number | null = null;
  private _x2: number | null = null;
  private _y2: number | null = null;
  private _param: SeriesAttachedParameter<Time> | null = null;

  constructor(
    p1: ChartDrawingAnchor,
    p2: ChartDrawingAnchor,
    color: string,
    selected = false
  ) {
    this._p1 = p1;
    this._p2 = p2;
    this._color = color;
    this._selected = selected;
  }

  attached(param: SeriesAttachedParameter<Time>): void {
    this._param = param;
    this.updateAllViews();
  }

  detached(): void {
    this._param = null;
  }

  setSelected(selected: boolean): void {
    this._selected = selected;
    this._param?.requestUpdate();
  }

  updateAllViews(): void {
    try {
      if (!this._param) return;
      const ts = this._param.chart.timeScale();
      const x1 = ts.timeToCoordinate(this._p1.time as Time);
      const x2 = ts.timeToCoordinate(this._p2.time as Time);
      const y1 = this._param.series.priceToCoordinate(this._p1.price);
      const y2 = this._param.series.priceToCoordinate(this._p2.price);
      this._x1 = x1 === null ? null : Number(x1);
      this._x2 = x2 === null ? null : Number(x2);
      this._y1 = y1 === null ? null : Number(y1);
      this._y2 = y2 === null ? null : Number(y2);
    } catch {
      this._x1 = null;
      this._y1 = null;
      this._x2 = null;
      this._y2 = null;
    }
  }

  paneViews(): readonly IPrimitivePaneView[] {
    return [
      {
        zOrder: (): PrimitivePaneViewZOrder => 'top',
        renderer: (): IPrimitivePaneRenderer | null => {
          const { _x1: x1, _y1: y1, _x2: x2, _y2: y2 } = this;
          if (x1 === null || y1 === null || x2 === null || y2 === null) {
            return null;
          }
          const color = this._color;
          const selected = this._selected;
          return {
            draw(target: CanvasTarget2D) {
              try {
                target.useMediaCoordinateSpace(({ context }) => {
                  const left = Math.min(x1, x2);
                  const top = Math.min(y1, y2);
                  const width = Math.max(2, Math.abs(x2 - x1));
                  const height = Math.max(2, Math.abs(y2 - y1));

                  context.save();
                  context.globalAlpha = selected ? 0.16 : 0.1;
                  context.fillStyle = color;
                  context.fillRect(left, top, width, height);

                  context.globalAlpha = 1;
                  context.strokeStyle = color;
                  context.lineWidth = selected ? 2.2 : 1.5;
                  context.strokeRect(left, top, width, height);
                  context.restore();
                });
              } catch {
                // Ignore transient canvas errors
              }
            },
          };
        },
      },
    ];
  }

  priceAxisViews(): readonly ISeriesPrimitiveAxisView[] {
    return buildTwoPointAxisViews(
      this._selected,
      this._p1,
      this._p2,
      this._y1,
      this._y2,
      this._color
    );
  }
}

export function formatDrawingPrompt(
  tool: ChartDrawingTool,
  step: boolean | number = false
): string | null {
  const hasFirstPoint = typeof step === 'number' ? step > 0 : Boolean(step);
  switch (tool) {
    case 'HORIZONTAL_LINE':
      return 'Chạm lên biểu đồ để đặt đường ngang hỗ trợ/kháng cự';
    case 'VERTICAL_LINE':
      return 'Chạm lên biểu đồ để đặt đường dọc đánh dấu phiên';
    case 'TEXT_NOTE':
      return 'Chạm lên biểu đồ để gắn nhãn ghi chú tại mức giá';
    case 'TRENDLINE':
      return hasFirstPoint
        ? 'Chạm điểm thứ 2 để hoàn tất đường xu hướng'
        : 'Chạm điểm thứ 1 trên biểu đồ';
    case 'RAY':
      return hasFirstPoint
        ? 'Chạm điểm thứ 2 để phóng tia xu hướng'
        : 'Chạm điểm gốc của tia xu hướng';
    case 'RECTANGLE':
      return hasFirstPoint
        ? 'Chạm góc đối diện để hoàn tất vùng chữ nhật'
        : 'Chạm góc thứ 1 của vùng hỗ trợ/kháng cự';
    case 'ELLIPSE':
      return hasFirstPoint
        ? 'Chạm điểm thứ 2 để hoàn tất hình Elip'
        : 'Chạm điểm đầu tiên để vẽ hình Elip';
    case 'PARALLEL_CHANNEL':
      return hasFirstPoint
        ? 'Chạm điểm thứ 2 để hoàn tất kênh giá song song'
        : 'Chạm điểm thứ 1 của đường kênh chính';
    case 'FIB_RETRACEMENT':
      return hasFirstPoint
        ? 'Chạm đỉnh/đáy còn lại để dựng các mức Fibonacci'
        : 'Chạm mốc 0 (đỉnh hoặc đáy) để vẽ Fibonacci';
    case 'LONG_POSITION':
      return hasFirstPoint
        ? 'Chạm mức chốt lời (TP) để hoàn tất kèo Mua (Long)'
        : 'Chạm giá Vào lệnh để đặt khung Mua (Long)';
    case 'SHORT_POSITION':
      return hasFirstPoint
        ? 'Chạm mức chốt lời (TP) để hoàn tất kèo Bán (Short)'
        : 'Chạm giá Vào lệnh để đặt khung Bán (Short)';
    case 'BRUSH':
      return 'Nhấn giữ và kéo trên biểu đồ để vẽ tự do';
    case 'PRICE_RANGE':
    case 'RULER':
      return hasFirstPoint
        ? 'Chạm điểm thứ 2 để đo chênh lệch giá & %'
        : 'Chạm điểm bắt đầu để đo biên độ giá';
    default:
      return null;
  }
}

/**
 * Self-contained ES5 runtime injected into TradingChartCanvas HTML/WebView.
 * Implements Lightweight Charts v5 ISeriesPrimitive drawing primitives with:
 * - Strict separation between drawing creation (activeTool !== 'NONE') and hit/edit selection ('NONE')
 * - Full controller API (attachToSeries, setTool, setDrawings, setMagnet, setLocked, setHidden, refreshTheme, handleClick, handlePointerDown/Move/Up)
 * - priceAxisViews() on selected/newly-finished shapes with < 18px collision avoidance
 * - >= 16px touch hit-test & real-time anchor/body dragging inside safe try/catch guards
 */
export function buildDrawingPrimitivesRuntimeScript(): string {
  return String.raw`
(function () {
  var DEFAULT_DRAW_COLOR = '#2563EB';
  var HIT_THRESHOLD = 18;
  var ANCHOR_HIT_THRESHOLD = 24;
  var AXIS_BADGE_MIN_GAP = 18;

  function pointToSegmentDist(px, py, x1, y1, x2, y2) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    var lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return Math.sqrt((px - x1) * (px - x1) + (py - y1) * (py - y1));
    var t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
    if (t < 0) t = 0;
    if (t > 1) t = 1;
    var rx = x1 + t * dx;
    var ry = y1 + t * dy;
    return Math.sqrt((px - rx) * (px - rx) + (py - ry) * (py - ry));
  }

  function pointToRayDist(px, py, x1, y1, x2, y2) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    var lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return Math.sqrt((px - x1) * (px - x1) + (py - y1) * (py - y1));
    var t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
    if (t < 0) t = 0;
    var rx = x1 + t * dx;
    var ry = y1 + t * dy;
    return Math.sqrt((px - rx) * (px - rx) + (py - ry) * (py - ry));
  }

  function hexToRgba(hex, alpha) {
    if (!hex || typeof hex !== 'string') return 'rgba(37, 99, 235, ' + alpha + ')';
    var clean = hex.replace('#', '');
    if (clean.length === 3) {
      clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
    }
    if (clean.length !== 6) return 'rgba(37, 99, 235, ' + alpha + ')';
    var r = parseInt(clean.slice(0, 2), 16);
    var g = parseInt(clean.slice(2, 4), 16);
    var b = parseInt(clean.slice(4, 6), 16);
    if (isNaN(r) || isNaN(g) || isNaN(b)) return 'rgba(37, 99, 235, ' + alpha + ')';
    return 'rgba(' + r + ',' + g + ',' + b + ',' + alpha + ')';
  }

  function cloneAnchor(a) {
    if (!a) return undefined;
    return { time: a.time, price: a.price };
  }

  function cloneDrawingItem(d) {
    var copy = {
      id: d.id,
      type: d.type,
      p1: cloneAnchor(d.p1),
      p2: d.p2 ? cloneAnchor(d.p2) : undefined,
      p3: d.p3 ? cloneAnchor(d.p3) : undefined,
      color: d.color,
      text: d.text,
      locked: d.locked,
      hidden: d.hidden
    };
    if (d.points && d.points.length) {
      copy.points = [];
      for (var i = 0; i < d.points.length; i++) {
        copy.points.push(cloneAnchor(d.points[i]));
      }
    }
    return copy;
  }

  function drawRoundedRectPath(ctx, x, y, w, h, r) {
    var rad = Math.min(r, w / 2, h / 2);
    if (rad < 0) rad = 0;
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  function drawAnchorCircle(ctx, x, y, color) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = color;
    ctx.stroke();
    ctx.restore();
  }

  function drawMidpointCircle(ctx, x, y, color) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, 6.5, 0, Math.PI * 2);
    ctx.fillStyle = hexToRgba(color, 0.14);
    ctx.fill();
    ctx.setLineDash([3, 2]);
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = color;
    ctx.stroke();
    ctx.restore();
  }

  function extendRayToBounds(x1, y1, x2, y2, width, height) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    if (Math.abs(dx) < 0.001 && Math.abs(dy) < 0.001) {
      return { x: width, y: y1 };
    }
    var candidates = [];
    if (dx > 0.001) candidates.push((width + 20 - x1) / dx);
    if (dx < -0.001) candidates.push((-20 - x1) / dx);
    if (dy > 0.001) candidates.push((height + 20 - y1) / dy);
    if (dy < -0.001) candidates.push((-20 - y1) / dy);
    var best = 1;
    for (var i = 0; i < candidates.length; i++) {
      if (candidates[i] > 0 && (best === 1 || candidates[i] < best)) {
        best = candidates[i];
      }
    }
    if (best < 1) best = Math.max(width, height) / Math.max(1, Math.hypot(dx, dy));
    return { x: x1 + dx * best, y: y1 + dy * best };
  }

  function createController(opts) {
    var drawings = [];
    var draftItem = null;
    var attachedPrimitives = [];
    var undoStack = [];
    var redoStack = [];
    var activeTool = 'NONE';
    var magnetEnabled = false;
    var locked = false;
    var hidden = false;
    var selectedId = null;
    var isMouseDownCreating = false;
    var isBrushing = false;
    var dragOriginPx = null;
    var editDrag = null;
    var lastPointerDownAt = 0;
    var mainSeries = null;

    function getChart() { return opts.getChart ? opts.getChart() : null; }
    function getTheme() { return opts.getTheme ? opts.getTheme() : {}; }
    function getBars() { return opts.getBars ? (opts.getBars() || []) : []; }
    function normalizeTime(t) { return opts.normalizeTime ? opts.normalizeTime(t) : t; }
    function postOut(msg) { if (opts.postOut) opts.postOut(msg); }

    function formatPrice(val) {
      if (typeof val !== 'number' || !isFinite(val)) return '';
      if (opts.formatPrice) return opts.formatPrice(val);
      if (Math.abs(val) >= 1000000000) {
        return (val / 1000000000).toFixed(2).replace(/\.?0+$/, '') + 'b';
      }
      if (Math.abs(val) >= 1000000) {
        return (val / 1000000).toFixed(2).replace(/\.?0+$/, '') + 'm';
      }
      if (Math.abs(val) >= 1000) {
        return Math.round(val).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
      }
      return val.toFixed(2);
    }

    function snapshot() {
      var arr = [];
      for (var i = 0; i < drawings.length; i++) {
        arr.push(cloneDrawingItem(drawings[i]));
      }
      undoStack.push(arr);
      if (undoStack.length > 40) undoStack.shift();
      redoStack = [];
    }

    function emitChange() {
      postOut({
        type: 'DRAWINGS_CHANGE',
        drawings: drawings,
        selectedId: selectedId,
        canUndo: undoStack.length > 0,
        canRedo: redoStack.length > 0
      });
    }

    function emitDraft(hasFirstPoint, toolName) {
      postOut({
        type: 'DRAWING_DRAFT',
        step: hasFirstPoint ? 1 : 0,
        tool: toolName || activeTool
      });
    }

    function computePositionMetrics(item) {
      var p1 = item.p1;
      var p2 = item.p2 || p1;
      var entry = p1.price;
      var isShort = item.type === 'SHORT_POSITION';
      var rawDiff = Math.abs(p2.price - entry);
      var minStep = Math.max(Math.abs(entry) * 0.015, 0.5);
      var diff = rawDiff > 0.0001 ? rawDiff : minStep;
      var tpPrice;
      var slPrice;
      if (!isShort) {
        tpPrice = p2.price >= entry ? p2.price : entry + diff;
        slPrice = entry - Math.max((tpPrice - entry) * 0.5, minStep * 0.5);
      } else {
        tpPrice = p2.price <= entry ? p2.price : entry - diff;
        slPrice = entry + Math.max((entry - tpPrice) * 0.5, minStep * 0.5);
      }
      var reward = Math.abs(tpPrice - entry);
      var risk = Math.max(0.0001, Math.abs(entry - slPrice));
      var rr = reward / risk;
      return {
        isShort: isShort,
        entryPrice: entry,
        tpPrice: tpPrice,
        slPrice: slPrice,
        rr: rr
      };
    }

    function resolveBaseColor(item) {
      var theme = getTheme();
      if (item.color) return item.color;
      if (item.type === 'RULER' || item.type === 'PRICE_RANGE') {
        var p2p = item.p2 ? item.p2.price : item.p1.price;
        return p2p >= item.p1.price ? (theme.up || '#16A34A') : (theme.down || '#DC2626');
      }
      return DEFAULT_DRAW_COLOR;
    }

    function buildAxisViewsForEntries(entries) {
      try {
        if (!entries || !entries.length) return [];
        var placed = [];
        for (var i = 0; i < entries.length; i++) {
          var e = entries[i];
          if (e.y === null || e.y === undefined || !isFinite(e.y)) continue;
          if (typeof e.price !== 'number' || !isFinite(e.price)) continue;
          placed.push({
            price: e.price,
            rawY: e.y,
            fixedY: e.y,
            color: e.color || DEFAULT_DRAW_COLOR
          });
        }
        if (!placed.length) return [];
        placed.sort(function (a, b) { return a.rawY - b.rawY; });
        for (var k = 1; k < placed.length; k++) {
          if (placed[k].fixedY - placed[k - 1].fixedY < AXIS_BADGE_MIN_GAP) {
            placed[k].fixedY = placed[k - 1].fixedY + AXIS_BADGE_MIN_GAP;
          }
        }
        var views = [];
        for (var j = 0; j < placed.length; j++) {
          (function (entryItem) {
            views.push({
              coordinate: function () { return entryItem.rawY; },
              fixedCoordinate: function () {
                return Math.abs(entryItem.fixedY - entryItem.rawY) > 0.25 ? entryItem.fixedY : undefined;
              },
              text: function () { return formatPrice(entryItem.price); },
              textColor: function () { return '#FFFFFF'; },
              backColor: function () { return entryItem.color; },
              visible: function () { return true; },
              tickVisible: function () { return true; }
            });
          })(placed[j]);
        }
        return views;
      } catch (e) {
        return [];
      }
    }

    function DrawingPrimitive(item, isDraft) {
      this.item = item;
      this.isDraft = Boolean(isDraft);
      this.param = null;
      this.coords = null;
    }

    DrawingPrimitive.prototype.attached = function (param) {
      this.param = param;
      this.updateAllViews();
    };

    DrawingPrimitive.prototype.detached = function () {
      this.param = null;
      this.coords = null;
    };

    DrawingPrimitive.prototype.requestUpdate = function () {
      this.updateAllViews();
      if (this.param && this.param.requestUpdate) {
        this.param.requestUpdate();
      }
    };

    DrawingPrimitive.prototype.updateAllViews = function () {
      try {
        if (!this.param || !this.item || !this.item.p1) {
          this.coords = null;
          return;
        }
        var chart = this.param.chart;
        var series = this.param.series;
        var ts = chart.timeScale();
        var p1 = this.item.p1;
        var p2 = this.item.p2 || p1;
        var p3 = this.item.p3 || null;

        var x1 = ts.timeToCoordinate(p1.time);
        var y1 = series.priceToCoordinate(p1.price);
        var x2 = ts.timeToCoordinate(p2.time);
        var y2 = series.priceToCoordinate(p2.price);
        var x3 = p3 ? ts.timeToCoordinate(p3.time) : null;
        var y3 = p3 ? series.priceToCoordinate(p3.price) : null;

        var pts = null;
        if (this.item.points && this.item.points.length) {
          pts = [];
          for (var i = 0; i < this.item.points.length; i++) {
            var pt = this.item.points[i];
            var px = ts.timeToCoordinate(pt.time);
            var py = series.priceToCoordinate(pt.price);
            if (px !== null && py !== null) {
              pts.push({ x: Number(px), y: Number(py) });
            }
          }
        }

        var posCoords = null;
        if (this.item.type === 'LONG_POSITION' || this.item.type === 'SHORT_POSITION') {
          var pm = computePositionMetrics(this.item);
          posCoords = {
            metrics: pm,
            yEntry: series.priceToCoordinate(pm.entryPrice),
            yTp: series.priceToCoordinate(pm.tpPrice),
            ySl: series.priceToCoordinate(pm.slPrice)
          };
        }

        this.coords = {
          x1: x1 !== null ? Number(x1) : null,
          y1: y1 !== null ? Number(y1) : null,
          x2: x2 !== null ? Number(x2) : null,
          y2: y2 !== null ? Number(y2) : null,
          x3: x3 !== null ? Number(x3) : null,
          y3: y3 !== null ? Number(y3) : null,
          pts: pts,
          pos: posCoords
        };
      } catch (e) {
        this.coords = null;
      }
    };

    DrawingPrimitive.prototype.priceAxisViews = function () {
      try {
        if (!this.item || this.item.hidden || hidden) return [];
        var isSel = this.isDraft || this.item.id === selectedId;
        if (!isSel) return [];
        if (!this.coords) this.updateAllViews();
        var c = this.coords;
        if (!c) return [];

        var t = this.item.type;
        var theme = getTheme();
        var baseColor = resolveBaseColor(this.item);

        if (t === 'HORIZONTAL_LINE' || t === 'VERTICAL_LINE' || t === 'TEXT_NOTE' || t === 'BRUSH') {
          return buildAxisViewsForEntries([
            { price: this.item.p1.price, y: c.y1, color: baseColor }
          ]);
        }

        if (t === 'LONG_POSITION' || t === 'SHORT_POSITION') {
          var pm = c.pos ? c.pos.metrics : computePositionMetrics(this.item);
          return buildAxisViewsForEntries([
            {
              price: pm.entryPrice,
              y: c.pos && c.pos.yEntry !== null ? Number(c.pos.yEntry) : c.y1,
              color: baseColor
            },
            {
              price: pm.tpPrice,
              y: c.pos && c.pos.yTp !== null ? Number(c.pos.yTp) : c.y2,
              color: theme.up || '#16A34A'
            },
            {
              price: pm.slPrice,
              y: c.pos && c.pos.ySl !== null ? Number(c.pos.ySl) : null,
              color: theme.down || '#DC2626'
            }
          ]);
        }

        var entries = [{ price: this.item.p1.price, y: c.y1, color: baseColor }];
        if (this.item.p2) {
          entries.push({ price: this.item.p2.price, y: c.y2, color: baseColor });
        }
        if (t === 'PARALLEL_CHANNEL' && this.item.p3) {
          entries.push({ price: this.item.p3.price, y: c.y3, color: baseColor });
        }
        return buildAxisViewsForEntries(entries);
      } catch (e) {
        return [];
      }
    };

    DrawingPrimitive.prototype.paneViews = function () {
      var self = this;
      return [{
        zOrder: function () { return 'top'; },
        renderer: function () {
          try {
            if (!self.item || self.item.hidden || hidden) return null;
            self.updateAllViews();
            var c = self.coords;
            if (!c) return null;
            var item = self.item;
            var isSel = self.isDraft || item.id === selectedId;
            var theme = getTheme();
            var baseColor = resolveBaseColor(item);

            return {
              draw: function (target) {
                try {
                  target.useMediaCoordinateSpace(function (scope) {
                    var ctx = scope.context;
                    var media = scope.mediaSize;
                    var x1 = c.x1;
                    var y1 = c.y1;
                    var x2 = c.x2 !== null ? c.x2 : x1;
                    var y2 = c.y2 !== null ? c.y2 : y1;
                    var t = item.type;

                    ctx.save();

                    if (t === 'HORIZONTAL_LINE') {
                      if (y1 === null) { ctx.restore(); return; }
                      ctx.strokeStyle = baseColor;
                      ctx.lineWidth = isSel ? 2.4 : 1.6;
                      ctx.setLineDash([6, 4]);
                      ctx.beginPath();
                      ctx.moveTo(0, y1);
                      ctx.lineTo(media.width, y1);
                      ctx.stroke();
                      if (isSel) {
                        var mx = x1 !== null ? x1 : media.width * 0.5;
                        drawMidpointCircle(ctx, mx, y1, baseColor);
                      }
                      ctx.restore();
                      return;
                    }

                    if (t === 'VERTICAL_LINE') {
                      if (x1 === null) { ctx.restore(); return; }
                      ctx.strokeStyle = baseColor;
                      ctx.lineWidth = isSel ? 2.4 : 1.6;
                      ctx.setLineDash([6, 4]);
                      ctx.beginPath();
                      ctx.moveTo(x1, 0);
                      ctx.lineTo(x1, media.height);
                      ctx.stroke();
                      if (isSel) {
                        var my = y1 !== null ? y1 : media.height * 0.5;
                        drawAnchorCircle(ctx, x1, my, baseColor);
                      }
                      ctx.restore();
                      return;
                    }

                    if (t === 'BRUSH') {
                      var pts = c.pts;
                      if (!pts || pts.length < 1) { ctx.restore(); return; }
                      ctx.strokeStyle = baseColor;
                      ctx.lineWidth = isSel ? 3 : 2.2;
                      ctx.lineCap = 'round';
                      ctx.lineJoin = 'round';
                      ctx.beginPath();
                      ctx.moveTo(pts[0].x, pts[0].y);
                      for (var bi = 1; bi < pts.length; bi++) {
                        ctx.lineTo(pts[bi].x, pts[bi].y);
                      }
                      ctx.stroke();
                      if (isSel) {
                        drawAnchorCircle(ctx, pts[0].x, pts[0].y, baseColor);
                        drawAnchorCircle(ctx, pts[pts.length - 1].x, pts[pts.length - 1].y, baseColor);
                      }
                      ctx.restore();
                      return;
                    }

                    if (x1 === null || y1 === null) {
                      ctx.restore();
                      return;
                    }

                    if (t === 'TEXT_NOTE') {
                      var txt = item.text || 'Ghi chu';
                      ctx.font = '600 12px -apple-system, BlinkMacSystemFont, sans-serif';
                      var tw = ctx.measureText(txt).width + 18;
                      var bh = 24;
                      var rx = x1 + 8;
                      var ry = y1 - bh / 2;
                      drawRoundedRectPath(ctx, rx, ry, tw, bh, 6);
                      ctx.fillStyle = hexToRgba(baseColor, isSel ? 0.96 : 0.88);
                      ctx.fill();
                      if (isSel) {
                        ctx.strokeStyle = '#FFFFFF';
                        ctx.lineWidth = 1.5;
                        ctx.stroke();
                      }
                      ctx.fillStyle = '#FFFFFF';
                      ctx.textAlign = 'left';
                      ctx.textBaseline = 'middle';
                      ctx.fillText(txt, rx + 9, y1);
                      drawAnchorCircle(ctx, x1, y1, baseColor);
                      ctx.restore();
                      return;
                    }

                    if (x2 === null || y2 === null) {
                      if (isSel) drawAnchorCircle(ctx, x1, y1, baseColor);
                      ctx.restore();
                      return;
                    }

                    if (t === 'TRENDLINE') {
                      ctx.strokeStyle = baseColor;
                      ctx.lineWidth = isSel ? 2.6 : 1.8;
                      ctx.lineCap = 'round';
                      ctx.beginPath();
                      ctx.moveTo(x1, y1);
                      ctx.lineTo(x2, y2);
                      ctx.stroke();
                      if (isSel) {
                        drawMidpointCircle(ctx, (x1 + x2) / 2, (y1 + y2) / 2, baseColor);
                        drawAnchorCircle(ctx, x1, y1, baseColor);
                        drawAnchorCircle(ctx, x2, y2, baseColor);
                      }
                      ctx.restore();
                      return;
                    }

                    if (t === 'RAY') {
                      var endPt = extendRayToBounds(x1, y1, x2, y2, media.width, media.height);
                      ctx.strokeStyle = baseColor;
                      ctx.lineWidth = isSel ? 2.6 : 1.8;
                      ctx.lineCap = 'round';
                      ctx.beginPath();
                      ctx.moveTo(x1, y1);
                      ctx.lineTo(endPt.x, endPt.y);
                      ctx.stroke();
                      if (isSel) {
                        drawMidpointCircle(ctx, (x1 + x2) / 2, (y1 + y2) / 2, baseColor);
                        drawAnchorCircle(ctx, x1, y1, baseColor);
                        drawAnchorCircle(ctx, x2, y2, baseColor);
                      }
                      ctx.restore();
                      return;
                    }

                    if (t === 'RECTANGLE') {
                      var rLeft = Math.min(x1, x2);
                      var rTop = Math.min(y1, y2);
                      var rW = Math.max(2, Math.abs(x2 - x1));
                      var rH = Math.max(2, Math.abs(y2 - y1));
                      ctx.fillStyle = hexToRgba(baseColor, isSel ? 0.16 : 0.10);
                      ctx.fillRect(rLeft, rTop, rW, rH);
                      ctx.strokeStyle = baseColor;
                      ctx.lineWidth = isSel ? 2.4 : 1.5;
                      ctx.strokeRect(rLeft, rTop, rW, rH);
                      if (isSel) {
                        drawMidpointCircle(ctx, (x1 + x2) / 2, (y1 + y2) / 2, baseColor);
                        drawAnchorCircle(ctx, x1, y1, baseColor);
                        drawAnchorCircle(ctx, x2, y2, baseColor);
                      }
                      ctx.restore();
                      return;
                    }

                    if (t === 'ELLIPSE') {
                      var eCx = (x1 + x2) / 2;
                      var eCy = (y1 + y2) / 2;
                      var eRx = Math.max(4, Math.abs(x2 - x1) / 2);
                      var eRy = Math.max(4, Math.abs(y2 - y1) / 2);
                      ctx.beginPath();
                      if (ctx.ellipse) {
                        ctx.ellipse(eCx, eCy, eRx, eRy, 0, 0, Math.PI * 2);
                      } else {
                        ctx.save();
                        ctx.translate(eCx, eCy);
                        ctx.scale(eRx, eRy);
                        ctx.arc(0, 0, 1, 0, Math.PI * 2);
                        ctx.restore();
                      }
                      ctx.fillStyle = hexToRgba(baseColor, isSel ? 0.16 : 0.10);
                      ctx.fill();
                      ctx.strokeStyle = baseColor;
                      ctx.lineWidth = isSel ? 2.4 : 1.5;
                      ctx.stroke();
                      if (isSel) {
                        drawMidpointCircle(ctx, eCx, eCy, baseColor);
                        drawAnchorCircle(ctx, x1, y1, baseColor);
                        drawAnchorCircle(ctx, x2, y2, baseColor);
                      }
                      ctx.restore();
                      return;
                    }

                    if (t === 'PARALLEL_CHANNEL') {
                      var dyCh = c.y3 !== null ? (c.y3 - y1) : 44;
                      if (Math.abs(dyCh) < 8) dyCh = 44;
                      ctx.beginPath();
                      ctx.moveTo(x1, y1);
                      ctx.lineTo(x2, y2);
                      ctx.lineTo(x2, y2 + dyCh);
                      ctx.lineTo(x1, y1 + dyCh);
                      ctx.closePath();
                      ctx.fillStyle = hexToRgba(baseColor, isSel ? 0.16 : 0.10);
                      ctx.fill();

                      ctx.strokeStyle = baseColor;
                      ctx.lineWidth = isSel ? 2.4 : 1.6;
                      ctx.beginPath();
                      ctx.moveTo(x1, y1);
                      ctx.lineTo(x2, y2);
                      ctx.moveTo(x1, y1 + dyCh);
                      ctx.lineTo(x2, y2 + dyCh);
                      ctx.stroke();

                      ctx.save();
                      ctx.setLineDash([4, 4]);
                      ctx.lineWidth = 1.1;
                      ctx.beginPath();
                      ctx.moveTo(x1, y1 + dyCh / 2);
                      ctx.lineTo(x2, y2 + dyCh / 2);
                      ctx.stroke();
                      ctx.restore();

                      if (isSel) {
                        drawMidpointCircle(ctx, (x1 + x2) / 2, (y1 + y2) / 2, baseColor);
                        drawAnchorCircle(ctx, x1, y1, baseColor);
                        drawAnchorCircle(ctx, x2, y2, baseColor);
                        drawAnchorCircle(ctx, c.x3 !== null ? c.x3 : x1, y1 + dyCh, baseColor);
                      }
                      ctx.restore();
                      return;
                    }

                    if (t === 'FIB_RETRACEMENT') {
                      var fLeft = Math.min(x1, x2);
                      var fRight = Math.max(x1, x2);
                      if (fRight - fLeft < 90) fRight = fLeft + 90;
                      var levels = [
                        { r: 0, label: '0', clr: '#64748B' },
                        { r: 0.236, label: '0.236', clr: '#EF4444' },
                        { r: 0.382, label: '0.382', clr: '#F59E0B' },
                        { r: 0.5, label: '0.5', clr: '#10B981' },
                        { r: 0.618, label: '0.618', clr: '#3B82F6' },
                        { r: 0.786, label: '0.786', clr: '#8B5CF6' },
                        { r: 1, label: '1', clr: '#64748B' }
                      ];
                      ctx.save();
                      ctx.setLineDash([3, 3]);
                      ctx.strokeStyle = hexToRgba(baseColor, 0.55);
                      ctx.lineWidth = 1.1;
                      ctx.beginPath();
                      ctx.moveTo(x1, y1);
                      ctx.lineTo(x2, y2);
                      ctx.stroke();
                      ctx.restore();

                      var pStart = item.p1.price;
                      var pSpan = item.p2.price - item.p1.price;
                      var ySpan = y2 - y1;
                      ctx.font = '600 10px -apple-system, BlinkMacSystemFont, sans-serif';
                      for (var fi = 0; fi < levels.length; fi++) {
                        var lv = levels[fi];
                        var fy = y1 + ySpan * lv.r;
                        if (fi > 0) {
                          var prevY = y1 + ySpan * levels[fi - 1].r;
                          ctx.fillStyle = hexToRgba(lv.clr, isSel ? 0.09 : 0.06);
                          ctx.fillRect(fLeft, Math.min(prevY, fy), fRight - fLeft, Math.abs(fy - prevY));
                        }
                        ctx.strokeStyle = lv.clr;
                        ctx.lineWidth = isSel ? 1.7 : 1.2;
                        ctx.beginPath();
                        ctx.moveTo(fLeft, fy);
                        ctx.lineTo(fRight, fy);
                        ctx.stroke();

                        var lvPrice = pStart + pSpan * lv.r;
                        ctx.fillStyle = lv.clr;
                        ctx.textAlign = 'left';
                        ctx.textBaseline = 'bottom';
                        ctx.fillText(lv.label + ' (' + formatPrice(lvPrice) + ')', fLeft + 4, fy - 2);
                      }
                      if (isSel) {
                        drawMidpointCircle(ctx, (x1 + x2) / 2, (y1 + y2) / 2, baseColor);
                        drawAnchorCircle(ctx, x1, y1, baseColor);
                        drawAnchorCircle(ctx, x2, y2, baseColor);
                      }
                      ctx.restore();
                      return;
                    }

                    if (t === 'LONG_POSITION' || t === 'SHORT_POSITION') {
                      var pmDraw = c.pos ? c.pos.metrics : computePositionMetrics(item);
                      var pLeft = Math.min(x1, x2);
                      var pRight = Math.max(x1, x2);
                      if (pRight - pLeft < 84) pRight = pLeft + 84;
                      var pW = pRight - pLeft;
                      var yE = c.pos && c.pos.yEntry !== null ? Number(c.pos.yEntry) : y1;
                      var yT = c.pos && c.pos.yTp !== null ? Number(c.pos.yTp) : y2;
                      var yS = c.pos && c.pos.ySl !== null ? Number(c.pos.ySl) : (yE + (yE - yT) * 0.5);
                      var upClr = theme.up || '#16A34A';
                      var downClr = theme.down || '#DC2626';

                      ctx.fillStyle = hexToRgba(upClr, isSel ? 0.24 : 0.16);
                      ctx.fillRect(pLeft, Math.min(yE, yT), pW, Math.max(4, Math.abs(yT - yE)));
                      ctx.strokeStyle = upClr;
                      ctx.lineWidth = isSel ? 1.8 : 1.2;
                      ctx.strokeRect(pLeft, Math.min(yE, yT), pW, Math.max(4, Math.abs(yT - yE)));

                      ctx.fillStyle = hexToRgba(downClr, isSel ? 0.24 : 0.16);
                      ctx.fillRect(pLeft, Math.min(yE, yS), pW, Math.max(4, Math.abs(yS - yE)));
                      ctx.strokeStyle = downClr;
                      ctx.strokeRect(pLeft, Math.min(yE, yS), pW, Math.max(4, Math.abs(yS - yE)));

                      ctx.strokeStyle = baseColor;
                      ctx.lineWidth = isSel ? 2.2 : 1.6;
                      ctx.beginPath();
                      ctx.moveTo(pLeft, yE);
                      ctx.lineTo(pRight, yE);
                      ctx.stroke();

                      var rrText = (pmDraw.isShort ? 'SHORT' : 'LONG') + '  R:R ' + pmDraw.rr.toFixed(2);
                      ctx.font = '600 10.5px -apple-system, BlinkMacSystemFont, sans-serif';
                      var rrW = ctx.measureText(rrText).width + 14;
                      drawRoundedRectPath(ctx, pLeft + pW / 2 - rrW / 2, yE - 10, rrW, 20, 5);
                      ctx.fillStyle = baseColor;
                      ctx.fill();
                      ctx.fillStyle = '#FFFFFF';
                      ctx.textAlign = 'center';
                      ctx.textBaseline = 'middle';
                      ctx.fillText(rrText, pLeft + pW / 2, yE);

                      if (isSel) {
                        drawAnchorCircle(ctx, x1, yE, baseColor);
                        drawAnchorCircle(ctx, x2, yT, upClr);
                      }
                      ctx.restore();
                      return;
                    }

                    // RULER / PRICE_RANGE
                    var mLeft = Math.min(x1, x2);
                    var mTop = Math.min(y1, y2);
                    var mW = Math.max(2, Math.abs(x2 - x1));
                    var mH = Math.max(2, Math.abs(y2 - y1));
                    var priceDiff = item.p2.price - item.p1.price;
                    var pct = item.p1.price !== 0 ? (priceDiff / item.p1.price) * 100 : 0;
                    var isUp = priceDiff >= 0;
                    var rColor = isUp ? (theme.up || '#16A34A') : (theme.down || '#DC2626');

                    ctx.fillStyle = hexToRgba(rColor, isSel ? 0.22 : 0.14);
                    ctx.fillRect(mLeft, mTop, mW, mH);
                    ctx.strokeStyle = rColor;
                    ctx.lineWidth = isSel ? 2.2 : 1.4;
                    ctx.strokeRect(mLeft, mTop, mW, mH);

                    var bars = getBars();
                    var idx1 = -1;
                    var idx2 = -1;
                    for (var bi2 = 0; bi2 < bars.length; bi2++) {
                      if (bars[bi2].time === item.p1.time) idx1 = bi2;
                      if (bars[bi2].time === item.p2.time) idx2 = bi2;
                    }
                    var barSpan = idx1 >= 0 && idx2 >= 0 ? Math.abs(idx2 - idx1) + 1 : 1;
                    var sign = isUp ? '+' : '';
                    var rLabel = sign + formatPrice(priceDiff) + ' (' + sign + pct.toFixed(2) + '%) · ' + barSpan + ' phien';
                    ctx.font = '600 11px -apple-system, BlinkMacSystemFont, sans-serif';
                    var rLabelW = ctx.measureText(rLabel).width + 16;
                    var rBoxX = mLeft + mW / 2 - rLabelW / 2;
                    if (rBoxX < 6) rBoxX = 6;
                    if (rBoxX + rLabelW > media.width - 6) rBoxX = media.width - 6 - rLabelW;
                    var rBoxY = isUp ? mTop - 28 : mTop + mH + 6;
                    if (rBoxY < 6) rBoxY = mTop + 6;
                    if (rBoxY + 22 > media.height - 6) rBoxY = mTop - 28;
                    drawRoundedRectPath(ctx, rBoxX, rBoxY, rLabelW, 22, 6);
                    ctx.fillStyle = rColor;
                    ctx.fill();
                    ctx.fillStyle = '#FFFFFF';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText(rLabel, rBoxX + rLabelW / 2, rBoxY + 11);

                    if (isSel) {
                      drawMidpointCircle(ctx, (x1 + x2) / 2, (y1 + y2) / 2, rColor);
                      drawAnchorCircle(ctx, x1, y1, rColor);
                      drawAnchorCircle(ctx, x2, y2, rColor);
                    }
                    ctx.restore();
                  });
                } catch (e) {}
              }
            };
          } catch (e) {
            return null;
          }
        }
      }];
    };

    function requestChartRefresh() {
      for (var i = 0; i < attachedPrimitives.length; i++) {
        if (attachedPrimitives[i] && attachedPrimitives[i].requestUpdate) {
          attachedPrimitives[i].requestUpdate();
        }
      }
    }

    function detachAll() {
      if (!mainSeries) return;
      for (var i = 0; i < attachedPrimitives.length; i++) {
        try { mainSeries.detachPrimitive(attachedPrimitives[i]); } catch (e) {}
      }
      attachedPrimitives = [];
    }

    function renderAll() {
      detachAll();
      if (!mainSeries || hidden) return;
      for (var i = 0; i < drawings.length; i++) {
        var prim = new DrawingPrimitive(drawings[i], false);
        mainSeries.attachPrimitive(prim);
        attachedPrimitives.push(prim);
      }
      if (draftItem) {
        var dPrim = new DrawingPrimitive(draftItem, true);
        mainSeries.attachPrimitive(dPrim);
        attachedPrimitives.push(dPrim);
      }
    }

    function attachToSeries(series) {
      detachAll();
      mainSeries = series;
      renderAll();
    }

    function getAnchorPixel(anchor) {
      var chart = getChart();
      if (!chart || !mainSeries || !anchor) return null;
      try {
        var x = chart.timeScale().timeToCoordinate(anchor.time);
        var y = mainSeries.priceToCoordinate(anchor.price);
        if (x === null || y === null) return null;
        return { x: Number(x), y: Number(y) };
      } catch (e) {
        return null;
      }
    }

    function pointToAnchor(x, y) {
      var chart = getChart();
      var bars = getBars();
      if (!chart || !mainSeries || !bars.length) return null;
      try {
        var ts = chart.timeScale();
        var price = mainSeries.coordinateToPrice(y);
        if (price === null || !isFinite(price)) return null;

        var bar = null;
        var coordTime = null;
        if (ts.coordinateToTime) {
          coordTime = ts.coordinateToTime(x);
        }
        if (coordTime !== null && coordTime !== undefined) {
          var normCoord = normalizeTime(coordTime);
          for (var i = 0; i < bars.length; i++) {
            if (bars[i].time === normCoord) {
              bar = bars[i];
              break;
            }
          }
        }
        if (!bar) {
          var logical = ts.coordinateToLogical(x);
          var barIdx = logical === null ? bars.length - 1 : Math.round(logical);
          if (barIdx < 0) barIdx = 0;
          if (barIdx >= bars.length) barIdx = bars.length - 1;
          bar = bars[barIdx];
        }
        if (!bar) return null;

        if (magnetEnabled) {
          var ohlc = [bar.open, bar.high, bar.low, bar.close];
          var bestPrice = price;
          var bestPxDist = 999999;
          for (var j = 0; j < ohlc.length; j++) {
            var py = mainSeries.priceToCoordinate(ohlc[j]);
            if (py !== null) {
              var d = Math.abs(Number(py) - y);
              if (d < bestPxDist) {
                bestPxDist = d;
                bestPrice = ohlc[j];
              }
            }
          }
          if (bestPxDist <= 36) {
            price = bestPrice;
          }
        }

        return {
          time: normalizeTime(bar.time),
          price: Number(price)
        };
      } catch (e) {
        return null;
      }
    }

    function findPartHitOnDrawing(d, px, py) {
      var chart = getChart();
      if (!chart || !mainSeries || d.hidden || hidden) return null;
      var c1 = getAnchorPixel(d.p1);
      if (!c1) return null;
      var c2 = d.p2 ? getAnchorPixel(d.p2) : c1;
      var c3 = d.p3 ? getAnchorPixel(d.p3) : null;
      var t = d.type;

      if (d.id === selectedId) {
        if (t !== 'HORIZONTAL_LINE' && t !== 'VERTICAL_LINE' && t !== 'BRUSH') {
          if (Math.hypot(px - c1.x, py - c1.y) <= ANCHOR_HIT_THRESHOLD) return 'p1';
          if (c2 && d.p2 && Math.hypot(px - c2.x, py - c2.y) <= ANCHOR_HIT_THRESHOLD) return 'p2';
          if (c3 && d.p3 && Math.hypot(px - c3.x, py - c3.y) <= ANCHOR_HIT_THRESHOLD) return 'p3';
          if (c2 && d.p2) {
            var mx = (c1.x + c2.x) / 2;
            var my = (c1.y + c2.y) / 2;
            if (Math.hypot(px - mx, py - my) <= ANCHOR_HIT_THRESHOLD) return 'body';
          }
        }
      }

      if (t === 'HORIZONTAL_LINE') {
        return Math.abs(py - c1.y) <= HIT_THRESHOLD ? 'p1' : null;
      }
      if (t === 'VERTICAL_LINE') {
        return Math.abs(px - c1.x) <= HIT_THRESHOLD ? 'p1' : null;
      }
      if (t === 'TEXT_NOTE') {
        if (Math.hypot(px - c1.x, py - c1.y) <= ANCHOR_HIT_THRESHOLD) return 'p1';
        if (px >= c1.x && px <= c1.x + 120 && Math.abs(py - c1.y) <= HIT_THRESHOLD) return 'p1';
        return null;
      }
      if (t === 'BRUSH' && d.points && d.points.length) {
        var prevPt = getAnchorPixel(d.points[0]);
        for (var bi = 1; bi < d.points.length; bi++) {
          var curPt = getAnchorPixel(d.points[bi]);
          if (prevPt && curPt && pointToSegmentDist(px, py, prevPt.x, prevPt.y, curPt.x, curPt.y) <= HIT_THRESHOLD) {
            return 'body';
          }
          prevPt = curPt;
        }
        return null;
      }

      if (!c2) return null;
      if (Math.hypot(px - c1.x, py - c1.y) <= HIT_THRESHOLD) return 'p1';
      if (Math.hypot(px - c2.x, py - c2.y) <= HIT_THRESHOLD) return 'p2';

      if (t === 'TRENDLINE') {
        return pointToSegmentDist(px, py, c1.x, c1.y, c2.x, c2.y) <= HIT_THRESHOLD ? 'body' : null;
      }
      if (t === 'RAY') {
        return pointToRayDist(px, py, c1.x, c1.y, c2.x, c2.y) <= HIT_THRESHOLD ? 'body' : null;
      }
      if (t === 'PARALLEL_CHANNEL') {
        var dyCh = c3 ? (c3.y - c1.y) : 44;
        if (Math.abs(dyCh) < 8) dyCh = 44;
        if (pointToSegmentDist(px, py, c1.x, c1.y, c2.x, c2.y) <= HIT_THRESHOLD) return 'body';
        if (pointToSegmentDist(px, py, c1.x, c1.y + dyCh, c2.x, c2.y + dyCh) <= HIT_THRESHOLD) return 'body';
        return null;
      }
      if (t === 'LONG_POSITION' || t === 'SHORT_POSITION') {
        var pm = computePositionMetrics(d);
        var pL = Math.min(c1.x, c2.x) - 10;
        var pR = Math.max(c1.x, c2.x, pL + 84) + 10;
        var yE = Number(mainSeries.priceToCoordinate(pm.entryPrice) || c1.y);
        var yT = Number(mainSeries.priceToCoordinate(pm.tpPrice) || c2.y);
        var yS = Number(mainSeries.priceToCoordinate(pm.slPrice) || c1.y);
        var minY = Math.min(yE, yT, yS) - 10;
        var maxY = Math.max(yE, yT, yS) + 10;
        if (px >= pL && px <= pR && py >= minY && py <= maxY) {
          if (Math.abs(py - yT) <= HIT_THRESHOLD) return 'p2';
          if (Math.abs(py - yE) <= HIT_THRESHOLD) return 'p1';
          return 'body';
        }
        return null;
      }

      var left = Math.min(c1.x, c2.x);
      var right = Math.max(c1.x, c2.x);
      if (t === 'FIB_RETRACEMENT' && right - left < 90) right = left + 90;
      var top = Math.min(c1.y, c2.y);
      var bottom = Math.max(c1.y, c2.y);
      if (px >= left - HIT_THRESHOLD && px <= right + HIT_THRESHOLD && py >= top - HIT_THRESHOLD && py <= bottom + HIT_THRESHOLD) {
        return 'body';
      }
      return null;
    }

    function hitTest(px, py) {
      if (selectedId) {
        for (var s = drawings.length - 1; s >= 0; s--) {
          if (drawings[s].id === selectedId) {
            var sp = findPartHitOnDrawing(drawings[s], px, py);
            if (sp) return { drawing: drawings[s], part: sp };
          }
        }
      }
      for (var i = drawings.length - 1; i >= 0; i--) {
        var part = findPartHitOnDrawing(drawings[i], px, py);
        if (part) return { drawing: drawings[i], part: part };
      }
      return null;
    }

    function finishNewDrawing(item) {
      snapshot();
      drawings.push(item);
      draftItem = null;
      selectedId = item.id;
      renderAll();
      emitDraft(false, activeTool);
      emitChange();
    }

    function handleCreatePointerDown(x, y) {
      if (locked) return;
      var anchor = pointToAnchor(x, y);
      if (!anchor) return;

      if (activeTool === 'HORIZONTAL_LINE' || activeTool === 'VERTICAL_LINE' || activeTool === 'TEXT_NOTE') {
        finishNewDrawing({
          id: 'draw_' + Date.now() + '_' + Math.floor(Math.random() * 10000),
          type: activeTool,
          p1: anchor,
          color: DEFAULT_DRAW_COLOR,
          text: activeTool === 'TEXT_NOTE' ? 'Ghi chu' : undefined
        });
        return;
      }

      if (activeTool === 'BRUSH') {
        isBrushing = true;
        draftItem = {
          id: 'draw_' + Date.now() + '_' + Math.floor(Math.random() * 10000),
          type: 'BRUSH',
          p1: anchor,
          points: [anchor],
          color: DEFAULT_DRAW_COLOR
        };
        renderAll();
        return;
      }

      if (!draftItem) {
        isMouseDownCreating = true;
        dragOriginPx = { x: x, y: y };
        draftItem = {
          id: 'draw_' + Date.now() + '_' + Math.floor(Math.random() * 10000),
          type: activeTool,
          p1: anchor,
          p2: anchor,
          color: DEFAULT_DRAW_COLOR
        };
        renderAll();
        emitDraft(true, draftItem.type);
      } else {
        draftItem.p2 = anchor;
        var finished = cloneDrawingItem(draftItem);
        isMouseDownCreating = false;
        dragOriginPx = null;
        finishNewDrawing(finished);
      }
    }

    function handlePointerDown(x, y) {
      lastPointerDownAt = Date.now();
      // Branch 1: activeTool !== 'NONE' -> strictly create new drawing, skip hit/edit selection
      if (activeTool !== 'NONE') {
        handleCreatePointerDown(x, y);
        return;
      }

      // Branch 2: activeTool === 'NONE' -> cursor selection & anchor drag editing
      var hit = hitTest(x, y);
      if (hit) {
        var prevSelected = selectedId;
        selectedId = hit.drawing.id;
        if (!locked && !hit.drawing.locked) {
          var orig = cloneDrawingItem(hit.drawing);
          var origPtsPx = null;
          if (orig.points && orig.points.length) {
            origPtsPx = [];
            for (var k = 0; k < orig.points.length; k++) {
              origPtsPx.push(getAnchorPixel(orig.points[k]));
            }
          }
          editDrag = {
            drawing: hit.drawing,
            part: hit.part,
            startX: x,
            startY: y,
            orig: orig,
            origP1Px: getAnchorPixel(orig.p1),
            origP2Px: orig.p2 ? getAnchorPixel(orig.p2) : null,
            origP3Px: orig.p3 ? getAnchorPixel(orig.p3) : null,
            origPtsPx: origPtsPx,
            didMove: false
          };
          if (opts.setPanLockedForEdit) opts.setPanLockedForEdit(true);
        }
        if (prevSelected !== selectedId) {
          requestChartRefresh();
          emitChange();
        }
        return;
      }

      if (selectedId !== null) {
        selectedId = null;
        requestChartRefresh();
        emitChange();
      }
    }

    function handlePointerMove(x, y) {
      if (editDrag && !locked && !editDrag.drawing.locked) {
        var d = editDrag.drawing;
        var distMoved = Math.hypot(x - editDrag.startX, y - editDrag.startY);
        if (distMoved > 2 && !editDrag.didMove) {
          snapshot();
          editDrag.didMove = true;
        }
        if (editDrag.part === 'p1') {
          var a1 = pointToAnchor(x, y);
          if (a1) d.p1 = a1;
        } else if (editDrag.part === 'p2') {
          var a2 = pointToAnchor(x, y);
          if (a2) d.p2 = a2;
        } else if (editDrag.part === 'p3') {
          var a3 = pointToAnchor(x, y);
          if (a3) d.p3 = a3;
        } else if (editDrag.part === 'body') {
          var dx = x - editDrag.startX;
          var dy = y - editDrag.startY;
          if (editDrag.origP1Px) {
            var b1 = pointToAnchor(editDrag.origP1Px.x + dx, editDrag.origP1Px.y + dy);
            if (b1) d.p1 = b1;
          }
          if (editDrag.origP2Px) {
            var b2 = pointToAnchor(editDrag.origP2Px.x + dx, editDrag.origP2Px.y + dy);
            if (b2) d.p2 = b2;
          }
          if (editDrag.origP3Px) {
            var b3 = pointToAnchor(editDrag.origP3Px.x + dx, editDrag.origP3Px.y + dy);
            if (b3) d.p3 = b3;
          }
          if (editDrag.origPtsPx && d.points) {
            var nextPts = [];
            for (var i = 0; i < editDrag.origPtsPx.length; i++) {
              var op = editDrag.origPtsPx[i];
              if (op) {
                var np = pointToAnchor(op.x + dx, op.y + dy);
                if (np) nextPts.push(np);
              }
            }
            if (nextPts.length) d.points = nextPts;
          }
        }
        requestChartRefresh();
        return;
      }

      if (isBrushing && draftItem) {
        var bp = pointToAnchor(x, y);
        if (bp && draftItem.points) {
          draftItem.points.push(bp);
          requestChartRefresh();
        }
        return;
      }

      if (draftItem && activeTool !== 'NONE' && activeTool !== 'BRUSH') {
        var previewAnchor = pointToAnchor(x, y);
        if (previewAnchor) {
          draftItem.p2 = previewAnchor;
          requestChartRefresh();
        }
      }
    }

    function handlePointerUp(x, y) {
      if (editDrag) {
        if (opts.setPanLockedForEdit) opts.setPanLockedForEdit(false);
        if (editDrag.didMove) {
          emitChange();
        }
        editDrag = null;
        return;
      }

      if (isBrushing && draftItem) {
        isBrushing = false;
        var lastAnchor = pointToAnchor(x, y);
        if (lastAnchor && draftItem.points) {
          draftItem.points.push(lastAnchor);
        }
        var doneBrush = cloneDrawingItem(draftItem);
        finishNewDrawing(doneBrush);
        return;
      }

      if (isMouseDownCreating && draftItem && dragOriginPx) {
        var dragDist = Math.hypot(x - dragOriginPx.x, y - dragOriginPx.y);
        isMouseDownCreating = false;
        if (dragDist > 12) {
          var endAnchor = pointToAnchor(x, y);
          if (endAnchor) draftItem.p2 = endAnchor;
          var doneShape = cloneDrawingItem(draftItem);
          dragOriginPx = null;
          finishNewDrawing(doneShape);
        }
      }
    }

    function handleClick(param) {
      if (!param || !param.point) return;
      // Ignore if touchstart/mousedown already handled this tap within 350ms
      if (Date.now() - lastPointerDownAt < 350) return;
      handlePointerDown(param.point.x, param.point.y);
      handlePointerUp(param.point.x, param.point.y);
    }

    function handleCrosshairMove(param) {
      if (!param || !param.point) return;
      if (draftItem && activeTool !== 'NONE' && activeTool !== 'BRUSH') {
        var a = pointToAnchor(param.point.x, param.point.y);
        if (a) {
          draftItem.p2 = a;
          requestChartRefresh();
        }
      }
    }

    function setTool(tool) {
      activeTool = tool || 'NONE';
      draftItem = null;
      isMouseDownCreating = false;
      isBrushing = false;
      dragOriginPx = null;
      if (activeTool !== 'NONE' && selectedId !== null) {
        selectedId = null;
        emitChange();
      }
      renderAll();
      emitDraft(false, activeTool);
    }

    function setDrawings(items) {
      if (editDrag) return;
      var list = Array.isArray(items) ? items : [];
      drawings = [];
      for (var i = 0; i < list.length; i++) {
        drawings.push(cloneDrawingItem(list[i]));
      }
      if (selectedId) {
        var exists = false;
        for (var j = 0; j < drawings.length; j++) {
          if (drawings[j].id === selectedId) exists = true;
        }
        if (!exists) selectedId = null;
      }
      renderAll();
    }

    function setMagnet(enabled) {
      magnetEnabled = Boolean(enabled);
    }

    function setLocked(val) {
      locked = Boolean(val);
      if (locked && editDrag) {
        if (opts.setPanLockedForEdit) opts.setPanLockedForEdit(false);
        editDrag = null;
      }
    }

    function setHidden(val) {
      hidden = Boolean(val);
      renderAll();
    }

    function setOptions(o) {
      if (!o) return;
      if (typeof o.magnet === 'boolean') setMagnet(o.magnet);
      if (typeof o.locked === 'boolean') setLocked(o.locked);
      if (typeof o.hidden === 'boolean') setHidden(o.hidden);
    }

    function refreshTheme() {
      requestChartRefresh();
    }

    function undo() {
      if (!undoStack.length) return;
      var cur = [];
      for (var i = 0; i < drawings.length; i++) cur.push(cloneDrawingItem(drawings[i]));
      redoStack.push(cur);
      drawings = undoStack.pop();
      selectedId = null;
      renderAll();
      emitChange();
    }

    function redo() {
      if (!redoStack.length) return;
      var cur = [];
      for (var i = 0; i < drawings.length; i++) cur.push(cloneDrawingItem(drawings[i]));
      undoStack.push(cur);
      drawings = redoStack.pop();
      selectedId = null;
      renderAll();
      emitChange();
    }

    function clearAll() {
      if (!drawings.length && !draftItem) return;
      snapshot();
      drawings = [];
      draftItem = null;
      selectedId = null;
      renderAll();
      emitChange();
    }

    return {
      attachToSeries: attachToSeries,
      setSeries: attachToSeries,
      setTool: setTool,
      setDrawings: setDrawings,
      setMagnet: setMagnet,
      setLocked: setLocked,
      setHidden: setHidden,
      setOptions: setOptions,
      refreshTheme: refreshTheme,
      undo: undo,
      redo: redo,
      clear: clearAll,
      handleClick: handleClick,
      handlePointerDown: handlePointerDown,
      handlePointerMove: handlePointerMove,
      handlePointerUp: handlePointerUp,
      handleCrosshairMove: handleCrosshairMove,
      renderAll: renderAll
    };
  }

  window.__FINPULSE_DRAWINGS__ = {
    createController: createController
  };
})();
`;
}
