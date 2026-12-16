import React, { useMemo, useState } from 'react';
import {
  LayoutChangeEvent,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import Svg, {
  Circle,
  Defs,
  Line,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from 'react-native-svg';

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

export type { CandleDatum, TechnicalIndicatorKey };

export interface CandlestickChartProps {
  bars: CandleDatum[];
  initialMode?: 'candle' | 'line';
  height?: number;
  activeIndicators?: TechnicalIndicatorKey[];
  preferWebView?: boolean;
  variant?: 'card' | 'flat';
  onSelectCandle?: (candle: CandleDatum, index: number) => void;
}

let cachedWebViewModule: React.ComponentType<any> | null | undefined;

function getOptionalWebView(): React.ComponentType<any> | null {
  if (Platform.OS === 'web') return null;
  if (cachedWebViewModule !== undefined) return cachedWebViewModule;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    cachedWebViewModule = require('react-native-webview')?.WebView ?? null;
  } catch {
    cachedWebViewModule = null;
  }
  return cachedWebViewModule ?? null;
}

function computeSmaSeries(values: number[], period: number): Array<number | null> {
  return values.map((_, idx) => {
    if (idx < period - 1) return null;
    let sum = 0;
    for (let j = idx - period + 1; j <= idx; j++) sum += values[j];
    return sum / period;
  });
}

function computeEmaSeries(values: number[], period: number): Array<number | null> {
  const k = 2 / (period + 1);
  const out: Array<number | null> = [];
  let prev: number | null = null;
  for (let i = 0; i < values.length; i++) {
    if (i < period - 1) {
      out.push(null);
      continue;
    }
    if (prev === null) {
      let sum = 0;
      for (let j = i - period + 1; j <= i; j++) sum += values[j];
      prev = sum / period;
    } else {
      prev = values[i] * k + prev * (1 - k);
    }
    out.push(prev);
  }
  return out;
}

function buildLightweightChartsHtml(params: {
  bars: CandleDatum[];
  mode: 'candle' | 'line';
  bgColor: string;
  textColor: string;
  gridColor: string;
  upColor: string;
  downColor: string;
  brandColor: string;
  showMa: boolean;
  showEma: boolean;
}): string {
  const payload = JSON.stringify({
    bars: params.bars.map((b, idx) => ({
      time: b.time.slice(0, 10) || `2026-01-${String(idx + 1).padStart(2, '0')}`,
      open: b.open,
      high: b.high,
      low: b.low,
      close: b.close,
      volume: b.volume,
    })),
    mode: params.mode,
    bgColor: params.bgColor,
    textColor: params.textColor,
    gridColor: params.gridColor,
    upColor: params.upColor,
    downColor: params.downColor,
    brandColor: params.brandColor,
    showMa: params.showMa,
    showEma: params.showEma,
  });

  return `<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"/>
<style>
  html,body,#chart{margin:0;padding:0;width:100%;height:100%;background:${params.bgColor};overflow:hidden;font-family:sans-serif;}
</style>
<script src="https://unpkg.com/lightweight-charts@4.2.0/dist/lightweight-charts.standalone.production.js"></script>
</head>
<body>
<div id="chart"></div>
<script>
(function(){
  try {
    if (!window.LightweightCharts) {
      window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify({type:'FALLBACK'}));
      return;
    }
    var cfg = ${payload};
    var el = document.getElementById('chart');
    var chart = LightweightCharts.createChart(el, {
      layout: { background: { color: cfg.bgColor }, textColor: cfg.textColor },
      grid: { vertLines: { color: cfg.gridColor }, horzLines: { color: cfg.gridColor } },
      crosshair: { mode: LightweightCharts.CrosshairMode.Normal },
      rightPriceScale: { borderColor: cfg.gridColor },
      timeScale: { borderColor: cfg.gridColor, timeVisible: true },
    });
    if (cfg.mode === 'line') {
      var area = chart.addAreaSeries({
        lineColor: cfg.brandColor,
        topColor: cfg.brandColor + '55',
        bottomColor: cfg.brandColor + '05',
        lineWidth: 2
      });
      area.setData(cfg.bars.map(function(b){ return { time: b.time, value: b.close }; }));
    } else {
      var candles = chart.addCandlestickSeries({
        upColor: cfg.upColor,
        downColor: cfg.downColor,
        borderUpColor: cfg.upColor,
        borderDownColor: cfg.downColor,
        wickUpColor: cfg.upColor,
        wickDownColor: cfg.downColor
      });
      candles.setData(cfg.bars);
    }
    var vol = chart.addHistogramSeries({
      priceFormat: { type: 'volume' },
      priceScaleId: '',
      scaleMargins: { top: 0.78, bottom: 0 }
    });
    vol.setData(cfg.bars.map(function(b){
      return { time: b.time, value: b.volume, color: b.close >= b.open ? cfg.upColor + '66' : cfg.downColor + '66' };
    }));
    chart.subscribeCrosshairMove(function(param){
      if (!param || !param.time) return;
      var idx = cfg.bars.findIndex(function(b){ return b.time === param.time; });
      if (idx >= 0 && window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'SELECT', index: idx }));
      }
    });
    chart.timeScale().fitContent();
    window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify({type:'READY'}));
  } catch (e) {
    window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify({type:'FALLBACK'}));
  }
})();
</script>
</body>
</html>`;
}

/**
 * Candlestick & Volume chart combining TradingView Lightweight Charts (WebView on native)
 * with an interactive SVG fallback (always used on Web, offline, or <=1 candle).
 */
export function CandlestickChart({
  bars,
  initialMode = 'candle',
  height = 240,
  activeIndicators = [],
  preferWebView = false,
  variant = 'card',
  onSelectCandle,
}: CandlestickChartProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();

  const [mode, setMode] = useState<'candle' | 'line'>(initialMode);
  const [width, setWidth] = useState(320);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [webViewFailed, setWebViewFailed] = useState(false);

  const validBars = useMemo(
    () =>
      bars.filter(
        (b) =>
          Number.isFinite(b.open) &&
          Number.isFinite(b.high) &&
          Number.isFinite(b.low) &&
          Number.isFinite(b.close)
      ),
    [bars]
  );

  const closes = useMemo(() => validBars.map((b) => b.close), [validBars]);
  const ma20 = useMemo(() => computeSmaSeries(closes, 20), [closes]);
  const ema12 = useMemo(() => computeEmaSeries(closes, 12), [closes]);

  const WebViewModule = getOptionalWebView();

  const useWebView =
    preferWebView &&
    Platform.OS !== 'web' &&
    Boolean(WebViewModule) &&
    !webViewFailed &&
    validBars.length > 1;

  const htmlSource = useMemo(() => {
    if (!useWebView) return '';
    return buildLightweightChartsHtml({
      bars: validBars,
      mode,
      bgColor: tokens.bgSurface,
      textColor: tokens.textSecondary,
      gridColor: tokens.borderSubtle,
      upColor: marketColors.up,
      downColor: marketColors.down,
      brandColor: tokens.brand,
      showMa: activeIndicators.includes('MA'),
      showEma: activeIndicators.includes('EMA'),
    });
  }, [
    useWebView,
    validBars,
    mode,
    tokens.bgSurface,
    tokens.textSecondary,
    tokens.borderSubtle,
    tokens.brand,
    marketColors.up,
    marketColors.down,
    activeIndicators,
  ]);

  const handleLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0) setWidth(w);
  };

  if (validBars.length === 0) {
    return (
      <StateEmptyError
        mode="empty"
        title="Chưa có dữ liệu biểu đồ"
        description="Không có nến OHLCV trong khoảng thời gian đã chọn."
      />
    );
  }

  const activeIdx =
    selectedIndex !== null && selectedIndex < validBars.length
      ? selectedIndex
      : validBars.length - 1;
  const activeBar = validBars[activeIdx];

  const chartAreaH = Math.max(140, height - 48);
  const volumeH = 44;
  const padTop = 10;
  const padBottom = 6;
  const drawableH = chartAreaH - padTop - padBottom;

  const minPrice = Math.min(...validBars.map((b) => b.low));
  const maxPrice = Math.max(...validBars.map((b) => b.high));
  const span = Math.max(maxPrice - minPrice, 1);
  const maxVol = Math.max(...validBars.map((b) => b.volume), 1);

  const stepX = width / Math.max(validBars.length, 1);
  const candleWidth =
    validBars.length <= 3
      ? Math.min(28, Math.max(10, stepX * 0.25))
      : Math.max(4, Math.min(12, stepX * 0.62));

  const yForPrice = (price: number) =>
    padTop + ((maxPrice - price) / span) * drawableH;

  const buildOverlayPath = (series: Array<number | null>) => {
    let d = '';
    series.forEach((val, idx) => {
      if (val === null) return;
      const x = idx * stepX + stepX / 2;
      const y = yForPrice(val);
      d += `${d === '' ? 'M' : ' L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    });
    return d;
  };

  const linePath = validBars
    .map((b, i) => {
      const x = i * stepX + stepX / 2;
      const y = yForPrice(b.close);
      return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');
  const firstX = (stepX / 2).toFixed(1);
  const lastX = ((validBars.length - 1) * stepX + stepX / 2).toFixed(1);
  const areaPath = `${linePath} L ${lastX} ${chartAreaH} L ${firstX} ${chartAreaH} Z`;

  const handleSelectIdx = (idx: number) => {
    setSelectedIndex(idx);
    onSelectCandle?.(validBars[idx], idx);
  };

  const chartBody = (
    <VStack className="gap-2">
        {/* OHLC Header + Mode Switch */}
        <HStack className="items-center justify-between gap-2">
          <VStack className="flex-1 gap-0.5">
            <Text
              style={[
                typeScale.caption,
                tabularNumsStyle,
                { color: tokens.textSecondary, fontWeight: '700' },
              ]}
              numberOfLines={1}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              {`${formatDateVi(activeBar.time, '--')}${activeBar.isComplete === false ? ' (Đang chạy)' : ''}`}
            </Text>
            <Text
              style={[
                typeScale.micro,
                tabularNumsStyle,
                { color: tokens.textPrimary, fontWeight: '600' },
              ]}
              numberOfLines={1}
              maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
            >
              {`O ${formatStockPrice(activeBar.open)} · H ${formatStockPrice(activeBar.high)} · L ${formatStockPrice(activeBar.low)} · C ${formatStockPrice(activeBar.close)}`}
            </Text>
          </VStack>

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
                { id: 'candle', label: 'Nến' },
                { id: 'line', label: 'Đường' },
              ] as const
            ).map((opt) => {
              const active = mode === opt.id;
              return (
                <Pressable
                  key={opt.id}
                  onPress={() => setMode(opt.id)}
                  style={[
                    styles.modeBtn,
                    active ? { backgroundColor: tokens.brand } : undefined,
                  ]}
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

        {useWebView && WebViewModule ? (
          <View style={{ width: '100%', height: chartAreaH + volumeH }}>
            <WebViewModule
              originWhitelist={['*']}
              source={{ html: htmlSource }}
              style={{ flex: 1, backgroundColor: tokens.bgSurface }}
              scrollEnabled={false}
              onError={() => setWebViewFailed(true)}
              onMessage={(ev: { nativeEvent?: { data?: string } }) => {
                try {
                  const msg = JSON.parse(ev.nativeEvent?.data ?? '{}');
                  if (msg.type === 'FALLBACK') {
                    setWebViewFailed(true);
                  } else if (
                    msg.type === 'SELECT' &&
                    typeof msg.index === 'number' &&
                    validBars[msg.index]
                  ) {
                    handleSelectIdx(msg.index);
                  }
                } catch {
                  // Ignore malformed webview bridge message
                }
              }}
            />
          </View>
        ) : (
          <View
            onLayout={handleLayout}
            style={[styles.svgContainer, { height: chartAreaH + volumeH }]}
          >
            <Svg width={width} height={chartAreaH + volumeH}>
              <Defs>
                <LinearGradient id="fpCandleArea" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0%" stopColor={tokens.brand} stopOpacity={0.3} />
                  <Stop offset="100%" stopColor={tokens.brand} stopOpacity={0.02} />
                </LinearGradient>
              </Defs>

              {[0.25, 0.5, 0.75].map((ratio) => {
                const y = padTop + drawableH * ratio;
                return (
                  <Line
                    key={ratio}
                    x1={0}
                    y1={y}
                    x2={width}
                    y2={y}
                    stroke={tokens.borderSubtle}
                    strokeWidth={1}
                    strokeDasharray="3,3"
                  />
                );
              })}

              {mode === 'line' ? (
                validBars.length === 1 ? (
                  <>
                    <Line
                      x1={0}
                      y1={yForPrice(validBars[0].close)}
                      x2={width}
                      y2={yForPrice(validBars[0].close)}
                      stroke={tokens.brand}
                      strokeWidth={2}
                      strokeDasharray="4,4"
                    />
                    <Circle
                      cx={stepX / 2}
                      cy={yForPrice(validBars[0].close)}
                      r={5}
                      fill={tokens.brand}
                    />
                  </>
                ) : (
                  <>
                    <Path d={areaPath} fill="url(#fpCandleArea)" />
                    <Path
                      d={linePath}
                      stroke={tokens.brand}
                      strokeWidth={2}
                      fill="none"
                    />
                  </>
                )
              ) : (
                validBars.map((b, i) => {
                  const cx = i * stepX + stepX / 2;
                  const yHigh = yForPrice(b.high);
                  const yLow = yForPrice(b.low);
                  const yOpen = yForPrice(b.open);
                  const yClose = yForPrice(b.close);
                  const isUp = b.close > b.open;
                  const isFlat = b.close === b.open;
                  const color = isFlat
                    ? marketColors.ref
                    : isUp
                      ? marketColors.up
                      : marketColors.down;
                  const bodyTop = Math.min(yOpen, yClose);
                  const bodyH = Math.max(Math.abs(yClose - yOpen), 2);
                  const isIncomplete = b.isComplete === false;

                  return (
                    <React.Fragment key={`${b.time}-${i}`}>
                      <Line
                        x1={cx}
                        y1={yHigh}
                        x2={cx}
                        y2={yLow}
                        stroke={color}
                        strokeWidth={1.3}
                      />
                      <Rect
                        x={cx - candleWidth / 2}
                        y={bodyTop}
                        width={candleWidth}
                        height={bodyH}
                        fill={isIncomplete ? 'transparent' : color}
                        stroke={color}
                        strokeWidth={isIncomplete ? 1.5 : 0}
                        rx={1.5}
                      />
                    </React.Fragment>
                  );
                })
              )}

              {activeIndicators.includes('MA') && validBars.length >= 20 ? (
                <Path
                  d={buildOverlayPath(ma20)}
                  stroke={marketColors.ref}
                  strokeWidth={1.3}
                  fill="none"
                />
              ) : null}

              {activeIndicators.includes('EMA') && validBars.length >= 12 ? (
                <Path
                  d={buildOverlayPath(ema12)}
                  stroke={marketColors.ceil}
                  strokeWidth={1.3}
                  fill="none"
                />
              ) : null}

              {/* Crosshair */}
              <Line
                x1={activeIdx * stepX + stepX / 2}
                y1={0}
                x2={activeIdx * stepX + stepX / 2}
                y2={chartAreaH + volumeH}
                stroke={tokens.textMuted}
                strokeWidth={1}
                strokeDasharray="2,2"
              />

              {/* Volume bars */}
              {validBars.map((b, i) => {
                const cx = i * stepX + stepX / 2;
                const volH = Math.max(2, (b.volume / maxVol) * (volumeH - 6));
                const color =
                  b.close >= b.open ? marketColors.up : marketColors.down;
                return (
                  <Rect
                    key={`vol-${i}`}
                    x={cx - candleWidth / 2}
                    y={chartAreaH + volumeH - volH}
                    width={candleWidth}
                    height={volH}
                    fill={color}
                    opacity={0.45}
                    rx={1}
                  />
                );
              })}
            </Svg>

            <View style={styles.touchLayer}>
              {validBars.map((b, i) => (
                <Pressable
                  key={`tap-${b.time}-${i}`}
                  style={{ width: stepX, height: '100%' }}
                  onPress={() => handleSelectIdx(i)}
                />
              ))}
            </View>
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

        {validBars.length === 1 ? (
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
  svgContainer: {
    position: 'relative',
    width: '100%',
  },
  touchLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
  },
});
