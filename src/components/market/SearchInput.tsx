import { Search, X } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { Input, InputField, InputSlot } from '../ui/input';
import { radius, spacing, touchTarget, useSemanticTokens } from '../theme/tokens';
import { TEXT_FONT_MULTIPLIER, typeScale } from '../theme/typography';

export interface SearchInputProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Standardized 16pt ticker/company search bar built with Gluestack Input primitives.
 */
export function SearchInput({
  value,
  onChangeText,
  placeholder = 'Tìm mã CP hoặc tên doanh nghiệp...',
  style,
}: SearchInputProps) {
  const tokens = useSemanticTokens();

  return (
    <Input
      style={[
        styles.container,
        {
          backgroundColor: tokens.bgSurface,
          borderColor: tokens.borderSubtle,
        },
        style,
      ]}
    >
      <InputSlot style={styles.slot}>
        <Search size={18} color={tokens.textMuted} />
      </InputSlot>

      <InputField
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={tokens.textMuted}
        autoCapitalize="characters"
        autoCorrect={false}
        returnKeyType="search"
        style={[
          typeScale.input,
          { color: tokens.textPrimary, paddingVertical: 0 },
        ]}
        maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
      />

      {value.length > 0 ? (
        <InputSlot
          onPress={() => onChangeText('')}
          style={styles.clearSlot}
          accessibilityLabel="Xóa tìm kiếm"
        >
          <X size={18} color={tokens.textMuted} />
        </InputSlot>
      ) : null}
    </Input>
  );
}

const styles = StyleSheet.create({
  container: {
    minHeight: touchTarget.minHeight,
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
  },
  slot: {
    marginRight: spacing.xs,
  },
  clearSlot: {
    minWidth: 36,
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
