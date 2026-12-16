import {
  AlertCircle,
  CalendarClock,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Minus,
  Plus,
  RotateCcw,
} from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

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
import { Heading } from '../ui/heading';
import { HStack } from '../ui/hstack';
import { Pressable } from '../ui/pressable';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { useMarketColors } from '../theme/marketColors';
import {
  radius,
  spacing,
  touchTarget,
  useSemanticTokens,
} from '../theme/tokens';
import {
  NUMERIC_FONT_MULTIPLIER,
  TEXT_FONT_MULTIPLIER,
  tabularNumsStyle,
  typeScale,
} from '../theme/typography';
import type {
  DateTimeRangePreset,
  DateTimeRangeValue,
} from '../types/uiModels';

export type { DateTimeRangePreset, DateTimeRangeValue };

export interface DateTimeRangePickerProps {
  value?: DateTimeRangeValue | null;
  onChange: (range: DateTimeRangeValue) => void;
  label?: string;
  placeholder?: string;
  title?: string;
  includeTime?: boolean;
  minuteStep?: number;
  minDate?: Date;
  maxDate?: Date;
  presets?: DateTimeRangePreset[];
  showPresets?: boolean;
  disabled?: boolean;
  visible?: boolean;
  onOpenChange?: (open: boolean) => void;
  hideTrigger?: boolean;
  triggerStyle?: StyleProp<ViewStyle>;
  inline?: boolean;
  startLabel?: string;
  endLabel?: string;
  allowInvalidDraft?: boolean;
  showHeader?: boolean;
  showCancelButton?: boolean;
}

const WEEKDAY_LABELS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'] as const;
const MONTH_LABELS = [
  'Th1',
  'Th2',
  'Th3',
  'Th4',
  'Th5',
  'Th6',
  'Th7',
  'Th8',
  'Th9',
  'Th10',
  'Th11',
  'Th12',
] as const;

const QUICK_HOURS = Array.from({ length: 24 }, (_, i) => i);
const QUICK_MINUTES = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 59];
const QUICK_TIME_PRESETS: Array<{ label: string; hour: number; minute: number }> =
  [
    { label: '00:00', hour: 0, minute: 0 },
    { label: '09:00', hour: 9, minute: 0 },
    { label: '11:30', hour: 11, minute: 30 },
    { label: '13:00', hour: 13, minute: 0 },
    { label: '14:45', hour: 14, minute: 45 },
    { label: '23:59', hour: 23, minute: 59 },
  ];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0);
}

function endOfDay(date: Date): Date {
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    23,
    59,
    59,
    999
  );
}

function dayKey(date: Date): number {
  return (
    date.getFullYear() * 10_000 +
    (date.getMonth() + 1) * 100 +
    date.getDate()
  );
}

function isSameDay(a: Date, b: Date): boolean {
  return dayKey(a) === dayKey(b);
}

function withDatePart(sourceTime: Date, targetDate: Date): Date {
  return new Date(
    targetDate.getFullYear(),
    targetDate.getMonth(),
    targetDate.getDate(),
    sourceTime.getHours(),
    sourceTime.getMinutes(),
    0,
    0
  );
}

function clampDate(date: Date, minDate?: Date, maxDate?: Date): Date {
  let ts = date.getTime();
  if (minDate && ts < minDate.getTime()) {
    ts = minDate.getTime();
  }
  if (maxDate && ts > maxDate.getTime()) {
    ts = maxDate.getTime();
  }
  return new Date(ts);
}

function isDayDisabled(date: Date, minDate?: Date, maxDate?: Date): boolean {
  const k = dayKey(date);
  if (minDate && k < dayKey(minDate)) return true;
  if (maxDate && k > dayKey(maxDate)) return true;
  return false;
}

interface CalendarCell {
  date: Date;
  inCurrentMonth: boolean;
}

function buildCalendarCells(year: number, month: number): CalendarCell[] {
  const firstDay = new Date(year, month, 1);
  // Monday = 0, ..., Sunday = 6
  const mondayOffset = (firstDay.getDay() + 6) % 7;
  const gridStart = new Date(year, month, 1 - mondayOffset);
  const cells: CalendarCell[] = [];

  for (let i = 0; i < 42; i++) {
    const d = new Date(
      gridStart.getFullYear(),
      gridStart.getMonth(),
      gridStart.getDate() + i
    );
    cells.push({
      date: d,
      inCurrentMonth: d.getMonth() === month && d.getFullYear() === year,
    });
  }
  return cells;
}

export function formatDateTimeVi(date: Date, includeTime = true): string {
  const d = `${pad2(date.getDate())}/${pad2(date.getMonth() + 1)}/${date.getFullYear()}`;
  if (!includeTime) return d;
  return `${d} ${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

export function formatDateTimeRangeLabel(
  range: DateTimeRangeValue | null | undefined,
  includeTime = true,
  placeholder = 'Chọn từ ngày - đến ngày'
): string {
  if (!range) return placeholder;
  return `${formatDateTimeVi(range.start, includeTime)}  →  ${formatDateTimeVi(range.end, includeTime)}`;
}

export const DEFAULT_DATE_TIME_PRESETS: DateTimeRangePreset[] = [
  {
    key: 'TODAY',
    label: 'Hôm nay',
    resolveRange: (now) => ({
      start: startOfDay(now),
      end: endOfDay(now),
    }),
  },
  {
    key: '7D',
    label: '7 ngày',
    resolveRange: (now) => ({
      start: startOfDay(
        new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6)
      ),
      end: endOfDay(now),
    }),
  },
  {
    key: '30D',
    label: '30 ngày',
    resolveRange: (now) => ({
      start: startOfDay(
        new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29)
      ),
      end: endOfDay(now),
    }),
  },
  {
    key: 'THIS_MONTH',
    label: 'Tháng này',
    resolveRange: (now) => ({
      start: new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0),
      end: endOfDay(now),
    }),
  },
  {
    key: 'THIS_QUARTER',
    label: 'Quý này',
    resolveRange: (now) => {
      const qStartMonth = Math.floor(now.getMonth() / 3) * 3;
      return {
        start: new Date(now.getFullYear(), qStartMonth, 1, 0, 0, 0, 0),
        end: endOfDay(now),
      };
    },
  },
  {
    key: 'YTD',
    label: 'Từ đầu năm',
    resolveRange: (now) => ({
      start: new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0),
      end: endOfDay(now),
    }),
  },
];

type ActiveEndpoint = 'START' | 'END';
type PickerViewMode = 'DAYS' | 'MONTH_YEAR';
type TimeSubPanel = null | 'HOURS' | 'MINUTES';

/**
 * Portable Date & Time Range Picker (DD/MM/YYYY + HH:mm) built purely with
 * React Native + Gluestack Actionsheet + design tokens for Light & Dark modes.
 */
export function DateTimeRangePicker({
  value,
  onChange,
  label,
  placeholder = 'Chọn từ ngày - đến ngày',
  title = 'Chọn khoảng thời gian',
  includeTime = true,
  minuteStep = 1,
  minDate,
  maxDate,
  presets = DEFAULT_DATE_TIME_PRESETS,
  showPresets = true,
  disabled = false,
  visible: controlledVisible,
  onOpenChange,
  hideTrigger = false,
  triggerStyle,
  inline = false,
  startLabel = 'Từ lúc',
  endLabel = 'Đến lúc',
  allowInvalidDraft = false,
  showHeader = true,
  showCancelButton = true,
}: DateTimeRangePickerProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();

  const [internalOpen, setInternalOpen] = useState(false);
  const isOpen =
    controlledVisible !== undefined ? controlledVisible : internalOpen;

  const setOpen = (next: boolean) => {
    if (controlledVisible === undefined) {
      setInternalOpen(next);
    }
    onOpenChange?.(next);
  };

  const defaultRange = useMemo<DateTimeRangeValue>(() => {
    const now = new Date();
    const baseStart = clampDate(
      startOfDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6)),
      minDate,
      maxDate
    );
    const baseEnd = clampDate(endOfDay(now), minDate, maxDate);
    return baseStart.getTime() <= baseEnd.getTime()
      ? { start: baseStart, end: baseEnd }
      : { start: baseEnd, end: baseEnd };
  }, [minDate, maxDate]);

  const [draftStart, setDraftStart] = useState<Date>(
    () => value?.start ?? defaultRange.start
  );
  const [draftEnd, setDraftEnd] = useState<Date>(
    () => value?.end ?? defaultRange.end
  );
  const [activeEndpoint, setActiveEndpoint] =
    useState<ActiveEndpoint>('START');
  const [viewMode, setViewMode] = useState<PickerViewMode>('DAYS');
  const [timeSubPanel, setTimeSubPanel] = useState<TimeSubPanel>(null);
  const [cursorYear, setCursorYear] = useState<number>(() =>
    (value?.start ?? defaultRange.start).getFullYear()
  );
  const [cursorMonth, setCursorMonth] = useState<number>(() =>
    (value?.start ?? defaultRange.start).getMonth()
  );

  const valueStartMs = value?.start?.getTime() ?? null;
  const valueEndMs = value?.end?.getTime() ?? null;
  const defaultStartMs = defaultRange.start.getTime();
  const defaultEndMs = defaultRange.end.getTime();

  // Sync draft state whenever sheet opens or committed value timestamps change
  useEffect(() => {
    if (!inline && !isOpen) return;
    const s = new Date(valueStartMs ?? defaultStartMs);
    const e = new Date(valueEndMs ?? defaultEndMs);
    setDraftStart(s);
    setDraftEnd(
      allowInvalidDraft || e.getTime() >= s.getTime()
        ? e
        : new Date(s.getTime())
    );
    setCursorYear(s.getFullYear());
    setCursorMonth(s.getMonth());
    setActiveEndpoint('START');
    setViewMode('DAYS');
    setTimeSubPanel(null);
  }, [
    inline,
    isOpen,
    valueStartMs,
    valueEndMs,
    defaultStartMs,
    defaultEndMs,
    allowInvalidDraft,
  ]);

  const calendarCells = useMemo(
    () => buildCalendarCells(cursorYear, cursorMonth),
    [cursorYear, cursorMonth]
  );

  const today = useMemo(() => new Date(), []);
  const startDayKey = dayKey(draftStart);
  const endDayKey = dayKey(draftEnd);

  const activeDate = activeEndpoint === 'START' ? draftStart : draftEnd;

  const yearChoices = useMemo(() => {
    const centerYear = cursorYear;
    const minY = minDate ? minDate.getFullYear() : centerYear - 5;
    const maxY = maxDate ? maxDate.getFullYear() : centerYear + 6;
    const startY = Math.max(minY, centerYear - 5);
    const endY = Math.min(maxY, startY + 11);
    const arr: number[] = [];
    for (let y = startY; y <= endY; y++) arr.push(y);
    return arr;
  }, [cursorYear, minDate, maxDate]);

  const handleStepMonth = (delta: number) => {
    const d = new Date(cursorYear, cursorMonth + delta, 1);
    setCursorYear(d.getFullYear());
    setCursorMonth(d.getMonth());
  };

  const handleSelectDay = (day: Date) => {
    if (!allowInvalidDraft && isDayDisabled(day, minDate, maxDate)) return;

    if (allowInvalidDraft) {
      if (activeEndpoint === 'START') {
        setDraftStart(withDatePart(draftStart, day));
        setActiveEndpoint('END');
      } else {
        setDraftEnd(includeTime ? withDatePart(draftEnd, day) : endOfDay(day));
      }
      if (day.getMonth() !== cursorMonth || day.getFullYear() !== cursorYear) {
        setCursorYear(day.getFullYear());
        setCursorMonth(day.getMonth());
      }
      return;
    }

    if (activeEndpoint === 'START') {
      const nextStart = clampDate(
        withDatePart(draftStart, day),
        minDate,
        maxDate
      );
      let nextEnd = draftEnd;
      if (nextStart.getTime() > nextEnd.getTime()) {
        nextEnd = clampDate(
          includeTime ? withDatePart(draftEnd, day) : endOfDay(day),
          minDate,
          maxDate
        );
        if (nextEnd.getTime() < nextStart.getTime()) {
          nextEnd = new Date(nextStart.getTime());
        }
      }
      setDraftStart(nextStart);
      setDraftEnd(nextEnd);
      setActiveEndpoint('END');
    } else {
      const candidateEnd = clampDate(
        includeTime ? withDatePart(draftEnd, day) : endOfDay(day),
        minDate,
        maxDate
      );
      if (dayKey(day) < startDayKey) {
        // User tapped earlier day while picking END -> swap cleanly
        const newStart = clampDate(
          withDatePart(draftStart, day),
          minDate,
          maxDate
        );
        const newEnd = clampDate(
          includeTime
            ? withDatePart(draftEnd, draftStart)
            : endOfDay(draftStart),
          minDate,
          maxDate
        );
        setDraftStart(newStart);
        setDraftEnd(
          newEnd.getTime() >= newStart.getTime()
            ? newEnd
            : new Date(newStart.getTime())
        );
      } else {
        setDraftEnd(
          candidateEnd.getTime() >= draftStart.getTime()
            ? candidateEnd
            : new Date(draftStart.getTime())
        );
      }
    }

    if (day.getMonth() !== cursorMonth || day.getFullYear() !== cursorYear) {
      setCursorYear(day.getFullYear());
      setCursorMonth(day.getMonth());
    }
  };

  const applyTimeChange = (nextHour: number, nextMinute: number) => {
    const h = ((nextHour % 24) + 24) % 24;
    const m = ((nextMinute % 60) + 60) % 60;

    if (activeEndpoint === 'START') {
      const nextStart = clampDate(
        new Date(
          draftStart.getFullYear(),
          draftStart.getMonth(),
          draftStart.getDate(),
          h,
          m,
          0,
          0
        ),
        minDate,
        maxDate
      );
      setDraftStart(nextStart);
      if (nextStart.getTime() > draftEnd.getTime()) {
        setDraftEnd(new Date(nextStart.getTime()));
      }
    } else {
      const nextEnd = clampDate(
        new Date(
          draftEnd.getFullYear(),
          draftEnd.getMonth(),
          draftEnd.getDate(),
          h,
          m,
          0,
          0
        ),
        minDate,
        maxDate
      );
      if (nextEnd.getTime() < draftStart.getTime()) {
        setDraftEnd(new Date(draftStart.getTime()));
      } else {
        setDraftEnd(nextEnd);
      }
    }
  };

  const handleSelectPreset = (preset: DateTimeRangePreset) => {
    const resolved = preset.resolveRange(new Date());
    const nextStart = clampDate(resolved.start, minDate, maxDate);
    const nextEnd = clampDate(resolved.end, minDate, maxDate);
    const validEnd =
      nextEnd.getTime() >= nextStart.getTime()
        ? nextEnd
        : new Date(nextStart.getTime());

    setDraftStart(nextStart);
    setDraftEnd(validEnd);
    setCursorYear(nextStart.getFullYear());
    setCursorMonth(nextStart.getMonth());
    setViewMode('DAYS');
    setTimeSubPanel(null);
  };

  const handleReset = () => {
    const s = value?.start
      ? new Date(value.start.getTime())
      : new Date(defaultRange.start.getTime());
    const e = value?.end
      ? new Date(value.end.getTime())
      : new Date(defaultRange.end.getTime());
    setDraftStart(s);
    setDraftEnd(e.getTime() >= s.getTime() ? e : new Date(s.getTime()));
    setCursorYear(s.getFullYear());
    setCursorMonth(s.getMonth());
    setActiveEndpoint('START');
    setViewMode('DAYS');
    setTimeSubPanel(null);
  };

  const handleApply = () => {
    const finalStart = includeTime
      ? new Date(draftStart.getTime())
      : startOfDay(draftStart);
    const finalEndRaw = includeTime
      ? new Date(draftEnd.getTime())
      : endOfDay(draftEnd);
    const finalEnd =
      finalEndRaw.getTime() >= finalStart.getTime()
        ? finalEndRaw
        : new Date(finalStart.getTime());

    onChange({ start: finalStart, end: finalEnd });
    setOpen(false);
  };

  const safeStep = Math.max(1, Math.min(30, Math.round(minuteStep)));

  const validationError = useMemo<string | null>(() => {
    const startCmp = includeTime ? draftStart.getTime() : dayKey(draftStart);
    const endCmp = includeTime ? draftEnd.getTime() : dayKey(draftEnd);

    if (maxDate) {
      const maxCmp = includeTime ? maxDate.getTime() : dayKey(maxDate);
      if (startCmp > maxCmp || endCmp > maxCmp) {
        return 'Ngày chọn không được lớn hơn ngày hiện tại.';
      }
    }
    if (minDate) {
      const minCmp = includeTime ? minDate.getTime() : dayKey(minDate);
      if (startCmp < minCmp || endCmp < minCmp) {
        return 'Ngày chọn nhỏ hơn giới hạn cho phép.';
      }
    }
    if (startCmp > endCmp) {
      return 'Từ ngày phải nhỏ hơn hoặc bằng Đến ngày.';
    }
    return null;
  }, [draftStart, draftEnd, includeTime, minDate, maxDate]);

  const pickerBody = (
    <VStack className={inline ? 'w-full gap-3' : 'w-full gap-3 pb-4'}>
      {/* Header */}
      {showHeader ? (
        <HStack className="items-center justify-between gap-2">
          <HStack className="items-center gap-2">
            <CalendarClock size={18} color={tokens.brand} />
            <Heading
              size="md"
              style={{ color: tokens.textPrimary, fontWeight: '800' }}
            >
              {title}
            </Heading>
          </HStack>

          <Pressable
            onPress={handleReset}
            style={styles.resetLink}
            accessibilityLabel="Đặt lại khoảng thời gian"
          >
            <HStack className="items-center gap-1">
              <RotateCcw size={13} color={tokens.brand} />
              <Text
                style={[
                  typeScale.caption,
                  { color: tokens.brand, fontWeight: '700' },
                ]}
                maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
              >
                Đặt lại
              </Text>
            </HStack>
          </Pressable>
        </HStack>
      ) : null}

      {/* Quick Presets */}
      {showPresets && presets.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.presetsScroll}
        >
          {presets.map((preset) => {
            const resolved = preset.resolveRange(today);
            const isActivePreset =
              isSameDay(draftStart, resolved.start) &&
              isSameDay(draftEnd, resolved.end);

            return (
              <Pressable
                key={preset.key}
                onPress={() => handleSelectPreset(preset)}
                style={[
                  styles.presetChip,
                  {
                    backgroundColor: isActivePreset
                      ? tokens.brandSoft
                      : tokens.bgElevated,
                    borderColor: isActivePreset
                      ? tokens.brand
                      : tokens.borderSubtle,
                  },
                ]}
              >
                <Text
                  style={[
                    typeScale.caption,
                    {
                      color: isActivePreset
                        ? tokens.brand
                        : tokens.textSecondary,
                      fontWeight: '700',
                    },
                  ]}
                  numberOfLines={1}
                  maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                >
                  {preset.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}

      {/* Start / End Active Endpoint Cards */}
      <HStack className="gap-2">
        {(
          [
            { key: 'START' as const, labelText: startLabel, date: draftStart },
            { key: 'END' as const, labelText: endLabel, date: draftEnd },
          ] as const
        ).map((ep) => {
          const active = activeEndpoint === ep.key;
          return (
            <Pressable
              key={ep.key}
              onPress={() => {
                setActiveEndpoint(ep.key);
                setCursorYear(ep.date.getFullYear());
                setCursorMonth(ep.date.getMonth());
              }}
              style={[
                styles.endpointCard,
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
                  typeScale.micro,
                  {
                    color: active ? tokens.brand : tokens.textMuted,
                    fontWeight: '700',
                  },
                ]}
                maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
              >
                {ep.labelText}
              </Text>
              <Text
                style={[
                  typeScale.bodySmall,
                  tabularNumsStyle,
                  { color: tokens.textPrimary, fontWeight: '800' },
                ]}
                numberOfLines={1}
                maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
              >
                {`${pad2(ep.date.getDate())}/${pad2(ep.date.getMonth() + 1)}/${ep.date.getFullYear()}`}
              </Text>
              {includeTime ? (
                <Text
                  style={[
                    typeScale.caption,
                    tabularNumsStyle,
                    {
                      color: active ? tokens.brand : tokens.textSecondary,
                      fontWeight: '700',
                    },
                  ]}
                  numberOfLines={1}
                  maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
                >
                  {`${pad2(ep.date.getHours())}:${pad2(ep.date.getMinutes())}`}
                </Text>
              ) : null}
            </Pressable>
          );
        })}
      </HStack>

      {/* Month / Year Navigation Bar */}
      <Box
        style={[
          styles.calendarCard,
          {
            backgroundColor: tokens.bgPrimary,
            borderColor: tokens.borderSubtle,
          },
        ]}
      >
        <HStack className="items-center justify-between mb-2">
          <Pressable
            onPress={() =>
              viewMode === 'DAYS'
                ? handleStepMonth(-1)
                : setCursorYear((y) => y - 1)
            }
            style={[
              styles.navIconBtn,
              {
                backgroundColor: tokens.bgSurface,
                borderColor: tokens.borderSubtle,
              },
            ]}
            accessibilityLabel="Tháng trước"
          >
            <ChevronLeft size={18} color={tokens.textPrimary} />
          </Pressable>

          <Pressable
            onPress={() =>
              setViewMode((m) => (m === 'DAYS' ? 'MONTH_YEAR' : 'DAYS'))
            }
            style={[
              styles.monthYearBtn,
              {
                backgroundColor: tokens.bgSurface,
                borderColor:
                  viewMode === 'MONTH_YEAR'
                    ? tokens.brand
                    : tokens.borderSubtle,
              },
            ]}
          >
            <Text
              style={[
                typeScale.bodySmall,
                tabularNumsStyle,
                { color: tokens.textPrimary, fontWeight: '800' },
              ]}
              maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
            >
              {`Tháng ${pad2(cursorMonth + 1)} / ${cursorYear}`}
            </Text>
            <ChevronDown size={15} color={tokens.textSecondary} />
          </Pressable>

          <Pressable
            onPress={() =>
              viewMode === 'DAYS'
                ? handleStepMonth(1)
                : setCursorYear((y) => y + 1)
            }
            style={[
              styles.navIconBtn,
              {
                backgroundColor: tokens.bgSurface,
                borderColor: tokens.borderSubtle,
              },
            ]}
            accessibilityLabel="Tháng sau"
          >
            <ChevronRight size={18} color={tokens.textPrimary} />
          </Pressable>
        </HStack>

        {viewMode === 'MONTH_YEAR' ? (
          <VStack className="gap-3 pt-1">
            <Text
              style={[
                typeScale.micro,
                { color: tokens.textMuted, fontWeight: '700' },
              ]}
            >
              CHỌN NĂM
            </Text>
            <Box style={styles.monthYearGrid}>
              {yearChoices.map((yr) => {
                const activeYr = yr === cursorYear;
                return (
                  <Pressable
                    key={yr}
                    onPress={() => setCursorYear(yr)}
                    style={[
                      styles.monthYearCell,
                      {
                        backgroundColor: activeYr
                          ? tokens.brand
                          : tokens.bgSurface,
                        borderColor: activeYr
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
                          color: activeYr ? '#FFFFFF' : tokens.textPrimary,
                          fontWeight: '700',
                        },
                      ]}
                    >
                      {yr}
                    </Text>
                  </Pressable>
                );
              })}
            </Box>

            <Text
              style={[
                typeScale.micro,
                { color: tokens.textMuted, fontWeight: '700' },
              ]}
            >
              CHỌN THÁNG
            </Text>
            <Box style={styles.monthYearGrid}>
              {MONTH_LABELS.map((mLabel, mIdx) => {
                const activeM = mIdx === cursorMonth;
                return (
                  <Pressable
                    key={mLabel}
                    onPress={() => {
                      setCursorMonth(mIdx);
                      setViewMode('DAYS');
                    }}
                    style={[
                      styles.monthYearCell,
                      {
                        backgroundColor: activeM
                          ? tokens.brandSoft
                          : tokens.bgSurface,
                        borderColor: activeM
                          ? tokens.brand
                          : tokens.borderSubtle,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        typeScale.caption,
                        {
                          color: activeM ? tokens.brand : tokens.textPrimary,
                          fontWeight: '700',
                        },
                      ]}
                    >
                      {mLabel}
                    </Text>
                  </Pressable>
                );
              })}
            </Box>
          </VStack>
        ) : (
          <VStack className="gap-1">
            {/* Weekday header */}
            <Box style={styles.weekRow}>
              {WEEKDAY_LABELS.map((wd) => (
                <Box key={wd} style={styles.dayCellOuter}>
                  <Text
                    style={[
                      typeScale.micro,
                      { color: tokens.textMuted, fontWeight: '700' },
                    ]}
                  >
                    {wd}
                  </Text>
                </Box>
              ))}
            </Box>

            {/* 6x7 day cells */}
            <Box style={styles.daysGrid}>
              {calendarCells.map((cell) => {
                const k = dayKey(cell.date);
                const outOfBoundsDay = isDayDisabled(cell.date, minDate, maxDate);
                const disabledDay = !allowInvalidDraft && outOfBoundsDay;
                const isStart = k === startDayKey;
                const isEnd = k === endDayKey;
                const isEdge = isStart || isEnd;
                const isInRange =
                  startDayKey <= endDayKey && k > startDayKey && k < endDayKey;
                const isTodayCell = isSameDay(cell.date, today);

                const hasLeftFill =
                  isInRange || (isEnd && startDayKey < endDayKey);
                const hasRightFill =
                  isInRange || (isStart && startDayKey < endDayKey);

                return (
                  <Pressable
                    key={k}
                    disabled={disabledDay}
                    onPress={() => handleSelectDay(cell.date)}
                    style={styles.dayCellOuter}
                  >
                    {hasLeftFill ? (
                      <Box
                        style={[
                          styles.rangeStripHalf,
                          styles.rangeStripLeft,
                          { backgroundColor: tokens.brandSoft },
                        ]}
                      />
                    ) : null}
                    {hasRightFill ? (
                      <Box
                        style={[
                          styles.rangeStripHalf,
                          styles.rangeStripRight,
                          { backgroundColor: tokens.brandSoft },
                        ]}
                      />
                    ) : null}

                    <Box
                      style={[
                        styles.dayPill,
                        {
                          backgroundColor: isEdge
                            ? tokens.brand
                            : 'transparent',
                          borderColor:
                            !isEdge && isTodayCell
                              ? tokens.brand
                              : 'transparent',
                          borderWidth: !isEdge && isTodayCell ? 1 : 0,
                          opacity: outOfBoundsDay
                            ? 0.32
                            : cell.inCurrentMonth
                              ? 1
                              : 0.45,
                        },
                      ]}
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
                                : tokens.textPrimary,
                            fontWeight: isEdge
                              ? '800'
                              : isTodayCell
                                ? '700'
                                : '600',
                          },
                        ]}
                        maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
                      >
                        {cell.date.getDate()}
                      </Text>
                    </Box>
                  </Pressable>
                );
              })}
            </Box>
          </VStack>
        )}
      </Box>

      {/* Time Picker (Giờ : Phút) */}
      {includeTime ? (
        <Box
          style={[
            styles.timeCard,
            {
              backgroundColor: tokens.bgPrimary,
              borderColor: tokens.borderSubtle,
            },
          ]}
        >
          <HStack className="items-center justify-between gap-2">
            <HStack className="items-center gap-1.5 flex-1">
              <Clock size={15} color={tokens.brand} />
              <Text
                style={[
                  typeScale.caption,
                  { color: tokens.textSecondary, fontWeight: '700' },
                ]}
                numberOfLines={1}
                maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
              >
                {activeEndpoint === 'START'
                  ? `Giờ bắt đầu (${startLabel})`
                  : `Giờ kết thúc (${endLabel})`}
              </Text>
            </HStack>

            {/* Hour : Minute Steppers */}
            <HStack className="items-center gap-1.5">
              {/* Hour */}
              <HStack
                style={[
                  styles.stepperBox,
                  {
                    backgroundColor: tokens.bgSurface,
                    borderColor:
                      timeSubPanel === 'HOURS'
                        ? tokens.brand
                        : tokens.borderSubtle,
                  },
                ]}
              >
                <Pressable
                  onPress={() =>
                    applyTimeChange(
                      activeDate.getHours() - 1,
                      activeDate.getMinutes()
                    )
                  }
                  style={styles.stepperBtn}
                  accessibilityLabel="Giảm giờ"
                >
                  <Minus size={14} color={tokens.textSecondary} />
                </Pressable>
                <Pressable
                  onPress={() =>
                    setTimeSubPanel((p) => (p === 'HOURS' ? null : 'HOURS'))
                  }
                  style={styles.stepperValueBtn}
                >
                  <Text
                    style={[
                      typeScale.bodySmall,
                      tabularNumsStyle,
                      { color: tokens.textPrimary, fontWeight: '800' },
                    ]}
                    maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
                  >
                    {pad2(activeDate.getHours())}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() =>
                    applyTimeChange(
                      activeDate.getHours() + 1,
                      activeDate.getMinutes()
                    )
                  }
                  style={styles.stepperBtn}
                  accessibilityLabel="Tăng giờ"
                >
                  <Plus size={14} color={tokens.textSecondary} />
                </Pressable>
              </HStack>

              <Text
                style={[
                  typeScale.subtitle,
                  { color: tokens.textMuted, fontWeight: '800' },
                ]}
              >
                :
              </Text>

              {/* Minute */}
              <HStack
                style={[
                  styles.stepperBox,
                  {
                    backgroundColor: tokens.bgSurface,
                    borderColor:
                      timeSubPanel === 'MINUTES'
                        ? tokens.brand
                        : tokens.borderSubtle,
                  },
                ]}
              >
                <Pressable
                  onPress={() =>
                    applyTimeChange(
                      activeDate.getHours(),
                      activeDate.getMinutes() - safeStep
                    )
                  }
                  style={styles.stepperBtn}
                  accessibilityLabel="Giảm phút"
                >
                  <Minus size={14} color={tokens.textSecondary} />
                </Pressable>
                <Pressable
                  onPress={() =>
                    setTimeSubPanel((p) => (p === 'MINUTES' ? null : 'MINUTES'))
                  }
                  style={styles.stepperValueBtn}
                >
                  <Text
                    style={[
                      typeScale.bodySmall,
                      tabularNumsStyle,
                      { color: tokens.textPrimary, fontWeight: '800' },
                    ]}
                    maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
                  >
                    {pad2(activeDate.getMinutes())}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() =>
                    applyTimeChange(
                      activeDate.getHours(),
                      activeDate.getMinutes() + safeStep
                    )
                  }
                  style={styles.stepperBtn}
                  accessibilityLabel="Tăng phút"
                >
                  <Plus size={14} color={tokens.textSecondary} />
                </Pressable>
              </HStack>
            </HStack>
          </HStack>

          {/* Quick Time Chips */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.quickTimeRow}
          >
            {QUICK_TIME_PRESETS.map((qt) => {
              const activeTime =
                activeDate.getHours() === qt.hour &&
                activeDate.getMinutes() === qt.minute;
              return (
                <Pressable
                  key={qt.label}
                  onPress={() => applyTimeChange(qt.hour, qt.minute)}
                  style={[
                    styles.quickTimeChip,
                    {
                      backgroundColor: activeTime
                        ? tokens.brandSoft
                        : tokens.bgSurface,
                      borderColor: activeTime
                        ? tokens.brand
                        : tokens.borderSubtle,
                    },
                  ]}
                >
                  <Text
                    style={[
                      typeScale.micro,
                      tabularNumsStyle,
                      {
                        color: activeTime
                          ? tokens.brand
                          : tokens.textSecondary,
                        fontWeight: '700',
                      },
                    ]}
                    maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
                  >
                    {qt.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* Expanded Hour Grid */}
          {timeSubPanel === 'HOURS' ? (
            <Box style={styles.timeGrid}>
              {QUICK_HOURS.map((hr) => {
                const activeHr = activeDate.getHours() === hr;
                return (
                  <Pressable
                    key={hr}
                    onPress={() => {
                      applyTimeChange(hr, activeDate.getMinutes());
                      setTimeSubPanel(null);
                    }}
                    style={[
                      styles.timeGridCell,
                      {
                        backgroundColor: activeHr
                          ? tokens.brand
                          : tokens.bgSurface,
                        borderColor: activeHr
                          ? tokens.brand
                          : tokens.borderSubtle,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        typeScale.micro,
                        tabularNumsStyle,
                        {
                          color: activeHr ? '#FFFFFF' : tokens.textPrimary,
                          fontWeight: '700',
                        },
                      ]}
                    >
                      {pad2(hr)}
                    </Text>
                  </Pressable>
                );
              })}
            </Box>
          ) : null}

          {/* Expanded Minute Grid */}
          {timeSubPanel === 'MINUTES' ? (
            <Box style={styles.timeGrid}>
              {QUICK_MINUTES.map((mn) => {
                const activeMn = activeDate.getMinutes() === mn;
                return (
                  <Pressable
                    key={mn}
                    onPress={() => {
                      applyTimeChange(activeDate.getHours(), mn);
                      setTimeSubPanel(null);
                    }}
                    style={[
                      styles.timeGridCell,
                      {
                        backgroundColor: activeMn
                          ? tokens.brand
                          : tokens.bgSurface,
                        borderColor: activeMn
                          ? tokens.brand
                          : tokens.borderSubtle,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        typeScale.micro,
                        tabularNumsStyle,
                        {
                          color: activeMn ? '#FFFFFF' : tokens.textPrimary,
                          fontWeight: '700',
                        },
                      ]}
                    >
                      {pad2(mn)}
                    </Text>
                  </Pressable>
                );
              })}
            </Box>
          ) : null}
        </Box>
      ) : null}

      {/* Inline Validation Message */}
      {validationError ? (
        <HStack
          style={[
            styles.errorBanner,
            {
              backgroundColor: marketColors.downBg,
              borderColor: marketColors.down,
            },
          ]}
        >
          <AlertCircle size={15} color={marketColors.down} />
          <Text
            style={[
              typeScale.caption,
              { color: marketColors.down, fontWeight: '700', flex: 1 },
            ]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            {validationError}
          </Text>
        </HStack>
      ) : null}

      {/* Footer Actions */}
      <HStack className="gap-2 pt-1">
        {showCancelButton ? (
          <Button
            variant="outline"
            onPress={() => setOpen(false)}
            style={[
              styles.footerBtn,
              { borderColor: tokens.borderSubtle },
            ]}
          >
            <ButtonText
              style={{ color: tokens.textSecondary, fontWeight: '700' }}
            >
              Hủy
            </ButtonText>
          </Button>
        ) : null}

        <Button
          disabled={Boolean(validationError)}
          onPress={handleApply}
          style={[
            styles.footerBtn,
            {
              backgroundColor: validationError
                ? tokens.borderStrong
                : tokens.brand,
              opacity: validationError ? 0.6 : 1,
            },
          ]}
        >
          <ButtonText style={{ color: '#FFFFFF', fontWeight: '800' }}>
            Áp dụng
          </ButtonText>
        </Button>
      </HStack>
    </VStack>
  );

  if (inline) {
    return pickerBody;
  }

  return (
    <>
      {!hideTrigger ? (
        <VStack className="gap-1.5">
          {label ? (
            <Text
              style={[
                typeScale.caption,
                { color: tokens.textSecondary, fontWeight: '700' },
              ]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              {label}
            </Text>
          ) : null}

          <Pressable
            disabled={disabled}
            onPress={() => setOpen(true)}
            style={({ pressed }) => [
              styles.triggerBtn,
              {
                backgroundColor: tokens.bgSurface,
                borderColor: isOpen ? tokens.brand : tokens.borderSubtle,
                opacity: disabled ? 0.5 : pressed ? 0.9 : 1,
              },
              triggerStyle,
            ]}
            accessibilityRole="button"
            accessibilityLabel={label ?? title}
          >
            <CalendarClock size={18} color={tokens.brand} />
            <Text
              style={[
                typeScale.bodySmall,
                tabularNumsStyle,
                {
                  color: value ? tokens.textPrimary : tokens.textMuted,
                  fontWeight: value ? '600' : '500',
                  flex: 1,
                },
              ]}
              numberOfLines={1}
              maxFontSizeMultiplier={NUMERIC_FONT_MULTIPLIER}
            >
              {formatDateTimeRangeLabel(value, includeTime, placeholder)}
            </Text>
            <ChevronDown size={16} color={tokens.textMuted} />
          </Pressable>
        </VStack>
      ) : null}

      <Actionsheet isOpen={isOpen} onClose={() => setOpen(false)}>
        <ActionsheetBackdrop />
        <ActionsheetContent
          style={[
            styles.sheetContent,
            {
              backgroundColor: tokens.bgSurface,
              borderTopColor: tokens.borderSubtle,
            },
          ]}
        >
          <ActionsheetDragIndicatorWrapper>
            <ActionsheetDragIndicator
              style={{ backgroundColor: tokens.borderStrong }}
            />
          </ActionsheetDragIndicatorWrapper>

          <ActionsheetScrollView
            style={styles.sheetScroll}
            showsVerticalScrollIndicator={false}
          >
            {pickerBody}
          </ActionsheetScrollView>
        </ActionsheetContent>
      </Actionsheet>
    </>
  );
}

const styles = StyleSheet.create({
  triggerBtn: {
    minHeight: touchTarget.minHeight,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  sheetContent: {
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    maxHeight: '90%',
  },
  sheetScroll: {
    width: '100%',
  },
  resetLink: {
    minHeight: 36,
    paddingHorizontal: spacing.xs,
    justifyContent: 'center',
  },
  presetsScroll: {
    gap: spacing.sm,
    paddingVertical: 2,
  },
  presetChip: {
    minHeight: 34,
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  endpointCard: {
    flex: 1,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: 2,
  },
  calendarCard: {
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: spacing.md,
  },
  navIconBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthYearBtn: {
    minHeight: 38,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  monthYearGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  monthYearCell: {
    width: '23%',
    minHeight: 38,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekRow: {
    flexDirection: 'row',
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCellOuter: {
    width: '14.2857%',
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    marginVertical: 1,
  },
  rangeStripHalf: {
    position: 'absolute',
    top: 3,
    bottom: 3,
    width: '50%',
  },
  rangeStripLeft: {
    left: 0,
  },
  rangeStripRight: {
    right: 0,
  },
  dayPill: {
    width: 34,
    height: 34,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  timeCard: {
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: spacing.sm,
  },
  stepperBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: radius.md,
    height: 36,
    overflow: 'hidden',
  },
  stepperBtn: {
    width: 32,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperValueBtn: {
    minWidth: 34,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  quickTimeRow: {
    gap: spacing.xs,
  },
  quickTimeChip: {
    minHeight: 30,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    paddingTop: spacing.xs,
  },
  timeGridCell: {
    width: '15.2%',
    minHeight: 32,
    borderRadius: radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerBtn: {
    flex: 1,
    minHeight: touchTarget.minHeight,
    borderRadius: radius.md,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
});
