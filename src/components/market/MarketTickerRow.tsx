import { Star } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  ExchangeBadge,
  PriceText,
  TickerAvatar,
} from '@/components/ui';
import { spacing, typography } from '@/theme/tokens';
import { usePalette } from '@/theme/usePalette';
import type { InstrumentProfile, LiveQuote, Quote } from '@/types';
import { extractTicker, formatCompactVolume } from '@/utils/formatters';

export const MARKET_ROW_HEIGHT = 72;

export interface MarketTickerRowProps {
  profile: InstrumentProfile;
  quote: LiveQuote | Quote | null | undefined;
  isWatched?: boolean;
  onToggleWatchlist?: (symbol: string) => void;
  onPress?: (symbol: string) => void;
}

/**
 * High-density stock ticker row optimized with React.memo for FlashList/FlatList.
 */
export const MarketTickerRow = React.memo(function MarketTickerRow({
  profile,
  quote,
  isWatched = false,
  onToggleWatchlist,
  onPress,
}: MarketTickerRowProps) {
  const { palette } = usePalette();
  const ticker = extractTicker(profile.symbol);

  return (
    <Pressable
      onPress={() => onPress?.(profile.symbol)}
      style={({ pressed }) => [
        styles.row,
        {
          backgroundColor: pressed ? palette.bg.elevated : palette.bg.surface,
          borderBottomColor: palette.border.subtle,
        },
      ]}
    >
      <TickerAvatar
        symbol={profile.symbol}
        sector={profile.sector}
        exchangeCode={profile.exchange_code}
        size={40}
      />

      <View style={styles.center}>
        <View style={styles.titleRow}>
          <Text style={[styles.ticker, { color: palette.text.primary }]}>
            {ticker}
          </Text>
          <ExchangeBadge exchange={profile.exchange_code} />
          {quote ? (
            <Text
              style={[
                styles.volText,
                typography.tabularNums,
                { color: palette.text.muted },
              ]}
            >
              KL {formatCompactVolume(quote.volume)}
            </Text>
          ) : null}
        </View>

        <Text
          style={[styles.company, { color: palette.text.secondary }]}
          numberOfLines={1}
        >
          {profile.company_name}
        </Text>
      </View>

      <View style={styles.right}>
        <PriceText
          quote={quote}
          exchangeCode={profile.exchange_code}
          size="sm"
        />
      </View>

      {onToggleWatchlist ? (
        <Pressable
          onPress={() => onToggleWatchlist(profile.symbol)}
          hitSlop={10}
          style={styles.starBtn}
          accessibilityLabel={`Theo dõi ${ticker}`}
        >
          <Star
            size={18}
            color={isWatched ? palette.stock.ref : palette.text.muted}
            fill={isWatched ? palette.stock.ref : 'transparent'}
          />
        </Pressable>
      ) : null}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  row: {
    height: MARKET_ROW_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  center: {
    flex: 1,
    gap: 3,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  ticker: {
    fontSize: typography.sizes.lg,
    fontWeight: '800',
  },
  volText: {
    fontSize: typography.sizes.xs,
    marginLeft: 2,
  },
  company: {
    fontSize: typography.sizes.xs,
  },
  right: {
    alignItems: 'flex-end',
  },
  starBtn: {
    paddingLeft: 2,
  },
});
