import React, { useMemo, useState } from 'react';
import { StyleSheet } from 'react-native';

import { Box } from '../ui/box';
import { Card } from '../ui/card';
import { HStack } from '../ui/hstack';
import { Pressable } from '../ui/pressable';
import {
  Slider,
  SliderFilledTrack,
  SliderThumb,
  SliderTrack,
} from '../ui/slider';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { useMarketColors } from '../theme/marketColors';
import { radius, spacing, touchTarget, useSemanticTokens } from '../theme/tokens';
import {
  NUMERIC_FONT_MULTIPLIER,
  TEXT_FONT_MULTIPLIER,
  tabularNumsStyle,
  typeScale,
} from '../theme/typography';
import { formatVndAmount } from '../utils/format';

export interface YieldCalculatorSliderProps {
  bondCode: string;
  annualYieldPercent: number;
  minPrincipalVnd?: number;
  maxPrincipalVnd?: number;
  stepVnd?: number;
  initialPrincipalVnd?: number;
  tenorOptionsMonths?: number[];
}

/**
 * Corporate bond yield & holding-period calculator powered by Gluestack Slider.
 */
export function YieldCalculatorSlider({
  bondCode,
  annualYieldPercent,
  minPrincipalVnd = 10_000_000,
  maxPrincipalVnd = 500_000_000,
  stepVnd = 10_000_000,
  initialPrincipalVnd = 100_000_000,
  tenorOptionsMonths = [3, 6, 12, 24],
}: YieldCalculatorSliderProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();

  const [principal, setPrincipal] = useState(initialPrincipalVnd);
  const [months, setMonths] = useState(
    tenorOptionsMonths[tenorOptionsMonths.length - 1] ?? 12
  );

  const estimatedInterest = useMemo(() => {
    return Math.round(
      principal * (annualYieldPercent / 100) * (months / 12)
    );
  }, [principal, annualYieldPercent, months]);

  const totalProceeds = principal + estimatedInterest;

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
      <VStack className="gap-3">
        <HStack className="items-center justify-between">
          <Text
            style={[
              typeScale.subtitle,
              { color: tokens.textPrimary, fontWeight: '800' },
            ]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            {`Ước tính lợi tức · ${bondCode}`}
          </Text>
          <Text
            style={[
              typeScale.bodySmall,
              tabularNumsStyle,
              { color: marketColors.up, fontWeight: '800' },
            ]}
            maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
          >
            {`${annualYieldPercent.toFixed(2)}%/năm`}
          </Text>
        </HStack>

        <VStack className="gap-2">
          <HStack className="items-center justify-between">
            <Text style={[typeScale.caption, { color: tokens.textSecondary }]}>
              Số tiền đầu tư
            </Text>
            <Text
              style={[
                typeScale.body,
                tabularNumsStyle,
                { color: tokens.brand, fontWeight: '800' },
              ]}
              maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
            >
              {formatVndAmount(principal)}
            </Text>
          </HStack>

          <Box className="py-2">
            <Slider
              value={principal}
              minValue={minPrincipalVnd}
              maxValue={maxPrincipalVnd}
              step={stepVnd}
              onChange={(val: number) => setPrincipal(val)}
            >
              <SliderTrack style={{ backgroundColor: tokens.bgElevated }}>
                <SliderFilledTrack style={{ backgroundColor: tokens.brand }} />
              </SliderTrack>
              <SliderThumb
                style={{
                  backgroundColor: '#FFFFFF',
                  borderColor: tokens.brand,
                  borderWidth: 2,
                }}
              />
            </Slider>
          </Box>
        </VStack>

        {/* Tenor Chips */}
        <VStack className="gap-1.5">
          <Text style={[typeScale.caption, { color: tokens.textSecondary }]}>
            Kỳ hạn nắm giữ
          </Text>
          <HStack className="gap-1.5">
            {tenorOptionsMonths.map((m) => {
              const active = months === m;
              return (
                <Pressable
                  key={m}
                  onPress={() => setMonths(m)}
                  style={[
                    styles.tenorBtn,
                    {
                      backgroundColor: active
                        ? tokens.brandSoft
                        : tokens.bgElevated,
                      borderColor: active ? tokens.brand : tokens.borderSubtle,
                    },
                  ]}
                >
                  <Text
                    style={[
                      typeScale.caption,
                      tabularNumsStyle,
                      {
                        color: active ? tokens.brand : tokens.textSecondary,
                        fontWeight: '700',
                      },
                    ]}
                    maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
                  >
                    {`${m} tháng`}
                  </Text>
                </Pressable>
              );
            })}
          </HStack>
        </VStack>

        <Box
          style={[
            styles.resultBox,
            {
              backgroundColor: tokens.bgElevated,
              borderColor: tokens.borderSubtle,
            },
          ]}
        >
          <HStack className="items-center justify-between">
            <Text style={[typeScale.caption, { color: tokens.textSecondary }]}>
              Lãi ước tính nhận được
            </Text>
            <Text
              style={[
                typeScale.bodySmall,
                tabularNumsStyle,
                { color: marketColors.up, fontWeight: '800' },
              ]}
              maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
            >
              {`+${formatVndAmount(estimatedInterest)}`}
            </Text>
          </HStack>

          <HStack className="items-center justify-between">
            <Text
              style={[
                typeScale.bodySmall,
                { color: tokens.textPrimary, fontWeight: '800' },
              ]}
            >
              Tổng gốc + lãi đáo hạn
            </Text>
            <Text
              style={[
                typeScale.subtitle,
                tabularNumsStyle,
                { color: tokens.textPrimary, fontWeight: '800' },
              ]}
              maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
            >
              {formatVndAmount(totalProceeds)}
            </Text>
          </HStack>
        </Box>
      </VStack>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.xl,
    borderWidth: 1,
    padding: spacing.lg,
  },
  tenorBtn: {
    flex: 1,
    minHeight: touchTarget.minHeight - 6,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultBox: {
    borderRadius: radius.md,
    borderWidth: 1,
    padding: spacing.md,
    gap: spacing.xs + 2,
  },
});
