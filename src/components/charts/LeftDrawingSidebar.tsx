import {
  Crosshair,
  Eye,
  EyeOff,
  Lock,
  Magnet,
  Minus,
  Ruler,
  Square,
  Trash2,
  TrendingUp,
  Unlock,
} from 'lucide-react-native';
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Pressable } from '../ui/pressable';
import { useMarketColors } from '../theme/marketColors';
import { radius, touchTarget, useSemanticTokens } from '../theme/tokens';
import type { ChartDrawingTool } from './chartTypes';

export interface LeftDrawingSidebarProps {
  activeTool: ChartDrawingTool;
  magnetEnabled: boolean;
  locked: boolean;
  hidden: boolean;
  drawingsCount?: number;
  onSelectTool: (tool: ChartDrawingTool) => void;
  onToggleMagnet: () => void;
  onToggleLock: () => void;
  onToggleHide: () => void;
  onClearAll: () => void;
}

/**
 * Vertical ~44px TradingView-style left drawing sidebar with 44x44pt touch targets.
 */
export function LeftDrawingSidebar({
  activeTool,
  magnetEnabled,
  locked,
  hidden,
  drawingsCount = 0,
  onSelectTool,
  onToggleMagnet,
  onToggleLock,
  onToggleHide,
  onClearAll,
}: LeftDrawingSidebarProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();

  const renderToolButton = ({
    key,
    active = false,
    tone = 'brand',
    disabled = false,
    label,
    onPress,
    renderIcon,
  }: {
    key: string;
    active?: boolean;
    tone?: 'brand' | 'warning' | 'danger';
    disabled?: boolean;
    label: string;
    onPress: () => void;
    renderIcon: (color: string) => React.ReactNode;
  }) => {
    const activeBg =
      tone === 'warning'
        ? tokens.warningSoft
        : tone === 'danger'
          ? marketColors.downBg
          : tokens.brandSoft;
    const activeFg =
      tone === 'warning'
        ? tokens.warning
        : tone === 'danger'
          ? marketColors.down
          : tokens.brand;

    const iconColor = active
      ? activeFg
      : disabled
        ? tokens.textMuted
        : tokens.textSecondary;

    return (
      <Pressable
        key={key}
        disabled={disabled}
        onPress={onPress}
        style={({ pressed }) => [
          styles.btn,
          {
            backgroundColor: active
              ? activeBg
              : pressed
                ? tokens.bgElevated
                : 'transparent',
            opacity: disabled ? 0.38 : 1,
          },
        ]}
        accessibilityRole="button"
        accessibilityState={{ selected: active, disabled }}
        accessibilityLabel={label}
      >
        {renderIcon(iconColor)}
      </Pressable>
    );
  };

  return (
    <View
      style={[
        styles.sidebar,
        {
          backgroundColor: tokens.bgSurface,
          borderRightColor: tokens.borderSubtle,
        },
      ]}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {renderToolButton({
          key: 'CROSSHAIR',
          active: activeTool === 'NONE',
          label: 'Tâm ngắm Crosshair',
          onPress: () => onSelectTool('NONE'),
          renderIcon: (color) => <Crosshair size={18} color={color} />,
        })}

        {renderToolButton({
          key: 'TRENDLINE',
          active: activeTool === 'TRENDLINE',
          label: 'Vẽ đường xu hướng',
          onPress: () =>
            onSelectTool(activeTool === 'TRENDLINE' ? 'NONE' : 'TRENDLINE'),
          renderIcon: (color) => <TrendingUp size={18} color={color} />,
        })}

        {renderToolButton({
          key: 'HORIZONTAL_LINE',
          active: activeTool === 'HORIZONTAL_LINE',
          label: 'Vẽ đường ngang hỗ trợ kháng cự',
          onPress: () =>
            onSelectTool(
              activeTool === 'HORIZONTAL_LINE' ? 'NONE' : 'HORIZONTAL_LINE'
            ),
          renderIcon: (color) => <Minus size={18} color={color} />,
        })}

        {renderToolButton({
          key: 'RECTANGLE',
          active: activeTool === 'RECTANGLE',
          label: 'Vẽ vùng chữ nhật',
          onPress: () =>
            onSelectTool(activeTool === 'RECTANGLE' ? 'NONE' : 'RECTANGLE'),
          renderIcon: (color) => <Square size={17} color={color} />,
        })}

        {renderToolButton({
          key: 'PRICE_RANGE',
          active: activeTool === 'PRICE_RANGE',
          label: 'Thước đo giá và phần trăm',
          onPress: () =>
            onSelectTool(activeTool === 'PRICE_RANGE' ? 'NONE' : 'PRICE_RANGE'),
          renderIcon: (color) => <Ruler size={18} color={color} />,
        })}

        <View
          style={[styles.divider, { backgroundColor: tokens.borderSubtle }]}
        />

        {renderToolButton({
          key: 'MAGNET',
          active: magnetEnabled,
          label: 'Nam châm hít giá OHLC',
          onPress: onToggleMagnet,
          renderIcon: (color) => <Magnet size={18} color={color} />,
        })}

        {renderToolButton({
          key: 'LOCK',
          active: locked,
          tone: 'warning',
          label: locked ? 'Mở khóa nét vẽ' : 'Khóa nét vẽ',
          onPress: onToggleLock,
          renderIcon: (color) =>
            locked ? (
              <Lock size={17} color={color} />
            ) : (
              <Unlock size={17} color={color} />
            ),
        })}

        {renderToolButton({
          key: 'HIDE',
          active: hidden,
          tone: 'warning',
          label: hidden ? 'Hiện nét vẽ' : 'Ẩn nét vẽ',
          onPress: onToggleHide,
          renderIcon: (color) =>
            hidden ? (
              <EyeOff size={18} color={color} />
            ) : (
              <Eye size={18} color={color} />
            ),
        })}

        {renderToolButton({
          key: 'CLEAR',
          tone: 'danger',
          disabled: drawingsCount === 0 || locked,
          label: 'Xóa tất cả nét vẽ',
          onPress: onClearAll,
          renderIcon: (color) => (
            <Trash2
              size={17}
              color={
                drawingsCount > 0 && !locked ? marketColors.down : color
              }
            />
          ),
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  sidebar: {
    width: touchTarget.minWidth,
    borderRightWidth: StyleSheet.hairlineWidth,
  },
  scrollContent: {
    alignItems: 'center',
    paddingVertical: 4,
    gap: 2,
  },
  btn: {
    width: touchTarget.minWidth,
    height: touchTarget.minHeight,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  divider: {
    width: 24,
    height: StyleSheet.hairlineWidth,
    marginVertical: 4,
  },
});
