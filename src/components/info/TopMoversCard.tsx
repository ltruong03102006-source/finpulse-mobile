import { Flame } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';

import { Box } from '../ui/box';
import { HStack } from '../ui/hstack';
import { Pressable } from '../ui/pressable';
import { Tabs, TabsList, TabsTrigger, TabsTriggerText } from '../ui/tabs';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { PercentBadge } from '../atoms/PercentBadge';
import { ExchangeTag } from '../atoms/SignalTag';
import { StateEmptyError } from '../shell/StateEmptyError';
import {
  getPriceTonePair,
  resolvePriceTone,
  useMarketColors,
} from '../theme/marketColors';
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
import type { TopMoverItem } from '../types/uiModels';
import { formatCompactVolume, formatStockPrice } from '../utils/format';

export type TopMoverTab = 'GAINERS' | 'LOSERS' | 'VOLUME' | 'FOREIGN';

export interface TopMoversCardProps {
  items: TopMoverItem[];
  variant?: 'tabbed' | 'strip';
  isLoading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  onSelectSymbol: (symbol: string) => void;
}

const TABS: Array<{ id: TopMoverTab; label: string }> = [
  { id: 'GAINERS', label: 'Tăng mạnh' },
  { id: 'LOSERS', label: 'Giảm mạnh' },
  { id: 'VOLUME', label: 'Thanh khoản' },
  { id: 'FOREIGN', label: 'Khối ngoại' },
];

/**
 * Top movers showcase supporting both tabbed ranking card and horizontal market strip.
 * Strictly presentational: ranks provided `items` without store/network access.
 */
export function TopMoversCard({
  items,
  variant = 'tabbed',
  isLoading = false,
  error = null,
  onRetry,
  onSelectSymbol,
}: TopMoversCardProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();
  const [activeTab, setActiveTab] = useState<TopMoverTab>('GAINERS');

  const ranked = useMemo(() => {
    const copy = [...items];
    if (variant === 'strip') {
      return copy
        .sort(
          (a, b) =>
            Math.abs(Number(b.changePercent ?? 0)) -
            Math.abs(Number(a.changePercent ?? 0))
        )
        .slice(0, 5);
    }

    switch (activeTab) {
      case 'GAINERS':
        return copy
          .sort(
            (a, b) =>
              Number(b.changePercent ?? -999) - Number(a.changePercent ?? -999)
          )
          .slice(0, 6);
      case 'LOSERS':
        return copy
          .sort(
            (a, b) =>
              Number(a.changePercent ?? 999) - Number(b.changePercent ?? 999)
          )
          .slice(0, 6);
      case 'VOLUME':
        return copy
          .sort((a, b) => Number(b.volume ?? 0) - Number(a.volume ?? 0))
          .slice(0, 6);
      case 'FOREIGN':
        return copy
          .sort(
            (a, b) =>
              Math.abs(Number(b.foreignNetVolume ?? 0)) -
              Math.abs(Number(a.foreignNetVolume ?? 0))
          )
          .slice(0, 6);
    }
  }, [items, variant, activeTab]);

  if (isLoading) {
    return <StateEmptyError mode="loading" skeletonVariant="card" skeletonCount={1} />;
  }

  if (error) {
    return (
      <StateEmptyError
        mode="error"
        title="Không thể tải nhóm nổi bật"
        description={error}
        onAction={onRetry}
      />
    );
  }

  if (items.length === 0) {
    return null;
  }

  const renderTile = (item: TopMoverItem) => {
    const tone = resolvePriceTone(
      item.price,
      item.refPrice,
      item.ceilPrice,
      item.floorPrice
    );
    const pair = getPriceTonePair(tone, marketColors);

    const tileBg =
      tokens.mode === 'light' ? tokens.bgPrimary : tokens.bgElevated;

    return (
      <Pressable
        key={item.symbol}
        onPress={() => onSelectSymbol(item.symbol)}
        style={{ minHeight: touchTarget.minHeight }}
      >
        <Box
          style={[
            styles.moverTile,
            {
              backgroundColor: tileBg,
              borderColor: tokens.borderSubtle,
            },
          ]}
        >
          <HStack className="items-center justify-between gap-1">
            <Text
              style={[
                typeScale.bodySmall,
                { color: tokens.textPrimary, fontWeight: '800' },
              ]}
              numberOfLines={1}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              {item.ticker}
            </Text>
            <ExchangeTag exchange={item.exchange} />
          </HStack>

          <Text
            style={[
              typeScale.subtitle,
              tabularNumsStyle,
              { color: pair.text, fontWeight: '800' },
            ]}
            numberOfLines={1}
            maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
          >
            {formatStockPrice(item.price)}
          </Text>

          <HStack className="items-center justify-between gap-1">
            <PercentBadge percent={item.changePercent} tone={tone} size="sm" />
            <Text
              style={[
                typeScale.micro,
                tabularNumsStyle,
                { color: tokens.textMuted, fontWeight: '600' },
              ]}
              numberOfLines={1}
              maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
            >
              {formatCompactVolume(item.volume)}
            </Text>
          </HStack>
        </Box>
      </Pressable>
    );
  };

  if (variant === 'strip') {
    return (
      <VStack className="gap-1.5">
        <HStack className="items-center gap-1.5">
          <Flame size={14} color={tokens.warning} />
          <Text
            style={[
              typeScale.caption,
              {
                color: tokens.textSecondary,
                fontWeight: '700',
                letterSpacing: 0.4,
              },
            ]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            NỔI BẬT TRONG PHIÊN
          </Text>
        </HStack>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: spacing.sm }}
        >
          {ranked.map(renderTile)}
        </ScrollView>
      </VStack>
    );
  }

  return (
    <VStack className="gap-3">
      <VStack className="gap-3" style={styles.headerSection}>
        <HStack className="items-center gap-1.5">
          <Flame size={16} color={tokens.warning} />
          <Text
            style={[
              typeScale.subtitle,
              { color: tokens.textPrimary, fontWeight: '800' },
            ]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            Nhóm cổ phiếu nổi bật
          </Text>
        </HStack>

        <Tabs
          value={activeTab}
          onValueChange={(val: string) => setActiveTab(val as TopMoverTab)}
        >
          <TabsList
            style={{
              backgroundColor: tokens.bgElevated,
              borderRadius: radius.md,
            }}
          >
            {TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <TabsTrigger
                  key={tab.id}
                  value={tab.id}
                  style={{
                    flex: 1,
                    minHeight: 38,
                    backgroundColor: active ? tokens.bgSurface : 'transparent',
                  }}
                >
                  <TabsTriggerText
                    style={[
                      typeScale.micro,
                      {
                        color: active ? tokens.brand : tokens.textSecondary,
                        fontWeight: active ? '700' : '600',
                      },
                    ]}
                    numberOfLines={1}
                    maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                  >
                    {tab.label}
                  </TabsTriggerText>
                </TabsTrigger>
              );
            })}
          </TabsList>
        </Tabs>
      </VStack>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {ranked.map(renderTile)}
      </ScrollView>
    </VStack>
  );
}

const styles = StyleSheet.create({
  headerSection: {
    paddingHorizontal: spacing.lg,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xxs,
    paddingBottom: spacing.xs,
    gap: spacing.sm,
  },
  moverTile: {
    width: 152,
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: 6,
  },
});
