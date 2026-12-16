import { Calendar } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { StyleSheet } from 'react-native';

import { Badge, BadgeText } from '../ui/badge';
import { Box } from '../ui/box';
import { Card } from '../ui/card';
import { HStack } from '../ui/hstack';
import { Pressable } from '../ui/pressable';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { StateEmptyError } from '../shell/StateEmptyError';
import { useMarketColors } from '../theme/marketColors';
import { radius, spacing, touchTarget, useSemanticTokens } from '../theme/tokens';
import {
  NUMERIC_FONT_MULTIPLIER,
  TEXT_FONT_MULTIPLIER,
  tabularNumsStyle,
  typeScale,
} from '../theme/typography';
import type {
  CorporateCalendarEvent,
  CorporateEventKind,
} from '../types/uiModels';
import { formatDateVi, formatVndAmount } from '../utils/format';

export type { CorporateCalendarEvent, CorporateEventKind };

export interface CorporateActionCalendarProps {
  events: CorporateCalendarEvent[];
  monthLabel?: string;
  variant?: 'card' | 'flat';
  onSelectSymbol?: (symbol: string) => void;
}

const KIND_META: Record<
  CorporateEventKind,
  { label: string; tone: 'up' | 'brand' | 'ref' }
> = {
  CASH_DIVIDEND: { label: 'Cổ tức tiền', tone: 'up' },
  STOCK_DIVIDEND: { label: 'Cổ tức CP', tone: 'brand' },
  AGM: { label: 'ĐHĐCĐ', tone: 'ref' },
};

/**
 * Corporate action calendar showing ex-dividend dates, cash/stock dividends, and AGM events.
 */
export function CorporateActionCalendar({
  events,
  monthLabel = 'Lịch sự kiện doanh nghiệp',
  variant = 'card',
  onSelectSymbol,
}: CorporateActionCalendarProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();
  const [filter, setFilter] = useState<'ALL' | CorporateEventKind>('ALL');
  const isFlat = variant === 'flat';

  const filtered = useMemo(() => {
    const base =
      filter === 'ALL' ? events : events.filter((e) => e.kind === filter);
    return [...base].sort((a, b) => a.exDate.localeCompare(b.exDate));
  }, [events, filter]);

  const badgeColors = (tone: 'up' | 'brand' | 'ref') => {
    if (tone === 'up') return { fg: marketColors.up, bg: marketColors.upBg };
    if (tone === 'ref') return { fg: marketColors.ref, bg: marketColors.refBg };
    return { fg: tokens.brand, bg: tokens.brandSoft };
  };

  const body = (
    <VStack className="gap-3">
        <HStack className="items-center gap-2">
          <Calendar size={18} color={tokens.brand} />
          <Text
            style={[
              typeScale.subtitle,
              { color: tokens.textPrimary, fontWeight: '800' },
            ]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            {monthLabel}
          </Text>
        </HStack>

        <HStack className="flex-wrap gap-1.5">
          {(
            [
              { id: 'ALL', label: 'Tất cả' },
              { id: 'CASH_DIVIDEND', label: 'Cổ tức tiền' },
              { id: 'STOCK_DIVIDEND', label: 'Cổ tức CP' },
              { id: 'AGM', label: 'ĐHĐCĐ' },
            ] as const
          ).map((opt) => {
            const active = filter === opt.id;
            return (
              <Pressable
                key={opt.id}
                onPress={() => setFilter(opt.id)}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: active ? tokens.brandSoft : tokens.bgElevated,
                    borderColor: active ? tokens.brand : tokens.borderSubtle,
                  },
                ]}
              >
                <Text
                  style={[
                    typeScale.micro,
                    {
                      color: active ? tokens.brand : tokens.textSecondary,
                      fontWeight: '700',
                    },
                  ]}
                  maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                >
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </HStack>

        {filtered.length === 0 ? (
          <StateEmptyError
            mode="empty"
            title="Không có sự kiện"
            description="Chưa ghi nhận lịch GDKHQ, cổ tức hay ĐHĐCĐ phù hợp."
          />
        ) : (
          <VStack className={isFlat ? 'gap-0' : 'gap-2'}>
            {filtered.map((ev, idx) => {
              const meta = KIND_META[ev.kind];
              const col = badgeColors(meta.tone);
              return (
                <Pressable
                  key={ev.id}
                  onPress={() => onSelectSymbol?.(ev.symbol)}
                  style={[
                    isFlat ? styles.flatEventRow : styles.eventRow,
                    isFlat
                      ? {
                          borderBottomWidth:
                            idx < filtered.length - 1
                              ? StyleSheet.hairlineWidth
                              : 0,
                          borderBottomColor: tokens.borderSubtle,
                        }
                      : {
                          backgroundColor: tokens.bgElevated,
                          borderColor: tokens.borderSubtle,
                        },
                  ]}
                >
                  <Box
                    style={[
                      isFlat ? styles.flatDateBox : styles.dateBox,
                      isFlat
                        ? { borderRightColor: tokens.borderSubtle }
                        : {
                            backgroundColor: tokens.bgSurface,
                            borderColor: tokens.borderSubtle,
                          },
                    ]}
                  >
                    <Text
                      style={[
                        typeScale.micro,
                        tabularNumsStyle,
                        { color: tokens.brand, fontWeight: '800', textAlign: 'center' },
                      ]}
                      maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
                    >
                      {formatDateVi(ev.exDate)}
                    </Text>
                    <Text
                      style={[typeScale.micro, { color: tokens.textMuted, fontSize: 11 }]}
                      maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                    >
                      GDKHQ
                    </Text>
                  </Box>

                  <VStack className="flex-1 gap-1">
                    <HStack className="items-center justify-between gap-2">
                      <Text
                        style={[
                          typeScale.bodySmall,
                          { color: tokens.textPrimary, fontWeight: '800' },
                        ]}
                        maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                      >
                        {ev.symbol}
                      </Text>

                      <Badge
                        style={{
                          backgroundColor: col.bg,
                          borderRadius: radius.full,
                          paddingHorizontal: 8,
                          paddingVertical: 2,
                        }}
                      >
                        <BadgeText
                          style={[
                            typeScale.micro,
                            { color: col.fg, fontWeight: '700', textTransform: 'none' },
                          ]}
                          maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                        >
                          {meta.label}
                        </BadgeText>
                      </Badge>
                    </HStack>

                    <Text
                      style={[typeScale.caption, { color: tokens.textSecondary }]}
                      numberOfLines={2}
                      maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                    >
                      {ev.title}
                    </Text>

                    {ev.cashPerShare !== undefined ? (
                      <Text
                        style={[
                          typeScale.micro,
                          tabularNumsStyle,
                          { color: marketColors.up, fontWeight: '700' },
                        ]}
                        maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
                      >
                        {`Mức chi trả: ${formatVndAmount(ev.cashPerShare)}/CP`}
                      </Text>
                    ) : ev.stockRatio ? (
                      <Text
                        style={[
                          typeScale.micro,
                          tabularNumsStyle,
                          { color: tokens.brand, fontWeight: '700' },
                        ]}
                        maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
                      >
                        {`Tỷ lệ: ${ev.stockRatio}`}
                      </Text>
                    ) : null}
                  </VStack>
                </Pressable>
              );
            })}
          </VStack>
        )}
    </VStack>
  );

  if (isFlat) {
    return body;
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
      {body}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.xl,
    borderWidth: 1,
    padding: spacing.lg,
  },
  filterChip: {
    minHeight: touchTarget.minHeight - 10,
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eventRow: {
    borderRadius: radius.md,
    borderWidth: 1,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  flatEventRow: {
    paddingVertical: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  dateBox: {
    width: 78,
    paddingVertical: spacing.xs + 2,
    paddingHorizontal: spacing.xs,
    borderRadius: radius.sm,
    borderWidth: 1,
    alignItems: 'center',
  },
  flatDateBox: {
    width: 78,
    paddingRight: spacing.md,
    borderRightWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
  },
});
