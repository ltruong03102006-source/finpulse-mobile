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
  if (Math.abs(price) >= 1000) {
    return Math.round(price).toLocaleString('en-US');
  }
  return price.toFixed(2);
}

/**
 * TypeScript ISeriesPrimitive implementation for a Horizontal Support/Resistance line
 * anchored to price with a right-axis price badge.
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
    if (!this._param) return;
    const coord = this._param.series.priceToCoordinate(this._price);
    this._y = coord === null ? null : Number(coord);
  }

  paneViews(): readonly IPrimitivePaneView[] {
    return [
      {
        zOrder: (): PrimitivePaneViewZOrder => 'top',
        renderer: (): IPrimitivePaneRenderer | null => {
          const y = this._y;
          if (y === null) return null;
          const color = this._color;
          const selected = this._selected;
          return {
            draw(target: CanvasTarget2D) {
              target.useMediaCoordinateSpace(({ context, mediaSize }) => {
                context.save();
                context.strokeStyle = color;
                context.lineWidth = selected ? 2.2 : 1.5;
                context.setLineDash([6, 4]);
                context.beginPath();
                context.moveTo(0, y);
                context.lineTo(mediaSize.width, y);
                context.stroke();
                context.restore();
              });
            },
          };
        },
      },
    ];
  }

  priceAxisViews(): readonly ISeriesPrimitiveAxisView[] {
    return [
      {
        coordinate: () => this._y ?? -1000,
        text: () => formatPriceLabel(this._price),
        textColor: () => '#FFFFFF',
        backColor: () => this._color,
        visible: () => this._y !== null,
        tickVisible: () => this._y !== null,
      },
    ];
  }
}

/**
 * TypeScript ISeriesPrimitive implementation for a 2-anchor Trendline segment.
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

  updateAllViews(): void {
    if (!this._param) return;
    const ts = this._param.chart.timeScale();
    const s = this._param.series;
    const x1 = ts.timeToCoordinate(this._p1.time as Time);
    const x2 = ts.timeToCoordinate(this._p2.time as Time);
    const y1 = s.priceToCoordinate(this._p1.price);
    const y2 = s.priceToCoordinate(this._p2.price);
    this._x1 = x1 === null ? null : Number(x1);
    this._x2 = x2 === null ? null : Number(x2);
    this._y1 = y1 === null ? null : Number(y1);
    this._y2 = y2 === null ? null : Number(y2);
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
              target.useMediaCoordinateSpace(({ context }) => {
                context.save();
                context.strokeStyle = color;
                context.lineWidth = selected ? 2.5 : 1.8;
                context.beginPath();
                context.moveTo(x1, y1);
                context.lineTo(x2, y2);
                context.stroke();

                const r = selected ? 5.5 : 3.5;
                [
                  [x1, y1],
                  [x2, y2],
                ].forEach(([cx, cy]) => {
                  context.beginPath();
                  context.arc(cx, cy, r, 0, Math.PI * 2);
                  context.fillStyle = selected ? '#FFFFFF' : color;
                  context.fill();
                  if (selected) {
                    context.lineWidth = 2;
                    context.strokeStyle = color;
                    context.stroke();
                  }
                });
                context.restore();
              });
            },
          };
        },
      },
    ];
  }
}

/**
 * TypeScript ISeriesPrimitive implementation for a Price Range (% & delta measurement box).
 */
export class PriceRangePrimitive implements ISeriesPrimitive<Time> {
  private _p1: ChartDrawingAnchor;
  private _p2: ChartDrawingAnchor;
  private _upColor: string;
  private _downColor: string;
  private _barCount: number;
  private _x1: number | null = null;
  private _y1: number | null = null;
  private _x2: number | null = null;
  private _y2: number | null = null;
  private _param: SeriesAttachedParameter<Time> | null = null;

  constructor(
    p1: ChartDrawingAnchor,
    p2: ChartDrawingAnchor,
    upColor: string,
    downColor: string,
    barCount = 1
  ) {
    this._p1 = p1;
    this._p2 = p2;
    this._upColor = upColor;
    this._downColor = downColor;
    this._barCount = barCount;
  }

  attached(param: SeriesAttachedParameter<Time>): void {
    this._param = param;
    this.updateAllViews();
  }

  detached(): void {
    this._param = null;
  }

  updateAllViews(): void {
    if (!this._param) return;
    const ts = this._param.chart.timeScale();
    const s = this._param.series;
    const x1 = ts.timeToCoordinate(this._p1.time as Time);
    const x2 = ts.timeToCoordinate(this._p2.time as Time);
    const y1 = s.priceToCoordinate(this._p1.price);
    const y2 = s.priceToCoordinate(this._p2.price);
    this._x1 = x1 === null ? null : Number(x1);
    this._x2 = x2 === null ? null : Number(x2);
    this._y1 = y1 === null ? null : Number(y1);
    this._y2 = y2 === null ? null : Number(y2);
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
          const diff = this._p2.price - this._p1.price;
          const pct = this._p1.price !== 0 ? (diff / this._p1.price) * 100 : 0;
          const isUp = diff >= 0;
          const stroke = isUp ? this._upColor : this._downColor;
          const labelText = `${diff >= 0 ? '+' : ''}${formatPriceLabel(diff)} (${pct >= 0 ? '+' : ''}${pct.toFixed(2)}%) · ${this._barCount} nến`;

          return {
            draw(target: CanvasTarget2D) {
              target.useMediaCoordinateSpace(({ context }) => {
                const left = Math.min(x1, x2);
                const top = Math.min(y1, y2);
                const width = Math.max(Math.abs(x2 - x1), 24);
                const height = Math.max(Math.abs(y2 - y1), 22);

                context.save();
                context.globalAlpha = 0.16;
                context.fillStyle = stroke;
                context.fillRect(left, top, width, height);

                context.globalAlpha = 0.85;
                context.strokeStyle = stroke;
                context.lineWidth = 1.2;
                context.strokeRect(left, top, width, height);

                const cx = left + width / 2;
                const cy = top + height / 2;
                context.font = '600 11px sans-serif';
                const textW = context.measureText(labelText).width;
                const pillW = textW + 14;
                const pillH = 20;
                context.globalAlpha = 0.92;
                context.fillStyle = stroke;
                context.beginPath();
                context.roundRect(cx - pillW / 2, cy - pillH / 2, pillW, pillH, 6);
                context.fill();

                context.globalAlpha = 1;
                context.fillStyle = '#FFFFFF';
                context.textAlign = 'center';
                context.textBaseline = 'middle';
                context.fillText(labelText, cx, cy);
                context.restore();
              });
            },
          };
        },
      },
    ];
  }
}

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

  updateAllViews(): void {
    if (!this._param) return;
    const ts = this._param.chart.timeScale();
    const s = this._param.series;
    const x1 = ts.timeToCoordinate(this._p1.time as Time);
    const x2 = ts.timeToCoordinate(this._p2.time as Time);
    const y1 = s.priceToCoordinate(this._p1.price);
    const y2 = s.priceToCoordinate(this._p2.price);
    this._x1 = x1 === null ? null : Number(x1);
    this._x2 = x2 === null ? null : Number(x2);
    this._y1 = y1 === null ? null : Number(y1);
    this._y2 = y2 === null ? null : Number(y2);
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
              target.useMediaCoordinateSpace(({ context }) => {
                const left = Math.min(x1, x2);
                const top = Math.min(y1, y2);
                const width = Math.max(Math.abs(x2 - x1), 16);
                const height = Math.max(Math.abs(y2 - y1), 16);
                context.save();
                context.globalAlpha = 0.14;
                context.fillStyle = color;
                context.fillRect(left, top, width, height);
                context.globalAlpha = 0.85;
                context.strokeStyle = color;
                context.lineWidth = selected ? 2 : 1.4;
                context.strokeRect(left, top, width, height);
                context.restore();
              });
            },
          };
        },
      },
    ];
  }
}

export function formatDrawingPrompt(
  tool: ChartDrawingTool,
  draftStep: 0 | 1
): string | null {
  if (tool === 'HORIZONTAL_LINE') {
    return 'Chạm 1 điểm trên biểu đồ để đặt đường ngang hỗ trợ/kháng cự';
  }
  if (tool === 'TRENDLINE') {
    return draftStep === 0
      ? 'Chạm điểm thứ 1 trên biểu đồ để bắt đầu đường xu hướng'
      : 'Chạm điểm thứ 2 để hoàn tất đường xu hướng';
  }
  if (tool === 'RECTANGLE') {
    return draftStep === 0
      ? 'Chạm góc thứ 1 trên biểu đồ để vẽ vùng chữ nhật'
      : 'Chạm góc đối diện để hoàn tất vùng chữ nhật';
  }
  if (tool === 'PRICE_RANGE' || tool === 'RULER') {
    return draftStep === 0
      ? 'Chạm điểm thứ 1 trên biểu đồ để bắt đầu đo biên độ'
      : 'Chạm điểm thứ 2 để hoàn tất thước đo giá & %';
  }
  return null;
}

/**
 * Self-contained ES5 runtime script injected into TradingChartCanvas HTML to attach
 * Lightweight Charts v5 ISeriesPrimitive drawing overlays & interactive pointer handling.
 */
export function buildDrawingPrimitivesRuntimeScript(): string {
  return `(function () {
  function toRgbaLocal(color, alpha) {
    if (typeof color !== 'string') return 'rgba(37,99,235,' + alpha + ')';
    var hex = color.replace('#', '').trim();
    if (hex.length === 3) {
      hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
    }
    if (hex.length !== 6) return color;
    var r = parseInt(hex.slice(0, 2), 16);
    var g = parseInt(hex.slice(2, 4), 16);
    var b = parseInt(hex.slice(4, 6), 16);
    return 'rgba(' + r + ',' + g + ',' + b + ',' + alpha + ')';
  }

  function formatLabelPrice(price) {
    var n = Number(price);
    if (!isFinite(n)) return '';
    if (Math.abs(n) >= 1000) {
      return Math.round(n).toLocaleString('en-US');
    }
    return n.toFixed(2);
  }

  function distToSegment(px, py, x1, y1, x2, y2) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    var lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return Math.hypot(px - x1, py - y1);
    var t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  function drawRoundedBox(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function createPrimitiveForItem(item, ctxState) {
    var param = null;
    var coords = { x1: null, y1: null, x2: null, y2: null };

    function computeCoords() {
      if (!param || !item.points || item.points.length === 0) return;
      var ts = param.chart.timeScale();
      var s = param.series;
      var p1 = item.points[0];
      coords.y1 = s.priceToCoordinate(p1.price);
      coords.x1 = p1.time != null ? ts.timeToCoordinate(p1.time) : null;
      if (item.points[1]) {
        var p2 = item.points[1];
        coords.y2 = s.priceToCoordinate(p2.price);
        coords.x2 = p2.time != null ? ts.timeToCoordinate(p2.time) : null;
      } else {
        coords.x2 = null;
        coords.y2 = null;
      }
    }

    function getColor() {
      var theme = ctxState.getTheme();
      if (item.color) return item.color;
      if (item.tool === 'HORIZONTAL_LINE') return theme.ref;
      return theme.brand;
    }

    return {
      _item: item,
      _coords: coords,
      attached: function (p) {
        param = p;
        computeCoords();
        if (param && param.requestUpdate) {
          param.requestUpdate();
        }
      },
      detached: function () {
        param = null;
      },
      updateAllViews: function () {
        computeCoords();
      },
      priceAxisViews: function () {
        if (item.tool !== 'HORIZONTAL_LINE') return [];
        return [
          {
            coordinate: function () {
              return coords.y1 != null ? coords.y1 : -1000;
            },
            text: function () {
              return formatLabelPrice(item.points[0].price);
            },
            textColor: function () {
              return '#FFFFFF';
            },
            backColor: function () {
              return getColor();
            },
            visible: function () {
              return coords.y1 != null;
            },
            tickVisible: function () {
              return coords.y1 != null;
            },
          },
        ];
      },
      paneViews: function () {
        return [
          {
            zOrder: function () {
              return 'top';
            },
            renderer: function () {
              computeCoords();
              var theme = ctxState.getTheme();
              var isSelected = ctxState.getSelectedId() === item.id;
              var isDraft = Boolean(item.isDraft);

              if (item.tool === 'HORIZONTAL_LINE') {
                if (coords.y1 == null) return null;
                var yLine = coords.y1;
                var hColor = getColor();
                return {
                  draw: function (target) {
                    target.useMediaCoordinateSpace(function (scope) {
                      var ctx = scope.context;
                      ctx.save();
                      ctx.strokeStyle = hColor;
                      ctx.lineWidth = isSelected ? 2.2 : 1.5;
                      ctx.setLineDash([6, 4]);
                      ctx.beginPath();
                      ctx.moveTo(0, yLine);
                      ctx.lineTo(scope.mediaSize.width, yLine);
                      ctx.stroke();
                      ctx.restore();
                    });
                  },
                };
              }

              if (item.tool === 'TRENDLINE') {
                if (coords.x1 == null || coords.y1 == null) return null;
                var tx1 = coords.x1;
                var ty1 = coords.y1;
                var tx2 = coords.x2;
                var ty2 = coords.y2;
                var tColor = getColor();
                return {
                  draw: function (target) {
                    target.useMediaCoordinateSpace(function (scope) {
                      var ctx = scope.context;
                      ctx.save();
                      if (tx2 != null && ty2 != null) {
                        ctx.strokeStyle = tColor;
                        ctx.lineWidth = isSelected ? 2.6 : 1.8;
                        if (isDraft) ctx.setLineDash([5, 4]);
                        ctx.beginPath();
                        ctx.moveTo(tx1, ty1);
                        ctx.lineTo(tx2, ty2);
                        ctx.stroke();
                      }
                      var r = isSelected || isDraft ? 5.5 : 3.5;
                      var pts = tx2 != null && ty2 != null ? [[tx1, ty1], [tx2, ty2]] : [[tx1, ty1]];
                      for (var i = 0; i < pts.length; i++) {
                        ctx.beginPath();
                        ctx.arc(pts[i][0], pts[i][1], r, 0, Math.PI * 2);
                        ctx.fillStyle = isSelected || isDraft ? '#FFFFFF' : tColor;
                        ctx.fill();
                        if (isSelected || isDraft) {
                          ctx.lineWidth = 2;
                          ctx.strokeStyle = tColor;
                          ctx.stroke();
                        }
                      }
                      ctx.restore();
                    });
                  },
                };
              }

              if (item.tool === 'RECTANGLE') {
                if (coords.x1 == null || coords.y1 == null) return null;
                var bx1 = coords.x1;
                var by1 = coords.y1;
                var bx2 = coords.x2 != null ? coords.x2 : bx1;
                var by2 = coords.y2 != null ? coords.y2 : by1;
                var bColor = getColor();
                return {
                  draw: function (target) {
                    target.useMediaCoordinateSpace(function (scope) {
                      var ctx = scope.context;
                      ctx.save();
                      if (item.points.length < 2) {
                        ctx.beginPath();
                        ctx.arc(bx1, by1, 5.5, 0, Math.PI * 2);
                        ctx.fillStyle = '#FFFFFF';
                        ctx.fill();
                        ctx.lineWidth = 2;
                        ctx.strokeStyle = bColor;
                        ctx.stroke();
                        ctx.restore();
                        return;
                      }
                      var left = Math.min(bx1, bx2);
                      var top = Math.min(by1, by2);
                      var width = Math.max(Math.abs(bx2 - bx1), 16);
                      var height = Math.max(Math.abs(by2 - by1), 16);
                      ctx.fillStyle = toRgbaLocal(bColor, isDraft ? 0.1 : 0.15);
                      ctx.fillRect(left, top, width, height);
                      ctx.strokeStyle = toRgbaLocal(bColor, isSelected ? 0.95 : 0.8);
                      ctx.lineWidth = isSelected ? 2 : 1.4;
                      if (isDraft) ctx.setLineDash([4, 3]);
                      ctx.strokeRect(left, top, width, height);
                      ctx.setLineDash([]);
                      if (isSelected) {
                        [[bx1, by1], [bx2, by2], [bx1, by2], [bx2, by1]].forEach(function (pt) {
                          ctx.beginPath();
                          ctx.arc(pt[0], pt[1], 4.5, 0, Math.PI * 2);
                          ctx.fillStyle = '#FFFFFF';
                          ctx.fill();
                          ctx.lineWidth = 2;
                          ctx.strokeStyle = bColor;
                          ctx.stroke();
                        });
                      }
                      ctx.restore();
                    });
                  },
                };
              }

              if (item.tool === 'PRICE_RANGE' || item.tool === 'RULER') {
                if (coords.x1 == null || coords.y1 == null) return null;
                var rx1 = coords.x1;
                var ry1 = coords.y1;
                var rx2 = coords.x2 != null ? coords.x2 : rx1;
                var ry2 = coords.y2 != null ? coords.y2 : ry1;
                var p1 = item.points[0];
                var p2 = item.points[1] || p1;
                var diff = p2.price - p1.price;
                var pct = p1.price !== 0 ? (diff / p1.price) * 100 : 0;
                var rangeColor = diff >= 0 ? theme.up : theme.down;
                var barCount = ctxState.countBarsBetween(p1.time, p2.time);
                var sign = diff >= 0 ? '+' : '';
                var pctSign = pct >= 0 ? '+' : '';
                var badgeLabel =
                  sign +
                  formatLabelPrice(diff) +
                  ' (' +
                  pctSign +
                  pct.toFixed(2) +
                  '%) · ' +
                  barCount +
                  ' phiên';

                return {
                  draw: function (target) {
                    target.useMediaCoordinateSpace(function (scope) {
                      var ctx = scope.context;
                      ctx.save();
                      if (item.points.length < 2) {
                        ctx.beginPath();
                        ctx.arc(rx1, ry1, 5.5, 0, Math.PI * 2);
                        ctx.fillStyle = '#FFFFFF';
                        ctx.fill();
                        ctx.lineWidth = 2;
                        ctx.strokeStyle = theme.brand;
                        ctx.stroke();
                        ctx.restore();
                        return;
                      }
                      var left = Math.min(rx1, rx2);
                      var top = Math.min(ry1, ry2);
                      var width = Math.max(Math.abs(rx2 - rx1), 24);
                      var height = Math.max(Math.abs(ry2 - ry1), 22);

                      ctx.fillStyle = toRgbaLocal(rangeColor, isDraft ? 0.12 : 0.17);
                      ctx.fillRect(left, top, width, height);

                      ctx.strokeStyle = toRgbaLocal(rangeColor, isSelected ? 0.95 : 0.78);
                      ctx.lineWidth = isSelected ? 2 : 1.2;
                      if (isDraft) ctx.setLineDash([4, 3]);
                      ctx.strokeRect(left, top, width, height);
                      ctx.setLineDash([]);

                      // Center arrow/line indicator
                      ctx.strokeStyle = toRgbaLocal(rangeColor, 0.55);
                      ctx.lineWidth = 1;
                      ctx.beginPath();
                      ctx.moveTo(rx1, ry1);
                      ctx.lineTo(rx2, ry2);
                      ctx.stroke();

                      // Metric pill in center
                      ctx.font = '700 11px -apple-system, sans-serif';
                      var tw = ctx.measureText(badgeLabel).width;
                      var pw = tw + 14;
                      var ph = 21;
                      var cx = left + width / 2;
                      var cy = top + height / 2;
                      var clampedX = Math.max(4, Math.min(scope.mediaSize.width - pw - 4, cx - pw / 2));
                      var clampedY = Math.max(4, Math.min(scope.mediaSize.height - ph - 4, cy - ph / 2));

                      ctx.fillStyle = rangeColor;
                      drawRoundedBox(ctx, clampedX, clampedY, pw, ph, 6);
                      ctx.fill();

                      ctx.fillStyle = '#FFFFFF';
                      ctx.textAlign = 'center';
                      ctx.textBaseline = 'middle';
                      ctx.fillText(badgeLabel, clampedX + pw / 2, clampedY + ph / 2);

                      if (isSelected) {
                        [[rx1, ry1], [rx2, ry2]].forEach(function (pt) {
                          ctx.beginPath();
                          ctx.arc(pt[0], pt[1], 5, 0, Math.PI * 2);
                          ctx.fillStyle = '#FFFFFF';
                          ctx.fill();
                          ctx.lineWidth = 2;
                          ctx.strokeStyle = rangeColor;
                          ctx.stroke();
                        });
                      }
                      ctx.restore();
                    });
                  },
                };
              }
              return null;
            },
          },
        ];
      },
    };
  }

  window.__FINPULSE_DRAWINGS__ = {
    createController: function (opts) {
      var attachedSeries = null;
      var activeTool = 'NONE';
      var drawings = [];
      var draftStart = null;
      var draftHover = null;
      var selectedId = null;
      var magnetEnabled = false;
      var locked = false;
      var hidden = false;
      var attachedPrimitives = [];
      var draftPrimitive = null;
      var dragGesture = null;
      var suppressClickUntil = 0;

      var ctxState = {
        getTheme: opts.getTheme,
        getSelectedId: function () {
          return selectedId;
        },
        countBarsBetween: function (t1, t2) {
          var bars = opts.getBars();
          var i1 = -1;
          var i2 = -1;
          for (var i = 0; i < bars.length; i++) {
            if (bars[i].time === t1) i1 = i;
            if (bars[i].time === t2) i2 = i;
          }
          if (i1 >= 0 && i2 >= 0) return Math.abs(i2 - i1) + 1;
          return 1;
        },
      };

      function detachAll() {
        if (!attachedSeries) return;
        for (var i = 0; i < attachedPrimitives.length; i++) {
          try {
            attachedSeries.detachPrimitive(attachedPrimitives[i]);
          } catch (e) {}
        }
        attachedPrimitives = [];
        if (draftPrimitive) {
          try {
            attachedSeries.detachPrimitive(draftPrimitive);
          } catch (e) {}
          draftPrimitive = null;
        }
      }

      function rebuildPrimitives() {
        detachAll();
        if (!attachedSeries || hidden) return;
        for (var i = 0; i < drawings.length; i++) {
          var p = createPrimitiveForItem(drawings[i], ctxState);
          attachedSeries.attachPrimitive(p);
          attachedPrimitives.push(p);
        }
        if (
          !locked &&
          draftStart &&
          (activeTool === 'TRENDLINE' ||
            activeTool === 'RECTANGLE' ||
            activeTool === 'PRICE_RANGE' ||
            activeTool === 'RULER')
        ) {
          var pts = draftHover ? [draftStart, draftHover] : [draftStart];
          draftPrimitive = createPrimitiveForItem(
            { id: '__draft__', tool: activeTool, points: pts, isDraft: true },
            ctxState
          );
          attachedSeries.attachPrimitive(draftPrimitive);
        }
      }

      function toNumericBarTime(t) {
        if (typeof t === 'number') return t;
        var parsed = Date.parse(String(t));
        return isFinite(parsed) ? Math.floor(parsed / 1000) : null;
      }

      function snapPriceToBar(time, rawPrice) {
        if (!magnetEnabled) return rawPrice;
        var bars = opts.getBars();
        if (!bars || bars.length === 0) return rawPrice;
        var targetBar = null;
        for (var i = 0; i < bars.length; i++) {
          if (bars[i].time === time) {
            targetBar = bars[i];
            break;
          }
        }
        if (!targetBar) {
          var targetNum = toNumericBarTime(time);
          if (targetNum != null) {
            var bestTimeDist = Infinity;
            for (var k = 0; k < bars.length; k++) {
              var bNum = toNumericBarTime(bars[k].time);
              if (bNum != null) {
                var td = Math.abs(bNum - targetNum);
                if (td < bestTimeDist) {
                  bestTimeDist = td;
                  targetBar = bars[k];
                }
              }
            }
          }
        }
        if (!targetBar) return rawPrice;
        var candidates = [
          targetBar.open,
          targetBar.high,
          targetBar.low,
          targetBar.close,
        ];
        var best = candidates[0];
        var bestDiff = Math.abs(rawPrice - best);
        for (var j = 1; j < candidates.length; j++) {
          var d = Math.abs(rawPrice - candidates[j]);
          if (d < bestDiff) {
            bestDiff = d;
            best = candidates[j];
          }
        }
        return best;
      }

      function getPaneZeroBounds() {
        var chart = opts.getChart();
        if (!chart) return null;
        try {
          var p0 = chart.panes && chart.panes()[0];
          var h = p0 && p0.getHeight ? p0.getHeight() : null;
          var sz = chart.paneSize ? chart.paneSize(0) : null;
          return {
            width: sz && sz.width > 0 ? sz.width : 10000,
            height: h && h > 0 ? h : sz && sz.height > 0 ? sz.height : 10000,
          };
        } catch (e) {
          return null;
        }
      }

      function resolveAnchorFromPoint(x, y, explicitTime) {
        if (!attachedSeries) return null;
        var bounds = getPaneZeroBounds();
        var clampedX = bounds ? Math.max(0, Math.min(bounds.width - 1, x)) : x;
        var clampedY = bounds ? Math.max(0, Math.min(bounds.height - 1, y)) : y;
        var price = attachedSeries.coordinateToPrice(clampedY);
        if (price == null || !isFinite(price)) return null;
        var chart = opts.getChart();
        var bars = opts.getBars();
        var t = explicitTime != null ? opts.normalizeTime(explicitTime) : null;
        if (t == null && chart) {
          var coordTime = chart.timeScale().coordinateToTime(clampedX);
          t = opts.normalizeTime(coordTime);
        }
        if (t == null && chart && bars.length > 0) {
          var logical = chart.timeScale().coordinateToLogical(clampedX);
          if (logical != null && isFinite(logical)) {
            var idx = Math.max(0, Math.min(bars.length - 1, Math.round(logical)));
            t = bars[idx].time;
          }
        }
        if (t == null && bars.length > 0) {
          t = clampedX < 40 ? bars[0].time : bars[bars.length - 1].time;
        }
        if (t == null) return null;
        return { time: t, price: snapPriceToBar(t, Number(price)) };
      }

      function resolveAnchorFromParam(param) {
        if (!param || !param.point || !attachedSeries) return null;
        if (typeof param.paneIndex === 'number' && param.paneIndex !== 0) {
          return null;
        }
        return resolveAnchorFromPoint(param.point.x, param.point.y, param.time);
      }

      function isTwoPointTool(tool) {
        return (
          tool === 'TRENDLINE' ||
          tool === 'RECTANGLE' ||
          tool === 'PRICE_RANGE' ||
          tool === 'RULER'
        );
      }

      function commitTwoPoint(p1, p2) {
        var newTwoPt = {
          id: 'draw-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
          tool: activeTool,
          points: [p1, p2],
        };
        draftStart = null;
        draftHover = null;
        drawings = drawings.concat([newTwoPt]);
        selectedId = newTwoPt.id;
        rebuildPrimitives();
        opts.postOut({ type: 'DRAWING_DRAFT', step: 0, tool: activeTool });
        opts.postOut({ type: 'DRAWINGS_CHANGE', drawings: drawings });
      }

      return {
        attachToSeries: function (series) {
          attachedSeries = series;
          rebuildPrimitives();
        },
        setTool: function (tool) {
          activeTool = tool || 'NONE';
          draftStart = null;
          draftHover = null;
          if (activeTool !== 'NONE') {
            selectedId = null;
          }
          rebuildPrimitives();
          opts.postOut({ type: 'DRAWING_DRAFT', step: 0, tool: activeTool });
        },
        setDrawings: function (nextList) {
          drawings = Array.isArray(nextList) ? nextList.slice() : [];
          if (selectedId && !drawings.some(function (d) { return d.id === selectedId; })) {
            selectedId = null;
          }
          rebuildPrimitives();
        },
        refreshTheme: function () {
          rebuildPrimitives();
        },
        setMagnet: function (enabled) {
          magnetEnabled = Boolean(enabled);
        },
        setLocked: function (nextLocked) {
          locked = Boolean(nextLocked);
          if (locked) {
            draftStart = null;
            draftHover = null;
            selectedId = null;
            rebuildPrimitives();
          }
        },
        setHidden: function (nextHidden) {
          hidden = Boolean(nextHidden);
          rebuildPrimitives();
        },
        handleCrosshairMove: function (param) {
          if (
            locked ||
            !draftStart ||
            !isTwoPointTool(activeTool)
          ) {
            return;
          }
          var hoverAnchor = resolveAnchorFromParam(param);
          if (!hoverAnchor) return;
          draftHover = hoverAnchor;
          rebuildPrimitives();
        },
        handlePointerDown: function (x, y) {
          if (locked || hidden || !attachedSeries || !isTwoPointTool(activeTool)) {
            dragGesture = null;
            return;
          }
          if (draftStart) return;
          var bounds = getPaneZeroBounds();
          if (bounds && (y > bounds.height || x > bounds.width)) {
            dragGesture = null;
            return;
          }
          var startAnchor = resolveAnchorFromPoint(x, y, null);
          if (!startAnchor) return;
          dragGesture = {
            x: x,
            y: y,
            anchor: startAnchor,
            isDragging: false,
          };
        },
        handlePointerMove: function (x, y) {
          if (!dragGesture || locked || !isTwoPointTool(activeTool)) return;
          var dist = Math.hypot(x - dragGesture.x, y - dragGesture.y);
          if (!dragGesture.isDragging && dist < 14) return;
          dragGesture.isDragging = true;
          var moveAnchor = resolveAnchorFromPoint(x, y, null);
          if (!moveAnchor) return;
          draftStart = dragGesture.anchor;
          draftHover = moveAnchor;
          rebuildPrimitives();
        },
        handlePointerUp: function (x, y) {
          if (!dragGesture) return;
          var g = dragGesture;
          dragGesture = null;
          if (!g.isDragging || locked || !isTwoPointTool(activeTool)) return;
          var endAnchor = resolveAnchorFromPoint(x, y, null) || draftHover || g.anchor;
          suppressClickUntil = Date.now() + 260;
          commitTwoPoint(g.anchor, endAnchor);
        },
        handleClick: function (param) {
          if (!attachedSeries || !param || !param.point) return;
          if (Date.now() < suppressClickUntil) return;
          if (typeof param.paneIndex === 'number' && param.paneIndex !== 0) return;

          if (activeTool === 'NONE' || locked) {
            if (locked || hidden) return;
            var hitId = null;
            var bestDist = 18;
            var px = param.point.x;
            var py = param.point.y;
            for (var i = attachedPrimitives.length - 1; i >= 0; i--) {
              var pr = attachedPrimitives[i];
              var c = pr._coords;
              var it = pr._item;
              if (it.tool === 'HORIZONTAL_LINE' && c.y1 != null) {
                var dy = Math.abs(py - c.y1);
                if (dy < bestDist) {
                  bestDist = dy;
                  hitId = it.id;
                }
              } else if (
                (it.tool === 'TRENDLINE' ||
                  it.tool === 'RECTANGLE' ||
                  it.tool === 'PRICE_RANGE' ||
                  it.tool === 'RULER') &&
                c.x1 != null &&
                c.y1 != null &&
                c.x2 != null &&
                c.y2 != null
              ) {
                if (it.tool === 'TRENDLINE') {
                  var dLine = distToSegment(px, py, c.x1, c.y1, c.x2, c.y2);
                  if (dLine < bestDist) {
                    bestDist = dLine;
                    hitId = it.id;
                  }
                } else {
                  var inBox =
                    px >= Math.min(c.x1, c.x2) - 8 &&
                    px <= Math.max(c.x1, c.x2) + 8 &&
                    py >= Math.min(c.y1, c.y2) - 8 &&
                    py <= Math.max(c.y1, c.y2) + 8;
                  if (inBox) {
                    hitId = it.id;
                    break;
                  }
                }
              }
            }
            if (hitId !== selectedId) {
              selectedId = hitId;
              rebuildPrimitives();
            }
            return;
          }

          var anchor = resolveAnchorFromParam(param);
          if (!anchor) return;

          if (activeTool === 'HORIZONTAL_LINE') {
            var newH = {
              id: 'draw-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
              tool: 'HORIZONTAL_LINE',
              points: [anchor],
            };
            drawings = drawings.concat([newH]);
            selectedId = newH.id;
            rebuildPrimitives();
            opts.postOut({ type: 'DRAWINGS_CHANGE', drawings: drawings });
            return;
          }

          if (isTwoPointTool(activeTool)) {
            if (!draftStart) {
              draftStart = anchor;
              draftHover = anchor;
              rebuildPrimitives();
              opts.postOut({ type: 'DRAWING_DRAFT', step: 1, tool: activeTool });
            } else {
              commitTwoPoint(draftStart, anchor);
            }
          }
        },
      };
    },
  };
})();`;
}

export function createHorizontalLinePrimitive(
  price: number,
  color: string,
  selected = false
): HorizontalLinePrimitive {
  return new HorizontalLinePrimitive(price, color, selected);
}

export function createTrendlinePrimitive(
  p1: ChartDrawingAnchor,
  p2: ChartDrawingAnchor,
  color: string,
  selected = false
): TrendlinePrimitive {
  return new TrendlinePrimitive(p1, p2, color, selected);
}

export function createRectanglePrimitive(
  p1: ChartDrawingAnchor,
  p2: ChartDrawingAnchor,
  color: string,
  selected = false
): RectanglePrimitive {
  return new RectanglePrimitive(p1, p2, color, selected);
}

export function createPriceRangePrimitive(
  p1: ChartDrawingAnchor,
  p2: ChartDrawingAnchor,
  theme: ChartThemePalette,
  barCount = 1
): PriceRangePrimitive {
  return new PriceRangePrimitive(p1, p2, theme.up, theme.down, barCount);
}
