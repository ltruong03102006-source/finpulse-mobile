import {
  useInfiniteQuery,
  useQuery,
  type InfiniteData,
} from '@tanstack/react-query';
import { useEffect } from 'react';

import { marketDataService } from '@/services/marketDataService';
import { useLiveQuoteStore, useScenarioStore } from '@/store';
import type {
  CorporateActionsQueryParams,
  FundamentalsQueryParams,
  InstrumentProfile,
  InstrumentQueryParams,
  LiveQuote,
  MarketInterval,
  OhlcvQueryParams,
  PaginatedResponse,
  Quote,
} from '@/types';
import {
  deriveTechnicalSignal,
  type TechnicalAnalysisResult,
} from '@/utils/technicalIndicators';

/**
 * Infinite cursor-paginated query for market instruments.
 */
export function useInstrumentsQuery(params: Omit<InstrumentQueryParams, 'cursor'>) {
  const scenario = useScenarioStore((s) => s.scenario);
  const dataSourceMode = useScenarioStore((s) => s.dataSourceMode);

  return useInfiniteQuery<
    PaginatedResponse<InstrumentProfile>,
    Error,
    InfiniteData<PaginatedResponse<InstrumentProfile>>,
    readonly unknown[],
    string | null
  >({
    queryKey: ['instruments', params, scenario, dataSourceMode],
    initialPageParam: null,
    queryFn: ({ pageParam }) =>
      marketDataService.listInstruments({
        ...params,
        cursor: pageParam,
      }),
    getNextPageParam: (lastPage) => lastPage.next_cursor ?? undefined,
  });
}

/**
 * Batch snapshot quotes query that seeds `useLiveQuoteStore` as `snapshot`
 * without overwriting newer `ws_live` updates.
 */
export function useQuotesSnapshotQuery(
  symbols: string[],
  interval: MarketInterval = '1d'
) {
  const scenario = useScenarioStore((s) => s.scenario);
  const dataSourceMode = useScenarioStore((s) => s.dataSourceMode);
  const upsertManyQuotes = useLiveQuoteStore((s) => s.upsertManyQuotes);

  const sortedKey = [...symbols].sort().join(',');

  const query = useQuery({
    queryKey: ['quotes', sortedKey, interval, scenario, dataSourceMode],
    queryFn: () => marketDataService.getQuotes(symbols, interval),
    enabled: symbols.length > 0,
    staleTime: 60_000,
  });

  useEffect(() => {
    if (query.data?.data && query.data.data.length > 0) {
      const snapshots: LiveQuote[] = query.data.data.map((q) => ({
        ...q,
        source: 'snapshot',
        updatedAt: new Date().toISOString(),
      }));
      upsertManyQuotes(snapshots);
    }
  }, [query.data, upsertManyQuotes]);

  return query;
}

export function useInstrumentDetailQuery(symbol: string) {
  const scenario = useScenarioStore((s) => s.scenario);
  const dataSourceMode = useScenarioStore((s) => s.dataSourceMode);
  const upsertQuote = useLiveQuoteStore((s) => s.upsertQuote);

  const query = useQuery({
    queryKey: ['instrument-detail', symbol, scenario, dataSourceMode],
    queryFn: () => marketDataService.getInstrumentDetail(symbol),
    enabled: Boolean(symbol),
  });

  useEffect(() => {
    const latest = query.data?.latest_quote;
    if (latest) {
      upsertQuote(
        {
          ...latest,
          source: 'snapshot',
          updatedAt: new Date().toISOString(),
        },
        { countAsTick: false }
      );
    }
  }, [query.data, upsertQuote]);

  return query;
}

export function useOhlcvQuery(params: OhlcvQueryParams) {
  const scenario = useScenarioStore((s) => s.scenario);
  const dataSourceMode = useScenarioStore((s) => s.dataSourceMode);

  return useQuery({
    queryKey: ['ohlcv', params, scenario, dataSourceMode],
    queryFn: () => marketDataService.getOhlcv(params),
    enabled: Boolean(params.symbol),
  });
}

export function useFundamentalsQuery(params: FundamentalsQueryParams) {
  const scenario = useScenarioStore((s) => s.scenario);
  const dataSourceMode = useScenarioStore((s) => s.dataSourceMode);

  return useQuery({
    queryKey: ['fundamentals', params, scenario, dataSourceMode],
    queryFn: () => marketDataService.getFundamentals(params),
    enabled: Boolean(params.symbol),
  });
}

export function useRatiosQuery(symbol: string) {
  const scenario = useScenarioStore((s) => s.scenario);
  const dataSourceMode = useScenarioStore((s) => s.dataSourceMode);

  return useQuery({
    queryKey: ['ratios', symbol, scenario, dataSourceMode],
    queryFn: () => marketDataService.getRatios(symbol),
    enabled: Boolean(symbol),
  });
}

export function useCorporateActionsQuery(
  params: CorporateActionsQueryParams = {}
) {
  const scenario = useScenarioStore((s) => s.scenario);
  const dataSourceMode = useScenarioStore((s) => s.dataSourceMode);

  return useQuery({
    queryKey: ['corporate-actions', params, scenario, dataSourceMode],
    queryFn: () => marketDataService.getCorporateActions(params),
  });
}

export function useSystemStatusQuery() {
  const scenario = useScenarioStore((s) => s.scenario);

  return useQuery({
    queryKey: ['system-status', scenario],
    queryFn: async () => {
      const [health, readiness] = await Promise.all([
        marketDataService.getHealth(),
        marketDataService.getReadiness(),
      ]);
      return { health, readiness };
    },
  });
}

/**
 * Merges real-time VPBankS WS quote from Zustand on top of any REST/mock snapshot quote.
 */
export function useMergedQuote(
  symbol: string,
  fallbackQuote?: Quote | null
): LiveQuote | Quote | null {
  const live = useLiveQuoteStore((s) => s.quotesBySymbol[symbol]);
  return live ?? fallbackQuote ?? null;
}

/**
 * Dynamically calculates MA20, RSI(14), Volume Spike, and Signal from OHLCV + live quote.
 */
export function useTechnicalSignal(symbol: string): {
  analysis: TechnicalAnalysisResult;
  isLoading: boolean;
} {
  const ohlcvQuery = useOhlcvQuery({ symbol, interval: '1d' });
  const liveQuote = useLiveQuoteStore((s) => s.quotesBySymbol[symbol]);

  const analysis = deriveTechnicalSignal(
    ohlcvQuery.data?.data ?? [],
    liveQuote ?? null
  );

  return {
    analysis,
    isLoading: ohlcvQuery.isLoading,
  };
}
