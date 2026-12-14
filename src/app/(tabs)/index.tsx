import { FlashList } from '@shopify/flash-list';
import { useRouter } from 'expo-router';
import { Sliders, SunMoon } from 'lucide-react-native';
import React, { useMemo } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  ExchangeFilterChips,
  MARKET_ROW_HEIGHT,
  MarketTickerRow,
  TopMoversStrip,
} from '@/components/market';
import {
  EmptyState,
  ErrorBanner,
  MarketRowSkeleton,
  SearchInput,
  StreamStatusBadge,
} from '@/components/ui';
import {
  useDebounce,
  useInstrumentsQuery,
  useQuotesSnapshotQuery,
  useSyncStreamSymbols,
} from '@/hooks';
import {
  useFilterStore,
  useLiveQuoteStore,
  useScenarioStore,
  useWatchlistStore,
} from '@/store';
import { radius, spacing, typography } from '@/theme/tokens';
import { usePalette } from '@/theme/usePalette';
import type { InstrumentProfile } from '@/types';

const ConnectedMarketRow = React.memo(function ConnectedMarketRow({
  profile,
  isWatched,
  onToggleWatchlist,
  onPress,
}: {
  profile: InstrumentProfile;
  isWatched: boolean;
  onToggleWatchlist: (symbol: string) => void;
  onPress: (symbol: string) => void;
}) {
  const quote = useLiveQuoteStore((s) => s.quotesBySymbol[profile.symbol]);
  return (
    <MarketTickerRow
      profile={profile}
      quote={quote}
      isWatched={isWatched}
      onToggleWatchlist={onToggleWatchlist}
      onPress={onPress}
    />
  );
});

export default function MarketTabScreen() {
  const router = useRouter();
  const { palette, toggleTheme } = usePalette();

  const searchQuery = useFilterStore((s) => s.searchQuery);
  const setSearchQuery = useFilterStore((s) => s.setSearchQuery);
  const exchange = useFilterStore((s) => s.exchange);
  const setExchange = useFilterStore((s) => s.setExchange);
  const sector = useFilterStore((s) => s.sector);
  const hasQuoteOnly = useFilterStore((s) => s.hasQuoteOnly);
  const setHasQuoteOnly = useFilterStore((s) => s.setHasQuoteOnly);
  const sortBy = useFilterStore((s) => s.sortBy);
  const sortDir = useFilterStore((s) => s.sortDir);
  const resetFilters = useFilterStore((s) => s.resetFilters);

  const scenario = useScenarioStore((s) => s.scenario);
  const streamState = useLiveQuoteStore((s) => s.streamState);
  const wsTickCount = useLiveQuoteStore((s) => s.wsTickCount);
  const restMode = useLiveQuoteStore((s) => s.restMode);
  const restNotice = useLiveQuoteStore((s) => s.restNotice);
  const watchlistSymbols = useWatchlistStore((s) => s.symbols);
  const toggleWatchlist = useWatchlistStore((s) => s.toggleWatchlist);

  const debouncedQuery = useDebounce(searchQuery, 220);

  const instrumentsQuery = useInstrumentsQuery({
    q: debouncedQuery,
    exchange,
    sector,
    hasQuoteOnly,
    sortBy,
    sortDir,
  });

  const instruments = useMemo(() => {
    const pages = instrumentsQuery.data?.pages ?? [];
    return pages.flatMap((page) => page.data);
  }, [instrumentsQuery.data]);

  const loadedSymbols = useMemo(
    () => instruments.slice(0, 50).map((item) => item.symbol),
    [instruments]
  );

  const quotesQuery = useQuotesSnapshotQuery(loadedSymbols, '1d');
  useSyncStreamSymbols(loadedSymbols);

  const handleRefresh = () => {
    instrumentsQuery.refetch();
    if (loadedSymbols.length > 0) {
      quotesQuery.refetch();
    }
  };

  const handleOpenDetail = (symbol: string) => {
    router.push({
      pathname: '/instrument/[symbol]',
      params: { symbol },
    });
  };

  const isInitialLoading = instrumentsQuery.isLoading;
  const isError = instrumentsQuery.isError;

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.safe, { backgroundColor: palette.bg.primary }]}
    >
      <View style={styles.topSection}>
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

        {restMode === 'FALLBACK_MOCK' && restNotice ? (
          <View
            style={[
              styles.scenarioPill,
              {
                backgroundColor: palette.bg.surface,
                borderColor: palette.border.strong,
              },
            ]}
          >
            <Text
              style={[styles.scenarioText, { color: palette.text.secondary }]}
              numberOfLines={2}
            >
              {restNotice}
            </Text>
          </View>
        ) : null}

        {scenario !== 'default' ? (
          <Pressable
            onPress={() => router.push('/modals/scenario-switcher')}
            style={[
              styles.scenarioPill,
              {
                backgroundColor: palette.stock.refBg,
                borderColor: palette.stock.ref,
              },
            ]}
          >
            <Text style={[styles.scenarioText, { color: palette.stock.ref }]}>
              QA Scenario đang bật: {scenario} (chạm để đổi)
            </Text>
          </Pressable>
        ) : null}
      </View>

      {isInitialLoading ? (
        <View style={styles.skeletonWrap}>
          {Array.from({ length: 6 }).map((_, idx) => (
            <MarketRowSkeleton key={idx} />
          ))}
        </View>
      ) : isError ? (
        <View style={styles.paddedBlock}>
          <ErrorBanner
            error={instrumentsQuery.error}
            onRetry={() => instrumentsQuery.refetch()}
          />
        </View>
      ) : (
        <FlashList
          data={instruments}
          keyExtractor={(item) => item.symbol}
          refreshControl={
            <RefreshControl
              refreshing={instrumentsQuery.isRefetching}
              onRefresh={handleRefresh}
              tintColor={palette.accent.brand}
            />
          }
          ListHeaderComponent={
            instruments.length > 0 ? (
              <View style={styles.listHeaderWrap}>
                <TopMoversStrip
                  profiles={instruments}
                  onSelectSymbol={handleOpenDetail}
                />
                <View style={styles.tableHeadingRow}>
                  <Text
                    style={[
                      styles.tableHeading,
                      { color: palette.text.secondary },
                    ]}
                  >
                    DANH SÁCH MÃ ({instruments.length})
                  </Text>
                  <Text
                    style={[styles.tableHeading, { color: palette.text.muted }]}
                  >
                    GIÁ / BIẾN ĐỘNG
                  </Text>
                </View>
              </View>
            ) : undefined
          }
          renderItem={({ item }) => (
            <ConnectedMarketRow
              profile={item}
              isWatched={watchlistSymbols.includes(item.symbol)}
              onToggleWatchlist={toggleWatchlist}
              onPress={handleOpenDetail}
            />
          )}
          ListEmptyComponent={
            <View style={styles.paddedBlock}>
              <EmptyState
                title="Không có mã chứng khoán phù hợp"
                description="Thử xóa bộ lọc hoặc đổi từ khóa tìm kiếm."
                actionLabel="Xóa bộ lọc"
                onAction={resetFilters}
              />
            </View>
          }
          onEndReached={() => {
            if (
              instrumentsQuery.hasNextPage &&
              !instrumentsQuery.isFetchingNextPage
            ) {
              instrumentsQuery.fetchNextPage();
            }
          }}
          onEndReachedThreshold={0.3}
          ListFooterComponent={
            instrumentsQuery.isFetchingNextPage ? (
              <View style={styles.footerLoader}>
                <ActivityIndicator color={palette.accent.brand} />
              </View>
            ) : instrumentsQuery.hasNextPage ? (
              <Pressable
                onPress={() => instrumentsQuery.fetchNextPage()}
                style={[
                  styles.loadMoreBtn,
                  {
                    backgroundColor: palette.bg.surface,
                    borderColor: palette.border.subtle,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.loadMoreText,
                    { color: palette.accent.brand },
                  ]}
                >
                  Tải thêm mã (next_cursor)
                </Text>
              </Pressable>
            ) : undefined
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  topSection: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    gap: spacing.sm + 2,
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
  scenarioPill: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  scenarioText: {
    fontSize: 11,
    fontWeight: '700',
  },
  skeletonWrap: {
    flex: 1,
  },
  paddedBlock: {
    padding: spacing.lg,
  },
  listHeaderWrap: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
    gap: spacing.md,
  },
  tableHeadingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tableHeading: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  footerLoader: {
    paddingVertical: spacing.lg,
    alignItems: 'center',
  },
  loadMoreBtn: {
    margin: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
  },
  loadMoreText: {
    fontSize: typography.sizes.sm,
    fontWeight: '700',
  },
});
