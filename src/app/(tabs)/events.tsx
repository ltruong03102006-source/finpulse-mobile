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

import { CorporateActionRow } from '@/components/financials';
import {
  Badge,
  Card,
  CardSkeleton,
  EmptyState,
  ErrorBanner,
} from '@/components/ui';
import { useCorporateActionsQuery, useSystemStatusQuery } from '@/hooks';
import { useScenarioStore } from '@/store';
import { radius, spacing, typography } from '@/theme/tokens';
import { usePalette } from '@/theme/usePalette';
import type { CorporateActionType } from '@/types';

type ActionFilter = 'ALL' | CorporateActionType;

export default function EventsTabScreen() {
  const router = useRouter();
  const { palette, isDark, toggleTheme } = usePalette();
  const [actionFilter, setActionFilter] = useState<ActionFilter>('ALL');

  const dataSourceMode = useScenarioStore((s) => s.dataSourceMode);
  const scenario = useScenarioStore((s) => s.scenario);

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
        <Card style={styles.card}>
          <View style={styles.rowBetween}>
            <View style={styles.rowGap}>
              <Activity size={16} color={palette.accent.brand} />
              <Text style={[styles.label, { color: palette.text.primary }]}>
                Trạng thái hệ thống & kết nối
              </Text>
            </View>

            <View style={styles.badgeRow}>
              <Badge
                label={
                  systemQuery.isError
                    ? 'GIÁN ĐOẠN'
                    : `Hệ thống: ${systemQuery.data?.health.status === 'ok' ? 'Ổn định' : (systemQuery.data?.health.status ?? '...')}`
                }
                color={
                  systemQuery.isError ? palette.stock.down : palette.stock.up
                }
                backgroundColor={
                  systemQuery.isError ? palette.stock.downBg : palette.stock.upBg
                }
                size="sm"
              />
              <Badge
                label={`Dữ liệu: ${systemQuery.data?.readiness.status === 'ready' ? 'Sẵn sàng' : systemQuery.data?.readiness.status === 'degraded' ? 'Gián đoạn' : (systemQuery.data?.readiness.status ?? '...')}`}
                color={
                  systemQuery.isError ? palette.stock.down : palette.accent.brand
                }
                backgroundColor={
                  systemQuery.isError
                    ? palette.stock.downBg
                    : palette.accent.brandSoft
                }
                size="sm"
              />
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
          <View style={styles.list}>
            <CardSkeleton height={120} />
            <CardSkeleton height={120} />
          </View>
        ) : actionsQuery.isError ? (
          <ErrorBanner
            error={actionsQuery.error}
            onRetry={() => actionsQuery.refetch()}
          />
        ) : filteredActions.length === 0 ? (
          <EmptyState
            title="Không có sự kiện trong khoảng ngày"
            description="Chưa có lịch cổ tức hoặc chia tách cổ phiếu phù hợp bộ lọc."
            icon={<CalendarClock size={22} color={palette.accent.brand} />}
          />
        ) : (
          <View style={styles.list}>
            {filteredActions.map((action) => (
              <CorporateActionRow
                key={action.action_id}
                action={action}
                onPressSymbol={(symbol) =>
                  router.push({
                    pathname: '/instrument/[symbol]',
                    params: { symbol, initialTab: 'actions' },
                  })
                }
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
