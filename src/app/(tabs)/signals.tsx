import { useRouter } from 'expo-router';
import { Bell, Search, Star } from 'lucide-react-native';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  AnalysisCompactChart,
  CorporateActionCalendar,
  CorporateActionCard,
  ExchangeTag,
  FinancialBarChart,
  FinancialMetricsGrid,
  FundamentalScoreBadges,
  FundamentalsSummaryCard,
  NUMERIC_FONT_MULTIPLIER,
  NewsTickerCard,
  OrderBookWidget,
  PercentBadge,
  PriceAlertBuilder,
  PriceBadge,
  RightsIssueCard,
  SignalTag,
  SymbolAvatar,
  TEXT_FONT_MULTIPLIER,
  TechnicalSignalCard,
  TimeAndSalesFeed,
  WidgetErrorBoundary,
  formatCompactVolume,
  formatStockPrice,
  normalizeExchangeCode,
  radius,
  spacing,
  tabularNumsStyle,
  touchTarget,
  type CandleDatum,
  type ChartMarkerItem,
  type TechnicalIndicatorKey,
  typeScale,
  useMarketColors,
  useSemanticTokens,
} from '@/components';
import { HStack } from '@/components/ui/hstack';
import { Text } from '@/components/ui/text';
import {
  Toast,
  ToastDescription,
  ToastTitle,
  useToast,
} from '@/components/ui/toast';
import { VStack } from '@/components/ui/vstack';
import {
  MOCK_CORPORATE_ACTION_CARDS,
  getMockFinancialBars,
  getMockFinancialMetrics,
  getMockFundamentalBadges,
  getMockFundamentalPeriods,
  getMockOhlcvBarsForTimeframe,
  getMockOrderBookForSymbol,
  getMockTimeAndSalesForSymbol,
} from '@/data';
import { SearchAndNotificationModals } from '@/features/SearchAndNotificationModals';
import { useFinPulseMockStore } from '@/store';

export default function AnalysisAndSignalsTabScreen() {
  const router = useRouter();
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();
  const toast = useToast();

  const selectedSymbol = useFinPulseMockStore((s) => s.selectedSymbol);
  const sessionPhase = useFinPulseMockStore((s) => s.sessionPhase);
  const tickers = useFinPulseMockStore((s) => s.tickers);
  const tradesBySymbol = useFinPulseMockStore((s) => s.tradesBySymbol);
  const signals = useFinPulseMockStore((s) => s.signals);
  const news = useFinPulseMockStore((s) => s.news);
  const corporateEvents = useFinPulseMockStore((s) => s.corporateEvents);
  const rightsIssues = useFinPulseMockStore((s) => s.rightsIssues);
  const notifications = useFinPulseMockStore((s) => s.notifications);
  const chartTimeframe = useFinPulseMockStore((s) => s.chartTimeframe);
  const chartIndicatorsBySymbol = useFinPulseMockStore(
    (s) => s.chartIndicatorsBySymbol
  );

  const selectSymbol = useFinPulseMockStore((s) => s.selectSymbol);
  const openChartSymbol = useFinPulseMockStore((s) => s.openChartSymbol);
  const setChartTimeframe = useFinPulseMockStore((s) => s.setChartTimeframe);
  const toggleChartIndicator = useFinPulseMockStore(
    (s) => s.toggleChartIndicator
  );
  const handleOpenChart = (symbol: string) => {
    selectSymbol(symbol);
    openChartSymbol(symbol);
    router.push({
      pathname: '/chart/[symbol]',
      params: { symbol },
    });
  };
  const toggleWatchlistSymbol = useFinPulseMockStore(
    (s) => s.toggleWatchlistSymbol
  );
  const prepareOrderDraft = useFinPulseMockStore((s) => s.prepareOrderDraft);
  const createPriceAlert = useFinPulseMockStore((s) => s.createPriceAlert);
  const registerRightsIssue = useFinPulseMockStore(
    (s) => s.registerRightsIssue
  );

  const [showAiMarkers, setShowAiMarkers] = useState(false);
  const [orderBookLevels, setOrderBookLevels] = useState<3 | 10>(3);
  const [finPeriodMode, setFinPeriodMode] = useState<'quarter' | 'annual'>(
    'quarter'
  );
  const [searchVisible, setSearchVisible] = useState(false);
  const [notificationsVisible, setNotificationsVisible] = useState(false);
  const [alertVisible, setAlertVisible] = useState(false);

  const activeTicker = useMemo(
    () => tickers.find((t) => t.symbol === selectedSymbol) ?? tickers[0],
    [tickers, selectedSymbol]
  );

  const exchange = normalizeExchangeCode(activeTicker?.exchange);
  const currentPrice = Number(
    activeTicker?.price ?? activeTicker?.refPrice ?? 50_000
  );
  const refPrice = Number(activeTicker?.refPrice ?? currentPrice);
  const ceilPrice = Number(activeTicker?.ceilPrice ?? currentPrice);
  const floorPrice = Number(activeTicker?.floorPrice ?? currentPrice);
  const volumeNum = Number(activeTicker?.volume ?? 0);

  const activeIndicators =
    chartIndicatorsBySymbol[activeTicker.symbol] ?? ['MA'];

  // Keep base OHLCV bars stable per (symbol, timeframe) so live price updates use series.update()
  const seedBarPriceRef = useRef(currentPrice);
  useEffect(() => {
    seedBarPriceRef.current = currentPrice;
  }, [activeTicker.symbol, chartTimeframe]);

  const candles = useMemo(
    () =>
      getMockOhlcvBarsForTimeframe(
        activeTicker.symbol,
        seedBarPriceRef.current,
        exchange,
        chartTimeframe
      ),
    [activeTicker.symbol, exchange, chartTimeframe]
  );

  const latestTick = useMemo<CandleDatum | null>(() => {
    const last = candles[candles.length - 1];
    if (!last) return null;
    return {
      time: last.time,
      open: last.open,
      high: Math.max(last.high, currentPrice),
      low: Math.min(last.low, currentPrice),
      close: currentPrice,
      volume: Math.max(last.volume, volumeNum > 0 ? volumeNum : last.volume),
      isComplete: false,
    };
  }, [candles, currentPrice, volumeNum]);

  const aiMarkers = useMemo<ChartMarkerItem[]>(() => {
    if (candles.length < 10) return [];
    const len = candles.length;
    return [
      {
        time: candles[Math.max(1, len - 18)].time,
        side: 'BUY',
        text: 'AI MUA',
      },
      {
        time: candles[Math.max(2, len - 10)].time,
        side: 'SELL',
        text: 'AI BÁN',
      },
      {
        time: candles[Math.max(3, len - 4)].time,
        side: 'BUY',
        text: 'AI MUA',
      },
    ];
  }, [candles]);

  const orderBook = useMemo(
    () =>
      getMockOrderBookForSymbol({
        symbol: activeTicker.symbol,
        exchange,
        refPrice,
        currentPrice,
        levelsCount: orderBookLevels,
      }),
    [activeTicker.symbol, exchange, refPrice, currentPrice, orderBookLevels]
  );

  const tradeFeed = useMemo(
    () =>
      tradesBySymbol[activeTicker.symbol] ??
      getMockTimeAndSalesForSymbol({
        symbol: activeTicker.symbol,
        exchange,
        refPrice,
        currentPrice,
      }),
    [tradesBySymbol, activeTicker.symbol, exchange, refPrice, currentPrice]
  );

  const financialMetrics = useMemo(
    () => getMockFinancialMetrics(activeTicker.symbol),
    [activeTicker.symbol]
  );
  const financialBars = useMemo(
    () => getMockFinancialBars(activeTicker.symbol),
    [activeTicker.symbol]
  );
  const fundamentalPeriods = useMemo(
    () => getMockFundamentalPeriods(activeTicker.symbol),
    [activeTicker.symbol]
  );
  const fundamentalBadges = useMemo(
    () => getMockFundamentalBadges(activeTicker.symbol),
    [activeTicker.symbol]
  );

  const matchingSignal = useMemo(
    () =>
      signals.find((s) => s.symbol === activeTicker.symbol) ?? signals[0],
    [signals, activeTicker.symbol]
  );

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const showToast = (title: string, description: string) => {
    toast.show({
      placement: 'top',
      duration: 2400,
      render: ({ id }) => (
        <Toast
          nativeID={`toast-an-${id}`}
          action="success"
          variant="solid"
          style={{
            backgroundColor: tokens.bgSurface,
            borderColor: marketColors.up,
            borderWidth: 1,
          }}
        >
          <ToastTitle style={{ color: tokens.textPrimary }}>{title}</ToastTitle>
          <ToastDescription style={{ color: tokens.textSecondary }}>
            {description}
          </ToastDescription>
        </Toast>
      ),
    });
  };

  const toggleIndicator = (ind: TechnicalIndicatorKey) => {
    toggleChartIndicator(activeTicker.symbol, ind);
  };

  const handleExpandFullscreenChart = () => {
    openChartSymbol(activeTicker.symbol);
    router.push({
      pathname: '/chart/[symbol]',
      params: {
        symbol: activeTicker.symbol,
        timeframe: chartTimeframe,
        indicators: activeIndicators.join(','),
      },
    });
  };

  const sectionDividerBg =
    tokens.mode === 'light' ? tokens.bgElevated : tokens.bgPrimary;

  const renderSectionDivider = () => (
    <View
      style={[styles.sectionDivider, { backgroundColor: sectionDividerBg }]}
    />
  );

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.screen, { backgroundColor: tokens.bgSurface }]}
    >
      {/* Top Symbol Control Bar */}
      <View
        style={[
          styles.topBar,
          {
            backgroundColor: tokens.bgSurface,
            borderBottomColor: tokens.borderSubtle,
          },
        ]}
      >
        <HStack className="items-center justify-between gap-2">
          <Pressable
            onPress={() => setSearchVisible(true)}
            style={[
              styles.symbolPill,
              {
                backgroundColor: tokens.bgElevated,
                borderColor: tokens.borderSubtle,
              },
            ]}
          >
            <SymbolAvatar
              symbol={activeTicker.symbol}
              exchange={exchange}
              sector={activeTicker.sector}
              size={30}
            />
            <VStack className="flex-1">
              <HStack className="items-center gap-1.5">
                <Text
                  style={[
                    typeScale.subtitle,
                    { color: tokens.textPrimary, fontWeight: '800' },
                  ]}
                  numberOfLines={1}
                >
                  {activeTicker.ticker}
                </Text>
                <ExchangeTag exchange={exchange} />
              </HStack>
              <Text
                style={[typeScale.micro, { color: tokens.textMuted }]}
                numberOfLines={1}
              >
                {activeTicker.companyName}
              </Text>
            </VStack>
            <Search size={16} color={tokens.brand} />
          </Pressable>

          <HStack className="items-center gap-1.5">
            <Pressable
              onPress={() => toggleWatchlistSymbol(activeTicker.symbol)}
              style={[
                styles.iconBtn,
                {
                  backgroundColor: activeTicker.isWatched
                    ? tokens.brandSoft
                    : tokens.bgElevated,
                  borderColor: activeTicker.isWatched
                    ? tokens.brand
                    : tokens.borderSubtle,
                },
              ]}
              accessibilityLabel="Theo dõi Watchlist"
            >
              <Star
                size={17}
                color={
                  activeTicker.isWatched ? tokens.brand : tokens.textMuted
                }
                fill={activeTicker.isWatched ? tokens.brand : 'transparent'}
              />
            </Pressable>

            <Pressable
              onPress={() => setAlertVisible(true)}
              style={[
                styles.iconBtn,
                {
                  backgroundColor: tokens.bgElevated,
                  borderColor: tokens.borderSubtle,
                },
              ]}
              accessibilityLabel="Cảnh báo giá"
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
          </HStack>
        </HStack>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Section 1: Khối tổng quan giá & thông số phiên (phẳng, không card bọc) */}
        <View style={styles.sectionBlock}>
          <HStack className="items-center justify-between gap-2">
            <PriceBadge
              price={activeTicker.price}
              refPrice={refPrice}
              ceilPrice={ceilPrice}
              floorPrice={floorPrice}
              change={activeTicker.change}
              changePercent={activeTicker.changePercent}
              size="lg"
              showChangePill
            />

            <VStack className="items-end gap-1.5">
              {matchingSignal ? (
                <SignalTag action={matchingSignal.action} size="md" />
              ) : null}
              <PercentBadge percent={activeTicker.changePercent} size="sm" />
            </VStack>
          </HStack>

          <View
            style={[
              styles.overviewMetricsRow,
              { borderTopColor: tokens.borderSubtle },
            ]}
          >
            {[
              {
                key: 'ceil',
                label: 'Trần',
                value: formatStockPrice(ceilPrice),
                color: marketColors.ceil,
              },
              {
                key: 'ref',
                label: 'Tham chiếu',
                value: formatStockPrice(refPrice),
                color: marketColors.ref,
              },
              {
                key: 'floor',
                label: 'Sàn',
                value: formatStockPrice(floorPrice),
                color: marketColors.floor,
              },
              {
                key: 'volume',
                label: 'Khối lượng',
                value: formatCompactVolume(volumeNum),
                color: tokens.textPrimary,
              },
            ].map((metric, idx) => (
              <React.Fragment key={metric.key}>
                {idx > 0 ? (
                  <View
                    style={[
                      styles.overviewMetricDivider,
                      { backgroundColor: tokens.borderSubtle },
                    ]}
                  />
                ) : null}
                <View style={styles.overviewMetricCol}>
                  <Text
                    style={[
                      typeScale.micro,
                      {
                        color: tokens.textMuted,
                        fontWeight: '600',
                        textAlign: 'center',
                      },
                    ]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.85}
                    maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                  >
                    {metric.label}
                  </Text>
                  <Text
                    style={[
                      styles.overviewMetricValue,
                      tabularNumsStyle,
                      { color: metric.color },
                    ]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.82}
                    maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
                  >
                    {metric.value}
                  </Text>
                </View>
              </React.Fragment>
            ))}
          </View>
        </View>

        {renderSectionDivider()}

        {/* Section 2: Biểu đồ kỹ thuật Phân tích (AnalysisCompactChart - không có thanh vẽ trái) */}
        <View style={styles.sectionBlock}>
          <WidgetErrorBoundary title="Biểu đồ đang gặp sự cố">
            <AnalysisCompactChart
              symbol={activeTicker.symbol}
              exchange={exchange}
              sessionPhase={sessionPhase}
              bars={candles}
              latestTick={latestTick}
              referencePrice={refPrice}
              ceilPrice={ceilPrice}
              floorPrice={floorPrice}
              timeframe={chartTimeframe}
              onSelectTimeframe={setChartTimeframe}
              activeIndicators={activeIndicators}
              onToggleIndicator={toggleIndicator}
              markers={aiMarkers}
              showAiMarkers={showAiMarkers}
              onToggleAiMarkers={setShowAiMarkers}
              onExpandFullscreen={handleExpandFullscreenChart}
              height={320}
            />
          </WidgetErrorBoundary>
        </View>

        {renderSectionDivider()}

        {/* Section 3: Sổ lệnh & Khớp lệnh (phẳng hoàn toàn, hairline 1px) */}
        <View style={styles.sectionBlock}>
          <VStack className="gap-3">
            <HStack className="items-center justify-between">
              <Text
                style={[
                  typeScale.subtitle,
                  { color: tokens.textPrimary, fontWeight: '800' },
                ]}
              >
                Sổ lệnh & Khớp lệnh
              </Text>

              <Pressable
                onPress={() => setOrderBookLevels((lv) => (lv === 3 ? 10 : 3))}
                style={[
                  styles.pillBtn,
                  {
                    backgroundColor: tokens.bgElevated,
                    borderColor: tokens.borderSubtle,
                  },
                ]}
              >
                <Text
                  style={[
                    typeScale.micro,
                    { color: tokens.brand, fontWeight: '700' },
                  ]}
                >
                  {orderBookLevels === 3 ? 'Mở rộng 10 bước' : 'Thu gọn 3 bước'}
                </Text>
              </Pressable>
            </HStack>

            <OrderBookWidget
              key={`${activeTicker.symbol}-${orderBookLevels}`}
              data={orderBook}
              refPrice={refPrice}
              ceilPrice={ceilPrice}
              floorPrice={floorPrice}
              defaultLevels={orderBookLevels}
              variant="flat"
              onSelectPrice={(price, side) => {
                prepareOrderDraft({
                  symbol: activeTicker.symbol,
                  side,
                  price,
                });
                router.push('/(tabs)/trade');
              }}
            />

            <View
              style={[
                styles.innerHairlineBlock,
                { borderTopColor: tokens.borderSubtle },
              ]}
            >
              <TimeAndSalesFeed
                trades={tradeFeed}
                refPrice={refPrice}
                ceilPrice={ceilPrice}
                floorPrice={floorPrice}
                maxItems={12}
                variant="flat"
              />
            </View>
          </VStack>
        </View>

        {renderSectionDivider()}

        {/* Section 4: Tín hiệu kỹ thuật đa mã */}
        <View style={styles.sectionBlock}>
          <Text
            style={[
              typeScale.subtitle,
              {
                color: tokens.textPrimary,
                fontWeight: '800',
                marginBottom: spacing.xs,
              },
            ]}
          >
            Tín hiệu kỹ thuật đa mã
          </Text>
          {signals.map((sig, idx) => (
            <View
              key={sig.symbol ?? idx}
              style={
                idx < signals.length - 1
                  ? [
                      styles.listItemHairline,
                      { borderBottomColor: tokens.borderSubtle },
                    ]
                  : undefined
              }
            >
              <TechnicalSignalCard
                data={sig}
                variant="flat"
                onPress={() => {
                  if (sig.symbol) handleOpenChart(sig.symbol);
                }}
              />
            </View>
          ))}
        </View>

        {renderSectionDivider()}

        {/* Section 5: Chỉ số tài chính */}
        <View style={styles.sectionBlock}>
          <FinancialMetricsGrid
            metrics={financialMetrics}
            title={`Chỉ số tài chính · ${activeTicker.ticker}`}
            asOf="2026-12-14"
            variant="flat"
            detailNotes={[
              {
                id: 'pe',
                title: 'P/E & Định giá',
                content:
                  'P/E tính theo EPS 4 quý gần nhất. Room ngoại được cập nhật theo sở hữu nước ngoài tối đa tại VSD.',
              },
            ]}
          />
        </View>

        {renderSectionDivider()}

        {/* Section 6: Kết quả kinh doanh & Báo cáo tài chính */}
        <View style={styles.sectionBlock}>
          <VStack className="gap-3">
            <HStack className="items-center justify-between">
              <Text
                style={[
                  typeScale.subtitle,
                  { color: tokens.textPrimary, fontWeight: '800' },
                ]}
              >
                Kết quả kinh doanh
              </Text>
              <HStack className="gap-1.5">
                {(
                  [
                    { id: 'quarter', label: 'Theo Quý' },
                    { id: 'annual', label: 'Theo Năm' },
                  ] as const
                ).map((opt) => {
                  const active = finPeriodMode === opt.id;
                  return (
                    <Pressable
                      key={opt.id}
                      onPress={() => setFinPeriodMode(opt.id)}
                      style={[
                        styles.pillBtn,
                        {
                          backgroundColor: active
                            ? tokens.brand
                            : tokens.bgElevated,
                          borderColor: active
                            ? tokens.brand
                            : tokens.borderSubtle,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          typeScale.micro,
                          {
                            color: active ? '#FFFFFF' : tokens.textSecondary,
                            fontWeight: '700',
                          },
                        ]}
                      >
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </HStack>
            </HStack>

            <FinancialBarChart
              data={
                finPeriodMode === 'quarter'
                  ? financialBars.quarterly
                  : financialBars.annual
              }
              title={`Doanh thu & LNST (${finPeriodMode === 'quarter' ? 'Quý' : 'Năm'})`}
              variant="flat"
            />

            <FundamentalScoreBadges badges={fundamentalBadges} />

            <View
              style={[
                styles.innerHairlineBlock,
                { borderTopColor: tokens.borderSubtle },
              ]}
            >
              <FundamentalsSummaryCard
                periods={fundamentalPeriods}
                periodType={finPeriodMode}
                onChangePeriodType={setFinPeriodMode}
                variant="flat"
              />
            </View>
          </VStack>
        </View>

        {renderSectionDivider()}

        {/* Section 7: Tin tức & Lịch sự kiện */}
        <View style={styles.sectionBlock}>
          <Text
            style={[
              typeScale.subtitle,
              {
                color: tokens.textPrimary,
                fontWeight: '800',
                marginBottom: spacing.xs,
              },
            ]}
          >
            Tin tức & Lịch sự kiện
          </Text>

          {news.map((article, idx) => (
            <View
              key={article.id}
              style={
                idx < news.length - 1
                  ? [
                      styles.listItemHairline,
                      { borderBottomColor: tokens.borderSubtle },
                    ]
                  : undefined
              }
            >
              <NewsTickerCard
                article={article}
                variant="flat"
                onPressSymbol={handleOpenChart}
              />
            </View>
          ))}

          <View
            style={[
              styles.innerHairlineBlock,
              { borderTopColor: tokens.borderSubtle, marginTop: spacing.xs },
            ]}
          >
            <CorporateActionCalendar
              events={corporateEvents}
              monthLabel="Tháng 12/2026"
              variant="flat"
              onSelectSymbol={handleOpenChart}
            />
          </View>

          <View
            style={[
              styles.innerHairlineBlock,
              { borderTopColor: tokens.borderSubtle, marginTop: spacing.sm },
            ]}
          >
            {MOCK_CORPORATE_ACTION_CARDS.map((ca, idx) => (
              <View
                key={ca.actionId}
                style={
                  idx < MOCK_CORPORATE_ACTION_CARDS.length - 1
                    ? [
                        styles.listItemHairline,
                        { borderBottomColor: tokens.borderSubtle },
                      ]
                    : undefined
                }
              >
                <CorporateActionCard
                  item={ca}
                  variant="flat"
                  onPressSymbol={handleOpenChart}
                />
              </View>
            ))}
          </View>
        </View>

        {renderSectionDivider()}

        {/* Section 8: Thực hiện quyền mua cổ phiếu */}
        <View style={styles.sectionBlock}>
          <Text
            style={[
              typeScale.subtitle,
              {
                color: tokens.textPrimary,
                fontWeight: '800',
                marginBottom: spacing.xs,
              },
            ]}
          >
            Thực hiện quyền mua cổ phiếu
          </Text>
          {rightsIssues.map((ri, idx) => (
            <View
              key={ri.id}
              style={
                idx < rightsIssues.length - 1
                  ? [
                      styles.listItemHairline,
                      { borderBottomColor: tokens.borderSubtle },
                    ]
                  : undefined
              }
            >
              <RightsIssueCard
                item={ri}
                variant="flat"
                onConfirmRegister={(itemId, qty) => {
                  registerRightsIssue(itemId, qty);
                  showToast(
                    'Đăng ký quyền mua thành công',
                    `Đã xác nhận đăng ký ${qty.toLocaleString('en-US')} cổ phiếu phát hành thêm.`
                  );
                }}
              />
            </View>
          ))}
        </View>
      </ScrollView>

      <PriceAlertBuilder
        visible={alertVisible}
        symbol={activeTicker.symbol}
        onClose={() => setAlertVisible(false)}
        onSave={(cfg) => {
          createPriceAlert(cfg);
          setAlertVisible(false);
          showToast(
            'Đã lưu cảnh báo giá',
            `${activeTicker.ticker} (${cfg.condition}) đã đẩy vào Trung tâm Thông báo.`
          );
        }}
      />

      <SearchAndNotificationModals
        searchVisible={searchVisible}
        onCloseSearch={() => setSearchVisible(false)}
        notificationsVisible={notificationsVisible}
        onCloseNotifications={() => setNotificationsVisible(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  topBar: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 2,
    borderBottomWidth: 1,
  },
  symbolPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    minHeight: touchTarget.minHeight,
  },
  iconBtn: {
    width: touchTarget.minWidth,
    height: touchTarget.minHeight,
    borderRadius: radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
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
  scrollContent: {
    paddingHorizontal: 0,
    paddingTop: 0,
    paddingBottom: spacing.xxxl,
  },
  sectionBlock: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
  },
  sectionDivider: {
    width: '100%',
    height: 8,
  },
  innerHairlineBlock: {
    borderTopWidth: 1,
    paddingTop: spacing.md,
  },
  listItemHairline: {
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  overviewMetricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    marginTop: 12,
    paddingTop: 12,
  },
  overviewMetricCol: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    paddingHorizontal: 3,
    gap: 2,
  },
  overviewMetricDivider: {
    width: 1,
    height: 26,
  },
  overviewMetricValue: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '800',
    textAlign: 'center',
  },
  pillBtn: {
    minHeight: touchTarget.minHeight,
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
