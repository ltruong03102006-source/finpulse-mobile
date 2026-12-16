import { X } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { HStack } from '../ui/hstack';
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
import { formatVnPhoneDisplay, normalizeVnPhone } from './vnPhoneUtils';

export interface PhoneInputFieldProps {
  label?: string | null;
  value: string;
  onChangePhone: (normalizedPhone: string) => void;
  errorMessage?: string | null;
  placeholder?: string;
  editable?: boolean;
  autoFocus?: boolean;
  surfaceVariant?: 'themed' | 'white';
  onSubmitEditing?: () => void;
}

/**
 * Portable Vietnamese phone input with +84 prefix badge, tabular-nums display formatting,
 * quick clear button, and inline validation feedback.
 */
export function PhoneInputField({
  label = 'Số điện thoại',
  value,
  onChangePhone,
  errorMessage = null,
  placeholder = '0912 345 678',
  editable = true,
  autoFocus = false,
  surfaceVariant = 'themed',
  onSubmitEditing,
}: PhoneInputFieldProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();
  const [focused, setFocused] = useState(false);

  const normalized = normalizeVnPhone(value);
  const displayValue = formatVnPhoneDisplay(normalized);
  const hasError = Boolean(errorMessage);
  const isWhiteSurface = surfaceVariant === 'white';

  const borderColor = hasError
    ? isWhiteSurface
      ? '#FCA5A5'
      : marketColors.down
    : focused
      ? tokens.brand
      : isWhiteSurface
        ? 'rgba(255, 255, 255, 0.9)'
        : tokens.borderStrong;

  const handleChangeText = (raw: string) => {
    const nextNormalized = normalizeVnPhone(raw);
    onChangePhone(nextNormalized);
  };

  return (
    <VStack style={styles.container}>
      {label ? (
        <Text
          style={[
            typeScale.caption,
            {
              color: isWhiteSurface ? 'rgba(255, 255, 255, 0.88)' : tokens.textSecondary,
              fontWeight: '600',
            },
          ]}
          maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
        >
          {label}
        </Text>
      ) : null}

      <HStack
        style={[
          styles.inputBox,
          {
            backgroundColor: isWhiteSurface ? '#FFFFFF' : tokens.bgElevated,
            borderColor,
            borderWidth: focused || hasError ? 1.5 : 1,
          },
        ]}
      >
        <View
          style={[
            styles.countryBadge,
            {
              backgroundColor: isWhiteSurface ? '#F1F5F9' : tokens.bgSurface,
              borderColor: isWhiteSurface ? '#E2E8F0' : tokens.borderSubtle,
            },
          ]}
        >
          <Text
            style={[
              typeScale.caption,
              tabularNumsStyle,
              {
                color: isWhiteSurface ? '#0F172A' : tokens.textPrimary,
                fontWeight: '700',
              },
            ]}
            maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
          >
            🇻🇳 +84
          </Text>
        </View>

        <TextInput
          value={displayValue}
          onChangeText={handleChangeText}
          placeholder={placeholder}
          placeholderTextColor={isWhiteSurface ? '#94A3B8' : tokens.textMuted}
          keyboardType="phone-pad"
          textContentType="telephoneNumber"
          autoComplete="tel"
          editable={editable}
          autoFocus={autoFocus}
          maxLength={14}
          returnKeyType="done"
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onSubmitEditing={onSubmitEditing}
          maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
          style={[
            styles.textInput,
            typeScale.input,
            tabularNumsStyle,
            { color: isWhiteSurface ? '#0F172A' : tokens.textPrimary },
          ]}
          accessibilityLabel={label ?? 'Số điện thoại'}
        />

        {normalized.length > 0 && editable ? (
          <Pressable
            onPress={() => onChangePhone('')}
            hitSlop={8}
            style={[
              styles.clearBtn,
              { backgroundColor: isWhiteSurface ? '#E2E8F0' : tokens.bgSurface },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Xóa số điện thoại"
          >
            <X size={14} color={isWhiteSurface ? '#334155' : tokens.textSecondary} />
          </Pressable>
        ) : null}
      </HStack>

      {errorMessage ? (
        <Text
          style={[
            typeScale.caption,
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
    gap: spacing.xs,
  },
  inputBox: {
    minHeight: 52,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.sm,
    alignItems: 'center',
    gap: spacing.sm,
  },
  countryBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radius.md,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  textInput: {
    flex: 1,
    fontWeight: '600',
    paddingVertical: spacing.sm,
  },
  clearBtn: {
    width: touchTarget.minWidth - 14,
    height: touchTarget.minHeight - 14,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
