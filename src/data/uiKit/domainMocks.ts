import type {
  BrokerContact,
  CorporateActionCardData,
  CorporateCalendarEvent,
  DerivativesPositionItem,
  DeviceSessionItem,
  FuturesContractItem,
  NewsItem,
  NotificationItem,
  PaywallPlan,
  PriceAlertConfig,
  RightsIssueItem,
  SIPAutoInvestPayload,
  SupportChatMessage,
  TechnicalSignalCardData,
  WarrantSpecsData,
} from '@/components/types/uiModels';

export interface BondOfferingItem {
  bondCode: string;
  annualYieldPercent: number;
  minPrincipalVnd?: number;
  maxPrincipalVnd?: number;
  stepVnd?: number;
  initialPrincipalVnd?: number;
  tenorOptionsMonths?: number[];
}

/**
 * Technical Signals covering all 4 SignalAction labels: BUY, SELL, HOLD, WATCH.
 */
export const MOCK_TECHNICAL_SIGNALS: TechnicalSignalCardData[] = [
  {
    symbol: 'HOSE:SSI',
    exchange: 'HOSE',
    companyName: 'Công ty Cổ phần Chứng khoán SSI',
    action: 'BUY',
    ma20: 25_650,
    rsi14: 66.8,
    volumeRatio: 2.34,
    barCount: 60,
    reasons: [
      'Giá vượt dứt khoát đỉnh ngắn hạn kèm thanh khoản gấp 2.34 lần TB20 phiên.',
      'Đường giá nằm trên MA20 và MACD cắt lên đường tín hiệu.',
    ],
  },
  {
    symbol: 'HOSE:NVL',
    exchange: 'HOSE',
    companyName: 'Tập đoàn Đầu tư Địa ốc No Va',
    action: 'SELL',
    ma20: 11_450,
    rsi14: 26.2,
    volumeRatio: 1.88,
    barCount: 60,
    reasons: [
      'Xuyên thủng vùng hỗ trợ MA20 với áp lực bán chủ động gia tăng.',
      'Động lượng ngắn hạn suy yếu mạnh, khuyến nghị hạ tỷ trọng quản trị rủi ro.',
    ],
  },
  {
    symbol: 'HOSE:FPT',
    exchange: 'HOSE',
    companyName: 'Công ty Cổ phần FPT',
    action: 'HOLD',
    ma20: 145_800,
    rsi14: 58.4,
    volumeRatio: 1.12,
    barCount: 60,
    reasons: [
      'Xu hướng tăng trung hạn ổn định trên MA20, chưa xuất hiện phân kỳ âm.',
      'Phù hợp tiếp tục nắm giữ theo mục tiêu trung hạn.',
    ],
  },
  {
    symbol: 'HNX:IDC',
    exchange: 'HNX',
    companyName: 'Tổng Công ty IDICO - CTCP',
    action: 'WATCH',
    ma20: 54_100,
    rsi14: 48.2,
    volumeRatio: 0.89,
    barCount: 60,
    reasons: [
      'Đang tích lũy biên độ hẹp quanh vùng MA20 với khối lượng cạn kiệt.',
      'Chờ phiên xác nhận dòng tiền vượt 54,500đ trước khi giải ngân mới.',
    ],
  },
];

export const MOCK_NEWS_ITEMS: NewsItem[] = [
  {
    id: 'news-01',
    title: 'Thanh khoản thị trường vượt 18,400 tỷ đồng, nhóm Chứng khoán dẫn dắt đà tăng',
    source: 'Bản tin Thị trường',
    publishedAt: '2026-12-15T14:15:00Z',
    summary:
      'Dòng tiền nội quay trở lại mạnh mẽ trong phiên chiều giúp VN-Index đóng cửa tăng hơn 8 điểm.',
    relatedSymbols: [
      { symbol: 'HOSE:SSI', changePercent: 6.98 },
      { symbol: 'HNX:SHS', changePercent: 9.89 },
    ],
  },
  {
    id: 'news-02',
    title: 'FPT ghi nhận doanh thu dịch vụ CNTT nước ngoài tăng trưởng hai chữ số trong Q3',
    source: 'Tổng hợp Doanh nghiệp',
    publishedAt: '2026-12-15T10:40:00Z',
    summary:
      'Lượng đơn hàng ký mới tại thị trường Nhật Bản và Châu Á - Thái Bình Dương tiếp tục lập kỷ lục mới.',
    relatedSymbols: [{ symbol: 'HOSE:FPT', changePercent: 1.01 }],
  },
  {
    id: 'news-03',
    title: 'Sản lượng tiêu thụ thép xây dựng tháng 11 phục hồi tích cực nhờ đầu tư công',
    source: 'Phân tích Ngành',
    publishedAt: '2026-12-14T16:20:00Z',
    summary:
      'Biên lợi nhuận gộp ngành thép cải thiện khi giá quặng sắt đầu vào ổn định.',
    relatedSymbols: [
      { symbol: 'HOSE:HPG', changePercent: 0 },
      { symbol: 'HNX:IDC', changePercent: -0.55 },
    ],
  },
];

export const MOCK_CORPORATE_EVENTS: CorporateCalendarEvent[] = [
  {
    id: 'evt-vnm-div',
    symbol: 'HOSE:VNM',
    kind: 'CASH_DIVIDEND',
    exDate: '2026-12-18',
    title: 'Tạm ứng cổ tức đợt 2/2026 bằng tiền mặt',
    cashPerShare: 1500,
  },
  {
    id: 'evt-fpt-stock',
    symbol: 'HOSE:FPT',
    kind: 'STOCK_DIVIDEND',
    exDate: '2026-12-22',
    title: 'Phát hành cổ phiếu trả cổ tức tỷ lệ 20:3',
    stockRatio: '15%',
  },
  {
    id: 'evt-acv-agm',
    symbol: 'UPCOM:ACV',
    kind: 'AGM',
    exDate: '2026-12-28',
    title: 'Họp Đại hội đồng Cổ đông bất thường 2026',
  },
];

export const MOCK_CORPORATE_ACTION_CARDS: CorporateActionCardData[] = [
  {
    symbol: 'HOSE:VNM',
    actionId: 'CA-VNM-2026-12',
    actionType: 'cash_dividend',
    cashAmount: 1500,
    currency: 'VND',
    exDate: '2026-12-18',
    recordDate: '2026-12-21',
    payableDate: '2027-01-12',
  },
  {
    symbol: 'HOSE:FPT',
    actionId: 'CA-FPT-2026-12',
    actionType: 'stock_dividend',
    splitNumerator: 3,
    splitDenominator: 20,
    exDate: '2026-12-22',
    recordDate: '2026-12-23',
    payableDate: null,
  },
];

export const MOCK_RIGHTS_ISSUES: RightsIssueItem[] = [
  {
    id: 'ri-ssi-2026',
    symbol: 'HOSE:SSI',
    exchange: 'HOSE',
    title: 'Quyền mua cổ phiếu phát hành thêm tỷ lệ 5:1',
    ratio: '5 : 1',
    issuePrice: 15_000,
    maxEligibleQty: 1600,
    registeredQty: 0,
    deadline: '2026-12-26',
    status: 'OPEN',
  },
  {
    id: 'ri-hpg-2026',
    symbol: 'HOSE:HPG',
    exchange: 'HOSE',
    title: 'Quyền mua cổ phiếu ESOP / phát hành ưu đãi',
    ratio: '10 : 1',
    issuePrice: 18_000,
    maxEligibleQty: 500,
    registeredQty: 500,
    deadline: '2026-12-20',
    status: 'REGISTERED',
  },
];

/**
 * Notifications grouped across all 4 categories: ORDER, CASH, ALERT, EVENT.
 */
export const MOCK_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'noti-order-1',
    category: 'ORDER',
    title: 'Khớp lệnh bán SSI',
    message: 'Lệnh bán 5,000 CP HOSE:SSI giá 28,350đ trên tiểu khoản 06 đã khớp toàn bộ.',
    timestamp: '2026-12-15T10:31:50Z',
    read: false,
    symbol: 'HOSE:SSI',
  },
  {
    id: 'noti-cash-1',
    category: 'CASH',
    title: 'Nộp tiền VietQR thành công',
    message: 'Tiểu khoản 06 vừa ghi có +50,000,000đ từ tài khoản VPBank •••• 4829.',
    timestamp: '2026-12-15T09:12:00Z',
    read: false,
  },
  {
    id: 'noti-alert-1',
    category: 'ALERT',
    title: 'Cảnh báo giá SSI chạm trần',
    message: 'HOSE:SSI đạt mức 28,350đ (+6.98%), vượt ngưỡng cảnh báo 28,000đ đã cài đặt.',
    timestamp: '2026-12-15T11:05:12Z',
    read: false,
    symbol: 'HOSE:SSI',
  },
  {
    id: 'noti-event-1',
    category: 'EVENT',
    title: 'Sắp đến ngày GDKHQ cổ tức VNM',
    message: 'HOSE:VNM chốt danh sách nhận cổ tức tiền mặt 1,500đ/CP vào ngày 18/12/2026.',
    timestamp: '2026-12-14T17:00:00Z',
    read: true,
    symbol: 'HOSE:VNM',
  },
];

export const MOCK_PRICE_ALERTS: PriceAlertConfig[] = [
  {
    id: 'alert-fpt-152',
    symbol: 'HOSE:FPT',
    condition: 'PRICE_ABOVE',
    threshold: '152000',
    pushEnabled: true,
  },
  {
    id: 'alert-vnm-65',
    symbol: 'HOSE:VNM',
    condition: 'PRICE_BELOW',
    threshold: '65000',
    pushEnabled: true,
  },
];

export const MOCK_DEVICE_SESSIONS: DeviceSessionItem[] = [
  {
    id: 'dev-01',
    deviceName: 'Pixel 10 Pro XL',
    platform: 'Android',
    location: 'TP. Hồ Chí Minh, VN',
    lastActive: 'Đang hoạt động',
    isCurrent: true,
    isSmartOtpTrusted: true,
  },
  {
    id: 'dev-02',
    deviceName: 'iPhone 16 Pro',
    platform: 'iOS',
    location: 'Hà Nội, VN',
    lastActive: '2 giờ trước',
    isCurrent: false,
    isSmartOtpTrusted: true,
  },
  {
    id: 'dev-03',
    deviceName: 'Chrome Web Terminal (Windows)',
    platform: 'Web',
    location: 'TP. Hồ Chí Minh, VN',
    lastActive: 'Hôm qua, 16:40',
    isCurrent: false,
    isSmartOtpTrusted: false,
  },
];

export const MOCK_BROKER_CONTACT: BrokerContact = {
  id: 'broker-01',
  name: 'Trần Hoàng Bảo Ngọc',
  brokerCode: 'RM-8842',
  branchName: 'Chi nhánh Hội Sở TP.HCM',
  phone: '0909884200',
  chatAvailable: true,
  rating: 4.9,
};

export const MOCK_PAYWALL_PLANS: PaywallPlan[] = [
  {
    id: 'plan-pro-monthly',
    name: 'FinPulse Pro Tháng',
    billingCycle: 'MONTHLY',
    priceVnd: 199_000,
    features: [
      'Độ sâu sổ lệnh 10 bước giá real-time',
      'Bộ lọc định lượng & tín hiệu kỹ thuật đa khung',
      'Cảnh báo giá & biến động dòng tiền tức thời',
    ],
  },
  {
    id: 'plan-pro-yearly',
    name: 'FinPulse Pro Năm',
    billingCycle: 'YEARLY',
    priceVnd: 1_790_000,
    originalPriceVnd: 2_388_000,
    savingsBadge: 'Tiết kiệm 25%',
    recommended: true,
    features: [
      'Toàn bộ đặc quyền FinPulse Pro Tháng',
      'Bản đồ nhiệt dòng tiền khối ngoại theo ngành',
      'Tích hợp SmartOTP ưu tiên & xuất sao kê không giới hạn',
    ],
  },
];

export const MOCK_SUPPORT_CHAT_MESSAGES: SupportChatMessage[] = [
  {
    id: 'chat-01',
    sender: 'AGENT',
    text: 'Xin chào Anh Quân, mình là Ngọc (Chuyên viên tư vấn RM-8842). Mình có thể hỗ trợ gì cho danh mục hôm nay?',
    timestamp: '14:10',
  },
  {
    id: 'chat-02',
    sender: 'USER',
    text: 'Kiểm tra giúp mình lệnh mua FPT vừa đặt trên tiểu khoản 06 nhé.',
    timestamp: '14:23',
    attachment: {
      type: 'ORDER',
      title: 'Lệnh MUA HOSE:FPT #ORD-20261215-001',
      subtitle: '1,000 CP · Giá LO 149,200đ · Chờ khớp',
    },
  },
  {
    id: 'chat-03',
    sender: 'AGENT',
    text: 'Lệnh LO 149,200đ đang xếp hàng ưu tiên ở bước giá 2 bên Dư mua. Thanh khoản vùng 149,500đ đang khớp tốt ạ.',
    timestamp: '14:24',
  },
];

// --- Extended Financial Products (Derivatives / Covered Warrants / Bonds / SIP) ---

export const MOCK_FUTURES_CONTRACTS: FuturesContractItem[] = [
  {
    symbol: 'VN30F2612',
    expiryDate: '2026-12-17',
    lastPrice: 1345.4,
    refPrice: 1334.0,
    basis: 3.25,
    openInterest: 54_820,
    volume: 198_450,
  },
  {
    symbol: 'VN30F2701',
    expiryDate: '2027-01-21',
    lastPrice: 1347.8,
    refPrice: 1336.5,
    basis: 5.65,
    openInterest: 12_410,
    volume: 14_320,
  },
  {
    symbol: 'VN30F2703',
    expiryDate: '2027-03-18',
    lastPrice: 1351.0,
    refPrice: 1340.2,
    basis: 8.85,
    openInterest: 4_120,
    volume: 2_890,
  },
];

export const MOCK_DERIVATIVES_POSITIONS: DerivativesPositionItem[] = [
  {
    id: 'drv-pos-1',
    contractSymbol: 'VN30F2612',
    side: 'LONG',
    contractsQty: 5,
    entryPrice: 1337.9,
    markPrice: 1345.4,
    initialMarginVnd: 114_500_000,
    unrealizedPnlVnd: 3_750_000,
  },
];

export const MOCK_WARRANTS: WarrantSpecsData[] = [
  {
    symbol: 'CFPT2604',
    underlyingSymbol: 'HOSE:FPT',
    issuer: 'SSI',
    warrantType: 'CALL',
    exercisePrice: 140_000,
    conversionRatio: '10 : 1',
    breakEvenPrice: 158_500,
    maturityDate: '2027-03-15',
    daysToMaturity: 90,
    effectiveGearing: 5.4,
  },
  {
    symbol: 'CHPG2608',
    underlyingSymbol: 'HOSE:HPG',
    issuer: 'VND',
    warrantType: 'CALL',
    exercisePrice: 26_000,
    conversionRatio: '4 : 1',
    breakEvenPrice: 30_400,
    maturityDate: '2027-04-20',
    daysToMaturity: 126,
    effectiveGearing: 4.8,
  },
];

export const MOCK_BOND_OFFERINGS: BondOfferingItem[] = [
  {
    bondCode: 'VPB12609',
    annualYieldPercent: 8.6,
    minPrincipalVnd: 10_000_000,
    maxPrincipalVnd: 500_000_000,
    stepVnd: 10_000_000,
    initialPrincipalVnd: 100_000_000,
    tenorOptionsMonths: [3, 6, 12, 24],
  },
  {
    bondCode: 'MSN12603',
    annualYieldPercent: 9.2,
    minPrincipalVnd: 20_000_000,
    maxPrincipalVnd: 1_000_000_000,
    stepVnd: 10_000_000,
    initialPrincipalVnd: 200_000_000,
    tenorOptionsMonths: [6, 12, 18, 36],
  },
];

export const MOCK_SIP_FUNDS: Array<{
  fundCode: string;
  fundName: string;
  minAmountVnd: number;
  navPerUnit: number;
  ytdReturnPercent: number;
}> = [
  {
    fundCode: 'FPVN30-ETF',
    fundName: 'Quỹ Đầu tư Cổ phiếu Tăng trưởng VN30',
    minAmountVnd: 500_000,
    navPerUnit: 24_680,
    ytdReturnPercent: 18.4,
  },
  {
    fundCode: 'FPBOND-FUND',
    fundName: 'Quỹ Trái phiếu Linh hoạt FinPulse',
    minAmountVnd: 500_000,
    navPerUnit: 15_920,
    ytdReturnPercent: 7.8,
  },
];

export const MOCK_SIP_PRESETS: SIPAutoInvestPayload[] = [
  {
    fundCode: 'FPVN30-ETF',
    amountVnd: 5_000_000,
    frequency: 'MONTHLY',
    executionDay: 5,
    autoDebitEnabled: true,
  },
];

export const MOCK_ANNOUNCEMENT_POPUP = {
  title: 'FinPulse UI Kit — Chế độ Mô phỏng Toàn phần',
  badgeLabel: 'Thông báo hệ thống',
  message:
    'Hệ thống đang chạy 100% trên dữ liệu Mock & Live Tick 500ms nội bộ. Mọi thao tác đặt lệnh, rút/ứng tiền, eKYC và bảo mật đều được cập nhật tức thì vào Mock Store.',
  ctaLabel: 'Đã hiểu',
};

export const MOCK_MARGIN_CONTRACT = {
  title: 'Hợp đồng Mở Tài khoản Giao dịch Ký quỹ (Margin 06)',
  version: 'Phiên bản 2026.12',
  paragraphs: [
    'ĐIỀU 1. PHẠM VI DỊCH VỤ: Bên A cung cấp cho Bên B hạn mức giao dịch ký quỹ trên tiểu khoản 06 để mua các chứng khoán thuộc danh mục được phép giao dịch ký quỹ theo quy định hiện hành.',
    'ĐIỀU 2. TỶ LỆ KÝ QUỸ VÀ NGƯỠNG XỬ LÝ: Tỷ lệ ký quỹ ban đầu tối thiểu 50%, ngưỡng cảnh báo (Call Margin) ở mức RTT <= 90% và ngưỡng bán giải chấp (Force Sell) ở mức RTT <= 80%.',
    'ĐIỀU 3. LÃI SUẤT VÀ PHÍ: Lãi suất vay ký quỹ được tính theo ngày trên dư nợ thực tế và tự động hạch toán cuối kỳ.',
    'ĐIỀU 4. XÁC THỰC ĐIỆN TỬ & CHỮ KÝ SỐ: Khách hàng xác nhận đã đọc toàn bộ điều khoản, hoàn tất đối chiếu CCCD gắn chip NFC và ký tay xác thực hợp đồng điện tử.',
  ],
};
