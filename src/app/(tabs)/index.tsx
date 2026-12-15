import { useRouter } from 'expo-router';
import { SunMoon } from 'lucide-react-native';
import React, { useMemo } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  FilterChipBar,
  SearchInput,
  StateEmptyError,
  TICKER_ROW_HEIGHT,
  TickerRow,
  TopMoversCard,
  VirtualizedPriceList,
  type TickerRowData,
  type TopMoverItem,
} from '@/components';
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
import type { InstrumentProfile, LiveQuote } from '@/types';
import { extractTicker, mapApiErrorToMessage } from '@/utils/formatters';
import { computeQuoteMetrics, computeSimulatedBands } from '@/utils/stockMath';
import { ApiHttpError } from '@/types';

const EXCHANGE_OPTIONS = [
  { label: 'Tất cả', value: 'ALL' },
  { label: 'HOSE', value: 'HOSE' },
  { label: 'HNX', value: 'HNX' },
  { label: 'UPCOM', value: 'UPCOM' },
];

function buildTickerRowData(
  profile: InstrumentProfile,
  quote: LiveQuote | undefined,
  isWatched: boolean,
  enableSimulatedBands: boolean
): TickerRowData {
  const metrics = computeQuoteMetrics(quote);
  const refPrice = quote?.refPrice ?? quote?.open ?? null;
  let ceilPrice = quote?.ceilingPrice ?? null;
  let floorPrice = quote?.floorPrice ?? null;
  if ((!ceilPrice || !floorPrice) && enableSimulatedBands && refPrice) {
    const sim = computeSimulatedBands(refPrice, profile.exchange_code);
    if (sim) {
      ceilPrice = ceilPrice ?? sim.ceiling;
      floorPrice = floorPrice ?? sim.floor;
    }
  }
  return {
    symbol: profile.symbol,
    ticker: extractTicker(profile.symbol),
    exchange: profile.exchange_code,
    companyName: profile.company_name,
    sector: profile.sector,
    price: metrics.close,
    refPrice,
    ceilPrice,
    floorPrice,
    change: metrics.change,
    changePercent: metrics.changePercent,
    volume: quote?.volume ?? null,
    isWatched,
  };
}

const ConnectedMarketRow = React.memo(function ConnectedMarketRow({
  profile,
  isWatched,
  enableSimulatedBands,
  onToggleWatchlist,
  onPress,
}: {
  profile: InstrumentProfile;
  isWatched: boolean;
  enableSimulatedBands: boolean;
  onToggleWatchlist: (symbol: string) => void;
  onPress: (symbol: string) => void;
}) {
  const quote = useLiveQuoteStore((s) => s.quotesBySymbol[profile.symbol]);
  const item = useMemo(
    () => buildTickerRowData(profile, quote, isWatched, enableSimulatedBands),
    [profile, quote, isWatched, enableSimulatedBands]
  );
  return (
    <TickerRow
      item={item}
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
  const enableSimulatedBands = useScenarioStore((s) => s.enableSimulatedBands);
  const quotesBySymbol = useLiveQuoteStore((s) => s.quotesBySymbol);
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

  const moverItems = useMemo<TopMoverItem[]>(() => {
    return instruments
      .map((profile): TopMoverItem | null => {
        const quote = quotesBySymbol[profile.symbol];
        if (!quote) {
          return null;
        }
        const metrics = computeQuoteMetrics(quote);
        const refPrice = quote.refPrice ?? quote.open ?? null;
        let ceilPrice = quote.ceilingPrice ?? null;
        let floorPrice = quote.floorPrice ?? null;
        if ((!ceilPrice || !floorPrice) && enableSimulatedBands && refPrice) {
          const sim = computeSimulatedBands(refPrice, profile.exchange_code);
          if (sim) {
            ceilPrice = ceilPrice ?? sim.ceiling;
            floorPrice = floorPrice ?? sim.floor;
          }
        }
        return {
          symbol: profile.symbol,
          ticker: extractTicker(profile.symbol),
          exchange: profile.exchange_code,
          companyName: profile.company_name,
          price: metrics.close ?? quote.close,
          refPrice,
          ceilPrice,
          floorPrice,
          changePercent: metrics.changePercent,
          volume: quote.volume,
        };
      })
      .filter((x): x is TopMoverItem => x !== null);
  }, [instruments, quotesBySymbol, enableSimulatedBands]);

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
          </View>
        </View>

        <SearchInput value={searchQuery} onChangeText={setSearchQuery} />

        <FilterChipBar
          options={EXCHANGE_OPTIONS}
          selectedValues={exchange}
          onSelect={(val) => setExchange(val as typeof exchange)}
          toggleChip={{
            label: 'Có giá',
            active: hasQuoteOnly,
            onPress: () => setHasQuoteOnly(!hasQuoteOnly),
          }}
          onOpenAdvancedFilter={() => router.push('/modals/filter')}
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
              Chế độ kiểm thử đang bật: {scenario} (chạm để thay đổi)
            </Text>
          </Pressable>
        ) : null}
      </View>

      {isInitialLoading ? (
        <View style={styles.skeletonWrap}>
          <StateEmptyError
            mode="loading"
            skeletonVariant="row"
            skeletonCount={6}
          />
        </View>
      ) : isError ? (
        <View style={styles.paddedBlock}>
          <StateEmptyError
            mode="error"
            description={
              instrumentsQuery.error instanceof ApiHttpError
                ? mapApiErrorToMessage(instrumentsQuery.error.code)
                : instrumentsQuery.error instanceof Error
                  ? instrumentsQuery.error.message
                  : 'Đã xảy ra lỗi kết nối.'
            }
            onAction={() => instrumentsQuery.refetch()}
          />
        </View>
      ) : (
        <VirtualizedPriceList
          data={instruments}
          keyExtractor={(item) => item.symbol}
          isRefreshing={instrumentsQuery.isRefetching}
          onRefresh={handleRefresh}
          emptyTitle="Không có mã chứng khoán phù hợp"
          emptyDescription="Thử xóa bộ lọc hoặc đổi từ khóa tìm kiếm."
          emptyActionLabel="Xóa bộ lọc"
          onEmptyAction={resetFilters}
          ListHeaderComponent={
            instruments.length > 0 ? (
              <View style={styles.listHeaderWrap}>
                <TopMoversCard
                  items={moverItems}
                  variant="strip"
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
            ) : null
          }
          renderItem={({ item }) => (
            <ConnectedMarketRow
              profile={item}
              isWatched={watchlistSymbols.includes(item.symbol)}
              enableSimulatedBands={enableSimulatedBands}
              onToggleWatchlist={toggleWatchlist}
              onPress={handleOpenDetail}
            />
          )}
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
                  Tải thêm mã chứng khoán
                </Text>
              </Pressable>
            ) : null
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
