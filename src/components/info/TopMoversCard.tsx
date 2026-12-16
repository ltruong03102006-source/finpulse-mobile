import { Flame } from 'lucide-react-native';
import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  Platform,
  ScrollView,
  StyleSheet,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { Box } from '../ui/box';
import { HStack } from '../ui/hstack';
import { Pressable } from '../ui/pressable';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { PercentBadge } from '../atoms/PercentBadge';
import { SparklineMiniChart } from '../charts/SparklineMiniChart';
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

function colorWithAlpha(hexColor: string, alpha: number): string {
  const hex = hexColor.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(hex)) {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  return hexColor;
}

function toOptionalNum(val: string | number | null | undefined): number | null {
  if (val === null || val === undefined || val === '') return null;
  const n = Number(val);
  return Number.isFinite(n) ? n : null;
}

function deriveMoverSparklinePoints(item: TopMoverItem): number[] {
  if (item.sparklinePoints && item.sparklinePoints.length >= 2) {
    return item.sparklinePoints;
  }
  const endPrice = toOptionalNum(item.price) ?? 0;
  const startPrice = toOptionalNum(item.refPrice) ?? endPrice;
  if (endPrice <= 0) return [];

  let seed = 0;
  for (let i = 0; i < item.symbol.length; i++) {
    seed += item.symbol.charCodeAt(i);
  }

  const count = 9;
  const diff = endPrice - startPrice;
  const baseAmp = Math.max(Math.abs(diff) * 0.24, endPrice * 0.004);
  const points: number[] = [];

  for (let i = 0; i < count; i++) {
    if (i === 0) {
      points.push(startPrice);
    } else if (i === count - 1) {
      points.push(endPrice);
    } else {
      const t = i / (count - 1);
      const wave =
        Math.sin((i + (seed % 5)) * 1.35) * baseAmp * (1 - t * 0.35);
      points.push(Math.max(100, startPrice + diff * t + wave));
    }
  }
  return points;
}

interface TopMoverTileProps {
  item: TopMoverItem;
  onSelectSymbol: (symbol: string) => void;
}

const TopMoverTile = React.memo(function TopMoverTile({
  item,
  onSelectSymbol,
}: TopMoverTileProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();
  const rawId = useId();
  const tintGradientId = `mover-tint-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  const tone = resolvePriceTone(
    item.price,
    item.refPrice,
    item.ceilPrice,
    item.floorPrice
  );
  const pair = getPriceTonePair(tone, marketColors);
  const isLight = tokens.mode === 'light';

  const sparkPoints = useMemo(() => deriveMoverSparklinePoints(item), [item]);
  const refNum = toOptionalNum(item.refPrice);
  const ceilNum = toOptionalNum(item.ceilPrice);
  const floorNum = toOptionalNum(item.floorPrice);

  return (
    <Pressable
      onPress={() => onSelectSymbol(item.symbol)}
      style={({ pressed }) => [
        {
          minHeight: touchTarget.minHeight,
          transform: [{ scale: pressed ? 0.97 : 1 }],
          opacity: pressed ? 0.94 : 1,
        },
      ]}
    >
      {({ pressed }) => {
        const borderAlpha = pressed
          ? isLight
            ? 0.34
            : 0.42
          : isLight
            ? 0.18
            : 0.25;

        return (
          <Box
            style={[
              styles.moverTile,
              {
                backgroundColor: isLight
                  ? tokens.bgSurface
                  : tokens.bgElevated,
                borderColor: colorWithAlpha(pair.text, borderAlpha),
              },
            ]}
          >
            <Svg
              style={styles.tintSvg}
              width="100%"
              height="100%"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              pointerEvents="none"
            >
              <Defs>
                <LinearGradient
                  id={tintGradientId}
                  x1="0"
                  y1="0"
                  x2="1"
                  y2="1"
                >
                  <Stop
                    offset="0%"
                    stopColor={pair.text}
                    stopOpacity={isLight ? 0.08 : 0.16}
                  />
                  <Stop
                    offset="55%"
                    stopColor={pair.text}
                    stopOpacity={isLight ? 0.03 : 0.08}
                  />
                  <Stop
                    offset="100%"
                    stopColor={pair.text}
                    stopOpacity={isLight ? 0 : 0.03}
                  />
                </LinearGradient>
              </Defs>
              <Rect
                x="0"
                y="0"
                width="100"
                height="100"
                fill={`url(#${tintGradientId})`}
              />
            </Svg>

            <VStack style={styles.moverTileContent}>
              <HStack className="items-baseline gap-1">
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
                <Text
                  style={[
                    typeScale.micro,
                    { color: tokens.textMuted, fontWeight: '600' },
                  ]}
                  numberOfLines={1}
                  maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                >
                  {`· ${item.exchange}`}
                </Text>
              </HStack>

              <HStack className="items-center justify-between gap-1.5">
                <Text
                  style={[
                    typeScale.body,
                    tabularNumsStyle,
                    {
                      color: pair.text,
                      fontWeight: '800',
                      flexShrink: 1,
                    },
                  ]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.85}
                  maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
                >
                  {formatStockPrice(item.price)}
                </Text>

                <SparklineMiniChart
                  points={sparkPoints}
                  refPrice={refNum}
                  ceilPrice={ceilNum}
                  floorPrice={floorNum}
                  toneOverride={tone}
                  width={46}
                  height={22}
                  strokeWidth={1.6}
                  showAreaGradient
                />
              </HStack>

              <HStack className="items-center justify-between gap-1">
                <PercentBadge percent={item.changePercent} tone={tone} size="sm" />
                <Text
                  style={[
                    typeScale.micro,
                    tabularNumsStyle,
                    {
                      color: tokens.textMuted,
                      fontWeight: '600',
                      flexShrink: 1,
                      textAlign: 'right',
                    },
                  ]}
                  numberOfLines={1}
                  maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
                >
                  {`KL ${formatCompactVolume(item.volume)}`}
                </Text>
              </HStack>
            </VStack>
          </Box>
        );
      }}
    </Pressable>
  );
});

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
  const [activeTab, setActiveTab] = useState<TopMoverTab>('GAINERS');
  const tabLayoutsRef = useRef<
    Partial<Record<TopMoverTab, { x: number; width: number }>>
  >({});
  const [hasIndicatorLayout, setHasIndicatorLayout] = useState(false);
  const indicatorX = useSharedValue(0);
  const indicatorWidth = useSharedValue(0);

  const moveIndicatorToTab = (tabId: TopMoverTab, animated: boolean) => {
    const layout = tabLayoutsRef.current[tabId];
    if (!layout || layout.width <= 0) return;

    if (!animated) {
      indicatorX.value = layout.x;
      indicatorWidth.value = layout.width;
      return;
    }

    const timingConfig = {
      duration: 180,
      easing: Easing.out(Easing.cubic),
    };
    indicatorX.value = withTiming(layout.x, timingConfig);
    indicatorWidth.value = withTiming(layout.width, timingConfig);
  };

  useEffect(() => {
    if (hasIndicatorLayout) {
      moveIndicatorToTab(activeTab, true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, hasIndicatorLayout]);

  const handleTabLayout = (tabId: TopMoverTab) => (e: LayoutChangeEvent) => {
    const { x, width } = e.nativeEvent.layout;
    tabLayoutsRef.current[tabId] = { x, width };

    if (tabId === activeTab && width > 0) {
      if (!hasIndicatorLayout) {
        moveIndicatorToTab(tabId, false);
        setHasIndicatorLayout(true);
      } else {
        moveIndicatorToTab(tabId, true);
      }
    }
  };

  const indicatorAnimatedStyle = useAnimatedStyle(() => {
    if (Platform.OS === 'web') {
      return {
        left: indicatorX.value,
        width: indicatorWidth.value,
      };
    }
    return {
      transform: [{ translateX: indicatorX.value }],
      width: indicatorWidth.value,
    };
  });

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

  const renderTile = (item: TopMoverItem) => (
    <TopMoverTile
      key={item.symbol}
      item={item}
      onSelectSymbol={onSelectSymbol}
    />
  );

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
      <HStack className="items-center gap-1.5" style={styles.headerSection}>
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

      <View style={styles.tabBarWrap}>
        <View
          style={[
            styles.tabHairline,
            { backgroundColor: tokens.borderSubtle },
          ]}
        />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabScrollContent}
        >
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <Pressable
                key={tab.id}
                onPress={() => setActiveTab(tab.id)}
                onLayout={handleTabLayout(tab.id)}
                style={styles.underlineTabBtn}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
              >
                <Text
                  style={[
                    styles.underlineTabLabel,
                    {
                      color: active ? tokens.textPrimary : tokens.textMuted,
                      fontWeight: active ? '600' : '500',
                    },
                  ]}
                  numberOfLines={1}
                  maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                >
                  {tab.label}
                </Text>
                {!hasIndicatorLayout && active ? (
                  <View
                    style={[
                      styles.staticUnderline,
                      { backgroundColor: tokens.brand },
                    ]}
                  />
                ) : null}
              </Pressable>
            );
          })}

          {hasIndicatorLayout ? (
            <Animated.View
              pointerEvents="none"
              style={[
                styles.slidingUnderline,
                { backgroundColor: tokens.brand },
                indicatorAnimatedStyle,
              ]}
            />
          ) : null}
        </ScrollView>
      </View>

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
  tabBarWrap: {
    position: 'relative',
  },
  tabHairline: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 1,
  },
  tabScrollContent: {
    paddingHorizontal: spacing.lg,
    gap: spacing.xl,
    position: 'relative',
  },
  underlineTabBtn: {
    minHeight: 38,
    paddingVertical: spacing.sm,
    justifyContent: 'center',
    position: 'relative',
  },
  underlineTabLabel: {
    fontSize: 13,
    lineHeight: 18,
  },
  staticUnderline: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 2.5,
    borderRadius: radius.full,
  },
  slidingUnderline: {
    position: 'absolute',
    left: 0,
    bottom: 0,
    height: 2.5,
    borderRadius: radius.full,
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
    overflow: 'hidden',
    position: 'relative',
  },
  tintSvg: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  moverTileContent: {
    padding: spacing.md,
    gap: 8,
  },
});
