import { Info } from 'lucide-react-native';
import React from 'react';

import { Box } from '../ui/box';
import { HStack } from '../ui/hstack';
import { Pressable } from '../ui/pressable';
import { Text } from '../ui/text';
import { Tooltip, TooltipContent, TooltipText } from '../ui/tooltip';
import { VStack } from '../ui/vstack';
import { radius, spacing, useSemanticTokens } from '../theme/tokens';
import {
  NUMERIC_FONT_MULTIPLIER,
  TEXT_FONT_MULTIPLIER,
  tabularNumsStyle,
  typeScale,
} from '../theme/typography';

export interface MetricTileProps {
  label: string;
  value: string;
  tooltip?: string;
  valueColor?: string;
  subValue?: string;
  numeric?: boolean;
  onPress?: () => void;
}

/**
 * Compact label-value tile with optional Gluestack Tooltip explanation for financial metrics.
 */
export function MetricTile({
  label,
  value,
  tooltip,
  valueColor,
  subValue,
  numeric = true,
  onPress,
}: MetricTileProps) {
  const tokens = useSemanticTokens();

  const inner = (
    <Box
      style={{
        backgroundColor: tokens.bgElevated,
        borderColor: tokens.borderSubtle,
        borderWidth: 1,
        borderRadius: radius.md,
        padding: spacing.md,
      }}
    >
      <VStack className="gap-1">
        <HStack className="items-center justify-between gap-1">
          <Text
            style={[
              typeScale.caption,
              { color: tokens.textMuted, fontWeight: '600', flex: 1 },
            ]}
            numberOfLines={1}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            {label}
          </Text>

          {tooltip ? (
            <Tooltip
              placement="top"
              trigger={(triggerProps: Record<string, unknown>) => (
                <Pressable {...triggerProps} hitSlop={8}>
                  <Info size={13} color={tokens.textMuted} />
                </Pressable>
              )}
            >
              <TooltipContent
                style={{
                  backgroundColor: tokens.bgSurface,
                  borderColor: tokens.borderStrong,
                  borderWidth: 1,
                }}
              >
                <TooltipText
                  style={[typeScale.caption, { color: tokens.textPrimary }]}
                  maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                >
                  {tooltip}
                </TooltipText>
              </TooltipContent>
            </Tooltip>
          ) : null}
        </HStack>

        <Text
          style={[
            typeScale.subtitle,
            numeric ? tabularNumsStyle : undefined,
            { color: valueColor ?? tokens.textPrimary, fontWeight: '800' },
          ]}
          numberOfLines={1}
          maxFontSizeMultiplier={
            numeric ? NUMERIC_FONT_MULTIPLIER : TEXT_FONT_MULTIPLIER
          }
        >
          {value}
        </Text>

        {subValue ? (
          <Text
            style={[
              typeScale.micro,
              numeric ? tabularNumsStyle : undefined,
              { color: tokens.textSecondary },
            ]}
            numberOfLines={1}
            maxFontSizeMultiplier={
              numeric ? NUMERIC_FONT_MULTIPLIER : TEXT_FONT_MULTIPLIER
            }
          >
            {subValue}
          </Text>
        ) : null}
      </VStack>
    </Box>
  );

  if (onPress) {
    return (
      <Pressable onPress={onPress} style={{ minHeight: 44 }}>
        {inner}
      </Pressable>
    );
  }

  return inner;
}
