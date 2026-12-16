import {
  CandlestickChart as CandleIcon,
  ChevronDown,
  ChevronLeft,
  PanelLeft,
  Plus,
  Redo2,
  TrendingUp,
  Undo2,
} from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  LayoutChangeEvent,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ModalBottomSheet } from '../layout/ModalBottomSheet';
import { Badge, BadgeText } from '../ui/badge';
import { HStack } from '../ui/hstack';
import { Pressable } from '../ui/pressable';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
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
import { IndicatorPickerSheet } from './IndicatorPickerSheet';
import { LeftDrawingSidebar } from './LeftDrawingSidebar';
import {
  TradingChartCanvas,
  type TradingChartCanvasHandle,
} from './TradingChartCanvas';
import type {
  ChartDateRangePreset,
  ChartDrawingItem,
  ChartDrawingTool,
  ChartIndicatorsPayload,
  ChartRenderMode,
  ChartThemePalette,
  CustomDateRange,
  FullScreenTradingChartProps,
  NormalizedChartBar,
  NormalizedChartMarker,
} from './chartTypes';
import { formatDrawingPrompt } from './drawingPrimitives';
import {
  calculateBollingerBands,
  calculateEMA,
  calculateMACD,
  calculateRSI,
  calculateSMA,
  calculateVolumeSMA,
} from './indicatorMath';

export type { FullScreenTradingChartProps };

function canonicalFullTimeframe(tf: string): string {
  if (tf === '1h' || tf === '1H') return '1H';
  if (tf === '1D' || tf === 'D') return 'D';
  if (tf === '1W' || tf === 'W') return 'W';
  return tf;
}

const TIMEFRAME_OPTIONS = ['1m', '5m', '15m', '1H', 'D', 'W'] as const;

const DATE_RANGE_OPTIONS: Array<{
  id: ChartDateRangePreset;
  label: string;
  barsBack: number | null;
}> = [
  { id: '1D', label: '1D', barsBack: 12 },
  { id: '5D', label: '5D', barsBack: 20 },
  { id: '1M', label: '1M', barsBack: 24 },
  { id: '3M', label: '3M', barsBack: 45 },
  { id: '6M', label: '6M', barsBack: 90 },
  { id: 'YTD', label: 'YTD', barsBack: 120 },
  { id: '1Y', label: '1Y', barsBack: 240 },
  { id: 'ALL', label: 'Tất cả', barsBack: null },
];

function formatUtcPlus7Clock(now: Date): string {
  const utcMs = now.getTime() + now.getTimezoneOffset() * 60_000;
  const vn = new Date(utcMs + 7 * 3600_000);
  const hh = String(vn.getHours()).padStart(2, '0');
  const mm = String(vn.getMinutes()).padStart(2, '0');
  const ss = String(vn.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss} (UTC+7)`;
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

/**
 * Full-screen TradingView Mobile style chart workspace packaged inside src/components/charts/.
 * Includes multi-symbol top tabs, horizontal chart controls, collapsible 44px left drawing sidebar,
 * 2-pane Lightweight Charts (Price + Volume & Volume MA20), floating OHLC/Volume HUDs, and UTC+7 footer.
 */
export function FullScreenTradingChart({
  symbol,
  exchange = 'HOSE',
  sessionPhase = 'CONTINUOUS',
  bars,
  latestTick = null,
  referencePrice = null,
  openSymbols,
  timeframe = 'D',
  onSelectTimeframe,
  onSelectSymbol,
  onAddSymbol,
  onClose,
  initialMode = 'candle',
  activeIndicators: controlledIndicators,
  onToggleIndicator,
  markers = [],
  drawings: controlledDrawings,
  onDrawingsChange,
}: FullScreenTradingChartProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();
  const insets = useSafeAreaInsets();
  const canvasRef = useRef<TradingChartCanvasHandle | null>(null);

  const shortSymbol = extractShortTicker(symbol);
  const isIndexSymbol = /^(VN-INDEX|VN30|HNX-INDEX|UPCOM-INDEX)$/i.test(
    shortSymbol
  );
  const formatChartNum = useCallback(
    (v: number) => {
      if (!Number.isFinite(v)) return '--';
      if (!isIndexSymbol) return formatStockPrice(v);
      const fixed = v.toFixed(2);
      const [intPart, decPart] = fixed.split('.');
      return `${intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}.${decPart}`;
    },
    [isIndexSymbol]
  );
  const formatChartDelta = useCallback(
    (d: number) => {
      if (!Number.isFinite(d)) return '--';
      if (!isIndexSymbol) return formatSignedChange(Math.round(d));
      const fixed = Math.abs(d).toFixed(2);
      const [intPart, decPart] = fixed.split('.');
      const withComma = `${intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}.${decPart}`;
      return d > 0 ? `+${withComma}` : d < 0 ? `-${withComma}` : '0.00';
    },
    [isIndexSymbol]
  );
  const displayTimeframe = canonicalFullTimeframe(timeframe);
  const tabSymbols = useMemo(() => {
    if (openSymbols && openSymbols.length > 0) return openSymbols;
    return [shortSymbol];
  }, [openSymbols, shortSymbol]);

  const [mode, setMode] = useState<ChartRenderMode>(initialMode);
  const [sidebarVisible, setSidebarVisible] = useState(true);
  const [internalIndicators, setInternalIndicators] = useState<
    TechnicalIndicatorKey[]
  >([]);
  const activeIndicators = controlledIndicators ?? internalIndicators;

  const [drawingTool, setDrawingTool] = useState<ChartDrawingTool>('NONE');
  const [draftStep, setDraftStep] = useState<0 | 1>(0);
  const [magnetEnabled, setMagnetEnabled] = useState(false);
  const [drawingsLocked, setDrawingsLocked] = useState(false);
  const [drawingsHidden, setDrawingsHidden] = useState(false);

  const [internalDrawings, setInternalDrawings] = useState<ChartDrawingItem[]>(
    []
  );
  const currentDrawings = controlledDrawings ?? internalDrawings;
  const [redoStack, setRedoStack] = useState<ChartDrawingItem[][]>([]);

  const [autoScale, setAutoScale] = useState(true);
  const [dateRangePreset, setDateRangePreset] =
    useState<ChartDateRangePreset>('ALL');
  const [customDateRange, setCustomDateRange] =
    useState<CustomDateRange | null>(null);
  const [rangeClampedNotice, setRangeClampedNotice] = useState<string | null>(
    null
  );
  const [timeframeSheetOpen, setTimeframeSheetOpen] = useState(false);
  const [indicatorSheetOpen, setIndicatorSheetOpen] = useState(false);
  const [rangeSheetOpen, setRangeSheetOpen] = useState(false);

  const [crosshairIndex, setCrosshairIndex] = useState<number | null>(null);
  const [workspaceHeight, setWorkspaceHeight] = useState(380);
  const [clockText, setClockText] = useState(() =>
    formatUtcPlus7Clock(new Date())
  );

  useEffect(() => {
    const timer = setInterval(() => {
      setClockText(formatUtcPlus7Clock(new Date()));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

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
    const sma20 = calculateSMA(normalizedBars, 20);
    const sma50 = calculateSMA(normalizedBars, 50);
    const ema12 = calculateEMA(normalizedBars, 12);
    const ema26 = calculateEMA(normalizedBars, 26);
    const boll = calculateBollingerBands(normalizedBars, 20, 2);
    const rsi14 = calculateRSI(normalizedBars, 14);
    const macd = calculateMACD(normalizedBars, 12, 26, 9);
    const volumeMa20 = calculateVolumeSMA(normalizedBars, 20);
    return { sma20, sma50, ema12, ema26, boll, rsi14, macd, volumeMa20 };
  }, [normalizedBars]);

  const indicatorsPayload = useMemo<ChartIndicatorsPayload>(() => {
    const payload: ChartIndicatorsPayload = {
      activeIndicators,
      volumeMa20: mapLineSeries(normalizedBars, computedSeries.volumeMa20),
    };

    if (activeIndicators.includes('MA')) {
      payload.sma20 = mapLineSeries(normalizedBars, computedSeries.sma20);
    }
    if (activeIndicators.includes('MA50')) {
      payload.sma50 = mapLineSeries(normalizedBars, computedSeries.sma50);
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
    if (!Array.isArray(markers) || markers.length === 0) return [];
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

  const commitDrawings = useCallback(
    (next: ChartDrawingItem[], pushRedoClear = true) => {
      if (controlledDrawings === undefined) {
        setInternalDrawings(next);
      }
      if (pushRedoClear) {
        setRedoStack([]);
      }
      onDrawingsChange?.(next);
    },
    [controlledDrawings, onDrawingsChange]
  );

  const handleUndo = () => {
    if (drawingsLocked || currentDrawings.length === 0) return;
    setRedoStack((prev) => [currentDrawings, ...prev]);
    commitDrawings(currentDrawings.slice(0, -1), false);
  };

  const handleRedo = () => {
    if (drawingsLocked || redoStack.length === 0) return;
    const [restored, ...rest] = redoStack;
    setRedoStack(rest);
    commitDrawings(restored, false);
  };

  const handleClearDrawings = () => {
    if (drawingsLocked || currentDrawings.length === 0) return;
    setRedoStack((prev) => [currentDrawings, ...prev]);
    commitDrawings([], false);
  };

  const handleToggleInd = (ind: TechnicalIndicatorKey) => {
    if (controlledIndicators === undefined) {
      setInternalIndicators((prev) =>
        prev.includes(ind) ? prev.filter((x) => x !== ind) : [...prev, ind]
      );
    }
    onToggleIndicator?.(ind);
  };

  useEffect(() => {
    if (!rangeClampedNotice) return;
    const t = setTimeout(() => setRangeClampedNotice(null), 3200);
    return () => clearTimeout(t);
  }, [rangeClampedNotice]);

  const handleApplyDateRange = (preset: ChartDateRangePreset) => {
    setCustomDateRange(null);
    setRangeClampedNotice(null);
    setDateRangePreset(preset);
    setRangeSheetOpen(false);
    const meta = DATE_RANGE_OPTIONS.find((o) => o.id === preset);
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

  const handleApplyCustomDateRange = (range: CustomDateRange) => {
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
      (displayTimeframe === 'D' || displayTimeframe === 'W')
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

  const handleResetDateRange = () => {
    setCustomDateRange(null);
    setRangeClampedNotice(null);
    setDateRangePreset('ALL');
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

  const handleWorkspaceLayout = (e: LayoutChangeEvent) => {
    const h = e.nativeEvent.layout.height;
    if (h > 120) {
      setWorkspaceHeight(Math.floor(h));
    }
  };

  const activeIdx =
    crosshairIndex !== null && crosshairIndex < normalizedBars.length
      ? crosshairIndex
      : Math.max(0, normalizedBars.length - 1);
  const activeBar = normalizedBars[activeIdx];
  const prevBar = activeIdx > 0 ? normalizedBars[activeIdx - 1] : null;
  const baseClose =
    prevBar?.close ??
    (typeof referencePrice === 'number' && referencePrice > 0
      ? referencePrice
      : activeBar?.open ?? 0);
  const delta = activeBar ? activeBar.close - baseClose : 0;
  const deltaPct = baseClose > 0 ? (delta / baseClose) * 100 : 0;
  const deltaColor =
    delta > 0
      ? marketColors.up
      : delta < 0
        ? marketColors.down
        : marketColors.ref;

  const volMa20Val = computedSeries.volumeMa20[activeIdx] ?? null;

  const showRsi = activeIndicators.includes('RSI');
  const showMacd = activeIndicators.includes('MACD');
  const extraPaneCount = (showRsi ? 1 : 0) + (showMacd ? 1 : 0);
  const mainPaneRatio =
    extraPaneCount === 0 ? 0.74 : extraPaneCount === 1 ? 0.56 : 0.48;
  const volumePaneTopPx = Math.max(
    140,
    Math.round(workspaceHeight * mainPaneRatio) - 10
  );

  const sessionDotColor =
    sessionPhase === 'CONTINUOUS'
      ? marketColors.up
      : sessionPhase === 'CLOSED' || sessionPhase === 'OFFLINE'
        ? tokens.textMuted
        : marketColors.ref;

  const promptBanner = formatDrawingPrompt(drawingTool, draftStep);

  return (
    <View
      style={[
        styles.root,
        {
          backgroundColor: tokens.bgSurface,
          paddingTop: insets.top,
          paddingBottom: Math.max(insets.bottom, 6),
        },
      ]}
    >
      {/* 1. Top Symbol Tabs Bar */}
      <HStack
        style={[
          styles.topTabBar,
          {
            backgroundColor: tokens.bgSurface,
            borderBottomColor: tokens.borderSubtle,
          },
        ]}
      >
        <Pressable
          onPress={onClose}
          hitSlop={6}
          style={styles.backBtn}
          accessibilityRole="button"
          accessibilityLabel="Đóng biểu đồ toàn màn hình"
        >
          <ChevronLeft size={20} color={tokens.textPrimary} />
          <Text
            style={[
              typeScale.micro,
              { color: tokens.textSecondary, fontWeight: '800' },
            ]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            POP-UP
          </Text>
        </Pressable>

        <View
          style={[styles.vDivider, { backgroundColor: tokens.borderSubtle }]}
        />

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.symbolTabsScroll}
        >
          {tabSymbols.map((sym) => {
            const clean = extractShortTicker(sym);
            const active = clean === shortSymbol;
            return (
              <Pressable
                key={sym}
                onPress={() => onSelectSymbol?.(sym)}
                style={[
                  styles.symbolTab,
                  active
                    ? {
                        borderBottomColor: marketColors.up,
                        borderBottomWidth: 2.5,
                      }
                    : undefined,
                ]}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
              >
                <Text
                  style={[
                    typeScale.bodySmall,
                    {
                      color: active ? tokens.textPrimary : tokens.textMuted,
                      fontWeight: active ? '800' : '600',
                    },
                  ]}
                  maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                >
                  {clean}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <Pressable
          onPress={onAddSymbol}
          style={styles.addSymbolBtn}
          accessibilityRole="button"
          accessibilityLabel="Thêm mã vào thanh tab biểu đồ"
        >
          <Plus size={18} color={tokens.textPrimary} />
        </Pressable>
      </HStack>

      {/* 2. Horizontal Chart Toolbar */}
      <HStack
        style={[
          styles.toolbarRow,
          {
            backgroundColor: tokens.bgSurface,
            borderBottomColor: tokens.borderSubtle,
          },
        ]}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.toolbarScroll}
        >
          <Badge
            style={{
              backgroundColor: tokens.brandSoft,
              borderRadius: radius.sm,
              paddingHorizontal: 8,
              paddingVertical: 4,
            }}
          >
            <BadgeText
              style={[
                typeScale.caption,
                { color: tokens.brand, fontWeight: '800' },
              ]}
            >
              {shortSymbol}
            </BadgeText>
          </Badge>

          <Pressable
            onPress={() => setTimeframeSheetOpen(true)}
            style={[
              styles.toolChip,
              {
                backgroundColor: tokens.bgElevated,
                borderColor: tokens.borderSubtle,
              },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Chọn khung thời gian"
          >
            <Text
              style={[
                typeScale.caption,
                tabularNumsStyle,
                { color: tokens.textPrimary, fontWeight: '800' },
              ]}
              maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
            >
              {displayTimeframe}
            </Text>
            <ChevronDown size={13} color={tokens.textSecondary} />
          </Pressable>

          <Pressable
            onPress={() =>
              setMode((prev) => (prev === 'candle' ? 'line' : 'candle'))
            }
            style={[
              styles.toolChip,
              {
                backgroundColor: tokens.bgElevated,
                borderColor: tokens.borderSubtle,
              },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Đổi kiểu biểu đồ Nến hoặc Đường"
          >
            {mode === 'candle' ? (
              <CandleIcon size={15} color={tokens.brand} />
            ) : (
              <TrendingUp size={15} color={tokens.brand} />
            )}
            <Text
              style={[
                typeScale.micro,
                { color: tokens.textPrimary, fontWeight: '700' },
              ]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              {mode === 'candle' ? 'Nến' : 'Đường'}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setIndicatorSheetOpen(true)}
            style={[
              styles.toolChip,
              {
                backgroundColor:
                  activeIndicators.length > 0
                    ? tokens.brandSoft
                    : tokens.bgElevated,
                borderColor:
                  activeIndicators.length > 0
                    ? tokens.brand
                    : tokens.borderSubtle,
              },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Chọn chỉ báo kỹ thuật"
          >
            <Text
              style={[
                typeScale.caption,
                {
                  color:
                    activeIndicators.length > 0
                      ? tokens.brand
                      : tokens.textPrimary,
                  fontWeight: '800',
                  fontStyle: 'italic',
                },
              ]}
            >
              fx
            </Text>
            {activeIndicators.length > 0 ? (
              <Text
                style={[
                  typeScale.micro,
                  tabularNumsStyle,
                  { color: tokens.brand, fontWeight: '800' },
                ]}
                maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
              >
                {String(activeIndicators.length)}
              </Text>
            ) : null}
          </Pressable>

          <Pressable
            disabled={drawingsLocked || currentDrawings.length === 0}
            onPress={handleUndo}
            style={[
              styles.iconActionBtn,
              {
                opacity:
                  !drawingsLocked && currentDrawings.length > 0 ? 1 : 0.35,
              },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Hoàn tác nét vẽ"
          >
            <Undo2 size={16} color={tokens.textPrimary} />
          </Pressable>

          <Pressable
            disabled={drawingsLocked || redoStack.length === 0}
            onPress={handleRedo}
            style={[
              styles.iconActionBtn,
              { opacity: !drawingsLocked && redoStack.length > 0 ? 1 : 0.35 },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Làm lại nét vẽ"
          >
            <Redo2 size={16} color={tokens.textPrimary} />
          </Pressable>

          <Pressable
            onPress={() => setSidebarVisible((v) => !v)}
            style={[
              styles.iconActionBtn,
              {
                backgroundColor: sidebarVisible
                  ? tokens.brandSoft
                  : 'transparent',
                borderRadius: radius.sm,
              },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Ẩn hoặc hiện thanh công cụ vẽ trái"
          >
            <PanelLeft
              size={16}
              color={sidebarVisible ? tokens.brand : tokens.textSecondary}
            />
          </Pressable>
        </ScrollView>
      </HStack>

      {/* Draft prompt strip when drawing tool is active */}
      {promptBanner ? (
        <View
          style={[
            styles.promptBar,
            {
              backgroundColor: tokens.brandSoft,
              borderBottomColor: tokens.borderSubtle,
            },
          ]}
        >
          <Text
            style={[typeScale.micro, { color: tokens.brand, fontWeight: '700' }]}
            numberOfLines={1}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            {promptBanner}
          </Text>
        </View>
      ) : null}

      {/* 3 & 4. Left Drawing Sidebar + 2-Pane Chart Workspace */}
      <View style={styles.workspaceRow}>
        {sidebarVisible ? (
          <LeftDrawingSidebar
            activeTool={drawingTool}
            magnetEnabled={magnetEnabled}
            locked={drawingsLocked}
            hidden={drawingsHidden}
            drawingsCount={currentDrawings.length}
            onSelectTool={(tool) => {
              setDrawingTool(tool);
              setDraftStep(0);
            }}
            onToggleMagnet={() => setMagnetEnabled((m) => !m)}
            onToggleLock={() =>
              setDrawingsLocked((prev) => {
                const next = !prev;
                if (next) {
                  setDrawingTool('NONE');
                  setDraftStep(0);
                }
                return next;
              })
            }
            onToggleHide={() => setDrawingsHidden((h) => !h)}
            onClearAll={handleClearDrawings}
          />
        ) : null}

        <View onLayout={handleWorkspaceLayout} style={styles.chartStage}>
          <TradingChartCanvas
            ref={canvasRef}
            bars={normalizedBars}
            mode={mode}
            theme={chartTheme}
            referencePrice={referencePrice}
            separateVolumePane
            indicators={indicatorsPayload}
            markers={normalizedMarkers}
            drawings={currentDrawings}
            drawingTool={drawingTool}
            magnetEnabled={magnetEnabled}
            drawingsLocked={drawingsLocked}
            drawingsHidden={drawingsHidden}
            autoScale={autoScale}
            height={workspaceHeight}
            onCrosshairTimeChange={handleCrosshairTime}
            onDrawingsChange={(next) => commitDrawings(next, true)}
            onDrawingDraftChange={(step) => setDraftStep(step)}
            onRangeClamped={(msg) => setRangeClampedNotice(msg)}
          />

          {/* Floating HUD Top-Left of Main Price Pane */}
          {activeBar ? (
            <View pointerEvents="none" style={styles.priceHudOverlay}>
              <HStack className="items-center gap-1.5">
                <View
                  style={[
                    styles.statusDot,
                    { backgroundColor: sessionDotColor },
                  ]}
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
                  { color: tokens.textSecondary, fontWeight: '600' },
                ]}
                numberOfLines={2}
                maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
              >
                {`O ${formatChartNum(activeBar.open)}  H ${formatChartNum(activeBar.high)}  L ${formatChartNum(activeBar.low)}  C ${formatChartNum(activeBar.close)} `}
                <Text
                  style={[
                    typeScale.micro,
                    tabularNumsStyle,
                    { color: deltaColor, fontWeight: '800' },
                  ]}
                  maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
                >
                  {`${formatChartDelta(delta)} (${formatSignedPercent(deltaPct)})`}
                </Text>
              </Text>

              {activeIndicators.some((k) =>
                ['MA', 'MA50', 'EMA', 'BOLL'].includes(k)
              ) ? (
                <HStack className="flex-wrap gap-2 mt-0.5">
                  {activeIndicators.includes('MA') &&
                  computedSeries.sma20[activeIdx] != null ? (
                    <Text
                      style={[
                        typeScale.micro,
                        tabularNumsStyle,
                        {
                          color:
                            tokens.mode === 'dark' ? '#FBBF24' : '#D97706',
                          fontWeight: '700',
                        },
                      ]}
                      maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
                    >
                      {`MA20 ${formatChartNum(computedSeries.sma20[activeIdx] as number)}`}
                    </Text>
                  ) : null}
                  {activeIndicators.includes('MA50') &&
                  computedSeries.sma50[activeIdx] != null ? (
                    <Text
                      style={[
                        typeScale.micro,
                        tabularNumsStyle,
                        {
                          color:
                            tokens.mode === 'dark' ? '#F472B6' : '#DB2777',
                          fontWeight: '700',
                        },
                      ]}
                      maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
                    >
                      {`MA50 ${formatChartNum(computedSeries.sma50[activeIdx] as number)}`}
                    </Text>
                  ) : null}
                  {activeIndicators.includes('EMA') &&
                  computedSeries.ema12[activeIdx] != null ? (
                    <Text
                      style={[
                        typeScale.micro,
                        tabularNumsStyle,
                        {
                          color:
                            tokens.mode === 'dark' ? '#38BDF8' : '#0284C7',
                          fontWeight: '700',
                        },
                      ]}
                      maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
                    >
                      {`EMA12 ${formatChartNum(computedSeries.ema12[activeIdx] as number)}`}
                    </Text>
                  ) : null}
                  {activeIndicators.includes('BOLL') &&
                  computedSeries.boll.upper[activeIdx] != null ? (
                    <Text
                      style={[
                        typeScale.micro,
                        tabularNumsStyle,
                        {
                          color:
                            tokens.mode === 'dark' ? '#2DD4BF' : '#0D9488',
                          fontWeight: '700',
                        },
                      ]}
                      maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
                    >
                      {`BOLL ${formatChartNum(computedSeries.boll.upper[activeIdx] as number)}/${formatChartNum((computedSeries.boll.lower[activeIdx] ?? 0) as number)}`}
                    </Text>
                  ) : null}
                </HStack>
              ) : null}
            </View>
          ) : null}

          {/* Floating HUD on Volume Pane */}
          {activeBar ? (
            <View
              pointerEvents="none"
              style={[styles.volumeHudOverlay, { top: volumePaneTopPx }]}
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
                    {
                      color:
                        tokens.mode === 'dark' ? '#38BDF8' : '#0284C7',
                      fontWeight: '700',
                    },
                  ]}
                  maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
                >
                  {`MA20 ${volMa20Val !== null ? formatCompactAxisValue(volMa20Val, true) : '--'}`}
                </Text>
              </HStack>
            </View>
          ) : null}
        </View>
      </View>

      {/* 5. Bottom Footer Bar */}
      <HStack
        style={[
          styles.footerBar,
          {
            backgroundColor: tokens.bgSurface,
            borderTopColor: tokens.borderSubtle,
          },
        ]}
      >
        <Pressable
          onPress={() => setRangeSheetOpen(true)}
          style={styles.footerRangeBtn}
          accessibilityRole="button"
          accessibilityLabel="Chọn phạm vi ngày hiển thị"
        >
          <Text
            style={[
              typeScale.caption,
              tabularNumsStyle,
              { color: tokens.textPrimary, fontWeight: '700' },
            ]}
            maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
          >
            {customDateRange
              ? formatCustomRangeTriggerLabel(customDateRange)
              : dateRangePreset === 'ALL'
                ? 'Phạm vi Ngày'
                : `Phạm vi: ${dateRangePreset}`}
          </Text>
          <ChevronDown size={14} color={tokens.textSecondary} />
        </Pressable>

        <Text
          style={[
            typeScale.micro,
            tabularNumsStyle,
            { color: tokens.textMuted, fontWeight: '600' },
          ]}
          numberOfLines={1}
          maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
        >
          {clockText}
        </Text>

        <Pressable
          onPress={() => setAutoScale((prev) => !prev)}
          style={[
            styles.autoScaleBtn,
            {
              backgroundColor: autoScale ? tokens.brandSoft : tokens.bgElevated,
              borderColor: autoScale ? tokens.brand : tokens.borderSubtle,
            },
          ]}
          accessibilityRole="button"
          accessibilityState={{ selected: autoScale }}
          accessibilityLabel="Bật tắt tự động căn trục giá"
        >
          <Text
            style={[
              typeScale.micro,
              {
                color: autoScale ? tokens.brand : tokens.textSecondary,
                fontWeight: '700',
              },
            ]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            tự động
          </Text>
        </Pressable>
      </HStack>

      {/* Timeframe Picker ModalBottomSheet */}
      <ModalBottomSheet
        visible={timeframeSheetOpen}
        onClose={() => setTimeframeSheetOpen(false)}
      >
        <VStack className="gap-3 pt-1">
          <Text
            style={[
              typeScale.subtitle,
              { color: tokens.textPrimary, fontWeight: '800' },
            ]}
          >
            Chọn khung thời gian
          </Text>
          <HStack className="flex-wrap gap-2">
            {TIMEFRAME_OPTIONS.map((tf) => {
              const active = tf === displayTimeframe;
              return (
                <Pressable
                  key={tf}
                  onPress={() => {
                    onSelectTimeframe?.(tf);
                    setTimeframeSheetOpen(false);
                  }}
                  style={[
                    styles.sheetGridBtn,
                    {
                      backgroundColor: active
                        ? tokens.brand
                        : tokens.bgElevated,
                      borderColor: active ? tokens.brand : tokens.borderSubtle,
                    },
                  ]}
                >
                  <Text
                    style={[
                      typeScale.bodySmall,
                      tabularNumsStyle,
                      {
                        color: active ? '#FFFFFF' : tokens.textPrimary,
                        fontWeight: '700',
                      },
                    ]}
                  >
                    {tf}
                  </Text>
                </Pressable>
              );
            })}
          </HStack>
        </VStack>
      </ModalBottomSheet>

      {/* Indicator fx Actionsheet */}
      <IndicatorPickerSheet
        isOpen={indicatorSheetOpen}
        activeIndicators={activeIndicators}
        onToggleIndicator={handleToggleInd}
        onClose={() => setIndicatorSheetOpen(false)}
      />

      {rangeClampedNotice ? (
        <View
          style={[
            styles.promptBar,
            {
              backgroundColor: tokens.warningSoft,
              borderTopColor: tokens.borderSubtle,
            },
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

      {/* Date Range Preset + Custom Calendar Sheet */}
      <DateRangePickerSheet
        visible={rangeSheetOpen}
        onClose={() => setRangeSheetOpen(false)}
        activePreset={dateRangePreset}
        customRange={customDateRange}
        maxDate={maxBarDate}
        onSelectPreset={handleApplyDateRange}
        onApplyCustomRange={handleApplyCustomDateRange}
        onReset={handleResetDateRange}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  topTabBar: {
    height: 44,
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    height: 44,
    paddingHorizontal: spacing.sm + 2,
  },
  vDivider: {
    width: StyleSheet.hairlineWidth,
    height: 22,
  },
  symbolTabsScroll: {
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    gap: spacing.xs,
  },
  symbolTab: {
    height: 44,
    paddingHorizontal: spacing.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addSymbolBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toolbarRow: {
    height: 44,
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  toolbarScroll: {
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
  },
  toolChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 32,
    paddingHorizontal: 10,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  iconActionBtn: {
    minWidth: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  promptBar: {
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  workspaceRow: {
    flex: 1,
    flexDirection: 'row',
  },
  chartStage: {
    flex: 1,
    position: 'relative',
  },
  priceHudOverlay: {
    position: 'absolute',
    top: 6,
    left: 10,
    right: 64,
    gap: 2,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 999,
  },
  volumeHudOverlay: {
    position: 'absolute',
    left: 10,
    right: 64,
  },
  footerBar: {
    height: 42,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  footerRangeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 36,
    paddingRight: spacing.sm,
  },
  autoScaleBtn: {
    minHeight: 28,
    paddingHorizontal: 10,
    borderRadius: radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetGridBtn: {
    minWidth: 68,
    minHeight: touchTarget.minHeight,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  indicatorRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    minHeight: 52,
    paddingVertical: spacing.sm,
  },
  sheetDivider: {
    height: StyleSheet.hairlineWidth,
    width: '100%',
  },
});
