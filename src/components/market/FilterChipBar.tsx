import { SlidersHorizontal } from 'lucide-react-native';
import React from 'react';
import { ScrollView, StyleSheet } from 'react-native';

import { HStack } from '../ui/hstack';
import { Pressable } from '../ui/pressable';
import { Text } from '../ui/text';
import { useMarketColors } from '../theme/marketColors';
import { radius, spacing, touchTarget, useSemanticTokens } from '../theme/tokens';
import { TEXT_FONT_MULTIPLIER, typeScale } from '../theme/typography';

export interface FilterChipOption {
  value: string;
  label: string;
}

export interface FilterChipBarProps {
  options: FilterChipOption[];
  selectedValues: string | string[];
  multiSelect?: boolean;
  onSelect: (value: string) => void;
  toggleChip?: {
    label: string;
    active: boolean;
    onPress: () => void;
  };
  onOpenAdvancedFilter?: () => void;
  advancedLabel?: string;
}

/**
 * Horizontally scrollable filter chip bar supporting single/multi select with >= 44pt touch targets.
 */
export function FilterChipBar({
  options,
  selectedValues,
  multiSelect = false,
  onSelect,
  toggleChip,
  onOpenAdvancedFilter,
  advancedLabel = 'Lọc & Xếp',
}: FilterChipBarProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();

  const isSelected = (val: string) =>
    multiSelect && Array.isArray(selectedValues)
      ? selectedValues.includes(val)
      : selectedValues === val;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.scrollContent}
    >
      {options.map((opt) => {
        const active = isSelected(opt.value);
        return (
          <Pressable
            key={opt.value}
            onPress={() => onSelect(opt.value)}
            style={[
              styles.chip,
              {
                backgroundColor: active ? tokens.brandSoft : tokens.bgSurface,
                borderColor: active ? tokens.brand : tokens.borderSubtle,
              },
            ]}
          >
            <Text
              style={[
                typeScale.caption,
                {
                  color: active ? tokens.brand : tokens.textSecondary,
                  fontWeight: '700',
                },
              ]}
              numberOfLines={1}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              {opt.label}
            </Text>
          </Pressable>
        );
      })}

      {toggleChip ? (
        <Pressable
          onPress={toggleChip.onPress}
          style={[
            styles.chip,
            {
              backgroundColor: toggleChip.active
                ? marketColors.upBg
                : tokens.bgSurface,
              borderColor: toggleChip.active
                ? marketColors.up
                : tokens.borderSubtle,
            },
          ]}
        >
          <Text
            style={[
              typeScale.caption,
              {
                color: toggleChip.active
                  ? marketColors.up
                  : tokens.textSecondary,
                fontWeight: '700',
              },
            ]}
            numberOfLines={1}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            {toggleChip.label}
          </Text>
        </Pressable>
      ) : null}

      {onOpenAdvancedFilter ? (
        <Pressable
          onPress={onOpenAdvancedFilter}
          style={[
            styles.chip,
            {
              backgroundColor: tokens.bgSurface,
              borderColor: tokens.borderSubtle,
            },
          ]}
        >
          <HStack className="items-center gap-1.5">
            <SlidersHorizontal size={14} color={tokens.textSecondary} />
            <Text
              style={[
                typeScale.caption,
                { color: tokens.textSecondary, fontWeight: '700' },
              ]}
              numberOfLines={1}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              {advancedLabel}
            </Text>
          </HStack>
        </Pressable>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    gap: spacing.sm,
    alignItems: 'center',
  },
  chip: {
    minHeight: touchTarget.minHeight,
    paddingHorizontal: spacing.md + 2,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
