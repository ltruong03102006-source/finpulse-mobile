import React from 'react';
import { StyleSheet } from 'react-native';

import { Box } from '../ui/box';
import { HStack } from '../ui/hstack';
import { VStack } from '../ui/vstack';
import { Badge, BadgeText } from '../ui/badge';
import { Text } from '../ui/text';
import { radius, spacing, useSemanticTokens } from '../theme/tokens';
import { TEXT_FONT_MULTIPLIER, typeScale } from '../theme/typography';

export type ComponentSlotSource = 'GRAPHICS_LIB' | 'FIGMA_REF' | 'VN_DOMAIN';

export interface ComponentSlotProps {
  name: string;
  source: ComponentSlotSource;
  height: number;
  note?: string;
  children?: React.ReactNode;
}

const SOURCE_LABELS: Record<ComponentSlotSource, string> = {
  GRAPHICS_LIB: 'GRAPHICS_LIB',
  FIGMA_REF: 'FIGMA_REF',
  VN_DOMAIN: 'VN_DOMAIN',
};

/**
 * Phase 2 layout reservation slot. Renders `children` directly when supplied,
 * or displays a dashed placeholder preserving exact height for Phase 2 modules.
 */
export function ComponentSlot({
  name,
  source,
  height,
  note,
  children,
}: ComponentSlotProps) {
  const tokens = useSemanticTokens();

  if (children !== undefined && children !== null) {
    return <Box>{children}</Box>;
  }

  return (
    <Box
      style={[
        styles.slotContainer,
        {
          minHeight: height,
          borderColor: tokens.borderStrong,
          backgroundColor: tokens.bgElevated,
        },
      ]}
    >
      <VStack className="items-center justify-center gap-1.5 px-4 py-3">
        <HStack className="items-center gap-2 flex-wrap justify-center">
          <Badge variant="outline">
            <BadgeText>{SOURCE_LABELS[source]}</BadgeText>
          </Badge>
          <Text
            style={[
              typeScale.bodySmall,
              { color: tokens.textPrimary, fontWeight: '700' },
            ]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            {`[Phase 2 Slot] ${name}`}
          </Text>
        </HStack>
        {note ? (
          <Text
            style={[
              typeScale.caption,
              { color: tokens.textSecondary, textAlign: 'center' },
            ]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            {note}
          </Text>
        ) : null}
      </VStack>
    </Box>
  );
}

const styles = StyleSheet.create({
  slotContainer: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
  },
});
