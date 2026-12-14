import { AlertTriangle, RotateCcw } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ApiHttpError } from '@/types';
import { radius, spacing, typography } from '@/theme/tokens';
import { usePalette } from '@/theme/usePalette';
import { mapApiErrorToMessage } from '@/utils/formatters';

export interface ErrorBannerProps {
  error: unknown;
  onRetry?: () => void;
  title?: string;
}

/**
 * Displays structured HTTP/API error messages (400/404/503) with an optional Retry CTA.
 */
export function ErrorBanner({
  error,
  onRetry,
  title = 'Không thể tải dữ liệu',
}: ErrorBannerProps) {
  const { palette } = usePalette();

  const detail =
    error instanceof ApiHttpError
      ? mapApiErrorToMessage(error.code)
      : error instanceof Error
        ? error.message
        : 'Đã xảy ra lỗi kết nối.';

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: palette.stock.downBg,
          borderColor: palette.stock.down,
        },
      ]}
    >
      <View style={styles.row}>
        <AlertTriangle size={18} color={palette.stock.down} />
        <View style={styles.textCol}>
          <Text style={[styles.title, { color: palette.stock.down }]}>
            {title}
          </Text>
          <Text style={[styles.detail, { color: palette.text.primary }]}>
            {detail}
          </Text>
        </View>
      </View>

      {onRetry ? (
        <Pressable
          onPress={onRetry}
          style={({ pressed }) => [
            styles.retryBtn,
            {
              backgroundColor: palette.bg.surface,
              borderColor: palette.stock.down,
              opacity: pressed ? 0.75 : 1,
            },
          ]}
        >
          <RotateCcw size={13} color={palette.stock.down} />
          <Text style={[styles.retryText, { color: palette.stock.down }]}>
            Thử lại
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
    padding: spacing.md,
    gap: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  textCol: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: typography.sizes.sm,
    fontWeight: '700',
  },
  detail: {
    fontSize: typography.sizes.xs,
    lineHeight: 16,
  },
  retryBtn: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  retryText: {
    fontSize: typography.sizes.xs,
    fontWeight: '700',
  },
});
