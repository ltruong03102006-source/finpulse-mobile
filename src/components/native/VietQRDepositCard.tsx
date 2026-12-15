import { Check, Copy, Download, QrCode } from 'lucide-react-native';
import React, { useState } from 'react';
import { Platform, StyleSheet } from 'react-native';
import Svg, { Rect } from 'react-native-svg';

import { Box } from '../ui/box';
import { Button, ButtonText } from '../ui/button';
import { Card } from '../ui/card';
import { HStack } from '../ui/hstack';
import { Pressable } from '../ui/pressable';
import { Text } from '../ui/text';
import { Toast, ToastDescription, ToastTitle, useToast } from '../ui/toast';
import { VStack } from '../ui/vstack';
import { useMarketColors } from '../theme/marketColors';
import { radius, spacing, touchTarget, useSemanticTokens } from '../theme/tokens';
import {
  NUMERIC_FONT_MULTIPLIER,
  TEXT_FONT_MULTIPLIER,
  tabularNumsStyle,
  typeScale,
} from '../theme/typography';
import { formatVndAmount } from '../utils/format';

let cachedQRCodeComponent: React.ComponentType<any> | null | undefined;

function getOptionalQRCode(): React.ComponentType<any> | null {
  if (cachedQRCodeComponent !== undefined) return cachedQRCodeComponent;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    cachedQRCodeComponent = require('react-native-qrcode-svg')?.default ?? null;
  } catch {
    cachedQRCodeComponent = null;
  }
  return cachedQRCodeComponent ?? null;
}

async function copyTextSafe(text: string): Promise<boolean> {
  try {
    if (
      Platform.OS === 'web' &&
      typeof navigator !== 'undefined' &&
      navigator.clipboard?.writeText
    ) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Clipboard = require('expo-clipboard');
    if (Clipboard?.setStringAsync) {
      await Clipboard.setStringAsync(text);
      return true;
    }
  } catch {
    // Fallback
  }
  return false;
}

export interface VietQRDepositCardProps {
  qrValue: string;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
  transferMemo: string;
  amountVnd?: number;
  onSaveQr?: (qrValue: string) => void;
}

function FallbackQrMatrix({ size = 168 }: { size?: number }) {
  const cells = 9;
  const cellSize = size / cells;
  return (
    <Svg width={size} height={size}>
      <Rect width={size} height={size} fill="#FFFFFF" rx={8} />
      {Array.from({ length: cells * cells }).map((_, idx) => {
        const r = Math.floor(idx / cells);
        const c = idx % cells;
        const isCorner =
          (r < 3 && c < 3) || (r < 3 && c >= cells - 3) || (r >= cells - 3 && c < 3);
        const isPattern = (r * 7 + c * 13) % 3 === 0;
        if (!isCorner && !isPattern) return null;
        return (
          <Rect
            key={idx}
            x={c * cellSize + 1}
            y={r * cellSize + 1}
            width={cellSize - 2}
            height={cellSize - 2}
            fill="#0F172A"
            rx={1}
          />
        );
      })}
    </Svg>
  );
}

/**
 * VietQR bank transfer deposit card with copy-to-clipboard Toast feedback
 * and QR image save callback.
 */
export function VietQRDepositCard({
  qrValue,
  bankName,
  accountNumber,
  accountHolder,
  transferMemo,
  amountVnd,
  onSaveQr,
}: VietQRDepositCardProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();
  const toast = useToast();
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const QRCodeComponent = getOptionalQRCode();

  const handleCopy = async (key: string, label: string, value: string) => {
    await copyTextSafe(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);

    toast.show({
      placement: 'top',
      duration: 2000,
      render: ({ id }) => (
        <Toast
          nativeID={`toast-${id}`}
          action="success"
          variant="solid"
          style={{
            backgroundColor: tokens.bgSurface,
            borderColor: marketColors.up,
            borderWidth: 1,
          }}
        >
          <ToastTitle style={{ color: tokens.textPrimary }}>
            Đã sao chép
          </ToastTitle>
          <ToastDescription style={{ color: tokens.textSecondary }}>
            {`${label}: ${value}`}
          </ToastDescription>
        </Toast>
      ),
    });
  };

  const renderInfoRow = (key: string, label: string, value: string, copyable = true) => (
    <HStack
      style={[
        styles.infoRow,
        {
          backgroundColor: tokens.bgElevated,
          borderColor: tokens.borderSubtle,
        },
      ]}
    >
      <VStack className="flex-1 gap-0.5">
        <Text
          style={[typeScale.micro, { color: tokens.textMuted, fontWeight: '600' }]}
          maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
        >
          {label}
        </Text>
        <Text
          style={[
            typeScale.bodySmall,
            tabularNumsStyle,
            { color: tokens.textPrimary, fontWeight: '700' },
          ]}
          numberOfLines={1}
          maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
        >
          {value}
        </Text>
      </VStack>

      {copyable ? (
        <Pressable
          onPress={() => handleCopy(key, label, value)}
          style={[
            styles.copyBtn,
            {
              backgroundColor: tokens.bgSurface,
              borderColor: tokens.borderSubtle,
            },
          ]}
          accessibilityLabel={`Sao chép ${label}`}
        >
          {copiedKey === key ? (
            <Check size={16} color={marketColors.up} />
          ) : (
            <Copy size={16} color={tokens.brand} />
          )}
        </Pressable>
      ) : null}
    </HStack>
  );

  return (
    <Card
      style={[
        styles.card,
        {
          backgroundColor: tokens.bgSurface,
          borderColor: tokens.borderSubtle,
        },
      ]}
    >
      <VStack className="gap-3 items-center">
        <HStack className="w-full items-center justify-between">
          <HStack className="items-center gap-2">
            <QrCode size={18} color={tokens.brand} />
            <Text
              style={[
                typeScale.subtitle,
                { color: tokens.textPrimary, fontWeight: '800' },
              ]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              Nộp tiền nhanh VietQR
            </Text>
          </HStack>

          {amountVnd !== undefined ? (
            <Text
              style={[
                typeScale.bodySmall,
                tabularNumsStyle,
                { color: tokens.brand, fontWeight: '800' },
              ]}
              maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
            >
              {formatVndAmount(amountVnd)}
            </Text>
          ) : null}
        </HStack>

        <Box style={styles.qrFrame}>
          {QRCodeComponent && qrValue ? (
            <QRCodeComponent value={qrValue} size={168} />
          ) : (
            <FallbackQrMatrix size={168} />
          )}
        </Box>

        <VStack className="w-full gap-2">
          {renderInfoRow('bank', 'Ngân hàng thụ hưởng', bankName, false)}
          {renderInfoRow('holder', 'Chủ tài khoản', accountHolder, false)}
          {renderInfoRow('acc', 'Số tài khoản', accountNumber, true)}
          {renderInfoRow('memo', 'Nội dung chuyển khoản', transferMemo, true)}
        </VStack>

        {onSaveQr ? (
          <Button
            variant="outline"
            onPress={() => onSaveQr(qrValue)}
            style={{
              width: '100%',
              minHeight: touchTarget.minHeight,
              borderColor: tokens.brand,
              backgroundColor: tokens.brandSoft,
              borderRadius: radius.md,
            }}
          >
            <Download size={16} color={tokens.brand} />
            <ButtonText
              style={[typeScale.bodySmall, { color: tokens.brand, fontWeight: '700' }]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              Lưu ảnh mã QR
            </ButtonText>
          </Button>
        ) : null}
      </VStack>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.xl,
    borderWidth: 1,
    padding: spacing.lg,
  },
  qrFrame: {
    padding: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoRow: {
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  copyBtn: {
    minWidth: touchTarget.minWidth,
    minHeight: touchTarget.minHeight,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
