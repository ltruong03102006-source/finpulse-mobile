import React from 'react';

import { Badge, BadgeText } from '../ui/badge';
import { useMarketColors } from '../theme/marketColors';
import { useSemanticTokens } from '../theme/tokens';
import { TEXT_FONT_MULTIPLIER, typeScale } from '../theme/typography';
import type { ExchangeCode, SignalAction } from '../types/uiModels';

export interface SignalTagProps {
  action: SignalAction;
  size?: 'sm' | 'md';
}

const SIGNAL_LABELS: Record<SignalAction, string> = {
  BUY: 'MUA',
  SELL: 'BÁN',
  HOLD: 'NẮM GIỮ',
  WATCH: 'THEO DÕI',
};

/**
 * Actionable technical/research signal badge (BUY / SELL / HOLD / WATCH).
 */
export function SignalTag({ action, size = 'md' }: SignalTagProps) {
  const marketColors = useMarketColors();
  const tokens = useSemanticTokens();

  const colors =
    action === 'BUY'
      ? { fg: marketColors.up, bg: marketColors.upBg }
      : action === 'SELL'
        ? { fg: marketColors.down, bg: marketColors.downBg }
        : action === 'HOLD'
          ? { fg: tokens.brand, bg: tokens.brandSoft }
          : { fg: marketColors.ref, bg: marketColors.refBg };

  return (
    <Badge
      style={{
        backgroundColor: colors.bg,
        borderRadius: 9999,
        paddingHorizontal: size === 'sm' ? 8 : 10,
        paddingVertical: size === 'sm' ? 3 : 4,
      }}
    >
      <BadgeText
        style={[
          size === 'sm' ? typeScale.micro : typeScale.caption,
          { color: colors.fg, fontWeight: '700' },
        ]}
        numberOfLines={1}
        maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
      >
        {SIGNAL_LABELS[action]}
      </BadgeText>
    </Badge>
  );
}

export interface ExchangeTagProps {
  exchange: ExchangeCode;
}

/**
 * Exchange indicator badge (HOSE / HNX / UPCOM) using semantic market colors.
 */
export function ExchangeTag({ exchange }: ExchangeTagProps) {
  const marketColors = useMarketColors();
  const color =
    exchange === 'HOSE'
      ? marketColors.hose
      : exchange === 'HNX'
        ? marketColors.hnx
        : exchange === 'UPCOM'
          ? marketColors.upcom
          : marketColors.neutral;

  return (
    <Badge
      style={{
        backgroundColor: `${color}22`,
        borderRadius: 6,
        paddingHorizontal: 6,
        paddingVertical: 2,
      }}
    >
      <BadgeText
        style={[typeScale.micro, { color, fontWeight: '700' }]}
        numberOfLines={1}
        maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
      >
        {exchange || 'N/A'}
      </BadgeText>
    </Badge>
  );
}
