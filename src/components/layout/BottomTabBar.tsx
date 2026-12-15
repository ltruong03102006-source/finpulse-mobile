import {
  ArrowLeftRight,
  BarChart3,
  Briefcase,
  ClipboardList,
  Home,
} from 'lucide-react-native';
import React from 'react';
import { StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Badge, BadgeText } from '../ui/badge';
import { Box } from '../ui/box';
import { HStack } from '../ui/hstack';
import { Pressable } from '../ui/pressable';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { elevation, radius, touchTarget, useSemanticTokens } from '../theme/tokens';
import {
  NUMERIC_FONT_MULTIPLIER,
  TEXT_FONT_MULTIPLIER,
  tabularNumsStyle,
  typeScale,
} from '../theme/typography';

export type TradingTabKey = 'home' | 'market' | 'trade' | 'orders' | 'assets';

export interface BottomTabConfig {
  key: TradingTabKey;
  label: string;
  badgeCount?: number;
}

export interface BottomTabBarProps {
  activeTab: TradingTabKey;
  onSelectTab: (tab: TradingTabKey) => void;
  tabs?: BottomTabConfig[];
}

const DEFAULT_TABS: BottomTabConfig[] = [
  { key: 'home', label: 'Trang chủ' },
  { key: 'market', label: 'Thị trường' },
  { key: 'trade', label: 'Đặt lệnh' },
  { key: 'orders', label: 'Sổ lệnh' },
  { key: 'assets', label: 'Tài sản' },
];

/**
 * Presentational 5-tab mobile trading navigation bar with prominent center
 * Order CTA, safe-area bottom inset, and notification badges.
 */
export function BottomTabBar({
  activeTab,
  onSelectTab,
  tabs = DEFAULT_TABS,
}: BottomTabBarProps) {
  const tokens = useSemanticTokens();
  const insets = useSafeAreaInsets();
  const bottomPad = Math.max(insets.bottom, 8);

  const renderIcon = (key: TradingTabKey, color: string, size: number) => {
    switch (key) {
      case 'home':
        return <Home size={size} color={color} />;
      case 'market':
        return <BarChart3 size={size} color={color} />;
      case 'trade':
        return <ArrowLeftRight size={size} color={color} />;
      case 'orders':
        return <ClipboardList size={size} color={color} />;
      case 'assets':
        return <Briefcase size={size} color={color} />;
    }
  };

  return (
    <Box
      style={[
        styles.bar,
        {
          backgroundColor: tokens.bgSurface,
          borderTopColor: tokens.borderSubtle,
          paddingBottom: bottomPad,
        },
      ]}
    >
      <HStack className="items-end justify-around w-full">
        {tabs.map((tab) => {
          const isCenter = tab.key === 'trade';
          const active = activeTab === tab.key;
          const color = active ? tokens.brand : tokens.textMuted;

          if (isCenter) {
            return (
              <Pressable
                key={tab.key}
                onPress={() => onSelectTab(tab.key)}
                style={styles.centerSlot}
                accessibilityRole="tab"
                accessibilityLabel={tab.label}
              >
                <Box
                  style={[
                    styles.centerFab,
                    elevation.md,
                    {
                      backgroundColor: tokens.brand,
                      borderColor: tokens.bgSurface,
                    },
                  ]}
                >
                  {renderIcon(tab.key, '#FFFFFF', 22)}
                </Box>
                <Text
                  style={[
                    typeScale.micro,
                    {
                      color: active ? tokens.brand : tokens.textPrimary,
                      fontWeight: '800',
                      marginTop: 2,
                    },
                  ]}
                  numberOfLines={1}
                  maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          }

          return (
            <Pressable
              key={tab.key}
              onPress={() => onSelectTab(tab.key)}
              style={styles.tabBtn}
              accessibilityRole="tab"
              accessibilityLabel={tab.label}
            >
              <VStack className="items-center gap-0.5 relative">
                {renderIcon(tab.key, color, 20)}

                {tab.badgeCount && tab.badgeCount > 0 ? (
                  <Badge
                    style={[
                      styles.badge,
                      { backgroundColor: '#DC2626' },
                    ]}
                  >
                    <BadgeText
                      style={[
                        typeScale.micro,
                        tabularNumsStyle,
                        { color: '#FFFFFF', fontWeight: '800', fontSize: 11 },
                      ]}
                      maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
                    >
                      {tab.badgeCount > 99 ? '99+' : String(tab.badgeCount)}
                    </BadgeText>
                  </Badge>
                ) : null}

                <Text
                  style={[
                    typeScale.micro,
                    {
                      color,
                      fontWeight: active ? '800' : '600',
                    },
                  ]}
                  numberOfLines={1}
                  maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                >
                  {tab.label}
                </Text>
              </VStack>
            </Pressable>
          );
        })}
      </HStack>
    </Box>
  );
}

const styles = StyleSheet.create({
  bar: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 6,
    paddingHorizontal: 6,
  },
  tabBtn: {
    flex: 1,
    minHeight: touchTarget.minHeight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerSlot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: -18,
    minHeight: touchTarget.minHeight,
  },
  centerFab: {
    width: 48,
    height: 48,
    borderRadius: radius.full,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: -6,
    right: -14,
    borderRadius: radius.full,
    paddingHorizontal: 5,
    paddingVertical: 0,
  },
});
