import { create } from 'zustand';
import type {
  ExchangeCode,
  InstrumentSortField,
  SortDirection,
} from '@/types';

interface FilterState {
  searchQuery: string;
  exchange: ExchangeCode | 'ALL';
  sector: string | 'ALL';
  hasQuoteOnly: boolean;
  sortBy: InstrumentSortField;
  sortDir: SortDirection;
  setSearchQuery: (q: string) => void;
  setExchange: (exchange: ExchangeCode | 'ALL') => void;
  setSector: (sector: string | 'ALL') => void;
  setHasQuoteOnly: (hasQuoteOnly: boolean) => void;
  setSort: (sortBy: InstrumentSortField, sortDir?: SortDirection) => void;
  resetFilters: () => void;
}

const DEFAULT_FILTERS = {
  searchQuery: '',
  exchange: 'ALL' as const,
  sector: 'ALL' as const,
  hasQuoteOnly: false,
  sortBy: 'symbol' as InstrumentSortField,
  sortDir: 'asc' as SortDirection,
};

export const useFilterStore = create<FilterState>()((set) => ({
  ...DEFAULT_FILTERS,
  setSearchQuery: (searchQuery) => set({ searchQuery }),
  setExchange: (exchange) => set({ exchange }),
  setSector: (sector) => set({ sector }),
  setHasQuoteOnly: (hasQuoteOnly) => set({ hasQuoteOnly }),
  setSort: (sortBy, sortDir) =>
    set((state) => ({
      sortBy,
      sortDir:
        sortDir ??
        (state.sortBy === sortBy && state.sortDir === 'asc' ? 'desc' : 'asc'),
    })),
  resetFilters: () => set({ ...DEFAULT_FILTERS }),
}));
