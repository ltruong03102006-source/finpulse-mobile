import React, { useState } from 'react';
import { LayoutChangeEvent, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Line, Rect } from 'react-native-svg';

import { Box } from '../ui/box';
import { Card } from '../ui/card';
import { HStack } from '../ui/hstack';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { useMarketColors } from '../theme/marketColors';
import { radius, spacing, useSemanticTokens } from '../theme/tokens';
import {
  NUMERIC_FONT_MULTIPLIER,
  TEXT_FONT_MULTIPLIER,
  tabularNumsStyle,
  typeScale,
} from '../theme/typography';
import type { FinancialBarDatum } from '../types/uiModels';
import { formatVndAmount } from '../utils/format';

export type { FinancialBarDatum };

export interface FinancialBarChartProps {
  data: FinancialBarDatum[];
  title?: string;
  height?: number;
  variant?: 'card' | 'flat';
}

/**
 * Grouped SVG bar chart comparing Revenue & Net Income across fiscal periods.
 */
export function FinancialBarChart({
  data,
  title = 'Doanh thu & Lợi nhuận sau thuế',
  height = 170,
  variant = 'card',
}: FinancialBarChartProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();

  const [width, setWidth] = useState(300);
  const [selectedIdx, setSelectedIdx] = useState<number>(
    Math.max(0, data.length - 1)
  );

  const handleLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0) setWidth(w);
  };

  if (data.length === 0) {
    return null;
  }

  const safeIdx = Math.min(selectedIdx, data.length - 1);
  const active = data[safeIdx];

  const maxVal = Math.max(
    1,
    ...data.flatMap((d) => [Math.max(0, d.revenue), Math.max(0, d.netIncome)])
  );

  const chartH = Math.max(96, height - 48);
  const padTop = 10;
  const padBottom = 4;
  const usableH = chartH - padTop - padBottom;
  const groupW = width / data.length;
  const barW = Math.max(8, Math.min(18, groupW * 0.28));

  const isFlat = variant === 'flat';

  const body = (
    <VStack className="gap-2.5">
        <HStack className="items-center justify-between gap-2 flex-wrap">
          <Text
            style={[
              typeScale.caption,
              { color: tokens.textSecondary, fontWeight: '700' },
            ]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            {title}
          </Text>

          <HStack className="items-center gap-3">
            <HStack className="items-center gap-1">
              <Box
                style={[styles.dot, { backgroundColor: tokens.brand }]}
              />
              <Text
                style={[typeScale.micro, { color: tokens.textMuted }]}
                maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
              >
                Doanh thu
              </Text>
            </HStack>
            <HStack className="items-center gap-1">
              <Box
                style={[styles.dot, { backgroundColor: marketColors.up }]}
              />
              <Text
                style={[typeScale.micro, { color: tokens.textMuted }]}
                maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
              >
                LNST
              </Text>
            </HStack>
          </HStack>
        </HStack>

        {/* Active period summary */}
        <Box
          style={[
            isFlat ? styles.flatDetailBar : styles.detailBar,
            isFlat
              ? { borderBottomColor: tokens.borderSubtle }
              : {
                  backgroundColor: tokens.bgElevated,
                  borderColor: tokens.borderSubtle,
                },
          ]}
        >
          <Text
            style={[
              typeScale.caption,
              { color: tokens.textPrimary, fontWeight: '800' },
            ]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            {active.period}
          </Text>
          <HStack className="items-center gap-3">
            <Text
              style={[
                typeScale.micro,
                tabularNumsStyle,
                { color: tokens.brand, fontWeight: '700' },
              ]}
              numberOfLines={1}
              maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
            >
              {`DT: ${formatVndAmount(active.revenue, { compact: true })}`}
            </Text>
            <Text
              style={[
                typeScale.micro,
                tabularNumsStyle,
                { color: marketColors.up, fontWeight: '700' },
              ]}
              numberOfLines={1}
              maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
            >
              {`LN: ${formatVndAmount(active.netIncome, { compact: true })}`}
            </Text>
          </HStack>
        </Box>

        <View onLayout={handleLayout} style={{ width: '100%' }}>
          <Svg width={width} height={chartH}>
            {[0.25, 0.5, 0.75, 1].map((r) => {
              const y = padTop + usableH * r;
              return (
                <Line
                  key={r}
                  x1={0}
                  y1={y}
                  x2={width}
                  y2={y}
                  stroke={tokens.borderSubtle}
                  strokeWidth={1}
                  strokeDasharray={r < 1 ? '3,3' : undefined}
                />
              );
            })}

            {data.map((d, i) => {
              const centerX = i * groupW + groupW / 2;
              const revH = Math.max(3, (Math.max(0, d.revenue) / maxVal) * usableH);
              const incH = Math.max(
                3,
                (Math.max(0, d.netIncome) / maxVal) * usableH
              );
              const isSelected = i === safeIdx;

              return (
                <React.Fragment key={d.period}>
                  {isSelected ? (
                    <Rect
                      x={i * groupW + 4}
                      y={0}
                      width={Math.max(0, groupW - 8)}
                      height={chartH}
                      rx={6}
                      fill={tokens.brandSoft}
                    />
                  ) : null}
                  <Rect
                    x={centerX - barW - 2}
                    y={chartH - padBottom - revH}
                    width={barW}
                    height={revH}
                    rx={3}
                    fill={tokens.brand}
                  />
                  <Rect
                    x={centerX + 2}
                    y={chartH - padBottom - incH}
                    width={barW}
                    height={incH}
                    rx={3}
                    fill={marketColors.up}
                  />
                </React.Fragment>
              );
            })}
          </Svg>

          {/* Period labels + tap triggers */}
          <HStack className="items-center mt-1">
            {data.map((d, i) => {
              const isSelected = i === safeIdx;
              return (
                <Pressable
                  key={`lbl-${d.period}`}
                  onPress={() => setSelectedIdx(i)}
                  style={{ flex: 1, alignItems: 'center', paddingVertical: 4 }}
                >
                  <Text
                    style={[
                      typeScale.micro,
                      {
                        color: isSelected ? tokens.brand : tokens.textMuted,
                        fontWeight: isSelected ? '800' : '600',
                      },
                    ]}
                    numberOfLines={1}
                    maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                  >
                    {d.period}
                  </Text>
                </Pressable>
              );
            })}
          </HStack>
        </View>
    </VStack>
  );

  if (isFlat) {
    return body;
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
      {body}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.md + 2,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  detailBar: {
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  flatDetailBar: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingBottom: spacing.xs + 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
});
