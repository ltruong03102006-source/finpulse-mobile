import React, { useMemo } from 'react';
import { StyleSheet } from 'react-native';

import { Badge, BadgeText } from '../ui/badge';
import { Box } from '../ui/box';
import { Card } from '../ui/card';
import { HStack } from '../ui/hstack';
import { Pressable } from '../ui/pressable';
import { Progress, ProgressFilledTrack } from '../ui/progress';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { StateEmptyError } from '../shell/StateEmptyError';
import { useMarketColors } from '../theme/marketColors';
import { radius, spacing, touchTarget, useSemanticTokens } from '../theme/tokens';
import {
  NUMERIC_FONT_MULTIPLIER,
  TEXT_FONT_MULTIPLIER,
  tabularNumsStyle,
  typeScale,
} from '../theme/typography';
import type {
  FundamentalPeriodData,
  ScoreHighlightChip,
} from '../types/uiModels';
import { formatDateVi, formatVndAmount } from '../utils/format';

export type { ScoreHighlightChip };

export interface FundamentalScoreBadgesProps {
  badges: ScoreHighlightChip[];
}

/**
 * Concise financial health highlight badges driven strictly by presentational props.
 */
export function FundamentalScoreBadges({ badges }: FundamentalScoreBadgesProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();

  return (
    <HStack className="flex-wrap gap-1.5">
      {badges.map((item) => {
        const colors =
          item.tone === 'up'
            ? { fg: marketColors.up, bg: marketColors.upBg }
            : item.tone === 'down'
              ? { fg: marketColors.down, bg: marketColors.downBg }
              : item.tone === 'brand'
                ? { fg: tokens.brand, bg: tokens.brandSoft }
                : { fg: tokens.textMuted, bg: tokens.bgElevated };

        return (
          <Badge
            key={item.key}
            style={{
              backgroundColor: colors.bg,
              borderRadius: radius.full,
              paddingHorizontal: 10,
              paddingVertical: 4,
            }}
          >
            <BadgeText
              style={[
                typeScale.micro,
                { color: colors.fg, fontWeight: '700', textTransform: 'none' },
              ]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              {item.label}
            </BadgeText>
          </Badge>
        );
      })}
    </HStack>
  );
}

export interface FundamentalsSummaryCardProps {
  periods: FundamentalPeriodData[];
  periodType: 'quarter' | 'annual';
  onChangePeriodType: (periodType: 'quarter' | 'annual') => void;
  isLoading?: boolean;
  error?: string | null;
  variant?: 'card' | 'flat';
  onRetry?: () => void;
}

/**
 * Financial statements card comparing revenue and net income across fiscal periods.
 */
export function FundamentalsSummaryCard({
  periods,
  periodType,
  onChangePeriodType,
  isLoading = false,
  error = null,
  variant = 'card',
  onRetry,
}: FundamentalsSummaryCardProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();
  const isFlat = variant === 'flat';

  const maxRevenue = useMemo(() => {
    let max = 1;
    for (const p of periods) {
      const val = Number(p.revenue ?? 0);
      if (Number.isFinite(val) && val > max) {
        max = val;
      }
    }
    return max;
  }, [periods]);

  const body = (
    <VStack className="gap-3">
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
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            BÁO CÁO TÀI CHÍNH CHUẨN HÓA
          </Text>

          <HStack
            style={[
              styles.toggleGroup,
              {
                backgroundColor: tokens.bgElevated,
                borderColor: tokens.borderSubtle,
              },
            ]}
          >
            {(
              [
                { id: 'quarter', label: 'Quý' },
                { id: 'annual', label: 'Năm' },
              ] as const
            ).map((opt) => {
              const active = periodType === opt.id;
              return (
                <Pressable
                  key={opt.id}
                  onPress={() => onChangePeriodType(opt.id)}
                  style={[
                    styles.toggleBtn,
                    active ? { backgroundColor: tokens.brand } : undefined,
                  ]}
                >
                  <Text
                    style={[
                      typeScale.caption,
                      {
                        color: active ? '#FFFFFF' : tokens.textSecondary,
                        fontWeight: '700',
                      },
                    ]}
                    maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                  >
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </HStack>
        </HStack>

        {isLoading ? (
          <StateEmptyError mode="loading" skeletonVariant="card" skeletonCount={1} />
        ) : error ? (
          <StateEmptyError
            mode="error"
            title="Không thể tải BCTC"
            description={error}
            onAction={onRetry}
          />
        ) : periods.length === 0 ? (
          <StateEmptyError
            mode="empty"
            title="Chưa có dữ liệu BCTC"
            description={`Không có chỉ tiêu tài chính cho kỳ ${periodType === 'quarter' ? 'Quý' : 'Năm'}.`}
          />
        ) : (
          <VStack className={isFlat ? 'gap-0' : 'gap-2.5'}>
            {periods.map((item, idx) => {
              const revNum = Number(item.revenue ?? 0);
              const incNum = Number(item.netIncome ?? 0);
              const revPct = Math.max(
                8,
                Math.round(((Number.isFinite(revNum) ? revNum : 0) / maxRevenue) * 100)
              );
              const incPct =
                revNum > 0 && Number.isFinite(incNum)
                  ? Math.max(4, Math.min(100, Math.round((incNum / revNum) * revPct)))
                  : 0;

              return (
                <Box
                  key={item.fiscalPeriod}
                  style={[
                    isFlat ? styles.flatPeriodRow : styles.periodBox,
                    isFlat
                      ? {
                          borderBottomWidth:
                            idx < periods.length - 1
                              ? StyleSheet.hairlineWidth
                              : 0,
                          borderBottomColor: tokens.borderSubtle,
                        }
                      : {
                          backgroundColor: tokens.bgElevated,
                          borderColor: tokens.borderSubtle,
                        },
                  ]}
                >
                  <HStack className="items-center justify-between mb-1">
                    <Text
                      style={[
                        typeScale.bodySmall,
                        { color: tokens.textPrimary, fontWeight: '800' },
                      ]}
                      maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                    >
                      {item.fiscalPeriod}
                    </Text>
                    <Text
                      style={[typeScale.micro, { color: tokens.textMuted }]}
                      maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                    >
                      {`Công bố: ${item.publishedKnown ? formatDateVi(item.publishedAt) : 'Ước tính'}`}
                    </Text>
                  </HStack>

                  <HStack className="items-center justify-between">
                    <Text
                      style={[typeScale.caption, { color: tokens.textSecondary }]}
                    >
                      Doanh thu
                    </Text>
                    <Text
                      style={[
                        typeScale.caption,
                        tabularNumsStyle,
                        { color: tokens.textPrimary, fontWeight: '700' },
                      ]}
                      numberOfLines={1}
                      maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
                    >
                      {formatVndAmount(item.revenue, { compact: true })}
                    </Text>
                  </HStack>
                  <Progress
                    value={revPct}
                    style={{
                      height: 6,
                      borderRadius: radius.full,
                      backgroundColor: isFlat
                        ? tokens.bgElevated
                        : tokens.bgSurface,
                    }}
                  >
                    <ProgressFilledTrack
                      style={{
                        backgroundColor: tokens.brand,
                        borderRadius: radius.full,
                      }}
                    />
                  </Progress>

                  <HStack className="items-center justify-between mt-1">
                    <Text
                      style={[typeScale.caption, { color: tokens.textSecondary }]}
                    >
                      LNST cổ đông Cty mẹ
                    </Text>
                    <Text
                      style={[
                        typeScale.caption,
                        tabularNumsStyle,
                        { color: marketColors.up, fontWeight: '700' },
                      ]}
                      numberOfLines={1}
                      maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
                    >
                      {formatVndAmount(item.netIncome, { compact: true })}
                    </Text>
                  </HStack>
                  <Progress
                    value={incPct}
                    style={{
                      height: 6,
                      borderRadius: radius.full,
                      backgroundColor: isFlat
                        ? tokens.bgElevated
                        : tokens.bgSurface,
                    }}
                  >
                    <ProgressFilledTrack
                      style={{
                        backgroundColor: marketColors.up,
                        borderRadius: radius.full,
                      }}
                    />
                  </Progress>
                </Box>
              );
            })}
          </VStack>
        )}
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
    borderWidth: 1,
    borderRadius: radius.xl,
    padding: spacing.lg,
  },
  toggleGroup: {
    flexDirection: 'row',
    borderRadius: radius.full,
    borderWidth: 1,
    padding: 2,
  },
  toggleBtn: {
    minHeight: touchTarget.minHeight - 10,
    paddingHorizontal: 12,
    borderRadius: radius.full,
    justifyContent: 'center',
    alignItems: 'center',
  },
  periodBox: {
    borderRadius: radius.md,
    borderWidth: 1,
    padding: spacing.md,
    gap: 6,
  },
  flatPeriodRow: {
    paddingVertical: spacing.sm + 2,
    gap: 6,
  },
});
