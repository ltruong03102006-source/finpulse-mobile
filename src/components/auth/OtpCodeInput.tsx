import React, { type ComponentRef, useEffect, useRef, useState } from 'react';
import {
  Platform,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { HStack } from '../ui/hstack';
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

export interface OtpCodeInputProps {
  value: string;
  onChange: (code: string) => void;
  onComplete?: (code: string) => void;
  length?: number;
  errorMessage?: string | null;
  isVerifying?: boolean;
  autoFocus?: boolean;
  surfaceVariant?: 'themed' | 'white';
}

/**
 * 6-digit segmented OTP input supporting auto-advance, backspace retreat,
 * multi-digit smart paste, error shake feedback, and Light/Dark or crisp white seasonal surfaces.
 */
export function OtpCodeInput({
  value,
  onChange,
  onComplete,
  length = 6,
  errorMessage = null,
  isVerifying = false,
  autoFocus = true,
  surfaceVariant = 'themed',
}: OtpCodeInputProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();
  const isWhiteSurface = surfaceVariant === 'white';

  const inputRefs = useRef<Array<ComponentRef<typeof TextInput> | null>>([]);
  const [focusedIndex, setFocusedIndex] = useState<number>(0);
  const shakeX = useSharedValue(0);

  const digits = Array.from({ length }, (_, idx) => value[idx] ?? '');
  const hasError = Boolean(errorMessage);

  useEffect(() => {
    if (!autoFocus) return;
    const timer = setTimeout(() => {
      inputRefs.current[0]?.focus();
    }, 180);
    return () => clearTimeout(timer);
  }, [autoFocus]);

  useEffect(() => {
    if (!errorMessage) return;
    shakeX.value = withSequence(
      withTiming(-8, { duration: 45 }),
      withTiming(8, { duration: 45 }),
      withTiming(-6, { duration: 45 }),
      withTiming(6, { duration: 45 }),
      withTiming(0, { duration: 45 })
    );
    const focusTimer = setTimeout(() => {
      if (!isVerifying) {
        inputRefs.current[0]?.focus();
      }
    }, 160);
    return () => clearTimeout(focusTimer);
  }, [errorMessage, isVerifying, shakeX]);

  const animatedRowStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shakeX.value }],
  }));

  const commitDigits = (nextArray: string[], nextFocusIdx?: number) => {
    const joined = nextArray.join('').slice(0, length);
    onChange(joined);
    if (joined.length === length) {
      onComplete?.(joined);
    } else if (nextFocusIdx !== undefined) {
      const clamped = Math.max(0, Math.min(length - 1, nextFocusIdx));
      inputRefs.current[clamped]?.focus();
    }
  };

  const handleDigitChange = (idx: number, raw: string) => {
    if (isVerifying) return;
    const cleaned = raw.replace(/\D/g, '');
    if (!cleaned) {
      const next = [...digits];
      next[idx] = '';
      commitDigits(next);
      return;
    }

    // Smart multi-digit paste handler (fills from box 0 if >= length, or from current idx)
    if (cleaned.length > 1) {
      const startAt = cleaned.length >= length ? 0 : idx;
      const next = [...digits];
      for (let i = 0; i < cleaned.length && startAt + i < length; i++) {
        next[startAt + i] = cleaned[i];
      }
      const nextIdx = Math.min(length - 1, startAt + cleaned.length);
      commitDigits(next, nextIdx);
      return;
    }

    const next = [...digits];
    next[idx] = cleaned[cleaned.length - 1];
    commitDigits(next, idx < length - 1 ? idx + 1 : undefined);
  };

  const handleKeyPress = (
    idx: number,
    ev: { nativeEvent: { key: string } }
  ) => {
    if (isVerifying) return;
    if (ev.nativeEvent.key === 'Backspace') {
      if (!digits[idx] && idx > 0) {
        const next = [...digits];
        next[idx - 1] = '';
        commitDigits(next, idx - 1);
      } else if (digits[idx]) {
        const next = [...digits];
        next[idx] = '';
        commitDigits(next);
      }
    }
  };

  return (
    <VStack style={styles.container}>
      <Animated.View style={animatedRowStyle}>
        <HStack style={styles.cellsRow}>
          {digits.map((digit, idx) => {
            const isFocused = focusedIndex === idx && !isVerifying;
            const isFilled = digit.length > 0;
            const borderColor = hasError
              ? isWhiteSurface
                ? '#FCA5A5'
                : marketColors.down
              : isFocused
                ? tokens.brand
                : isWhiteSurface
                  ? '#FFFFFF'
                  : isFilled
                    ? tokens.borderStrong
                    : tokens.borderSubtle;

            return (
              <View
                key={idx}
                style={[
                  styles.cellWrap,
                  {
                    backgroundColor: isWhiteSurface
                      ? isFilled
                        ? '#FFFFFF'
                        : 'rgba(255, 255, 255, 0.92)'
                      : isFilled
                        ? tokens.bgSurface
                        : tokens.bgElevated,
                    borderColor,
                    borderWidth: isFocused || hasError ? 2 : 1,
                    opacity: isVerifying ? 0.65 : 1,
                  },
                ]}
              >
                <TextInput
                  ref={(node) => {
                    inputRefs.current[idx] = node;
                  }}
                  value={digit}
                  onChangeText={(txt) => handleDigitChange(idx, txt)}
                  onKeyPress={(ev) => handleKeyPress(idx, ev)}
                  onFocus={() => setFocusedIndex(idx)}
                  keyboardType="number-pad"
                  textContentType={Platform.OS === 'ios' ? 'oneTimeCode' : 'none'}
                  autoComplete={Platform.OS === 'android' ? 'sms-otp' : 'off'}
                  editable={!isVerifying}
                  maxLength={length}
                  selectTextOnFocus
                  caretHidden={false}
                  maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
                  style={[
                    styles.cellInput,
                    tabularNumsStyle,
                    { color: isWhiteSurface ? '#0F172A' : tokens.textPrimary },
                  ]}
                  accessibilityLabel={`Mã OTP chữ số thứ ${idx + 1}`}
                />
              </View>
            );
          })}
        </HStack>
      </Animated.View>

      {errorMessage ? (
        <Text
          style={[
            typeScale.caption,
            styles.errorText,
            {
              color: isWhiteSurface ? '#FECACA' : marketColors.down,
              fontWeight: '600',
            },
          ]}
          maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
        >
          {errorMessage}
        </Text>
      ) : null}
    </VStack>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
  },
  cellsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  cellWrap: {
    flex: 1,
    height: 54,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cellInput: {
    width: '100%',
    height: '100%',
    textAlign: 'center',
    fontSize: 21,
    fontWeight: '800',
  },
  errorText: {
    textAlign: 'center',
  },
});
