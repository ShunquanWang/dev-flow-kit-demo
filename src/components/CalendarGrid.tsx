import { useMemo } from "react";
import {
  buildMonthCells,
  formatDate,
  isSameDay,
  WEEK_LABELS,
} from "../lib/calendar";

interface CalendarGridProps {
  viewDate: Date;
  selectedDate: Date;
  today: Date;
  onSelect: (date: Date) => void;
}

const BASE_CELL_CLASS =
  "flex h-10 w-full items-center justify-center border font-mono text-sm transition";

function getCellClass(isToday: boolean, isSelected: boolean): string {
  if (isSelected) {
    return isToday
      ? `${BASE_CELL_CLASS} border-ink bg-ink text-paper ring-2 ring-accent ring-offset-2 ring-offset-paper`
      : `${BASE_CELL_CLASS} border-ink bg-ink text-paper`;
  }

  if (isToday) {
    return `${BASE_CELL_CLASS} border-accent text-accent`;
  }

  return `${BASE_CELL_CLASS} border-rule text-ink hover:border-accent hover:text-accent`;
}

export function CalendarGrid({
  viewDate,
  selectedDate,
  today,
  onSelect,
}: CalendarGridProps) {
  const cells = useMemo(() => buildMonthCells(viewDate), [viewDate]);

  return (
    <div
      role="grid"
      aria-label={`${formatDate(viewDate)} 日历`}
      className="mt-4 grid max-w-md grid-cols-7 gap-1"
    >
      <div role="row" className="contents">
        {WEEK_LABELS.map((label) => (
          <div
            key={label}
            role="columnheader"
            className="flex h-8 items-center justify-center font-mono text-xs text-ink/55"
          >
            {label}
          </div>
        ))}
      </div>

      <div role="row" className="contents">
        {cells.map((cell, index) => {
          if (!cell) {
            return (
              <div key={`empty-${index}`} role="gridcell" aria-hidden="true" />
            );
          }

          const cellDate = new Date(cell.year, cell.month, cell.day);
          const isToday = isSameDay(cellDate, today);
          const isSelected = isSameDay(cellDate, selectedDate);

          return (
            <div
              key={formatDate(cellDate)}
              role="gridcell"
              aria-selected={isSelected}
              className="p-0.5"
            >
              <button
                type="button"
                aria-label={formatDate(cellDate)}
                aria-current={isToday ? "date" : undefined}
                className={getCellClass(isToday, isSelected)}
                onClick={() => onSelect(cellDate)}
              >
                {cell.day}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
