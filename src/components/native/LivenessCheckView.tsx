import { CheckCircle2, ScanFace } from 'lucide-react-native';
import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { Badge, BadgeText } from '../ui/badge';
import { Button, ButtonText } from '../ui/button';
import { Card } from '../ui/card';
import { HStack } from '../ui/hstack';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { useMarketColors } from '../theme/marketColors';
import { radius, spacing, touchTarget, useSemanticTokens } from '../theme/tokens';
import { TEXT_FONT_MULTIPLIER, typeScale } from '../theme/typography';

export type LivenessStep = 'CENTER' | 'TURN_LEFT' | 'TURN_RIGHT';

export interface LivenessCheckViewProps {
  currentStep: LivenessStep;
  completedSteps?: LivenessStep[];
  onAdvanceStep: (step: LivenessStep) => void;
}

const STEP_LABELS: Record<LivenessStep, string> = {
  CENTER: 'Nhìn thẳng vào khung tròn',
  TURN_LEFT: 'Quay nhẹ mặt sang trái',
  TURN_RIGHT: 'Quay nhẹ mặt sang phải',
};

const STEPS: LivenessStep[] = ['CENTER', 'TURN_LEFT', 'TURN_RIGHT'];

function hasCameraAdapter(): boolean {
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
 * Circular face eKYC liveness verification overlay with step-by-step prompts
 * and safe fallback when native camera module is absent (Expo Go / Web).
 */
export function LivenessCheckView({
  currentStep,
  completedSteps = [],
  onAdvanceStep,
}: LivenessCheckViewProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();
  const hasNative = hasCameraAdapter();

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
          <Text
            style={[
              typeScale.subtitle,
              { color: tokens.textPrimary, fontWeight: '800' },
            ]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            Xác thực khuôn mặt (eKYC)
          </Text>
          <Badge
            style={{
              backgroundColor: hasNative ? tokens.brandSoft : tokens.warningSoft,
              borderRadius: radius.full,
              paddingHorizontal: 10,
              paddingVertical: 3,
            }}
          >
            <BadgeText
              style={[
                typeScale.micro,
                {
                  color: hasNative ? tokens.brand : tokens.warning,
                  fontWeight: '700',
                  textTransform: 'none',
                },
              ]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              {hasNative ? 'Live Camera' : 'Fallback UI'}
            </BadgeText>
          </Badge>
        </HStack>

        <View
          style={[
            styles.circleFrame,
            {
              backgroundColor: tokens.bgPrimary,
              borderColor: tokens.brand,
            },
          ]}
        >
          <ScanFace size={52} color={tokens.brand} />
          <Text
            style={[
              typeScale.bodySmall,
              {
                color: tokens.textPrimary,
                fontWeight: '700',
                textAlign: 'center',
                marginTop: 8,
              },
            ]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            {STEP_LABELS[currentStep]}
          </Text>
        </View>

        <HStack className="w-full justify-between gap-2">
          {STEPS.map((st) => {
            const done = completedSteps.includes(st);
            const active = currentStep === st;
            return (
              <HStack
                key={st}
                style={[
                  styles.stepPill,
                  {
                    backgroundColor: done
                      ? marketColors.upBg
                      : active
                        ? tokens.brandSoft
                        : tokens.bgElevated,
                    borderColor: done
                      ? marketColors.up
                      : active
                        ? tokens.brand
                        : tokens.borderSubtle,
                  },
                ]}
              >
                {done ? (
                  <CheckCircle2 size={13} color={marketColors.up} />
                ) : null}
                <Text
                  style={[
                    typeScale.micro,
                    {
                      color: done
                        ? marketColors.up
                        : active
                          ? tokens.brand
                          : tokens.textMuted,
                      fontWeight: '700',
                    },
                  ]}
                  numberOfLines={1}
                  maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                >
                  {st === 'CENTER' ? 'Thẳng' : st === 'TURN_LEFT' ? 'Trái' : 'Phải'}
                </Text>
              </HStack>
            );
          })}
        </HStack>

        {!hasNative ? (
          <Text
            style={[
              typeScale.micro,
              { color: tokens.textMuted, textAlign: 'center' },
            ]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            Cần `react-native-vision-camera` (Development Build) cho nhận diện khuôn mặt thời gian thực.
          </Text>
        ) : null}

        <Button
          onPress={() => onAdvanceStep(currentStep)}
          style={{
            width: '100%',
            minHeight: touchTarget.minHeight,
            backgroundColor: tokens.brand,
            borderRadius: radius.md,
          }}
        >
          <ButtonText
            style={[typeScale.bodySmall, { color: '#FFFFFF', fontWeight: '800' }]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            {hasNative ? 'Xác nhận bước này' : 'Hoàn tất bước (Mô phỏng)'}
          </ButtonText>
        </Button>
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
  circleFrame: {
    width: 196,
    height: 196,
    borderRadius: 98,
    borderWidth: 3,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  stepPill: {
    flex: 1,
    minHeight: 34,
    borderRadius: radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: spacing.xs,
  },
});
