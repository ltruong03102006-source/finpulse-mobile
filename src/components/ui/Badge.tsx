import React from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { radius } from '@/theme/tokens';
import { usePalette } from '@/theme/usePalette';
import type { ExchangeCode, StreamConnectionState } from '@/types';

export interface BadgeProps {
  label: string;
  color?: string;
  backgroundColor?: string;
  size?: 'sm' | 'md';
  style?: StyleProp<ViewStyle>;
}

/**
 * Compact pill badge for exchange labels, status indicators, and fundamental tags.
 */
export function Badge({
  label,
  color,
  backgroundColor,
  size = 'sm',
  style,
}: BadgeProps) {
  const { palette } = usePalette();
  const fg = color ?? palette.text.secondary;
  const bg = backgroundColor ?? palette.bg.elevated;

  return (
    <View
      style={[
        styles.badge,
        size === 'md' ? styles.badgeMd : styles.badgeSm,
        { backgroundColor: bg },
        style,
      ]}
    >
      <Text
        style={[
          styles.label,
          size === 'md' ? styles.labelMd : styles.labelSm,
          { color: fg },
        ]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </View>
  );
}

export function ExchangeBadge({ exchange }: { exchange: ExchangeCode }) {
  const { palette } = usePalette();
  const color =
    exchange === 'HOSE'
      ? palette.exchange.HOSE
      : exchange === 'HNX'
        ? palette.exchange.HNX
        : exchange === 'UPCOM'
          ? palette.exchange.UPCOM
          : palette.exchange.default;

  return (
    <Badge
      label={exchange || 'N/A'}
      color={color}
      backgroundColor={`${color}22`}
      size="sm"
    />
  );
}

export function StreamStatusBadge({
  streamState,
  wsTickCount = 0,
}: {
  streamState: StreamConnectionState;
  wsTickCount?: number;
}) {
  const { palette } = usePalette();

  const label =
    streamState === 'LIVE' && wsTickCount === 0
      ? 'CONNECTED (NO TICK)'
      : streamState;

  const { fg, bg } = (() => {
    switch (label) {
      case 'LIVE':
        return { fg: palette.stock.up, bg: palette.stock.upBg };
      case 'CONNECTED (NO TICK)':
        return { fg: palette.stock.floor, bg: palette.stock.floorBg };
      case 'CONNECTING':
      case 'RECONNECTING':
        return { fg: palette.stock.ref, bg: palette.stock.refBg };
      case 'MOCK':
        return { fg: palette.accent.brand, bg: palette.accent.brandSoft };
      case 'ERROR':
        return { fg: palette.stock.down, bg: palette.stock.downBg };
      default:
        return { fg: palette.text.secondary, bg: palette.bg.elevated };
    }
  })();

  return <Badge label={label} color={fg} backgroundColor={bg} size="md" />;
}

const styles = StyleSheet.create({
  badge: {
    borderRadius: radius.sm,
    alignSelf: 'flex-start',
    justifyContent: 'center',
  },
  badgeSm: {
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  badgeMd: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  label: {
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  labelSm: {
    fontSize: 10,
  },
  labelMd: {
    fontSize: 11,
  },
});
