export const INTERVAL_MS = 1000;
export const DAY_MS = 24 * 60 * 60 * 1000;
export const WEEK_START_DAY = 1;
export const WEEK_LABELS = ["一", "二", "三", "四", "五", "六", "日"] as const;

export interface CalendarDateParts {
  year: number;
  month: number;
  day: number;
}

const DAYS_PER_WEEK = 7;
const MONTHS_PER_YEAR = 12;

function pad(value: number, length: number): string {
  return String(value).padStart(length, "0");
}

/** 目标年月的天数，闰年由原生 Date 规范化处理。 */
export function daysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

/** 返回偏移 delta 天后的新 Date，不修改入参。 */
export function addDays(date: Date, delta: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + delta);
}

/** 返回偏移 delta 月后的新 Date，目标月无该日时截断到月末。 */
export function addMonths(date: Date, delta: number): Date {
  const totalMonths =
    date.getFullYear() * MONTHS_PER_YEAR + date.getMonth() + delta;
  const targetYear = Math.floor(totalMonths / MONTHS_PER_YEAR);
  const targetMonth = totalMonths - targetYear * MONTHS_PER_YEAR;
  const targetDay = Math.min(date.getDate(), daysInMonth(targetYear, targetMonth));
  return new Date(targetYear, targetMonth, targetDay);
}

/** 返回偏移 delta 年后的新 Date，2 月 29 日落到非闰年时截断为 2 月 28 日。 */
export function addYears(date: Date, delta: number): Date {
  const targetYear = date.getFullYear() + delta;
  const targetMonth = date.getMonth();
  const targetDay = Math.min(date.getDate(), daysInMonth(targetYear, targetMonth));
  return new Date(targetYear, targetMonth, targetDay);
}

/** 生成某月的日历网格，周一起始，首尾用 null 补齐到整周。 */
export function buildMonthCells(viewDate: Date): Array<CalendarDateParts | null> {
  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const firstWeekday = new Date(year, month, 1).getDay();
  const leadingBlanks = (firstWeekday - WEEK_START_DAY + DAYS_PER_WEEK) % DAYS_PER_WEEK;
  const totalDays = daysInMonth(year, month);
  const cells: Array<CalendarDateParts | null> = [];

  for (let index = 0; index < leadingBlanks; index += 1) {
    cells.push(null);
  }
  for (let day = 1; day <= totalDays; day += 1) {
    cells.push({ year, month, day });
  }
  while (cells.length % DAYS_PER_WEEK !== 0) {
    cells.push(null);
  }

  return cells;
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

/** 格式化为 YYYY-MM-DD。 */
export function formatDate(date: Date): string {
  const year = pad(date.getFullYear(), 4);
  const month = pad(date.getMonth() + 1, 2);
  const day = pad(date.getDate(), 2);
  return `${year}-${month}-${day}`;
}

/** 格式化为 YYYY-MM-DD HH:mm:ss。 */
export function formatDateTime(date: Date): string {
  const time = `${pad(date.getHours(), 2)}:${pad(date.getMinutes(), 2)}:${pad(date.getSeconds(), 2)}`;
  return `${formatDate(date)} ${time}`;
}

/** 格式化为 YYYY 年 M 月。 */
export function formatMonthTitle(date: Date): string {
  return `${date.getFullYear()} 年 ${date.getMonth() + 1} 月`;
}
