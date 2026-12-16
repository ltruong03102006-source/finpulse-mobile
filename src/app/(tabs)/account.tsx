import {
  Bell,
  BellRing,
  CheckCircle2,
  EyeOff,
  FileCheck2,
  Fingerprint,
  Headphones,
  Megaphone,
  Moon,
  RefreshCw,
  Send,
  Shield,
  Sun,
  Wrench,
  X,
} from 'lucide-react-native';
import React, { useState } from 'react';
import {
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  AnnouncementPopupModal,
  BrokerContactCard,
  DEFAULT_PUSH_PREFERENCES,
  DeviceManagementList,
  DigitalSignaturePad,
  ForceUpdateModal,
  FuturesContractSelector,
  IDCameraScanner,
  InAppSupportChat,
  LivenessCheckView,
  LongShortPositionCard,
  MaintenanceScreen,
  NFCReaderSheet,
  PDFContractViewer,
  PaywallPricingCard,
  PrivacyBlurOverlay,
  PushNotificationBanner,
  PushPermissionSheet,
  PushPreferencesPanel,
  SIPAutoInvestForm,
  SubAccountSwitcher,
  WarrantSpecsTable,
  YieldCalculatorSlider,
  radius,
  requestOptionalPushPermissionSafe,
  spacing,
  touchTarget,
  type LivenessStep,
  type PushNotificationPayload,
  type PushPermissionStatus,
  type PushPreferencesState,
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
import {
  MOCK_ANNOUNCEMENT_POPUP,
  MOCK_BOND_OFFERINGS,
  MOCK_BROKER_CONTACT,
  MOCK_MARGIN_CONTRACT,
  MOCK_SIP_FUNDS,
} from '@/data';
import { useFinPulseMockStore, useThemeStore } from '@/store';

const LIVENESS_ORDER: LivenessStep[] = ['CENTER', 'TURN_LEFT', 'TURN_RIGHT'];

const SAMPLE_PUSH_NOTIFICATIONS: PushNotificationPayload[] = [
  {
    id: 'push-sample-order',
    category: 'ORDER',
    title: 'Khớp lệnh MUA FPT · 149,500đ',
    body: 'Lệnh LO 1,000 cổ phiếu FPT tại tiểu khoản 01 đã khớp toàn bộ.',
    symbol: 'FPT',
    timestamp: 'Vừa xong',
    actionLabel: 'Xem sổ lệnh',
  },
  {
    id: 'push-sample-alert',
    category: 'ALERT',
    title: 'SSI chạm giá trần +6.98%',
    body: 'SSI đạt 28,350đ với thanh khoản vượt trung bình 20 phiên (+185%).',
    symbol: 'SSI',
    timestamp: 'Vừa xong',
    actionLabel: 'Mở đồ thị',
  },
  {
    id: 'push-sample-cash',
    category: 'CASH',
    title: 'Tiền cổ tức đã về ví +12,500,000đ',
    body: 'Cổ tức tiền mặt VNM đợt 2/2026 đã hạch toán vào tiểu khoản 06.',
    symbol: 'VNM',
    timestamp: 'Vừa xong',
    actionLabel: 'Xem tài sản',
  },
  {
    id: 'push-sample-event',
    category: 'EVENT',
    title: 'Ngày GDKHQ chia cổ tức HPG 15%',
    body: 'Nhắc lịch quyền cổ phiếu HPG vào ngày giao dịch kế tiếp.',
    symbol: 'HPG',
    timestamp: 'Vừa xong',
    actionLabel: 'Chi tiết quyền',
  },
  {
    id: 'push-sample-security',
    category: 'SECURITY',
    title: 'Phát hiện đăng nhập từ thiết bị mới',
    body: 'iPhone 16 Pro · TP.HCM vừa đăng nhập lúc 12:02. Kiểm tra ngay nếu không phải bạn.',
    timestamp: 'Vừa xong',
    actionLabel: 'Kiểm tra thiết bị',
  },
];

export default function AccountAndMoreTabScreen() {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();
  const toast = useToast();

  const themeMode = useThemeStore((s) => s.mode);
  const toggleTheme = useThemeStore((s) => s.toggleTheme);

  const subAccounts = useFinPulseMockStore((s) => s.subAccounts);
  const activeSubAccountId = useFinPulseMockStore((s) => s.activeSubAccountId);
  const privacyShieldEnabled = useFinPulseMockStore(
    (s) => s.privacyShieldEnabled
  );
  const deviceSessions = useFinPulseMockStore((s) => s.deviceSessions);
  const paywallPlans = useFinPulseMockStore((s) => s.paywallPlans);
  const selectedPaywallPlanId = useFinPulseMockStore(
    (s) => s.selectedPaywallPlanId
  );
  const supportMessages = useFinPulseMockStore((s) => s.supportMessages);
  const futuresContracts = useFinPulseMockStore((s) => s.futuresContracts);
  const selectedFuturesSymbol = useFinPulseMockStore(
    (s) => s.selectedFuturesSymbol
  );
  const derivativesPositions = useFinPulseMockStore(
    (s) => s.derivativesPositions
  );
  const warrants = useFinPulseMockStore((s) => s.warrants);
  const sipSubscriptions = useFinPulseMockStore((s) => s.sipSubscriptions);
  const ekyc = useFinPulseMockStore((s) => s.ekyc);

  const setActiveSubAccount = useFinPulseMockStore(
    (s) => s.setActiveSubAccount
  );
  const setPrivacyShieldEnabled = useFinPulseMockStore(
    (s) => s.setPrivacyShieldEnabled
  );
  const setBiometricLocked = useFinPulseMockStore((s) => s.setBiometricLocked);
  const revokeDeviceSession = useFinPulseMockStore(
    (s) => s.revokeDeviceSession
  );
  const selectPaywallPlan = useFinPulseMockStore((s) => s.selectPaywallPlan);
  const sendSupportMessage = useFinPulseMockStore((s) => s.sendSupportMessage);
  const selectFuturesSymbol = useFinPulseMockStore(
    (s) => s.selectFuturesSymbol
  );
  const closeDerivativesPosition = useFinPulseMockStore(
    (s) => s.closeDerivativesPosition
  );
  const createSipPlan = useFinPulseMockStore((s) => s.createSipPlan);
  const setEkycStep = useFinPulseMockStore((s) => s.setEkycStep);
  const completeIdScan = useFinPulseMockStore((s) => s.completeIdScan);
  const completeLiveness = useFinPulseMockStore((s) => s.completeLiveness);
  const completeNfc = useFinPulseMockStore((s) => s.completeNfc);
  const completeContractSign = useFinPulseMockStore(
    (s) => s.completeContractSign
  );
  const resetEkyc = useFinPulseMockStore((s) => s.resetEkyc);

  // Local modals & interactive demo state
  const [chatOpen, setChatOpen] = useState(false);
  const [ekycOpen, setEkycOpen] = useState(false);
  const [idSide, setIdSide] = useState<'FRONT' | 'BACK'>('FRONT');
  const [livenessStep, setLivenessStep] = useState<LivenessStep>('CENTER');
  const [livenessDone, setLivenessDone] = useState<LivenessStep[]>([]);
  const [nfcSheetOpen, setNfcSheetOpen] = useState(false);
  const [nfcStatus, setNfcStatus] = useState<
    'IDLE' | 'SCANNING' | 'SUCCESS' | 'ERROR'
  >('IDLE');

  const [announcementOpen, setAnnouncementOpen] = useState(false);
  const [maintenanceOpen, setMaintenanceOpen] = useState(false);
  const [forceUpdateOpen, setForceUpdateOpen] = useState(false);
  const [blurPreviewOpen, setBlurPreviewOpen] = useState(false);

  // Push Notification demo state
  const [pushPrefs, setPushPrefs] = useState<PushPreferencesState>(
    DEFAULT_PUSH_PREFERENCES
  );
  const [pushPermissionStatus, setPushPermissionStatus] =
    useState<PushPermissionStatus>('UNDETERMINED');
  const [pushPermissionOpen, setPushPermissionOpen] = useState(false);
  const [pushRequesting, setPushRequesting] = useState(false);
  const [pushBannerVisible, setPushBannerVisible] = useState(false);
  const [pushBannerPayload, setPushBannerPayload] =
    useState<PushNotificationPayload | null>(null);
  const [pushSampleIdx, setPushSampleIdx] = useState(0);

  const showToast = (title: string, description: string) => {
    toast.show({
      placement: 'top',
      duration: 2400,
      render: ({ id }) => (
        <Toast
          nativeID={`toast-ac-${id}`}
          action="success"
          variant="solid"
          style={{
            backgroundColor: tokens.bgSurface,
            borderColor: marketColors.up,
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

  const handleOpenEkyc = () => {
    if (ekyc.contractSigned) {
      resetEkyc();
      setLivenessStep('CENTER');
      setLivenessDone([]);
      setNfcStatus('IDLE');
    }
    setEkycOpen(true);
  };

  const handleRequestPushPermission = async () => {
    setPushRequesting(true);
    try {
      const nativeStatus = await requestOptionalPushPermissionSafe();
      const nextStatus: PushPermissionStatus =
        nativeStatus === 'GRANTED' || nativeStatus === 'DENIED'
          ? nativeStatus
          : 'GRANTED';
      setPushPermissionStatus(nextStatus);
      setPushPermissionOpen(false);
      showToast(
        nextStatus === 'GRANTED'
          ? 'Đã bật thông báo đẩy'
          : 'Quyền thông báo bị từ chối',
        nextStatus === 'GRANTED'
          ? 'Hệ thống sẵn sàng gửi Push Notification theo thời gian thực.'
          : 'Vui lòng cấp quyền trong Cài đặt thiết bị để nhận cảnh báo.'
      );
    } finally {
      setPushRequesting(false);
    }
  };

  const handleTriggerSamplePush = () => {
    const sample =
      SAMPLE_PUSH_NOTIFICATIONS[
        pushSampleIdx % SAMPLE_PUSH_NOTIFICATIONS.length
      ];
    setPushSampleIdx((prev) => prev + 1);
    setPushBannerPayload(sample);
    setPushBannerVisible(true);
  };

  const renderHeaderModal = (title: string, onClose: () => void) => (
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
        accessibilityLabel="Đóng"
      >
        <X size={18} color={tokens.textPrimary} />
      </Pressable>
    </View>
  );

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.screen, { backgroundColor: tokens.bgPrimary }]}
    >
      <View
        style={[
          styles.topHeader,
          {
            backgroundColor: tokens.bgSurface,
            borderBottomColor: tokens.borderSubtle,
          },
        ]}
      >
        <HStack className="items-center justify-between">
          <Text
            style={[
              typeScale.title,
              { color: tokens.textPrimary, fontWeight: '800' },
            ]}
          >
            Tài khoản & Mở rộng
          </Text>
          <Pressable
            onPress={toggleTheme}
            style={[
              styles.closeBtn,
              {
                backgroundColor: tokens.bgElevated,
                borderColor: tokens.borderSubtle,
              },
            ]}
            accessibilityLabel="Đổi chế độ Sáng/Tối"
          >
            {themeMode === 'dark' ? (
              <Sun size={17} color={tokens.textPrimary} />
            ) : (
              <Moon size={17} color={tokens.textPrimary} />
            )}
          </Pressable>
        </HStack>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Tiểu khoản giao dịch mặc định */}
        <Card
          style={[
            styles.card,
            {
              backgroundColor: tokens.bgSurface,
              borderColor: tokens.borderSubtle,
            },
          ]}
        >
          <VStack className="gap-2.5">
            <HStack className="items-center justify-between gap-2">
              <Text
                style={[
                  typeScale.subtitle,
                  { color: tokens.textPrimary, fontWeight: '800' },
                ]}
              >
                Tiểu khoản giao dịch
              </Text>
              <Text style={[typeScale.micro, { color: tokens.textMuted }]}>
                Đồng bộ toàn app
              </Text>
            </HStack>

            <SubAccountSwitcher
              accounts={subAccounts}
              selectedId={activeSubAccountId}
              onSelect={(id) => {
                setActiveSubAccount(id);
                const target = subAccounts.find((a) => a.id === id);
                if (target) {
                  showToast(
                    `Đã chuyển sang Tiểu khoản ${target.code}`,
                    'Số dư, sức mua và tỷ lệ ký quỹ đã tự động đồng bộ.'
                  );
                }
              }}
              variant="row"
              trailIcon="chevron-right"
            />
          </VStack>
        </Card>

        {/* Broker Contact & InAppSupportChat */}
        <VStack className="gap-2.5">
          <Text
            style={[
              typeScale.subtitle,
              { color: tokens.textPrimary, fontWeight: '800' },
            ]}
          >
            Tư vấn & Chăm sóc khách hàng
          </Text>

          <BrokerContactCard
            broker={MOCK_BROKER_CONTACT}
            onCallPress={(phone) =>
              showToast(
                'Đang kết nối cuộc gọi',
                `Gọi chuyên viên ${MOCK_BROKER_CONTACT.name} (${phone}).`
              )
            }
            onMessagePress={() => setChatOpen(true)}
          />

          <Button
            variant="outline"
            onPress={() => setChatOpen(true)}
            style={{
              minHeight: touchTarget.minHeight,
              borderColor: tokens.brand,
              backgroundColor: tokens.brandSoft,
              borderRadius: radius.md,
            }}
          >
            <Headphones size={16} color={tokens.brand} />
            <ButtonText
              style={[
                typeScale.bodySmall,
                { color: tokens.brand, fontWeight: '700' },
              ]}
            >
              Mở khung chat CSKH (InAppSupportChat)
            </ButtonText>
          </Button>
        </VStack>

        {/* eKYC & Digital Margin Contract Stepper */}
        <Card
          style={[
            styles.card,
            {
              backgroundColor: tokens.bgSurface,
              borderColor: tokens.borderSubtle,
            },
          ]}
        >
          <VStack className="gap-2.5">
            <HStack className="items-center justify-between gap-2">
              <HStack className="items-center gap-2 flex-1">
                <FileCheck2 size={20} color={tokens.brand} />
                <Text
                  style={[
                    typeScale.subtitle,
                    { color: tokens.textPrimary, fontWeight: '800' },
                  ]}
                  numberOfLines={1}
                >
                  Định danh eKYC & Hợp đồng số
                </Text>
              </HStack>

              <Badge
                style={{
                  backgroundColor: ekyc.contractSigned
                    ? marketColors.upBg
                    : tokens.brandSoft,
                  borderRadius: radius.full,
                  paddingHorizontal: 8,
                  paddingVertical: 2,
                }}
              >
                <BadgeText
                  style={[
                    typeScale.micro,
                    {
                      color: ekyc.contractSigned
                        ? marketColors.up
                        : tokens.brand,
                      fontWeight: '700',
                    },
                  ]}
                >
                  {ekyc.contractSigned ? 'Đã hoàn tất' : `Bước ${ekyc.step + 1}/5`}
                </BadgeText>
              </Badge>
            </HStack>

            <Text style={[typeScale.caption, { color: tokens.textSecondary }]}>
              Trải nghiệm đầy đủ 5 bước: Quét CCCD → Nhận diện khuôn mặt → Đọc
              NFC → Đọc hợp đồng PDF → Ký tay xác nhận.
            </Text>

            <Button
              onPress={handleOpenEkyc}
              style={{
                minHeight: touchTarget.minHeight + 2,
                backgroundColor: tokens.brand,
                borderRadius: radius.md,
              }}
            >
              <ButtonText
                style={[
                  typeScale.bodySmall,
                  { color: '#FFFFFF', fontWeight: '800' },
                ]}
              >
                {ekyc.contractSigned
                  ? 'Làm lại luồng eKYC & Ký hợp đồng'
                  : 'Xác thực eKYC & Ký hợp đồng Margin'}
              </ButtonText>
            </Button>
          </VStack>
        </Card>

        {/* Security, Privacy Blur, Biometric Lock & System Modals */}
        <VStack className="gap-2.5">
          <Text
            style={[
              typeScale.subtitle,
              { color: tokens.textPrimary, fontWeight: '800' },
            ]}
          >
            Bảo mật & Trạng thái hệ thống
          </Text>

          <Card
            style={[
              styles.card,
              {
                backgroundColor: tokens.bgSurface,
                borderColor: tokens.borderSubtle,
              },
            ]}
          >
            <VStack className="gap-3">
              <HStack className="items-center justify-between gap-3">
                <HStack className="items-center gap-2.5 flex-1">
                  <Shield size={18} color={tokens.brand} />
                  <VStack className="flex-1">
                    <Text
                      style={[
                        typeScale.bodySmall,
                        { color: tokens.textPrimary, fontWeight: '700' },
                      ]}
                    >
                      Che màn hình khi ẩn app (PrivacyBlurOverlay)
                    </Text>
                    <Text
                      style={[typeScale.micro, { color: tokens.textMuted }]}
                    >
                      Tự động làm mờ khi ứng dụng vào nền
                    </Text>
                  </VStack>
                </HStack>
                <Switch
                  value={privacyShieldEnabled}
                  onValueChange={setPrivacyShieldEnabled}
                />
              </HStack>

              <HStack className="gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onPress={() => setBlurPreviewOpen(true)}
                  style={{
                    flex: 1,
                    minHeight: touchTarget.minHeight,
                    borderColor: tokens.borderSubtle,
                    backgroundColor: tokens.bgElevated,
                    borderRadius: radius.md,
                  }}
                >
                  <EyeOff size={15} color={tokens.textPrimary} />
                  <ButtonText
                    style={[
                      typeScale.micro,
                      { color: tokens.textPrimary, fontWeight: '700' },
                    ]}
                  >
                    Thử làm mờ
                  </ButtonText>
                </Button>

                <Button
                  size="sm"
                  variant="outline"
                  onPress={() => setBiometricLocked(true)}
                  style={{
                    flex: 1,
                    minHeight: touchTarget.minHeight,
                    borderColor: tokens.brand,
                    backgroundColor: tokens.brandSoft,
                    borderRadius: radius.md,
                  }}
                >
                  <Fingerprint size={15} color={tokens.brand} />
                  <ButtonText
                    style={[
                      typeScale.micro,
                      { color: tokens.brand, fontWeight: '700' },
                    ]}
                  >
                    Khóa Biometric / PIN
                  </ButtonText>
                </Button>
              </HStack>

              <HStack className="gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onPress={() => setAnnouncementOpen(true)}
                  style={{
                    flex: 1,
                    minHeight: touchTarget.minHeight,
                    borderColor: tokens.borderSubtle,
                    borderRadius: radius.md,
                  }}
                >
                  <Megaphone size={14} color={tokens.brand} />
                  <ButtonText
                    style={[
                      typeScale.micro,
                      { color: tokens.textPrimary, fontWeight: '700' },
                    ]}
                  >
                    Thông báo
                  </ButtonText>
                </Button>

                <Button
                  size="sm"
                  variant="outline"
                  onPress={() => setMaintenanceOpen(true)}
                  style={{
                    flex: 1,
                    minHeight: touchTarget.minHeight,
                    borderColor: tokens.borderSubtle,
                    borderRadius: radius.md,
                  }}
                >
                  <Wrench size={14} color={tokens.warning} />
                  <ButtonText
                    style={[
                      typeScale.micro,
                      { color: tokens.textPrimary, fontWeight: '700' },
                    ]}
                  >
                    Bảo trì
                  </ButtonText>
                </Button>

                <Button
                  size="sm"
                  variant="outline"
                  onPress={() => setForceUpdateOpen(true)}
                  style={{
                    flex: 1,
                    minHeight: touchTarget.minHeight,
                    borderColor: tokens.borderSubtle,
                    borderRadius: radius.md,
                  }}
                >
                  <RefreshCw size={14} color={marketColors.up} />
                  <ButtonText
                    style={[
                      typeScale.micro,
                      { color: tokens.textPrimary, fontWeight: '700' },
                    ]}
                  >
                    Cập nhật
                  </ButtonText>
                </Button>
              </HStack>
            </VStack>
          </Card>

          {/* Push Notification Playground */}
          <Card
            style={[
              styles.card,
              {
                backgroundColor: tokens.bgSurface,
                borderColor: tokens.borderSubtle,
              },
            ]}
          >
            <VStack className="gap-3">
              <HStack className="items-center justify-between gap-2">
                <HStack className="items-center gap-2 flex-1">
                  <Bell size={18} color={tokens.brand} />
                  <VStack className="flex-1">
                    <Text
                      style={[
                        typeScale.bodySmall,
                        { color: tokens.textPrimary, fontWeight: '800' },
                      ]}
                    >
                      Thử nghiệm Push Notification
                    </Text>
                    <Text
                      style={[typeScale.micro, { color: tokens.textMuted }]}
                    >
                      Test Banner nổi, Sheet xin quyền & Cài đặt kênh
                    </Text>
                  </VStack>
                </HStack>

                <Pressable
                  onPress={() =>
                    setPushPermissionStatus((prev) =>
                      prev === 'DENIED' ? 'UNDETERMINED' : 'DENIED'
                    )
                  }
                  style={{
                    paddingHorizontal: 10,
                    paddingVertical: 5,
                    borderRadius: radius.full,
                    backgroundColor:
                      pushPermissionStatus === 'GRANTED'
                        ? marketColors.upBg
                        : pushPermissionStatus === 'DENIED'
                          ? marketColors.downBg
                          : tokens.bgElevated,
                    borderWidth: 1,
                    borderColor: tokens.borderSubtle,
                  }}
                  accessibilityRole="button"
                  accessibilityLabel="Đổi trạng thái quyền Push demo"
                >
                  <Text
                    style={[
                      typeScale.micro,
                      {
                        fontWeight: '700',
                        color:
                          pushPermissionStatus === 'GRANTED'
                            ? marketColors.up
                            : pushPermissionStatus === 'DENIED'
                              ? marketColors.down
                              : tokens.textSecondary,
                      },
                    ]}
                  >
                    {pushPermissionStatus === 'GRANTED'
                      ? 'Đã cấp quyền'
                      : pushPermissionStatus === 'DENIED'
                        ? 'Đã từ chối (chạm đổi)'
                        : 'Chưa cấp (chạm giả lập DENIED)'}
                  </Text>
                </Pressable>
              </HStack>

              <HStack className="gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onPress={() => setPushPermissionOpen(true)}
                  style={{
                    flex: 1,
                    minHeight: touchTarget.minHeight,
                    borderColor: tokens.borderSubtle,
                    backgroundColor: tokens.bgElevated,
                    borderRadius: radius.md,
                  }}
                >
                  <BellRing size={15} color={tokens.brand} />
                  <ButtonText
                    style={[
                      typeScale.micro,
                      { color: tokens.textPrimary, fontWeight: '700' },
                    ]}
                  >
                    Xin quyền Push
                  </ButtonText>
                </Button>

                <Button
                  size="sm"
                  onPress={handleTriggerSamplePush}
                  style={{
                    flex: 1,
                    minHeight: touchTarget.minHeight,
                    backgroundColor: tokens.brand,
                    borderRadius: radius.md,
                  }}
                >
                  <Send size={14} color="#FFFFFF" />
                  <ButtonText
                    style={[
                      typeScale.micro,
                      { color: '#FFFFFF', fontWeight: '700' },
                    ]}
                  >
                    {`Bắn thử Banner (${(pushSampleIdx % SAMPLE_PUSH_NOTIFICATIONS.length) + 1}/5)`}
                  </ButtonText>
                </Button>
              </HStack>
            </VStack>
          </Card>

          <PushPreferencesPanel value={pushPrefs} onChange={setPushPrefs} />

          <DeviceManagementList
            devices={deviceSessions}
            onRevokeDevice={(id) => {
              revokeDeviceSession(id);
              showToast(
                'Đã đăng xuất thiết bị',
                'Phiên đăng nhập từ thiết bị đã bị thu hồi.'
              );
            }}
          />

          <Text
            style={[
              typeScale.subtitle,
              { color: tokens.textPrimary, fontWeight: '800', marginTop: 4 },
            ]}
          >
            Gói hội viên FinPulse Pro
          </Text>
          {paywallPlans.map((plan) => (
            <PaywallPricingCard
              key={plan.id}
              plan={{
                ...plan,
                recommended: plan.id === selectedPaywallPlanId,
              }}
              onSelectPlan={(planId) => {
                selectPaywallPlan(planId);
                showToast(
                  'Đã chọn gói nâng cấp',
                  `Gói ${plan.name} đã được kích hoạt mô phỏng.`
                );
              }}
            />
          ))}
        </VStack>

        {/* Extended Financial Products: Derivatives, Covered Warrants, Bonds, SIP */}
        <VStack className="gap-3">
          <Text
            style={[
              typeScale.subtitle,
              { color: tokens.textPrimary, fontWeight: '800' },
            ]}
          >
            Sản phẩm mở rộng (Phái sinh / CW / Trái phiếu / SIP)
          </Text>

          <FuturesContractSelector
            contracts={futuresContracts}
            selectedSymbol={selectedFuturesSymbol}
            onSelect={selectFuturesSymbol}
          />

          {derivativesPositions.map((pos) => (
            <LongShortPositionCard
              key={pos.id}
              position={pos}
              onClosePosition={(posId) => {
                closeDerivativesPosition(posId);
                showToast(
                  'Đã đóng vị thế phái sinh',
                  `Hợp đồng ${pos.contractSymbol} đã tất toán mô phỏng.`
                );
              }}
            />
          ))}

          {warrants.map((w) => (
            <WarrantSpecsTable key={w.symbol} specs={w} />
          ))}

          <YieldCalculatorSlider {...MOCK_BOND_OFFERINGS[0]} />

          <SIPAutoInvestForm
            fundCode={MOCK_SIP_FUNDS[0].fundCode}
            fundName={MOCK_SIP_FUNDS[0].fundName}
            minAmountVnd={MOCK_SIP_FUNDS[0].minAmountVnd}
            onSubmit={(payload) => {
              createSipPlan(payload);
              showToast(
                'Đăng ký SIP thành công',
                `Đầu tư định kỳ ${payload.amountVnd.toLocaleString('en-US')}đ vào ${payload.fundCode}.`
              );
            }}
          />

          {sipSubscriptions.length > 0 ? (
            <Card
              style={[
                styles.card,
                {
                  backgroundColor: tokens.bgSurface,
                  borderColor: tokens.borderSubtle,
                },
              ]}
            >
              <HStack className="items-center gap-2 mb-1">
                <BellRing size={15} color={marketColors.up} />
                <Text
                  style={[
                    typeScale.caption,
                    { color: tokens.textPrimary, fontWeight: '700' },
                  ]}
                >
                  {`Kế hoạch SIP đang kích hoạt (${sipSubscriptions.length})`}
                </Text>
              </HStack>
              <Text style={[typeScale.micro, { color: tokens.textSecondary }]}>
                {`Gần nhất: ${sipSubscriptions[0].fundCode} · ${sipSubscriptions[0].amountVnd.toLocaleString('en-US')}đ (${sipSubscriptions[0].frequency})`}
              </Text>
            </Card>
          ) : null}
        </VStack>
      </ScrollView>

      {/* InAppSupportChat Modal */}
      <Modal
        visible={chatOpen}
        animationType="slide"
        onRequestClose={() => setChatOpen(false)}
      >
        <SafeAreaView
          style={[styles.screen, { backgroundColor: tokens.bgPrimary }]}
        >
          {renderHeaderModal('Hỗ trợ CSKH trực tuyến', () => setChatOpen(false))}
          <View style={styles.chatWrap}>
            <InAppSupportChat
              messages={supportMessages}
              agentName="Ngọc (Chuyên viên RM-8842)"
              onSendMessage={sendSupportMessage}
              onAttachOrder={() =>
                sendSupportMessage('Đính kèm tra soát lệnh giao dịch trong ngày')
              }
              onAttachImage={() =>
                sendSupportMessage('Đính kèm ảnh chụp lỗi hiển thị')
              }
            />
          </View>
        </SafeAreaView>
      </Modal>

      {/* 5-step eKYC & Digital Margin Contract Modal */}
      <Modal
        visible={ekycOpen}
        animationType="slide"
        onRequestClose={() => setEkycOpen(false)}
      >
        <SafeAreaView
          style={[styles.screen, { backgroundColor: tokens.bgPrimary }]}
        >
          {renderHeaderModal(
            `eKYC & Ký hợp đồng (Bước ${Math.min(ekyc.step + 1, 5)}/5)`,
            () => setEkycOpen(false)
          )}

          <ScrollView contentContainerStyle={styles.scrollContent}>
            {/* Step Progress Pills */}
            <HStack className="gap-1.5">
              {[0, 1, 2, 3, 4].map((idx) => {
                const active = ekyc.step === idx;
                const done = ekyc.step > idx || ekyc.contractSigned;
                return (
                  <Pressable
                    key={idx}
                    onPress={() => setEkycStep(idx)}
                    style={[
                      styles.stepPill,
                      {
                        backgroundColor: active
                          ? tokens.brand
                          : done
                            ? marketColors.upBg
                            : tokens.bgSurface,
                        borderColor: active
                          ? tokens.brand
                          : done
                            ? marketColors.up
                            : tokens.borderSubtle,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        typeScale.micro,
                        {
                          color: active
                            ? '#FFFFFF'
                            : done
                              ? marketColors.up
                              : tokens.textSecondary,
                          fontWeight: '700',
                        },
                      ]}
                    >
                      {`B${idx + 1}`}
                    </Text>
                  </Pressable>
                );
              })}
            </HStack>

            {ekyc.step === 0 ? (
              <IDCameraScanner
                side={idSide}
                onSwitchSide={() =>
                  setIdSide((s) => (s === 'FRONT' ? 'BACK' : 'FRONT'))
                }
                onCaptureFrame={() => {
                  completeIdScan();
                  setEkycStep(1);
                }}
              />
            ) : null}

            {ekyc.step === 1 ? (
              <LivenessCheckView
                currentStep={livenessStep}
                completedSteps={livenessDone}
                onAdvanceStep={(step) => {
                  const nextDone = livenessDone.includes(step)
                    ? livenessDone
                    : [...livenessDone, step];
                  setLivenessDone(nextDone);
                  const idx = LIVENESS_ORDER.indexOf(step);
                  if (idx < LIVENESS_ORDER.length - 1) {
                    setLivenessStep(LIVENESS_ORDER[idx + 1]);
                  } else {
                    completeLiveness();
                    setEkycStep(2);
                  }
                }}
              />
            ) : null}

            {ekyc.step === 2 ? (
              <Card
                style={[
                  styles.card,
                  {
                    backgroundColor: tokens.bgSurface,
                    borderColor: tokens.borderSubtle,
                  },
                ]}
              >
                <VStack className="gap-3">
                  <Text
                    style={[
                      typeScale.subtitle,
                      { color: tokens.textPrimary, fontWeight: '800' },
                    ]}
                  >
                    Bước 3: Quét chip CCCD bằng NFC
                  </Text>
                  <Text
                    style={[typeScale.bodySmall, { color: tokens.textSecondary }]}
                  >
                    Mở bảng hướng dẫn áp chip NFC phía sau điện thoại để đối
                    chiếu dữ liệu định danh quốc gia.
                  </Text>
                  <Button
                    onPress={() => {
                      setNfcStatus('IDLE');
                      setNfcSheetOpen(true);
                    }}
                    style={{
                      minHeight: touchTarget.minHeight + 2,
                      backgroundColor: tokens.brand,
                      borderRadius: radius.md,
                    }}
                  >
                    <ButtonText
                      style={[
                        typeScale.bodySmall,
                        { color: '#FFFFFF', fontWeight: '800' },
                      ]}
                    >
                      Mở NFC Reader Sheet
                    </ButtonText>
                  </Button>
                </VStack>
              </Card>
            ) : null}

            {ekyc.step === 3 ? (
              <PDFContractViewer
                title={MOCK_MARGIN_CONTRACT.title}
                contractText={MOCK_MARGIN_CONTRACT.paragraphs.join('\n\n')}
                agreeLabel="Tôi đã đọc & Đồng ý ký hợp đồng"
                onAgree={() => setEkycStep(4)}
              />
            ) : null}

            {ekyc.step >= 4 ? (
              <VStack className="gap-3">
                <DigitalSignaturePad
                  title="Ký tay xác nhận Hợp đồng Ký quỹ"
                  height={200}
                  onExportSignature={(sigUri) => {
                    completeContractSign(sigUri);
                    showToast(
                      'Hoàn tất eKYC & Ký hợp đồng',
                      'Hồ sơ mở tiểu khoản Ký quỹ đã được lưu thành công.'
                    );
                    setEkycOpen(false);
                  }}
                />
                {ekyc.contractSigned ? (
                  <HStack className="items-center gap-2">
                    <CheckCircle2 size={18} color={marketColors.up} />
                    <Text
                      style={[
                        typeScale.caption,
                        { color: marketColors.up, fontWeight: '700' },
                      ]}
                    >
                      Chữ ký số đã được lưu thành công!
                    </Text>
                  </HStack>
                ) : null}
              </VStack>
            ) : null}
          </ScrollView>

          <NFCReaderSheet
            isOpen={nfcSheetOpen}
            status={nfcStatus}
            onStartScan={() => {
              setNfcStatus('SCANNING');
              setTimeout(() => {
                setNfcStatus('SUCCESS');
                completeNfc();
                setTimeout(() => {
                  setNfcSheetOpen(false);
                  setEkycStep(3);
                }, 600);
              }, 900);
            }}
            onClose={() => setNfcSheetOpen(false)}
          />
        </SafeAreaView>
      </Modal>

      {/* System State Testers */}
      <AnnouncementPopupModal
        visible={announcementOpen}
        title={MOCK_ANNOUNCEMENT_POPUP.title}
        body={MOCK_ANNOUNCEMENT_POPUP.message}
        ctaLabel={MOCK_ANNOUNCEMENT_POPUP.ctaLabel}
        onCtaPress={() => setAnnouncementOpen(false)}
        onDismiss={() => setAnnouncementOpen(false)}
      />

      <ForceUpdateModal
        visible={forceUpdateOpen}
        currentVersion="1.0.0"
        latestVersion="2.0.0"
        releaseNotes={[
          'Hoàn thiện UI Kit chứng khoán VN Dark/Light',
          'Nâng cấp sổ lệnh 10 bước giá & mô phỏng Live Tick 500ms',
          'Tích hợp luồng eKYC NFC & Hợp đồng ký tay số',
        ]}
        required={false}
        onUpdatePress={() => {
          setForceUpdateOpen(false);
          showToast(
            'Đã kiểm tra phiên bản',
            'Bản cập nhật FinPulse v2.0.0 sẵn sàng trên kho ứng dụng.'
          );
        }}
        onLaterPress={() => setForceUpdateOpen(false)}
      />

      <Modal
        visible={maintenanceOpen}
        animationType="fade"
        onRequestClose={() => setMaintenanceOpen(false)}
      >
        <SafeAreaView
          style={[styles.screen, { backgroundColor: tokens.bgPrimary }]}
        >
          <MaintenanceScreen
            estimatedWindow="23:00 – 23:45 (15/12/2026)"
            onRetry={() => setMaintenanceOpen(false)}
          />
        </SafeAreaView>
      </Modal>

      <PushPermissionSheet
        visible={pushPermissionOpen}
        permissionStatus={pushPermissionStatus}
        isLoading={pushRequesting}
        onAllow={handleRequestPushPermission}
        onOpenSettings={() => {
          setPushPermissionOpen(false);
          Linking.openSettings().catch(() => {
            showToast(
              'Mở Cài đặt thiết bị',
              'Không thể mở trực tiếp Cài đặt trên môi trường này.'
            );
          });
        }}
        onDismiss={() => setPushPermissionOpen(false)}
      />

      <PushNotificationBanner
        visible={pushBannerVisible}
        notification={pushBannerPayload}
        enableHaptics={pushPrefs.soundEnabled}
        onPress={(item) => {
          setPushBannerVisible(false);
          showToast(
            'Đã bấm thông báo Push',
            `${item.title}${item.symbol ? ` (${item.symbol})` : ''}`
          );
        }}
        onActionPress={(item) => {
          setPushBannerVisible(false);
          showToast(
            item.actionLabel ?? 'Mở chi tiết',
            `Đang mở: ${item.title}`
          );
        }}
        onDismiss={() => setPushBannerVisible(false)}
      />

      {blurPreviewOpen ? (
        <Modal
          visible={blurPreviewOpen}
          transparent
          animationType="fade"
          onRequestClose={() => setBlurPreviewOpen(false)}
        >
          <View style={styles.blurPreviewWrap}>
            <PrivacyBlurOverlay forceActive />
            <Button
              onPress={() => setBlurPreviewOpen(false)}
              style={{
                position: 'absolute',
                bottom: 48,
                alignSelf: 'center',
                minHeight: touchTarget.minHeight,
                backgroundColor: tokens.brand,
                borderRadius: radius.full,
                zIndex: 10000,
              }}
            >
              <ButtonText
                style={[
                  typeScale.bodySmall,
                  { color: '#FFFFFF', fontWeight: '800' },
                ]}
              >
                Đóng xem thử màn che
              </ButtonText>
            </Button>
          </View>
        </Modal>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  topHeader: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  scrollContent: {
    padding: spacing.lg,
    gap: spacing.md + 4,
    paddingBottom: spacing.xxxl,
  },
  card: {
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.md + 2,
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
  chatWrap: {
    flex: 1,
    padding: spacing.md,
  },
  stepPill: {
    flex: 1,
    minHeight: touchTarget.minHeight,
    borderRadius: radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  blurPreviewWrap: {
    flex: 1,
    position: 'relative',
  },
});
