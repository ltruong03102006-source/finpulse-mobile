import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { Box } from '../ui/box';
import { HStack } from '../ui/hstack';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { useSemanticTokens } from '../theme/tokens';
import {
  NUMERIC_FONT_MULTIPLIER,
  TEXT_FONT_MULTIPLIER,
  tabularNumsStyle,
  typeScale,
} from '../theme/typography';
import { formatVndAmount } from '../utils/format';

export interface AllocationSlice {
  key: string;
  label: string;
  value: number;
  color: string;
}

export interface AssetAllocationDonutProps {
  slices: AllocationSlice[];
  size?: number;
  strokeWidth?: number;
  centerLabel?: string;
  centerValueText?: string;
  hideValues?: boolean;
}

/**
 * SVG Donut ring chart with center total value and percentage legend list.
 */
export function AssetAllocationDonut({
  slices,
  size = 112,
  strokeWidth = 14,
  centerLabel = 'Tổng tài sản',
  centerValueText,
  hideValues = false,
}: AssetAllocationDonutProps) {
  const tokens = useSemanticTokens();

  const positiveSlices = slices.filter((s) => Number.isFinite(s.value) && s.value > 0);
  const total = positiveSlices.reduce((acc, s) => acc + s.value, 0);

  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const cx = size / 2;
  const cy = size / 2;

  let cumulativeOffset = 0;

  return (
    <HStack className="items-center gap-4">
      <View style={{ width: size, height: size, position: 'relative' }}>
        <Svg width={size} height={size}>
          <Circle
            cx={cx}
            cy={cy}
            r={radius}
            stroke={tokens.bgElevated}
            strokeWidth={strokeWidth}
            fill="none"
          />
          {total > 0
            ? positiveSlices.map((slice) => {
                const ratio = slice.value / total;
                const dashLen = ratio * circumference;
                const offset = -cumulativeOffset;
                cumulativeOffset += dashLen;

                return (
                  <Circle
                    key={slice.key}
                    cx={cx}
                    cy={cy}
                    r={radius}
                    stroke={slice.color}
                    strokeWidth={strokeWidth}
                    strokeDasharray={`${dashLen} ${circumference}`}
                    strokeDashoffset={offset}
                    strokeLinecap="butt"
                    fill="none"
                    rotation={-90}
                    origin={`${cx}, ${cy}`}
                  />
                );
              })
            : null}
        </Svg>

        <View style={[styles.centerOverlay, { width: size, height: size }]}>
          <Text
            style={[
              typeScale.micro,
              { color: tokens.textMuted, fontWeight: '600', textAlign: 'center' },
            ]}
            numberOfLines={1}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            {centerLabel}
          </Text>
          <Text
            style={[
              typeScale.caption,
              tabularNumsStyle,
              { color: tokens.textPrimary, fontWeight: '800', textAlign: 'center' },
            ]}
            numberOfLines={1}
            maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
          >
            {hideValues
              ? '••••••'
              : centerValueText ?? formatVndAmount(total, { compact: true })}
          </Text>
        </View>
      </View>

      <VStack className="flex-1 gap-2">
        {slices.map((slice) => {
          const pct = total > 0 ? ((slice.value / total) * 100).toFixed(1) : '0.0';
          return (
            <HStack key={slice.key} className="items-center justify-between gap-2">
              <HStack className="items-center gap-2 flex-1">
                <Box
                  style={[styles.legendDot, { backgroundColor: slice.color }]}
                />
                <Text
                  style={[
                    typeScale.caption,
                    { color: tokens.textSecondary, fontWeight: '600', flex: 1 },
                  ]}
                  numberOfLines={1}
                  maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                >
                  {slice.label}
                </Text>
              </HStack>
              <Text
                style={[
                  typeScale.caption,
                  tabularNumsStyle,
                  { color: tokens.textPrimary, fontWeight: '700' },
                ]}
                numberOfLines={1}
                maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
              >
                {`${pct}%`}
              </Text>
            </HStack>
          );
        })}
      </VStack>
    </HStack>
  );
}

const styles = StyleSheet.create({
  centerOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
});
