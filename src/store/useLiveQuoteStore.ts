import { create } from 'zustand';
import type { LiveQuote, StreamConnectionState } from '@/types';

const MAX_RECENT_LOGS = 20;

interface LiveQuoteState {
  quotesBySymbol: Record<string, LiveQuote>;
  streamState: StreamConnectionState;
  restMode: 'LIVE_REST' | 'FALLBACK_MOCK';
  restNotice: string | null;
  subscribedSymbols: string[];
  lastError: string | null;
  lastUpdatedAt: string | null;
  tickCount: number;
  wsTickCount: number;
  lastTickAt: string | null;
  recentLogs: string[];
  setStreamState: (state: StreamConnectionState, error?: string | null) => void;
  setRestStatus: (
    restMode: 'LIVE_REST' | 'FALLBACK_MOCK',
    restNotice?: string | null
  ) => void;
  setSubscribedSymbols: (symbols: string[]) => void;
  upsertQuote: (quote: LiveQuote, options?: { countAsTick?: boolean }) => void;
  upsertManyQuotes: (quotes: LiveQuote[]) => void;
  appendLog: (line: string) => void;
  resetTickStats: () => void;
  clearLiveQuotes: () => void;
}

function formatLogTime(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

export const useLiveQuoteStore = create<LiveQuoteState>()((set) => ({
  quotesBySymbol: {},
  streamState: 'OFFLINE',
  restMode: 'FALLBACK_MOCK',
  restNotice: null,
  subscribedSymbols: [],
  lastError: null,
  lastUpdatedAt: null,
  tickCount: 0,
  wsTickCount: 0,
  lastTickAt: null,
  recentLogs: [],
  setStreamState: (streamState, error = null) =>
    set({
      streamState,
      lastError: error,
    }),
  setRestStatus: (restMode, restNotice = null) =>
    set({
      restMode,
      restNotice,
    }),
  setSubscribedSymbols: (subscribedSymbols) => set({ subscribedSymbols }),
  upsertQuote: (quote, options = {}) =>
    set((state) => {
      const { countAsTick = true } = options;
      const existing = state.quotesBySymbol[quote.symbol];
      if (
        existing &&
        existing.source === 'ws_live' &&
        quote.source === 'snapshot' &&
        existing.data_revision >= quote.data_revision
      ) {
        return state;
      }
      const now = new Date().toISOString();
      const nextTickCount = countAsTick ? state.tickCount + 1 : state.tickCount;
      const nextWsTickCount =
        countAsTick && quote.source === 'ws_live'
          ? state.wsTickCount + 1
          : state.wsTickCount;

      return {
        quotesBySymbol: {
          ...state.quotesBySymbol,
          [quote.symbol]: {
            ...existing,
            ...quote,
            updatedAt: quote.updatedAt ?? now,
          },
        },
        lastUpdatedAt: now,
        tickCount: nextTickCount,
        wsTickCount: nextWsTickCount,
        lastTickAt: countAsTick ? now : state.lastTickAt,
      };
    }),
  upsertManyQuotes: (quotes) =>
    set((state) => {
      if (quotes.length === 0) {
        return state;
      }
      const next = { ...state.quotesBySymbol };
      const now = new Date().toISOString();
      for (const quote of quotes) {
        const existing = next[quote.symbol];
        if (
          existing &&
          existing.source === 'ws_live' &&
          quote.source === 'snapshot' &&
          existing.data_revision >= quote.data_revision
        ) {
          continue;
        }
        next[quote.symbol] = {
          ...existing,
          ...quote,
          updatedAt: quote.updatedAt ?? now,
        };
      }
      return {
        quotesBySymbol: next,
        lastUpdatedAt: now,
      };
    }),
  appendLog: (line) =>
    set((state) => ({
      recentLogs: [`[${formatLogTime()}] ${line}`, ...state.recentLogs].slice(
        0,
        MAX_RECENT_LOGS
      ),
    })),
  resetTickStats: () =>
    set({
      tickCount: 0,
      wsTickCount: 0,
      lastTickAt: null,
    }),
  clearLiveQuotes: () =>
    set({
      quotesBySymbol: {},
      lastUpdatedAt: null,
      tickCount: 0,
      wsTickCount: 0,
      lastTickAt: null,
      recentLogs: [],
    }),
}));
