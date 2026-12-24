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
  todayFrom,
} from "../lib/calendar";
import type { CalendarDateParts } from "../lib/calendar";

export function CalendarPanel() {
  // 首屏只取一次时钟快照：实时时钟与默认选中日期共用它，
  // 避免跨本地午夜初始化时两者分属两天（AC-4）。
  const [bootTime] = useState<Date>(() => new Date());
  const [selectedDate, setSelectedDate] = useState<CalendarDateParts>(() =>
    todayFrom(bootTime),
  );
  const now = useCurrentTime(bootTime);
  const today = todayFrom(now);

  return (
    <section className="mt-12 border-t border-night-line pt-10">
      <h2 className="text-2xl font-semibold tracking-tight">日历</h2>

      <div className="mt-4 flex flex-wrap items-baseline gap-x-6 gap-y-1">
        <span className="font-mono text-lg tabular-nums">{formatDateTime(now)}</span>
        <span className="font-mono text-xs text-paper/70">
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
        today={today}
        onSelect={setSelectedDate}
      />
    </section>
  );
}
