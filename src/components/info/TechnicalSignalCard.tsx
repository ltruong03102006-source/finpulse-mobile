import { Activity } from 'lucide-react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import { Card } from '../ui/card';
import { HStack } from '../ui/hstack';
import { Pressable } from '../ui/pressable';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { MetricTile } from '../atoms/MetricTile';
import { ExchangeTag, SignalTag } from '../atoms/SignalTag';
import { SymbolAvatar } from '../atoms/SymbolAvatar';
import { useMarketColors } from '../theme/marketColors';
import { radius, spacing, touchTarget, useSemanticTokens } from '../theme/tokens';
import {
  NUMERIC_FONT_MULTIPLIER,
  TEXT_FONT_MULTIPLIER,
  tabularNumsStyle,
  typeScale,
} from '../theme/typography';
import type { TechnicalSignalCardData } from '../types/uiModels';
import { extractShortTicker, formatStockPrice } from '../utils/format';

export interface TechnicalSignalCardProps {
  data: TechnicalSignalCardData;
  variant?: 'card' | 'flat';
  onPress?: () => void;
}

/**
 * Technical analysis summary card displaying MA20, RSI(14), volume spike ratio,
 * actionable SignalTag, and supporting analytical bullet reasons.
 */
export function TechnicalSignalCard({
  data,
  variant = 'card',
  onPress,
}: TechnicalSignalCardProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();

  const rsiColor =
    data.rsi14 !== null && data.rsi14 <= 35
      ? marketColors.up
      : data.rsi14 !== null && data.rsi14 >= 75
        ? marketColors.down
        : tokens.textPrimary;

  const volColor =
    data.volumeRatio !== null && data.volumeRatio >= 1.25
      ? tokens.brand
      : tokens.textPrimary;

  const isFlat = variant === 'flat';

  const metricsRow = isFlat ? (
    <HStack
      style={[
        styles.flatMetricsRow,
        {
          borderTopColor: tokens.borderSubtle,
          borderBottomColor: tokens.borderSubtle,
        },
      ]}
    >
      {[
        {
          key: 'ma20',
          label: 'MA20',
          value:
            data.ma20 !== null ? formatStockPrice(Math.round(data.ma20)) : '--',
          color: tokens.textPrimary,
        },
        {
          key: 'rsi14',
          label: 'RSI (14)',
          value: data.rsi14 !== null ? data.rsi14.toFixed(1) : '--',
          color: rsiColor,
        },
        {
          key: 'volRatio',
          label: 'KL / TB20',
          value:
            data.volumeRatio !== null ? `${data.volumeRatio.toFixed(2)}x` : '--',
          color: volColor,
        },
      ].map((m, idx) => (
        <VStack
          key={m.key}
          style={[
            styles.flatMetricCol,
            idx > 0
              ? {
                  borderLeftWidth: StyleSheet.hairlineWidth,
                  borderLeftColor: tokens.borderSubtle,
                  paddingLeft: spacing.sm,
                }
              : undefined,
          ]}
        >
          <Text
            style={[typeScale.micro, { color: tokens.textMuted, fontWeight: '600' }]}
            numberOfLines={1}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            {m.label}
          </Text>
          <Text
            style={[
              typeScale.bodySmall,
              tabularNumsStyle,
              { color: m.color, fontWeight: '800' },
            ]}
            numberOfLines={1}
            maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
          >
            {m.value}
          </Text>
        </VStack>
      ))}
    </HStack>
  ) : (
    <HStack className="gap-2">
      <VStack className="flex-1">
        <MetricTile
          label="MA20"
          value={
            data.ma20 !== null ? formatStockPrice(Math.round(data.ma20)) : '--'
          }
        />
      </VStack>
      <VStack className="flex-1">
        <MetricTile
          label="RSI (14)"
          value={data.rsi14 !== null ? data.rsi14.toFixed(1) : '--'}
          valueColor={rsiColor}
        />
      </VStack>
      <VStack className="flex-1">
        <MetricTile
          label="KL / TB20"
          value={
            data.volumeRatio !== null ? `${data.volumeRatio.toFixed(2)}x` : '--'
          }
          valueColor={volColor}
        />
      </VStack>
    </HStack>
  );

  const innerContent = (
    <VStack className="gap-3">
        <HStack className="items-center justify-between gap-2">
          {data.symbol ? (
            <HStack className="items-center gap-2.5 flex-1">
              <SymbolAvatar
                symbol={data.symbol}
                exchange={data.exchange ?? 'HOSE'}
                size={36}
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
                    {extractShortTicker(data.symbol)}
                  </Text>
                  <ExchangeTag exchange={data.exchange ?? 'HOSE'} />
                </HStack>
                {data.companyName ? (
                  <Text
                    style={[typeScale.caption, { color: tokens.textSecondary }]}
                    numberOfLines={1}
                    maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                  >
                    {data.companyName}
                  </Text>
                ) : null}
              </VStack>
            </HStack>
          ) : (
            <HStack className="items-center gap-1.5 flex-1">
              <Activity size={16} color={tokens.brand} />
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
                {`CHỈ BÁO KỸ THUẬT (${data.barCount} PHIÊN)`}
              </Text>
            </HStack>
          )}

          <SignalTag action={data.action} size="md" />
        </HStack>

        {metricsRow}

        <VStack className="gap-1">
          {data.reasons.map((reason, idx) => (
            <Text
              key={idx}
              style={[typeScale.caption, { color: tokens.textSecondary }]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              {`• ${reason}`}
            </Text>
          ))}
        </VStack>
      </VStack>
  );

  const cardBody = isFlat ? (
    <VStack style={styles.flatWrap}>{innerContent}</VStack>
  ) : (
    <Card
      style={[
        styles.card,
        {
          backgroundColor: tokens.bgSurface,
          borderColor: tokens.borderSubtle,
        },
      ]}
    >
      {innerContent}
    </Card>
  );

  if (onPress) {
    return (
      <Pressable onPress={onPress} style={{ minHeight: touchTarget.minHeight }}>
        {cardBody}
      </Pressable>
    );
  }
  return cardBody;
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: radius.xl,
    padding: spacing.lg,
  },
  flatWrap: {
    paddingVertical: spacing.md,
  },
  flatMetricsRow: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
  },
  flatMetricCol: {
    flex: 1,
    gap: 2,
  },
});
