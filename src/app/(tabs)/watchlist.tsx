import { useRouter } from 'expo-router';
import { Star } from 'lucide-react-native';
import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  Card,
  EmptyState,
  StreamStatusBadge,
  TickerAvatar,
} from '@/components/ui';
import { useLiveQuoteStore, useWatchlistStore } from '@/store';
import { spacing, typography } from '@/theme/tokens';
import { usePalette } from '@/theme/usePalette';
import { extractTicker } from '@/utils/formatters';

/**
 * Milestone 2 Navigation Shell for Watchlist Tab.
 */
export default function WatchlistTabScreen() {
  const router = useRouter();
  const { palette } = usePalette();

  const symbols = useWatchlistStore((s) => s.symbols);
  const streamState = useLiveQuoteStore((s) => s.streamState);
  const wsTickCount = useLiveQuoteStore((s) => s.wsTickCount);

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.safe, { backgroundColor: palette.bg.primary }]}
    >
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <View>
            <Text style={[styles.title, { color: palette.text.primary }]}>
              Watchlist
            </Text>
            <Text style={[styles.sub, { color: palette.text.secondary }]}>
              Theo dõi bảng giá trực tuyến
            </Text>
          </View>
          <StreamStatusBadge
            streamState={streamState}
            wsTickCount={wsTickCount}
          />
        </View>

        {symbols.length === 0 ? (
          <EmptyState
            title="Chưa có mã trong Watchlist"
            description="Chạm biểu tượng ngôi sao ở bảng thị trường để thêm mã cần theo dõi."
            actionLabel="Khám phá thị trường"
            onAction={() => router.replace('/(tabs)/index')}
            icon={<Star size={22} color={palette.stock.ref} />}
          />
        ) : (
          <View style={styles.list}>
            {symbols.map((symbol) => (
              <Card key={symbol} style={styles.itemCard}>
                <View style={styles.itemRow}>
                  <TickerAvatar symbol={symbol} size={36} />
                  <View style={styles.itemInfo}>
                    <Text
                      style={[styles.ticker, { color: palette.text.primary }]}
                    >
                      {extractTicker(symbol)}
                    </Text>
                    <Text style={[styles.sub, { color: palette.text.muted }]}>
                      {symbol} · Sẵn sàng kết nối /quotes (Milestone 3)
                    </Text>
                  </View>
                </View>
              </Card>
            ))}
          </View>
        )}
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
  title: {
    fontSize: typography.sizes.xl,
    fontWeight: '800',
  },
  sub: {
    fontSize: typography.sizes.xs,
    marginTop: 2,
  },
  list: {
    gap: spacing.sm,
  },
  itemCard: {
    padding: spacing.md,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  itemInfo: {
    flex: 1,
  },
  ticker: {
    fontSize: typography.sizes.md,
    fontWeight: '800',
  },
});
