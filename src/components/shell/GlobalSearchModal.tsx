import { Clock, Search, Trash2, X, Zap } from 'lucide-react-native';
import React from 'react';
import { ScrollView, StyleSheet } from 'react-native';

import { HStack } from '../ui/hstack';
import { Input, InputField, InputSlot } from '../ui/input';
import {
  Modal,
  ModalBackdrop,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalHeader,
} from '../ui/modal';
import { Pressable } from '../ui/pressable';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { ExchangeTag } from '../atoms/SignalTag';
import { radius, spacing, touchTarget, useSemanticTokens } from '../theme/tokens';
import { TEXT_FONT_MULTIPLIER, typeScale } from '../theme/typography';
import type { GlobalSearchResultItem } from '../types/uiModels';

export interface GlobalSearchModalProps {
  visible: boolean;
  query: string;
  onChangeQuery: (q: string) => void;
  results: GlobalSearchResultItem[];
  recentItems: GlobalSearchResultItem[];
  onSelectItem: (item: GlobalSearchResultItem) => void;
  onClearRecent?: () => void;
  onClose: () => void;
}

/**
 * Unified search modal covering stock symbols, quick shortcuts, and recent search history.
 */
export function GlobalSearchModal({
  visible,
  query,
  onChangeQuery,
  results,
  recentItems,
  onSelectItem,
  onClearRecent,
  onClose,
}: GlobalSearchModalProps) {
  const tokens = useSemanticTokens();

  const renderRow = (item: GlobalSearchResultItem, isRecent = false) => (
    <Pressable
      key={`${isRecent ? 'recent' : 'res'}-${item.id}`}
      onPress={() => onSelectItem(item)}
      style={({ pressed }) => [
        styles.row,
        {
          backgroundColor: pressed ? tokens.bgElevated : 'transparent',
          borderBottomColor: tokens.borderSubtle,
        },
      ]}
    >
      <HStack className="items-center gap-3 flex-1">
        {isRecent ? (
          <Clock size={16} color={tokens.textMuted} />
        ) : item.type === 'FEATURE' ? (
          <Zap size={16} color={tokens.brand} />
        ) : (
          <Search size={16} color={tokens.textMuted} />
        )}
        <VStack className="flex-1 gap-0.5">
          <HStack className="items-center gap-2">
            <Text
              style={[
                typeScale.bodySmall,
                { color: tokens.textPrimary, fontWeight: '700' },
              ]}
              numberOfLines={1}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              {item.title}
            </Text>
            {item.exchange ? <ExchangeTag exchange={item.exchange} /> : null}
          </HStack>
          {item.subtitle ? (
            <Text
              style={[typeScale.caption, { color: tokens.textSecondary }]}
              numberOfLines={1}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              {item.subtitle}
            </Text>
          ) : null}
        </VStack>
      </HStack>
    </Pressable>
  );

  return (
    <Modal isOpen={visible} onClose={onClose} size="lg">
      <ModalBackdrop />
      <ModalContent
        style={{
          backgroundColor: tokens.bgSurface,
          borderColor: tokens.borderSubtle,
          borderWidth: 1,
          borderRadius: radius.xl,
          maxHeight: '85%',
        }}
      >
        <ModalHeader>
          <Text
            style={[
              typeScale.title,
              { color: tokens.textPrimary, fontWeight: '800' },
            ]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            Tìm kiếm nhanh
          </Text>
          <ModalCloseButton hitSlop={10}>
            <X size={20} color={tokens.textSecondary} />
          </ModalCloseButton>
        </ModalHeader>

        <ModalBody>
          <VStack className="gap-3">
            <Input
              style={[
                styles.inputBox,
                {
                  backgroundColor: tokens.bgElevated,
                  borderColor: tokens.borderSubtle,
                },
              ]}
            >
              <InputSlot style={{ marginRight: 6 }}>
                <Search size={18} color={tokens.textMuted} />
              </InputSlot>
              <InputField
                value={query}
                onChangeText={onChangeQuery}
                placeholder="Nhập mã cổ phiếu hoặc tính năng..."
                placeholderTextColor={tokens.textMuted}
                autoCapitalize="characters"
                style={[typeScale.input, { color: tokens.textPrimary }]}
                maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
              />
              {query.length > 0 ? (
                <InputSlot
                  onPress={() => onChangeQuery('')}
                  style={{ minWidth: 36, minHeight: 36, alignItems: 'center', justifyContent: 'center' }}
                >
                  <X size={18} color={tokens.textMuted} />
                </InputSlot>
              ) : null}
            </Input>

            <ScrollView style={{ maxHeight: 340 }}>
              {query.trim().length === 0 ? (
                <VStack className="gap-1">
                  {recentItems.length > 0 ? (
                    <HStack className="items-center justify-between py-1">
                      <Text
                        style={[
                          typeScale.caption,
                          { color: tokens.textMuted, fontWeight: '700' },
                        ]}
                        maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                      >
                        TÌM KIẾM GẦN ĐÂY
                      </Text>
                      {onClearRecent ? (
                        <Pressable
                          onPress={onClearRecent}
                          style={{
                            minHeight: 36,
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 4,
                          }}
                        >
                          <Trash2 size={13} color={tokens.textMuted} />
                          <Text
                            style={[typeScale.caption, { color: tokens.textMuted }]}
                            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                          >
                            Xóa lịch sử
                          </Text>
                        </Pressable>
                      ) : null}
                    </HStack>
                  ) : null}
                  {recentItems.map((item) => renderRow(item, true))}
                </VStack>
              ) : results.length === 0 ? (
                <Text
                  style={[
                    typeScale.bodySmall,
                    { color: tokens.textSecondary, textAlign: 'center', paddingVertical: 24 },
                  ]}
                  maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                >
                  Không tìm thấy kết quả phù hợp.
                </Text>
              ) : (
                results.map((item) => renderRow(item, false))
              )}
            </ScrollView>
          </VStack>
        </ModalBody>
      </ModalContent>
    </Modal>
  );
}

const styles = StyleSheet.create({
  inputBox: {
    minHeight: touchTarget.minHeight,
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
  },
  row: {
    minHeight: 52,
    justifyContent: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
