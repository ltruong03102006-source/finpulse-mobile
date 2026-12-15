import { FileDown } from 'lucide-react-native';
import React, { useState } from 'react';
import { StyleSheet } from 'react-native';

import {
  Actionsheet,
  ActionsheetBackdrop,
  ActionsheetContent,
  ActionsheetDragIndicator,
  ActionsheetDragIndicatorWrapper,
} from '../ui/actionsheet';
import { Button, ButtonText } from '../ui/button';
import { Heading } from '../ui/heading';
import { HStack } from '../ui/hstack';
import { Pressable } from '../ui/pressable';
import { Text } from '../ui/text';
import {
  Toast,
  ToastDescription,
  ToastTitle,
  useToast,
} from '../ui/toast';
import { VStack } from '../ui/vstack';
import { radius, spacing, touchTarget, useSemanticTokens } from '../theme/tokens';
import { TEXT_FONT_MULTIPLIER, typeScale } from '../theme/typography';
import type { StatementExportRequest } from '../types/uiModels';

export interface StatementExportSheetProps {
  visible: boolean;
  onClose: () => void;
  onExport: (request: StatementExportRequest) => void;
}

const STATEMENT_TYPES: Array<{
  id: StatementExportRequest['statementType'];
  label: string;
}> = [
  { id: 'CASH', label: 'Sao kê tiền' },
  { id: 'SECURITIES', label: 'Sao kê chứng khoán' },
  { id: 'TAX_FEE', label: 'Thuế & Phí' },
];

const DATE_RANGES: Array<StatementExportRequest['dateRange']> = [
  '7D',
  '30D',
  '90D',
  'YTD',
];

const EXPORT_FORMATS: Array<StatementExportRequest['format']> = [
  'PDF',
  'CSV',
  'EMAIL',
];

/**
 * Statement export Actionsheet with type/range/format selectors and Gluestack Toast feedback.
 */
export function StatementExportSheet({
  visible,
  onClose,
  onExport,
}: StatementExportSheetProps) {
  const tokens = useSemanticTokens();
  const toast = useToast();

  const [statementType, setStatementType] =
    useState<StatementExportRequest['statementType']>('CASH');
  const [dateRange, setDateRange] =
    useState<StatementExportRequest['dateRange']>('30D');
  const [format, setFormat] =
    useState<StatementExportRequest['format']>('PDF');

  const handleSubmit = () => {
    const req: StatementExportRequest = { statementType, dateRange, format };
    onExport(req);
    onClose();
    toast.show({
      placement: 'top',
      render: ({ id }) => (
        <Toast
          nativeID={`toast-${id}`}
          action="success"
          variant="solid"
          style={{
            backgroundColor: tokens.bgSurface,
            borderColor: tokens.brand,
            borderWidth: 1,
          }}
        >
          <ToastTitle style={{ color: tokens.textPrimary, fontWeight: '700' }}>
            Đã tạo yêu cầu xuất sao kê
          </ToastTitle>
          <ToastDescription style={{ color: tokens.textSecondary }}>
            {`Định dạng ${format} · Kỳ ${dateRange} đang được xử lý.`}
          </ToastDescription>
        </Toast>
      ),
    });
  };

  return (
    <Actionsheet isOpen={visible} onClose={onClose}>
      <ActionsheetBackdrop />
      <ActionsheetContent
        style={{
          backgroundColor: tokens.bgSurface,
          borderTopColor: tokens.borderSubtle,
          borderTopWidth: 1,
          paddingBottom: spacing.xxl,
        }}
      >
        <ActionsheetDragIndicatorWrapper>
          <ActionsheetDragIndicator />
        </ActionsheetDragIndicatorWrapper>

        <VStack className="w-full gap-4 px-2 pt-2">
          <HStack className="items-center gap-2">
            <FileDown size={20} color={tokens.brand} />
            <Heading
              style={[
                typeScale.title,
                { color: tokens.textPrimary, fontWeight: '800' },
              ]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              Xuất sao kê giao dịch
            </Heading>
          </HStack>

          <VStack className="gap-2">
            <Text
              style={[
                typeScale.caption,
                { color: tokens.textMuted, fontWeight: '700' },
              ]}
            >
              LOẠI SAO KÊ
            </Text>
            <HStack className="gap-2 flex-wrap">
              {STATEMENT_TYPES.map((item) => {
                const active = statementType === item.id;
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => setStatementType(item.id)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active
                          ? tokens.brandSoft
                          : tokens.bgElevated,
                        borderColor: active
                          ? tokens.brand
                          : tokens.borderSubtle,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        typeScale.caption,
                        {
                          color: active ? tokens.brand : tokens.textSecondary,
                          fontWeight: '700',
                        },
                      ]}
                      maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </HStack>
          </VStack>

          <VStack className="gap-2">
            <Text
              style={[
                typeScale.caption,
                { color: tokens.textMuted, fontWeight: '700' },
              ]}
            >
              KHOẢNG THỜI GIAN
            </Text>
            <HStack className="gap-2">
              {DATE_RANGES.map((range) => {
                const active = dateRange === range;
                return (
                  <Pressable
                    key={range}
                    onPress={() => setDateRange(range)}
                    style={[
                      styles.chipFlex,
                      {
                        backgroundColor: active
                          ? tokens.brandSoft
                          : tokens.bgElevated,
                        borderColor: active
                          ? tokens.brand
                          : tokens.borderSubtle,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        typeScale.caption,
                        {
                          color: active ? tokens.brand : tokens.textSecondary,
                          fontWeight: '700',
                        },
                      ]}
                    >
                      {range}
                    </Text>
                  </Pressable>
                );
              })}
            </HStack>
          </VStack>

          <VStack className="gap-2">
            <Text
              style={[
                typeScale.caption,
                { color: tokens.textMuted, fontWeight: '700' },
              ]}
            >
              ĐỊNH DẠNG XUẤT
            </Text>
            <HStack className="gap-2">
              {EXPORT_FORMATS.map((fmt) => {
                const active = format === fmt;
                return (
                  <Pressable
                    key={fmt}
                    onPress={() => setFormat(fmt)}
                    style={[
                      styles.chipFlex,
                      {
                        backgroundColor: active
                          ? tokens.brandSoft
                          : tokens.bgElevated,
                        borderColor: active
                          ? tokens.brand
                          : tokens.borderSubtle,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        typeScale.caption,
                        {
                          color: active ? tokens.brand : tokens.textSecondary,
                          fontWeight: '700',
                        },
                      ]}
                    >
                      {fmt}
                    </Text>
                  </Pressable>
                );
              })}
            </HStack>
          </VStack>

          <Button
            onPress={handleSubmit}
            style={{
              minHeight: touchTarget.minHeight,
              backgroundColor: tokens.brand,
              borderRadius: radius.md,
            }}
          >
            <ButtonText
              style={[typeScale.bodySmall, { color: '#FFFFFF', fontWeight: '700' }]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              Xuất sao kê ngay
            </ButtonText>
          </Button>
        </VStack>
      </ActionsheetContent>
    </Actionsheet>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: touchTarget.minHeight,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipFlex: {
    flex: 1,
    minHeight: touchTarget.minHeight,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
