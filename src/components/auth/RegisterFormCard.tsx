import { Check, UserPlus } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Button, ButtonSpinner, ButtonText } from '../ui/button';
import {
  Checkbox,
  CheckboxIcon,
  CheckboxIndicator,
  CheckboxLabel,
} from '../ui/checkbox';
import { HStack } from '../ui/hstack';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { useMarketColors } from '../theme/marketColors';
import { radius, spacing, touchTarget, useSemanticTokens } from '../theme/tokens';
import {
  TEXT_FONT_MULTIPLIER,
  typeScale,
} from '../theme/typography';
import type { RegisterPayload } from './authTypes';
import { PhoneInputField } from './PhoneInputField';
import { isValidVnPhone, normalizeVnPhone } from './vnPhoneUtils';

export interface RegisterFormCardProps {
  initialFullName?: string;
  initialPhone?: string;
  isSubmitting?: boolean;
  errorMessage?: string | null;
  onSubmit: (payload: RegisterPayload) => void;
  onSwitchToLogin: (prefillPhone?: string) => void;
}

/**
 * Portable registration card with Vietnamese full-name validation (min 2 words),
 * phone input validation, terms agreement checkbox, and Light/Dark tokens.
 */
export function RegisterFormCard({
  initialFullName = '',
  initialPhone = '',
  isSubmitting = false,
  errorMessage = null,
  onSubmit,
  onSwitchToLogin,
}: RegisterFormCardProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();

  const [fullName, setFullName] = useState(initialFullName);
  const [phone, setPhone] = useState(() => normalizeVnPhone(initialPhone));
  const [agreedTerms, setAgreedTerms] = useState(true);
  const [nameFocused, setNameFocused] = useState(false);

  const [nameError, setNameError] = useState<string | null>(null);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [termsError, setTermsError] = useState<string | null>(null);

  const effectivePhoneError = phoneError ?? errorMessage;

  const handleSubmit = () => {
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
        'Số điện thoại không hợp lệ (gồm 10 số bắt đầu bằng 03, 05, 07, 08, 09).'
      );
      invalid = true;
    } else {
      setPhoneError(null);
    }

    if (!agreedTerms) {
      setTermsError('Bạn cần đồng ý Điều khoản sử dụng & Chính sách bảo mật.');
      invalid = true;
    } else {
      setTermsError(null);
    }

    if (invalid) return;

    onSubmit({
      fullName: cleanName,
      phone: cleanPhone,
      agreedTerms: true,
    });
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
            style={[styles.iconBadge, { backgroundColor: tokens.brandSoft }]}
          >
            <UserPlus size={18} color={tokens.brand} />
          </View>
          <Text
            style={[
              typeScale.title,
              { color: tokens.textPrimary, fontWeight: '800' },
            ]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            Mở tài khoản FinPulse
          </Text>
        </HStack>

        <Text
          style={[typeScale.bodySmall, { color: tokens.textSecondary }]}
          maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
        >
          Đăng ký nhanh bằng Họ tên và Số điện thoại trong 30 giây.
        </Text>
      </VStack>

      <VStack style={styles.fieldGroup}>
        <Text
          style={[
            typeScale.caption,
            { color: tokens.textSecondary, fontWeight: '600' },
          ]}
          maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
        >
          Họ và tên
        </Text>
        <View
          style={[
            styles.nameBox,
            {
              backgroundColor: tokens.bgElevated,
              borderColor: nameError
                ? marketColors.down
                : nameFocused
                  ? tokens.brand
                  : tokens.borderStrong,
              borderWidth: nameFocused || nameError ? 1.5 : 1,
            },
          ]}
        >
          <TextInput
            value={fullName}
            onChangeText={(txt) => {
              setFullName(txt);
              if (nameError) setNameError(null);
            }}
            placeholder="Ví dụ: Nguyễn Minh Quân"
            placeholderTextColor={tokens.textMuted}
            autoCapitalize="words"
            autoComplete="name"
            editable={!isSubmitting}
            onFocus={() => setNameFocused(true)}
            onBlur={() => setNameFocused(false)}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            style={[
              styles.nameInput,
              typeScale.input,
              { color: tokens.textPrimary },
            ]}
            accessibilityLabel="Họ và tên"
          />
        </View>
        {nameError ? (
          <Text
            style={[
              typeScale.caption,
              { color: marketColors.down, fontWeight: '600' },
            ]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            {nameError}
          </Text>
        ) : null}
      </VStack>

      <PhoneInputField
        value={phone}
        onChangePhone={(next) => {
          setPhone(next);
          if (phoneError) setPhoneError(null);
        }}
        errorMessage={effectivePhoneError}
        editable={!isSubmitting}
      />

      <VStack style={styles.termsWrap}>
        <Checkbox
          value="agreedTerms"
          isChecked={agreedTerms}
          isDisabled={isSubmitting}
          onChange={(checked) => {
            setAgreedTerms(Boolean(checked));
            if (checked && termsError) setTermsError(null);
          }}
          style={styles.checkboxRow}
          accessibilityLabel="Đồng ý Điều khoản sử dụng và Chính sách bảo mật"
        >
          <CheckboxIndicator
            style={{
              width: 20,
              height: 20,
              borderRadius: 6,
              backgroundColor: agreedTerms ? tokens.brand : tokens.bgElevated,
              borderColor: termsError
                ? marketColors.down
                : agreedTerms
                  ? tokens.brand
                  : tokens.borderStrong,
            }}
          >
            <CheckboxIcon as={Check} color="#FFFFFF" size={14} />
          </CheckboxIndicator>
          <CheckboxLabel
            style={[
              typeScale.caption,
              styles.termsLabel,
              { color: tokens.textSecondary },
            ]}
          >
            Tôi đồng ý với{' '}
            <Text style={{ color: tokens.brand, fontWeight: '700' }}>
              Điều khoản sử dụng
            </Text>{' '}
            &{' '}
            <Text style={{ color: tokens.brand, fontWeight: '700' }}>
              Chính sách bảo mật
            </Text>{' '}
            của FinPulse.
          </CheckboxLabel>
        </Checkbox>

        {termsError ? (
          <Text
            style={[
              typeScale.caption,
              { color: marketColors.down, fontWeight: '600' },
            ]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            {termsError}
          </Text>
        ) : null}
      </VStack>

      <Button
        onPress={handleSubmit}
        isDisabled={isSubmitting}
        style={[styles.primaryBtn, { backgroundColor: tokens.brand }]}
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
          {isSubmitting ? 'Đang gửi mã OTP...' : 'Đăng ký & Nhận mã OTP'}
        </ButtonText>
      </Button>

      <Pressable
        onPress={() => onSwitchToLogin(phone)}
        style={styles.switchLink}
        accessibilityRole="button"
      >
        <Text
          style={[typeScale.bodySmall, { color: tokens.textSecondary }]}
          maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
        >
          Đã có tài khoản?{' '}
          <Text style={{ color: tokens.brand, fontWeight: '700' }}>
            Đăng nhập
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
    gap: spacing.md,
  },
  headerBlock: {
    gap: spacing.xs,
    marginBottom: spacing.xs,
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
  fieldGroup: {
    gap: spacing.xs,
  },
  nameBox: {
    minHeight: 52,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    justifyContent: 'center',
  },
  nameInput: {
    fontWeight: '600',
    paddingVertical: spacing.sm,
  },
  termsWrap: {
    gap: spacing.xs,
    paddingVertical: spacing.xs,
  },
  checkboxRow: {
    minHeight: touchTarget.minHeight,
    alignItems: 'center',
    gap: spacing.sm,
  },
  termsLabel: {
    flex: 1,
    lineHeight: 18,
  },
  primaryBtn: {
    minHeight: 48,
    borderRadius: radius.lg,
    marginTop: spacing.xs,
  },
  switchLink: {
    minHeight: touchTarget.minHeight,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
