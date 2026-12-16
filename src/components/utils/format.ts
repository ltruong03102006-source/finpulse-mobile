import Big from 'big.js';
import type { ExchangeCode } from '../types/uiModels';

function toBigSafe(value: number | string | null | undefined): Big | null {
  if (value === null || value === undefined || value === '') {
    return null;
  }
  try {
    return new Big(value);
  } catch {
    return null;
  }
}

export function extractShortTicker(symbol: string): string {
  const idx = symbol.indexOf(':');
  return idx >= 0 ? symbol.slice(idx + 1) : symbol;
}

export function parseQualifiedSymbol(symbol: string): {
  exchange: ExchangeCode | '';
  ticker: string;
} {
  const idx = symbol.indexOf(':');
  if (idx < 0) {
    return { exchange: '', ticker: symbol };
  }
  return {
    exchange: symbol.slice(0, idx) as ExchangeCode,
    ticker: symbol.slice(idx + 1),
  };
}

/**
 * Formats a stock price safely. Supports VND integers (e.g. 68600 -> "68,600")
 * and thousand-VND board units (e.g. 68.6 -> "68.60" when `unit === 'thousand'`).
 */
export function formatStockPrice(
  value: number | string | null | undefined,
  options: { unit?: 'vnd' | 'thousand'; fallback?: string } = {}
): string {
  const { unit = 'vnd', fallback = '--' } = options;
  const num = toBigSafe(value);
  if (!num) {
    return fallback;
  }

  if (unit === 'thousand') {
    return num.toFixed(2);
  }

  const fixed = num.round(0).toFixed(0);
  return fixed.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/**
 * Formats an integer/decimal VND monetary amount with optional currency suffix.
 */
export function formatVndAmount(
  value: number | string | null | undefined,
  options: { withSymbol?: boolean; compact?: boolean; fallback?: string } = {}
): string {
  const { withSymbol = true, compact = false, fallback = '--' } = options;
  const num = toBigSafe(value);
  if (!num) {
    return fallback;
  }

  if (compact) {
    const abs = num.abs().toNumber();
    const sign = num.lt(0) ? '-' : '';
    if (abs >= 1e9) {
      return `${sign}${(abs / 1e9).toFixed(2)} tỷ${withSymbol ? ' đ' : ''}`;
    }
    if (abs >= 1e6) {
      return `${sign}${(abs / 1e6).toFixed(2)} tr${withSymbol ? ' đ' : ''}`;
    }
  }

  const absFixed = num.abs().round(0).toFixed(0);
  const grouped = absFixed.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const sign = num.lt(0) ? '-' : '';
  return `${sign}${grouped}${withSymbol ? ' đ' : ''}`;
}

/**
 * Formats trading volume concisely using K / M / B suffixes.
 */
export function formatCompactVolume(
  value: number | string | null | undefined,
  fallback = '--'
): string {
  const big = toBigSafe(value);
  if (!big) {
    return fallback;
  }
  const num = big.toNumber();
  if (!Number.isFinite(num)) {
    return fallback;
  }
  const abs = Math.abs(num);
  if (abs >= 1e9) {
    return `${(num / 1e9).toFixed(2)}B`;
  }
  if (abs >= 1e6) {
    return `${(num / 1e6).toFixed(2)}M`;
  }
  if (abs >= 1e3) {
    return `${(num / 1e3).toFixed(1)}K`;
  }
  return Math.round(num).toString();
}

function stripTrailingZeros(fixedStr: string): string {
  return fixedStr.replace(/\.?0+$/, '');
}

/**
 * Formats chart right-axis and Volume HUD values concisely:
 * 0 -> '0', >=1e9 -> '1.2b', >=1e6 -> '5m', >=1e3 (volume) -> '500k',
 * prices <1M keep thousands separators ('20,000' or '1,284.62').
 */
export function formatCompactAxisValue(
  value: number | string | null | undefined,
  isVolume = false,
  options: { decimalsForPrice?: boolean; fallback?: string } = {}
): string {
  const { decimalsForPrice = false, fallback = '--' } = options;
  const big = toBigSafe(value);
  if (!big) {
    return fallback;
  }
  const n = big.toNumber();
  if (!Number.isFinite(n)) {
    return fallback;
  }
  if (n === 0 || Math.abs(n) < 1e-9) {
    return '0';
  }
  const abs = Math.abs(n);
  if (abs >= 1_000_000_000) {
    return `${stripTrailingZeros((n / 1e9).toFixed(2))}b`;
  }
  if (abs >= 1_000_000) {
    return `${stripTrailingZeros((n / 1e6).toFixed(2))}m`;
  }
  if (isVolume) {
    if (abs >= 1_000) {
      return `${stripTrailingZeros((n / 1e3).toFixed(1))}k`;
    }
    return String(Math.round(n));
  }
  if (decimalsForPrice || abs < 500) {
    const fixed = n.toFixed(2);
    const [intPart, decPart] = fixed.split('.');
    return `${intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}.${decPart}`;
  }
  return Math.round(n).toLocaleString('en-US');
}

export function formatSignedChange(
  value: number | string | null | undefined,
  options: { unit?: 'vnd' | 'thousand'; fallback?: string } = {}
): string {
  const { unit = 'vnd', fallback = '--' } = options;
  const num = toBigSafe(value);
  if (!num) {
    return fallback;
  }
  if (num.eq(0)) {
    return unit === 'thousand' ? '0.00' : '0';
  }
  const formatted = formatStockPrice(num.abs().toString(), { unit });
  return num.gt(0) ? `+${formatted}` : `-${formatted}`;
}

export function formatSignedPercent(
  value: number | string | null | undefined,
  fallback = '--'
): string {
  const num = toBigSafe(value);
  if (!num) {
    return fallback;
  }
  const prefix = num.gt(0) ? '+' : '';
  return `${prefix}${num.toFixed(2)}%`;
}

export function formatDateVi(
  value: string | null | undefined,
  fallback = 'Chưa công bố'
): string {
  if (!value) {
    return fallback;
  }
  const datePart = value.slice(0, 10);
  const parts = datePart.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return value;
}

export function formatPriceBasisLabel(basis: string | null | undefined): string {
  if (!basis || basis === 'unadjusted') {
    return 'Giá chưa điều chỉnh';
  }
  if (basis === 'adjusted') {
    return 'Giá đã điều chỉnh';
  }
  return basis;
}
