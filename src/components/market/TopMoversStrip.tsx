import { Flame, TrendingDown, TrendingUp } from 'lucide-react-native';
import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Card, ExchangeBadge } from '@/components/ui';
import { useLiveQuoteStore, useScenarioStore } from '@/store';
import { radius, spacing, typography } from '@/theme/tokens';
import { usePalette } from '@/theme/usePalette';
import type { InstrumentProfile } from '@/types';
import {
  extractTicker,
  formatCompactVolume,
  formatSignedPercent,
  formatVndPrice,
} from '@/utils/formatters';
import { getToneColors, resolveStockPriceTone } from '@/utils/stockColor';
import { computeQuoteMetrics, safeBig } from '@/utils/stockMath';

export interface TopMoversStripProps {
  profiles: InstrumentProfile[];
  onSelectSymbol: (symbol: string) => void;
}

/**
 * Horizontal summary strip ranking loaded quotes by intraday % change & liquidity.
 * Computed strictly from real loaded quote records (never fabricated).
 */
export function TopMoversStrip({
  profiles,
  onSelectSymbol,
}: TopMoversStripProps) {
  const { palette } = usePalette();
  const quotesBySymbol = useLiveQuoteStore((s) => s.quotesBySymbol);
  const enableSimulatedBands = useScenarioStore(
    (s) => s.enableSimulatedBands
  );

  const movers = useMemo(() => {
    const items = profiles
      .map((profile) => {
        const quote = quotesBySymbol[profile.symbol];
        if (!quote) {
          return null;
        }
        const metrics = computeQuoteMetrics(quote);
        const pct = safeBig(metrics.changePercent)?.toNumber() ?? 0;
        const vol = safeBig(quote.volume)?.toNumber() ?? 0;
        return { profile, quote, metrics, pct, vol };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    return items.sort((a, b) => Math.abs(b.pct) - Math.abs(a.pct)).slice(0, 5);
  }, [profiles, quotesBySymbol]);

  if (movers.length === 0) {
    return null;
  }

  return (
    <View style={styles.wrapper}>
      <View style={styles.headerRow}>
        <Flame size={14} color={palette.accent.warning} />
        <Text style={[styles.headerText, { color: palette.text.secondary }]}>
          NỔI BẬT TRONG PHIÊN
        </Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {movers.map(({ profile, quote, metrics, pct }) => {
          const tone = resolveStockPriceTone({
            quote,
            exchangeCode: profile.exchange_code,
            enableSimulatedBands,
          });
          const toneColors = getToneColors(tone, palette);

          return (
            <Pressable
              key={profile.symbol}
              onPress={() => onSelectSymbol(profile.symbol)}
            >
              <Card style={styles.moverCard}>
                <View style={styles.topRow}>
                  <Text
                    style={[styles.ticker, { color: palette.text.primary }]}
                  >
                    {extractTicker(profile.symbol)}
                  </Text>
                  <ExchangeBadge exchange={profile.exchange_code} />
                </View>

                <Text
                  style={[
                    styles.price,
                    typography.tabularNums,
                    { color: toneColors.text },
                  ]}
                >
                  {formatVndPrice(metrics.close)}
                </Text>

                <View style={styles.bottomRow}>
                  <View
                    style={[
                      styles.pctPill,
                      { backgroundColor: toneColors.bg },
                    ]}
                  >
                    {pct >= 0 ? (
                      <TrendingUp size={10} color={toneColors.text} />
                    ) : (
                      <TrendingDown size={10} color={toneColors.text} />
                    )}
                    <Text
                      style={[
                        styles.pctText,
                        typography.tabularNums,
                        { color: toneColors.text },
                      ]}
                    >
                      {formatSignedPercent(metrics.changePercent)}
                    </Text>
                  </View>

                  <Text
                    style={[
                      styles.volText,
                      typography.tabularNums,
                      { color: palette.text.muted },
                    ]}
                  >
                    {formatCompactVolume(quote.volume)}
                  </Text>
                </View>
              </Card>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: spacing.xs + 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  headerText: {
    fontSize: typography.sizes.xs,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  scrollContent: {
    gap: spacing.sm,
  },
  moverCard: {
    width: 146,
    padding: spacing.md,
    gap: 6,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  ticker: {
    fontSize: typography.sizes.md,
    fontWeight: '800',
  },
  price: {
    fontSize: typography.sizes.lg,
    fontWeight: '800',
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
  },
  pctPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radius.sm,
  },
  pctText: {
    fontSize: 10,
    fontWeight: '700',
  },
  volText: {
    fontSize: 10,
    fontWeight: '600',
  },
});
