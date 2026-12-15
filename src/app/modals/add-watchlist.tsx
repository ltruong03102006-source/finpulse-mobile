import { FlashList } from '@shopify/flash-list';
import { useRouter } from 'expo-router';
import { Check, Plus, X } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  ExchangeTag,
  SearchInput,
  StateEmptyError,
  SymbolAvatar,
} from '@/components';
import { Card } from '@/components/ui/card';
import { useDebounce, useInstrumentsQuery } from '@/hooks';
import { vpbankWsService } from '@/services/vpbankWsService';
import { useWatchlistStore } from '@/store';
import { radius, spacing, typography } from '@/theme/tokens';
import { usePalette } from '@/theme/usePalette';
import { extractTicker } from '@/utils/formatters';

export default function AddWatchlistModalScreen() {
  const router = useRouter();
  const { palette } = usePalette();
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebounce(query, 200);

  const watchedSymbols = useWatchlistStore((s) => s.symbols);
  const addSymbol = useWatchlistStore((s) => s.addSymbol);
  const removeSymbol = useWatchlistStore((s) => s.removeSymbol);

  const instrumentsQuery = useInstrumentsQuery({
    q: debouncedQuery,
  });

  const instruments = useMemo(
    () => (instrumentsQuery.data?.pages ?? []).flatMap((p) => p.data),
    [instrumentsQuery.data]
  );

  const customTicker = query.trim().toUpperCase().replace(/[^A-Z0-9:]/g, '');
  const customQualified = customTicker
    ? customTicker.includes(':')
      ? customTicker
      : `HOSE:${customTicker}`
    : '';
  const exactMatchExists = instruments.some(
    (item) =>
      item.symbol === customQualified ||
      extractTicker(item.symbol) === customTicker
  );

  const handleToggleAndSubscribe = (symbol: string) => {
    if (watchedSymbols.includes(symbol)) {
      removeSymbol(symbol);
      vpbankWsService.unsubscribe([symbol]);
    } else {
      addSymbol(symbol);
      vpbankWsService.subscribe([symbol]);
    }
  };

  const handleAddCustom = () => {
    if (!customQualified) {
      return;
    }
    addSymbol(customQualified);
    vpbankWsService.subscribe([customQualified]);
    router.back();
  };

  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      style={[styles.safe, { backgroundColor: palette.bg.primary }]}
    >
      <View
        style={[
          styles.header,
          { borderBottomColor: palette.border.subtle },
        ]}
      >
        <Text style={[styles.title, { color: palette.text.primary }]}>
          + Thêm mã vào Watchlist
        </Text>
        <Pressable onPress={() => router.back()} hitSlop={10}>
          <X size={20} color={palette.text.secondary} />
        </Pressable>
      </View>

      <View style={styles.searchWrap}>
        <SearchInput
          value={query}
          onChangeText={setQuery}
          placeholder="Nhập mã (VD: VPB, HPG, VNM)..."
        />

        {customTicker.length >= 2 && !exactMatchExists ? (
          <Pressable
            onPress={handleAddCustom}
            style={[
              styles.customRow,
              {
                backgroundColor: palette.accent.brandSoft,
                borderColor: palette.accent.brand,
              },
            ]}
          >
            <Plus size={16} color={palette.accent.brand} />
            <Text
              style={[styles.customText, { color: palette.accent.brand }]}
            >
              Thêm &amp; theo dõi trực tuyến mã &ldquo;{customQualified}&rdquo;
            </Text>
          </Pressable>
        ) : null}
      </View>

      <FlashList
        data={instruments}
        keyExtractor={(item) => item.symbol}
        renderItem={({ item }) => {
          const added = watchedSymbols.includes(item.symbol);
          return (
            <Pressable
              onPress={() => handleToggleAndSubscribe(item.symbol)}
              style={[
                styles.itemRow,
                {
                  backgroundColor: palette.bg.surface,
                  borderBottomColor: palette.border.subtle,
                },
              ]}
            >
              <SymbolAvatar
                symbol={item.symbol}
                exchange={item.exchange_code}
                size={36}
              />
              <View style={styles.itemInfo}>
                <View style={styles.titleRow}>
                  <Text
                    style={[styles.ticker, { color: palette.text.primary }]}
                  >
                    {extractTicker(item.symbol)}
                  </Text>
                  <ExchangeTag exchange={item.exchange_code} />
                </View>
                <Text
                  style={[styles.company, { color: palette.text.secondary }]}
                  numberOfLines={1}
                >
                  {item.company_name}
                </Text>
              </View>

              <Card
                style={[
                  styles.statusBtn,
                  {
                    backgroundColor: added
                      ? palette.stock.upBg
                      : palette.accent.brandSoft,
                    borderColor: added
                      ? palette.stock.up
                      : palette.accent.brand,
                    padding: 0,
                  },
                ]}
              >
                {added ? (
                  <Check size={15} color={palette.stock.up} />
                ) : (
                  <Plus size={15} color={palette.accent.brand} />
                )}
              </Card>
            </Pressable>
          );
        }}
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <StateEmptyError
              mode="empty"
              title="Không thấy mã trong danh mục"
              description={
                customTicker.length >= 2
                  ? `Chọn "Thêm & theo dõi trực tuyến" ở trên để theo dõi mã ${customQualified}.`
                  : 'Nhập mã chứng khoán để tìm kiếm hoặc thêm vào danh sách theo dõi trực tuyến.'
              }
            />
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  title: { fontSize: typography.sizes.lg, fontWeight: '800' },
  searchWrap: {
    padding: spacing.lg,
    gap: spacing.sm,
  },
  customRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  customText: {
    fontSize: typography.sizes.sm,
    fontWeight: '700',
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  itemInfo: {
    flex: 1,
    gap: 2,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  ticker: {
    fontSize: typography.sizes.md,
    fontWeight: '800',
  },
  company: {
    fontSize: typography.sizes.xs,
  },
  statusBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyWrap: {
    padding: spacing.lg,
  },
});
