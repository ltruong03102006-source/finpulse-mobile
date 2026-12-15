import { FlashList } from '@shopify/flash-list';
import { useRouter } from 'expo-router';
import { TrendingUp } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  StateEmptyError,
  TechnicalSignalCard,
  type SignalAction,
} from '@/components';
import {
  useInstrumentsQuery,
  useQuotesSnapshotQuery,
  useSyncStreamSymbols,
  useTechnicalSignal,
} from '@/hooks';
import { radius, spacing, typography } from '@/theme/tokens';
import { usePalette } from '@/theme/usePalette';
import { ApiHttpError, type InstrumentProfile } from '@/types';
import { mapApiErrorToMessage } from '@/utils/formatters';
import type { TechnicalSignalType } from '@/utils/technicalIndicators';

type SignalFilter = 'ALL' | TechnicalSignalType;

const SIGNAL_TO_ACTION: Record<TechnicalSignalType, SignalAction> = {
  MUA: 'BUY',
  BÁN: 'SELL',
  'THEO DÕI': 'WATCH',
};

const SignalListItem = React.memo(function SignalListItem({
  profile,
  filter,
  onPress,
}: {
  profile: InstrumentProfile;
  filter: SignalFilter;
  onPress: (symbol: string) => void;
}) {
  const { analysis, isLoading } = useTechnicalSignal(profile.symbol);

  if (isLoading) {
    return (
      <View style={styles.itemSpacer}>
        <StateEmptyError mode="loading" skeletonVariant="card" skeletonCount={1} />
      </View>
    );
  }

  if (filter !== 'ALL' && analysis.signal !== filter) {
    return null;
  }

  return (
    <View style={styles.itemSpacer}>
      <TechnicalSignalCard
        data={{
          symbol: profile.symbol,
          exchange: profile.exchange_code,
          companyName: profile.company_name,
          action: SIGNAL_TO_ACTION[analysis.signal],
          ma20: analysis.ma20,
          rsi14: analysis.rsi14,
          volumeRatio: analysis.volumeRatio,
          barCount: analysis.barCount,
          reasons: analysis.reasons,
        }}
        onPress={() => onPress(profile.symbol)}
      />
    </View>
  );
});

export default function SignalsTabScreen() {
  const router = useRouter();
  const { palette } = usePalette();
  const [filter, setFilter] = useState<SignalFilter>('ALL');

  const instrumentsQuery = useInstrumentsQuery({ hasQuoteOnly: false });

  const instruments = useMemo(
    () =>
      (instrumentsQuery.data?.pages ?? [])
        .flatMap((p) => p.data)
        .slice(0, 30),
    [instrumentsQuery.data]
  );

  const symbols = useMemo(
    () => instruments.map((i) => i.symbol),
    [instruments]
  );
  useQuotesSnapshotQuery(symbols, '1d');
  useSyncStreamSymbols(symbols);

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.safe, { backgroundColor: palette.bg.primary }]}
    >
      <View style={styles.topSection}>
        <View style={styles.header}>
          <View>
            <Text style={[styles.title, { color: palette.text.primary }]}>
              Tín hiệu Kỹ thuật
            </Text>
            <Text style={[styles.sub, { color: palette.text.secondary }]}>
              Phân tích tự động MA20 · RSI(14) · Thanh khoản theo phiên
            </Text>
          </View>
        </View>

        <View style={styles.filterRow}>
          {(['ALL', 'MUA', 'THEO DÕI', 'BÁN'] as const).map((opt) => {
            const active = filter === opt;
            return (
              <Pressable
                key={opt}
                onPress={() => setFilter(opt)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active
                      ? palette.accent.brandSoft
                      : palette.bg.surface,
                    borderColor: active
                      ? palette.accent.brand
                      : palette.border.subtle,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.chipText,
                    {
                      color: active
                        ? palette.accent.brand
                        : palette.text.secondary,
                    },
                  ]}
                >
                  {opt === 'ALL' ? 'Tất cả' : opt}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {instrumentsQuery.isLoading ? (
        <View style={styles.padded}>
          <StateEmptyError mode="loading" skeletonVariant="card" skeletonCount={2} />
        </View>
      ) : instrumentsQuery.isError ? (
        <View style={styles.padded}>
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
        <FlashList
          data={instruments}
          keyExtractor={(item) => item.symbol}
          refreshControl={
            <RefreshControl
              refreshing={instrumentsQuery.isRefetching}
              onRefresh={() => {
                instrumentsQuery.refetch();
              }}
              tintColor={palette.accent.brand}
            />
          }
          renderItem={({ item }) => (
            <SignalListItem
              profile={item}
              filter={filter}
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
              <StateEmptyError
                mode="empty"
                title="Chưa có dữ liệu tính tín hiệu"
                description="Không có mã chứng khoán nào khả dụng để phân tích kỹ thuật."
                icon={<TrendingUp size={22} color={palette.accent.brand} />}
              />
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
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
  title: {
    fontSize: typography.sizes.xl,
    fontWeight: '800',
  },
  sub: {
    fontSize: 11,
    marginTop: 2,
  },
  filterRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  chipText: {
    fontSize: typography.sizes.xs,
    fontWeight: '700',
  },
  itemSpacer: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm + 2,
  },
  padded: {
    padding: spacing.lg,
    gap: spacing.sm,
  },
});
