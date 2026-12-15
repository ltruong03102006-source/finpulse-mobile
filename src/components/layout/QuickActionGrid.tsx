import {
  ArrowDownToLine,
  BarChart2,
  Bell,
  FileSpreadsheet,
  Gift,
  Headphones,
  ShieldCheck,
  Wallet,
} from 'lucide-react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import { Box } from '../ui/box';
import { Card } from '../ui/card';
import { Pressable } from '../ui/pressable';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { radius, spacing, touchTarget, useSemanticTokens } from '../theme/tokens';
import { TEXT_FONT_MULTIPLIER, typeScale } from '../theme/typography';

export type QuickActionId =
  | 'DEPOSIT'
  | 'CASH_ADVANCE'
  | 'SMART_OTP'
  | 'IPO_RIGHTS'
  | 'MARKET_BOARD'
  | 'STATEMENTS'
  | 'ALERTS'
  | 'SUPPORT';

export interface QuickActionItem {
  id: QuickActionId | (string & {});
  label: string;
  icon?: React.ReactNode;
  badge?: string;
}

export interface QuickActionGridProps {
  items?: QuickActionItem[];
  onPressAction: (id: string) => void;
}

const DEFAULT_ACTIONS: QuickActionItem[] = [
  { id: 'DEPOSIT', label: 'Nộp tiền' },
  { id: 'CASH_ADVANCE', label: 'Ứng tiền' },
  { id: 'SMART_OTP', label: 'SmartOTP' },
  { id: 'IPO_RIGHTS', label: 'IPO / Quyền' },
  { id: 'MARKET_BOARD', label: 'Bảng giá' },
  { id: 'STATEMENTS', label: 'Sao kê' },
  { id: 'ALERTS', label: 'Cảnh báo' },
  { id: 'SUPPORT', label: 'Hỗ trợ' },
];

/**
 * 4-column mobile trading quick-action utility grid.
 */
export function QuickActionGrid({
  items = DEFAULT_ACTIONS,
  onPressAction,
}: QuickActionGridProps) {
  const tokens = useSemanticTokens();

  const renderDefaultIcon = (id: string) => {
    const color = tokens.brand;
    switch (id) {
      case 'DEPOSIT':
        return <ArrowDownToLine size={20} color={color} />;
      case 'CASH_ADVANCE':
        return <Wallet size={20} color={color} />;
      case 'SMART_OTP':
        return <ShieldCheck size={20} color={color} />;
      case 'IPO_RIGHTS':
        return <Gift size={20} color={color} />;
      case 'MARKET_BOARD':
        return <BarChart2 size={20} color={color} />;
      case 'STATEMENTS':
        return <FileSpreadsheet size={20} color={color} />;
      case 'ALERTS':
        return <Bell size={20} color={color} />;
      case 'SUPPORT':
        return <Headphones size={20} color={color} />;
      default:
        return <BarChart2 size={20} color={color} />;
    }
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
      <Box style={styles.grid}>
        {items.map((item) => (
          <Pressable
            key={item.id}
            onPress={() => onPressAction(item.id)}
            style={styles.cell}
          >
            <VStack className="items-center gap-1.5">
              <Box
                style={[
                  styles.iconTile,
                  {
                    backgroundColor: tokens.brandSoft,
                    borderColor: tokens.borderSubtle,
                  },
                ]}
              >
                {item.icon ?? renderDefaultIcon(item.id)}
              </Box>
              <Text
                style={[
                  typeScale.micro,
                  {
                    color: tokens.textPrimary,
                    fontWeight: '700',
                    textAlign: 'center',
                  },
                ]}
                numberOfLines={1}
                maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
              >
                {item.label}
              </Text>
            </VStack>
          </Pressable>
        ))}
      </Box>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.xl,
    borderWidth: 1,
    padding: spacing.md,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  cell: {
    width: '25%',
    minHeight: touchTarget.minHeight + 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xs,
    paddingHorizontal: 2,
  },
  iconTile: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
