import {
  Keyboard,
  Layers,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  ConditionalOrderForm,
  CustomTradingKeypad,
  ExchangeTag,
  LoadingOverlay,
  OddLotOrderSheet,
  OrderRowCard,
  OrderTicketPanel,
  PriceText,
  SmartOtpModal,
  StateEmptyError,
  SwipeableRow,
  normalizeExchangeCode,
  radius,
  spacing,
  touchTarget,
  type IntradayOrderItem,
  type OrderStatus,
  type OrderSubmitPayload,
  typeScale,
  useMarketColors,
  useSemanticTokens,
} from '@/components';
import { Badge, BadgeText } from '@/components/ui/badge';
import { Button, ButtonText } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { HStack } from '@/components/ui/hstack';
import { Switch } from '@/components/ui/switch';
import { Text } from '@/components/ui/text';
import {
  Toast,
  ToastDescription,
  ToastTitle,
  useToast,
} from '@/components/ui/toast';
import { VStack } from '@/components/ui/vstack';
import { SearchAndNotificationModals } from '@/features/SearchAndNotificationModals';
import { useFinPulseMockStore } from '@/store';

type OrderFilterTab = 'ALL' | 'OPEN' | 'FILLED' | 'CLOSED';

export default function TradingAndOrdersTabScreen() {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();
  const toast = useToast();

  const selectedSymbol = useFinPulseMockStore((s) => s.selectedSymbol);
  const orderDraft = useFinPulseMockStore((s) => s.orderDraft);
  const sessionPhase = useFinPulseMockStore((s) => s.sessionPhase);
  const tickers = useFinPulseMockStore((s) => s.tickers);
  const subAccounts = useFinPulseMockStore((s) => s.subAccounts);
  const activeSubAccountId = useFinPulseMockStore((s) => s.activeSubAccountId);
  const portfolioBySubAccount = useFinPulseMockStore(
    (s) => s.portfolioBySubAccount
  );
  const positions = useFinPulseMockStore((s) => s.positions);
  const orders = useFinPulseMockStore((s) => s.orders);
  const conditionalOrders = useFinPulseMockStore((s) => s.conditionalOrders);

  const setActiveSubAccount = useFinPulseMockStore(
    (s) => s.setActiveSubAccount
  );
  const placeOrder = useFinPulseMockStore((s) => s.placeOrder);
  const placeOddLotSell = useFinPulseMockStore((s) => s.placeOddLotSell);
  const modifyOrder = useFinPulseMockStore((s) => s.modifyOrder);
  const cancelOrder = useFinPulseMockStore((s) => s.cancelOrder);
  const addConditionalOrder = useFinPulseMockStore(
    (s) => s.addConditionalOrder
  );

  const [requireSmartOtp, setRequireSmartOtp] = useState(false);
  const [pendingPayload, setPendingPayload] =
    useState<OrderSubmitPayload | null>(null);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [isSubmittingOverlay, setIsSubmittingOverlay] = useState(false);

  const [keypadVisible, setKeypadVisible] = useState(false);
  const [keypadValue, setKeypadValue] = useState('100');
  const [conditionalOpen, setConditionalOpen] = useState(false);
  const [oddLotOpen, setOddLotOpen] = useState(false);
  const [orderFilter, setOrderFilter] = useState<OrderFilterTab>('ALL');
  const [searchVisible, setSearchVisible] = useState(false);
  const [notificationsVisible, setNotificationsVisible] = useState(false);

  const targetSymbol = orderDraft.symbol || selectedSymbol;
  const activeTicker = useMemo(
    () => tickers.find((t) => t.symbol === targetSymbol) ?? tickers[0],
    [tickers, targetSymbol]
  );

  const exchange = normalizeExchangeCode(activeTicker?.exchange);
  const currentPrice = Number(
    activeTicker?.price ?? activeTicker?.refPrice ?? 50_000
  );
  const refPrice = Number(activeTicker?.refPrice ?? currentPrice);
  const ceilPrice = Number(activeTicker?.ceilPrice ?? currentPrice);
  const floorPrice = Number(activeTicker?.floorPrice ?? currentPrice);

  const activeSummary = portfolioBySubAccount[activeSubAccountId];
  const buyingPowerVnd =
    activeSummary?.buyingPower ?? activeSummary?.cashBalance ?? 0;

  const heldPosition = useMemo(
    () => positions.find((p) => p.symbol === activeTicker.symbol),
    [positions, activeTicker.symbol]
  );
  const sellableQty = heldPosition?.availableQty ?? 0;

  const filteredOrders = useMemo(() => {
    switch (orderFilter) {
      case 'OPEN':
        return orders.filter(
          (o) => o.status === 'PENDING' || o.status === 'PARTIAL'
        );
      case 'FILLED':
        return orders.filter((o) => o.status === 'FILLED');
      case 'CLOSED':
        return orders.filter(
          (o) => o.status === 'CANCELLED' || o.status === 'REJECTED'
        );
      default:
        return orders;
    }
  }, [orders, orderFilter]);

  const showToast = (title: string, description: string, isError = false) => {
    toast.show({
      placement: 'top',
      duration: 2400,
      render: ({ id }) => (
        <Toast
          nativeID={`toast-tr-${id}`}
          action={isError ? 'error' : 'success'}
          variant="solid"
          style={{
            backgroundColor: tokens.bgSurface,
            borderColor: isError ? marketColors.down : marketColors.up,
            borderWidth: 1,
          }}
        >
          <ToastTitle style={{ color: tokens.textPrimary }}>{title}</ToastTitle>
          <ToastDescription style={{ color: tokens.textSecondary }}>
            {description}
          </ToastDescription>
        </Toast>
      ),
    });
  };

  const dispatchOrder = (payload: OrderSubmitPayload) => {
    setIsSubmittingOverlay(true);
    setTimeout(() => {
      const res = placeOrder(payload);
      setIsSubmittingOverlay(false);
      if (!res.ok) {
        showToast(
          'Lệnh bị từ chối',
          res.error ?? 'Vui lòng kiểm tra lại giá hoặc khối lượng.',
          true
        );
        return;
      }
      showToast(
        `Đã gửi lệnh ${payload.side === 'BUY' ? 'MUA' : 'BÁN'}`,
        `${activeTicker.ticker} · ${payload.quantity.toLocaleString('en-US')} CP đang chờ khớp (~2 giây).`
      );
    }, 350);
  };

  const handleSubmitOrderRequest = (payload: OrderSubmitPayload) => {
    if (requireSmartOtp) {
      setOtpError(null);
      setPendingPayload(payload);
      return;
    }
    dispatchOrder(payload);
  };

  const handleCancelOrder = (order: IntradayOrderItem) => {
    const ok = cancelOrder(order.id);
    if (ok) {
      showToast(
        'Đã hủy lệnh',
        `Lệnh #${order.id} đã chuyển CANCELLED và hoàn lại sức mua/cổ phiếu.`
      );
    }
  };

  const handleModifyOrder = (order: IntradayOrderItem) => {
    const bumpedPrice = Number(order.orderPrice) + 100;
    const res = modifyOrder(order.id, bumpedPrice);
    if (!res.ok) {
      showToast('Không thể sửa lệnh', res.error ?? 'Lỗi giá sửa.', true);
      return;
    }
    showToast(
      'Đã cập nhật giá lệnh',
      `#${order.id} đổi giá đặt sang ${bumpedPrice.toLocaleString('en-US')}đ.`
    );
  };

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.screen, { backgroundColor: tokens.bgPrimary }]}
    >
      {/* Symbol Header */}
      <View
        style={[
          styles.topBar,
          {
            backgroundColor: tokens.bgSurface,
            borderBottomColor: tokens.borderSubtle,
          },
        ]}
      >
        <HStack className="items-center justify-between gap-2">
          <Pressable
            onPress={() => setSearchVisible(true)}
            style={[
              styles.symbolSwitch,
              {
                backgroundColor: tokens.bgElevated,
                borderColor: tokens.borderSubtle,
              },
            ]}
          >
            <VStack className="flex-1">
              <HStack className="items-center gap-1.5">
                <Text
                  style={[
                    typeScale.subtitle,
                    { color: tokens.textPrimary, fontWeight: '800' },
                  ]}
                  numberOfLines={1}
                >
                  {activeTicker.ticker}
                </Text>
                <ExchangeTag exchange={exchange} />
              </HStack>
              <Text
                style={[typeScale.micro, { color: tokens.textMuted }]}
                numberOfLines={1}
              >
                {activeTicker.companyName}
              </Text>
            </VStack>

            <PriceText
              price={currentPrice}
              refPrice={refPrice}
              ceilPrice={ceilPrice}
              floorPrice={floorPrice}
              variant="subtitle"
              weight="800"
            />
            <Search size={16} color={tokens.brand} />
          </Pressable>

          <HStack className="items-center gap-1.5 px-2">
            <ShieldCheck
              size={16}
              color={requireSmartOtp ? tokens.brand : tokens.textMuted}
            />
            <Text style={[typeScale.micro, { color: tokens.textSecondary, fontWeight: '700' }]}>
              OTP
            </Text>
            <Switch
              value={requireSmartOtp}
              onValueChange={setRequireSmartOtp}
              accessibilityLabel="Bật tắt xác thực SmartOTP trước khi đặt lệnh"
            />
          </HStack>
        </HStack>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Order Ticket Panel */}
        <OrderTicketPanel
          key={`${activeTicker.symbol}-${orderDraft.side}-${orderDraft.price ?? ''}-${activeSubAccountId}`}
          symbol={activeTicker.symbol}
          exchange={exchange}
          sessionPhase={sessionPhase}
          refPrice={refPrice}
          ceilPrice={ceilPrice}
          floorPrice={floorPrice}
          buyingPowerVnd={buyingPowerVnd}
          sellableQty={sellableQty}
          subAccounts={subAccounts}
          selectedSubAccountId={activeSubAccountId}
          onSelectSubAccount={setActiveSubAccount}
          initialSide={orderDraft.side}
          initialPrice={orderDraft.price ?? currentPrice}
          useSwipeConfirm
          onSubmitOrder={handleSubmitOrderRequest}
        />

        {/* Quick Tools: Custom Keypad, Conditional Order, Odd-Lot Order */}
        <HStack className="gap-2">
          <Button
            variant="outline"
            size="sm"
            onPress={() => setKeypadVisible((v) => !v)}
            style={{
              flex: 1,
              minHeight: touchTarget.minHeight,
              backgroundColor: keypadVisible
                ? tokens.brandSoft
                : tokens.bgSurface,
              borderColor: keypadVisible ? tokens.brand : tokens.borderSubtle,
              borderRadius: radius.md,
            }}
          >
            <Keyboard size={15} color={tokens.brand} />
            <ButtonText
              style={[typeScale.micro, { color: tokens.textPrimary, fontWeight: '700' }]}
            >
              Bàn phím số
            </ButtonText>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onPress={() => setConditionalOpen(true)}
            style={{
              flex: 1,
              minHeight: touchTarget.minHeight,
              backgroundColor: tokens.bgSurface,
              borderColor: tokens.borderSubtle,
              borderRadius: radius.md,
            }}
          >
            <SlidersHorizontal size={15} color={tokens.brand} />
            <ButtonText
              style={[typeScale.micro, { color: tokens.textPrimary, fontWeight: '700' }]}
            >
              Lệnh ĐK ({conditionalOrders.length})
            </ButtonText>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onPress={() => setOddLotOpen(true)}
            style={{
              flex: 1,
              minHeight: touchTarget.minHeight,
              backgroundColor: tokens.bgSurface,
              borderColor: tokens.borderSubtle,
              borderRadius: radius.md,
            }}
          >
            <Layers size={15} color={tokens.brand} />
            <ButtonText
              style={[typeScale.micro, { color: tokens.textPrimary, fontWeight: '700' }]}
            >
              Bán lô lẻ
            </ButtonText>
          </Button>
        </HStack>

        {/* Interactive CustomTradingKeypad Tester */}
        {keypadVisible ? (
          <Card
            style={[
              styles.card,
              {
                backgroundColor: tokens.bgSurface,
                borderColor: tokens.borderSubtle,
              },
            ]}
          >
            <VStack className="gap-2">
              <HStack className="items-center justify-between">
                <Text
                  style={[
                    typeScale.caption,
                    { color: tokens.textSecondary, fontWeight: '700' },
                  ]}
                >
                  Khối lượng nhanh (CustomTradingKeypad)
                </Text>
                <Text
                  style={[
                    typeScale.subtitle,
                    { color: tokens.brand, fontWeight: '800' },
                  ]}
                >
                  {`${Number(keypadValue || 0).toLocaleString('en-US')} CP`}
                </Text>
              </HStack>

              <CustomTradingKeypad
                visible={keypadVisible}
                onKeyPress={(k) =>
                  setKeypadValue((prev) =>
                    prev === '0' ? k : `${prev}${k}`.slice(0, 7)
                  )
                }
                onAddLot={(delta) =>
                  setKeypadValue((prev) =>
                    String((Number(prev) || 0) + delta)
                  )
                }
                onMaxPress={() => {
                  const maxLots = Math.max(
                    100,
                    Math.floor(buyingPowerVnd / Math.max(1, currentPrice) / 100) *
                      100
                  );
                  setKeypadValue(String(maxLots));
                }}
                onBackspace={() =>
                  setKeypadValue((prev) =>
                    prev.length <= 1 ? '0' : prev.slice(0, -1)
                  )
                }
                onClear={() => setKeypadValue('0')}
                onHide={() => setKeypadVisible(false)}
              />
            </VStack>
          </Card>
        ) : null}

        {/* Intraday Orders List */}
        <VStack className="gap-2.5">
          <HStack className="items-center justify-between">
            <Text
              style={[
                typeScale.subtitle,
                { color: tokens.textPrimary, fontWeight: '800' },
              ]}
            >
              Sổ lệnh trong ngày ({filteredOrders.length})
            </Text>
            <Badge
              style={{
                backgroundColor: tokens.brandSoft,
                borderRadius: radius.full,
                paddingHorizontal: 8,
                paddingVertical: 2,
              }}
            >
              <BadgeText
                style={[
                  typeScale.micro,
                  { color: tokens.brand, fontWeight: '700' },
                ]}
              >
                Vuốt để hủy PENDING
              </BadgeText>
            </Badge>
          </HStack>

          <HStack className="gap-1.5">
            {(
              [
                { id: 'ALL', label: 'Tất cả' },
                { id: 'OPEN', label: 'Chờ khớp' },
                { id: 'FILLED', label: 'Đã khớp' },
                { id: 'CLOSED', label: 'Hủy / Từ chối' },
              ] as const
            ).map((tab) => {
              const active = orderFilter === tab.id;
              return (
                <Pressable
                  key={tab.id}
                  onPress={() => setOrderFilter(tab.id)}
                  style={[
                    styles.filterTab,
                    {
                      backgroundColor: active
                        ? tokens.brand
                        : tokens.bgSurface,
                      borderColor: active ? tokens.brand : tokens.borderSubtle,
                    },
                  ]}
                >
                  <Text
                    style={[
                      typeScale.micro,
                      {
                        color: active ? '#FFFFFF' : tokens.textSecondary,
                        fontWeight: '700',
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {tab.label}
                  </Text>
                </Pressable>
              );
            })}
          </HStack>

          {filteredOrders.length === 0 ? (
            <StateEmptyError
              mode="empty"
              title="Không có lệnh trong nhóm này"
              description="Đặt lệnh mới ở phiếu phía trên hoặc đổi bộ lọc trạng thái."
              actionLabel="Xem tất cả lệnh"
              onAction={() => setOrderFilter('ALL')}
            />
          ) : (
            <VStack className="gap-2.5">
              {filteredOrders.map((order) => {
                const canCancel =
                  order.status === 'PENDING' || order.status === 'PARTIAL';
                return (
                  <SwipeableRow
                    key={order.id}
                    disabled={!canCancel}
                    rightActions={
                      canCancel
                        ? [
                            {
                              key: 'cancel',
                              label: 'Hủy lệnh',
                              tone: 'danger',
                              onPress: () => handleCancelOrder(order),
                            },
                          ]
                        : []
                    }
                  >
                    <OrderRowCard
                      order={order}
                      onModify={canCancel ? handleModifyOrder : undefined}
                      onCancel={canCancel ? handleCancelOrder : undefined}
                    />
                  </SwipeableRow>
                );
              })}
            </VStack>
          )}
        </VStack>
      </ScrollView>

      {/* Conditional Order Modal */}
      <Modal
        visible={conditionalOpen}
        animationType="slide"
        onRequestClose={() => setConditionalOpen(false)}
      >
        <SafeAreaView
          style={[styles.screen, { backgroundColor: tokens.bgPrimary }]}
        >
          <View
            style={[
              styles.modalHeader,
              {
                backgroundColor: tokens.bgSurface,
                borderBottomColor: tokens.borderSubtle,
              },
            ]}
          >
            <Text
              style={[
                typeScale.title,
                { color: tokens.textPrimary, fontWeight: '800' },
              ]}
            >
              Lệnh điều kiện 24/7
            </Text>
            <Pressable
              onPress={() => setConditionalOpen(false)}
              style={[
                styles.closeBtn,
                {
                  backgroundColor: tokens.bgElevated,
                  borderColor: tokens.borderSubtle,
                },
              ]}
              accessibilityLabel="Đóng lệnh điều kiện"
            >
              <X size={18} color={tokens.textPrimary} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.scrollContent}>
            <ConditionalOrderForm
              symbol={activeTicker.symbol}
              currentPrice={currentPrice}
              onSubmit={(payload) => {
                addConditionalOrder(payload);
                setConditionalOpen(false);
                showToast(
                  'Đã kích hoạt lệnh điều kiện',
                  `${payload.strategy} ${activeTicker.ticker} · ${payload.quantity} CP.`
                );
              }}
            />

            {conditionalOrders.length > 0 ? (
              <VStack className="gap-2">
                <Text
                  style={[
                    typeScale.subtitle,
                    { color: tokens.textPrimary, fontWeight: '800' },
                  ]}
                >
                  Danh sách lệnh điều kiện đang chạy
                </Text>
                {conditionalOrders.map((c) => (
                  <Card
                    key={c.id}
                    style={[
                      styles.card,
                      {
                        backgroundColor: tokens.bgSurface,
                        borderColor: tokens.borderSubtle,
                      },
                    ]}
                  >
                    <HStack className="items-center justify-between">
                      <Text
                        style={[
                          typeScale.bodySmall,
                          { color: tokens.textPrimary, fontWeight: '700' },
                        ]}
                      >
                        {`${c.symbol} · ${c.strategy}`}
                      </Text>
                      <Text
                        style={[
                          typeScale.caption,
                          { color: marketColors.up, fontWeight: '700' },
                        ]}
                      >
                        {c.status}
                      </Text>
                    </HStack>
                    <Text
                      style={[
                        typeScale.micro,
                        { color: tokens.textSecondary, marginTop: 4 },
                      ]}
                    >
                      {`${c.side} ${c.quantity} CP @ ${c.orderPrice.toLocaleString('en-US')}đ · Hiệu lực ${c.validFrom} -> ${c.validTo}`}
                    </Text>
                  </Card>
                ))}
              </VStack>
            ) : null}
          </ScrollView>
        </SafeAreaView>
      </Modal>

      <OddLotOrderSheet
        isOpen={oddLotOpen}
        onClose={() => setOddLotOpen(false)}
        positions={positions}
        onSubmitOddLotSell={(payload) => {
          const res = placeOddLotSell(payload);
          setOddLotOpen(false);
          if (!res.ok) {
            showToast(
              'Không thể đặt lệnh lô lẻ',
              res.error ?? 'Vui lòng kiểm tra lại số lượng.',
              true
            );
            return;
          }
          showToast(
            'Đã gửi lệnh bán lô lẻ',
            `${payload.symbol} (${payload.quantity} CP @ ${payload.price.toLocaleString('en-US')}đ).`
          );
        }}
      />

      <SmartOtpModal
        visible={Boolean(pendingPayload)}
        title="Xác thực SmartOTP đặt lệnh"
        description="Nhập mã PIN 6 chữ số để đẩy lệnh lên sàn mô phỏng."
        errorMessage={otpError}
        onSubmitOtp={(otp) => {
          if (otp.length < 6) {
            setOtpError('Mã PIN phải đủ 6 chữ số.');
            return;
          }
          const toRun = pendingPayload;
          setPendingPayload(null);
          setOtpError(null);
          if (toRun) dispatchOrder(toRun);
        }}
        onResendOtp={() => setOtpError(null)}
        onClose={() => {
          setPendingPayload(null);
          setOtpError(null);
        }}
      />

      <LoadingOverlay
        visible={isSubmittingOverlay}
        title="Đang gửi lệnh..."
        subtitle="Kiểm tra bước giá, sức mua và đẩy vào sổ lệnh mô phỏng."
      />

      <SearchAndNotificationModals
        searchVisible={searchVisible}
        onCloseSearch={() => setSearchVisible(false)}
        notificationsVisible={notificationsVisible}
        onCloseNotifications={() => setNotificationsVisible(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  topBar: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 2,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  symbolSwitch: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    minHeight: touchTarget.minHeight,
  },
  scrollContent: {
    padding: spacing.lg,
    gap: spacing.md + 2,
    paddingBottom: spacing.xxxl,
  },
  card: {
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.md + 2,
  },
  filterTab: {
    flex: 1,
    minHeight: touchTarget.minHeight,
    borderRadius: radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  closeBtn: {
    width: touchTarget.minWidth,
    height: touchTarget.minHeight,
    borderRadius: radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
