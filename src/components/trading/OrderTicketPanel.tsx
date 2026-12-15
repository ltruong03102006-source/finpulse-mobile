import React, { useMemo, useState } from 'react';
import { StyleSheet } from 'react-native';

import { Box } from '../ui/box';
import { Button, ButtonText } from '../ui/button';
import { Card } from '../ui/card';
import { HStack } from '../ui/hstack';
import { Input, InputField } from '../ui/input';
import { Pressable } from '../ui/pressable';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { SwipeToConfirmButton } from '../motion/SwipeToConfirmButton';
import { SubAccountSwitcher } from '../shell/SubAccountSwitcher';
import { useMarketColors } from '../theme/marketColors';
import { radius, spacing, touchTarget, useSemanticTokens } from '../theme/tokens';
import {
  NUMERIC_FONT_MULTIPLIER,
  TEXT_FONT_MULTIPLIER,
  tabularNumsStyle,
  typeScale,
} from '../theme/typography';
import type {
  ExchangeCode,
  OrderSide,
  OrderType,
  SessionPhase,
  SubAccountItem,
} from '../types/uiModels';
import { formatStockPrice, formatVndAmount } from '../utils/format';
import {
  estimateOrderCosts,
  getValidOrderTypes,
  isPriceWithinBands,
  roundToValidTick,
  validateOrderQuantity,
  type FeeTaxConfig,
} from '../utils/vnMarketRules';
import { PriceStepInput } from './PriceStepInput';

export interface OrderSubmitPayload {
  symbol: string;
  side: OrderSide;
  orderType: OrderType;
  price: number;
  quantity: number;
  subAccountId: string;
}

export interface OrderTicketPanelProps {
  symbol: string;
  exchange: ExchangeCode;
  sessionPhase?: SessionPhase;
  refPrice: number;
  ceilPrice: number;
  floorPrice: number;
  buyingPowerVnd: number;
  sellableQty: number;
  subAccounts: SubAccountItem[];
  selectedSubAccountId: string;
  onSelectSubAccount: (id: string) => void;
  initialSide?: OrderSide;
  initialPrice?: number;
  useSwipeConfirm?: boolean;
  feeConfig?: FeeTaxConfig;
  onSubmitOrder: (payload: OrderSubmitPayload) => void;
}

const MARKET_ORDER_TYPES: OrderType[] = ['ATO', 'ATC', 'MP', 'MTL', 'MAK', 'MOK'];

/**
 * Full Vietnam equities order ticket panel integrating sub-account selection,
 * valid session order types, tick-size stepper, quick prices, % sizing, and fee/tax estimate.
 */
export function OrderTicketPanel({
  symbol,
  exchange,
  sessionPhase = 'CONTINUOUS',
  refPrice,
  ceilPrice,
  floorPrice,
  buyingPowerVnd,
  sellableQty,
  subAccounts,
  selectedSubAccountId,
  onSelectSubAccount,
  initialSide = 'BUY',
  initialPrice,
  useSwipeConfirm = true,
  feeConfig,
  onSubmitOrder,
}: OrderTicketPanelProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();

  const [side, setSide] = useState<OrderSide>(initialSide);
  const [price, setPrice] = useState<number>(initialPrice ?? refPrice);
  const [quantity, setQuantity] = useState<number>(100);
  const validOrderTypes = useMemo(
    () => getValidOrderTypes(exchange, sessionPhase),
    [exchange, sessionPhase]
  );
  const [orderType, setOrderType] = useState<OrderType>(
    validOrderTypes[0] ?? 'LO'
  );

  const isMarketPriceOrder = MARKET_ORDER_TYPES.includes(orderType);
  const effectivePrice = isMarketPriceOrder
    ? side === 'BUY'
      ? ceilPrice || refPrice
      : floorPrice || refPrice
    : price;

  const sideColor =
    side === 'BUY' ? marketColors.buyPrimary : marketColors.sellPrimary;

  const maxBuyQty = useMemo(() => {
    const unitPx = Math.max(1, effectivePrice);
    const raw = Math.floor(buyingPowerVnd / unitPx);
    return Math.floor(raw / 100) * 100;
  }, [buyingPowerVnd, effectivePrice]);

  const maxQty = side === 'BUY' ? maxBuyQty : Math.floor(sellableQty / 100) * 100;

  const applyRatio = (pct: number) => {
    const computed = Math.floor((maxQty * pct) / 100 / 100) * 100;
    setQuantity(Math.max(100, computed));
  };

  const qtyValidation = validateOrderQuantity(quantity, 'BOARD', exchange);
  const priceValid =
    isMarketPriceOrder || isPriceWithinBands(price, floorPrice, ceilPrice);
  const canSubmit = qtyValidation.valid && priceValid && quantity <= (side === 'BUY' ? Math.max(maxQty, 100) : sellableQty);

  const costs = useMemo(
    () =>
      estimateOrderCosts({
        price: effectivePrice,
        quantity,
        side,
        feeConfig,
      }),
    [effectivePrice, quantity, side, feeConfig]
  );

  const handleConfirm = () => {
    if (!canSubmit) return;
    onSubmitOrder({
      symbol,
      side,
      orderType,
      price: isMarketPriceOrder ? 0 : roundToValidTick(price, exchange),
      quantity,
      subAccountId: selectedSubAccountId,
    });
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
        {/* Buy / Sell Segmented Tabs (HStack + Pressable + Box) */}
        <HStack
          style={[
            styles.sideTabs,
            { backgroundColor: tokens.bgElevated, borderColor: tokens.borderSubtle },
          ]}
        >
          {(
            [
              { id: 'BUY', label: 'MUA', activeBg: marketColors.buyPrimary },
              { id: 'SELL', label: 'BÁN', activeBg: marketColors.sellPrimary },
            ] as const
          ).map((tab) => {
            const active = side === tab.id;
            return (
              <Pressable
                key={tab.id}
                onPress={() => setSide(tab.id)}
                style={[
                  styles.sideTabBtn,
                  active ? { backgroundColor: tab.activeBg } : undefined,
                ]}
              >
                <Box>
                  <Text
                    style={[
                      typeScale.bodySmall,
                      {
                        color: active ? '#FFFFFF' : tokens.textSecondary,
                        fontWeight: '800',
                      },
                    ]}
                    maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                  >
                    {tab.label}
                  </Text>
                </Box>
              </Pressable>
            );
          })}
        </HStack>

        {subAccounts.length > 0 ? (
          <SubAccountSwitcher
            accounts={subAccounts}
            selectedId={selectedSubAccountId}
            onSelect={onSelectSubAccount}
          />
        ) : null}

        {/* Order Type Selector */}
        <VStack className="gap-1">
          <Text
            style={[typeScale.caption, { color: tokens.textSecondary, fontWeight: '700' }]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            {`Loại lệnh (${exchange})`}
          </Text>
          <HStack className="flex-wrap gap-1.5">
            {validOrderTypes.map((ot) => {
              const active = orderType === ot;
              return (
                <Pressable
                  key={ot}
                  onPress={() => setOrderType(ot)}
                  style={[
                    styles.typeChip,
                    {
                      backgroundColor: active ? `${sideColor}22` : tokens.bgElevated,
                      borderColor: active ? sideColor : tokens.borderSubtle,
                    },
                  ]}
                >
                  <Text
                    style={[
                      typeScale.caption,
                      {
                        color: active ? sideColor : tokens.textSecondary,
                        fontWeight: '800',
                      },
                    ]}
                    maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                  >
                    {ot}
                  </Text>
                </Pressable>
              );
            })}
          </HStack>
        </VStack>

        {/* Price Step Input + Quick Price Chips */}
        <PriceStepInput
          value={isMarketPriceOrder ? 0 : price}
          onChange={setPrice}
          exchange={exchange}
          floorPrice={floorPrice}
          ceilPrice={ceilPrice}
          disabled={isMarketPriceOrder}
          label={isMarketPriceOrder ? `Khớp theo lệnh ${orderType}` : 'Giá đặt (đ)'}
        />

        <HStack className="gap-1.5">
          {[
            { label: 'Sàn', val: floorPrice, color: marketColors.floor, isMarket: false },
            { label: 'TC', val: refPrice, color: marketColors.ref, isMarket: false },
            { label: 'Trần', val: ceilPrice, color: marketColors.ceil, isMarket: false },
            { label: 'Thị trường', val: 0, color: tokens.brand, isMarket: true },
          ].map((btn) => (
            <Pressable
              key={btn.label}
              onPress={() => {
                if (btn.isMarket) {
                  const mktType = validOrderTypes.find((t) => t !== 'LO') ?? 'LO';
                  setOrderType(mktType);
                } else {
                  setOrderType('LO');
                  setPrice(btn.val);
                }
              }}
              style={[
                styles.quickPriceBtn,
                {
                  backgroundColor: tokens.bgElevated,
                  borderColor: tokens.borderSubtle,
                },
              ]}
            >
              <Text
                style={[typeScale.micro, { color: btn.color, fontWeight: '800' }]}
                numberOfLines={1}
                maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
              >
                {btn.label}
              </Text>
              {!btn.isMarket ? (
                <Text
                  style={[
                    typeScale.micro,
                    tabularNumsStyle,
                    { color: tokens.textSecondary, fontWeight: '600' },
                  ]}
                  numberOfLines={1}
                  maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
                >
                  {formatStockPrice(btn.val)}
                </Text>
              ) : null}
            </Pressable>
          ))}
        </HStack>

        {/* Quantity Input + % Quick Allocation */}
        <VStack className="gap-1.5">
          <HStack className="items-center justify-between">
            <Text
              style={[typeScale.caption, { color: tokens.textSecondary, fontWeight: '700' }]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              Khối lượng (lô 100)
            </Text>
            <Text
              style={[
                typeScale.micro,
                tabularNumsStyle,
                { color: tokens.textMuted, fontWeight: '600' },
              ]}
              maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
            >
              {side === 'BUY'
                ? `Tối đa: ${maxBuyQty.toLocaleString('en-US')} CP`
                : `Khả dụng: ${sellableQty.toLocaleString('en-US')} CP`}
            </Text>
          </HStack>

          <Input
            style={[
              styles.qtyInput,
              {
                backgroundColor: tokens.bgSurface,
                borderColor: qtyValidation.valid
                  ? tokens.borderSubtle
                  : marketColors.down,
              },
            ]}
          >
            <InputField
              value={quantity > 0 ? String(quantity) : ''}
              onChangeText={(t) => {
                const digits = t.replace(/[^0-9]/g, '');
                setQuantity(digits ? Number(digits) : 0);
              }}
              keyboardType="numeric"
              placeholder="100"
              placeholderTextColor={tokens.textMuted}
              style={[
                typeScale.input,
                tabularNumsStyle,
                { color: tokens.textPrimary, fontWeight: '800' },
              ]}
              maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
            />
          </Input>

          {!qtyValidation.valid && qtyValidation.reason ? (
            <Text
              style={[typeScale.micro, { color: marketColors.down }]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              {qtyValidation.reason}
            </Text>
          ) : null}

          <HStack className="gap-1.5">
            {[25, 50, 75, 100].map((pct) => (
              <Pressable
                key={pct}
                onPress={() => applyRatio(pct)}
                style={[
                  styles.pctChip,
                  {
                    backgroundColor: tokens.bgElevated,
                    borderColor: tokens.borderSubtle,
                  },
                ]}
              >
                <Text
                  style={[
                    typeScale.caption,
                    tabularNumsStyle,
                    { color: tokens.textPrimary, fontWeight: '700' },
                  ]}
                  maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
                >
                  {`${pct}%`}
                </Text>
              </Pressable>
            ))}
          </HStack>
        </VStack>

        {/* Estimated Order Cost Summary */}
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
              Giá trị lệnh
            </Text>
            <Text
              style={[
                typeScale.caption,
                tabularNumsStyle,
                { color: tokens.textPrimary, fontWeight: '700' },
              ]}
              maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
            >
              {formatVndAmount(costs.grossValue)}
            </Text>
          </HStack>

          <HStack className="items-center justify-between">
            <Text style={[typeScale.caption, { color: tokens.textSecondary }]}>
              {side === 'SELL' ? 'Phí GD + Thuế bán (ước tính)' : 'Phí GD (ước tính)'}
            </Text>
            <Text
              style={[
                typeScale.caption,
                tabularNumsStyle,
                { color: tokens.textSecondary, fontWeight: '600' },
              ]}
              maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
            >
              {formatVndAmount(costs.brokerageFee + costs.sellTax)}
            </Text>
          </HStack>

          <HStack className="items-center justify-between">
            <Text
              style={[
                typeScale.bodySmall,
                { color: tokens.textPrimary, fontWeight: '800' },
              ]}
            >
              {side === 'BUY' ? 'Tổng tiền cần có' : 'Tiền thu về ước tính'}
            </Text>
            <Text
              style={[
                typeScale.bodySmall,
                tabularNumsStyle,
                { color: sideColor, fontWeight: '800' },
              ]}
              maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
            >
              {formatVndAmount(costs.netTotal)}
            </Text>
          </HStack>
        </Box>

        {useSwipeConfirm ? (
          <SwipeToConfirmButton
            side={side}
            disabled={!canSubmit}
            label={`Trượt để ${side === 'BUY' ? 'MUA' : 'BÁN'} ${quantity.toLocaleString('en-US')} ${symbol}`}
            onConfirm={handleConfirm}
          />
        ) : (
          <Button
            disabled={!canSubmit}
            onPress={handleConfirm}
            style={{
              minHeight: touchTarget.minHeight + 4,
              backgroundColor: sideColor,
              borderRadius: radius.md,
              opacity: canSubmit ? 1 : 0.5,
            }}
          >
            <ButtonText
              style={[typeScale.bodySmall, { color: '#FFFFFF', fontWeight: '800' }]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              {`Đặt lệnh ${side === 'BUY' ? 'MUA' : 'BÁN'} ${symbol}`}
            </ButtonText>
          </Button>
        )}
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
  sideTabs: {
    borderRadius: radius.md,
    borderWidth: 1,
    padding: 3,
    gap: 4,
  },
  sideTabBtn: {
    flex: 1,
    minHeight: touchTarget.minHeight,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  typeChip: {
    minHeight: touchTarget.minHeight - 8,
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickPriceBtn: {
    flex: 1,
    minHeight: touchTarget.minHeight,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    paddingHorizontal: 4,
  },
  qtyInput: {
    minHeight: touchTarget.minHeight,
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
  },
  pctChip: {
    flex: 1,
    minHeight: touchTarget.minHeight - 6,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryBox: {
    borderRadius: radius.md,
    borderWidth: 1,
    padding: spacing.md,
    gap: spacing.xs + 2,
  },
});
