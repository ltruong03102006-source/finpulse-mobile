import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

interface WatchlistState {
  symbols: string[];
  notesBySymbol: Record<string, string>;
  addSymbol: (symbol: string) => void;
  removeSymbol: (symbol: string) => void;
  toggleWatchlist: (symbol: string) => void;
  isWatched: (symbol: string) => boolean;
  setNote: (symbol: string, note: string) => void;
}

export const useWatchlistStore = create<WatchlistState>()(
  persist(
    (set, get) => ({
      symbols: ['HOSE:VNM', 'HOSE:FPT'],
      notesBySymbol: {},
      addSymbol: (symbol) =>
        set((state) =>
          state.symbols.includes(symbol)
            ? state
            : { symbols: [...state.symbols, symbol] }
        ),
      removeSymbol: (symbol) =>
        set((state) => ({
          symbols: state.symbols.filter((item) => item !== symbol),
        })),
      toggleWatchlist: (symbol) => {
        const exists = get().symbols.includes(symbol);
        if (exists) {
          get().removeSymbol(symbol);
        } else {
          get().addSymbol(symbol);
        }
      },
      isWatched: (symbol) => get().symbols.includes(symbol),
      setNote: (symbol, note) =>
        set((state) => ({
          notesBySymbol: {
            ...state.notesBySymbol,
            [symbol]: note,
          },
        })),
    }),
    {
      name: 'finpulse-watchlist',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
