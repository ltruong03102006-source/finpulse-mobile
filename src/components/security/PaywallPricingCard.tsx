import { CheckCircle2, Crown } from 'lucide-react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import { Badge, BadgeText } from '../ui/badge';
import { Button, ButtonText } from '../ui/button';
import { Card } from '../ui/card';
import { Heading } from '../ui/heading';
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
import type { PaywallPlan } from '../types/uiModels';
import { formatVndAmount } from '../utils/format';

export interface PaywallPricingCardProps {
  plan: PaywallPlan;
  variant?: 'card' | 'flat';
  onSelectPlan: (planId: string) => void;
}

/**
 * Membership tier pricing card with savings badge, feature checklist, and upgrade CTA.
 */
export function PaywallPricingCard({
  plan,
  variant = 'card',
  onSelectPlan,
}: PaywallPricingCardProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();

  const inner = (
    <VStack className="gap-3">
        <HStack className="items-center justify-between gap-2">
          <HStack className="items-center gap-2">
            <Crown size={18} color={tokens.warning} />
            <Heading
              style={[
                typeScale.title,
                { color: tokens.textPrimary, fontWeight: '800' },
              ]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              {plan.name}
            </Heading>
          </HStack>

          {plan.savingsBadge ? (
            <Badge
              style={{
                backgroundColor: marketColors.upBg,
                borderRadius: radius.full,
              }}
            >
              <BadgeText
                style={[
                  typeScale.micro,
                  { color: marketColors.up, fontWeight: '700', textTransform: 'none' },
                ]}
              >
                {plan.savingsBadge}
              </BadgeText>
            </Badge>
          ) : null}
        </HStack>

        <HStack className="items-baseline gap-2">
          <Text
            style={[
              typeScale.display,
              tabularNumsStyle,
              { color: tokens.brand, fontWeight: '800' },
            ]}
            numberOfLines={1}
            maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
          >
            {formatVndAmount(plan.priceVnd)}
          </Text>
          <Text
            style={[typeScale.caption, { color: tokens.textSecondary }]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            {plan.billingCycle === 'YEARLY' ? '/ năm' : '/ tháng'}
          </Text>
          {plan.originalPriceVnd ? (
            <Text
              style={[
                typeScale.caption,
                tabularNumsStyle,
                {
                  color: tokens.textMuted,
                  textDecorationLine: 'line-through',
                },
              ]}
              maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
            >
              {formatVndAmount(plan.originalPriceVnd)}
            </Text>
          ) : null}
        </HStack>

        <VStack className="gap-2">
          {plan.features.map((feat, idx) => (
            <HStack key={idx} className="items-center gap-2">
              <CheckCircle2 size={15} color={marketColors.up} />
              <Text
                style={[
                  typeScale.bodySmall,
                  { color: tokens.textPrimary, flex: 1 },
                ]}
                maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
              >
                {feat}
              </Text>
            </HStack>
          ))}
        </VStack>

        <Button
          variant={plan.recommended ? 'default' : 'outline'}
          onPress={() => onSelectPlan(plan.id)}
          style={{
            minHeight: touchTarget.minHeight,
            backgroundColor: plan.recommended ? tokens.brand : 'transparent',
            borderColor: plan.recommended ? tokens.brand : tokens.borderStrong,
            borderWidth: 1,
            borderRadius: radius.md,
            marginTop: 4,
          }}
        >
          <ButtonText
            style={[
              typeScale.bodySmall,
              {
                color: plan.recommended ? '#FFFFFF' : tokens.textPrimary,
                fontWeight: '700',
              },
            ]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            Nâng cấp ngay
          </ButtonText>
        </Button>
      </VStack>
  );

  if (variant === 'flat') {
    return <VStack style={styles.flatWrap}>{inner}</VStack>;
  }

  return (
    <Card
      style={[
        styles.card,
        {
          backgroundColor: tokens.bgSurface,
          borderColor: plan.recommended ? tokens.brand : tokens.borderSubtle,
          borderWidth: plan.recommended ? 1.5 : 1,
        },
      ]}
    >
      {inner}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    padding: spacing.lg,
  },
  flatWrap: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
  },
});
