import { ChevronDown, ChevronUp } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { Card } from '../ui/card';
import { HStack } from '../ui/hstack';
import { Pressable } from '../ui/pressable';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { PriceText } from './PriceText';
import { useMarketColors } from '../theme/marketColors';
import { radius, spacing, touchTarget, useSemanticTokens } from '../theme/tokens';
import {
  NUMERIC_FONT_MULTIPLIER,
  TEXT_FONT_MULTIPLIER,
  tabularNumsStyle,
  typeScale,
} from '../theme/typography';
import type { OrderBookData, OrderBookLevel, OrderSide } from '../types/uiModels';
import { formatCompactVolume } from '../utils/format';

export interface OrderBookWidgetProps {
  data: OrderBookData;
  refPrice?: number | string | null;
  ceilPrice?: number | string | null;
  floorPrice?: number | string | null;
  defaultLevels?: 3 | 10;
  variant?: 'card' | 'flat';
  onSelectPrice?: (price: number, side: OrderSide) => void;
}

function DepthBar({
  ratio,
  color,
  align,
}: {
  ratio: number;
  color: string;
  align: 'left' | 'right';
}) {
  const widthPct = useSharedValue(Math.max(0, Math.min(1, ratio)) * 100);

  useEffect(() => {
    widthPct.value = withTiming(Math.max(0, Math.min(1, ratio)) * 100, {
      duration: 220,
    });
  }, [ratio, widthPct]);

  const animStyle = useAnimatedStyle(() => ({
    width: `${widthPct.value}%`,
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.depthBar,
        align === 'right' ? { right: 0 } : { left: 0 },
        { backgroundColor: color },
        animStyle,
      ]}
    />
  );
}

/**
 * Interactive 3-level (expandable to 10-level) Vietnam Order Book widget
 * with UI-thread volume depth bars, 5-color pricing, and tap-to-fill callback.
 */
export function OrderBookWidget({
  data,
  refPrice,
  ceilPrice,
  floorPrice,
  defaultLevels = 3,
  variant = 'card',
  onSelectPrice,
}: OrderBookWidgetProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();
  const [expanded, setExpanded] = useState(defaultLevels === 10);

  const levelCount = expanded ? 10 : 3;
  const bids = data.bids.slice(0, levelCount);
  const asks = data.asks.slice(0, levelCount);
  const rowsCount = Math.max(bids.length, asks.length, 3);

  const maxVol = Math.max(
    1,
    ...bids.map((b) => Number(b.volume) || 0),
    ...asks.map((a) => Number(a.volume) || 0)
  );

  const renderCell = (
    level: OrderBookLevel | undefined,
    side: OrderSide
  ) => {
    const volNum = level ? Number(level.volume) || 0 : 0;
    const priceNum = level ? Number(level.price) || 0 : 0;
    const ratio = maxVol > 0 ? volNum / maxVol : 0;
    const depthColor =
      side === 'BUY' ? marketColors.upBg : marketColors.downBg;

    const isBuy = side === 'BUY';

    return (
      <Pressable
        disabled={!level || priceNum <= 0}
        onPress={() => {
          if (level && priceNum > 0) {
            onSelectPrice?.(priceNum, side);
          }
        }}
        style={styles.bookCell}
      >
        <DepthBar
          ratio={ratio}
          color={depthColor}
          align={isBuy ? 'right' : 'left'}
        />
        {isBuy ? (
          <HStack className="items-center justify-between w-full px-2">
            <Text
              style={[
                typeScale.caption,
                tabularNumsStyle,
                { color: tokens.textSecondary, fontWeight: '600' },
              ]}
              numberOfLines={1}
              maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
            >
              {level ? formatCompactVolume(level.volume) : '--'}
            </Text>
            <PriceText
              price={level?.price}
              refPrice={refPrice}
              ceilPrice={ceilPrice}
              floorPrice={floorPrice}
              toneOverride={level?.tone}
              variant="bodySmall"
              weight="800"
            />
          </HStack>
        ) : (
          <HStack className="items-center justify-between w-full px-2">
            <PriceText
              price={level?.price}
              refPrice={refPrice}
              ceilPrice={ceilPrice}
              floorPrice={floorPrice}
              toneOverride={level?.tone}
              variant="bodySmall"
              weight="800"
            />
            <Text
              style={[
                typeScale.caption,
                tabularNumsStyle,
                { color: tokens.textSecondary, fontWeight: '600' },
              ]}
              numberOfLines={1}
              maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
            >
              {level ? formatCompactVolume(level.volume) : '--'}
            </Text>
          </HStack>
        )}
      </Pressable>
    );
  };

  const isFlat = variant === 'flat';

  const body = (
    <VStack className="gap-2">
      <HStack className="items-center justify-between">
        <Text
          style={[
            typeScale.caption,
            { color: tokens.textSecondary, fontWeight: '700' },
          ]}
          maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
        >
          SỔ LỆNH ĐỐI ỨNG
        </Text>

        <Pressable
          onPress={() => setExpanded((v) => !v)}
          style={styles.expandBtn}
        >
          <HStack className="items-center gap-1">
            <Text
              style={[
                typeScale.micro,
                { color: tokens.brand, fontWeight: '700' },
              ]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              {expanded ? 'Thu gọn 3 giá' : 'Mở rộng 10 giá'}
            </Text>
            {expanded ? (
              <ChevronUp size={14} color={tokens.brand} />
            ) : (
              <ChevronDown size={14} color={tokens.brand} />
            )}
          </HStack>
        </Pressable>
      </HStack>

      <HStack
        style={
          isFlat
            ? [
                styles.flatHeaderRow,
                { borderBottomColor: tokens.borderSubtle },
              ]
            : undefined
        }
        className="items-center"
      >
        <HStack className="flex-1 justify-between px-2">
          <Text style={[typeScale.micro, { color: tokens.textMuted }]}>
            KL Mua
          </Text>
          <Text style={[typeScale.micro, { color: marketColors.up, fontWeight: '700' }]}>
            Giá Mua
          </Text>
        </HStack>
        <HStack className="flex-1 justify-between px-2">
          <Text style={[typeScale.micro, { color: marketColors.down, fontWeight: '700' }]}>
            Giá Bán
          </Text>
          <Text style={[typeScale.micro, { color: tokens.textMuted }]}>
            KL Bán
          </Text>
        </HStack>
      </HStack>

      <VStack className={isFlat ? 'gap-0' : 'gap-1'}>
        {Array.from({ length: rowsCount }).map((_, idx) => (
          <HStack
            key={idx}
            className="gap-1"
            style={
              isFlat && idx < rowsCount - 1
                ? [
                    styles.flatBookRow,
                    { borderBottomColor: tokens.borderSubtle },
                  ]
                : undefined
            }
          >
            {renderCell(bids[idx], 'BUY')}
            {renderCell(asks[idx], 'SELL')}
          </HStack>
        ))}
      </VStack>
    </VStack>
  );

  if (isFlat) {
    return body;
  }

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
      {body}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.md,
  },
  flatHeaderRow: {
    paddingBottom: spacing.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  flatBookRow: {
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  expandBtn: {
    minHeight: touchTarget.minHeight - 12,
    paddingHorizontal: spacing.xs,
    justifyContent: 'center',
  },
  bookCell: {
    flex: 1,
    minHeight: touchTarget.minHeight - 6,
    borderRadius: radius.sm,
    overflow: 'hidden',
    position: 'relative',
    justifyContent: 'center',
  },
  depthBar: {
    position: 'absolute',
    top: 0,
    bottom: 0,
  },
});
