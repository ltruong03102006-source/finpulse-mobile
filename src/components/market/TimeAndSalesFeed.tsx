import React from 'react';
import { StyleSheet } from 'react-native';

import { Badge, BadgeText } from '../ui/badge';
import { Box } from '../ui/box';
import { Card } from '../ui/card';
import { HStack } from '../ui/hstack';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { PriceText } from './PriceText';
import { useMarketColors } from '../theme/marketColors';
import { radius, spacing, useSemanticTokens } from '../theme/tokens';
import {
  NUMERIC_FONT_MULTIPLIER,
  TEXT_FONT_MULTIPLIER,
  tabularNumsStyle,
  typeScale,
} from '../theme/typography';
import type { MatchedTradeTick } from '../types/uiModels';
import { formatCompactVolume } from '../utils/format';

export type { MatchedTradeTick };

export interface TimeAndSalesFeedProps {
  trades: MatchedTradeTick[];
  refPrice?: number | string | null;
  ceilPrice?: number | string | null;
  floorPrice?: number | string | null;
  maxItems?: number;
  variant?: 'card' | 'flat';
}

/**
 * Real-time intraday matched trades feed (Time - Price - Volume - Active Side).
 */
export function TimeAndSalesFeed({
  trades,
  refPrice,
  ceilPrice,
  floorPrice,
  maxItems = 15,
  variant = 'card',
}: TimeAndSalesFeedProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();

  const visible = trades.slice(0, maxItems);
  const isFlat = variant === 'flat';

  const body = (
    <VStack className="gap-2">
      <Text
        style={[
          typeScale.caption,
          { color: tokens.textSecondary, fontWeight: '700' },
        ]}
        maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
      >
        KHỚP LỆNH THEO GIÂY
      </Text>

      <HStack
        style={[
          styles.headerRow,
          { borderBottomColor: tokens.borderSubtle },
        ]}
      >
        <Text style={[styles.colTime, typeScale.micro, { color: tokens.textMuted }]}>
          Giờ
        </Text>
        <Text style={[styles.colPrice, typeScale.micro, { color: tokens.textMuted }]}>
          Giá khớp
        </Text>
        <Text style={[styles.colVol, typeScale.micro, { color: tokens.textMuted }]}>
          KL
        </Text>
        <Text style={[styles.colSide, typeScale.micro, { color: tokens.textMuted }]}>
          M/B
        </Text>
      </HStack>

      {visible.length === 0 ? (
        <Box className="py-4 items-center">
          <Text
            style={[typeScale.caption, { color: tokens.textMuted }]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            Chưa có giao dịch khớp lệnh
          </Text>
        </Box>
      ) : (
        <VStack className={isFlat ? 'gap-0' : 'gap-1'}>
          {visible.map((t, idx) => {
            const sideColors =
              t.side === 'M'
                ? { fg: marketColors.up, bg: marketColors.upBg }
                : t.side === 'B'
                  ? { fg: marketColors.down, bg: marketColors.downBg }
                  : { fg: marketColors.ref, bg: marketColors.refBg };

            return (
              <HStack
                key={t.id}
                style={[
                  styles.dataRow,
                  isFlat
                    ? {
                        paddingVertical: 6,
                        borderBottomWidth:
                          idx < visible.length - 1
                            ? StyleSheet.hairlineWidth
                            : 0,
                        borderBottomColor: tokens.borderSubtle,
                      }
                    : undefined,
                ]}
              >
                <Text
                  style={[
                    styles.colTime,
                    typeScale.caption,
                    tabularNumsStyle,
                    { color: tokens.textSecondary },
                  ]}
                  numberOfLines={1}
                  maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
                >
                  {t.time}
                </Text>

                <Box style={styles.colPrice}>
                  <PriceText
                    price={t.price}
                    refPrice={refPrice}
                    ceilPrice={ceilPrice}
                    floorPrice={floorPrice}
                    variant="caption"
                    weight="700"
                  />
                </Box>

                <Text
                  style={[
                    styles.colVol,
                    typeScale.caption,
                    tabularNumsStyle,
                    { color: tokens.textPrimary, fontWeight: '600' },
                  ]}
                  numberOfLines={1}
                  maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
                >
                  {formatCompactVolume(t.volume)}
                </Text>

                <Box style={styles.colSide}>
                  <Badge
                    style={{
                      backgroundColor: sideColors.bg,
                      borderRadius: radius.sm,
                      paddingHorizontal: 6,
                      paddingVertical: 1,
                    }}
                  >
                    <BadgeText
                      style={[
                        typeScale.micro,
                        { color: sideColors.fg, fontWeight: '800' },
                      ]}
                      maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                    >
                      {t.side}
                    </BadgeText>
                  </Badge>
                </Box>
              </HStack>
            );
          })}
        </VStack>
      )}
    </VStack>
  );

  if (isFlat) {
    return body;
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
      {body}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: spacing.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  dataRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 3,
  },
  colTime: {
    width: '28%',
  },
  colPrice: {
    width: '30%',
    alignItems: 'flex-end',
  },
  colVol: {
    width: '24%',
    textAlign: 'right',
  },
  colSide: {
    width: '18%',
    alignItems: 'flex-end',
  },
});
