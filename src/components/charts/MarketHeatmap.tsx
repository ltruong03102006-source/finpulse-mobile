import React, { useMemo, useState } from 'react';
import { LayoutChangeEvent, Pressable, StyleSheet, View } from 'react-native';

import { Text } from '../ui/text';
import { useMarketColors } from '../theme/marketColors';
import { radius, spacing, useSemanticTokens } from '../theme/tokens';
import {
  NUMERIC_FONT_MULTIPLIER,
  TEXT_FONT_MULTIPLIER,
  tabularNumsStyle,
  typeScale,
} from '../theme/typography';
import { formatSignedPercent } from '../utils/format';

export interface HeatmapTile {
  symbol: string;
  ticker: string;
  weight: number;
  changePercent: number;
  isCeiling?: boolean;
  isFloor?: boolean;
}

export interface MarketHeatmapProps {
  items: HeatmapTile[];
  height?: number;
  onSelectSymbol?: (symbol: string) => void;
}

interface ComputedRect {
  item: HeatmapTile;
  x: number;
  y: number;
  w: number;
  h: number;
}

function buildBinaryTreemap(
  items: HeatmapTile[],
  x: number,
  y: number,
  w: number,
  h: number
): ComputedRect[] {
  if (items.length === 0 || w <= 1 || h <= 1) return [];
  if (items.length === 1) {
    return [{ item: items[0], x, y, w, h }];
  }

  const totalWeight = items.reduce((sum, i) => sum + Math.max(0.01, i.weight), 0);
  let acc = 0;
  let splitIdx = 1;
  for (let i = 0; i < items.length - 1; i++) {
    acc += Math.max(0.01, items[i].weight);
    splitIdx = i + 1;
    if (acc >= totalWeight * 0.48) break;
  }

  const leftItems = items.slice(0, splitIdx);
  const rightItems = items.slice(splitIdx);
  const leftRatio =
    leftItems.reduce((sum, i) => sum + Math.max(0.01, i.weight), 0) /
    totalWeight;

  if (w >= h) {
    const leftW = w * leftRatio;
    return [
      ...buildBinaryTreemap(leftItems, x, y, leftW, h),
      ...buildBinaryTreemap(rightItems, x + leftW, y, w - leftW, h),
    ];
  }

  const topH = h * leftRatio;
  return [
    ...buildBinaryTreemap(leftItems, x, y, w, topH),
    ...buildBinaryTreemap(rightItems, x, y + topH, w, h - topH),
  ];
}

/**
 * Interactive Treemap heatmap sizing tiles by capitalization/liquidity
 * and coloring cells across VN 5-color + strong-move tiers.
 */
export function MarketHeatmap({
  items,
  height = 240,
  onSelectSymbol,
}: MarketHeatmapProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();
  const [width, setWidth] = useState(320);

  const handleLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0) setWidth(w);
  };

  const rects = useMemo(() => {
    const sorted = [...items]
      .filter((i) => i.weight > 0)
      .sort((a, b) => b.weight - a.weight);
    return buildBinaryTreemap(sorted, 0, 0, width, height);
  }, [items, width, height]);

  const resolveTileBg = (item: HeatmapTile) => {
    if (item.isCeiling || item.changePercent >= 6.5) return marketColors.ceil;
    if (item.isFloor || item.changePercent <= -6.5) return marketColors.floor;
    if (item.changePercent > 0.05) return marketColors.up;
    if (item.changePercent < -0.05) return marketColors.down;
    return marketColors.ref;
  };

  if (items.length === 0) {
    return (
      <View
        style={[
          styles.empty,
          {
            height,
            backgroundColor: tokens.bgElevated,
            borderColor: tokens.borderSubtle,
          },
        ]}
      >
        <Text
          style={[typeScale.caption, { color: tokens.textMuted }]}
          maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
        >
          Chưa có dữ liệu bản đồ nhiệt
        </Text>
      </View>
    );
  }

  return (
    <View
      onLayout={handleLayout}
      style={[
        styles.container,
        {
          height,
          backgroundColor: tokens.bgPrimary,
          borderColor: tokens.borderSubtle,
        },
      ]}
    >
      {rects.map(({ item, x, y, w, h }) => {
        const bg = resolveTileBg(item);
        const showTicker = w >= 42 && h >= 28;
        const showPct = w >= 54 && h >= 44;

        return (
          <Pressable
            key={item.symbol}
            onPress={() => onSelectSymbol?.(item.symbol)}
            style={[
              styles.tile,
              {
                left: x + 1,
                top: y + 1,
                width: Math.max(0, w - 2),
                height: Math.max(0, h - 2),
                backgroundColor: bg,
                borderColor: tokens.bgPrimary,
              },
            ]}
          >
            {showTicker ? (
              <Text
                style={[
                  typeScale.caption,
                  { color: '#FFFFFF', fontWeight: '800', textAlign: 'center' },
                ]}
                numberOfLines={1}
                maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
              >
                {item.ticker}
              </Text>
            ) : null}
            {showPct ? (
              <Text
                style={[
                  typeScale.micro,
                  tabularNumsStyle,
                  { color: '#FFFFFF', fontWeight: '700', textAlign: 'center' },
                ]}
                numberOfLines={1}
                maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
              >
                {formatSignedPercent(item.changePercent)}
              </Text>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    position: 'relative',
    borderRadius: radius.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  tile: {
    position: 'absolute',
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 2,
  },
  empty: {
    borderRadius: radius.lg,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
  },
});
