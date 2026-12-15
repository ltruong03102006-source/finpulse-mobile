import React from 'react';
import { ScrollView, StyleSheet } from 'react-native';

import { HStack } from '../ui/hstack';
import { Pressable } from '../ui/pressable';
import { Text } from '../ui/text';
import type { TechnicalIndicatorKey } from '../charts/CandlestickChart';
import { radius, spacing, touchTarget, useSemanticTokens } from '../theme/tokens';
import { TEXT_FONT_MULTIPLIER, typeScale } from '../theme/typography';

export interface IndicatorToolbarProps {
  activeIndicators: TechnicalIndicatorKey[];
  onToggle: (indicator: TechnicalIndicatorKey) => void;
  availableIndicators?: TechnicalIndicatorKey[];
}

const DEFAULT_INDICATORS: TechnicalIndicatorKey[] = [
  'MA',
  'EMA',
  'BOLL',
  'RSI',
  'MACD',
];

/**
 * Technical indicator toggle chip bar attached above/below candlestick charts.
 */
export function IndicatorToolbar({
  activeIndicators,
  onToggle,
  availableIndicators = DEFAULT_INDICATORS,
}: IndicatorToolbarProps) {
  const tokens = useSemanticTokens();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.scrollContent}
    >
      <HStack className="items-center gap-1.5">
        {availableIndicators.map((ind) => {
          const active = activeIndicators.includes(ind);
          return (
            <Pressable
              key={ind}
              onPress={() => onToggle(ind)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? tokens.brandSoft : tokens.bgElevated,
                  borderColor: active ? tokens.brand : tokens.borderSubtle,
                },
              ]}
            >
              <Text
                style={[
                  typeScale.micro,
                  {
                    color: active ? tokens.brand : tokens.textSecondary,
                    fontWeight: active ? '800' : '700',
                  },
                ]}
                numberOfLines={1}
                maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
              >
                {ind}
              </Text>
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
  chip: {
    minHeight: touchTarget.minHeight - 10,
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
