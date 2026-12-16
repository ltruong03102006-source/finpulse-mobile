import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { Card } from '../ui/card';
import { HStack } from '../ui/hstack';
import { Pressable } from '../ui/pressable';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { SparklineMiniChart } from '../charts/SparklineMiniChart';
import { PriceFlashCell } from '../motion/PriceFlashCell';
import {
  getPriceTonePair,
  resolvePriceTone,
  useMarketColors,
} from '../theme/marketColors';
import { radius, spacing, touchTarget, useSemanticTokens } from '../theme/tokens';
import {
  NUMERIC_FONT_MULTIPLIER,
  TEXT_FONT_MULTIPLIER,
  tabularNumsStyle,
  typeScale,
} from '../theme/typography';
import type { MarketIndexItem } from '../types/uiModels';
import {
  formatSignedChange,
  formatSignedPercent,
  formatStockPrice,
} from '../utils/format';

export type MarketIndex = MarketIndexItem;
export type { MarketIndexItem };

export interface MarketIndexTickerProps {
  indices: MarketIndexItem[];
  selectedCode?: string;
  onSelectIndex?: (item: MarketIndexItem) => void;
}

interface MarketIndexCardItemProps {
  item: MarketIndexItem;
  cardWidth: number;
  onSelectIndex?: (item: MarketIndexItem) => void;
}

function formatIndexPoints(value: number): string {
  if (!Number.isFinite(value)) return '--';
  const fixed = value.toFixed(2);
  const [intPart, decPart] = fixed.split('.');
  const withCommas = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${withCommas}.${decPart}`;
}

function formatCompactLiquidity(valueVnd: number): string {
  if (!Number.isFinite(valueVnd)) return '--';
  const abs = Math.abs(valueVnd);
  if (abs >= 1e9) {
    const ty = Math.round(abs / 1e9);
    return `${formatStockPrice(ty)} tỷ`;
  }
  if (abs >= 1e6) {
    const tr = Math.round(abs / 1e6);
    return `${formatStockPrice(tr)} tr`;
  }
  return formatStockPrice(abs);
}

const MarketIndexCardItem = React.memo(function MarketIndexCardItem({
  item,
  cardWidth,
  onSelectIndex,
}: MarketIndexCardItemProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();

  const tone = resolvePriceTone(item.value, item.refValue);
  const pair = getPriceTonePair(tone, marketColors);
  const peakOpacity = tokens.mode === 'light' ? 0.18 : 0.26;

  const flashOpacity = useSharedValue(0);

  const overlayAnimatedStyle = useAnimatedStyle(() => ({
    opacity: flashOpacity.value,
    backgroundColor: pair.text,
  }), [pair.text]);

  const handlePress = () => {
    cancelAnimation(flashOpacity);
    flashOpacity.value = 0;
    flashOpacity.value = withSequence(
      withTiming(peakOpacity, {
        duration: 150,
        easing: Easing.out(Easing.quad),
      }),
      withTiming(0, {
        duration: 850,
        easing: Easing.out(Easing.cubic),
      })
    );
    onSelectIndex?.(item);
  };

  return (
    <Pressable
      onPress={handlePress}
      style={({ pressed }) => [
        styles.pressableWrap,
        {
          opacity: pressed ? 0.88 : 1,
          transform: [{ scale: pressed ? 0.985 : 1 }],
        },
      ]}
      accessibilityRole="button"
      accessibilityLabel={`Mở biểu đồ chỉ số ${item.label}`}
    >
      <Card
        style={[
          styles.card,
          {
            width: cardWidth,
            backgroundColor: tokens.bgSurface,
            borderColor: tokens.borderSubtle,
          },
        ]}
      >
        <Animated.View
          pointerEvents="none"
          style={[styles.flashOverlay, overlayAnimatedStyle]}
        />

        <HStack className="items-center justify-between gap-1.5">
          <VStack className="gap-0.5 flex-1 min-w-0">
            <Text
              style={[
                typeScale.caption,
                { color: tokens.textPrimary, fontWeight: '800' },
              ]}
              numberOfLines={1}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              {item.label}
            </Text>
            <PriceFlashCell value={item.value}>
              <Text
                style={[
                  typeScale.subtitle,
                  tabularNumsStyle,
                  { color: pair.text, fontWeight: '800' },
                ]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.85}
                maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
              >
                {formatIndexPoints(item.value)}
              </Text>
            </PriceFlashCell>
          </VStack>

          {item.sparklinePoints && item.sparklinePoints.length > 0 ? (
            <SparklineMiniChart
              points={item.sparklinePoints}
              refPrice={item.refValue}
              width={46}
              height={24}
            />
          ) : null}
        </HStack>

        <HStack style={styles.bottomMetricsRow}>
          <Text
            style={[
              styles.bottomLeftText,
              tabularNumsStyle,
              { color: pair.text },
            ]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.78}
            maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
          >
            {`${formatSignedChange(item.change, { unit: 'thousand' })} (${formatSignedPercent(item.changePercent)})`}
          </Text>

          {item.tradingValueVnd !== undefined ? (
            <Text
              style={[
                styles.bottomRightText,
                tabularNumsStyle,
                { color: tokens.textMuted },
              ]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.78}
              maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
            >
              {formatCompactLiquidity(item.tradingValueVnd)}
            </Text>
          ) : null}
        </HStack>
      </Card>
    </Pressable>
  );
});

/**
 * Horizontally scrollable Vietnam market indices ticker strip
 * (VN-Index, VN30, HNX-Index, UPCOM-Index) with responsive card sizing and mini sparklines.
 */
export function MarketIndexTicker({
  indices,
  selectedCode: _selectedCode,
  onSelectIndex,
}: MarketIndexTickerProps) {
  const { width: screenWidth } = useWindowDimensions();

  const cardWidth = useMemo(() => {
    const safeWidth = screenWidth > 0 ? screenWidth : 390;
    // Left padding (16) + 2 gaps (2 * 8 = 16) leaves space for 2 full cards + ~15% peek of the 3rd
    const computed = Math.floor((safeWidth - 32) / 2.15);
    return Math.max(150, Math.min(220, computed));
  }, [screenWidth]);

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.scrollContent}
    >
      {indices.map((idx) => (
        <MarketIndexCardItem
          key={idx.code}
          item={idx}
          cardWidth={cardWidth}
          onSelectIndex={onSelectIndex}
        />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  pressableWrap: {
    minHeight: touchTarget.minHeight,
  },
  card: {
    borderWidth: 1,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 3,
    position: 'relative',
    overflow: 'hidden',
  },
  flashOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  bottomMetricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    marginTop: 6,
  },
  bottomLeftText: {
    flexShrink: 1,
    fontSize: 11,
    lineHeight: 15,
    fontWeight: '700',
  },
  bottomRightText: {
    flexShrink: 1,
    textAlign: 'right',
    fontSize: 11,
    lineHeight: 15,
    fontWeight: '600',
  },
});
