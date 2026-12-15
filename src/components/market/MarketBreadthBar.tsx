import React from 'react';
import { StyleSheet } from 'react-native';

import { Box } from '../ui/box';
import { HStack } from '../ui/hstack';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { useMarketColors } from '../theme/marketColors';
import { radius, useSemanticTokens } from '../theme/tokens';
import {
  NUMERIC_FONT_MULTIPLIER,
  TEXT_FONT_MULTIPLIER,
  tabularNumsStyle,
  typeScale,
} from '../theme/typography';

export interface MarketBreadthBarProps {
  advancers: number;
  unchanged: number;
  decliners: number;
  title?: string;
}

/**
 * 3-segment proportional breadth bar showing Advancing / Unchanged / Declining counts.
 */
export function MarketBreadthBar({
  advancers,
  unchanged,
  decliners,
  title = 'Độ rộng thị trường',
}: MarketBreadthBarProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();

  const up = Math.max(0, advancers);
  const flat = Math.max(0, unchanged);
  const down = Math.max(0, decliners);
  const total = Math.max(1, up + flat + down);

  return (
    <VStack className="gap-1.5">
      <HStack className="items-center justify-between gap-2">
        <Text
          style={[
            typeScale.caption,
            { color: tokens.textSecondary, fontWeight: '700' },
          ]}
          maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
        >
          {title}
        </Text>

        <HStack className="items-center gap-3">
          <Text
            style={[
              typeScale.micro,
              tabularNumsStyle,
              { color: marketColors.up, fontWeight: '800' },
            ]}
            numberOfLines={1}
            maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
          >
            {`▲ ${up}`}
          </Text>
          <Text
            style={[
              typeScale.micro,
              tabularNumsStyle,
              { color: marketColors.ref, fontWeight: '800' },
            ]}
            numberOfLines={1}
            maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
          >
            {`■ ${flat}`}
          </Text>
          <Text
            style={[
              typeScale.micro,
              tabularNumsStyle,
              { color: marketColors.down, fontWeight: '800' },
            ]}
            numberOfLines={1}
            maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
          >
            {`▼ ${down}`}
          </Text>
        </HStack>
      </HStack>

      <Box
        style={[
          styles.track,
          { backgroundColor: tokens.bgElevated },
        ]}
      >
        {up > 0 ? (
          <Box
            style={{
              flex: up / total,
              height: '100%',
              backgroundColor: marketColors.up,
            }}
          />
        ) : null}
        {flat > 0 ? (
          <Box
            style={{
              flex: flat / total,
              height: '100%',
              backgroundColor: marketColors.ref,
            }}
          />
        ) : null}
        {down > 0 ? (
          <Box
            style={{
              flex: down / total,
              height: '100%',
              backgroundColor: marketColors.down,
            }}
          />
        ) : null}
      </Box>
    </VStack>
  );
}

const styles = StyleSheet.create({
  track: {
    height: 8,
    borderRadius: radius.full,
    overflow: 'hidden',
    flexDirection: 'row',
    gap: 2,
  },
});
