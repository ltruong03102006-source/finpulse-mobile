import React, { useMemo, useState } from 'react';
import { StyleSheet } from 'react-native';

import {
  Actionsheet,
  ActionsheetBackdrop,
  ActionsheetContent,
  ActionsheetDragIndicator,
  ActionsheetDragIndicatorWrapper,
  ActionsheetScrollView,
} from '../ui/actionsheet';
import { Box } from '../ui/box';
import { Button, ButtonText } from '../ui/button';
import { HStack } from '../ui/hstack';
import { Pressable } from '../ui/pressable';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { ExchangeTag } from '../atoms/SignalTag';
import { StateEmptyError } from '../shell/StateEmptyError';
import { useMarketColors } from '../theme/marketColors';
import { radius, spacing, touchTarget, useSemanticTokens } from '../theme/tokens';
import {
  NUMERIC_FONT_MULTIPLIER,
  TEXT_FONT_MULTIPLIER,
  tabularNumsStyle,
  typeScale,
} from '../theme/typography';
import type { PositionCardData } from '../types/uiModels';
import { formatStockPrice, formatVndAmount } from '../utils/format';
import { estimateOrderCosts, validateOrderQuantity } from '../utils/vnMarketRules';

export interface OddLotOrderSheetProps {
  isOpen: boolean;
  onClose: () => void;
  positions: PositionCardData[];
  onSubmitOddLotSell: (payload: {
    symbol: string;
    quantity: number;
    price: number;
  }) => void;
}

/**
 * Dedicated Gluestack Actionsheet for selling odd-lot shares (1-99 shares)
 * filtered automatically from portfolio positions.
 */
export function OddLotOrderSheet({
  isOpen,
  onClose,
  positions,
  onSubmitOddLotSell,
}: OddLotOrderSheetProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();

  const oddLotPositions = useMemo(
    () =>
      positions
        .map((p) => ({
          ...p,
          oddQty: p.availableQty % 100,
        }))
        .filter((p) => p.oddQty >= 1 && p.oddQty <= 99),
    [positions]
  );

  const [selectedSymbol, setSelectedSymbol] = useState<string | null>(null);

  const activePos =
    oddLotPositions.find((p) => p.symbol === selectedSymbol) ??
    oddLotPositions[0] ??
    null;

  const qtyCheck = activePos
    ? validateOrderQuantity(activePos.oddQty, 'ODD_LOT', activePos.exchange)
    : { valid: false };

  const estimate = activePos
    ? estimateOrderCosts({
        price: activePos.marketPrice,
        quantity: activePos.oddQty,
        side: 'SELL',
      })
    : null;

  return (
    <Actionsheet isOpen={isOpen} onClose={onClose}>
      <ActionsheetBackdrop />
      <ActionsheetContent
        style={{
          backgroundColor: tokens.bgSurface,
          borderTopColor: tokens.borderSubtle,
          borderTopWidth: 1,
          paddingBottom: 24,
        }}
      >
        <ActionsheetDragIndicatorWrapper>
          <ActionsheetDragIndicator />
        </ActionsheetDragIndicatorWrapper>

        <VStack className="w-full gap-3 px-2 pt-1">
          <VStack className="gap-0.5">
            <Text
              style={[
                typeScale.title,
                { color: tokens.textPrimary, fontWeight: '800' },
              ]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              Bán chứng khoán lô lẻ (1–99 CP)
            </Text>
            <Text
              style={[typeScale.caption, { color: tokens.textSecondary }]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              Tự động lọc các mã đang có số dư cổ phiếu lẻ khả dụng trong danh mục.
            </Text>
          </VStack>

          {oddLotPositions.length === 0 ? (
            <StateEmptyError
              mode="empty"
              title="Không có cổ phiếu lô lẻ"
              description="Danh mục hiện tại không có mã nào có số lượng lẻ từ 1–99 cổ phiếu."
            />
          ) : (
            <>
              <ActionsheetScrollView style={{ maxHeight: 240 }}>
                <VStack className="gap-2">
                  {oddLotPositions.map((pos) => {
                    const selected = activePos?.symbol === pos.symbol;
                    return (
                      <Pressable
                        key={pos.symbol}
                        onPress={() => setSelectedSymbol(pos.symbol)}
                        style={[
                          styles.posRow,
                          {
                            backgroundColor: selected
                              ? tokens.brandSoft
                              : tokens.bgElevated,
                            borderColor: selected
                              ? tokens.brand
                              : tokens.borderSubtle,
                          },
                        ]}
                      >
                        <HStack className="items-center gap-2 flex-1">
                          <Text
                            style={[
                              typeScale.subtitle,
                              { color: tokens.textPrimary, fontWeight: '800' },
                            ]}
                            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                          >
                            {pos.symbol}
                          </Text>
                          {pos.exchange ? (
                            <ExchangeTag exchange={pos.exchange} />
                          ) : null}
                        </HStack>

                        <VStack className="items-end">
                          <Text
                            style={[
                              typeScale.bodySmall,
                              tabularNumsStyle,
                              { color: marketColors.sellPrimary, fontWeight: '800' },
                            ]}
                            maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
                          >
                            {`${pos.oddQty} CP lẻ`}
                          </Text>
                          <Text
                            style={[
                              typeScale.micro,
                              tabularNumsStyle,
                              { color: tokens.textMuted },
                            ]}
                            maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
                          >
                            {`Giá TT: ${formatStockPrice(pos.marketPrice)}đ`}
                          </Text>
                        </VStack>
                      </Pressable>
                    );
                  })}
                </VStack>
              </ActionsheetScrollView>

              {activePos && estimate ? (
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
                      Giá trị bán ước tính
                    </Text>
                    <Text
                      style={[
                        typeScale.bodySmall,
                        tabularNumsStyle,
                        { color: tokens.textPrimary, fontWeight: '800' },
                      ]}
                      maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
                    >
                      {formatVndAmount(estimate.netTotal)}
                    </Text>
                  </HStack>
                </Box>
              ) : null}

              <HStack className="gap-2">
                <Button
                  variant="outline"
                  onPress={onClose}
                  style={{
                    flex: 1,
                    minHeight: touchTarget.minHeight,
                    borderColor: tokens.borderStrong,
                    borderRadius: radius.md,
                  }}
                >
                  <ButtonText
                    style={[typeScale.bodySmall, { color: tokens.textPrimary, fontWeight: '700' }]}
                    maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                  >
                    Đóng
                  </ButtonText>
                </Button>

                <Button
                  disabled={!activePos || !qtyCheck.valid}
                  onPress={() => {
                    if (!activePos || !qtyCheck.valid) return;
                    onSubmitOddLotSell({
                      symbol: activePos.symbol,
                      quantity: activePos.oddQty,
                      price: activePos.marketPrice,
                    });
                    onClose();
                  }}
                  style={{
                    flex: 2,
                    minHeight: touchTarget.minHeight,
                    backgroundColor: marketColors.sellPrimary,
                    borderRadius: radius.md,
                  }}
                >
                  <ButtonText
                    style={[typeScale.bodySmall, { color: '#FFFFFF', fontWeight: '800' }]}
                    maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                  >
                    {activePos
                      ? `Bán ${activePos.oddQty} CP ${activePos.symbol}`
                      : 'Xác nhận bán'}
                  </ButtonText>
                </Button>
              </HStack>
            </>
          )}
        </VStack>
      </ActionsheetContent>
    </Actionsheet>
  );
}

const styles = StyleSheet.create({
  posRow: {
    minHeight: touchTarget.minHeight + 8,
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  summaryBox: {
    borderRadius: radius.md,
    borderWidth: 1,
    padding: spacing.md,
  },
});
