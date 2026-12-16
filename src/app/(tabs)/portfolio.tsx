import { useRouter } from 'expo-router';
import { FileSpreadsheet } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  AssetAllocationDonut,
  CashAdvancePanel,
  CashTransactionRow,
  LinkedBankManager,
  MarginHealthGauge,
  PortfolioHeroCard,
  PositionRowCard,
  SettlementTimeline,
  SmartOtpModal,
  StateEmptyError,
  StatementExportSheet,
  SubAccountSwitcher,
  SwipeableRow,
  VietQRDepositCard,
  WithdrawCashPanel,
  formatVndAmount,
  radius,
  spacing,
  touchTarget,
  type AllocationSlice,
  type LineAreaPoint,
  type WithdrawCashPayload,
  typeScale,
  useMarketColors,
  useSemanticTokens,
} from '@/components';
import { Button, ButtonText } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { HStack } from '@/components/ui/hstack';
import { Text } from '@/components/ui/text';
import {
  Toast,
  ToastDescription,
  ToastTitle,
  useToast,
} from '@/components/ui/toast';
import { VStack } from '@/components/ui/vstack';
import { MOCK_CASH_ADVANCE_PREVIEW, MOCK_VIETQR_DEPOSIT } from '@/data';
import { useFinPulseMockStore } from '@/store';

type PortfolioSectionTab = 'HOLDINGS' | 'CASH_OPS' | 'LEDGER' | 'ADVANCE';

const SECTION_TABS: Array<{ id: PortfolioSectionTab; label: string }> = [
  { id: 'HOLDINGS', label: 'Danh mục' },
  { id: 'CASH_OPS', label: 'Nộp / Rút' },
  { id: 'LEDGER', label: 'Lịch sử tiền' },
  { id: 'ADVANCE', label: 'Ứng tiền / T+' },
];

const SLICE_PALETTE = ['#2563EB', '#22C55E', '#F59E0B', '#A855F7', '#EC4899'];

export default function PortfolioAndCashTabScreen() {
  const router = useRouter();
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();
  const toast = useToast();

  const subAccounts = useFinPulseMockStore((s) => s.subAccounts);
  const activeSubAccountId = useFinPulseMockStore((s) => s.activeSubAccountId);
  const portfolioBySubAccount = useFinPulseMockStore(
    (s) => s.portfolioBySubAccount
  );
  const marginHealthBySubAccount = useFinPulseMockStore(
    (s) => s.marginHealthBySubAccount
  );
  const positions = useFinPulseMockStore((s) => s.positions);
  const cashTransactions = useFinPulseMockStore((s) => s.cashTransactions);
  const settlementTimeline = useFinPulseMockStore((s) => s.settlementTimeline);
  const bankAccounts = useFinPulseMockStore((s) => s.bankAccounts);
  const cashAdvanceEligible = useFinPulseMockStore(
    (s) => s.cashAdvanceEligible
  );
  const hidePortfolioValues = useFinPulseMockStore(
    (s) => s.hidePortfolioValues
  );

  const setActiveSubAccount = useFinPulseMockStore(
    (s) => s.setActiveSubAccount
  );
  const toggleHidePortfolioValues = useFinPulseMockStore(
    (s) => s.toggleHidePortfolioValues
  );
  const selectSymbol = useFinPulseMockStore((s) => s.selectSymbol);
  const prepareOrderDraft = useFinPulseMockStore((s) => s.prepareOrderDraft);
  const withdrawCash = useFinPulseMockStore((s) => s.withdrawCash);
  const advanceCash = useFinPulseMockStore((s) => s.advanceCash);
  const simulateDeposit = useFinPulseMockStore((s) => s.simulateDeposit);
  const addBankAccount = useFinPulseMockStore((s) => s.addBankAccount);
  const removeBankAccount = useFinPulseMockStore((s) => s.removeBankAccount);
  const setDefaultBankAccount = useFinPulseMockStore(
    (s) => s.setDefaultBankAccount
  );

  const [sectionTab, setSectionTab] =
    useState<PortfolioSectionTab>('HOLDINGS');
  const [statementOpen, setStatementOpen] = useState(false);
  const [pendingWithdraw, setPendingWithdraw] =
    useState<WithdrawCashPayload | null>(null);
  const [otpError, setOtpError] = useState<string | null>(null);

  const activeSub =
    subAccounts.find((a) => a.id === activeSubAccountId) ?? subAccounts[0];
  const summary =
    portfolioBySubAccount[activeSub.id] ?? portfolioBySubAccount['sub-06'];
  const marginHealth = marginHealthBySubAccount[activeSub.id];

  const performancePoints = useMemo<LineAreaPoint[]>(() => {
    const base = Math.max(1_000_000, summary.totalNav - summary.dayPnl);
    return [
      { label: 'T2', value: Math.round(base * 0.97) },
      { label: 'T3', value: Math.round(base * 0.985) },
      { label: 'T4', value: Math.round(base * 0.992) },
      { label: 'T5', value: base },
      { label: 'Hôm nay', value: summary.totalNav },
    ];
  }, [summary.totalNav, summary.dayPnl]);

  const allocationSlices = useMemo<AllocationSlice[]>(() => {
    const topPos = positions.slice(0, 4).map((pos, idx) => ({
      key: pos.symbol,
      label: pos.symbol.split(':')[1] ?? pos.symbol,
      value: pos.totalQty * pos.marketPrice,
      color: SLICE_PALETTE[idx % SLICE_PALETTE.length],
    }));
    return [
      ...topPos,
      {
        key: 'cash',
        label: 'Tiền mặt',
        value: summary.cashBalance,
        color: '#06B6D4',
      },
    ];
  }, [positions, summary.cashBalance]);

  const showToast = (title: string, description: string, isError = false) => {
    toast.show({
      placement: 'top',
      duration: 2400,
      render: ({ id }) => (
        <Toast
          nativeID={`toast-pf-${id}`}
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

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.screen, { backgroundColor: tokens.bgPrimary }]}
    >
      {/* Header + SubAccountSwitcher */}
      <VStack
        style={[
          styles.header,
          {
            backgroundColor: tokens.bgSurface,
            borderBottomColor: tokens.borderSubtle,
          },
        ]}
      >
        <HStack className="items-center justify-between gap-2 pb-2">
          <Text
            style={[
              typeScale.title,
              { color: tokens.textPrimary, fontWeight: '800' },
            ]}
          >
            Tài sản & Dòng tiền
          </Text>

          <Button
            size="sm"
            variant="outline"
            onPress={() => setStatementOpen(true)}
            style={{
              minHeight: touchTarget.minHeight,
              borderColor: tokens.brand,
              backgroundColor: tokens.brandSoft,
              borderRadius: radius.full,
              paddingHorizontal: spacing.md,
            }}
          >
            <FileSpreadsheet size={15} color={tokens.brand} />
            <ButtonText
              style={[
                typeScale.caption,
                { color: tokens.brand, fontWeight: '700' },
              ]}
            >
              Sao kê
            </ButtonText>
          </Button>
        </HStack>

        <SubAccountSwitcher
          accounts={subAccounts}
          selectedId={activeSubAccountId}
          onSelect={setActiveSubAccount}
        />
      </VStack>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Hero NAV + Allocation Donut + Margin Gauge */}
        <PortfolioHeroCard
          summary={summary}
          hideBalance={hidePortfolioValues}
          onTogglePrivacy={toggleHidePortfolioValues}
          performancePoints={performancePoints}
          showChartSlot
        />

        <AssetAllocationDonut
          slices={allocationSlices}
          centerLabel="Tổng tài sản"
          centerValueText={formatVndAmount(summary.totalNav)}
          hideValues={hidePortfolioValues}
        />

        {marginHealth ? (
          <MarginHealthGauge {...marginHealth} />
        ) : (
          <Card
            style={[
              styles.noteCard,
              {
                backgroundColor: tokens.bgSurface,
                borderColor: tokens.borderSubtle,
              },
            ]}
          >
            <Text style={[typeScale.caption, { color: tokens.textSecondary }]}>
              Chọn tiểu khoản{' '}
              <Text style={{ color: tokens.brand, fontWeight: '700' }}>
                06 - Ký quỹ (Margin)
              </Text>{' '}
              ở phía trên để xem đồng hồ tỷ lệ an toàn RTT.
            </Text>
          </Card>
        )}

        {/* Section Sub-Tabs (HStack + Pressable + Box) */}
        <HStack className="gap-1.5">
          {SECTION_TABS.map((tab) => {
            const active = sectionTab === tab.id;
            return (
              <Pressable
                key={tab.id}
                onPress={() => setSectionTab(tab.id)}
                style={[
                  styles.sectionTab,
                  {
                    backgroundColor: active ? tokens.brand : tokens.bgSurface,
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

        {sectionTab === 'HOLDINGS' ? (
          <VStack className="gap-2.5">
            <Text
              style={[
                typeScale.subtitle,
                { color: tokens.textPrimary, fontWeight: '800' },
              ]}
            >
              Cổ phiếu nắm giữ ({positions.length})
            </Text>

            {positions.length === 0 ? (
              <StateEmptyError
                mode="empty"
                title="Danh mục chưa có cổ phiếu"
                description="Đặt lệnh Mua ở Tab Đặt lệnh để thêm cổ phiếu vào danh mục."
                actionLabel="Mở Tab Đặt lệnh"
                onAction={() => router.push('/(tabs)/trade')}
              />
            ) : (
              positions.map((pos) => (
                <SwipeableRow
                  key={pos.symbol}
                  leftActions={[
                    {
                      key: 'detail',
                      label: 'Chi tiết',
                      tone: 'brand',
                      onPress: () => {
                        selectSymbol(pos.symbol);
                        router.push('/(tabs)/signals');
                      },
                    },
                  ]}
                  rightActions={[
                    {
                      key: 'sell',
                      label: 'Bán nhanh',
                      tone: 'sell',
                      onPress: () => {
                        prepareOrderDraft({
                          symbol: pos.symbol,
                          side: 'SELL',
                          price: pos.marketPrice,
                        });
                        router.push('/(tabs)/trade');
                      },
                    },
                  ]}
                >
                  <PositionRowCard
                    position={pos}
                    onPress={(sym) => {
                      prepareOrderDraft({
                        symbol: sym,
                        side: 'SELL',
                        price: pos.marketPrice,
                      });
                      router.push('/(tabs)/trade');
                    }}
                  />
                </SwipeableRow>
              ))
            )}
          </VStack>
        ) : null}

        {sectionTab === 'CASH_OPS' ? (
          <VStack className="gap-3">
            <VietQRDepositCard
              {...MOCK_VIETQR_DEPOSIT}
              onSaveQr={() =>
                showToast('Đã lưu ảnh QR', 'Mã VietQR đã sẵn sàng để chuyển tiền.')
              }
            />

            <Button
              onPress={() => {
                simulateDeposit(50_000_000, 'Nộp tiền VietQR 24/7');
                showToast(
                  'Nộp tiền thành công',
                  `+50,000,000đ đã cộng vào tiểu khoản ${activeSub.code}.`
                );
              }}
              style={{
                minHeight: touchTarget.minHeight + 4,
                backgroundColor: marketColors.up,
                borderRadius: radius.md,
              }}
            >
              <ButtonText
                style={[
                  typeScale.bodySmall,
                  { color: '#FFFFFF', fontWeight: '800' },
                ]}
              >
                Giả lập Nộp tiền +50,000,000đ
              </ButtonText>
            </Button>

            <WithdrawCashPanel
              withdrawableCashVnd={summary.cashBalance}
              bankAccounts={bankAccounts}
              subAccountLabel={activeSub.label}
              onSubmitWithdraw={(payload) => {
                setOtpError(null);
                setPendingWithdraw(payload);
              }}
            />

            <LinkedBankManager
              accounts={bankAccounts}
              onSetDefault={(id) => {
                setDefaultBankAccount(id);
                showToast(
                  'Cập nhật mặc định',
                  'Đã đặt tài khoản ngân hàng rút tiền mặc định.'
                );
              }}
              onAddAccount={(payload) => {
                addBankAccount({
                  bankName: payload.bankName,
                  shortCode: payload.shortCode,
                  accountNumberMasked: `•••• ${payload.accountNumber.slice(-4)}`,
                  accountHolder: payload.accountHolder,
                });
                showToast(
                  'Liên kết ngân hàng thành công',
                  `Đã thêm ${payload.shortCode} vào danh sách ngân hàng thụ hưởng.`
                );
              }}
              onDeleteAccount={(id) => {
                removeBankAccount(id);
                showToast(
                  'Đã gỡ ngân hàng',
                  'Tài khoản ngân hàng đã được xóa khỏi danh sách liên kết.'
                );
              }}
            />
          </VStack>
        ) : null}

        {sectionTab === 'LEDGER' ? (
          <VStack className="gap-2.5">
            <Text
              style={[
                typeScale.subtitle,
                { color: tokens.textPrimary, fontWeight: '800' },
              ]}
            >
              Lịch sử giao dịch tiền ({cashTransactions.length})
            </Text>

            {cashTransactions.length === 0 ? (
              <StateEmptyError
                mode="empty"
                title="Chưa có giao dịch tiền"
                description="Thực hiện nộp, rút hoặc ứng tiền để xem biến động số dư tại đây."
              />
            ) : (
              cashTransactions.map((tx) => (
                <CashTransactionRow key={tx.id} item={tx} />
              ))
            )}
          </VStack>
        ) : null}

        {sectionTab === 'ADVANCE' ? (
          <VStack className="gap-3">
            <CashAdvancePanel
              eligibleAmount={cashAdvanceEligible}
              advanceDays={MOCK_CASH_ADVANCE_PREVIEW.advanceDays}
              feeRatePercent={MOCK_CASH_ADVANCE_PREVIEW.feeRatePercent}
              onConfirmAdvance={(preview) => {
                advanceCash(preview);
                showToast(
                  'Ứng trước tiền bán thành công',
                  `+${preview.netReceived.toLocaleString('en-US')}đ đã cộng vào sức mua.`
                );
              }}
            />

            <SettlementTimeline milestones={settlementTimeline} />
          </VStack>
        ) : null}
      </ScrollView>

      <SmartOtpModal
        visible={Boolean(pendingWithdraw)}
        title="Xác thực SmartOTP Rút tiền"
        description={
          pendingWithdraw
            ? `Nhập 6 chữ số SmartOTP để rút ${formatVndAmount(pendingWithdraw.amountVnd)} về ngân hàng.`
            : undefined
        }
        errorMessage={otpError}
        onSubmitOtp={(otp) => {
          if (otp.length < 6) {
            setOtpError('Vui lòng nhập đủ 6 chữ số.');
            return;
          }
          if (pendingWithdraw) {
            const res = withdrawCash(pendingWithdraw);
            if (!res.ok) {
              setOtpError(res.error ?? 'Rút tiền thất bại.');
              return;
            }
            showToast(
              'Rút tiền thành công',
              `-${pendingWithdraw.amountVnd.toLocaleString('en-US')}đ đã trừ khỏi số dư & ghi lịch sử.`
            );
          }
          setPendingWithdraw(null);
          setOtpError(null);
        }}
        onResendOtp={() => setOtpError(null)}
        onClose={() => {
          setPendingWithdraw(null);
          setOtpError(null);
        }}
      />

      <StatementExportSheet
        visible={statementOpen}
        onClose={() => setStatementOpen(false)}
        onExport={(req) => {
          setStatementOpen(false);
          showToast(
            'Đã xuất sao kê',
            `Báo cáo ${req.statementType} (${req.dateRange}, ${req.format}) đã sẵn sàng.`
          );
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  scrollContent: {
    padding: spacing.lg,
    gap: spacing.md + 2,
    paddingBottom: spacing.xxxl,
  },
  noteCard: {
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.md,
  },
  sectionTab: {
    flex: 1,
    minHeight: touchTarget.minHeight,
    borderRadius: radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
});
