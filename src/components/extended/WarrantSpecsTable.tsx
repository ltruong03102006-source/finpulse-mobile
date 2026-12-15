import React from 'react';
import { StyleSheet } from 'react-native';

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
import { formatDateVi, formatStockPrice } from '../utils/format';

export interface WarrantSpecsData {
  symbol: string;
  underlyingSymbol: string;
  issuer: string;
  warrantType: 'CALL' | 'PUT';
  exercisePrice: number;
  conversionRatio: string;
  breakEvenPrice: number;
  maturityDate: string;
  daysToMaturity: number;
  effectiveGearing?: number;
}

export interface WarrantSpecsTableProps {
  specs: WarrantSpecsData;
}

/**
 * Covered Warrant (CW) specification card displaying strike, conversion ratio,
 * break-even price, maturity countdown, and gearing.
 */
export function WarrantSpecsTable({ specs }: WarrantSpecsTableProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();

  const rows: Array<{ label: string; value: string; numeric?: boolean }> = [
    { label: 'Chứng khoán cơ sở', value: specs.underlyingSymbol },
    { label: 'Tổ chức phát hành', value: specs.issuer },
    {
      label: 'Giá thực hiện',
      value: `${formatStockPrice(specs.exercisePrice)} đ`,
      numeric: true,
    },
    { label: 'Tỷ lệ chuyển đổi', value: specs.conversionRatio, numeric: true },
    {
      label: 'Điểm hòa vốn',
      value: `${formatStockPrice(specs.breakEvenPrice)} đ`,
      numeric: true,
    },
    {
      label: 'Ngày đáo hạn',
      value: `${formatDateVi(specs.maturityDate)} (${specs.daysToMaturity} ngày)`,
      numeric: true,
    },
  ];

  if (specs.effectiveGearing !== undefined) {
    rows.push({
      label: 'Đòn bẩy hiệu dụng',
      value: `${specs.effectiveGearing.toFixed(2)}x`,
      numeric: true,
    });
  }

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
      <VStack className="gap-2.5">
        <HStack className="items-center justify-between">
          <Text
            style={[
              typeScale.subtitle,
              { color: tokens.textPrimary, fontWeight: '800' },
            ]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            {`Thông số Chứng quyền · ${specs.symbol}`}
          </Text>

          <Badge
            style={{
              backgroundColor:
                specs.warrantType === 'CALL'
                  ? marketColors.upBg
                  : marketColors.downBg,
              borderRadius: radius.sm,
              paddingHorizontal: 8,
              paddingVertical: 2,
            }}
          >
            <BadgeText
              style={[
                typeScale.micro,
                {
                  color:
                    specs.warrantType === 'CALL'
                      ? marketColors.up
                      : marketColors.down,
                  fontWeight: '800',
                },
              ]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              {specs.warrantType === 'CALL' ? 'Quyền MUA' : 'Quyền BÁN'}
            </BadgeText>
          </Badge>
        </HStack>

        <VStack className="gap-1.5">
          {rows.map((r) => (
            <HStack
              key={r.label}
              style={[
                styles.specRow,
                { borderBottomColor: tokens.borderSubtle },
              ]}
            >
              <Text
                style={[typeScale.caption, { color: tokens.textSecondary }]}
                maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
              >
                {r.label}
              </Text>
              <Text
                style={[
                  typeScale.caption,
                  r.numeric ? tabularNumsStyle : undefined,
                  { color: tokens.textPrimary, fontWeight: '700' },
                ]}
                numberOfLines={1}
                maxFontSizeMultiplier={
                  r.numeric ? NUMERIC_FONT_MULTIPLIER : TEXT_FONT_MULTIPLIER
                }
              >
                {r.value}
              </Text>
            </HStack>
          ))}
        </VStack>
      </VStack>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.lg,
  },
  specRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
