import { Check, ChevronsRight } from 'lucide-react-native';
import React, { useCallback, useMemo, useState } from 'react';
import { LayoutChangeEvent, Platform, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { Text } from '../ui/text';
import { useMarketColors } from '../theme/marketColors';
import { radius, touchTarget, useSemanticTokens } from '../theme/tokens';
import { TEXT_FONT_MULTIPLIER, typeScale } from '../theme/typography';

export interface SwipeToConfirmButtonProps {
  label?: string;
  confirmedLabel?: string;
  side?: 'BUY' | 'SELL' | 'NEUTRAL';
  disabled?: boolean;
  onConfirm: () => void;
}

const THUMB_SIZE = 44;
const TRACK_PADDING = 4;

function triggerSafeHaptic() {
  if (Platform.OS === 'web') return;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Haptics = require('expo-haptics');
    Haptics?.notificationAsync?.(
      Haptics.NotificationFeedbackType?.Success ?? 'success'
    )?.catch?.(() => {});
  } catch {
    // Graceful no-op when expo-haptics is unavailable
  }
}

/**
 * Anti-misclick swipe-to-confirm slider for stock order placement with guarded haptics.
 */
export function SwipeToConfirmButton({
  label = 'Trượt để xác nhận đặt lệnh',
  confirmedLabel = 'Đã gửi lệnh',
  side = 'BUY',
  disabled = false,
  onConfirm,
}: SwipeToConfirmButtonProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();

  const [trackWidth, setTrackWidth] = useState(280);
  const [confirmed, setConfirmed] = useState(false);

  const maxTravel = Math.max(40, trackWidth - THUMB_SIZE - TRACK_PADDING * 2);
  const translateX = useSharedValue(0);

  const accentBg =
    side === 'BUY'
      ? marketColors.buyPrimary
      : side === 'SELL'
        ? marketColors.sellPrimary
        : tokens.brand;

  const handleLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0) setTrackWidth(w);
  };

  const completeConfirm = useCallback(() => {
    setConfirmed(true);
    triggerSafeHaptic();
    onConfirm();
    setTimeout(() => {
      setConfirmed(false);
      translateX.value = withTiming(0, { duration: 220 });
    }, 900);
  }, [onConfirm, translateX]);

  const panGesture = useMemo(
    () =>
      Gesture.Pan()
        .enabled(!disabled && !confirmed)
        .onUpdate((e) => {
          const next = Math.max(0, Math.min(maxTravel, e.translationX));
          translateX.value = next;
        })
        .onEnd(() => {
          if (translateX.value >= maxTravel * 0.82) {
            translateX.value = withTiming(maxTravel, { duration: 120 });
            runOnJS(completeConfirm)();
          } else {
            translateX.value = withSpring(0, { damping: 16, stiffness: 210 });
          }
        }),
    [disabled, confirmed, maxTravel, translateX, completeConfirm]
  );

  const thumbStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const fillStyle = useAnimatedStyle(() => ({
    width: translateX.value + THUMB_SIZE + TRACK_PADDING,
  }));

  return (
    <View
      onLayout={handleLayout}
      style={[
        styles.track,
        {
          backgroundColor: disabled ? tokens.bgElevated : `${accentBg}24`,
          borderColor: disabled ? tokens.borderSubtle : accentBg,
          opacity: disabled ? 0.55 : 1,
        },
      ]}
    >
      <Animated.View
        style={[
          styles.progressFill,
          { backgroundColor: disabled ? tokens.borderSubtle : `${accentBg}38` },
          fillStyle,
        ]}
      />

      <Text
        style={[
          typeScale.bodySmall,
          {
            color: disabled ? tokens.textMuted : tokens.textPrimary,
            fontWeight: '700',
            textAlign: 'center',
            paddingHorizontal: THUMB_SIZE + 8,
          },
        ]}
        numberOfLines={1}
        maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
      >
        {confirmed ? confirmedLabel : label}
      </Text>

      <GestureDetector gesture={panGesture}>
        <Animated.View
          style={[
            styles.thumb,
            { backgroundColor: disabled ? tokens.textMuted : accentBg },
            thumbStyle,
          ]}
        >
          {confirmed ? (
            <Check size={20} color="#FFFFFF" />
          ) : (
            <ChevronsRight size={20} color="#FFFFFF" />
          )}
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    minHeight: touchTarget.minHeight + TRACK_PADDING * 2,
    borderRadius: radius.full,
    borderWidth: 1,
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  progressFill: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    borderRadius: radius.full,
  },
  thumb: {
    position: 'absolute',
    left: TRACK_PADDING,
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
