import { useLayoutEffect, useMemo, useRef } from "react";
import type { KeyboardEvent } from "react";
import {
  addDays,
  buildMonthWeeks,
  daysInMonth,
  formatDate,
  formatMonthTitle,
  isSameDay,
  isSameMonth,
  WEEK_LABELS,
} from "../lib/calendar";
import type { CalendarDateParts } from "../lib/calendar";

interface CalendarGridProps {
  viewDate: CalendarDateParts;
  selectedDate: CalendarDateParts;
  today: CalendarDateParts;
  onSelect: (date: CalendarDateParts) => void;
}

const BASE_CELL_CLASS =
  "flex h-10 w-full items-center justify-center border font-mono text-sm transition focus-visible:ring-2 focus-visible:ring-night-accent focus-visible:ring-offset-1 focus-visible:ring-offset-night focus-visible:outline-none";

/**
 * 网格列数固定为 7，与表头的 7 个星期列一一对应。
 * 每一行（含表头）都渲染完整 7 格，月首/月尾的空白日也是真实的 gridcell，
 * 只是没有内容和可聚焦元素；这样辅助技术的行内列位置与表头不会错位。
 */
const COLUMN_COUNT = WEEK_LABELS.length;

/** 方向键按「日历日」移动焦点，跨月时由选中日期带动网格切月。 */
const ARROW_DELTAS: Record<string, number> = {
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -7,
  ArrowDown: 7,
};

function getCellClass(isToday: boolean, isSelected: boolean): string {
  if (isSelected) {
    return isToday
      ? `${BASE_CELL_CLASS} border-paper bg-paper text-night ring-2 ring-night-accent ring-offset-2 ring-offset-night`
      : `${BASE_CELL_CLASS} border-paper bg-paper text-night`;
  }

  if (isToday) {
    return `${BASE_CELL_CLASS} border-night-accent text-night-accent`;
  }

  return `${BASE_CELL_CLASS} border-night-line text-paper hover:border-night-accent hover:text-night-accent`;
}

export function CalendarGrid({
  viewDate,
  selectedDate,
  today,
  onSelect,
}: CalendarGridProps) {
  const gridRef = useRef<HTMLDivElement>(null);
  const pendingFocusRef = useRef<CalendarDateParts | null>(null);
  const weeks = useMemo(
    () => buildMonthWeeks(viewDate.year, viewDate.month),
    [viewDate.year, viewDate.month],
  );

  // 只让一个日期进入 Tab 顺序：选中日期在本月时用它，否则退回本月 1 日。
  const tabStopDate = isSameMonth(selectedDate, viewDate)
    ? selectedDate
    : { year: viewDate.year, month: viewDate.month, day: 1 };
  const tabStopKey = formatDate(tabStopDate);

  // 方向键可能把选中日期移到相邻月份，等新月份的网格提交到 DOM 后再移焦。
  useLayoutEffect(() => {
    const pendingFocus = pendingFocusRef.current;
    if (!pendingFocus) {
      return;
    }

    pendingFocusRef.current = null;
    const key = formatDate(pendingFocus);
    const target = gridRef.current?.querySelector<HTMLButtonElement>(
      `button[data-date="${key}"]`,
    );
    target?.focus();
  });

  function handleKeyDown(
    event: KeyboardEvent<HTMLButtonElement>,
    date: CalendarDateParts,
  ) {
    const delta = ARROW_DELTAS[event.key];
    let target: CalendarDateParts;

    if (delta !== undefined) {
      target = addDays(date, delta);
    } else if (event.key === "Home") {
      // spec 未规定 Home/End：这里对齐网格导航习惯，跳到当月首/末日，
      // 而不是 WAI-ARIA 日期选择器示例里的「本周首/末」。
      target = { year: date.year, month: date.month, day: 1 };
    } else if (event.key === "End") {
      target = {
        year: date.year,
        month: date.month,
        day: daysInMonth(date.year, date.month),
      };
    } else {
      return;
    }

    event.preventDefault();
    pendingFocusRef.current = target;
    onSelect(target);
  }

  return (
    <div
      ref={gridRef}
      role="grid"
      aria-label={`${formatMonthTitle(viewDate)}日历`}
      aria-colcount={COLUMN_COUNT}
      className="mt-4 max-w-md"
    >
      <div role="row" className="grid grid-cols-7 gap-1">
        {WEEK_LABELS.map((label, columnIndex) => (
          <div
            key={label}
            role="columnheader"
            aria-colindex={columnIndex + 1}
            aria-label={`星期${label}`}
            className="flex h-8 items-center justify-center font-mono text-xs text-paper/70"
          >
            {label}
          </div>
        ))}
      </div>

      {weeks.map((week, weekIndex) => (
        <div
          key={`week-${weekIndex}`}
          role="row"
          className="mt-1 grid grid-cols-7 gap-1"
        >
          {week.map((cell, cellIndex) => {
            if (!cell) {
              // 空白日保留 gridcell 语义（无内容、不可聚焦），并声明真实列位，
              // 否则可访问性树里首周会缺格，日期与星期表头错位。
              return (
                <div
                  key={`empty-${weekIndex}-${cellIndex}`}
                  role="gridcell"
                  aria-colindex={cellIndex + 1}
                  className="p-0.5"
                />
              );
            }

            const dateKey = formatDate(cell);
            const isToday = isSameDay(cell, today);
            const isSelected = isSameDay(cell, selectedDate);

            return (
              <div
                key={dateKey}
                role="gridcell"
                aria-colindex={cellIndex + 1}
                aria-selected={isSelected}
                className="p-0.5"
              >
                <button
                  type="button"
                  data-date={dateKey}
                  aria-label={dateKey}
                  aria-current={isToday ? "date" : undefined}
                  tabIndex={dateKey === tabStopKey ? 0 : -1}
                  className={getCellClass(isToday, isSelected)}
                  onClick={() => onSelect(cell)}
                  onKeyDown={(event) => handleKeyDown(event, cell)}
                >
                  {cell.day}
                </button>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
