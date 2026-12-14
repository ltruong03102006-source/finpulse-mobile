import React, { useEffect, useRef } from 'react';
import {
  Animated,
  StyleSheet,
  View,
  type DimensionValue,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { radius, spacing } from '@/theme/tokens';
import { usePalette } from '@/theme/usePalette';

export interface SkeletonBoxProps {
  width?: DimensionValue;
  height?: number;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * Pulsing placeholder block for Skeleton loading states.
 */
export function SkeletonBox({
  width = '100%',
  height = 14,
  borderRadius = radius.sm,
  style,
}: SkeletonBoxProps) {
  const { palette } = usePalette();
  const opacity = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.9,
          duration: 750,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.45,
          duration: 750,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={[
        {
          width,
          height,
          borderRadius,
          backgroundColor: palette.bg.elevated,
          opacity,
        },
        style,
      ]}
    />
  );
}

export function MarketRowSkeleton() {
  const { palette } = usePalette();

  return (
    <View
      style={[
        styles.row,
        {
          backgroundColor: palette.bg.surface,
          borderBottomColor: palette.border.subtle,
        },
      ]}
    >
      <SkeletonBox width={40} height={40} borderRadius={radius.md} />
      <View style={styles.rowCenter}>
        <SkeletonBox width="45%" height={14} />
        <SkeletonBox width="75%" height={11} />
      </View>
      <View style={styles.rowRight}>
        <SkeletonBox width={68} height={15} />
        <SkeletonBox width={86} height={18} />
      </View>
    </View>
  );
}

export function CardSkeleton({ height = 110 }: { height?: number }) {
  const { palette } = usePalette();

  return (
    <View
      style={[
        styles.card,
        {
          height,
          backgroundColor: palette.bg.surface,
          borderColor: palette.border.subtle,
        },
      ]}
    >
      <SkeletonBox width="38%" height={13} />
      <SkeletonBox width="85%" height={18} />
      <SkeletonBox width="62%" height={13} />
    </View>
  );
}

export function ChartSkeleton() {
  const { palette } = usePalette();

  return (
    <View
      style={[
        styles.chartCard,
        {
          backgroundColor: palette.bg.surface,
          borderColor: palette.border.subtle,
        },
      ]}
    >
      <View style={styles.chartHeader}>
        <SkeletonBox width={90} height={14} />
        <SkeletonBox width={120} height={24} borderRadius={radius.full} />
      </View>
      <SkeletonBox width="100%" height={160} borderRadius={radius.md} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowCenter: {
    flex: 1,
    gap: 6,
  },
  rowRight: {
    alignItems: 'flex-end',
    gap: 6,
  },
  card: {
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.md + 2,
    justifyContent: 'space-between',
  },
  chartCard: {
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.md + 2,
    gap: spacing.md,
  },
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});
