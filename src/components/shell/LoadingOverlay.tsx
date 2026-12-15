import React from 'react';
import { Modal, StyleSheet, View } from 'react-native';

import { Button, ButtonText } from '../ui/button';
import { Spinner } from '../ui/spinner';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { radius, spacing, touchTarget, useSemanticTokens } from '../theme/tokens';
import { TEXT_FONT_MULTIPLIER, typeScale } from '../theme/typography';

export interface LoadingOverlayProps {
  visible: boolean;
  title?: string;
  subtitle?: string;
  cancelLabel?: string;
  onCancel?: () => void;
}

/**
 * Full-screen blocking loading overlay for order submission, SmartOTP verification,
 * bank transfer confirmation, and heavy financial sync actions.
 */
export function LoadingOverlay({
  visible,
  title = 'Đang xử lý yêu cầu...',
  subtitle = 'Vui lòng không đóng ứng dụng trong giây lát.',
  cancelLabel = 'Hủy',
  onCancel,
}: LoadingOverlayProps) {
  const tokens = useSemanticTokens();

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onCancel}
    >
      <View style={styles.backdrop}>
        <View
          style={[
            styles.card,
            {
              backgroundColor: tokens.bgSurface,
              borderColor: tokens.borderSubtle,
            },
          ]}
        >
          <VStack className="items-center gap-3">
            <View
              style={[
                styles.spinnerWrap,
                { backgroundColor: tokens.brandSoft },
              ]}
            >
              <Spinner size="large" color={tokens.brand} />
            </View>

            <Text
              style={[
                typeScale.subtitle,
                {
                  color: tokens.textPrimary,
                  fontWeight: '800',
                  textAlign: 'center',
                },
              ]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              {title}
            </Text>

            {subtitle ? (
              <Text
                style={[
                  typeScale.caption,
                  {
                    color: tokens.textSecondary,
                    textAlign: 'center',
                  },
                ]}
                maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
              >
                {subtitle}
              </Text>
            ) : null}

            {onCancel ? (
              <Button
                variant="outline"
                size="sm"
                onPress={onCancel}
                style={{
                  minHeight: touchTarget.minHeight,
                  marginTop: spacing.xs,
                  borderColor: tokens.borderSubtle,
                  borderRadius: radius.md,
                }}
              >
                <ButtonText
                  style={[typeScale.bodySmall, { color: tokens.textSecondary }]}
                  maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                >
                  {cancelLabel}
                </ButtonText>
              </Button>
            ) : null}
          </VStack>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(11, 15, 23, 0.56)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  card: {
    width: '100%',
    maxWidth: 320,
    borderRadius: radius.xl,
    borderWidth: 1,
    padding: spacing.xl,
  },
  spinnerWrap: {
    width: 60,
    height: 60,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
