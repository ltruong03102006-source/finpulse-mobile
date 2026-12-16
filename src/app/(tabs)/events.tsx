import { useRouter } from 'expo-router';
import {
  Activity,
  CalendarClock,
  Settings2,
  SunMoon,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CorporateActionCard, StateEmptyError } from '@/components';
import { Badge, BadgeText } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { ApiHttpError, type CorporateActionType } from '@/types';
import { mapApiErrorToMessage } from '@/utils/formatters';
import { useCorporateActionsQuery, useSystemStatusQuery } from '@/hooks';
import { useFinPulseMockStore, useScenarioStore } from '@/store';
import { radius, spacing, typography } from '@/theme/tokens';
import { usePalette } from '@/theme/usePalette';

type ActionFilter = 'ALL' | CorporateActionType;

export default function EventsTabScreen() {
  const router = useRouter();
  const { palette, isDark, toggleTheme } = usePalette();
  const [actionFilter, setActionFilter] = useState<ActionFilter>('ALL');

  const dataSourceMode = useScenarioStore((s) => s.dataSourceMode);
  const scenario = useScenarioStore((s) => s.scenario);
  const openChartSymbol = useFinPulseMockStore((s) => s.openChartSymbol);

  const actionsQuery = useCorporateActionsQuery();
  const systemQuery = useSystemStatusQuery();

  const filteredActions = useMemo(() => {
    const items = actionsQuery.data?.data ?? [];
    if (actionFilter === 'ALL') {
      return items;
    }
    return items.filter((a) => a.action_type === actionFilter);
  }, [actionsQuery.data, actionFilter]);

  const handleRefresh = () => {
    actionsQuery.refetch();
    systemQuery.refetch();
  };

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.safe, { backgroundColor: palette.bg.primary }]}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={actionsQuery.isRefetching || systemQuery.isRefetching}
            onRefresh={handleRefresh}
            tintColor={palette.accent.brand}
          />
        }
      >
        <Text style={[styles.title, { color: palette.text.primary }]}>
          Sự kiện & Hệ thống
        </Text>

        {/* System Health & Settings */}
        <Card
          style={[
            styles.card,
            {
              backgroundColor: palette.bg.surface,
              borderColor: palette.border.subtle,
            },
          ]}
        >
          <View style={styles.rowBetween}>
            <View style={styles.rowGap}>
              <Activity size={16} color={palette.accent.brand} />
              <Text style={[styles.label, { color: palette.text.primary }]}>
                Trạng thái hệ thống & kết nối
              </Text>
            </View>

            <View style={styles.badgeRow}>
              <Badge
                style={{
                  backgroundColor: systemQuery.isError
                    ? palette.stock.downBg
                    : palette.stock.upBg,
                  borderRadius: radius.sm,
                }}
              >
                <BadgeText
                  style={{
                    color: systemQuery.isError
                      ? palette.stock.down
                      : palette.stock.up,
                    fontSize: 11,
                    fontWeight: '700',
                    textTransform: 'none',
                  }}
                >
                  {systemQuery.isError
                    ? 'GIÁN ĐOẠN'
                    : `Hệ thống: ${systemQuery.data?.health.status === 'ok' ? 'Ổn định' : (systemQuery.data?.health.status ?? '...')}`}
                </BadgeText>
              </Badge>
              <Badge
                style={{
                  backgroundColor: systemQuery.isError
                    ? palette.stock.downBg
                    : palette.accent.brandSoft,
                  borderRadius: radius.sm,
                }}
              >
                <BadgeText
                  style={{
                    color: systemQuery.isError
                      ? palette.stock.down
                      : palette.accent.brand,
                    fontSize: 11,
                    fontWeight: '700',
                    textTransform: 'none',
                  }}
                >
                  {`Dữ liệu: ${systemQuery.data?.readiness.status === 'ready' ? 'Sẵn sàng' : systemQuery.data?.readiness.status === 'degraded' ? 'Gián đoạn' : (systemQuery.data?.readiness.status ?? '...')}`}
                </BadgeText>
              </Badge>
            </View>
          </View>

          <View
            style={[
              styles.divider,
              { borderTopColor: palette.border.subtle },
            ]}
          />

          <View style={styles.rowBetween}>
            <View style={styles.infoCol}>
              <Text style={[styles.sub, { color: palette.text.secondary }]}>
                Nguồn dữ liệu: {dataSourceMode === 'demo_seed' ? 'Mẫu mở rộng' : 'Mẫu chuẩn'} · Kịch bản: {scenario}
              </Text>
            </View>

            <View style={styles.rowGap}>
              <Pressable
                onPress={toggleTheme}
                style={[
                  styles.pillBtn,
                  {
                    backgroundColor: palette.bg.elevated,
                    borderColor: palette.border.subtle,
                  },
                ]}
              >
                <SunMoon size={14} color={palette.text.primary} />
                <Text style={[styles.pillText, { color: palette.text.primary }]}>
                  {isDark ? 'Dark' : 'Light'}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => router.push('/modals/scenario-switcher')}
                style={[
                  styles.pillBtn,
                  {
                    backgroundColor: palette.accent.brandSoft,
                    borderColor: palette.accent.brand,
                  },
                ]}
              >
                <Settings2 size={14} color={palette.accent.brand} />
                <Text
                  style={[styles.pillText, { color: palette.accent.brand }]}
                >
                  Cấu hình
                </Text>
              </Pressable>
            </View>
          </View>
        </Card>

        {/* Filter Chips */}
        <View style={styles.filterRow}>
          {(
            [
              { id: 'ALL', label: 'Tất cả' },
              { id: 'cash_dividend', label: 'Cổ tức tiền mặt' },
              { id: 'stock_dividend', label: 'Cổ phiếu thưởng' },
            ] as const
          ).map((opt) => {
            const active = actionFilter === opt.id;
            return (
              <Pressable
                key={opt.id}
                onPress={() => setActionFilter(opt.id)}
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
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Corporate Actions List */}
        {actionsQuery.isLoading ? (
          <StateEmptyError mode="loading" skeletonVariant="card" skeletonCount={2} />
        ) : actionsQuery.isError ? (
          <StateEmptyError
            mode="error"
            description={
              actionsQuery.error instanceof ApiHttpError
                ? mapApiErrorToMessage(actionsQuery.error.code)
                : actionsQuery.error instanceof Error
                  ? actionsQuery.error.message
                  : 'Đã xảy ra lỗi kết nối.'
            }
            onAction={() => actionsQuery.refetch()}
          />
        ) : filteredActions.length === 0 ? (
          <StateEmptyError
            mode="empty"
            title="Không có sự kiện trong khoảng ngày"
            description="Chưa có lịch cổ tức hoặc chia tách cổ phiếu phù hợp bộ lọc."
            icon={<CalendarClock size={22} color={palette.accent.brand} />}
          />
        ) : (
          <View style={styles.list}>
            {filteredActions.map((action) => (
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
                onPressSymbol={(symbol) => {
                  openChartSymbol(symbol);
                  router.push({
                    pathname: '/chart/[symbol]',
                    params: { symbol },
                  });
                }}
              />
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
    paddingBottom: spacing.xxl,
  },
  title: {
    fontSize: typography.sizes.xl,
    fontWeight: '800',
  },
  card: {
    gap: spacing.sm,
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.md + 2,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  rowGap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  infoCol: {
    flex: 1,
  },
  label: {
    fontSize: typography.sizes.sm,
    fontWeight: '700',
  },
  sub: {
    fontSize: 11,
  },
  divider: {
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 6,
  },
  pillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  pillText: {
    fontSize: 11,
    fontWeight: '700',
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
  list: {
    gap: spacing.sm + 2,
  },
});
