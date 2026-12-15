import React from 'react';
import { ScrollView, StyleSheet } from 'react-native';

import { Card } from '../ui/card';
import { HStack } from '../ui/hstack';
import { Pressable } from '../ui/pressable';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { SparklineMiniChart } from '../charts/SparklineMiniChart';
import { PriceFlashCell } from '../motion/PriceFlashCell';
import {
  getPriceTonePair,
  resolvePriceTone,
  useMarketColors,
} from '../theme/marketColors';
import { radius, spacing, touchTarget, useSemanticTokens } from '../theme/tokens';
import {
  NUMERIC_FONT_MULTIPLIER,
  TEXT_FONT_MULTIPLIER,
  tabularNumsStyle,
  typeScale,
} from '../theme/typography';
import {
  formatSignedChange,
  formatSignedPercent,
  formatVndAmount,
} from '../utils/format';

export interface MarketIndexItem {
  code: string;
  label: string;
  value: number;
  refValue: number;
  change: number;
  changePercent: number;
  tradingValueVnd?: number;
  sparklinePoints?: number[];
}

export interface MarketIndexTickerProps {
  indices: MarketIndexItem[];
  selectedCode?: string;
  onSelectIndex?: (code: string) => void;
}

/**
 * Horizontally scrollable Vietnam market indices ticker strip
 * (VN-Index, VN30, HNX-Index, UPCOM-Index) with mini sparklines.
 */
export function MarketIndexTicker({
  indices,
  selectedCode,
  onSelectIndex,
}: MarketIndexTickerProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.scrollContent}
    >
      {indices.map((idx) => {
        const tone = resolvePriceTone(idx.value, idx.refValue);
        const pair = getPriceTonePair(tone, marketColors);
        const active = selectedCode === idx.code;

        return (
          <Pressable
            key={idx.code}
            onPress={() => onSelectIndex?.(idx.code)}
            style={{ minHeight: touchTarget.minHeight }}
          >
            <Card
              style={[
                styles.card,
                {
                  backgroundColor: tokens.bgSurface,
                  borderColor: active ? tokens.brand : tokens.borderSubtle,
                },
              ]}
            >
              <HStack className="items-center justify-between gap-2">
                <VStack className="gap-0.5 flex-1">
                  <Text
                    style={[
                      typeScale.caption,
                      { color: tokens.textPrimary, fontWeight: '800' },
                    ]}
                    numberOfLines={1}
                    maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                  >
                    {idx.label}
                  </Text>
                  <PriceFlashCell value={idx.value}>
                    <Text
                      style={[
                        typeScale.subtitle,
                        tabularNumsStyle,
                        { color: pair.text, fontWeight: '800' },
                      ]}
                      numberOfLines={1}
                      maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
                    >
                      {idx.value.toFixed(2)}
                    </Text>
                  </PriceFlashCell>
                </VStack>

                {idx.sparklinePoints && idx.sparklinePoints.length > 0 ? (
                  <SparklineMiniChart
                    points={idx.sparklinePoints}
                    refPrice={idx.refValue}
                    width={52}
                    height={26}
                  />
                ) : null}
              </HStack>

              <HStack className="items-center justify-between gap-2 mt-1">
                <Text
                  style={[
                    typeScale.micro,
                    tabularNumsStyle,
                    { color: pair.text, fontWeight: '700' },
                  ]}
                  numberOfLines={1}
                  maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
                >
                  {`${formatSignedChange(idx.change, { unit: 'thousand' })} (${formatSignedPercent(idx.changePercent)})`}
                </Text>

                {idx.tradingValueVnd !== undefined ? (
                  <Text
                    style={[
                      typeScale.micro,
                      tabularNumsStyle,
                      { color: tokens.textMuted, fontWeight: '600' },
                    ]}
                    numberOfLines={1}
                    maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
                  >
                    {formatVndAmount(idx.tradingValueVnd, {
                      compact: true,
                      withSymbol: false,
                    })}
                  </Text>
                ) : null}
              </HStack>
            </Card>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  card: {
    width: 176,
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: spacing.md,
  },
});
