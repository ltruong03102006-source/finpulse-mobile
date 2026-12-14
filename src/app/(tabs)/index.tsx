import { useRouter } from 'expo-router';
import { Sliders, SunMoon } from 'lucide-react-native';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ExchangeFilterChips, MarketTickerRow } from '@/components/market';
import {
  Card,
  MarketRowSkeleton,
  SearchInput,
  StreamStatusBadge,
} from '@/components/ui';
import {
  useFilterStore,
  useLiveQuoteStore,
  useWatchlistStore,
} from '@/store';
import { spacing, typography } from '@/theme/tokens';
import { usePalette } from '@/theme/usePalette';
import type { InstrumentProfile, Quote } from '@/types';

const PREVIEW_PROFILE: InstrumentProfile = {
  symbol: 'HOSE:VNM',
  company_name: 'Vietnam Dairy Products JSC',
  instrument_type: 'stock',
  exchange_code: 'HOSE',
  country_code: 'VN',
  currency: 'VND',
  sector: 'Consumer Defensive',
  industry: 'Dairy Products',
  website: 'https://www.vinamilk.com.vn',
  listing_status: 'listed',
  profile_as_of: '2026-12-14',
  data_revision: 1,
};

const PREVIEW_QUOTE: Quote = {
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
 * Milestone 2 Navigation Shell for Market Tab.
 * Full API query hooks and FlashList rendering will be wired in Milestone 3-4.
 */
export default function MarketTabScreen() {
  const router = useRouter();
  const { palette, toggleTheme } = usePalette();

  const searchQuery = useFilterStore((s) => s.searchQuery);
  const setSearchQuery = useFilterStore((s) => s.setSearchQuery);
  const exchange = useFilterStore((s) => s.exchange);
  const setExchange = useFilterStore((s) => s.setExchange);
  const hasQuoteOnly = useFilterStore((s) => s.hasQuoteOnly);
  const setHasQuoteOnly = useFilterStore((s) => s.setHasQuoteOnly);

  const streamState = useLiveQuoteStore((s) => s.streamState);
  const wsTickCount = useLiveQuoteStore((s) => s.wsTickCount);
  const liveVnm = useLiveQuoteStore((s) => s.quotesBySymbol['HOSE:VNM']);

  const watchlistSymbols = useWatchlistStore((s) => s.symbols);
  const toggleWatchlist = useWatchlistStore((s) => s.toggleWatchlist);

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.safe, { backgroundColor: palette.bg.primary }]}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View>
            <Text style={[styles.brand, { color: palette.text.primary }]}>
              FinPulse
            </Text>
            <Text style={[styles.sub, { color: palette.text.secondary }]}>
              Thị trường Chứng khoán Việt Nam
            </Text>
          </View>

          <View style={styles.headerRight}>
            <StreamStatusBadge
              streamState={streamState}
              wsTickCount={wsTickCount}
            />
            <Pressable
              onPress={toggleTheme}
              hitSlop={8}
              style={[
                styles.iconBtn,
                {
                  backgroundColor: palette.bg.surface,
                  borderColor: palette.border.subtle,
                },
              ]}
            >
              <SunMoon size={16} color={palette.text.primary} />
            </Pressable>
            <Pressable
              onPress={() => router.push('/modals/scenario-switcher')}
              hitSlop={8}
              style={[
                styles.iconBtn,
                {
                  backgroundColor: palette.bg.surface,
                  borderColor: palette.border.subtle,
                },
              ]}
            >
              <Sliders size={16} color={palette.accent.brand} />
            </Pressable>
          </View>
        </View>

        <SearchInput value={searchQuery} onChangeText={setSearchQuery} />

        <ExchangeFilterChips
          selectedExchange={exchange}
          onSelectExchange={setExchange}
          hasQuoteOnly={hasQuoteOnly}
          onToggleHasQuoteOnly={() => setHasQuoteOnly(!hasQuoteOnly)}
          onOpenFilterModal={() => router.push('/modals/filter')}
        />

        <Card noPadding style={styles.listCard}>
          <View
            style={[
              styles.listHeader,
              { borderBottomColor: palette.border.subtle },
            ]}
          >
            <Text style={[styles.listTitle, { color: palette.text.secondary }]}>
              MÃ TIÊU BIỂU (SHELL PREVIEW)
            </Text>
          </View>

          <MarketTickerRow
            profile={PREVIEW_PROFILE}
            quote={liveVnm ?? PREVIEW_QUOTE}
            isWatched={watchlistSymbols.includes('HOSE:VNM')}
            onToggleWatchlist={toggleWatchlist}
            onPress={(symbol) =>
              router.push({
                pathname: '/instrument/[symbol]',
                params: { symbol },
              })
            }
          />
          <MarketRowSkeleton />
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brand: {
    fontSize: typography.sizes.xl,
    fontWeight: '800',
  },
  sub: {
    fontSize: typography.sizes.xs,
    marginTop: 2,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listCard: {
    overflow: 'hidden',
  },
  listHeader: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 2,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  listTitle: {
    fontSize: typography.sizes.xs,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});
