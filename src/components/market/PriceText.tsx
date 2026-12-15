import React from 'react';
import type { StyleProp, TextStyle } from 'react-native';

import { Text } from '../ui/text';
import {
  getPriceTonePair,
  resolvePriceTone,
  useMarketColors,
} from '../theme/marketColors';
import {
  NUMERIC_FONT_MULTIPLIER,
  tabularNumsStyle,
  typeScale,
} from '../theme/typography';
import type { PriceTone } from '../types/uiModels';
import { formatStockPrice } from '../utils/format';

export interface PriceTextProps {
  price: number | string | null | undefined;
  refPrice?: number | string | null;
  ceilPrice?: number | string | null;
  floorPrice?: number | string | null;
  toneOverride?: PriceTone;
  unit?: 'vnd' | 'thousand';
  variant?: keyof typeof typeScale;
  weight?: TextStyle['fontWeight'];
  fallback?: string;
  style?: StyleProp<TextStyle>;
}

/**
 * Core Vietnam market price text component enforcing 5-color board semantics,
 * tabular-nums alignment, single-line truncation, and maxFontSizeMultiplier=1.15.
 */
export function PriceText({
  price,
  refPrice,
  ceilPrice,
  floorPrice,
  toneOverride,
  unit = 'vnd',
  variant = 'bodySmall',
  weight = '700',
  fallback = '--',
  style,
}: PriceTextProps) {
  const marketColors = useMarketColors();
  const tone =
    toneOverride ?? resolvePriceTone(price, refPrice, ceilPrice, floorPrice);
  const { text } = getPriceTonePair(tone, marketColors);

  return (
    <Text
      style={[
        typeScale[variant],
        tabularNumsStyle,
        { color: text, fontWeight: weight },
        style,
      ]}
      numberOfLines={1}
      maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
    >
      {formatStockPrice(price, { unit, fallback })}
    </Text>
  );
}
