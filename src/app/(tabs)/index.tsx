import { useRouter } from 'expo-router';
import {
  Activity,
  ArrowDownToLine,
  ArrowUpFromLine,
  Bell,
  FileSpreadsheet,
  Gift,
  Headphones,
  Moon,
  Pause,
  Play,
  Search,
  ShieldCheck,
  Sun,
  Wallet,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

import {
  FilterChipBar,
  MarketBreadthBar,
  MarketHeatmap,
  MarketIndexTicker,
  QuickActionGrid,
  SessionStatusBanner,
  SwipeableRow,
  TickerRow,
  TopMoversCard,
  VirtualizedPriceList,
  WatchlistRow,
  WidgetErrorBoundary,
  radius,
  spacing,
  touchTarget,
  type FilterChipOption,
  type QuickActionItem,
  type SessionPhase,
  type TickerRowData,
  typeScale,
  useMarketColors,
  useSemanticTokens,
} from '@/components';
import { HStack } from '@/components/ui/hstack';
import { Text } from '@/components/ui/text';
import { VStack } from '@/components/ui/vstack';
import {
  MOCK_MARKET_BREADTH,
  MOCK_SECTOR_HEATMAP,
  MOCK_TOP_MOVERS,
  MOCK_VN30_SYMBOLS,
} from '@/data';
import {
  QuickActionsModalHost,
  type QuickActionModalKey,
} from '@/features/QuickActionsModalHost';
import { SearchAndNotificationModals } from '@/features/SearchAndNotificationModals';
import { useFinPulseMockStore, useThemeStore } from '@/store';

const FILTER_CHIPS: FilterChipOption[] = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'WATCHLIST', label: 'Watchlist' },
  { value: 'VN30', label: 'VN30' },
  { value: 'HOSE', label: 'HOSE' },
  { value: 'HNX', label: 'HNX' },
  { value: 'UPCOM', label: 'UPCOM' },
];

const SESSION_CYCLE: SessionPhase[] = [
  'CONTINUOUS',
  'BREAK',
  'CLOSED',
  'ATO',
  'ATC',
  'OFFLINE',
];

export default function MarketTabScreen() {
  const router = useRouter();
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();
  const insets = useSafeAreaInsets();
  const topCanvasBg =
    tokens.mode === 'light' ? tokens.bgElevated : tokens.bgPrimary;
  const bottomSheetPadding = Math.max(insets.bottom, 16) + 32;

  const themeMode = useThemeStore((s) => s.mode);
  const toggleTheme = useThemeStore((s) => s.toggleTheme);

  const marketIndices = useFinPulseMockStore((s) => s.marketIndices);
  const tickers = useFinPulseMockStore((s) => s.tickers);
  const sessionPhase = useFinPulseMockStore((s) => s.sessionPhase);
  const liveTickEnabled = useFinPulseMockStore((s) => s.liveTickEnabled);
  const notifications = useFinPulseMockStore((s) => s.notifications);

  const setSessionPhase = useFinPulseMockStore((s) => s.setSessionPhase);
  const toggleLiveTick = useFinPulseMockStore((s) => s.toggleLiveTick);
  const selectSymbol = useFinPulseMockStore((s) => s.selectSymbol);
  const openChartSymbol = useFinPulseMockStore((s) => s.openChartSymbol);
  const toggleWatchlistSymbol = useFinPulseMockStore(
    (s) => s.toggleWatchlistSymbol
  );
  const prepareOrderDraft = useFinPulseMockStore((s) => s.prepareOrderDraft);

  const [selectedFilter, setSelectedFilter] = useState<string>('ALL');
  const [selectedIndexCode, setSelectedIndexCode] = useState<string>('VN-INDEX');
  const [rowStyleMode, setRowStyleMode] = useState<'BOARD' | 'WATCHLIST'>('BOARD');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [searchVisible, setSearchVisible] = useState(false);
  const [notificationsVisible, setNotificationsVisible] = useState(false);
  const [activeQuickModal, setActiveQuickModal] =
    useState<QuickActionModalKey>(null);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const filteredTickers = useMemo(() => {
    switch (selectedFilter) {
      case 'WATCHLIST':
        return tickers.filter((t) => t.isWatched);
      case 'VN30':
        return tickers.filter((t) => MOCK_VN30_SYMBOLS.includes(t.symbol));
      case 'HOSE':
      case 'HNX':
      case 'UPCOM':
        return tickers.filter((t) => t.exchange === selectedFilter);
      default:
        return tickers;
    }
  }, [tickers, selectedFilter]);

  const quickActions: QuickActionItem[] = useMemo(
    () => [
      {
        id: 'DEPOSIT',
        label: 'Nộp tiền',
        icon: <ArrowDownToLine size={20} color={tokens.brand} />,
      },
      {
        id: 'WITHDRAW',
        label: 'Rút tiền',
        icon: <ArrowUpFromLine size={20} color={tokens.brand} />,
      },
      {
        id: 'CASH_ADVANCE',
        label: 'Ứng tiền',
        icon: <Wallet size={20} color={tokens.brand} />,
      },
      {
        id: 'SMART_OTP',
        label: 'SmartOTP',
        icon: <ShieldCheck size={20} color={tokens.brand} />,
      },
      {
        id: 'IPO_RIGHTS',
        label: 'IPO / Quyền',
        icon: <Gift size={20} color={tokens.brand} />,
      },
      {
        id: 'STATEMENTS',
        label: 'Sao kê',
        icon: <FileSpreadsheet size={20} color={tokens.brand} />,
      },
      {
        id: 'ALERTS',
        label: 'Cảnh báo',
        icon: <Bell size={20} color={tokens.brand} />,
      },
      {
        id: 'SUPPORT',
        label: 'Hỗ trợ',
        icon: <Headphones size={20} color={tokens.brand} />,
      },
    ],
    [tokens.brand]
  );

  const handleOpenSymbolDetail = (symbol: string) => {
    selectSymbol(symbol);
    openChartSymbol(symbol);
    router.push({
      pathname: '/chart/[symbol]',
      params: { symbol },
    });
  };

  const handleQuickAction = (actionId: string) => {
    if (actionId === 'IPO_RIGHTS') {
      router.push('/(tabs)/signals');
      return;
    }
    setActiveQuickModal(actionId as QuickActionModalKey);
  };

  const handleCycleSession = () => {
    const idx = SESSION_CYCLE.indexOf(sessionPhase);
    const next = SESSION_CYCLE[(idx + 1) % SESSION_CYCLE.length];
    setSessionPhase(next);
  };

  const renderTickerItem = ({ item }: { item: TickerRowData }) => {
    const priceNum = Number(item.price ?? item.refPrice ?? 0);
    return (
      <SwipeableRow
        leftActions={[
          {
            key: 'buy',
            label: 'Mua',
            tone: 'buy',
            onPress: () => {
              prepareOrderDraft({
                symbol: item.symbol,
                side: 'BUY',
                price: priceNum,
              });
              router.push('/(tabs)/trade');
            },
          },
        ]}
        rightActions={[
          {
            key: 'sell',
            label: 'Bán',
            tone: 'sell',
            onPress: () => {
              prepareOrderDraft({
                symbol: item.symbol,
                side: 'SELL',
                price: priceNum,
              });
              router.push('/(tabs)/trade');
            },
          },
          {
            key: 'watch',
            label: item.isWatched ? 'Bỏ TD' : 'Theo dõi',
            tone: 'brand',
            onPress: () => toggleWatchlistSymbol(item.symbol),
          },
        ]}
      >
        {selectedFilter === 'WATCHLIST' || rowStyleMode === 'WATCHLIST' ? (
          <WatchlistRow item={item} onPress={handleOpenSymbolDetail} />
        ) : (
          <TickerRow
            item={item}
            showSparklineSlot
            onPress={handleOpenSymbolDetail}
            onToggleWatchlist={toggleWatchlistSymbol}
          />
        )}
      </SwipeableRow>
    );
  };

  const listHeader = (
    <VStack>
      {/* Vùng 1: Top Canvas (xám nhạt ở Light mode / nền tối sâu ở Dark mode) */}
      <VStack
        style={[styles.topCanvasSection, { backgroundColor: topCanvasBg }]}
      >
        {sessionPhase !== 'CONTINUOUS' ? (
          <View style={styles.sectionPadX}>
            <SessionStatusBanner
              phase={sessionPhase}
              variant="banner"
              message={`Đang mô phỏng trạng thái phiên ${sessionPhase}. Bấm nút bên phải hoặc vào header để đổi lại phiên liên tục.`}
              onRetry={() => setSessionPhase('CONTINUOUS')}
            />
          </View>
        ) : null}

        <MarketIndexTicker
          indices={marketIndices}
          selectedCode={selectedIndexCode}
          onSelectIndex={(indexItem) => {
            setSelectedIndexCode(indexItem.code);
            openChartSymbol(indexItem.code);
            router.push({
              pathname: '/chart/[symbol]',
              params: { symbol: indexItem.code },
            });
          }}
        />

        <View style={styles.sectionPadX}>
          <MarketBreadthBar {...MOCK_MARKET_BREADTH} />
        </View>
      </VStack>

      {/* Vùng 2: Main Content Sheet liền mạch */}
      <VStack
        style={[
          styles.mainContentSheet,
          { backgroundColor: tokens.bgSurface },
        ]}
      >
        <View style={styles.quickActionsSection}>
          <QuickActionGrid
            items={quickActions}
            onPressAction={handleQuickAction}
          />
        </View>

        <TopMoversCard
          items={MOCK_TOP_MOVERS}
          variant="tabbed"
          onSelectSymbol={handleOpenSymbolDetail}
        />

        <VStack className="gap-3 px-4 pb-3">
          <WidgetErrorBoundary title="Bản đồ nhiệt tạm gián đoạn">
            <MarketHeatmap
              items={MOCK_SECTOR_HEATMAP}
              height={188}
              onSelectSymbol={handleOpenSymbolDetail}
            />
          </WidgetErrorBoundary>

          <HStack className="items-center justify-between pt-1">
            <Text
              style={[
                typeScale.subtitle,
                { color: tokens.textPrimary, fontWeight: '800' },
              ]}
            >
              Bảng giá thị trường ({filteredTickers.length})
            </Text>

            <Pressable
              onPress={() =>
                setRowStyleMode((m) => (m === 'BOARD' ? 'WATCHLIST' : 'BOARD'))
              }
              style={[
                styles.modeBadgeBtn,
                {
                  backgroundColor:
                    tokens.mode === 'light'
                      ? tokens.bgPrimary
                      : tokens.bgElevated,
                  borderColor: tokens.borderSubtle,
                },
              ]}
            >
              <Text
                style={[typeScale.micro, { color: tokens.brand, fontWeight: '700' }]}
              >
                {rowStyleMode === 'WATCHLIST'
                  ? 'Mẫu: WatchlistRow'
                  : 'Mẫu: TickerRow'}
              </Text>
            </Pressable>
          </HStack>

          <FilterChipBar
            options={FILTER_CHIPS}
            selectedValues={selectedFilter}
            onSelect={(val) => setSelectedFilter(val)}
            toggleChip={{
              label: 'Live 500ms',
              active: liveTickEnabled,
              onPress: toggleLiveTick,
            }}
          />
        </VStack>
      </VStack>
    </VStack>
  );

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.screen, { backgroundColor: topCanvasBg }]}
    >
      {/* Top Header (thuộc Vùng 1 Top Canvas) */}
      <VStack
        style={[
          styles.header,
          { backgroundColor: topCanvasBg },
        ]}
      >
        <HStack className="items-center justify-between gap-2">
          <HStack className="items-center gap-1.5 flex-1 min-w-0">
            <Text
              style={[
                typeScale.title,
                { color: tokens.textPrimary, fontWeight: '800', flexShrink: 1 },
              ]}
              numberOfLines={1}
            >
              FinPulse
            </Text>
            <Pressable onPress={handleCycleSession}>
              <SessionStatusBanner phase={sessionPhase} variant="compact" />
            </Pressable>
          </HStack>

          <HStack className="items-center gap-1.5">
            <Pressable
              onPress={toggleLiveTick}
              hitSlop={4}
              style={[
                styles.livePill,
                {
                  backgroundColor: liveTickEnabled
                    ? marketColors.upBg
                    : tokens.bgSurface,
                  borderColor: liveTickEnabled
                    ? marketColors.up
                    : tokens.borderSubtle,
                },
              ]}
              accessibilityLabel="Bật tắt Live Tick 500ms"
            >
              {liveTickEnabled ? (
                <Pause size={13} color={marketColors.up} />
              ) : (
                <Play size={13} color={tokens.brand} />
              )}
              <Activity
                size={13}
                color={liveTickEnabled ? marketColors.up : tokens.textMuted}
              />
              <Text
                style={[
                  typeScale.micro,
                  {
                    color: liveTickEnabled
                      ? marketColors.up
                      : tokens.textSecondary,
                    fontWeight: '700',
                  },
                ]}
              >
                {liveTickEnabled ? '500ms' : 'Tick'}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setSearchVisible(true)}
              hitSlop={4}
              style={[
                styles.iconBtn,
                {
                  backgroundColor: tokens.bgSurface,
                  borderColor: tokens.borderSubtle,
                },
              ]}
              accessibilityLabel="Mở tìm kiếm"
            >
              <Search size={17} color={tokens.textPrimary} />
            </Pressable>

            <Pressable
              onPress={() => setNotificationsVisible(true)}
              hitSlop={4}
              style={[
                styles.iconBtn,
                {
                  backgroundColor: tokens.bgSurface,
                  borderColor: tokens.borderSubtle,
                },
              ]}
              accessibilityLabel="Mở thông báo"
            >
              <Bell size={18} color={tokens.textPrimary} />
              {unreadCount > 0 ? (
                <View
                  pointerEvents="none"
                  style={[
                    styles.notiBadge,
                    {
                      backgroundColor: marketColors.down,
                      borderColor: tokens.bgSurface,
                    },
                  ]}
                >
                  <Text style={styles.notiBadgeText} maxFontSizeMultiplier={1.1}>
                    {unreadCount > 9 ? '9+' : String(unreadCount)}
                  </Text>
                </View>
              ) : null}
            </Pressable>

            <Pressable
              onPress={toggleTheme}
              style={[
                styles.iconBtn,
                {
                  backgroundColor: tokens.bgSurface,
                  borderColor: tokens.borderSubtle,
                },
              ]}
              accessibilityLabel="Đổi giao diện Sáng Tối"
            >
              {themeMode === 'dark' ? (
                <Sun size={17} color={tokens.textPrimary} />
              ) : (
                <Moon size={17} color={tokens.textPrimary} />
              )}
            </Pressable>
          </HStack>
        </HStack>
      </VStack>

      <VirtualizedPriceList
        data={filteredTickers}
        renderItem={renderTickerItem}
        keyExtractor={(item) => item.symbol}
        ListHeaderComponent={listHeader}
        ListFooterComponent={<View style={{ height: bottomSheetPadding }} />}
        contentContainerStyle={styles.listContent}
        listFooterStyle={{ flexGrow: 1, backgroundColor: tokens.bgSurface }}
        listEmptyStyle={{ flexGrow: 1, backgroundColor: tokens.bgSurface }}
        isRefreshing={isRefreshing}
        onRefresh={() => {
          setIsRefreshing(true);
          setTimeout(() => setIsRefreshing(false), 350);
        }}
        emptyTitle={
          selectedFilter === 'WATCHLIST'
            ? 'Danh sách Watchlist đang trống'
            : 'Không tìm thấy mã phù hợp'
        }
        emptyDescription={
          selectedFilter === 'WATCHLIST'
            ? 'Vuốt trái trên bất kỳ cổ phiếu nào hoặc bấm biểu tượng sao để thêm vào Watchlist.'
            : 'Thử chọn bộ lọc sàn khác hoặc khôi phục về Tất cả.'
        }
        emptyActionLabel="Xem tất cả mã"
        onEmptyAction={() => setSelectedFilter('ALL')}
      />

      <SearchAndNotificationModals
        searchVisible={searchVisible}
        onCloseSearch={() => setSearchVisible(false)}
        notificationsVisible={notificationsVisible}
        onCloseNotifications={() => setNotificationsVisible(false)}
        onQuickFeature={(featId) => {
          if (featId === 'feat-vietqr') setActiveQuickModal('DEPOSIT');
          if (featId === 'feat-margin') router.push('/(tabs)/portfolio');
        }}
      />

      <QuickActionsModalHost
        activeModal={activeQuickModal}
        onClose={() => setActiveQuickModal(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
  },
  topCanvasSection: {
    gap: spacing.md,
    paddingTop: spacing.xs,
    paddingBottom: spacing.lg,
  },
  sectionPadX: {
    paddingHorizontal: spacing.lg,
  },
  mainContentSheet: {
    marginHorizontal: 0,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    gap: spacing.md,
  },
  quickActionsSection: {
    paddingTop: spacing.xl,
    paddingHorizontal: spacing.lg,
  },
  listContent: {
    flexGrow: 1,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    minHeight: 36,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  notiBadge: {
    position: 'absolute',
    top: -3,
    right: -3,
    minWidth: 17,
    height: 17,
    borderRadius: 999,
    borderWidth: 1.5,
    paddingHorizontal: 3.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notiBadgeText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    lineHeight: 11,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
  },
  modeBadgeBtn: {
    borderWidth: 1,
    borderRadius: radius.full,
    paddingHorizontal: 12,
    minHeight: touchTarget.minHeight,
    justifyContent: 'center',
  },
});
