import {
  Bell,
  BellRing,
  Calendar,
  CheckCircle2,
  ShieldAlert,
  Wallet,
  X,
} from 'lucide-react-native';
import React, { useEffect } from 'react';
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
  elevation,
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
  onPress?: (notification: PushNotificationPayload) => void;
  onActionPress?: (notification: PushNotificationPayload) => void;
  onDismiss: () => void;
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
  onPress,
  onActionPress,
  onDismiss,
}: PushNotificationBannerProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();
  const insets = useSafeAreaInsets();

  const translateY = useSharedValue(-160);
  const opacity = useSharedValue(0);

  useEffect(() => {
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
  const bannerBg =
    tokens.mode === 'light' ? tokens.bgSurface : tokens.bgElevated;

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.overlayRoot,
        { top: Math.max(insets.top, 8) + spacing.xs },
      ]}
    >
      <GestureDetector gesture={panGesture}>
        <Animated.View style={animatedStyle}>
          <Pressable
            onPress={() => onPress?.(notification)}
            style={({ pressed }) => [
              styles.bannerCard,
              elevation.md,
              {
                backgroundColor: bannerBg,
                borderColor: tokens.borderStrong,
                opacity: pressed ? 0.96 : 1,
              },
            ]}
            accessibilityRole="alert"
          >
            <HStack className="items-start gap-3">
              <Box
                style={[
                  styles.iconWrap,
                  { backgroundColor: meta.bg },
                ]}
              >
                {meta.icon}
              </Box>

              <VStack className="flex-1 gap-1">
                <HStack className="items-center justify-between gap-2">
                  <HStack className="items-center gap-1.5 flex-1">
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
                      { color: tokens.textMuted, fontWeight: '600' },
                    ]}
                    numberOfLines={1}
                  >
                    {notification.timestamp ?? 'Vừa xong'}
                  </Text>
                </HStack>

                <Text
                  style={[
                    typeScale.bodySmall,
                    { color: tokens.textPrimary, fontWeight: '800' },
                  ]}
                  numberOfLines={1}
                  maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                >
                  {notification.title}
                </Text>

                <Text
                  style={[
                    typeScale.caption,
                    { color: tokens.textSecondary },
                  ]}
                  numberOfLines={2}
                  maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                >
                  {notification.body}
                </Text>

                {notification.actionLabel ? (
                  <Pressable
                    onPress={() =>
                      onActionPress
                        ? onActionPress(notification)
                        : onPress?.(notification)
                    }
                    style={styles.actionLinkBtn}
                  >
                    <Text
                      style={[
                        typeScale.caption,
                        { color: tokens.brand, fontWeight: '800' },
                      ]}
                      maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                    >
                      {notification.actionLabel}
                    </Text>
                  </Pressable>
                ) : null}
              </VStack>

              <Pressable
                onPress={onDismiss}
                hitSlop={10}
                style={styles.closeBtn}
                accessibilityLabel="Đóng thông báo"
              >
                <X size={16} color={tokens.textMuted} />
              </Pressable>
            </HStack>

            <Box
              style={[
                styles.dragHandle,
                { backgroundColor: tokens.borderStrong },
              ]}
            />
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
  },
  bannerCard: {
    borderWidth: 1,
    borderRadius: radius.xl,
    paddingHorizontal: spacing.md + 2,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    gap: spacing.xs + 2,
  },
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  actionLinkBtn: {
    alignSelf: 'flex-start',
    paddingTop: 2,
  },
  closeBtn: {
    minWidth: touchTarget.minWidth - 12,
    minHeight: touchTarget.minHeight - 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -4,
    marginRight: -4,
  },
  dragHandle: {
    alignSelf: 'center',
    width: 36,
    height: 3,
    borderRadius: radius.full,
    opacity: 0.7,
  },
});
