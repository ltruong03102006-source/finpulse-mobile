import type { ThemePalette } from '@/theme/tokens';
import type { ExchangeCode, LiveQuote, Quote } from '@/types';
import { computeSimulatedBands, safeBig } from './stockMath';

export type StockPriceTone =
  | 'ceiling'
  | 'floor'
  | 'ref'
  | 'up'
  | 'down'
  | 'neutral';

export interface ResolveStockColorOptions {
  quote: LiveQuote | Quote | null | undefined;
  exchangeCode?: ExchangeCode;
  enableSimulatedBands?: boolean;
}

/**
 * Determines Vietnam stock board price tone:
 * - Prioritizes real VPBankS WS ceilingPrice / floorPrice / refPrice when available.
 * - Falls back to comparing `close` against `open` (Yellow/Green/Red), with optional
 *   simulated exchange bands (HOSE +-7%, HNX +-10%, UPCOM +-15%) in Mock/Seed mode.
 */
export function resolveStockPriceTone({
  quote,
  exchangeCode = 'HOSE',
  enableSimulatedBands = false,
}: ResolveStockColorOptions): StockPriceTone {
  if (!quote) {
    return 'neutral';
  }

  const close = safeBig(quote.close);
  if (!close) {
    return 'neutral';
  }

  const live = quote as LiveQuote;
  let ceiling = safeBig(live.ceilingPrice);
  let floor = safeBig(live.floorPrice);
  let baseline = safeBig(live.refPrice) ?? safeBig(quote.open);

  if ((!ceiling || !floor) && enableSimulatedBands && baseline) {
    const sim = computeSimulatedBands(baseline.toString(), exchangeCode);
    if (sim) {
      ceiling = ceiling ?? safeBig(sim.ceiling);
      floor = floor ?? safeBig(sim.floor);
    }
  }

  if (ceiling && close.gte(ceiling)) {
    return 'ceiling';
  }
  if (floor && close.lte(floor)) {
    return 'floor';
  }
  if (!baseline) {
    return 'neutral';
  }
  if (close.gt(baseline)) {
    return 'up';
  }
  if (close.lt(baseline)) {
    return 'down';
  }
  return 'ref';
}

/**
 * Maps a StockPriceTone to foreground & background colors from the active ThemePalette.
 */
export function getToneColors(
  tone: StockPriceTone,
  palette: ThemePalette
): { text: string; bg: string } {
  switch (tone) {
    case 'ceiling':
      return { text: palette.stock.ceiling, bg: palette.stock.ceilingBg };
    case 'floor':
      return { text: palette.stock.floor, bg: palette.stock.floorBg };
    case 'up':
      return { text: palette.stock.up, bg: palette.stock.upBg };
    case 'down':
      return { text: palette.stock.down, bg: palette.stock.downBg };
    case 'ref':
      return { text: palette.stock.ref, bg: palette.stock.refBg };
    default:
      return { text: palette.stock.neutral, bg: palette.bg.elevated };
  }
}
