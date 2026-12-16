import React, { useId, useMemo } from 'react';
import { View } from 'react-native';
import Svg, { Defs, Line, LinearGradient, Path, Stop } from 'react-native-svg';

import {
  getPriceTonePair,
  resolvePriceTone,
  useMarketColors,
} from '../theme/marketColors';
import { useSemanticTokens } from '../theme/tokens';
import type { PriceTone } from '../types/uiModels';

export interface SparklineMiniChartProps {
  points: number[];
  refPrice?: number | null;
  ceilPrice?: number | null;
  floorPrice?: number | null;
  toneOverride?: PriceTone;
  width?: number;
  height?: number;
  strokeWidth?: number;
  showAreaGradient?: boolean;
}

/**
 * Lightweight memoized SVG sparkline for ticker & watchlist rows.
 * Automatically resolves VN market color tone and handles sparse data safely.
 */
export const SparklineMiniChart = React.memo(function SparklineMiniChart({
  points,
  refPrice,
  ceilPrice,
  floorPrice,
  toneOverride,
  width = 68,
  height = 28,
  strokeWidth = 1.6,
  showAreaGradient = false,
}: SparklineMiniChartProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();
  const rawId = useId();
  const gradientId = `spark-area-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  const validPoints = useMemo(
    () => points.filter((p) => typeof p === 'number' && Number.isFinite(p)),
    [points]
  );

  const last = validPoints[validPoints.length - 1];
  const baseline = refPrice ?? validPoints[0] ?? null;
  const tone =
    toneOverride ?? resolvePriceTone(last, baseline, ceilPrice, floorPrice);
  const { text: strokeColor } = getPriceTonePair(tone, marketColors);

  const padY = 3;
  const usableHeight = Math.max(4, height - padY * 2);

  if (validPoints.length === 0) {
    return (
      <View style={{ width, height, justifyContent: 'center' }}>
        <Svg width={width} height={height}>
          <Line
            x1={2}
            y1={height / 2}
            x2={width - 2}
            y2={height / 2}
            stroke={tokens.borderStrong}
            strokeWidth={1.2}
            strokeDasharray="3,3"
          />
        </Svg>
      </View>
    );
  }

  if (validPoints.length === 1) {
    return (
      <View style={{ width, height, justifyContent: 'center' }}>
        <Svg width={width} height={height}>
          <Line
            x1={2}
            y1={height / 2}
            x2={width - 2}
            y2={height / 2}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
          />
        </Svg>
      </View>
    );
  }

  const allValues =
    baseline !== null && Number.isFinite(baseline)
      ? [...validPoints, baseline]
      : validPoints;
  const minVal = Math.min(...allValues);
  const maxVal = Math.max(...allValues);
  const span = maxVal - minVal;

  const yFor = (v: number) => {
    if (span <= 0) return height / 2;
    return padY + ((maxVal - v) / span) * usableHeight;
  };

  const stepX = (width - 4) / Math.max(validPoints.length - 1, 1);
  const coords = validPoints.map((val, idx) => ({
    x: 2 + idx * stepX,
    y: yFor(val),
  }));
  const pathD = coords
    .map(
      (pt, idx) =>
        `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`
    )
    .join(' ');
  const firstPt = coords[0];
  const lastPt = coords[coords.length - 1];
  const areaD = `${pathD} L ${lastPt.x.toFixed(1)} ${height.toFixed(1)} L ${firstPt.x.toFixed(1)} ${height.toFixed(1)} Z`;

  const refY =
    baseline !== null && Number.isFinite(baseline) ? yFor(baseline) : null;

  return (
    <View style={{ width, height }}>
      <Svg width={width} height={height}>
        {showAreaGradient ? (
          <Defs>
            <LinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor={strokeColor} stopOpacity={0.28} />
              <Stop offset="100%" stopColor={strokeColor} stopOpacity={0} />
            </LinearGradient>
          </Defs>
        ) : null}
        {refY !== null ? (
          <Line
            x1={0}
            y1={refY}
            x2={width}
            y2={refY}
            stroke={tokens.borderStrong}
            strokeWidth={0.8}
            strokeDasharray="2,2"
          />
        ) : null}
        {showAreaGradient ? (
          <Path d={areaD} fill={`url(#${gradientId})`} />
        ) : null}
        <Path
          d={pathD}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </View>
  );
});
