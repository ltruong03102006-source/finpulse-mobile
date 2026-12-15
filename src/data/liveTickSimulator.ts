import type {
  MatchedTradeTick,
  TickerRowData,
} from '@/components/types/uiModels';
import {
  computePriceBands,
  stepPriceByTick,
} from '@/components/utils/vnMarketRules';

import { MOCK_TICKER_ROWS } from './uiKit/marketMocks';
import { MOCK_TIME_AND_SALES_BY_SYMBOL } from './uiKit/tradingMocks';

export interface LiveTickUpdateEvent {
  symbol: string;
  prevPrice: number;
  nextPrice: number;
  tradeTick: MatchedTradeTick;
  updatedTicker: TickerRowData;
  tickers: TickerRowData[];
  tradesBySymbol: Record<string, MatchedTradeTick[]>;
}

export type LiveTickListener = (events: LiveTickUpdateEvent[]) => void;

export interface LiveTickSimulatorOptions {
  initialTickers?: TickerRowData[];
  initialTradesBySymbol?: Record<string, MatchedTradeTick[]>;
  intervalMs?: number;
  symbolsPerTick?: number;
  maxTradesPerSymbol?: number;
}

function formatCurrentHms(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

function toFiniteNumber(val: string | number | null | undefined): number | null {
  if (val === null || val === undefined || val === '') return null;
  const n = Number(val);
  return Number.isFinite(n) ? n : null;
}

/**
 * Pure TypeScript after-hours market tick simulator.
 * Updates prices by +/- 1..2 valid Vietnam exchange tick steps within [floorPrice, ceilPrice]
 * every 500ms (configurable) and appends matched Time & Sales ticks.
 */
export class LiveTickSimulator {
  private readonly initialTickers: TickerRowData[];
  private readonly initialTradesBySymbol: Record<string, MatchedTradeTick[]>;
  private readonly intervalMs: number;
  private readonly symbolsPerTick: number;
  private readonly maxTradesPerSymbol: number;

  private tickers: TickerRowData[] = [];
  private tradesBySymbol: Record<string, MatchedTradeTick[]> = {};
  private listeners = new Set<LiveTickListener>();
  private timer: ReturnType<typeof setInterval> | null = null;
  private seq = 0;

  constructor(options: LiveTickSimulatorOptions = {}) {
    this.initialTickers = (options.initialTickers ?? MOCK_TICKER_ROWS).map(
      (item) => ({
        ...item,
        sparklinePoints: item.sparklinePoints ? [...item.sparklinePoints] : undefined,
      })
    );
    this.initialTradesBySymbol = options.initialTradesBySymbol ?? MOCK_TIME_AND_SALES_BY_SYMBOL;
    this.intervalMs = options.intervalMs ?? 500;
    this.symbolsPerTick = Math.max(1, options.symbolsPerTick ?? 2);
    this.maxTradesPerSymbol = Math.max(20, options.maxTradesPerSymbol ?? 40);

    this.reset();
  }

  reset(): void {
    this.tickers = this.initialTickers.map((item) => ({
      ...item,
      sparklinePoints: item.sparklinePoints ? [...item.sparklinePoints] : undefined,
    }));
    const clonedTrades: Record<string, MatchedTradeTick[]> = {};
    for (const [sym, list] of Object.entries(this.initialTradesBySymbol)) {
      clonedTrades[sym] = list.map((t) => ({ ...t }));
    }
    this.tradesBySymbol = clonedTrades;
    this.seq = 0;
  }

  isRunning(): boolean {
    return this.timer !== null;
  }

  getTickers(): TickerRowData[] {
    return this.tickers;
  }

  getTrades(symbol: string): MatchedTradeTick[] {
    return this.tradesBySymbol[symbol] ?? [];
  }

  subscribe(listener: LiveTickListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  start(): void {
    if (this.timer !== null) return;
    this.timer = setInterval(() => {
      this.stepOnce();
    }, this.intervalMs);
  }

  stop(): void {
    if (this.timer === null) return;
    clearInterval(this.timer);
    this.timer = null;
  }

  stepOnce(): LiveTickUpdateEvent[] {
    const eligibleIndices = this.tickers
      .map((item, idx) => ({ item, idx }))
      .filter(({ item }) => {
        const p = toFiniteNumber(item.price);
        return p !== null && p > 0;
      });

    if (eligibleIndices.length === 0) return [];

    const chosenIndices = new Set<number>();
    const pickCount = Math.min(this.symbolsPerTick, eligibleIndices.length);
    for (let i = 0; i < pickCount; i++) {
      const pick =
        eligibleIndices[Math.floor(Math.random() * eligibleIndices.length)];
      chosenIndices.add(pick.idx);
    }

    const events: LiveTickUpdateEvent[] = [];
    const nextTickers = [...this.tickers];
    const nextTradesMap = { ...this.tradesBySymbol };

    for (const idx of chosenIndices) {
      const current = nextTickers[idx];
      const currentPrice = toFiniteNumber(current.price);
      if (currentPrice === null || currentPrice <= 0) continue;

      const refPrice = toFiniteNumber(current.refPrice) ?? currentPrice;
      const computedBands = computePriceBands(refPrice, current.exchange);
      const ceilPrice =
        toFiniteNumber(current.ceilPrice) ?? computedBands?.ceiling ?? null;
      const floorPrice =
        toFiniteNumber(current.floorPrice) ?? computedBands?.floor ?? null;

      // Pick +/- 1 or 2 valid exchange steps; reverse gently if pinned at ceiling/floor
      const stepMagnitude = Math.random() < 0.72 ? 1 : 2;
      let direction = Math.random() < 0.52 ? 1 : -1;
      if (ceilPrice !== null && currentPrice >= ceilPrice) direction = -1;
      if (floorPrice !== null && currentPrice <= floorPrice) direction = 1;

      const nextPrice = stepPriceByTick(
        currentPrice,
        current.exchange,
        direction * stepMagnitude,
        { floorPrice, ceilPrice }
      );

      const tradeVol = (Math.floor(Math.random() * 25) + 1) * 100;
      const prevVol = toFiniteNumber(current.volume) ?? 0;
      const nextVol = prevVol + tradeVol;
      const change = nextPrice - refPrice;
      const changePercent =
        refPrice > 0 ? Number(((change / refPrice) * 100).toFixed(2)) : 0;

      const prevPoints = current.sparklinePoints ?? [currentPrice];
      const nextSparkline = [...prevPoints, nextPrice].slice(-16);

      const updatedTicker: TickerRowData = {
        ...current,
        previousPrice: currentPrice,
        price: nextPrice,
        change,
        changePercent,
        volume: nextVol,
        sparklinePoints: nextSparkline,
      };
      nextTickers[idx] = updatedTicker;

      this.seq += 1;
      const tradeTick: MatchedTradeTick = {
        id: `sim-${current.symbol}-${this.seq}`,
        time: formatCurrentHms(),
        price: nextPrice,
        volume: tradeVol,
        side: nextPrice >= currentPrice ? 'M' : 'B',
      };

      const prevList = nextTradesMap[current.symbol] ?? [];
      nextTradesMap[current.symbol] = [tradeTick, ...prevList].slice(
        0,
        this.maxTradesPerSymbol
      );

      events.push({
        symbol: current.symbol,
        prevPrice: currentPrice,
        nextPrice,
        tradeTick,
        updatedTicker,
        tickers: nextTickers,
        tradesBySymbol: nextTradesMap,
      });
    }

    this.tickers = nextTickers;
    this.tradesBySymbol = nextTradesMap;

    if (events.length > 0) {
      for (const listener of this.listeners) {
        listener(events);
      }
    }

    return events;
  }
}

export function createLiveTickSimulator(
  options?: LiveTickSimulatorOptions
): LiveTickSimulator {
  return new LiveTickSimulator(options);
}

export const liveTickSimulator = new LiveTickSimulator();
