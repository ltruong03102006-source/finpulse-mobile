import React from 'react';
import { StyleSheet } from 'react-native';

import { Badge, BadgeText } from '../ui/badge';
import { Button, ButtonText } from '../ui/button';
import { Card } from '../ui/card';
import { HStack } from '../ui/hstack';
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
import { formatSignedChange, formatVndAmount } from '../utils/format';

export interface DerivativesPositionItem {
  id: string;
  contractSymbol: string;
  side: 'LONG' | 'SHORT';
  contractsQty: number;
  entryPrice: number;
  markPrice: number;
  initialMarginVnd: number;
  unrealizedPnlVnd: number;
}

export interface LongShortPositionCardProps {
  position: DerivativesPositionItem;
  onClosePosition?: (positionId: string) => void;
}

/**
 * Derivatives Long/Short open position summary card with entry/mark price,
 * initial margin, unrealized P&L, and close action.
 */
export function LongShortPositionCard({
  position,
  onClosePosition,
}: LongShortPositionCardProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();

  const isLong = position.side === 'LONG';
  const sideColor = isLong ? marketColors.up : marketColors.down;
  const sideBg = isLong ? marketColors.upBg : marketColors.downBg;
  const pnlColor =
    position.unrealizedPnlVnd > 0
      ? marketColors.up
      : position.unrealizedPnlVnd < 0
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
      <VStack className="gap-2.5">
        <HStack className="items-center justify-between">
          <HStack className="items-center gap-2">
            <Text
              style={[
                typeScale.subtitle,
                { color: tokens.textPrimary, fontWeight: '800' },
              ]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              {position.contractSymbol}
            </Text>

            <Badge
              style={{
                backgroundColor: sideBg,
                borderRadius: radius.sm,
                paddingHorizontal: 8,
                paddingVertical: 2,
              }}
            >
              <BadgeText
                style={[
                  typeScale.micro,
                  { color: sideColor, fontWeight: '800' },
                ]}
                maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
              >
                {`${position.side} · ${position.contractsQty} HĐ`}
              </BadgeText>
            </Badge>
          </HStack>

          <Text
            style={[
              typeScale.bodySmall,
              tabularNumsStyle,
              { color: pnlColor, fontWeight: '800' },
            ]}
            maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
          >
            {formatSignedChange(position.unrealizedPnlVnd)}
          </Text>
        </HStack>

        <HStack className="justify-between gap-2">
          <VStack>
            <Text style={[typeScale.micro, { color: tokens.textMuted }]}>
              Giá vốn
            </Text>
            <Text
              style={[
                typeScale.caption,
                tabularNumsStyle,
                { color: tokens.textPrimary, fontWeight: '700' },
              ]}
              maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
            >
              {position.entryPrice.toFixed(1)}
            </Text>
          </VStack>

          <VStack>
            <Text style={[typeScale.micro, { color: tokens.textMuted }]}>
              Giá thị trường
            </Text>
            <Text
              style={[
                typeScale.caption,
                tabularNumsStyle,
                { color: tokens.textPrimary, fontWeight: '700' },
              ]}
              maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
            >
              {position.markPrice.toFixed(1)}
            </Text>
          </VStack>

          <VStack className="items-end">
            <Text style={[typeScale.micro, { color: tokens.textMuted }]}>
              Ký quỹ ban đầu
            </Text>
            <Text
              style={[
                typeScale.caption,
                tabularNumsStyle,
                { color: tokens.textSecondary, fontWeight: '700' },
              ]}
              maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
            >
              {formatVndAmount(position.initialMarginVnd, { compact: true })}
            </Text>
          </VStack>
        </HStack>

        {onClosePosition ? (
          <Button
            variant="outline"
            onPress={() => onClosePosition(position.id)}
            style={{
              minHeight: touchTarget.minHeight,
              borderColor: marketColors.sellPrimary,
              backgroundColor: marketColors.downBg,
              borderRadius: radius.md,
            }}
          >
            <ButtonText
              style={[
                typeScale.caption,
                { color: marketColors.sellPrimary, fontWeight: '800' },
              ]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              Đóng vị thế theo thị trường
            </ButtonText>
          </Button>
        ) : null}
      </VStack>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.md + 2,
  },
});
