import { AlertTriangle, Inbox, RotateCcw } from 'lucide-react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import { Box } from '../ui/box';
import { Button, ButtonText } from '../ui/button';
import { Card } from '../ui/card';
import { HStack } from '../ui/hstack';
import { Skeleton } from '../ui/skeleton';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { useMarketColors } from '../theme/marketColors';
import { radius, spacing, touchTarget, useSemanticTokens } from '../theme/tokens';
import { TEXT_FONT_MULTIPLIER, typeScale } from '../theme/typography';

export interface StateEmptyErrorProps {
  mode: 'loading' | 'empty' | 'error';
  skeletonVariant?: 'row' | 'card' | 'chart' | 'orderbook';
  skeletonCount?: number;
  title?: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: React.ReactNode;
}

export function MarketRowSkeleton() {
  const tokens = useSemanticTokens();

  return (
    <Box
      style={[
        styles.rowSkeleton,
        {
          backgroundColor: tokens.bgSurface,
          borderBottomColor: tokens.borderSubtle,
        },
      ]}
    >
      <Skeleton style={{ width: 40, height: 40, borderRadius: radius.md }} />
      <VStack className="flex-1 gap-1.5">
        <Skeleton style={{ width: '45%', height: 14, borderRadius: radius.sm }} />
        <Skeleton style={{ width: '75%', height: 12, borderRadius: radius.sm }} />
      </VStack>
      <VStack className="items-end gap-1.5">
        <Skeleton style={{ width: 68, height: 15, borderRadius: radius.sm }} />
        <Skeleton style={{ width: 88, height: 18, borderRadius: radius.sm }} />
      </VStack>
    </Box>
  );
}

export function CardSkeleton({ height = 110 }: { height?: number }) {
  const tokens = useSemanticTokens();

  return (
    <Card
      style={[
        styles.cardSkeleton,
        {
          minHeight: height,
          backgroundColor: tokens.bgSurface,
          borderColor: tokens.borderSubtle,
        },
      ]}
    >
      <Skeleton style={{ width: '38%', height: 13, borderRadius: radius.sm }} />
      <Skeleton style={{ width: '85%', height: 18, borderRadius: radius.sm }} />
      <Skeleton style={{ width: '62%', height: 13, borderRadius: radius.sm }} />
    </Card>
  );
}

export function ChartSkeleton() {
  const tokens = useSemanticTokens();

  return (
    <Card
      style={[
        styles.chartSkeleton,
        {
          backgroundColor: tokens.bgSurface,
          borderColor: tokens.borderSubtle,
        },
      ]}
    >
      <HStack className="items-center justify-between">
        <Skeleton style={{ width: 90, height: 14, borderRadius: radius.sm }} />
        <Skeleton style={{ width: 120, height: 24, borderRadius: radius.full }} />
      </HStack>
      <Skeleton style={{ width: '100%', height: 160, borderRadius: radius.md }} />
    </Card>
  );
}

export function OrderBookSkeleton({ rows = 3 }: { rows?: number }) {
  const tokens = useSemanticTokens();

  return (
    <Card
      style={[
        styles.chartSkeleton,
        {
          backgroundColor: tokens.bgSurface,
          borderColor: tokens.borderSubtle,
        },
      ]}
    >
      <HStack className="items-center justify-between">
        <Skeleton style={{ width: 96, height: 14, borderRadius: radius.sm }} />
        <Skeleton style={{ width: 96, height: 14, borderRadius: radius.sm }} />
      </HStack>
      {Array.from({ length: rows }).map((_, idx) => (
        <HStack key={idx} className="items-center gap-2">
          <Skeleton style={{ flex: 1, height: 22, borderRadius: radius.sm }} />
          <Skeleton style={{ flex: 1, height: 22, borderRadius: radius.sm }} />
        </HStack>
      ))}
    </Card>
  );
}

/**
 * Unified state presenter covering `loading` (Skeleton), `empty`, and `error` with Retry CTA.
 */
export function StateEmptyError({
  mode,
  skeletonVariant = 'card',
  skeletonCount = 3,
  title,
  description,
  actionLabel,
  onAction,
  icon,
}: StateEmptyErrorProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();

  if (mode === 'loading') {
    return (
      <VStack className="gap-2.5">
        {Array.from({ length: skeletonCount }).map((_, idx) => {
          if (skeletonVariant === 'row') {
            return <MarketRowSkeleton key={idx} />;
          }
          if (skeletonVariant === 'chart') {
            return <ChartSkeleton key={idx} />;
          }
          if (skeletonVariant === 'orderbook') {
            return <OrderBookSkeleton key={idx} />;
          }
          return <CardSkeleton key={idx} />;
        })}
      </VStack>
    );
  }

  if (mode === 'error') {
    return (
      <Box
        style={[
          styles.errorCard,
          {
            backgroundColor: marketColors.downBg,
            borderColor: marketColors.down,
          },
        ]}
      >
        <VStack className="gap-3">
          <HStack className="items-start gap-2.5">
            <AlertTriangle size={18} color={marketColors.down} />
            <VStack className="flex-1 gap-1">
              <Text
                style={[
                  typeScale.bodySmall,
                  { color: marketColors.down, fontWeight: '700' },
                ]}
                maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
              >
                {title ?? 'Không thể tải dữ liệu'}
              </Text>
              <Text
                style={[typeScale.caption, { color: tokens.textPrimary }]}
                maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
              >
                {description ?? 'Đã xảy ra sự cố kết nối. Vui lòng thử lại.'}
              </Text>
            </VStack>
          </HStack>

          {onAction ? (
            <Button
              size="sm"
              variant="outline"
              onPress={onAction}
              style={{
                alignSelf: 'flex-start',
                minHeight: touchTarget.minHeight,
                backgroundColor: tokens.bgSurface,
                borderColor: marketColors.down,
                borderRadius: radius.full,
              }}
            >
              <RotateCcw size={14} color={marketColors.down} />
              <ButtonText
                style={[
                  typeScale.caption,
                  { color: marketColors.down, fontWeight: '700' },
                ]}
                maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
              >
                {actionLabel ?? 'Thử lại'}
              </ButtonText>
            </Button>
          ) : null}
        </VStack>
      </Box>
    );
  }

  return (
    <Card
      style={[
        styles.emptyCard,
        {
          backgroundColor: tokens.bgSurface,
          borderColor: tokens.borderSubtle,
        },
      ]}
    >
      <Box
        style={[
          styles.iconCircle,
          { backgroundColor: tokens.bgElevated },
        ]}
      >
        {icon ?? <Inbox size={22} color={tokens.textMuted} />}
      </Box>

      <Text
        style={[
          typeScale.subtitle,
          { color: tokens.textPrimary, fontWeight: '700', textAlign: 'center' },
        ]}
        maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
      >
        {title ?? 'Chưa có dữ liệu'}
      </Text>

      {description ? (
        <Text
          style={[
            typeScale.bodySmall,
            { color: tokens.textSecondary, textAlign: 'center' },
          ]}
          maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
        >
          {description}
        </Text>
      ) : null}

      {actionLabel && onAction ? (
        <Button
          size="default"
          variant="outline"
          onPress={onAction}
          style={{
            minHeight: touchTarget.minHeight,
            backgroundColor: tokens.brandSoft,
            borderColor: tokens.brand,
            borderRadius: radius.full,
            marginTop: spacing.xs,
          }}
        >
          <ButtonText
            style={[
              typeScale.bodySmall,
              { color: tokens.brand, fontWeight: '700' },
            ]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            {actionLabel}
          </ButtonText>
        </Button>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  rowSkeleton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  cardSkeleton: {
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.md + 2,
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  chartSkeleton: {
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.md + 2,
    gap: spacing.md,
  },
  errorCard: {
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.md,
  },
  emptyCard: {
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.sm,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
});
