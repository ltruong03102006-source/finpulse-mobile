import { LogOut, Shield, Smartphone } from 'lucide-react-native';
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogBody,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
} from '../ui/alert-dialog';
import { Badge, BadgeText } from '../ui/badge';
import { Button, ButtonText } from '../ui/button';
import { Card } from '../ui/card';
import { Heading } from '../ui/heading';
import { HStack } from '../ui/hstack';
import { Pressable } from '../ui/pressable';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { useMarketColors } from '../theme/marketColors';
import { radius, spacing, touchTarget, useSemanticTokens } from '../theme/tokens';
import { TEXT_FONT_MULTIPLIER, typeScale } from '../theme/typography';
import type { DeviceSessionItem } from '../types/uiModels';

export interface DeviceManagementListProps {
  devices: DeviceSessionItem[];
  variant?: 'cards' | 'grouped';
  onRevokeDevice: (deviceId: string) => void;
}

/**
 * Active session & trusted SmartOTP device management list with remote sign-out AlertDialog.
 */
export function DeviceManagementList({
  devices,
  variant = 'cards',
  onRevokeDevice,
}: DeviceManagementListProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();
  const [revokeTarget, setRevokeTarget] = useState<DeviceSessionItem | null>(
    null
  );

  const renderDeviceContent = (device: DeviceSessionItem) => (
    <HStack className="items-center justify-between gap-3">
      <HStack className="items-start gap-3 flex-1">
        <View style={[styles.iconBox, { backgroundColor: tokens.brandSoft }]}>
          <Smartphone size={18} color={tokens.brand} />
        </View>
        <VStack className="flex-1 gap-1">
          <Text
            style={[
              typeScale.bodySmall,
              { color: tokens.textPrimary, fontWeight: '700' },
            ]}
            numberOfLines={1}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            {device.deviceName}
          </Text>
          <Text
            style={[typeScale.caption, { color: tokens.textSecondary }]}
            numberOfLines={1}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            {`${device.platform} · ${device.location} · ${device.lastActive}`}
          </Text>

          <HStack className="gap-1.5 flex-wrap pt-0.5">
            {device.isCurrent ? (
              <Badge
                style={{
                  backgroundColor: tokens.brandSoft,
                  borderRadius: radius.full,
                }}
              >
                <BadgeText
                  style={[
                    typeScale.micro,
                    { color: tokens.brand, fontWeight: '700', textTransform: 'none' },
                  ]}
                >
                  Thiết bị hiện tại
                </BadgeText>
              </Badge>
            ) : null}

            {device.isSmartOtpTrusted ? (
              <Badge
                style={{
                  backgroundColor: marketColors.upBg,
                  borderRadius: radius.full,
                }}
              >
                <HStack className="items-center gap-1">
                  <Shield size={11} color={marketColors.up} />
                  <BadgeText
                    style={[
                      typeScale.micro,
                      { color: marketColors.up, fontWeight: '700', textTransform: 'none' },
                    ]}
                  >
                    Tin cậy SmartOTP
                  </BadgeText>
                </HStack>
              </Badge>
            ) : null}
          </HStack>
        </VStack>
      </HStack>

      {!device.isCurrent ? (
        <Pressable
          onPress={() => setRevokeTarget(device)}
          style={[
            styles.logoutBtn,
            {
              backgroundColor: marketColors.downBg,
            },
          ]}
          accessibilityLabel={`Đăng xuất ${device.deviceName}`}
        >
          <LogOut size={16} color={marketColors.down} />
        </Pressable>
      ) : null}
    </HStack>
  );

  return (
    <>
      {variant === 'grouped' ? (
        <View
          style={[
            styles.groupedContainer,
            {
              backgroundColor: tokens.bgSurface,
              borderColor: tokens.borderSubtle,
            },
          ]}
        >
          {devices.map((device, idx) => (
            <React.Fragment key={device.id}>
              <View style={styles.groupedRow}>{renderDeviceContent(device)}</View>
              {idx < devices.length - 1 ? (
                <View
                  style={[
                    styles.indentedDivider,
                    { backgroundColor: tokens.borderSubtle },
                  ]}
                />
              ) : null}
            </React.Fragment>
          ))}
        </View>
      ) : (
        <VStack className="gap-2.5">
          {devices.map((device) => (
            <Card
              key={device.id}
              style={[
                styles.card,
                {
                  backgroundColor: tokens.bgSurface,
                  borderColor: device.isCurrent
                    ? tokens.brand
                    : tokens.borderSubtle,
                },
              ]}
            >
              {renderDeviceContent(device)}
            </Card>
          ))}
        </VStack>
      )}

      <AlertDialog
        isOpen={Boolean(revokeTarget)}
        onClose={() => setRevokeTarget(null)}
      >
        <AlertDialogBackdrop />
        <AlertDialogContent
          style={{
            backgroundColor: tokens.bgSurface,
            borderColor: tokens.borderSubtle,
            borderWidth: 1,
            borderRadius: radius.xl,
          }}
        >
          <AlertDialogHeader>
            <Heading
              style={[
                typeScale.subtitle,
                { color: tokens.textPrimary, fontWeight: '800' },
              ]}
            >
              Đăng xuất thiết bị từ xa?
            </Heading>
          </AlertDialogHeader>
          <AlertDialogBody>
            <Text style={[typeScale.bodySmall, { color: tokens.textSecondary }]}>
              {revokeTarget
                ? `Phiên đăng nhập trên ${revokeTarget.deviceName} (${revokeTarget.location}) sẽ bị thu hồi ngay lập tức.`
                : ''}
            </Text>
          </AlertDialogBody>
          <AlertDialogFooter className="gap-2">
            <Button
              variant="outline"
              onPress={() => setRevokeTarget(null)}
              style={{
                flex: 1,
                minHeight: touchTarget.minHeight,
                borderColor: tokens.borderStrong,
              }}
            >
              <ButtonText
                style={[typeScale.bodySmall, { color: tokens.textPrimary, fontWeight: '700' }]}
              >
                Hủy
              </ButtonText>
            </Button>
            <Button
              onPress={() => {
                if (revokeTarget) {
                  onRevokeDevice(revokeTarget.id);
                }
                setRevokeTarget(null);
              }}
              style={{
                flex: 1,
                minHeight: touchTarget.minHeight,
                backgroundColor: marketColors.down,
              }}
            >
              <ButtonText
                style={[typeScale.bodySmall, { color: '#FFFFFF', fontWeight: '700' }]}
              >
                Đăng xuất
              </ButtonText>
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: 18,
    padding: spacing.md,
  },
  groupedContainer: {
    borderWidth: 1,
    borderRadius: 18,
    overflow: 'hidden',
  },
  groupedRow: {
    paddingHorizontal: spacing.lg,
    paddingVertical: 14,
  },
  iconBox: {
    width: 32,
    height: 32,
    borderRadius: radius.sm + 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  indentedDivider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: spacing.lg + 32 + spacing.md,
  },
  logoutBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
