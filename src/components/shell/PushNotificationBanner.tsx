import {
  Bell,
  BellRing,
  Calendar,
  CheckCircle2,
  ShieldAlert,
  Wallet,
  X,
} from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Badge, BadgeText } from '../ui/badge';
import { Box } from '../ui/box';
import { HStack } from '../ui/hstack';
import { Pressable } from '../ui/pressable';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { useMarketColors } from '../theme/marketColors';
import {
  radius,
  spacing,
  touchTarget,
  useSemanticTokens,
} from '../theme/tokens';
import {
  TEXT_FONT_MULTIPLIER,
  tabularNumsStyle,
  typeScale,
} from '../theme/typography';
import type {
  PushNotificationCategory,
  PushNotificationPayload,
} from '../types/uiModels';
import { extractShortTicker } from '../utils/format';

export type { PushNotificationCategory, PushNotificationPayload };

export interface PushNotificationBannerProps {
  visible: boolean;
  notification: PushNotificationPayload | null;
  autoHideMs?: number;
  enableHaptics?: boolean;
  blurTarget?: React.RefObject<React.ComponentRef<typeof View> | null>;
  onPress?: (notification: PushNotificationPayload) => void;
  onActionPress?: (notification: PushNotificationPayload) => void;
  onDismiss: () => void;
}

let cachedBlurViewModule: React.ComponentType<any> | null | undefined;

function getOptionalBlurView(): React.ComponentType<any> | null {
  if (cachedBlurViewModule !== undefined) return cachedBlurViewModule;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    cachedBlurViewModule = require('expo-blur')?.BlurView ?? null;
  } catch {
    cachedBlurViewModule = null;
  }
  return cachedBlurViewModule ?? null;
}

function triggerNotificationHapticSafe(): void {
  if (Platform.OS === 'web') return;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Haptics = require('expo-haptics');
    Haptics?.notificationAsync?.(
      Haptics.NotificationFeedbackType?.Success
    )?.catch?.(() => {});
  } catch {
    // Optional dependency fallback
  }
}

/**
 * Floating in-app Push Notification banner sliding down from top safe-area,
 * supporting auto-dismiss, swipe-up to close, haptic feedback, and Light/Dark tokens.
 */
export function PushNotificationBanner({
  visible,
  notification,
  autoHideMs = 4500,
  enableHaptics = true,
  blurTarget,
  onPress,
  onActionPress,
  onDismiss,
}: PushNotificationBannerProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();
  const insets = useSafeAreaInsets();
  const [pressed, setPressed] = useState(false);

  const translateY = useSharedValue(-160);
  const opacity = useSharedValue(0);

  useEffect(() => {
    setPressed(false);
    if (visible && notification) {
      translateY.value = withSpring(0, { damping: 18, stiffness: 210 });
      opacity.value = withTiming(1, {
        duration: 180,
        easing: Easing.out(Easing.quad),
      });
      if (enableHaptics) {
        triggerNotificationHapticSafe();
      }
    } else {
      translateY.value = withTiming(-160, { duration: 180 });
      opacity.value = withTiming(0, { duration: 160 });
    }
  }, [visible, notification, enableHaptics, translateY, opacity]);

  useEffect(() => {
    if (!visible || !notification || autoHideMs <= 0) return;
    const timer = setTimeout(() => {
      onDismiss();
    }, autoHideMs);
    return () => clearTimeout(timer);
  }, [visible, notification, autoHideMs, onDismiss]);

  const panGesture = Gesture.Pan()
    .activeOffsetY([-8, 8])
    .onUpdate((e) => {
      if (e.translationY < 0) {
        translateY.value = e.translationY;
      }
    })
    .onEnd((e) => {
      if (e.translationY < -36 || e.velocityY < -400) {
        translateY.value = withTiming(-160, { duration: 160 });
        opacity.value = withTiming(0, { duration: 150 });
        runOnJS(onDismiss)();
      } else {
        translateY.value = withSpring(0, { damping: 18, stiffness: 210 });
      }
    });

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
    opacity: opacity.value,
  }));

  if (!visible || !notification) {
    return null;
  }

  const resolveMeta = (cat: PushNotificationCategory) => {
    switch (cat) {
      case 'ORDER':
        return {
          fg: marketColors.up,
          bg: marketColors.upBg,
          icon: <CheckCircle2 size={18} color={marketColors.up} />,
          tag: 'Khớp lệnh',
        };
      case 'CASH':
        return {
          fg: tokens.brand,
          bg: tokens.brandSoft,
          icon: <Wallet size={18} color={tokens.brand} />,
          tag: 'Dòng tiền',
        };
      case 'ALERT':
        return {
          fg: marketColors.ref,
          bg: marketColors.refBg,
          icon: <BellRing size={18} color={marketColors.ref} />,
          tag: 'Cảnh báo giá',
        };
      case 'EVENT':
        return {
          fg: marketColors.ceil,
          bg: marketColors.ceilBg,
          icon: <Calendar size={18} color={marketColors.ceil} />,
          tag: 'Sự kiện',
        };
      case 'SECURITY':
        return {
          fg: marketColors.down,
          bg: marketColors.downBg,
          icon: <ShieldAlert size={18} color={marketColors.down} />,
          tag: 'Bảo mật',
        };
      case 'SYSTEM':
      default:
        return {
          fg: tokens.brand,
          bg: tokens.brandSoft,
          icon: <Bell size={18} color={tokens.brand} />,
          tag: 'Hệ thống',
        };
    }
  };

  const meta = resolveMeta(notification.category);
  const isDark = tokens.mode === 'dark';
  const BlurViewModule = getOptionalBlurView();
  const hasBlurView = Boolean(BlurViewModule);
  // expo-blur 58 on Android requires blurTarget for dimezisBlurView to blur the underlying view.
  const hasActiveBackdropBlur =
    hasBlurView && (Platform.OS !== 'android' || Boolean(blurTarget));

  const glassSurfaceBg = isDark
    ? hasActiveBackdropBlur
      ? 'rgba(18, 24, 38, 0.80)'
      : 'rgba(18, 24, 38, 0.90)'
    : hasActiveBackdropBlur
      ? 'rgba(255, 255, 255, 0.78)'
      : 'rgba(255, 255, 255, 0.90)';

  const glassBorderColor = isDark
    ? 'rgba(255, 255, 255, 0.16)'
    : 'rgba(15, 23, 42, 0.10)';

  const handleBannerPress = () => {
    if (onActionPress) {
      onActionPress(notification);
      return;
    }
    onPress?.(notification);
  };

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.overlayRoot,
        { top: Math.max(insets.top, 8) + spacing.xs },
      ]}
    >
      <GestureDetector gesture={panGesture}>
        <Animated.View
          style={[
            animatedStyle,
            styles.shadowWrap,
            Platform.OS === 'ios'
              ? { shadowOpacity: isDark ? 0.22 : 0.08 }
              : undefined,
          ]}
        >
          <Pressable
            onPress={handleBannerPress}
            onPressIn={() => setPressed(true)}
            onPressOut={() => setPressed(false)}
            style={[
              styles.bannerCard,
              {
                backgroundColor: 'transparent',
                borderColor: glassBorderColor,
              },
            ]}
            accessibilityRole="alert"
          >
            {hasBlurView && BlurViewModule ? (
              <BlurViewModule
                pointerEvents="none"
                intensity={90}
                tint={isDark ? 'dark' : 'light'}
                {...(Platform.OS === 'android'
                  ? {
                      experimentalBlurMethod: 'dimezisBlurView',
                      ...(blurTarget ? { blurTarget } : {}),
                    }
                  : {})}
                style={[StyleSheet.absoluteFill, styles.blurLayer]}
              />
            ) : null}

            <View
              pointerEvents="none"
              style={[
                StyleSheet.absoluteFill,
                { backgroundColor: glassSurfaceBg },
              ]}
            />

            {pressed ? (
              <View
                pointerEvents="none"
                style={[
                  StyleSheet.absoluteFill,
                  {
                    backgroundColor: isDark
                      ? 'rgba(255, 255, 255, 0.06)'
                      : 'rgba(15, 23, 42, 0.04)',
                  },
                ]}
              />
            ) : null}

            <HStack className="items-center gap-3" style={styles.transparentBg}>
              <Box
                style={[
                  styles.iconWrap,
                  { backgroundColor: meta.bg },
                ]}
              >
                {meta.icon}
              </Box>

              <VStack className="flex-1 gap-0.5" style={styles.transparentBg}>
                <HStack
                  className="items-center justify-between gap-2"
                  style={styles.transparentBg}
                >
                  <HStack
                    className="items-center gap-1.5 flex-1"
                    style={styles.transparentBg}
                  >
                    <Text
                      style={[
                        typeScale.micro,
                        { color: meta.fg, fontWeight: '800' },
                      ]}
                      numberOfLines={1}
                      maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                    >
                      {meta.tag}
                    </Text>

                    {notification.symbol ? (
                      <Badge
                        style={{
                          backgroundColor: tokens.brandSoft,
                          borderRadius: radius.sm,
                          paddingHorizontal: 6,
                          paddingVertical: 1,
                        }}
                      >
                        <BadgeText
                          style={[
                            typeScale.micro,
                            {
                              color: tokens.brand,
                              fontWeight: '800',
                              textTransform: 'none',
                            },
                          ]}
                        >
                          {extractShortTicker(notification.symbol)}
                        </BadgeText>
                      </Badge>
                    ) : null}
                  </HStack>

                  <Text
                    style={[
                      typeScale.micro,
                      tabularNumsStyle,
                      { color: tokens.textSecondary, fontWeight: '600' },
                    ]}
                    numberOfLines={1}
                  >
                    {notification.timestamp ?? 'Vừa xong'}
                  </Text>
                </HStack>

                <Text
                  style={[
                    typeScale.bodySmall,
                    tabularNumsStyle,
                    { color: tokens.textPrimary, fontWeight: '700' },
                  ]}
                  numberOfLines={2}
                  maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                >
                  {notification.title}
                </Text>
              </VStack>

              <Pressable
                onPress={(e) => {
                  e?.stopPropagation?.();
                  onDismiss();
                }}
                hitSlop={10}
                style={styles.closeBtn}
                accessibilityRole="button"
                accessibilityLabel="Đóng thông báo"
              >
                <X size={17} strokeWidth={2.2} color={tokens.textSecondary} />
              </Pressable>
            </HStack>
          </Pressable>
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  overlayRoot: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    zIndex: 999,
    backgroundColor: 'transparent',
  },
  shadowWrap: {
    borderRadius: radius.xl,
    backgroundColor: 'transparent',
    ...(Platform.OS === 'ios'
      ? {
          shadowColor: '#000000',
          shadowOffset: { width: 0, height: 4 },
          shadowRadius: 14,
        }
      : {}),
  },
  bannerCard: {
    borderWidth: 1,
    borderRadius: radius.xl,
    overflow: 'hidden',
    backgroundColor: 'transparent',
    paddingHorizontal: spacing.md + 2,
    paddingVertical: spacing.md,
  },
  blurLayer: {
    borderRadius: radius.xl,
  },
  transparentBg: {
    backgroundColor: 'transparent',
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtn: {
    minWidth: touchTarget.minWidth - 8,
    minHeight: touchTarget.minHeight - 8,
    borderRadius: radius.full,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -4,
  },
});
