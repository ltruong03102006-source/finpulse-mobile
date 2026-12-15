import { Building2, Circle, Plus, Trash2 } from 'lucide-react-native';
import React, { useState } from 'react';
import { StyleSheet } from 'react-native';

import {
  Actionsheet,
  ActionsheetBackdrop,
  ActionsheetContent,
  ActionsheetDragIndicator,
  ActionsheetDragIndicatorWrapper,
} from '../ui/actionsheet';
import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogBody,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
} from '../ui/alert-dialog';
import { Badge, BadgeText } from '../ui/badge';
import { Button, ButtonText } from '../ui/button';
import { Card } from '../ui/card';
import { Heading } from '../ui/heading';
import { HStack } from '../ui/hstack';
import { Input, InputField } from '../ui/input';
import { Pressable } from '../ui/pressable';
import {
  Radio,
  RadioGroup,
  RadioIcon,
  RadioIndicator,
  RadioLabel,
} from '../ui/radio';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { useMarketColors } from '../theme/marketColors';
import { radius, spacing, touchTarget, useSemanticTokens } from '../theme/tokens';
import { TEXT_FONT_MULTIPLIER, typeScale } from '../theme/typography';
import type { BankAccountItem } from '../types/uiModels';

export interface LinkedBankManagerProps {
  accounts: BankAccountItem[];
  onSetDefault: (accountId: string) => void;
  onAddAccount: (payload: {
    bankName: string;
    shortCode: string;
    accountNumber: string;
    accountHolder: string;
  }) => void;
  onDeleteAccount: (accountId: string) => void;
}

/**
 * Linked bank manager supporting default selection via Radio,
 * adding via Actionsheet, and deletion confirmation via AlertDialog.
 */
export function LinkedBankManager({
  accounts,
  onSetDefault,
  onAddAccount,
  onDeleteAccount,
}: LinkedBankManagerProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();

  const [addOpen, setAddOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<BankAccountItem | null>(null);

  const [bankName, setBankName] = useState('');
  const [shortCode, setShortCode] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountHolder, setAccountHolder] = useState('');

  const defaultId =
    accounts.find((a) => a.isDefault)?.id ?? accounts[0]?.id ?? '';

  const handleSaveNew = () => {
    if (!bankName.trim() || !accountNumber.trim() || !accountHolder.trim()) {
      return;
    }
    onAddAccount({
      bankName: bankName.trim(),
      shortCode: (shortCode.trim() || bankName.trim().slice(0, 4)).toUpperCase(),
      accountNumber: accountNumber.trim(),
      accountHolder: accountHolder.trim().toUpperCase(),
    });
    setBankName('');
    setShortCode('');
    setAccountNumber('');
    setAccountHolder('');
    setAddOpen(false);
  };

  return (
    <VStack className="gap-3">
      <HStack className="items-center justify-between gap-2">
        <Text
          style={[
            typeScale.subtitle,
            { color: tokens.textPrimary, fontWeight: '800' },
          ]}
          maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
        >
          Tài khoản ngân hàng liên kết
        </Text>
        <Button
          size="sm"
          variant="outline"
          onPress={() => setAddOpen(true)}
          style={{
            minHeight: touchTarget.minHeight,
            borderColor: tokens.brand,
            backgroundColor: tokens.brandSoft,
            borderRadius: radius.full,
          }}
        >
          <Plus size={14} color={tokens.brand} />
          <ButtonText
            style={[typeScale.caption, { color: tokens.brand, fontWeight: '700' }]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            Thêm ngân hàng
          </ButtonText>
        </Button>
      </HStack>

      <RadioGroup value={defaultId} onChange={onSetDefault}>
        <VStack className="gap-2.5">
          {accounts.map((acc) => (
            <Card
              key={acc.id}
              style={[
                styles.bankCard,
                {
                  backgroundColor: tokens.bgSurface,
                  borderColor: acc.isDefault
                    ? tokens.brand
                    : tokens.borderSubtle,
                },
              ]}
            >
              <HStack className="items-center justify-between gap-2">
                <Radio
                  value={acc.id}
                  style={{ flex: 1, minHeight: touchTarget.minHeight }}
                >
                  <RadioIndicator
                    style={{
                      borderColor: acc.isDefault
                        ? tokens.brand
                        : tokens.borderStrong,
                    }}
                  >
                    <RadioIcon
                      as={() => (
                        <Circle
                          size={10}
                          color={tokens.brand}
                          fill={tokens.brand}
                        />
                      )}
                    />
                  </RadioIndicator>

                  <VStack className="flex-1 ml-2 gap-0.5">
                    <HStack className="items-center gap-2">
                      <Building2 size={15} color={tokens.brand} />
                      <RadioLabel
                        style={[
                          typeScale.bodySmall,
                          { color: tokens.textPrimary, fontWeight: '700' },
                        ]}
                        maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                      >
                        {`${acc.shortCode} · ${acc.bankName}`}
                      </RadioLabel>
                      {acc.isDefault ? (
                        <Badge
                          style={{
                            backgroundColor: tokens.brandSoft,
                            borderRadius: radius.full,
                          }}
                        >
                          <BadgeText
                            style={[
                              typeScale.micro,
                              { color: tokens.brand, fontWeight: '700', textTransform: 'none' },
                            ]}
                          >
                            Mặc định
                          </BadgeText>
                        </Badge>
                      ) : null}
                    </HStack>
                    <Text
                      style={[typeScale.caption, { color: tokens.textSecondary }]}
                      maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                    >
                      {`${acc.accountNumberMasked} · ${acc.accountHolder}`}
                    </Text>
                  </VStack>
                </Radio>

                <Pressable
                  onPress={() => setDeleteTarget(acc)}
                  style={styles.deleteBtn}
                  accessibilityLabel={`Xóa tài khoản ${acc.bankName}`}
                >
                  <Trash2 size={17} color={marketColors.down} />
                </Pressable>
              </HStack>
            </Card>
          ))}
        </VStack>
      </RadioGroup>

      <Actionsheet isOpen={addOpen} onClose={() => setAddOpen(false)}>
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

          <VStack className="w-full gap-3 px-2 pt-2">
            <Heading
              style={[typeScale.title, { color: tokens.textPrimary, fontWeight: '800' }]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              Liên kết tài khoản ngân hàng
            </Heading>

            <Input
              style={[
                styles.inputBox,
                { backgroundColor: tokens.bgElevated, borderColor: tokens.borderSubtle },
              ]}
            >
              <InputField
                value={bankName}
                onChangeText={setBankName}
                placeholder="Tên ngân hàng (VD: Vietcombank)"
                placeholderTextColor={tokens.textMuted}
                style={[typeScale.input, { color: tokens.textPrimary }]}
              />
            </Input>

            <Input
              style={[
                styles.inputBox,
                { backgroundColor: tokens.bgElevated, borderColor: tokens.borderSubtle },
              ]}
            >
              <InputField
                value={shortCode}
                onChangeText={setShortCode}
                placeholder="Mã viết tắt (VD: VCB)"
                placeholderTextColor={tokens.textMuted}
                autoCapitalize="characters"
                style={[typeScale.input, { color: tokens.textPrimary }]}
              />
            </Input>

            <Input
              style={[
                styles.inputBox,
                { backgroundColor: tokens.bgElevated, borderColor: tokens.borderSubtle },
              ]}
            >
              <InputField
                value={accountNumber}
                onChangeText={setAccountNumber}
                placeholder="Số tài khoản chính chủ"
                placeholderTextColor={tokens.textMuted}
                keyboardType="number-pad"
                style={[typeScale.input, { color: tokens.textPrimary }]}
              />
            </Input>

            <Input
              style={[
                styles.inputBox,
                { backgroundColor: tokens.bgElevated, borderColor: tokens.borderSubtle },
              ]}
            >
              <InputField
                value={accountHolder}
                onChangeText={setAccountHolder}
                placeholder="Tên chủ tài khoản"
                placeholderTextColor={tokens.textMuted}
                autoCapitalize="characters"
                style={[typeScale.input, { color: tokens.textPrimary }]}
              />
            </Input>

            <Button
              onPress={handleSaveNew}
              style={{
                minHeight: touchTarget.minHeight,
                backgroundColor: tokens.brand,
                borderRadius: radius.md,
              }}
            >
              <ButtonText
                style={[typeScale.bodySmall, { color: '#FFFFFF', fontWeight: '700' }]}
                maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
              >
                Xác nhận liên kết
              </ButtonText>
            </Button>
          </VStack>
        </ActionsheetContent>
      </Actionsheet>

      <AlertDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
      >
        <AlertDialogBackdrop />
        <AlertDialogContent
          style={{
            backgroundColor: tokens.bgSurface,
            borderColor: tokens.borderSubtle,
            borderWidth: 1,
            borderRadius: radius.xl,
          }}
        >
          <AlertDialogHeader>
            <Heading
              style={[typeScale.subtitle, { color: tokens.textPrimary, fontWeight: '800' }]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              Xóa tài khoản liên kết?
            </Heading>
          </AlertDialogHeader>
          <AlertDialogBody>
            <Text
              style={[typeScale.bodySmall, { color: tokens.textSecondary }]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              {deleteTarget
                ? `Bạn có chắc muốn hủy liên kết ${deleteTarget.shortCode} (${deleteTarget.accountNumberMasked})?`
                : ''}
            </Text>
          </AlertDialogBody>
          <AlertDialogFooter className="gap-2">
            <Button
              variant="outline"
              onPress={() => setDeleteTarget(null)}
              style={{
                flex: 1,
                minHeight: touchTarget.minHeight,
                borderColor: tokens.borderStrong,
              }}
            >
              <ButtonText
                style={[typeScale.bodySmall, { color: tokens.textPrimary, fontWeight: '700' }]}
              >
                Hủy
              </ButtonText>
            </Button>
            <Button
              onPress={() => {
                if (deleteTarget) {
                  onDeleteAccount(deleteTarget.id);
                }
                setDeleteTarget(null);
              }}
              style={{
                flex: 1,
                minHeight: touchTarget.minHeight,
                backgroundColor: marketColors.down,
              }}
            >
              <ButtonText
                style={[typeScale.bodySmall, { color: '#FFFFFF', fontWeight: '700' }]}
              >
                Xóa liên kết
              </ButtonText>
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </VStack>
  );
}

const styles = StyleSheet.create({
  bankCard: {
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: spacing.md,
  },
  deleteBtn: {
    minWidth: touchTarget.minWidth,
    minHeight: touchTarget.minHeight,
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
