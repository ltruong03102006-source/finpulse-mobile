import { Wrench } from 'lucide-react-native';
import React from 'react';

import { Button, ButtonText } from '../ui/button';
import { Card } from '../ui/card';
import { Center } from '../ui/center';
import { Heading } from '../ui/heading';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { radius, spacing, touchTarget, useSemanticTokens } from '../theme/tokens';
import { TEXT_FONT_MULTIPLIER, typeScale } from '../theme/typography';

export interface MaintenanceScreenProps {
  title?: string;
  description?: string;
  estimatedWindow?: string;
  onRetry?: () => void;
}

/**
 * Full-screen system maintenance notice built with Gluestack layout primitives.
 */
export function MaintenanceScreen({
  title = 'Hệ thống đang bảo trì định kỳ',
  description = 'Chúng tôi đang nâng cấp hạ tầng giao dịch để mang lại trải nghiệm nhanh và ổn định hơn.',
  estimatedWindow,
  onRetry,
}: MaintenanceScreenProps) {
  const tokens = useSemanticTokens();

  return (
    <Center
      style={{
        flex: 1,
        backgroundColor: tokens.bgPrimary,
        padding: spacing.xl,
      }}
    >
      <Card
        style={{
          width: '100%',
          backgroundColor: tokens.bgSurface,
          borderColor: tokens.borderSubtle,
          borderWidth: 1,
          borderRadius: radius.xl,
          padding: spacing.xl,
          alignItems: 'center',
        }}
      >
        <VStack className="items-center gap-3">
          <Center
            style={{
              width: 56,
              height: 56,
              borderRadius: radius.full,
              backgroundColor: tokens.warningSoft,
            }}
          >
            <Wrench size={26} color={tokens.warning} />
          </Center>

          <Heading
            style={[
              typeScale.title,
              { color: tokens.textPrimary, textAlign: 'center', fontWeight: '800' },
            ]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            {title}
          </Heading>

          <Text
            style={[
              typeScale.bodySmall,
              { color: tokens.textSecondary, textAlign: 'center' },
            ]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            {description}
          </Text>

          {estimatedWindow ? (
            <Text
              style={[
                typeScale.caption,
                { color: tokens.warning, fontWeight: '700', textAlign: 'center' },
              ]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              {`Dự kiến hoàn tất: ${estimatedWindow}`}
            </Text>
          ) : null}

          {onRetry ? (
            <Button
              onPress={onRetry}
              style={{
                minHeight: touchTarget.minHeight,
                backgroundColor: tokens.brand,
                borderRadius: radius.md,
                paddingHorizontal: spacing.xl,
                marginTop: spacing.sm,
              }}
            >
              <ButtonText
                style={[typeScale.bodySmall, { color: '#FFFFFF', fontWeight: '700' }]}
                maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
              >
                Kiểm tra lại
              </ButtonText>
            </Button>
          ) : null}
        </VStack>
      </Card>
    </Center>
  );
}
