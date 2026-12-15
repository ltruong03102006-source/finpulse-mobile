import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowLeft,
  Building2,
  ExternalLink,
  FileText,
  Star,
} from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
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
import { SafeAreaView } from 'react-native-safe-area-context';

import { OhlcvChart } from '@/components/chart';
import {
  CorporateActionRow,
  FundamentalScoreBadges,
  FundamentalsCard,
  RatiosScorecardGrid,
  TechnicalSignalCard,
} from '@/components/financials';
import {
  Badge,
  Card,
  CardSkeleton,
  ChartSkeleton,
  EmptyState,
  ErrorBanner,
  ExchangeBadge,
  PriceText,
  StreamStatusBadge,
  TickerAvatar,
} from '@/components/ui';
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
import { useLiveQuoteStore, useWatchlistStore } from '@/store';
import { radius, spacing, typography } from '@/theme/tokens';
import { usePalette } from '@/theme/usePalette';
import {
  ApiHttpError,
  type MarketInterval,
  type PeriodType,
} from '@/types';
import {
  formatCompactVolume,
  formatDateSafe,
  formatPriceBasis,
  formatVndPrice,
  parseInstrumentSymbol,
} from '@/utils/formatters';

type DetailTab = 'overview' | 'financials' | 'actions';

export default function InstrumentDetailScreen() {
  const router = useRouter();
  const { palette } = usePalette();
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

  const isWatched = useWatchlistStore((s) => s.symbols.includes(symbol));
  const toggleWatchlist = useWatchlistStore((s) => s.toggleWatchlist);
  const savedNote = useWatchlistStore((s) => s.notesBySymbol[symbol] ?? '');
  const setNote = useWatchlistStore((s) => s.setNote);
  const [noteDraft, setNoteDraft] = useState(savedNote);

  useEffect(() => {
    setNoteDraft(savedNote);
  }, [savedNote, symbol]);

  const streamState = useLiveQuoteStore((s) => s.streamState);
  const wsTickCount = useLiveQuoteStore((s) => s.wsTickCount);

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
          <TickerAvatar
            symbol={symbol}
            sector={profile?.sector}
            exchangeCode={profile?.exchange_code ?? (exchange || 'HOSE')}
            size={30}
          />
          <Text style={[styles.tickerTitle, { color: palette.text.primary }]}>
            {ticker}
          </Text>
          <ExchangeBadge
            exchange={profile?.exchange_code ?? (exchange || 'HOSE')}
          />
        </View>

        <View style={styles.topRight}>
          <StreamStatusBadge
            streamState={streamState}
            wsTickCount={wsTickCount}
          />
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
          <EmptyState
            title="Không tìm thấy mã chứng khoán (404)"
            description={`Mã ${symbol} không tồn tại trong hệ thống hoặc chưa có hồ sơ niêm yết.`}
            actionLabel="Quay lại"
            onAction={() => router.back()}
          />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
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
            <CardSkeleton height={130} />
          ) : detailQuery.isError ? (
            <ErrorBanner
              error={detailQuery.error}
              onRetry={() => detailQuery.refetch()}
            />
          ) : (
            <Card style={styles.quoteHeaderCard}>
              <Text
                style={[styles.companyName, { color: palette.text.secondary }]}
                numberOfLines={2}
              >
                {profile?.company_name ?? symbol}
              </Text>

              {mergedQuote ? (
                <>
                  <View style={styles.priceRow}>
                    <PriceText
                      quote={mergedQuote}
                      exchangeCode={profile?.exchange_code ?? 'HOSE'}
                      size="lg"
                      align="left"
                    />
                    <Badge
                      label={formatPriceBasis(mergedQuote.price_basis)}
                      size="sm"
                    />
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
                <FundamentalScoreBadges ratios={ratiosQuery.data.ratios} />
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
                <ChartSkeleton />
              ) : ohlcvQuery.isError ? (
                <ErrorBanner
                  error={ohlcvQuery.error}
                  onRetry={() => ohlcvQuery.refetch()}
                />
              ) : (
                <OhlcvChart bars={ohlcvQuery.data?.data ?? []} />
              )}

              <TechnicalSignalCard analysis={technicalAnalysis} />

              {profile ? (
                <Card style={styles.profileCard}>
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
              <Card style={styles.profileCard}>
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
              {ratiosQuery.isLoading ? (
                <CardSkeleton height={180} />
              ) : ratiosQuery.isError ? (
                <ErrorBanner
                  error={ratiosQuery.error}
                  onRetry={() => ratiosQuery.refetch()}
                />
              ) : (
                <RatiosScorecardGrid
                  data={ratiosQuery.data}
                  onInspectRatio={(ratio, formulaVersion) =>
                    router.push({
                      pathname: '/modals/ratio-info',
                      params: {
                        code: ratio.code,
                        value: ratio.value ?? '',
                        unit: ratio.unit,
                        formulaVersion,
                        reason: ratio.reason ?? '',
                      },
                    })
                  }
                />
              )}

              {fundamentalsQuery.isLoading ? (
                <CardSkeleton height={150} />
              ) : fundamentalsQuery.isError ? (
                <ErrorBanner
                  error={fundamentalsQuery.error}
                  onRetry={() => fundamentalsQuery.refetch()}
                />
              ) : (
                <FundamentalsCard
                  facts={fundamentalsQuery.data?.data ?? []}
                  periodType={periodType}
                  onChangePeriodType={setPeriodType}
                />
              )}
            </View>
          ) : null}

          {/* Sub-tab 3: Corporate Actions */}
          {activeTab === 'actions' ? (
            <View style={styles.tabContent}>
              {actionsQuery.isLoading ? (
                <CardSkeleton height={120} />
              ) : actionsQuery.isError ? (
                <ErrorBanner
                  error={actionsQuery.error}
                  onRetry={() => actionsQuery.refetch()}
                />
              ) : (actionsQuery.data?.data ?? []).length === 0 ? (
                <EmptyState
                  title="Chưa có sự kiện doanh nghiệp"
                  description={`Không tìm thấy lịch cổ tức hoặc chia tách cho ${ticker}.`}
                />
              ) : (
                (actionsQuery.data?.data ?? []).map((action) => (
                  <CorporateActionRow
                    key={action.action_id}
                    action={action}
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
