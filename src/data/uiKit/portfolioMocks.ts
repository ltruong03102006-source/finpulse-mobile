import type {
  AllocationSlice,
  BankAccountItem,
  CashAdvancePreview,
  CashTransactionItem,
  MonthlyCashFlowItem,
  MonthlyPnlItem,
  PortfolioSummary,
  PositionCardData,
  SettlementMilestone,
  SubAccountItem,
} from '@/components/types/uiModels';

export interface MarginHealthSummary {
  rttPercent: number;
  callThresholdPercent?: number;
  forceSellThresholdPercent?: number;
  maxScalePercent?: number;
}

export interface VietQRDepositInfo {
  qrValue: string;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
  transferMemo: string;
  amountVnd?: number;
}

export const MOCK_SUB_ACCOUNTS: SubAccountItem[] = [
  {
    id: 'sub-01',
    code: '01',
    label: '01 - Thường',
    accountType: 'NORMAL',
    nav: 482_500_000,
  },
  {
    id: 'sub-06',
    code: '06',
    label: '06 - Ký quỹ (Margin)',
    accountType: 'MARGIN',
    nav: 1_245_800_000,
  },
  {
    id: 'sub-08',
    code: '08',
    label: '08 - Phái sinh',
    accountType: 'DERIVATIVE',
    nav: 196_400_000,
  },
];

export const MOCK_MARGIN_HEALTH_BY_SUB_ACCOUNT: Record<
  string,
  MarginHealthSummary
> = {
  'sub-06': {
    rttPercent: 118.4,
    callThresholdPercent: 90,
    forceSellThresholdPercent: 80,
    maxScalePercent: 160,
  },
};

export const MOCK_PORTFOLIO_SUMMARY: PortfolioSummary = {
  accountName: 'Nguyễn Minh Quân',
  subAccountCode: '06 - Ký quỹ (Margin)',
  totalNav: 1_245_800_000,
  cashBalance: 214_600_000,
  stockValue: 1_031_200_000,
  dayPnl: 18_450_000,
  dayPnlPercent: 1.5,
  totalPnl: 164_300_000,
  totalPnlPercent: 15.19,
  buyingPower: 428_900_000,
};

export const MOCK_PORTFOLIO_SUMMARY_BY_SUB_ACCOUNT: Record<
  string,
  PortfolioSummary
> = {
  'sub-01': {
    accountName: 'Nguyễn Minh Quân',
    subAccountCode: '01 - Thường',
    totalNav: 482_500_000,
    cashBalance: 112_300_000,
    stockValue: 370_200_000,
    dayPnl: 4_120_000,
    dayPnlPercent: 0.86,
    totalPnl: 52_800_000,
    totalPnlPercent: 12.29,
    buyingPower: 112_300_000,
  },
  'sub-06': MOCK_PORTFOLIO_SUMMARY,
  'sub-08': {
    accountName: 'Nguyễn Minh Quân',
    subAccountCode: '08 - Phái sinh',
    totalNav: 196_400_000,
    cashBalance: 141_200_000,
    stockValue: 55_200_000,
    dayPnl: 3_750_000,
    dayPnlPercent: 1.95,
    totalPnl: 24_400_000,
    totalPnlPercent: 14.19,
    buyingPower: 141_200_000,
  },
};

/**
 * Portfolio holdings with available quantity, T+1/T+2 pending settlement,
 * and odd-lot remainders (35, 48, 19 shares) for OddLotOrderSheet.
 */
export const MOCK_POSITIONS: PositionCardData[] = [
  {
    symbol: 'HOSE:FPT',
    exchange: 'HOSE',
    companyName: 'Công ty Cổ phần FPT',
    totalQty: 2435, // includes 35 odd-lot shares
    availableQty: 1935,
    pendingT1Qty: 300,
    pendingT2Qty: 200,
    avgCost: 131_800,
    marketPrice: 149_500,
    refPrice: 148_000,
    pnlAmount: 43_099_500,
    pnlPercent: 13.43,
  },
  {
    symbol: 'HOSE:VNM',
    exchange: 'HOSE',
    companyName: 'Công ty Cổ phần Sữa Việt Nam',
    totalQty: 3248, // includes 48 odd-lot shares
    availableQty: 2748,
    pendingT1Qty: 500,
    pendingT2Qty: 0,
    avgCost: 65_400,
    marketPrice: 68_600,
    refPrice: 68_200,
    pnlAmount: 10_393_600,
    pnlPercent: 4.89,
  },
  {
    symbol: 'HOSE:SSI',
    exchange: 'HOSE',
    companyName: 'Công ty Cổ phần Chứng khoán SSI',
    totalQty: 8000,
    availableQty: 6000,
    pendingT1Qty: 1000,
    pendingT2Qty: 1000,
    avgCost: 24_900,
    marketPrice: 28_350,
    refPrice: 26_500,
    pnlAmount: 27_600_000,
    pnlPercent: 13.86,
  },
  {
    symbol: 'HNX:IDC',
    exchange: 'HNX',
    companyName: 'Tổng Công ty IDICO - CTCP',
    totalQty: 2500,
    availableQty: 2000,
    pendingT1Qty: 0,
    pendingT2Qty: 500,
    avgCost: 55_100,
    marketPrice: 53_900,
    refPrice: 54_200,
    pnlAmount: -3_000_000,
    pnlPercent: -2.18,
  },
  {
    symbol: 'UPCOM:ACV',
    exchange: 'UPCOM',
    companyName:
      'Tổng Công ty Cảng hàng không Việt Nam - Công ty Cổ phần Hạ tầng Hàng không',
    totalQty: 619, // includes 19 odd-lot shares
    availableQty: 619,
    pendingT1Qty: 0,
    pendingT2Qty: 0,
    avgCost: 118_500,
    marketPrice: 126_500,
    refPrice: 122_000,
    pnlAmount: 4_952_000,
    pnlPercent: 6.75,
  },
];

export const MOCK_ODD_LOT_POSITIONS: PositionCardData[] = MOCK_POSITIONS.filter(
  (p) => p.availableQty % 100 > 0
);

export const MOCK_ALLOCATION_SLICES: AllocationSlice[] = [
  { key: 'tech', label: 'Công nghệ (FPT)', value: 364_032_500, color: '#2563EB' },
  { key: 'fin', label: 'Chứng khoán (SSI)', value: 226_800_000, color: '#22C55E' },
  { key: 'cons', label: 'Tiêu dùng (VNM)', value: 222_812_800, color: '#F59E0B' },
  { key: 'ind', label: 'BĐS KCN & Cảng', value: 213_053_500, color: '#A855F7' },
  { key: 'cash', label: 'Tiền mặt khả dụng', value: 214_600_000, color: '#06B6D4' },
];

export const MOCK_BANK_ACCOUNTS: BankAccountItem[] = [
  {
    id: 'bank-vpb',
    bankName: 'Ngân hàng TMCP Việt Nam Thịnh Vượng (VPBank)',
    shortCode: 'VPB',
    accountNumberMasked: '•••• 4829',
    accountHolder: 'NGUYEN MINH QUAN',
    isDefault: true,
  },
  {
    id: 'bank-vcb',
    bankName: 'Ngân hàng TMCP Ngoại thương Việt Nam (Vietcombank)',
    shortCode: 'VCB',
    accountNumberMasked: '•••• 9104',
    accountHolder: 'NGUYEN MINH QUAN',
    isDefault: false,
  },
  {
    id: 'bank-tcb',
    bankName: 'Ngân hàng TMCP Kỹ thương Việt Nam (Techcombank)',
    shortCode: 'TCB',
    accountNumberMasked: '•••• 3371',
    accountHolder: 'NGUYEN MINH QUAN',
    isDefault: false,
  },
];

export const MOCK_VIETQR_DEPOSIT: VietQRDepositInfo = {
  qrValue:
    '00020101021138570010A00000072701270006970432011300110688899990208QRIBFTTA53037045408500000005802VN62180814NOPCK 0068990663049F2A',
  bankName: 'VPBank Hội Sở',
  accountNumber: '0011068889999',
  accountHolder: 'CTCP CHUNG KHOAN FINPULSE',
  transferMemo: 'NOPCK 00689906 NGUYEN MINH QUAN',
  amountVnd: 50_000_000,
};

export const MOCK_CASH_ADVANCE_PREVIEW: CashAdvancePreview = {
  eligibleAmount: 141_750_000,
  requestedAmount: 100_000_000,
  advanceDays: 2,
  feeRatePercent: 0.035,
  estimatedFee: 70_000,
  netReceived: 99_930_000,
};

export const MOCK_SETTLEMENT_TIMELINE: SettlementMilestone[] = [
  {
    id: 'stl-t0',
    settlementDate: '2026-12-15',
    cycleLabel: 'T+0',
    symbol: 'HOSE:SSI',
    description: 'Bán 5,000 CP SSI khớp giá 28,350 — chờ bù trừ tiền bán',
    cashAmount: 141_395_625,
    status: 'PENDING',
  },
  {
    id: 'stl-t1',
    settlementDate: '2026-12-16',
    cycleLabel: 'T+1',
    symbol: 'HOSE:FPT',
    description: 'Nhận 300 CP FPT mua ngày 14/12 về tài khoản lúc 11:30',
    quantity: 300,
    status: 'PENDING',
  },
  {
    id: 'stl-t2',
    settlementDate: '2026-12-17',
    cycleLabel: 'T+2',
    symbol: 'HOSE:SSI',
    description: 'Tiền bán 5,000 CP SSI về sức mua thực rút',
    cashAmount: 141_395_625,
    status: 'PENDING',
  },
  {
    id: 'stl-done',
    settlementDate: '2026-12-14',
    cycleLabel: 'T+2',
    symbol: 'HOSE:VNM',
    description: 'Đã tất toán 1,000 CP VNM về tiểu khoản 01',
    quantity: 1000,
    status: 'SETTLED',
  },
];

export const MOCK_CASH_TRANSACTIONS: CashTransactionItem[] = [
  {
    id: 'tx-dep-01',
    type: 'DEPOSIT',
    title: 'Nộp tiền nhanh VietQR',
    description: 'VPBank •••• 4829 · NOPCK 00689906',
    amountVnd: 50_000_000,
    direction: 'IN',
    status: 'COMPLETED',
    timestamp: '2026-12-15T09:12:00Z',
    subAccountCode: '06',
  },
  {
    id: 'tx-div-02',
    type: 'DIVIDEND',
    title: 'Cổ tức tiền mặt HOSE:VNM',
    description: 'Đợt 1/2026 · 1,000 CP × 1,500đ',
    amountVnd: 1_500_000,
    direction: 'IN',
    status: 'COMPLETED',
    timestamp: '2026-12-14T10:00:00Z',
    subAccountCode: '01',
    symbol: 'HOSE:VNM',
  },
  {
    id: 'tx-adv-03',
    type: 'CASH_ADVANCE',
    title: 'Ứng trước tiền bán SSI',
    description: 'Phí ứng 70,000đ · Tiền về tức thì',
    amountVnd: 99_930_000,
    direction: 'IN',
    status: 'COMPLETED',
    timestamp: '2026-12-15T11:08:00Z',
    subAccountCode: '06',
    symbol: 'HOSE:SSI',
  },
  {
    id: 'tx-wd-04',
    type: 'WITHDRAW',
    title: 'Rút tiền về VCB •••• 9104',
    description: 'Chuyển khoản Napas 24/7 đang xử lý',
    amountVnd: 25_000_000,
    direction: 'OUT',
    status: 'PENDING',
    timestamp: '2026-12-15T14:20:00Z',
    subAccountCode: '01',
  },
  {
    id: 'tx-fee-05',
    type: 'FEE_TAX',
    title: 'Phí giao dịch & Thuế TNCN bán',
    description: 'Lệnh bán 5,000 CP HOSE:SSI @ 28,350đ',
    amountVnd: 354_375,
    direction: 'OUT',
    status: 'COMPLETED',
    timestamp: '2026-12-15T10:31:50Z',
    subAccountCode: '06',
    symbol: 'HOSE:SSI',
  },
];

export const MOCK_MONTHLY_PNL_BY_SUB_ACCOUNT: Record<string, MonthlyPnlItem[]> = {
  'sub-01': [
    { month: 'T7', pnl: 9_400_000 },
    { month: 'T8', pnl: -4_200_000 },
    { month: 'T9', pnl: 14_800_000 },
    { month: 'T10', pnl: -3_100_000 },
    { month: 'T11', pnl: 16_200_000 },
    { month: 'T12', pnl: 19_700_000 },
  ],
  'sub-06': [
    { month: 'T7', pnl: 34_200_000 },
    { month: 'T8', pnl: -15_800_000 },
    { month: 'T9', pnl: 48_500_000 },
    { month: 'T10', pnl: -11_400_000 },
    { month: 'T11', pnl: 62_300_000 },
    { month: 'T12', pnl: 46_500_000 },
  ],
  'sub-08': [
    { month: 'T7', pnl: 5_600_000 },
    { month: 'T8', pnl: -2_900_000 },
    { month: 'T9', pnl: 7_200_000 },
    { month: 'T10', pnl: 4_100_000 },
    { month: 'T11', pnl: -1_800_000 },
    { month: 'T12', pnl: 12_200_000 },
  ],
};

export const MOCK_MONTHLY_CASH_FLOW_BY_SUB_ACCOUNT: Record<
  string,
  MonthlyCashFlowItem[]
> = {
  'sub-01': [
    { month: 'T7', deposit: 60_000_000, withdraw: 15_000_000 },
    { month: 'T8', deposit: 40_000_000, withdraw: 20_000_000 },
    { month: 'T9', deposit: 85_000_000, withdraw: 10_000_000 },
    { month: 'T10', deposit: 30_000_000, withdraw: 25_000_000 },
    { month: 'T11', deposit: 70_000_000, withdraw: 18_000_000 },
    { month: 'T12', deposit: 50_000_000, withdraw: 12_000_000 },
  ],
  'sub-06': [
    { month: 'T7', deposit: 180_000_000, withdraw: 45_000_000 },
    { month: 'T8', deposit: 120_000_000, withdraw: 75_000_000 },
    { month: 'T9', deposit: 210_000_000, withdraw: 30_000_000 },
    { month: 'T10', deposit: 95_000_000, withdraw: 110_000_000 },
    { month: 'T11', deposit: 160_000_000, withdraw: 55_000_000 },
    { month: 'T12', deposit: 140_000_000, withdraw: 40_000_000 },
  ],
  'sub-08': [
    { month: 'T7', deposit: 35_000_000, withdraw: 10_000_000 },
    { month: 'T8', deposit: 25_000_000, withdraw: 15_000_000 },
    { month: 'T9', deposit: 45_000_000, withdraw: 8_000_000 },
    { month: 'T10', deposit: 30_000_000, withdraw: 12_000_000 },
    { month: 'T11', deposit: 50_000_000, withdraw: 20_000_000 },
    { month: 'T12', deposit: 40_000_000, withdraw: 10_000_000 },
  ],
};
