import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Card, EmptyState } from '@/components/ui';
import { radius, spacing, typography } from '@/theme/tokens';
import { usePalette } from '@/theme/usePalette';
import type { FundamentalFact, PeriodType } from '@/types';
import { formatDateSafe, formatFinancialVnd } from '@/utils/formatters';
import { safeBig } from '@/utils/stockMath';

export interface FundamentalsCardProps {
  facts: FundamentalFact[];
  periodType: PeriodType;
  onChangePeriodType: (periodType: PeriodType) => void;
}

interface GroupedPeriod {
  fiscalPeriod: string;
  revenue: FundamentalFact | null;
  netIncome: FundamentalFact | null;
  publishedAt: string | null;
  publishedKnown: boolean;
}

/**
 * Displays normalized revenue & net income attributable grouped by fiscal period.
 */
export function FundamentalsCard({
  facts,
  periodType,
  onChangePeriodType,
}: FundamentalsCardProps) {
  const { palette } = usePalette();

  const grouped = useMemo(() => {
    const map = new Map<string, GroupedPeriod>();
    for (const fact of facts) {
      const existing = map.get(fact.fiscal_period) ?? {
        fiscalPeriod: fact.fiscal_period,
        revenue: null,
        netIncome: null,
        publishedAt: fact.published_at,
        publishedKnown: fact.published_at_known === 1,
      };
      if (fact.metric_code === 'revenue') {
        existing.revenue = fact;
      } else if (fact.metric_code === 'net_income_attributable') {
        existing.netIncome = fact;
      }
      map.set(fact.fiscal_period, existing);
    }
    return Array.from(map.values()).sort((a, b) =>
      b.fiscalPeriod.localeCompare(a.fiscalPeriod)
    );
  }, [facts]);

  const maxRevenue = useMemo(() => {
    let max = 1;
    for (const g of grouped) {
      const val = safeBig(g.revenue?.metric_value)?.toNumber() ?? 0;
      if (val > max) {
        max = val;
      }
    }
    return max;
  }, [grouped]);

  return (
    <Card style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={[styles.title, { color: palette.text.secondary }]}>
          BÁO CÁO TÀI CHÍNH CHUẨN HÓA
        </Text>

        <View
          style={[
            styles.toggleGroup,
            {
              backgroundColor: palette.bg.elevated,
              borderColor: palette.border.subtle,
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
                  active && { backgroundColor: palette.accent.brand },
                ]}
              >
                <Text
                  style={[
                    styles.toggleText,
                    { color: active ? '#FFFFFF' : palette.text.secondary },
                  ]}
                >
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {grouped.length === 0 ? (
        <EmptyState
          title="Chưa có dữ liệu BCTC"
          description={`Không có chỉ tiêu tài chính cho kỳ ${periodType === 'quarter' ? 'Quý' : 'Năm'}.`}
        />
      ) : (
        <View style={styles.list}>
          {grouped.map((item) => {
            const revNum =
              safeBig(item.revenue?.metric_value)?.toNumber() ?? 0;
            const incNum =
              safeBig(item.netIncome?.metric_value)?.toNumber() ?? 0;
            const revPct = Math.max(8, Math.round((revNum / maxRevenue) * 100));
            const incPct =
              revNum > 0
                ? Math.max(4, Math.min(100, Math.round((incNum / revNum) * revPct)))
                : 0;

            return (
              <View
                key={item.fiscalPeriod}
                style={[
                  styles.periodBox,
                  {
                    backgroundColor: palette.bg.elevated,
                    borderColor: palette.border.subtle,
                  },
                ]}
              >
                <View style={styles.periodHeader}>
                  <Text
                    style={[styles.periodName, { color: palette.text.primary }]}
                  >
                    {item.fiscalPeriod}
                  </Text>
                  <Text style={[styles.pubDate, { color: palette.text.muted }]}>
                    Công bố:{' '}
                    {item.publishedKnown
                      ? formatDateSafe(item.publishedAt)
                      : 'Ước tính'}
                  </Text>
                </View>

                <View style={styles.metricRow}>
                  <Text
                    style={[
                      styles.metricLabel,
                      { color: palette.text.secondary },
                    ]}
                  >
                    Doanh thu
                  </Text>
                  <Text
                    style={[
                      styles.metricVal,
                      typography.tabularNums,
                      { color: palette.text.primary },
                    ]}
                  >
                    {formatFinancialVnd(item.revenue?.metric_value)}
                  </Text>
                </View>
                <View
                  style={[
                    styles.barTrack,
                    { backgroundColor: palette.bg.surface },
                  ]}
                >
                  <View
                    style={[
                      styles.barFill,
                      {
                        width: `${revPct}%`,
                        backgroundColor: palette.accent.brand,
                      },
                    ]}
                  />
                </View>

                <View style={styles.metricRow}>
                  <Text
                    style={[
                      styles.metricLabel,
                      { color: palette.text.secondary },
                    ]}
                  >
                    LNST cổ đông Cty mẹ
                  </Text>
                  <Text
                    style={[
                      styles.metricVal,
                      typography.tabularNums,
                      { color: palette.stock.up },
                    ]}
                  >
                    {formatFinancialVnd(item.netIncome?.metric_value)}
                  </Text>
                </View>
                <View
                  style={[
                    styles.barTrack,
                    { backgroundColor: palette.bg.surface },
                  ]}
                >
                  <View
                    style={[
                      styles.barFill,
                      {
                        width: `${incPct}%`,
                        backgroundColor: palette.stock.up,
                      },
                    ]}
                  />
                </View>
              </View>
            );
          })}
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.sm + 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  title: {
    flex: 1,
    fontSize: typography.sizes.xs,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  toggleGroup: {
    flexDirection: 'row',
    borderRadius: radius.full,
    borderWidth: 1,
    padding: 2,
  },
  toggleBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  toggleText: {
    fontSize: 11,
    fontWeight: '700',
  },
  list: {
    gap: spacing.sm,
  },
  periodBox: {
    borderRadius: radius.md,
    borderWidth: 1,
    padding: spacing.md,
    gap: 6,
  },
  periodHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  periodName: {
    fontSize: typography.sizes.md,
    fontWeight: '800',
  },
  pubDate: {
    fontSize: 11,
  },
  metricRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  metricLabel: {
    fontSize: typography.sizes.xs,
  },
  metricVal: {
    fontSize: typography.sizes.sm,
    fontWeight: '700',
  },
  barTrack: {
    height: 6,
    borderRadius: radius.full,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: radius.full,
  },
});
