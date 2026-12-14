import { Activity } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Badge, Card, ExchangeBadge, TickerAvatar } from '@/components/ui';
import { radius, spacing, typography } from '@/theme/tokens';
import { usePalette } from '@/theme/usePalette';
import type { ExchangeCode } from '@/types';
import { extractTicker, formatVndPrice } from '@/utils/formatters';
import type { TechnicalAnalysisResult } from '@/utils/technicalIndicators';

export interface TechnicalSignalCardProps {
  symbol?: string;
  exchangeCode?: ExchangeCode;
  companyName?: string;
  analysis: TechnicalAnalysisResult;
  onPress?: () => void;
}

/**
 * Displays dynamic technical indicators (MA20, RSI14, Volume Spike) and derived signal.
 */
export function TechnicalSignalCard({
  symbol,
  exchangeCode = 'HOSE',
  companyName,
  analysis,
  onPress,
}: TechnicalSignalCardProps) {
  const { palette } = usePalette();

  const signalColors =
    analysis.signal === 'MUA'
      ? { fg: palette.stock.up, bg: palette.stock.upBg }
      : analysis.signal === 'BÁN'
        ? { fg: palette.stock.down, bg: palette.stock.downBg }
        : { fg: palette.stock.ref, bg: palette.stock.refBg };

  const content = (
    <Card style={styles.card}>
      <View style={styles.topRow}>
        {symbol ? (
          <View style={styles.symbolCluster}>
            <TickerAvatar
              symbol={symbol}
              exchangeCode={exchangeCode}
              size={34}
            />
            <View style={styles.nameCol}>
              <View style={styles.tickerRow}>
                <Text
                  style={[styles.ticker, { color: palette.text.primary }]}
                >
                  {extractTicker(symbol)}
                </Text>
                <ExchangeBadge exchange={exchangeCode} />
              </View>
              {companyName ? (
                <Text
                  style={[styles.company, { color: palette.text.secondary }]}
                  numberOfLines={1}
                >
                  {companyName}
                </Text>
              ) : null}
            </View>
          </View>
        ) : (
          <View style={styles.titleRow}>
            <Activity size={15} color={palette.accent.brand} />
            <Text style={[styles.title, { color: palette.text.secondary }]}>
              CHỈ BÁO KỸ THUẬT ({analysis.barCount} PHIÊN)
            </Text>
          </View>
        )}

        <Badge
          label={analysis.signal}
          color={signalColors.fg}
          backgroundColor={signalColors.bg}
          size="md"
        />
      </View>

      <View style={styles.metricsRow}>
        <View
          style={[
            styles.metricBox,
            {
              backgroundColor: palette.bg.elevated,
              borderColor: palette.border.subtle,
            },
          ]}
        >
          <Text style={[styles.metricLabel, { color: palette.text.muted }]}>
            MA20
          </Text>
          <Text
            style={[
              styles.metricValue,
              typography.tabularNums,
              { color: palette.text.primary },
            ]}
          >
            {analysis.ma20 !== null
              ? formatVndPrice(String(Math.round(analysis.ma20)))
              : '--'}
          </Text>
        </View>

        <View
          style={[
            styles.metricBox,
            {
              backgroundColor: palette.bg.elevated,
              borderColor: palette.border.subtle,
            },
          ]}
        >
          <Text style={[styles.metricLabel, { color: palette.text.muted }]}>
            RSI (14)
          </Text>
          <Text
            style={[
              styles.metricValue,
              typography.tabularNums,
              {
                color:
                  analysis.rsi14 !== null && analysis.rsi14 <= 35
                    ? palette.stock.up
                    : analysis.rsi14 !== null && analysis.rsi14 >= 75
                      ? palette.stock.down
                      : palette.text.primary,
              },
            ]}
          >
            {analysis.rsi14 !== null ? analysis.rsi14.toFixed(1) : '--'}
          </Text>
        </View>

        <View
          style={[
            styles.metricBox,
            {
              backgroundColor: palette.bg.elevated,
              borderColor: palette.border.subtle,
            },
          ]}
        >
          <Text style={[styles.metricLabel, { color: palette.text.muted }]}>
            KL / TB20
          </Text>
          <Text
            style={[
              styles.metricValue,
              typography.tabularNums,
              {
                color:
                  analysis.volumeRatio !== null && analysis.volumeRatio >= 1.25
                    ? palette.accent.brand
                    : palette.text.primary,
              },
            ]}
          >
            {analysis.volumeRatio !== null
              ? `${analysis.volumeRatio.toFixed(2)}x`
              : '--'}
          </Text>
        </View>
      </View>

      <View style={styles.reasonsWrap}>
        {analysis.reasons.map((reason, idx) => (
          <Text
            key={idx}
            style={[styles.reasonText, { color: palette.text.secondary }]}
          >
            • {reason}
          </Text>
        ))}
      </View>
    </Card>
  );

  if (onPress) {
    return <Pressable onPress={onPress}>{content}</Pressable>;
  }
  return content;
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.sm + 2,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  symbolCluster: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
  },
  nameCol: {
    flex: 1,
    gap: 2,
  },
  tickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  ticker: {
    fontSize: typography.sizes.md,
    fontWeight: '800',
  },
  company: {
    fontSize: 11,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  title: {
    fontSize: typography.sizes.xs,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  metricBox: {
    flex: 1,
    padding: spacing.sm + 2,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: 2,
  },
  metricLabel: {
    fontSize: 10,
    fontWeight: '700',
  },
  metricValue: {
    fontSize: typography.sizes.md,
    fontWeight: '800',
  },
  reasonsWrap: {
    gap: 2,
  },
  reasonText: {
    fontSize: 11,
    lineHeight: 16,
  },
});
