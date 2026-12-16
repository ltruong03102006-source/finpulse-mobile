import { Banknote, Layers } from 'lucide-react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import { Badge, BadgeText } from '../ui/badge';
import { Box } from '../ui/box';
import { Card } from '../ui/card';
import { Divider } from '../ui/divider';
import { HStack } from '../ui/hstack';
import { Pressable } from '../ui/pressable';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { ExchangeTag } from '../atoms/SignalTag';
import { useMarketColors } from '../theme/marketColors';
import { radius, spacing, touchTarget, useSemanticTokens } from '../theme/tokens';
import {
  NUMERIC_FONT_MULTIPLIER,
  TEXT_FONT_MULTIPLIER,
  tabularNumsStyle,
  typeScale,
} from '../theme/typography';
import type { CorporateActionCardData } from '../types/uiModels';
import {
  formatDateVi,
  formatStockPrice,
  parseQualifiedSymbol,
} from '../utils/format';

export interface CorporateActionCardProps {
  item: CorporateActionCardData;
  variant?: 'card' | 'flat';
  onPressSymbol?: (symbol: string) => void;
}

/**
 * Corporate action timeline card safely displaying cash/stock dividends and nullable dates.
 */
export function CorporateActionCard({
  item,
  variant = 'card',
  onPressSymbol,
}: CorporateActionCardProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();

  const { exchange, ticker } = parseQualifiedSymbol(item.symbol);
  const isCash = item.actionType === 'cash_dividend';
  const hasCash = Number(item.cashAmount ?? 0) > 0;
  const hasSplit = Number(item.splitNumerator ?? 0) > 0;

  const badgeLabel = isCash
    ? 'Cổ tức tiền mặt'
    : hasSplit
      ? 'Cổ phiếu thưởng'
      : 'Sự kiện doanh nghiệp';

  const inner = (
    <VStack className="gap-2.5">
          <HStack className="items-center justify-between gap-2">
            <HStack className="items-center gap-2">
              <Box
                style={[
                  styles.iconBox,
                  {
                    backgroundColor: isCash
                      ? marketColors.upBg
                      : tokens.brandSoft,
                  },
                ]}
              >
                {isCash ? (
                  <Banknote size={16} color={marketColors.up} />
                ) : (
                  <Layers size={16} color={tokens.brand} />
                )}
              </Box>
              <Text
                style={[
                  typeScale.subtitle,
                  { color: tokens.textPrimary, fontWeight: '800' },
                ]}
                maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
              >
                {ticker}
              </Text>
              <ExchangeTag exchange={exchange || 'HOSE'} />
            </HStack>

            <Badge
              style={{
                backgroundColor: isCash ? marketColors.upBg : tokens.brandSoft,
                borderRadius: radius.full,
              }}
            >
              <BadgeText
                style={[
                  typeScale.micro,
                  {
                    color: isCash ? marketColors.up : tokens.brand,
                    fontWeight: '700',
                    textTransform: 'none',
                  },
                ]}
              >
                {badgeLabel}
              </BadgeText>
            </Badge>
          </HStack>

          <HStack className="items-center justify-between gap-2">
            <Text
              style={[
                typeScale.caption,
                { color: tokens.textSecondary, fontWeight: '600', flex: 1 },
              ]}
              numberOfLines={2}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              {item.actionId}
            </Text>

            {isCash && hasCash ? (
              <Text
                style={[
                  typeScale.subtitle,
                  tabularNumsStyle,
                  { color: marketColors.up, fontWeight: '800' },
                ]}
                numberOfLines={1}
                maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
              >
                {`${formatStockPrice(item.cashAmount)} ${item.currency ?? 'VND'}/cp`}
              </Text>
            ) : hasSplit ? (
              <Text
                style={[
                  typeScale.subtitle,
                  tabularNumsStyle,
                  { color: tokens.brand, fontWeight: '800' },
                ]}
                numberOfLines={1}
                maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
              >
                {`Tỷ lệ ${item.splitNumerator}:${item.splitDenominator}`}
              </Text>
            ) : null}
          </HStack>

          <Divider style={{ backgroundColor: tokens.borderSubtle }} />

          <HStack className="gap-2">
            <VStack className="flex-1 gap-0.5">
              <Text style={[typeScale.micro, { color: tokens.textMuted }]}>
                GDKHQ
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
                {formatDateVi(item.exDate)}
              </Text>
            </VStack>

            <VStack className="flex-1 gap-0.5">
              <Text style={[typeScale.micro, { color: tokens.textMuted }]}>
                ĐKCC
              </Text>
              <Text
                style={[
                  typeScale.caption,
                  tabularNumsStyle,
                  {
                    color: item.recordDate
                      ? tokens.textPrimary
                      : tokens.textMuted,
                    fontWeight: '700',
                  },
                ]}
                numberOfLines={1}
                maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
              >
                {formatDateVi(item.recordDate)}
              </Text>
            </VStack>

            <VStack className="flex-1 gap-0.5">
              <Text style={[typeScale.micro, { color: tokens.textMuted }]}>
                Thanh toán
              </Text>
              <Text
                style={[
                  typeScale.caption,
                  tabularNumsStyle,
                  {
                    color: item.payableDate
                      ? tokens.textPrimary
                      : tokens.textMuted,
                    fontWeight: '700',
                  },
                ]}
                numberOfLines={1}
                maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
              >
                {formatDateVi(item.payableDate)}
              </Text>
            </VStack>
          </HStack>
    </VStack>
  );

  return (
    <Pressable
      onPress={() => onPressSymbol?.(item.symbol)}
      style={{ minHeight: touchTarget.minHeight }}
    >
      {variant === 'flat' ? (
        <VStack style={styles.flatWrap}>{inner}</VStack>
      ) : (
        <Card
          style={[
            styles.card,
            {
              backgroundColor: tokens.bgSurface,
              borderColor: tokens.borderSubtle,
            },
          ]}
        >
          {inner}
        </Card>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: radius.xl,
    padding: spacing.lg,
  },
  flatWrap: {
    paddingVertical: spacing.md,
  },
  iconBox: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
