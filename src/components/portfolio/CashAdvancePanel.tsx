import React, { useMemo, useState } from 'react';
import { StyleSheet } from 'react-native';

import { Box } from '../ui/box';
import { Button, ButtonText } from '../ui/button';
import { Card } from '../ui/card';
import { Divider } from '../ui/divider';
import { HStack } from '../ui/hstack';
import { Input, InputField } from '../ui/input';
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
import type { CashAdvancePreview } from '../types/uiModels';
import { formatVndAmount } from '../utils/format';

export interface CashAdvancePanelProps {
  eligibleAmount: number;
  advanceDays: number;
  feeRatePercent: number;
  onConfirmAdvance: (preview: CashAdvancePreview) => void;
}

const PRESET_PCTS = [25, 50, 75, 100] as const;

/**
 * Cash advance proceeds calculator & confirmation panel built with Gluestack Input + Slider.
 */
export function CashAdvancePanel({
  eligibleAmount,
  advanceDays,
  feeRatePercent,
  onConfirmAdvance,
}: CashAdvancePanelProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();

  const [percent, setPercent] = useState(50);
  const [amountInput, setAmountInput] = useState(() =>
    String(Math.round(eligibleAmount * 0.5))
  );

  const requestedAmount = useMemo(() => {
    const parsed = Number(amountInput.replace(/[^0-9]/g, ''));
    if (!Number.isFinite(parsed)) {
      return 0;
    }
    return Math.min(Math.max(parsed, 0), eligibleAmount);
  }, [amountInput, eligibleAmount]);

  const preview: CashAdvancePreview = useMemo(() => {
    const estimatedFee = Math.round(
      requestedAmount * (feeRatePercent / 100) * (advanceDays / 365)
    );
    return {
      eligibleAmount,
      requestedAmount,
      advanceDays,
      feeRatePercent,
      estimatedFee,
      netReceived: Math.max(0, requestedAmount - estimatedFee),
    };
  }, [eligibleAmount, requestedAmount, advanceDays, feeRatePercent]);

  const applyPercent = (nextPct: number) => {
    setPercent(nextPct);
    const val = Math.round((eligibleAmount * nextPct) / 100);
    setAmountInput(String(val));
  };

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
            Ứng trước tiền bán
          </Text>
          <Text
            style={[
              typeScale.caption,
              tabularNumsStyle,
              { color: tokens.brand, fontWeight: '700' },
            ]}
            numberOfLines={1}
            maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
          >
            {`Tối đa: ${formatVndAmount(eligibleAmount)}`}
          </Text>
        </HStack>

        <Input
          style={[
            styles.inputBox,
            {
              backgroundColor: tokens.bgElevated,
              borderColor: tokens.borderSubtle,
            },
          ]}
        >
          <InputField
            value={amountInput}
            onChangeText={(txt) => {
              const cleaned = txt.replace(/[^0-9]/g, '');
              setAmountInput(cleaned);
              const num = Number(cleaned || 0);
              if (eligibleAmount > 0) {
                setPercent(Math.min(100, Math.round((num / eligibleAmount) * 100)));
              }
            }}
            placeholder="Nhập số tiền muốn ứng"
            placeholderTextColor={tokens.textMuted}
            keyboardType="number-pad"
            style={[
              typeScale.input,
              tabularNumsStyle,
              { color: tokens.textPrimary, fontWeight: '700' },
            ]}
          />
        </Input>

        <Slider
          value={percent}
          minValue={0}
          maxValue={100}
          step={5}
          onChange={applyPercent}
          style={{ width: '100%', height: 28 }}
        >
          <SliderTrack style={{ backgroundColor: tokens.bgElevated }}>
            <SliderFilledTrack style={{ backgroundColor: tokens.brand }} />
          </SliderTrack>
          <SliderThumb style={{ backgroundColor: tokens.brand, borderColor: '#FFFFFF' }} />
        </Slider>

        <HStack className="gap-2">
          {PRESET_PCTS.map((pct) => {
            const active = percent === pct;
            return (
              <Pressable
                key={pct}
                onPress={() => applyPercent(pct)}
                style={[
                  styles.presetBtn,
                  {
                    backgroundColor: active ? tokens.brandSoft : tokens.bgElevated,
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
                  {`${pct}%`}
                </Text>
              </Pressable>
            );
          })}
        </HStack>

        <Box
          style={[
            styles.summaryBox,
            {
              backgroundColor: tokens.bgElevated,
              borderColor: tokens.borderSubtle,
            },
          ]}
        >
          <HStack className="items-center justify-between">
            <Text style={[typeScale.caption, { color: tokens.textSecondary }]}>
              Số ngày ứng
            </Text>
            <Text
              style={[
                typeScale.caption,
                tabularNumsStyle,
                { color: tokens.textPrimary, fontWeight: '700' },
              ]}
              maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
            >
              {`${advanceDays} ngày (${feeRatePercent}%/năm)`}
            </Text>
          </HStack>

          <HStack className="items-center justify-between">
            <Text style={[typeScale.caption, { color: tokens.textSecondary }]}>
              Phí ứng dự kiến
            </Text>
            <Text
              style={[
                typeScale.caption,
                tabularNumsStyle,
                { color: marketColors.down, fontWeight: '700' },
              ]}
              maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
            >
              {formatVndAmount(preview.estimatedFee)}
            </Text>
          </HStack>

          <Divider style={{ backgroundColor: tokens.borderSubtle }} />

          <HStack className="items-center justify-between">
            <Text
              style={[
                typeScale.bodySmall,
                { color: tokens.textPrimary, fontWeight: '700' },
              ]}
            >
              Thực nhận dự kiến
            </Text>
            <Text
              style={[
                typeScale.subtitle,
                tabularNumsStyle,
                { color: marketColors.up, fontWeight: '800' },
              ]}
              maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
            >
              {formatVndAmount(preview.netReceived)}
            </Text>
          </HStack>
        </Box>

        <Button
          disabled={preview.requestedAmount <= 0}
          onPress={() => onConfirmAdvance(preview)}
          style={{
            minHeight: touchTarget.minHeight,
            backgroundColor: tokens.brand,
            borderRadius: radius.md,
            opacity: preview.requestedAmount <= 0 ? 0.5 : 1,
          }}
        >
          <ButtonText
            style={[typeScale.bodySmall, { color: '#FFFFFF', fontWeight: '700' }]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            Xác nhận ứng trước
          </ButtonText>
        </Button>
      </VStack>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: radius.xl,
    padding: spacing.lg,
  },
  inputBox: {
    minHeight: touchTarget.minHeight,
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
  },
  presetBtn: {
    flex: 1,
    minHeight: touchTarget.minHeight,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryBox: {
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.sm,
  },
});
