import { useRouter } from 'expo-router';
import { CalendarClock, Settings2, SunMoon } from 'lucide-react-native';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Badge, Card, EmptyState } from '@/components/ui';
import { useScenarioStore } from '@/store';
import { radius, spacing, typography } from '@/theme/tokens';
import { usePalette } from '@/theme/usePalette';

/**
 * Milestone 2 Navigation Shell for Corporate Events & System Settings Tab.
 */
export default function EventsTabScreen() {
  const router = useRouter();
  const { palette, isDark, toggleTheme } = usePalette();

  const dataSourceMode = useScenarioStore((s) => s.dataSourceMode);
  const scenario = useScenarioStore((s) => s.scenario);

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.safe, { backgroundColor: palette.bg.primary }]}
    >
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.title, { color: palette.text.primary }]}>
          Sự kiện & Hệ thống
        </Text>

        <Card style={styles.card}>
          <View style={styles.rowBetween}>
            <View>
              <Text style={[styles.label, { color: palette.text.primary }]}>
                Giao diện hiển thị
              </Text>
              <Text style={[styles.sub, { color: palette.text.secondary }]}>
                Mặc định Dark Mode chuẩn bảng điện
              </Text>
            </View>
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
          </View>
        </Card>

        <Card style={styles.card}>
          <View style={styles.rowBetween}>
            <View style={styles.infoCol}>
              <Text style={[styles.label, { color: palette.text.primary }]}>
                Chế độ Dữ liệu & QA Scenario
              </Text>
              <View style={styles.badgeRow}>
                <Badge
                  label={
                    dataSourceMode === 'demo_seed'
                      ? 'Demo Seed'
                      : 'Strict Fixture'
                  }
                  color={palette.accent.brand}
                  backgroundColor={palette.accent.brandSoft}
                  size="md"
                />
                <Badge label={scenario} size="md" />
              </View>
            </View>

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
        </Card>

        <EmptyState
          title="Lịch sự kiện doanh nghiệp"
          description="Danh sách cổ tức tiền mặt, cổ phiếu thưởng và trạng thái /healthz - /readyz sẽ được nối dữ liệu trong Milestone 3."
          icon={<CalendarClock size={22} color={palette.accent.brand} />}
        />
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
  },
  infoCol: {
    flex: 1,
    gap: spacing.xs + 2,
  },
  label: {
    fontSize: typography.sizes.md,
    fontWeight: '700',
  },
  sub: {
    fontSize: typography.sizes.xs,
    marginTop: 2,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  pillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  pillText: {
    fontSize: typography.sizes.xs,
    fontWeight: '700',
  },
});
