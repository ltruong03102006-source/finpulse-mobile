import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import { Badge, BadgeText } from '../ui/badge';
import { Card } from '../ui/card';
import { HStack } from '../ui/hstack';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { useMarketColors } from '../theme/marketColors';
import { radius, spacing, useSemanticTokens } from '../theme/tokens';
import {
  NUMERIC_FONT_MULTIPLIER,
  TEXT_FONT_MULTIPLIER,
  tabularNumsStyle,
  typeScale,
} from '../theme/typography';

export interface MarginHealthGaugeProps {
  /** Margin RTT ratio percentage (e.g. 115 = 115%, 85 = Call Margin, 75 = Force Sell). */
  rttPercent: number;
  callThresholdPercent?: number;
  forceSellThresholdPercent?: number;
  maxScalePercent?: number;
}

function describeArc(
  cx: number,
  cy: number,
  r: number,
  startDeg: number,
  endDeg: number
): string {
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const x1 = cx + r * Math.cos(rad(startDeg));
  const y1 = cy + r * Math.sin(rad(startDeg));
  const x2 = cx + r * Math.cos(rad(endDeg));
  const y2 = cy + r * Math.sin(rad(endDeg));
  const largeArc = Math.abs(endDeg - startDeg) > 180 ? 1 : 0;
  return `M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`;
}

/**
 * Semicircular SVG + Reanimated gauge displaying margin RTT health across
 * Force Sell, Call Margin, and Safe zones.
 */
export function MarginHealthGauge({
  rttPercent,
  callThresholdPercent = 85,
  forceSellThresholdPercent = 80,
  maxScalePercent = 140,
}: MarginHealthGaugeProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();

  const clamped = Math.max(0, Math.min(maxScalePercent, rttPercent));
  const ratio = clamped / maxScalePercent;
  // Angle from -90 deg (left) to +90 deg (right)
  const targetRotation = -90 + ratio * 180;

  const needleDeg = useSharedValue(targetRotation);

  useEffect(() => {
    needleDeg.value = withTiming(targetRotation, { duration: 450 });
  }, [targetRotation, needleDeg]);

  const needleAnimStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${needleDeg.value}deg` }],
  }));

  const status =
    rttPercent <= forceSellThresholdPercent
      ? { label: 'Force Sell', color: marketColors.down, bg: marketColors.downBg }
      : rttPercent <= callThresholdPercent
        ? { label: 'Call Margin', color: marketColors.ref, bg: marketColors.refBg }
        : { label: 'An toàn', color: marketColors.up, bg: marketColors.upBg };

  const svgW = 220;
  const svgH = 124;
  const cx = svgW / 2;
  const cy = 108;
  const r = 82;

  const forceEndDeg = 180 + (forceSellThresholdPercent / maxScalePercent) * 180;
  const callEndDeg = 180 + (callThresholdPercent / maxScalePercent) * 180;

  return (
    <Card
      style={[
        styles.card,
        {
          backgroundColor: tokens.bgSurface,
          borderColor: tokens.borderSubtle,
        },
      ]}
    >
      <VStack className="items-center gap-2">
        <HStack className="w-full items-center justify-between">
          <Text
            style={[
              typeScale.caption,
              { color: tokens.textSecondary, fontWeight: '700' },
            ]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            TỶ LỆ KÝ QUỸ (RTT)
          </Text>
          <Badge
            style={{
              backgroundColor: status.bg,
              borderRadius: radius.full,
              paddingHorizontal: 10,
              paddingVertical: 3,
            }}
          >
            <BadgeText
              style={[
                typeScale.micro,
                { color: status.color, fontWeight: '800', textTransform: 'none' },
              ]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              {status.label}
            </BadgeText>
          </Badge>
        </HStack>

        <View style={{ width: svgW, height: svgH, position: 'relative', alignItems: 'center' }}>
          <Svg width={svgW} height={svgH}>
            <Path
              d={describeArc(cx, cy, r, 180, forceEndDeg)}
              stroke={marketColors.down}
              strokeWidth={14}
              fill="none"
              strokeLinecap="butt"
            />
            <Path
              d={describeArc(cx, cy, r, forceEndDeg, callEndDeg)}
              stroke={marketColors.ref}
              strokeWidth={14}
              fill="none"
              strokeLinecap="butt"
            />
            <Path
              d={describeArc(cx, cy, r, callEndDeg, 360)}
              stroke={marketColors.up}
              strokeWidth={14}
              fill="none"
              strokeLinecap="butt"
            />
            <Circle cx={cx} cy={cy} r={7} fill={tokens.textPrimary} />
          </Svg>

          {/* Animated Needle */}
          <Animated.View
            style={[
              styles.needlePivot,
              {
                left: cx - 2,
                top: cy - 64,
                transformOrigin: '2px 64px',
              },
              needleAnimStyle,
            ]}
          >
            <View
              style={[
                styles.needleBody,
                { backgroundColor: tokens.textPrimary },
              ]}
            />
          </Animated.View>
        </View>

        <Text
          style={[
            typeScale.title,
            tabularNumsStyle,
            { color: status.color, fontWeight: '800' },
          ]}
          numberOfLines={1}
          maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
        >
          {`${rttPercent.toFixed(1)}%`}
        </Text>

        <HStack className="w-full justify-between px-2">
          <Text style={[typeScale.micro, { color: marketColors.down }]}>
            {`≤ ${forceSellThresholdPercent}% Force Sell`}
          </Text>
          <Text style={[typeScale.micro, { color: marketColors.ref }]}>
            {`≤ ${callThresholdPercent}% Call`}
          </Text>
          <Text style={[typeScale.micro, { color: marketColors.up }]}>
            {`> ${callThresholdPercent}% An toàn`}
          </Text>
        </HStack>
      </VStack>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.md + 2,
  },
  needlePivot: {
    position: 'absolute',
    width: 4,
    height: 64,
    alignItems: 'center',
  },
  needleBody: {
    width: 3,
    height: 58,
    borderRadius: 2,
  },
});
