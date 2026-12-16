import React, { useId, useMemo, useState } from 'react';
import { LayoutChangeEvent, Pressable, StyleSheet, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Line,
  LinearGradient,
  Path,
  Stop,
} from 'react-native-svg';

import { HStack } from '../ui/hstack';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import {
  getPriceTonePair,
  resolvePriceTone,
  useMarketColors,
} from '../theme/marketColors';
import { radius, spacing, useSemanticTokens } from '../theme/tokens';
import {
  NUMERIC_FONT_MULTIPLIER,
  TEXT_FONT_MULTIPLIER,
  tabularNumsStyle,
  typeScale,
} from '../theme/typography';
import type { LineAreaPoint, PriceTone } from '../types/uiModels';
import { formatStockPrice } from '../utils/format';

export type { LineAreaPoint };

export interface LineAreaChartProps {
  data: LineAreaPoint[];
  referenceValue?: number | null;
  height?: number;
  toneOverride?: PriceTone;
  formatValue?: (value: number) => string;
  showHeader?: boolean;
  smooth?: boolean;
  onSelectPoint?: (point: LineAreaPoint, index: number) => void;
}

function buildSmoothCubicPath(pts: Array<{ x: number; y: number }>): string {
  if (pts.length === 0) return '';
  if (pts.length === 1) {
    return `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  }
  if (pts.length === 2) {
    const mx = (pts[0].x + pts[1].x) / 2;
    return `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)} C ${mx.toFixed(1)} ${pts[0].y.toFixed(1)}, ${mx.toFixed(1)} ${pts[1].y.toFixed(1)}, ${pts[1].x.toFixed(1)} ${pts[1].y.toFixed(1)}`;
  }

  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  const tension = 6;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const cp1x = p1.x + (p2.x - p0.x) / tension;
    const cp1y = p1.y + (p2.y - p0.y) / tension;
    const cp2x = p2.x - (p3.x - p1.x) / tension;
    const cp2y = p2.y - (p3.y - p1.y) / tension;
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

/**
 * Interactive SVG area chart with gradient fill, dashed reference line,
 * and touch scrubbing across time points.
 */
export function LineAreaChart({
  data,
  referenceValue,
  height = 140,
  toneOverride,
  formatValue,
  showHeader = true,
  smooth = false,
  onSelectPoint,
}: LineAreaChartProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();
  const gradId = useId().replace(/:/g, '_');

  const [width, setWidth] = useState(280);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  const validData = useMemo(
    () => data.filter((d) => typeof d.value === 'number' && Number.isFinite(d.value)),
    [data]
  );

  const handleLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0) setWidth(w);
  };

  if (validData.length === 0) {
    return (
      <View
        style={[
          styles.emptyBox,
          {
            height,
            backgroundColor: tokens.bgElevated,
            borderColor: tokens.borderSubtle,
          },
        ]}
      >
        <Text
          style={[typeScale.caption, { color: tokens.textMuted }]}
          maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
        >
          Chưa có dữ liệu biểu đồ
        </Text>
      </View>
    );
  }

  const last = validData[validData.length - 1];
  const refVal = referenceValue ?? validData[0].value;
  const tone =
    toneOverride ??
    resolvePriceTone(last.value, refVal);
  const strokeColor =
    tone === 'neutral' ? tokens.brand : getPriceTonePair(tone, marketColors).text;

  const activeIdx =
    selectedIdx !== null && selectedIdx < validData.length
      ? selectedIdx
      : validData.length - 1;
  const activePoint = validData[activeIdx];

  const padTop = 10;
  const padBottom = 10;
  const svgHeight = Math.max(60, showHeader ? height - 28 : height);
  const drawableH = Math.max(20, svgHeight - padTop - padBottom);

  const values = validData.map((d) => d.value);
  if (referenceValue !== null && referenceValue !== undefined) {
    values.push(referenceValue);
  }
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const span = Math.max(maxVal - minVal, 1e-6);

  const yFor = (val: number) =>
    maxVal === minVal
      ? svgHeight / 2
      : padTop + ((maxVal - val) / span) * drawableH;

  const stepX =
    validData.length > 1 ? width / (validData.length - 1) : width / 2;

  const pointsXY = validData.map((pt, i) => ({
    x: validData.length === 1 ? width / 2 : i * stepX,
    y: yFor(pt.value),
  }));

  const linePath = smooth
    ? buildSmoothCubicPath(pointsXY)
    : pointsXY
        .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
        .join(' ');

  const areaPath =
    pointsXY.length > 1
      ? `${linePath} L ${pointsXY[pointsXY.length - 1].x.toFixed(1)} ${svgHeight} L ${pointsXY[0].x.toFixed(1)} ${svgHeight} Z`
      : '';

  const refY =
    referenceValue !== null && referenceValue !== undefined
      ? yFor(referenceValue)
      : null;

  const activeXY = pointsXY[activeIdx];

  const handleTouchX = (x: number) => {
    if (validData.length <= 1) {
      setSelectedIdx(0);
      onSelectPoint?.(validData[0], 0);
      return;
    }
    const idx = Math.max(
      0,
      Math.min(validData.length - 1, Math.round(x / stepX))
    );
    setSelectedIdx(idx);
    onSelectPoint?.(validData[idx], idx);
  };

  const formattedActiveVal = formatValue
    ? formatValue(activePoint.value)
    : formatStockPrice(activePoint.value);

  return (
    <VStack className="gap-1.5">
      {showHeader ? (
        <HStack className="items-center justify-between gap-2">
          <Text
            style={[typeScale.micro, { color: tokens.textMuted, fontWeight: '600' }]}
            numberOfLines={1}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            {activePoint.label}
          </Text>
          <Text
            style={[
              typeScale.caption,
              tabularNumsStyle,
              { color: strokeColor, fontWeight: '800' },
            ]}
            numberOfLines={1}
            maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
          >
            {formattedActiveVal}
          </Text>
        </HStack>
      ) : null}

      <View
        onLayout={handleLayout}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderGrant={(e) => handleTouchX(e.nativeEvent.locationX)}
        onResponderMove={(e) => handleTouchX(e.nativeEvent.locationX)}
        style={{ width: '100%', height: svgHeight }}
      >
        <Svg width={width} height={svgHeight}>
          <Defs>
            <LinearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor={strokeColor} stopOpacity={0.28} />
              <Stop offset="100%" stopColor={strokeColor} stopOpacity={0} />
            </LinearGradient>
          </Defs>

          {refY !== null ? (
            <Line
              x1={0}
              y1={refY}
              x2={width}
              y2={refY}
              stroke={tokens.borderStrong}
              strokeWidth={1}
              strokeDasharray="4,4"
            />
          ) : null}

          {areaPath ? <Path d={areaPath} fill={`url(#${gradId})`} /> : null}

          {validData.length === 1 ? (
            <Line
              x1={0}
              y1={pointsXY[0].y}
              x2={width}
              y2={pointsXY[0].y}
              stroke={strokeColor}
              strokeWidth={2}
              strokeDasharray="4,4"
            />
          ) : (
            <Path
              d={linePath}
              fill="none"
              stroke={strokeColor}
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {activeXY ? (
            <>
              <Line
                x1={activeXY.x}
                y1={0}
                x2={activeXY.x}
                y2={svgHeight}
                stroke={tokens.textMuted}
                strokeWidth={1}
                strokeDasharray="2,2"
              />
              <Circle
                cx={activeXY.x}
                cy={activeXY.y}
                r={4.5}
                fill={strokeColor}
                stroke={tokens.bgSurface}
                strokeWidth={1.5}
              />
            </>
          ) : null}
        </Svg>

        {/* Accessible tap segments for Web mouse click fallback */}
        <View style={styles.tapOverlay}>
          {validData.map((pt, i) => (
            <Pressable
              key={`${pt.label}-${i}`}
              style={{ flex: 1, height: '100%' }}
              onPress={() => {
                setSelectedIdx(i);
                onSelectPoint?.(pt, i);
              }}
            />
          ))}
        </View>
      </View>
    </VStack>
  );
}

const styles = StyleSheet.create({
  emptyBox: {
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
  },
  tapOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
  },
});
