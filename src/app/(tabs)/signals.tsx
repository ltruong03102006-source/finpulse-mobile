import { useRouter } from 'expo-router';
import { Bell, ChevronDown, Search, Star } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  CandlestickChart,
  CorporateActionCalendar,
  CorporateActionCard,
  DateTimeRangePicker,
  ExchangeTag,
  FinancialBarChart,
  FinancialMetricsGrid,
  FundamentalScoreBadges,
  FundamentalsSummaryCard,
  IndicatorToolbar,
  LineAreaChart,
  MetricTile,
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
  type DateTimeRangeValue,
  type TechnicalIndicatorKey,
  typeScale,
  useMarketColors,
  useSemanticTokens,
} from '@/components';
import {
  Actionsheet,
  ActionsheetBackdrop,
  ActionsheetContent,
  ActionsheetDragIndicator,
  ActionsheetDragIndicatorWrapper,
  ActionsheetScrollView,
} from '@/components/ui/actionsheet';
import { Badge, BadgeText } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Divider } from '@/components/ui/divider';
import { Heading } from '@/components/ui/heading';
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
  getMockIntradayLine,
  getMockOhlcvBarsForRange,
  getMockOhlcvBarsForTimeframe,
  getMockOrderBookForSymbol,
  getMockTimeAndSalesForSymbol,
} from '@/data';
import { SearchAndNotificationModals } from '@/features/SearchAndNotificationModals';
import { useFinPulseMockStore } from '@/store';

const INTRADAY_TIMEFRAMES = ['1m', '5m', '15m', '1H'] as const;
const LONGTERM_TIMEFRAMES = ['1D', '1W', '1M', '1Y'] as const;

function formatShortDateYY(date: Date): string {
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yy = String(date.getFullYear()).slice(-2);
  return `${dd}/${mm}/${yy}`;
}

function formatUtcPlus7Time(now: Date): string {
  const utcMs = now.getTime() + now.getTimezoneOffset() * 60_000;
  const vn = new Date(utcMs + 7 * 3_600_000);
  const hh = String(vn.getHours()).padStart(2, '0');
  const mm = String(vn.getMinutes()).padStart(2, '0');
  const ss = String(vn.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss} (UTC+7)`;
}

const LiveUtcPlus7Clock = React.memo(function LiveUtcPlus7Clock() {
  const tokens = useSemanticTokens();
  const [clockText, setClockText] = useState<string>(() =>
    formatUtcPlus7Time(new Date())
  );

  useEffect(() => {
    setClockText(formatUtcPlus7Time(new Date()));
    const timer = setInterval(() => {
      setClockText(formatUtcPlus7Time(new Date()));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <Text
      style={[
        typeScale.caption,
        tabularNumsStyle,
        { color: tokens.textSecondary, fontWeight: '600' },
      ]}
      numberOfLines={1}
      maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
    >
      {clockText}
    </Text>
  );
});

export default function AnalysisAndSignalsTabScreen() {
  const router = useRouter();
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();
  const toast = useToast();

  const selectedSymbol = useFinPulseMockStore((s) => s.selectedSymbol);
  const tickers = useFinPulseMockStore((s) => s.tickers);
  const tradesBySymbol = useFinPulseMockStore((s) => s.tradesBySymbol);
  const signals = useFinPulseMockStore((s) => s.signals);
  const news = useFinPulseMockStore((s) => s.news);
  const corporateEvents = useFinPulseMockStore((s) => s.corporateEvents);
  const rightsIssues = useFinPulseMockStore((s) => s.rightsIssues);
  const notifications = useFinPulseMockStore((s) => s.notifications);

  const selectSymbol = useFinPulseMockStore((s) => s.selectSymbol);
  const toggleWatchlistSymbol = useFinPulseMockStore(
    (s) => s.toggleWatchlistSymbol
  );
  const prepareOrderDraft = useFinPulseMockStore((s) => s.prepareOrderDraft);
  const createPriceAlert = useFinPulseMockStore((s) => s.createPriceAlert);
  const registerRightsIssue = useFinPulseMockStore(
    (s) => s.registerRightsIssue
  );

  const [chartType, setChartType] = useState<'CANDLE' | 'AREA'>('CANDLE');
  const [timeframe, setTimeframe] = useState<string>('1D');
  const [rangeMode, setRangeMode] = useState<'PRESET' | 'CUSTOM'>('PRESET');
  const [customRange, setCustomRange] = useState<DateTimeRangeValue>(() => {
    const now = new Date();
    return {
      start: new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() - 14,
        0,
        0,
        0,
        0
      ),
      end: new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate(),
        23,
        59,
        59,
        999
      ),
    };
  });
  const [rangeDropdownOpen, setRangeDropdownOpen] = useState(false);
  const todayMaxDate = useMemo(() => {
    const d = new Date();
    d.setHours(23, 59, 59, 999);
    return d;
  }, []);
  const [activeIndicators, setActiveIndicators] = useState<
    TechnicalIndicatorKey[]
  >(['MA']);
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

  const candles = useMemo(() => {
    if (rangeMode === 'CUSTOM') {
      return getMockOhlcvBarsForRange({
        symbol: activeTicker.symbol,
        fallbackPrice: currentPrice,
        exchange,
        fromDate: customRange.start,
        toDate: customRange.end,
      });
    }
    return getMockOhlcvBarsForTimeframe(
      activeTicker.symbol,
      currentPrice,
      exchange,
      timeframe
    );
  }, [
    activeTicker.symbol,
    currentPrice,
    exchange,
    rangeMode,
    customRange,
    timeframe,
  ]);

  const intradayLine = useMemo(() => {
    if (rangeMode === 'CUSTOM' && candles.length > 0) {
      return {
        refPrice: candles[0].open,
        points: candles.map((c) => ({
          label: `${c.time.slice(8, 10)}/${c.time.slice(5, 7)}`,
          value: c.close,
        })),
      };
    }
    return getMockIntradayLine(
      activeTicker.symbol,
      refPrice,
      exchange,
      currentPrice
    );
  }, [
    rangeMode,
    candles,
    activeTicker.symbol,
    refPrice,
    exchange,
    currentPrice,
  ]);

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
    setActiveIndicators((prev) =>
      prev.includes(ind) ? prev.filter((x) => x !== ind) : [...prev, ind]
    );
  };

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.screen, { backgroundColor: tokens.bgPrimary }]}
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
              <Bell size={17} color={tokens.textPrimary} />
              {unreadCount > 0 ? (
                <Badge
                  style={[
                    styles.notiBadge,
                    { backgroundColor: marketColors.down },
                  ]}
                >
                  <BadgeText style={styles.notiBadgeText}>
                    {unreadCount > 9 ? '9+' : String(unreadCount)}
                  </BadgeText>
                </Badge>
              ) : null}
            </Pressable>
          </HStack>
        </HStack>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Price & Reference Overview Card (PriceBadge, PercentBadge, SignalTag, MetricTile) */}
        <Card
          style={[
            styles.card,
            {
              backgroundColor: tokens.bgSurface,
              borderColor: tokens.borderSubtle,
            },
          ]}
        >
          <VStack className="gap-3">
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
                <PercentBadge
                  percent={activeTicker.changePercent}
                  size="sm"
                />
              </VStack>
            </HStack>

            <HStack className="gap-2">
              <MetricTile
                label="Trần"
                value={formatStockPrice(ceilPrice)}
                valueColor={marketColors.ceil}
              />
              <MetricTile
                label="Tham chiếu"
                value={formatStockPrice(refPrice)}
                valueColor={marketColors.ref}
              />
              <MetricTile
                label="Sàn"
                value={formatStockPrice(floorPrice)}
                valueColor={marketColors.floor}
              />
              <MetricTile
                label="Khối lượng"
                value={formatCompactVolume(volumeNum)}
              />
            </HStack>
          </VStack>
        </Card>

        {/* Chart Mode Switch + Timeframe Range Toolbar + Indicator Toolbar + Candlestick / LineArea */}
        <VStack className="gap-2">
          <HStack className="items-center justify-between gap-2">
            <Text
              style={[
                typeScale.subtitle,
                { color: tokens.textPrimary, fontWeight: '800', flexShrink: 1 },
              ]}
              numberOfLines={1}
            >
              {`Biểu đồ kỹ thuật (${rangeMode === 'CUSTOM' ? 'Tùy chỉnh' : timeframe})`}
            </Text>

            <HStack className="gap-1.5">
              {(
                [
                  { id: 'CANDLE', label: 'Nến OHLCV' },
                  { id: 'AREA', label: 'Đường trong ngày' },
                ] as const
              ).map((opt) => {
                const active = chartType === opt.id;
                return (
                  <Pressable
                    key={opt.id}
                    onPress={() => setChartType(opt.id)}
                    style={[
                      styles.pillBtn,
                      {
                        backgroundColor: active
                          ? tokens.brand
                          : tokens.bgSurface,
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

          {/* Toolbar 1 hàng ngang: Dropdown Trigger (trái) + Live Clock UTC+7 (phải) */}
          <HStack style={styles.chartToolbarRow}>
            <Pressable
              onPress={() => setRangeDropdownOpen(true)}
              style={[
                styles.rangeDropdownTrigger,
                {
                  backgroundColor: tokens.bgSurface,
                  borderColor: rangeDropdownOpen
                    ? tokens.brand
                    : tokens.borderSubtle,
                },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Chọn phạm vi thời gian biểu đồ"
            >
              <Text
                style={[
                  typeScale.caption,
                  tabularNumsStyle,
                  { color: tokens.textPrimary, fontWeight: '700' },
                ]}
                numberOfLines={1}
                maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
              >
                {rangeMode === 'CUSTOM'
                  ? `${formatShortDateYY(customRange.start)} - ${formatShortDateYY(customRange.end)}`
                  : `Phạm vi: ${timeframe}`}
              </Text>
              <ChevronDown size={15} color={tokens.textSecondary} />
            </Pressable>

            <LiveUtcPlus7Clock />
          </HStack>

          <WidgetErrorBoundary title="Biểu đồ đang gặp sự cố">
            {chartType === 'CANDLE' ? (
              <CandlestickChart
                bars={candles}
                height={250}
                activeIndicators={activeIndicators}
              />
            ) : (
              <Card
                style={[
                  styles.card,
                  {
                    backgroundColor: tokens.bgSurface,
                    borderColor: tokens.borderSubtle,
                  },
                ]}
              >
                <LineAreaChart
                  data={intradayLine.points}
                  referenceValue={intradayLine.refPrice}
                  height={210}
                  formatValue={(v) => formatStockPrice(v)}
                />
              </Card>
            )}
          </WidgetErrorBoundary>

          <IndicatorToolbar
            activeIndicators={activeIndicators}
            onToggle={toggleIndicator}
          />
        </VStack>

        {/* Deep Order Book (3/10 levels -> tap jumps to Tab 3 Trade) + Time & Sales Feed */}
        <VStack className="gap-2.5">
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
                  backgroundColor: tokens.bgSurface,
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
            onSelectPrice={(price, side) => {
              prepareOrderDraft({
                symbol: activeTicker.symbol,
                side,
                price,
              });
              router.push('/(tabs)/trade');
            }}
          />

          <TimeAndSalesFeed
            trades={tradeFeed}
            refPrice={refPrice}
            ceilPrice={ceilPrice}
            floorPrice={floorPrice}
            maxItems={12}
          />
        </VStack>

        {/* Signals List (BUY / SELL / HOLD / WATCH) */}
        <VStack className="gap-2">
          <Text
            style={[
              typeScale.subtitle,
              { color: tokens.textPrimary, fontWeight: '800' },
            ]}
          >
            Tín hiệu kỹ thuật đa mã
          </Text>
          {signals.map((sig, idx) => (
            <TechnicalSignalCard
              key={sig.symbol ?? idx}
              data={sig}
              onPress={() => {
                if (sig.symbol) selectSymbol(sig.symbol);
              }}
            />
          ))}
        </VStack>

        {/* Financial Metrics (with Popover) & Financial Bar Chart & Fundamentals */}
        <VStack className="gap-2.5">
          <FinancialMetricsGrid
            metrics={financialMetrics}
            title={`Chỉ số tài chính · ${activeTicker.ticker}`}
            asOf="2026-12-14"
            detailNotes={[
              {
                id: 'pe',
                title: 'P/E & Định giá',
                content:
                  'P/E tính theo EPS 4 quý gần nhất. Room ngoại được cập nhật theo sở hữu nước ngoài tối đa tại VSD.',
              },
            ]}
          />

          <HStack className="items-center justify-between pt-1">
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
                          : tokens.bgSurface,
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
          />

          <FundamentalScoreBadges badges={fundamentalBadges} />

          <FundamentalsSummaryCard
            periods={fundamentalPeriods}
            periodType={finPeriodMode}
            onChangePeriodType={setFinPeriodMode}
          />
        </VStack>

        {/* News, Corporate Action Calendar & Rights Issues */}
        <VStack className="gap-2.5">
          <Text
            style={[
              typeScale.subtitle,
              { color: tokens.textPrimary, fontWeight: '800' },
            ]}
          >
            Tin tức & Lịch sự kiện
          </Text>

          {news.map((article) => (
            <NewsTickerCard
              key={article.id}
              article={article}
              onPressSymbol={(sym) => selectSymbol(sym)}
            />
          ))}

          <CorporateActionCalendar
            events={corporateEvents}
            monthLabel="Tháng 12/2026"
            onSelectSymbol={(sym) => selectSymbol(sym)}
          />

          {MOCK_CORPORATE_ACTION_CARDS.map((ca) => (
            <CorporateActionCard
              key={ca.actionId}
              item={ca}
              onPressSymbol={(sym) => selectSymbol(sym)}
            />
          ))}

          <Text
            style={[
              typeScale.subtitle,
              { color: tokens.textPrimary, fontWeight: '800', marginTop: 4 },
            ]}
          >
            Thực hiện quyền mua cổ phiếu
          </Text>
          {rightsIssues.map((ri) => (
            <RightsIssueCard
              key={ri.id}
              item={ri}
              onConfirmRegister={(itemId, qty) => {
                registerRightsIssue(itemId, qty);
                showToast(
                  'Đăng ký quyền mua thành công',
                  `Đã xác nhận đăng ký ${qty.toLocaleString('en-US')} cổ phiếu phát hành thêm.`
                );
              }}
            />
          ))}
        </VStack>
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

      {/* Dropdown Bottom Sheet: Mốc nhanh + Khoảng ngày tùy chỉnh (DateTimeRangePicker) */}
      <Actionsheet
        isOpen={rangeDropdownOpen}
        onClose={() => setRangeDropdownOpen(false)}
      >
        <ActionsheetBackdrop />
        <ActionsheetContent
          style={[
            styles.rangeSheetContent,
            {
              backgroundColor: tokens.bgSurface,
              borderTopColor: tokens.borderSubtle,
            },
          ]}
        >
          <ActionsheetDragIndicatorWrapper>
            <ActionsheetDragIndicator
              style={{ backgroundColor: tokens.borderStrong }}
            />
          </ActionsheetDragIndicatorWrapper>

          <ActionsheetScrollView
            style={styles.rangeSheetScroll}
            showsVerticalScrollIndicator={false}
          >
            <VStack className="w-full gap-3 pb-4">
              <Heading
                size="md"
                style={{ color: tokens.textPrimary, fontWeight: '800' }}
              >
                Khung & phạm vi thời gian
              </Heading>

              {/* Phần 1 — Mốc nhanh (2 nhóm, lưới 4 cột x 2 hàng, so sánh === phân biệt hoa/thường) */}
              <VStack className="gap-2">
                <Text
                  style={[
                    typeScale.micro,
                    { color: tokens.textMuted, fontWeight: '700' },
                  ]}
                  maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                >
                  TRONG PHIÊN
                </Text>
                <HStack className="gap-2">
                  {INTRADAY_TIMEFRAMES.map((tf) => {
                    const active =
                      rangeMode === 'PRESET' && timeframe === tf;
                    return (
                      <Pressable
                        key={tf}
                        onPress={() => {
                          setTimeframe(tf);
                          setRangeMode('PRESET');
                          setRangeDropdownOpen(false);
                        }}
                        style={[
                          styles.presetGridBtn,
                          {
                            backgroundColor: active
                              ? tokens.brandSoft
                              : tokens.bgElevated,
                            borderColor: active
                              ? tokens.brand
                              : tokens.borderSubtle,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            typeScale.caption,
                            {
                              color: active
                                ? tokens.brand
                                : tokens.textPrimary,
                              fontWeight: active ? '800' : '600',
                            },
                          ]}
                          maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                        >
                          {tf}
                        </Text>
                      </Pressable>
                    );
                  })}
                </HStack>

                <Text
                  style={[
                    typeScale.micro,
                    {
                      color: tokens.textMuted,
                      fontWeight: '700',
                      marginTop: spacing.xs,
                    },
                  ]}
                  maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                >
                  DÀI HẠN
                </Text>
                <HStack className="gap-2">
                  {LONGTERM_TIMEFRAMES.map((tf) => {
                    const active =
                      rangeMode === 'PRESET' && timeframe === tf;
                    return (
                      <Pressable
                        key={tf}
                        onPress={() => {
                          setTimeframe(tf);
                          setRangeMode('PRESET');
                          setRangeDropdownOpen(false);
                        }}
                        style={[
                          styles.presetGridBtn,
                          {
                            backgroundColor: active
                              ? tokens.brandSoft
                              : tokens.bgElevated,
                            borderColor: active
                              ? tokens.brand
                              : tokens.borderSubtle,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            typeScale.caption,
                            {
                              color: active
                                ? tokens.brand
                                : tokens.textPrimary,
                              fontWeight: active ? '800' : '600',
                            },
                          ]}
                          maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                        >
                          {tf}
                        </Text>
                      </Pressable>
                    );
                  })}
                </HStack>
              </VStack>

              <Divider style={{ backgroundColor: tokens.borderSubtle }} />

              {/* Phần 2 — Chọn khoảng ngày tùy chỉnh qua DateTimeRangePicker */}
              <VStack className="gap-2">
                <HStack className="items-center justify-between">
                  <Text
                    style={[
                      typeScale.caption,
                      { color: tokens.textPrimary, fontWeight: '800' },
                    ]}
                    maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                  >
                    Chọn khoảng ngày tùy chỉnh
                  </Text>
                  <Text
                    style={[
                      typeScale.micro,
                      { color: tokens.textMuted, fontWeight: '600' },
                    ]}
                  >
                    DD/MM/YYYY
                  </Text>
                </HStack>

                <DateTimeRangePicker
                  inline
                  value={customRange}
                  startLabel="Từ ngày"
                  endLabel="Đến ngày"
                  includeTime={false}
                  maxDate={todayMaxDate}
                  allowInvalidDraft
                  showPresets={false}
                  showHeader={false}
                  showCancelButton={false}
                  onChange={(picked) => {
                    setCustomRange(picked);
                    setRangeMode('CUSTOM');
                    setRangeDropdownOpen(false);
                  }}
                />
              </VStack>
            </VStack>
          </ActionsheetScrollView>
        </ActionsheetContent>
      </Actionsheet>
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
    borderBottomWidth: StyleSheet.hairlineWidth,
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
    top: 4,
    right: 4,
    minWidth: 16,
    height: 16,
    borderRadius: 999,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notiBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  scrollContent: {
    padding: spacing.lg,
    gap: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  card: {
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.md + 2,
  },
  pillBtn: {
    minHeight: touchTarget.minHeight,
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chartToolbarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  rangeDropdownTrigger: {
    minHeight: 38,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
  rangeSheetContent: {
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    maxHeight: '90%',
  },
  rangeSheetScroll: {
    width: '100%',
  },
  presetGridBtn: {
    flex: 1,
    minHeight: 38,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
