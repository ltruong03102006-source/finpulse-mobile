import React from 'react';
import { ScrollView, StyleSheet } from 'react-native';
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
  formatVndAmount,
} from '../utils/format';

export type { MarketIndexItem };

export interface MarketIndexTickerProps {
  indices: MarketIndexItem[];
  selectedCode?: string;
  onSelectIndex?: (code: string) => void;
}

interface MarketIndexCardItemProps {
  item: MarketIndexItem;
  onSelectIndex?: (code: string) => void;
}

const MarketIndexCardItem = React.memo(function MarketIndexCardItem({
  item,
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
    onSelectIndex?.(item.code);
  };

  return (
    <Pressable
      onPress={handlePress}
      style={{ minHeight: touchTarget.minHeight }}
    >
      <Card
        style={[
          styles.card,
          {
            backgroundColor: tokens.bgSurface,
            borderColor: tokens.borderSubtle,
          },
        ]}
      >
        <Animated.View
          pointerEvents="none"
          style={[styles.flashOverlay, overlayAnimatedStyle]}
        />

        <HStack className="items-center justify-between gap-2">
          <VStack className="gap-0.5 flex-1">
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
                maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
              >
                {item.value.toFixed(2)}
              </Text>
            </PriceFlashCell>
          </VStack>

          {item.sparklinePoints && item.sparklinePoints.length > 0 ? (
            <SparklineMiniChart
              points={item.sparklinePoints}
              refPrice={item.refValue}
              width={52}
              height={26}
            />
          ) : null}
        </HStack>

        <HStack className="items-center justify-between gap-2 mt-1">
          <Text
            style={[
              typeScale.micro,
              tabularNumsStyle,
              { color: pair.text, fontWeight: '700' },
            ]}
            numberOfLines={1}
            maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
          >
            {`${formatSignedChange(item.change, { unit: 'thousand' })} (${formatSignedPercent(item.changePercent)})`}
          </Text>

          {item.tradingValueVnd !== undefined ? (
            <Text
              style={[
                typeScale.micro,
                tabularNumsStyle,
                { color: tokens.textMuted, fontWeight: '600' },
              ]}
              numberOfLines={1}
              maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
            >
              {formatVndAmount(item.tradingValueVnd, {
                compact: true,
                withSymbol: false,
              })}
            </Text>
          ) : null}
        </HStack>
      </Card>
    </Pressable>
  );
});

/**
 * Horizontally scrollable Vietnam market indices ticker strip
 * (VN-Index, VN30, HNX-Index, UPCOM-Index) with mini sparklines.
 */
export function MarketIndexTicker({
  indices,
  selectedCode: _selectedCode,
  onSelectIndex,
}: MarketIndexTickerProps) {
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
  card: {
    width: 176,
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: spacing.md,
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
});
