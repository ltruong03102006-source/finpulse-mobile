import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useScenarioStore } from '@/store/useScenarioStore';
import { radius, typography } from '@/theme/tokens';
import { usePalette } from '@/theme/usePalette';
import type { ExchangeCode, LiveQuote, Quote } from '@/types';
import {
  formatSignedChange,
  formatSignedPercent,
  formatVndPrice,
} from '@/utils/formatters';
import { getToneColors, resolveStockPriceTone } from '@/utils/stockColor';
import { computeQuoteMetrics } from '@/utils/stockMath';

export interface PriceTextProps {
  quote: LiveQuote | Quote | null | undefined;
  exchangeCode?: ExchangeCode;
  size?: 'sm' | 'md' | 'lg';
  showChangePill?: boolean;
  align?: 'left' | 'right';
}

/**
 * Tabular-nums price & change renderer following Vietnam stock board 5-color semantics.
 */
export function PriceText({
  quote,
  exchangeCode = 'HOSE',
  size = 'md',
  showChangePill = true,
  align = 'right',
}: PriceTextProps) {
  const { palette } = usePalette();
  const enableSimulatedBands = useScenarioStore(
    (s) => s.enableSimulatedBands
  );

  const metrics = computeQuoteMetrics(quote);
  const tone = resolveStockPriceTone({
    quote,
    exchangeCode,
    enableSimulatedBands,
  });
  const toneColors = getToneColors(tone, palette);

  const priceFontSize =
    size === 'lg'
      ? typography.sizes.xxl
      : size === 'sm'
        ? typography.sizes.md
        : typography.sizes.lg;

  return (
    <View
      style={[
        styles.wrapper,
        align === 'left' ? styles.alignLeft : styles.alignRight,
      ]}
    >
      <Text
        style={[
          styles.price,
          typography.tabularNums,
          { fontSize: priceFontSize, color: toneColors.text },
        ]}
        numberOfLines={1}
      >
        {formatVndPrice(metrics.close)}
      </Text>

      {showChangePill && (
        <View style={[styles.pill, { backgroundColor: toneColors.bg }]}>
          <Text
            style={[
              styles.changeText,
              typography.tabularNums,
              { color: toneColors.text },
            ]}
            numberOfLines={1}
          >
            {metrics.close
              ? `${formatSignedChange(metrics.change)} (${formatSignedPercent(metrics.changePercent)})`
              : 'Chưa có giá'}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 3,
  },
  alignRight: {
    alignItems: 'flex-end',
  },
  alignLeft: {
    alignItems: 'flex-start',
  },
  price: {
    fontWeight: '800',
  },
  pill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radius.sm,
  },
  changeText: {
    fontSize: typography.sizes.xs,
    fontWeight: '700',
  },
});
