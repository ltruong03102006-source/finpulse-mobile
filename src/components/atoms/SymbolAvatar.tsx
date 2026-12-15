import React, { useState } from 'react';

import { Avatar, AvatarFallbackText, AvatarImage } from '../ui/avatar';
import type { ExchangeCode } from '../types/uiModels';
import { extractShortTicker } from '../utils/format';

const AVATAR_TONES = [
  '#2563EB',
  '#7C3AED',
  '#0891B2',
  '#059669',
  '#D97706',
  '#DB2777',
] as const;

function hashCode(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i++) {
    hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export interface SymbolAvatarProps {
  symbol: string;
  logoUrl?: string | null;
  sector?: string;
  exchange?: ExchangeCode;
  size?: number;
}

/**
 * Stock ticker monogram avatar built on Gluestack Avatar with deterministic fallback color.
 */
export function SymbolAvatar({
  symbol,
  logoUrl,
  sector,
  exchange,
  size = 40,
}: SymbolAvatarProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const ticker = extractShortTicker(symbol).slice(0, 3).toUpperCase();
  const seed = `${sector ?? ''}:${exchange ?? ''}:${ticker}`;
  const accentHex = AVATAR_TONES[hashCode(seed) % AVATAR_TONES.length];

  const showImage = Boolean(logoUrl && !imageFailed);

  return (
    <Avatar
      style={{
        width: size,
        height: size,
        borderRadius: 10,
        backgroundColor: `${accentHex}22`,
        borderWidth: 1,
        borderColor: `${accentHex}55`,
      }}
    >
      {showImage ? (
        <AvatarImage
          source={{ uri: logoUrl ?? undefined }}
          onError={() => setImageFailed(true)}
          style={{ borderRadius: 10 }}
        />
      ) : (
        <AvatarFallbackText
          style={{
            color: accentHex,
            fontSize: size <= 34 ? 11 : 13,
            fontWeight: '800',
            letterSpacing: 0.4,
          }}
          numberOfLines={1}
          maxFontSizeMultiplier={1.15}
        >
          {ticker}
        </AvatarFallbackText>
      )}
    </Avatar>
  );
}
