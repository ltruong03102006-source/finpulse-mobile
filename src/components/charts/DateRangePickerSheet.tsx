import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  X,
} from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';

import { ModalBottomSheet } from '../layout/ModalBottomSheet';
import { Box } from '../ui/box';
import { Button, ButtonText } from '../ui/button';
import { HStack } from '../ui/hstack';
import { Pressable } from '../ui/pressable';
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
import type { ChartDateRangePreset, CustomDateRange } from './chartTypes';

export interface DateRangePresetOption {
  id: ChartDateRangePreset;
  label: string;
}

export interface DateRangePickerSheetProps {
  visible: boolean;
  onClose: () => void;
  activePreset?: ChartDateRangePreset | null;
  customRange?: CustomDateRange | null;
  maxDate?: Date;
  presets?: DateRangePresetOption[];
  onSelectPreset: (preset: ChartDateRangePreset) => void;
  onApplyCustomRange: (range: CustomDateRange) => void;
  onReset?: () => void;
}

export const DEFAULT_CHART_DATE_PRESETS: DateRangePresetOption[] = [
  { id: '1D', label: '1D' },
  { id: '5D', label: '5D' },
  { id: '1M', label: '1M' },
  { id: '3M', label: '3M' },
  { id: '6M', label: '6M' },
  { id: 'YTD', label: 'YTD' },
  { id: '1Y', label: '1Y' },
  { id: 'ALL', label: 'Tất cả' },
];

const WEEKDAY_LABELS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'] as const;
const QUICK_YEARS = [2020, 2021, 2022, 2023, 2024, 2025, 2026] as const;

function toYmd(year: number, monthIndex: number, day: number): string {
  const m = String(monthIndex + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

function dateToYmd(d: Date): string {
  return toYmd(d.getFullYear(), d.getMonth(), d.getDate());
}

function parseYmdParts(ymd: string): { year: number; monthIndex: number; day: number } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd);
  if (!m) return null;
  return {
    year: Number(m[1]),
    monthIndex: Number(m[2]) - 1,
    day: Number(m[3]),
  };
}

export function formatYmdDisplay(ymd: string | null): string {
  if (!ymd) return 'DD/MM/YYYY';
  const parts = parseYmdParts(ymd);
  if (!parts) return 'DD/MM/YYYY';
  return `${String(parts.day).padStart(2, '0')}/${String(parts.monthIndex + 1).padStart(2, '0')}/${parts.year}`;
}

export function formatYmdShortDisplay(ymd: string): string {
  const parts = parseYmdParts(ymd);
  if (!parts) return ymd;
  return `${String(parts.day).padStart(2, '0')}/${String(parts.monthIndex + 1).padStart(2, '0')}/${String(parts.year).slice(-2)}`;
}

interface CalendarCell {
  key: string;
  day: number | null;
  ymd: string | null;
}

function buildMonthCells(year: number, monthIndex: number): CalendarCell[] {
  const firstDay = new Date(year, monthIndex, 1);
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  // Convert Sunday=0..Saturday=6 into Monday-first index (0..6)
  const leadingEmpty = (firstDay.getDay() + 6) % 7;
  const cells: CalendarCell[] = [];

  for (let i = 0; i < leadingEmpty; i++) {
    cells.push({ key: `empty-pre-${i}`, day: null, ymd: null });
  }
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push({
      key: `day-${year}-${monthIndex}-${day}`,
      day,
      ymd: toYmd(year, monthIndex, day),
    });
  }
  const trailing = (7 - (cells.length % 7)) % 7;
  for (let i = 0; i < trailing; i++) {
    cells.push({ key: `empty-post-${i}`, day: null, ymd: null });
  }
  return cells;
}

/**
 * Shared self-contained Bottom Sheet for quick chart date presets + inline custom date-range calendar
 * using Gluestack primitives, relative imports, and Vietnam market theme tokens.
 */
export function DateRangePickerSheet({
  visible,
  onClose,
  activePreset = 'ALL',
  customRange = null,
  maxDate,
  presets = DEFAULT_CHART_DATE_PRESETS,
  onSelectPreset,
  onApplyCustomRange,
  onReset,
}: DateRangePickerSheetProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();

  const resolvedMaxDate = useMemo(() => maxDate ?? new Date(), [maxDate]);
  const maxYmd = useMemo(() => dateToYmd(resolvedMaxDate), [resolvedMaxDate]);
  const maxYear = resolvedMaxDate.getFullYear();
  const maxMonthIndex = resolvedMaxDate.getMonth();

  const [fromYmd, setFromYmd] = useState<string | null>(
    customRange?.fromDate ?? null
  );
  const [toYmdState, setToYmdState] = useState<string | null>(
    customRange?.toDate ?? null
  );
  const [activeField, setActiveField] = useState<'FROM' | 'TO'>('FROM');
  const [yearPickerOpen, setYearPickerOpen] = useState(false);

  const [viewYear, setViewYear] = useState<number>(maxYear);
  const [viewMonthIndex, setViewMonthIndex] = useState<number>(maxMonthIndex);

  useEffect(() => {
    if (!visible) return;
    setFromYmd(customRange?.fromDate ?? null);
    setToYmdState(customRange?.toDate ?? null);
    setActiveField(customRange?.fromDate && !customRange?.toDate ? 'TO' : 'FROM');
    setYearPickerOpen(false);
    const anchorParts = customRange?.toDate
      ? parseYmdParts(customRange.toDate)
      : customRange?.fromDate
        ? parseYmdParts(customRange.fromDate)
        : null;
    if (anchorParts) {
      setViewYear(anchorParts.year);
      setViewMonthIndex(anchorParts.monthIndex);
    } else {
      setViewYear(maxYear);
      setViewMonthIndex(maxMonthIndex);
    }
  }, [visible, customRange?.fromDate, customRange?.toDate, maxYear, maxMonthIndex]);

  const monthCells = useMemo(
    () => buildMonthCells(viewYear, viewMonthIndex),
    [viewYear, viewMonthIndex]
  );

  const weeks = useMemo(() => {
    const rows: CalendarCell[][] = [];
    for (let i = 0; i < monthCells.length; i += 7) {
      rows.push(monthCells.slice(i, i + 7));
    }
    return rows;
  }, [monthCells]);

  const canGoPrev = viewYear > 2020 || (viewYear === 2020 && viewMonthIndex > 0);
  const canGoNext =
    viewYear < maxYear || (viewYear === maxYear && viewMonthIndex < maxMonthIndex);

  const handlePrevMonth = () => {
    if (!canGoPrev) return;
    if (viewMonthIndex === 0) {
      setViewYear((y) => Math.max(2020, y - 1));
      setViewMonthIndex(11);
    } else {
      setViewMonthIndex((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (!canGoNext) return;
    if (viewMonthIndex === 11) {
      setViewYear((y) => Math.min(maxYear, y + 1));
      setViewMonthIndex(0);
    } else {
      setViewMonthIndex((m) => m + 1);
    }
  };

  const handleSelectDay = (clickedYmd: string) => {
    if (clickedYmd > maxYmd) return;

    if (activeField === 'FROM') {
      setFromYmd(clickedYmd);
      if (toYmdState && clickedYmd > toYmdState) {
        setToYmdState(null);
      }
      setActiveField('TO');
      return;
    }

    if (!fromYmd) {
      setFromYmd(clickedYmd);
      setActiveField('TO');
      return;
    }

    if (clickedYmd < fromYmd) {
      // Auto-swap when end date is earlier than start date
      setFromYmd(clickedYmd);
      setToYmdState(fromYmd);
    } else {
      setToYmdState(clickedYmd);
    }
  };

  const handleFocusField = (field: 'FROM' | 'TO') => {
    setActiveField(field);
    setYearPickerOpen(false);
    const target = field === 'FROM' ? fromYmd : toYmdState;
    const parts = target ? parseYmdParts(target) : null;
    if (parts) {
      setViewYear(parts.year);
      setViewMonthIndex(parts.monthIndex);
    }
  };

  const handleReset = () => {
    setFromYmd(null);
    setToYmdState(null);
    setActiveField('FROM');
    setYearPickerOpen(false);
    setViewYear(maxYear);
    setViewMonthIndex(maxMonthIndex);
    onReset?.();
    onClose();
  };

  const canApply = Boolean(fromYmd && toYmdState && fromYmd <= toYmdState);

  return (
    <ModalBottomSheet visible={visible} onClose={onClose} maxHeight="90%">
      <VStack className="gap-3 pt-1">
        {/* Header */}
        <HStack className="items-center justify-between gap-2">
          <HStack className="items-center gap-2 flex-1">
            <Calendar size={18} color={tokens.brand} />
            <Text
              style={[
                typeScale.subtitle,
                { color: tokens.textPrimary, fontWeight: '800' },
              ]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              Phạm vi Ngày hiển thị
            </Text>
          </HStack>
          <Pressable
            onPress={onClose}
            style={[
              styles.closeBtn,
              {
                backgroundColor: tokens.bgElevated,
                borderColor: tokens.borderSubtle,
              },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Đóng"
          >
            <X size={17} color={tokens.textPrimary} />
          </Pressable>
        </HStack>

        <ScrollView
          style={styles.scrollBody}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <VStack className="gap-3.5 pb-1">
            {/* Phần 1 — Chọn nhanh */}
            <VStack className="gap-1.5">
              <Text
                style={[
                  typeScale.micro,
                  { color: tokens.textMuted, fontWeight: '700', letterSpacing: 0.4 },
                ]}
                maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
              >
                CHỌN NHANH
              </Text>
              <HStack className="flex-wrap gap-2">
                {presets.map((opt) => {
                  const active = !customRange && activePreset === opt.id;
                  return (
                    <Pressable
                      key={opt.id}
                      onPress={() => {
                        onSelectPreset(opt.id);
                        onClose();
                      }}
                      style={[
                        styles.presetBtn,
                        {
                          backgroundColor: active
                            ? tokens.brand
                            : tokens.bgElevated,
                          borderColor: active
                            ? tokens.brand
                            : tokens.borderSubtle,
                        },
                      ]}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                    >
                      <Text
                        style={[
                          typeScale.caption,
                          tabularNumsStyle,
                          {
                            color: active ? '#FFFFFF' : tokens.textPrimary,
                            fontWeight: active ? '800' : '700',
                          },
                        ]}
                        maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
                      >
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </HStack>
            </VStack>

            <Box
              style={[styles.divider, { backgroundColor: tokens.borderSubtle }]}
            />

            {/* Phần 2 — Khoảng thời gian tùy chỉnh */}
            <VStack className="gap-2.5">
              <Text
                style={[
                  typeScale.micro,
                  { color: tokens.textMuted, fontWeight: '700', letterSpacing: 0.4 },
                ]}
                maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
              >
                KHOẢNG THỜI GIAN TÙY CHỈNH
              </Text>

              {/* 2 ô trạng thái Từ ngày - Đến ngày */}
              <HStack className="gap-2">
                <Pressable
                  onPress={() => handleFocusField('FROM')}
                  style={[
                    styles.dateBox,
                    {
                      backgroundColor:
                        activeField === 'FROM'
                          ? tokens.brandSoft
                          : tokens.bgElevated,
                      borderColor:
                        activeField === 'FROM'
                          ? tokens.brand
                          : tokens.borderSubtle,
                      borderWidth: activeField === 'FROM' ? 1.5 : 1,
                    },
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel="Chọn ngày bắt đầu"
                >
                  <Text
                    style={[
                      typeScale.micro,
                      { color: tokens.textMuted, fontWeight: '600' },
                    ]}
                    maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                  >
                    Từ ngày
                  </Text>
                  <Text
                    style={[
                      typeScale.bodySmall,
                      tabularNumsStyle,
                      {
                        color: fromYmd
                          ? tokens.textPrimary
                          : tokens.textMuted,
                        fontWeight: '700',
                      },
                    ]}
                    numberOfLines={1}
                    maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
                  >
                    {formatYmdDisplay(fromYmd)}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => handleFocusField('TO')}
                  style={[
                    styles.dateBox,
                    {
                      backgroundColor:
                        activeField === 'TO'
                          ? tokens.brandSoft
                          : tokens.bgElevated,
                      borderColor:
                        activeField === 'TO'
                          ? tokens.brand
                          : tokens.borderSubtle,
                      borderWidth: activeField === 'TO' ? 1.5 : 1,
                    },
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel="Chọn ngày kết thúc"
                >
                  <Text
                    style={[
                      typeScale.micro,
                      { color: tokens.textMuted, fontWeight: '600' },
                    ]}
                    maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                  >
                    Đến ngày
                  </Text>
                  <Text
                    style={[
                      typeScale.bodySmall,
                      tabularNumsStyle,
                      {
                        color: toYmdState
                          ? tokens.textPrimary
                          : tokens.textMuted,
                        fontWeight: '700',
                      },
                    ]}
                    numberOfLines={1}
                    maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
                  >
                    {formatYmdDisplay(toYmdState)}
                  </Text>
                </Pressable>
              </HStack>

              {/* Inline Calendar Grid */}
              <Box
                style={[
                  styles.calendarCard,
                  {
                    backgroundColor: tokens.bgElevated,
                    borderColor: tokens.borderSubtle,
                  },
                ]}
              >
                {/* Thanh điều hướng Tháng / Năm */}
                <HStack className="items-center justify-between pb-2">
                  <Pressable
                    disabled={!canGoPrev}
                    onPress={handlePrevMonth}
                    style={[
                      styles.navArrowBtn,
                      { opacity: canGoPrev ? 1 : 0.3 },
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel="Tháng trước"
                  >
                    <ChevronLeft size={18} color={tokens.textPrimary} />
                  </Pressable>

                  <Pressable
                    onPress={() => setYearPickerOpen((v) => !v)}
                    style={[
                      styles.monthYearBtn,
                      {
                        backgroundColor: yearPickerOpen
                          ? tokens.brandSoft
                          : tokens.bgSurface,
                        borderColor: yearPickerOpen
                          ? tokens.brand
                          : tokens.borderSubtle,
                      },
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel="Chọn nhanh năm"
                  >
                    <Text
                      style={[
                        typeScale.bodySmall,
                        tabularNumsStyle,
                        {
                          color: yearPickerOpen
                            ? tokens.brand
                            : tokens.textPrimary,
                          fontWeight: '800',
                        },
                      ]}
                      maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
                    >
                      {`Tháng ${String(viewMonthIndex + 1).padStart(2, '0')} / ${viewYear}`}
                    </Text>
                  </Pressable>

                  <Pressable
                    disabled={!canGoNext}
                    onPress={handleNextMonth}
                    style={[
                      styles.navArrowBtn,
                      { opacity: canGoNext ? 1 : 0.3 },
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel="Tháng sau"
                  >
                    <ChevronRight size={18} color={tokens.textPrimary} />
                  </Pressable>
                </HStack>

                {yearPickerOpen ? (
                  <HStack className="flex-wrap gap-2 py-2">
                    {QUICK_YEARS.filter((yr) => yr <= maxYear).map((yr) => {
                      const active = yr === viewYear;
                      return (
                        <Pressable
                          key={yr}
                          onPress={() => {
                            setViewYear(yr);
                            if (yr === maxYear && viewMonthIndex > maxMonthIndex) {
                              setViewMonthIndex(maxMonthIndex);
                            }
                            setYearPickerOpen(false);
                          }}
                          style={[
                            styles.yearChip,
                            {
                              backgroundColor: active
                                ? tokens.brand
                                : tokens.bgSurface,
                              borderColor: active
                                ? tokens.brand
                                : tokens.borderSubtle,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              typeScale.caption,
                              tabularNumsStyle,
                              {
                                color: active ? '#FFFFFF' : tokens.textPrimary,
                                fontWeight: '700',
                              },
                            ]}
                            maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
                          >
                            {String(yr)}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </HStack>
                ) : (
                  <VStack className="gap-1">
                    {/* Header thứ T2 - CN */}
                    <HStack className="w-full">
                      {WEEKDAY_LABELS.map((wd) => (
                        <Box key={wd} style={styles.dayCellHeader}>
                          <Text
                            style={[
                              typeScale.micro,
                              { color: tokens.textMuted, fontWeight: '700' },
                            ]}
                            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                          >
                            {wd}
                          </Text>
                        </Box>
                      ))}
                    </HStack>

                    {/* Lưới ngày 7 cột */}
                    {weeks.map((row, rowIdx) => (
                      <HStack key={`wk-${rowIdx}`} className="w-full">
                        {row.map((cell) => {
                          if (!cell.day || !cell.ymd) {
                            return <Box key={cell.key} style={styles.dayCell} />;
                          }
                          const isFuture = cell.ymd > maxYmd;
                          const isStart = fromYmd === cell.ymd;
                          const isEnd = toYmdState === cell.ymd;
                          const isEdge = isStart || isEnd;
                          const isInRange = Boolean(
                            fromYmd &&
                              toYmdState &&
                              cell.ymd > fromYmd &&
                              cell.ymd < toYmdState
                          );

                          return (
                            <Pressable
                              key={cell.key}
                              disabled={isFuture}
                              onPress={() => handleSelectDay(cell.ymd as string)}
                              style={[
                                styles.dayCell,
                                {
                                  backgroundColor: isEdge
                                    ? tokens.brand
                                    : isInRange
                                      ? tokens.brandSoft
                                      : 'transparent',
                                  borderRadius: isEdge
                                    ? radius.md
                                    : isInRange
                                      ? 4
                                      : radius.md,
                                  opacity: isFuture ? 0.28 : 1,
                                },
                              ]}
                              accessibilityRole="button"
                              accessibilityState={{
                                selected: isEdge,
                                disabled: isFuture,
                              }}
                            >
                              <Text
                                style={[
                                  typeScale.caption,
                                  tabularNumsStyle,
                                  {
                                    color: isEdge
                                      ? '#FFFFFF'
                                      : isInRange
                                        ? tokens.brand
                                        : cell.ymd === maxYmd
                                          ? marketColors.up
                                          : tokens.textPrimary,
                                    fontWeight:
                                      isEdge || isInRange ? '800' : '600',
                                  },
                                ]}
                                maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
                              >
                                {String(cell.day)}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </HStack>
                    ))}
                  </VStack>
                )}
              </Box>
            </VStack>
          </VStack>
        </ScrollView>

        {/* Phần 3 — Thanh hành động đáy */}
        <HStack className="gap-2.5 pt-1">
          <Button
            variant="outline"
            onPress={handleReset}
            style={[
              styles.footerBtn,
              {
                borderColor: tokens.borderSubtle,
                backgroundColor: tokens.bgElevated,
              },
            ]}
          >
            <RotateCcw size={15} color={tokens.textSecondary} />
            <ButtonText
              style={[
                typeScale.bodySmall,
                { color: tokens.textPrimary, fontWeight: '700' },
              ]}
            >
              Đặt lại
            </ButtonText>
          </Button>

          <Button
            isDisabled={!canApply}
            onPress={() => {
              if (!fromYmd || !toYmdState) return;
              onApplyCustomRange({
                fromDate: fromYmd,
                toDate: toYmdState,
              });
              onClose();
            }}
            style={[
              styles.footerBtn,
              {
                backgroundColor: canApply ? tokens.brand : tokens.bgElevated,
                borderColor: canApply ? tokens.brand : tokens.borderSubtle,
                borderWidth: 1,
                opacity: canApply ? 1 : 0.5,
              },
            ]}
          >
            <ButtonText
              style={[
                typeScale.bodySmall,
                {
                  color: canApply ? '#FFFFFF' : tokens.textMuted,
                  fontWeight: '800',
                },
              ]}
            >
              Áp dụng
            </ButtonText>
          </Button>
        </HStack>
      </VStack>
    </ModalBottomSheet>
  );
}

const styles = StyleSheet.create({
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollBody: {
    maxHeight: 430,
  },
  presetBtn: {
    minWidth: 66,
    flexGrow: 1,
    minHeight: 38,
    paddingHorizontal: spacing.sm + 2,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    width: '100%',
  },
  dateBox: {
    flex: 1,
    minHeight: 52,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.md,
    justifyContent: 'center',
    gap: 2,
  },
  calendarCard: {
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.sm + 2,
  },
  navArrowBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthYearBtn: {
    minHeight: 34,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  yearChip: {
    width: '23%',
    minHeight: 38,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCellHeader: {
    flex: 1,
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCell: {
    flex: 1,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerBtn: {
    flex: 1,
    minHeight: touchTarget.minHeight + 2,
    borderRadius: radius.md,
  },
});
