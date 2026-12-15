import React, { useState } from 'react';
import { StyleSheet } from 'react-native';

import { Button, ButtonText } from '../ui/button';
import { Card } from '../ui/card';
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
import type { OrderSide } from '../types/uiModels';

export type ConditionalStrategyType =
  | 'STOP_LOSS'
  | 'TAKE_PROFIT'
  | 'TRAILING_STOP';

export interface ConditionalOrderPayload {
  symbol: string;
  side: OrderSide;
  strategy: ConditionalStrategyType;
  triggerPrice: number;
  trailingDelta: number;
  orderPrice: number;
  quantity: number;
  validFrom: string;
  validTo: string;
}

export interface ConditionalOrderFormProps {
  symbol: string;
  currentPrice?: number;
  onSubmit: (payload: ConditionalOrderPayload) => void;
}

const STRATEGIES: Array<{ id: ConditionalStrategyType; label: string }> = [
  { id: 'STOP_LOSS', label: 'Cắt lỗ (Stop-Loss)' },
  { id: 'TAKE_PROFIT', label: 'Chốt lời (Take-Profit)' },
  { id: 'TRAILING_STOP', label: 'Trượt (Trailing)' },
];

/**
 * Conditional order setup form supporting Stop-Loss, Take-Profit,
 * Trailing Stop, and validity date range.
 */
export function ConditionalOrderForm({
  symbol,
  currentPrice = 0,
  onSubmit,
}: ConditionalOrderFormProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();

  const [side, setSide] = useState<OrderSide>('SELL');
  const [strategy, setStrategy] = useState<ConditionalStrategyType>('STOP_LOSS');
  const [triggerPrice, setTriggerPrice] = useState(
    currentPrice > 0 ? String(currentPrice) : ''
  );
  const [trailingDelta, setTrailingDelta] = useState('500');
  const [orderPrice, setOrderPrice] = useState(
    currentPrice > 0 ? String(currentPrice) : ''
  );
  const [quantity, setQuantity] = useState('100');
  const [validFrom, setValidFrom] = useState('2026-12-15');
  const [validTo, setValidTo] = useState('2027-01-15');

  const triggerNum = Number(triggerPrice) || 0;
  const trailingNum = Number(trailingDelta) || 0;
  const orderNum = Number(orderPrice) || 0;
  const qtyNum = Number(quantity) || 0;

  const canSubmit =
    qtyNum > 0 &&
    qtyNum % 100 === 0 &&
    (strategy === 'TRAILING_STOP' ? trailingNum > 0 : triggerNum > 0) &&
    orderNum > 0 &&
    validFrom.trim().length > 0 &&
    validTo.trim().length > 0;

  return (
    <Card
      style={[
        styles.card,
        {
          backgroundColor: tokens.bgSurface,
          borderColor: tokens.borderSubtle,
        },
      ]}
    >
      <VStack className="gap-3">
        <HStack className="items-center justify-between">
          <Text
            style={[
              typeScale.subtitle,
              { color: tokens.textPrimary, fontWeight: '800' },
            ]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            {`Lệnh điều kiện · ${symbol}`}
          </Text>

          <HStack className="gap-1.5">
            {(['BUY', 'SELL'] as const).map((s) => {
              const active = side === s;
              const col =
                s === 'BUY' ? marketColors.buyPrimary : marketColors.sellPrimary;
              return (
                <Pressable
                  key={s}
                  onPress={() => setSide(s)}
                  style={[
                    styles.sidePill,
                    {
                      backgroundColor: active ? col : tokens.bgElevated,
                      borderColor: active ? col : tokens.borderSubtle,
                    },
                  ]}
                >
                  <Text
                    style={[
                      typeScale.caption,
                      { color: active ? '#FFFFFF' : tokens.textSecondary, fontWeight: '800' },
                    ]}
                    maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                  >
                    {s === 'BUY' ? 'MUA' : 'BÁN'}
                  </Text>
                </Pressable>
              );
            })}
          </HStack>
        </HStack>

        {/* Strategy Chips */}
        <HStack className="flex-wrap gap-1.5">
          {STRATEGIES.map((st) => {
            const active = strategy === st.id;
            return (
              <Pressable
                key={st.id}
                onPress={() => setStrategy(st.id)}
                style={[
                  styles.strategyChip,
                  {
                    backgroundColor: active ? tokens.brandSoft : tokens.bgElevated,
                    borderColor: active ? tokens.brand : tokens.borderSubtle,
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
                  {st.label}
                </Text>
              </Pressable>
            );
          })}
        </HStack>

        <HStack className="gap-2">
          <VStack className="flex-1 gap-1">
            <Text style={[typeScale.caption, { color: tokens.textSecondary }]}>
              {strategy === 'TRAILING_STOP' ? 'Biên độ trượt (đ)' : 'Giá kích hoạt (đ)'}
            </Text>
            <Input
              style={[
                styles.inputBox,
                { backgroundColor: tokens.bgElevated, borderColor: tokens.borderSubtle },
              ]}
            >
              <InputField
                value={strategy === 'TRAILING_STOP' ? trailingDelta : triggerPrice}
                onChangeText={
                  strategy === 'TRAILING_STOP' ? setTrailingDelta : setTriggerPrice
                }
                keyboardType="numeric"
                style={[typeScale.input, tabularNumsStyle, { color: tokens.textPrimary }]}
                maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
              />
            </Input>
          </VStack>

          <VStack className="flex-1 gap-1">
            <Text style={[typeScale.caption, { color: tokens.textSecondary }]}>
              Giá đặt lệnh (đ)
            </Text>
            <Input
              style={[
                styles.inputBox,
                { backgroundColor: tokens.bgElevated, borderColor: tokens.borderSubtle },
              ]}
            >
              <InputField
                value={orderPrice}
                onChangeText={setOrderPrice}
                keyboardType="numeric"
                style={[typeScale.input, tabularNumsStyle, { color: tokens.textPrimary }]}
                maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
              />
            </Input>
          </VStack>
        </HStack>

        <VStack className="gap-1">
          <Text style={[typeScale.caption, { color: tokens.textSecondary }]}>
            Khối lượng (bội số 100)
          </Text>
          <Input
            style={[
              styles.inputBox,
              { backgroundColor: tokens.bgElevated, borderColor: tokens.borderSubtle },
            ]}
          >
            <InputField
              value={quantity}
              onChangeText={setQuantity}
              keyboardType="numeric"
              style={[typeScale.input, tabularNumsStyle, { color: tokens.textPrimary }]}
              maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
            />
          </Input>
        </VStack>

        <HStack className="gap-2">
          <VStack className="flex-1 gap-1">
            <Text style={[typeScale.caption, { color: tokens.textSecondary }]}>
              Từ ngày
            </Text>
            <Input
              style={[
                styles.inputBox,
                { backgroundColor: tokens.bgElevated, borderColor: tokens.borderSubtle },
              ]}
            >
              <InputField
                value={validFrom}
                onChangeText={setValidFrom}
                placeholder="YYYY-MM-DD"
                style={[typeScale.input, tabularNumsStyle, { color: tokens.textPrimary }]}
                maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
              />
            </Input>
          </VStack>

          <VStack className="flex-1 gap-1">
            <Text style={[typeScale.caption, { color: tokens.textSecondary }]}>
              Đến ngày
            </Text>
            <Input
              style={[
                styles.inputBox,
                { backgroundColor: tokens.bgElevated, borderColor: tokens.borderSubtle },
              ]}
            >
              <InputField
                value={validTo}
                onChangeText={setValidTo}
                placeholder="YYYY-MM-DD"
                style={[typeScale.input, tabularNumsStyle, { color: tokens.textPrimary }]}
                maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
              />
            </Input>
          </VStack>
        </HStack>

        <Button
          disabled={!canSubmit}
          onPress={() =>
            onSubmit({
              symbol,
              side,
              strategy,
              triggerPrice: triggerNum,
              trailingDelta: trailingNum,
              orderPrice: orderNum,
              quantity: qtyNum,
              validFrom,
              validTo,
            })
          }
          style={{
            minHeight: touchTarget.minHeight,
            backgroundColor: tokens.brand,
            borderRadius: radius.md,
            opacity: canSubmit ? 1 : 0.5,
          }}
        >
          <ButtonText
            style={[typeScale.bodySmall, { color: '#FFFFFF', fontWeight: '800' }]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            Kích hoạt lệnh điều kiện
          </ButtonText>
        </Button>
      </VStack>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.xl,
    borderWidth: 1,
    padding: spacing.lg,
  },
  sidePill: {
    minHeight: touchTarget.minHeight - 8,
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  strategyChip: {
    minHeight: touchTarget.minHeight - 6,
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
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
