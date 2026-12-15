import { Check, Megaphone, X } from 'lucide-react-native';
import React, { useState } from 'react';

import { Button, ButtonText } from '../ui/button';
import {
  Checkbox,
  CheckboxIndicator,
  CheckboxLabel,
} from '../ui/checkbox';
import { Heading } from '../ui/heading';
import { HStack } from '../ui/hstack';
import {
  Modal,
  ModalBackdrop,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
} from '../ui/modal';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { radius, touchTarget, useSemanticTokens } from '../theme/tokens';
import { TEXT_FONT_MULTIPLIER, typeScale } from '../theme/typography';

export interface AnnouncementPopupModalProps {
  visible: boolean;
  title: string;
  body: string;
  ctaLabel?: string;
  onCtaPress?: () => void;
  onDismiss: (suppressToday: boolean) => void;
}

/**
 * Product/event announcement modal with "Don't show again today" checkbox.
 */
export function AnnouncementPopupModal({
  visible,
  title,
  body,
  ctaLabel = 'Xem chi tiết',
  onCtaPress,
  onDismiss,
}: AnnouncementPopupModalProps) {
  const tokens = useSemanticTokens();
  const [suppressToday, setSuppressToday] = useState(false);

  return (
    <Modal isOpen={visible} onClose={() => onDismiss(suppressToday)}>
      <ModalBackdrop />
      <ModalContent
        style={{
          backgroundColor: tokens.bgSurface,
          borderColor: tokens.borderSubtle,
          borderWidth: 1,
          borderRadius: radius.xl,
        }}
      >
        <ModalHeader>
          <HStack className="items-center gap-2 flex-1">
            <Megaphone size={18} color={tokens.brand} />
            <Heading
              style={[
                typeScale.subtitle,
                { color: tokens.textPrimary, fontWeight: '800', flex: 1 },
              ]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              {title}
            </Heading>
          </HStack>
          <ModalCloseButton hitSlop={10}>
            <X size={20} color={tokens.textSecondary} />
          </ModalCloseButton>
        </ModalHeader>

        <ModalBody>
          <VStack className="gap-3">
            <Text
              style={[typeScale.bodySmall, { color: tokens.textSecondary }]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              {body}
            </Text>

            <Checkbox
              value="suppress"
              isChecked={suppressToday}
              onChange={setSuppressToday}
              style={{ minHeight: touchTarget.minHeight }}
            >
              <CheckboxIndicator
                style={{
                  borderColor: suppressToday ? tokens.brand : tokens.borderStrong,
                  backgroundColor: suppressToday ? tokens.brand : 'transparent',
                }}
              >
                {suppressToday ? <Check size={12} color="#FFFFFF" /> : null}
              </CheckboxIndicator>
              <CheckboxLabel
                style={[typeScale.caption, { color: tokens.textSecondary }]}
                maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
              >
                Không hiển thị lại hôm nay
              </CheckboxLabel>
            </Checkbox>
          </VStack>
        </ModalBody>

        <ModalFooter className="gap-2">
          <Button
            variant="outline"
            onPress={() => onDismiss(suppressToday)}
            style={{
              flex: 1,
              minHeight: touchTarget.minHeight,
              borderColor: tokens.borderStrong,
            }}
          >
            <ButtonText
              style={[typeScale.bodySmall, { color: tokens.textPrimary, fontWeight: '700' }]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              Đóng
            </ButtonText>
          </Button>
          {onCtaPress ? (
            <Button
              onPress={onCtaPress}
              style={{
                flex: 1,
                minHeight: touchTarget.minHeight,
                backgroundColor: tokens.brand,
              }}
            >
              <ButtonText
                style={[typeScale.bodySmall, { color: '#FFFFFF', fontWeight: '700' }]}
                maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
              >
                {ctaLabel}
              </ButtonText>
            </Button>
          ) : null}
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
