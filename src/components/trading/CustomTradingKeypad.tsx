import { ChevronDown, Delete } from 'lucide-react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import { Box } from '../ui/box';
import { HStack } from '../ui/hstack';
import { Pressable } from '../ui/pressable';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { radius, spacing, touchTarget, useSemanticTokens } from '../theme/tokens';
import {
  NUMERIC_FONT_MULTIPLIER,
  TEXT_FONT_MULTIPLIER,
  tabularNumsStyle,
  typeScale,
} from '../theme/typography';

export interface CustomTradingKeypadProps {
  onKeyPress: (key: string) => void;
  onAddLot: (lotDelta: number) => void;
  onMaxPress: () => void;
  onBackspace: () => void;
  onClear?: () => void;
  onHide?: () => void;
  visible?: boolean;
}

const DIGIT_ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['00', '0', 'BACK'],
] as const;

/**
 * In-app numeric trading keypad designed not to cover the order book,
 * complete with VN lot shortcut keys (+100, +500, +1000, Max, 00).
 */
export function CustomTradingKeypad({
  onKeyPress,
  onAddLot,
  onMaxPress,
  onBackspace,
  onClear,
  onHide,
  visible = true,
}: CustomTradingKeypadProps) {
  const tokens = useSemanticTokens();

  if (!visible) return null;

  return (
    <Box
      style={[
        styles.container,
        {
          backgroundColor: tokens.bgSurface,
          borderTopColor: tokens.borderSubtle,
        },
      ]}
    >
      <VStack className="gap-2">
        {/* Top Shortcut Strip */}
        <HStack className="gap-1.5 items-center">
          {[100, 500, 1000].map((lot) => (
            <Pressable
              key={lot}
              onPress={() => onAddLot(lot)}
              style={[
                styles.shortcutKey,
                {
                  backgroundColor: tokens.bgElevated,
                  borderColor: tokens.borderSubtle,
                },
              ]}
            >
              <Text
                style={[
                  typeScale.caption,
                  tabularNumsStyle,
                  { color: tokens.brand, fontWeight: '800' },
                ]}
                maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
              >
                {`+${lot}`}
              </Text>
            </Pressable>
          ))}

          <Pressable
            onPress={onMaxPress}
            style={[
              styles.shortcutKey,
              {
                backgroundColor: tokens.brandSoft,
                borderColor: tokens.brand,
              },
            ]}
          >
            <Text
              style={[typeScale.caption, { color: tokens.brand, fontWeight: '800' }]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              Max
            </Text>
          </Pressable>

          {onHide ? (
            <Pressable
              onPress={onHide}
              style={[
                styles.hideKey,
                {
                  backgroundColor: tokens.bgElevated,
                  borderColor: tokens.borderSubtle,
                },
              ]}
              accessibilityLabel="Ẩn bàn phím"
            >
              <ChevronDown size={18} color={tokens.textSecondary} />
            </Pressable>
          ) : null}
        </HStack>

        {/* Numeric Grid */}
        <VStack className="gap-1.5">
          {DIGIT_ROWS.map((row, rIdx) => (
            <HStack key={rIdx} className="gap-1.5">
              {row.map((key) => {
                const isBack = key === 'BACK';
                return (
                  <Pressable
                    key={key}
                    onPress={() => (isBack ? onBackspace() : onKeyPress(key))}
                    onLongPress={isBack ? onClear : undefined}
                    style={({ pressed }) => [
                      styles.digitKey,
                      {
                        backgroundColor: pressed
                          ? tokens.brandSoft
                          : tokens.bgElevated,
                        borderColor: tokens.borderSubtle,
                      },
                    ]}
                  >
                    {isBack ? (
                      <Delete size={18} color={tokens.textPrimary} />
                    ) : (
                      <Text
                        style={[
                          typeScale.subtitle,
                          tabularNumsStyle,
                          { color: tokens.textPrimary, fontWeight: '700' },
                        ]}
                        maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
                      >
                        {key}
                      </Text>
                    )}
                  </Pressable>
                );
              })}
            </HStack>
          ))}
        </VStack>
      </VStack>
    </Box>
  );
}

const styles = StyleSheet.create({
  container: {
    borderTopWidth: 1,
    padding: spacing.sm,
  },
  shortcutKey: {
    flex: 1,
    minHeight: touchTarget.minHeight - 4,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hideKey: {
    minWidth: touchTarget.minWidth,
    minHeight: touchTarget.minHeight - 4,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  digitKey: {
    flex: 1,
    minHeight: touchTarget.minHeight + 2,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
