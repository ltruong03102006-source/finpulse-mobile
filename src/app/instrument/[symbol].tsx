import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, Info, Star } from 'lucide-react-native';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { OhlcvChart } from '@/components/chart';
import { FundamentalScoreBadges } from '@/components/financials';
import {
  Card,
  ExchangeBadge,
  PriceText,
  TickerAvatar,
} from '@/components/ui';
import { useLiveQuoteStore, useWatchlistStore } from '@/store';
import { spacing, typography } from '@/theme/tokens';
import { usePalette } from '@/theme/usePalette';
import type { FinancialRatio, OhlcvBar, Quote } from '@/types';
import { parseInstrumentSymbol } from '@/utils/formatters';

const SHELL_BARS: OhlcvBar[] = [
  {
    symbol: 'HOSE:VNM',
    interval: '1d',
    bar_start: '2026-12-10T02:00:00Z',
    bar_end: '2026-12-10T09:00:00Z',
    session_date: '2026-12-10',
    price_basis: 'unadjusted',
    adjustment_version: '',
    currency: 'VND',
    open: '67400',
    high: '68000',
    low: '67100',
    close: '67800',
    volume: '2890000',
    is_complete: 1,
    data_revision: 1,
  },
  {
    symbol: 'HOSE:VNM',
    interval: '1d',
    bar_start: '2026-12-11T02:00:00Z',
    bar_end: '2026-12-11T09:00:00Z',
    session_date: '2026-12-11',
    price_basis: 'unadjusted',
    adjustment_version: '',
    currency: 'VND',
    open: '67800',
    high: '68500',
    low: '67600',
    close: '68200',
    volume: '3010000',
    is_complete: 1,
    data_revision: 1,
  },
  {
    symbol: 'HOSE:VNM',
    interval: '1d',
    bar_start: '2026-12-14T02:00:00Z',
    bar_end: '2026-12-14T09:00:00Z',
    session_date: '2026-12-14',
    price_basis: 'unadjusted',
    adjustment_version: '',
    currency: 'VND',
    open: '68200',
    high: '68900',
    low: '67800',
    close: '68600',
    volume: '3245000',
    is_complete: 1,
    data_revision: 1,
  },
];

const SHELL_RATIOS: FinancialRatio[] = [
  { code: 'pe_ttm', value: '16.33', unit: 'x', reason: null },
  { code: 'roe_ttm', value: '19.8', unit: '%', reason: null },
  { code: 'net_margin_ttm', value: '15.1', unit: '%', reason: null },
  { code: 'revenue_growth_yoy', value: '4.8', unit: '%', reason: null },
];

const SHELL_QUOTE: Quote = {
  symbol: 'HOSE:VNM',
  interval: '1d',
  bar_start: '2026-12-14T02:00:00Z',
  price_basis: 'unadjusted',
  currency: 'VND',
  open: '68200',
  high: '68900',
  low: '67800',
  close: '68600',
  volume: '3245000',
  data_revision: 1,
};

/**
 * Milestone 2 Navigation Shell for Instrument 360° Detail Route.
 */
export default function InstrumentDetailShellScreen() {
  const router = useRouter();
  const { palette } = usePalette();
  const params = useLocalSearchParams<{ symbol?: string }>();
  const symbol = params.symbol ?? 'HOSE:VNM';
  const { exchange, ticker } = parseInstrumentSymbol(symbol);

  const isWatched = useWatchlistStore((s) => s.symbols.includes(symbol));
  const toggleWatchlist = useWatchlistStore((s) => s.toggleWatchlist);
  const liveQuote = useLiveQuoteStore((s) => s.quotesBySymbol[symbol]);

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.safe, { backgroundColor: palette.bg.primary }]}
    >
      <View
        style={[
          styles.topBar,
          {
            backgroundColor: palette.bg.surface,
            borderBottomColor: palette.border.subtle,
          },
        ]}
      >
        <Pressable onPress={() => router.back()} hitSlop={10}>
          <ArrowLeft size={20} color={palette.text.primary} />
        </Pressable>

        <View style={styles.titleCluster}>
          <TickerAvatar
            symbol={symbol}
            exchangeCode={exchange || 'HOSE'}
            size={30}
          />
          <Text style={[styles.tickerTitle, { color: palette.text.primary }]}>
            {ticker}
          </Text>
          <ExchangeBadge exchange={exchange || 'HOSE'} />
        </View>

        <Pressable onPress={() => toggleWatchlist(symbol)} hitSlop={10}>
          <Star
            size={20}
            color={isWatched ? palette.stock.ref : palette.text.muted}
            fill={isWatched ? palette.stock.ref : 'transparent'}
          />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Card style={styles.quoteHeaderCard}>
          <PriceText
            quote={liveQuote ?? SHELL_QUOTE}
            exchangeCode={exchange || 'HOSE'}
            size="lg"
            align="left"
          />
          <FundamentalScoreBadges ratios={SHELL_RATIOS} />
        </Card>

        <OhlcvChart bars={SHELL_BARS} />

        <Pressable
          onPress={() =>
            router.push({
              pathname: '/modals/ratio-info',
              params: {
                code: 'pe_ttm',
                formulaVersion: 'v1',
                reason: '',
              },
            })
          }
        >
          <Card style={styles.infoRowCard}>
            <View style={styles.infoRow}>
              <Info size={16} color={palette.accent.brand} />
              <Text style={[styles.infoText, { color: palette.text.secondary }]}>
                Chạm để kiểm tra Modal giải thích tỷ số & trạng thái null reason
              </Text>
            </View>
          </Card>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  titleCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  tickerTitle: {
    fontSize: typography.sizes.lg,
    fontWeight: '800',
  },
  content: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  quoteHeaderCard: {
    gap: spacing.md,
  },
  infoRowCard: {
    padding: spacing.md,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  infoText: {
    flex: 1,
    fontSize: typography.sizes.xs,
  },
});
