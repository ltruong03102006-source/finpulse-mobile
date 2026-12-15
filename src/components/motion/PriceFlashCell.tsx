import React, { useEffect, useRef } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { useMarketColors } from '../theme/marketColors';
import { radius } from '../theme/tokens';

export interface PriceFlashCellProps {
  value: number | string | null | undefined;
  previousValue?: number | string | null;
  durationMs?: number;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

function toNumeric(val: number | string | null | undefined): number | null {
  if (val === null || val === undefined || val === '') return null;
  const num = Number(val);
  return Number.isFinite(num) ? num : null;
}

/**
 * UI-thread Reanimated price cell that flashes green/red background for ~400ms
 * whenever `value` ticks higher or lower compared to the prior tick.
 */
export function PriceFlashCell({
  value,
  previousValue,
  durationMs = 400,
  borderRadius = radius.sm,
  style,
  children,
}: PriceFlashCellProps) {
  const marketColors = useMarketColors();
  const prevRef = useRef<number | null>(toNumeric(previousValue ?? value));
  const flashOpacity = useSharedValue(0);
  const flashColor = useSharedValue(marketColors.flashUpBg);

  const currentNum = toNumeric(value);
  const explicitPrevNum =
    previousValue !== undefined ? toNumeric(previousValue) : undefined;

  useEffect(() => {
    const baseline =
      explicitPrevNum !== undefined ? explicitPrevNum : prevRef.current;

    if (
      currentNum !== null &&
      baseline !== null &&
      currentNum !== baseline
    ) {
      flashColor.value =
        currentNum > baseline
          ? marketColors.flashUpBg
          : marketColors.flashDownBg;

      const fadeInMs = Math.min(80, Math.round(durationMs * 0.2));
      const fadeOutMs = Math.max(120, durationMs - fadeInMs);
      flashOpacity.value = withSequence(
        withTiming(1, { duration: fadeInMs }),
        withTiming(0, { duration: fadeOutMs })
      );
    }

    if (explicitPrevNum === undefined) {
      prevRef.current = currentNum;
    }
  }, [
    currentNum,
    explicitPrevNum,
    durationMs,
    flashColor,
    flashOpacity,
    marketColors.flashUpBg,
    marketColors.flashDownBg,
  ]);

  const animatedOverlayStyle = useAnimatedStyle(() => ({
    opacity: flashOpacity.value,
    backgroundColor: flashColor.value,
  }));

  return (
    <Animated.View style={[{ position: 'relative', borderRadius }, style]}>
      <Animated.View
        pointerEvents="none"
        style={[
          {
            position: 'absolute',
            top: -2,
            bottom: -2,
            left: -4,
            right: -4,
            borderRadius,
          },
          animatedOverlayStyle,
        ]}
      />
      {children}
    </Animated.View>
  );
}
