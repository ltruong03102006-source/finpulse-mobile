import { FlashList } from '@shopify/flash-list';
import { useRouter } from 'expo-router';
import { Plus, RefreshCw, Star, WifiOff, Zap } from 'lucide-react-native';
import React, { useMemo } from 'react';
import {
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  MARKET_ROW_HEIGHT,
  MarketTickerRow,
} from '@/components/market';
import {
  EmptyState,
  ErrorBanner,
  MarketRowSkeleton,
  StreamStatusBadge,
} from '@/components/ui';
import {
  useInstrumentsQuery,
  useQuotesSnapshotQuery,
  useSyncStreamSymbols,
} from '@/hooks';
import { vpbankWsService } from '@/services/vpbankWsService';
import {
  useLiveQuoteStore,
  useScenarioStore,
  useWatchlistStore,
} from '@/store';
import { radius, spacing, typography } from '@/theme/tokens';
import { usePalette } from '@/theme/usePalette';
import type { InstrumentProfile } from '@/types';

const WatchlistConnectedRow = React.memo(function WatchlistConnectedRow({
  profile,
  onToggleWatchlist,
  onPress,
}: {
  profile: InstrumentProfile;
  onToggleWatchlist: (symbol: string) => void;
  onPress: (symbol: string) => void;
}) {
  const quote = useLiveQuoteStore((s) => s.quotesBySymbol[profile.symbol]);
  return (
    <MarketTickerRow
      profile={profile}
      quote={quote}
      isWatched
      onToggleWatchlist={onToggleWatchlist}
      onPress={onPress}
    />
  );
});

export default function WatchlistTabScreen() {
  const router = useRouter();
  const { palette } = usePalette();

  const watchedSymbols = useWatchlistStore((s) => s.symbols);
  const toggleWatchlist = useWatchlistStore((s) => s.toggleWatchlist);

  const streamState = useLiveQuoteStore((s) => s.streamState);
  const wsTickCount = useLiveQuoteStore((s) => s.wsTickCount);
  const lastError = useLiveQuoteStore((s) => s.lastError);
  const mockLiveTickerEnabled = useScenarioStore(
    (s) => s.mockLiveTickerEnabled
  );

  const instrumentsQuery = useInstrumentsQuery({});
  const quotesQuery = useQuotesSnapshotQuery(watchedSymbols, '1d');
  useSyncStreamSymbols(watchedSymbols);

  const watchedProfiles = useMemo(() => {
    const all = (instrumentsQuery.data?.pages ?? []).flatMap((p) => p.data);
    const map = new Map(all.map((p) => [p.symbol, p]));

    return watchedSymbols.map((sym): InstrumentProfile => {
      const found = map.get(sym);
      if (found) {
        return found;
      }
      const [exchange, ticker] = sym.includes(':') ? sym.split(':') : ['HOSE', sym];
      return {
        symbol: sym,
        company_name: `Mã ${ticker}`,
        instrument_type: 'stock',
        exchange_code: exchange,
        country_code: 'VN',
        currency: 'VND',
        sector: 'Chưa phân loại',
        industry: '',
        website: '',
        listing_status: 'listed',
        profile_as_of: '2026-12-14',
        data_revision: 1,
      };
    });
  }, [instrumentsQuery.data, watchedSymbols]);

  const handleRefresh = () => {
    instrumentsQuery.refetch();
    if (watchedSymbols.length > 0) {
      quotesQuery.refetch();
    }
  };

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.safe, { backgroundColor: palette.bg.primary }]}
    >
      <View style={styles.topSection}>
        <View style={styles.header}>
          <View>
            <Text style={[styles.title, { color: palette.text.primary }]}>
              Watchlist
            </Text>
            <Text style={[styles.sub, { color: palette.text.secondary }]}>
              Theo dõi bảng giá trực tuyến ({watchedSymbols.length} mã)
            </Text>
          </View>
          <View style={styles.headerRight}>
            <Pressable
              onPress={() => router.push('/modals/add-watchlist')}
              style={[
                styles.addBtn,
                {
                  backgroundColor: palette.accent.brandSoft,
                  borderColor: palette.accent.brand,
                },
              ]}
            >
              <Plus size={14} color={palette.accent.brand} />
              <Text
                style={[styles.addBtnText, { color: palette.accent.brand }]}
              >
                Thêm mã
              </Text>
            </Pressable>
            <StreamStatusBadge
              streamState={streamState}
              wsTickCount={wsTickCount}
            />
          </View>
        </View>

        {lastError ? (
          <Text style={[styles.streamNote, { color: palette.text.muted }]}>
            {lastError}
          </Text>
        ) : null}

        <View style={styles.controlsRow}>
          <Pressable
            onPress={() => vpbankWsService.reconnectLive()}
            style={[
              styles.ctrlBtn,
              {
                backgroundColor: palette.bg.surface,
                borderColor: palette.border.subtle,
              },
            ]}
          >
            <RefreshCw size={12} color={palette.accent.brand} />
            <Text style={[styles.ctrlText, { color: palette.text.primary }]}>
              Kết nối lại
            </Text>
          </Pressable>

          <Pressable
            onPress={() => vpbankWsService.forceMockMode()}
            style={[
              styles.ctrlBtn,
              {
                backgroundColor: palette.bg.surface,
                borderColor: palette.border.subtle,
              },
            ]}
          >
            <WifiOff size={12} color={palette.text.secondary} />
            <Text style={[styles.ctrlText, { color: palette.text.primary }]}>
              Dữ liệu mẫu
            </Text>
          </Pressable>

          <Pressable
            onPress={() => vpbankWsService.toggleDemoTicker()}
            style={[
              styles.ctrlBtn,
              {
                backgroundColor: mockLiveTickerEnabled
                  ? palette.stock.refBg
                  : palette.bg.surface,
                borderColor: mockLiveTickerEnabled
                  ? palette.stock.ref
                  : palette.border.subtle,
              },
            ]}
          >
            <Zap
              size={12}
              color={
                mockLiveTickerEnabled ? palette.stock.ref : palette.text.secondary
              }
            />
            <Text
              style={[
                styles.ctrlText,
                {
                  color: mockLiveTickerEnabled
                    ? palette.stock.ref
                    : palette.text.primary,
                },
              ]}
            >
              {mockLiveTickerEnabled ? 'Mô phỏng giá: BẬT' : 'Mô phỏng giá'}
            </Text>
          </Pressable>
        </View>
      </View>

      {watchedSymbols.length === 0 ? (
        <View style={styles.padded}>
          <EmptyState
            title="Chưa có mã trong Watchlist"
            description="Chạm biểu tượng ngôi sao ở bảng thị trường để thêm mã cần theo dõi."
            actionLabel="Khám phá thị trường"
            onAction={() => router.replace('/(tabs)')}
            icon={<Star size={22} color={palette.stock.ref} />}
          />
        </View>
      ) : quotesQuery.isLoading && watchedProfiles.length === 0 ? (
        <View style={styles.skeletonWrap}>
          {Array.from({ length: 4 }).map((_, idx) => (
            <MarketRowSkeleton key={idx} />
          ))}
        </View>
      ) : quotesQuery.isError ? (
        <View style={styles.padded}>
          <ErrorBanner
            error={quotesQuery.error}
            onRetry={() => quotesQuery.refetch()}
          />
        </View>
      ) : (
        <FlashList
          data={watchedProfiles}
          keyExtractor={(item) => item.symbol}
          refreshControl={
            <RefreshControl
              refreshing={quotesQuery.isRefetching}
              onRefresh={handleRefresh}
              tintColor={palette.accent.brand}
            />
          }
          renderItem={({ item }) => (
            <WatchlistConnectedRow
              profile={item}
              onToggleWatchlist={toggleWatchlist}
              onPress={(symbol) =>
                router.push({
                  pathname: '/instrument/[symbol]',
                  params: { symbol },
                })
              }
            />
          )}
          ListEmptyComponent={
            <View style={styles.padded}>
              <EmptyState
                title="Chưa có dữ liệu quote"
                description="Hiện chưa có dữ liệu giá cho các mã đang theo dõi."
              />
            </View>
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
    gap: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 5,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  addBtnText: {
    fontSize: 11,
    fontWeight: '700',
  },
  title: {
    fontSize: typography.sizes.xl,
    fontWeight: '800',
  },
  sub: {
    fontSize: typography.sizes.xs,
    marginTop: 2,
  },
  streamNote: {
    fontSize: 11,
  },
  controlsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  ctrlBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  ctrlText: {
    fontSize: 11,
    fontWeight: '700',
  },
  padded: {
    padding: spacing.lg,
  },
  skeletonWrap: {
    flex: 1,
  },
});
