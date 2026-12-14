import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { radius, spacing } from '@/theme/tokens';
import { usePalette } from '@/theme/usePalette';

export interface CardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  elevated?: boolean;
  noPadding?: boolean;
}

/**
 * Standard surface container styled with FinPulse Design Tokens.
 */
export function Card({
  children,
  style,
  elevated = false,
  noPadding = false,
}: CardProps) {
  const { palette } = usePalette();

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: elevated ? palette.bg.elevated : palette.bg.surface,
          borderColor: palette.border.subtle,
          padding: noPadding ? 0 : spacing.md + 2,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    borderWidth: 1,
  },
});
