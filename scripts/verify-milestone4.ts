import assert from 'node:assert/strict';

import { marketDataService } from '@/services/marketDataService';
import { useScenarioStore } from '@/store/useScenarioStore';
import { deriveTechnicalSignal } from '@/utils/technicalIndicators';

async function runMilestone4Checks(): Promise<void> {
  // 1. Technical indicators calculated dynamically from OHLCV + LiveQuote
  const store = useScenarioStore.getState();
  store.resetQaSettings();

  const ohlcv = await marketDataService.getOhlcv({ symbol: 'HOSE:VNM' });
  const sig = deriveTechnicalSignal(ohlcv.data, null);
  assert.equal(sig.barCount, 24);
  assert.ok(sig.ma20 !== null && sig.ma20 > 0, 'MA20 must be computed');
  assert.ok(sig.rsi14 !== null && sig.rsi14 >= 0 && sig.rsi14 <= 100, 'RSI14 must be 0..100');
  assert.ok(sig.volumeRatio !== null && sig.volumeRatio > 0, 'Volume ratio must be > 0');
  assert.ok(['MUA', 'BÁN', 'THEO DÕI'].includes(sig.signal));

  // Verify live quote updates signal dynamically
  const liveSpikeSignal = deriveTechnicalSignal(ohlcv.data, {
    symbol: 'HOSE:VNM',
    interval: '1m',
    bar_start: '2026-12-14T08:59:00Z',
    price_basis: 'unadjusted',
    currency: 'VND',
    open: '68200',
    high: '72000',
    low: '68000',
    close: '71900',
    volume: '9500000',
    data_revision: 2,
    source: 'ws_live',
  });
  assert.ok(liveSpikeSignal.volumeRatio !== null && liveSpikeSignal.volumeRatio > 2);

  // 2. Fallback to mockApi when no .env credentials
  const list = await marketDataService.listInstruments({});
  assert.ok(list.data.length >= 5);

  // 3. Check QA Scenarios routing through Hybrid service
  store.setScenario('empty_instruments');
  const emptyInst = await marketDataService.listInstruments({});
  assert.equal(emptyInst.data.length, 0);
  assert.equal(emptyInst.meta.data_status, 'no_data');

  store.setScenario('next_page');
  const p1 = await marketDataService.listInstruments({});
  assert.ok(p1.next_cursor);
  const p2 = await marketDataService.listInstruments({ cursor: p1.next_cursor });
  assert.equal(p2.next_cursor, null);
  assert.equal(p2.data[0].symbol, 'HOSE:VIC');

  store.resetQaSettings();

  console.log(
    `[PASS] Milestone 4: MA20=${Math.round(sig.ma20)}, RSI14=${sig.rsi14.toFixed(1)}, VolRatio=${sig.volumeRatio.toFixed(2)}x, Signal=${sig.signal}; LiveQuote override + Hybrid fallback + Cursor QA verified.`
  );
}

runMilestone4Checks().catch((err) => {
  console.error('M4 VERIFICATION FAILED:', err);
  process.exit(1);
});
