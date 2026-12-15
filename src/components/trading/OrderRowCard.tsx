import { AlertCircle, Pencil, XCircle } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { Badge, BadgeText } from '../ui/badge';
import { Box } from '../ui/box';
import { Button, ButtonText } from '../ui/button';
import { Card } from '../ui/card';
import { HStack } from '../ui/hstack';
import { Pressable } from '../ui/pressable';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { OrderStatusBadge } from '../atoms/OrderStatusBadge';
import { ExchangeTag } from '../atoms/SignalTag';
import { useMarketColors } from '../theme/marketColors';
import { radius, spacing, touchTarget, useSemanticTokens } from '../theme/tokens';
import {
  NUMERIC_FONT_MULTIPLIER,
  TEXT_FONT_MULTIPLIER,
  tabularNumsStyle,
  typeScale,
} from '../theme/typography';
import type { IntradayOrderItem } from '../types/uiModels';
import { formatStockPrice } from '../utils/format';

export interface OrderRowCardProps {
  order: IntradayOrderItem;
  onPress?: (order: IntradayOrderItem) => void;
  onModify?: (order: IntradayOrderItem) => void;
  onCancel?: (order: IntradayOrderItem) => void;
}

/**
 * Memoized intraday equity order row displaying side, order type, price/matched breakdown,
 * lifecycle status badge, rejection reason, and Modify/Cancel CTAs for active orders.
 */
export const OrderRowCard = React.memo(function OrderRowCard({
  order,
  onPress,
  onModify,
  onCancel,
}: OrderRowCardProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();

  const isBuy = order.side === 'BUY';
  const sideColor = isBuy ? marketColors.up : marketColors.down;
  const sideBg = isBuy ? marketColors.upBg : marketColors.downBg;
  const canMutate = order.status === 'PENDING' || order.status === 'PARTIAL';
  const fillRatio =
    order.quantity > 0
      ? Math.min(1, Math.max(0, order.matchedQty / order.quantity))
      : 0;

  return (
    <Pressable
      onPress={() => onPress?.(order)}
      style={{ minHeight: touchTarget.minHeight }}
    >
      <Card
        style={[
          styles.card,
          {
            backgroundColor: tokens.bgSurface,
            borderColor: tokens.borderSubtle,
          },
        ]}
      >
        <VStack className="gap-2.5">
          {/* Header */}
          <HStack className="items-center justify-between gap-2">
            <HStack className="items-center gap-1.5 flex-1">
              <Badge
                style={{
                  backgroundColor: sideBg,
                  borderRadius: radius.sm,
                  paddingHorizontal: 7,
                  paddingVertical: 2,
                }}
              >
                <BadgeText
                  style={[
                    typeScale.micro,
                    { color: sideColor, fontWeight: '800' },
                  ]}
                  numberOfLines={1}
                  maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                >
                  {isBuy ? 'MUA' : 'BÁN'}
                </BadgeText>
              </Badge>

              <Text
                style={[
                  typeScale.subtitle,
                  { color: tokens.textPrimary, fontWeight: '800' },
                ]}
                numberOfLines={1}
                maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
              >
                {order.ticker}
              </Text>

              <ExchangeTag exchange={order.exchange} />

              <Text
                style={[
                  typeScale.micro,
                  tabularNumsStyle,
                  { color: tokens.textMuted, fontWeight: '700' },
                ]}
                numberOfLines={1}
                maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
              >
                {`${order.orderType} · TK ${order.subAccountCode}`}
              </Text>
            </HStack>

            <OrderStatusBadge status={order.status} />
          </HStack>

          {/* Price & Quantity Breakdown */}
          <HStack className="items-center justify-between gap-3">
            <VStack className="flex-1 gap-0.5">
              <Text
                style={[typeScale.micro, { color: tokens.textMuted }]}
                numberOfLines={1}
                maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
              >
                Giá đặt / Khối lượng
              </Text>
              <Text
                style={[
                  typeScale.bodySmall,
                  tabularNumsStyle,
                  { color: tokens.textPrimary, fontWeight: '700' },
                ]}
                numberOfLines={1}
                maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
              >
                {`${formatStockPrice(order.orderPrice)} × ${order.quantity.toLocaleString('en-US')}`}
              </Text>
            </VStack>

            <VStack className="flex-1 items-end gap-0.5">
              <Text
                style={[typeScale.micro, { color: tokens.textMuted }]}
                numberOfLines={1}
                maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
              >
                Đã khớp / Giá TB
              </Text>
              <Text
                style={[
                  typeScale.bodySmall,
                  tabularNumsStyle,
                  {
                    color:
                      order.matchedQty > 0
                        ? tokens.textPrimary
                        : tokens.textMuted,
                    fontWeight: '700',
                  },
                ]}
                numberOfLines={1}
                maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
              >
                {order.matchedQty > 0
                  ? `${order.matchedQty.toLocaleString('en-US')} @ ${formatStockPrice(order.matchedPrice ?? order.orderPrice)}`
                  : `0 / ${order.quantity.toLocaleString('en-US')}`}
              </Text>
            </VStack>
          </HStack>

          {/* Match progress bar */}
          <View
            style={[
              styles.progressTrack,
              { backgroundColor: tokens.bgElevated },
            ]}
          >
            <View
              style={[
                styles.progressFill,
                {
                  width: `${Math.round(fillRatio * 100)}%`,
                  backgroundColor: sideColor,
                },
              ]}
            />
          </View>

          {order.status === 'REJECTED' && order.rejectReason ? (
            <Box
              style={[
                styles.rejectBox,
                {
                  backgroundColor: marketColors.downBg,
                  borderColor: marketColors.down,
                },
              ]}
            >
              <HStack className="items-center gap-1.5">
                <AlertCircle size={14} color={marketColors.down} />
                <Text
                  style={[
                    typeScale.micro,
                    { color: marketColors.down, flex: 1, fontWeight: '600' },
                  ]}
                  maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                >
                  {order.rejectReason}
                </Text>
              </HStack>
            </Box>
          ) : null}

          {/* Footer timestamp + Active order CTAs */}
          <HStack className="items-center justify-between gap-2">
            <Text
              style={[
                typeScale.micro,
                tabularNumsStyle,
                { color: tokens.textMuted },
              ]}
              numberOfLines={1}
              maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
            >
              {`${order.placedAt} · #${order.id}`}
            </Text>

            {canMutate && (onModify || onCancel) ? (
              <HStack className="items-center gap-2">
                {onModify ? (
                  <Button
                    size="sm"
                    variant="outline"
                    onPress={() => onModify(order)}
                    style={{
                      minHeight: touchTarget.minHeight,
                      borderColor: tokens.brand,
                      backgroundColor: tokens.brandSoft,
                      borderRadius: radius.md,
                      paddingHorizontal: spacing.md,
                    }}
                  >
                    <Pencil size={13} color={tokens.brand} />
                    <ButtonText
                      style={[
                        typeScale.caption,
                        { color: tokens.brand, fontWeight: '700' },
                      ]}
                      maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                    >
                      Sửa
                    </ButtonText>
                  </Button>
                ) : null}

                {onCancel ? (
                  <Button
                    size="sm"
                    variant="outline"
                    onPress={() => onCancel(order)}
                    style={{
                      minHeight: touchTarget.minHeight,
                      borderColor: marketColors.down,
                      backgroundColor: marketColors.downBg,
                      borderRadius: radius.md,
                      paddingHorizontal: spacing.md,
                    }}
                  >
                    <XCircle size={13} color={marketColors.down} />
                    <ButtonText
                      style={[
                        typeScale.caption,
                        { color: marketColors.down, fontWeight: '700' },
                      ]}
                      maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                    >
                      Hủy lệnh
                    </ButtonText>
                  </Button>
                ) : null}
              </HStack>
            ) : null}
          </HStack>
        </VStack>
      </Card>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.md + 2,
  },
  progressTrack: {
    height: 4,
    borderRadius: radius.full,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: radius.full,
  },
  rejectBox: {
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs + 2,
  },
});
