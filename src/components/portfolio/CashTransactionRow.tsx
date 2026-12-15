import {
  ArrowDownLeft,
  ArrowUpRight,
  Banknote,
  Clock,
  Receipt,
  Repeat,
} from 'lucide-react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import { Badge, BadgeText } from '../ui/badge';
import { Box } from '../ui/box';
import { Card } from '../ui/card';
import { HStack } from '../ui/hstack';
import { Pressable } from '../ui/pressable';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { useMarketColors } from '../theme/marketColors';
import { radius, spacing, touchTarget, useSemanticTokens } from '../theme/tokens';
import {
  NUMERIC_FONT_MULTIPLIER,
  TEXT_FONT_MULTIPLIER,
  tabularNumsStyle,
  typeScale,
} from '../theme/typography';
import type {
  CashTransactionItem,
  CashTransactionStatus,
  CashTransactionType,
} from '../types/uiModels';
import { formatDateVi, formatVndAmount } from '../utils/format';

export interface CashTransactionRowProps {
  item: CashTransactionItem;
  onPress?: (item: CashTransactionItem) => void;
}

const STATUS_LABELS: Record<CashTransactionStatus, string> = {
  COMPLETED: 'Hoàn tất',
  PENDING: 'Đang xử lý',
  FAILED: 'Thất bại',
};

function renderTypeIcon(type: CashTransactionType, color: string) {
  switch (type) {
    case 'DEPOSIT':
      return <ArrowDownLeft size={16} color={color} />;
    case 'WITHDRAW':
      return <ArrowUpRight size={16} color={color} />;
    case 'CASH_ADVANCE':
      return <Clock size={16} color={color} />;
    case 'DIVIDEND':
      return <Banknote size={16} color={color} />;
    case 'FEE_TAX':
      return <Receipt size={16} color={color} />;
    case 'TRADE_SETTLEMENT':
    default:
      return <Repeat size={16} color={color} />;
  }
}

/**
 * Memoized cash ledger row presenting deposits, withdrawals, cash advances,
 * dividends, and trade settlement entries.
 */
export const CashTransactionRow = React.memo(function CashTransactionRow({
  item,
  onPress,
}: CashTransactionRowProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();

  const isInflow = item.direction === 'IN';
  const amountColor = isInflow ? marketColors.up : marketColors.down;
  const iconBg = isInflow ? marketColors.upBg : marketColors.downBg;

  const statusColors =
    item.status === 'COMPLETED'
      ? { fg: marketColors.up, bg: marketColors.upBg }
      : item.status === 'PENDING'
        ? { fg: marketColors.ref, bg: marketColors.refBg }
        : { fg: marketColors.down, bg: marketColors.downBg };

  const signedAmountText = `${isInflow ? '+' : '-'}${formatVndAmount(Math.abs(item.amountVnd))}`;

  return (
    <Pressable
      onPress={() => onPress?.(item)}
      style={{ minHeight: touchTarget.minHeight }}
    >
      <Card
        style={[
          styles.card,
          {
            backgroundColor: tokens.bgSurface,
            borderColor: tokens.borderSubtle,
          },
        ]}
      >
        <HStack className="items-center gap-3">
          <Box style={[styles.iconBox, { backgroundColor: iconBg }]}>
            {renderTypeIcon(item.type, amountColor)}
          </Box>

          <VStack className="flex-1 gap-0.5">
            <Text
              style={[
                typeScale.bodySmall,
                { color: tokens.textPrimary, fontWeight: '700' },
              ]}
              numberOfLines={1}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              {item.title}
            </Text>
            <Text
              style={[typeScale.micro, { color: tokens.textSecondary }]}
              numberOfLines={1}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              {item.description}
            </Text>
            <Text
              style={[
                typeScale.micro,
                tabularNumsStyle,
                { color: tokens.textMuted },
              ]}
              numberOfLines={1}
              maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
            >
              {`${formatDateVi(item.timestamp)}${item.subAccountCode ? ` · TK ${item.subAccountCode}` : ''}`}
            </Text>
          </VStack>

          <VStack className="items-end gap-1">
            <Text
              style={[
                typeScale.bodySmall,
                tabularNumsStyle,
                { color: amountColor, fontWeight: '800' },
              ]}
              numberOfLines={1}
              maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
            >
              {signedAmountText}
            </Text>

            <Badge
              style={{
                backgroundColor: statusColors.bg,
                borderRadius: radius.full,
                paddingHorizontal: 7,
                paddingVertical: 1,
              }}
            >
              <BadgeText
                style={[
                  typeScale.micro,
                  { color: statusColors.fg, fontWeight: '700' },
                ]}
                numberOfLines={1}
                maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
              >
                {STATUS_LABELS[item.status]}
              </BadgeText>
            </Badge>
          </VStack>
        </HStack>
      </Card>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    borderWidth: 1,
    paddingHorizontal: spacing.md + 2,
    paddingVertical: spacing.md,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
