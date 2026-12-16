# Danh Mục Toàn Bộ Component & Hành Vi (`src/components/`)

Tài liệu tổng hợp **100% các component, primitive UI, theme và utility** trong gói Portable UI Kit `src/components/` — gồm **90 component nghiệp vụ** thuộc 12 phân hệ, **31 nhóm Gluestack UI v5 primitive** (`ui/`), cùng tầng `theme/`, `utils/` và `types/`.

> Tất cả component nghiệp vụ đều thuần hiển thị (**presentational**), nhận dữ liệu qua `props`, phát sự kiện qua callback và không gọi trực tiếp API hay store ngoài `src/components/`.

---

## 1. Atoms — Thành phần nguyên tử (`src/components/atoms/`)

| Component | File | Callback / Props chính | Hành vi chi tiết |
| :--- | :--- | :--- | :--- |
| `SymbolAvatar` | [SymbolAvatar.tsx](./atoms/SymbolAvatar.tsx) | `symbol`, `logoUrl`, `exchange`, `sector`, `size` | Hiển thị ảnh logo mã chứng khoán hoặc fallback chữ cái đầu với màu nền xác định theo mã. |
| `PriceBadge` | [PriceBadge.tsx](./atoms/PriceBadge.tsx) | `price`, `refPrice`, `ceilPrice`, `floorPrice`, `change`, `changePercent`, `showChangePill` | Hiển thị giá chuẩn `tabular-nums` tự tô 5 màu sàn VN kèm pill biến động giá/`%`. |
| `PercentBadge` | [PercentBadge.tsx](./atoms/PercentBadge.tsx) | `percent`, `tone`, `showIcon`, `size` | Badge phần trăm tăng/giảm có icon mũi tên định hướng và nền màu theo biên độ VN. |
| `SignalTag`, `ExchangeTag` | [SignalTag.tsx](./atoms/SignalTag.tsx) | `action` (`BUY`/`SELL`/`HOLD`/`WATCH`), `exchange` | Nhãn khuyến nghị kỹ thuật 4 trạng thái và tag tên sàn (`HOSE` / `HNX` / `UPCOM`). |
| `OrderStatusBadge` | [OrderStatusBadge.tsx](./atoms/OrderStatusBadge.tsx) | `status` (`PENDING`/`PARTIAL`/`FILLED`/`CANCELLED`/`REJECTED`), `size` | Nhãn trạng thái vòng đời lệnh (*Chờ khớp*, *Khớp 1 phần*, *Đã khớp*, *Đã hủy*, *Từ chối*) với màu ngữ nghĩa tương ứng. |
| `MetricTile` | [MetricTile.tsx](./atoms/MetricTile.tsx) | `label`, `value`, `tooltip`, `valueColor`, `onPress` | Ô chỉ số gọn 2 dòng hỗ trợ `tabular-nums`, bật chú thích `Tooltip` hoặc xử lý bấm `onPress`. |

---

## 2. Thị trường & Sổ lệnh (`src/components/market/`)

| Component | File | Callback / Props chính | Hành vi chi tiết |
| :--- | :--- | :--- | :--- |
| `PriceText` | [PriceText.tsx](./market/PriceText.tsx) | `price`, `refPrice`, `ceilPrice`, `floorPrice`, `toneOverride`, `unit` | Component hiển thị giá trung tâm tự động tô 5 màu trần/sàn/tham chiếu/tăng/giảm, luôn giữ `tabular-nums` và `maxFontSizeMultiplier={1.15}`. |
| `TickerRow` | [TickerRow.tsx](./market/TickerRow.tsx) | `item`, `showSparklineSlot`, `onPress`, `onToggleWatchlist` | Dòng bảng giá bọc `React.memo`: cụm mã CK/sàn/KL và tên công ty mở rộng tối đa 1 dòng căn sát mép trái (không avatar), mini sparkline ở giữa, `PriceFlashCell` + giá + `%` + nút Watchlist. |
| `FilterChipBar` | [FilterChipBar.tsx](./market/FilterChipBar.tsx) | `options`, `selectedValues`, `multiSelect`, `onSelect`, `toggleChip`, `onOpenAdvancedFilter` | Dải chip cuộn ngang hỗ trợ chọn đơn/đa lựa chọn, chip bật/tắt nhanh và nút mở bộ lọc nâng cao (vùng chạm `>= 44pt`). |
| `SearchInput` | [SearchInput.tsx](./market/SearchInput.tsx) | `value`, `onChangeText`, `placeholder` | Ô nhập tìm mã/tên doanh nghiệp cỡ chữ tối thiểu `16pt` kèm nút xóa nhanh văn bản. |
| `MarketIndexTicker` | [MarketIndexTicker.tsx](./market/MarketIndexTicker.tsx) | `indices`, `selectedCode`, `onSelectIndex` | Dải thẻ cuộn ngang chỉ số (`VN-Index`, `VN30`, `HNX-Index`, `UPCOM-Index`) kèm điểm số, `%`, giá trị GD, `SparklineMiniChart` và hiệu ứng Color Flash 1000ms bằng Reanimated khi chạm chọn. |
| `MarketBreadthBar` | [MarketBreadthBar.tsx](./market/MarketBreadthBar.tsx) | `advancers`, `unchanged`, `decliners`, `title` | Thanh tỷ lệ 3 đoạn màu (Tăng / Đứng giá / Giảm) kèm số lượng từng nhóm mã. |
| `OrderBookWidget` | [OrderBookWidget.tsx](./market/OrderBookWidget.tsx) | `data`, `defaultLevels` (`3 \| 10`), `onSelectPrice(price, side)` | Bảng Dư mua / Dư bán 3 hoặc 10 bước giá kèm thanh độ sâu khối lượng (Depth Bar) và giá 5 màu; chạm vào mức giá sẽ bắn ra `price` và chiều Mua/Bán đối ứng. |
| `TimeAndSalesFeed` | [TimeAndSalesFeed.tsx](./market/TimeAndSalesFeed.tsx) | `trades`, `refPrice`, `ceilPrice`, `floorPrice`, `maxItems` | Luồng khớp lệnh theo giây hiển thị Giờ khớp – Giá khớp (5 màu) – Khối lượng – Bên chủ động (`M`/`B`/`ATO`/`ATC`). |

---

## 3. Đồ họa & Biểu đồ (`src/components/charts/`)

| Component | File | Callback / Props chính | Hành vi chi tiết |
| :--- | :--- | :--- | :--- |
| `CandlestickChart` | [CandlestickChart.tsx](./charts/CandlestickChart.tsx) | `bars`, `initialMode`, `activeIndicators`, `preferWebView`, `onSelectCandle` | Biểu đồ nến OHLC + Volume: dùng TradingView Lightweight Charts trong `WebView` khi bật `preferWebView` trên native, tự động fallback biểu đồ SVG tương tác (chạm xem crosshair, zoom/đổi Nến–Đường, vẽ MA/EMA) trên Web/offline/dữ liệu ít. |
| `LineAreaChart` | [LineAreaChart.tsx](./charts/LineAreaChart.tsx) | `data`, `referenceValue`, `toneOverride`, `formatValue`, `showHeader`, `smooth`, `onSelectPoint` | Biểu đồ đường SVG (hỗ trợ đường cong mượt Cubic Bezier qua `smooth`) có vùng gradient mờ dần về đáy, đường tham chiếu nét đứt và chạm chọn từng mốc điểm thời gian. |
| `SparklineMiniChart` | [SparklineMiniChart.tsx](./charts/SparklineMiniChart.tsx) | `points`, `refPrice`, `ceilPrice`, `floorPrice`, `toneOverride` | Đường giá mini siêu nhẹ bọc `React.memo` cho dòng bảng giá/Watchlist, tự tô màu theo biến động giá và xử lý an toàn khi mảng rỗng. |
| `FinancialBarChart` | [FinancialBarChart.tsx](./charts/FinancialBarChart.tsx) | `data`, `title`, `height` | Biểu đồ cột nhóm Doanh thu & Lợi nhuận sau thuế theo quý/năm bằng SVG, chạm từng kỳ để xem số liệu chi tiết. |
| `AssetAllocationDonut` | [AssetAllocationDonut.tsx](./charts/AssetAllocationDonut.tsx) | `slices`, `size`, `strokeWidth`, `centerLabel`, `centerValueText`, `hideValues`, `title`, `variant` (`plain \| card`) | Biểu đồ vòng Donut SVG có khe tách `2px`, tổng giá trị rút gọn ở tâm (`tabular-nums`, hỗ trợ ẩn số dư `hideValues`), bảng chú thích `%` và tùy chọn vỏ Soft Card. |
| `MarketHeatmap` | [MarketHeatmap.tsx](./charts/MarketHeatmap.tsx) | `items`, `height`, `onSelectSymbol` | Bản đồ nhiệt Treemap tính kích thước ô theo `weight`, tô màu theo mức biến động (bao gồm Trần tím / Sàn xanh lơ) và bắt sự kiện chạm từng mã. |
| `MarginHealthGauge` | [MarginHealthGauge.tsx](./charts/MarginHealthGauge.tsx) | `rttPercent`, `callThresholdPercent`, `forceSellThresholdPercent` | Đồng hồ bán nguyệt SVG + Reanimated hiển thị chỉ số RTT và trạng thái An toàn / Call Margin / Force Sell. |
| `MonthlyPnlChart` | [MonthlyPnlChart.tsx](./charts/MonthlyPnlChart.tsx) | `data`, `title`, `hideValues`, `height` | Biểu đồ cột phân kỳ Lãi/Lỗ 6 tháng quanh trục 0 nét đứt, hiển thị tổng ròng ở góc phải và tooltip khi chạm cột. |
| `CashFlowBarChart` | [CashFlowBarChart.tsx](./charts/CashFlowBarChart.tsx) | `data`, `title`, `hideValues`, `height` | Biểu đồ cột nhóm Nạp / Rút 6 tháng kèm 3 chỉ số phẳng (Tổng nạp, Tổng rút, Nạp ròng) và chú giải. |

---

## 4. Chuyển động & Danh sách tốc độ cao (`src/components/motion/`)

| Component | File | Callback / Props chính | Hành vi chi tiết |
| :--- | :--- | :--- | :--- |
| `PriceFlashCell` | [PriceFlashCell.tsx](./motion/PriceFlashCell.tsx) | `value`, `previousValue`, `children` | Chạy trên UI thread (Reanimated): mỗi khi `value` tăng hoặc giảm so với tick trước, tự động nháy nền xanh/đỏ và mờ dần trong ~400ms. |
| `SwipeableRow` | [SwipeableRow.tsx](./motion/SwipeableRow.tsx) | `leftActions`, `rightActions`, `disabled`, `children` | Hỗ trợ vuốt trái/phải mượt bằng Gesture Handler + Reanimated để lộ nút hành động nhanh (Mua, Bán, Theo dõi, Hủy lệnh). |
| `SwipeToConfirmButton` | [SwipeToConfirmButton.tsx](./motion/SwipeToConfirmButton.tsx) | `label`, `side`, `disabled`, `onConfirm` | Thanh trượt xác nhận chống đặt lệnh nhầm; trượt đủ ngưỡng sẽ rung nhẹ (`expo-haptics` có guard an toàn) và kích hoạt `onConfirm`. |
| `VirtualizedPriceList` | [VirtualizedPriceList.tsx](./motion/VirtualizedPriceList.tsx) | `data`, `renderItem`, `isLoading`, `isRefreshing`, `error`, `onRefresh`, `onRetry` | Bọc `@shopify/flash-list` (tự động fallback về `FlatList` nếu chưa cài hoặc trên Web), tích hợp `RefreshControl`, `stickyHeader` và `StateEmptyError`. |

---

## 5. Đặt lệnh & Quản lý lệnh VN (`src/components/trading/`)

| Component | File | Callback / Props chính | Hành vi chi tiết |
| :--- | :--- | :--- | :--- |
| `PriceStepInput` | [PriceStepInput.tsx](./trading/PriceStepInput.tsx) | `value`, `exchange`, `floorPrice`, `ceilPrice`, `onChange` | Ô nhập giá có nút `-` / `+` tăng giảm đúng bước giá sàn HOSE/HNX/UPCOM (`vnMarketRules.ts`) và chặn vượt ngoài Trần/Sàn. |
| `OrderTicketPanel` | [OrderTicketPanel.tsx](./trading/OrderTicketPanel.tsx) | `symbol`, `exchange`, `sessionPhase`, `subAccounts`, `useSwipeConfirm`, `onSelectSubAccount`, `onSubmitOrder` | Khung đặt lệnh hoàn chỉnh: tab Mua/Bán đổi màu, `SubAccountSwitcher` (`variant="pill"`) nội tuyến gọn nhẹ, lọc loại lệnh hợp lệ theo phiên (`LO`/`ATO`/`ATC`/`MP`/`MTL`...), `PriceStepInput`, nút giá nhanh Trần/Sàn/TC/Thị trường, `%` sức mua, bảng tính phí/thuế và nút xác nhận (`SwipeToConfirmButton` hoặc `Button`). |
| `CustomTradingKeypad` | [CustomTradingKeypad.tsx](./trading/CustomTradingKeypad.tsx) | `visible`, `onKeyPress`, `onAddLot`, `onMaxPress`, `onBackspace`, `onClear`, `onHide` | Bàn phím số nội bộ không che sổ lệnh, kèm phím cộng nhanh lô cổ phiếu (`+100`, `+500`, `+1000`), `Max`, `00` và ẩn bàn phím. |
| `ConditionalOrderForm` | [ConditionalOrderForm.tsx](./trading/ConditionalOrderForm.tsx) | `symbol`, `currentPrice`, `onSubmit` | Form cấu hình lệnh điều kiện (`STOP_LOSS`, `TAKE_PROFIT`, `TRAILING_STOP`), kiểm tra khối lượng bội số 100 và khoảng ngày hiệu lực Từ ngày – Đến ngày. |
| `OddLotOrderSheet` | [OddLotOrderSheet.tsx](./trading/OddLotOrderSheet.tsx) | `isOpen`, `positions`, `onClose`, `onSubmitOddLotSell` | `Actionsheet` riêng bán cổ phiếu lô lẻ (`1–99` cổ phiếu), tự lọc các mã có phần lẻ từ danh sách vị thế nắm giữ và tính phí/thuế ước tính. |
| `OrderRowCard` | [OrderRowCard.tsx](./trading/OrderRowCard.tsx) | `order`, `onPress`, `onModify`, `onCancel` | Card hiển thị lệnh trong ngày (`IntradayOrderItem`): Mua/Bán, sàn, tiểu khoản, loại lệnh, giá đặt/khớp, thanh tiến độ khớp, `OrderStatusBadge`, lý do từ chối và nút *Sửa* / *Hủy lệnh* cho lệnh `PENDING`/`PARTIAL`. |

---

## 6. Bố cục Mobile Trading UX (`src/components/layout/`)

| Component | File | Callback / Props chính | Hành vi chi tiết |
| :--- | :--- | :--- | :--- |
| `BottomTabBar` | [BottomTabBar.tsx](./layout/BottomTabBar.tsx) | `activeTab`, `tabs`, `onSelectTab` | Thanh điều hướng 5 tab thuần hiển thị có nút trung tâm *Đặt lệnh* nổi bật, badge đếm số và padding safe-area đáy. |
| `QuickActionGrid` | [QuickActionGrid.tsx](./layout/QuickActionGrid.tsx) | `items`, `onPressAction` | Lưới 4 cột các phím tắt tiện ích (Nộp tiền, Rút tiền, Ứng tiền, SmartOTP, IPO/Quyền, Sao kê, Cảnh báo, Hỗ trợ). |
| `WatchlistRow` | [WatchlistRow.tsx](./layout/WatchlistRow.tsx) | `item`, `onPress` | Dòng Watchlist 3 cột bọc `React.memo`: Trái (Mã + Sàn + Tên cắt 1 dòng), Giữa (`SparklineMiniChart`), Phải (`PriceFlashCell` + `PriceText` + `PercentBadge` + khối lượng). |
| `TimeframeSelector` | [TimeframeSelector.tsx](./layout/TimeframeSelector.tsx) | `selected`, `options`, `onSelect` | Thanh chọn khung thời gian biểu đồ (`1m`, `5m`, `15m`, `1H`, `1D`, `1W`, `1M`, `1Y`) ghép từ `HStack` + `Pressable`. |
| `IndicatorToolbar` | [IndicatorToolbar.tsx](./layout/IndicatorToolbar.tsx) | `activeIndicators`, `availableIndicators`, `onToggle` | Thanh chip bật/tắt nhiều chỉ báo kỹ thuật (`MA`, `EMA`, `BOLL`, `RSI`, `MACD`). |
| `CorporateActionCalendar` | [CorporateActionCalendar.tsx](./layout/CorporateActionCalendar.tsx) | `events`, `monthLabel`, `onSelectSymbol` | Lịch sự kiện quyền cổ tức tiền/cổ phiếu và họp ĐHĐCĐ theo ngày GDKHQ. |
| `DateTimeRangePicker` | [DateTimeRangePicker.tsx](./layout/DateTimeRangePicker.tsx) | `value`, `onChange`, `includeTime`, `presets`, `minDate`, `maxDate`, `visible` | Bộ chọn khoảng thời gian **Từ lúc → Đến lúc** đầy đủ ngày/tháng/năm + giờ:phút, hỗ trợ preset nhanh, đổi tháng/năm trực tiếp, lưới chọn giờ/phút và tự động giữ `start <= end`. |
| `InAppSupportChat` | [InAppSupportChat.tsx](./layout/InAppSupportChat.tsx) | `messages`, `agentName`, `onSendMessage`, `onAttachOrder`, `onAttachImage` | Giao diện chat CSKH 2 chiều hỗ trợ thẻ đính kèm lệnh/ảnh và ô nhập có `KeyboardAvoidingView`. |
| `ModalBottomSheet` | [ModalBottomSheet.tsx](./layout/ModalBottomSheet.tsx) | `visible`, `onClose`, `closeOnBackdropPress`, `enableSwipeToDismiss`, `showDragHandle`, `avoidKeyboard`, `maxHeight`, `bottomInset`, `children` | Bottom sheet dùng chung: backdrop mờ fade in/out, trượt đáy Reanimated, drag handle vuốt xuống để đóng, `SafeAreaProvider` (`initialMetrics`) + `navigationBarTranslucent`/`statusBarTranslucent`, `ScrollView` (`bounces={false}`, `keyboardShouldPersistTaps="handled"`) tự ôm nội dung (`height: 'auto'`) và đo tọa độ `measureInWindow` né bàn phím iOS/Android. |

---

## 7. Danh mục Tài sản & Dòng tiền (`src/components/portfolio/`)

| Component | File | Callback / Props chính | Hành vi chi tiết |
| :--- | :--- | :--- | :--- |
| `PortfolioHeroCard` | [PortfolioHeroCard.tsx](./portfolio/PortfolioHeroCard.tsx) | `summary`, `hideBalance`, `performancePoints`, `performanceSeriesByPeriod`, `navPeriod`, `showChartSlot`, `onTogglePrivacy`, `onChangeNavPeriod`, `onPressSubAccount` | Thẻ tổng tài sản NAV (`Unified Soft Card`): nhãn tiểu khoản chạm đổi nhanh nếu truyền `onPressSubAccount`, 2 cột P&L phẳng ngăn hairline dọc, nút ẩn/hiện số dư, thanh tỷ trọng Cổ phiếu–Tiền mặt, bộ chọn mốc `1T/3T/6T/1N` và đồ thị đường cong `LineAreaChart`. |
| `PositionRowCard` | [PositionRowCard.tsx](./portfolio/PositionRowCard.tsx) | `position`, `variant` (`card \| flat`), `onPress` | Thẻ vị thế nắm giữ bọc `React.memo`: hiển thị Tổng / Khả dụng / Chờ về `T+1` & `T+2`, giá vốn vs giá thị trường và lãi/lỗ tạm tính (hỗ trợ `variant="flat"` cho Continuous Bottom Sheet). |
| `LinkedBankManager` | [LinkedBankManager.tsx](./portfolio/LinkedBankManager.tsx) | `accounts`, `onSetDefault`, `onAddAccount`, `onDeleteAccount` | Quản lý ngân hàng liên kết: chọn mặc định bằng `Radio`, thêm mới bằng `Actionsheet` và xác nhận xóa qua `AlertDialog`. |
| `CashAdvancePanel` | [CashAdvancePanel.tsx](./portfolio/CashAdvancePanel.tsx) | `eligibleAmount`, `advanceDays`, `feeRatePercent`, `onConfirmAdvance` | Tính toán và xác nhận ứng trước tiền bán chứng khoán bằng `Slider`, `Input` và các nút `%` nhanh. |
| `WithdrawCashPanel` | [WithdrawCashPanel.tsx](./portfolio/WithdrawCashPanel.tsx) | `withdrawableCashVnd`, `bankAccounts`, `minWithdrawVnd`, `transferFeeVnd`, `onSubmitWithdraw` | Khung rút tiền về ngân hàng liên kết: chọn tài khoản thụ hưởng, nhập số tiền, nút `%` nhanh (`25/50/75/Tối đa`), kiểm tra hạn mức & gửi `WithdrawCashPayload`. |
| `CashTransactionRow` | [CashTransactionRow.tsx](./portfolio/CashTransactionRow.tsx) | `item`, `onPress` | Dòng lịch sử giao dịch tiền mặt (`DEPOSIT`, `WITHDRAW`, `CASH_ADVANCE`, `DIVIDEND`, `TRADE_SETTLEMENT`, `FEE_TAX`) kèm hướng dòng tiền `+/-` và badge trạng thái. |
| `SettlementTimeline` | [SettlementTimeline.tsx](./portfolio/SettlementTimeline.tsx) | `milestones` | Dòng thời gian thanh toán bù trừ hiển thị tiền bán và cổ phiếu chờ về `T+0`, `T+1`, `T+2`. |
| `StatementExportSheet` | [StatementExportSheet.tsx](./portfolio/StatementExportSheet.tsx) | `visible`, `onClose`, `onExport` | `Actionsheet` chọn loại sao kê (`CASH`/`SECURITIES`/`TAX_FEE`), khoảng thời gian và định dạng (`PDF`/`CSV`/`EMAIL`). |

---

## 8. Thông tin, Tín hiệu & Sự kiện (`src/components/info/`)

| Component | File | Callback / Props chính | Hành vi chi tiết |
| :--- | :--- | :--- | :--- |
| `TopMoversCard` | [TopMoversCard.tsx](./info/TopMoversCard.tsx) | `items`, `variant`, `isLoading`, `error`, `onRetry`, `onSelectSymbol` | Nhóm cổ phiếu nổi bật thanh Underline Tab tối giản 4 tab (*Tăng mạnh*, *Giảm mạnh*, *Thanh khoản*, *Khối ngoại*) và dãy thẻ cuộn ngang tràn mép pha sắc nhẹ theo trạng thái giá kèm mini sparkline & nhãn sàn gọn (`SHS · HNX`). |
| `FinancialMetricsGrid` | [FinancialMetricsGrid.tsx](./info/FinancialMetricsGrid.tsx) | `metrics`, `detailNotes`, `isLoading`, `error`, `onPressMetric` | Lưới 2 cột các chỉ số cơ bản (`P/E`, `P/B`, `EPS`, `ROE`, `ROA`, `Beta`, `Room ngoại`...) tích hợp `Accordion`/`Popover` giải thích. |
| `FundamentalsSummaryCard`, `FundamentalScoreBadges` | [FundamentalsSummaryCard.tsx](./info/FundamentalsSummaryCard.tsx) | `periods`, `periodType`, `badges`, `onChangePeriodType`, `onRetry` | Bảng so sánh Doanh thu & Lợi nhuận ròng theo Quý/Năm kèm chip đánh giá sức khỏe tài chính. |
| `TechnicalSignalCard` | [TechnicalSignalCard.tsx](./info/TechnicalSignalCard.tsx) | `data`, `onPress` | Thẻ tín hiệu kỹ thuật hiển thị `MA20`, `RSI(14)`, tỷ lệ đột biến khối lượng, `SignalTag` và các gạch đầu dòng lý do. |
| `NewsTickerCard` | [NewsTickerCard.tsx](./info/NewsTickerCard.tsx) | `article`, `onPressArticle`, `onPressSymbol` | Thẻ tin tức thị trường kèm nguồn phát, thời gian và tag mã cổ phiếu liên quan bấm chuyển mã. |
| `RightsIssueCard` | [RightsIssueCard.tsx](./info/RightsIssueCard.tsx) | `item`, `variant` (`card \| flat`), `onConfirmRegister` | Thẻ quyền mua cổ phiếu/IPO kèm `ModalBottomSheet` nhập số lượng đăng ký hợp lệ và xác nhận. |
| `CorporateActionCard` | [CorporateActionCard.tsx](./info/CorporateActionCard.tsx) | `item`, `onPressSymbol` | Thẻ sự kiện quyền doanh nghiệp xử lý an toàn các mốc ngày có thể `null`. |
| `PriceAlertBuilder` | [PriceAlertBuilder.tsx](./info/PriceAlertBuilder.tsx) | `visible`, `symbol`, `initialConfig`, `onClose`, `onSave` | `Actionsheet` cài cảnh báo giá/biến động `%`/đột biến khối lượng và bật tắt thông báo đẩy. |

---

## 9. Native Wrappers, eKYC & Bảo mật thiết bị (`src/components/native/`)

Tất cả module native đều nạp động qua `try { require(...) } catch {}` để không crash trên Expo Go / Web:

| Component | File | Callback / Props chính | Hành vi chi tiết |
| :--- | :--- | :--- | :--- |
| `VietQRDepositCard` | [VietQRDepositCard.tsx](./native/VietQRDepositCard.tsx) | `qrValue`, `bankName`, `accountNumber`, `transferMemo`, `amountVnd`, `onSaveQr` | Sinh QR chuyển khoản (`react-native-qrcode-svg` hoặc ma trận SVG dự phòng), sao chép STK/nội dung kèm `Toast` và lưu ảnh QR. |
| `IDCameraScanner` | [IDCameraScanner.tsx](./native/IDCameraScanner.tsx) | `side`, `onCaptureFrame`, `onSwitchSide` | Khung căn chụp CCCD mặt trước/sau qua `react-native-vision-camera` (fallback giao diện hướng dẫn giả lập an toàn trên Expo Go & Web). |
| `LivenessCheckView` | [LivenessCheckView.tsx](./native/LivenessCheckView.tsx) | `currentStep`, `completedSteps`, `onAdvanceStep` | Khung tròn kiểm tra người thật 3 bước (*Nhìn thẳng* → *Quay trái* → *Quay phải*) kèm fallback camera. |
| `NFCReaderSheet` | [NFCReaderSheet.tsx](./native/NFCReaderSheet.tsx) | `isOpen`, `status`, `onClose`, `onStartScan` | `Actionsheet` hướng dẫn áp chip CCCD qua `react-native-nfc-manager` (có trạng thái `IDLE`/`SCANNING`/`SUCCESS`/`ERROR` và fallback an toàn). |
| `PDFContractViewer` | [PDFContractViewer.tsx](./native/PDFContractViewer.tsx) | `title`, `contractText`, `pdfUri`, `onAgree` | Trình xem hợp đồng khóa nút *Đồng ý* cho đến khi người dùng cuộn hết (`hasScrolledToEnd`); dùng `react-native-pdf` hoặc `ScrollView` fallback. |
| `DigitalSignaturePad` | [DigitalSignaturePad.tsx](./native/DigitalSignaturePad.tsx) | `title`, `height`, `onExportSignature` | Bảng ký tay thuần SVG (`PanResponder`) hỗ trợ Xóa và xuất chữ ký dạng Data URI Base64 trên iOS, Android và Web. |
| `PrivacyBlurOverlay` | [PrivacyBlurOverlay.tsx](./native/PrivacyBlurOverlay.tsx) | `enabled`, `forceActive` | Lắng nghe `AppState` để tự động làm mờ màn hình khi app vào `inactive`/`background` (`expo-blur` hoặc nền bán trong suốt fallback). |
| `BiometricLockScreen` | [BiometricLockScreen.tsx](./native/BiometricLockScreen.tsx) | `visible`, `pinLength`, `onUnlockBiometric`, `onSubmitPin` | Màn hình khóa FaceID/TouchID (`expo-local-authentication`) kèm bàn phím mã PIN 6 số dự phòng. |

---

## 10. Bảo mật, Tư vấn & Hội viên (`src/components/security/`)

| Component | File | Callback / Props chính | Hành vi chi tiết |
| :--- | :--- | :--- | :--- |
| `SmartOtpModal` | [SmartOtpModal.tsx](./security/SmartOtpModal.tsx) | `visible`, `title`, `description`, `errorMessage`, `onSubmitOtp`, `onConfirm`, `onResendOtp`, `onClose` | Bottom sheet nhập SmartOTP 6 số (dùng `ModalBottomSheet`): tự focus, tự nhảy ô, Backspace lùi ô, dán 6 số, hiệu ứng rung khi lỗi, đếm ngược gửi lại mã. |
| `DeviceManagementList` | [DeviceManagementList.tsx](./security/DeviceManagementList.tsx) | `devices`, `variant` (`cards \| grouped`), `onRevokeDevice` | Liệt kê thiết bị đang đăng nhập/tin cậy SmartOTP và xác nhận thu hồi phiên từ xa qua `AlertDialog` (hỗ trợ `variant="grouped"` gom vào 1 card phẳng phân tách hairline). |
| `BrokerContactCard` | [BrokerContactCard.tsx](./security/BrokerContactCard.tsx) | `broker`, `variant` (`card \| flat`), `onCallPress`, `onMessagePress` | Thẻ thông tin chuyên viên tư vấn (Avatar, mã RM, chi nhánh, xếp hạng, nút/hàng Gọi & Nhắn tin; hỗ trợ `variant="flat"` cho Grouped Settings). |
| `PaywallPricingCard` | [PaywallPricingCard.tsx](./security/PaywallPricingCard.tsx) | `plan`, `variant` (`card \| flat`), `onSelectPlan` | Thẻ gói hội viên nâng cấp kèm nhãn tiết kiệm, danh sách quyền lợi và nút chọn gói (hỗ trợ `variant="flat"` cho card nhóm). |

---

## 11. Shell, Trạng thái, Tìm kiếm & Tiện ích hệ thống (`src/components/shell/` & `shared/`)

| Component | File | Callback / Props chính | Hành vi chi tiết |
| :--- | :--- | :--- | :--- |
| `SubAccountSwitcher` + `SubAccountPickerSheet` | [SubAccountSwitcher.tsx](./shell/SubAccountSwitcher.tsx) | `accounts`, `selectedId`, `variant` (`row \| pill \| flat`), `trailIcon`, `onSelect` | Nút chọn tiểu khoản chuẩn hóa (`Tiểu khoản 01` + badge `Thường`/`Ký quỹ`/`Phái sinh`, không lặp chữ) mở `SubAccountPickerSheet` dùng `ModalBottomSheet` có mô tả ngắn, NAV và dấu tick mục đang chọn. |
| `SessionStatusBanner` | [SessionStatusBanner.tsx](./shell/SessionStatusBanner.tsx) | `phase`, `variant` (`compact \| banner`), `message`, `onRetry` | Hiển thị trạng thái phiên sàn VN (`PRE`/`ATO`/`CONTINUOUS`/`BREAK`/`ATC`/`CLOSED`/`OFFLINE`/`RECONNECTING`). |
| `GlobalSearchModal` | [GlobalSearchModal.tsx](./shell/GlobalSearchModal.tsx) | `visible`, `query`, `results`, `recentItems`, `onChangeQuery`, `onSelectItem`, `onClearRecent`, `onClose` | Bottom sheet tìm kiếm nhanh (dùng `ModalBottomSheet`) mã cổ phiếu, lối tắt tính năng và lịch sử tìm kiếm gần đây. |
| `NotificationCenter` | [NotificationCenter.tsx](./shell/NotificationCenter.tsx) | `items`, `onPressItem`, `onMarkAllRead` | Trung tâm thông báo phân 4 nhóm (*Khớp lệnh*, *Biến động tiền*, *Cảnh báo giá*, *Sự kiện*) và đánh dấu đã đọc tất cả. |
| `PushNotificationBanner` | [PushNotificationBanner.tsx](./shell/PushNotificationBanner.tsx) | `visible`, `notification`, `autoHideMs`, `enableHaptics`, `onPress`, `onActionPress`, `onDismiss` | Banner thông báo đẩy nổi phía trên màn hình (slide animation Reanimated, vuốt lên để đóng, tự ẩn theo `autoHideMs`, haptic tùy chọn nếu có `expo-haptics`). |
| `PushPermissionSheet` | [PushPermissionSheet.tsx](./shell/PushPermissionSheet.tsx) | `visible`, `permissionStatus`, `isLoading`, `onAllow`, `onOpenSettings`, `onDismiss` | Bottom sheet xin quyền Push Notification trước khi gọi hệ thống (hỗ trợ cả trạng thái bị từ chối kèm nút mở Cài đặt; kèm helper `requestOptionalPushPermissionSafe`). |
| `PushPreferencesPanel` | [PushPreferencesPanel.tsx](./shell/PushPreferencesPanel.tsx) | `value`, `defaultValue`, `title`, `variant` (`card \| flat`), `onChange` | Bảng cấu hình nhận thông báo đẩy (kèm `DEFAULT_PUSH_PREFERENCES`): bật/tắt tổng, 5 kênh (*Khớp lệnh*, *Tiền & ký quỹ*, *Cảnh báo giá*, *Quyền & sự kiện*, *Bảo mật*), âm thanh và giờ yên tĩnh. |
| `StateEmptyError` + 4 Skeletons | [StateEmptyError.tsx](./shell/StateEmptyError.tsx) | `mode` (`loading \| empty \| error`), `skeletonVariant` (`row \| card \| chart \| orderbook`), `onAction` | Trình bày đồng nhất 3 trạng thái Loading (kèm `MarketRowSkeleton`, `CardSkeleton`, `ChartSkeleton`, `OrderBookSkeleton`), Empty và Error có nút Thử lại. |
| `LoadingOverlay` | [LoadingOverlay.tsx](./shell/LoadingOverlay.tsx) | `visible`, `title`, `subtitle`, `onCancel` | Lớp phủ Modal toàn màn hình hiển thị `Spinner` chặn thao tác trùng khi đang gửi lệnh/xác thực OTP/chuyển tiền. |
| `WidgetErrorBoundary` | [WidgetErrorBoundary.tsx](./shell/WidgetErrorBoundary.tsx) | `children`, `title`, `description`, `onReset` | React Error Boundary cấp từng widget kèm nút *Thử lại* giúp cô lập lỗi hiển thị. |
| `MaintenanceScreen` | [MaintenanceScreen.tsx](./shell/MaintenanceScreen.tsx) | `title`, `description`, `estimatedWindow`, `onRetry` | Màn hình thông báo bảo trì hệ thống kèm khung giờ dự kiến và nút kiểm tra lại. |
| `ForceUpdateModal` | [ForceUpdateModal.tsx](./shell/ForceUpdateModal.tsx) | `visible`, `currentVersion`, `latestVersion`, `required`, `onUpdatePress`, `onLaterPress` | Modal yêu cầu hoặc gợi ý cập nhật phiên bản ứng dụng mới. |
| `AnnouncementPopupModal` | [AnnouncementPopupModal.tsx](./shell/AnnouncementPopupModal.tsx) | `visible`, `title`, `body`, `onCtaPress`, `onDismiss` | Popup thông báo sản phẩm/sự kiện có checkbox *"Không hiển thị lại hôm nay"*. |
| `ComponentSlot` | [ComponentSlot.tsx](./shared/ComponentSlot.tsx) | `title`, `height`, `children` | Khung giữ chỗ bố cục cho slot lồng component mở rộng (render `children` khi có, hoặc placeholder nét đứt khi trống). |

---

## 12. Sản phẩm tài chính mở rộng (`src/components/extended/`)

| Component | File | Callback / Props chính | Hành vi chi tiết |
| :--- | :--- | :--- | :--- |
| `FuturesContractSelector` | [FuturesContractSelector.tsx](./extended/FuturesContractSelector.tsx) | `contracts`, `selectedSymbol`, `onSelect` | Dải chọn hợp đồng tương lai chỉ số (`VN30F2612`...), hiển thị giá khớp, độ lệch basis, OI, khối lượng và ngày đáo hạn. |
| `LongShortPositionCard` | [LongShortPositionCard.tsx](./extended/LongShortPositionCard.tsx) | `position`, `onClosePosition` | Thẻ vị thế Phái sinh Long/Short hiển thị số hợp đồng, giá vốn vs mark price, ký quỹ ban đầu, lãi/lỗ chưa thực hiện và nút đóng vị thế. |
| `WarrantSpecsTable` | [WarrantSpecsTable.tsx](./extended/WarrantSpecsTable.tsx) | `specs` | Bảng thông số Chứng quyền có bảo đảm (CW): mã cơ sở, TCPH, giá thực hiện, tỷ lệ chuyển đổi, giá hòa vốn, ngày đáo hạn & đòn bẩy hiệu dụng. |
| `YieldCalculatorSlider` | [YieldCalculatorSlider.tsx](./extended/YieldCalculatorSlider.tsx) | `bondCode`, `annualYieldPercent`, `tenorOptionsMonths`, `stepVnd` | Công cụ tính lợi tức đầu tư Trái phiếu doanh nghiệp theo số tiền gốc (`Slider`), kỳ hạn nắm giữ và phần kết quả key-value phẳng ngăn hairline. |
| `SIPAutoInvestForm` | [SIPAutoInvestForm.tsx](./extended/SIPAutoInvestForm.tsx) | `fundCode`, `fundName`, `minAmountVnd`, `onSubmit` | Biểu mẫu đăng ký đầu tư Chứng chỉ quỹ định kỳ (SIP): chọn số tiền, tần suất (`WEEKLY`/`BIWEEKLY`/`MONTHLY`), ngày giải ngân và trích tiền tự động. |

---

## 13. Lớp nền: Gluestack UI v5 Primitives, Theme, Rules & Types

- **Gluestack UI v5 Primitives (`src/components/ui/`):** 31 nhóm UI lõi (`accordion`, `actionsheet`, `alert-dialog`, `avatar`, `badge`, `box`, `button`, `card`, `center`, `checkbox`, `divider`, `gluestack-ui-provider`, `heading`, `hstack`, `icon`, `input`, `menu`, `modal`, `pressable`, `progress`, `radio`, `select`, `skeleton` (`Skeleton`, `SkeletonText`), `slider`, `spinner` (`Spinner`), `switch`, `tabs`, `text`, `toast`, `tooltip`, `vstack`) cùng [`web-style.ts`](./ui/web-style.ts) giúp làm phẳng mảng style an toàn trên Expo Web.
- **Theme (`src/components/theme/`):**
  - [`marketColors.ts`](./theme/marketColors.ts): `resolvePriceTone`, `getPriceTonePair`, `useMarketColors` — chuẩn hóa 5 màu chứng khoán VN (Tím trần, Xanh lơ sàn, Vàng tham chiếu, Xanh lá tăng, Đỏ giảm) cho Dark & Light mode.
  - [`tokens.ts`](./theme/tokens.ts): `spacing`, `radius`, `elevation`, `touchTarget` (`44×44pt`), `DARK_SEMANTIC_TOKENS`, `LIGHT_SEMANTIC_TOKENS`, `UiThemeModeProvider`, `useUiThemeMode`, `useSemanticTokens`, `getSoftCardStyle`.
  - [`typography.ts`](./theme/typography.ts): `typeScale`, `tabularNumsStyle`, `NUMERIC_FONT_MULTIPLIER` (`1.15`), `TEXT_FONT_MULTIPLIER` (`1.25`).
- **Tiện ích & Nghiệp vụ (`src/components/utils/`):**
  - [`format.ts`](./utils/format.ts): `extractShortTicker`, `parseQualifiedSymbol`, `formatStockPrice`, `formatVndAmount`, `formatCompactVolume`, `formatSignedChange`, `formatSignedPercent`, `formatDateVi`, `formatPriceBasisLabel`.
  - [`vnMarketRules.ts`](./utils/vnMarketRules.ts): `DEFAULT_EXCHANGE_RULES`, `DEFAULT_FEE_TAX_CONFIG`, `normalizeExchangeCode`, `getTickSize`, `roundToValidTick`, `stepPriceByTick`, `computePriceBands`, `getValidOrderTypes`, `validateOrderQuantity`, `isPriceWithinBands`, `estimateOrderCosts`.
- **Kiểu dữ liệu dùng chung (`src/components/types/uiModels.ts`):** Toàn bộ type hợp đồng đầu vào/đầu ra (`TickerRowData`, `OrderBookData`, `MatchedTradeTick`, `OrderSubmitPayload`, `IntradayOrderItem`, `ConditionalOrderPayload`, `PortfolioSummary`, `NavTimeframeKey`, `MonthlyPnlPoint`, `MonthlyCashFlowPoint`, `SubAccountItem`, `PositionCardData`, `WithdrawCashPayload`, `CashTransactionItem`, `NotificationItem`, `PushNotificationCategory`, `PushNotificationPayload`, `PushPermissionStatus`, `PushPreferencesState`, `CandleDatum`, `FinancialMetricItem`, `TechnicalSignalCardData`, `FuturesContractItem`, `DerivativesPositionItem`, `WarrantSpecsData`, `SIPAutoInvestPayload`...).
