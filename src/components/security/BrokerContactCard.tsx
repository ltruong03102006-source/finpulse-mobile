import { ChevronRight, MessageCircle, Phone, Star } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { Avatar, AvatarFallbackText, AvatarImage } from '../ui/avatar';
import { Button, ButtonText } from '../ui/button';
import { Card } from '../ui/card';
import { HStack } from '../ui/hstack';
import { Pressable } from '../ui/pressable';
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
  variant?: 'card' | 'flat';
  onCallPress: (phone: string) => void;
  onMessagePress: (brokerId: string) => void;
}

/**
 * Dedicated advisor contact card built with Gluestack Avatar and >= 44pt CTA buttons.
 */
export function BrokerContactCard({
  broker,
  variant = 'card',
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

  if (variant === 'flat') {
    return (
      <VStack>
        <HStack style={styles.flatProfileRow}>
          <Avatar
            style={{
              width: 48,
              height: 48,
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
                style={{ color: tokens.brand, fontWeight: '800', fontSize: 15 }}
              >
                {initials}
              </AvatarFallbackText>
            )}
          </Avatar>

          <VStack className="flex-1 gap-0.5">
            <HStack className="items-center justify-between gap-2">
              <Text
                style={[
                  typeScale.subtitle,
                  { color: tokens.textPrimary, fontWeight: '800', flex: 1 },
                ]}
                numberOfLines={1}
                maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
              >
                {broker.name}
              </Text>
              {broker.rating !== undefined ? (
                <HStack className="items-center gap-1">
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
            </HStack>

            <Text
              style={[typeScale.caption, { color: tokens.textSecondary }]}
              numberOfLines={1}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              {`Mã CV: ${broker.brokerCode} · ${broker.branchName}`}
            </Text>
          </VStack>
        </HStack>

        <View
          style={[styles.hairline, { backgroundColor: tokens.borderSubtle }]}
        />

        <Pressable
          onPress={() => onCallPress(broker.phone)}
          style={({ pressed }) => [
            styles.flatActionRow,
            { backgroundColor: pressed ? tokens.bgElevated : 'transparent' },
          ]}
        >
          <HStack className="items-center gap-3 flex-1">
            <View style={[styles.iconTint, { backgroundColor: marketColors.upBg }]}>
              <Phone size={18} color={marketColors.up} />
            </View>
            <VStack className="flex-1">
              <Text
                style={[
                  typeScale.bodySmall,
                  { color: tokens.textPrimary, fontWeight: '600' },
                ]}
              >
                Gọi điện chuyên viên
              </Text>
              <Text
                style={[
                  typeScale.micro,
                  tabularNumsStyle,
                  { color: tokens.textMuted },
                ]}
              >
                {broker.phone}
              </Text>
            </VStack>
          </HStack>
          <ChevronRight size={18} color={tokens.textMuted} />
        </Pressable>

        <View
          style={[
            styles.hairlineIndented,
            { backgroundColor: tokens.borderSubtle },
          ]}
        />

        <Pressable
          onPress={() => onMessagePress(broker.id)}
          style={({ pressed }) => [
            styles.flatActionRow,
            { backgroundColor: pressed ? tokens.bgElevated : 'transparent' },
          ]}
        >
          <HStack className="items-center gap-3 flex-1">
            <View style={[styles.iconTint, { backgroundColor: tokens.brandSoft }]}>
              <MessageCircle size={18} color={tokens.brand} />
            </View>
            <VStack className="flex-1">
              <Text
                style={[
                  typeScale.bodySmall,
                  { color: tokens.textPrimary, fontWeight: '600' },
                ]}
              >
                Nhắn tin CSKH trực tuyến
              </Text>
              <Text style={[typeScale.micro, { color: tokens.textMuted }]}>
                Phản hồi nhanh trong phiên giao dịch
              </Text>
            </VStack>
          </HStack>
          <ChevronRight size={18} color={tokens.textMuted} />
        </Pressable>
      </VStack>
    );
  }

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
    borderRadius: 18,
    padding: spacing.lg,
  },
  flatProfileRow: {
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: 14,
  },
  flatActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    minHeight: 54,
    paddingHorizontal: spacing.lg,
    paddingVertical: 14,
  },
  iconTint: {
    width: 32,
    height: 32,
    borderRadius: radius.sm + 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hairline: {
    height: StyleSheet.hairlineWidth,
    width: '100%',
  },
  hairlineIndented: {
    height: StyleSheet.hairlineWidth,
    marginLeft: spacing.lg + 32 + spacing.md,
  },
});
