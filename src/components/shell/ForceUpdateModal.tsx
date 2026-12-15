import { ArrowUpCircle } from 'lucide-react-native';
import React from 'react';

import { Button, ButtonText } from '../ui/button';
import { Center } from '../ui/center';
import { Heading } from '../ui/heading';
import {
  Modal,
  ModalBackdrop,
  ModalBody,
  ModalContent,
  ModalFooter,
  ModalHeader,
} from '../ui/modal';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { radius, touchTarget, useSemanticTokens } from '../theme/tokens';
import { TEXT_FONT_MULTIPLIER, typeScale } from '../theme/typography';

export interface ForceUpdateModalProps {
  visible: boolean;
  currentVersion: string;
  latestVersion: string;
  releaseNotes?: string[];
  required?: boolean;
  onUpdatePress: () => void;
  onLaterPress?: () => void;
}

/**
 * Mandatory or optional app version upgrade prompt using Gluestack Modal.
 */
export function ForceUpdateModal({
  visible,
  currentVersion,
  latestVersion,
  releaseNotes = [],
  required = true,
  onUpdatePress,
  onLaterPress,
}: ForceUpdateModalProps) {
  const tokens = useSemanticTokens();

  return (
    <Modal
      isOpen={visible}
      onClose={required ? () => {} : (onLaterPress ?? (() => {}))}
      closeOnOverlayClick={!required}
    >
      <ModalBackdrop />
      <ModalContent
        style={{
          backgroundColor: tokens.bgSurface,
          borderColor: tokens.borderSubtle,
          borderWidth: 1,
          borderRadius: radius.xl,
        }}
      >
        <ModalHeader className="justify-center">
          <VStack className="items-center gap-2">
            <Center
              style={{
                width: 48,
                height: 48,
                borderRadius: radius.full,
                backgroundColor: tokens.brandSoft,
              }}
            >
              <ArrowUpCircle size={26} color={tokens.brand} />
            </Center>
            <Heading
              style={[
                typeScale.title,
                { color: tokens.textPrimary, fontWeight: '800', textAlign: 'center' },
              ]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              Đã có phiên bản mới
            </Heading>
          </VStack>
        </ModalHeader>

        <ModalBody>
          <VStack className="gap-2">
            <Text
              style={[
                typeScale.bodySmall,
                { color: tokens.textSecondary, textAlign: 'center' },
              ]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              {`Phiên bản hiện tại ${currentVersion} → Mới nhất ${latestVersion}`}
            </Text>

            {releaseNotes.length > 0 ? (
              <VStack className="gap-1 mt-1">
                {releaseNotes.map((note, idx) => (
                  <Text
                    key={idx}
                    style={[typeScale.caption, { color: tokens.textPrimary }]}
                    maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                  >
                    {`• ${note}`}
                  </Text>
                ))}
              </VStack>
            ) : null}
          </VStack>
        </ModalBody>

        <ModalFooter className="gap-2">
          {!required && onLaterPress ? (
            <Button
              variant="outline"
              onPress={onLaterPress}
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
                Để sau
              </ButtonText>
            </Button>
          ) : null}

          <Button
            onPress={onUpdatePress}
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
              Cập nhật ngay
            </ButtonText>
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
