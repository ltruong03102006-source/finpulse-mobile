import type { LiveQuote, OhlcvBar } from '@/types';

export type TechnicalSignalType = 'MUA' | 'BÁN' | 'THEO DÕI';

export interface TechnicalAnalysisResult {
  latestClose: number | null;
  ma20: number | null;
  rsi14: number | null;
  volumeRatio: number | null;
  signal: TechnicalSignalType;
  reasons: string[];
  barCount: number;
}

/**
 * Simple Moving Average over the last `period` closing prices.
 */
export function computeSma(closes: number[], period = 20): number | null {
  if (closes.length < period || period <= 0) {
    return null;
  }
  const slice = closes.slice(-period);
  const sum = slice.reduce((acc, v) => acc + v, 0);
  return sum / period;
}

/**
 * Relative Strength Index (Wilder's RSI-14) computed from closing prices.
 */
export function computeRsi(closes: number[], period = 14): number | null {
  if (closes.length <= period || period <= 0) {
    return null;
  }

  let avgGain = 0;
  let avgLoss = 0;

  for (let i = 1; i <= period; i++) {
    const diff = closes[i] - closes[i - 1];
    if (diff >= 0) {
      avgGain += diff;
    } else {
      avgLoss += Math.abs(diff);
    }
  }

  avgGain /= period;
  avgLoss /= period;

  for (let i = period + 1; i < closes.length; i++) {
    const diff = closes[i] - closes[i - 1];
    const gain = diff >= 0 ? diff : 0;
    const loss = diff < 0 ? Math.abs(diff) : 0;
    avgGain = (avgGain * (period - 1) + gain) / period;
    avgLoss = (avgLoss * (period - 1) + loss) / period;
  }

  if (avgLoss === 0) {
    return 100;
  }
  const rs = avgGain / avgLoss;
  return 100 - 100 / (1 + rs);
}

/**
 * Volume spike ratio comparing the latest session volume against the prior N-bar average.
 */
export function computeVolumeSpikeRatio(
  volumes: number[],
  lookback = 20
): number | null {
  if (volumes.length < 2) {
    return null;
  }
  const latestVol = volumes[volumes.length - 1];
  const history = volumes.slice(
    Math.max(0, volumes.length - 1 - lookback),
    volumes.length - 1
  );
  if (history.length === 0) {
    return null;
  }
  const avg = history.reduce((acc, v) => acc + v, 0) / history.length;
  if (avg <= 0) {
    return null;
  }
  return latestVol / avg;
}

/**
 * Dynamically derives MA20, RSI(14), Volume Spike, and an actionable signal
 * directly from OHLCV history merged with the latest live quote.
 */
export function deriveTechnicalSignal(
  bars: OhlcvBar[],
  liveQuote?: LiveQuote | null
): TechnicalAnalysisResult {
  const series = bars
    .map((b) => ({
      date: b.session_date,
      close: Number(b.close),
      volume: Number(b.volume),
    }))
    .filter((x) => Number.isFinite(x.close) && Number.isFinite(x.volume));

  if (liveQuote) {
    const liveClose = Number(liveQuote.close);
    const liveVol = Number(liveQuote.volume);
    const liveDate = (liveQuote.bar_start || new Date().toISOString()).slice(
      0,
      10
    );
    if (Number.isFinite(liveClose) && liveClose > 0) {
      const idx = series.findIndex((s) => s.date === liveDate);
      if (idx >= 0) {
        series[idx] = {
          date: liveDate,
          close: liveClose,
          volume: Number.isFinite(liveVol) ? liveVol : series[idx].volume,
        };
      } else {
        series.push({
          date: liveDate,
          close: liveClose,
          volume: Number.isFinite(liveVol) ? liveVol : 0,
        });
      }
    }
  }

  if (series.length === 0) {
    return {
      latestClose: null,
      ma20: null,
      rsi14: null,
      volumeRatio: null,
      signal: 'THEO DÕI',
      reasons: ['Chưa có dữ liệu lịch sử giao dịch để tính chỉ báo kỹ thuật.'],
      barCount: 0,
    };
  }

  const closes = series.map((s) => s.close);
  const volumes = series.map((s) => s.volume);
  const latestClose = closes[closes.length - 1];

  const ma20 = computeSma(closes, 20);
  const rsi14 = computeRsi(closes, 14);
  const volumeRatio = computeVolumeSpikeRatio(volumes, 20);

  const reasons: string[] = [];
  let bullishPoints = 0;
  let bearishPoints = 0;

  if (ma20 !== null) {
    if (latestClose >= ma20) {
      bullishPoints += 1;
      reasons.push('Giá duy trì trên đường MA20');
    } else {
      bearishPoints += 1;
      reasons.push('Giá nằm dưới đường MA20');
    }
  }

  if (rsi14 !== null) {
    if (rsi14 <= 35) {
      bullishPoints += 2;
      reasons.push(`RSI(14) vùng quá bán (${rsi14.toFixed(1)})`);
    } else if (rsi14 >= 75) {
      bearishPoints += 2;
      reasons.push(`RSI(14) vùng quá mua (${rsi14.toFixed(1)})`);
    } else if (rsi14 >= 50) {
      bullishPoints += 1;
      reasons.push(`RSI(14) động lượng tích cực (${rsi14.toFixed(1)})`);
    } else {
      reasons.push(`RSI(14) trung tính (${rsi14.toFixed(1)})`);
    }
  }

  if (volumeRatio !== null && volumeRatio >= 1.25) {
    reasons.push(`Thanh khoản đột biến ${volumeRatio.toFixed(2)}x TB20`);
    if (ma20 !== null && latestClose >= ma20) {
      bullishPoints += 1;
    } else if (ma20 !== null && latestClose < ma20) {
      bearishPoints += 1;
    }
  }

  if (reasons.length === 0) {
    reasons.push(
      series.length === 1
        ? 'Hiện mới ghi nhận 1 phiên giao dịch — cần tối thiểu 15 phiên để tính RSI(14) và 20 phiên để tính MA20.'
        : `Hiện mới có ${series.length} phiên giao dịch — cần tối thiểu 15 phiên để tính RSI(14) và 20 phiên để tính MA20.`
    );
  }

  let signal: TechnicalSignalType = 'THEO DÕI';
  if (bullishPoints >= 2 && bearishPoints === 0) {
    signal = 'MUA';
  } else if (bearishPoints >= 2 && bullishPoints === 0) {
    signal = 'BÁN';
  }

  return {
    latestClose,
    ma20,
    rsi14,
    volumeRatio,
    signal,
    reasons,
    barCount: series.length,
  };
}
