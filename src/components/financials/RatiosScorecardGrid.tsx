import { Info } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Card, EmptyState } from '@/components/ui';
import { radius, spacing, typography } from '@/theme/tokens';
import { usePalette } from '@/theme/usePalette';
import type { FinancialRatio, RatioCode, RatiosResponse } from '@/types';
import { formatDateSafe, formatVndPrice } from '@/utils/formatters';

const RATIO_LABELS: Record<RatioCode, string> = {
  eps_ttm: 'EPS (TTM)',
  pe_ttm: 'P/E (TTM)',
  pb: 'P/B',
  roe_ttm: 'ROE (TTM)',
  roa_ttm: 'ROA (TTM)',
  gross_margin_ttm: 'Biên LN gộp',
  net_margin_ttm: 'Biên LN ròng',
  revenue_growth_yoy: 'TT Doanh thu YoY',
  net_income_growth_yoy: 'TT Lợi nhuận YoY',
};

export interface RatiosScorecardGridProps {
  data: RatiosResponse | undefined;
  onInspectRatio: (ratio: FinancialRatio, formulaVersion: string) => void;
}

function formatRatioValue(ratio: FinancialRatio): string {
  if (ratio.value === null) {
    return '--';
  }
  if (ratio.unit === 'VND/share') {
    return `${formatVndPrice(ratio.value)} đ`;
  }
  return `${ratio.value}${ratio.unit}`;
}

/**
 * 2-column Financial Ratios scorecard displaying all 9 ratios cleanly,
 * highlighting null reasons via tap-to-inspect modal.
 */
export function RatiosScorecardGrid({
  data,
  onInspectRatio,
}: RatiosScorecardGridProps) {
  const { palette } = usePalette();

  if (!data || data.ratios.length === 0) {
    return (
      <EmptyState
        title="Chưa có dữ liệu tỷ số tài chính"
        description="Nguồn API hiện tại chưa cung cấp chỉ số P/E, P/B, ROE hoặc hệ thống chưa đủ báo cáo đầu vào."
      />
    );
  }

  return (
    <Card style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={[styles.title, { color: palette.text.secondary }]}>
          CHỈ SỐ TÀI CHÍNH ({data.formula_version.toUpperCase()})
        </Text>
        <Text style={[styles.asOf, { color: palette.text.muted }]}>
          Cập nhật: {formatDateSafe(data.as_of)}
        </Text>
      </View>

      {data.data_status === 'no_data' ? (
        <View
          style={[
            styles.noticeBox,
            {
              backgroundColor: palette.bg.elevated,
              borderColor: palette.border.subtle,
            },
          ]}
        >
          <Text style={[styles.noticeText, { color: palette.text.secondary }]}>
            Thiếu dữ liệu đầu vào — chạm từng thẻ để xem lý do chi tiết (`reason`).
          </Text>
        </View>
      ) : null}

      <View style={styles.grid}>
        {data.ratios.map((ratio) => {
          const isNull = ratio.value === null;
          return (
            <Pressable
              key={ratio.code}
              onPress={() => onInspectRatio(ratio, data.formula_version)}
              style={({ pressed }) => [
                styles.cell,
                {
                  backgroundColor: palette.bg.elevated,
                  borderColor: palette.border.subtle,
                  opacity: pressed ? 0.75 : 1,
                },
              ]}
            >
              <View style={styles.cellTop}>
                <Text
                  style={[styles.cellLabel, { color: palette.text.secondary }]}
                  numberOfLines={1}
                >
                  {RATIO_LABELS[ratio.code] ?? ratio.code}
                </Text>
                <Info
                  size={12}
                  color={isNull ? palette.accent.warning : palette.text.muted}
                />
              </View>

              <Text
                style={[
                  styles.cellValue,
                  typography.tabularNums,
                  {
                    color: isNull
                      ? palette.stock.neutral
                      : palette.text.primary,
                  },
                ]}
              >
                {formatRatioValue(ratio)}
              </Text>

              {isNull && ratio.reason ? (
                <Text
                  style={[styles.reasonText, { color: palette.text.muted }]}
                  numberOfLines={1}
                >
                  {ratio.reason}
                </Text>
              ) : null}
            </Pressable>
          );
        })}
      </View>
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
  },
  title: {
    fontSize: typography.sizes.xs,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  asOf: {
    fontSize: 11,
  },
  noticeBox: {
    padding: spacing.sm + 2,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  noticeText: {
    fontSize: typography.sizes.xs,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  cell: {
    width: '48.5%',
    borderRadius: radius.md,
    borderWidth: 1,
    padding: spacing.md,
    gap: 4,
  },
  cellTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
  },
  cellLabel: {
    flex: 1,
    fontSize: 11,
    fontWeight: '600',
  },
  cellValue: {
    fontSize: typography.sizes.lg,
    fontWeight: '800',
  },
  reasonText: {
    fontSize: 10,
  },
});
