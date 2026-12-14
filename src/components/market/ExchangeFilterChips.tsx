import { SlidersHorizontal } from 'lucide-react-native';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { radius, spacing, typography } from '@/theme/tokens';
import { usePalette } from '@/theme/usePalette';
import type { ExchangeCode } from '@/types';

export interface ExchangeFilterChipsProps {
  selectedExchange: ExchangeCode | 'ALL';
  onSelectExchange: (exchange: ExchangeCode | 'ALL') => void;
  hasQuoteOnly?: boolean;
  onToggleHasQuoteOnly?: () => void;
  onOpenFilterModal?: () => void;
}

const EXCHANGES: Array<{ label: string; value: ExchangeCode | 'ALL' }> = [
  { label: 'Tất cả', value: 'ALL' },
  { label: 'HOSE', value: 'HOSE' },
  { label: 'HNX', value: 'HNX' },
  { label: 'UPCOM', value: 'UPCOM' },
];

/**
 * Quick filter chips for exchanges, quote availability, and advanced filter sheet trigger.
 */
export function ExchangeFilterChips({
  selectedExchange,
  onSelectExchange,
  hasQuoteOnly = false,
  onToggleHasQuoteOnly,
  onOpenFilterModal,
}: ExchangeFilterChipsProps) {
  const { palette } = usePalette();

  return (
    <View style={styles.wrapper}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {EXCHANGES.map((item) => {
          const active = selectedExchange === item.value;
          return (
            <Pressable
              key={item.value}
              onPress={() => onSelectExchange(item.value)}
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
                {item.label}
              </Text>
            </Pressable>
          );
        })}

        {onToggleHasQuoteOnly ? (
          <Pressable
            onPress={onToggleHasQuoteOnly}
            style={[
              styles.chip,
              {
                backgroundColor: hasQuoteOnly
                  ? palette.stock.upBg
                  : palette.bg.surface,
                borderColor: hasQuoteOnly
                  ? palette.stock.up
                  : palette.border.subtle,
              },
            ]}
          >
            <Text
              style={[
                styles.chipText,
                {
                  color: hasQuoteOnly
                    ? palette.stock.up
                    : palette.text.secondary,
                },
              ]}
            >
              Có giá
            </Text>
          </Pressable>
        ) : null}

        {onOpenFilterModal ? (
          <Pressable
            onPress={onOpenFilterModal}
            style={[
              styles.chip,
              styles.iconChip,
              {
                backgroundColor: palette.bg.surface,
                borderColor: palette.border.subtle,
              },
            ]}
          >
            <SlidersHorizontal size={13} color={palette.text.secondary} />
            <Text style={[styles.chipText, { color: palette.text.secondary }]}>
              Lọc & Xếp
            </Text>
          </Pressable>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    height: 36,
  },
  scrollContent: {
    gap: spacing.sm,
    alignItems: 'center',
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  iconChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  chipText: {
    fontSize: typography.sizes.xs,
    fontWeight: '700',
  },
});
