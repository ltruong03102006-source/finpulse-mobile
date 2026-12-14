import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { radius } from '@/theme/tokens';
import type { ExchangeCode } from '@/types';
import { extractTicker } from '@/utils/formatters';

const AVATAR_PALETTE = [
  '#2563EB',
  '#7C3AED',
  '#0891B2',
  '#059669',
  '#D97706',
  '#DB2777',
];

function hashString(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export interface TickerAvatarProps {
  symbol: string;
  sector?: string;
  exchangeCode?: ExchangeCode;
  size?: number;
}

/**
 * Deterministic monogram avatar for stock tickers (zero external image URLs).
 */
export function TickerAvatar({
  symbol,
  sector,
  exchangeCode,
  size = 40,
}: TickerAvatarProps) {
  const ticker = extractTicker(symbol).slice(0, 3).toUpperCase();
  const colorSeed = `${sector ?? ''}:${exchangeCode ?? ''}:${ticker}`;
  const bgColor = AVATAR_PALETTE[hashString(colorSeed) % AVATAR_PALETTE.length];

  return (
    <View
      style={[
        styles.avatar,
        {
          width: size,
          height: size,
          borderRadius: radius.md,
          backgroundColor: `${bgColor}24`,
          borderColor: `${bgColor}66`,
        },
      ]}
    >
      <Text
        style={[
          styles.text,
          {
            color: bgColor,
            fontSize: size <= 34 ? 11 : 13,
          },
        ]}
        numberOfLines={1}
      >
        {ticker}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  text: {
    fontWeight: '800',
    letterSpacing: 0.4,
  },
});
