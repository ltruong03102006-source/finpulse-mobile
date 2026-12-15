import React from 'react';
import { ScrollView, StyleSheet } from 'react-native';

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
import { formatCompactVolume, formatDateVi } from '../utils/format';

export interface FuturesContractItem {
  symbol: string;
  expiryDate: string;
  lastPrice: number;
  refPrice: number;
  basis: number;
  openInterest: number;
  volume: number;
}

export interface FuturesContractSelectorProps {
  contracts: FuturesContractItem[];
  selectedSymbol: string;
  onSelect: (symbol: string) => void;
}

/**
 * Horizontal selector for Vietnam index futures contracts (e.g. VN30F1M / VN30F2M)
 * displaying last price, basis vs underlying, open interest, and expiry date.
 */
export function FuturesContractSelector({
  contracts,
  selectedSymbol,
  onSelect,
}: FuturesContractSelectorProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.scroll}
    >
      {contracts.map((c) => {
        const active = c.symbol === selectedSymbol;
        const priceColor =
          c.lastPrice > c.refPrice
            ? marketColors.up
            : c.lastPrice < c.refPrice
              ? marketColors.down
              : marketColors.ref;
        const basisSign = c.basis > 0 ? '+' : '';

        return (
          <Pressable
            key={c.symbol}
            onPress={() => onSelect(c.symbol)}
            style={{ minHeight: touchTarget.minHeight }}
          >
            <Card
              style={[
                styles.card,
                {
                  backgroundColor: active ? tokens.brandSoft : tokens.bgSurface,
                  borderColor: active ? tokens.brand : tokens.borderSubtle,
                },
              ]}
            >
              <VStack className="gap-1">
                <HStack className="items-center justify-between gap-2">
                  <Text
                    style={[
                      typeScale.bodySmall,
                      { color: tokens.textPrimary, fontWeight: '800' },
                    ]}
                    numberOfLines={1}
                    maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                  >
                    {c.symbol}
                  </Text>
                  <Text
                    style={[
                      typeScale.bodySmall,
                      tabularNumsStyle,
                      { color: priceColor, fontWeight: '800' },
                    ]}
                    maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
                  >
                    {c.lastPrice.toFixed(1)}
                  </Text>
                </HStack>

                <HStack className="items-center justify-between gap-2">
                  <Text
                    style={[
                      typeScale.micro,
                      tabularNumsStyle,
                      { color: tokens.textSecondary },
                    ]}
                    maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
                  >
                    {`Basis ${basisSign}${c.basis.toFixed(2)}`}
                  </Text>
                  <Text
                    style={[
                      typeScale.micro,
                      tabularNumsStyle,
                      { color: tokens.textMuted },
                    ]}
                    maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
                  >
                    {`OI ${formatCompactVolume(c.openInterest)}`}
                  </Text>
                </HStack>

                <Text
                  style={[typeScale.micro, { color: tokens.textMuted }]}
                  maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                >
                  {`Đáo hạn: ${formatDateVi(c.expiryDate)}`}
                </Text>
              </VStack>
            </Card>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    gap: spacing.sm,
  },
  card: {
    width: 196,
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.md,
  },
});
