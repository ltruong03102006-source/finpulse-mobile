import { Banknote, Layers } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Badge, Card, ExchangeBadge } from '@/components/ui';
import { spacing, typography } from '@/theme/tokens';
import { usePalette } from '@/theme/usePalette';
import type { CorporateAction } from '@/types';
import {
  formatDateSafe,
  formatVndPrice,
  parseInstrumentSymbol,
} from '@/utils/formatters';

export interface CorporateActionRowProps {
  action: CorporateAction;
  onPressSymbol?: (symbol: string) => void;
}

/**
 * Corporate action timeline card safely rendering nullable record/payable/announced dates.
 */
export function CorporateActionRow({
  action,
  onPressSymbol,
}: CorporateActionRowProps) {
  const { palette } = usePalette();
  const { exchange, ticker } = parseInstrumentSymbol(action.symbol);
  const isCash = action.action_type === 'cash_dividend';

  return (
    <Pressable onPress={() => onPressSymbol?.(action.symbol)}>
      <Card style={styles.card}>
        <View style={styles.topRow}>
          <View style={styles.symbolCluster}>
            <View
              style={[
                styles.iconBox,
                {
                  backgroundColor: isCash
                    ? palette.stock.upBg
                    : palette.accent.brandSoft,
                },
              ]}
            >
              {isCash ? (
                <Banknote size={16} color={palette.stock.up} />
              ) : (
                <Layers size={16} color={palette.accent.brand} />
              )}
            </View>
            <Text style={[styles.ticker, { color: palette.text.primary }]}>
              {ticker}
            </Text>
            <ExchangeBadge exchange={exchange || 'HOSE'} />
          </View>

          <Badge
            label={isCash ? 'Cổ tức tiền mặt' : 'Cổ phiếu thưởng'}
            color={isCash ? palette.stock.up : palette.accent.brand}
            backgroundColor={
              isCash ? palette.stock.upBg : palette.accent.brandSoft
            }
            size="md"
          />
        </View>

        <View style={styles.valueRow}>
          <Text style={[styles.actionId, { color: palette.text.muted }]}>
            {action.action_id}
          </Text>
          {isCash ? (
            <Text
              style={[
                styles.amount,
                typography.tabularNums,
                { color: palette.stock.up },
              ]}
            >
              {formatVndPrice(action.cash_amount)} {action.currency}/cp
            </Text>
          ) : (
            <Text
              style={[
                styles.amount,
                typography.tabularNums,
                { color: palette.accent.brand },
              ]}
            >
              Tỷ lệ {action.split_numerator}:{action.split_denominator}
            </Text>
          )}
        </View>

        <View
          style={[
            styles.datesGrid,
            { borderTopColor: palette.border.subtle },
          ]}
        >
          <View style={styles.dateItem}>
            <Text style={[styles.dateLabel, { color: palette.text.muted }]}>
              GDKHQ
            </Text>
            <Text
              style={[
                styles.dateVal,
                typography.tabularNums,
                { color: palette.text.primary },
              ]}
            >
              {formatDateSafe(action.ex_date)}
            </Text>
          </View>
          <View style={styles.dateItem}>
            <Text style={[styles.dateLabel, { color: palette.text.muted }]}>
              ĐKCC
            </Text>
            <Text
              style={[
                styles.dateVal,
                typography.tabularNums,
                {
                  color: action.record_date
                    ? palette.text.primary
                    : palette.text.muted,
                },
              ]}
            >
              {formatDateSafe(action.record_date)}
            </Text>
          </View>
          <View style={styles.dateItem}>
            <Text style={[styles.dateLabel, { color: palette.text.muted }]}>
              Thanh toán
            </Text>
            <Text
              style={[
                styles.dateVal,
                typography.tabularNums,
                {
                  color: action.payable_date
                    ? palette.text.primary
                    : palette.text.muted,
                },
              ]}
            >
              {formatDateSafe(action.payable_date)}
            </Text>
          </View>
        </View>
      </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.sm,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  symbolCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  iconBox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ticker: {
    fontSize: typography.sizes.md,
    fontWeight: '800',
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  actionId: {
    fontSize: 11,
  },
  amount: {
    fontSize: typography.sizes.md,
    fontWeight: '800',
  },
  datesGrid: {
    flexDirection: 'row',
    paddingTop: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: spacing.sm,
  },
  dateItem: {
    flex: 1,
    gap: 2,
  },
  dateLabel: {
    fontSize: 10,
    fontWeight: '600',
  },
  dateVal: {
    fontSize: 11,
    fontWeight: '700',
  },
});
