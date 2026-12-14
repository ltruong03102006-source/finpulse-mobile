import React from 'react';
import { StyleSheet, View } from 'react-native';

import { Badge } from '@/components/ui';
import { spacing } from '@/theme/tokens';
import { usePalette } from '@/theme/usePalette';
import type { FinancialRatio } from '@/types';
import { safeBig } from '@/utils/stockMath';

export interface FundamentalScoreBadgesProps {
  ratios: FinancialRatio[];
}

interface DerivedBadge {
  key: string;
  label: string;
  tone: 'up' | 'down' | 'brand' | 'muted';
}

/**
 * Derives concise neutral Fundamental Score Badges directly from real ratio values.
 * Never fabricates scores or target prices when ratio data is null.
 */
export function FundamentalScoreBadges({
  ratios,
}: FundamentalScoreBadgesProps) {
  const { palette } = usePalette();

  const findVal = (code: FinancialRatio['code']) =>
    safeBig(ratios.find((r) => r.code === code)?.value);

  const roe = findVal('roe_ttm');
  const netMargin = findVal('net_margin_ttm');
  const revGrowth = findVal('revenue_growth_yoy');
  const pe = findVal('pe_ttm');

  const badges: DerivedBadge[] = [];

  if (roe && roe.gte(15)) {
    badges.push({
      key: 'roe',
      label: `Sinh lời tốt · ROE ${roe.toFixed(1)}%`,
      tone: 'up',
    });
  }
  if (netMargin && netMargin.gte(10)) {
    badges.push({
      key: 'margin',
      label: `Biên ròng cao · ${netMargin.toFixed(1)}%`,
      tone: 'up',
    });
  }
  if (revGrowth) {
    if (revGrowth.gt(0)) {
      badges.push({
        key: 'growth',
        label: `Tăng trưởng DT +${revGrowth.toFixed(1)}%`,
        tone: 'brand',
      });
    } else if (revGrowth.lt(0)) {
      badges.push({
        key: 'growth_neg',
        label: `DT giảm ${revGrowth.toFixed(1)}%`,
        tone: 'down',
      });
    }
  }
  if (pe && pe.gt(0) && pe.lte(18)) {
    badges.push({
      key: 'pe',
      label: `Định giá P/E ${pe.toFixed(2)}x`,
      tone: 'brand',
    });
  }

  if (badges.length === 0) {
    const anyAvailable = ratios.some((r) => r.value !== null);
    badges.push({
      key: 'empty',
      label: anyAvailable ? 'Trung tính' : 'Thiếu dữ liệu tỷ số',
      tone: 'muted',
    });
  }

  return (
    <View style={styles.row}>
      {badges.map((item) => {
        const colors =
          item.tone === 'up'
            ? { fg: palette.stock.up, bg: palette.stock.upBg }
            : item.tone === 'down'
              ? { fg: palette.stock.down, bg: palette.stock.downBg }
              : item.tone === 'brand'
                ? { fg: palette.accent.brand, bg: palette.accent.brandSoft }
                : { fg: palette.text.muted, bg: palette.bg.elevated };

        return (
          <Badge
            key={item.key}
            label={item.label}
            color={colors.fg}
            backgroundColor={colors.bg}
            size="md"
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs + 2,
  },
});
