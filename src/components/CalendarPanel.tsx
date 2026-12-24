import { useState } from "react";
import { CalendarControls } from "./CalendarControls";
import { CalendarGrid } from "./CalendarGrid";
import { useCurrentTime } from "../hooks/useCurrentTime";
import {
  addDays,
  addMonths,
  addYears,
  formatDate,
  formatDateTime,
  formatMonthTitle,
} from "../lib/calendar";

export function CalendarPanel() {
  const [selectedDate, setSelectedDate] = useState<Date>(() => new Date());
  const now = useCurrentTime();

  return (
    <section className="mt-12 border-t border-rule pt-10">
      <p className="font-mono text-xs tracking-[0.22em] text-accent uppercase">
        Calendar
      </p>
      <h2 className="mt-2 text-2xl font-semibold tracking-tight">日历</h2>

      <div className="mt-4 flex flex-wrap items-baseline gap-x-6 gap-y-1">
        <span className="font-mono text-lg tabular-nums">{formatDateTime(now)}</span>
        <span className="font-mono text-xs text-ink/55">
          选中日期：{formatDate(selectedDate)}
        </span>
      </div>

      <CalendarControls
        onPrevYear={() => setSelectedDate((date) => addYears(date, -1))}
        onNextYear={() => setSelectedDate((date) => addYears(date, 1))}
        onPrevMonth={() => setSelectedDate((date) => addMonths(date, -1))}
        onNextMonth={() => setSelectedDate((date) => addMonths(date, 1))}
        onPrevDay={() => setSelectedDate((date) => addDays(date, -1))}
        onNextDay={() => setSelectedDate((date) => addDays(date, 1))}
      />

      <p className="mt-6 font-mono text-sm">{formatMonthTitle(selectedDate)}</p>
      <CalendarGrid
        viewDate={selectedDate}
        selectedDate={selectedDate}
        today={now}
        onSelect={setSelectedDate}
      />
    </section>
  );
}
