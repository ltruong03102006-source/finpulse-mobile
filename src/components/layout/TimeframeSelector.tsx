import React from 'react';
import { ScrollView, StyleSheet } from 'react-native';

import { Box } from '../ui/box';
import { HStack } from '../ui/hstack';
import { Pressable } from '../ui/pressable';
import { Text } from '../ui/text';
import { radius, spacing, touchTarget, useSemanticTokens } from '../theme/tokens';
import { TEXT_FONT_MULTIPLIER, typeScale } from '../theme/typography';

export interface TimeframeOption {
  value: string;
  label: string;
}

export const DEFAULT_TIMEFRAMES: TimeframeOption[] = [
  { value: '1m', label: '1m' },
  { value: '5m', label: '5m' },
  { value: '15m', label: '15m' },
  { value: '1H', label: '1H' },
  { value: '1D', label: '1D' },
  { value: '1W', label: '1W' },
  { value: '1M', label: '1M' },
  { value: '1Y', label: '1Y' },
];

export interface TimeframeSelectorProps {
  selected: string;
  onSelect: (value: string) => void;
  options?: TimeframeOption[];
}

/**
 * Horizontal timeframe selector bar built cleanly from HStack + Pressable + Box.
 */
export function TimeframeSelector({
  selected,
  onSelect,
  options = DEFAULT_TIMEFRAMES,
}: TimeframeSelectorProps) {
  const tokens = useSemanticTokens();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.scrollContent}
    >
      <HStack className="items-center gap-1.5">
        {options.map((opt) => {
          const active =
            selected.toUpperCase() === opt.value.toUpperCase();
          return (
            <Pressable
              key={opt.value}
              onPress={() => onSelect(opt.value)}
              style={[
                styles.pill,
                {
                  backgroundColor: active ? tokens.brandSoft : tokens.bgSurface,
                  borderColor: active ? tokens.brand : tokens.borderSubtle,
                },
              ]}
            >
              <Box>
                <Text
                  style={[
                    typeScale.caption,
                    {
                      color: active ? tokens.brand : tokens.textSecondary,
                      fontWeight: active ? '800' : '700',
                    },
                  ]}
                  numberOfLines={1}
                  maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                >
                  {opt.label}
                </Text>
              </Box>
            </Pressable>
          );
        })}
      </HStack>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingVertical: 2,
  },
  pill: {
    minWidth: touchTarget.minWidth,
    minHeight: touchTarget.minHeight - 6,
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
