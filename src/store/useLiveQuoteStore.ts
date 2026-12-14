import { create } from 'zustand';
import type { LiveQuote, StreamConnectionState } from '@/types';

interface LiveQuoteState {
  quotesBySymbol: Record<string, LiveQuote>;
  streamState: StreamConnectionState;
  subscribedSymbols: string[];
  lastError: string | null;
  lastUpdatedAt: string | null;
  setStreamState: (state: StreamConnectionState, error?: string | null) => void;
  setSubscribedSymbols: (symbols: string[]) => void;
  upsertQuote: (quote: LiveQuote) => void;
  upsertManyQuotes: (quotes: LiveQuote[]) => void;
  clearLiveQuotes: () => void;
}

export const useLiveQuoteStore = create<LiveQuoteState>()((set) => ({
  quotesBySymbol: {},
  streamState: 'OFFLINE',
  subscribedSymbols: [],
  lastError: null,
  lastUpdatedAt: null,
  setStreamState: (streamState, error = null) =>
    set({
      streamState,
      lastError: error,
    }),
  setSubscribedSymbols: (subscribedSymbols) => set({ subscribedSymbols }),
  upsertQuote: (quote) =>
    set((state) => {
      const existing = state.quotesBySymbol[quote.symbol];
      if (
        existing &&
        existing.source === 'ws_live' &&
        quote.source === 'snapshot' &&
        existing.data_revision > quote.data_revision
      ) {
        return state;
      }
      const now = new Date().toISOString();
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
          existing.data_revision > quote.data_revision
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
  clearLiveQuotes: () =>
    set({
      quotesBySymbol: {},
      lastUpdatedAt: null,
    }),
}));
