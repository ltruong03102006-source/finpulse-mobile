import { ShieldCheck, X } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, TextInput } from 'react-native';

import { Button, ButtonText } from '../ui/button';
import { Center } from '../ui/center';
import { Heading } from '../ui/heading';
import { HStack } from '../ui/hstack';
import {
  Modal,
  ModalBackdrop,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
} from '../ui/modal';
import { Pressable } from '../ui/pressable';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { useMarketColors } from '../theme/marketColors';
import { radius, touchTarget, useSemanticTokens } from '../theme/tokens';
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
  onSubmitOtp: (otp: string) => void;
  onResendOtp?: () => void;
  onClose: () => void;
}

const OTP_LENGTH = 6;

/**
 * 6-digit SmartOTP confirmation modal supporting auto-advance, 6-digit paste,
 * resend countdown timer, and error state feedback.
 */
export function SmartOtpModal({
  visible,
  title = 'Xác thực SmartOTP',
  description = 'Nhập mã SmartOTP gồm 6 chữ số để xác nhận giao dịch.',
  errorMessage = null,
  resendSeconds = 60,
  onSubmitOtp,
  onResendOtp,
  onClose,
}: SmartOtpModalProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();

  const [digits, setDigits] = useState<string[]>(() =>
    Array(OTP_LENGTH).fill('')
  );
  const [countdown, setCountdown] = useState(resendSeconds);
  const inputRefs = useRef<Array<React.ComponentRef<typeof TextInput> | null>>(
    []
  );

  useEffect(() => {
    if (!visible) {
      return;
    }
    setCountdown(resendSeconds);
    const timer = setInterval(() => {
      setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [visible, resendSeconds]);

  const handleDigitChange = (index: number, raw: string) => {
    const cleaned = raw.replace(/[^0-9]/g, '');

    if (cleaned.length >= OTP_LENGTH) {
      const pasted = cleaned.slice(0, OTP_LENGTH).split('');
      setDigits(pasted);
      inputRefs.current[OTP_LENGTH - 1]?.focus();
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
      inputRefs.current[index - 1]?.focus();
    }
  };

  const code = digits.join('');
  const isComplete = code.length === OTP_LENGTH;

  return (
    <Modal isOpen={visible} onClose={onClose}>
      <ModalBackdrop />
      <ModalContent
        style={{
          backgroundColor: tokens.bgSurface,
          borderColor: tokens.borderSubtle,
          borderWidth: 1,
          borderRadius: radius.xl,
        }}
      >
        <ModalHeader>
          <HStack className="items-center gap-2 flex-1">
            <ShieldCheck size={20} color={tokens.brand} />
            <Heading
              style={[
                typeScale.subtitle,
                { color: tokens.textPrimary, fontWeight: '800' },
              ]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              {title}
            </Heading>
          </HStack>
          <ModalCloseButton hitSlop={10}>
            <X size={20} color={tokens.textSecondary} />
          </ModalCloseButton>
        </ModalHeader>

        <ModalBody>
          <VStack className="gap-4">
            <Text
              style={[typeScale.bodySmall, { color: tokens.textSecondary }]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              {description}
            </Text>

            <HStack className="justify-between gap-2">
              {digits.map((digit, idx) => (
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
                  keyboardType="number-pad"
                  maxLength={idx === 0 ? OTP_LENGTH : 1}
                  textAlign="center"
                  selectTextOnFocus
                  style={[
                    styles.otpCell,
                    typeScale.title,
                    tabularNumsStyle,
                    {
                      backgroundColor: tokens.bgElevated,
                      borderColor: errorMessage
                        ? marketColors.down
                        : digit
                          ? tokens.brand
                          : tokens.borderStrong,
                      color: tokens.textPrimary,
                    },
                  ]}
                  maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
                />
              ))}
            </HStack>

            {errorMessage ? (
              <Text
                style={[
                  typeScale.caption,
                  { color: marketColors.down, fontWeight: '600', textAlign: 'center' },
                ]}
                maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
              >
                {errorMessage}
              </Text>
            ) : null}

            <Center>
              {countdown > 0 ? (
                <Text
                  style={[
                    typeScale.caption,
                    tabularNumsStyle,
                    { color: tokens.textMuted },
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
                    onResendOtp?.();
                  }}
                  style={{ minHeight: touchTarget.minHeight, justifyContent: 'center' }}
                >
                  <Text
                    style={[
                      typeScale.bodySmall,
                      { color: tokens.brand, fontWeight: '700' },
                    ]}
                    maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                  >
                    Gửi lại mã OTP
                  </Text>
                </Pressable>
              )}
            </Center>
          </VStack>
        </ModalBody>

        <ModalFooter className="gap-2">
          <Button
            variant="outline"
            onPress={onClose}
            style={{
              flex: 1,
              minHeight: touchTarget.minHeight,
              borderColor: tokens.borderStrong,
            }}
          >
            <ButtonText
              style={[typeScale.bodySmall, { color: tokens.textPrimary, fontWeight: '700' }]}
            >
              Hủy
            </ButtonText>
          </Button>
          <Button
            disabled={!isComplete}
            onPress={() => onSubmitOtp(code)}
            style={{
              flex: 1,
              minHeight: touchTarget.minHeight,
              backgroundColor: tokens.brand,
              opacity: isComplete ? 1 : 0.5,
            }}
          >
            <ButtonText
              style={[typeScale.bodySmall, { color: '#FFFFFF', fontWeight: '700' }]}
            >
              Xác nhận
            </ButtonText>
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}

const styles = StyleSheet.create({
  otpCell: {
    flex: 1,
    minHeight: 50,
    borderWidth: 1.5,
    borderRadius: radius.md,
    fontWeight: '800',
  },
});
