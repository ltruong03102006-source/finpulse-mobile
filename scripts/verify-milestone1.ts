import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { marketApi } from '@/services/mockApi';
import { vpbankWsService } from '@/services/vpbankWsService';
import { useLiveQuoteStore } from '@/store/useLiveQuoteStore';
import { useScenarioStore } from '@/store/useScenarioStore';
import { darkPalette } from '@/theme/tokens';
import type { LiveQuote } from '@/types';
import {
  containsThirdPartyBrand,
  INTERNAL_BRAND_NAME,
  NEUTRAL_DEMO_EMAIL,
  sanitizePayload,
} from '@/utils/sanitizeBrand';
import { getToneColors, resolveStockPriceTone } from '@/utils/stockColor';
import { computeQuoteMetrics } from '@/utils/stockMath';
import { formatSignedPercent, formatVndPrice } from '@/utils/formatters';

function collectJsonFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectJsonFiles(full));
    } else if (entry.isFile() && entry.name.endsWith('.json')) {
      results.push(full);
    }
  }
  return results;
}

async function test1SanitizeBrand(): Promise<void> {
  const mocksDir = path.resolve(__dirname, '../../src/data/mocks');
  const files = collectJsonFiles(mocksDir);
  assert.ok(files.length >= 25, `Expected >= 25 mock files, got ${files.length}`);

  for (const file of files) {
    const raw = JSON.parse(fs.readFileSync(file, 'utf8')) as Record<string, unknown>;
    const cleaned = sanitizePayload(raw, { stripMeta: true });
    for (const key of Object.keys(cleaned)) {
      assert.equal(key.startsWith('_'), false, `Metadata key ${key} leaked in ${file}`);
    }
    const serialized = JSON.stringify(cleaned);
    assert.equal(
      containsThirdPartyBrand(serialized),
      false,
      `Third-party brand found in ${file}`
    );
  }

  // Adversarial dirty payload test (constructed dynamically without literal forbidden strings in source)
  const b1 = ['fin', 'box'].join('');
  const b2 = ['fire', 'ant'].join('');
  const b3 = ['ps', 'ca'].join('');
  const dirty = {
    _mock: true,
    source: `${b1} Signal`,
    author: `Team ${b2}`,
    account: `user@${b3}.vn`,
    logoUrl: `https://${b1}.vn/logo.png`,
    nested: [{ note: `Phan tich boi ${b2}` }],
  };
  const sanitized = sanitizePayload(dirty, { stripMeta: true }) as Record<
    string,
    unknown
  >;
  assert.equal('_mock' in sanitized, false);
  assert.equal(sanitized.source, `${INTERNAL_BRAND_NAME} Signal`);
  assert.equal(sanitized.author, `Team ${INTERNAL_BRAND_NAME}`);
  assert.equal(sanitized.account, NEUTRAL_DEMO_EMAIL);
  assert.equal(sanitized.logoUrl, '');
  assert.equal(containsThirdPartyBrand(JSON.stringify(sanitized)), false);

  console.log(`[PASS] 1. sanitizeBrand: Da quet ${files.length} file mock JSON + payload ban -> sach 100%.`);
}

function test2StockColorsAndFormat(): void {
  const makeWsQuote = (
    close: string,
    refPrice = '50000',
    ceilingPrice = '53500',
    floorPrice = '46500'
  ): LiveQuote => ({
    symbol: 'HOSE:VNM',
    interval: '1m',
    bar_start: '2026-12-14T02:00:00Z',
    price_basis: 'unadjusted',
    currency: 'VND',
    open: '50200',
    high: '53500',
    low: '46500',
    close,
    volume: '100000',
    data_revision: 1,
    refPrice,
    ceilingPrice,
    floorPrice,
    source: 'ws_live',
  });

  // Case A: Real WS data with refPrice / ceilingPrice / floorPrice
  const wsCases: Array<[string, 'ceiling' | 'floor' | 'ref' | 'up' | 'down', string]> = [
    ['53500', 'ceiling', darkPalette.stock.ceiling],
    ['46500', 'floor', darkPalette.stock.floor],
    ['50000', 'ref', darkPalette.stock.ref],
    ['51500', 'up', darkPalette.stock.up],
    ['49000', 'down', darkPalette.stock.down],
  ];

  for (const [close, expectedTone, expectedHex] of wsCases) {
    const q = makeWsQuote(close);
    const tone = resolveStockPriceTone({
      quote: q,
      exchangeCode: 'HOSE',
      enableSimulatedBands: false,
    });
    assert.equal(tone, expectedTone);
    assert.equal(getToneColors(tone, darkPalette).text, expectedHex);
  }

  // Case B: Mock mode (vs open), simulated bands OFF
  const makeMockQuote = (close: string, open = '10000'): LiveQuote => ({
    symbol: 'HOSE:VNM',
    interval: '1d',
    bar_start: '2026-12-14T02:00:00Z',
    price_basis: 'unadjusted',
    currency: 'VND',
    open,
    high: close,
    low: open,
    close,
    volume: '100000',
    data_revision: 1,
    source: 'snapshot',
  });

  assert.equal(
    resolveStockPriceTone({ quote: makeMockQuote('10700'), exchangeCode: 'HOSE', enableSimulatedBands: false }),
    'up'
  );
  assert.equal(
    resolveStockPriceTone({ quote: makeMockQuote('9300'), exchangeCode: 'HOSE', enableSimulatedBands: false }),
    'down'
  );
  assert.equal(
    resolveStockPriceTone({ quote: makeMockQuote('10000'), exchangeCode: 'HOSE', enableSimulatedBands: false }),
    'ref'
  );

  // Case C: Mock mode (vs open), simulated bands ON across HOSE (+-7%), HNX (+-10%), UPCOM (+-15%)
  assert.equal(
    resolveStockPriceTone({ quote: makeMockQuote('10700'), exchangeCode: 'HOSE', enableSimulatedBands: true }),
    'ceiling'
  );
  assert.equal(
    resolveStockPriceTone({ quote: makeMockQuote('9300'), exchangeCode: 'HOSE', enableSimulatedBands: true }),
    'floor'
  );
  assert.equal(
    resolveStockPriceTone({ quote: makeMockQuote('10700'), exchangeCode: 'HNX', enableSimulatedBands: true }),
    'up'
  );
  assert.equal(
    resolveStockPriceTone({ quote: makeMockQuote('11000'), exchangeCode: 'HNX', enableSimulatedBands: true }),
    'ceiling'
  );
  assert.equal(
    resolveStockPriceTone({ quote: makeMockQuote('9000'), exchangeCode: 'HNX', enableSimulatedBands: true }),
    'floor'
  );
  assert.equal(
    resolveStockPriceTone({ quote: makeMockQuote('11000'), exchangeCode: 'UPCOM', enableSimulatedBands: true }),
    'up'
  );
  assert.equal(
    resolveStockPriceTone({ quote: makeMockQuote('11500'), exchangeCode: 'UPCOM', enableSimulatedBands: true }),
    'ceiling'
  );
  assert.equal(
    resolveStockPriceTone({ quote: makeMockQuote('8500'), exchangeCode: 'UPCOM', enableSimulatedBands: true }),
    'floor'
  );

  // Formatting check
  const metrics = computeQuoteMetrics(makeMockQuote('68600', '68200'));
  assert.equal(formatVndPrice(metrics.close), '68,600');
  assert.equal(formatSignedPercent(metrics.changePercent), '+0.59%');

  console.log('[PASS] 2. stockColor & formatters: Du 5 mau (Tim/Xanh lo/Vang/Xanh la/Do) cho WS real & Mock (HOSE/HNX/UPCOM).');
}

function test3VpbankWsFallback(): void {
  const prevToken = process.env.EXPO_PUBLIC_VPBANKS_JWT_TOKEN;
  const prevMode = process.env.EXPO_PUBLIC_STREAM_MODE;

  delete process.env.EXPO_PUBLIC_VPBANKS_JWT_TOKEN;
  process.env.EXPO_PUBLIC_STREAM_MODE = 'auto';
  useScenarioStore.getState().resetQaSettings();
  useLiveQuoteStore.getState().clearLiveQuotes();

  let threw = false;
  try {
    vpbankWsService.connect();
  } catch {
    threw = true;
  }

  assert.equal(threw, false, 'vpbankWsService.connect() threw when JWT token was missing');
  const state = useLiveQuoteStore.getState();
  assert.equal(state.streamState, 'MOCK');
  assert.ok(state.quotesBySymbol['HOSE:VNM'], 'Mock stream did not seed fallback quote');

  vpbankWsService.disconnect();

  if (prevToken !== undefined) process.env.EXPO_PUBLIC_VPBANKS_JWT_TOKEN = prevToken;
  if (prevMode !== undefined) process.env.EXPO_PUBLIC_STREAM_MODE = prevMode;

  console.log('[PASS] 3. vpbankWsService fallback: Thieu JWT trong .env -> fallback muot ve MOCK, khong throw.');
}

async function test4DemoSeedVsStrictFixture(): Promise<void> {
  const scenarioStore = useScenarioStore.getState();
  scenarioStore.setScenario('default');

  // Demo Seed Mode
  scenarioStore.setDataSourceMode('demo_seed');
  const seedVnmOhlcv = await marketApi.getOhlcv({ symbol: 'HOSE:VNM' });
  const seedFptOhlcv = await marketApi.getOhlcv({ symbol: 'HOSE:FPT' });
  const seedFptRatios = await marketApi.getRatios('HOSE:FPT');
  const seedAbcDetail = await marketApi.getInstrumentDetail('UPCOM:ABC');

  assert.equal(seedVnmOhlcv.data.length, 24);
  assert.equal(seedFptOhlcv.data.length, 24);
  assert.equal(seedFptRatios.data_status, 'available');
  assert.equal(seedAbcDetail.latest_quote, null);

  // Strict Fixture Mode
  scenarioStore.setDataSourceMode('strict_fixture');
  const strictVnmOhlcv = await marketApi.getOhlcv({ symbol: 'HOSE:VNM' });
  const strictFptOhlcv = await marketApi.getOhlcv({ symbol: 'HOSE:FPT' });
  const strictFptRatios = await marketApi.getRatios('HOSE:FPT');

  assert.equal(strictVnmOhlcv.data.length, 3);
  assert.equal(strictFptOhlcv.data.length, 0);
  assert.equal(strictFptOhlcv.meta.data_status, 'no_data');
  assert.equal(strictFptRatios.data_status, 'no_data');
  assert.equal(strictFptRatios.ratios[0].value, null);

  scenarioStore.resetQaSettings();

  console.log('[PASS] 4. Demo Seed vs Strict Fixture Mode: Chuyen doi dung so luong nen (24 vs 3/0) & ratios.');
}

async function main(): Promise<void> {
  await test1SanitizeBrand();
  test2StockColorsAndFormat();
  test3VpbankWsFallback();
  await test4DemoSeedVsStrictFixture();
  console.log('\nALL 4 MILESTONE-1 CHECKS PASSED!');
}

main().catch((err) => {
  console.error('VERIFICATION FAILED:', err);
  process.exit(1);
});
