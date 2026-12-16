import { ShieldCheck, X } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { Keyboard, StyleSheet, TextInput, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { ModalBottomSheet } from '../layout/ModalBottomSheet';
import { Button, ButtonText } from '../ui/button';
import { Center } from '../ui/center';
import { Heading } from '../ui/heading';
import { HStack } from '../ui/hstack';
import { Pressable } from '../ui/pressable';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { useMarketColors } from '../theme/marketColors';
import { radius, spacing, useSemanticTokens } from '../theme/tokens';
import {
  NUMERIC_FONT_MULTIPLIER,
  TEXT_FONT_MULTIPLIER,
  tabularNumsStyle,
  typeScale,
} from '../theme/typography';

export interface SmartOtpModalProps {
  visible: boolean;
  title?: string;
  description?: string;
  errorMessage?: string | null;
  resendSeconds?: number;
  onSubmitOtp?: (otp: string) => void;
  onConfirm?: (otp: string) => void;
  onResendOtp?: () => void;
  onClose: () => void;
}

const OTP_LENGTH = 6;

/**
 * 6-digit SmartOTP confirmation bottom sheet supporting auto-focus, auto-advance,
 * 6-digit paste, resend countdown timer, error shake feedback, and Light/Dark tokens.
 */
export function SmartOtpModal({
  visible,
  title = 'Xác thực SmartOTP FinPulse',
  description = 'Nhập mã PIN SmartOTP gồm 6 chữ số để xác thực phiên giao dịch mô phỏng.',
  errorMessage = null,
  resendSeconds = 60,
  onSubmitOtp,
  onConfirm,
  onResendOtp,
  onClose,
}: SmartOtpModalProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();

  const [digits, setDigits] = useState<string[]>(() =>
    Array(OTP_LENGTH).fill('')
  );
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);
  const [countdown, setCountdown] = useState(resendSeconds);
  const inputRefs = useRef<Array<React.ComponentRef<typeof TextInput> | null>>(
    []
  );
  const shakeX = useSharedValue(0);

  useEffect(() => {
    if (!visible) {
      setFocusedIndex(null);
      return;
    }

    setDigits(Array(OTP_LENGTH).fill(''));
    setCountdown(resendSeconds);

    const countdownTimer = setInterval(() => {
      setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    const focusTimer = setTimeout(() => {
      setFocusedIndex(0);
      inputRefs.current[0]?.focus();
    }, 250);

    return () => {
      clearInterval(countdownTimer);
      clearTimeout(focusTimer);
    };
  }, [visible, resendSeconds]);

  useEffect(() => {
    if (!visible || !errorMessage) {
      return;
    }
    shakeX.value = withSequence(
      withTiming(-7, { duration: 48 }),
      withTiming(7, { duration: 48 }),
      withTiming(-5, { duration: 42 }),
      withTiming(5, { duration: 42 }),
      withTiming(0, { duration: 42 })
    );
  }, [visible, errorMessage, shakeX]);

  const shakeAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shakeX.value }],
  }));

  const handleDigitChange = (index: number, raw: string) => {
    const cleaned = raw.replace(/[^0-9]/g, '');

    if (cleaned.length > 1) {
      const pasted = cleaned.slice(0, OTP_LENGTH).split('');
      const next = Array(OTP_LENGTH)
        .fill('')
        .map((_, idx) => pasted[idx] ?? '');
      setDigits(next);
      const targetIdx = Math.min(pasted.length - 1, OTP_LENGTH - 1);
      inputRefs.current[targetIdx]?.focus();
      return;
    }

    const char = cleaned.slice(-1);
    const next = [...digits];
    next[index] = char;
    setDigits(next);

    if (char && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (index: number, key: string) => {
    if (key === 'Backspace' && !digits[index] && index > 0) {
      const next = [...digits];
      next[index - 1] = '';
      setDigits(next);
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleSubmit = () => {
    const code = digits.join('');
    if (code.length < OTP_LENGTH) {
      return;
    }
    onSubmitOtp?.(code);
    onConfirm?.(code);
  };

  const handleClose = () => {
    Keyboard.dismiss();
    onClose();
  };

  const code = digits.join('');
  const isComplete = code.length === OTP_LENGTH;

  return (
    <ModalBottomSheet visible={visible} onClose={handleClose}>
      <VStack className="gap-4 pt-1">
        {/* Header */}
        <VStack className="gap-2">
          <HStack className="items-center justify-between gap-2">
            <HStack className="items-center gap-2.5 flex-1">
              <View
                style={[
                  styles.shieldBadge,
                  { backgroundColor: marketColors.upBg },
                ]}
              >
                <ShieldCheck size={20} color={marketColors.up} />
              </View>
              <Heading
                style={[
                  typeScale.subtitle,
                  { color: tokens.textPrimary, fontWeight: '800', flex: 1 },
                ]}
                numberOfLines={1}
                maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
              >
                {title}
              </Heading>
            </HStack>

            <Pressable
              onPress={handleClose}
              hitSlop={6}
              style={({ pressed }) => [
                styles.closeButton,
                {
                  backgroundColor: pressed
                    ? tokens.bgElevated
                    : 'transparent',
                },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Đóng"
            >
              <X size={20} color={tokens.textSecondary} />
            </Pressable>
          </HStack>

          <Text
            style={[typeScale.bodySmall, { color: tokens.textSecondary }]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            {description}
          </Text>
        </VStack>

        {/* 6 OTP Cells */}
        <Animated.View style={shakeAnimatedStyle}>
          <HStack style={styles.otpRow}>
            {digits.map((digit, idx) => {
              const isFocused = focusedIndex === idx;
              const hasValue = Boolean(digit);
              const isError = Boolean(errorMessage);

              const cellBg = isError
                ? marketColors.downBg
                : isFocused
                  ? tokens.bgSurface
                  : tokens.bgElevated;

              const cellBorderColor = isError
                ? marketColors.down
                : isFocused
                  ? tokens.brand
                  : hasValue
                    ? tokens.borderStrong
                    : tokens.borderSubtle;

              const cellBorderWidth = isFocused ? 2 : hasValue || isError ? 1.5 : 1;

              return (
                <TextInput
                  key={idx}
                  ref={(el) => {
                    inputRefs.current[idx] = el;
                  }}
                  value={digit}
                  onChangeText={(txt) => handleDigitChange(idx, txt)}
                  onKeyPress={({ nativeEvent }) =>
                    handleKeyPress(idx, nativeEvent.key)
                  }
                  onFocus={() => setFocusedIndex(idx)}
                  onBlur={() =>
                    setFocusedIndex((prev) => (prev === idx ? null : prev))
                  }
                  keyboardType="number-pad"
                  maxLength={OTP_LENGTH}
                  textAlign="center"
                  selectTextOnFocus
                  style={[
                    styles.otpCell,
                    typeScale.title,
                    tabularNumsStyle,
                    {
                      backgroundColor: cellBg,
                      borderColor: cellBorderColor,
                      borderWidth: cellBorderWidth,
                      color: tokens.textPrimary,
                      fontWeight: hasValue ? '800' : '600',
                    },
                  ]}
                  maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
                  accessibilityLabel={`Chữ số OTP thứ ${idx + 1}`}
                />
              );
            })}
          </HStack>
        </Animated.View>

        {errorMessage ? (
          <Text
            style={[
              typeScale.caption,
              {
                color: marketColors.down,
                fontWeight: '600',
                textAlign: 'center',
              },
            ]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            {errorMessage}
          </Text>
        ) : null}

        {/* Resend Countdown */}
        <Center>
          {countdown > 0 ? (
            <Text
              style={[
                typeScale.caption,
                tabularNumsStyle,
                { color: tokens.textMuted, fontWeight: '500' },
              ]}
              maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
            >
              {`Gửi lại mã sau ${countdown}s`}
            </Text>
          ) : (
            <Pressable
              onPress={() => {
                setCountdown(resendSeconds);
                setDigits(Array(OTP_LENGTH).fill(''));
                setFocusedIndex(0);
                inputRefs.current[0]?.focus();
                onResendOtp?.();
              }}
              style={styles.resendBtn}
              accessibilityRole="button"
            >
              <Text
                style={[
                  typeScale.bodySmall,
                  { color: tokens.brand, fontWeight: '700' },
                ]}
                maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
              >
                Gửi lại mã
              </Text>
            </Pressable>
          )}
        </Center>

        {/* Bottom Actions */}
        <HStack style={styles.footerRow}>
          <Button
            variant="outline"
            onPress={handleClose}
            style={[
              styles.actionButton,
              {
                borderColor: tokens.borderStrong,
                backgroundColor: 'transparent',
              },
            ]}
          >
            <ButtonText
              style={[
                typeScale.bodySmall,
                { color: tokens.textPrimary, fontWeight: '700' },
              ]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              Hủy
            </ButtonText>
          </Button>

          <Button
            disabled={!isComplete}
            onPress={handleSubmit}
            style={[
              styles.actionButton,
              {
                backgroundColor: tokens.brand,
                opacity: isComplete ? 1 : 0.42,
              },
            ]}
          >
            <ButtonText
              style={[
                typeScale.bodySmall,
                { color: '#FFFFFF', fontWeight: '700' },
              ]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              Xác nhận
            </ButtonText>
          </Button>
        </HStack>
      </VStack>
    </ModalBottomSheet>
  );
}

const styles = StyleSheet.create({
  shieldBadge: {
    width: 34,
    height: 34,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeButton: {
    minWidth: 36,
    minHeight: 36,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  otpRow: {
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  otpCell: {
    flex: 1,
    height: 54,
    borderRadius: 12,
  },
  resendBtn: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  footerRow: {
    gap: spacing.md,
    paddingTop: spacing.xs,
  },
  actionButton: {
    flex: 1,
    height: 48,
    borderRadius: 12,
  },
});
