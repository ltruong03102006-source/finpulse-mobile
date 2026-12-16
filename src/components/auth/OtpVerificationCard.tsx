import { ArrowLeft, KeyRound, Sparkles } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button, ButtonSpinner, ButtonText } from '../ui/button';
import { HStack } from '../ui/hstack';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { radius, spacing, touchTarget, useSemanticTokens } from '../theme/tokens';
import {
  NUMERIC_FONT_MULTIPLIER,
  TEXT_FONT_MULTIPLIER,
  tabularNumsStyle,
  typeScale,
} from '../theme/typography';
import type { AuthFlowMode } from './authTypes';
import { OtpCodeInput } from './OtpCodeInput';
import { maskVnPhone } from './vnPhoneUtils';

export interface OtpVerificationCardProps {
  mode: AuthFlowMode;
  phone: string;
  fullName?: string;
  resendSeconds?: number;
  isVerifying?: boolean;
  errorMessage?: string | null;
  devHintOtp?: string;
  onVerify: (otp: string) => void;
  onResendOtp: () => void;
  onChangePhone: () => void;
}

/**
 * Shared 6-digit OTP verification card for both Login and Register flows,
 * featuring masked VN phone display, 60s tabular-nums resend countdown, and optional test hint pill.
 */
export function OtpVerificationCard({
  mode,
  phone,
  fullName,
  resendSeconds = 60,
  isVerifying = false,
  errorMessage = null,
  devHintOtp,
  onVerify,
  onResendOtp,
  onChangePhone,
}: OtpVerificationCardProps) {
  const tokens = useSemanticTokens();

  const [otp, setOtp] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(resendSeconds);

  useEffect(() => {
    setSecondsLeft(resendSeconds);
  }, [resendSeconds, phone, mode]);

  useEffect(() => {
    if (errorMessage) {
      setOtp('');
    }
  }, [errorMessage]);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [secondsLeft]);

  const handleResendPress = () => {
    if (secondsLeft > 0 || isVerifying) return;
    setOtp('');
    setSecondsLeft(resendSeconds);
    onResendOtp();
  };

  const handleConfirm = () => {
    if (otp.length !== 6 || isVerifying) return;
    onVerify(otp);
  };

  const title = mode === 'login' ? 'Xác thực đăng nhập' : 'Xác thực đăng ký';
  const maskedPhone = maskVnPhone(phone);

  return (
    <VStack
      style={[
        styles.card,
        {
          backgroundColor: tokens.bgSurface,
          borderColor: tokens.borderSubtle,
        },
      ]}
    >
      <VStack style={styles.headerBlock}>
        <HStack style={styles.titleRow}>
          <View
            style={[styles.iconBadge, { backgroundColor: tokens.brandSoft }]}
          >
            <KeyRound size={18} color={tokens.brand} />
          </View>
          <Text
            style={[
              typeScale.title,
              { color: tokens.textPrimary, fontWeight: '800' },
            ]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            {title}
          </Text>
        </HStack>

        <Text
          style={[typeScale.bodySmall, { color: tokens.textSecondary }]}
          maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
        >
          Mã xác thực 6 chữ số đã được gửi tới số{' '}
          <Text
            style={[
              tabularNumsStyle,
              { color: tokens.textPrimary, fontWeight: '700' },
            ]}
          >
            {maskedPhone}
          </Text>
          {mode === 'register' && fullName ? ` (${fullName})` : ''}.
        </Text>

        <Pressable
          onPress={onChangePhone}
          disabled={isVerifying}
          style={styles.changePhoneBtn}
          accessibilityRole="button"
        >
          <ArrowLeft size={14} color={tokens.brand} />
          <Text
            style={[
              typeScale.caption,
              { color: tokens.brand, fontWeight: '700' },
            ]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            Đổi số điện thoại
          </Text>
        </Pressable>
      </VStack>

      <OtpCodeInput
        value={otp}
        onChange={setOtp}
        onComplete={(code) => {
          if (!isVerifying && code.length === 6) {
            onVerify(code);
          }
        }}
        errorMessage={errorMessage}
        isVerifying={isVerifying}
      />

      {devHintOtp ? (
        <Pressable
          onPress={() => {
            if (!isVerifying) {
              setOtp(devHintOtp.slice(0, 6));
            }
          }}
          style={[
            styles.hintBadge,
            {
              backgroundColor: tokens.brandSoft,
              borderColor: tokens.brand,
            },
          ]}
          accessibilityRole="button"
        >
          <Sparkles size={13} color={tokens.brand} />
          <Text
            style={[
              typeScale.caption,
              tabularNumsStyle,
              { color: tokens.brand, fontWeight: '700' },
            ]}
            maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
          >
            {`Mã thử nghiệm: ${devHintOtp} · Chạm để điền nhanh`}
          </Text>
        </Pressable>
      ) : null}

      <View style={styles.resendWrap}>
        {secondsLeft > 0 ? (
          <Text
            style={[
              typeScale.bodySmall,
              tabularNumsStyle,
              { color: tokens.textMuted, fontWeight: '600' },
            ]}
            maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
          >
            {`Gửi lại mã sau ${secondsLeft}s`}
          </Text>
        ) : (
          <Pressable
            onPress={handleResendPress}
            disabled={isVerifying}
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
              Gửi lại mã OTP
            </Text>
          </Pressable>
        )}
      </View>

      <Button
        onPress={handleConfirm}
        isDisabled={otp.length !== 6 || isVerifying}
        style={[
          styles.primaryBtn,
          {
            backgroundColor:
              otp.length === 6 && !isVerifying
                ? tokens.brand
                : tokens.borderStrong,
          },
        ]}
        accessibilityRole="button"
      >
        {isVerifying ? <ButtonSpinner color="#FFFFFF" /> : null}
        <ButtonText
          style={[
            typeScale.bodySmall,
            { color: '#FFFFFF', fontWeight: '700' },
          ]}
          maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
        >
          {isVerifying ? 'Đang xác thực...' : 'Xác nhận'}
        </ButtonText>
      </Button>
    </VStack>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: spacing.xl,
    gap: spacing.lg,
  },
  headerBlock: {
    gap: spacing.xs,
  },
  titleRow: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  iconBadge: {
    width: 34,
    height: 34,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  changePhoneBtn: {
    alignSelf: 'flex-start',
    minHeight: touchTarget.minHeight - 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  hintBadge: {
    minHeight: 36,
    borderRadius: radius.full,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  resendWrap: {
    minHeight: touchTarget.minHeight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resendBtn: {
    minHeight: touchTarget.minHeight,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtn: {
    minHeight: 48,
    borderRadius: radius.lg,
  },
});
