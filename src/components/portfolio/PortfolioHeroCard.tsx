import { ChevronDown, Eye, EyeOff } from 'lucide-react-native';
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Box } from '../ui/box';
import { HStack } from '../ui/hstack';
import { Pressable } from '../ui/pressable';
import { Progress, ProgressFilledTrack } from '../ui/progress';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { PercentBadge } from '../atoms/PercentBadge';
import { AssetAllocationDonut } from '../charts/AssetAllocationDonut';
import { LineAreaChart, type LineAreaPoint } from '../charts/LineAreaChart';
import { useMarketColors } from '../theme/marketColors';
import {
  getSoftCardStyle,
  radius,
  spacing,
  touchTarget,
  useSemanticTokens,
} from '../theme/tokens';
import {
  NUMERIC_FONT_MULTIPLIER,
  TEXT_FONT_MULTIPLIER,
  tabularNumsStyle,
  typeScale,
} from '../theme/typography';
import type { NavTimeframeKey, PortfolioSummary } from '../types/uiModels';
import { formatSignedChange, formatVndAmount } from '../utils/format';

export interface PortfolioHeroCardProps {
  summary: PortfolioSummary;
  hideBalance: boolean;
  onTogglePrivacy: () => void;
  chartSlot?: React.ReactNode;
  performancePoints?: LineAreaPoint[];
  performanceSeriesByPeriod?: Partial<Record<NavTimeframeKey, LineAreaPoint[]>>;
  navPeriod?: NavTimeframeKey;
  onChangeNavPeriod?: (period: NavTimeframeKey) => void;
  showChartSlot?: boolean;
  onPressSubAccount?: () => void;
}

const NAV_PERIODS: NavTimeframeKey[] = ['1T', '3T', '6T', '1N'];

/**
 * Portfolio NAV summary hero card with privacy toggle, day/total P&L,
 * stock-vs-cash allocation bar, and optional Phase 2 mini-chart slot.
 */
export function PortfolioHeroCard({
  summary,
  hideBalance,
  onTogglePrivacy,
  chartSlot,
  performancePoints,
  performanceSeriesByPeriod,
  navPeriod: controlledPeriod,
  onChangeNavPeriod,
  showChartSlot = true,
  onPressSubAccount,
}: PortfolioHeroCardProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();
  const [internalPeriod, setInternalPeriod] = useState<NavTimeframeKey>('1T');
  const activePeriod = controlledPeriod ?? internalPeriod;

  const handleSelectPeriod = (p: NavTimeframeKey) => {
    if (controlledPeriod === undefined) {
      setInternalPeriod(p);
    }
    onChangeNavPeriod?.(p);
  };

  const activePoints =
    performanceSeriesByPeriod?.[activePeriod] ?? performancePoints;

  const innerSurfaceBg =
    tokens.mode === 'light' ? tokens.bgElevated : tokens.bgSurface;
  const softCard = getSoftCardStyle(tokens);

  const totalAssets = Math.max(summary.stockValue + summary.cashBalance, 1);
  const stockRatioPct = Math.min(
    100,
    Math.max(0, Math.round((summary.stockValue / totalAssets) * 100))
  );
  const cashRatioPct = 100 - stockRatioPct;

  const maskValue = (formatted: string) => (hideBalance ? '••••••••' : formatted);

  const dayColor =
    summary.dayPnl > 0
      ? marketColors.up
      : summary.dayPnl < 0
        ? marketColors.down
        : marketColors.ref;

  const totalColor =
    summary.totalPnl > 0
      ? marketColors.up
      : summary.totalPnl < 0
        ? marketColors.down
        : marketColors.ref;

  return (
    <Box style={softCard}>
      <VStack className="gap-3">
        <HStack className="items-center justify-between gap-2">
          <VStack className="gap-0.5 flex-1">
            {onPressSubAccount ? (
              <Pressable
                onPress={onPressSubAccount}
                hitSlop={8}
                style={({ pressed }) => [
                  styles.subAccountInlineTrigger,
                  { opacity: pressed ? 0.72 : 1 },
                ]}
                accessibilityRole="button"
                accessibilityLabel={`Đổi tiểu khoản, đang chọn ${summary.subAccountCode}`}
              >
                <Text
                  style={[
                    typeScale.caption,
                    { color: tokens.textMuted, fontWeight: '700', flexShrink: 1 },
                  ]}
                  numberOfLines={1}
                  maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                >
                  {`TỔNG TÀI SẢN RÒNG (NAV) · ${summary.subAccountCode}`}
                </Text>
                <ChevronDown size={14} color={tokens.brand} />
              </Pressable>
            ) : (
              <Text
                style={[
                  typeScale.caption,
                  { color: tokens.textMuted, fontWeight: '700' },
                ]}
                maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
              >
                {`TỔNG TÀI SẢN RÒNG (NAV) · ${summary.subAccountCode}`}
              </Text>
            )}
            <Text
              style={[
                typeScale.display,
                tabularNumsStyle,
                { color: tokens.textPrimary, fontWeight: '800' },
              ]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.82}
              maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
            >
              {maskValue(formatVndAmount(summary.totalNav))}
            </Text>
          </VStack>

          <Pressable
            onPress={onTogglePrivacy}
            style={[
              styles.eyeBtn,
              {
                backgroundColor: innerSurfaceBg,
                borderColor: tokens.borderSubtle,
              },
            ]}
            accessibilityLabel={hideBalance ? 'Hiện số dư' : 'Ẩn số dư'}
          >
            {hideBalance ? (
              <EyeOff size={18} color={tokens.textSecondary} />
            ) : (
              <Eye size={18} color={tokens.textSecondary} />
            )}
          </Pressable>
        </HStack>

        {/* Flat 2-column P&L row separated by 1px vertical hairline */}
        <HStack style={styles.pnlRow}>
          <VStack style={styles.pnlCol}>
            <Text
              style={[typeScale.micro, { color: tokens.textMuted, fontWeight: '600' }]}
              numberOfLines={1}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              Lãi/Lỗ hôm nay
            </Text>
            <Text
              style={[
                typeScale.bodySmall,
                tabularNumsStyle,
                { color: dayColor, fontWeight: '800' },
              ]}
              numberOfLines={1}
              maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
            >
              {maskValue(formatSignedChange(summary.dayPnl))}
            </Text>
            <PercentBadge percent={summary.dayPnlPercent} size="sm" />
          </VStack>

          <View
            style={[
              styles.pnlVerticalDivider,
              { backgroundColor: tokens.borderSubtle },
            ]}
          />

          <VStack style={[styles.pnlCol, styles.pnlColRight]}>
            <Text
              style={[typeScale.micro, { color: tokens.textMuted, fontWeight: '600' }]}
              numberOfLines={1}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              Tổng Lãi/Lỗ tạm tính
            </Text>
            <Text
              style={[
                typeScale.bodySmall,
                tabularNumsStyle,
                { color: totalColor, fontWeight: '800' },
              ]}
              numberOfLines={1}
              maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
            >
              {maskValue(formatSignedChange(summary.totalPnl))}
            </Text>
            <PercentBadge percent={summary.totalPnlPercent} size="sm" />
          </VStack>
        </HStack>

        {/* Stock vs Cash allocation separated by 1px horizontal hairline */}
        <VStack
          style={[
            styles.ratioSection,
            { borderTopColor: tokens.borderSubtle },
          ]}
          className="gap-1.5"
        >
          <HStack className="items-center justify-between">
            <Text
              style={[typeScale.caption, { color: tokens.textSecondary, fontWeight: '600' }]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              {`Cổ phiếu (${stockRatioPct}%)`}
            </Text>
            <Text
              style={[typeScale.caption, { color: tokens.textSecondary, fontWeight: '600' }]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              {`Tiền mặt (${cashRatioPct}%)`}
            </Text>
          </HStack>

          <Progress
            value={stockRatioPct}
            style={{
              height: 8,
              borderRadius: radius.full,
              backgroundColor: innerSurfaceBg,
            }}
          >
            <ProgressFilledTrack
              style={{
                backgroundColor: tokens.brand,
                borderRadius: radius.full,
              }}
            />
          </Progress>

          <HStack className="items-center justify-between">
            <Text
              style={[typeScale.micro, tabularNumsStyle, { color: tokens.textMuted }]}
              numberOfLines={1}
              maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
            >
              {maskValue(formatVndAmount(summary.stockValue, { compact: true }))}
            </Text>
            <Text
              style={[typeScale.micro, tabularNumsStyle, { color: tokens.textMuted }]}
              numberOfLines={1}
              maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
            >
              {maskValue(formatVndAmount(summary.cashBalance, { compact: true }))}
            </Text>
          </HStack>
        </VStack>

        {showChartSlot ? (
          chartSlot ? (
            <Box>{chartSlot}</Box>
          ) : activePoints && activePoints.length > 0 ? (
            <VStack
              style={[
                styles.navChartWrap,
                { borderTopColor: tokens.borderSubtle },
              ]}
              className="gap-2"
            >
              <HStack className="items-center justify-between gap-2">
                <Text
                  style={[
                    typeScale.micro,
                    { color: tokens.textMuted, fontWeight: '700' },
                  ]}
                  maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                >
                  BIẾN ĐỘNG TÀI SẢN
                </Text>

                <HStack
                  style={[
                    styles.periodBar,
                    {
                      backgroundColor: innerSurfaceBg,
                      borderColor: tokens.borderSubtle,
                    },
                  ]}
                >
                  {NAV_PERIODS.map((p) => {
                    const active = activePeriod === p;
                    return (
                      <Pressable
                        key={p}
                        onPress={() => handleSelectPeriod(p)}
                        style={[
                          styles.periodPill,
                          active
                            ? { backgroundColor: tokens.brand }
                            : undefined,
                        ]}
                      >
                        <Text
                          style={[
                            typeScale.micro,
                            tabularNumsStyle,
                            {
                              color: active ? '#FFFFFF' : tokens.textSecondary,
                              fontWeight: active ? '800' : '600',
                            },
                          ]}
                          maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                        >
                          {p}
                        </Text>
                      </Pressable>
                    );
                  })}
                </HStack>
              </HStack>

              <LineAreaChart
                data={activePoints}
                height={126}
                smooth
                formatValue={(v) =>
                  hideBalance ? '••••••••' : formatVndAmount(v, { compact: true })
                }
              />
            </VStack>
          ) : (
            <Box
              style={{
                backgroundColor: innerSurfaceBg,
                borderRadius: radius.lg,
                padding: spacing.md,
              }}
            >
              <AssetAllocationDonut
                size={92}
                strokeWidth={12}
                centerLabel="NAV"
                centerValueText={formatVndAmount(summary.totalNav, {
                  compact: true,
                  withSymbol: false,
                })}
                hideValues={hideBalance}
                slices={[
                  {
                    key: 'stock',
                    label: 'Cổ phiếu',
                    value: summary.stockValue,
                    color: tokens.brand,
                  },
                  {
                    key: 'cash',
                    label: 'Tiền mặt',
                    value: summary.cashBalance,
                    color: marketColors.up,
                  },
                ]}
              />
            </Box>
          )
        ) : null}
      </VStack>
    </Box>
  );
}

const styles = StyleSheet.create({
  subAccountInlineTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
  },
  eyeBtn: {
    minWidth: touchTarget.minWidth,
    minHeight: touchTarget.minHeight,
    borderRadius: radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pnlRow: {
    alignItems: 'center',
  },
  pnlCol: {
    flex: 1,
    gap: 4,
    alignItems: 'flex-start',
  },
  pnlColRight: {
    paddingLeft: spacing.md,
  },
  pnlVerticalDivider: {
    width: 1,
    alignSelf: 'stretch',
    marginVertical: 2,
  },
  ratioSection: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: spacing.md,
  },
  navChartWrap: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: spacing.md,
  },
  periodBar: {
    flexDirection: 'row',
    borderRadius: radius.full,
    borderWidth: 1,
    padding: 2,
    gap: 2,
  },
  periodPill: {
    minWidth: 34,
    minHeight: 26,
    paddingHorizontal: 8,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
