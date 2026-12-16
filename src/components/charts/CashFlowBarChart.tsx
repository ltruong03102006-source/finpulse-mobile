import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Line } from 'react-native-svg';

import { Box } from '../ui/box';
import { HStack } from '../ui/hstack';
import { Pressable } from '../ui/pressable';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { useMarketColors } from '../theme/marketColors';
import {
  getSoftCardStyle,
  radius,
  spacing,
  useSemanticTokens,
} from '../theme/tokens';
import {
  NUMERIC_FONT_MULTIPLIER,
  TEXT_FONT_MULTIPLIER,
  tabularNumsStyle,
  typeScale,
} from '../theme/typography';
import type { MonthlyCashFlowItem } from '../types/uiModels';
import { formatVndAmount } from '../utils/format';

export type { MonthlyCashFlowItem };

export interface CashFlowBarChartProps {
  data: MonthlyCashFlowItem[];
  title?: string;
  hideValues?: boolean;
  height?: number;
}

/**
 * 6-month grouped bar chart comparing Deposits vs Withdrawals with
 * flat 3-column summary metrics (Tổng nạp, Tổng rút, Nạp ròng).
 */
export function CashFlowBarChart({
  data,
  title = 'Dòng tiền Nạp / Rút',
  hideValues = false,
  height = 118,
}: CashFlowBarChartProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  const visible = useMemo(() => data.slice(-6), [data]);

  const { totalDeposit, totalWithdraw, netFlow, maxVal } = useMemo(() => {
    let dep = 0;
    let wth = 0;
    let maxV = 1;
    for (const item of visible) {
      const d = Math.max(0, Number(item.deposit) || 0);
      const w = Math.max(0, Number(item.withdraw) || 0);
      dep += d;
      wth += w;
      if (d > maxV) maxV = d;
      if (w > maxV) maxV = w;
    }
    return {
      totalDeposit: dep,
      totalWithdraw: wth,
      netFlow: dep - wth,
      maxVal: maxV,
    };
  }, [visible]);

  if (visible.length === 0) {
    return null;
  }

  const safeSelectedIdx =
    selectedIdx !== null && selectedIdx < visible.length ? selectedIdx : null;
  const selectedItem =
    safeSelectedIdx !== null ? visible[safeSelectedIdx] : null;

  const maskCompact = (val: number, signed = false) => {
    if (hideValues) return '••••••';
    const prefix = signed && val > 0 ? '+' : '';
    return `${prefix}${formatVndAmount(val, { compact: true })}`;
  };

  const netColor =
    netFlow > 0
      ? marketColors.up
      : netFlow < 0
        ? marketColors.down
        : tokens.textPrimary;

  const innerChipBg =
    tokens.mode === 'light' ? tokens.bgElevated : tokens.bgSurface;

  return (
    <Box style={getSoftCardStyle(tokens)}>
      <VStack className="gap-3">
        {/* Title + Compact Legend right below */}
        <VStack className="gap-1.5">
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

          <HStack className="items-center gap-4">
            <HStack className="items-center gap-1.5">
              <Box style={[styles.legendDot, { backgroundColor: tokens.brand }]} />
              <Text
                style={[typeScale.micro, { color: tokens.textMuted, fontWeight: '600' }]}
                maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
              >
                Tiền nạp
              </Text>
            </HStack>

            <HStack className="items-center gap-1.5">
              <Box style={[styles.legendDot, { backgroundColor: tokens.warning }]} />
              <Text
                style={[typeScale.micro, { color: tokens.textMuted, fontWeight: '600' }]}
                maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
              >
                Tiền rút
              </Text>
            </HStack>
          </HStack>
        </VStack>

        {/* 3 Flat Summary Metrics on 1 Row */}
        <HStack
          style={[
            styles.summaryRow,
            {
              borderTopColor: tokens.borderSubtle,
              borderBottomColor: tokens.borderSubtle,
            },
          ]}
        >
          {[
            {
              key: 'deposit',
              label: 'Tổng nạp',
              value: maskCompact(totalDeposit),
              color: tokens.brand,
            },
            {
              key: 'withdraw',
              label: 'Tổng rút',
              value: maskCompact(totalWithdraw),
              color: tokens.warning,
            },
            {
              key: 'net',
              label: 'Nạp ròng',
              value: maskCompact(netFlow, true),
              color: netColor,
            },
          ].map((metric, idx) => (
            <React.Fragment key={metric.key}>
              {idx > 0 ? (
                <View
                  style={[
                    styles.summaryDivider,
                    { backgroundColor: tokens.borderSubtle },
                  ]}
                />
              ) : null}
              <VStack style={styles.summaryCol}>
                <Text
                  style={[
                    typeScale.micro,
                    { color: tokens.textMuted, fontWeight: '600' },
                  ]}
                  numberOfLines={1}
                  maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                >
                  {metric.label}
                </Text>
                <Text
                  style={[
                    typeScale.bodySmall,
                    tabularNumsStyle,
                    { color: metric.color, fontWeight: '800' },
                  ]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.82}
                  maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
                >
                  {metric.value}
                </Text>
              </VStack>
            </React.Fragment>
          ))}
        </HStack>

        {/* Optional Selected Month Breakdown */}
        {selectedItem ? (
          <HStack
            style={[
              styles.tooltipPill,
              {
                backgroundColor: innerChipBg,
                borderColor: tokens.borderSubtle,
              },
            ]}
          >
            <Text
              style={[
                typeScale.micro,
                { color: tokens.textSecondary, fontWeight: '700' },
              ]}
            >
              {selectedItem.month}
            </Text>
            <HStack className="items-center gap-3">
              <Text
                style={[
                  typeScale.micro,
                  tabularNumsStyle,
                  { color: tokens.brand, fontWeight: '700' },
                ]}
                numberOfLines={1}
              >
                {`Nạp: ${maskCompact(selectedItem.deposit)}`}
              </Text>
              <Text
                style={[
                  typeScale.micro,
                  tabularNumsStyle,
                  { color: tokens.warning, fontWeight: '700' },
                ]}
                numberOfLines={1}
              >
                {`Rút: ${maskCompact(selectedItem.withdraw)}`}
              </Text>
            </HStack>
          </HStack>
        ) : null}

        {/* Grouped Bars */}
        <View style={{ position: 'relative' }}>
          {/* Guide lines */}
          <View
            pointerEvents="none"
            style={[styles.guideContainer, { height }]}
          >
            {[0, 0.5, 1].map((ratio) => (
              <Svg
                key={ratio}
                width="100%"
                height={1}
                style={{ position: 'absolute', top: ratio * (height - 1) }}
              >
                <Line
                  x1="0"
                  y1="0.5"
                  x2="100%"
                  y2="0.5"
                  stroke={tokens.borderSubtle}
                  strokeWidth={1}
                  strokeDasharray={ratio < 1 ? '3,3' : undefined}
                />
              </Svg>
            ))}
          </View>

          <HStack className="items-end">
            {visible.map((item, idx) => {
              const depH =
                item.deposit > 0
                  ? Math.max(6, Math.round((item.deposit / maxVal) * (height - 8)))
                  : 2;
              const wthH =
                item.withdraw > 0
                  ? Math.max(6, Math.round((item.withdraw / maxVal) * (height - 8)))
                  : 2;
              const isSelected = safeSelectedIdx === idx;
              const colOpacity =
                safeSelectedIdx === null || isSelected ? 1 : 0.42;

              return (
                <Pressable
                  key={`${item.month}-${idx}`}
                  onPress={() =>
                    setSelectedIdx((cur) => (cur === idx ? null : idx))
                  }
                  style={styles.monthCol}
                  accessibilityRole="button"
                  accessibilityLabel={`${item.month}: Nạp ${maskCompact(item.deposit)}, Rút ${maskCompact(item.withdraw)}`}
                >
                  <View style={[styles.barsPairWrap, { height, opacity: colOpacity }]}>
                    <View
                      style={[
                        styles.slimBar,
                        {
                          height: depH,
                          backgroundColor: tokens.brand,
                        },
                      ]}
                    />
                    <View
                      style={[
                        styles.slimBar,
                        {
                          height: wthH,
                          backgroundColor: tokens.warning,
                        },
                      ]}
                    />
                  </View>

                  <Text
                    style={[
                      typeScale.micro,
                      tabularNumsStyle,
                      {
                        color: isSelected
                          ? tokens.textPrimary
                          : tokens.textMuted,
                        fontWeight: isSelected ? '800' : '600',
                        marginTop: 6,
                      },
                    ]}
                    numberOfLines={1}
                    maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                  >
                    {item.month}
                  </Text>
                </Pressable>
              );
            })}
          </HStack>
        </View>
      </VStack>
    </Box>
  );
}

const styles = StyleSheet.create({
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingVertical: spacing.sm,
  },
  summaryCol: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 4,
  },
  summaryDivider: {
    width: 1,
    height: 24,
  },
  tooltipPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 1,
  },
  guideContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  monthCol: {
    flex: 1,
    alignItems: 'center',
  },
  barsPairWrap: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 4,
  },
  slimBar: {
    width: 10,
    borderTopLeftRadius: 5,
    borderTopRightRadius: 5,
  },
});
