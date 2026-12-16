import { X } from 'lucide-react-native';
import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, ButtonText } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import {
  Toast,
  ToastDescription,
  ToastTitle,
  useToast,
} from '@/components/ui/toast';
import {
  CashAdvancePanel,
  InAppSupportChat,
  PriceAlertBuilder,
  SmartOtpModal,
  StatementExportSheet,
  VietQRDepositCard,
  WithdrawCashPanel,
  radius,
  spacing,
  touchTarget,
  typeScale,
  useMarketColors,
  useSemanticTokens,
} from '@/components';
import { MOCK_CASH_ADVANCE_PREVIEW, MOCK_VIETQR_DEPOSIT } from '@/data';
import { useFinPulseMockStore } from '@/store';

export type QuickActionModalKey =
  | null
  | 'DEPOSIT'
  | 'WITHDRAW'
  | 'CASH_ADVANCE'
  | 'SMART_OTP'
  | 'STATEMENTS'
  | 'ALERTS'
  | 'SUPPORT';

export interface QuickActionsModalHostProps {
  activeModal: QuickActionModalKey;
  onClose: () => void;
}

/**
 * Stateful modal/sheet host wired to Tab 1 QuickActionGrid actions.
 */
export function QuickActionsModalHost({
  activeModal,
  onClose,
}: QuickActionsModalHostProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();
  const toast = useToast();

  const selectedSymbol = useFinPulseMockStore((s) => s.selectedSymbol);
  const activeSubAccountId = useFinPulseMockStore((s) => s.activeSubAccountId);
  const subAccounts = useFinPulseMockStore((s) => s.subAccounts);
  const portfolioBySubAccount = useFinPulseMockStore(
    (s) => s.portfolioBySubAccount
  );
  const bankAccounts = useFinPulseMockStore((s) => s.bankAccounts);
  const cashAdvanceEligible = useFinPulseMockStore(
    (s) => s.cashAdvanceEligible
  );
  const supportMessages = useFinPulseMockStore((s) => s.supportMessages);

  const simulateDeposit = useFinPulseMockStore((s) => s.simulateDeposit);
  const withdrawCash = useFinPulseMockStore((s) => s.withdrawCash);
  const advanceCash = useFinPulseMockStore((s) => s.advanceCash);
  const createPriceAlert = useFinPulseMockStore((s) => s.createPriceAlert);
  const sendSupportMessage = useFinPulseMockStore((s) => s.sendSupportMessage);

  const [otpError, setOtpError] = useState<string | null>(null);

  const activeSub =
    subAccounts.find((a) => a.id === activeSubAccountId) ?? subAccounts[0];
  const summary = portfolioBySubAccount[activeSub.id];

  const showFeedbackToast = (title: string, description: string, isError = false) => {
    toast.show({
      placement: 'top',
      duration: 2400,
      render: ({ id }) => (
        <Toast
          nativeID={`toast-qa-${id}`}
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

  const renderModalHeader = (title: string) => (
    <View
      style={[
        styles.header,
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
        {title}
      </Text>
      <Pressable
        onPress={onClose}
        style={[
          styles.closeBtn,
          {
            backgroundColor: tokens.bgElevated,
            borderColor: tokens.borderSubtle,
          },
        ]}
        accessibilityLabel="Đóng hộp thoại"
      >
        <X size={18} color={tokens.textPrimary} />
      </Pressable>
    </View>
  );

  return (
    <>
      <Modal
        visible={activeModal === 'DEPOSIT'}
        animationType="slide"
        onRequestClose={onClose}
      >
        <SafeAreaView style={[styles.root, { backgroundColor: tokens.bgPrimary }]}>
          {renderModalHeader('Nộp tiền nhanh VietQR')}
          <ScrollView contentContainerStyle={styles.body}>
            <VietQRDepositCard
              {...MOCK_VIETQR_DEPOSIT}
              onSaveQr={() =>
                showFeedbackToast(
                  'Đã lưu ảnh QR',
                  'Mã VietQR đã sẵn sàng để quét hoặc chia sẻ.'
                )
              }
            />
            <Button
              onPress={() => {
                simulateDeposit(50_000_000, 'Nộp tiền thử nghiệm VietQR');
                showFeedbackToast(
                  'Nộp tiền thành công',
                  '+50,000,000đ đã cộng vào số dư & lịch sử giao dịch.'
                );
                onClose();
              }}
              style={{
                minHeight: touchTarget.minHeight + 4,
                backgroundColor: marketColors.up,
                borderRadius: radius.md,
              }}
            >
              <ButtonText style={[typeScale.bodySmall, { color: '#FFFFFF', fontWeight: '800' }]}>
                Giả lập đã chuyển +50,000,000đ
              </ButtonText>
            </Button>
          </ScrollView>
        </SafeAreaView>
      </Modal>

      <Modal
        visible={activeModal === 'WITHDRAW'}
        animationType="slide"
        onRequestClose={onClose}
      >
        <SafeAreaView style={[styles.root, { backgroundColor: tokens.bgPrimary }]}>
          {renderModalHeader('Rút tiền về ngân hàng')}
          <ScrollView contentContainerStyle={styles.body}>
            <WithdrawCashPanel
              withdrawableCashVnd={summary?.cashBalance ?? 0}
              bankAccounts={bankAccounts}
              subAccountLabel={activeSub.label}
              onSubmitWithdraw={(payload) => {
                const res = withdrawCash(payload);
                if (!res.ok) {
                  showFeedbackToast(
                    'Không thể rút tiền',
                    res.error ?? 'Vui lòng kiểm tra lại số dư.',
                    true
                  );
                  return;
                }
                showFeedbackToast(
                  'Rút tiền thành công',
                  `-${payload.amountVnd.toLocaleString('en-US')}đ đã trừ khỏi tiểu khoản ${activeSub.code}.`
                );
                onClose();
              }}
            />
          </ScrollView>
        </SafeAreaView>
      </Modal>

      <Modal
        visible={activeModal === 'CASH_ADVANCE'}
        animationType="slide"
        onRequestClose={onClose}
      >
        <SafeAreaView style={[styles.root, { backgroundColor: tokens.bgPrimary }]}>
          {renderModalHeader('Ứng trước tiền bán')}
          <ScrollView contentContainerStyle={styles.body}>
            <CashAdvancePanel
              eligibleAmount={cashAdvanceEligible}
              advanceDays={MOCK_CASH_ADVANCE_PREVIEW.advanceDays}
              feeRatePercent={MOCK_CASH_ADVANCE_PREVIEW.feeRatePercent}
              onConfirmAdvance={(preview) => {
                advanceCash(preview);
                showFeedbackToast(
                  'Ứng tiền thành công',
                  `+${preview.netReceived.toLocaleString('en-US')}đ đã cộng vào sức mua.`
                );
                onClose();
              }}
            />
          </ScrollView>
        </SafeAreaView>
      </Modal>

      <Modal
        visible={activeModal === 'SUPPORT'}
        animationType="slide"
        onRequestClose={onClose}
      >
        <SafeAreaView style={[styles.root, { backgroundColor: tokens.bgPrimary }]}>
          {renderModalHeader('Hỗ trợ CSKH trực tuyến')}
          <View style={styles.chatContainer}>
            <InAppSupportChat
              messages={supportMessages}
              agentName="Ngọc (Chuyên viên RM-8842)"
              onSendMessage={sendSupportMessage}
              onAttachOrder={() =>
                sendSupportMessage('Đính kèm tra soát lệnh giao dịch gần nhất')
              }
              onAttachImage={() =>
                sendSupportMessage('Đính kèm ảnh chụp màn hình bảng giá')
              }
            />
          </View>
        </SafeAreaView>
      </Modal>

      <SmartOtpModal
        visible={activeModal === 'SMART_OTP'}
        title="Xác thực SmartOTP FinPulse"
        description="Nhập mã PIN SmartOTP gồm 6 chữ số để xác thực phiên giao dịch mô phỏng."
        errorMessage={otpError}
        onSubmitOtp={(otp) => {
          if (otp.length < 6) {
            setOtpError('Vui lòng nhập đủ 6 chữ số.');
            return;
          }
          setOtpError(null);
          showFeedbackToast(
            'SmartOTP hợp lệ',
            'Mã xác thực đã được kích hoạt cho phiên giao dịch.'
          );
          onClose();
        }}
        onResendOtp={() => setOtpError(null)}
        onClose={() => {
          setOtpError(null);
          onClose();
        }}
      />

      <StatementExportSheet
        visible={activeModal === 'STATEMENTS'}
        onClose={onClose}
        onExport={(req) => {
          showFeedbackToast(
            'Đã tạo sao kê',
            `Xuất báo cáo ${req.statementType} (${req.dateRange}) định dạng ${req.format} thành công.`
          );
          onClose();
        }}
      />

      <PriceAlertBuilder
        visible={activeModal === 'ALERTS'}
        symbol={selectedSymbol}
        onClose={onClose}
        onSave={(cfg) => {
          createPriceAlert(cfg);
          showFeedbackToast(
            'Đã tạo cảnh báo giá',
            `Cảnh báo ${cfg.symbol} đã được thêm vào Trung tâm Thông báo.`
          );
          onClose();
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  header: {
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
  body: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.xxxl,
  },
  chatContainer: {
    flex: 1,
    padding: spacing.md,
  },
});
