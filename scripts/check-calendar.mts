/**
 * 日历纯函数与无障碍结构的回归检查（第 1 轮修复）。
 *
 * 仓库没有单元测试框架、也不允许新增依赖，因此用 Node 内置断言做零依赖检查：
 *   node scripts/check-calendar.mts
 * 这里直接 import TS 源码，依赖 Node 默认的类型剥离（Node ≥ 22.18），
 * 仅作为独立检查使用，不参与 npm run build / lint。
 * 时间相关逻辑只允许在 `todayFrom` 里读本地时区，其余函数必须与本地时区无关，
 * 所以下面同时在跨日时区（Pacific/Apia）下执行验证：
 *   TZ=Pacific/Apia node scripts/check-calendar.mts
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  addDays,
  addMonths,
  addYears,
  buildMonthCells,
  buildMonthWeeks,
  dayOfWeek,
  daysInMonth,
  formatDate,
  isLeapYear,
  todayFrom,
} from "../src/lib/calendar.ts";
import type { CalendarDateParts } from "../src/lib/calendar.ts";

function date(year: number, month: number, day: number): CalendarDateParts {
  return { year, month, day };
}

function iso(value: CalendarDateParts): string {
  return formatDate(value);
}

function calendarDays(year: number, month: number): CalendarDateParts[] {
  return buildMonthCells(year, month)
    .filter((cell) => cell !== null)
    .map((cell) => cell!);
}

function weekDays(year: number, month: number): string[] {
  return buildMonthWeeks(year, month)
    .flat()
    .filter((cell) => cell !== null)
    .map((cell) => formatDate(cell!));
}

function check(name: string, run: () => void): void {
  run();
  console.log(`ok - ${name}`);
}

check("AC-9 2026-12 共 5 个语义周、31 天、12-01 落在周一起始表头的第 2 列", () => {
  const weeks = buildMonthWeeks(2026, 11);
  assert.equal(weeks.length, 5);
  for (const week of weeks) {
    assert.equal(week.length, 7);
  }

  const cells = buildMonthCells(2026, 11);
  assert.equal(cells.length, 35);
  assert.deepEqual(calendarDays(2026, 11).map((cell) => cell.day), [
    1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21,
    22, 23, 24, 25, 26, 27, 28, 29, 30, 31,
  ]);
  // 周一起始：12-01 是周二，前面恰好 1 个空占位（零基索引 1），即表头第 2 列。
  assert.equal(dayOfWeek(2026, 11, 1), 2);
  assert.equal(cells.findIndex((cell) => cell !== null), 1);
  assert.equal(cells[1]?.day, 1);
});

check("AC-9 平年/闰年 2 月天数正确", () => {
  assert.equal(daysInMonth(2024, 1), 29);
  assert.equal(daysInMonth(2026, 1), 28);
  assert.equal(calendarDays(2024, 1).length, 29);
  assert.equal(calendarDays(2026, 1).length, 28);
  assert.equal(isLeapYear(2000), true);
  assert.equal(isLeapYear(1900), false);
});

check("星期计算与 UTC 基准一致（含 2011-12 跨日时区的日期）", () => {
  assert.equal(dayOfWeek(2026, 11, 1), 2);
  assert.equal(dayOfWeek(2026, 11, 24), 4);
  assert.equal(dayOfWeek(2011, 11, 30), 5);
  assert.equal(dayOfWeek(2000, 0, 1), 6);
});

check("修复2 跳过整天的时区：2011-12 仍是不重复的 31 个日历日，上下日各前进一天", () => {
  const december = calendarDays(2011, 11);
  assert.equal(december.length, 31);
  assert.deepEqual(december.map((cell) => cell.day), [
    1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21,
    22, 23, 24, 25, 26, 27, 28, 29, 30, 31,
  ]);
  // 日期键（= React key / aria-label）必须唯一，不能再出现两格同一天。
  const labels = december.map(iso);
  assert.equal(new Set(labels).size, 31);
  assert.equal(new Set(weekDays(2011, 11)).size, 31);
  // 2011-12-30 在 Pacific/Apia 不存在，但导航仍必须挪动一个日历日。
  assert.equal(iso(addDays(date(2011, 11, 29), 1)), "2011-12-30");
  assert.equal(iso(addDays(date(2011, 11, 30), 1)), "2011-12-31");
  assert.equal(iso(addDays(date(2011, 11, 31), -1)), "2011-12-30");
});
check("AC-7 日切换在月末/年末对称进位与借位", () => {
  assert.equal(iso(addDays(date(2026, 11, 31), 1)), "2027-01-01");
  assert.equal(iso(addDays(date(2027, 0, 1), -1)), "2026-12-31");
  assert.equal(iso(addDays(date(2026, 0, 31), 1)), "2026-02-01");
  assert.equal(iso(addDays(date(2024, 1, 28), 1)), "2024-02-29");
  assert.equal(iso(addDays(date(2024, 1, 29), 1)), "2024-03-01");
});

check("AC-6 月切换跨年进位/借位，目标月无该日时截断到月末", () => {
  assert.equal(iso(addMonths(date(2026, 0, 31), 1)), "2026-02-28");
  assert.equal(iso(addMonths(date(2024, 0, 31), 1)), "2024-02-29");
  assert.equal(iso(addMonths(date(2026, 11, 15), 1)), "2027-01-15");
  assert.equal(iso(addMonths(date(2026, 0, 15), -1)), "2025-12-15");
});

check("AC-5 年切换保持月日，2 月 29 日截断到 2 月 28 日", () => {
  assert.equal(iso(addYears(date(2024, 1, 29), 1)), "2025-02-28");
  assert.equal(iso(addYears(date(2024, 1, 29), 4)), "2028-02-29");
  assert.equal(iso(addYears(date(2026, 5, 24), 1)), "2027-06-24");
  assert.equal(iso(addYears(date(2026, 5, 24), -1)), "2025-06-24");
});

check("note 修复：0–99 年不再被 Date 构造器映射到 1900 年代", () => {
  assert.equal(iso(date(99, 5, 24)), "0099-06-24");
  assert.equal(iso(addYears(date(100, 0, 1), -1)), "0099-01-01");
  assert.equal(iso(addMonths(date(100, 0, 1), -1)), "0099-12-01");
  assert.equal(iso(addDays(date(50, 0, 1), -1)), "0049-12-31");
  assert.equal(daysInMonth(0, 1), 29);
});

check("todayFrom 只从实时时钟派生本地今天", () => {
  const snapshot = new Date(2027, 0, 1, 0, 0, 0, 0);
  assert.deepEqual(todayFrom(snapshot), date(2027, 0, 1));
  const lateNight = new Date(2026, 11, 31, 23, 59, 59, 999);
  assert.deepEqual(todayFrom(lateNight), date(2026, 11, 31));
});

// 注意：这里只做源码结构检查，无法证明方向键真的移动了焦点；
// 真实焦点行为需在浏览器里实测（仓库没有可用的 DOM 测试环境）。
check("修复1 网格按周渲染真实 role=\"row\"，仅一个日期进入 Tab 顺序（源码结构检查）", () => {
  const gridSource = readFileSync(
    new URL("../src/components/CalendarGrid.tsx", import.meta.url),
    "utf8",
  );

  assert.match(gridSource, /role="grid"/);
  assert.match(gridSource, /weeks\.map\(/);
  assert.match(gridSource, /role="row"/);
  assert.match(gridSource, /tabIndex=\{dateKey === tabStopKey \? 0 : -1\}/);
  for (const key of ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"]) {
    assert.ok(gridSource.includes(key), `缺少方向键处理：${key}`);
  }
  assert.match(gridSource, /\.focus\(\)/);
});

check("修复3 首屏时钟与选中日期共用同一时间快照", () => {
  const panelSource = readFileSync(
    new URL("../src/components/CalendarPanel.tsx", import.meta.url),
    "utf8",
  );

  assert.match(panelSource, /const \[bootTime\] = useState<Date>\(\(\) => new Date\(\)\)/);
  assert.match(panelSource, /todayFrom\(bootTime\)/);
  assert.match(panelSource, /useCurrentTime\(bootTime\)/);
});

console.log("all calendar checks passed");
