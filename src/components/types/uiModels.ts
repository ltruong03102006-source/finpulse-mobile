import type React from 'react';

export type ExchangeCode = 'HOSE' | 'HNX' | 'UPCOM' | (string & {});

export type PriceTone = 'ceil' | 'floor' | 'ref' | 'up' | 'down' | 'neutral';

export type OrderSide = 'BUY' | 'SELL';

export type OrderType = 'LO' | 'ATO' | 'ATC' | 'MP' | 'MTL' | 'MOK' | 'MAK';

export type OrderStatus =
  | 'PENDING'
  | 'PARTIAL'
  | 'FILLED'
  | 'CANCELLED'
  | 'REJECTED';

export type SessionPhase =
  | 'PRE'
  | 'ATO'
  | 'CONTINUOUS'
  | 'BREAK'
  | 'ATC'
  | 'CLOSED'
  | 'OFFLINE'
  | 'RECONNECTING';

export type SignalAction = 'BUY' | 'SELL' | 'HOLD' | 'WATCH';

export interface TickerRowData {
  symbol: string;
  ticker: string;
  exchange: ExchangeCode;
  companyName: string;
  sector?: string;
  price?: string | number | null;
  refPrice?: string | number | null;
  ceilPrice?: string | number | null;
  floorPrice?: string | number | null;
  change?: string | number | null;
  changePercent?: string | number | null;
  volume?: string | number | null;
  isWatched?: boolean;
  previousPrice?: string | number | null;
  sparklinePoints?: number[];
  sparkline?: React.ReactNode;
}

export interface OrderBookLevel {
  price: string | number;
  volume: string | number;
  tone?: PriceTone;
}

export interface OrderBookData {
  symbol: string;
  bids: OrderBookLevel[];
  asks: OrderBookLevel[];
  totalBidVolume?: string | number;
  totalAskVolume?: string | number;
}

export interface PositionCardData {
  symbol: string;
  exchange?: ExchangeCode;
  companyName?: string;
  totalQty: number;
  availableQty: number;
  pendingT1Qty: number;
  pendingT2Qty: number;
  avgCost: number;
  marketPrice: number;
  refPrice?: number;
  pnlAmount: number;
  pnlPercent: number;
}

export interface PortfolioSummary {
  accountName: string;
  subAccountCode: string;
  totalNav: number;
  cashBalance: number;
  stockValue: number;
  dayPnl: number;
  dayPnlPercent: number;
  totalPnl: number;
  totalPnlPercent: number;
  buyingPower?: number;
}

export interface SubAccountItem {
  id: string;
  code: string;
  label: string;
  accountType: 'NORMAL' | 'MARGIN' | 'DERIVATIVE';
  nav?: number;
}

export interface BankAccountItem {
  id: string;
  bankName: string;
  shortCode: string;
  accountNumberMasked: string;
  accountHolder: string;
  isDefault: boolean;
}

export type NotificationCategory = 'ORDER' | 'CASH' | 'ALERT' | 'EVENT';

export interface NotificationItem {
  id: string;
  category: NotificationCategory;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  symbol?: string;
}

export interface RightsIssueItem {
  id: string;
  symbol: string;
  exchange?: ExchangeCode;
  title: string;
  ratio: string;
  issuePrice: number;
  maxEligibleQty: number;
  registeredQty?: number;
  deadline: string;
  status: 'OPEN' | 'REGISTERED' | 'CLOSED';
}

export interface NewsItem {
  id: string;
  title: string;
  source: string;
  publishedAt: string;
  summary?: string;
  relatedSymbols: Array<{
    symbol: string;
    changePercent?: number | null;
  }>;
}

export interface TopMoverItem {
  symbol: string;
  ticker: string;
  exchange: ExchangeCode;
  companyName?: string;
  price: string | number;
  refPrice?: string | number | null;
  ceilPrice?: string | number | null;
  floorPrice?: string | number | null;
  changePercent?: string | number | null;
  volume?: string | number | null;
  foreignNetVolume?: string | number | null;
  sparklinePoints?: number[];
}

export interface FinancialMetricItem {
  code: string;
  label: string;
  value: string | number | null;
  unit?: string;
  description?: string;
  highlightTone?: 'up' | 'down' | 'brand' | 'neutral';
  reason?: string | null;
}

export interface TechnicalSignalCardData {
  symbol?: string;
  exchange?: ExchangeCode;
  companyName?: string;
  action: SignalAction;
  ma20: number | null;
  rsi14: number | null;
  volumeRatio: number | null;
  barCount: number;
  reasons: string[];
}

export interface CorporateActionCardData {
  symbol: string;
  actionId: string;
  actionType: 'cash_dividend' | 'stock_dividend' | (string & {});
  cashAmount?: string | number | null;
  currency?: string;
  splitNumerator?: string | number | null;
  splitDenominator?: string | number | null;
  exDate?: string | null;
  recordDate?: string | null;
  payableDate?: string | null;
}

export interface FundamentalPeriodData {
  fiscalPeriod: string;
  revenue: string | number | null;
  netIncome: string | number | null;
  publishedAt: string | null;
  publishedKnown: boolean;
}

export interface GlobalSearchResultItem {
  id: string;
  type: 'SYMBOL' | 'FEATURE';
  title: string;
  subtitle?: string;
  exchange?: ExchangeCode;
}

export interface CashAdvancePreview {
  eligibleAmount: number;
  requestedAmount: number;
  advanceDays: number;
  feeRatePercent: number;
  estimatedFee: number;
  netReceived: number;
}

export interface StatementExportRequest {
  statementType: 'CASH' | 'SECURITIES' | 'TAX_FEE';
  dateRange: '7D' | '30D' | '90D' | 'YTD';
  format: 'PDF' | 'CSV' | 'EMAIL';
}

export interface SettlementMilestone {
  id: string;
  settlementDate: string;
  cycleLabel: 'T+0' | 'T+1' | 'T+2';
  symbol?: string;
  description: string;
  cashAmount?: number;
  quantity?: number;
  status: 'PENDING' | 'SETTLED';
}

export type PriceAlertCondition =
  | 'PRICE_ABOVE'
  | 'PRICE_BELOW'
  | 'PCT_CHANGE'
  | 'VOL_SPIKE';

export interface PriceAlertConfig {
  id?: string;
  symbol: string;
  condition: PriceAlertCondition;
  threshold: string;
  pushEnabled: boolean;
}

export interface DeviceSessionItem {
  id: string;
  deviceName: string;
  platform: 'iOS' | 'Android' | 'Web';
  location: string;
  lastActive: string;
  isCurrent: boolean;
  isSmartOtpTrusted: boolean;
}

export interface BrokerContact {
  id: string;
  name: string;
  brokerCode: string;
  branchName: string;
  avatarUrl?: string;
  phone: string;
  chatAvailable?: boolean;
  rating?: number;
}

export interface PaywallPlan {
  id: string;
  name: string;
  billingCycle: 'MONTHLY' | 'YEARLY';
  priceVnd: number;
  originalPriceVnd?: number;
  savingsBadge?: string;
  features: string[];
  recommended?: boolean;
}

export type TechnicalIndicatorKey =
  | 'MA'
  | 'MA50'
  | 'EMA'
  | 'BOLL'
  | 'RSI'
  | 'MACD';

export interface CandleDatum {
  time: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  isComplete?: boolean;
}

export interface FinancialBarDatum {
  period: string;
  revenue: number;
  netIncome: number;
}

export interface LineAreaPoint {
  label: string;
  value: number;
}

export interface AllocationSlice {
  key: string;
  label: string;
  value: number;
  color: string;
}

export interface HeatmapTile {
  symbol: string;
  ticker: string;
  weight: number;
  changePercent: number;
  isCeiling?: boolean;
  isFloor?: boolean;
}

export interface MarketIndexItem {
  code: string;
  label: string;
  value: number;
  refValue: number;
  change: number;
  changePercent: number;
  tradingValueVnd?: number;
  sparklinePoints?: number[];
}

export interface MatchedTradeTick {
  id: string;
  time: string;
  price: number;
  volume: number;
  side: 'M' | 'B' | 'ATO' | 'ATC';
}

export type ConditionalStrategyType =
  | 'STOP_LOSS'
  | 'TAKE_PROFIT'
  | 'TRAILING_STOP';

export interface ConditionalOrderPayload {
  symbol: string;
  side: OrderSide;
  strategy: ConditionalStrategyType;
  triggerPrice: number;
  trailingDelta: number;
  orderPrice: number;
  quantity: number;
  validFrom: string;
  validTo: string;
}

export interface FuturesContractItem {
  symbol: string;
  expiryDate: string;
  lastPrice: number;
  refPrice: number;
  basis: number;
  openInterest: number;
  volume: number;
}

export interface DerivativesPositionItem {
  id: string;
  contractSymbol: string;
  side: 'LONG' | 'SHORT';
  contractsQty: number;
  entryPrice: number;
  markPrice: number;
  initialMarginVnd: number;
  unrealizedPnlVnd: number;
}

export type SIPFrequency = 'WEEKLY' | 'BIWEEKLY' | 'MONTHLY';

export interface SIPAutoInvestPayload {
  fundCode: string;
  amountVnd: number;
  frequency: SIPFrequency;
  executionDay: number;
  autoDebitEnabled: boolean;
}

export interface WarrantSpecsData {
  symbol: string;
  underlyingSymbol: string;
  issuer: string;
  warrantType: 'CALL' | 'PUT';
  exercisePrice: number;
  conversionRatio: string;
  breakEvenPrice: number;
  maturityDate: string;
  daysToMaturity: number;
  effectiveGearing?: number;
}

export type CorporateEventKind = 'CASH_DIVIDEND' | 'STOCK_DIVIDEND' | 'AGM';

export interface CorporateCalendarEvent {
  id: string;
  symbol: string;
  kind: CorporateEventKind;
  exDate: string;
  title: string;
  cashPerShare?: number;
  stockRatio?: string;
}

export interface DateTimeRangeValue {
  start: Date;
  end: Date;
}

export interface DateTimeRangePreset {
  key: string;
  label: string;
  resolveRange: (now: Date) => DateTimeRangeValue;
}

export type NavTimeframeKey = '1T' | '3T' | '6T' | '1N';

export interface MonthlyPnlItem {
  month: string;
  pnl: number;
}

export interface MonthlyCashFlowItem {
  month: string;
  deposit: number;
  withdraw: number;
}

export type PushNotificationCategory =
  | NotificationCategory
  | 'SECURITY'
  | 'SYSTEM';

export interface PushNotificationPayload {
  id: string;
  category: PushNotificationCategory;
  title: string;
  body: string;
  timestamp?: string;
  symbol?: string;
  actionLabel?: string;
}

export type PushPermissionStatus = 'UNDETERMINED' | 'GRANTED' | 'DENIED';

export interface PushPreferencesState {
  enabled: boolean;
  orders: boolean;
  cash: boolean;
  priceAlerts: boolean;
  events: boolean;
  security: boolean;
  soundEnabled: boolean;
  quietHoursEnabled: boolean;
  quietHoursRange?: string;
}

export interface SupportChatAttachment {
  type: 'ORDER' | 'IMAGE';
  title: string;
  subtitle?: string;
}

export interface SupportChatMessage {
  id: string;
  sender: 'USER' | 'AGENT';
  text: string;
  timestamp: string;
  attachment?: SupportChatAttachment;
}

export interface ScoreHighlightChip {
  key: string;
  label: string;
  tone: 'up' | 'down' | 'brand' | 'muted';
}

export interface IntradayOrderItem {
  id: string;
  symbol: string;
  ticker: string;
  exchange: ExchangeCode;
  subAccountCode: string;
  side: OrderSide;
  orderType: OrderType;
  orderPrice: number;
  matchedPrice: number | null;
  quantity: number;
  matchedQty: number;
  status: OrderStatus;
  rejectReason?: string;
  placedAt: string;
}

export interface WithdrawCashPayload {
  bankAccountId: string;
  amountVnd: number;
  transferFeeVnd: number;
  netReceivedVnd: number;
  note?: string;
}

export type CashTransactionType =
  | 'DEPOSIT'
  | 'WITHDRAW'
  | 'CASH_ADVANCE'
  | 'DIVIDEND'
  | 'TRADE_SETTLEMENT'
  | 'FEE_TAX';

export type CashTransactionStatus = 'COMPLETED' | 'PENDING' | 'FAILED';

export interface CashTransactionItem {
  id: string;
  type: CashTransactionType;
  title: string;
  description: string;
  amountVnd: number;
  direction: 'IN' | 'OUT';
  status: CashTransactionStatus;
  timestamp: string;
  subAccountCode?: string;
  symbol?: string;
}

export interface OrderSubmitPayload {
  symbol: string;
  side: OrderSide;
  orderType: OrderType;
  price: number;
  quantity: number;
  subAccountId: string;
}
