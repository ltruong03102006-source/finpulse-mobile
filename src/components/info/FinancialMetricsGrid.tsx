import { ChevronDown } from 'lucide-react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import {
  Accordion,
  AccordionContent,
  AccordionContentText,
  AccordionHeader,
  AccordionItem,
  AccordionTitleText,
  AccordionTrigger,
} from '../ui/accordion';
import { Box } from '../ui/box';
import { Card } from '../ui/card';
import { HStack } from '../ui/hstack';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { MetricTile } from '../atoms/MetricTile';
import { StateEmptyError } from '../shell/StateEmptyError';
import { useMarketColors } from '../theme/marketColors';
import { radius, spacing, useSemanticTokens } from '../theme/tokens';
import { TEXT_FONT_MULTIPLIER, typeScale } from '../theme/typography';
import type { FinancialMetricItem } from '../types/uiModels';
import { formatDateVi } from '../utils/format';

export interface FinancialMetricsGridProps {
  metrics: FinancialMetricItem[];
  title?: string;
  asOf?: string | null;
  dataStatus?: 'available' | 'no_data';
  detailNotes?: Array<{ id: string; title: string; content: string }>;
  isLoading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  onPressMetric?: (metric: FinancialMetricItem) => void;
}

/**
 * 2-column fundamental ratios grid with Gluestack Accordion details and state coverage.
 */
export function FinancialMetricsGrid({
  metrics,
  title = 'CHỈ SỐ TÀI CHÍNH',
  asOf,
  dataStatus = 'available',
  detailNotes = [],
  isLoading = false,
  error = null,
  onRetry,
  onPressMetric,
}: FinancialMetricsGridProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();

  if (isLoading) {
    return <StateEmptyError mode="loading" skeletonVariant="card" skeletonCount={1} />;
  }

  if (error) {
    return (
      <StateEmptyError
        mode="error"
        title="Không thể tải chỉ số tài chính"
        description={error}
        onAction={onRetry}
      />
    );
  }

  if (metrics.length === 0) {
    return (
      <StateEmptyError
        mode="empty"
        title="Chưa có dữ liệu tỷ số tài chính"
        description="Hệ thống hiện chưa có dữ liệu đầu vào để tính các chỉ số định giá và hiệu quả sinh lời."
      />
    );
  }

  const resolveColor = (tone?: FinancialMetricItem['highlightTone']) => {
    switch (tone) {
      case 'up':
        return marketColors.up;
      case 'down':
        return marketColors.down;
      case 'brand':
        return tokens.brand;
      default:
        return tokens.textPrimary;
    }
  };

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
        <HStack className="items-center justify-between gap-2">
          <Text
            style={[
              typeScale.caption,
              {
                color: tokens.textSecondary,
                fontWeight: '700',
                letterSpacing: 0.4,
              },
            ]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            {title}
          </Text>
          {asOf ? (
            <Text
              style={[typeScale.micro, { color: tokens.textMuted }]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              {`Cập nhật: ${formatDateVi(asOf)}`}
            </Text>
          ) : null}
        </HStack>

        {dataStatus === 'no_data' ? (
          <Box
            style={[
              styles.noticeBox,
              {
                backgroundColor: tokens.bgElevated,
                borderColor: tokens.borderSubtle,
              },
            ]}
          >
            <Text
              style={[typeScale.caption, { color: tokens.textSecondary }]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              Thiếu dữ liệu đầu vào — chạm vào từng thẻ để xem lý do chi tiết.
            </Text>
          </Box>
        ) : null}

        <Box style={styles.grid}>
          {metrics.map((metric) => {
            const isNull =
              metric.value === null ||
              metric.value === undefined ||
              metric.value === '';
            const formatted = isNull
              ? '--'
              : `${metric.value}${metric.unit ?? ''}`;

            return (
              <Box key={metric.code} style={styles.gridCell}>
                <MetricTile
                  label={metric.label}
                  value={formatted}
                  tooltip={metric.description}
                  valueColor={
                    isNull
                      ? tokens.textMuted
                      : resolveColor(metric.highlightTone)
                  }
                  subValue={metric.reason ? 'Thiếu dữ liệu' : undefined}
                  onPress={
                    onPressMetric ? () => onPressMetric(metric) : undefined
                  }
                />
              </Box>
            );
          })}
        </Box>

        {detailNotes.length > 0 ? (
          <Accordion type="multiple" className="w-full">
            {detailNotes.map((note) => (
              <AccordionItem
                key={note.id}
                value={note.id}
                style={{
                  backgroundColor: tokens.bgElevated,
                  borderRadius: radius.md,
                  marginTop: spacing.xs,
                }}
              >
                <AccordionHeader>
                  <AccordionTrigger style={{ minHeight: 44 }}>
                    <AccordionTitleText
                      style={[
                        typeScale.caption,
                        { color: tokens.textPrimary, fontWeight: '700' },
                      ]}
                    >
                      {note.title}
                    </AccordionTitleText>
                    <ChevronDown size={16} color={tokens.textSecondary} />
                  </AccordionTrigger>
                </AccordionHeader>
                <AccordionContent>
                  <AccordionContentText
                    style={[typeScale.caption, { color: tokens.textSecondary }]}
                  >
                    {note.content}
                  </AccordionContentText>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        ) : null}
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
  noticeBox: {
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.sm + 2,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  gridCell: {
    width: '48.5%',
  },
});
