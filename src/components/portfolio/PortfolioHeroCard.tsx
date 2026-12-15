import { Eye, EyeOff } from 'lucide-react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import { Box } from '../ui/box';
import { Card } from '../ui/card';
import { HStack } from '../ui/hstack';
import { Pressable } from '../ui/pressable';
import { Progress, ProgressFilledTrack } from '../ui/progress';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { PercentBadge } from '../atoms/PercentBadge';
import { AssetAllocationDonut } from '../charts/AssetAllocationDonut';
import { LineAreaChart, type LineAreaPoint } from '../charts/LineAreaChart';
import { useMarketColors } from '../theme/marketColors';
import { radius, spacing, touchTarget, useSemanticTokens } from '../theme/tokens';
import {
  NUMERIC_FONT_MULTIPLIER,
  TEXT_FONT_MULTIPLIER,
  tabularNumsStyle,
  typeScale,
} from '../theme/typography';
import type { PortfolioSummary } from '../types/uiModels';
import { formatSignedChange, formatVndAmount } from '../utils/format';

export interface PortfolioHeroCardProps {
  summary: PortfolioSummary;
  hideBalance: boolean;
  onTogglePrivacy: () => void;
  chartSlot?: React.ReactNode;
  performancePoints?: LineAreaPoint[];
  showChartSlot?: boolean;
}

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
  showChartSlot = true,
}: PortfolioHeroCardProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();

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
    <Card
      style={[
        styles.card,
        {
          backgroundColor: tokens.bgSurface,
          borderColor: tokens.borderSubtle,
        },
      ]}
    >
      <VStack className="gap-3">
        <HStack className="items-center justify-between gap-2">
          <VStack className="gap-0.5 flex-1">
            <Text
              style={[
                typeScale.caption,
                { color: tokens.textMuted, fontWeight: '700' },
              ]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              {`TỔNG TÀI SẢN RÒNG (NAV) · ${summary.subAccountCode}`}
            </Text>
            <Text
              style={[
                typeScale.display,
                tabularNumsStyle,
                { color: tokens.textPrimary, fontWeight: '800' },
              ]}
              numberOfLines={1}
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
                backgroundColor: tokens.bgElevated,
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

        <HStack className="gap-2.5">
          <Box
            style={[
              styles.pnlBox,
              {
                backgroundColor: tokens.bgElevated,
                borderColor: tokens.borderSubtle,
              },
            ]}
          >
            <Text
              style={[typeScale.micro, { color: tokens.textMuted, fontWeight: '600' }]}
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
          </Box>

          <Box
            style={[
              styles.pnlBox,
              {
                backgroundColor: tokens.bgElevated,
                borderColor: tokens.borderSubtle,
              },
            ]}
          >
            <Text
              style={[typeScale.micro, { color: tokens.textMuted, fontWeight: '600' }]}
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
          </Box>
        </HStack>

        <VStack className="gap-1.5">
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
              backgroundColor: tokens.bgElevated,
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
          ) : performancePoints && performancePoints.length > 0 ? (
            <LineAreaChart
              data={performancePoints}
              height={120}
              formatValue={(v) =>
                hideBalance ? '••••••••' : formatVndAmount(v, { compact: true })
              }
            />
          ) : (
            <Box
              style={{
                backgroundColor: tokens.bgElevated,
                borderRadius: radius.lg,
                padding: spacing.md,
              }}
            >
              <AssetAllocationDonut
                size={92}
                strokeWidth={12}
                centerLabel="NAV"
                centerValueText={formatVndAmount(summary.totalNav, { compact: true })}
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
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: radius.xl,
    padding: spacing.lg,
  },
  eyeBtn: {
    minWidth: touchTarget.minWidth,
    minHeight: touchTarget.minHeight,
    borderRadius: radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pnlBox: {
    flex: 1,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: 4,
    alignItems: 'flex-start',
  },
});
