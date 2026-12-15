import Big from 'big.js';
import type {
  ExchangeCode,
  OrderSide,
  OrderType,
  SessionPhase,
} from '../types/uiModels';

/**
 * Parameterized Vietnam stock exchange trading rules (HOSE / HNX / UPCOM).
 * Note: Verify tick-size tiers, daily price bands, valid session order types,
 * and fee/tax rates against the latest Exchange & brokerage regulations before production.
 */

export interface TickSizeRuleTier {
  maxPriceExclusive?: number;
  tickSize: number;
}

export interface ExchangeTradingRuleConfig {
  exchange: 'HOSE' | 'HNX' | 'UPCOM';
  dailyBandPercent: number;
  boardLotSize: number;
  oddLotMinQty: number;
  oddLotMaxQty: number;
  tickTiers: TickSizeRuleTier[];
  supportedOrderTypes: OrderType[];
}

export interface FeeTaxConfig {
  /** Brokerage commission percentage (e.g. 0.15 means 0.15%). */
  feeRatePercent: number;
  /** Personal income tax percentage applied on SELL proceeds (e.g. 0.1 means 0.1%). */
  sellTaxRatePercent: number;
  /** Minimum fee in VND if applicable (default 0). */
  minFeeVnd?: number;
}

export const DEFAULT_FEE_TAX_CONFIG: FeeTaxConfig = {
  feeRatePercent: 0.15,
  sellTaxRatePercent: 0.1,
  minFeeVnd: 0,
};

export const DEFAULT_EXCHANGE_RULES: Record<
  'HOSE' | 'HNX' | 'UPCOM',
  ExchangeTradingRuleConfig
> = {
  HOSE: {
    exchange: 'HOSE',
    dailyBandPercent: 7,
    boardLotSize: 100,
    oddLotMinQty: 1,
    oddLotMaxQty: 99,
    tickTiers: [
      { maxPriceExclusive: 10_000, tickSize: 10 },
      { maxPriceExclusive: 50_000, tickSize: 50 },
      { tickSize: 100 },
    ],
    supportedOrderTypes: ['LO', 'ATO', 'ATC', 'MP'],
  },
  HNX: {
    exchange: 'HNX',
    dailyBandPercent: 10,
    boardLotSize: 100,
    oddLotMinQty: 1,
    oddLotMaxQty: 99,
    tickTiers: [{ tickSize: 100 }],
    supportedOrderTypes: ['LO', 'ATC', 'MTL', 'MAK', 'MOK'],
  },
  UPCOM: {
    exchange: 'UPCOM',
    dailyBandPercent: 15,
    boardLotSize: 100,
    oddLotMinQty: 1,
    oddLotMaxQty: 99,
    tickTiers: [{ tickSize: 100 }],
    supportedOrderTypes: ['LO'],
  },
};

export function normalizeExchangeCode(
  exchange?: ExchangeCode | null
): 'HOSE' | 'HNX' | 'UPCOM' {
  const upper = String(exchange ?? 'HOSE').toUpperCase();
  if (upper === 'HNX') return 'HNX';
  if (upper === 'UPCOM') return 'UPCOM';
  return 'HOSE';
}

function toBigSafe(value: number | string | null | undefined): Big | null {
  if (value === null || value === undefined || value === '') return null;
  try {
    const b = new Big(value);
    return b.gte(0) ? b : null;
  } catch {
    return null;
  }
}

/**
 * Returns the valid price tick increment (in VND) for the given price and exchange.
 */
export function getTickSize(
  price: number | string | null | undefined,
  exchange?: ExchangeCode | null,
  rulesMap = DEFAULT_EXCHANGE_RULES
): number {
  const ex = normalizeExchangeCode(exchange);
  const config = rulesMap[ex];
  const parsed = toBigSafe(price);
  const numericPrice = parsed ? parsed.toNumber() : 0;

  for (const tier of config.tickTiers) {
    if (
      tier.maxPriceExclusive === undefined ||
      numericPrice < tier.maxPriceExclusive
    ) {
      return tier.tickSize;
    }
  }
  return config.tickTiers[config.tickTiers.length - 1]?.tickSize ?? 100;
}

/**
 * Rounds a price to a valid exchange tick size.
 */
export function roundToValidTick(
  price: number,
  exchange?: ExchangeCode | null,
  direction: 'nearest' | 'up' | 'down' = 'nearest',
  rulesMap = DEFAULT_EXCHANGE_RULES
): number {
  if (!Number.isFinite(price) || price <= 0) return 0;
  const tick = getTickSize(price, exchange, rulesMap);
  const bPrice = new Big(price);
  const bTick = new Big(tick);
  const ratio = bPrice.div(bTick);

  const roundedUnits =
    direction === 'up'
      ? ratio.round(0, Big.roundUp)
      : direction === 'down'
        ? ratio.round(0, Big.roundDown)
        : ratio.round(0, Big.roundHalfUp);

  return Math.max(tick, roundedUnits.times(bTick).toNumber());
}

/**
 * Steps a price up or down by `steps` ticks while handling HOSE tier boundaries
 * and clamping within optional `[floorPrice, ceilPrice]` bounds.
 */
export function stepPriceByTick(
  currentPrice: number,
  exchange: ExchangeCode | null | undefined,
  steps: number,
  bounds?: { floorPrice?: number | null; ceilPrice?: number | null },
  rulesMap = DEFAULT_EXCHANGE_RULES
): number {
  if (steps === 0) {
    return roundToValidTick(currentPrice, exchange, 'nearest', rulesMap);
  }

  let next =
    currentPrice > 0
      ? roundToValidTick(currentPrice, exchange, 'nearest', rulesMap)
      : getTickSize(0, exchange, rulesMap);

  const dir = steps > 0 ? 1 : -1;
  const count = Math.abs(steps);

  for (let i = 0; i < count; i++) {
    // When stepping down right on a HOSE tier boundary (e.g. 50,000 or 10,000),
    // evaluate tick size just below the boundary so 50,000 - 1 tick = 49,950.
    const probe = dir < 0 ? Math.max(0, next - 1) : next;
    const tick = getTickSize(probe, exchange, rulesMap);
    next = Math.max(tick, next + dir * tick);
  }

  if (bounds?.floorPrice && bounds.floorPrice > 0) {
    next = Math.max(bounds.floorPrice, next);
  }
  if (bounds?.ceilPrice && bounds.ceilPrice > 0) {
    next = Math.min(bounds.ceilPrice, next);
  }
  return next;
}

/**
 * Computes ceiling and floor prices from reference price & exchange band rules.
 */
export function computePriceBands(
  refPrice: number | string | null | undefined,
  exchange?: ExchangeCode | null,
  customBandPercent?: number,
  rulesMap = DEFAULT_EXCHANGE_RULES
): { ceiling: number; floor: number; bandPercent: number } | null {
  const ref = toBigSafe(refPrice);
  if (!ref || ref.lte(0)) return null;

  const ex = normalizeExchangeCode(exchange);
  const bandPercent = customBandPercent ?? rulesMap[ex].dailyBandPercent;
  const factor = new Big(bandPercent).div(100);

  const rawCeil = ref.times(new Big(1).plus(factor)).toNumber();
  const rawFloor = ref.times(new Big(1).minus(factor)).toNumber();

  return {
    ceiling: roundToValidTick(rawCeil, ex, 'down', rulesMap),
    floor: Math.max(10, roundToValidTick(rawFloor, ex, 'up', rulesMap)),
    bandPercent,
  };
}

/**
 * Returns valid order types for an exchange and optional current trading session.
 */
export function getValidOrderTypes(
  exchange?: ExchangeCode | null,
  session?: SessionPhase,
  rulesMap = DEFAULT_EXCHANGE_RULES
): OrderType[] {
  const ex = normalizeExchangeCode(exchange);
  const all = rulesMap[ex].supportedOrderTypes;
  if (!session) return all;

  if (ex === 'HOSE') {
    if (session === 'PRE' || session === 'ATO') return ['ATO', 'LO'];
    if (session === 'ATC') return ['ATC', 'LO'];
    if (session === 'CONTINUOUS' || session === 'BREAK') return ['LO', 'MP'];
    return ['LO'];
  }

  if (ex === 'HNX') {
    if (session === 'ATC') return ['ATC', 'LO'];
    if (session === 'CONTINUOUS' || session === 'BREAK') {
      return ['LO', 'MTL', 'MAK', 'MOK'];
    }
    return ['LO'];
  }

  return ['LO'];
}

export interface OrderQuantityValidation {
  valid: boolean;
  reason?: string;
}

export function validateOrderQuantity(
  quantity: number,
  mode: 'BOARD' | 'ODD_LOT' = 'BOARD',
  exchange?: ExchangeCode | null,
  rulesMap = DEFAULT_EXCHANGE_RULES
): OrderQuantityValidation {
  const ex = normalizeExchangeCode(exchange);
  const cfg = rulesMap[ex];

  if (!Number.isInteger(quantity) || quantity <= 0) {
    return { valid: false, reason: 'Khối lượng phải là số nguyên dương.' };
  }

  if (mode === 'ODD_LOT') {
    if (quantity < cfg.oddLotMinQty || quantity > cfg.oddLotMaxQty) {
      return {
        valid: false,
        reason: `Lệnh lô lẻ chỉ hỗ trợ từ ${cfg.oddLotMinQty} đến ${cfg.oddLotMaxQty} cổ phiếu.`,
      };
    }
    return { valid: true };
  }

  if (quantity < cfg.boardLotSize || quantity % cfg.boardLotSize !== 0) {
    return {
      valid: false,
      reason: `Khối lượng lô chẵn phải là bội số của ${cfg.boardLotSize} cổ phiếu.`,
    };
  }
  return { valid: true };
}

export function isPriceWithinBands(
  price: number,
  floorPrice?: number | null,
  ceilPrice?: number | null
): boolean {
  if (!Number.isFinite(price) || price <= 0) return false;
  if (floorPrice && floorPrice > 0 && price < floorPrice) return false;
  if (ceilPrice && ceilPrice > 0 && price > ceilPrice) return false;
  return true;
}

export interface EstimatedOrderCosts {
  grossValue: number;
  brokerageFee: number;
  sellTax: number;
  netTotal: number;
}

/**
 * Estimates gross value, brokerage commission, selling PIT tax, and net cash impact.
 */
export function estimateOrderCosts(params: {
  price: number;
  quantity: number;
  side: OrderSide;
  feeConfig?: FeeTaxConfig;
}): EstimatedOrderCosts {
  const { price, quantity, side, feeConfig = DEFAULT_FEE_TAX_CONFIG } = params;
  if (
    !Number.isFinite(price) ||
    !Number.isFinite(quantity) ||
    price <= 0 ||
    quantity <= 0
  ) {
    return { grossValue: 0, brokerageFee: 0, sellTax: 0, netTotal: 0 };
  }

  const gross = new Big(price).times(quantity);
  const rawFee = gross.times(feeConfig.feeRatePercent).div(100);
  const minFee = new Big(feeConfig.minFeeVnd ?? 0);
  const brokerageFeeBig = rawFee.lt(minFee) ? minFee : rawFee;

  const sellTaxBig =
    side === 'SELL'
      ? gross.times(feeConfig.sellTaxRatePercent).div(100)
      : new Big(0);

  const netBig =
    side === 'BUY'
      ? gross.plus(brokerageFeeBig)
      : gross.minus(brokerageFeeBig).minus(sellTaxBig);

  return {
    grossValue: Math.round(gross.toNumber()),
    brokerageFee: Math.round(brokerageFeeBig.toNumber()),
    sellTax: Math.round(sellTaxBig.toNumber()),
    netTotal: Math.max(0, Math.round(netBig.toNumber())),
  };
}
