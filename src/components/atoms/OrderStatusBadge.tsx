import React from 'react';

import { Badge, BadgeText } from '../ui/badge';
import { useMarketColors } from '../theme/marketColors';
import { useSemanticTokens } from '../theme/tokens';
import { TEXT_FONT_MULTIPLIER, typeScale } from '../theme/typography';
import type { OrderStatus } from '../types/uiModels';

export interface OrderStatusBadgeProps {
  status: OrderStatus;
  size?: 'sm' | 'md';
}

const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING: 'Chờ khớp',
  PARTIAL: 'Khớp 1 phần',
  FILLED: 'Đã khớp',
  CANCELLED: 'Đã hủy',
  REJECTED: 'Từ chối',
};

/**
 * Order lifecycle status badge with consistent trading color semantics.
 */
export function OrderStatusBadge({
  status,
  size = 'sm',
}: OrderStatusBadgeProps) {
  const marketColors = useMarketColors();
  const tokens = useSemanticTokens();

  const colors = (() => {
    switch (status) {
      case 'FILLED':
        return { fg: marketColors.up, bg: marketColors.upBg };
      case 'PARTIAL':
        return { fg: tokens.brand, bg: tokens.brandSoft };
      case 'PENDING':
        return { fg: marketColors.ref, bg: marketColors.refBg };
      case 'REJECTED':
        return { fg: marketColors.down, bg: marketColors.downBg };
      case 'CANCELLED':
      default:
        return { fg: marketColors.neutral, bg: marketColors.neutralBg };
    }
  })();

  return (
    <Badge
      style={{
        backgroundColor: colors.bg,
        borderRadius: 9999,
        paddingHorizontal: size === 'sm' ? 8 : 10,
        paddingVertical: size === 'sm' ? 2 : 4,
      }}
    >
      <BadgeText
        style={[
          typeScale.micro,
          { color: colors.fg, fontWeight: '700', textTransform: 'none' },
        ]}
        numberOfLines={1}
        maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
      >
        {ORDER_STATUS_LABELS[status]}
      </BadgeText>
    </Badge>
  );
}
