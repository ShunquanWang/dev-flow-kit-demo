export const INTERVAL_MS = 1000;
export const WEEK_START_DAY = 1;
export const WEEK_LABELS = ["一", "二", "三", "四", "五", "六", "日"] as const;

/**
 * 日历日期，用「年 + 0 基月份 + 日」表示。
 * 该表示与时刻、本地时区无关：不经过 `Date` 的本地时区规范化，
 * 因此跳过整天的时区（如 2011-12 的 Pacific/Apia）也不会把两天折叠成一天。
 */
export interface CalendarDateParts {
  year: number;
  month: number;
  day: number;
}

const DAYS_PER_WEEK = 7;
const MONTHS_PER_YEAR = 12;
const MONTH_LENGTHS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31] as const;
/** Sakamoto 算法的月份偏移，配合 0 基月份使用。 */
const WEEKDAY_OFFSETS = [0, 3, 2, 5, 0, 3, 5, 1, 4, 6, 2, 4] as const;

function mod(value: number, base: number): number {
  return ((value % base) + base) % base;
}

function pad(value: number, length: number): string {
  return String(value).padStart(length, "0");
}

/** 公历闰年判定，纯整数运算，不依赖 Date。 */
export function isLeapYear(year: number): boolean {
  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}

/** 目标年月的天数，闰年由纯整数规则判定。 */
export function daysInMonth(year: number, month: number): number {
  if (month === 1) {
    return isLeapYear(year) ? 29 : 28;
  }

  return MONTH_LENGTHS[month];
}

/** 星期几，0 为周日。纯整数运算，与时刻、本地时区无关。 */
export function dayOfWeek(year: number, month: number, day: number): number {
  const adjustedYear = month < 2 ? year - 1 : year;
  const offset =
    adjustedYear +
    Math.floor(adjustedYear / 4) -
    Math.floor(adjustedYear / 100) +
    Math.floor(adjustedYear / 400) +
    WEEKDAY_OFFSETS[month] +
    day;

  return mod(offset, DAYS_PER_WEEK);
}

/** 从实时时钟派生本地的「今天」，是唯一与本地时区有关的一步。 */
export function todayFrom(now: Date): CalendarDateParts {
  return { year: now.getFullYear(), month: now.getMonth(), day: now.getDate() };
}

/** 返回偏移 delta 个日历日后的新日期，跨月、跨年自动进位/借位。 */
export function addDays(date: CalendarDateParts, delta: number): CalendarDateParts {
  let year = date.year;
  let month = date.month;
  let day = date.day + delta;

  while (day > daysInMonth(year, month)) {
    day -= daysInMonth(year, month);
    month += 1;
    if (month >= MONTHS_PER_YEAR) {
      month = 0;
      year += 1;
    }
  }

  while (day < 1) {
    month -= 1;
    if (month < 0) {
      month = MONTHS_PER_YEAR - 1;
      year -= 1;
    }
    day += daysInMonth(year, month);
  }

  return { year, month, day };
}

/** 返回偏移 delta 月后的新日期，目标月无该日时截断到月末。 */
export function addMonths(date: CalendarDateParts, delta: number): CalendarDateParts {
  const totalMonths = date.year * MONTHS_PER_YEAR + date.month + delta;
  const year = Math.floor(totalMonths / MONTHS_PER_YEAR);
  const month = totalMonths - year * MONTHS_PER_YEAR;
  const day = Math.min(date.day, daysInMonth(year, month));

  return { year, month, day };
}

/** 返回偏移 delta 年后的新日期，2 月 29 日落到非闰年时截断为 2 月 28 日。 */
export function addYears(date: CalendarDateParts, delta: number): CalendarDateParts {
  const year = date.year + delta;
  const day = Math.min(date.day, daysInMonth(year, date.month));

  return { year, month: date.month, day };
}

/**
 * 生成某月的日历网格，周一起始，首尾用 null 补齐到整周。
 * 返回扁平数组，便于整体断言当月的日期数量与顺序。
 */
export function buildMonthCells(
  year: number,
  month: number,
): Array<CalendarDateParts | null> {
  const leadingBlanks =
    (dayOfWeek(year, month, 1) - WEEK_START_DAY + DAYS_PER_WEEK) % DAYS_PER_WEEK;
  const cells: Array<CalendarDateParts | null> = [];
  const totalDays = daysInMonth(year, month);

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

/** 同 {@link buildMonthCells}，但按「周」切片，供语义化的表格行渲染。 */
export function buildMonthWeeks(
  year: number,
  month: number,
): Array<Array<CalendarDateParts | null>> {
  const cells = buildMonthCells(year, month);
  const weeks: Array<Array<CalendarDateParts | null>> = [];

  for (let index = 0; index < cells.length; index += DAYS_PER_WEEK) {
    weeks.push(cells.slice(index, index + DAYS_PER_WEEK));
  }

  return weeks;
}

export function isSameDay(a: CalendarDateParts, b: CalendarDateParts): boolean {
  return a.year === b.year && a.month === b.month && a.day === b.day;
}

export function isSameMonth(a: CalendarDateParts, b: CalendarDateParts): boolean {
  return a.year === b.year && a.month === b.month;
}

function padYear(year: number): string {
  return year < 0 ? `-${pad(-year, 4)}` : pad(year, 4);
}

/** 格式化为 YYYY-MM-DD。 */
export function formatDate(date: CalendarDateParts): string {
  return `${padYear(date.year)}-${pad(date.month + 1, 2)}-${pad(date.day, 2)}`;
}

/** 格式化为 YYYY-MM-DD HH:mm:ss，入参是实时时钟读数。 */
export function formatDateTime(date: Date): string {
  const month = pad(date.getMonth() + 1, 2);
  const day = pad(date.getDate(), 2);
  const time = `${pad(date.getHours(), 2)}:${pad(date.getMinutes(), 2)}:${pad(date.getSeconds(), 2)}`;

  return `${padYear(date.getFullYear())}-${month}-${day} ${time}`;
}

/** 格式化为 YYYY 年 M 月。 */
export function formatMonthTitle(date: CalendarDateParts): string {
  return `${date.year} 年 ${date.month + 1} 月`;
}
