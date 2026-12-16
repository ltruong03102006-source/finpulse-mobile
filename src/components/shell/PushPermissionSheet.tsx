import {
  BellRing,
  CheckCircle2,
  ShieldCheck,
  TrendingUp,
  Wallet,
} from 'lucide-react-native';
import React from 'react';
import { Platform, StyleSheet } from 'react-native';

import {
  Actionsheet,
  ActionsheetBackdrop,
  ActionsheetContent,
  ActionsheetDragIndicator,
  ActionsheetDragIndicatorWrapper,
} from '../ui/actionsheet';
import { Box } from '../ui/box';
import { Button, ButtonText } from '../ui/button';
import { Heading } from '../ui/heading';
import { HStack } from '../ui/hstack';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { useMarketColors } from '../theme/marketColors';
import {
  radius,
  spacing,
  touchTarget,
  useSemanticTokens,
} from '../theme/tokens';
import { TEXT_FONT_MULTIPLIER, typeScale } from '../theme/typography';
import type { PushPermissionStatus } from '../types/uiModels';

export type { PushPermissionStatus };

export interface PushPermissionSheetProps {
  visible: boolean;
  permissionStatus?: PushPermissionStatus;
  isLoading?: boolean;
  onAllow: () => void;
  onOpenSettings?: () => void;
  onDismiss: () => void;
}

/**
 * Optional safe wrapper around `expo-notifications` permission request.
 * Falls back cleanly to 'UNDETERMINED' when `expo-notifications` is not installed.
 */
export async function requestOptionalPushPermissionSafe(): Promise<PushPermissionStatus> {
  if (Platform.OS === 'web') return 'UNDETERMINED';
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Notifications = require('expo-notifications');
    if (!Notifications?.getPermissionsAsync) return 'UNDETERMINED';
    const current = await Notifications.getPermissionsAsync();
    if (current?.status === 'granted') return 'GRANTED';
    const requested = await Notifications.requestPermissionsAsync();
    if (requested?.status === 'granted') return 'GRANTED';
    if (requested?.status === 'denied') return 'DENIED';
    return 'UNDETERMINED';
  } catch {
    return 'UNDETERMINED';
  }
}

/**
 * Pre-permission Push Notification opt-in sheet explaining trading & security benefits
 * before triggering the native OS permission dialog.
 */
export function PushPermissionSheet({
  visible,
  permissionStatus = 'UNDETERMINED',
  isLoading = false,
  onAllow,
  onOpenSettings,
  onDismiss,
}: PushPermissionSheetProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();

  const isDenied = permissionStatus === 'DENIED';

  const benefits = [
    {
      key: 'orders',
      icon: <CheckCircle2 size={18} color={marketColors.up} />,
      bg: marketColors.upBg,
      title: 'Khớp lệnh & Trạng thái lệnh tức thì',
      desc: 'Nhận thông báo ngay giây đầu tiên khi lệnh được khớp hoặc hủy.',
    },
    {
      key: 'alerts',
      icon: <TrendingUp size={18} color={tokens.brand} />,
      bg: tokens.brandSoft,
      title: 'Cảnh báo giá & Đột biến khối lượng',
      desc: 'Không bỏ lỡ điểm mua/bán khi cổ phiếu vượt ngưỡng theo dõi.',
    },
    {
      key: 'cash',
      icon: <Wallet size={18} color={marketColors.ref} />,
      bg: marketColors.refBg,
      title: 'Biến động tiền mặt & Cổ tức',
      desc: 'Cập nhật tiền về T+2, nộp/rút VietQR và ngày GDKHQ.',
    },
    {
      key: 'security',
      icon: <ShieldCheck size={18} color={marketColors.ceil} />,
      bg: marketColors.ceilBg,
      title: 'Bảo mật đăng nhập thiết bị mới',
      desc: 'Phát hiện kịp thời các đăng nhập bất thường vào tài khoản.',
    },
  ];

  return (
    <Actionsheet isOpen={visible} onClose={onDismiss}>
      <ActionsheetBackdrop />
      <ActionsheetContent
        style={[
          styles.sheetContent,
          {
            backgroundColor: tokens.bgSurface,
            borderTopColor: tokens.borderSubtle,
          },
        ]}
      >
        <ActionsheetDragIndicatorWrapper>
          <ActionsheetDragIndicator
            style={{ backgroundColor: tokens.borderStrong }}
          />
        </ActionsheetDragIndicatorWrapper>

        <VStack className="w-full gap-4 pt-2 pb-3">
          <VStack className="items-center gap-2">
            <Box
              style={[
                styles.heroBadge,
                { backgroundColor: tokens.brandSoft },
              ]}
            >
              <BellRing size={28} color={tokens.brand} />
            </Box>

            <Heading
              size="lg"
              style={{
                color: tokens.textPrimary,
                fontWeight: '800',
                textAlign: 'center',
              }}
            >
              {isDenied
                ? 'Thông báo đẩy đang bị tắt'
                : 'Bật thông báo đẩy tức thì'}
            </Heading>

            <Text
              style={[
                typeScale.caption,
                {
                  color: tokens.textSecondary,
                  textAlign: 'center',
                  paddingHorizontal: spacing.sm,
                },
              ]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              {isDenied
                ? 'Quyền thông báo đã bị từ chối trên thiết bị. Mở Cài đặt hệ thống để bật lại và nhận tin khớp lệnh realtime.'
                : 'Theo dõi sát diễn biến khớp lệnh, biến động giá mục tiêu và cảnh báo an toàn tài khoản theo thời gian thực.'}
            </Text>
          </VStack>

          <VStack className="gap-2.5">
            {benefits.map((b) => (
              <HStack
                key={b.key}
                style={[
                  styles.benefitRow,
                  {
                    backgroundColor: tokens.bgElevated,
                    borderColor: tokens.borderSubtle,
                  },
                ]}
              >
                <Box style={[styles.benefitIcon, { backgroundColor: b.bg }]}>
                  {b.icon}
                </Box>
                <VStack className="flex-1 gap-0.5">
                  <Text
                    style={[
                      typeScale.bodySmall,
                      { color: tokens.textPrimary, fontWeight: '700' },
                    ]}
                    maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                  >
                    {b.title}
                  </Text>
                  <Text
                    style={[typeScale.micro, { color: tokens.textSecondary }]}
                    maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                  >
                    {b.desc}
                  </Text>
                </VStack>
              </HStack>
            ))}
          </VStack>

          <VStack className="gap-2 pt-1">
            <Button
              disabled={isLoading}
              onPress={isDenied && onOpenSettings ? onOpenSettings : onAllow}
              style={{
                minHeight: touchTarget.minHeight + 2,
                backgroundColor: tokens.brand,
                borderRadius: radius.md,
                opacity: isLoading ? 0.6 : 1,
              }}
            >
              <ButtonText
                style={[
                  typeScale.bodySmall,
                  { color: '#FFFFFF', fontWeight: '800' },
                ]}
                maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
              >
                {isDenied
                  ? 'Mở Cài đặt thiết bị'
                  : isLoading
                    ? 'Đang kích hoạt...'
                    : 'Cho phép thông báo'}
              </ButtonText>
            </Button>

            <Button
              variant="outline"
              onPress={onDismiss}
              style={{
                minHeight: touchTarget.minHeight,
                borderColor: tokens.borderSubtle,
                borderRadius: radius.md,
              }}
            >
              <ButtonText
                style={[
                  typeScale.bodySmall,
                  { color: tokens.textSecondary, fontWeight: '700' },
                ]}
                maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
              >
                Để sau
              </ButtonText>
            </Button>
          </VStack>
        </VStack>
      </ActionsheetContent>
    </Actionsheet>
  );
}

const styles = StyleSheet.create({
  sheetContent: {
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
  },
  heroBadge: {
    width: 60,
    height: 60,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  benefitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderWidth: 1,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
  },
  benefitIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
