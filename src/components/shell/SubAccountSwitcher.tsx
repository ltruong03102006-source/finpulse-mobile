import { Check, ChevronDown, ChevronRight, Layers, X } from 'lucide-react-native';
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ModalBottomSheet } from '../layout/ModalBottomSheet';
import { Badge, BadgeText } from '../ui/badge';
import { HStack } from '../ui/hstack';
import { Pressable } from '../ui/pressable';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { useMarketColors } from '../theme/marketColors';
import {
  radius,
  spacing,
  touchTarget,
  useSemanticTokens,
} from '../theme/tokens';
import {
  NUMERIC_FONT_MULTIPLIER,
  TEXT_FONT_MULTIPLIER,
  tabularNumsStyle,
  typeScale,
} from '../theme/typography';
import type { SubAccountItem } from '../types/uiModels';
import { formatVndAmount } from '../utils/format';

export interface SubAccountPickerSheetProps {
  visible: boolean;
  accounts: SubAccountItem[];
  selectedId: string;
  title?: string;
  onSelect: (accountId: string) => void;
  onClose: () => void;
}

export interface SubAccountSwitcherProps {
  accounts: SubAccountItem[];
  selectedId: string;
  onSelect: (accountId: string) => void;
  variant?: 'row' | 'pill' | 'flat';
  label?: string;
  trailIcon?: 'chevron-down' | 'chevron-right';
}

const ACCOUNT_TYPE_META: Record<
  SubAccountItem['accountType'],
  {
    label: string;
    description: string;
    colorKey: 'brand' | 'ref' | 'ceil';
  }
> = {
  NORMAL: {
    label: 'Thường',
    description: 'Tài khoản giao dịch cổ phiếu cơ sở tiền mặt',
    colorKey: 'brand',
  },
  MARGIN: {
    label: 'Ký quỹ',
    description: 'Tài khoản giao dịch ký quỹ (đòn bẩy Margin)',
    colorKey: 'ref',
  },
  DERIVATIVE: {
    label: 'Phái sinh',
    description: 'Tài khoản giao dịch hợp đồng tương lai VN30',
    colorKey: 'ceil',
  },
};

function resolveBadgeColors(
  type: SubAccountItem['accountType'],
  tokens: ReturnType<typeof useSemanticTokens>,
  marketColors: ReturnType<typeof useMarketColors>
) {
  const meta = ACCOUNT_TYPE_META[type];
  if (meta.colorKey === 'ref') {
    return { fg: marketColors.ref, bg: marketColors.refBg };
  }
  if (meta.colorKey === 'ceil') {
    return { fg: marketColors.ceil, bg: marketColors.ceilBg };
  }
  return { fg: tokens.brand, bg: tokens.brandSoft };
}

/**
 * Shared sub-account selection bottom sheet built on ModalBottomSheet.
 */
export function SubAccountPickerSheet({
  visible,
  accounts,
  selectedId,
  title = 'Chọn tiểu khoản giao dịch',
  onSelect,
  onClose,
}: SubAccountPickerSheetProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();

  return (
    <ModalBottomSheet visible={visible} onClose={onClose}>
      <VStack className="gap-3 pt-1">
        <HStack className="items-center justify-between gap-2">
          <Text
            style={[
              typeScale.subtitle,
              { color: tokens.textPrimary, fontWeight: '800', flex: 1 },
            ]}
            numberOfLines={1}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            {title}
          </Text>

          <Pressable
            onPress={onClose}
            hitSlop={6}
            style={({ pressed }) => [
              styles.closeBtn,
              {
                backgroundColor: pressed ? tokens.bgElevated : 'transparent',
              },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Đóng"
          >
            <X size={20} color={tokens.textSecondary} />
          </Pressable>
        </HStack>

        <VStack className="gap-2.5">
          {accounts.map((acc) => {
            const meta = ACCOUNT_TYPE_META[acc.accountType];
            const badge = resolveBadgeColors(
              acc.accountType,
              tokens,
              marketColors
            );
            const selected = acc.id === selectedId;

            return (
              <Pressable
                key={acc.id}
                onPress={() => {
                  onSelect(acc.id);
                  onClose();
                }}
                style={({ pressed }) => [
                  styles.optionCard,
                  {
                    backgroundColor: selected
                      ? tokens.brandSoft
                      : tokens.bgElevated,
                    borderColor: selected ? tokens.brand : tokens.borderSubtle,
                    opacity: pressed ? 0.9 : 1,
                  },
                ]}
                accessibilityRole="button"
                accessibilityState={{ selected }}
              >
                <HStack className="items-center justify-between gap-3">
                  <VStack className="flex-1 gap-1">
                    <HStack className="items-center gap-2 flex-wrap">
                      <Text
                        style={[
                          typeScale.bodySmall,
                          tabularNumsStyle,
                          { color: tokens.textPrimary, fontWeight: '800' },
                        ]}
                        maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                      >
                        {`Tiểu khoản ${acc.code}`}
                      </Text>

                      <Badge
                        style={{
                          backgroundColor: badge.bg,
                          borderRadius: radius.full,
                          paddingHorizontal: 8,
                          paddingVertical: 2,
                        }}
                      >
                        <BadgeText
                          style={[
                            typeScale.micro,
                            {
                              color: badge.fg,
                              fontWeight: '700',
                              textTransform: 'none',
                            },
                          ]}
                          maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                        >
                          {meta.label}
                        </BadgeText>
                      </Badge>
                    </HStack>

                    <Text
                      style={[typeScale.caption, { color: tokens.textSecondary }]}
                      maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                    >
                      {meta.description}
                    </Text>

                    {typeof acc.nav === 'number' ? (
                      <Text
                        style={[
                          typeScale.micro,
                          tabularNumsStyle,
                          { color: tokens.textMuted, fontWeight: '600' },
                        ]}
                        maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
                      >
                        {`NAV: ${formatVndAmount(acc.nav)}`}
                      </Text>
                    ) : null}
                  </VStack>

                  {selected ? (
                    <View
                      style={[
                        styles.checkCircle,
                        { backgroundColor: tokens.brand },
                      ]}
                    >
                      <Check size={14} color="#FFFFFF" strokeWidth={3} />
                    </View>
                  ) : null}
                </HStack>
              </Pressable>
            );
          })}
        </VStack>
      </VStack>
    </ModalBottomSheet>
  );
}

/**
 * Clean inline or row-style SubAccount trigger wired to the shared SubAccountPickerSheet.
 */
export function SubAccountSwitcher({
  accounts,
  selectedId,
  onSelect,
  variant = 'row',
  label = 'Tiểu khoản',
  trailIcon = 'chevron-down',
}: SubAccountSwitcherProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();
  const [sheetOpen, setSheetOpen] = useState(false);

  const active =
    accounts.find((a) => a.id === selectedId) ?? accounts[0] ?? null;

  if (!active) {
    return null;
  }

  const meta = ACCOUNT_TYPE_META[active.accountType];
  const badge = resolveBadgeColors(active.accountType, tokens, marketColors);

  return (
    <>
      {variant === 'pill' ? (
        <HStack className="items-center justify-between gap-2">
          <Text
            style={[
              typeScale.caption,
              { color: tokens.textSecondary, fontWeight: '700' },
            ]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            {label}
          </Text>

          <Pressable
            onPress={() => setSheetOpen(true)}
            hitSlop={6}
            style={({ pressed }) => [
              styles.pillTrigger,
              {
                backgroundColor: tokens.bgElevated,
                borderColor: tokens.borderSubtle,
                opacity: pressed ? 0.88 : 1,
              },
            ]}
            accessibilityRole="button"
            accessibilityLabel={`Đổi tiểu khoản, đang chọn Tiểu khoản ${active.code} ${meta.label}`}
          >
            <Text
              style={[
                typeScale.caption,
                tabularNumsStyle,
                { color: tokens.textPrimary, fontWeight: '800' },
              ]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              {`Tiểu khoản ${active.code}`}
            </Text>

            <Badge
              style={{
                backgroundColor: badge.bg,
                borderRadius: radius.full,
                paddingHorizontal: 7,
                paddingVertical: 1,
              }}
            >
              <BadgeText
                style={[
                  typeScale.micro,
                  {
                    color: badge.fg,
                    fontWeight: '700',
                    textTransform: 'none',
                  },
                ]}
                maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
              >
                {meta.label}
              </BadgeText>
            </Badge>

            <ChevronDown size={14} color={tokens.textSecondary} />
          </Pressable>
        </HStack>
      ) : (
        <Pressable
          onPress={() => setSheetOpen(true)}
          style={({ pressed }) => [
            variant === 'flat' ? styles.flatTrigger : styles.rowTrigger,
            variant === 'flat'
              ? {
                  backgroundColor: pressed ? tokens.bgElevated : 'transparent',
                }
              : {
                  backgroundColor: tokens.bgElevated,
                  borderColor: tokens.borderSubtle,
                  opacity: pressed ? 0.9 : 1,
                },
          ]}
          accessibilityRole="button"
          accessibilityLabel={`Đổi tiểu khoản, đang chọn Tiểu khoản ${active.code} ${meta.label}`}
        >
          <HStack className="items-center gap-3 flex-1">
            <View
              style={[styles.iconWrap, { backgroundColor: tokens.brandSoft }]}
            >
              <Layers size={18} color={tokens.brand} />
            </View>

            <VStack className="flex-1 gap-0.5">
              <HStack className="items-center gap-2 flex-wrap">
                <Text
                  style={[
                    typeScale.bodySmall,
                    tabularNumsStyle,
                    { color: tokens.textPrimary, fontWeight: '800' },
                  ]}
                  maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                >
                  {`Tiểu khoản ${active.code}`}
                </Text>

                <Badge
                  style={{
                    backgroundColor: badge.bg,
                    borderRadius: radius.full,
                    paddingHorizontal: 8,
                    paddingVertical: 2,
                  }}
                >
                  <BadgeText
                    style={[
                      typeScale.micro,
                      {
                        color: badge.fg,
                        fontWeight: '700',
                        textTransform: 'none',
                      },
                    ]}
                    maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                  >
                    {meta.label}
                  </BadgeText>
                </Badge>
              </HStack>

              <Text
                style={[typeScale.micro, { color: tokens.textMuted }]}
                numberOfLines={1}
                maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
              >
                {meta.description}
              </Text>
            </VStack>
          </HStack>

          {trailIcon === 'chevron-right' ? (
            <ChevronRight size={18} color={tokens.textSecondary} />
          ) : (
            <ChevronDown size={18} color={tokens.textSecondary} />
          )}
        </Pressable>
      )}

      <SubAccountPickerSheet
        visible={sheetOpen}
        accounts={accounts}
        selectedId={selectedId}
        onSelect={onSelect}
        onClose={() => setSheetOpen(false)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  closeBtn: {
    minWidth: 36,
    minHeight: 36,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionCard: {
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  checkCircle: {
    width: 24,
    height: 24,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 34,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  rowTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    minHeight: touchTarget.minHeight + 8,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  flatTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    minHeight: 54,
    paddingHorizontal: spacing.lg,
    paddingVertical: 14,
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
