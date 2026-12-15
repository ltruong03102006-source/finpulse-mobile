import { Bell, CheckCheck } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { StyleSheet } from 'react-native';

import { Badge, BadgeText } from '../ui/badge';
import { Box } from '../ui/box';
import { Button, ButtonText } from '../ui/button';
import { Card } from '../ui/card';
import { HStack } from '../ui/hstack';
import { Pressable } from '../ui/pressable';
import { Tabs, TabsList, TabsTrigger, TabsTriggerText } from '../ui/tabs';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { useMarketColors } from '../theme/marketColors';
import { radius, spacing, touchTarget, useSemanticTokens } from '../theme/tokens';
import { TEXT_FONT_MULTIPLIER, typeScale } from '../theme/typography';
import type { NotificationCategory, NotificationItem } from '../types/uiModels';

export interface NotificationCenterProps {
  items: NotificationItem[];
  onPressItem?: (item: NotificationItem) => void;
  onMarkAllRead?: () => void;
}

type FilterTab = 'ALL' | NotificationCategory;

const TAB_OPTIONS: Array<{ id: FilterTab; label: string }> = [
  { id: 'ALL', label: 'Tất cả' },
  { id: 'ORDER', label: 'Khớp lệnh' },
  { id: 'CASH', label: 'Biến động tiền' },
  { id: 'ALERT', label: 'Cảnh báo giá' },
  { id: 'EVENT', label: 'Sự kiện' },
];

/**
 * Categorized notification center built with Gluestack Tabs.
 */
export function NotificationCenter({
  items,
  onPressItem,
  onMarkAllRead,
}: NotificationCenterProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();
  const [activeTab, setActiveTab] = useState<FilterTab>('ALL');

  const filtered = useMemo(
    () =>
      activeTab === 'ALL'
        ? items
        : items.filter((i) => i.category === activeTab),
    [items, activeTab]
  );

  const unreadCount = useMemo(
    () => items.filter((i) => !i.read).length,
    [items]
  );

  const categoryColor = (cat: NotificationCategory) => {
    switch (cat) {
      case 'ORDER':
        return { fg: marketColors.up, bg: marketColors.upBg, label: 'Lệnh' };
      case 'CASH':
        return { fg: tokens.brand, bg: tokens.brandSoft, label: 'Tiền' };
      case 'ALERT':
        return { fg: marketColors.ref, bg: marketColors.refBg, label: 'Cảnh báo' };
      case 'EVENT':
      default:
        return { fg: marketColors.ceil, bg: marketColors.ceilBg, label: 'Sự kiện' };
    }
  };

  return (
    <VStack className="gap-3">
      <HStack className="items-center justify-between gap-2">
        <HStack className="items-center gap-2">
          <Bell size={18} color={tokens.brand} />
          <Text
            style={[
              typeScale.subtitle,
              { color: tokens.textPrimary, fontWeight: '800' },
            ]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            Trung tâm thông báo
          </Text>
          {unreadCount > 0 ? (
            <Badge
              style={{
                backgroundColor: marketColors.downBg,
                borderRadius: radius.full,
              }}
            >
              <BadgeText
                style={[
                  typeScale.micro,
                  { color: marketColors.down, fontWeight: '700' },
                ]}
              >
                {unreadCount}
              </BadgeText>
            </Badge>
          ) : null}
        </HStack>

        {onMarkAllRead && unreadCount > 0 ? (
          <Button
            size="sm"
            variant="ghost"
            onPress={onMarkAllRead}
            style={{ minHeight: touchTarget.minHeight }}
          >
            <CheckCheck size={14} color={tokens.brand} />
            <ButtonText
              style={[typeScale.caption, { color: tokens.brand, fontWeight: '700' }]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              Đọc tất cả
            </ButtonText>
          </Button>
        ) : null}
      </HStack>

      <Tabs
        value={activeTab}
        onValueChange={(val: string) => setActiveTab(val as FilterTab)}
      >
        <TabsList
          style={{
            backgroundColor: tokens.bgElevated,
            borderRadius: radius.md,
            flexWrap: 'wrap',
          }}
        >
          {TAB_OPTIONS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <TabsTrigger
                key={tab.id}
                value={tab.id}
                style={{
                  minHeight: 38,
                  backgroundColor: active ? tokens.bgSurface : 'transparent',
                }}
              >
                <TabsTriggerText
                  style={[
                    typeScale.caption,
                    {
                      color: active ? tokens.brand : tokens.textSecondary,
                      fontWeight: active ? '700' : '600',
                    },
                  ]}
                  maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                >
                  {tab.label}
                </TabsTriggerText>
              </TabsTrigger>
            );
          })}
        </TabsList>
      </Tabs>

      {filtered.length === 0 ? (
        <Card
          style={{
            backgroundColor: tokens.bgSurface,
            borderColor: tokens.borderSubtle,
            borderWidth: 1,
            borderRadius: radius.lg,
            padding: spacing.xl,
          }}
        >
          <Text
            style={[
              typeScale.bodySmall,
              { color: tokens.textSecondary, textAlign: 'center' },
            ]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            Chưa có thông báo nào trong mục này.
          </Text>
        </Card>
      ) : (
        <VStack className="gap-2">
          {filtered.map((item) => {
            const cat = categoryColor(item.category);
            return (
              <Pressable key={item.id} onPress={() => onPressItem?.(item)}>
                <Card
                  style={[
                    styles.itemCard,
                    {
                      backgroundColor: tokens.bgSurface,
                      borderColor: item.read
                        ? tokens.borderSubtle
                        : tokens.brand,
                    },
                  ]}
                >
                  <HStack className="items-center justify-between gap-2">
                    <HStack className="items-center gap-2">
                      <Badge
                        style={{
                          backgroundColor: cat.bg,
                          borderRadius: radius.sm,
                        }}
                      >
                        <BadgeText
                          style={[
                            typeScale.micro,
                            { color: cat.fg, fontWeight: '700', textTransform: 'none' },
                          ]}
                        >
                          {cat.label}
                        </BadgeText>
                      </Badge>
                      {!item.read ? (
                        <Box
                          style={{
                            width: 7,
                            height: 7,
                            borderRadius: 4,
                            backgroundColor: tokens.brand,
                          }}
                        />
                      ) : null}
                    </HStack>

                    <Text
                      style={[typeScale.micro, { color: tokens.textMuted }]}
                      maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                    >
                      {item.timestamp}
                    </Text>
                  </HStack>

                  <Text
                    style={[
                      typeScale.bodySmall,
                      { color: tokens.textPrimary, fontWeight: '700' },
                    ]}
                    numberOfLines={2}
                    maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                  >
                    {item.title}
                  </Text>
                  <Text
                    style={[typeScale.caption, { color: tokens.textSecondary }]}
                    numberOfLines={3}
                    maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                  >
                    {item.message}
                  </Text>
                </Card>
              </Pressable>
            );
          })}
        </VStack>
      )}
    </VStack>
  );
}

const styles = StyleSheet.create({
  itemCard: {
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: 6,
  },
});
