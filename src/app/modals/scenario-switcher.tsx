import { useRouter } from 'expo-router';
import { X } from 'lucide-react-native';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SessionStatusBanner, type SessionPhase } from '@/components';
import { Card } from '@/components/ui/card';
import { vpbankWsService } from '@/services/vpbankWsService';
import { useLiveQuoteStore, useScenarioStore } from '@/store';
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
  const mockLiveTickerEnabled = useScenarioStore(
    (s) => s.mockLiveTickerEnabled
  );
  const streamState = useLiveQuoteStore((s) => s.streamState);
  const wsTickCount = useLiveQuoteStore((s) => s.wsTickCount);
  const clearLiveQuotes = useLiveQuoteStore((s) => s.clearLiveQuotes);

  const sessionPhase: SessionPhase =
    streamState === 'LIVE'
      ? 'CONTINUOUS'
      : streamState === 'RECONNECTING' || streamState === 'CONNECTING'
        ? 'RECONNECTING'
        : streamState === 'ERROR' || streamState === 'OFFLINE'
          ? 'OFFLINE'
          : 'CLOSED';

  const statusText =
    streamState === 'LIVE' && wsTickCount === 0
      ? 'Đã kết nối (chờ khớp)'
      : streamState === 'LIVE'
        ? `Trực tuyến (${wsTickCount} tick)`
        : streamState === 'MOCK'
          ? 'Dữ liệu mô phỏng'
          : streamState === 'RECONNECTING' || streamState === 'CONNECTING'
            ? 'Đang kết nối...'
            : 'Ngoại tuyến';

  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      style={[styles.safe, { backgroundColor: palette.bg.primary }]}
    >
      <View
        style={[
          styles.header,
          { borderBottomColor: palette.border.subtle },
        ]}
      >
        <Text style={[styles.title, { color: palette.text.primary }]}>
          Cấu hình dữ liệu & Kết nối
        </Text>
        <Pressable onPress={() => router.back()} hitSlop={10}>
          <X size={20} color={palette.text.secondary} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Card
          style={[
            styles.section,
            {
              backgroundColor: palette.bg.surface,
              borderColor: palette.border.subtle,
            },
          ]}
        >
          <View style={styles.rowBetween}>
            <Text style={[styles.sectionLabel, { color: palette.text.secondary }]}>
              KẾT NỐI DỮ LIỆU TRỰC TUYẾN
            </Text>
            <SessionStatusBanner
              phase={sessionPhase}
              variant="compact"
              message={statusText}
            />
          </View>

          <View style={styles.row}>
            <Pressable
              onPress={() => vpbankWsService.reconnectLive()}
              style={[
                styles.modeBtn,
                {
                  backgroundColor: palette.accent.brandSoft,
                  borderColor: palette.accent.brand,
                },
              ]}
            >
              <Text
                style={{
                  color: palette.accent.brand,
                  fontWeight: '700',
                  fontSize: typography.sizes.xs,
                }}
              >
                Kết nối lại dữ liệu thực
              </Text>
            </Pressable>

            <Pressable
              onPress={() => vpbankWsService.toggleDemoTicker()}
              style={[
                styles.modeBtn,
                {
                  backgroundColor: mockLiveTickerEnabled
                    ? palette.stock.refBg
                    : palette.bg.elevated,
                  borderColor: mockLiveTickerEnabled
                    ? palette.stock.ref
                    : palette.border.subtle,
                },
              ]}
            >
              <Text
                style={{
                  color: mockLiveTickerEnabled
                    ? palette.stock.ref
                    : palette.text.primary,
                  fontWeight: '700',
                  fontSize: typography.sizes.xs,
                }}
              >
                {mockLiveTickerEnabled ? 'Mô phỏng biến động: BẬT' : 'Mô phỏng biến động: TẮT'}
              </Text>
            </Pressable>
          </View>

          <Pressable
            onPress={() => vpbankWsService.triggerMockResync()}
            style={[
              styles.bandBtn,
              {
                backgroundColor: palette.bg.elevated,
                borderColor: palette.border.subtle,
              },
            ]}
          >
            <Text style={{ color: palette.text.primary, fontSize: 12, fontWeight: '600' }}>
              Đồng bộ lại bảng giá nhanh (Snapshot)
            </Text>
          </Pressable>
        </Card>

        <Card
          style={[
            styles.section,
            {
              backgroundColor: palette.bg.surface,
              borderColor: palette.border.subtle,
            },
          ]}
        >
          <Text style={[styles.sectionLabel, { color: palette.text.secondary }]}>
            CHẾ ĐỘ DỮ LIỆU MÔ PHỎNG
          </Text>
          <View style={styles.row}>
            {(
              [
                { id: 'demo_seed', label: 'Dữ liệu mẫu mở rộng' },
                { id: 'strict_fixture', label: 'Dữ liệu mẫu chuẩn' },
              ] as const
            ).map((opt) => {
              const active = dataSourceMode === opt.id;
              return (
                <Pressable
                  key={opt.id}
                  onPress={() => {
                    clearLiveQuotes();
                    setDataSourceMode(opt.id);
                  }}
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
              Biên độ Trần/Sàn mô phỏng:{' '}
              <Text style={{ color: palette.text.primary, fontWeight: '700' }}>
                {enableSimulatedBands ? 'BẬT' : 'TẮT'}
              </Text>
            </Text>
          </Pressable>
        </Card>

        <Card
          style={[
            styles.section,
            {
              backgroundColor: palette.bg.surface,
              borderColor: palette.border.subtle,
            },
          ]}
        >
          <Text style={[styles.sectionLabel, { color: palette.text.secondary }]}>
            KỊCH BẢN KIỂM THỬ HỆ THỐNG
          </Text>
          {SCENARIOS.map((item) => {
            const active = scenario === item.id;
            return (
              <Pressable
                key={item.id}
                onPress={() => {
                  clearLiveQuotes();
                  setScenario(item.id);
                  if (item.id === 'ws_resync') {
                    vpbankWsService.triggerMockResync();
                  }
                }}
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
  section: {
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
  },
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
