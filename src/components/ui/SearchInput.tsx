import { Search, X } from 'lucide-react-native';
import React from 'react';
import {
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { radius, spacing, typography } from '@/theme/tokens';
import { usePalette } from '@/theme/usePalette';

export interface SearchInputProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Clean ticker/company search input using vector icons and Design Tokens.
 */
export function SearchInput({
  value,
  onChangeText,
  placeholder = 'Tìm mã CP hoặc tên doanh nghiệp...',
  style,
}: SearchInputProps) {
  const { palette } = usePalette();

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: palette.bg.surface,
          borderColor: palette.border.subtle,
        },
        style,
      ]}
    >
      <Search size={16} color={palette.text.muted} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={palette.text.muted}
        autoCapitalize="characters"
        autoCorrect={false}
        returnKeyType="search"
        style={[styles.input, { color: palette.text.primary }]}
      />
      {value.length > 0 && (
        <Pressable
          onPress={() => onChangeText('')}
          hitSlop={8}
          accessibilityLabel="Xóa tìm kiếm"
        >
          <X size={16} color={palette.text.muted} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    height: 42,
  },
  input: {
    flex: 1,
    fontSize: typography.sizes.md,
    paddingVertical: 0,
  },
});
