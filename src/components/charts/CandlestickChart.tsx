import { PencilRuler } from 'lucide-react-native';
import React, { useCallback, useMemo, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { Badge, BadgeText } from '../ui/badge';

import { Card } from '../ui/card';
import { HStack } from '../ui/hstack';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { StateEmptyError } from '../shell/StateEmptyError';
import { useMarketColors } from '../theme/marketColors';
import { radius, spacing, touchTarget, useSemanticTokens } from '../theme/tokens';
import {
  NUMERIC_FONT_MULTIPLIER,
  TEXT_FONT_MULTIPLIER,
  tabularNumsStyle,
  typeScale,
} from '../theme/typography';
import type { CandleDatum, TechnicalIndicatorKey } from '../types/uiModels';
import {
  formatCompactVolume,
  formatDateVi,
  formatStockPrice,
} from '../utils/format';
import { DrawingToolbar } from './DrawingToolbar';
import { TradingChartCanvas } from './TradingChartCanvas';
import type {
  CandlestickChartProps,
  ChartDrawingItem,
  ChartDrawingTool,
  ChartIndicatorsPayload,
  ChartMarkerItem,
  ChartRenderMode,
  ChartThemePalette,
  NormalizedChartBar,
  NormalizedChartMarker,
} from './chartTypes';
import {
  calculateBollingerBands,
  calculateEMA,
  calculateMACD,
  calculateRSI,
  calculateSMA,
} from './indicatorMath';

export type {
  CandleDatum,
  CandlestickChartProps,
  ChartDrawingItem,
  ChartDrawingTool,
  ChartMarkerItem,
  ChartRenderMode,
  TechnicalIndicatorKey,
};

function parseChartTime(rawTime: string, fallbackIndex: number): string | number {
  const trimmed = rawTime.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return trimmed;
  }
  const parsedMs = Date.parse(trimmed);
  if (Number.isFinite(parsedMs)) {
    return Math.floor(parsedMs / 1000);
  }
  const dayOffset = String((fallbackIndex % 28) + 1).padStart(2, '0');
  return `2026-01-${dayOffset}`;
}

function toChartTimeSortKey(time: string | number): number {
  if (typeof time === 'number') return time;
  const ms = Date.parse(time);
  return Number.isFinite(ms) ? Math.floor(ms / 1000) : 0;
}

function normalizeBarsForLightweight(bars: CandleDatum[]): NormalizedChartBar[] {
  const valid = bars.filter(
    (b) =>
      Number.isFinite(b.open) &&
      Number.isFinite(b.high) &&
      Number.isFinite(b.low) &&
      Number.isFinite(b.close)
  );

  const dedupedMap = new Map<string | number, NormalizedChartBar>();
  valid.forEach((raw, idx) => {
    const chartTime = parseChartTime(raw.time, idx);
    dedupedMap.set(chartTime, {
      index: idx,
      raw,
      chartTime,
      open: raw.open,
      high: raw.high,
      low: raw.low,
      close: raw.close,
      volume: Number.isFinite(raw.volume) ? raw.volume : 0,
    });
  });

  const sorted = Array.from(dedupedMap.values()).sort(
    (a, b) => toChartTimeSortKey(a.chartTime) - toChartTimeSortKey(b.chartTime)
  );

  return sorted.map((item, idx) => ({ ...item, index: idx }));
}

function formatCrosshairTimestamp(rawTime: string): string {
  const trimmed = rawTime.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return formatDateVi(trimmed, '--');
  }
  const ms = Date.parse(trimmed);
  if (!Number.isFinite(ms)) {
    return formatDateVi(trimmed, trimmed);
  }
  try {
    return new Intl.DateTimeFormat('vi-VN', {
      timeZone: 'Asia/Ho_Chi_Minh',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date(ms));
  } catch {
    return formatDateVi(trimmed, '--');
  }
}

function mapLineSeries(
  bars: NormalizedChartBar[],
  values: Array<number | null>
): Array<{ time: string | number; value: number }> {
  const out: Array<{ time: string | number; value: number }> = [];
  for (let i = 0; i < bars.length; i++) {
    const v = values[i];
    if (v !== null && Number.isFinite(v)) {
      out.push({ time: bars[i].chartTime, value: v });
    }
  }
  return out;
}

function formatSignedDecimal(val: number | null | undefined): string {
  if (val === null || val === undefined || !Number.isFinite(val)) return '--';
  const rounded = Math.round(val);
  return `${rounded > 0 ? '+' : ''}${rounded.toLocaleString('en-US')}`;
}

/**
 * Interactive TradingView Lightweight Charts component supporting Candlestick+Volume,
 * Area+Reference, live SMA/EMA/Bollinger overlays, multi-pane RSI/MACD, and BUY/SELL markers.
 */
export function CandlestickChart({
  bars,
  initialMode = 'candle',
  mode: controlledMode,
  onModeChange,
  showModeToggle = true,
  referencePrice,
  height = 240,
  activeIndicators = [],
  markers = [],
  drawings: controlledDrawings,
  onDrawingsChange,
  variant = 'card',
  onSelectCandle,
}: CandlestickChartProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();

  const [internalMode, setInternalMode] = useState<ChartRenderMode>(initialMode);
  const [crosshairIndex, setCrosshairIndex] = useState<number | null>(null);
  const [canvasError, setCanvasError] = useState<string | null>(null);

  const [drawingToolbarOpen, setDrawingToolbarOpen] = useState(false);
  const [activeDrawingTool, setActiveDrawingTool] =
    useState<ChartDrawingTool>('NONE');
  const [draftStep, setDraftStep] = useState<0 | 1>(0);
  const [internalDrawings, setInternalDrawings] = useState<ChartDrawingItem[]>(
    []
  );

  const resolvedDrawings = controlledDrawings ?? internalDrawings;

  const updateDrawings = useCallback(
    (next: ChartDrawingItem[]) => {
      if (controlledDrawings === undefined) {
        setInternalDrawings(next);
      }
      onDrawingsChange?.(next);
    },
    [controlledDrawings, onDrawingsChange]
  );

  const handleToggleDrawingToolbar = () => {
    setDrawingToolbarOpen((prev) => {
      const next = !prev;
      if (!next) {
        setActiveDrawingTool('NONE');
        setDraftStep(0);
      }
      return next;
    });
  };

  const handleUndoDrawing = () => {
    if (resolvedDrawings.length === 0) return;
    updateDrawings(resolvedDrawings.slice(0, -1));
  };

  const handleClearDrawings = () => {
    if (resolvedDrawings.length === 0) return;
    updateDrawings([]);
  };

  const activeMode = controlledMode ?? internalMode;

  const handleChangeMode = (nextMode: ChartRenderMode) => {
    if (controlledMode === undefined) {
      setInternalMode(nextMode);
    }
    onModeChange?.(nextMode);
  };

  const normalizedBars = useMemo(
    () => normalizeBarsForLightweight(bars),
    [bars]
  );

  const timeToIndexMap = useMemo(() => {
    const map = new Map<string | number, number>();
    normalizedBars.forEach((b, idx) => {
      map.set(b.chartTime, idx);
    });
    return map;
  }, [normalizedBars]);

  const indicatorSeries = useMemo(() => {
    const sma20 = calculateSMA(normalizedBars, 20);
    const sma50 = calculateSMA(normalizedBars, 50);
    const ema12 = calculateEMA(normalizedBars, 12);
    const ema26 = calculateEMA(normalizedBars, 26);
    const boll = calculateBollingerBands(normalizedBars, 20, 2);
    const rsi14 = calculateRSI(normalizedBars, 14);
    const macd = calculateMACD(normalizedBars, 12, 26, 9);
    return { sma20, sma50, ema12, ema26, boll, rsi14, macd };
  }, [normalizedBars]);

  const indicatorsPayload = useMemo<ChartIndicatorsPayload>(() => {
    const payload: ChartIndicatorsPayload = {
      activeIndicators,
    };

    if (activeIndicators.includes('MA')) {
      payload.sma20 = mapLineSeries(normalizedBars, indicatorSeries.sma20);
    }
    if (activeIndicators.includes('MA50')) {
      payload.sma50 = mapLineSeries(normalizedBars, indicatorSeries.sma50);
    }
    if (activeIndicators.includes('EMA')) {
      payload.ema12 = mapLineSeries(normalizedBars, indicatorSeries.ema12);
      payload.ema26 = mapLineSeries(normalizedBars, indicatorSeries.ema26);
    }
    if (activeIndicators.includes('BOLL')) {
      payload.boll = {
        upper: mapLineSeries(normalizedBars, indicatorSeries.boll.upper),
        middle: mapLineSeries(normalizedBars, indicatorSeries.boll.middle),
        lower: mapLineSeries(normalizedBars, indicatorSeries.boll.lower),
      };
    }
    if (activeIndicators.includes('RSI')) {
      payload.rsi14 = mapLineSeries(normalizedBars, indicatorSeries.rsi14);
    }
    if (activeIndicators.includes('MACD')) {
      const histPoints: Array<{
        time: string | number;
        value: number;
        isPositive: boolean;
      }> = [];
      for (let i = 0; i < normalizedBars.length; i++) {
        const h = indicatorSeries.macd.histogram[i];
        if (h !== null && Number.isFinite(h)) {
          histPoints.push({
            time: normalizedBars[i].chartTime,
            value: h,
            isPositive: h >= 0,
          });
        }
      }
      payload.macd = {
        macdLine: mapLineSeries(normalizedBars, indicatorSeries.macd.macdLine),
        signalLine: mapLineSeries(
          normalizedBars,
          indicatorSeries.macd.signalLine
        ),
        histogram: histPoints,
      };
    }

    return payload;
  }, [activeIndicators, normalizedBars, indicatorSeries]);

  const normalizedMarkers = useMemo<NormalizedChartMarker[]>(() => {
    if (!Array.isArray(markers) || markers.length === 0) {
      return [];
    }
    return markers
      .map((m, idx) => ({
        time: parseChartTime(m.time, idx),
        side: m.side,
        text: m.text,
      }))
      .sort(
        (a, b) => toChartTimeSortKey(a.time) - toChartTimeSortKey(b.time)
      );
  }, [markers]);

  const handleCrosshairTimeChange = useCallback(
    (time: string | number | null) => {
      if (time === null) {
        setCrosshairIndex(null);
        return;
      }
      const idx = timeToIndexMap.get(time);
      if (idx !== undefined && normalizedBars[idx]) {
        setCrosshairIndex(idx);
        onSelectCandle?.(normalizedBars[idx].raw, idx);
      }
    },
    [timeToIndexMap, normalizedBars, onSelectCandle]
  );

  const chartTheme = useMemo<ChartThemePalette>(
    () => ({
      mode: tokens.mode,
      bg: tokens.bgSurface,
      text: tokens.textPrimary,
      textMuted: tokens.textMuted,
      grid: tokens.borderSubtle,
      border: tokens.borderSubtle,
      up: marketColors.up,
      down: marketColors.down,
      ref: marketColors.ref,
      brand: tokens.brand,
    }),
    [
      tokens.mode,
      tokens.bgSurface,
      tokens.textPrimary,
      tokens.textMuted,
      tokens.borderSubtle,
      tokens.brand,
      marketColors.up,
      marketColors.down,
      marketColors.ref,
    ]
  );

  if (normalizedBars.length === 0) {
    return (
      <StateEmptyError
        mode="empty"
        title="Chưa có dữ liệu biểu đồ"
        description="Không có nến OHLCV trong khoảng thời gian đã chọn."
      />
    );
  }

  const activeIdx =
    crosshairIndex !== null && crosshairIndex < normalizedBars.length
      ? crosshairIndex
      : normalizedBars.length - 1;
  const activeBar = normalizedBars[activeIdx];

  const minPrice = Math.min(...normalizedBars.map((b) => b.low));
  const maxPrice = Math.max(...normalizedBars.map((b) => b.high));
  const resolvedRefPrice =
    typeof referencePrice === 'number' && Number.isFinite(referencePrice)
      ? referencePrice
      : normalizedBars[0]?.open ?? null;

  const showMa = activeIndicators.includes('MA');
  const showEma = activeIndicators.includes('EMA');
  const showBoll = activeIndicators.includes('BOLL');
  const showRsi = activeIndicators.includes('RSI');
  const showMacd = activeIndicators.includes('MACD');

  const canvasHeight =
    Math.max(185, height) + (showRsi ? 92 : 0) + (showMacd ? 98 : 0);

  const isDark = tokens.mode === 'dark';
  const indColor = {
    ma: isDark ? '#FBBF24' : '#D97706',
    ema12: isDark ? '#38BDF8' : '#0284C7',
    ema26: isDark ? '#C084FC' : '#7C3AED',
    boll: isDark ? '#2DD4BF' : '#0D9488',
    rsi: isDark ? '#A78BFA' : '#7C3AED',
    macd: tokens.brand,
    signal: isDark ? '#FBBF24' : '#EA580C',
  };

  const smaVal = indicatorSeries.sma20[activeIdx];
  const ema12Val = indicatorSeries.ema12[activeIdx];
  const ema26Val = indicatorSeries.ema26[activeIdx];
  const bollUp = indicatorSeries.boll.upper[activeIdx];
  const bollMid = indicatorSeries.boll.middle[activeIdx];
  const bollLow = indicatorSeries.boll.lower[activeIdx];
  const rsiVal = indicatorSeries.rsi14[activeIdx];
  const macdVal = indicatorSeries.macd.macdLine[activeIdx];
  const signalVal = indicatorSeries.macd.signalLine[activeIdx];

  const hasActiveIndicators =
    showMa || showEma || showBoll || showRsi || showMacd;

  const chartBody = (
    <VStack className="gap-2">
      {showModeToggle ? (
        <HStack className="items-center justify-end">
          <HStack
            style={[
              styles.modeSwitch,
              {
                backgroundColor: tokens.bgElevated,
                borderColor: tokens.borderSubtle,
              },
            ]}
          >
            {(
              [
                { id: 'candle', label: 'Nến OHLCV' },
                { id: 'line', label: 'Đường giá' },
              ] as const
            ).map((opt) => {
              const active = activeMode === opt.id;
              return (
                <Pressable
                  key={opt.id}
                  onPress={() => handleChangeMode(opt.id)}
                  style={[
                    styles.modeBtn,
                    active ? { backgroundColor: tokens.brand } : undefined,
                  ]}
                  accessibilityRole="button"
                >
                  <Text
                    style={[
                      typeScale.micro,
                      {
                        color: active ? '#FFFFFF' : tokens.textSecondary,
                        fontWeight: '700',
                      },
                    ]}
                    maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                  >
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </HStack>
        </HStack>
      ) : null}

      {/* Crosshair / Latest Candle OHLCV + Drawing Toggle + Indicator Legend HUD */}
      <VStack className="gap-0.5">
        <HStack className="items-center justify-between gap-2">
          <Text
            style={[
              typeScale.caption,
              tabularNumsStyle,
              { color: tokens.textSecondary, fontWeight: '700', flex: 1 },
            ]}
            numberOfLines={1}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            {`${formatCrosshairTimestamp(activeBar.raw.time)}${activeBar.raw.isComplete === false ? ' (Đang chạy)' : ''}`}
          </Text>

          <Pressable
            onPress={handleToggleDrawingToolbar}
            hitSlop={6}
            style={[
              styles.drawToggleBtn,
              {
                backgroundColor: drawingToolbarOpen
                  ? tokens.brandSoft
                  : tokens.bgElevated,
                borderColor: drawingToolbarOpen
                  ? tokens.brand
                  : tokens.borderSubtle,
              },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Bật hoặc tắt thanh công cụ vẽ kỹ thuật"
          >
            <PencilRuler
              size={14}
              color={drawingToolbarOpen ? tokens.brand : tokens.textSecondary}
            />
            {resolvedDrawings.length > 0 ? (
              <Badge
                style={{
                  backgroundColor: tokens.brand,
                  borderRadius: radius.full,
                  paddingHorizontal: 5,
                  paddingVertical: 0,
                  minWidth: 16,
                  alignItems: 'center',
                }}
              >
                <BadgeText
                  style={[
                    typeScale.micro,
                    tabularNumsStyle,
                    { color: '#FFFFFF', fontWeight: '800' },
                  ]}
                >
                  {String(resolvedDrawings.length)}
                </BadgeText>
              </Badge>
            ) : null}
          </Pressable>
        </HStack>
        <Text
          style={[
            typeScale.micro,
            tabularNumsStyle,
            { color: tokens.textPrimary, fontWeight: '600' },
          ]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.86}
          maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
        >
          {`O ${formatStockPrice(activeBar.open)} · H ${formatStockPrice(activeBar.high)} · L ${formatStockPrice(activeBar.low)} · C ${formatStockPrice(activeBar.close)}`}
        </Text>

        {hasActiveIndicators ? (
          <HStack className="flex-wrap items-center gap-x-2.5 gap-y-0.5 pt-0.5">
            {showMa ? (
              <Text
                style={[
                  typeScale.micro,
                  tabularNumsStyle,
                  { color: indColor.ma, fontWeight: '700' },
                ]}
                maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
              >
                {`MA(20) ${smaVal !== null ? formatStockPrice(Math.round(smaVal)) : '--'}`}
              </Text>
            ) : null}

            {showEma ? (
              <Text
                style={[
                  typeScale.micro,
                  tabularNumsStyle,
                  { color: indColor.ema12, fontWeight: '700' },
                ]}
                maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
              >
                {`EMA12/26 ${ema12Val !== null ? formatStockPrice(Math.round(ema12Val)) : '--'}/${ema26Val !== null ? formatStockPrice(Math.round(ema26Val)) : '--'}`}
              </Text>
            ) : null}

            {showBoll ? (
              <Text
                style={[
                  typeScale.micro,
                  tabularNumsStyle,
                  { color: indColor.boll, fontWeight: '700' },
                ]}
                maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
              >
                {`BOLL ${bollUp !== null ? formatStockPrice(Math.round(bollUp)) : '--'} · ${bollMid !== null ? formatStockPrice(Math.round(bollMid)) : '--'} · ${bollLow !== null ? formatStockPrice(Math.round(bollLow)) : '--'}`}
              </Text>
            ) : null}

            {showRsi ? (
              <Text
                style={[
                  typeScale.micro,
                  tabularNumsStyle,
                  { color: indColor.rsi, fontWeight: '700' },
                ]}
                maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
              >
                {`RSI(14) ${rsiVal !== null ? rsiVal.toFixed(1) : '--'}`}
              </Text>
            ) : null}

            {showMacd ? (
              <Text
                style={[
                  typeScale.micro,
                  tabularNumsStyle,
                  { color: indColor.macd, fontWeight: '700' },
                ]}
                maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
              >
                {`MACD ${formatSignedDecimal(macdVal)} / ${formatSignedDecimal(signalVal)}`}
              </Text>
            ) : null}
          </HStack>
        ) : null}
      </VStack>

      {/* Collapsible Interactive Drawing Toolbar */}
      {drawingToolbarOpen ? (
        <DrawingToolbar
          activeTool={activeDrawingTool}
          draftStep={draftStep}
          drawingsCount={resolvedDrawings.length}
          onSelectTool={(tool) => {
            setActiveDrawingTool(tool);
            setDraftStep(0);
          }}
          onUndo={handleUndoDrawing}
          onClear={handleClearDrawings}
        />
      ) : null}

      {/* Lightweight Charts Interactive Multi-Pane Canvas */}
      {canvasError && Platform.OS !== 'web' ? (
        <StateEmptyError
          mode="error"
          title="Không thể khởi tạo biểu đồ"
          description={canvasError}
          onAction={() => setCanvasError(null)}
        />
      ) : (
        <View
          style={[
            styles.canvasWrap,
            {
              height: canvasHeight,
              borderColor: tokens.borderSubtle,
              backgroundColor: tokens.bgSurface,
            },
          ]}
        >
          <TradingChartCanvas
            bars={normalizedBars}
            mode={activeMode}
            theme={chartTheme}
            referencePrice={resolvedRefPrice}
            indicators={indicatorsPayload}
            markers={normalizedMarkers}
            drawings={resolvedDrawings}
            drawingTool={activeDrawingTool}
            height={canvasHeight}
            onCrosshairTimeChange={handleCrosshairTimeChange}
            onDrawingsChange={updateDrawings}
            onDrawingDraftChange={(step) => setDraftStep(step)}
            onError={(msg) => setCanvasError(msg)}
          />
        </View>
      )}

      {/* Footer stats */}
      <HStack className="items-center justify-between">
        <Text
          style={[
            typeScale.micro,
            tabularNumsStyle,
            { color: tokens.textMuted, fontWeight: '600' },
          ]}
          maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
        >
          {`Thấp: ${formatStockPrice(minPrice)}`}
        </Text>
        <Text
          style={[
            typeScale.micro,
            tabularNumsStyle,
            { color: tokens.textMuted, fontWeight: '600' },
          ]}
          maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
        >
          {`KL: ${formatCompactVolume(activeBar.volume)}`}
        </Text>
        <Text
          style={[
            typeScale.micro,
            tabularNumsStyle,
            { color: tokens.textMuted, fontWeight: '600' },
          ]}
          maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
        >
          {`Cao: ${formatStockPrice(maxPrice)}`}
        </Text>
      </HStack>

      {normalizedBars.length === 1 ? (
        <Text
          style={[
            typeScale.micro,
            { color: tokens.textMuted, fontStyle: 'italic' },
          ]}
          maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
        >
          Đang hiển thị dữ liệu của phiên giao dịch hiện tại (chưa có lịch sử nhiều phiên).
        </Text>
      ) : null}
    </VStack>
  );

  if (variant === 'flat') {
    return chartBody;
  }

  return (
    <Card
      style={[
        styles.card,
        {
          backgroundColor: tokens.bgSurface,
          borderColor: tokens.borderSubtle,
        },
      ]}
    >
      {chartBody}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.md + 2,
  },
  modeSwitch: {
    flexDirection: 'row',
    borderRadius: radius.full,
    borderWidth: 1,
    padding: 2,
  },
  modeBtn: {
    minHeight: touchTarget.minHeight - 14,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
    justifyContent: 'center',
    alignItems: 'center',
  },
  canvasWrap: {
    width: '100%',
    overflow: 'hidden',
  },
  drawToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    minWidth: 34,
    minHeight: 30,
    paddingHorizontal: 8,
    borderRadius: radius.full,
    borderWidth: 1,
  },
});
