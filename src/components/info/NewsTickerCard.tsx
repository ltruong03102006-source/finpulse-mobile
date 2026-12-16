import { Newspaper } from 'lucide-react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import { Card } from '../ui/card';
import { HStack } from '../ui/hstack';
import { Pressable } from '../ui/pressable';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { PercentBadge } from '../atoms/PercentBadge';
import { radius, spacing, touchTarget, useSemanticTokens } from '../theme/tokens';
import { TEXT_FONT_MULTIPLIER, typeScale } from '../theme/typography';
import type { NewsItem } from '../types/uiModels';
import { extractShortTicker } from '../utils/format';

export interface NewsTickerCardProps {
  article: NewsItem;
  variant?: 'card' | 'flat';
  onPressArticle?: (article: NewsItem) => void;
  onPressSymbol?: (symbol: string) => void;
}

/**
 * Market news card with source, publish time, and interactive related ticker chips.
 */
export function NewsTickerCard({
  article,
  variant = 'card',
  onPressArticle,
  onPressSymbol,
}: NewsTickerCardProps) {
  const tokens = useSemanticTokens();

  const inner = (
    <VStack className="gap-2">
          <HStack className="items-center justify-between gap-2">
            <HStack className="items-center gap-1.5">
              <Newspaper size={14} color={tokens.brand} />
              <Text
                style={[
                  typeScale.caption,
                  { color: tokens.brand, fontWeight: '700' },
                ]}
                maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
              >
                {article.source}
              </Text>
            </HStack>
            <Text
              style={[typeScale.micro, { color: tokens.textMuted }]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              {article.publishedAt}
            </Text>
          </HStack>

          <Text
            style={[
              typeScale.bodySmall,
              { color: tokens.textPrimary, fontWeight: '700' },
            ]}
            numberOfLines={3}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            {article.title}
          </Text>

          {article.summary ? (
            <Text
              style={[typeScale.caption, { color: tokens.textSecondary }]}
              numberOfLines={2}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              {article.summary}
            </Text>
          ) : null}

          {article.relatedSymbols.length > 0 ? (
            <HStack className="gap-2 flex-wrap pt-1">
              {article.relatedSymbols.map((rel) => (
                <Pressable
                  key={rel.symbol}
                  onPress={() => onPressSymbol?.(rel.symbol)}
                  style={[
                    styles.symbolChip,
                    {
                      backgroundColor: tokens.bgElevated,
                      borderColor: tokens.borderSubtle,
                    },
                  ]}
                >
                  <Text
                    style={[
                      typeScale.caption,
                      { color: tokens.textPrimary, fontWeight: '800' },
                    ]}
                    maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                  >
                    {extractShortTicker(rel.symbol)}
                  </Text>
                  {rel.changePercent !== undefined &&
                  rel.changePercent !== null ? (
                    <PercentBadge
                      percent={rel.changePercent}
                      showIcon={false}
                      size="sm"
                    />
                  ) : null}
                </Pressable>
              ))}
            </HStack>
          ) : null}
    </VStack>
  );

  return (
    <Pressable onPress={() => onPressArticle?.(article)}>
      {variant === 'flat' ? (
        <VStack style={styles.flatWrap}>{inner}</VStack>
      ) : (
        <Card
          style={[
            styles.card,
            {
              backgroundColor: tokens.bgSurface,
              borderColor: tokens.borderSubtle,
            },
          ]}
        >
          {inner}
        </Card>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: spacing.md,
  },
  flatWrap: {
    paddingVertical: spacing.md,
  },
  symbolChip: {
    minHeight: touchTarget.minHeight,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.sm + 2,
    borderRadius: radius.md,
    borderWidth: 1,
  },
});
