import { MessageCircle, Phone, Star } from 'lucide-react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import { Avatar, AvatarFallbackText, AvatarImage } from '../ui/avatar';
import { Button, ButtonText } from '../ui/button';
import { Card } from '../ui/card';
import { HStack } from '../ui/hstack';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { useMarketColors } from '../theme/marketColors';
import { radius, spacing, touchTarget, useSemanticTokens } from '../theme/tokens';
import {
  NUMERIC_FONT_MULTIPLIER,
  TEXT_FONT_MULTIPLIER,
  tabularNumsStyle,
  typeScale,
} from '../theme/typography';
import type { BrokerContact } from '../types/uiModels';

export interface BrokerContactCardProps {
  broker: BrokerContact;
  onCallPress: (phone: string) => void;
  onMessagePress: (brokerId: string) => void;
}

/**
 * Dedicated advisor contact card built with Gluestack Avatar and >= 44pt CTA buttons.
 */
export function BrokerContactCard({
  broker,
  onCallPress,
  onMessagePress,
}: BrokerContactCardProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();

  const initials = broker.name
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map((p) => p[0] ?? '')
    .join('')
    .toUpperCase();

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
        <HStack className="items-center gap-3">
          <Avatar
            style={{
              width: 52,
              height: 52,
              borderRadius: radius.full,
              backgroundColor: tokens.brandSoft,
              borderWidth: 1,
              borderColor: tokens.brand,
            }}
          >
            {broker.avatarUrl ? (
              <AvatarImage source={{ uri: broker.avatarUrl }} />
            ) : (
              <AvatarFallbackText
                style={{ color: tokens.brand, fontWeight: '800', fontSize: 16 }}
              >
                {initials}
              </AvatarFallbackText>
            )}
          </Avatar>

          <VStack className="flex-1 gap-0.5">
            <Text
              style={[
                typeScale.subtitle,
                { color: tokens.textPrimary, fontWeight: '800' },
              ]}
              numberOfLines={1}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              {broker.name}
            </Text>
            <Text
              style={[typeScale.caption, { color: tokens.textSecondary }]}
              numberOfLines={1}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              {`Mã chuyên viên: ${broker.brokerCode} · ${broker.branchName}`}
            </Text>
            {broker.rating !== undefined ? (
              <HStack className="items-center gap-1 pt-0.5">
                <Star
                  size={13}
                  color={marketColors.ref}
                  fill={marketColors.ref}
                />
                <Text
                  style={[
                    typeScale.caption,
                    tabularNumsStyle,
                    { color: tokens.textPrimary, fontWeight: '700' },
                  ]}
                  maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
                >
                  {broker.rating.toFixed(1)}
                </Text>
              </HStack>
            ) : null}
          </VStack>
        </HStack>

        <HStack className="gap-2.5">
          <Button
            variant="outline"
            onPress={() => onCallPress(broker.phone)}
            style={{
              flex: 1,
              minHeight: touchTarget.minHeight,
              borderColor: tokens.borderStrong,
              backgroundColor: tokens.bgElevated,
              borderRadius: radius.md,
            }}
          >
            <Phone size={16} color={tokens.textPrimary} />
            <ButtonText
              style={[
                typeScale.bodySmall,
                { color: tokens.textPrimary, fontWeight: '700' },
              ]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              Gọi điện
            </ButtonText>
          </Button>

          <Button
            onPress={() => onMessagePress(broker.id)}
            style={{
              flex: 1,
              minHeight: touchTarget.minHeight,
              backgroundColor: tokens.brand,
              borderRadius: radius.md,
            }}
          >
            <MessageCircle size={16} color="#FFFFFF" />
            <ButtonText
              style={[typeScale.bodySmall, { color: '#FFFFFF', fontWeight: '700' }]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              Nhắn tin
            </ButtonText>
          </Button>
        </HStack>
      </VStack>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: radius.xl,
    padding: spacing.lg,
  },
});
