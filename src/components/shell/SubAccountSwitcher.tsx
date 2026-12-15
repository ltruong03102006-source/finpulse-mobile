import { ChevronDown } from 'lucide-react-native';
import React from 'react';

import { Badge, BadgeText } from '../ui/badge';
import { HStack } from '../ui/hstack';
import {
  Select,
  SelectBackdrop,
  SelectContent,
  SelectDragIndicator,
  SelectDragIndicatorWrapper,
  SelectIcon,
  SelectInput,
  SelectItem,
  SelectPortal,
  SelectTrigger,
} from '../ui/select';
import { Text } from '../ui/text';
import { useMarketColors } from '../theme/marketColors';
import { radius, touchTarget, useSemanticTokens } from '../theme/tokens';
import { TEXT_FONT_MULTIPLIER, typeScale } from '../theme/typography';
import type { SubAccountItem } from '../types/uiModels';

export interface SubAccountSwitcherProps {
  accounts: SubAccountItem[];
  selectedId: string;
  onSelect: (accountId: string) => void;
}

const ACCOUNT_TYPE_META: Record<
  SubAccountItem['accountType'],
  { label: string; colorKey: 'brand' | 'ref' | 'ceil' }
> = {
  NORMAL: { label: 'Thường (01)', colorKey: 'brand' },
  MARGIN: { label: 'Ký quỹ (06)', colorKey: 'ref' },
  DERIVATIVE: { label: 'Phái sinh (08)', colorKey: 'ceil' },
};

/**
 * Sub-account switcher built with Gluestack Select for Normal / Margin / Derivative accounts.
 */
export function SubAccountSwitcher({
  accounts,
  selectedId,
  onSelect,
}: SubAccountSwitcherProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();

  const active =
    accounts.find((a) => a.id === selectedId) ?? accounts[0] ?? null;

  const badgeColors = (type: SubAccountItem['accountType']) => {
    const meta = ACCOUNT_TYPE_META[type];
    if (meta.colorKey === 'ref') {
      return { fg: marketColors.ref, bg: marketColors.refBg };
    }
    if (meta.colorKey === 'ceil') {
      return { fg: marketColors.ceil, bg: marketColors.ceilBg };
    }
    return { fg: tokens.brand, bg: tokens.brandSoft };
  };

  const activeMeta = active ? ACCOUNT_TYPE_META[active.accountType] : null;
  const activeBadge = active ? badgeColors(active.accountType) : null;

  return (
    <Select selectedValue={selectedId} onValueChange={onSelect}>
      <SelectTrigger
        style={{
          minHeight: touchTarget.minHeight,
          backgroundColor: tokens.bgSurface,
          borderColor: tokens.borderSubtle,
          borderWidth: 1,
          borderRadius: radius.md,
          paddingHorizontal: 12,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
        }}
      >
        <HStack className="items-center gap-2 flex-1">
          <SelectInput
            placeholder="Chọn tiểu khoản"
            value={active ? `${active.code} · ${active.label}` : ''}
            style={[
              typeScale.bodySmall,
              { color: tokens.textPrimary, fontWeight: '700', paddingVertical: 0 },
            ]}
          />
          {activeMeta && activeBadge ? (
            <Badge
              style={{
                backgroundColor: activeBadge.bg,
                borderRadius: radius.full,
                paddingHorizontal: 8,
                paddingVertical: 2,
              }}
            >
              <BadgeText
                style={[
                  typeScale.micro,
                  { color: activeBadge.fg, fontWeight: '700', textTransform: 'none' },
                ]}
                maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
              >
                {activeMeta.label}
              </BadgeText>
            </Badge>
          ) : null}
        </HStack>

        <SelectIcon as={() => <ChevronDown size={16} color={tokens.textSecondary} />} />
      </SelectTrigger>

      <SelectPortal>
        <SelectBackdrop />
        <SelectContent
          style={{
            backgroundColor: tokens.bgSurface,
            borderTopColor: tokens.borderSubtle,
            borderTopWidth: 1,
            paddingBottom: 24,
          }}
        >
          <SelectDragIndicatorWrapper>
            <SelectDragIndicator />
          </SelectDragIndicatorWrapper>
          <Text
            style={[
              typeScale.subtitle,
              {
                color: tokens.textPrimary,
                fontWeight: '800',
                paddingHorizontal: 16,
                paddingVertical: 8,
              },
            ]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            Chọn tiểu khoản giao dịch
          </Text>
          {accounts.map((acc) => {
            const meta = ACCOUNT_TYPE_META[acc.accountType];
            return (
              <SelectItem
                key={acc.id}
                label={`${acc.code} · ${acc.label} (${meta.label})`}
                value={acc.id}
              />
            );
          })}
        </SelectContent>
      </SelectPortal>
    </Select>
  );
}
