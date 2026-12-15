import Big from 'big.js';
import type { PriceTone } from '../types/uiModels';
import { useUiThemeMode, type UiThemeMode } from './tokens';

export interface MarketColorPalette {
  ceil: string;
  floor: string;
  ref: string;
  up: string;
  down: string;
  neutral: string;
  ceilBg: string;
  floorBg: string;
  refBg: string;
  upBg: string;
  downBg: string;
  neutralBg: string;
  flashUpBg: string;
  flashDownBg: string;
  buyPrimary: string;
  sellPrimary: string;
  hose: string;
  hnx: string;
  upcom: string;
}

export const DARK_MARKET_COLORS: MarketColorPalette = {
  ceil: '#C084FC',
  floor: '#22D3EE',
  ref: '#FACC15',
  up: '#22C55E',
  down: '#F87171',
  neutral: '#94A3B8',
  ceilBg: 'rgba(192, 132, 252, 0.16)',
  floorBg: 'rgba(34, 211, 238, 0.16)',
  refBg: 'rgba(250, 204, 21, 0.16)',
  upBg: 'rgba(34, 197, 94, 0.16)',
  downBg: 'rgba(248, 113, 113, 0.16)',
  neutralBg: 'rgba(148, 163, 184, 0.14)',
  flashUpBg: 'rgba(34, 197, 94, 0.28)',
  flashDownBg: 'rgba(248, 113, 113, 0.28)',
  buyPrimary: '#16A34A',
  sellPrimary: '#DC2626',
  hose: '#3B82F6',
  hnx: '#A855F7',
  upcom: '#F59E0B',
};

export const LIGHT_MARKET_COLORS: MarketColorPalette = {
  ceil: '#9333EA',
  floor: '#0891B2',
  ref: '#CA8A04',
  up: '#16A34A',
  down: '#DC2626',
  neutral: '#64748B',
  ceilBg: 'rgba(147, 51, 234, 0.12)',
  floorBg: 'rgba(8, 145, 178, 0.12)',
  refBg: 'rgba(202, 138, 4, 0.12)',
  upBg: 'rgba(22, 163, 74, 0.12)',
  downBg: 'rgba(220, 38, 38, 0.12)',
  neutralBg: 'rgba(100, 116, 139, 0.12)',
  flashUpBg: 'rgba(22, 163, 74, 0.22)',
  flashDownBg: 'rgba(220, 38, 38, 0.22)',
  buyPrimary: '#15803D',
  sellPrimary: '#B91C1C',
  hose: '#2563EB',
  hnx: '#7C3AED',
  upcom: '#D97706',
};

export function getMarketColors(mode: UiThemeMode): MarketColorPalette {
  return mode === 'light' ? LIGHT_MARKET_COLORS : DARK_MARKET_COLORS;
}

export function useMarketColors(): MarketColorPalette {
  const mode = useUiThemeMode();
  return getMarketColors(mode);
}

function toBigOrNull(value: number | string | null | undefined): Big | null {
  if (value === null || value === undefined || value === '') {
    return null;
  }
  try {
    const b = new Big(value);
    return b;
  } catch {
    return null;
  }
}

/**
 * Resolves the Vietnam stock board 5-color semantic tone from price vs reference/ceiling/floor.
 */
export function resolvePriceTone(
  price: number | string | null | undefined,
  refPrice: number | string | null | undefined,
  ceilPrice?: number | string | null,
  floorPrice?: number | string | null
): PriceTone {
  const p = toBigOrNull(price);
  if (!p || p.lte(0)) {
    return 'neutral';
  }

  const ceil = toBigOrNull(ceilPrice);
  if (ceil && ceil.gt(0) && p.gte(ceil)) {
    return 'ceil';
  }

  const floor = toBigOrNull(floorPrice);
  if (floor && floor.gt(0) && p.lte(floor)) {
    return 'floor';
  }

  const ref = toBigOrNull(refPrice);
  if (!ref || ref.lte(0)) {
    return 'neutral';
  }

  if (p.eq(ref)) {
    return 'ref';
  }
  return p.gt(ref) ? 'up' : 'down';
}

export function getPriceTonePair(
  tone: PriceTone,
  colors: MarketColorPalette
): { text: string; bg: string } {
  switch (tone) {
    case 'ceil':
      return { text: colors.ceil, bg: colors.ceilBg };
    case 'floor':
      return { text: colors.floor, bg: colors.floorBg };
    case 'ref':
      return { text: colors.ref, bg: colors.refBg };
    case 'up':
      return { text: colors.up, bg: colors.upBg };
    case 'down':
      return { text: colors.down, bg: colors.downBg };
    default:
      return { text: colors.neutral, bg: colors.neutralBg };
  }
}
