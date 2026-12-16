import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  X,
} from 'lucide-react-native';
import React, {
  type ComponentRef,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ModalBottomSheet } from '../layout/ModalBottomSheet';
import { Box } from '../ui/box';
import { HStack } from '../ui/hstack';
import { Pressable } from '../ui/pressable';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { radius, spacing, useSemanticTokens } from '../theme/tokens';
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

type ExpandedPicker = 'startDate' | 'startTime' | 'endDate' | 'endTime' | null;

const WEEKDAY_LABELS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'] as const;
const QUICK_YEARS = [2020, 2021, 2022, 2023, 2024, 2025, 2026] as const;
const HOURS = Array.from({ length: 24 }, (_, i) => i);
const MINUTES = Array.from({ length: 60 }, (_, i) => i);

const WHEEL_ITEM_HEIGHT = 38;
const WHEEL_VISIBLE_ROWS = 5;
const WHEEL_CONTAINER_HEIGHT = WHEEL_ITEM_HEIGHT * WHEEL_VISIBLE_ROWS;
const WHEEL_PADDING = WHEEL_ITEM_HEIGHT * 2;

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function toYmd(year: number, monthIndex: number, day: number): string {
  return `${year}-${pad2(monthIndex + 1)}-${pad2(day)}`;
}

function dateToYmd(d: Date): string {
  return toYmd(d.getFullYear(), d.getMonth(), d.getDate());
}

function parseYmdParts(
  ymd: string
): { year: number; monthIndex: number; day: number } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd);
  if (!m) return null;
  return {
    year: Number(m[1]),
    monthIndex: Number(m[2]) - 1,
    day: Number(m[3]),
  };
}

function parseHhmm(hhmm?: string | null): { hour: number; minute: number } {
  const m = /^(\d{1,2}):(\d{2})$/.exec((hhmm ?? '').trim());
  if (!m) return { hour: 9, minute: 0 };
  const h = Math.max(0, Math.min(23, Number(m[1])));
  const min = Math.max(0, Math.min(59, Number(m[2])));
  return { hour: h, minute: min };
}

function formatHhmm(hour: number, minute: number): string {
  return `${pad2(hour)}:${pad2(minute)}`;
}

function toDateTimeMs(ymd: string, hhmm: string): number {
  const parts = parseYmdParts(ymd);
  const t = parseHhmm(hhmm);
  if (!parts) return Date.now();
  return new Date(
    parts.year,
    parts.monthIndex,
    parts.day,
    t.hour,
    t.minute,
    0,
    0
  ).getTime();
}

export function formatYmdDisplay(ymd: string | null): string {
  if (!ymd) return 'DD/MM/YYYY';
  const parts = parseYmdParts(ymd);
  if (!parts) return 'DD/MM/YYYY';
  return `${pad2(parts.day)}/${pad2(parts.monthIndex + 1)}/${parts.year}`;
}

export function formatYmdShortDisplay(ymd: string): string {
  const parts = parseYmdParts(ymd);
  if (!parts) return ymd;
  return `${pad2(parts.day)}/${pad2(parts.monthIndex + 1)}/${String(parts.year).slice(-2)}`;
}

export function formatIosDatePill(ymd: string): string {
  const parts = parseYmdParts(ymd);
  if (!parts) return ymd;
  return `${parts.day} Th${parts.monthIndex + 1}, ${parts.year}`;
}

export function formatCustomRangeTriggerLabel(range: CustomDateRange): string {
  const f = parseYmdParts(range.fromDate);
  const t = parseYmdParts(range.toDate);
  if (!f || !t) {
    return `${formatYmdShortDisplay(range.fromDate)} - ${formatYmdShortDisplay(range.toDate)}`;
  }
  const fDate = `${pad2(f.day)}/${pad2(f.monthIndex + 1)}`;
  const tDate = `${pad2(t.day)}/${pad2(t.monthIndex + 1)}`;
  const isDefaultMarketHours =
    (!range.fromTime || range.fromTime === '09:00') &&
    (!range.toTime || range.toTime === '15:00');
  if (isDefaultMarketHours) {
    return f.year === t.year
      ? `${fDate} - ${tDate}`
      : `${formatYmdShortDisplay(range.fromDate)} - ${formatYmdShortDisplay(range.toDate)}`;
  }
  if (range.fromDate === range.toDate) {
    return `${fDate} ${range.fromTime ?? '09:00'}-${range.toTime ?? '15:00'}`;
  }
  return `${fDate} ${range.fromTime ?? '09:00'} - ${tDate} ${range.toTime ?? '15:00'}`;
}

interface CalendarCell {
  key: string;
  day: number | null;
  ymd: string | null;
}

function buildMonthCells(year: number, monthIndex: number): CalendarCell[] {
  const firstDay = new Date(year, monthIndex, 1);
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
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

interface WheelColumnProps {
  values: readonly number[];
  selectedValue: number;
  onSelect: (value: number) => void;
  accessibilityPrefix: string;
}

function WheelColumn({
  values,
  selectedValue,
  onSelect,
  accessibilityPrefix,
}: WheelColumnProps) {
  const tokens = useSemanticTokens();
  const scrollRef = useRef<ComponentRef<typeof ScrollView> | null>(null);
  const activeIdxRef = useRef(selectedValue);

  useEffect(() => {
    activeIdxRef.current = selectedValue;
    const timer = setTimeout(() => {
      scrollRef.current?.scrollTo({
        y: selectedValue * WHEEL_ITEM_HEIGHT,
        animated: false,
      });
    }, 16);
    return () => clearTimeout(timer);
  }, [selectedValue]);

  const commitOffset = useCallback(
    (offsetY: number) => {
      const idx = Math.max(
        0,
        Math.min(values.length - 1, Math.round(offsetY / WHEEL_ITEM_HEIGHT))
      );
      if (idx !== activeIdxRef.current) {
        activeIdxRef.current = idx;
        onSelect(values[idx]);
      }
    },
    [onSelect, values]
  );

  const handleMomentumEnd = (ev: NativeSyntheticEvent<NativeScrollEvent>) => {
    commitOffset(ev.nativeEvent.contentOffset.y);
  };

  const handleDragEnd = (ev: NativeSyntheticEvent<NativeScrollEvent>) => {
    const vy = Math.abs(ev.nativeEvent.velocity?.y ?? 0);
    if (vy < 0.08) {
      commitOffset(ev.nativeEvent.contentOffset.y);
    }
  };

  return (
    <View style={styles.wheelCol}>
      <ScrollView
        ref={scrollRef}
        nestedScrollEnabled
        showsVerticalScrollIndicator={false}
        snapToInterval={WHEEL_ITEM_HEIGHT}
        decelerationRate="fast"
        contentContainerStyle={{ paddingVertical: WHEEL_PADDING }}
        onMomentumScrollEnd={handleMomentumEnd}
        onScrollEndDrag={handleDragEnd}
      >
        {values.map((val, idx) => {
          const isSelected = val === selectedValue;
          return (
            <Pressable
              key={val}
              onPress={() => {
                activeIdxRef.current = idx;
                scrollRef.current?.scrollTo({
                  y: idx * WHEEL_ITEM_HEIGHT,
                  animated: true,
                });
                onSelect(val);
              }}
              style={styles.wheelItem}
              accessibilityRole="button"
              accessibilityLabel={`${accessibilityPrefix} ${pad2(val)}`}
              accessibilityState={{ selected: isSelected }}
            >
              <Text
                style={[
                  tabularNumsStyle,
                  {
                    fontSize: isSelected ? 19 : 15,
                    lineHeight: 24,
                    color: isSelected ? tokens.brand : tokens.textMuted,
                    fontWeight: isSelected ? '800' : '500',
                  },
                ]}
                maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
              >
                {pad2(val)}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

/**
 * iOS Calendar style Chart Date & Time Range Picker bottom sheet.
 * Top: 2-row inline accordion (Bắt đầu / Kết thúc with Date pill & HH:mm wheel pill).
 * Bottom: Compact CHỌN NHANH chips with inline Đặt lại button and instant auto-apply.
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
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const scrollMaxHeight = Math.max(220, Math.round(windowHeight * 0.85) - 210);

  const resolvedMaxDate = useMemo(() => maxDate ?? new Date(), [maxDate]);
  const maxYmd = useMemo(() => dateToYmd(resolvedMaxDate), [resolvedMaxDate]);
  const todayYmd = useMemo(() => dateToYmd(new Date()), []);
  const maxYear = resolvedMaxDate.getFullYear();
  const maxMonthIndex = resolvedMaxDate.getMonth();
  const maxTimestampMs = resolvedMaxDate.getTime();

  const getDefaultEndTime = useCallback(() => {
    const now = resolvedMaxDate;
    const h = now.getHours();
    const m = now.getMinutes();
    const endMinutes = h * 60 + m;
    if (maxYmd === todayYmd && endMinutes < 15 * 60) {
      return formatHhmm(h, m);
    }
    return '15:00';
  }, [resolvedMaxDate, maxYmd, todayYmd]);

  const [fromYmd, setFromYmd] = useState<string>(
    customRange?.fromDate ?? maxYmd
  );
  const [fromTime, setFromTime] = useState<string>(
    customRange?.fromTime ?? '09:00'
  );
  const [toYmdState, setToYmdState] = useState<string>(
    customRange?.toDate ?? maxYmd
  );
  const [toTime, setToTime] = useState<string>(
    customRange?.toTime ?? getDefaultEndTime()
  );

  const [expanded, setExpanded] = useState<ExpandedPicker>('startDate');
  const [yearPickerOpen, setYearPickerOpen] = useState(false);
  const [validationNotice, setValidationNotice] = useState<string | null>(null);

  const [viewYear, setViewYear] = useState<number>(maxYear);
  const [viewMonthIndex, setViewMonthIndex] = useState<number>(maxMonthIndex);

  useEffect(() => {
    if (!visible) return;
    const initFromDate = customRange?.fromDate ?? maxYmd;
    const initToDate = customRange?.toDate ?? maxYmd;
    const initFromTime = customRange?.fromTime ?? '09:00';
    const initToTime = customRange?.toTime ?? getDefaultEndTime();

    setFromYmd(initFromDate);
    setFromTime(initFromTime);
    setToYmdState(initToDate);
    setToTime(initToTime);
    setValidationNotice(null);
    setYearPickerOpen(false);
    setExpanded((prev) => prev ?? 'startDate');

    const anchorParts = parseYmdParts(initFromDate);
    if (anchorParts) {
      setViewYear(anchorParts.year);
      setViewMonthIndex(anchorParts.monthIndex);
    } else {
      setViewYear(maxYear);
      setViewMonthIndex(maxMonthIndex);
    }
  }, [
    visible,
    customRange?.fromDate,
    customRange?.toDate,
    customRange?.fromTime,
    customRange?.toTime,
    maxYmd,
    maxYear,
    maxMonthIndex,
    getDefaultEndTime,
  ]);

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

  const canGoPrev =
    viewYear > 2020 || (viewYear === 2020 && viewMonthIndex > 0);
  const canGoNext =
    viewYear < maxYear ||
    (viewYear === maxYear && viewMonthIndex < maxMonthIndex);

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

  const commitValidatedRange = useCallback(
    (
      nextFromDate: string,
      nextFromTime: string,
      nextToDate: string,
      nextToTime: string,
      editedSide: 'start' | 'end'
    ) => {
      let fDate = nextFromDate;
      let fTime = nextFromTime;
      let tDate = nextToDate;
      let tTime = nextToTime;
      let notice: string | null = null;

      // Clamp against maxTimestampMs (cannot exceed latest allowed timestamp)
      if (toDateTimeMs(fDate, fTime) > maxTimestampMs) {
        fDate = maxYmd;
        fTime = formatHhmm(
          resolvedMaxDate.getHours(),
          resolvedMaxDate.getMinutes()
        );
        notice = 'Đã giới hạn Bắt đầu theo thời điểm hiện tại.';
      }
      if (toDateTimeMs(tDate, tTime) > maxTimestampMs) {
        tDate = maxYmd;
        tTime = formatHhmm(
          resolvedMaxDate.getHours(),
          resolvedMaxDate.getMinutes()
        );
        notice = 'Đã giới hạn Kết thúc theo thời điểm hiện tại.';
      }

      // Ensure start <= end
      if (toDateTimeMs(fDate, fTime) > toDateTimeMs(tDate, tTime)) {
        if (editedSide === 'start') {
          tDate = fDate;
          tTime = fTime;
          notice = 'Đã tự động điều chỉnh Kết thúc theo mốc Bắt đầu.';
        } else {
          fDate = tDate;
          fTime = tTime;
          notice = 'Đã tự động điều chỉnh Bắt đầu theo mốc Kết thúc.';
        }
      }

      setFromYmd(fDate);
      setFromTime(fTime);
      setToYmdState(tDate);
      setToTime(tTime);
      setValidationNotice(notice);

      onApplyCustomRange({
        fromDate: fDate,
        toDate: tDate,
        fromTime: fTime,
        toTime: tTime,
        fromDateTime: `${fDate}T${fTime}:00+07:00`,
        toDateTime: `${tDate}T${tTime}:59+07:00`,
      });
    },
    [maxTimestampMs, maxYmd, resolvedMaxDate, onApplyCustomRange]
  );

  const toggleSection = (target: Exclude<ExpandedPicker, null>) => {
    setYearPickerOpen(false);
    setExpanded((prev) => {
      const next = prev === target ? null : target;
      if (next === 'startDate') {
        const p = parseYmdParts(fromYmd);
        if (p) {
          setViewYear(p.year);
          setViewMonthIndex(p.monthIndex);
        }
      } else if (next === 'endDate') {
        const p = parseYmdParts(toYmdState);
        if (p) {
          setViewYear(p.year);
          setViewMonthIndex(p.monthIndex);
        }
      }
      return next;
    });
  };

  const handleCalendarDayPress = (
    clickedYmd: string,
    targetSide: 'start' | 'end'
  ) => {
    if (clickedYmd > maxYmd) return;
    if (targetSide === 'start') {
      commitValidatedRange(clickedYmd, fromTime, toYmdState, toTime, 'start');
    } else {
      commitValidatedRange(fromYmd, fromTime, clickedYmd, toTime, 'end');
    }
  };

  const handleTimeChange = (
    targetSide: 'start' | 'end',
    hour: number,
    minute: number
  ) => {
    const hhmm = formatHhmm(hour, minute);
    if (targetSide === 'start') {
      commitValidatedRange(fromYmd, hhmm, toYmdState, toTime, 'start');
    } else {
      commitValidatedRange(fromYmd, fromTime, toYmdState, hhmm, 'end');
    }
  };

  const handleReset = () => {
    const defEnd = getDefaultEndTime();
    setFromYmd(maxYmd);
    setFromTime('09:00');
    setToYmdState(maxYmd);
    setToTime(defEnd);
    setValidationNotice(null);
    setYearPickerOpen(false);
    setViewYear(maxYear);
    setViewMonthIndex(maxMonthIndex);
    onReset?.();
  };

  const renderInlineCalendar = (side: 'start' | 'end') => {
    const activeDayYmd = side === 'start' ? fromYmd : toYmdState;
    return (
      <View style={styles.inlineAccordionBody}>
        <HStack className="items-center justify-between pb-2">
          <Pressable
            onPress={() => setYearPickerOpen((v) => !v)}
            style={styles.monthHeaderBtn}
            accessibilityRole="button"
            accessibilityLabel="Chọn nhanh năm"
          >
            <Text
              style={[
                typeScale.bodySmall,
                tabularNumsStyle,
                {
                  color: yearPickerOpen ? tokens.brand : tokens.textPrimary,
                  fontWeight: '800',
                },
              ]}
              maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
            >
              {`Tháng ${pad2(viewMonthIndex + 1)} / ${viewYear}`}
            </Text>
            <ChevronRight
              size={14}
              color={yearPickerOpen ? tokens.brand : tokens.textSecondary}
              style={{ transform: [{ rotate: yearPickerOpen ? '90deg' : '0deg' }] }}
            />
          </Pressable>

          <HStack className="items-center gap-1">
            <Pressable
              disabled={!canGoPrev}
              onPress={handlePrevMonth}
              hitSlop={6}
              style={[styles.navArrowBtn, { opacity: canGoPrev ? 1 : 0.28 }]}
              accessibilityRole="button"
              accessibilityLabel="Tháng trước"
            >
              <ChevronLeft size={18} color={tokens.brand} />
            </Pressable>
            <Pressable
              disabled={!canGoNext}
              onPress={handleNextMonth}
              hitSlop={6}
              style={[styles.navArrowBtn, { opacity: canGoNext ? 1 : 0.28 }]}
              accessibilityRole="button"
              accessibilityLabel="Tháng sau"
            >
              <ChevronRight size={18} color={tokens.brand} />
            </Pressable>
          </HStack>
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
                      backgroundColor: active ? tokens.brand : tokens.bgElevated,
                      borderColor: active ? tokens.brand : tokens.borderSubtle,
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

            {weeks.map((row, rowIdx) => (
              <HStack key={`wk-${rowIdx}`} className="w-full">
                {row.map((cell) => {
                  if (!cell.day || !cell.ymd) {
                    return <Box key={cell.key} style={styles.dayCellWrap} />;
                  }
                  const isFuture = cell.ymd > maxYmd;
                  const isPrimarySelected = activeDayYmd === cell.ymd;
                  const isBoundary =
                    fromYmd === cell.ymd || toYmdState === cell.ymd;
                  const isInRange =
                    Boolean(customRange) &&
                    cell.ymd > fromYmd &&
                    cell.ymd < toYmdState;
                  const isTodayMark = cell.ymd === todayYmd || cell.ymd === maxYmd;

                  return (
                    <Pressable
                      key={cell.key}
                      disabled={isFuture}
                      onPress={() =>
                        handleCalendarDayPress(cell.ymd as string, side)
                      }
                      style={[
                        styles.dayCellWrap,
                        {
                          backgroundColor: isInRange
                            ? tokens.brandSoft
                            : 'transparent',
                          opacity: isFuture ? 0.28 : 1,
                        },
                      ]}
                      accessibilityRole="button"
                      accessibilityState={{
                        selected: isPrimarySelected,
                        disabled: isFuture,
                      }}
                    >
                      <View
                        style={[
                          styles.dayCircle,
                          isPrimarySelected
                            ? { backgroundColor: tokens.brand }
                            : isBoundary
                              ? {
                                  backgroundColor: tokens.brandSoft,
                                  borderWidth: 1,
                                  borderColor: tokens.brand,
                                }
                              : isTodayMark
                                ? {
                                    borderWidth: 1,
                                    borderColor: tokens.borderStrong,
                                  }
                                : undefined,
                        ]}
                      >
                        <Text
                          style={[
                            typeScale.caption,
                            tabularNumsStyle,
                            {
                              color: isPrimarySelected
                                ? '#FFFFFF'
                                : isBoundary || isInRange || isTodayMark
                                  ? tokens.brand
                                  : tokens.textPrimary,
                              fontWeight:
                                isPrimarySelected || isBoundary || isTodayMark
                                  ? '800'
                                  : '600',
                            },
                          ]}
                          maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
                        >
                          {String(cell.day)}
                        </Text>
                      </View>
                    </Pressable>
                  );
                })}
              </HStack>
            ))}
          </VStack>
        )}
      </View>
    );
  };

  const renderInlineTimeWheel = (side: 'start' | 'end') => {
    const parsed = parseHhmm(side === 'start' ? fromTime : toTime);
    return (
      <View style={styles.inlineAccordionBody}>
        <View style={styles.wheelOuter}>
          {/* Center iOS selection highlight band */}
          <View
            pointerEvents="none"
            style={[
              styles.wheelSelectionBand,
              {
                backgroundColor: tokens.brandSoft,
                borderColor: tokens.brand,
              },
            ]}
          />

          <HStack style={styles.wheelColumnsRow}>
            <WheelColumn
              values={HOURS}
              selectedValue={parsed.hour}
              onSelect={(nextHour) =>
                handleTimeChange(side, nextHour, parsed.minute)
              }
              accessibilityPrefix="Giờ"
            />
            <Text
              style={[
                tabularNumsStyle,
                styles.wheelColon,
                { color: tokens.brand },
              ]}
            >
              :
            </Text>
            <WheelColumn
              values={MINUTES}
              selectedValue={parsed.minute}
              onSelect={(nextMinute) =>
                handleTimeChange(side, parsed.hour, nextMinute)
              }
              accessibilityPrefix="Phút"
            />
          </HStack>
        </View>
      </View>
    );
  };

  const renderPill = (
    label: string,
    isActive: boolean,
    onPress: () => void,
    a11yLabel: string
  ) => (
    <Pressable
      onPress={onPress}
      style={[
        styles.iosPill,
        {
          backgroundColor: isActive ? tokens.brandSoft : tokens.bgElevated,
          borderColor: isActive ? tokens.brand : tokens.borderSubtle,
        },
      ]}
      accessibilityRole="button"
      accessibilityState={{ selected: isActive }}
      accessibilityLabel={a11yLabel}
    >
      <Text
        style={[
          typeScale.caption,
          tabularNumsStyle,
          {
            color: isActive ? tokens.brand : tokens.textPrimary,
            fontWeight: isActive ? '800' : '600',
          },
        ]}
        numberOfLines={1}
        maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
      >
        {label}
      </Text>
    </Pressable>
  );

  return (
    <ModalBottomSheet
      visible={visible}
      onClose={onClose}
      maxHeight="85%"
      contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 16) }}
    >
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
          style={{ maxHeight: scrollMaxHeight }}
          contentContainerStyle={styles.scrollContentPad}
          showsVerticalScrollIndicator={false}
          bounces={false}
          keyboardShouldPersistTaps="handled"
          nestedScrollEnabled
        >
          <VStack className="gap-3">
            {/* Phần 1 (Trên cùng) — Khoảng thời gian tùy chỉnh phong cách iOS Calendar */}
            <View
              style={[
                styles.iosGroupCard,
                {
                  backgroundColor: tokens.bgSurface,
                  borderColor: tokens.borderSubtle,
                },
              ]}
            >
              {/* Hàng 1: Bắt đầu */}
              <View style={styles.iosRowBlock}>
                <HStack style={styles.iosHeaderRow}>
                  <Text
                    style={[
                      typeScale.bodySmall,
                      { color: tokens.textPrimary, fontWeight: '700' },
                    ]}
                    maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                  >
                    Bắt đầu
                  </Text>

                  <HStack style={styles.pillsGroup}>
                    {renderPill(
                      formatIosDatePill(fromYmd),
                      expanded === 'startDate',
                      () => toggleSection('startDate'),
                      'Chọn ngày bắt đầu'
                    )}
                    {renderPill(
                      fromTime,
                      expanded === 'startTime',
                      () => toggleSection('startTime'),
                      'Chọn giờ phút bắt đầu'
                    )}
                  </HStack>
                </HStack>

                {expanded === 'startDate' ? renderInlineCalendar('start') : null}
                {expanded === 'startTime' ? renderInlineTimeWheel('start') : null}
              </View>

              <View
                style={[
                  styles.hairlineDivider,
                  { backgroundColor: tokens.borderSubtle },
                ]}
              />

              {/* Hàng 2: Kết thúc */}
              <View style={styles.iosRowBlock}>
                <HStack style={styles.iosHeaderRow}>
                  <Text
                    style={[
                      typeScale.bodySmall,
                      { color: tokens.textPrimary, fontWeight: '700' },
                    ]}
                    maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                  >
                    Kết thúc
                  </Text>

                  <HStack style={styles.pillsGroup}>
                    {renderPill(
                      formatIosDatePill(toYmdState),
                      expanded === 'endDate',
                      () => toggleSection('endDate'),
                      'Chọn ngày kết thúc'
                    )}
                    {renderPill(
                      toTime,
                      expanded === 'endTime',
                      () => toggleSection('endTime'),
                      'Chọn giờ phút kết thúc'
                    )}
                  </HStack>
                </HStack>

                {expanded === 'endDate' ? renderInlineCalendar('end') : null}
                {expanded === 'endTime' ? renderInlineTimeWheel('end') : null}
              </View>
            </View>

            {validationNotice ? (
              <Text
                style={[
                  typeScale.micro,
                  { color: tokens.warning, fontWeight: '600', paddingHorizontal: 2 },
                ]}
                maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
              >
                {validationNotice}
              </Text>
            ) : null}

            {/* Phần 2 (Dưới cùng) — CHỌN NHANH thu gọn + Đặt lại cạnh Tất cả */}
            <VStack className="gap-1.5 pt-0.5">
              <Text
                style={[
                  typeScale.micro,
                  {
                    color: tokens.textMuted,
                    fontWeight: '700',
                    letterSpacing: 0.4,
                  },
                ]}
                maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
              >
                CHỌN NHANH
              </Text>

              <HStack style={styles.presetsWrap}>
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
                        styles.compactChip,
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
                          tabularNumsStyle,
                          styles.compactChipText,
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

                <Pressable
                  onPress={handleReset}
                  style={[
                    styles.compactResetBtn,
                    {
                      backgroundColor: tokens.bgSurface,
                      borderColor: tokens.borderStrong,
                    },
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel="Đặt lại phạm vi ngày"
                >
                  <RotateCcw size={12} color={tokens.textSecondary} />
                  <Text
                    style={[
                      styles.compactChipText,
                      { color: tokens.textSecondary, fontWeight: '700' },
                    ]}
                    maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                  >
                    Đặt lại
                  </Text>
                </Pressable>
              </HStack>
            </VStack>
          </VStack>
        </ScrollView>

        {/* Fixed footer bar pinned safely above bottom gesture indicator */}
        <HStack
          style={[
            styles.fixedFooterRow,
            { borderTopColor: tokens.borderSubtle },
          ]}
        >
          <Pressable
            onPress={handleReset}
            style={[
              styles.footerSecondaryBtn,
              {
                backgroundColor: tokens.bgElevated,
                borderColor: tokens.borderSubtle,
              },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Đặt lại phạm vi"
          >
            <RotateCcw size={14} color={tokens.textSecondary} />
            <Text
              style={[
                typeScale.bodySmall,
                { color: tokens.textPrimary, fontWeight: '700' },
              ]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              Đặt lại
            </Text>
          </Pressable>

          <Pressable
            onPress={() => {
              commitValidatedRange(fromYmd, fromTime, toYmdState, toTime, 'end');
              onClose();
            }}
            style={[
              styles.footerPrimaryBtn,
              { backgroundColor: tokens.brand },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Áp dụng phạm vi"
          >
            <Text
              style={[
                typeScale.bodySmall,
                { color: '#FFFFFF', fontWeight: '800' },
              ]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              Áp dụng
            </Text>
          </Pressable>
        </HStack>
      </VStack>
    </ModalBottomSheet>
  );
}

const styles = StyleSheet.create({
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContentPad: {
    paddingBottom: spacing.xs,
  },
  fixedFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    paddingTop: spacing.sm + 2,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  footerSecondaryBtn: {
    flex: 1,
    minHeight: 42,
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  footerPrimaryBtn: {
    flex: 1.4,
    minHeight: 42,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iosGroupCard: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  iosRowBlock: {
    paddingHorizontal: spacing.md + 2,
    paddingVertical: spacing.sm + 2,
  },
  iosHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    minHeight: 36,
  },
  pillsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iosPill: {
    height: 32,
    paddingHorizontal: 10,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hairlineDivider: {
    height: StyleSheet.hairlineWidth,
    width: '100%',
  },
  inlineAccordionBody: {
    paddingTop: spacing.sm + 2,
    paddingBottom: spacing.xs,
  },
  monthHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
  },
  navArrowBtn: {
    width: 32,
    height: 32,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  yearChip: {
    width: '23%',
    minHeight: 34,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCellHeader: {
    flex: 1,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCellWrap: {
    flex: 1,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCircle: {
    width: 32,
    height: 32,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wheelOuter: {
    height: WHEEL_CONTAINER_HEIGHT,
    position: 'relative',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  wheelSelectionBand: {
    position: 'absolute',
    left: 16,
    right: 16,
    top: WHEEL_PADDING,
    height: WHEEL_ITEM_HEIGHT,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
  },
  wheelColumnsRow: {
    height: WHEEL_CONTAINER_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  wheelCol: {
    flex: 1,
    height: WHEEL_CONTAINER_HEIGHT,
  },
  wheelItem: {
    height: WHEEL_ITEM_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wheelColon: {
    fontSize: 20,
    fontWeight: '800',
    paddingHorizontal: 6,
  },
  presetsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  compactChip: {
    height: 31,
    paddingHorizontal: 11,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compactResetBtn: {
    height: 31,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  compactChipText: {
    fontSize: 12,
    lineHeight: 16,
  },
});
