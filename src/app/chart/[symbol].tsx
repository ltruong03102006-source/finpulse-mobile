import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  FullScreenTradingChart,
  GlobalSearchModal,
  WidgetErrorBoundary,
  computePriceBands,
  normalizeExchangeCode,
  roundToValidTick,
  stepPriceByTick,
  type CandleDatum,
  type GlobalSearchResultItem,
  useSemanticTokens,
} from '@/components';
import { getMockOhlcvBarsForTimeframe } from '@/data';
import { useFinPulseMockStore } from '@/store';

function resolveCanonicalSymbol(
  rawParam: string | undefined,
  tickers: Array<{ symbol: string; ticker: string }>
): string {
  const decoded = rawParam ? decodeURIComponent(rawParam).trim() : '';
  if (!decoded) {
    return tickers[0]?.symbol ?? 'HOSE:FPT';
  }
  const exact = tickers.find((t) => t.symbol === decoded);
  if (exact) return exact.symbol;
  const byShort = tickers.find(
    (t) => t.ticker.toUpperCase() === decoded.toUpperCase()
  );
  if (byShort) return byShort.symbol;
  return decoded.includes(':') ? decoded : `HOSE:${decoded.toUpperCase()}`;
}

export default function FullScreenChartRouteScreen() {
  const router = useRouter();
  const tokens = useSemanticTokens();
  const params = useLocalSearchParams<{
    symbol?: string;
    timeframe?: string;
  }>();

  const tickers = useFinPulseMockStore((s) => s.tickers);
  const sessionPhase = useFinPulseMockStore((s) => s.sessionPhase);
  const chartOpenSymbols = useFinPulseMockStore((s) => s.chartOpenSymbols);
  const chartTimeframe = useFinPulseMockStore((s) => s.chartTimeframe);
  const chartIndicatorsBySymbol = useFinPulseMockStore(
    (s) => s.chartIndicatorsBySymbol
  );
  const chartDrawingsBySymbol = useFinPulseMockStore(
    (s) => s.chartDrawingsBySymbol
  );

  const openChartSymbol = useFinPulseMockStore((s) => s.openChartSymbol);
  const setChartTimeframe = useFinPulseMockStore((s) => s.setChartTimeframe);
  const toggleChartIndicator = useFinPulseMockStore(
    (s) => s.toggleChartIndicator
  );
  const setChartDrawingsForSymbol = useFinPulseMockStore(
    (s) => s.setChartDrawingsForSymbol
  );

  const routeSymbol = useMemo(
    () => resolveCanonicalSymbol(params.symbol, tickers),
    [params.symbol, tickers]
  );

  const [activeSymbol, setActiveSymbol] = useState<string>(routeSymbol);
  const [searchVisible, setSearchVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [recentSearch, setRecentSearch] = useState<GlobalSearchResultItem[]>(
    () =>
      tickers.slice(0, 4).map((t) => ({
        id: t.symbol,
        type: 'SYMBOL',
        title: t.ticker,
        subtitle: t.companyName,
        exchange: t.exchange,
      }))
  );

  useEffect(() => {
    setActiveSymbol(routeSymbol);
    openChartSymbol(routeSymbol);
    if (params.timeframe) {
      setChartTimeframe(params.timeframe);
    }
  }, [routeSymbol, openChartSymbol, params.timeframe, setChartTimeframe]);

  const activeTicker = useMemo(
    () => tickers.find((t) => t.symbol === activeSymbol) ?? tickers[0],
    [tickers, activeSymbol]
  );

  const exchange = useMemo(() => {
    if (activeTicker?.symbol === activeSymbol) {
      return normalizeExchangeCode(activeTicker.exchange);
    }
    const prefix = activeSymbol.includes(':')
      ? activeSymbol.split(':')[0]
      : 'HOSE';
    return normalizeExchangeCode(prefix);
  }, [activeSymbol, activeTicker]);

  const livePriceRef = useRef<number>(
    Number(activeTicker?.price ?? activeTicker?.refPrice ?? 50_000)
  );
  const refPrice = Number(
    activeTicker?.symbol === activeSymbol
      ? (activeTicker.refPrice ?? activeTicker.price ?? 50_000)
      : livePriceRef.current
  );
  const bands = useMemo(
    () => computePriceBands(refPrice, exchange),
    [refPrice, exchange]
  );
  const ceilPrice = Number(
    activeTicker?.symbol === activeSymbol
      ? (activeTicker.ceilPrice ?? bands?.ceiling ?? refPrice)
      : (bands?.ceiling ?? refPrice)
  );
  const floorPrice = Number(
    activeTicker?.symbol === activeSymbol
      ? (activeTicker.floorPrice ?? bands?.floor ?? refPrice)
      : (bands?.floor ?? refPrice)
  );

  // Keep base OHLCV bars stable per (symbol, timeframe) so 500ms live ticks trigger series.update() instead of full reloads
  const seedPriceForBarsRef = useRef(
    Number(activeTicker?.price ?? activeTicker?.refPrice ?? 50_000)
  );
  useEffect(() => {
    seedPriceForBarsRef.current = Number(
      activeTicker?.symbol === activeSymbol
        ? (activeTicker.price ?? activeTicker.refPrice ?? 50_000)
        : 50_000
    );
  }, [activeSymbol, chartTimeframe]);

  const baseBars = useMemo(
    () =>
      getMockOhlcvBarsForTimeframe(
        activeSymbol,
        seedPriceForBarsRef.current,
        exchange,
        chartTimeframe
      ),
    [activeSymbol, exchange, chartTimeframe]
  );

  const [latestTick, setLatestTick] = useState<CandleDatum | null>(null);
  const tickStateRef = useRef<CandleDatum | null>(null);

  useEffect(() => {
    const last = baseBars[baseBars.length - 1];
    if (!last) {
      tickStateRef.current = null;
      setLatestTick(null);
      return;
    }
    const initialTick: CandleDatum = { ...last, isComplete: false };
    tickStateRef.current = initialTick;
    setLatestTick(initialTick);
  }, [baseBars]);

  // Keep latest store price available without restarting interval
  useEffect(() => {
    if (activeTicker?.symbol === activeSymbol && activeTicker.price != null) {
      const px = Number(activeTicker.price);
      if (Number.isFinite(px) && px > 0) {
        livePriceRef.current = px;
      }
    }
  }, [activeTicker?.symbol, activeTicker?.price, activeSymbol]);

  useEffect(() => {
    if (sessionPhase === 'CLOSED' || sessionPhase === 'OFFLINE') {
      return;
    }
    let step = 0;
    const timer = setInterval(() => {
      const cur = tickStateRef.current;
      if (!cur) return;
      step += 1;
      const dir: 1 | -1 = (step + activeSymbol.length) % 3 === 0 ? -1 : 1;
      const candidate = roundToValidTick(
        stepPriceByTick(cur.close, exchange, dir),
        exchange,
        'nearest'
      );
      const bounded = Math.max(floorPrice, Math.min(ceilPrice, candidate));
      const nextTick: CandleDatum = {
        time: cur.time,
        open: cur.open,
        high: Math.max(cur.high, bounded),
        low: Math.min(cur.low, bounded),
        close: bounded,
        volume: cur.volume + Math.round(1200 + ((step * 37) % 45) * 100),
        isComplete: false,
      };
      tickStateRef.current = nextTick;
      setLatestTick(nextTick);
    }, 500);

    return () => clearInterval(timer);
  }, [activeSymbol, exchange, ceilPrice, floorPrice, sessionPhase]);

  const searchItems = useMemo<GlobalSearchResultItem[]>(
    () =>
      tickers.map((t) => ({
        id: t.symbol,
        type: 'SYMBOL',
        title: t.ticker,
        subtitle: t.companyName,
        exchange: t.exchange,
      })),
    [tickers]
  );

  const filteredSearchItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return searchItems;
    return searchItems.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        (item.subtitle?.toLowerCase().includes(q) ?? false) ||
        item.id.toLowerCase().includes(q)
    );
  }, [searchItems, searchQuery]);

  const handleSelectChartTab = (sym: string) => {
    const canonical = resolveCanonicalSymbol(sym, tickers);
    setActiveSymbol(canonical);
    openChartSymbol(canonical);
  };

  const handleCloseScreen = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)');
    }
  };

  const activeIndicators = chartIndicatorsBySymbol[activeSymbol] ?? ['MA'];
  const activeDrawings = chartDrawingsBySymbol[activeSymbol] ?? [];

  return (
    <View style={[styles.screen, { backgroundColor: tokens.bgSurface }]}>
      <WidgetErrorBoundary title="Biểu đồ toàn màn hình gặp sự cố">
        <FullScreenTradingChart
          symbol={activeSymbol}
          exchange={exchange}
          sessionPhase={sessionPhase}
          bars={baseBars}
          latestTick={latestTick}
          referencePrice={refPrice}
          openSymbols={chartOpenSymbols}
          timeframe={chartTimeframe}
          onSelectTimeframe={setChartTimeframe}
          onSelectSymbol={handleSelectChartTab}
          onAddSymbol={() => setSearchVisible(true)}
          onClose={handleCloseScreen}
          activeIndicators={activeIndicators}
          onToggleIndicator={(ind) => toggleChartIndicator(activeSymbol, ind)}
          drawings={activeDrawings}
          onDrawingsChange={(items) =>
            setChartDrawingsForSymbol(activeSymbol, items)
          }
        />
      </WidgetErrorBoundary>

      <GlobalSearchModal
        visible={searchVisible}
        query={searchQuery}
        onChangeQuery={setSearchQuery}
        results={filteredSearchItems}
        recentItems={recentSearch}
        onSelectItem={(item) => {
          setRecentSearch((prev) =>
            [item, ...prev.filter((x) => x.id !== item.id)].slice(0, 5)
          );
          setSearchQuery('');
          setSearchVisible(false);
          handleSelectChartTab(item.id);
        }}
        onClearRecent={() => setRecentSearch([])}
        onClose={() => {
          setSearchQuery('');
          setSearchVisible(false);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
});
