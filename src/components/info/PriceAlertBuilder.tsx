import { BellRing } from 'lucide-react-native';
import React, { useState } from 'react';
import { StyleSheet } from 'react-native';

import {
  Actionsheet,
  ActionsheetBackdrop,
  ActionsheetContent,
  ActionsheetDragIndicator,
  ActionsheetDragIndicatorWrapper,
} from '../ui/actionsheet';
import { Button, ButtonText } from '../ui/button';
import { Heading } from '../ui/heading';
import { HStack } from '../ui/hstack';
import { Input, InputField } from '../ui/input';
import { Pressable } from '../ui/pressable';
import { Switch } from '../ui/switch';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { radius, spacing, touchTarget, useSemanticTokens } from '../theme/tokens';
import {
  TEXT_FONT_MULTIPLIER,
  tabularNumsStyle,
  typeScale,
} from '../theme/typography';
import type {
  PriceAlertCondition,
  PriceAlertConfig,
} from '../types/uiModels';
import { extractShortTicker } from '../utils/format';

export interface PriceAlertBuilderProps {
  visible: boolean;
  symbol: string;
  initialConfig?: PriceAlertConfig;
  onClose: () => void;
  onSave: (config: PriceAlertConfig) => void;
}

const CONDITIONS: Array<{ id: PriceAlertCondition; label: string }> = [
  { id: 'PRICE_ABOVE', label: 'Giá vượt ngưỡng' },
  { id: 'PRICE_BELOW', label: 'Giá thủng ngưỡng' },
  { id: 'PCT_CHANGE', label: 'Biến động %' },
  { id: 'VOL_SPIKE', label: 'Đột biến KL' },
];

/**
 * Price & volume alert builder Actionsheet with condition chips, threshold Input, and push Switch.
 */
export function PriceAlertBuilder({
  visible,
  symbol,
  initialConfig,
  onClose,
  onSave,
}: PriceAlertBuilderProps) {
  const tokens = useSemanticTokens();

  const [condition, setCondition] = useState<PriceAlertCondition>(
    initialConfig?.condition ?? 'PRICE_ABOVE'
  );
  const [threshold, setThreshold] = useState(
    initialConfig?.threshold ?? ''
  );
  const [pushEnabled, setPushEnabled] = useState(
    initialConfig?.pushEnabled ?? true
  );

  const handleSave = () => {
    if (!threshold.trim()) {
      return;
    }
    onSave({
      id: initialConfig?.id,
      symbol,
      condition,
      threshold: threshold.trim(),
      pushEnabled,
    });
    onClose();
  };

  return (
    <Actionsheet isOpen={visible} onClose={onClose}>
      <ActionsheetBackdrop />
      <ActionsheetContent
        style={{
          backgroundColor: tokens.bgSurface,
          borderTopColor: tokens.borderSubtle,
          borderTopWidth: 1,
          paddingBottom: spacing.xxl,
        }}
      >
        <ActionsheetDragIndicatorWrapper>
          <ActionsheetDragIndicator />
        </ActionsheetDragIndicatorWrapper>

        <VStack className="w-full gap-4 px-2 pt-2">
          <HStack className="items-center gap-2">
            <BellRing size={19} color={tokens.brand} />
            <Heading
              style={[
                typeScale.title,
                { color: tokens.textPrimary, fontWeight: '800' },
              ]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              {`Tạo cảnh báo giá ${extractShortTicker(symbol)}`}
            </Heading>
          </HStack>

          <VStack className="gap-2">
            <Text
              style={[
                typeScale.caption,
                { color: tokens.textMuted, fontWeight: '700' },
              ]}
            >
              ĐIỀU KIỆN KÍCH HOẠT
            </Text>
            <HStack className="gap-2 flex-wrap">
              {CONDITIONS.map((item) => {
                const active = condition === item.id;
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => setCondition(item.id)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active
                          ? tokens.brandSoft
                          : tokens.bgElevated,
                        borderColor: active
                          ? tokens.brand
                          : tokens.borderSubtle,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        typeScale.caption,
                        {
                          color: active ? tokens.brand : tokens.textSecondary,
                          fontWeight: '700',
                        },
                      ]}
                      maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </HStack>
          </VStack>

          <VStack className="gap-1.5">
            <Text
              style={[
                typeScale.caption,
                { color: tokens.textMuted, fontWeight: '700' },
              ]}
            >
              {condition === 'PCT_CHANGE'
                ? 'NGƯỠNG BIẾN ĐỘNG (%)'
                : condition === 'VOL_SPIKE'
                  ? 'HỆ SỐ ĐỘT BIẾN (VD: 1.5x)'
                  : 'MỨC GIÁ MỤC TIÊU (VND)'}
            </Text>
            <Input
              style={[
                styles.inputBox,
                {
                  backgroundColor: tokens.bgElevated,
                  borderColor: tokens.borderSubtle,
                },
              ]}
            >
              <InputField
                value={threshold}
                onChangeText={setThreshold}
                keyboardType="decimal-pad"
                placeholder="Nhập giá trị ngưỡng..."
                placeholderTextColor={tokens.textMuted}
                style={[
                  typeScale.input,
                  tabularNumsStyle,
                  { color: tokens.textPrimary, fontWeight: '700' },
                ]}
              />
            </Input>
          </VStack>

          <HStack className="items-center justify-between">
            <Text
              style={[
                typeScale.bodySmall,
                { color: tokens.textPrimary, fontWeight: '600' },
              ]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              Gửi thông báo đẩy tức thì
            </Text>
            <Switch value={pushEnabled} onValueChange={setPushEnabled} />
          </HStack>

          <Button
            disabled={!threshold.trim()}
            onPress={handleSave}
            style={{
              minHeight: touchTarget.minHeight,
              backgroundColor: tokens.brand,
              borderRadius: radius.md,
              opacity: threshold.trim() ? 1 : 0.5,
            }}
          >
            <ButtonText
              style={[typeScale.bodySmall, { color: '#FFFFFF', fontWeight: '700' }]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              Lưu cảnh báo
            </ButtonText>
          </Button>
        </VStack>
      </ActionsheetContent>
    </Actionsheet>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: touchTarget.minHeight,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputBox: {
    minHeight: touchTarget.minHeight,
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
  },
});
