import { ArrowLeft, TrendingUp, X } from 'lucide-react-native';
import React, { useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HStack } from '../ui/hstack';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { useMarketColors } from '../theme/marketColors';
import { radius, spacing, touchTarget, useSemanticTokens } from '../theme/tokens';
import { TEXT_FONT_MULTIPLIER, typeScale } from '../theme/typography';
import type {
  AuthActionResult,
  AuthFlowMode,
  AuthStep,
  LoginPayload,
  RegisterPayload,
  VerifyOtpPayload,
} from './authTypes';
import { LoginFormCard } from './LoginFormCard';
import { OtpVerificationCard } from './OtpVerificationCard';
import { RegisterFormCard } from './RegisterFormCard';

export interface AuthFlowContainerProps {
  initialMode?: AuthFlowMode;
  defaultPhone?: string;
  devHintOtp?: string;
  resendSeconds?: number;
  onRequestLoginOtp: (
    payload: LoginPayload
  ) => Promise<AuthActionResult> | AuthActionResult;
  onRequestRegisterOtp: (
    payload: RegisterPayload
  ) => Promise<AuthActionResult> | AuthActionResult;
  onVerifyOtp: (
    payload: VerifyOtpPayload
  ) => Promise<AuthActionResult> | AuthActionResult;
  onResendOtp?: (phone: string, mode: AuthFlowMode) => Promise<void> | void;
  onAuthSuccess?: (payload: VerifyOtpPayload) => void;
  onClose?: () => void;
}

/**
 * Self-contained FinPulse auth orchestrator switching smoothly between
 * Login (Phone) <-> Register (Name + Phone) -> 6-digit OTP verification.
 */
export function AuthFlowContainer({
  initialMode = 'login',
  defaultPhone = '',
  devHintOtp,
  resendSeconds = 60,
  onRequestLoginOtp,
  onRequestRegisterOtp,
  onVerifyOtp,
  onResendOtp,
  onAuthSuccess,
  onClose,
}: AuthFlowContainerProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();
  const insets = useSafeAreaInsets();

  const [mode, setMode] = useState<AuthFlowMode>(initialMode);
  const [step, setStep] = useState<AuthStep>('form');
  const [phone, setPhone] = useState(defaultPhone);
  const [fullName, setFullName] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [suggestRegister, setSuggestRegister] = useState(false);

  const switchMode = (nextMode: AuthFlowMode, prefillPhone?: string) => {
    Keyboard.dismiss();
    setMode(nextMode);
    setStep('form');
    setErrorMessage(null);
    setSuggestRegister(false);
    if (prefillPhone !== undefined) {
      setPhone(prefillPhone);
    }
  };

  const handleLoginSubmit = async (payload: LoginPayload) => {
    Keyboard.dismiss();
    setIsBusy(true);
    setErrorMessage(null);
    setSuggestRegister(false);
    try {
      const res = await onRequestLoginOtp(payload);
      if (res.ok) {
        setPhone(payload.phone);
        setFullName('');
        setStep('otp');
      } else {
        setPhone(payload.phone);
        setErrorMessage(res.error ?? 'Không thể gửi mã OTP. Vui lòng thử lại.');
        setSuggestRegister(res.suggestSwitchMode === 'register');
      }
    } finally {
      setIsBusy(false);
    }
  };

  const handleRegisterSubmit = async (payload: RegisterPayload) => {
    Keyboard.dismiss();
    setIsBusy(true);
    setErrorMessage(null);
    setSuggestRegister(false);
    try {
      const res = await onRequestRegisterOtp(payload);
      if (res.ok) {
        setPhone(payload.phone);
        setFullName(payload.fullName);
        setStep('otp');
      } else {
        setPhone(payload.phone);
        setFullName(payload.fullName);
        setErrorMessage(res.error ?? 'Không thể đăng ký tài khoản.');
      }
    } finally {
      setIsBusy(false);
    }
  };

  const handleVerifyOtp = async (otp: string) => {
    Keyboard.dismiss();
    setIsBusy(true);
    setErrorMessage(null);
    const verifyPayload: VerifyOtpPayload = {
      phone,
      otp,
      mode,
      fullName: mode === 'register' ? fullName : undefined,
    };
    try {
      const res = await onVerifyOtp(verifyPayload);
      if (res.ok) {
        onAuthSuccess?.(verifyPayload);
      } else {
        setErrorMessage(res.error ?? 'Mã OTP không chính xác.');
      }
    } finally {
      setIsBusy(false);
    }
  };

  const handleResend = async () => {
    setErrorMessage(null);
    await onResendOtp?.(phone, mode);
  };

  const handleHeaderBack = () => {
    if (step === 'otp') {
      setStep('form');
      setErrorMessage(null);
      return;
    }
    onClose?.();
  };

  const showBackOrClose = step === 'otp' || Boolean(onClose);

  return (
    <View
      style={[
        styles.root,
        {
          backgroundColor:
            tokens.mode === 'light' ? tokens.bgElevated : tokens.bgPrimary,
        },
      ]}
    >
      {/* Top FinPulse Header */}
      <HStack
        style={[
          styles.headerBar,
          {
            paddingTop: Math.max(insets.top, 10),
            backgroundColor: tokens.bgSurface,
            borderBottomColor: tokens.borderSubtle,
          },
        ]}
      >
        {showBackOrClose ? (
          <Pressable
            onPress={handleHeaderBack}
            hitSlop={8}
            style={[
              styles.headerBtn,
              { backgroundColor: tokens.bgElevated },
            ]}
            accessibilityRole="button"
            accessibilityLabel={step === 'otp' ? 'Quay lại' : 'Đóng'}
          >
            {step === 'otp' ? (
              <ArrowLeft size={18} color={tokens.textPrimary} />
            ) : (
              <X size={18} color={tokens.textPrimary} />
            )}
          </Pressable>
        ) : (
          <View style={styles.headerSpacer} />
        )}

        <HStack style={styles.brandRow}>
          <View
            style={[
              styles.brandMark,
              { backgroundColor: tokens.brand },
            ]}
          >
            <TrendingUp size={16} color="#FFFFFF" />
          </View>
          <Text
            style={[
              typeScale.subtitle,
              { color: tokens.textPrimary, fontWeight: '800', letterSpacing: -0.3 },
            ]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            FinPulse
          </Text>
          <View
            style={[
              styles.brandDot,
              { backgroundColor: marketColors.up },
            ]}
          />
        </HStack>

        <View style={styles.headerSpacer} />
      </HStack>

      <KeyboardAvoidingView
        style={styles.flexOne}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 8 : 0}
      >
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: Math.max(insets.bottom, 20) + 24 },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          <VStack style={styles.innerColumn}>
            {step === 'form' ? (
              <HStack
                style={[
                  styles.modeTabsWrap,
                  {
                    backgroundColor: tokens.bgSurface,
                    borderColor: tokens.borderSubtle,
                  },
                ]}
              >
                <Pressable
                  onPress={() => switchMode('login')}
                  style={[
                    styles.modeTab,
                    mode === 'login'
                      ? { backgroundColor: tokens.brand }
                      : undefined,
                  ]}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: mode === 'login' }}
                >
                  <Text
                    style={[
                      typeScale.bodySmall,
                      {
                        color: mode === 'login' ? '#FFFFFF' : tokens.textSecondary,
                        fontWeight: mode === 'login' ? '700' : '600',
                      },
                    ]}
                    maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                  >
                    Đăng nhập
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => switchMode('register')}
                  style={[
                    styles.modeTab,
                    mode === 'register'
                      ? { backgroundColor: tokens.brand }
                      : undefined,
                  ]}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: mode === 'register' }}
                >
                  <Text
                    style={[
                      typeScale.bodySmall,
                      {
                        color:
                          mode === 'register' ? '#FFFFFF' : tokens.textSecondary,
                        fontWeight: mode === 'register' ? '700' : '600',
                      },
                    ]}
                    maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                  >
                    Đăng ký
                  </Text>
                </Pressable>
              </HStack>
            ) : null}

            {step === 'otp' ? (
              <OtpVerificationCard
                mode={mode}
                phone={phone}
                fullName={fullName}
                resendSeconds={resendSeconds}
                isVerifying={isBusy}
                errorMessage={errorMessage}
                devHintOtp={devHintOtp}
                onVerify={handleVerifyOtp}
                onResendOtp={handleResend}
                onChangePhone={() => {
                  setStep('form');
                  setErrorMessage(null);
                }}
              />
            ) : mode === 'login' ? (
              <LoginFormCard
                key={`login-${phone}`}
                initialPhone={phone}
                isSubmitting={isBusy}
                errorMessage={errorMessage}
                suggestSwitchToRegister={suggestRegister}
                onSubmit={handleLoginSubmit}
                onSwitchToRegister={(prefill) =>
                  switchMode('register', prefill)
                }
              />
            ) : (
              <RegisterFormCard
                key={`register-${phone}`}
                initialFullName={fullName}
                initialPhone={phone}
                isSubmitting={isBusy}
                errorMessage={errorMessage}
                onSubmit={handleRegisterSubmit}
                onSwitchToLogin={(prefill) => switchMode('login', prefill)}
              />
            )}
          </VStack>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  flexOne: {
    flex: 1,
  },
  headerBar: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerBtn: {
    width: touchTarget.minWidth - 6,
    height: touchTarget.minHeight - 6,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerSpacer: {
    width: touchTarget.minWidth - 6,
    height: touchTarget.minHeight - 6,
  },
  brandRow: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  brandMark: {
    width: 28,
    height: 28,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandDot: {
    width: 7,
    height: 7,
    borderRadius: radius.full,
    marginLeft: 2,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
  },
  innerColumn: {
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
    gap: spacing.lg,
  },
  modeTabsWrap: {
    padding: 4,
    borderRadius: radius.lg,
    borderWidth: 1,
    gap: 4,
  },
  modeTab: {
    flex: 1,
    minHeight: touchTarget.minHeight,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
