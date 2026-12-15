import { Clock } from 'lucide-react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import { Badge, BadgeText } from '../ui/badge';
import { Box } from '../ui/box';
import { Card } from '../ui/card';
import { HStack } from '../ui/hstack';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { useMarketColors } from '../theme/marketColors';
import { radius, spacing, useSemanticTokens } from '../theme/tokens';
import {
  NUMERIC_FONT_MULTIPLIER,
  TEXT_FONT_MULTIPLIER,
  tabularNumsStyle,
  typeScale,
} from '../theme/typography';
import type { SettlementMilestone } from '../types/uiModels';
import { formatCompactVolume, formatDateVi, formatVndAmount } from '../utils/format';

export interface SettlementTimelineProps {
  milestones: SettlementMilestone[];
}

/**
 * Settlement timeline showing pending cash proceeds and securities awaiting T+1 / T+2 delivery.
 */
export function SettlementTimeline({ milestones }: SettlementTimelineProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();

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
        <HStack className="items-center gap-2">
          <Clock size={16} color={tokens.brand} />
          <Text
            style={[
              typeScale.subtitle,
              { color: tokens.textPrimary, fontWeight: '800' },
            ]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            Lịch thanh toán chờ về
          </Text>
        </HStack>

        {milestones.length === 0 ? (
          <Text
            style={[typeScale.bodySmall, { color: tokens.textSecondary }]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            Không có khoản tiền hoặc cổ phiếu chờ về.
          </Text>
        ) : (
          <VStack className="gap-3">
            {milestones.map((item, idx) => {
              const settled = item.status === 'SETTLED';
              const dotColor = settled ? marketColors.up : marketColors.ref;
              const isLast = idx === milestones.length - 1;

              return (
                <HStack key={item.id} className="items-stretch gap-3">
                  <VStack className="items-center" style={{ width: 18 }}>
                    <Box
                      style={[
                        styles.dot,
                        { backgroundColor: dotColor },
                      ]}
                    />
                    {!isLast ? (
                      <Box
                        style={[
                          styles.line,
                          { backgroundColor: tokens.borderStrong },
                        ]}
                      />
                    ) : null}
                  </VStack>

                  <Box
                    style={[
                      styles.itemBox,
                      {
                        backgroundColor: tokens.bgElevated,
                        borderColor: tokens.borderSubtle,
                      },
                    ]}
                  >
                    <HStack className="items-center justify-between gap-2">
                      <HStack className="items-center gap-2">
                        <Badge
                          style={{
                            backgroundColor: tokens.brandSoft,
                            borderRadius: radius.sm,
                          }}
                        >
                          <BadgeText
                            style={[
                              typeScale.micro,
                              { color: tokens.brand, fontWeight: '700' },
                            ]}
                          >
                            {item.cycleLabel}
                          </BadgeText>
                        </Badge>
                        <Text
                          style={[
                            typeScale.caption,
                            tabularNumsStyle,
                            { color: tokens.textSecondary, fontWeight: '600' },
                          ]}
                          maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
                        >
                          {formatDateVi(item.settlementDate)}
                        </Text>
                      </HStack>

                      <Badge
                        style={{
                          backgroundColor: settled
                            ? marketColors.upBg
                            : marketColors.refBg,
                          borderRadius: radius.full,
                        }}
                      >
                        <BadgeText
                          style={[
                            typeScale.micro,
                            {
                              color: settled ? marketColors.up : marketColors.ref,
                              fontWeight: '700',
                              textTransform: 'none',
                            },
                          ]}
                        >
                          {settled ? 'Đã về' : 'Chờ về'}
                        </BadgeText>
                      </Badge>
                    </HStack>

                    <Text
                      style={[
                        typeScale.bodySmall,
                        { color: tokens.textPrimary, fontWeight: '700' },
                      ]}
                      maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                    >
                      {item.description}
                    </Text>

                    <HStack className="items-center gap-3">
                      {item.cashAmount !== undefined ? (
                        <Text
                          style={[
                            typeScale.caption,
                            tabularNumsStyle,
                            { color: marketColors.up, fontWeight: '700' },
                          ]}
                          maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
                        >
                          {`+${formatVndAmount(item.cashAmount)}`}
                        </Text>
                      ) : null}
                      {item.quantity !== undefined ? (
                        <Text
                          style={[
                            typeScale.caption,
                            tabularNumsStyle,
                            { color: tokens.brand, fontWeight: '700' },
                          ]}
                          maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
                        >
                          {`+${formatCompactVolume(item.quantity)} CP`}
                        </Text>
                      ) : null}
                    </HStack>
                  </Box>
                </HStack>
              );
            })}
          </VStack>
        )}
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
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginTop: 4,
  },
  line: {
    width: 2,
    flex: 1,
    marginTop: 4,
  },
  itemBox: {
    flex: 1,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: 6,
  },
});
