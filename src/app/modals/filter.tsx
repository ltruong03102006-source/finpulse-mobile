import { useRouter } from 'expo-router';
import { X } from 'lucide-react-native';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Card } from '@/components/ui/card';
import { useFilterStore } from '@/store';
import { radius, spacing, typography } from '@/theme/tokens';
import { usePalette } from '@/theme/usePalette';
import type { ExchangeCode, InstrumentSortField } from '@/types';

const EXCHANGES: Array<ExchangeCode | 'ALL'> = ['ALL', 'HOSE', 'HNX', 'UPCOM'];
const SECTORS: string[] = [
  'ALL',
  'Consumer Defensive',
  'Technology',
  'Real Estate',
  'Industrials',
];
const SORT_OPTIONS: Array<{ field: InstrumentSortField; label: string }> = [
  { field: 'symbol', label: 'Mã chứng khoán (A-Z)' },
  { field: 'close', label: 'Giá khớp' },
  { field: 'change_pct', label: '% Biến động' },
  { field: 'volume', label: 'Khối lượng' },
];

export default function FilterModalScreen() {
  const router = useRouter();
  const { palette } = usePalette();

  const exchange = useFilterStore((s) => s.exchange);
  const setExchange = useFilterStore((s) => s.setExchange);
  const sector = useFilterStore((s) => s.sector);
  const setSector = useFilterStore((s) => s.setSector);
  const hasQuoteOnly = useFilterStore((s) => s.hasQuoteOnly);
  const setHasQuoteOnly = useFilterStore((s) => s.setHasQuoteOnly);
  const sortBy = useFilterStore((s) => s.sortBy);
  const sortDir = useFilterStore((s) => s.sortDir);
  const setSort = useFilterStore((s) => s.setSort);
  const resetFilters = useFilterStore((s) => s.resetFilters);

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
          Lọc & Sắp xếp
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
          <Text style={[styles.sectionLabel, { color: palette.text.secondary }]}>
            SÀN GIAO DỊCH
          </Text>
          <View style={styles.chipsRow}>
            {EXCHANGES.map((ex) => {
              const active = exchange === ex;
              return (
                <Pressable
                  key={ex}
                  onPress={() => setExchange(ex)}
                  style={[
                    styles.chip,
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
                    {ex === 'ALL' ? 'Tất cả' : ex}
                  </Text>
                </Pressable>
              );
            })}
          </View>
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
            NHÓM NGÀNH (SECTOR)
          </Text>
          <View style={styles.chipsRow}>
            {SECTORS.map((sec) => {
              const active = sector === sec;
              return (
                <Pressable
                  key={sec}
                  onPress={() => setSector(sec)}
                  style={[
                    styles.chip,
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
                    {sec === 'ALL' ? 'Tất cả ngành' : sec}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Pressable
            onPress={() => setHasQuoteOnly(!hasQuoteOnly)}
            style={[
              styles.sortRow,
              {
                backgroundColor: hasQuoteOnly
                  ? palette.stock.upBg
                  : palette.bg.elevated,
                borderColor: hasQuoteOnly
                  ? palette.stock.up
                  : palette.border.subtle,
              },
            ]}
          >
            <Text
              style={{
                color: hasQuoteOnly ? palette.stock.up : palette.text.primary,
                fontWeight: '700',
                fontSize: typography.sizes.sm,
              }}
            >
              Chỉ hiển thị mã có dữ liệu giá
            </Text>
            <Text
              style={{
                color: hasQuoteOnly ? palette.stock.up : palette.text.muted,
                fontWeight: '700',
                fontSize: typography.sizes.xs,
              }}
            >
              {hasQuoteOnly ? 'BẬT' : 'TẮT'}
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
            SẮP XẾP THEO
          </Text>
          {SORT_OPTIONS.map((opt) => {
            const active = sortBy === opt.field;
            return (
              <Pressable
                key={opt.field}
                onPress={() => setSort(opt.field)}
                style={[
                  styles.sortRow,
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
                    fontWeight: '700',
                    fontSize: typography.sizes.sm,
                  }}
                >
                  {opt.label}
                </Text>
                {active ? (
                  <Text
                    style={{
                      color: palette.accent.brand,
                      fontSize: typography.sizes.xs,
                      fontWeight: '700',
                    }}
                  >
                    {sortDir === 'asc' ? 'Tăng dần' : 'Giảm dần'}
                  </Text>
                ) : null}
              </Pressable>
            );
          })}
        </Card>

        <View style={styles.footer}>
          <Pressable
            onPress={resetFilters}
            style={[
              styles.footerBtn,
              {
                backgroundColor: palette.bg.surface,
                borderColor: palette.border.strong,
              },
            ]}
          >
            <Text style={{ color: palette.text.primary, fontWeight: '700' }}>
              Đặt lại
            </Text>
          </Pressable>
          <Pressable
            onPress={() => router.back()}
            style={[
              styles.footerBtn,
              {
                backgroundColor: palette.accent.brand,
                borderColor: palette.accent.brand,
              },
            ]}
          >
            <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>Áp dụng</Text>
          </Pressable>
        </View>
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
  sectionLabel: {
    fontSize: typography.sizes.xs,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  sortRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  footer: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  footerBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
});
