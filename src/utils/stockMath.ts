import Big from 'big.js';
import type { ExchangeCode, LiveQuote, Quote } from '@/types';

export interface QuoteMetrics {
  close: string | null;
  baseline: string | null;
  change: string | null;
  changePercent: string | null;
  direction: 'up' | 'down' | 'flat' | 'none';
  baselineSource: 'refPrice' | 'open' | 'none';
}

export interface PriceBands {
  ceiling: string;
  floor: string;
  baseline: string;
}

const EXCHANGE_BAND_RATIOS: Record<string, string> = {
  HOSE: '0.07',
  HNX: '0.10',
  UPCOM: '0.15',
};

/**
 * Safely parses a decimal string or number into Big.js.
 */
export function safeBig(value: string | number | null | undefined): Big | null {
  if (value === null || value === undefined || value === '') {
    return null;
  }
  try {
    return new Big(value);
  } catch {
    return null;
  }
}

/**
 * Computes intraday or reference-based change & percentage using exact decimal arithmetic.
 * Prioritizes real VPBankS WS fields (`refPrice`, `priceChange`, `percentPriceChange`) when present;
 * otherwise falls back to `open` as the intraday baseline.
 */
export function computeQuoteMetrics(
  quote: LiveQuote | Quote | null | undefined
): QuoteMetrics {
  if (!quote) {
    return {
      close: null,
      baseline: null,
      change: null,
      changePercent: null,
      direction: 'none',
      baselineSource: 'none',
    };
  }

  const closeBig = safeBig(quote.close);
  if (!closeBig) {
    return {
      close: null,
      baseline: null,
      change: null,
      changePercent: null,
      direction: 'none',
      baselineSource: 'none',
    };
  }

  const live = quote as LiveQuote;
  const refBig = safeBig(live.refPrice);
  const openBig = safeBig(quote.open);
  const baselineBig = refBig ?? openBig;
  const baselineSource: 'refPrice' | 'open' | 'none' = refBig
    ? 'refPrice'
    : openBig
      ? 'open'
      : 'none';

  const explicitChange = safeBig(live.priceChange);
  const explicitPct = safeBig(live.percentPriceChange);

  let changeBig: Big | null = explicitChange;
  let pctBig: Big | null = explicitPct;

  if (!changeBig && baselineBig) {
    changeBig = closeBig.minus(baselineBig);
  }

  if (!pctBig && changeBig && baselineBig && !baselineBig.eq(0)) {
    pctBig = changeBig.div(baselineBig).times(100);
  }

  let direction: 'up' | 'down' | 'flat' | 'none' = 'none';
  if (changeBig) {
    if (changeBig.gt(0)) {
      direction = 'up';
    } else if (changeBig.lt(0)) {
      direction = 'down';
    } else {
      direction = 'flat';
    }
  }

  return {
    close: closeBig.toFixed(0),
    baseline: baselineBig ? baselineBig.toFixed(0) : null,
    change: changeBig ? changeBig.toFixed(0) : null,
    changePercent: pctBig ? pctBig.toFixed(2) : null,
    direction,
    baselineSource,
  };
}

/**
 * Computes simulated ceiling/floor bands in Mock/Seed mode when real WS ceiling/floor
 * are unavailable (HOSE +-7%, HNX +-10%, UPCOM +-15%).
 */
export function computeSimulatedBands(
  baselinePrice: string | number | null | undefined,
  exchangeCode: ExchangeCode
): PriceBands | null {
  const base = safeBig(baselinePrice);
  if (!base || base.lte(0)) {
    return null;
  }

  const ratioStr = EXCHANGE_BAND_RATIOS[exchangeCode] ?? '0.07';
  const ratio = new Big(ratioStr);
  const ceiling = base.times(new Big(1).plus(ratio)).round(0, Big.roundDown);
  const floor = base.times(new Big(1).minus(ratio)).round(0, Big.roundUp);

  return {
    ceiling: ceiling.toString(),
    floor: floor.toString(),
    baseline: base.toString(),
  };
}
