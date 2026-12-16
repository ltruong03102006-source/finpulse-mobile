import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import {
  AuthFlowContainer,
  formatVnPhoneDisplay,
  type AuthFlowMode,
  type VerifyOtpPayload,
  spacing,
  typeScale,
  tabularNumsStyle,
  useSemanticTokens,
} from '@/components';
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
  const requestLoginOtp = useFinPulseMockStore((s) => s.requestLoginOtp);
  const requestRegisterOtp = useFinPulseMockStore((s) => s.requestRegisterOtp);
  const verifyAuthOtp = useFinPulseMockStore((s) => s.verifyAuthOtp);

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

  const seedUser = mockRegisteredUsers[0];

  return (
    <View style={[styles.screen, { backgroundColor: tokens.bgPrimary }]}>
      <AuthFlowContainer
        initialMode={initialMode}
        defaultPhone={seedUser?.phone ?? '0912345678'}
        devHintOtp={mockOtpCode}
        onRequestLoginOtp={async (payload) => {
          await new Promise((r) => setTimeout(r, 250));
          return requestLoginOtp(payload.phone);
        }}
        onRequestRegisterOtp={async (payload) => {
          await new Promise((r) => setTimeout(r, 250));
          return requestRegisterOtp(payload);
        }}
        onVerifyOtp={async (payload) => {
          await new Promise((r) => setTimeout(r, 250));
          return verifyAuthOtp(payload);
        }}
        onResendOtp={(phone) => {
          showNotice(
            'Đã gửi lại mã OTP',
            `Mã thử nghiệm ${mockOtpCode} đã gửi tới ${formatVnPhoneDisplay(phone)}.`
          );
        }}
        onAuthSuccess={handleAuthSuccess}
        onClose={closeScreen}
      />

      {/* Helper banner showing mock users count for easy testing */}
      <View
        pointerEvents="none"
        style={[
          styles.testHintFooter,
          {
            backgroundColor: tokens.bgSurface,
            borderTopColor: tokens.borderSubtle,
          },
        ]}
      >
        <Text
          style={[
            typeScale.micro,
            tabularNumsStyle,
            { color: tokens.textMuted, textAlign: 'center' },
          ]}
          numberOfLines={1}
        >
          {`Mock Auth · SĐT mẫu: ${seedUser ? formatVnPhoneDisplay(seedUser.phone) : '0912 345 678'} · OTP: ${mockOtpCode} · Đã ĐK: ${mockRegisteredUsers.length}`}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  testHintFooter: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xs,
    borderTopWidth: 1,
  },
});
