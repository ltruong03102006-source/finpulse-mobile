export interface ClosePriceSample {
  close: number;
}

export interface BollingerBandsResult {
  upper: Array<number | null>;
  middle: Array<number | null>;
  lower: Array<number | null>;
}

export interface MacdResult {
  macdLine: Array<number | null>;
  signalLine: Array<number | null>;
  histogram: Array<number | null>;
}

/**
 * Simple Moving Average over close prices.
 * Returns null for indices before enough history is available.
 */
export function calculateSMA<T extends ClosePriceSample>(
  candles: readonly T[],
  period = 20
): Array<number | null> {
  if (!Array.isArray(candles) || candles.length === 0 || period <= 0) {
    return candles ? candles.map(() => null) : [];
  }

  const out: Array<number | null> = Array(candles.length).fill(null);
  let rollingSum = 0;

  for (let i = 0; i < candles.length; i++) {
    const close = Number(candles[i]?.close);
    if (!Number.isFinite(close)) {
      rollingSum = 0;
      continue;
    }
    rollingSum += close;
    if (i >= period) {
      const leaving = Number(candles[i - period]?.close);
      if (Number.isFinite(leaving)) {
        rollingSum -= leaving;
      }
    }
    if (i >= period - 1) {
      out[i] = rollingSum / period;
    }
  }

  return out;
}

/**
 * Exponential Moving Average over close prices using SMA seed for the first period.
 */
export function calculateEMA<T extends ClosePriceSample>(
  candles: readonly T[],
  period = 12
): Array<number | null> {
  if (!Array.isArray(candles) || candles.length === 0 || period <= 0) {
    return candles ? candles.map(() => null) : [];
  }

  const out: Array<number | null> = Array(candles.length).fill(null);
  if (candles.length < period) {
    return out;
  }

  const k = 2 / (period + 1);
  let seedSum = 0;
  for (let i = 0; i < period; i++) {
    const c = Number(candles[i]?.close);
    if (!Number.isFinite(c)) return out;
    seedSum += c;
  }

  let prevEma = seedSum / period;
  out[period - 1] = prevEma;

  for (let i = period; i < candles.length; i++) {
    const close = Number(candles[i]?.close);
    if (!Number.isFinite(close)) continue;
    prevEma = close * k + prevEma * (1 - k);
    out[i] = prevEma;
  }

  return out;
}

/**
 * Bollinger Bands (middle SMA, upper/lower ± stdDevMultiplier * population standard deviation).
 */
export function calculateBollingerBands<T extends ClosePriceSample>(
  candles: readonly T[],
  period = 20,
  stdDevMultiplier = 2
): BollingerBandsResult {
  const len = Array.isArray(candles) ? candles.length : 0;
  const middle = calculateSMA(candles, period);
  const upper: Array<number | null> = Array(len).fill(null);
  const lower: Array<number | null> = Array(len).fill(null);

  if (len === 0 || period <= 0) {
    return { upper, middle, lower };
  }

  for (let i = period - 1; i < len; i++) {
    const mean = middle[i];
    if (mean === null) continue;

    let sqDiffSum = 0;
    for (let j = i - period + 1; j <= i; j++) {
      const diff = Number(candles[j].close) - mean;
      sqDiffSum += diff * diff;
    }
    const stdDev = Math.sqrt(sqDiffSum / period);
    upper[i] = mean + stdDevMultiplier * stdDev;
    lower[i] = mean - stdDevMultiplier * stdDev;
  }

  return { upper, middle, lower };
}

/**
 * Relative Strength Index (0–100) using Wilder's smoothing method.
 */
export function calculateRSI<T extends ClosePriceSample>(
  candles: readonly T[],
  period = 14
): Array<number | null> {
  const len = Array.isArray(candles) ? candles.length : 0;
  const out: Array<number | null> = Array(len).fill(null);

  if (len <= period || period <= 0) {
    return out;
  }

  let gainSum = 0;
  let lossSum = 0;

  for (let i = 1; i <= period; i++) {
    const delta = Number(candles[i].close) - Number(candles[i - 1].close);
    if (delta > 0) gainSum += delta;
    else if (delta < 0) lossSum += Math.abs(delta);
  }

  let avgGain = gainSum / period;
  let avgLoss = lossSum / period;

  const toRsi = (g: number, l: number) => {
    if (l === 0) return g === 0 ? 50 : 100;
    const rs = g / l;
    return 100 - 100 / (1 + rs);
  };

  out[period] = toRsi(avgGain, avgLoss);

  for (let i = period + 1; i < len; i++) {
    const delta = Number(candles[i].close) - Number(candles[i - 1].close);
    const gain = delta > 0 ? delta : 0;
    const loss = delta < 0 ? Math.abs(delta) : 0;
    avgGain = (avgGain * (period - 1) + gain) / period;
    avgLoss = (avgLoss * (period - 1) + loss) / period;
    out[i] = toRsi(avgGain, avgLoss);
  }

  return out;
}

/**
 * Moving Average Convergence Divergence (default 12, 26, 9).
 */
export function calculateMACD<T extends ClosePriceSample>(
  candles: readonly T[],
  fastPeriod = 12,
  slowPeriod = 26,
  signalPeriod = 9
): MacdResult {
  const len = Array.isArray(candles) ? candles.length : 0;
  const macdLine: Array<number | null> = Array(len).fill(null);
  const signalLine: Array<number | null> = Array(len).fill(null);
  const histogram: Array<number | null> = Array(len).fill(null);

  if (len === 0) {
    return { macdLine, signalLine, histogram };
  }

  const fastEma = calculateEMA(candles, fastPeriod);
  const slowEma = calculateEMA(candles, slowPeriod);

  const validIndices: number[] = [];
  for (let i = 0; i < len; i++) {
    const f = fastEma[i];
    const s = slowEma[i];
    if (f !== null && s !== null) {
      macdLine[i] = f - s;
      validIndices.push(i);
    }
  }

  if (validIndices.length < signalPeriod || signalPeriod <= 0) {
    return { macdLine, signalLine, histogram };
  }

  const k = 2 / (signalPeriod + 1);
  let seedSum = 0;
  for (let j = 0; j < signalPeriod; j++) {
    seedSum += macdLine[validIndices[j]] ?? 0;
  }

  let prevSignal = seedSum / signalPeriod;
  const firstSignalIdx = validIndices[signalPeriod - 1];
  signalLine[firstSignalIdx] = prevSignal;
  histogram[firstSignalIdx] = (macdLine[firstSignalIdx] ?? 0) - prevSignal;

  for (let j = signalPeriod; j < validIndices.length; j++) {
    const idx = validIndices[j];
    const macdVal = macdLine[idx] ?? 0;
    prevSignal = macdVal * k + prevSignal * (1 - k);
    signalLine[idx] = prevSignal;
    histogram[idx] = macdVal - prevSignal;
  }

  return { macdLine, signalLine, histogram };
}

/**
 * Simple Moving Average over candle volume (default 20-period Volume MA20).
 */
export function calculateVolumeSMA<T extends { volume: number }>(
  candles: readonly T[],
  period = 20
): Array<number | null> {
  if (!Array.isArray(candles) || candles.length === 0 || period <= 0) {
    return candles ? candles.map(() => null) : [];
  }

  const out: Array<number | null> = Array(candles.length).fill(null);
  let rollingSum = 0;

  for (let i = 0; i < candles.length; i++) {
    const vol = Number(candles[i]?.volume);
    const safeVol = Number.isFinite(vol) ? vol : 0;
    rollingSum += safeVol;

    if (i >= period) {
      const leaving = Number(candles[i - period]?.volume);
      rollingSum -= Number.isFinite(leaving) ? leaving : 0;
    }

    if (i >= period - 1) {
      out[i] = rollingSum / period;
    }
  }

  return out;
}
