import { FileCheck2, X } from 'lucide-react-native';
import React, { useState } from 'react';
import { Keyboard, StyleSheet } from 'react-native';

import { ModalBottomSheet } from '../layout/ModalBottomSheet';
import { Badge, BadgeText } from '../ui/badge';
import { Button, ButtonText } from '../ui/button';
import { Card } from '../ui/card';
import { Divider } from '../ui/divider';
import { Heading } from '../ui/heading';
import { HStack } from '../ui/hstack';
import { Input, InputField } from '../ui/input';
import { Pressable } from '../ui/pressable';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { ExchangeTag } from '../atoms/SignalTag';
import { useMarketColors } from '../theme/marketColors';
import { radius, spacing, touchTarget, useSemanticTokens } from '../theme/tokens';
import {
  NUMERIC_FONT_MULTIPLIER,
  TEXT_FONT_MULTIPLIER,
  tabularNumsStyle,
  typeScale,
} from '../theme/typography';
import type { RightsIssueItem } from '../types/uiModels';
import {
  extractShortTicker,
  formatCompactVolume,
  formatDateVi,
  formatVndAmount,
} from '../utils/format';

export interface RightsIssueCardProps {
  item: RightsIssueItem;
  variant?: 'card' | 'flat';
  onConfirmRegister: (itemId: string, quantity: number) => void;
}

/**
 * Corporate rights-issue / IPO subscription card with Gluestack Modal confirmation flow.
 */
export function RightsIssueCard({
  item,
  variant = 'card',
  onConfirmRegister,
}: RightsIssueCardProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();
  const [modalOpen, setModalOpen] = useState(false);
  const [qtyText, setQtyText] = useState(String(item.maxEligibleQty));

  const parsedQty = Math.min(
    Math.max(Number(qtyText.replace(/[^0-9]/g, '') || 0), 0),
    item.maxEligibleQty
  );
  const totalCost = parsedQty * item.issuePrice;

  const statusMeta =
    item.status === 'REGISTERED'
      ? { label: 'Đã đăng ký', fg: marketColors.up, bg: marketColors.upBg }
      : item.status === 'CLOSED'
        ? { label: 'Hết hạn', fg: marketColors.neutral, bg: marketColors.neutralBg }
        : { label: 'Đang mở', fg: tokens.brand, bg: tokens.brandSoft };

  const body = (
    <VStack className="gap-3">
        <HStack className="items-center justify-between gap-2">
          <HStack className="items-center gap-2">
            <FileCheck2 size={17} color={tokens.brand} />
            <Text
              style={[
                typeScale.subtitle,
                { color: tokens.textPrimary, fontWeight: '800' },
              ]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              {extractShortTicker(item.symbol)}
            </Text>
            {item.exchange ? <ExchangeTag exchange={item.exchange} /> : null}
          </HStack>

          <Badge
            style={{
              backgroundColor: statusMeta.bg,
              borderRadius: radius.full,
            }}
          >
            <BadgeText
              style={[
                typeScale.micro,
                { color: statusMeta.fg, fontWeight: '700', textTransform: 'none' },
              ]}
            >
              {statusMeta.label}
            </BadgeText>
          </Badge>
        </HStack>

        <Text
          style={[
            typeScale.bodySmall,
            { color: tokens.textPrimary, fontWeight: '700' },
          ]}
          maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
        >
          {item.title}
        </Text>

        <Divider style={{ backgroundColor: tokens.borderSubtle }} />

        <HStack className="justify-between gap-2">
          <VStack className="flex-1 gap-0.5">
            <Text style={[typeScale.micro, { color: tokens.textMuted }]}>
              Tỷ lệ thực hiện
            </Text>
            <Text
              style={[
                typeScale.caption,
                tabularNumsStyle,
                { color: tokens.textPrimary, fontWeight: '700' },
              ]}
              maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
            >
              {item.ratio}
            </Text>
          </VStack>

          <VStack className="flex-1 gap-0.5">
            <Text style={[typeScale.micro, { color: tokens.textMuted }]}>
              Giá phát hành
            </Text>
            <Text
              style={[
                typeScale.caption,
                tabularNumsStyle,
                { color: tokens.brand, fontWeight: '800' },
              ]}
              maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
            >
              {formatVndAmount(item.issuePrice)}
            </Text>
          </VStack>

          <VStack className="items-end gap-0.5">
            <Text style={[typeScale.micro, { color: tokens.textMuted }]}>
              Hạn chót
            </Text>
            <Text
              style={[
                typeScale.caption,
                tabularNumsStyle,
                { color: marketColors.down, fontWeight: '700' },
              ]}
              maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
            >
              {formatDateVi(item.deadline)}
            </Text>
          </VStack>
        </HStack>

        {item.status === 'OPEN' ? (
          <Button
            onPress={() => setModalOpen(true)}
            style={{
              minHeight: touchTarget.minHeight,
              backgroundColor: tokens.brand,
              borderRadius: radius.md,
            }}
          >
            <ButtonText
              style={[typeScale.bodySmall, { color: '#FFFFFF', fontWeight: '700' }]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              {`Đăng ký quyền mua (tối đa ${formatCompactVolume(item.maxEligibleQty)} CP)`}
            </ButtonText>
          </Button>
        ) : null}
    </VStack>
  );

  return (
    <>
      {variant === 'flat' ? (
        <VStack style={styles.flatWrap}>{body}</VStack>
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
          {body}
        </Card>
      )}

      <ModalBottomSheet visible={modalOpen} onClose={() => setModalOpen(false)}>
        <VStack className="gap-4 pt-1">
          <HStack className="items-center justify-between gap-2">
            <Heading
              style={[
                typeScale.subtitle,
                { color: tokens.textPrimary, fontWeight: '800', flex: 1 },
              ]}
              numberOfLines={1}
            >
              {`Đăng ký quyền mua ${extractShortTicker(item.symbol)}`}
            </Heading>
            <Pressable
              onPress={() => {
                Keyboard.dismiss();
                setModalOpen(false);
              }}
              hitSlop={6}
              style={{
                minWidth: 36,
                minHeight: 36,
                alignItems: 'center',
                justifyContent: 'center',
              }}
              accessibilityRole="button"
              accessibilityLabel="Đóng"
            >
              <X size={20} color={tokens.textSecondary} />
            </Pressable>
          </HStack>

          <VStack className="gap-3">
            <Text style={[typeScale.caption, { color: tokens.textSecondary }]}>
              {`Số lượng tối đa được mua: ${formatCompactVolume(item.maxEligibleQty)} CP · Giá ${formatVndAmount(item.issuePrice)}/CP`}
            </Text>

            <Input
              style={{
                minHeight: touchTarget.minHeight,
                backgroundColor: tokens.bgElevated,
                borderColor: tokens.borderSubtle,
                borderWidth: 1,
                borderRadius: 12,
                paddingHorizontal: spacing.md,
              }}
            >
              <InputField
                value={qtyText}
                onChangeText={(txt) => setQtyText(txt.replace(/[^0-9]/g, ''))}
                keyboardType="number-pad"
                placeholder="Nhập số lượng đăng ký"
                placeholderTextColor={tokens.textMuted}
                style={[
                  typeScale.input,
                  tabularNumsStyle,
                  { color: tokens.textPrimary, fontWeight: '700' },
                ]}
              />
            </Input>

            <HStack className="items-center justify-between">
              <Text style={[typeScale.bodySmall, { color: tokens.textSecondary }]}>
                Tổng tiền thanh toán
              </Text>
              <Text
                style={[
                  typeScale.subtitle,
                  tabularNumsStyle,
                  { color: tokens.brand, fontWeight: '800' },
                ]}
                maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
              >
                {formatVndAmount(totalCost)}
              </Text>
            </HStack>
          </VStack>

          <HStack style={{ gap: spacing.md, paddingTop: spacing.xs }}>
            <Button
              variant="outline"
              onPress={() => {
                Keyboard.dismiss();
                setModalOpen(false);
              }}
              style={{
                flex: 1,
                height: 48,
                borderRadius: 12,
                borderColor: tokens.borderStrong,
                backgroundColor: 'transparent',
              }}
            >
              <ButtonText
                style={[typeScale.bodySmall, { color: tokens.textPrimary, fontWeight: '700' }]}
              >
                Hủy
              </ButtonText>
            </Button>
            <Button
              disabled={parsedQty <= 0}
              onPress={() => {
                Keyboard.dismiss();
                onConfirmRegister(item.id, parsedQty);
                setModalOpen(false);
              }}
              style={{
                flex: 1,
                height: 48,
                borderRadius: 12,
                backgroundColor: tokens.brand,
                opacity: parsedQty <= 0 ? 0.42 : 1,
              }}
            >
              <ButtonText
                style={[typeScale.bodySmall, { color: '#FFFFFF', fontWeight: '700' }]}
              >
                Xác nhận
              </ButtonText>
            </Button>
          </HStack>
        </VStack>
      </ModalBottomSheet>
    </>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: radius.xl,
    padding: spacing.lg,
  },
  flatWrap: {
    paddingVertical: spacing.md,
  },
});
