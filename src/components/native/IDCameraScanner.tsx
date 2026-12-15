import { Camera, RefreshCw } from 'lucide-react-native';
import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { Badge, BadgeText } from '../ui/badge';
import { Box } from '../ui/box';
import { Button, ButtonText } from '../ui/button';
import { Card } from '../ui/card';
import { HStack } from '../ui/hstack';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { radius, spacing, touchTarget, useSemanticTokens } from '../theme/tokens';
import { TEXT_FONT_MULTIPLIER, typeScale } from '../theme/typography';

export interface IDCameraScannerProps {
  side: 'FRONT' | 'BACK';
  onCaptureFrame: (payload: { side: 'FRONT' | 'BACK'; mockUri?: string }) => void;
  onSwitchSide?: () => void;
}

function isVisionCameraAvailable(): boolean {
  if (Platform.OS === 'web') return false;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('react-native-vision-camera');
    return Boolean(mod?.Camera);
  } catch {
    return false;
  }
}

/**
 * National ID (CCCD) scanner frame overlay with dynamic `react-native-vision-camera`
 * availability guard and graceful Expo Go / Web fallback UI.
 */
export function IDCameraScanner({
  side,
  onCaptureFrame,
  onSwitchSide,
}: IDCameraScannerProps) {
  const tokens = useSemanticTokens();
  const hasNativeCamera = isVisionCameraAvailable();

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
      <VStack className="gap-3">
        <HStack className="items-center justify-between">
          <Text
            style={[
              typeScale.subtitle,
              { color: tokens.textPrimary, fontWeight: '800' },
            ]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            {side === 'FRONT' ? 'Chụp mặt trước CCCD' : 'Chụp mặt sau CCCD'}
          </Text>

          <Badge
            style={{
              backgroundColor: hasNativeCamera ? tokens.brandSoft : tokens.warningSoft,
              borderRadius: radius.full,
              paddingHorizontal: 10,
              paddingVertical: 3,
            }}
          >
            <BadgeText
              style={[
                typeScale.micro,
                {
                  color: hasNativeCamera ? tokens.brand : tokens.warning,
                  fontWeight: '700',
                  textTransform: 'none',
                },
              ]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              {hasNativeCamera ? 'Camera sẵn sàng' : 'Chế độ mô phỏng'}
            </BadgeText>
          </Badge>
        </HStack>

        {/* CCCD Frame Guide */}
        <Box
          style={[
            styles.viewfinder,
            {
              backgroundColor: tokens.bgPrimary,
              borderColor: tokens.borderStrong,
            },
          ]}
        >
          <View style={[styles.guideBox, { borderColor: tokens.brand }]}>
            <Camera size={30} color={tokens.brand} />
            <Text
              style={[
                typeScale.caption,
                { color: tokens.textSecondary, textAlign: 'center', marginTop: 8 },
              ]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              {`Căn chỉnh ${side === 'FRONT' ? 'mặt trước' : 'mặt sau'} CCCD gắn chip vào trong khung`}
            </Text>
          </View>

          {!hasNativeCamera ? (
            <Text
              style={[
                typeScale.micro,
                { color: tokens.textMuted, textAlign: 'center', marginTop: 10 },
              ]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              Yêu cầu gói native `react-native-vision-camera` khi build Development Build để mở camera thật.
            </Text>
          ) : null}
        </Box>

        <HStack className="gap-2">
          {onSwitchSide ? (
            <Button
              variant="outline"
              onPress={onSwitchSide}
              style={{
                flex: 1,
                minHeight: touchTarget.minHeight,
                borderColor: tokens.borderStrong,
                borderRadius: radius.md,
              }}
            >
              <RefreshCw size={16} color={tokens.textPrimary} />
              <ButtonText
                style={[typeScale.bodySmall, { color: tokens.textPrimary, fontWeight: '700' }]}
                maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
              >
                Đổi mặt
              </ButtonText>
            </Button>
          ) : null}

          <Button
            onPress={() => onCaptureFrame({ side })}
            style={{
              flex: 2,
              minHeight: touchTarget.minHeight,
              backgroundColor: tokens.brand,
              borderRadius: radius.md,
            }}
          >
            <Camera size={16} color="#FFFFFF" />
            <ButtonText
              style={[typeScale.bodySmall, { color: '#FFFFFF', fontWeight: '800' }]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              {hasNativeCamera ? 'Chụp ảnh CCCD' : 'Chụp thử (Fallback)'}
            </ButtonText>
          </Button>
        </HStack>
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
  viewfinder: {
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 200,
  },
  guideBox: {
    width: '100%',
    aspectRatio: 1.58,
    maxHeight: 170,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
  },
});
