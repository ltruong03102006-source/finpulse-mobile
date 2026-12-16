import React from 'react';
import { StyleSheet } from 'react-native';

import { Card } from '../ui/card';
import { Divider } from '../ui/divider';
import { HStack } from '../ui/hstack';
import { Pressable } from '../ui/pressable';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { PercentBadge } from '../atoms/PercentBadge';
import { ExchangeTag } from '../atoms/SignalTag';
import { SymbolAvatar } from '../atoms/SymbolAvatar';
import { useMarketColors } from '../theme/marketColors';
import { radius, spacing, touchTarget, useSemanticTokens } from '../theme/tokens';
import {
  NUMERIC_FONT_MULTIPLIER,
  TEXT_FONT_MULTIPLIER,
  tabularNumsStyle,
  typeScale,
} from '../theme/typography';
import type { PositionCardData } from '../types/uiModels';
import {
  extractShortTicker,
  formatCompactVolume,
  formatSignedChange,
  formatStockPrice,
} from '../utils/format';

export interface PositionRowCardProps {
  position: PositionCardData;
  variant?: 'card' | 'flat';
  onPress?: (symbol: string) => void;
}

/**
 * Memoized portfolio holding card showing quantity breakdown (Total / Available / T+1 / T+2),
 * average cost vs market price, and unrealized P&L.
 */
export const PositionRowCard = React.memo(function PositionRowCard({
  position,
  variant = 'card',
  onPress,
}: PositionRowCardProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();
  const isFlat = variant === 'flat';

  const pnlColor =
    position.pnlAmount > 0
      ? marketColors.up
      : position.pnlAmount < 0
        ? marketColors.down
        : marketColors.ref;

  const innerContent = (
    <VStack className="gap-2.5">
          <HStack className="items-center justify-between gap-2">
            <HStack className="items-center gap-2.5 flex-1">
              <SymbolAvatar
                symbol={position.symbol}
                exchange={position.exchange}
                size={38}
              />
              <VStack className="flex-1 gap-0.5">
                <HStack className="items-center gap-1.5">
                  <Text
                    style={[
                      typeScale.subtitle,
                      { color: tokens.textPrimary, fontWeight: '800' },
                    ]}
                    numberOfLines={1}
                    maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                  >
                    {extractShortTicker(position.symbol)}
                  </Text>
                  {position.exchange ? (
                    <ExchangeTag exchange={position.exchange} />
                  ) : null}
                </HStack>
                {position.companyName ? (
                  <Text
                    style={[typeScale.caption, { color: tokens.textSecondary }]}
                    numberOfLines={1}
                    maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                  >
                    {position.companyName}
                  </Text>
                ) : null}
              </VStack>
            </HStack>

            <VStack className="items-end gap-1">
              <Text
                style={[
                  typeScale.bodySmall,
                  tabularNumsStyle,
                  { color: pnlColor, fontWeight: '800' },
                ]}
                numberOfLines={1}
                maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
              >
                {formatSignedChange(position.pnlAmount)}
              </Text>
              <PercentBadge percent={position.pnlPercent} size="sm" />
            </VStack>
          </HStack>

          <Divider style={{ backgroundColor: tokens.borderSubtle }} />

          <HStack className="justify-between gap-2">
            <VStack className="flex-1 gap-0.5">
              <Text
                style={[typeScale.micro, { color: tokens.textMuted }]}
                maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
              >
                Tổng / Khả dụng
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
                {`${formatCompactVolume(position.totalQty)} / ${formatCompactVolume(position.availableQty)}`}
              </Text>
            </VStack>

            <VStack className="flex-1 gap-0.5">
              <Text
                style={[typeScale.micro, { color: tokens.textMuted }]}
                maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
              >
                Chờ về (T+1 / T+2)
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
                {`${formatCompactVolume(position.pendingT1Qty)} / ${formatCompactVolume(position.pendingT2Qty)}`}
              </Text>
            </VStack>

            <VStack className="items-end gap-0.5">
              <Text
                style={[typeScale.micro, { color: tokens.textMuted }]}
                maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
              >
                Giá vốn / Thị trường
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
                {`${formatStockPrice(position.avgCost)} / ${formatStockPrice(position.marketPrice)}`}
              </Text>
            </VStack>
          </HStack>
    </VStack>
  );

  if (isFlat) {
    return (
      <Pressable
        onPress={() => onPress?.(position.symbol)}
        style={({ pressed }) => [
          styles.flatRow,
          {
            backgroundColor: pressed ? tokens.bgElevated : tokens.bgSurface,
            borderBottomColor: tokens.borderSubtle,
          },
        ]}
      >
        {innerContent}
      </Pressable>
    );
  }

  return (
    <Pressable
      onPress={() => onPress?.(position.symbol)}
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
        {innerContent}
      </Card>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: spacing.md,
  },
  flatRow: {
    minHeight: touchTarget.minHeight,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
