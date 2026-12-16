import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { Box } from '../ui/box';
import { HStack } from '../ui/hstack';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { getSoftCardStyle, useSemanticTokens } from '../theme/tokens';
import {
  NUMERIC_FONT_MULTIPLIER,
  TEXT_FONT_MULTIPLIER,
  tabularNumsStyle,
  typeScale,
} from '../theme/typography';
import type { AllocationSlice } from '../types/uiModels';
import { formatVndAmount } from '../utils/format';

export type { AllocationSlice };

export interface AssetAllocationDonutProps {
  slices: AllocationSlice[];
  size?: number;
  strokeWidth?: number;
  centerLabel?: string;
  centerValueText?: string;
  hideValues?: boolean;
  title?: string;
  variant?: 'plain' | 'card';
}

/**
 * SVG Donut ring chart with center total value, 2px slice gaps, and percentage legend list.
 */
export function AssetAllocationDonut({
  slices,
  size,
  strokeWidth = 14,
  centerLabel = 'Tổng tài sản',
  centerValueText,
  hideValues = false,
  title = 'Cơ cấu danh mục',
  variant = 'plain',
}: AssetAllocationDonutProps) {
  const tokens = useSemanticTokens();
  const isCard = variant === 'card';
  const resolvedSize = size ?? (isCard ? 124 : 112);

  const positiveSlices = slices.filter((s) => Number.isFinite(s.value) && s.value > 0);
  const total = positiveSlices.reduce((acc, s) => acc + s.value, 0);

  const radius = (resolvedSize - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const cx = resolvedSize / 2;
  const cy = resolvedSize / 2;
  const gapPx = positiveSlices.length > 1 ? 2.5 : 0;

  let cumulativeOffset = 0;

  const content = (
    <HStack className="items-center gap-4">
      <View style={{ width: resolvedSize, height: resolvedSize, position: 'relative' }}>
        <Svg width={resolvedSize} height={resolvedSize}>
          <Circle
            cx={cx}
            cy={cy}
            r={radius}
            stroke={
              tokens.mode === 'light' ? tokens.bgElevated : tokens.bgSurface
            }
            strokeWidth={strokeWidth}
            fill="none"
          />
          {total > 0
            ? positiveSlices.map((slice) => {
                const ratio = slice.value / total;
                const rawLen = ratio * circumference;
                const dashLen = Math.max(2, rawLen - gapPx);
                const offset = -(cumulativeOffset + gapPx / 2);
                cumulativeOffset += rawLen;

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

        <View
          style={[
            styles.centerOverlay,
            {
              width: resolvedSize,
              height: resolvedSize,
              paddingHorizontal: strokeWidth + 4,
            },
          ]}
        >
          <Text
            style={[
              typeScale.micro,
              { color: tokens.textMuted, fontWeight: '600', textAlign: 'center' },
            ]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.85}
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
            adjustsFontSizeToFit
            minimumFontScale={0.8}
            maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
          >
            {hideValues
              ? '••••••'
              : centerValueText ??
                formatVndAmount(total, { compact: true, withSymbol: false })}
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

  if (!isCard) {
    return content;
  }

  return (
    <Box style={getSoftCardStyle(tokens)}>
      <VStack className="gap-3">
        <Text
          style={[
            typeScale.caption,
            {
              color: tokens.textSecondary,
              fontWeight: '700',
              letterSpacing: 0.4,
            },
          ]}
          maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
        >
          {title.toUpperCase()}
        </Text>
        {content}
      </VStack>
    </Box>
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
