import {
  ArrowLeft,
  BarChart3,
  Headphones,
  Palette,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  X,
} from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  type ImageSourcePropType,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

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
import type {
  AuthActionResult,
  AuthFlowMode,
  AuthStep,
  LoginPayload,
  RecentAuthUser,
  RegisterPayload,
  VerifyOtpPayload,
} from './authTypes';
import { OtpCodeInput } from './OtpCodeInput';
import { PhoneInputField } from './PhoneInputField';
import { SeasonalBackdrop } from './SeasonalBackdrop';
import {
  resolveSeasonalTheme,
  type SeasonalThemeId,
} from './seasonalThemes';
import {
  isValidVnPhone,
  maskVnPhone,
  normalizeVnPhone,
} from './vnPhoneUtils';

export interface AuthFlowContainerProps {
  initialMode?: AuthFlowMode;
  defaultPhone?: string;
  devHintOtp?: string;
  resendSeconds?: number;
  themeId?: SeasonalThemeId;
  customBackgroundImage?: ImageSourcePropType;
  brandName?: string;
  brandSubtitle?: string;
  recentUser?: RecentAuthUser | null;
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
  onCycleTheme?: () => void;
  onQuickMarket?: () => void;
  onQuickSmartOtp?: () => void;
  onQuickSupport?: () => void;
}

function getUserInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'FP';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
}

/**
 * Full-screen seasonal FinPulse auth experience with vector seasonal backdrops,
 * white-label branding props, recent user avatar recognition, crisp white Phone/Name/OTP inputs,
 * market psychology quote, and 4 quick-action utility circles at bottom.
 */
export function AuthFlowContainer({
  initialMode = 'login',
  defaultPhone = '',
  devHintOtp,
  resendSeconds = 60,
  themeId = 'christmas_newyear',
  customBackgroundImage,
  brandName = 'FinPulse',
  brandSubtitle,
  recentUser = null,
  onRequestLoginOtp,
  onRequestRegisterOtp,
  onVerifyOtp,
  onResendOtp,
  onAuthSuccess,
  onClose,
  onCycleTheme,
  onQuickMarket,
  onQuickSmartOtp,
  onQuickSupport,
}: AuthFlowContainerProps) {
  const tokens = useSemanticTokens();
  const insets = useSafeAreaInsets();
  const seasonalTheme = resolveSeasonalTheme(themeId, tokens.mode);

  const [mode, setMode] = useState<AuthFlowMode>(initialMode);
  const [step, setStep] = useState<AuthStep>('form');
  const [manualPhoneMode, setManualPhoneMode] = useState(!recentUser);
  const [phone, setPhone] = useState(() =>
    normalizeVnPhone(defaultPhone || recentUser?.phone || '')
  );
  const [fullName, setFullName] = useState('');
  const [otp, setOtp] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(resendSeconds);
  const [isBusy, setIsBusy] = useState(false);

  const [nameError, setNameError] = useState<string | null>(null);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [suggestRegister, setSuggestRegister] = useState(false);

  useEffect(() => {
    if (!recentUser) {
      setManualPhoneMode(true);
    }
  }, [recentUser]);

  useEffect(() => {
    if (step !== 'otp' || secondsLeft <= 0) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [step, secondsLeft]);

  const clearErrors = () => {
    setNameError(null);
    setPhoneError(null);
    setOtpError(null);
    setSuggestRegister(false);
  };

  const switchMode = (nextMode: AuthFlowMode, prefillPhone?: string) => {
    Keyboard.dismiss();
    setMode(nextMode);
    setStep('form');
    setOtp('');
    clearErrors();
    if (prefillPhone !== undefined) {
      setPhone(normalizeVnPhone(prefillPhone));
    }
    if (nextMode === 'register') {
      setManualPhoneMode(true);
    }
  };

  const handleLoginSubmit = async (targetPhoneRaw?: string) => {
    Keyboard.dismiss();
    const clean = normalizeVnPhone(
      targetPhoneRaw !== undefined ? targetPhoneRaw : phone
    );
    if (!clean) {
      setPhoneError('Vui lòng nhập số điện thoại đã đăng ký.');
      return;
    }
    if (!isValidVnPhone(clean)) {
      setPhoneError(
        'Số điện thoại không hợp lệ (10 số bắt đầu bằng 03, 05, 07, 08, 09).'
      );
      return;
    }

    setIsBusy(true);
    clearErrors();
    try {
      const res = await onRequestLoginOtp({ phone: clean });
      if (res.ok) {
        setPhone(clean);
        setFullName('');
        setOtp('');
        setSecondsLeft(resendSeconds);
        setStep('otp');
      } else {
        setPhone(clean);
        setPhoneError(res.error ?? 'Không thể gửi mã OTP. Vui lòng thử lại.');
        setSuggestRegister(res.suggestSwitchMode === 'register');
      }
    } finally {
      setIsBusy(false);
    }
  };

  const handleRegisterSubmit = async () => {
    Keyboard.dismiss();
    const cleanName = fullName.trim().replace(/\s+/g, ' ');
    const words = cleanName ? cleanName.split(' ') : [];
    const cleanPhone = normalizeVnPhone(phone);

    let invalid = false;
    if (!cleanName || words.length < 2) {
      setNameError('Vui lòng nhập đầy đủ Họ và tên (tối thiểu 2 từ).');
      invalid = true;
    } else {
      setNameError(null);
    }

    if (!cleanPhone) {
      setPhoneError('Vui lòng nhập số điện thoại.');
      invalid = true;
    } else if (!isValidVnPhone(cleanPhone)) {
      setPhoneError(
        'Số điện thoại không hợp lệ (10 số bắt đầu bằng 03, 05, 07, 08, 09).'
      );
      invalid = true;
    } else {
      setPhoneError(null);
    }

    if (invalid) return;

    setIsBusy(true);
    clearErrors();
    try {
      const res = await onRequestRegisterOtp({
        fullName: cleanName,
        phone: cleanPhone,
        agreedTerms: true,
      });
      if (res.ok) {
        setPhone(cleanPhone);
        setFullName(cleanName);
        setOtp('');
        setSecondsLeft(resendSeconds);
        setStep('otp');
      } else {
        setPhone(cleanPhone);
        setFullName(cleanName);
        setPhoneError(res.error ?? 'Không thể đăng ký tài khoản.');
      }
    } finally {
      setIsBusy(false);
    }
  };

  const handleVerifyOtp = async (codeToVerify?: string) => {
    const code = (codeToVerify ?? otp).trim();
    if (code.length !== 6 || isBusy) return;
    Keyboard.dismiss();
    setIsBusy(true);
    setOtpError(null);
    const verifyPayload: VerifyOtpPayload = {
      phone,
      otp: code,
      mode,
      fullName: mode === 'register' ? fullName : undefined,
    };
    try {
      const res = await onVerifyOtp(verifyPayload);
      if (res.ok) {
        onAuthSuccess?.(verifyPayload);
      } else {
        setOtp('');
        setOtpError(res.error ?? 'Mã OTP không chính xác.');
      }
    } finally {
      setIsBusy(false);
    }
  };

  const handleResend = async () => {
    if (secondsLeft > 0 || isBusy) return;
    setOtp('');
    setOtpError(null);
    setSecondsLeft(resendSeconds);
    await onResendOtp?.(phone, mode);
  };

  const handleHeaderBackOrClose = () => {
    if (step === 'otp') {
      setStep('form');
      clearErrors();
      return;
    }
    onClose?.();
  };

  const headlineText = brandSubtitle ?? seasonalTheme.headline;
  const usingRecentAvatar =
    mode === 'login' && step === 'form' && Boolean(recentUser) && !manualPhoneMode;

  return (
    <View style={styles.root}>
      <SeasonalBackdrop
        theme={seasonalTheme}
        customBackgroundImage={customBackgroundImage}
      />

      <KeyboardAvoidingView
        style={styles.flexOne}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingTop: Math.max(insets.top, 12) + 4,
              paddingBottom: Math.max(insets.bottom, 16) + 8,
            },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          {/* 1. Top Brand Bar */}
          <HStack style={styles.topBar}>
            {step === 'otp' || onClose ? (
              <Pressable
                onPress={handleHeaderBackOrClose}
                hitSlop={8}
                style={styles.topCircleBtn}
                accessibilityRole="button"
                accessibilityLabel={step === 'otp' ? 'Quay lại' : 'Đóng'}
              >
                {step === 'otp' ? (
                  <ArrowLeft size={19} color="#FFFFFF" />
                ) : (
                  <X size={19} color="#FFFFFF" />
                )}
              </Pressable>
            ) : (
              <View style={styles.topBarSpacer} />
            )}

            <VStack style={styles.brandCenter}>
              <HStack style={styles.brandTitleRow}>
                <View
                  style={[
                    styles.brandLogoMark,
                    { backgroundColor: seasonalTheme.accentColor },
                  ]}
                >
                  <TrendingUp size={15} color="#0F172A" strokeWidth={2.6} />
                </View>
                <Text
                  style={[typeScale.title, styles.brandNameText]}
                  maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                >
                  {brandName}
                </Text>
              </HStack>

              <Text
                style={[
                  typeScale.micro,
                  styles.festiveSubtitle,
                  { color: seasonalTheme.accentColor },
                ]}
                numberOfLines={1}
                maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
              >
                {headlineText}
              </Text>
            </VStack>

            <View style={styles.topBarSpacer} />
          </HStack>

          {/* 2. Center User Recognition & Focused Form */}
          <VStack style={styles.centerStage}>
            {step === 'otp' ? (
              <VStack style={styles.formStack}>
                <VStack style={styles.otpHeader}>
                  <Text
                    style={[typeScale.title, styles.whiteHeading]}
                    maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                  >
                    {mode === 'login'
                      ? 'Xác thực đăng nhập'
                      : 'Xác thực đăng ký'}
                  </Text>
                  <Text
                    style={[typeScale.bodySmall, styles.whiteSubText]}
                    maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                  >
                    Nhập mã OTP 6 chữ số đã gửi tới{' '}
                    <Text style={[tabularNumsStyle, styles.whiteBold]}>
                      {maskVnPhone(phone)}
                    </Text>
                  </Text>
                  <Pressable
                    onPress={() => {
                      setStep('form');
                      clearErrors();
                    }}
                    disabled={isBusy}
                    style={styles.inlineLinkBtn}
                    accessibilityRole="button"
                  >
                    <Text
                      style={[
                        typeScale.caption,
                        { color: seasonalTheme.accentColor, fontWeight: '700' },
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
                  onComplete={handleVerifyOtp}
                  errorMessage={otpError}
                  isVerifying={isBusy}
                  surfaceVariant="white"
                />

                {devHintOtp ? (
                  <Pressable
                    onPress={() => {
                      if (!isBusy) setOtp(devHintOtp.slice(0, 6));
                    }}
                    style={styles.hintPill}
                    accessibilityRole="button"
                  >
                    <Sparkles size={13} color={seasonalTheme.accentColor} />
                    <Text
                      style={[
                        typeScale.caption,
                        tabularNumsStyle,
                        { color: '#FFFFFF', fontWeight: '700' },
                      ]}
                      maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
                    >
                      {`Mã thử nghiệm: ${devHintOtp} · Chạm điền nhanh`}
                    </Text>
                  </Pressable>
                ) : null}

                <View style={styles.resendWrap}>
                  {secondsLeft > 0 ? (
                    <Text
                      style={[
                        typeScale.bodySmall,
                        tabularNumsStyle,
                        styles.whiteSubText,
                      ]}
                      maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
                    >
                      {`Gửi lại mã sau ${secondsLeft}s`}
                    </Text>
                  ) : (
                    <Pressable
                      onPress={handleResend}
                      disabled={isBusy}
                      style={styles.inlineLinkBtn}
                      accessibilityRole="button"
                    >
                      <Text
                        style={[
                          typeScale.bodySmall,
                          { color: seasonalTheme.accentColor, fontWeight: '700' },
                        ]}
                        maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                      >
                        Gửi lại mã OTP
                      </Text>
                    </Pressable>
                  )}
                </View>

                <Pressable
                  onPress={() => handleVerifyOtp()}
                  disabled={otp.length !== 6 || isBusy}
                  style={({ pressed }) => [
                    styles.whitePrimaryBtn,
                    {
                      opacity:
                        otp.length !== 6 || isBusy
                          ? 0.55
                          : pressed
                            ? 0.88
                            : 1,
                    },
                  ]}
                  accessibilityRole="button"
                >
                  {isBusy ? (
                    <ActivityIndicator size="small" color="#0F172A" />
                  ) : null}
                  <Text
                    style={[typeScale.body, styles.whitePrimaryBtnText]}
                    maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                  >
                    {isBusy ? 'Đang xác thực...' : 'Xác nhận'}
                  </Text>
                </Pressable>
              </VStack>
            ) : usingRecentAvatar && recentUser ? (
              <VStack style={styles.avatarLoginStack}>
                <View style={styles.avatarContainer}>
                  <View
                    style={[
                      styles.avatarCircle,
                      { backgroundColor: seasonalTheme.avatarBg },
                    ]}
                  >
                    <Text
                      style={styles.avatarInitials}
                      maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                    >
                      {getUserInitials(recentUser.fullName)}
                    </Text>
                  </View>

                  <Pressable
                    onPress={() => {
                      setManualPhoneMode(true);
                      setPhone('');
                      clearErrors();
                    }}
                    hitSlop={10}
                    style={styles.switchAvatarBtn}
                    accessibilityRole="button"
                    accessibilityLabel="Đổi số điện thoại đăng nhập"
                  >
                    <RefreshCw size={14} color="#0F172A" strokeWidth={2.4} />
                  </Pressable>
                </View>

                <VStack style={styles.recentIdentity}>
                  <Text
                    style={[typeScale.subtitle, styles.recentNameText]}
                    numberOfLines={1}
                    maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                  >
                    {recentUser.fullName.toUpperCase()}
                  </Text>
                  <Text
                    style={[
                      typeScale.bodySmall,
                      tabularNumsStyle,
                      styles.whiteSubText,
                    ]}
                    maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
                  >
                    {maskVnPhone(recentUser.phone)}
                  </Text>
                </VStack>

                {phoneError ? (
                  <Text
                    style={[typeScale.caption, styles.lightErrorText]}
                    maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                  >
                    {phoneError}
                  </Text>
                ) : null}

                {suggestRegister && phoneError ? (
                  <Pressable
                    onPress={() => switchMode('register', recentUser.phone)}
                    style={styles.suggestPill}
                    accessibilityRole="button"
                  >
                    <Text
                      style={[
                        typeScale.caption,
                        { color: '#FFFFFF', fontWeight: '700' },
                      ]}
                      maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                    >
                      Chạm để đăng ký tài khoản với số này →
                    </Text>
                  </Pressable>
                ) : null}

                <Pressable
                  onPress={() => handleLoginSubmit(recentUser.phone)}
                  disabled={isBusy}
                  style={({ pressed }) => [
                    styles.whitePrimaryBtn,
                    { opacity: isBusy ? 0.7 : pressed ? 0.88 : 1 },
                  ]}
                  accessibilityRole="button"
                >
                  {isBusy ? (
                    <ActivityIndicator size="small" color="#0F172A" />
                  ) : null}
                  <Text
                    style={[typeScale.body, styles.whitePrimaryBtnText]}
                    maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                  >
                    {isBusy ? 'Đang gửi mã OTP...' : 'Đăng nhập với OTP'}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => switchMode('register', '')}
                  style={styles.bottomLinkBtn}
                  accessibilityRole="button"
                >
                  <Text
                    style={[typeScale.bodySmall, styles.linkWhiteText]}
                    maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                  >
                    Đăng ký tài khoản mới
                  </Text>
                </Pressable>
              </VStack>
            ) : mode === 'login' ? (
              <VStack style={styles.formStack}>
                <VStack style={styles.modeHeader}>
                  <Text
                    style={[typeScale.title, styles.whiteHeading]}
                    maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                  >
                    Đăng nhập
                  </Text>
                  {recentUser ? (
                    <Pressable
                      onPress={() => {
                        setManualPhoneMode(false);
                        setPhone(normalizeVnPhone(recentUser.phone));
                        clearErrors();
                      }}
                      style={styles.inlineLinkBtn}
                      accessibilityRole="button"
                    >
                      <Text
                        style={[
                          typeScale.caption,
                          { color: seasonalTheme.accentColor, fontWeight: '700' },
                        ]}
                        maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                      >
                        {`Đăng nhập nhanh: ${recentUser.fullName}`}
                      </Text>
                    </Pressable>
                  ) : null}
                </VStack>

                <PhoneInputField
                  label={null}
                  value={phone}
                  onChangePhone={(next) => {
                    setPhone(next);
                    if (phoneError) setPhoneError(null);
                    if (suggestRegister) setSuggestRegister(false);
                  }}
                  errorMessage={phoneError}
                  editable={!isBusy}
                  surfaceVariant="white"
                  placeholder="Nhập số điện thoại"
                  onSubmitEditing={() => handleLoginSubmit()}
                />

                {suggestRegister && phoneError ? (
                  <Pressable
                    onPress={() => switchMode('register', phone)}
                    style={styles.suggestPill}
                    accessibilityRole="button"
                  >
                    <Text
                      style={[
                        typeScale.caption,
                        { color: '#FFFFFF', fontWeight: '700' },
                      ]}
                      maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                    >
                      Chưa có tài khoản? Chạm để Đăng ký ngay →
                    </Text>
                  </Pressable>
                ) : null}

                <Pressable
                  onPress={() => handleLoginSubmit()}
                  disabled={isBusy}
                  style={({ pressed }) => [
                    styles.whitePrimaryBtn,
                    { opacity: isBusy ? 0.7 : pressed ? 0.88 : 1 },
                  ]}
                  accessibilityRole="button"
                >
                  {isBusy ? (
                    <ActivityIndicator size="small" color="#0F172A" />
                  ) : null}
                  <Text
                    style={[typeScale.body, styles.whitePrimaryBtnText]}
                    maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                  >
                    {isBusy ? 'Đang gửi mã OTP...' : 'Đăng nhập với OTP'}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => switchMode('register', phone)}
                  style={styles.bottomLinkBtn}
                  accessibilityRole="button"
                >
                  <Text
                    style={[typeScale.bodySmall, styles.linkWhiteText]}
                    maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                  >
                    Đăng ký tài khoản mới
                  </Text>
                </Pressable>
              </VStack>
            ) : (
              <VStack style={styles.formStack}>
                <VStack style={styles.modeHeader}>
                  <Text
                    style={[typeScale.title, styles.whiteHeading]}
                    maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                  >
                    Đăng ký tài khoản mới
                  </Text>
                </VStack>

                <VStack style={styles.whiteFieldWrap}>
                  <View
                    style={[
                      styles.whiteInputBox,
                      {
                        borderColor: nameError
                          ? '#FCA5A5'
                          : 'rgba(255, 255, 255, 0.9)',
                        borderWidth: nameError ? 1.5 : 1,
                      },
                    ]}
                  >
                    <TextInput
                      value={fullName}
                      onChangeText={(txt) => {
                        setFullName(txt);
                        if (nameError) setNameError(null);
                      }}
                      placeholder="Họ và tên (ví dụ: Trần Minh Anh)"
                      placeholderTextColor="#94A3B8"
                      autoCapitalize="words"
                      autoComplete="name"
                      editable={!isBusy}
                      maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                      style={[typeScale.input, styles.whiteInputField]}
                      accessibilityLabel="Họ và tên"
                    />
                  </View>
                  {nameError ? (
                    <Text
                      style={[typeScale.caption, styles.lightErrorText]}
                      maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                    >
                      {nameError}
                    </Text>
                  ) : null}
                </VStack>

                <PhoneInputField
                  label={null}
                  value={phone}
                  onChangePhone={(next) => {
                    setPhone(next);
                    if (phoneError) setPhoneError(null);
                  }}
                  errorMessage={phoneError}
                  editable={!isBusy}
                  surfaceVariant="white"
                  placeholder="Số điện thoại"
                />

                <Pressable
                  onPress={handleRegisterSubmit}
                  disabled={isBusy}
                  style={({ pressed }) => [
                    styles.whitePrimaryBtn,
                    { opacity: isBusy ? 0.7 : pressed ? 0.88 : 1 },
                  ]}
                  accessibilityRole="button"
                >
                  {isBusy ? (
                    <ActivityIndicator size="small" color="#0F172A" />
                  ) : null}
                  <Text
                    style={[typeScale.body, styles.whitePrimaryBtnText]}
                    maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                  >
                    {isBusy ? 'Đang gửi mã OTP...' : 'Đăng ký & Nhận OTP'}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => switchMode('login', phone)}
                  style={styles.bottomLinkBtn}
                  accessibilityRole="button"
                >
                  <Text
                    style={[typeScale.bodySmall, styles.whiteSubText]}
                    maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                  >
                    Đã có tài khoản?{' '}
                    <Text style={styles.linkWhiteText}>Đăng nhập</Text>
                  </Text>
                </Pressable>
              </VStack>
            )}
          </VStack>

          {/* 3. Bottom Quote + 4. Quick Utilities Row */}
          <VStack style={styles.bottomStage}>
            <VStack style={styles.quoteBlock}>
              <Text
                style={[typeScale.caption, styles.quoteText]}
                maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
              >
                {`“${seasonalTheme.quote}”`}
              </Text>
              <Text
                style={[typeScale.micro, styles.quoteAuthor]}
                maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
              >
                {`— ${seasonalTheme.quoteAuthor}`}
              </Text>
            </VStack>

            <HStack style={styles.quickRow}>
              <Pressable
                onPress={onQuickMarket}
                style={({ pressed }) => [
                  styles.quickItem,
                  { opacity: pressed ? 0.75 : 1 },
                ]}
                accessibilityRole="button"
                accessibilityLabel="Thị trường"
              >
                <View style={styles.quickCircle}>
                  <BarChart3 size={20} color="#FFFFFF" />
                </View>
                <Text
                  style={[typeScale.micro, styles.quickLabel]}
                  numberOfLines={1}
                  maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                >
                  Thị trường
                </Text>
              </Pressable>

              <Pressable
                onPress={onQuickSmartOtp}
                style={({ pressed }) => [
                  styles.quickItem,
                  { opacity: pressed ? 0.75 : 1 },
                ]}
                accessibilityRole="button"
                accessibilityLabel="Smart OTP"
              >
                <View style={styles.quickCircle}>
                  <ShieldCheck size={20} color="#FFFFFF" />
                </View>
                <Text
                  style={[typeScale.micro, styles.quickLabel]}
                  numberOfLines={1}
                  maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                >
                  Smart OTP
                </Text>
              </Pressable>

              <Pressable
                onPress={onCycleTheme}
                style={({ pressed }) => [
                  styles.quickItem,
                  { opacity: pressed ? 0.75 : 1 },
                ]}
                accessibilityRole="button"
                accessibilityLabel="Đổi chủ đề"
              >
                <View style={styles.quickCircle}>
                  <Palette size={20} color="#FFFFFF" />
                </View>
                <Text
                  style={[typeScale.micro, styles.quickLabel]}
                  numberOfLines={1}
                  maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                >
                  Đổi chủ đề
                </Text>
              </Pressable>

              <Pressable
                onPress={onQuickSupport}
                style={({ pressed }) => [
                  styles.quickItem,
                  { opacity: pressed ? 0.75 : 1 },
                ]}
                accessibilityRole="button"
                accessibilityLabel="Hỗ trợ"
              >
                <View style={styles.quickCircle}>
                  <Headphones size={20} color="#FFFFFF" />
                </View>
                <Text
                  style={[typeScale.micro, styles.quickLabel]}
                  numberOfLines={1}
                  maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                >
                  Hỗ trợ
                </Text>
              </Pressable>
            </HStack>
          </VStack>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#062C2B',
  },
  flexOne: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: spacing.xl,
    justifyContent: 'space-between',
    gap: spacing.xl,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  topCircleBtn: {
    width: touchTarget.minWidth,
    height: touchTarget.minHeight,
    borderRadius: radius.full,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarSpacer: {
    width: touchTarget.minWidth,
    height: touchTarget.minHeight,
  },
  brandCenter: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
    paddingTop: 4,
  },
  brandTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  brandLogoMark: {
    width: 26,
    height: 26,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandNameText: {
    color: '#FFFFFF',
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  festiveSubtitle: {
    fontWeight: '800',
    letterSpacing: 1.4,
    textAlign: 'center',
  },
  centerStage: {
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
  },
  avatarLoginStack: {
    alignItems: 'center',
    gap: spacing.md,
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: 4,
  },
  avatarCircle: {
    width: 82,
    height: 82,
    borderRadius: 999,
    borderWidth: 2.5,
    borderColor: 'rgba(255, 255, 255, 0.85)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  switchAvatarBtn: {
    position: 'absolute',
    bottom: 0,
    right: -2,
    width: 28,
    height: 28,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#0F172A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  recentIdentity: {
    alignItems: 'center',
    gap: 2,
    marginBottom: spacing.xs,
  },
  recentNameText: {
    color: '#FFFFFF',
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  formStack: {
    gap: spacing.md,
  },
  modeHeader: {
    alignItems: 'center',
    gap: 4,
    marginBottom: 4,
  },
  otpHeader: {
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  whiteHeading: {
    color: '#FFFFFF',
    fontWeight: '800',
    textAlign: 'center',
  },
  whiteSubText: {
    color: 'rgba(255, 255, 255, 0.84)',
    textAlign: 'center',
  },
  whiteBold: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  whiteFieldWrap: {
    gap: 4,
  },
  whiteInputBox: {
    minHeight: 52,
    borderRadius: radius.lg,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: spacing.md,
    justifyContent: 'center',
  },
  whiteInputField: {
    color: '#0F172A',
    fontWeight: '600',
    paddingVertical: spacing.sm,
  },
  lightErrorText: {
    color: '#FECACA',
    fontWeight: '600',
    textAlign: 'center',
  },
  suggestPill: {
    minHeight: touchTarget.minHeight,
    borderRadius: radius.full,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.35)',
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hintPill: {
    minHeight: 36,
    borderRadius: radius.full,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.28)',
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  resendWrap: {
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inlineLinkBtn: {
    minHeight: touchTarget.minHeight - 6,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
  },
  whitePrimaryBtn: {
    width: '100%',
    minHeight: 50,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  whitePrimaryBtnText: {
    color: '#0F172A',
    fontWeight: '800',
  },
  bottomLinkBtn: {
    minHeight: touchTarget.minHeight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  linkWhiteText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  bottomStage: {
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
    gap: spacing.lg,
  },
  quoteBlock: {
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
  },
  quoteText: {
    color: 'rgba(255, 255, 255, 0.85)',
    textAlign: 'center',
    fontStyle: 'italic',
    lineHeight: 18,
  },
  quoteAuthor: {
    color: 'rgba(255, 255, 255, 0.65)',
    fontWeight: '600',
  },
  quickRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  quickItem: {
    flex: 1,
    minHeight: touchTarget.minHeight,
    alignItems: 'center',
    gap: 6,
  },
  quickCircle: {
    width: 48,
    height: 48,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickLabel: {
    color: '#FFFFFF',
    fontWeight: '600',
    textAlign: 'center',
  },
});
