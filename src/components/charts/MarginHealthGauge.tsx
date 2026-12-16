import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import { Badge, BadgeText } from '../ui/badge';
import { Box } from '../ui/box';
import { HStack } from '../ui/hstack';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { useMarketColors } from '../theme/marketColors';
import { getSoftCardStyle, radius, useSemanticTokens } from '../theme/tokens';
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

  // Stroke width 10 -> round cap extends ~3.5deg; 4.2deg half-gap creates crisp spacing
  const capGapDeg = 4.2;
  const redStart = 183;
  const redEnd = Math.max(redStart + 2, forceEndDeg - capGapDeg);
  const yellowStart = forceEndDeg + capGapDeg;
  const yellowEnd = Math.max(yellowStart + 2, callEndDeg - capGapDeg);
  const greenStart = callEndDeg + capGapDeg;
  const greenEnd = 357;

  return (
    <Box style={getSoftCardStyle(tokens)}>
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

        <View
          style={{
            width: svgW,
            height: svgH,
            position: 'relative',
            alignItems: 'center',
          }}
        >
          <Svg width={svgW} height={svgH}>
            <Path
              d={describeArc(cx, cy, r, redStart, redEnd)}
              stroke={marketColors.down}
              strokeWidth={10}
              fill="none"
              strokeLinecap="round"
            />
            <Path
              d={describeArc(cx, cy, r, yellowStart, yellowEnd)}
              stroke={marketColors.ref}
              strokeWidth={10}
              fill="none"
              strokeLinecap="round"
            />
            <Path
              d={describeArc(cx, cy, r, greenStart, greenEnd)}
              stroke={marketColors.up}
              strokeWidth={10}
              fill="none"
              strokeLinecap="round"
            />
            <Circle cx={cx} cy={cy} r={6} fill={tokens.textPrimary} />
            <Circle cx={cx} cy={cy} r={2.5} fill={status.color} />
          </Svg>

          {/* Sleeker Animated Needle */}
          <Animated.View
            style={[
              styles.needlePivot,
              {
                left: cx - 1.5,
                top: cy - 62,
                transformOrigin: '1.5px 62px',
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

        <HStack className="w-full justify-between px-1">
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
    </Box>
  );
}

const styles = StyleSheet.create({
  needlePivot: {
    position: 'absolute',
    width: 3,
    height: 62,
    alignItems: 'center',
  },
  needleBody: {
    width: 2.5,
    height: 55,
    borderRadius: radius.full,
  },
});
