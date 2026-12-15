import { Minus, Plus } from 'lucide-react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import { Box } from '../ui/box';
import { HStack } from '../ui/hstack';
import { Input, InputField } from '../ui/input';
import { Pressable } from '../ui/pressable';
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
import type { ExchangeCode } from '../types/uiModels';
import { formatStockPrice } from '../utils/format';
import { getTickSize, stepPriceByTick } from '../utils/vnMarketRules';

export interface PriceStepInputProps {
  value: number;
  onChange: (nextPrice: number) => void;
  exchange: ExchangeCode;
  floorPrice?: number | null;
  ceilPrice?: number | null;
  disabled?: boolean;
  label?: string;
}

/**
 * Exchange-aware stock price input with `-` / `+` steppers aligned to
 * HOSE/HNX/UPCOM tick sizes and bounded by floor/ceiling limits.
 */
export function PriceStepInput({
  value,
  onChange,
  exchange,
  floorPrice,
  ceilPrice,
  disabled = false,
  label = 'Giá đặt (đ)',
}: PriceStepInputProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();

  const tick = getTickSize(value, exchange);

  const handleStep = (dir: -1 | 1) => {
    if (disabled) return;
    const next = stepPriceByTick(value, exchange, dir, {
      floorPrice,
      ceilPrice,
    });
    onChange(next);
  };

  const handleTextChange = (raw: string) => {
    const digits = raw.replace(/[^0-9]/g, '');
    const parsed = digits ? Number(digits) : 0;
    onChange(parsed);
  };

  const outOfRange =
    value > 0 &&
    ((floorPrice && floorPrice > 0 && value < floorPrice) ||
      (ceilPrice && ceilPrice > 0 && value > ceilPrice));

  return (
    <VStack className="gap-1">
      <HStack className="items-center justify-between">
        <Text
          style={[
            typeScale.caption,
            { color: tokens.textSecondary, fontWeight: '700' },
          ]}
          maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
        >
          {label}
        </Text>
        <Text
          style={[
            typeScale.micro,
            tabularNumsStyle,
            { color: tokens.textMuted, fontWeight: '600' },
          ]}
          maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
        >
          {`Bước giá: ${formatStockPrice(tick)}đ`}
        </Text>
      </HStack>

      <HStack
        style={[
          styles.container,
          {
            backgroundColor: disabled ? tokens.bgElevated : tokens.bgSurface,
            borderColor: outOfRange ? marketColors.down : tokens.borderSubtle,
            opacity: disabled ? 0.6 : 1,
          },
        ]}
      >
        <Pressable
          disabled={disabled}
          onPress={() => handleStep(-1)}
          style={[
            styles.stepBtn,
            { borderRightColor: tokens.borderSubtle },
          ]}
          accessibilityLabel="Giảm 1 bước giá"
        >
          <Minus size={18} color={tokens.textPrimary} />
        </Pressable>

        <Box className="flex-1">
          <Input style={styles.inputRoot} isDisabled={disabled}>
            <InputField
              value={value > 0 ? String(value) : ''}
              onChangeText={handleTextChange}
              keyboardType="numeric"
              placeholder="0"
              placeholderTextColor={tokens.textMuted}
              editable={!disabled}
              style={[
                typeScale.input,
                tabularNumsStyle,
                {
                  color: tokens.textPrimary,
                  fontWeight: '800',
                  textAlign: 'center',
                },
              ]}
              maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
            />
          </Input>
        </Box>

        <Pressable
          disabled={disabled}
          onPress={() => handleStep(1)}
          style={[
            styles.stepBtn,
            { borderLeftColor: tokens.borderSubtle },
          ]}
          accessibilityLabel="Tăng 1 bước giá"
        >
          <Plus size={18} color={tokens.textPrimary} />
        </Pressable>
      </HStack>

      {outOfRange ? (
        <Text
          style={[typeScale.micro, { color: marketColors.down, fontWeight: '600' }]}
          maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
        >
          {`Giá ngoài biên độ Sàn (${formatStockPrice(floorPrice)}) – Trần (${formatStockPrice(ceilPrice)})`}
        </Text>
      ) : null}
    </VStack>
  );
}

const styles = StyleSheet.create({
  container: {
    minHeight: touchTarget.minHeight + 2,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    overflow: 'hidden',
  },
  stepBtn: {
    width: touchTarget.minWidth,
    minHeight: touchTarget.minHeight + 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderRightWidth: StyleSheet.hairlineWidth,
  },
  inputRoot: {
    borderWidth: 0,
    backgroundColor: 'transparent',
  },
});
