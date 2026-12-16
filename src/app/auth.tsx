import { useLocalSearchParams, useRouter } from 'expo-router';
import { X } from 'lucide-react-native';
import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  AuthFlowContainer,
  InAppSupportChat,
  SmartOtpModal,
  formatVnPhoneDisplay,
  radius,
  spacing,
  touchTarget,
  type AuthFlowMode,
  type VerifyOtpPayload,
  typeScale,
  useSemanticTokens,
} from '@/components';
import { HStack } from '@/components/ui/hstack';
import { Text } from '@/components/ui/text';
import {
  Toast,
  ToastDescription,
  ToastTitle,
  useToast,
} from '@/components/ui/toast';
import { useFinPulseMockStore } from '@/store';

export default function AuthScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ mode?: string }>();
  const tokens = useSemanticTokens();
  const toast = useToast();

  const mockOtpCode = useFinPulseMockStore((s) => s.mockOtpCode);
  const mockRegisteredUsers = useFinPulseMockStore(
    (s) => s.mockRegisteredUsers
  );
  const recentAuthUser = useFinPulseMockStore((s) => s.recentAuthUser);
  const selectedAuthTheme = useFinPulseMockStore((s) => s.selectedAuthTheme);
  const supportMessages = useFinPulseMockStore((s) => s.supportMessages);

  const requestLoginOtp = useFinPulseMockStore((s) => s.requestLoginOtp);
  const requestRegisterOtp = useFinPulseMockStore((s) => s.requestRegisterOtp);
  const verifyAuthOtp = useFinPulseMockStore((s) => s.verifyAuthOtp);
  const cycleAuthTheme = useFinPulseMockStore((s) => s.cycleAuthTheme);
  const sendSupportMessage = useFinPulseMockStore((s) => s.sendSupportMessage);

  const [smartOtpOpen, setSmartOtpOpen] = useState(false);
  const [smartOtpError, setSmartOtpError] = useState<string | null>(null);
  const [supportChatOpen, setSupportChatOpen] = useState(false);

  const initialMode: AuthFlowMode =
    params.mode === 'register' ? 'register' : 'login';

  const closeScreen = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/account');
    }
  };

  const showNotice = (title: string, description: string) => {
    toast.show({
      placement: 'top',
      duration: 2400,
      render: ({ id }) => (
        <Toast nativeID={`auth-toast-${id}`} action="info" variant="solid">
          <ToastTitle>{title}</ToastTitle>
          <ToastDescription>{description}</ToastDescription>
        </Toast>
      ),
    });
  };

  const handleAuthSuccess = (payload: VerifyOtpPayload) => {
    const actionText =
      payload.mode === 'register' ? 'Đăng ký thành công' : 'Đăng nhập thành công';
    showNotice(
      actionText,
      `Chào mừng ${payload.fullName ?? formatVnPhoneDisplay(payload.phone)} đến với FinPulse.`
    );
    closeScreen();
  };

  return (
    <View style={[styles.screen, { backgroundColor: tokens.bgPrimary }]}>
      <AuthFlowContainer
        initialMode={initialMode}
        themeId={selectedAuthTheme}
        brandName="FinPulse"
        recentUser={recentAuthUser}
        defaultPhone={recentAuthUser?.phone ?? mockRegisteredUsers[0]?.phone ?? '0912345678'}
        devHintOtp={mockOtpCode}
        onRequestLoginOtp={async (payload) => {
          await new Promise((r) => setTimeout(r, 220));
          return requestLoginOtp(payload.phone);
        }}
        onRequestRegisterOtp={async (payload) => {
          await new Promise((r) => setTimeout(r, 220));
          return requestRegisterOtp(payload);
        }}
        onVerifyOtp={async (payload) => {
          await new Promise((r) => setTimeout(r, 220));
          return verifyAuthOtp(payload);
        }}
        onResendOtp={(phone) => {
          showNotice(
            'Đã gửi lại mã OTP',
            `Mã thử nghiệm ${mockOtpCode} đã gửi tới ${formatVnPhoneDisplay(phone)}.`
          );
        }}
        onCycleTheme={cycleAuthTheme}
        onQuickMarket={() => router.replace('/(tabs)')}
        onQuickSmartOtp={() => {
          setSmartOtpError(null);
          setSmartOtpOpen(true);
        }}
        onQuickSupport={() => setSupportChatOpen(true)}
        onAuthSuccess={handleAuthSuccess}
        onClose={closeScreen}
      />

      {/* Quick Smart OTP modal */}
      <SmartOtpModal
        visible={smartOtpOpen}
        errorMessage={smartOtpError}
        onClose={() => setSmartOtpOpen(false)}
        onConfirm={(pin) => {
          if (pin === mockOtpCode || pin.length === 6) {
            setSmartOtpError(null);
            setSmartOtpOpen(false);
            showNotice(
              'SmartOTP FinPulse đã sẵn sàng',
              `Mã giao dịch mô phỏng ${pin} đã được xác thực.`
            );
            return;
          }
          setSmartOtpError(`Nhập ${mockOtpCode} hoặc đủ 6 chữ số để kiểm thử.`);
        }}
      />

      {/* Quick Support Chat modal */}
      <Modal
        visible={supportChatOpen}
        animationType="slide"
        onRequestClose={() => setSupportChatOpen(false)}
      >
        <SafeAreaView
          style={[styles.screen, { backgroundColor: tokens.bgPrimary }]}
        >
          <HStack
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
                typeScale.subtitle,
                { color: tokens.textPrimary, fontWeight: '800' },
              ]}
            >
              Hỗ trợ khách hàng FinPulse
            </Text>
            <Pressable
              onPress={() => setSupportChatOpen(false)}
              hitSlop={8}
              style={[
                styles.closeModalBtn,
                { backgroundColor: tokens.bgElevated },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Đóng hỗ trợ"
            >
              <X size={18} color={tokens.textPrimary} />
            </Pressable>
          </HStack>

          <View style={styles.screen}>
            <InAppSupportChat
              messages={supportMessages}
              agentName="Ngọc (Chuyên viên CSKH FinPulse)"
              onSendMessage={sendSupportMessage}
            />
          </View>
        </SafeAreaView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  modalHeader: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  closeModalBtn: {
    width: touchTarget.minWidth - 6,
    height: touchTarget.minHeight - 6,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
