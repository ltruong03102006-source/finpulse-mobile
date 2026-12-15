import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowLeft,
  Building2,
  ExternalLink,
  FileText,
  Star,
} from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  CandlestickChart,
  CorporateActionCard,
  ExchangeTag,
  FinancialMetricsGrid,
  FundamentalScoreBadges,
  FundamentalsSummaryCard,
  IndicatorToolbar,
  PriceBadge,
  StateEmptyError,
  SymbolAvatar,
  TechnicalSignalCard,
  type CandleDatum,
  type FinancialMetricItem,
  type FundamentalPeriodData,
  type ScoreHighlightChip,
  type SignalAction,
  type TechnicalIndicatorKey,
} from '@/components';
import { Badge, BadgeText } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import {
  useCorporateActionsQuery,
  useFundamentalsQuery,
  useInstrumentDetailQuery,
  useMergedQuote,
  useOhlcvQuery,
  useRatiosQuery,
  useSyncStreamSymbols,
  useTechnicalSignal,
} from '@/hooks';
import { useScenarioStore, useWatchlistStore } from '@/store';
import { radius, spacing, typography } from '@/theme/tokens';
import { usePalette } from '@/theme/usePalette';
import {
  ApiHttpError,
  type FinancialRatio,
  type LiveQuote,
  type MarketInterval,
  type PeriodType,
} from '@/types';
import {
  formatCompactVolume,
  formatDateSafe,
  formatPriceBasis,
  formatVndPrice,
  mapApiErrorToMessage,
  parseInstrumentSymbol,
} from '@/utils/formatters';
import {
  computeQuoteMetrics,
  computeSimulatedBands,
  safeBig,
} from '@/utils/stockMath';
import type { TechnicalSignalType } from '@/utils/technicalIndicators';

type DetailTab = 'overview' | 'financials' | 'actions';

const RATIO_LABELS: Record<string, string> = {
  eps_ttm: 'EPS (TTM)',
  pe_ttm: 'P/E (TTM)',
  pb: 'P/B',
  roe_ttm: 'ROE (TTM)',
  roa_ttm: 'ROA (TTM)',
  gross_margin_ttm: 'Biên LN gộp',
  net_margin_ttm: 'Biên LN ròng',
  revenue_growth_yoy: 'Tăng trưởng DT',
  net_income_growth_yoy: 'Tăng trưởng LN',
};

const SIGNAL_TO_ACTION: Record<TechnicalSignalType, SignalAction> = {
  MUA: 'BUY',
  BÁN: 'SELL',
  'THEO DÕI': 'WATCH',
};

function deriveScoreChips(ratios: FinancialRatio[]): ScoreHighlightChip[] {
  const findVal = (code: FinancialRatio['code']) =>
    safeBig(ratios.find((r) => r.code === code)?.value);

  const roe = findVal('roe_ttm');
  const netMargin = findVal('net_margin_ttm');
  const revGrowth = findVal('revenue_growth_yoy');
  const pe = findVal('pe_ttm');

  const chips: ScoreHighlightChip[] = [];
  if (roe && roe.gte(15)) {
    chips.push({ key: 'roe', label: `Sinh lời tốt · ROE ${roe.toFixed(1)}%`, tone: 'up' });
  }
  if (netMargin && netMargin.gte(10)) {
    chips.push({ key: 'margin', label: `Biên ròng cao · ${netMargin.toFixed(1)}%`, tone: 'up' });
  }
  if (revGrowth) {
    if (revGrowth.gt(0)) {
      chips.push({ key: 'growth', label: `Tăng trưởng DT +${revGrowth.toFixed(1)}%`, tone: 'brand' });
    } else if (revGrowth.lt(0)) {
      chips.push({ key: 'growth_neg', label: `DT giảm ${revGrowth.toFixed(1)}%`, tone: 'down' });
    }
  }
  if (pe && pe.gt(0) && pe.lte(18)) {
    chips.push({ key: 'pe', label: `Định giá P/E ${pe.toFixed(2)}x`, tone: 'brand' });
  }
  if (chips.length === 0) {
    const anyAvailable = ratios.some((r) => r.value !== null);
    chips.push({
      key: 'empty',
      label: anyAvailable ? 'Trung tính' : 'Thiếu dữ liệu tỷ số',
      tone: 'muted',
    });
  }
  return chips;
}

function formatErrorText(err: unknown): string {
  if (err instanceof ApiHttpError) {
    return mapApiErrorToMessage(err.code);
  }
  if (err instanceof Error) {
    return err.message;
  }
  return 'Đã xảy ra lỗi kết nối.';
}

export default function InstrumentDetailScreen() {
  const router = useRouter();
  const { palette } = usePalette();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{
    symbol?: string;
    initialTab?: DetailTab;
  }>();

  const symbol = params.symbol ?? 'HOSE:VNM';
  const { exchange, ticker } = parseInstrumentSymbol(symbol);

  const [activeTab, setActiveTab] = useState<DetailTab>(
    params.initialTab ?? 'overview'
  );
  const [interval, setInterval] = useState<MarketInterval>('1d');
  const [periodType, setPeriodType] = useState<PeriodType>('quarter');
  const [activeIndicators, setActiveIndicators] = useState<
    TechnicalIndicatorKey[]
  >(['MA']);

  const isWatched = useWatchlistStore((s) => s.symbols.includes(symbol));
  const toggleWatchlist = useWatchlistStore((s) => s.toggleWatchlist);
  const enableSimulatedBands = useScenarioStore((s) => s.enableSimulatedBands);
  const savedNote = useWatchlistStore((s) => s.notesBySymbol[symbol] ?? '');
  const setNote = useWatchlistStore((s) => s.setNote);
  const [noteDraft, setNoteDraft] = useState(savedNote);

  useEffect(() => {
    setNoteDraft(savedNote);
  }, [savedNote, symbol]);

  useSyncStreamSymbols([symbol]);

  const detailQuery = useInstrumentDetailQuery(symbol);
  const ohlcvQuery = useOhlcvQuery({ symbol, interval });
  const ratiosQuery = useRatiosQuery(symbol);
  const fundamentalsQuery = useFundamentalsQuery({ symbol, periodType });
  const actionsQuery = useCorporateActionsQuery({ symbol });
  const { analysis: technicalAnalysis } = useTechnicalSignal(symbol);

  const mergedQuote = useMergedQuote(
    symbol,
    detailQuery.data?.latest_quote
  );

  const profile = detailQuery.data?.profile;
  const quoteMetrics = useMemo(
    () => computeQuoteMetrics(mergedQuote),
    [mergedQuote]
  );
  const quoteBands = useMemo(() => {
    const live = mergedQuote as LiveQuote | undefined;
    const refPrice = live?.refPrice ?? mergedQuote?.open ?? null;
    let ceilPrice = live?.ceilingPrice ?? null;
    let floorPrice = live?.floorPrice ?? null;
    if ((!ceilPrice || !floorPrice) && enableSimulatedBands && refPrice) {
      const sim = computeSimulatedBands(
        refPrice,
        profile?.exchange_code ?? (exchange || 'HOSE')
      );
      if (sim) {
        ceilPrice = ceilPrice ?? sim.ceiling;
        floorPrice = floorPrice ?? sim.floor;
      }
    }
    return { refPrice, ceilPrice, floorPrice };
  }, [mergedQuote, enableSimulatedBands, profile?.exchange_code, exchange]);

  const ratioMetrics = useMemo<FinancialMetricItem[]>(() => {
    return (ratiosQuery.data?.ratios ?? []).map((r) => ({
      code: r.code,
      label: RATIO_LABELS[r.code] ?? r.code.toUpperCase(),
      value: r.value,
      unit: r.unit,
      reason: r.reason ?? null,
    }));
  }, [ratiosQuery.data]);

  const fundamentalPeriods = useMemo<FundamentalPeriodData[]>(() => {
    const facts = fundamentalsQuery.data?.data ?? [];
    const map = new Map<string, FundamentalPeriodData>();
    for (const fact of facts) {
      const existing = map.get(fact.fiscal_period) ?? {
        fiscalPeriod: fact.fiscal_period,
        revenue: null,
        netIncome: null,
        publishedAt: fact.published_at,
        publishedKnown: fact.published_at_known === 1,
      };
      if (fact.metric_code === 'revenue') {
        existing.revenue = fact.metric_value;
      } else if (fact.metric_code === 'net_income_attributable') {
        existing.netIncome = fact.metric_value;
      }
      map.set(fact.fiscal_period, existing);
    }
    return Array.from(map.values()).sort((a, b) =>
      b.fiscalPeriod.localeCompare(a.fiscalPeriod)
    );
  }, [fundamentalsQuery.data]);
  const candleBars = useMemo<CandleDatum[]>(() => {
    return (ohlcvQuery.data?.data ?? []).map((b) => ({
      time: b.session_date || b.bar_start,
      open: Number(b.open),
      high: Number(b.high),
      low: Number(b.low),
      close: Number(b.close),
      volume: Number(b.volume),
      isComplete: b.is_complete !== 0,
    }));
  }, [ohlcvQuery.data]);

  const toggleIndicator = (key: TechnicalIndicatorKey) => {
    setActiveIndicators((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]
    );
  };

  const is404 =
    detailQuery.isError &&
    detailQuery.error instanceof ApiHttpError &&
    detailQuery.error.status === 404;

  const handleRefresh = () => {
    detailQuery.refetch();
    ohlcvQuery.refetch();
    ratiosQuery.refetch();
    fundamentalsQuery.refetch();
    actionsQuery.refetch();
  };

  const handleOpenWebsite = () => {
    if (profile?.website) {
      Linking.openURL(profile.website).catch(() => {});
    }
  };

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.safe, { backgroundColor: palette.bg.primary }]}
    >
      {/* Top Navigation Bar */}
      <View
        style={[
          styles.topBar,
          {
            backgroundColor: palette.bg.surface,
            borderBottomColor: palette.border.subtle,
          },
        ]}
      >
        <Pressable onPress={() => router.back()} hitSlop={10}>
          <ArrowLeft size={20} color={palette.text.primary} />
        </Pressable>

        <View style={styles.titleCluster}>
          <SymbolAvatar
            symbol={symbol}
            sector={profile?.sector}
            exchange={profile?.exchange_code ?? (exchange || 'HOSE')}
            size={30}
          />
          <Text style={[styles.tickerTitle, { color: palette.text.primary }]}>
            {ticker}
          </Text>
          <ExchangeTag
            exchange={profile?.exchange_code ?? (exchange || 'HOSE')}
          />
        </View>

        <View style={styles.topRight}>
          <Pressable onPress={() => toggleWatchlist(symbol)} hitSlop={10}>
            <Star
              size={20}
              color={isWatched ? palette.stock.ref : palette.text.muted}
              fill={isWatched ? palette.stock.ref : 'transparent'}
            />
          </Pressable>
        </View>
      </View>

      {is404 ? (
        <View style={styles.padded}>
          <StateEmptyError
            mode="empty"
            title="Không tìm thấy mã chứng khoán (404)"
            description={`Mã ${symbol} không tồn tại trong hệ thống hoặc chưa có hồ sơ niêm yết.`}
            actionLabel="Quay lại"
            onAction={() => router.back()}
          />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={[
            styles.content,
            { paddingBottom: spacing.xxl + insets.bottom },
          ]}
          refreshControl={
            <RefreshControl
              refreshing={detailQuery.isRefetching}
              onRefresh={handleRefresh}
              tintColor={palette.accent.brand}
            />
          }
        >
          {/* Sticky Quote Header */}
          {detailQuery.isLoading ? (
            <StateEmptyError mode="loading" skeletonVariant="card" skeletonCount={1} />
          ) : detailQuery.isError ? (
            <StateEmptyError
              mode="error"
              description={formatErrorText(detailQuery.error)}
              onAction={() => detailQuery.refetch()}
            />
          ) : (
            <Card
              style={[
                styles.quoteHeaderCard,
                {
                  backgroundColor: palette.bg.surface,
                  borderColor: palette.border.subtle,
                },
              ]}
            >
              <Text
                style={[styles.companyName, { color: palette.text.secondary }]}
                numberOfLines={2}
              >
                {profile?.company_name ?? symbol}
              </Text>

              {mergedQuote ? (
                <>
                  <View style={styles.priceRow}>
                    <PriceBadge
                      price={quoteMetrics.close}
                      refPrice={quoteBands.refPrice}
                      ceilPrice={quoteBands.ceilPrice}
                      floorPrice={quoteBands.floorPrice}
                      change={quoteMetrics.change}
                      changePercent={quoteMetrics.changePercent}
                      size="lg"
                      align="left"
                    />
                    <Badge
                      style={{
                        backgroundColor: palette.bg.elevated,
                        borderRadius: radius.sm,
                      }}
                    >
                      <BadgeText
                        style={{
                          color: palette.text.secondary,
                          fontSize: 11,
                          fontWeight: '700',
                          textTransform: 'none',
                        }}
                      >
                        {formatPriceBasis(mergedQuote.price_basis)}
                      </BadgeText>
                    </Badge>
                  </View>

                  <View
                    style={[
                      styles.statsRow,
                      { borderTopColor: palette.border.subtle },
                    ]}
                  >
                    <View style={styles.statCell}>
                      <Text
                        style={[styles.statLabel, { color: palette.text.muted }]}
                      >
                        Mở cửa
                      </Text>
                      <Text
                        style={[
                          styles.statVal,
                          typography.tabularNums,
                          { color: palette.text.primary },
                        ]}
                      >
                        {formatVndPrice(mergedQuote.open)}
                      </Text>
                    </View>
                    <View style={styles.statCell}>
                      <Text
                        style={[styles.statLabel, { color: palette.text.muted }]}
                      >
                        Cao / Thấp
                      </Text>
                      <Text
                        style={[
                          styles.statVal,
                          typography.tabularNums,
                          { color: palette.text.primary },
                        ]}
                      >
                        {formatVndPrice(mergedQuote.high)} /{' '}
                        {formatVndPrice(mergedQuote.low)}
                      </Text>
                    </View>
                    <View style={styles.statCell}>
                      <Text
                        style={[styles.statLabel, { color: palette.text.muted }]}
                      >
                        Khối lượng
                      </Text>
                      <Text
                        style={[
                          styles.statVal,
                          typography.tabularNums,
                          { color: palette.text.primary },
                        ]}
                      >
                        {formatCompactVolume(mergedQuote.volume)}
                      </Text>
                    </View>
                  </View>
                </>
              ) : (
                <View
                  style={[
                    styles.noQuoteBox,
                    {
                      backgroundColor: palette.bg.elevated,
                      borderColor: palette.border.subtle,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.noQuoteText,
                      { color: palette.text.secondary },
                    ]}
                  >
                    Chưa ghi nhận dữ liệu khớp lệnh gần nhất — thông tin doanh nghiệp vẫn khả dụng bên dưới.
                  </Text>
                </View>
              )}

              {ratiosQuery.data?.ratios && ratiosQuery.data.ratios.length > 0 ? (
                <FundamentalScoreBadges
                  badges={deriveScoreChips(ratiosQuery.data.ratios)}
                />
              ) : null}
            </Card>
          )}

          {/* Segmented Sub-tabs */}
          <View
            style={[
              styles.tabsBar,
              {
                backgroundColor: palette.bg.surface,
                borderColor: palette.border.subtle,
              },
            ]}
          >
            {(
              [
                { id: 'overview', label: 'Biểu đồ & Hồ sơ' },
                { id: 'financials', label: 'Cơ bản & Tỷ số' },
                { id: 'actions', label: 'Sự kiện' },
              ] as const
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <Pressable
                  key={tab.id}
                  onPress={() => setActiveTab(tab.id)}
                  style={[
                    styles.tabBtn,
                    active && { backgroundColor: palette.accent.brandSoft },
                  ]}
                >
                  <Text
                    style={[
                      styles.tabText,
                      {
                        color: active
                          ? palette.accent.brand
                          : palette.text.secondary,
                      },
                    ]}
                  >
                    {tab.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Sub-tab 1: Overview & Chart */}
          {activeTab === 'overview' ? (
            <View style={styles.tabContent}>
              <View style={styles.intervalRow}>
                <Text
                  style={[
                    styles.sectionCaption,
                    { color: palette.text.secondary },
                  ]}
                >
                  KHUNG THỜI GIAN
                </Text>
                <View style={styles.intervalPills}>
                  {(['1d', '1m'] as const).map((iv) => {
                    const active = interval === iv;
                    return (
                      <Pressable
                        key={iv}
                        onPress={() => setInterval(iv)}
                        style={[
                          styles.ivPill,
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
                          style={{
                            color: active
                              ? palette.accent.brand
                              : palette.text.secondary,
                            fontSize: 11,
                            fontWeight: '700',
                          }}
                        >
                          {iv}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {ohlcvQuery.isLoading ? (
                <StateEmptyError mode="loading" skeletonVariant="chart" skeletonCount={1} />
              ) : ohlcvQuery.isError ? (
                <StateEmptyError
                  mode="error"
                  description={formatErrorText(ohlcvQuery.error)}
                  onAction={() => ohlcvQuery.refetch()}
                />
              ) : (
                <>
                  <IndicatorToolbar
                    activeIndicators={activeIndicators}
                    onToggle={toggleIndicator}
                    availableIndicators={['MA', 'EMA']}
                  />
                  <CandlestickChart
                    bars={candleBars}
                    activeIndicators={activeIndicators}
                  />
                </>
              )}

              <TechnicalSignalCard
                data={{
                  action: SIGNAL_TO_ACTION[technicalAnalysis.signal],
                  ma20: technicalAnalysis.ma20,
                  rsi14: technicalAnalysis.rsi14,
                  volumeRatio: technicalAnalysis.volumeRatio,
                  barCount: technicalAnalysis.barCount,
                  reasons: technicalAnalysis.reasons,
                }}
              />

              {profile ? (
                <Card
                  style={[
                    styles.profileCard,
                    {
                      backgroundColor: palette.bg.surface,
                      borderColor: palette.border.subtle,
                    },
                  ]}
                >
                  <View style={styles.cardTitleRow}>
                    <Building2 size={15} color={palette.accent.brand} />
                    <Text
                      style={[
                        styles.sectionCaption,
                        { color: palette.text.secondary },
                      ]}
                    >
                      HỒ SƠ DOANH NGHIỆP
                    </Text>
                  </View>

                  <View style={styles.kvRow}>
                    <Text style={[styles.kvKey, { color: palette.text.muted }]}>
                      Ngành (Sector)
                    </Text>
                    <Text
                      style={[styles.kvVal, { color: palette.text.primary }]}
                    >
                      {profile.sector}
                    </Text>
                  </View>
                  <View style={styles.kvRow}>
                    <Text style={[styles.kvKey, { color: palette.text.muted }]}>
                      Lĩnh vực (Industry)
                    </Text>
                    <Text
                      style={[styles.kvVal, { color: palette.text.primary }]}
                    >
                      {profile.industry}
                    </Text>
                  </View>
                  <View style={styles.kvRow}>
                    <Text style={[styles.kvKey, { color: palette.text.muted }]}>
                      Niêm yết
                    </Text>
                    <Text
                      style={[styles.kvVal, { color: palette.text.primary }]}
                    >
                      {profile.exchange_code} · {profile.listing_status} (
                      {formatDateSafe(profile.profile_as_of)})
                    </Text>
                  </View>

                  {profile.website ? (
                    <Pressable
                      onPress={handleOpenWebsite}
                      style={[
                        styles.websiteBtn,
                        {
                          backgroundColor: palette.accent.brandSoft,
                          borderColor: palette.accent.brand,
                        },
                      ]}
                    >
                      <ExternalLink size={14} color={palette.accent.brand} />
                      <Text
                        style={[
                          styles.websiteText,
                          { color: palette.accent.brand },
                        ]}
                        numberOfLines={1}
                      >
                        {profile.website}
                      </Text>
                    </Pressable>
                  ) : null}
                </Card>
              ) : null}

              {/* Personal Symbol Note (In-memory + AsyncStorage) */}
              <Card
                style={[
                  styles.profileCard,
                  {
                    backgroundColor: palette.bg.surface,
                    borderColor: palette.border.subtle,
                  },
                ]}
              >
                <View style={styles.cardTitleRow}>
                  <FileText size={15} color={palette.stock.ref} />
                  <Text
                    style={[
                      styles.sectionCaption,
                      { color: palette.text.secondary },
                    ]}
                  >
                    GHI CHÚ CÁ NHÂN ({ticker})
                  </Text>
                </View>

                <TextInput
                  value={noteDraft}
                  onChangeText={setNoteDraft}
                  onEndEditing={() => setNote(symbol, noteDraft.trim())}
                  placeholder="Nhập ghi chú theo dõi mã này (lưu cục bộ)..."
                  placeholderTextColor={palette.text.muted}
                  multiline
                  style={[
                    styles.noteInput,
                    {
                      color: palette.text.primary,
                      backgroundColor: palette.bg.elevated,
                      borderColor: palette.border.subtle,
                    },
                  ]}
                />
              </Card>
            </View>
          ) : null}

          {/* Sub-tab 2: Ratios & Fundamentals */}
          {activeTab === 'financials' ? (
            <View style={styles.tabContent}>
              <FinancialMetricsGrid
                metrics={ratioMetrics}
                title={`CHỈ SỐ TÀI CHÍNH (${(ratiosQuery.data?.formula_version ?? 'v1').toUpperCase()})`}
                asOf={ratiosQuery.data?.as_of}
                dataStatus={ratiosQuery.data?.data_status}
                isLoading={ratiosQuery.isLoading}
                error={
                  ratiosQuery.isError
                    ? formatErrorText(ratiosQuery.error)
                    : null
                }
                onRetry={() => ratiosQuery.refetch()}
                onPressMetric={(metric) =>
                  router.push({
                    pathname: '/modals/ratio-info',
                    params: {
                      code: metric.code,
                      value: metric.value !== null ? String(metric.value) : '',
                      unit: metric.unit ?? '',
                      formulaVersion: ratiosQuery.data?.formula_version ?? 'v1',
                      reason: metric.reason ?? '',
                    },
                  })
                }
              />

              <FundamentalsSummaryCard
                periods={fundamentalPeriods}
                periodType={periodType === 'annual' ? 'annual' : 'quarter'}
                onChangePeriodType={setPeriodType}
                isLoading={fundamentalsQuery.isLoading}
                error={
                  fundamentalsQuery.isError
                    ? formatErrorText(fundamentalsQuery.error)
                    : null
                }
                onRetry={() => fundamentalsQuery.refetch()}
              />
            </View>
          ) : null}

          {/* Sub-tab 3: Corporate Actions */}
          {activeTab === 'actions' ? (
            <View style={styles.tabContent}>
              {actionsQuery.isLoading ? (
                <StateEmptyError mode="loading" skeletonVariant="card" skeletonCount={1} />
              ) : actionsQuery.isError ? (
                <StateEmptyError
                  mode="error"
                  description={formatErrorText(actionsQuery.error)}
                  onAction={() => actionsQuery.refetch()}
                />
              ) : (actionsQuery.data?.data ?? []).length === 0 ? (
                <StateEmptyError
                  mode="empty"
                  title="Chưa có sự kiện doanh nghiệp"
                  description={`Không tìm thấy lịch cổ tức hoặc chia tách cho ${ticker}.`}
                />
              ) : (
                (actionsQuery.data?.data ?? []).map((action) => (
                  <CorporateActionCard
                    key={action.action_id}
                    item={{
                      symbol: action.symbol,
                      actionId: action.action_id,
                      actionType: action.action_type,
                      cashAmount: action.cash_amount,
                      currency: action.currency,
                      splitNumerator: action.split_numerator,
                      splitDenominator: action.split_denominator,
                      exDate: action.ex_date,
                      recordDate: action.record_date,
                      payableDate: action.payable_date,
                    }}
                  />
                ))
              )}
            </View>
          ) : null}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  titleCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  tickerTitle: {
    fontSize: typography.sizes.lg,
    fontWeight: '800',
  },
  topRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  padded: {
    padding: spacing.lg,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.xxl,
  },
  quoteHeaderCard: {
    gap: spacing.sm + 2,
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.md + 2,
  },
  companyName: {
    fontSize: typography.sizes.sm,
    fontWeight: '600',
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  statsRow: {
    flexDirection: 'row',
    paddingTop: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: spacing.sm,
  },
  statCell: {
    flex: 1,
    gap: 2,
  },
  statLabel: {
    fontSize: 10,
    fontWeight: '600',
  },
  statVal: {
    fontSize: 12,
    fontWeight: '700',
  },
  noQuoteBox: {
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  noQuoteText: {
    fontSize: typography.sizes.xs,
    lineHeight: 18,
  },
  tabsBar: {
    flexDirection: 'row',
    borderRadius: radius.md,
    borderWidth: 1,
    padding: 4,
    gap: 4,
  },
  tabBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderRadius: radius.sm + 2,
  },
  tabText: {
    fontSize: 12,
    fontWeight: '700',
  },
  tabContent: {
    gap: spacing.md,
  },
  intervalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionCaption: {
    fontSize: typography.sizes.xs,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  intervalPills: {
    flexDirection: 'row',
    gap: 6,
  },
  ivPill: {
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  profileCard: {
    gap: spacing.sm,
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.md + 2,
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  kvRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  kvKey: {
    fontSize: typography.sizes.xs,
  },
  kvVal: {
    flex: 1,
    textAlign: 'right',
    fontSize: typography.sizes.xs,
    fontWeight: '600',
  },
  websiteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    marginTop: 2,
  },
  websiteText: {
    flex: 1,
    fontSize: typography.sizes.xs,
    fontWeight: '700',
  },
  noteInput: {
    minHeight: 68,
    borderRadius: radius.md,
    borderWidth: 1,
    padding: spacing.md,
    fontSize: typography.sizes.sm,
    textAlignVertical: 'top',
  },
});
