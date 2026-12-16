import { X } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import {
  Actionsheet,
  ActionsheetBackdrop,
  ActionsheetContent,
  ActionsheetDragIndicator,
  ActionsheetDragIndicatorWrapper,
  ActionsheetScrollView,
} from '../ui/actionsheet';
import { HStack } from '../ui/hstack';
import { Pressable } from '../ui/pressable';
import { Switch } from '../ui/switch';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { useMarketColors } from '../theme/marketColors';
import { radius, spacing, touchTarget, useSemanticTokens } from '../theme/tokens';
import { TEXT_FONT_MULTIPLIER, typeScale } from '../theme/typography';
import type { TechnicalIndicatorKey } from '../types/uiModels';

export interface IndicatorPickerSheetProps {
  isOpen: boolean;
  activeIndicators: TechnicalIndicatorKey[];
  onToggleIndicator: (indicator: TechnicalIndicatorKey) => void;
  onClose: () => void;
}

interface IndicatorOptionMeta {
  key: TechnicalIndicatorKey;
  label: string;
  description: string;
  dotColorDark: string;
  dotColorLight: string;
}

const OVERLAY_INDICATORS: IndicatorOptionMeta[] = [
  {
    key: 'MA',
    label: 'MA20',
    description: 'Trung bình động đơn giản 20 phiên trên khung giá',
    dotColorDark: '#FBBF24',
    dotColorLight: '#D97706',
  },
  {
    key: 'MA50',
    label: 'MA50',
    description: 'Trung bình động đơn giản 50 phiên trên khung giá',
    dotColorDark: '#F472B6',
    dotColorLight: '#DB2777',
  },
  {
    key: 'EMA',
    label: 'EMA12 / EMA26',
    description: 'Trung bình hàm mũ nhanh (12) và chậm (26)',
    dotColorDark: '#38BDF8',
    dotColorLight: '#0284C7',
  },
  {
    key: 'BOLL',
    label: 'BOLL (20, 2)',
    description: 'Dải Bollinger Upper / Middle / Lower',
    dotColorDark: '#2DD4BF',
    dotColorLight: '#0D9488',
  },
];

const SUBPANE_INDICATORS: IndicatorOptionMeta[] = [
  {
    key: 'RSI',
    label: 'RSI(14)',
    description: 'Chỉ số sức mạnh tương đối với ngưỡng quá mua/bán 70 / 30',
    dotColorDark: '#A78BFA',
    dotColorLight: '#7C3AED',
  },
  {
    key: 'MACD',
    label: 'MACD(12, 26, 9)',
    description: 'Đường MACD, đường Signal và cột Histogram',
    dotColorDark: '#3B82F6',
    dotColorLight: '#2563EB',
  },
];

/**
 * Gluestack Actionsheet picker for fx technical indicators
 * (MA20, MA50, EMA12, BOLL overlays + RSI(14), MACD(12,26,9) sub-panes).
 */
export function IndicatorPickerSheet({
  isOpen,
  activeIndicators,
  onToggleIndicator,
  onClose,
}: IndicatorPickerSheetProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();

  const renderGroup = (title: string, items: IndicatorOptionMeta[]) => (
    <VStack className="gap-1.5">
      <Text
        style={[
          typeScale.micro,
          {
            color: tokens.textMuted,
            fontWeight: '700',
            textTransform: 'uppercase',
            letterSpacing: 0.5,
          },
        ]}
        maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
      >
        {title}
      </Text>

      <View
        style={[
          styles.groupCard,
          {
            backgroundColor: tokens.bgElevated,
            borderColor: tokens.borderSubtle,
          },
        ]}
      >
        {items.map((item, idx) => {
          const active = activeIndicators.includes(item.key);
          const dotColor =
            tokens.mode === 'dark' ? item.dotColorDark : item.dotColorLight;
          return (
            <React.Fragment key={item.key}>
              <Pressable
                onPress={() => onToggleIndicator(item.key)}
                style={styles.row}
                accessibilityRole="switch"
                accessibilityState={{ checked: active }}
                accessibilityLabel={item.label}
              >
                <View style={[styles.dot, { backgroundColor: dotColor }]} />
                <VStack className="flex-1 gap-0.5">
                  <Text
                    style={[
                      typeScale.bodySmall,
                      { color: tokens.textPrimary, fontWeight: '700' },
                    ]}
                    numberOfLines={1}
                    maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                  >
                    {item.label}
                  </Text>
                  <Text
                    style={[typeScale.micro, { color: tokens.textMuted }]}
                    numberOfLines={2}
                    maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                  >
                    {item.description}
                  </Text>
                </VStack>
                <Switch
                  value={active}
                  onValueChange={() => onToggleIndicator(item.key)}
                  trackColor={{
                    false: tokens.borderStrong,
                    true: marketColors.up,
                  }}
                />
              </Pressable>
              {idx < items.length - 1 ? (
                <View
                  style={[
                    styles.divider,
                    { backgroundColor: tokens.borderSubtle },
                  ]}
                />
              ) : null}
            </React.Fragment>
          );
        })}
      </View>
    </VStack>
  );

  return (
    <Actionsheet isOpen={isOpen} onClose={onClose}>
      <ActionsheetBackdrop />
      <ActionsheetContent
        style={[
          styles.content,
          {
            backgroundColor: tokens.bgSurface,
            borderTopColor: tokens.borderSubtle,
          },
        ]}
      >
        <ActionsheetDragIndicatorWrapper>
          <ActionsheetDragIndicator
            style={{ backgroundColor: tokens.borderStrong }}
          />
        </ActionsheetDragIndicatorWrapper>

        <HStack className="w-full items-center justify-between pb-3 pt-1">
          <VStack className="gap-0.5 flex-1">
            <Text
              style={[
                typeScale.subtitle,
                { color: tokens.textPrimary, fontWeight: '800' },
              ]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              Chỉ báo kỹ thuật (fx)
            </Text>
            <Text
              style={[typeScale.micro, { color: tokens.textMuted }]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              {`Đang bật ${activeIndicators.length} chỉ báo`}
            </Text>
          </VStack>

          <Pressable
            onPress={onClose}
            style={[
              styles.closeBtn,
              {
                backgroundColor: tokens.bgElevated,
                borderColor: tokens.borderSubtle,
              },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Đóng bảng chỉ báo"
          >
            <X size={17} color={tokens.textPrimary} />
          </Pressable>
        </HStack>

        <ActionsheetScrollView
          style={styles.scroll}
          showsVerticalScrollIndicator={false}
        >
          <VStack className="w-full gap-4 pb-6">
            {renderGroup('Phủ trên khung giá chính', OVERLAY_INDICATORS)}
            {renderGroup('Khung phụ bên dưới biểu đồ', SUBPANE_INDICATORS)}
          </VStack>
        </ActionsheetScrollView>
      </ActionsheetContent>
    </Actionsheet>
  );
}

const styles = StyleSheet.create({
  content: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: spacing.lg,
    maxHeight: '82%',
  },
  scroll: {
    width: '100%',
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  groupCard: {
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: touchTarget.minHeight + 10,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 999,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: spacing.md + 10 + spacing.md,
  },
});
