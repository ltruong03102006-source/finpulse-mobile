import { Star } from 'lucide-react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import { HStack } from '../ui/hstack';
import { Pressable } from '../ui/pressable';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { PriceBadge } from '../atoms/PriceBadge';
import { ExchangeTag } from '../atoms/SignalTag';
import { SymbolAvatar } from '../atoms/SymbolAvatar';
import { SparklineMiniChart } from '../charts/SparklineMiniChart';
import { PriceFlashCell } from '../motion/PriceFlashCell';
import { useMarketColors } from '../theme/marketColors';
import { spacing, touchTarget, useSemanticTokens } from '../theme/tokens';
import {
  NUMERIC_FONT_MULTIPLIER,
  TEXT_FONT_MULTIPLIER,
  tabularNumsStyle,
  typeScale,
} from '../theme/typography';
import type { TickerRowData } from '../types/uiModels';
import { formatCompactVolume } from '../utils/format';

export const TICKER_ROW_HEIGHT = 76;

export interface TickerRowProps {
  item: TickerRowData;
  showSparklineSlot?: boolean;
  onPress?: (symbol: string) => void;
  onToggleWatchlist?: (symbol: string) => void;
}

function toOptionalNumber(val: string | number | null | undefined): number | null {
  if (val === null || val === undefined || val === '') return null;
  const n = Number(val);
  return Number.isFinite(n) ? n : null;
}

/**
 * Memoized stock ticker row for market board and watchlist lists.
 * Integrates UI-thread PriceFlashCell and SparklineMiniChart while enforcing
 * >= 44pt touch targets and tabular-nums alignment.
 */
export const TickerRow = React.memo(
  function TickerRow({
    item,
    showSparklineSlot = false,
    onPress,
    onToggleWatchlist,
  }: TickerRowProps) {
    const tokens = useSemanticTokens();
    const marketColors = useMarketColors();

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
        <SymbolAvatar
          symbol={item.symbol}
          sector={item.sector}
          exchange={item.exchange}
          size={40}
        />

        <VStack className="flex-1 gap-0.5">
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
            {item.volume !== null && item.volume !== undefined ? (
              <Text
                style={[
                  typeScale.micro,
                  tabularNumsStyle,
                  { color: tokens.textMuted },
                ]}
                numberOfLines={1}
                maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
              >
                {`KL ${formatCompactVolume(item.volume)}`}
              </Text>
            ) : null}
          </HStack>

          <Text
            style={[typeScale.caption, { color: tokens.textSecondary }]}
            numberOfLines={1}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            {item.companyName}
          </Text>
        </VStack>

        {showSparklineSlot ? (
          item.sparkline ? (
            item.sparkline
          ) : (
            <SparklineMiniChart
              points={item.sparklinePoints ?? []}
              refPrice={toOptionalNumber(item.refPrice)}
              ceilPrice={toOptionalNumber(item.ceilPrice)}
              floorPrice={toOptionalNumber(item.floorPrice)}
              width={60}
              height={28}
            />
          )
        ) : null}

        <PriceFlashCell
          value={item.price}
          previousValue={item.previousPrice}
        >
          <PriceBadge
            price={item.price}
            refPrice={item.refPrice}
            ceilPrice={item.ceilPrice}
            floorPrice={item.floorPrice}
            change={item.change}
            changePercent={item.changePercent}
            size="sm"
            align="right"
          />
        </PriceFlashCell>

        {onToggleWatchlist ? (
          <Pressable
            onPress={() => onToggleWatchlist(item.symbol)}
            style={styles.starBtn}
            accessibilityLabel={`Theo dõi ${item.ticker}`}
          >
            <Star
              size={18}
              color={item.isWatched ? marketColors.ref : tokens.textMuted}
              fill={item.isWatched ? marketColors.ref : 'transparent'}
            />
          </Pressable>
        ) : null}
      </Pressable>
    );
  },
  (prev, next) =>
    prev.showSparklineSlot === next.showSparklineSlot &&
    prev.onPress === next.onPress &&
    prev.onToggleWatchlist === next.onToggleWatchlist &&
    prev.item.symbol === next.item.symbol &&
    prev.item.price === next.item.price &&
    prev.item.previousPrice === next.item.previousPrice &&
    prev.item.change === next.item.change &&
    prev.item.changePercent === next.item.changePercent &&
    prev.item.volume === next.item.volume &&
    prev.item.refPrice === next.item.refPrice &&
    prev.item.isWatched === next.item.isWatched &&
    prev.item.sparklinePoints === next.item.sparklinePoints &&
    prev.item.sparkline === next.item.sparkline
);

const styles = StyleSheet.create({
  row: {
    minHeight: TICKER_ROW_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    gap: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  starBtn: {
    minWidth: touchTarget.minWidth,
    minHeight: touchTarget.minHeight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -spacing.sm,
  },
});
