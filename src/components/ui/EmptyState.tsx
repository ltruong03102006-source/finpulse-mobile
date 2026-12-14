import { Inbox } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { radius, spacing, typography } from '@/theme/tokens';
import { usePalette } from '@/theme/usePalette';

export interface EmptyStateProps {
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: React.ReactNode;
}

/**
 * Friendly empty state for `data_status: "no_data"`, empty searches, or empty watchlists.
 */
export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
  icon,
}: EmptyStateProps) {
  const { palette } = usePalette();

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: palette.bg.surface,
          borderColor: palette.border.subtle,
        },
      ]}
    >
      <View
        style={[
          styles.iconCircle,
          { backgroundColor: palette.bg.elevated },
        ]}
      >
        {icon ?? <Inbox size={22} color={palette.text.muted} />}
      </View>

      <Text style={[styles.title, { color: palette.text.primary }]}>
        {title}
      </Text>

      {description ? (
        <Text style={[styles.description, { color: palette.text.secondary }]}>
          {description}
        </Text>
      ) : null}

      {actionLabel && onAction ? (
        <Pressable
          onPress={onAction}
          style={({ pressed }) => [
            styles.button,
            {
              backgroundColor: palette.accent.brandSoft,
              borderColor: palette.accent.brand,
              opacity: pressed ? 0.75 : 1,
            },
          ]}
        >
          <Text style={[styles.buttonText, { color: palette.accent.brand }]}>
            {actionLabel}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.sm,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  title: {
    fontSize: typography.sizes.md,
    fontWeight: '700',
    textAlign: 'center',
  },
  description: {
    fontSize: typography.sizes.sm,
    textAlign: 'center',
    lineHeight: 18,
  },
  button: {
    marginTop: spacing.xs,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  buttonText: {
    fontSize: typography.sizes.sm,
    fontWeight: '700',
  },
});
