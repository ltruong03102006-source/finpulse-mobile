import { Nfc, ShieldCheck } from 'lucide-react-native';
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
import { HStack } from '../ui/hstack';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { useMarketColors } from '../theme/marketColors';
import { radius, spacing, touchTarget, useSemanticTokens } from '../theme/tokens';
import { TEXT_FONT_MULTIPLIER, typeScale } from '../theme/typography';

export interface NFCReaderSheetProps {
  isOpen: boolean;
  onClose: () => void;
  status?: 'IDLE' | 'SCANNING' | 'SUCCESS' | 'ERROR';
  onStartScan: () => void;
}

function isNfcAvailable(): boolean {
  if (Platform.OS === 'web') return false;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('react-native-nfc-manager');
    return Boolean(mod?.default ?? mod);
  } catch {
    return false;
  }
}

/**
 * Gluestack Actionsheet guiding NFC chip reading on Vietnam CCCD cards
 * with safe adapter fallback for Expo Go & Web.
 */
export function NFCReaderSheet({
  isOpen,
  onClose,
  status = 'IDLE',
  onStartScan,
}: NFCReaderSheetProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();
  const nfcSupported = isNfcAvailable();

  return (
    <Actionsheet isOpen={isOpen} onClose={onClose}>
      <ActionsheetBackdrop />
      <ActionsheetContent
        style={{
          backgroundColor: tokens.bgSurface,
          borderTopColor: tokens.borderSubtle,
          borderTopWidth: 1,
          paddingBottom: 24,
        }}
      >
        <ActionsheetDragIndicatorWrapper>
          <ActionsheetDragIndicator />
        </ActionsheetDragIndicatorWrapper>

        <VStack className="w-full gap-4 px-3 pt-2 items-center">
          <Box
            style={[
              styles.nfcCircle,
              {
                backgroundColor:
                  status === 'SUCCESS' ? marketColors.upBg : tokens.brandSoft,
                borderColor:
                  status === 'SUCCESS' ? marketColors.up : tokens.brand,
              },
            ]}
          >
            {status === 'SUCCESS' ? (
              <ShieldCheck size={36} color={marketColors.up} />
            ) : (
              <Nfc size={36} color={tokens.brand} />
            )}
          </Box>

          <VStack className="gap-1 items-center">
            <Text
              style={[
                typeScale.title,
                { color: tokens.textPrimary, fontWeight: '800', textAlign: 'center' },
              ]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              Đọc chip CCCD qua NFC
            </Text>
            <Text
              style={[
                typeScale.bodySmall,
                { color: tokens.textSecondary, textAlign: 'center' },
              ]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              Áp mặt sau thẻ CCCD gắn chip vào mặt lưng điện thoại và giữ yên trong 2–3 giây.
            </Text>
          </VStack>

          {!nfcSupported ? (
            <Box
              style={[
                styles.fallbackNote,
                {
                  backgroundColor: tokens.warningSoft,
                  borderColor: tokens.warning,
                },
              ]}
            >
              <Text
                style={[
                  typeScale.caption,
                  { color: tokens.textPrimary, textAlign: 'center' },
                ]}
                maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
              >
                NFC không khả dụng trên Expo Go / Web. Cần cài `react-native-nfc-manager` trong Development Build để đọc chip thật.
              </Text>
            </Box>
          ) : null}

          <HStack className="w-full gap-2">
            <Button
              variant="outline"
              onPress={onClose}
              style={{
                flex: 1,
                minHeight: touchTarget.minHeight,
                borderColor: tokens.borderStrong,
                borderRadius: radius.md,
              }}
            >
              <ButtonText
                style={[typeScale.bodySmall, { color: tokens.textPrimary, fontWeight: '700' }]}
                maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
              >
                Đóng
              </ButtonText>
            </Button>

            <Button
              onPress={onStartScan}
              style={{
                flex: 2,
                minHeight: touchTarget.minHeight,
                backgroundColor: tokens.brand,
                borderRadius: radius.md,
              }}
            >
              <ButtonText
                style={[typeScale.bodySmall, { color: '#FFFFFF', fontWeight: '800' }]}
                maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
              >
                {nfcSupported
                  ? status === 'SCANNING'
                    ? 'Đang quét NFC...'
                    : 'Bắt đầu quét NFC'
                  : 'Mô phỏng đọc chip'}
              </ButtonText>
            </Button>
          </HStack>
        </VStack>
      </ActionsheetContent>
    </Actionsheet>
  );
}

const styles = StyleSheet.create({
  nfcCircle: {
    width: 84,
    height: 84,
    borderRadius: 42,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fallbackNote: {
    width: '100%',
    borderRadius: radius.md,
    borderWidth: 1,
    padding: spacing.md,
  },
});
