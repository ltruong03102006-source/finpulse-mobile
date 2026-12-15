import { CalendarCheck2 } from 'lucide-react-native';
import React, { useState } from 'react';
import { StyleSheet } from 'react-native';

import { Button, ButtonText } from '../ui/button';
import { Card } from '../ui/card';
import { HStack } from '../ui/hstack';
import { Input, InputField } from '../ui/input';
import { Pressable } from '../ui/pressable';
import { Switch } from '../ui/switch';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { radius, spacing, touchTarget, useSemanticTokens } from '../theme/tokens';
import {
  NUMERIC_FONT_MULTIPLIER,
  TEXT_FONT_MULTIPLIER,
  tabularNumsStyle,
  typeScale,
} from '../theme/typography';
import { formatVndAmount } from '../utils/format';

export type SIPFrequency = 'WEEKLY' | 'BIWEEKLY' | 'MONTHLY';

export interface SIPAutoInvestPayload {
  fundCode: string;
  amountVnd: number;
  frequency: SIPFrequency;
  executionDay: number;
  autoDebitEnabled: boolean;
}

export interface SIPAutoInvestFormProps {
  fundCode: string;
  fundName: string;
  minAmountVnd?: number;
  onSubmit: (payload: SIPAutoInvestPayload) => void;
}

const FREQUENCIES: Array<{ id: SIPFrequency; label: string }> = [
  { id: 'WEEKLY', label: 'Hàng tuần' },
  { id: 'BIWEEKLY', label: '2 tuần/lần' },
  { id: 'MONTHLY', label: 'Hàng tháng' },
];

const QUICK_AMOUNTS = [1_000_000, 2_000_000, 5_000_000, 10_000_000];

/**
 * Open-ended Fund Systematic Investment Plan (SIP) recurring auto-invest form.
 */
export function SIPAutoInvestForm({
  fundCode,
  fundName,
  minAmountVnd = 500_000,
  onSubmit,
}: SIPAutoInvestFormProps) {
  const tokens = useSemanticTokens();

  const [amountStr, setAmountStr] = useState('2000000');
  const [frequency, setFrequency] = useState<SIPFrequency>('MONTHLY');
  const [executionDay, setExecutionDay] = useState(5);
  const [autoDebitEnabled, setAutoDebitEnabled] = useState(true);

  const amountNum = Number(amountStr) || 0;
  const valid = amountNum >= minAmountVnd;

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
        <HStack className="items-center gap-2">
          <CalendarCheck2 size={18} color={tokens.brand} />
          <VStack className="flex-1">
            <Text
              style={[
                typeScale.subtitle,
                { color: tokens.textPrimary, fontWeight: '800' },
              ]}
              numberOfLines={1}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              {`Đầu tư định kỳ SIP · ${fundCode}`}
            </Text>
            <Text
              style={[typeScale.caption, { color: tokens.textSecondary }]}
              numberOfLines={1}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              {fundName}
            </Text>
          </VStack>
        </HStack>

        {/* Frequency */}
        <VStack className="gap-1.5">
          <Text style={[typeScale.caption, { color: tokens.textSecondary, fontWeight: '700' }]}>
            Chu kỳ đầu tư
          </Text>
          <HStack className="gap-1.5">
            {FREQUENCIES.map((f) => {
              const active = frequency === f.id;
              return (
                <Pressable
                  key={f.id}
                  onPress={() => setFrequency(f.id)}
                  style={[
                    styles.freqChip,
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
                    {f.label}
                  </Text>
                </Pressable>
              );
            })}
          </HStack>
        </VStack>

        {/* Periodic Amount */}
        <VStack className="gap-1.5">
          <HStack className="items-center justify-between">
            <Text style={[typeScale.caption, { color: tokens.textSecondary, fontWeight: '700' }]}>
              Số tiền mỗi kỳ (đ)
            </Text>
            <Text
              style={[
                typeScale.micro,
                tabularNumsStyle,
                { color: tokens.textMuted },
              ]}
              maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
            >
              {`Tối thiểu: ${formatVndAmount(minAmountVnd)}`}
            </Text>
          </HStack>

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
              value={amountStr}
              onChangeText={(t) => setAmountStr(t.replace(/[^0-9]/g, ''))}
              keyboardType="numeric"
              style={[
                typeScale.input,
                tabularNumsStyle,
                { color: tokens.textPrimary, fontWeight: '800' },
              ]}
              maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
            />
          </Input>

          <HStack className="flex-wrap gap-1.5">
            {QUICK_AMOUNTS.map((amt) => (
              <Pressable
                key={amt}
                onPress={() => setAmountStr(String(amt))}
                style={[
                  styles.amtChip,
                  {
                    backgroundColor: tokens.bgElevated,
                    borderColor: tokens.borderSubtle,
                  },
                ]}
              >
                <Text
                  style={[
                    typeScale.micro,
                    tabularNumsStyle,
                    { color: tokens.textPrimary, fontWeight: '700' },
                  ]}
                  maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
                >
                  {formatVndAmount(amt, { compact: true, withSymbol: false })}
                </Text>
              </Pressable>
            ))}
          </HStack>
        </VStack>

        {/* Execution Day */}
        <VStack className="gap-1.5">
          <Text style={[typeScale.caption, { color: tokens.textSecondary, fontWeight: '700' }]}>
            Ngày trích tiền định kỳ
          </Text>
          <HStack className="gap-1.5">
            {[1, 5, 10, 15, 25].map((day) => {
              const active = executionDay === day;
              return (
                <Pressable
                  key={day}
                  onPress={() => setExecutionDay(day)}
                  style={[
                    styles.dayChip,
                    {
                      backgroundColor: active ? tokens.brandSoft : tokens.bgElevated,
                      borderColor: active ? tokens.brand : tokens.borderSubtle,
                    },
                  ]}
                >
                  <Text
                    style={[
                      typeScale.caption,
                      tabularNumsStyle,
                      {
                        color: active ? tokens.brand : tokens.textSecondary,
                        fontWeight: '700',
                      },
                    ]}
                    maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
                  >
                    {`Ngày ${day}`}
                  </Text>
                </Pressable>
              );
            })}
          </HStack>
        </VStack>

        <HStack className="items-center justify-between py-1">
          <Text
            style={[
              typeScale.bodySmall,
              { color: tokens.textPrimary, fontWeight: '600', flex: 1 },
            ]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            Tự động trích tiền từ sức mua tiền mặt
          </Text>
          <Switch
            value={autoDebitEnabled}
            onValueChange={setAutoDebitEnabled}
          />
        </HStack>

        <Button
          disabled={!valid}
          onPress={() =>
            onSubmit({
              fundCode,
              amountVnd: amountNum,
              frequency,
              executionDay,
              autoDebitEnabled,
            })
          }
          style={{
            minHeight: touchTarget.minHeight,
            backgroundColor: tokens.brand,
            borderRadius: radius.md,
            opacity: valid ? 1 : 0.5,
          }}
        >
          <ButtonText
            style={[typeScale.bodySmall, { color: '#FFFFFF', fontWeight: '800' }]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            Đăng ký gói đầu tư SIP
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
  freqChip: {
    flex: 1,
    minHeight: touchTarget.minHeight - 6,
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
  amtChip: {
    minHeight: touchTarget.minHeight - 10,
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayChip: {
    flex: 1,
    minHeight: touchTarget.minHeight - 8,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
