import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Dimensions,
  Keyboard,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type DimensionValue,
  type KeyboardEvent,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from 'react-native-gesture-handler';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import {
  SafeAreaProvider,
  initialWindowMetrics,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

import { spacing, useSemanticTokens } from '../theme/tokens';

export interface ModalBottomSheetProps {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
  closeOnBackdropPress?: boolean;
  enableSwipeToDismiss?: boolean;
  showDragHandle?: boolean;
  avoidKeyboard?: boolean;
  maxHeight?: DimensionValue;
  bottomInset?: number;
  contentContainerStyle?: StyleProp<ViewStyle>;
}

const OFFSCREEN_TRANSLATE_Y = 560;
const ENTER_DURATION_MS = 280;
const EXIT_DURATION_MS = 230;

/**
 * Shared bottom-sheet modal with dimmed fade backdrop, Reanimated slide transitions,
 * swipe-down drag handle, outer+initialMetrics safe-area bottom inset, auto-sizing
 * ScrollView content, and coordinate-based Android/iOS keyboard avoidance.
 */
export function ModalBottomSheet({
  visible,
  onClose,
  children,
  closeOnBackdropPress = true,
  enableSwipeToDismiss = true,
  showDragHandle = true,
  avoidKeyboard = true,
  maxHeight = '85%',
  bottomInset,
  contentContainerStyle,
}: ModalBottomSheetProps) {
  const tokens = useSemanticTokens();
  const outerInsets = useSafeAreaInsets();

  const resolvedBottomInset =
    bottomInset ??
    Math.max(outerInsets.bottom, initialWindowMetrics?.insets.bottom ?? 0);
  const resolvedTopInset = Math.max(
    outerInsets.top,
    initialWindowMetrics?.insets.top ?? 0
  );

  const [rendered, setRendered] = useState(visible);
  const [overlayHeight, setOverlayHeight] = useState(0);
  const [keyboardOverlap, setKeyboardOverlap] = useState(0);

  const rootRef = useRef<React.ComponentRef<typeof View> | null>(null);
  const initialRootHeightRef = useRef(0);
  const closingRef = useRef(false);
  const closingViaGestureRef = useRef(false);

  const backdropOpacity = useSharedValue(0);
  const translateY = useSharedValue(OFFSCREEN_TRANSLATE_Y);
  const keyboardOffset = useSharedValue(0);

  const handleRootLayout = useCallback(
    (event: LayoutChangeEvent) => {
      const nextHeight = event.nativeEvent.layout.height;
      if (nextHeight > 0) {
        setOverlayHeight(nextHeight);
        if (keyboardOffset.value === 0) {
          initialRootHeightRef.current = nextHeight;
        }
      }
    },
    [keyboardOffset]
  );

  useEffect(() => {
    if (!avoidKeyboard || !rendered) {
      setKeyboardOverlap(0);
      keyboardOffset.value = 0;
      return;
    }

    const showEventName =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEventName =
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const animateKeyboardShift = (targetOverlap: number, durationMs: number) => {
      setKeyboardOverlap(targetOverlap);
      keyboardOffset.value = withTiming(targetOverlap, {
        duration: durationMs,
        easing: Easing.out(Easing.cubic),
      });
    };

    const showSub = Keyboard.addListener(
      showEventName,
      (event: KeyboardEvent) => {
        if (closingRef.current) return;

        const screenH = Dimensions.get('screen').height;
        const kbScreenY = event.endCoordinates?.screenY ?? 0;
        const reportedHeight = event.endCoordinates?.height ?? 0;
        const animDuration =
          Platform.OS === 'ios' && event.duration > 0 ? event.duration : 240;

        if (!rootRef.current?.measureInWindow) {
          animateKeyboardShift(Math.max(0, reportedHeight), animDuration);
          return;
        }

        rootRef.current.measureInWindow((_x, winY, _w, winH) => {
          if (closingRef.current) return;

          const effectiveWinH = winH > 0 ? winH : initialRootHeightRef.current;
          const initialH = initialRootHeightRef.current || effectiveWinH;
          const modalNotResized = Math.abs(initialH - effectiveWinH) < 16;

          const hiddenTopInset =
            Platform.OS === 'android' &&
            modalNotResized &&
            winY === 0 &&
            effectiveWinH < screenH - 12 &&
            effectiveWinH + resolvedTopInset <= screenH + 4
              ? resolvedTopInset
              : 0;

          const modalBottomScreenY = winY + effectiveWinH + hiddenTopInset;

          let overlap =
            kbScreenY > 0 ? Math.max(0, modalBottomScreenY - kbScreenY) : 0;

          if (modalNotResized && reportedHeight > 0) {
            const modalExtendsUnderNavBar =
              Platform.OS === 'android' && modalBottomScreenY >= screenH - 4;
            const minExpected =
              reportedHeight +
              (modalExtendsUnderNavBar ? resolvedBottomInset : 0);
            overlap = Math.max(overlap, minExpected);
          }

          animateKeyboardShift(Math.round(overlap), animDuration);
        });
      }
    );

    const hideSub = Keyboard.addListener(
      hideEventName,
      (event: KeyboardEvent) => {
        if (closingRef.current) return;
        const animDuration =
          Platform.OS === 'ios' && event?.duration > 0 ? event.duration : 210;
        animateKeyboardShift(0, animDuration);
      }
    );

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [
    avoidKeyboard,
    rendered,
    resolvedTopInset,
    resolvedBottomInset,
    keyboardOffset,
  ]);

  const finishUnmount = useCallback(() => {
    closingRef.current = false;
    closingViaGestureRef.current = false;
    setKeyboardOverlap(0);
    keyboardOffset.value = 0;
    setRendered(false);
  }, [keyboardOffset]);

  useEffect(() => {
    if (visible) {
      closingRef.current = false;
      closingViaGestureRef.current = false;
      setKeyboardOverlap(0);
      keyboardOffset.value = 0;
      setRendered(true);
      backdropOpacity.value = withTiming(1, {
        duration: 240,
        easing: Easing.out(Easing.quad),
      });
      translateY.value = withTiming(0, {
        duration: ENTER_DURATION_MS,
        easing: Easing.out(Easing.cubic),
      });
      return;
    }

    if (!rendered) {
      return;
    }

    closingRef.current = true;
    Keyboard.dismiss();

    if (closingViaGestureRef.current) {
      return;
    }

    backdropOpacity.value = withTiming(0, {
      duration: 200,
      easing: Easing.in(Easing.quad),
    });
    translateY.value = withTiming(
      OFFSCREEN_TRANSLATE_Y,
      {
        duration: EXIT_DURATION_MS,
        easing: Easing.in(Easing.cubic),
      },
      (finished) => {
        if (finished) {
          runOnJS(finishUnmount)();
        }
      }
    );
  }, [visible, rendered, backdropOpacity, translateY, keyboardOffset, finishUnmount]);

  const requestClose = useCallback(() => {
    closingRef.current = true;
    Keyboard.dismiss();
    onClose();
  }, [onClose]);

  const handleSwipeDismiss = useCallback(() => {
    closingRef.current = true;
    closingViaGestureRef.current = true;
    Keyboard.dismiss();
    onClose();
  }, [onClose]);

  const panGesture = Gesture.Pan()
    .enabled(enableSwipeToDismiss)
    .activeOffsetY([6, 9999])
    .onUpdate((event) => {
      if (event.translationY > 0) {
        translateY.value = event.translationY;
        backdropOpacity.value = Math.max(0, 1 - event.translationY / 320);
      }
    })
    .onEnd((event) => {
      if (event.translationY > 84 || event.velocityY > 520) {
        runOnJS(handleSwipeDismiss)();
        backdropOpacity.value = withTiming(0, { duration: 180 });
        translateY.value = withTiming(
          OFFSCREEN_TRANSLATE_Y,
          { duration: 200, easing: Easing.in(Easing.cubic) },
          (finished) => {
            if (finished) {
              runOnJS(finishUnmount)();
            }
          }
        );
      } else {
        backdropOpacity.value = withTiming(1, { duration: 160 });
        translateY.value = withSpring(0, {
          damping: 22,
          stiffness: 260,
          mass: 0.9,
        });
      }
    });

  const backdropAnimatedStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
  }));

  const keyboardAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -keyboardOffset.value }],
  }));

  const sheetAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  if (!rendered) {
    return null;
  }

  const isKeyboardVisible = avoidKeyboard && keyboardOverlap > 0;
  const bottomSafeInset = isKeyboardVisible
    ? spacing.lg
    : Math.max(
        resolvedBottomInset + (resolvedBottomInset > 0 ? spacing.sm : 0),
        24
      );

  const idleMaxHeight: DimensionValue =
    overlayHeight > 0
      ? typeof maxHeight === 'number'
        ? Math.min(maxHeight, Math.round(overlayHeight * 0.85))
        : Math.round(overlayHeight * 0.85)
      : maxHeight;

  const activeKeyboardMaxHeight: DimensionValue =
    overlayHeight > 0
      ? Math.max(
          200,
          overlayHeight - keyboardOverlap - resolvedTopInset - spacing.lg
        )
      : maxHeight;

  const resolvedMaxHeight: DimensionValue = isKeyboardVisible
    ? typeof maxHeight === 'number' && typeof activeKeyboardMaxHeight === 'number'
      ? Math.min(maxHeight, activeKeyboardMaxHeight)
      : activeKeyboardMaxHeight
    : idleMaxHeight;

  return (
    <Modal
      transparent
      visible={rendered}
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={requestClose}
    >
      <SafeAreaProvider initialMetrics={initialWindowMetrics}>
        <GestureHandlerRootView style={styles.flexRoot}>
          <View ref={rootRef} onLayout={handleRootLayout} style={styles.root}>
            <Animated.View style={[styles.backdrop, backdropAnimatedStyle]}>
              <Pressable
                style={StyleSheet.absoluteFill}
                onPress={closeOnBackdropPress ? requestClose : undefined}
                accessibilityLabel="Đóng cửa sổ"
              />
            </Animated.View>

            <Animated.View
              pointerEvents="box-none"
              style={[styles.sheetAlignWrap, keyboardAnimatedStyle]}
            >
              <Animated.View
                style={[
                  styles.sheetContainer,
                  sheetAnimatedStyle,
                  {
                    backgroundColor: tokens.bgSurface,
                    borderTopColor: tokens.borderSubtle,
                    maxHeight: resolvedMaxHeight,
                    paddingBottom: bottomSafeInset,
                  },
                  contentContainerStyle,
                ]}
              >
                {showDragHandle ? (
                  <GestureDetector gesture={panGesture}>
                    <View style={styles.dragHandleHitArea}>
                      <View
                        style={[
                          styles.dragHandle,
                          { backgroundColor: tokens.borderSubtle },
                        ]}
                      />
                    </View>
                  </GestureDetector>
                ) : null}

                <ScrollView
                  bounces={false}
                  nestedScrollEnabled
                  keyboardShouldPersistTaps="handled"
                  showsVerticalScrollIndicator={false}
                  style={styles.scrollView}
                  contentContainerStyle={styles.scrollContent}
                >
                  {children}
                </ScrollView>
              </Animated.View>
            </Animated.View>
          </View>
        </GestureHandlerRootView>
      </SafeAreaProvider>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flexRoot: {
    flex: 1,
  },
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  sheetAlignWrap: {
    width: '100%',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    width: '100%',
    height: 'auto',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    borderTopWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  dragHandleHitArea: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 10,
    paddingBottom: 8,
  },
  dragHandle: {
    width: 40,
    height: 4,
    borderRadius: 999,
  },
  scrollView: {
    flexGrow: 0,
    flexShrink: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
  },
});
