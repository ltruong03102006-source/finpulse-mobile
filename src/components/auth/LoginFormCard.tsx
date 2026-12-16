import { ShieldCheck } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button, ButtonSpinner, ButtonText } from '../ui/button';
import { HStack } from '../ui/hstack';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { useMarketColors } from '../theme/marketColors';
import { radius, spacing, touchTarget, useSemanticTokens } from '../theme/tokens';
import {
  TEXT_FONT_MULTIPLIER,
  typeScale,
} from '../theme/typography';
import type { LoginPayload } from './authTypes';
import { PhoneInputField } from './PhoneInputField';
import { isValidVnPhone, normalizeVnPhone } from './vnPhoneUtils';

export interface LoginFormCardProps {
  initialPhone?: string;
  isSubmitting?: boolean;
  errorMessage?: string | null;
  suggestSwitchToRegister?: boolean;
  onSubmit: (payload: LoginPayload) => void;
  onSwitchToRegister: (prefillPhone?: string) => void;
}

/**
 * Portable phone-based login form card supporting VN mobile validation,
 * OTP submission, and quick switch to registration.
 */
export function LoginFormCard({
  initialPhone = '',
  isSubmitting = false,
  errorMessage = null,
  suggestSwitchToRegister = false,
  onSubmit,
  onSwitchToRegister,
}: LoginFormCardProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();

  const [phone, setPhone] = useState(() => normalizeVnPhone(initialPhone));
  const [localError, setLocalError] = useState<string | null>(null);

  const activeError = localError ?? errorMessage;

  const handlePhoneChange = (next: string) => {
    setPhone(next);
    if (localError) setLocalError(null);
  };

  const handleSubmit = () => {
    const clean = normalizeVnPhone(phone);
    if (!clean) {
      setLocalError('Vui lòng nhập số điện thoại đã đăng ký.');
      return;
    }
    if (!isValidVnPhone(clean)) {
      setLocalError('Số điện thoại không hợp lệ (gồm 10 số bắt đầu bằng 03, 05, 07, 08, 09).');
      return;
    }
    setLocalError(null);
    onSubmit({ phone: clean });
  };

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
            style={[
              styles.iconBadge,
              { backgroundColor: tokens.brandSoft },
            ]}
          >
            <ShieldCheck size={18} color={tokens.brand} />
          </View>
          <Text
            style={[
              typeScale.title,
              { color: tokens.textPrimary, fontWeight: '800' },
            ]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            Đăng nhập FinPulse
          </Text>
        </HStack>

        <Text
          style={[typeScale.bodySmall, { color: tokens.textSecondary }]}
          maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
        >
          Nhập số điện thoại di động để nhận mã xác thực OTP một lần.
        </Text>
      </VStack>

      <PhoneInputField
        value={phone}
        onChangePhone={handlePhoneChange}
        errorMessage={activeError}
        editable={!isSubmitting}
        onSubmitEditing={handleSubmit}
      />

      {suggestSwitchToRegister && errorMessage && !localError ? (
        <Pressable
          onPress={() => onSwitchToRegister(phone)}
          style={[
            styles.suggestBanner,
            {
              backgroundColor: tokens.brandSoft,
              borderColor: tokens.brand,
            },
          ]}
          accessibilityRole="button"
        >
          <Text
            style={[
              typeScale.caption,
              { color: tokens.brand, fontWeight: '700' },
            ]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            Chưa có tài khoản với số này? Chạm để Đăng ký nhanh →
          </Text>
        </Pressable>
      ) : null}

      <VStack style={styles.actionsBlock}>
        <Button
          onPress={handleSubmit}
          isDisabled={isSubmitting}
          style={[
            styles.primaryBtn,
            { backgroundColor: tokens.brand },
          ]}
          accessibilityRole="button"
        >
          {isSubmitting ? <ButtonSpinner color="#FFFFFF" /> : null}
          <ButtonText
            style={[
              typeScale.bodySmall,
              { color: '#FFFFFF', fontWeight: '700' },
            ]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            {isSubmitting ? 'Đang gửi mã OTP...' : 'Tiếp tục với mã OTP'}
          </ButtonText>
        </Button>
      </VStack>

      <Pressable
        onPress={() => onSwitchToRegister(phone)}
        style={styles.switchLink}
        accessibilityRole="button"
      >
        <Text
          style={[typeScale.bodySmall, { color: tokens.textSecondary }]}
          maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
        >
          Chưa có tài khoản FinPulse?{' '}
          <Text style={{ color: tokens.brand, fontWeight: '700' }}>
            Đăng ký ngay
          </Text>
        </Text>
      </Pressable>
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
  suggestBanner: {
    minHeight: touchTarget.minHeight,
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    justifyContent: 'center',
  },
  actionsBlock: {
    gap: spacing.sm,
  },
  primaryBtn: {
    minHeight: 48,
    borderRadius: radius.lg,
  },
  switchLink: {
    minHeight: touchTarget.minHeight,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
