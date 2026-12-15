import { Building2, CheckCircle2 } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { StyleSheet } from 'react-native';

import { Button, ButtonText } from '../ui/button';
import { Card } from '../ui/card';
import { Divider } from '../ui/divider';
import { HStack } from '../ui/hstack';
import { Input, InputField } from '../ui/input';
import { Pressable } from '../ui/pressable';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { StateEmptyError } from '../shell/StateEmptyError';
import { useMarketColors } from '../theme/marketColors';
import { radius, spacing, touchTarget, useSemanticTokens } from '../theme/tokens';
import {
  NUMERIC_FONT_MULTIPLIER,
  TEXT_FONT_MULTIPLIER,
  tabularNumsStyle,
  typeScale,
} from '../theme/typography';
import type { BankAccountItem, WithdrawCashPayload } from '../types/uiModels';
import { formatVndAmount } from '../utils/format';

export interface WithdrawCashPanelProps {
  withdrawableCashVnd: number;
  bankAccounts: BankAccountItem[];
  subAccountLabel?: string;
  minWithdrawVnd?: number;
  transferFeeVnd?: number;
  onSubmitWithdraw: (payload: WithdrawCashPayload) => void;
}

const PCT_PRESETS = [25, 50, 75, 100] as const;

/**
 * Bank withdrawal panel with linked bank selection, quick balance sizing,
 * fee breakdown, and withdrawable cash cap enforcement.
 */
export function WithdrawCashPanel({
  withdrawableCashVnd,
  bankAccounts,
  subAccountLabel,
  minWithdrawVnd = 50_000,
  transferFeeVnd = 0,
  onSubmitWithdraw,
}: WithdrawCashPanelProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();

  const defaultBank =
    bankAccounts.find((b) => b.isDefault) ?? bankAccounts[0] ?? null;

  const [selectedBankId, setSelectedBankId] = useState<string>(
    defaultBank?.id ?? ''
  );
  const [amountInput, setAmountInput] = useState<string>(() =>
    withdrawableCashVnd >= minWithdrawVnd
      ? String(Math.floor(withdrawableCashVnd * 0.5))
      : ''
  );
  const [noteInput, setNoteInput] = useState<string>('');

  const parsedAmount = useMemo(() => {
    const clean = Number(amountInput.replace(/[^0-9]/g, ''));
    return Number.isFinite(clean) ? clean : 0;
  }, [amountInput]);

  const appliedFee = parsedAmount > 0 ? Math.max(0, transferFeeVnd) : 0;
  const netReceived = Math.max(0, parsedAmount - appliedFee);

  const validationError = useMemo(() => {
    if (bankAccounts.length === 0 || !selectedBankId) {
      return 'Vui lòng liên kết ngân hàng trước khi rút tiền.';
    }
    if (parsedAmount <= 0) {
      return 'Nhập số tiền cần rút.';
    }
    if (parsedAmount < minWithdrawVnd) {
      return `Số tiền rút tối thiểu là ${formatVndAmount(minWithdrawVnd)}.`;
    }
    if (parsedAmount > withdrawableCashVnd) {
      return 'Vượt quá số dư tiền mặt có thể rút.';
    }
    return null;
  }, [
    bankAccounts.length,
    selectedBankId,
    parsedAmount,
    minWithdrawVnd,
    withdrawableCashVnd,
  ]);

  if (bankAccounts.length === 0) {
    return (
      <StateEmptyError
        mode="empty"
        title="Chưa có ngân hàng liên kết"
        description="Thêm tài khoản ngân hàng chính chủ để thực hiện rút tiền từ tiểu khoản chứng khoán."
      />
    );
  }

  const applyPreset = (pct: number) => {
    const val = Math.floor((withdrawableCashVnd * pct) / 100);
    setAmountInput(String(val));
  };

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
        <HStack className="items-center justify-between gap-2">
          <VStack className="gap-0.5 flex-1">
            <Text
              style={[
                typeScale.subtitle,
                { color: tokens.textPrimary, fontWeight: '800' },
              ]}
              numberOfLines={1}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              Rút tiền về ngân hàng
            </Text>
            {subAccountLabel ? (
              <Text
                style={[typeScale.micro, { color: tokens.textMuted }]}
                numberOfLines={1}
                maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
              >
                {`Từ tiểu khoản: ${subAccountLabel}`}
              </Text>
            ) : null}
          </VStack>

          <VStack className="items-end">
            <Text
              style={[typeScale.micro, { color: tokens.textMuted }]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              Sức rút tối đa
            </Text>
            <Text
              style={[
                typeScale.bodySmall,
                tabularNumsStyle,
                { color: marketColors.up, fontWeight: '800' },
              ]}
              numberOfLines={1}
              maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
            >
              {formatVndAmount(withdrawableCashVnd)}
            </Text>
          </VStack>
        </HStack>

        {/* Linked bank selector */}
        <VStack className="gap-1.5">
          <Text
            style={[
              typeScale.caption,
              { color: tokens.textSecondary, fontWeight: '600' },
            ]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            Tài khoản thụ hưởng
          </Text>
          {bankAccounts.map((bank) => {
            const active = bank.id === selectedBankId;
            return (
              <Pressable
                key={bank.id}
                onPress={() => setSelectedBankId(bank.id)}
                style={[
                  styles.bankRow,
                  {
                    backgroundColor: active
                      ? tokens.brandSoft
                      : tokens.bgElevated,
                    borderColor: active ? tokens.brand : tokens.borderSubtle,
                  },
                ]}
              >
                <Building2
                  size={16}
                  color={active ? tokens.brand : tokens.textMuted}
                />
                <VStack className="flex-1 gap-0.5">
                  <Text
                    style={[
                      typeScale.bodySmall,
                      { color: tokens.textPrimary, fontWeight: '700' },
                    ]}
                    numberOfLines={1}
                    maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                  >
                    {`${bank.shortCode} · ${bank.accountNumberMasked}`}
                  </Text>
                  <Text
                    style={[typeScale.micro, { color: tokens.textMuted }]}
                    numberOfLines={1}
                    maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                  >
                    {bank.accountHolder}
                  </Text>
                </VStack>
                {active ? (
                  <CheckCircle2 size={18} color={tokens.brand} />
                ) : null}
              </Pressable>
            );
          })}
        </VStack>

        {/* Amount input */}
        <VStack className="gap-1.5">
          <Text
            style={[
              typeScale.caption,
              { color: tokens.textSecondary, fontWeight: '600' },
            ]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            Số tiền rút (VND)
          </Text>
          <Input
            style={{
              minHeight: touchTarget.minHeight + 2,
              backgroundColor: tokens.bgElevated,
              borderColor: validationError
                ? marketColors.down
                : tokens.borderSubtle,
              borderRadius: radius.md,
            }}
          >
            <InputField
              value={amountInput}
              onChangeText={(txt) =>
                setAmountInput(txt.replace(/[^0-9]/g, ''))
              }
              keyboardType="numeric"
              placeholder="Nhập số tiền..."
              placeholderTextColor={tokens.textMuted}
              style={{
                fontSize: 16,
                fontWeight: '700',
                color: tokens.textPrimary,
                fontVariant: ['tabular-nums'],
              }}
            />
          </Input>

          <HStack className="gap-2">
            {PCT_PRESETS.map((pct) => (
              <Pressable
                key={pct}
                onPress={() => applyPreset(pct)}
                style={[
                  styles.pctBtn,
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
                  {pct === 100 ? 'Tối đa' : `${pct}%`}
                </Text>
              </Pressable>
            ))}
          </HStack>
        </VStack>

        <Input
          style={{
            minHeight: touchTarget.minHeight,
            backgroundColor: tokens.bgElevated,
            borderColor: tokens.borderSubtle,
            borderRadius: radius.md,
          }}
        >
          <InputField
            value={noteInput}
            onChangeText={setNoteInput}
            placeholder="Ghi chú chuyển khoản (tùy chọn)"
            placeholderTextColor={tokens.textMuted}
            style={{
              fontSize: 16,
              color: tokens.textPrimary,
            }}
          />
        </Input>

        <Divider style={{ backgroundColor: tokens.borderSubtle }} />

        <VStack className="gap-1.5">
          <HStack className="items-center justify-between">
            <Text
              style={[typeScale.caption, { color: tokens.textMuted }]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              Phí chuyển nhanh 24/7
            </Text>
            <Text
              style={[
                typeScale.caption,
                tabularNumsStyle,
                { color: tokens.textPrimary, fontWeight: '700' },
              ]}
              maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
            >
              {appliedFee === 0 ? 'Miễn phí' : formatVndAmount(appliedFee)}
            </Text>
          </HStack>

          <HStack className="items-center justify-between">
            <Text
              style={[
                typeScale.bodySmall,
                { color: tokens.textPrimary, fontWeight: '700' },
              ]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              Thực nhận về ngân hàng
            </Text>
            <Text
              style={[
                typeScale.subtitle,
                tabularNumsStyle,
                { color: tokens.brand, fontWeight: '800' },
              ]}
              maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
            >
              {formatVndAmount(netReceived)}
            </Text>
          </HStack>
        </VStack>

        {validationError ? (
          <Text
            style={[
              typeScale.micro,
              { color: marketColors.down, fontWeight: '600' },
            ]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            {validationError}
          </Text>
        ) : null}

        <Button
          isDisabled={Boolean(validationError)}
          onPress={() => {
            if (validationError) return;
            onSubmitWithdraw({
              bankAccountId: selectedBankId,
              amountVnd: parsedAmount,
              transferFeeVnd: appliedFee,
              netReceivedVnd: netReceived,
              note: noteInput.trim() || undefined,
            });
          }}
          style={{
            minHeight: touchTarget.minHeight + 4,
            backgroundColor: validationError
              ? tokens.bgElevated
              : tokens.brand,
            borderRadius: radius.md,
          }}
        >
          <ButtonText
            style={[
              typeScale.bodySmall,
              {
                color: validationError ? tokens.textMuted : '#FFFFFF',
                fontWeight: '800',
              },
            ]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            Xác nhận rút tiền
          </ButtonText>
        </Button>
      </VStack>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.md + 2,
  },
  bankRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    minHeight: touchTarget.minHeight,
  },
  pctBtn: {
    flex: 1,
    minHeight: touchTarget.minHeight - 6,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
