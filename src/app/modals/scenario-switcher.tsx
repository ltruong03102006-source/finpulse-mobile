import { useRouter } from 'expo-router';
import { X } from 'lucide-react-native';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Card } from '@/components/ui';
import { useScenarioStore } from '@/store';
import { radius, spacing, typography } from '@/theme/tokens';
import { usePalette } from '@/theme/usePalette';
import type { QaScenarioId } from '@/types';

const SCENARIOS: Array<{ id: QaScenarioId; label: string }> = [
  { id: 'default', label: 'Default (Chuẩn)' },
  { id: 'next_page', label: 'Next Page Cursor' },
  { id: 'empty_instruments', label: 'Empty Instruments' },
  { id: 'empty_quotes', label: 'Empty Quotes' },
  { id: 'empty_ohlcv', label: 'Empty OHLCV' },
  { id: 'empty_fundamentals', label: 'Empty Fundamentals' },
  { id: 'empty_ratios', label: 'Empty Ratios (Null)' },
  { id: 'empty_corporate_actions', label: 'Empty Corporate Actions' },
  { id: 'instrument_without_quote', label: 'Profile Without Quote' },
  { id: 'corporate_action_null_dates', label: 'Corporate Null Dates' },
  { id: 'error_400', label: 'HTTP 400 Validation Error' },
  { id: 'error_404', label: 'HTTP 404 Not Found' },
  { id: 'error_503', label: 'HTTP 503 Store Unavailable' },
  { id: 'ws_resync', label: 'WebSocket Resync Required' },
];

export default function ScenarioSwitcherModal() {
  const router = useRouter();
  const { palette } = usePalette();

  const dataSourceMode = useScenarioStore((s) => s.dataSourceMode);
  const setDataSourceMode = useScenarioStore((s) => s.setDataSourceMode);
  const scenario = useScenarioStore((s) => s.scenario);
  const setScenario = useScenarioStore((s) => s.setScenario);
  const enableSimulatedBands = useScenarioStore((s) => s.enableSimulatedBands);
  const setEnableSimulatedBands = useScenarioStore(
    (s) => s.setEnableSimulatedBands
  );

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: palette.bg.primary }]}
    >
      <View
        style={[
          styles.header,
          { borderBottomColor: palette.border.subtle },
        ]}
      >
        <Text style={[styles.title, { color: palette.text.primary }]}>
          QA Scenario & Mode Switcher
        </Text>
        <Pressable onPress={() => router.back()} hitSlop={10}>
          <X size={20} color={palette.text.secondary} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Card style={styles.section}>
          <Text style={[styles.sectionLabel, { color: palette.text.secondary }]}>
            NGUỒN DỮ LIỆU MOCK
          </Text>
          <View style={styles.row}>
            {(
              [
                { id: 'demo_seed', label: 'Demo Seed Mode' },
                { id: 'strict_fixture', label: 'Strict Fixture Mode' },
              ] as const
            ).map((opt) => {
              const active = dataSourceMode === opt.id;
              return (
                <Pressable
                  key={opt.id}
                  onPress={() => setDataSourceMode(opt.id)}
                  style={[
                    styles.modeBtn,
                    {
                      backgroundColor: active
                        ? palette.accent.brandSoft
                        : palette.bg.elevated,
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
                        : palette.text.primary,
                      fontWeight: '700',
                      fontSize: typography.sizes.xs,
                    }}
                  >
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Pressable
            onPress={() => setEnableSimulatedBands(!enableSimulatedBands)}
            style={[
              styles.bandBtn,
              {
                backgroundColor: palette.bg.elevated,
                borderColor: palette.border.subtle,
              },
            ]}
          >
            <Text style={{ color: palette.text.secondary, fontSize: 12 }}>
              Biên độ Trần/Sàn giả định (Mock):{' '}
              <Text style={{ color: palette.text.primary, fontWeight: '700' }}>
                {enableSimulatedBands ? 'BẬT' : 'TẮT'}
              </Text>
            </Text>
          </Pressable>
        </Card>

        <Card style={styles.section}>
          <Text style={[styles.sectionLabel, { color: palette.text.secondary }]}>
            KỊCH BẢN KIỂM THỬ (SCENARIOS/)
          </Text>
          {SCENARIOS.map((item) => {
            const active = scenario === item.id;
            return (
              <Pressable
                key={item.id}
                onPress={() => setScenario(item.id)}
                style={[
                  styles.scenarioRow,
                  {
                    backgroundColor: active
                      ? palette.accent.brandSoft
                      : palette.bg.elevated,
                    borderColor: active
                      ? palette.accent.brand
                      : palette.border.subtle,
                  },
                ]}
              >
                <Text
                  style={{
                    color: active ? palette.accent.brand : palette.text.primary,
                    fontWeight: '600',
                    fontSize: typography.sizes.sm,
                  }}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </Card>
      </ScrollView>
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
  content: { padding: spacing.lg, gap: spacing.md },
  section: { gap: spacing.sm },
  sectionLabel: {
    fontSize: typography.sizes.xs,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  row: { flexDirection: 'row', gap: spacing.sm },
  modeBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  bandBtn: {
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  scenarioRow: {
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
});
