import { useRouter } from 'expo-router';
import { X } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  GlobalSearchModal,
  NotificationCenter,
  radius,
  spacing,
  touchTarget,
  type GlobalSearchResultItem,
  typeScale,
  useSemanticTokens,
} from '@/components';
import { Text } from '@/components/ui/text';
import { MOCK_GLOBAL_SEARCH_RESULTS } from '@/data';
import { useFinPulseMockStore } from '@/store';

export interface SearchAndNotificationModalsProps {
  searchVisible: boolean;
  onCloseSearch: () => void;
  notificationsVisible: boolean;
  onCloseNotifications: () => void;
  onQuickFeature?: (featureId: string) => void;
}

/**
 * Shared stateful wrapper connecting GlobalSearchModal & NotificationCenter
 * directly to useFinPulseMockStore across Tab 1 & Tab 2.
 */
export function SearchAndNotificationModals({
  searchVisible,
  onCloseSearch,
  notificationsVisible,
  onCloseNotifications,
  onQuickFeature,
}: SearchAndNotificationModalsProps) {
  const router = useRouter();
  const tokens = useSemanticTokens();

  const tickers = useFinPulseMockStore((s) => s.tickers);
  const selectSymbol = useFinPulseMockStore((s) => s.selectSymbol);
  const openChartSymbol = useFinPulseMockStore((s) => s.openChartSymbol);
  const notifications = useFinPulseMockStore((s) => s.notifications);
  const markNotificationRead = useFinPulseMockStore(
    (s) => s.markNotificationRead
  );
  const markAllNotificationsRead = useFinPulseMockStore(
    (s) => s.markAllNotificationsRead
  );

  const [query, setQuery] = useState('');
  const [recentItems, setRecentItems] = useState<GlobalSearchResultItem[]>(() =>
    MOCK_GLOBAL_SEARCH_RESULTS.slice(0, 3)
  );

  const allItems = useMemo<GlobalSearchResultItem[]>(() => {
    const symbolItems: GlobalSearchResultItem[] = tickers.map((t) => ({
      id: t.symbol,
      type: 'SYMBOL',
      title: t.ticker,
      subtitle: t.companyName,
      exchange: t.exchange,
    }));
    const featureItems = MOCK_GLOBAL_SEARCH_RESULTS.filter(
      (i) => i.type === 'FEATURE'
    );
    return [...symbolItems, ...featureItems];
  }, [tickers]);

  const filteredResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allItems;
    return allItems.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        (item.subtitle?.toLowerCase().includes(q) ?? false) ||
        item.id.toLowerCase().includes(q)
    );
  }, [allItems, query]);

  const handleSelectSearch = (item: GlobalSearchResultItem) => {
    setRecentItems((prev) =>
      [item, ...prev.filter((x) => x.id !== item.id)].slice(0, 5)
    );
    onCloseSearch();
    setQuery('');

    if (item.type === 'SYMBOL') {
      selectSymbol(item.id);
      openChartSymbol(item.id);
      router.push({
        pathname: '/chart/[symbol]',
        params: { symbol: item.id },
      });
      return;
    }

    if (item.id === 'feat-order-ticket') {
      router.push('/(tabs)/trade');
      return;
    }

    if (onQuickFeature) {
      onQuickFeature(item.id);
    } else {
      router.push('/(tabs)/portfolio');
    }
  };

  return (
    <>
      <GlobalSearchModal
        visible={searchVisible}
        query={query}
        onChangeQuery={setQuery}
        results={filteredResults}
        recentItems={recentItems}
        onSelectItem={handleSelectSearch}
        onClearRecent={() => setRecentItems([])}
        onClose={() => {
          setQuery('');
          onCloseSearch();
        }}
      />

      <Modal
        visible={notificationsVisible}
        animationType="slide"
        onRequestClose={onCloseNotifications}
      >
        <SafeAreaView
          style={[styles.modalRoot, { backgroundColor: tokens.bgPrimary }]}
        >
          <View
            style={[
              styles.modalHeader,
              {
                backgroundColor: tokens.bgSurface,
                borderBottomColor: tokens.borderSubtle,
              },
            ]}
          >
            <Text
              style={[
                typeScale.title,
                { color: tokens.textPrimary, fontWeight: '800' },
              ]}
            >
              Trung tâm Thông báo
            </Text>
            <Pressable
              onPress={onCloseNotifications}
              style={[
                styles.closeBtn,
                {
                  backgroundColor: tokens.bgElevated,
                  borderColor: tokens.borderSubtle,
                },
              ]}
              accessibilityLabel="Đóng thông báo"
            >
              <X size={18} color={tokens.textPrimary} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.notiBody}>
            <NotificationCenter
              items={notifications}
              onPressItem={(item) => {
                markNotificationRead(item.id);
                if (item.symbol) {
                  selectSymbol(item.symbol);
                  openChartSymbol(item.symbol);
                  onCloseNotifications();
                  router.push({
                    pathname: '/chart/[symbol]',
                    params: { symbol: item.symbol },
                  });
                }
              }}
              onMarkAllRead={markAllNotificationsRead}
            />
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  modalRoot: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  closeBtn: {
    width: touchTarget.minWidth,
    height: touchTarget.minHeight,
    borderRadius: radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notiBody: {
    padding: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
});
