import {
  ChevronDown,
  ChevronUp,
  Hand,
  Maximize2,
  Settings,
} from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';

import { ModalBottomSheet } from '../layout/ModalBottomSheet';
import { HStack } from '../ui/hstack';
import { Switch } from '../ui/switch';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { resolvePriceTone, useMarketColors } from '../theme/marketColors';
import { radius, spacing, touchTarget, useSemanticTokens } from '../theme/tokens';
import {
  NUMERIC_FONT_MULTIPLIER,
  TEXT_FONT_MULTIPLIER,
  tabularNumsStyle,
  typeScale,
} from '../theme/typography';
import type {
  CandleDatum,
  PriceTone,
  TechnicalIndicatorKey,
} from '../types/uiModels';
import {
  extractShortTicker,
  formatCompactAxisValue,
  formatSignedChange,
  formatSignedPercent,
  formatStockPrice,
} from '../utils/format';
import {
  DateRangePickerSheet,
  formatCustomRangeTriggerLabel,
} from './DateRangePickerSheet';
import {
  TradingChartCanvas,
  type TradingChartCanvasHandle,
} from './TradingChartCanvas';
import type {
  AnalysisCompactChartProps,
  ChartDateRangePreset,
  ChartIndicatorsPayload,
  ChartRenderMode,
  ChartThemePalette,
  CustomDateRange,
  NormalizedChartBar,
  NormalizedChartMarker,
} from './chartTypes';
import {
  calculateBollingerBands,
  calculateEMA,
  calculateMACD,
  calculateRSI,
  calculateSMA,
  calculateVolumeSMA,
} from './indicatorMath';

export type { AnalysisCompactChartProps };

const COMPACT_TIMEFRAMES = ['1m', '5m', '15m', '1h', '1D', '1W'] as const;
const COMPACT_INDICATORS: TechnicalIndicatorKey[] = [
  'MA',
  'EMA',
  'BOLL',
  'MACD',
  'RSI',
];

const RANGE_OPTIONS: Array<{
  id: ChartDateRangePreset;
  label: string;
  barsBack: number | null;
}> = [
  { id: '1D', label: '1 ngày', barsBack: 14 },
  { id: '5D', label: '5 ngày', barsBack: 20 },
  { id: '1M', label: '1 tháng', barsBack: 28 },
  { id: '3M', label: '3 tháng', barsBack: 60 },
  { id: '6M', label: '6 tháng', barsBack: 90 },
  { id: 'YTD', label: 'YTD', barsBack: 120 },
  { id: '1Y', label: '1 năm', barsBack: 240 },
  { id: 'ALL', label: 'Tất cả', barsBack: null },
];

function canonicalTimeframeLabel(tf: string): string {
  if (tf === '1H' || tf === '1h') return '1h';
  if (tf === 'D' || tf === '1D') return '1D';
  if (tf === 'W' || tf === '1W') return '1W';
  return tf;
}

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

function normalizeBars(bars: CandleDatum[]): NormalizedChartBar[] {
  const valid = bars.filter(
    (b) =>
      Number.isFinite(b.open) &&
      Number.isFinite(b.high) &&
      Number.isFinite(b.low) &&
      Number.isFinite(b.close)
  );

  const map = new Map<string | number, NormalizedChartBar>();
  valid.forEach((raw, idx) => {
    const chartTime = parseChartTime(raw.time, idx);
    map.set(chartTime, {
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

  return Array.from(map.values())
    .sort(
      (a, b) => toChartTimeSortKey(a.chartTime) - toChartTimeSortKey(b.chartTime)
    )
    .map((item, idx) => ({ ...item, index: idx }));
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

function toneToMarketColor(
  tone: PriceTone,
  mc: ReturnType<typeof useMarketColors>
): string {
  switch (tone) {
    case 'ceil':
      return mc.ceil;
    case 'floor':
      return mc.floor;
    case 'up':
      return mc.up;
    case 'down':
      return mc.down;
    case 'ref':
      return mc.ref;
    default:
      return mc.neutral;
  }
}

/**
 * Compact mobile-trading chart designed for the Analysis tab without a left drawing sidebar.
 * Includes top timeframe & range bar, collapsible floating legend HUD, Lightweight Charts
 * with MA5/MA10/MA20/EMA/BOLL/Volume/MACD/RSI, AI markers toggle, Pan lock, and Expand button.
 */
export function AnalysisCompactChart({
  symbol,
  exchange = 'HOSE',
  sessionPhase = 'CONTINUOUS',
  bars,
  latestTick = null,
  referencePrice = null,
  ceilPrice = null,
  floorPrice = null,
  timeframe = '1D',
  onSelectTimeframe,
  activeIndicators: controlledIndicators,
  onToggleIndicator,
  markers = [],
  showAiMarkers: controlledAiMarkers,
  onToggleAiMarkers,
  onExpandFullscreen,
  height = 316,
}: AnalysisCompactChartProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();
  const canvasRef = React.useRef<TradingChartCanvasHandle | null>(null);

  const shortSymbol = extractShortTicker(symbol);
  const displayTimeframe = canonicalTimeframeLabel(timeframe);

  const [internalIndicators, setInternalIndicators] = useState<
    TechnicalIndicatorKey[]
  >(['MA']);
  const activeIndicators = controlledIndicators ?? internalIndicators;

  const [internalAiMarkers, setInternalAiMarkers] = useState(false);
  const showAiMarkers = controlledAiMarkers ?? internalAiMarkers;

  const [legendExpanded, setLegendExpanded] = useState(true);
  const [panLocked, setPanLocked] = useState(false);
  const [showGrid, setShowGrid] = useState(true);
  const [chartMode, setChartMode] = useState<ChartRenderMode>('candle');

  const [rangeKey, setRangeKey] = useState<ChartDateRangePreset>('3M');
  const [customDateRange, setCustomDateRange] =
    useState<CustomDateRange | null>(null);
  const [rangeClampedNotice, setRangeClampedNotice] = useState<string | null>(
    null
  );
  const [rangeSheetOpen, setRangeSheetOpen] = useState(false);
  const [settingsSheetOpen, setSettingsSheetOpen] = useState(false);
  const [crosshairIndex, setCrosshairIndex] = useState<number | null>(null);

  useEffect(() => {
    setCrosshairIndex(null);
  }, [symbol, timeframe]);

  useEffect(() => {
    if (!rangeClampedNotice) return;
    const t = setTimeout(() => setRangeClampedNotice(null), 3200);
    return () => clearTimeout(t);
  }, [rangeClampedNotice]);

  const mergedBars = useMemo(() => {
    if (!latestTick) return bars;
    if (bars.length === 0) return [latestTick];
    const last = bars[bars.length - 1];
    if (last.time === latestTick.time) {
      return [...bars.slice(0, -1), latestTick];
    }
    return [...bars, latestTick];
  }, [bars, latestTick]);

  const normalizedBars = useMemo(
    () => normalizeBars(mergedBars),
    [mergedBars]
  );

  const timeToIndexMap = useMemo(() => {
    const map = new Map<string | number, number>();
    normalizedBars.forEach((b, idx) => {
      map.set(b.chartTime, idx);
    });
    return map;
  }, [normalizedBars]);

  const computedSeries = useMemo(() => {
    const sma5 = calculateSMA(normalizedBars, 5);
    const sma10 = calculateSMA(normalizedBars, 10);
    const sma20 = calculateSMA(normalizedBars, 20);
    const ema12 = calculateEMA(normalizedBars, 12);
    const ema26 = calculateEMA(normalizedBars, 26);
    const boll = calculateBollingerBands(normalizedBars, 20, 2);
    const rsi14 = calculateRSI(normalizedBars, 14);
    const macd = calculateMACD(normalizedBars, 12, 26, 9);
    const volumeMa20 = calculateVolumeSMA(normalizedBars, 20);
    return {
      sma5,
      sma10,
      sma20,
      ema12,
      ema26,
      boll,
      rsi14,
      macd,
      volumeMa20,
    };
  }, [normalizedBars]);

  const indicatorsPayload = useMemo<ChartIndicatorsPayload>(() => {
    const payload: ChartIndicatorsPayload = {
      activeIndicators,
      volumeMa20: mapLineSeries(normalizedBars, computedSeries.volumeMa20),
    };

    if (activeIndicators.includes('MA')) {
      payload.sma5 = mapLineSeries(normalizedBars, computedSeries.sma5);
      payload.sma10 = mapLineSeries(normalizedBars, computedSeries.sma10);
      payload.sma20 = mapLineSeries(normalizedBars, computedSeries.sma20);
    }
    if (activeIndicators.includes('EMA')) {
      payload.ema12 = mapLineSeries(normalizedBars, computedSeries.ema12);
      payload.ema26 = mapLineSeries(normalizedBars, computedSeries.ema26);
    }
    if (activeIndicators.includes('BOLL')) {
      payload.boll = {
        upper: mapLineSeries(normalizedBars, computedSeries.boll.upper),
        middle: mapLineSeries(normalizedBars, computedSeries.boll.middle),
        lower: mapLineSeries(normalizedBars, computedSeries.boll.lower),
      };
    }
    if (activeIndicators.includes('RSI')) {
      payload.rsi14 = mapLineSeries(normalizedBars, computedSeries.rsi14);
    }
    if (activeIndicators.includes('MACD')) {
      const histPoints: Array<{
        time: string | number;
        value: number;
        isPositive: boolean;
      }> = [];
      for (let i = 0; i < normalizedBars.length; i++) {
        const h = computedSeries.macd.histogram[i];
        if (h !== null && Number.isFinite(h)) {
          histPoints.push({
            time: normalizedBars[i].chartTime,
            value: h,
            isPositive: h >= 0,
          });
        }
      }
      payload.macd = {
        macdLine: mapLineSeries(normalizedBars, computedSeries.macd.macdLine),
        signalLine: mapLineSeries(
          normalizedBars,
          computedSeries.macd.signalLine
        ),
        histogram: histPoints,
      };
    }

    return payload;
  }, [activeIndicators, normalizedBars, computedSeries]);

  const normalizedMarkers = useMemo<NormalizedChartMarker[]>(() => {
    if (!showAiMarkers || !Array.isArray(markers) || markers.length === 0) {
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
  }, [showAiMarkers, markers]);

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

  const handleToggleInd = (ind: TechnicalIndicatorKey) => {
    if (controlledIndicators === undefined) {
      setInternalIndicators((prev) =>
        prev.includes(ind) ? prev.filter((x) => x !== ind) : [...prev, ind]
      );
    }
    onToggleIndicator?.(ind);
  };

  const handleToggleAi = () => {
    const next = !showAiMarkers;
    if (controlledAiMarkers === undefined) {
      setInternalAiMarkers(next);
    }
    onToggleAiMarkers?.(next);
  };

  const handleApplyRange = (nextKey: ChartDateRangePreset) => {
    setCustomDateRange(null);
    setRangeClampedNotice(null);
    setRangeKey(nextKey);
    setRangeSheetOpen(false);
    const meta = RANGE_OPTIONS.find((o) => o.id === nextKey);
    if (!meta || meta.barsBack === null || normalizedBars.length === 0) {
      canvasRef.current?.sendCommand({
        type: 'SET_VISIBLE_RANGE',
        payload: { fitContent: true },
      });
      return;
    }
    const total = normalizedBars.length;
    const from = Math.max(0, total - meta.barsBack);
    const to = total + 2;
    canvasRef.current?.sendCommand({
      type: 'SET_VISIBLE_RANGE',
      payload: { from, to, fitContent: false },
    });
  };

  const handleApplyCustomRange = (range: CustomDateRange) => {
    setCustomDateRange(range);
    setRangeClampedNotice(null);

    const fromMs = Date.parse(`${range.fromDate}T00:00:00Z`);
    const toMs = Date.parse(`${range.toDate}T00:00:00Z`);
    const daySpan =
      Number.isFinite(fromMs) && Number.isFinite(toMs)
        ? Math.round((toMs - fromMs) / 86_400_000) + 1
        : 99;
    const hasSpecificHours =
      (Boolean(range.fromTime) && range.fromTime !== '00:00') ||
      (Boolean(range.toTime) && range.toTime !== '23:59');

    if (
      (daySpan <= 5 || hasSpecificHours) &&
      (displayTimeframe === '1D' || displayTimeframe === '1W')
    ) {
      onSelectTimeframe?.('15m');
    }

    canvasRef.current?.sendCommand({
      type: 'SET_VISIBLE_RANGE',
      payload: {
        fromDate: range.fromDate,
        toDate: range.toDate,
        fromTime: range.fromTime,
        toTime: range.toTime,
        fromDateTime: range.fromDateTime,
        toDateTime: range.toDateTime,
        fitContent: false,
      },
    });
  };

  useEffect(() => {
    if (!customDateRange || normalizedBars.length === 0) return;
    canvasRef.current?.sendCommand({
      type: 'SET_VISIBLE_RANGE',
      payload: {
        fromDate: customDateRange.fromDate,
        toDate: customDateRange.toDate,
        fromTime: customDateRange.fromTime,
        toTime: customDateRange.toTime,
        fromDateTime: customDateRange.fromDateTime,
        toDateTime: customDateRange.toDateTime,
        fitContent: false,
      },
    });
  }, [customDateRange, normalizedBars]);

  const handleResetRange = () => {
    setCustomDateRange(null);
    setRangeClampedNotice(null);
    setRangeKey('ALL');
    canvasRef.current?.sendCommand({
      type: 'SET_VISIBLE_RANGE',
      payload: { fitContent: true },
    });
  };

  const maxBarDate = useMemo(() => {
    const last = normalizedBars[normalizedBars.length - 1];
    if (!last) return new Date();
    if (typeof last.chartTime === 'number') {
      return new Date(Math.min(last.chartTime * 1000, Date.now()));
    }
    const parsed = Date.parse(`${last.chartTime}T23:59:59+07:00`);
    return Number.isFinite(parsed)
      ? new Date(Math.min(parsed, Date.now()))
      : new Date();
  }, [normalizedBars]);

  const handleCrosshairTime = useCallback(
    (time: string | number | null) => {
      if (time === null) {
        setCrosshairIndex(null);
        return;
      }
      const idx = timeToIndexMap.get(time);
      setCrosshairIndex(idx !== undefined ? idx : null);
    },
    [timeToIndexMap]
  );

  const showRsi = activeIndicators.includes('RSI');
  const showMacd = activeIndicators.includes('MACD');
  const totalCanvasHeight =
    height + (showRsi ? 72 : 0) + (showMacd ? 78 : 0);

  const extraPaneCount = (showRsi ? 1 : 0) + (showMacd ? 1 : 0);
  const mainPaneRatio =
    extraPaneCount === 0 ? 0.74 : extraPaneCount === 1 ? 0.56 : 0.48;
  const volumePaneTopPx = Math.max(
    132,
    Math.round(totalCanvasHeight * mainPaneRatio) - 6
  );

  const activeIdx =
    crosshairIndex !== null && crosshairIndex < normalizedBars.length
      ? crosshairIndex
      : Math.max(0, normalizedBars.length - 1);
  const activeBar = normalizedBars[activeIdx];
  const prevBar = activeIdx > 0 ? normalizedBars[activeIdx - 1] : null;
  const compareBase =
    prevBar?.close ??
    (typeof referencePrice === 'number' && referencePrice > 0
      ? referencePrice
      : activeBar?.open ?? 0);
  const delta = activeBar ? activeBar.close - compareBase : 0;
  const deltaPct = compareBase > 0 ? (delta / compareBase) * 100 : 0;
  const priceTone = activeBar
    ? resolvePriceTone(
        activeBar.close,
        compareBase,
        ceilPrice,
        floorPrice
      )
    : 'neutral';
  const toneColor = toneToMarketColor(priceTone, marketColors);

  const volMa20Val = computedSeries.volumeMa20[activeIdx] ?? null;

  const sessionDotColor =
    sessionPhase === 'CONTINUOUS'
      ? marketColors.up
      : sessionPhase === 'CLOSED' || sessionPhase === 'OFFLINE'
        ? tokens.textMuted
        : marketColors.ref;

  const activeRangeLabel = customDateRange
    ? formatCustomRangeTriggerLabel(customDateRange)
    : RANGE_OPTIONS.find((r) => r.id === rangeKey)?.label ?? '3 tháng';

  const hasOverlayLegend = activeIndicators.some((k) =>
    ['MA', 'EMA', 'BOLL'].includes(k)
  );

  const ma5Color = tokens.mode === 'dark' ? '#38BDF8' : '#0284C7';
  const ma10Color = tokens.mode === 'dark' ? '#F472B6' : '#DB2777';
  const ma20Color = tokens.mode === 'dark' ? '#FBBF24' : '#D97706';
  const ema26Color = tokens.mode === 'dark' ? '#A78BFA' : '#7C3AED';
  const bollColor = tokens.mode === 'dark' ? '#2DD4BF' : '#0D9488';

  return (
    <VStack className="gap-2">
      {/* 1. Top Timeframe & Range Bar */}
      <HStack
        style={[
          styles.topBar,
          { borderBottomColor: tokens.borderSubtle },
        ]}
      >
        <ScrollView
          horizontal
          style={styles.tfScrollWrap}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tfScroll}
        >
          {COMPACT_TIMEFRAMES.map((tf) => {
            const active = tf === displayTimeframe;
            return (
              <Pressable
                key={tf}
                onPress={() => onSelectTimeframe?.(tf)}
                style={[
                  styles.tfBtn,
                  active
                    ? {
                        backgroundColor: tokens.brandSoft,
                        borderColor: tokens.brand,
                      }
                    : { borderColor: 'transparent' },
                ]}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
              >
                <Text
                  style={[
                    typeScale.caption,
                    tabularNumsStyle,
                    {
                      color: active ? tokens.brand : tokens.textSecondary,
                      fontWeight: active ? '800' : '600',
                    },
                  ]}
                  maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
                >
                  {tf}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <Pressable
          onPress={() => setRangeSheetOpen(true)}
          style={[
            styles.rangeTrigger,
            {
              backgroundColor: tokens.bgElevated,
              borderColor: tokens.borderSubtle,
            },
          ]}
          accessibilityRole="button"
          accessibilityLabel="Chọn phạm vi hiển thị biểu đồ"
        >
          <Text
            style={[
              typeScale.micro,
              tabularNumsStyle,
              { color: tokens.textPrimary, fontWeight: '700' },
            ]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.82}
            maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
          >
            {activeRangeLabel}
          </Text>
          <ChevronDown size={13} color={tokens.textSecondary} />
        </Pressable>
      </HStack>

      {/* 2. Chart Canvas Area (No Left Drawing Sidebar) */}
      <View
        style={[
          styles.chartFrame,
          {
            height: totalCanvasHeight,
            backgroundColor: tokens.bgSurface,
          },
        ]}
      >
        <TradingChartCanvas
          ref={canvasRef}
          bars={normalizedBars}
          mode={chartMode}
          theme={chartTheme}
          referencePrice={referencePrice}
          separateVolumePane
          indicators={indicatorsPayload}
          markers={normalizedMarkers}
          showGrid={showGrid}
          panEnabled={!panLocked}
          watermarkText={`${shortSymbol} · ${exchange}`}
          height={totalCanvasHeight}
          onCrosshairTimeChange={handleCrosshairTime}
          onRangeClamped={(msg) => setRangeClampedNotice(msg)}
        />

        {/* Floating Legend / HUD Top-Left */}
        {activeBar ? (
          <View pointerEvents="box-none" style={styles.hudTopLeft}>
            <View pointerEvents="none" style={styles.hudInfoBlock}>
              <HStack className="items-center gap-1.5">
                <View
                  style={[styles.statusDot, { backgroundColor: sessionDotColor }]}
                />
                <Text
                  style={[
                    typeScale.caption,
                    tabularNumsStyle,
                    { color: tokens.textPrimary, fontWeight: '800' },
                  ]}
                  numberOfLines={1}
                  maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                >
                  {`${shortSymbol} · ${displayTimeframe} · ${exchange}`}
                </Text>
              </HStack>

              <Text
                style={[
                  typeScale.micro,
                  tabularNumsStyle,
                  { color: toneColor, fontWeight: '800' },
                ]}
                numberOfLines={1}
                maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
              >
                {`${formatStockPrice(activeBar.close)}  ${formatSignedChange(Math.round(delta))} (${formatSignedPercent(deltaPct)})`}
              </Text>

              {hasOverlayLegend && legendExpanded ? (
                <VStack className="gap-0.5 mt-0.5">
                  {activeIndicators.includes('MA') ? (
                    <HStack className="flex-wrap gap-2">
                      {computedSeries.sma5[activeIdx] != null ? (
                        <Text
                          style={[
                            typeScale.micro,
                            tabularNumsStyle,
                            { color: ma5Color, fontWeight: '700' },
                          ]}
                          maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
                        >
                          {`MA5 ${formatStockPrice(Math.round(computedSeries.sma5[activeIdx] as number))}`}
                        </Text>
                      ) : null}
                      {computedSeries.sma10[activeIdx] != null ? (
                        <Text
                          style={[
                            typeScale.micro,
                            tabularNumsStyle,
                            { color: ma10Color, fontWeight: '700' },
                          ]}
                          maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
                        >
                          {`MA10 ${formatStockPrice(Math.round(computedSeries.sma10[activeIdx] as number))}`}
                        </Text>
                      ) : null}
                      {computedSeries.sma20[activeIdx] != null ? (
                        <Text
                          style={[
                            typeScale.micro,
                            tabularNumsStyle,
                            { color: ma20Color, fontWeight: '700' },
                          ]}
                          maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
                        >
                          {`MA20 ${formatStockPrice(Math.round(computedSeries.sma20[activeIdx] as number))}`}
                        </Text>
                      ) : null}
                    </HStack>
                  ) : null}

                  {activeIndicators.includes('EMA') ? (
                    <HStack className="flex-wrap gap-2">
                      {computedSeries.ema12[activeIdx] != null ? (
                        <Text
                          style={[
                            typeScale.micro,
                            tabularNumsStyle,
                            { color: ma5Color, fontWeight: '700' },
                          ]}
                          maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
                        >
                          {`EMA12 ${formatStockPrice(Math.round(computedSeries.ema12[activeIdx] as number))}`}
                        </Text>
                      ) : null}
                      {computedSeries.ema26[activeIdx] != null ? (
                        <Text
                          style={[
                            typeScale.micro,
                            tabularNumsStyle,
                            { color: ema26Color, fontWeight: '700' },
                          ]}
                          maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
                        >
                          {`EMA26 ${formatStockPrice(Math.round(computedSeries.ema26[activeIdx] as number))}`}
                        </Text>
                      ) : null}
                    </HStack>
                  ) : null}

                  {activeIndicators.includes('BOLL') &&
                  computedSeries.boll.upper[activeIdx] != null ? (
                    <Text
                      style={[
                        typeScale.micro,
                        tabularNumsStyle,
                        { color: bollColor, fontWeight: '700' },
                      ]}
                      numberOfLines={1}
                      maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
                    >
                      {`BOLL ${formatStockPrice(Math.round(computedSeries.boll.upper[activeIdx] as number))} · ${formatStockPrice(Math.round((computedSeries.boll.middle[activeIdx] ?? 0) as number))} · ${formatStockPrice(Math.round((computedSeries.boll.lower[activeIdx] ?? 0) as number))}`}
                    </Text>
                  ) : null}
                </VStack>
              ) : null}
            </View>

            {hasOverlayLegend ? (
              <Pressable
                onPress={() => setLegendExpanded((v) => !v)}
                hitSlop={8}
                style={[
                  styles.legendCollapseBtn,
                  {
                    backgroundColor: tokens.bgElevated,
                    borderColor: tokens.borderSubtle,
                  },
                ]}
                accessibilityRole="button"
                accessibilityLabel={
                  legendExpanded
                    ? 'Thu gọn chú thích chỉ báo'
                    : 'Mở rộng chú thích chỉ báo'
                }
              >
                {legendExpanded ? (
                  <ChevronUp size={13} color={tokens.textSecondary} />
                ) : (
                  <ChevronDown size={13} color={tokens.textSecondary} />
                )}
              </Pressable>
            ) : null}
          </View>
        ) : null}

        {/* Floating Volume HUD */}
        {activeBar ? (
          <View
            pointerEvents="none"
            style={[styles.volumeHud, { top: volumePaneTopPx }]}
          >
            <HStack className="items-center gap-2 flex-wrap">
              <Text
                style={[
                  typeScale.micro,
                  { color: tokens.textMuted, fontWeight: '700' },
                ]}
                maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
              >
                Khối lượng 20
              </Text>
              <Text
                style={[
                  typeScale.micro,
                  tabularNumsStyle,
                  {
                    color:
                      activeBar.close >= activeBar.open
                        ? marketColors.up
                        : marketColors.down,
                    fontWeight: '800',
                  },
                ]}
                maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
              >
                {formatCompactAxisValue(activeBar.volume, true)}
              </Text>
              <Text
                style={[
                  typeScale.micro,
                  tabularNumsStyle,
                  { color: ma5Color, fontWeight: '700' },
                ]}
                maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
              >
                {`MA20 ${volMa20Val !== null ? formatCompactAxisValue(volMa20Val, true) : '--'}`}
              </Text>
            </HStack>
          </View>
        ) : null}

        {/* Bottom-Right Chart Settings Button */}
        <Pressable
          onPress={() => setSettingsSheetOpen(true)}
          hitSlop={6}
          style={[
            styles.gearBtn,
            {
              backgroundColor: tokens.bgElevated,
              borderColor: tokens.borderSubtle,
            },
          ]}
          accessibilityRole="button"
          accessibilityLabel="Cài đặt hiển thị biểu đồ"
        >
          <Settings size={14} color={tokens.textSecondary} />
        </Pressable>
      </View>

      {/* 3. Bottom Indicator & Action Bar */}
      <HStack
        style={[
          styles.bottomBar,
          { borderTopColor: tokens.borderSubtle },
        ]}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.indicatorsScroll}
        >
          {COMPACT_INDICATORS.map((ind) => {
            const active = activeIndicators.includes(ind);
            return (
              <Pressable
                key={ind}
                onPress={() => handleToggleInd(ind)}
                style={[
                  styles.indChip,
                  {
                    backgroundColor: active
                      ? tokens.brandSoft
                      : tokens.bgElevated,
                    borderColor: active ? tokens.brand : tokens.borderSubtle,
                  },
                ]}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
              >
                <Text
                  style={[
                    typeScale.micro,
                    {
                      color: active ? tokens.brand : tokens.textSecondary,
                      fontWeight: active ? '800' : '700',
                    },
                  ]}
                  maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                >
                  {ind}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <HStack className="items-center gap-1.5">
          <Pressable
            onPress={handleToggleAi}
            style={[
              styles.actionChip,
              {
                backgroundColor: showAiMarkers
                  ? tokens.brandSoft
                  : tokens.bgElevated,
                borderColor: showAiMarkers
                  ? tokens.brand
                  : tokens.borderSubtle,
              },
            ]}
            accessibilityRole="button"
            accessibilityState={{ selected: showAiMarkers }}
            accessibilityLabel="Bật tắt tín hiệu Mua Bán AI"
          >
            <Text
              style={[
                typeScale.micro,
                {
                  color: showAiMarkers ? tokens.brand : tokens.textPrimary,
                  fontWeight: '800',
                },
              ]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              AI
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setPanLocked((prev) => !prev)}
            style={[
              styles.actionIconBtn,
              {
                backgroundColor: panLocked
                  ? tokens.warningSoft
                  : tokens.bgElevated,
                borderColor: panLocked ? tokens.warning : tokens.borderSubtle,
              },
            ]}
            accessibilityRole="button"
            accessibilityState={{ selected: panLocked }}
            accessibilityLabel={
              panLocked
                ? 'Mở khóa kéo ngang biểu đồ'
                : 'Khóa kéo biểu đồ để cuộn trang mượt hơn'
            }
          >
            <Hand
              size={15}
              color={panLocked ? tokens.warning : tokens.textSecondary}
            />
          </Pressable>

          <Pressable
            onPress={onExpandFullscreen}
            style={[
              styles.actionIconBtn,
              {
                backgroundColor: tokens.brandSoft,
                borderColor: tokens.brand,
              },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Mở biểu đồ toàn màn hình có công cụ vẽ"
          >
            <Maximize2 size={15} color={tokens.brand} />
          </Pressable>
        </HStack>
      </HStack>

      {rangeClampedNotice ? (
        <View
          style={[
            styles.clampedBanner,
            { backgroundColor: tokens.warningSoft },
          ]}
        >
          <Text
            style={[typeScale.micro, { color: tokens.warning, fontWeight: '700' }]}
            numberOfLines={1}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            {rangeClampedNotice}
          </Text>
        </View>
      ) : null}

      {/* Range Preset + Custom Calendar Sheet */}
      <DateRangePickerSheet
        visible={rangeSheetOpen}
        onClose={() => setRangeSheetOpen(false)}
        activePreset={rangeKey}
        customRange={customDateRange}
        maxDate={maxBarDate}
        onSelectPreset={handleApplyRange}
        onApplyCustomRange={handleApplyCustomRange}
        onReset={handleResetRange}
      />

      {/* Chart Display Settings Sheet */}
      <ModalBottomSheet
        visible={settingsSheetOpen}
        onClose={() => setSettingsSheetOpen(false)}
      >
        <VStack className="gap-3 pt-1">
          <Text
            style={[
              typeScale.subtitle,
              { color: tokens.textPrimary, fontWeight: '800' },
            ]}
          >
            Cài đặt biểu đồ
          </Text>

          <HStack className="items-center justify-between gap-3 py-1">
            <VStack className="flex-1 gap-0.5">
              <Text
                style={[
                  typeScale.bodySmall,
                  { color: tokens.textPrimary, fontWeight: '700' },
                ]}
              >
                Hiển thị đường lưới nền
              </Text>
              <Text style={[typeScale.micro, { color: tokens.textMuted }]}>
                Bật hoặc tắt các đường lưới dọc và ngang
              </Text>
            </VStack>
            <Switch value={showGrid} onValueChange={setShowGrid} />
          </HStack>

          <VStack className="gap-1.5">
            <Text
              style={[
                typeScale.micro,
                { color: tokens.textMuted, fontWeight: '700' },
              ]}
            >
              KIỂU BIỂU ĐỒ GIÁ
            </Text>
            <HStack className="gap-2">
              {(
                [
                  { id: 'candle', label: 'Nến Nhật (OHLCV)' },
                  { id: 'line', label: 'Đường giá (Area)' },
                ] as const
              ).map((opt) => {
                const active = chartMode === opt.id;
                return (
                  <Pressable
                    key={opt.id}
                    onPress={() => setChartMode(opt.id)}
                    style={[
                      styles.modeSelectBtn,
                      {
                        backgroundColor: active
                          ? tokens.brandSoft
                          : tokens.bgElevated,
                        borderColor: active
                          ? tokens.brand
                          : tokens.borderSubtle,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        typeScale.caption,
                        {
                          color: active ? tokens.brand : tokens.textPrimary,
                          fontWeight: '700',
                        },
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </HStack>
          </VStack>
        </VStack>
      </ModalBottomSheet>
    </VStack>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    paddingBottom: spacing.xs + 2,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  tfScrollWrap: {
    flex: 1,
    minWidth: 0,
  },
  tfScroll: {
    alignItems: 'center',
    gap: 2,
  },
  tfBtn: {
    minHeight: 30,
    paddingHorizontal: 6,
    borderRadius: radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rangeTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    minHeight: 30,
    maxWidth: 146,
    flexShrink: 1,
    paddingHorizontal: 8,
    borderRadius: radius.sm,
    borderWidth: 1,
  },
  chartFrame: {
    width: '100%',
    position: 'relative',
    overflow: 'hidden',
  },
  hudTopLeft: {
    position: 'absolute',
    top: 4,
    left: 6,
    right: 64,
    alignItems: 'flex-start',
    gap: 3,
  },
  hudInfoBlock: {
    gap: 1,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 999,
  },
  legendCollapseBtn: {
    width: 24,
    height: 20,
    borderRadius: radius.sm,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  volumeHud: {
    position: 'absolute',
    left: 6,
    right: 64,
  },
  gearBtn: {
    position: 'absolute',
    right: 6,
    bottom: 2,
    width: 26,
    height: 26,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomBar: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingTop: spacing.xs + 2,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  indicatorsScroll: {
    alignItems: 'center',
    gap: 6,
  },
  indChip: {
    minHeight: 32,
    paddingHorizontal: 10,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionChip: {
    minHeight: 32,
    minWidth: 36,
    paddingHorizontal: 9,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionIconBtn: {
    width: 34,
    height: 32,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clampedBanner: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: radius.sm,
  },
  modeSelectBtn: {
    flex: 1,
    minHeight: touchTarget.minHeight,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
