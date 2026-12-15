import { Delete, Fingerprint, Lock } from 'lucide-react-native';
import React, { useState } from 'react';
import { Platform, StyleSheet } from 'react-native';

import { Box } from '../ui/box';
import { Button, ButtonText } from '../ui/button';
import { HStack } from '../ui/hstack';
import { Pressable } from '../ui/pressable';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { useMarketColors } from '../theme/marketColors';
import { radius, spacing, touchTarget, useSemanticTokens } from '../theme/tokens';
import {
  NUMERIC_FONT_MULTIPLIER,
  TEXT_FONT_MULTIPLIER,
  tabularNumsStyle,
  typeScale,
} from '../theme/typography';

export interface BiometricLockScreenProps {
  visible: boolean;
  pinLength?: number;
  onUnlockBiometric: () => void;
  onSubmitPin: (pin: string) => boolean | Promise<boolean>;
  errorMessage?: string | null;
}

async function promptLocalBiometric(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const LocalAuth = require('expo-local-authentication');
    const hasHardware = await LocalAuth?.hasHardwareAsync?.();
    const isEnrolled = await LocalAuth?.isEnrolledAsync?.();
    if (!hasHardware || !isEnrolled) return false;
    const res = await LocalAuth.authenticateAsync({
      promptMessage: 'Mở khóa FinPulse',
      fallbackLabel: 'Dùng mã PIN',
    });
    return Boolean(res?.success);
  } catch {
    return false;
  }
}

const PIN_ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['BIO', '0', 'DEL'],
] as const;

/**
 * Biometric (FaceID / TouchID) + 6-digit PIN fallback lock screen.
 */
export function BiometricLockScreen({
  visible,
  pinLength = 6,
  onUnlockBiometric,
  onSubmitPin,
  errorMessage,
}: BiometricLockScreenProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();
  const [pin, setPin] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  if (!visible) return null;

  const handleBiometric = async () => {
    setLocalError(null);
    const ok = await promptLocalBiometric();
    if (ok) {
      onUnlockBiometric();
    } else {
      setLocalError(
        Platform.OS === 'web'
          ? 'Sinh trắc học không hỗ trợ trên Web. Vui lòng nhập mã PIN.'
          : 'Không thể xác thực sinh trắc học. Vui lòng nhập mã PIN.'
      );
    }
  };

  const handleKey = async (key: string) => {
    setLocalError(null);
    if (key === 'BIO') {
      await handleBiometric();
      return;
    }
    if (key === 'DEL') {
      setPin((prev) => prev.slice(0, -1));
      return;
    }
    if (pin.length >= pinLength) return;
    const next = pin + key;
    setPin(next);
    if (next.length === pinLength) {
      const ok = await onSubmitPin(next);
      if (!ok) {
        setPin('');
        setLocalError('Mã PIN chưa đúng. Vui lòng thử lại.');
      }
    }
  };

  const shownError = errorMessage ?? localError;

  return (
    <Box
      style={[
        styles.container,
        { backgroundColor: tokens.bgPrimary },
      ]}
    >
      <VStack className="items-center gap-5 w-full max-w-[340px]">
        <Box
          style={[
            styles.lockIcon,
            { backgroundColor: tokens.brandSoft, borderColor: tokens.brand },
          ]}
        >
          <Lock size={28} color={tokens.brand} />
        </Box>

        <VStack className="items-center gap-1">
          <Text
            style={[
              typeScale.title,
              { color: tokens.textPrimary, fontWeight: '800' },
            ]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            Mở khóa ứng dụng
          </Text>
          <Text
            style={[typeScale.caption, { color: tokens.textSecondary }]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            Xác thực FaceID / TouchID hoặc nhập mã PIN
          </Text>
        </VStack>

        {/* PIN Dots */}
        <HStack className="gap-3">
          {Array.from({ length: pinLength }).map((_, idx) => {
            const filled = idx < pin.length;
            return (
              <Box
                key={idx}
                style={[
                  styles.pinDot,
                  {
                    backgroundColor: filled ? tokens.brand : 'transparent',
                    borderColor: filled ? tokens.brand : tokens.borderStrong,
                  },
                ]}
              />
            );
          })}
        </HStack>

        {shownError ? (
          <Text
            style={[
              typeScale.caption,
              { color: marketColors.down, textAlign: 'center', fontWeight: '600' },
            ]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            {shownError}
          </Text>
        ) : null}

        {/* PIN Keypad */}
        <VStack className="w-full gap-2.5">
          {PIN_ROWS.map((row, rIdx) => (
            <HStack key={rIdx} className="gap-3 justify-center">
              {row.map((key) => {
                const isBio = key === 'BIO';
                const isDel = key === 'DEL';
                return (
                  <Pressable
                    key={key}
                    onPress={() => handleKey(key)}
                    style={({ pressed }) => [
                      styles.keyBtn,
                      {
                        backgroundColor: pressed
                          ? tokens.brandSoft
                          : tokens.bgSurface,
                        borderColor: tokens.borderSubtle,
                      },
                    ]}
                  >
                    {isBio ? (
                      <Fingerprint size={22} color={tokens.brand} />
                    ) : isDel ? (
                      <Delete size={20} color={tokens.textPrimary} />
                    ) : (
                      <Text
                        style={[
                          typeScale.title,
                          tabularNumsStyle,
                          { color: tokens.textPrimary, fontWeight: '700' },
                        ]}
                        maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
                      >
                        {key}
                      </Text>
                    )}
                  </Pressable>
                );
              })}
            </HStack>
          ))}
        </VStack>

        <Button
          variant="outline"
          onPress={handleBiometric}
          style={{
            minHeight: touchTarget.minHeight,
            borderColor: tokens.brand,
            borderRadius: radius.full,
            paddingHorizontal: spacing.xl,
          }}
        >
          <Fingerprint size={16} color={tokens.brand} />
          <ButtonText
            style={[typeScale.bodySmall, { color: tokens.brand, fontWeight: '700' }]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            Dùng FaceID / TouchID
          </ButtonText>
        </Button>
      </VStack>
    </Box>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 9998,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  lockIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 1.5,
  },
  keyBtn: {
    width: 74,
    height: 56,
    borderRadius: radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
