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
import type { MonthlyPnlItem } from '../types/uiModels';
import { formatVndAmount } from '../utils/format';

export type { MonthlyPnlItem };

export interface MonthlyPnlChartProps {
  data: MonthlyPnlItem[];
  title?: string;
  hideValues?: boolean;
  height?: number;
}

/**
 * 6-month diverging bar chart comparing monthly realized/unrealized P&L
 * around a dashed zero baseline, with interactive per-month tooltip.
 */
export function MonthlyPnlChart({
  data,
  title = 'Hiệu quả Lãi/Lỗ theo tháng',
  hideValues = false,
  height = 132,
}: MonthlyPnlChartProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  const visible = useMemo(() => data.slice(-6), [data]);

  const netTotal = useMemo(
    () =>
      visible.reduce(
        (sum, item) => sum + (Number.isFinite(item.pnl) ? item.pnl : 0),
        0
      ),
    [visible]
  );

  const maxAbs = useMemo(() => {
    let m = 1;
    for (const item of visible) {
      const a = Math.abs(Number(item.pnl) || 0);
      if (a > m) m = a;
    }
    return m;
  }, [visible]);

  if (visible.length === 0) {
    return null;
  }

  const safeSelectedIdx =
    selectedIdx !== null && selectedIdx < visible.length ? selectedIdx : null;
  const selectedItem =
    safeSelectedIdx !== null ? visible[safeSelectedIdx] : null;

  const halfH = Math.max(44, Math.floor(height / 2));
  const maxBarH = halfH - 6;
  const netToneColor =
    netTotal > 0
      ? marketColors.up
      : netTotal < 0
        ? marketColors.down
        : marketColors.ref;

  const innerChipBg =
    tokens.mode === 'light' ? tokens.bgElevated : tokens.bgSurface;

  const formatSignedCompact = (val: number) => {
    if (hideValues) return '••••••';
    const prefix = val > 0 ? '+' : '';
    return `${prefix}${formatVndAmount(val, { compact: true })}`;
  };

  const formatSignedExact = (val: number) => {
    if (hideValues) return '••••••••';
    const prefix = val > 0 ? '+' : '';
    return `${prefix}${formatVndAmount(val)}`;
  };

  return (
    <Box style={getSoftCardStyle(tokens)}>
      <VStack className="gap-3">
        {/* Title + Net Total */}
        <HStack className="items-center justify-between gap-2">
          <Text
            style={[
              typeScale.caption,
              {
                color: tokens.textSecondary,
                fontWeight: '700',
                letterSpacing: 0.4,
                flex: 1,
              },
            ]}
            numberOfLines={1}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            {title.toUpperCase()}
          </Text>

          <Text
            style={[
              typeScale.bodySmall,
              tabularNumsStyle,
              { color: netToneColor, fontWeight: '800' },
            ]}
            numberOfLines={1}
            maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
          >
            {formatSignedCompact(netTotal)}
          </Text>
        </HStack>

        {/* Interactive Tooltip Pill when bar selected */}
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
                typeScale.caption,
                { color: tokens.textSecondary, fontWeight: '700' },
              ]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              {`Tháng ${selectedItem.month.replace(/^T/i, '')}`}
            </Text>
            <Text
              style={[
                typeScale.caption,
                tabularNumsStyle,
                {
                  color:
                    selectedItem.pnl >= 0
                      ? marketColors.up
                      : marketColors.down,
                  fontWeight: '800',
                },
              ]}
              numberOfLines={1}
              maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
            >
              {formatSignedExact(selectedItem.pnl)}
            </Text>
          </HStack>
        ) : null}

        {/* Diverging Bar Plot */}
        <View style={{ position: 'relative' }}>
          {/* Dashed Zero Baseline across middle */}
          <View
            pointerEvents="none"
            style={[styles.zeroBaseline, { top: halfH }]}
          >
            <Svg width="100%" height={1}>
              <Line
                x1="0"
                y1="0.5"
                x2="100%"
                y2="0.5"
                stroke={tokens.borderStrong}
                strokeWidth={1}
                strokeDasharray="4,3"
              />
            </Svg>
          </View>

          <HStack className="items-stretch">
            {visible.map((item, idx) => {
              const val = Number(item.pnl) || 0;
              const isPositive = val >= 0;
              const barH =
                val === 0
                  ? 2
                  : Math.max(8, Math.round((Math.abs(val) / maxAbs) * maxBarH));
              const isSelected = safeSelectedIdx === idx;
              const barOpacity =
                safeSelectedIdx === null || isSelected ? 1 : 0.42;

              return (
                <Pressable
                  key={`${item.month}-${idx}`}
                  onPress={() =>
                    setSelectedIdx((cur) => (cur === idx ? null : idx))
                  }
                  style={styles.barCol}
                  accessibilityRole="button"
                  accessibilityLabel={`${item.month}: ${formatSignedExact(val)}`}
                >
                  {/* Positive half */}
                  <View style={[styles.halfSlot, { height: halfH, justifyContent: 'flex-end' }]}>
                    {isPositive ? (
                      <View
                        style={[
                          styles.barBase,
                          styles.barUp,
                          {
                            height: barH,
                            backgroundColor: marketColors.up,
                            opacity: barOpacity,
                          },
                        ]}
                      />
                    ) : null}
                  </View>

                  {/* Negative half */}
                  <View style={[styles.halfSlot, { height: halfH, justifyContent: 'flex-start' }]}>
                    {!isPositive ? (
                      <View
                        style={[
                          styles.barBase,
                          styles.barDown,
                          {
                            height: barH,
                            backgroundColor: marketColors.down,
                            opacity: barOpacity,
                          },
                        ]}
                      />
                    ) : null}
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
  tooltipPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
  },
  zeroBaseline: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    zIndex: 1,
  },
  barCol: {
    flex: 1,
    alignItems: 'center',
  },
  halfSlot: {
    width: '100%',
    alignItems: 'center',
  },
  barBase: {
    width: 22,
  },
  barUp: {
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
  },
  barDown: {
    borderBottomLeftRadius: 6,
    borderBottomRightRadius: 6,
  },
});
