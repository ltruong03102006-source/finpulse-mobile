import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { Pressable } from '../ui/pressable';
import { Text } from '../ui/text';
import { useMarketColors } from '../theme/marketColors';
import { radius, spacing, touchTarget, useSemanticTokens } from '../theme/tokens';
import { TEXT_FONT_MULTIPLIER, typeScale } from '../theme/typography';

export interface SwipeAction {
  key: string;
  label: string;
  tone: 'buy' | 'sell' | 'danger' | 'neutral' | 'brand';
  onPress: () => void;
  icon?: React.ReactNode;
}

export interface SwipeableRowProps {
  leftActions?: SwipeAction[];
  rightActions?: SwipeAction[];
  actionWidth?: number;
  disabled?: boolean;
  children: React.ReactNode;
}

/**
 * UI-thread swipeable row revealing quick trading/watchlist/order actions on left/right swipe.
 */
export function SwipeableRow({
  leftActions = [],
  rightActions = [],
  actionWidth = 72,
  disabled = false,
  children,
}: SwipeableRowProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();

  const maxLeft = leftActions.length * actionWidth;
  const maxRight = rightActions.length * actionWidth;

  const translateX = useSharedValue(0);
  const startX = useSharedValue(0);

  const resolveColors = (tone: SwipeAction['tone']) => {
    switch (tone) {
      case 'buy':
        return { bg: marketColors.buyPrimary, fg: '#FFFFFF' };
      case 'sell':
      case 'danger':
        return { bg: marketColors.sellPrimary, fg: '#FFFFFF' };
      case 'brand':
        return { bg: tokens.brand, fg: '#FFFFFF' };
      default:
        return { bg: tokens.bgElevated, fg: tokens.textPrimary };
    }
  };

  const panGesture = useMemo(
    () =>
      Gesture.Pan()
        .enabled(!disabled && (maxLeft > 0 || maxRight > 0))
        .activeOffsetX([-12, 12])
        .failOffsetY([-10, 10])
        .onBegin(() => {
          startX.value = translateX.value;
        })
        .onUpdate((e) => {
          const next = startX.value + e.translationX;
          const clamped = Math.max(-maxRight, Math.min(maxLeft, next));
          translateX.value = clamped;
        })
        .onEnd((e) => {
          const current = translateX.value;
          const vx = e.velocityX;
          if (maxLeft > 0 && (current > maxLeft * 0.45 || vx > 450)) {
            translateX.value = withSpring(maxLeft, { damping: 18, stiffness: 200 });
          } else if (maxRight > 0 && (current < -maxRight * 0.45 || vx < -450)) {
            translateX.value = withSpring(-maxRight, { damping: 18, stiffness: 200 });
          } else {
            translateX.value = withSpring(0, { damping: 18, stiffness: 200 });
          }
        }),
    [disabled, maxLeft, maxRight, startX, translateX]
  );

  const contentStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const handleActionPress = (action: SwipeAction) => {
    translateX.value = withSpring(0, { damping: 18, stiffness: 200 });
    action.onPress();
  };

  return (
    <View style={styles.container}>
      {leftActions.length > 0 ? (
        <View style={[styles.actionsPane, styles.leftPane]}>
          {leftActions.map((act) => {
            const c = resolveColors(act.tone);
            return (
              <Pressable
                key={act.key}
                onPress={() => handleActionPress(act)}
                style={[
                  styles.actionBtn,
                  { width: actionWidth, backgroundColor: c.bg },
                ]}
              >
                {act.icon}
                <Text
                  style={[
                    typeScale.micro,
                    { color: c.fg, fontWeight: '700', textAlign: 'center' },
                  ]}
                  numberOfLines={1}
                  maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                >
                  {act.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      {rightActions.length > 0 ? (
        <View style={[styles.actionsPane, styles.rightPane]}>
          {rightActions.map((act) => {
            const c = resolveColors(act.tone);
            return (
              <Pressable
                key={act.key}
                onPress={() => handleActionPress(act)}
                style={[
                  styles.actionBtn,
                  { width: actionWidth, backgroundColor: c.bg },
                ]}
              >
                {act.icon}
                <Text
                  style={[
                    typeScale.micro,
                    { color: c.fg, fontWeight: '700', textAlign: 'center' },
                  ]}
                  numberOfLines={1}
                  maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                >
                  {act.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      <GestureDetector gesture={panGesture}>
        <Animated.View style={[styles.foreground, contentStyle]}>
          {children}
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    overflow: 'hidden',
  },
  actionsPane: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    flexDirection: 'row',
  },
  leftPane: {
    left: 0,
  },
  rightPane: {
    right: 0,
  },
  actionBtn: {
    minHeight: touchTarget.minHeight,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xs,
    gap: 3,
    borderRadius: radius.sm,
  },
  foreground: {
    width: '100%',
  },
});
