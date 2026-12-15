import { Minus, TrendingDown, TrendingUp } from 'lucide-react-native';
import React from 'react';

import { Badge, BadgeText } from '../ui/badge';
import { HStack } from '../ui/hstack';
import {
  getPriceTonePair,
  resolvePriceTone,
  useMarketColors,
} from '../theme/marketColors';
import {
  NUMERIC_FONT_MULTIPLIER,
  tabularNumsStyle,
  typeScale,
} from '../theme/typography';
import type { PriceTone } from '../types/uiModels';
import { formatSignedPercent } from '../utils/format';

export interface PercentBadgeProps {
  percent: number | string | null | undefined;
  tone?: PriceTone;
  showIcon?: boolean;
  size?: 'sm' | 'md';
}

/**
 * Compact percentage change badge with directional icon and VN market tone.
 */
export function PercentBadge({
  percent,
  tone,
  showIcon = true,
  size = 'sm',
}: PercentBadgeProps) {
  const marketColors = useMarketColors();
  const numVal =
    percent !== null && percent !== undefined && percent !== ''
      ? Number(percent)
      : NaN;

  const resolvedTone: PriceTone =
    tone ??
    (Number.isFinite(numVal)
      ? numVal > 0
        ? 'up'
        : numVal < 0
          ? 'down'
          : 'ref'
      : 'neutral');

  const pair = getPriceTonePair(resolvedTone, marketColors);
  const iconSize = size === 'sm' ? 11 : 13;

  return (
    <Badge
      style={{
        backgroundColor: pair.bg,
        borderRadius: 6,
        paddingHorizontal: size === 'sm' ? 6 : 8,
        paddingVertical: size === 'sm' ? 2 : 4,
      }}
    >
      <HStack className="items-center gap-1">
        {showIcon ? (
          resolvedTone === 'up' || resolvedTone === 'ceil' ? (
            <TrendingUp size={iconSize} color={pair.text} />
          ) : resolvedTone === 'down' || resolvedTone === 'floor' ? (
            <TrendingDown size={iconSize} color={pair.text} />
          ) : (
            <Minus size={iconSize} color={pair.text} />
          )
        ) : null}
        <BadgeText
          style={[
            size === 'sm' ? typeScale.micro : typeScale.caption,
            tabularNumsStyle,
            { color: pair.text, fontWeight: '700', textTransform: 'none' },
          ]}
          numberOfLines={1}
          maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
        >
          {formatSignedPercent(percent)}
        </BadgeText>
      </HStack>
    </Badge>
  );
}
