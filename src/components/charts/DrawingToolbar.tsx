import {
  Minus,
  MousePointer2,
  Percent,
  Trash2,
  TrendingUp,
  Undo2,
} from 'lucide-react-native';
import React from 'react';
import { ScrollView, StyleSheet } from 'react-native';

import { HStack } from '../ui/hstack';
import { Pressable } from '../ui/pressable';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { useMarketColors } from '../theme/marketColors';
import { radius, spacing, touchTarget, useSemanticTokens } from '../theme/tokens';
import { TEXT_FONT_MULTIPLIER, typeScale } from '../theme/typography';
import type { ChartDrawingTool } from './chartTypes';
import { formatDrawingPrompt } from './drawingPrimitives';

export interface DrawingToolbarProps {
  activeTool: ChartDrawingTool;
  draftStep?: 0 | 1;
  drawingsCount?: number;
  onSelectTool: (tool: ChartDrawingTool) => void;
  onUndo: () => void;
  onClear: () => void;
}

/**
 * Minimalist interactive chart drawing toolbar (44x44pt touch targets)
 * built with Gluestack UI primitives and theme tokens.
 */
export function DrawingToolbar({
  activeTool,
  draftStep = 0,
  drawingsCount = 0,
  onSelectTool,
  onUndo,
  onClear,
}: DrawingToolbarProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();

  const tools: Array<{
    id: ChartDrawingTool;
    label: string;
    icon: (color: string) => React.ReactNode;
  }> = [
    {
      id: 'NONE',
      label: 'Con trỏ',
      icon: (color) => <MousePointer2 size={16} color={color} />,
    },
    {
      id: 'HORIZONTAL_LINE',
      label: 'Đường ngang',
      icon: (color) => <Minus size={16} color={color} />,
    },
    {
      id: 'TRENDLINE',
      label: 'Xu hướng',
      icon: (color) => <TrendingUp size={16} color={color} />,
    },
    {
      id: 'PRICE_RANGE',
      label: 'Đo %',
      icon: (color) => <Percent size={15} color={color} />,
    },
  ];

  const promptText = formatDrawingPrompt(activeTool, draftStep);
  const hasDrawings = drawingsCount > 0;

  return (
    <VStack className="gap-1.5">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollRow}
      >
        <HStack className="items-center gap-1.5">
          {tools.map((item) => {
            const active = activeTool === item.id;
            const fg = active ? '#FFFFFF' : tokens.textSecondary;
            return (
              <Pressable
                key={item.id}
                onPress={() => onSelectTool(item.id)}
                style={[
                  styles.toolBtn,
                  {
                    backgroundColor: active ? tokens.brand : tokens.bgElevated,
                    borderColor: active ? tokens.brand : tokens.borderSubtle,
                  },
                ]}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                accessibilityLabel={item.label}
              >
                {item.icon(fg)}
                <Text
                  style={[
                    typeScale.micro,
                    { color: fg, fontWeight: active ? '800' : '600' },
                  ]}
                  maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}

          <Pressable
            disabled={!hasDrawings}
            onPress={onUndo}
            style={[
              styles.iconOnlyBtn,
              {
                backgroundColor: tokens.bgElevated,
                borderColor: tokens.borderSubtle,
                opacity: hasDrawings ? 1 : 0.42,
              },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Hoàn tác nét vẽ"
          >
            <Undo2 size={16} color={tokens.textPrimary} />
          </Pressable>

          <Pressable
            disabled={!hasDrawings}
            onPress={onClear}
            style={[
              styles.iconOnlyBtn,
              {
                backgroundColor: hasDrawings
                  ? marketColors.downBg
                  : tokens.bgElevated,
                borderColor: hasDrawings
                  ? marketColors.down
                  : tokens.borderSubtle,
                opacity: hasDrawings ? 1 : 0.42,
              },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Xóa hết nét vẽ"
          >
            <Trash2
              size={16}
              color={hasDrawings ? marketColors.down : tokens.textMuted}
            />
          </Pressable>
        </HStack>
      </ScrollView>

      {promptText ? (
        <HStack
          style={[
            styles.promptBanner,
            {
              backgroundColor: tokens.brandSoft,
              borderColor: tokens.borderSubtle,
            },
          ]}
        >
          <Text
            style={[
              typeScale.micro,
              { color: tokens.brand, fontWeight: '700' },
            ]}
            numberOfLines={1}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            {promptText}
          </Text>
        </HStack>
      ) : null}
    </VStack>
  );
}

const styles = StyleSheet.create({
  scrollRow: {
    paddingVertical: 2,
  },
  toolBtn: {
    minWidth: touchTarget.minWidth,
    minHeight: touchTarget.minHeight,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  iconOnlyBtn: {
    minWidth: touchTarget.minWidth,
    minHeight: touchTarget.minHeight,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    borderWidth: 1,
  },
  promptBanner: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
