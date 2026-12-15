import React from 'react';
import { StyleSheet } from 'react-native';

import { HStack } from '../ui/hstack';
import { Pressable } from '../ui/pressable';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { PercentBadge } from '../atoms/PercentBadge';
import { ExchangeTag } from '../atoms/SignalTag';
import { SparklineMiniChart } from '../charts/SparklineMiniChart';
import { PriceText } from '../market/PriceText';
import { PriceFlashCell } from '../motion/PriceFlashCell';
import { resolvePriceTone } from '../theme/marketColors';
import { spacing, touchTarget, useSemanticTokens } from '../theme/tokens';
import {
  NUMERIC_FONT_MULTIPLIER,
  TEXT_FONT_MULTIPLIER,
  tabularNumsStyle,
  typeScale,
} from '../theme/typography';
import type { TickerRowData } from '../types/uiModels';
import { formatCompactVolume } from '../utils/format';

export interface WatchlistRowProps {
  item: TickerRowData;
  onPress?: (symbol: string) => void;
}

function toOptNum(v: string | number | null | undefined): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

/**
 * Standardized 3-column mobile trading watchlist row:
 * Left: Symbol + ExchangeTag + 1-line company name
 * Center: SparklineMiniChart
 * Right: PriceFlashCell + PriceText + PercentBadge + compact volume
 */
export const WatchlistRow = React.memo(
  function WatchlistRow({ item, onPress }: WatchlistRowProps) {
    const tokens = useSemanticTokens();
    const tone = resolvePriceTone(
      item.price,
      item.refPrice,
      item.ceilPrice,
      item.floorPrice
    );

    return (
      <Pressable
        onPress={() => onPress?.(item.symbol)}
        style={({ pressed }) => [
          styles.row,
          {
            backgroundColor: pressed ? tokens.bgElevated : tokens.bgSurface,
            borderBottomColor: tokens.borderSubtle,
          },
        ]}
      >
        {/* Left column */}
        <VStack className="flex-1 gap-0.5 pr-2">
          <HStack className="items-center gap-1.5">
            <Text
              style={[
                typeScale.subtitle,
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
            style={[typeScale.caption, { color: tokens.textSecondary }]}
            numberOfLines={1}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            {item.companyName}
          </Text>
        </VStack>

        {/* Middle column */}
        <SparklineMiniChart
          points={item.sparklinePoints ?? []}
          refPrice={toOptNum(item.refPrice)}
          ceilPrice={toOptNum(item.ceilPrice)}
          floorPrice={toOptNum(item.floorPrice)}
          width={64}
          height={28}
        />

        {/* Right column */}
        <VStack className="items-end gap-0.5 ml-2" style={{ minWidth: 92 }}>
          <PriceFlashCell value={item.price} previousValue={item.previousPrice}>
            <PriceText
              price={item.price}
              refPrice={item.refPrice}
              ceilPrice={item.ceilPrice}
              floorPrice={item.floorPrice}
              variant="body"
              weight="800"
            />
          </PriceFlashCell>

          <HStack className="items-center gap-1.5">
            <PercentBadge percent={item.changePercent} tone={tone} size="sm" />
            {item.volume !== null && item.volume !== undefined ? (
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
            ) : null}
          </HStack>
        </VStack>
      </Pressable>
    );
  },
  (prev, next) =>
    prev.onPress === next.onPress &&
    prev.item.symbol === next.item.symbol &&
    prev.item.price === next.item.price &&
    prev.item.previousPrice === next.item.previousPrice &&
    prev.item.changePercent === next.item.changePercent &&
    prev.item.volume === next.item.volume &&
    prev.item.sparklinePoints === next.item.sparklinePoints
);

const styles = StyleSheet.create({
  row: {
    minHeight: touchTarget.minHeight + 24,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
