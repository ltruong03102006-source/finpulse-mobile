import { create } from 'zustand';

import type {
  AuthActionResult,
  RegisterPayload,
  VerifyOtpPayload,
} from '@/components/auth/authTypes';
import {
  getNextSeasonalTheme,
  type SeasonalThemeId,
} from '@/components/auth/seasonalThemes';
import { normalizeVnPhone } from '@/components/auth/vnPhoneUtils';
import type { ChartDrawingItem } from '@/components/charts/chartTypes';
import type {
  BankAccountItem,
  CashAdvancePreview,
  CashTransactionItem,
  ConditionalOrderPayload,
  CorporateCalendarEvent,
  DerivativesPositionItem,
  DeviceSessionItem,
  FuturesContractItem,
  IntradayOrderItem,
  MarketIndexItem,
  MatchedTradeTick,
  NewsItem,
  NotificationItem,
  OrderSide,
  OrderSubmitPayload,
  PaywallPlan,
  PortfolioSummary,
  PositionCardData,
  PriceAlertConfig,
  RightsIssueItem,
  SIPAutoInvestPayload,
  SessionPhase,
  SettlementMilestone,
  SubAccountItem,
  SupportChatMessage,
  TechnicalIndicatorKey,
  TechnicalSignalCardData,
  TickerRowData,
  WarrantSpecsData,
  WithdrawCashPayload,
} from '@/components/types/uiModels';
import {
  computePriceBands,
  estimateOrderCosts,
  getTickSize,
  isPriceWithinBands,
  normalizeExchangeCode,
  roundToValidTick,
  validateOrderQuantity,
} from '@/components/utils/vnMarketRules';
import {
  MOCK_BANK_ACCOUNTS,
  MOCK_CASH_ADVANCE_PREVIEW,
  MOCK_CASH_TRANSACTIONS,
  MOCK_CONDITIONAL_ORDERS,
  MOCK_CORPORATE_EVENTS,
  MOCK_DERIVATIVES_POSITIONS,
  MOCK_DEVICE_SESSIONS,
  MOCK_FUTURES_CONTRACTS,
  MOCK_INTRADAY_ORDERS,
  MOCK_MARGIN_HEALTH_BY_SUB_ACCOUNT,
  MOCK_MARKET_INDICES,
  MOCK_NEWS_ITEMS,
  MOCK_NOTIFICATIONS,
  MOCK_PAYWALL_PLANS,
  MOCK_PORTFOLIO_SUMMARY_BY_SUB_ACCOUNT,
  MOCK_POSITIONS,
  MOCK_PRICE_ALERTS,
  MOCK_RIGHTS_ISSUES,
  MOCK_SETTLEMENT_TIMELINE,
  MOCK_SIP_PRESETS,
  MOCK_SUB_ACCOUNTS,
  MOCK_SUPPORT_CHAT_MESSAGES,
  MOCK_TECHNICAL_SIGNALS,
  MOCK_TICKER_ROWS,
  MOCK_TIME_AND_SALES_BY_SYMBOL,
  MOCK_WARRANTS,
  liveTickSimulator,
  type MarginHealthSummary,
} from '@/data';
import { useWatchlistStore } from './useWatchlistStore';

export type TradingTabRoute = 'home' | 'market' | 'trade' | 'orders' | 'assets';

export interface OrderDraftState {
  symbol: string;
  side: OrderSide;
  price?: number;
}

export interface EkycWorkflowState {
  step: number;
  idCaptured: boolean;
  livenessPassed: boolean;
  nfcVerified: boolean;
  contractSigned: boolean;
  signatureBase64: string | null;
}

export interface MockAuthUser {
  fullName: string;
  phone: string;
  createdAt: string;
}

export interface PlaceOrderResult {
  ok: boolean;
  order?: IntradayOrderItem;
  error?: string;
}

export interface FinPulseMockState {
  // Navigation & Global Toggles
  selectedSymbol: string;
  sessionPhase: SessionPhase;
  liveTickEnabled: boolean;
  hidePortfolioValues: boolean;
  privacyShieldEnabled: boolean;
  biometricLocked: boolean;
  orderDraft: OrderDraftState;

  // Market & Live Ticks
  marketIndices: MarketIndexItem[];
  tickers: TickerRowData[];
  tradesBySymbol: Record<string, MatchedTradeTick[]>;

  // Orders & Trading
  orders: IntradayOrderItem[];
  conditionalOrders: Array<
    ConditionalOrderPayload & { id: string; status: 'ACTIVE' | 'TRIGGERED' }
  >;
  reservedCashByOrderId: Record<string, { subAccountId: string; amount: number }>;
  reservedSharesByOrderId: Record<string, { symbol: string; quantity: number }>;

  // Accounts, Portfolio & Cash
  subAccounts: SubAccountItem[];
  activeSubAccountId: string;
  portfolioBySubAccount: Record<string, PortfolioSummary>;
  marginHealthBySubAccount: Record<string, MarginHealthSummary>;
  positions: PositionCardData[];
  cashTransactions: CashTransactionItem[];
  settlementTimeline: SettlementMilestone[];
  bankAccounts: BankAccountItem[];
  cashAdvanceEligible: number;

  // Signals, News, Events, Alerts, Notifications, Security & Extended
  signals: TechnicalSignalCardData[];
  news: NewsItem[];
  corporateEvents: CorporateCalendarEvent[];
  rightsIssues: RightsIssueItem[];
  notifications: NotificationItem[];
  priceAlerts: PriceAlertConfig[];
  deviceSessions: DeviceSessionItem[];
  paywallPlans: PaywallPlan[];
  selectedPaywallPlanId: string;
  supportMessages: SupportChatMessage[];
  futuresContracts: FuturesContractItem[];
  selectedFuturesSymbol: string;
  derivativesPositions: DerivativesPositionItem[];
  warrants: WarrantSpecsData[];
  sipSubscriptions: SIPAutoInvestPayload[];
  ekyc: EkycWorkflowState;
  mockRegisteredUsers: MockAuthUser[];
  currentUser: MockAuthUser | null;
  recentAuthUser: MockAuthUser | null;
  isAuthenticated: boolean;
  mockOtpCode: string;
  selectedAuthTheme: SeasonalThemeId;
  chartOpenSymbols: string[];
  chartTimeframe: string;
  chartIndicatorsBySymbol: Record<string, TechnicalIndicatorKey[]>;
  chartDrawingsBySymbol: Record<string, ChartDrawingItem[]>;

  // Actions
  selectSymbol: (symbol: string) => void;
  openChartSymbol: (symbol: string) => void;
  setChartTimeframe: (timeframe: string) => void;
  toggleChartIndicator: (symbol: string, indicator: TechnicalIndicatorKey) => void;
  setChartDrawingsForSymbol: (symbol: string, drawings: ChartDrawingItem[]) => void;
  setSessionPhase: (phase: SessionPhase) => void;
  toggleHidePortfolioValues: () => void;
  setPrivacyShieldEnabled: (enabled: boolean) => void;
  setBiometricLocked: (locked: boolean) => void;
  prepareOrderDraft: (draft: OrderDraftState) => void;

  startLiveTick: () => void;
  stopLiveTick: () => void;
  toggleLiveTick: () => void;
  toggleWatchlistSymbol: (symbol: string) => void;

  setActiveSubAccount: (subAccountId: string) => void;
  placeOrder: (payload: OrderSubmitPayload) => PlaceOrderResult;
  placeOddLotSell: (payload: {
    symbol: string;
    quantity: number;
    price: number;
  }) => PlaceOrderResult;
  modifyOrder: (orderId: string, nextPrice: number) => PlaceOrderResult;
  cancelOrder: (orderId: string) => boolean;
  addConditionalOrder: (payload: ConditionalOrderPayload) => void;

  withdrawCash: (payload: WithdrawCashPayload) => { ok: boolean; error?: string };
  advanceCash: (preview: CashAdvancePreview) => void;
  simulateDeposit: (amountVnd: number, memo?: string) => void;
  addBankAccount: (
    bank: Omit<BankAccountItem, 'id' | 'isDefault'> & { isDefault?: boolean }
  ) => void;
  removeBankAccount: (bankId: string) => void;
  setDefaultBankAccount: (bankId: string) => void;

  registerRightsIssue: (id: string, qty?: number) => void;
  createPriceAlert: (config: PriceAlertConfig) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  pushNotification: (
    item: Omit<NotificationItem, 'id' | 'timestamp' | 'read'>
  ) => void;
  revokeDeviceSession: (deviceId: string) => void;
  selectPaywallPlan: (planId: string) => void;
  sendSupportMessage: (text: string) => void;
  selectFuturesSymbol: (symbol: string) => void;
  closeDerivativesPosition: (positionId: string) => void;
  createSipPlan: (payload: SIPAutoInvestPayload) => void;

  setEkycStep: (step: number) => void;
  completeIdScan: () => void;
  completeLiveness: () => void;
  completeNfc: () => void;
  completeContractSign: (signatureBase64: string) => void;
  resetEkyc: () => void;

  // Mock Auth actions
  requestLoginOtp: (phone: string) => AuthActionResult;
  requestRegisterOtp: (payload: RegisterPayload) => AuthActionResult;
  verifyAuthOtp: (payload: VerifyOtpPayload) => AuthActionResult;
  setSelectedAuthTheme: (themeId: SeasonalThemeId) => void;
  cycleAuthTheme: () => void;
  logoutAuth: () => void;
}

let liveTickUnsubscribe: (() => void) | null = null;
const pendingOrderTimers = new Map<string, ReturnType<typeof setTimeout>>();

function nowHms(): string {
  const d = new Date();
  return [
    String(d.getHours()).padStart(2, '0'),
    String(d.getMinutes()).padStart(2, '0'),
    String(d.getSeconds()).padStart(2, '0'),
  ].join(':');
}

function createOrderId(): string {
  const rand = Math.floor(100 + Math.random() * 900);
  return `ORD-${Date.now().toString().slice(-6)}-${rand}`;
}

function initialWatchlistSync(): TickerRowData[] {
  const watchedSet = new Set(useWatchlistStore.getState().symbols);
  return MOCK_TICKER_ROWS.map((item) => ({
    ...item,
    isWatched: Boolean(item.isWatched || watchedSet.has(item.symbol)),
  }));
}

function recalcPortfolioTotals(
  summary: PortfolioSummary,
  positions: PositionCardData[]
): PortfolioSummary {
  const stockValue = positions.reduce(
    (sum, p) => sum + p.totalQty * p.marketPrice,
    0
  );
  const totalNav = summary.cashBalance + stockValue;
  const totalPnl = positions.reduce((sum, p) => sum + p.pnlAmount, 0);
  const baseCost = Math.max(1, stockValue - totalPnl);
  const totalPnlPercent = Number(((totalPnl / baseCost) * 100).toFixed(2));
  return {
    ...summary,
    stockValue,
    totalNav,
    totalPnl,
    totalPnlPercent,
  };
}

export const useFinPulseMockStore = create<FinPulseMockState>()((set, get) => {
  const settlePendingOrder = (orderId: string) => {
    pendingOrderTimers.delete(orderId);
    const state = get();
    const target = state.orders.find((o) => o.id === orderId);
    if (!target || target.status !== 'PENDING') return;

    const subId =
      state.reservedCashByOrderId[orderId]?.subAccountId ??
      state.activeSubAccountId;
    const tickerItem = state.tickers.find((t) => t.symbol === target.symbol);
    const refPrice = Number(tickerItem?.refPrice ?? target.orderPrice);
    const executionPrice =
      target.orderPrice > 0
        ? target.orderPrice
        : Number(tickerItem?.price ?? refPrice);
    const costs = estimateOrderCosts({
      price: executionPrice,
      quantity: target.quantity,
      side: target.side,
    });

    set((prev) => {
      const nextOrders = prev.orders.map((o) =>
        o.id === orderId
          ? {
              ...o,
              status: 'FILLED' as const,
              matchedPrice: executionPrice,
              matchedQty: o.quantity,
            }
          : o
      );

      const nextReservedCash = { ...prev.reservedCashByOrderId };
      delete nextReservedCash[orderId];
      const nextReservedShares = { ...prev.reservedSharesByOrderId };
      delete nextReservedShares[orderId];

      let nextPositions = [...prev.positions];
      const existingIdx = nextPositions.findIndex(
        (p) => p.symbol === target.symbol
      );

      if (target.side === 'BUY') {
        if (existingIdx >= 0) {
          const cur = nextPositions[existingIdx];
          const newTotal = cur.totalQty + target.quantity;
          const weightedCost = Math.round(
            (cur.avgCost * cur.totalQty + executionPrice * target.quantity) /
              Math.max(1, newTotal)
          );
          const pnlAmount = (cur.marketPrice - weightedCost) * newTotal;
          const pnlPercent =
            weightedCost > 0
              ? Number(
                  (((cur.marketPrice - weightedCost) / weightedCost) * 100).toFixed(2)
                )
              : 0;
          nextPositions[existingIdx] = {
            ...cur,
            totalQty: newTotal,
            pendingT2Qty: cur.pendingT2Qty + target.quantity,
            avgCost: weightedCost,
            pnlAmount,
            pnlPercent,
          };
        } else {
          const marketPrice = Number(tickerItem?.price ?? executionPrice);
          const pnlAmount = (marketPrice - executionPrice) * target.quantity;
          nextPositions.unshift({
            symbol: target.symbol,
            exchange: target.exchange,
            companyName: tickerItem?.companyName ?? target.ticker,
            totalQty: target.quantity,
            availableQty: 0,
            pendingT1Qty: 0,
            pendingT2Qty: target.quantity,
            avgCost: executionPrice,
            marketPrice,
            refPrice,
            pnlAmount,
            pnlPercent:
              executionPrice > 0
                ? Number((((marketPrice - executionPrice) / executionPrice) * 100).toFixed(2))
                : 0,
          });
        }
      } else if (existingIdx >= 0) {
        const cur = nextPositions[existingIdx];
        const remainingTotal = Math.max(0, cur.totalQty - target.quantity);
        if (remainingTotal === 0) {
          nextPositions.splice(existingIdx, 1);
        } else {
          const pnlAmount = (cur.marketPrice - cur.avgCost) * remainingTotal;
          nextPositions[existingIdx] = {
            ...cur,
            totalQty: remainingTotal,
            pnlAmount,
          };
        }
      }

      const curSummary =
        prev.portfolioBySubAccount[subId] ??
        prev.portfolioBySubAccount[prev.activeSubAccountId];
      const cashDelta =
        target.side === 'BUY' ? -costs.netTotal : costs.netTotal;
      const updatedSummaryBase: PortfolioSummary = {
        ...curSummary,
        cashBalance: Math.max(0, curSummary.cashBalance + cashDelta),
        buyingPower:
          target.side === 'SELL'
            ? curSummary.buyingPower !== undefined
              ? curSummary.buyingPower + costs.netTotal
              : undefined
            : curSummary.buyingPower,
      };
      const updatedSummary =
        subId === 'sub-06'
          ? recalcPortfolioTotals(updatedSummaryBase, nextPositions)
          : updatedSummaryBase;

      const updatedSubAccounts = prev.subAccounts.map((acc) =>
        acc.id === subId ? { ...acc, nav: updatedSummary.totalNav } : acc
      );

      const newNoti: NotificationItem = {
        id: `noti-fill-${orderId}`,
        category: 'ORDER',
        title: `Khớp lệnh ${target.side === 'BUY' ? 'MUA' : 'BÁN'} ${target.ticker}`,
        message: `${target.quantity.toLocaleString('en-US')} CP ${target.symbol} khớp tại giá ${executionPrice.toLocaleString('en-US')}đ (TK ${target.subAccountCode}).`,
        timestamp: new Date().toISOString(),
        read: false,
        symbol: target.symbol,
      };

      const newTx: CashTransactionItem = {
        id: `tx-ord-${orderId}`,
        type: 'TRADE_SETTLEMENT',
        title: `${target.side === 'BUY' ? 'Mua' : 'Bán'} ${target.quantity.toLocaleString('en-US')} CP ${target.ticker}`,
        description: `Khớp @ ${executionPrice.toLocaleString('en-US')}đ · Phí/thuế ${(costs.brokerageFee + costs.sellTax).toLocaleString('en-US')}đ`,
        amountVnd: costs.netTotal,
        direction: target.side === 'BUY' ? 'OUT' : 'IN',
        status: 'COMPLETED',
        timestamp: new Date().toISOString(),
        subAccountCode: target.subAccountCode,
        symbol: target.symbol,
      };

      const nextSettlements =
        target.side === 'SELL'
          ? [
              {
                id: `stl-${orderId}`,
                settlementDate: '2026-12-17',
                cycleLabel: 'T+2' as const,
                symbol: target.symbol,
                description: `Tiền bán ${target.quantity.toLocaleString('en-US')} CP ${target.ticker} chờ về`,
                cashAmount: costs.netTotal,
                status: 'PENDING' as const,
              },
              ...prev.settlementTimeline,
            ]
          : prev.settlementTimeline;

      return {
        orders: nextOrders,
        reservedCashByOrderId: nextReservedCash,
        reservedSharesByOrderId: nextReservedShares,
        positions: nextPositions,
        portfolioBySubAccount: {
          ...prev.portfolioBySubAccount,
          [subId]: updatedSummary,
        },
        subAccounts: updatedSubAccounts,
        cashTransactions: [newTx, ...prev.cashTransactions],
        settlementTimeline: nextSettlements,
        cashAdvanceEligible:
          target.side === 'SELL'
            ? prev.cashAdvanceEligible + costs.netTotal
            : prev.cashAdvanceEligible,
        notifications: [newNoti, ...prev.notifications],
      };
    });
  };

  return {
    selectedSymbol: 'HOSE:FPT',
    sessionPhase: 'CONTINUOUS',
    liveTickEnabled: false,
    hidePortfolioValues: false,
    privacyShieldEnabled: false,
    biometricLocked: false,
    orderDraft: {
      symbol: 'HOSE:FPT',
      side: 'BUY',
      price: 149500,
    },

    marketIndices: MOCK_MARKET_INDICES,
    tickers: initialWatchlistSync(),
    tradesBySymbol: MOCK_TIME_AND_SALES_BY_SYMBOL,

    orders: MOCK_INTRADAY_ORDERS,
    conditionalOrders: MOCK_CONDITIONAL_ORDERS,
    reservedCashByOrderId: {},
    reservedSharesByOrderId: {},

    subAccounts: MOCK_SUB_ACCOUNTS,
    activeSubAccountId: 'sub-06',
    portfolioBySubAccount: MOCK_PORTFOLIO_SUMMARY_BY_SUB_ACCOUNT,
    marginHealthBySubAccount: MOCK_MARGIN_HEALTH_BY_SUB_ACCOUNT,
    positions: MOCK_POSITIONS,
    cashTransactions: MOCK_CASH_TRANSACTIONS,
    settlementTimeline: MOCK_SETTLEMENT_TIMELINE,
    bankAccounts: MOCK_BANK_ACCOUNTS,
    cashAdvanceEligible: MOCK_CASH_ADVANCE_PREVIEW.eligibleAmount,

    signals: MOCK_TECHNICAL_SIGNALS,
    news: MOCK_NEWS_ITEMS,
    corporateEvents: MOCK_CORPORATE_EVENTS,
    rightsIssues: MOCK_RIGHTS_ISSUES,
    notifications: MOCK_NOTIFICATIONS,
    priceAlerts: MOCK_PRICE_ALERTS,
    deviceSessions: MOCK_DEVICE_SESSIONS,
    paywallPlans: MOCK_PAYWALL_PLANS,
    selectedPaywallPlanId: MOCK_PAYWALL_PLANS[1]?.id ?? 'plan-pro-yearly',
    supportMessages: MOCK_SUPPORT_CHAT_MESSAGES,
    futuresContracts: MOCK_FUTURES_CONTRACTS,
    selectedFuturesSymbol: MOCK_FUTURES_CONTRACTS[0]?.symbol ?? 'VN30F2612',
    derivativesPositions: MOCK_DERIVATIVES_POSITIONS,
    warrants: MOCK_WARRANTS,
    sipSubscriptions: MOCK_SIP_PRESETS,
    ekyc: {
      step: 0,
      idCaptured: false,
      livenessPassed: false,
      nfcVerified: false,
      contractSigned: false,
      signatureBase64: null,
    },
    mockRegisteredUsers: [
      {
        fullName: 'Nguyễn Văn An',
        phone: '0912345678',
        createdAt: '2026-01-15T09:00:00.000Z',
      },
    ],
    currentUser: null,
    recentAuthUser: {
      fullName: 'Nguyễn Văn An',
      phone: '0912345678',
      createdAt: '2026-01-15T09:00:00.000Z',
    },
    isAuthenticated: false,
    mockOtpCode: '123456',
    selectedAuthTheme: 'christmas_newyear',
    chartOpenSymbols: ['HOSE:FPT', 'HOSE:SSI', 'HOSE:VNM'],
    chartTimeframe: 'D',
    chartIndicatorsBySymbol: {},
    chartDrawingsBySymbol: {},

    selectSymbol: (selectedSymbol) => set({ selectedSymbol }),
    openChartSymbol: (rawSymbol) =>
      set((prev) => {
        const trimmed = rawSymbol.trim();
        const foundIndex = prev.marketIndices.find(
          (idx) =>
            idx.code.toUpperCase() === trimmed.toUpperCase() ||
            idx.label.toUpperCase() === trimmed.toUpperCase()
        );
        if (foundIndex) {
          const nextOpen = prev.chartOpenSymbols.includes(foundIndex.code)
            ? prev.chartOpenSymbols
            : [foundIndex.code, ...prev.chartOpenSymbols].slice(0, 8);
          return {
            chartOpenSymbols: nextOpen,
          };
        }
        const found = prev.tickers.find(
          (t) =>
            t.symbol === trimmed ||
            t.ticker.toUpperCase() === trimmed.toUpperCase()
        );
        const resolved = found?.symbol ?? trimmed;
        const nextOpen = prev.chartOpenSymbols.includes(resolved)
          ? prev.chartOpenSymbols
          : [resolved, ...prev.chartOpenSymbols].slice(0, 8);
        return {
          selectedSymbol: found ? resolved : prev.selectedSymbol,
          chartOpenSymbols: nextOpen,
        };
      }),
    setChartTimeframe: (chartTimeframe) => set({ chartTimeframe }),
    toggleChartIndicator: (symbol, indicator) =>
      set((prev) => {
        const current = prev.chartIndicatorsBySymbol[symbol] ?? ['MA'];
        const next = current.includes(indicator)
          ? current.filter((item) => item !== indicator)
          : [...current, indicator];
        return {
          chartIndicatorsBySymbol: {
            ...prev.chartIndicatorsBySymbol,
            [symbol]: next,
          },
        };
      }),
    setChartDrawingsForSymbol: (symbol, drawings) =>
      set((prev) => ({
        chartDrawingsBySymbol: {
          ...prev.chartDrawingsBySymbol,
          [symbol]: drawings,
        },
      })),
    setSessionPhase: (sessionPhase) => set({ sessionPhase }),
    toggleHidePortfolioValues: () =>
      set((s) => ({ hidePortfolioValues: !s.hidePortfolioValues })),
    setPrivacyShieldEnabled: (privacyShieldEnabled) =>
      set({ privacyShieldEnabled }),
    setBiometricLocked: (biometricLocked) => set({ biometricLocked }),
    prepareOrderDraft: (orderDraft) =>
      set({
        selectedSymbol: orderDraft.symbol,
        orderDraft,
      }),

    startLiveTick: () => {
      if (liveTickUnsubscribe) {
        liveTickSimulator.start();
        set({ liveTickEnabled: true });
        return;
      }
      liveTickUnsubscribe = liveTickSimulator.subscribe((events) => {
        if (events.length === 0) return;
        const latest = events[events.length - 1];
        set((prev) => {
          const priceMap = new Map(
            latest.tickers.map((t) => [t.symbol, Number(t.price ?? 0)])
          );
          const watchedSet = new Set(
            prev.tickers.filter((t) => t.isWatched).map((t) => t.symbol)
          );
          const nextTickers = latest.tickers.map((t) => ({
            ...t,
            isWatched: watchedSet.has(t.symbol),
          }));
          const nextPositions = prev.positions.map((pos) => {
            const newPx = priceMap.get(pos.symbol);
            if (!newPx || newPx <= 0) return pos;
            const pnlAmount = (newPx - pos.avgCost) * pos.totalQty;
            const pnlPercent =
              pos.avgCost > 0
                ? Number((((newPx - pos.avgCost) / pos.avgCost) * 100).toFixed(2))
                : 0;
            return {
              ...pos,
              marketPrice: newPx,
              pnlAmount,
              pnlPercent,
            };
          });
          const marginSummary = recalcPortfolioTotals(
            prev.portfolioBySubAccount['sub-06'],
            nextPositions
          );
          const nextIndices = prev.marketIndices.map((idx, i) => {
            const delta = ((i + latest.tickers.length) % 3 === 0 ? -1 : 1) * 0.05;
            const nextVal = Math.max(
              10,
              Math.round((idx.value + delta) * 100) / 100
            );
            const change = Math.round((nextVal - idx.refValue) * 100) / 100;
            const changePercent =
              idx.refValue > 0
                ? Number(((change / idx.refValue) * 100).toFixed(2))
                : 0;
            return {
              ...idx,
              value: nextVal,
              change,
              changePercent,
              tradingValueVnd:
                idx.tradingValueVnd !== undefined
                  ? idx.tradingValueVnd + 250_000_000
                  : undefined,
            };
          });
          return {
            marketIndices: nextIndices,
            tickers: nextTickers,
            tradesBySymbol: latest.tradesBySymbol,
            positions: nextPositions,
            portfolioBySubAccount: {
              ...prev.portfolioBySubAccount,
              'sub-06': marginSummary,
            },
          };
        });
      });
      liveTickSimulator.start();
      set({ liveTickEnabled: true });
    },

    stopLiveTick: () => {
      liveTickSimulator.stop();
      if (liveTickUnsubscribe) {
        liveTickUnsubscribe();
        liveTickUnsubscribe = null;
      }
      set({ liveTickEnabled: false });
    },

    toggleLiveTick: () => {
      if (get().liveTickEnabled) {
        get().stopLiveTick();
      } else {
        get().startLiveTick();
      }
    },

    toggleWatchlistSymbol: (symbol) => {
      useWatchlistStore.getState().toggleWatchlist(symbol);
      set((prev) => ({
        tickers: prev.tickers.map((t) =>
          t.symbol === symbol ? { ...t, isWatched: !t.isWatched } : t
        ),
      }));
    },

    setActiveSubAccount: (activeSubAccountId) => set({ activeSubAccountId }),

    placeOrder: (payload) => {
      const state = get();
      const tickerRow = state.tickers.find((t) => t.symbol === payload.symbol);
      const exchange = normalizeExchangeCode(tickerRow?.exchange);
      const ticker =
        tickerRow?.ticker ??
        (payload.symbol.includes(':')
          ? payload.symbol.split(':')[1]
          : payload.symbol);

      const isOddLot = payload.quantity > 0 && payload.quantity < 100;
      const qtyValidation = validateOrderQuantity(
        payload.quantity,
        isOddLot ? 'ODD_LOT' : 'BOARD',
        exchange
      );
      if (!qtyValidation.valid) {
        return { ok: false, error: qtyValidation.reason };
      }

      const refPrice = Number(tickerRow?.refPrice ?? payload.price ?? 0);
      const bands = computePriceBands(refPrice, exchange);
      const floorPrice = Number(tickerRow?.floorPrice ?? bands?.floor ?? 0);
      const ceilPrice = Number(tickerRow?.ceilPrice ?? bands?.ceiling ?? 0);

      const effectivePrice =
        payload.orderType === 'LO'
          ? payload.price
          : Number(tickerRow?.price ?? refPrice);

      if (payload.orderType === 'LO') {
        if (!isPriceWithinBands(effectivePrice, floorPrice, ceilPrice)) {
          return {
            ok: false,
            error: `Giá đặt phải nằm trong biên độ [${floorPrice.toLocaleString('en-US')} – ${ceilPrice.toLocaleString('en-US')}].`,
          };
        }
        const rounded = roundToValidTick(effectivePrice, exchange, 'nearest');
        if (rounded !== effectivePrice) {
          const tick = getTickSize(effectivePrice, exchange);
          return {
            ok: false,
            error: `Giá phải là bội số bước giá ${tick.toLocaleString('en-US')}đ của sàn ${exchange}.`,
          };
        }
      }

      const subAccount =
        state.subAccounts.find((s) => s.id === payload.subAccountId) ??
        state.subAccounts[0];
      const summary = state.portfolioBySubAccount[subAccount.id];
      const costs = estimateOrderCosts({
        price: effectivePrice,
        quantity: payload.quantity,
        side: payload.side,
      });

      if (payload.side === 'BUY') {
        const availableBuyingPower = summary?.buyingPower ?? summary?.cashBalance ?? 0;
        if (costs.netTotal > availableBuyingPower) {
          return {
            ok: false,
            error: 'Sức mua khả dụng không đủ cho giá trị lệnh và phí giao dịch.',
          };
        }
      } else {
        const pos = state.positions.find((p) => p.symbol === payload.symbol);
        const availableShares = pos?.availableQty ?? 0;
        if (payload.quantity > availableShares) {
          return {
            ok: false,
            error: `Số lượng cổ phiếu khả dụng (${availableShares.toLocaleString('en-US')}) không đủ.`,
          };
        }
      }

      const orderId = createOrderId();
      const newOrder: IntradayOrderItem = {
        id: orderId,
        symbol: payload.symbol,
        ticker,
        exchange,
        subAccountCode: subAccount.code,
        side: payload.side,
        orderType: payload.orderType,
        orderPrice: effectivePrice,
        matchedPrice: null,
        quantity: payload.quantity,
        matchedQty: 0,
        status: 'PENDING',
        placedAt: nowHms(),
      };

      set((prev) => {
        const curSummary = prev.portfolioBySubAccount[subAccount.id];
        const nextPortfolioBySubAccount = { ...prev.portfolioBySubAccount };
        const nextReservedCash = { ...prev.reservedCashByOrderId };
        const nextReservedShares = { ...prev.reservedSharesByOrderId };
        let nextPositions = prev.positions;

        if (payload.side === 'BUY' && curSummary) {
          nextReservedCash[orderId] = {
            subAccountId: subAccount.id,
            amount: costs.netTotal,
          };
          nextPortfolioBySubAccount[subAccount.id] = {
            ...curSummary,
            buyingPower: Math.max(
              0,
              (curSummary.buyingPower ?? curSummary.cashBalance) - costs.netTotal
            ),
          };
        } else if (payload.side === 'SELL') {
          nextReservedShares[orderId] = {
            symbol: payload.symbol,
            quantity: payload.quantity,
          };
          nextPositions = prev.positions.map((p) =>
            p.symbol === payload.symbol
              ? {
                  ...p,
                  availableQty: Math.max(0, p.availableQty - payload.quantity),
                }
              : p
          );
        }

        const pendingNoti: NotificationItem = {
          id: `noti-new-${orderId}`,
          category: 'ORDER',
          title: `Đã gửi lệnh ${payload.side === 'BUY' ? 'MUA' : 'BÁN'} ${ticker}`,
          message: `${payload.orderType} ${payload.quantity.toLocaleString('en-US')} CP giá ${effectivePrice.toLocaleString('en-US')}đ (TK ${subAccount.code}).`,
          timestamp: new Date().toISOString(),
          read: false,
          symbol: payload.symbol,
        };

        return {
          orders: [newOrder, ...prev.orders],
          reservedCashByOrderId: nextReservedCash,
          reservedSharesByOrderId: nextReservedShares,
          positions: nextPositions,
          portfolioBySubAccount: nextPortfolioBySubAccount,
          notifications: [pendingNoti, ...prev.notifications],
        };
      });

      const timer = setTimeout(() => settlePendingOrder(orderId), 2200);
      pendingOrderTimers.set(orderId, timer);

      return { ok: true, order: newOrder };
    },

    placeOddLotSell: ({ symbol, quantity, price }) => {
      const state = get();
      return state.placeOrder({
        symbol,
        side: 'SELL',
        orderType: 'LO',
        price,
        quantity,
        subAccountId: state.activeSubAccountId,
      });
    },

    modifyOrder: (orderId, nextPrice) => {
      const state = get();
      const target = state.orders.find((o) => o.id === orderId);
      if (!target || target.status !== 'PENDING') {
        return { ok: false, error: 'Chỉ có thể sửa lệnh đang chờ khớp.' };
      }
      const tickerRow = state.tickers.find((t) => t.symbol === target.symbol);
      const refPrice = Number(tickerRow?.refPrice ?? target.orderPrice);
      const bands = computePriceBands(refPrice, target.exchange);
      const floorPrice = Number(tickerRow?.floorPrice ?? bands?.floor ?? 0);
      const ceilPrice = Number(tickerRow?.ceilPrice ?? bands?.ceiling ?? 0);

      if (!isPriceWithinBands(nextPrice, floorPrice, ceilPrice)) {
        return { ok: false, error: 'Giá sửa vượt ngoài biên độ Trần/Sàn.' };
      }
      const validPrice = roundToValidTick(nextPrice, target.exchange, 'nearest');
      set((prev) => ({
        orders: prev.orders.map((o) =>
          o.id === orderId ? { ...o, orderPrice: validPrice } : o
        ),
      }));
      return { ok: true };
    },

    cancelOrder: (orderId) => {
      const state = get();
      const target = state.orders.find((o) => o.id === orderId);
      if (
        !target ||
        (target.status !== 'PENDING' && target.status !== 'PARTIAL')
      ) {
        return false;
      }

      const timer = pendingOrderTimers.get(orderId);
      if (timer) {
        clearTimeout(timer);
        pendingOrderTimers.delete(orderId);
      }

      set((prev) => {
        const cashReservation = prev.reservedCashByOrderId[orderId];
        const shareReservation = prev.reservedSharesByOrderId[orderId];
        const nextReservedCash = { ...prev.reservedCashByOrderId };
        delete nextReservedCash[orderId];
        const nextReservedShares = { ...prev.reservedSharesByOrderId };
        delete nextReservedShares[orderId];

        const nextPortfolioBySubAccount = { ...prev.portfolioBySubAccount };
        if (cashReservation) {
          const cur = nextPortfolioBySubAccount[cashReservation.subAccountId];
          if (cur) {
            nextPortfolioBySubAccount[cashReservation.subAccountId] = {
              ...cur,
              buyingPower: (cur.buyingPower ?? cur.cashBalance) + cashReservation.amount,
            };
          }
        }

        const nextPositions = shareReservation
          ? prev.positions.map((p) =>
              p.symbol === shareReservation.symbol
                ? {
                    ...p,
                    availableQty: p.availableQty + shareReservation.quantity,
                  }
                : p
            )
          : prev.positions;

        return {
          orders: prev.orders.map((o) =>
            o.id === orderId ? { ...o, status: 'CANCELLED' as const } : o
          ),
          reservedCashByOrderId: nextReservedCash,
          reservedSharesByOrderId: nextReservedShares,
          portfolioBySubAccount: nextPortfolioBySubAccount,
          positions: nextPositions,
        };
      });
      return true;
    },

    addConditionalOrder: (payload) =>
      set((prev) => ({
        conditionalOrders: [
          {
            ...payload,
            id: `COND-${Date.now().toString().slice(-5)}`,
            status: 'ACTIVE',
          },
          ...prev.conditionalOrders,
        ],
        notifications: [
          {
            id: `noti-cond-${Date.now()}`,
            category: 'ORDER',
            title: `Cài đặt lệnh điều kiện ${payload.symbol.split(':')[1] ?? payload.symbol}`,
            message: `${payload.strategy} · ${payload.quantity.toLocaleString('en-US')} CP @ ${payload.orderPrice.toLocaleString('en-US')}đ`,
            timestamp: new Date().toISOString(),
            read: false,
            symbol: payload.symbol,
          },
          ...prev.notifications,
        ],
      })),

    withdrawCash: (payload) => {
      const state = get();
      const subId = state.activeSubAccountId;
      const summary = state.portfolioBySubAccount[subId];
      const bank = state.bankAccounts.find((b) => b.id === payload.bankAccountId);
      if (!summary || !bank) {
        return { ok: false, error: 'Không tìm thấy tiểu khoản hoặc ngân hàng thụ hưởng.' };
      }
      if (payload.amountVnd > summary.cashBalance) {
        return { ok: false, error: 'Số dư tiền mặt không đủ để thực hiện giao dịch.' };
      }

      set((prev) => {
        const cur = prev.portfolioBySubAccount[subId];
        const nextCash = Math.max(0, cur.cashBalance - payload.amountVnd);
        const nextBuyingPower =
          cur.buyingPower !== undefined
            ? Math.max(0, cur.buyingPower - payload.amountVnd)
            : undefined;
        const nextSummary: PortfolioSummary = {
          ...cur,
          cashBalance: nextCash,
          totalNav: cur.stockValue + nextCash,
          buyingPower: nextBuyingPower,
        };
        const subCode =
          prev.subAccounts.find((s) => s.id === subId)?.code ?? '01';
        const tx: CashTransactionItem = {
          id: `tx-wd-${Date.now()}`,
          type: 'WITHDRAW',
          title: `Rút tiền về ${bank.shortCode} ${bank.accountNumberMasked}`,
          description: payload.note ?? 'Chuyển khoản nhanh Napas 24/7',
          amountVnd: payload.amountVnd,
          direction: 'OUT',
          status: 'COMPLETED',
          timestamp: new Date().toISOString(),
          subAccountCode: subCode,
        };
        const noti: NotificationItem = {
          id: `noti-wd-${Date.now()}`,
          category: 'CASH',
          title: 'Rút tiền thành công',
          message: `Đã chuyển ${payload.netReceivedVnd.toLocaleString('en-US')}đ về ${bank.shortCode} ${bank.accountNumberMasked}.`,
          timestamp: new Date().toISOString(),
          read: false,
        };
        return {
          portfolioBySubAccount: {
            ...prev.portfolioBySubAccount,
            [subId]: nextSummary,
          },
          subAccounts: prev.subAccounts.map((acc) =>
            acc.id === subId ? { ...acc, nav: nextSummary.totalNav } : acc
          ),
          cashTransactions: [tx, ...prev.cashTransactions],
          notifications: [noti, ...prev.notifications],
        };
      });

      return { ok: true };
    },

    advanceCash: (preview) =>
      set((prev) => {
        const subId = prev.activeSubAccountId;
        const cur = prev.portfolioBySubAccount[subId];
        const nextCash = cur.cashBalance + preview.netReceived;
        const nextSummary: PortfolioSummary = {
          ...cur,
          cashBalance: nextCash,
          totalNav: cur.stockValue + nextCash,
          buyingPower:
            cur.buyingPower !== undefined
              ? cur.buyingPower + preview.netReceived
              : nextCash,
        };
        const subCode =
          prev.subAccounts.find((s) => s.id === subId)?.code ?? '06';
        const tx: CashTransactionItem = {
          id: `tx-adv-${Date.now()}`,
          type: 'CASH_ADVANCE',
          title: 'Ứng trước tiền bán chứng khoán',
          description: `Ứng ${preview.requestedAmount.toLocaleString('en-US')}đ · Phí ${preview.estimatedFee.toLocaleString('en-US')}đ`,
          amountVnd: preview.netReceived,
          direction: 'IN',
          status: 'COMPLETED',
          timestamp: new Date().toISOString(),
          subAccountCode: subCode,
        };
        const noti: NotificationItem = {
          id: `noti-adv-${Date.now()}`,
          category: 'CASH',
          title: 'Ứng trước tiền bán thành công',
          message: `Đã ghi có ${preview.netReceived.toLocaleString('en-US')}đ vào sức mua tiểu khoản ${subCode}.`,
          timestamp: new Date().toISOString(),
          read: false,
        };
        return {
          portfolioBySubAccount: {
            ...prev.portfolioBySubAccount,
            [subId]: nextSummary,
          },
          subAccounts: prev.subAccounts.map((acc) =>
            acc.id === subId ? { ...acc, nav: nextSummary.totalNav } : acc
          ),
          cashAdvanceEligible: Math.max(
            0,
            prev.cashAdvanceEligible - preview.requestedAmount
          ),
          cashTransactions: [tx, ...prev.cashTransactions],
          notifications: [noti, ...prev.notifications],
        };
      }),

    simulateDeposit: (amountVnd, memo) =>
      set((prev) => {
        const subId = prev.activeSubAccountId;
        const cur = prev.portfolioBySubAccount[subId];
        const nextCash = cur.cashBalance + amountVnd;
        const nextSummary: PortfolioSummary = {
          ...cur,
          cashBalance: nextCash,
          totalNav: cur.stockValue + nextCash,
          buyingPower:
            cur.buyingPower !== undefined ? cur.buyingPower + amountVnd : nextCash,
        };
        const subCode =
          prev.subAccounts.find((s) => s.id === subId)?.code ?? '06';
        const tx: CashTransactionItem = {
          id: `tx-dep-${Date.now()}`,
          type: 'DEPOSIT',
          title: 'Nộp tiền nhanh VietQR',
          description: memo ?? `Ghi có tức thì vào tiểu khoản ${subCode}`,
          amountVnd,
          direction: 'IN',
          status: 'COMPLETED',
          timestamp: new Date().toISOString(),
          subAccountCode: subCode,
        };
        const noti: NotificationItem = {
          id: `noti-dep-${Date.now()}`,
          category: 'CASH',
          title: 'Nộp tiền VietQR thành công',
          message: `Tiểu khoản ${subCode} đã nhận +${amountVnd.toLocaleString('en-US')}đ.`,
          timestamp: new Date().toISOString(),
          read: false,
        };
        return {
          portfolioBySubAccount: {
            ...prev.portfolioBySubAccount,
            [subId]: nextSummary,
          },
          subAccounts: prev.subAccounts.map((acc) =>
            acc.id === subId ? { ...acc, nav: nextSummary.totalNav } : acc
          ),
          cashTransactions: [tx, ...prev.cashTransactions],
          notifications: [noti, ...prev.notifications],
        };
      }),

    addBankAccount: (bank) =>
      set((prev) => {
        const makeDefault = Boolean(bank.isDefault || prev.bankAccounts.length === 0);
        const newBank: BankAccountItem = {
          ...bank,
          id: `bank-${Date.now()}`,
          isDefault: makeDefault,
        };
        const existing = makeDefault
          ? prev.bankAccounts.map((b) => ({ ...b, isDefault: false }))
          : prev.bankAccounts;
        return { bankAccounts: [newBank, ...existing] };
      }),

    removeBankAccount: (bankId) =>
      set((prev) => {
        const remaining = prev.bankAccounts.filter((b) => b.id !== bankId);
        if (remaining.length > 0 && !remaining.some((b) => b.isDefault)) {
          remaining[0] = { ...remaining[0], isDefault: true };
        }
        return { bankAccounts: remaining };
      }),

    setDefaultBankAccount: (bankId) =>
      set((prev) => ({
        bankAccounts: prev.bankAccounts.map((b) => ({
          ...b,
          isDefault: b.id === bankId,
        })),
      })),

    registerRightsIssue: (id, qty) =>
      set((prev) => {
        const target = prev.rightsIssues.find((r) => r.id === id);
        if (!target) return prev;
        const regQty = qty ?? target.maxEligibleQty;
        const noti: NotificationItem = {
          id: `noti-ri-${Date.now()}`,
          category: 'EVENT',
          title: `Đã đăng ký quyền mua ${target.symbol.split(':')[1] ?? target.symbol}`,
          message: `Đăng ký thành công ${regQty.toLocaleString('en-US')} CP giá ${target.issuePrice.toLocaleString('en-US')}đ/CP.`,
          timestamp: new Date().toISOString(),
          read: false,
          symbol: target.symbol,
        };
        return {
          rightsIssues: prev.rightsIssues.map((r) =>
            r.id === id
              ? { ...r, status: 'REGISTERED' as const, registeredQty: regQty }
              : r
          ),
          notifications: [noti, ...prev.notifications],
        };
      }),

    createPriceAlert: (config) =>
      set((prev) => {
        const ticker = config.symbol.split(':')[1] ?? config.symbol;
        const alertItem: PriceAlertConfig = {
          ...config,
          id: config.id ?? `alert-${Date.now()}`,
        };
        const noti: NotificationItem = {
          id: `noti-alert-${Date.now()}`,
          category: 'ALERT',
          title: `Đã bật cảnh báo giá ${ticker}`,
          message: `Điều kiện ${config.condition} tại ngưỡng ${config.threshold}.`,
          timestamp: new Date().toISOString(),
          read: false,
          symbol: config.symbol,
        };
        return {
          priceAlerts: [alertItem, ...prev.priceAlerts],
          notifications: [noti, ...prev.notifications],
        };
      }),

    markNotificationRead: (id) =>
      set((prev) => ({
        notifications: prev.notifications.map((n) =>
          n.id === id ? { ...n, read: true } : n
        ),
      })),

    markAllNotificationsRead: () =>
      set((prev) => ({
        notifications: prev.notifications.map((n) => ({ ...n, read: true })),
      })),

    pushNotification: (item) =>
      set((prev) => ({
        notifications: [
          {
            ...item,
            id: `noti-${Date.now()}`,
            timestamp: new Date().toISOString(),
            read: false,
          },
          ...prev.notifications,
        ],
      })),

    revokeDeviceSession: (deviceId) =>
      set((prev) => ({
        deviceSessions: prev.deviceSessions.filter(
          (d) => d.isCurrent || d.id !== deviceId
        ),
      })),

    selectPaywallPlan: (selectedPaywallPlanId) =>
      set({ selectedPaywallPlanId }),

    sendSupportMessage: (text) => {
      const clean = text.trim();
      if (!clean) return;
      const userMsg: SupportChatMessage = {
        id: `msg-user-${Date.now()}`,
        sender: 'USER',
        text: clean,
        timestamp: nowHms().slice(0, 5),
      };
      set((prev) => ({
        supportMessages: [...prev.supportMessages, userMsg],
      }));
      setTimeout(() => {
        const reply: SupportChatMessage = {
          id: `msg-agent-${Date.now()}`,
          sender: 'AGENT',
          text: `Đã ghi nhận yêu cầu "${clean}". Bộ phận hỗ trợ FinPulse đã kiểm tra trên tiểu khoản mô phỏng của bạn.`,
          timestamp: nowHms().slice(0, 5),
        };
        set((prev) => ({
          supportMessages: [...prev.supportMessages, reply],
        }));
      }, 750);
    },

    selectFuturesSymbol: (selectedFuturesSymbol) =>
      set({ selectedFuturesSymbol }),

    closeDerivativesPosition: (positionId) =>
      set((prev) => ({
        derivativesPositions: prev.derivativesPositions.filter(
          (p) => p.id !== positionId
        ),
      })),

    createSipPlan: (payload) =>
      set((prev) => ({
        sipSubscriptions: [payload, ...prev.sipSubscriptions],
        notifications: [
          {
            id: `noti-sip-${Date.now()}`,
            category: 'CASH',
            title: `Đăng ký đầu tư định kỳ ${payload.fundCode}`,
            message: `${payload.amountVnd.toLocaleString('en-US')}đ (${payload.frequency}, ngày ${payload.executionDay}).`,
            timestamp: new Date().toISOString(),
            read: false,
          },
          ...prev.notifications,
        ],
      })),

    setEkycStep: (step) =>
      set((prev) => ({ ekyc: { ...prev.ekyc, step } })),
    completeIdScan: () =>
      set((prev) => ({
        ekyc: { ...prev.ekyc, idCaptured: true, step: Math.max(prev.ekyc.step, 1) },
      })),
    completeLiveness: () =>
      set((prev) => ({
        ekyc: {
          ...prev.ekyc,
          livenessPassed: true,
          step: Math.max(prev.ekyc.step, 2),
        },
      })),
    completeNfc: () =>
      set((prev) => ({
        ekyc: {
          ...prev.ekyc,
          nfcVerified: true,
          step: Math.max(prev.ekyc.step, 3),
        },
      })),
    completeContractSign: (signatureBase64) =>
      set((prev) => ({
        ekyc: {
          ...prev.ekyc,
          contractSigned: true,
          signatureBase64,
          step: 5,
        },
      })),
    resetEkyc: () =>
      set({
        ekyc: {
          step: 0,
          idCaptured: false,
          livenessPassed: false,
          nfcVerified: false,
          contractSigned: false,
          signatureBase64: null,
        },
      }),

    requestLoginOtp: (rawPhone) => {
      const cleanPhone = normalizeVnPhone(rawPhone);
      const exists = get().mockRegisteredUsers.some(
        (u) => normalizeVnPhone(u.phone) === cleanPhone
      );
      if (!exists) {
        return {
          ok: false,
          error:
            'Số điện thoại chưa được đăng ký, vui lòng tạo tài khoản mới.',
          suggestSwitchMode: 'register',
        };
      }
      return { ok: true };
    },

    requestRegisterOtp: (payload) => {
      const cleanPhone = normalizeVnPhone(payload.phone);
      const exists = get().mockRegisteredUsers.some(
        (u) => normalizeVnPhone(u.phone) === cleanPhone
      );
      if (exists) {
        return {
          ok: false,
          error: 'Số điện thoại đã được sử dụng.',
        };
      }
      return { ok: true };
    },

    verifyAuthOtp: (payload) => {
      const cleanPhone = normalizeVnPhone(payload.phone);
      const expectedOtp = get().mockOtpCode || '123456';
      if (payload.otp.trim() !== expectedOtp) {
        return {
          ok: false,
          error: `Mã OTP không chính xác (nhập ${expectedOtp} để thử nghiệm).`,
        };
      }

      if (payload.mode === 'register') {
        const cleanName = payload.fullName?.trim() || 'Nhà đầu tư FinPulse';
        const existing = get().mockRegisteredUsers.find(
          (u) => normalizeVnPhone(u.phone) === cleanPhone
        );
        if (existing) {
          set({
            currentUser: existing,
            recentAuthUser: existing,
            isAuthenticated: true,
          });
          return { ok: true };
        }
        const newUser: MockAuthUser = {
          fullName: cleanName,
          phone: cleanPhone,
          createdAt: new Date().toISOString(),
        };
        set((prev) => ({
          mockRegisteredUsers: [newUser, ...prev.mockRegisteredUsers],
          currentUser: newUser,
          recentAuthUser: newUser,
          isAuthenticated: true,
        }));
        return { ok: true };
      }

      const found = get().mockRegisteredUsers.find(
        (u) => normalizeVnPhone(u.phone) === cleanPhone
      );
      if (!found) {
        return {
          ok: false,
          error:
            'Số điện thoại chưa được đăng ký, vui lòng tạo tài khoản mới.',
          suggestSwitchMode: 'register',
        };
      }
      set({
        currentUser: found,
        recentAuthUser: found,
        isAuthenticated: true,
      });
      return { ok: true };
    },

    setSelectedAuthTheme: (selectedAuthTheme) => set({ selectedAuthTheme }),

    cycleAuthTheme: () =>
      set((prev) => ({
        selectedAuthTheme: getNextSeasonalTheme(prev.selectedAuthTheme),
      })),

    logoutAuth: () =>
      set({
        currentUser: null,
        isAuthenticated: false,
      }),
  };
});
