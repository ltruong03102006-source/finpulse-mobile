import React from 'react';
import { StyleSheet } from 'react-native';

import { Box } from '../ui/box';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import {
  getPriceTonePair,
  resolvePriceTone,
  useMarketColors,
} from '../theme/marketColors';
import { radius } from '../theme/tokens';
import {
  NUMERIC_FONT_MULTIPLIER,
  TEXT_FONT_MULTIPLIER,
  tabularNumsStyle,
  typeScale,
} from '../theme/typography';
import type { PriceTone } from '../types/uiModels';
import {
  formatSignedChange,
  formatSignedPercent,
  formatStockPrice,
} from '../utils/format';

export interface PriceBadgeProps {
  price: number | string | null | undefined;
  refPrice?: number | string | null;
  ceilPrice?: number | string | null;
  floorPrice?: number | string | null;
  change?: number | string | null;
  changePercent?: number | string | null;
  toneOverride?: PriceTone;
  unit?: 'vnd' | 'thousand';
  size?: 'sm' | 'md' | 'lg';
  showChangePill?: boolean;
  align?: 'left' | 'right';
}

/**
 * Tabular-nums Vietnam stock price renderer following the 5-color board standard.
 */
export function PriceBadge({
  price,
  refPrice,
  ceilPrice,
  floorPrice,
  change,
  changePercent,
  toneOverride,
  unit = 'vnd',
  size = 'md',
  showChangePill = true,
  align = 'right',
}: PriceBadgeProps) {
  const marketColors = useMarketColors();
  const tone =
    toneOverride ?? resolvePriceTone(price, refPrice, ceilPrice, floorPrice);
  const toneColors = getPriceTonePair(tone, marketColors);

  const priceTypography =
    size === 'lg'
      ? typeScale.display
      : size === 'sm'
        ? typeScale.body
        : typeScale.title;

  const formattedPrice = formatStockPrice(price, { unit });
  const hasPrice = formattedPrice !== '--';

  return (
    <VStack
      style={{
        alignItems: align === 'left' ? 'flex-start' : 'flex-end',
        gap: 3,
      }}
    >
      <Text
        style={[
          priceTypography,
          tabularNumsStyle,
          { color: toneColors.text, fontWeight: '800' },
        ]}
        numberOfLines={1}
        maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
      >
        {formattedPrice}
      </Text>

      {showChangePill ? (
        <Box style={[styles.pill, { backgroundColor: toneColors.bg }]}>
          <Text
            style={[
              typeScale.micro,
              tabularNumsStyle,
              { color: toneColors.text, fontWeight: '700' },
            ]}
            numberOfLines={1}
            maxFontSizeMultiplier={
              hasPrice ? NUMERIC_FONT_MULTIPLIER : TEXT_FONT_MULTIPLIER
            }
          >
            {hasPrice
              ? `${formatSignedChange(change, { unit })} (${formatSignedPercent(changePercent)})`
              : 'Chưa có giá'}
          </Text>
        </Box>
      ) : null}
    </VStack>
  );
}

const styles = StyleSheet.create({
  pill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radius.sm,
  },
});
