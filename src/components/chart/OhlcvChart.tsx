import React, { useMemo, useState } from 'react';
import {
  LayoutChangeEvent,
  Pressable,
  StyleSheet,
  Text,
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

import { Card, EmptyState } from '@/components/ui';
import { radius, spacing, typography } from '@/theme/tokens';
import { usePalette } from '@/theme/usePalette';
import type { OhlcvBar } from '@/types';
import {
  formatCompactVolume,
  formatDateSafe,
  formatVndPrice,
} from '@/utils/formatters';

export type ChartMode = 'candle' | 'line';

export interface OhlcvChartProps {
  bars: OhlcvBar[];
  initialMode?: ChartMode;
}

const CHART_HEIGHT = 175;
const VOLUME_HEIGHT = 44;
const PADDING_TOP = 10;
const PADDING_BOTTOM = 6;

/**
 * Lightweight SVG OHLCV Candlestick / Area + Volume chart for Expo.
 * Distinguishes incomplete candles (`is_complete === 0`) and handles empty bars safely.
 */
export function OhlcvChart({ bars, initialMode = 'candle' }: OhlcvChartProps) {
  const { palette } = usePalette();
  const [mode, setMode] = useState<ChartMode>(initialMode);
  const [width, setWidth] = useState(320);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const parsedBars = useMemo(() => {
    return bars
      .map((b) => ({
        raw: b,
        open: Number(b.open),
        high: Number(b.high),
        low: Number(b.low),
        close: Number(b.close),
        volume: Number(b.volume),
      }))
      .filter(
        (item) =>
          Number.isFinite(item.open) &&
          Number.isFinite(item.high) &&
          Number.isFinite(item.low) &&
          Number.isFinite(item.close)
      );
  }, [bars]);

  const handleLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0) {
      setWidth(w);
    }
  };

  if (parsedBars.length === 0) {
    return (
      <EmptyState
        title="Chưa có dữ liệu biểu đồ"
        description="Không có nến OHLCV trong khoảng thời gian đã chọn."
      />
    );
  }

  const activeIdx =
    selectedIndex !== null && selectedIndex < parsedBars.length
      ? selectedIndex
      : parsedBars.length - 1;
  const activeBar = parsedBars[activeIdx];

  const minPrice = Math.min(...parsedBars.map((b) => b.low));
  const maxPrice = Math.max(...parsedBars.map((b) => b.high));
  const priceSpan = Math.max(maxPrice - minPrice, 1);
  const maxVol = Math.max(...parsedBars.map((b) => b.volume), 1);

  const drawableHeight = CHART_HEIGHT - PADDING_TOP - PADDING_BOTTOM;
  const stepX = width / Math.max(parsedBars.length, 1);
  const candleWidth =
    parsedBars.length <= 3
      ? Math.min(28, Math.max(10, stepX * 0.25))
      : Math.max(4, Math.min(12, stepX * 0.62));

  const yForPrice = (price: number) =>
    PADDING_TOP + ((maxPrice - price) / priceSpan) * drawableHeight;

  const linePath = parsedBars
    .map((b, i) => {
      const x = i * stepX + stepX / 2;
      const y = yForPrice(b.close);
      return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');

  const firstX = (stepX / 2).toFixed(1);
  const lastX = ((parsedBars.length - 1) * stepX + stepX / 2).toFixed(1);
  const areaPath = `${linePath} L ${lastX} ${CHART_HEIGHT} L ${firstX} ${CHART_HEIGHT} Z`;

  return (
    <Card style={styles.card}>
      {/* Top Bar: Active Bar OHLC + Mode Toggle */}
      <View style={styles.headerRow}>
        <View style={styles.ohlcSummary}>
          <Text
            style={[
              styles.dateText,
              typography.tabularNums,
              { color: palette.text.secondary },
            ]}
          >
            {formatDateSafe(activeBar.raw.session_date, '--')}
            {activeBar.raw.is_complete === 0 ? ' (Đang chạy)' : ''}
          </Text>
          <Text
            style={[
              styles.ohlcLine,
              typography.tabularNums,
              { color: palette.text.primary },
            ]}
            numberOfLines={1}
          >
            O {formatVndPrice(activeBar.raw.open)} · H{' '}
            {formatVndPrice(activeBar.raw.high)} · L{' '}
            {formatVndPrice(activeBar.raw.low)} · C{' '}
            {formatVndPrice(activeBar.raw.close)}
          </Text>
        </View>

        <View
          style={[
            styles.modeSwitch,
            {
              backgroundColor: palette.bg.elevated,
              borderColor: palette.border.subtle,
            },
          ]}
        >
          <Pressable
            onPress={() => setMode('candle')}
            style={[
              styles.modeBtn,
              mode === 'candle' && { backgroundColor: palette.accent.brand },
            ]}
          >
            <Text
              style={[
                styles.modeBtnText,
                {
                  color:
                    mode === 'candle' ? '#FFFFFF' : palette.text.secondary,
                },
              ]}
            >
              Nến
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setMode('line')}
            style={[
              styles.modeBtn,
              mode === 'line' && { backgroundColor: palette.accent.brand },
            ]}
          >
            <Text
              style={[
                styles.modeBtnText,
                {
                  color: mode === 'line' ? '#FFFFFF' : palette.text.secondary,
                },
              ]}
            >
              Đường
            </Text>
          </Pressable>
        </View>
      </View>

      {/* SVG Canvas */}
      <View onLayout={handleLayout} style={styles.svgContainer}>
        <Svg width={width} height={CHART_HEIGHT + VOLUME_HEIGHT}>
          <Defs>
            <LinearGradient id="finpulseArea" x1="0" y1="0" x2="0" y2="1">
              <Stop
                offset="0%"
                stopColor={palette.accent.brand}
                stopOpacity={0.32}
              />
              <Stop
                offset="100%"
                stopColor={palette.accent.brand}
                stopOpacity={0.02}
              />
            </LinearGradient>
          </Defs>

          {/* Horizontal Grid Lines */}
          {[0.25, 0.5, 0.75].map((ratio) => {
            const y = PADDING_TOP + drawableHeight * ratio;
            return (
              <Line
                key={ratio}
                x1={0}
                y1={y}
                x2={width}
                y2={y}
                stroke={palette.border.subtle}
                strokeWidth={1}
                strokeDasharray="3,3"
              />
            );
          })}

          {mode === 'line' ? (
            parsedBars.length === 1 ? (
              <>
                <Line
                  x1={0}
                  y1={yForPrice(parsedBars[0].close)}
                  x2={width}
                  y2={yForPrice(parsedBars[0].close)}
                  stroke={palette.accent.brand}
                  strokeWidth={2}
                  strokeDasharray="4,4"
                />
                <Circle
                  cx={stepX / 2}
                  cy={yForPrice(parsedBars[0].close)}
                  r={5}
                  fill={palette.accent.brand}
                />
              </>
            ) : (
              <>
                <Path d={areaPath} fill="url(#finpulseArea)" />
                <Path
                  d={linePath}
                  stroke={palette.accent.brand}
                  strokeWidth={2}
                  fill="none"
                />
              </>
            )
          ) : (
            parsedBars.map((b, i) => {
              const cx = i * stepX + stepX / 2;
              const yHigh = yForPrice(b.high);
              const yLow = yForPrice(b.low);
              const yOpen = yForPrice(b.open);
              const yClose = yForPrice(b.close);
              const isUp = b.close > b.open;
              const isFlat = b.close === b.open;
              const color = isFlat
                ? palette.stock.ref
                : isUp
                  ? palette.stock.up
                  : palette.stock.down;
              const bodyTop = Math.min(yOpen, yClose);
              const bodyHeight = Math.max(Math.abs(yClose - yOpen), 2);
              const isIncomplete = b.raw.is_complete === 0;

              return (
                <React.Fragment key={b.raw.session_date + i}>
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
                    height={bodyHeight}
                    fill={isIncomplete ? 'transparent' : color}
                    stroke={color}
                    strokeWidth={isIncomplete ? 1.5 : 0}
                    rx={1.5}
                  />
                </React.Fragment>
              );
            })
          )}

          {/* Selected crosshair line */}
          <Line
            x1={activeIdx * stepX + stepX / 2}
            y1={0}
            x2={activeIdx * stepX + stepX / 2}
            y2={CHART_HEIGHT + VOLUME_HEIGHT}
            stroke={palette.text.muted}
            strokeWidth={1}
            strokeDasharray="2,2"
          />

          {/* Volume Bars */}
          {parsedBars.map((b, i) => {
            const cx = i * stepX + stepX / 2;
            const volH = Math.max(2, (b.volume / maxVol) * (VOLUME_HEIGHT - 6));
            const isUp = b.close >= b.open;
            const color = isUp ? palette.stock.up : palette.stock.down;
            return (
              <Rect
                key={`vol-${i}`}
                x={cx - candleWidth / 2}
                y={CHART_HEIGHT + VOLUME_HEIGHT - volH}
                width={candleWidth}
                height={volH}
                fill={color}
                opacity={0.45}
                rx={1}
              />
            );
          })}
        </Svg>

        {/* Transparent tap zones over each bar */}
        <View style={styles.touchLayer}>
          {parsedBars.map((b, i) => (
            <Pressable
              key={`tap-${b.raw.session_date}-${i}`}
              style={{ width: stepX, height: '100%' }}
              onPress={() => setSelectedIndex(i)}
            />
          ))}
        </View>
      </View>

      {/* Footer Min/Max & Volume Info */}
      <View style={styles.footerRow}>
        <Text
          style={[
            styles.footerText,
            typography.tabularNums,
            { color: palette.text.muted },
          ]}
        >
          Thấp nhất: {formatVndPrice(String(minPrice))}
        </Text>
        <Text
          style={[
            styles.footerText,
            typography.tabularNums,
            { color: palette.text.muted },
          ]}
        >
          KL: {formatCompactVolume(activeBar.raw.volume)}
        </Text>
        <Text
          style={[
            styles.footerText,
            typography.tabularNums,
            { color: palette.text.muted },
          ]}
        >
          Cao nhất: {formatVndPrice(String(maxPrice))}
        </Text>
      </View>

      {parsedBars.length === 1 ? (
        <Text style={[styles.singleBarNote, { color: palette.text.muted }]}>
          Đang hiển thị dữ liệu của phiên giao dịch hiện tại (chưa có dữ liệu lịch sử nhiều phiên).
        </Text>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.sm,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  ohlcSummary: {
    flex: 1,
    gap: 2,
  },
  dateText: {
    fontSize: typography.sizes.xs,
    fontWeight: '700',
  },
  ohlcLine: {
    fontSize: 11,
    fontWeight: '600',
  },
  modeSwitch: {
    flexDirection: 'row',
    borderRadius: radius.full,
    borderWidth: 1,
    padding: 2,
  },
  modeBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  modeBtnText: {
    fontSize: 11,
    fontWeight: '700',
  },
  svgContainer: {
    position: 'relative',
    width: '100%',
    height: CHART_HEIGHT + VOLUME_HEIGHT,
  },
  touchLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  footerText: {
    fontSize: 11,
    fontWeight: '600',
  },
  singleBarNote: {
    fontSize: 11,
    fontStyle: 'italic',
    marginTop: 2,
  },
});
