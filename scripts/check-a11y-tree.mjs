/**
 * 日历网格的列语义检查（第 2 轮修复：月首占位格必须留在可访问性树里）。
 *
 * 浏览器可访问性树会丢掉 aria-hidden 子树，所以这里先把 SSR 渲染结果投影成
 * 「可访问性树里可见的 role 序列」：按 row 分组、丢弃 aria-hidden 子树、保留
 * role / aria-colindex / aria-label，然后断言可访问首周的列位置与星期表头对齐。
 * 断言基于月首非周一的月份（2026-12 的 12-01 是周二，2026-11 的 11-01 是周日）。
 *   node scripts/check-a11y-tree.mjs
 *   TZ=Pacific/Apia node scripts/check-a11y-tree.mjs
 *
 * 该文件是 .mjs（普通 JS），不参与 tsc 构建；依赖的 vite / react-dom 都是现有 devDependencies。
 */
import assert from "node:assert/strict";
import { createServer } from "vite";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const COLUMN_COUNT = 7;
const TODAY = { year: 2026, month: 11, day: 24 };

const server = await createServer({
  appType: "custom",
  logLevel: "error",
  server: { middlewareMode: true },
});

let CalendarGrid;
let dayOfWeek;
let daysInMonth;

try {
  ({ CalendarGrid } = await server.ssrLoadModule("/src/components/CalendarGrid.tsx"));
  ({ dayOfWeek, daysInMonth } = await server.ssrLoadModule("/src/lib/calendar.ts"));
} finally {
  await server.close();
}

function renderMonth(year, month) {
  return renderToStaticMarkup(
    createElement(CalendarGrid, {
      viewDate: { year, month, day: 1 },
      selectedDate: { year, month, day: 1 },
      today: TODAY,
      onSelect: () => {},
    }),
  );
}

function readAttr(attrs, name) {
  const match = attrs.match(new RegExp(`${name}="([^"]*)"`));
  return match ? match[1] : null;
}

/** 按 role="row" 切分渲染结果，得到可访问性树里的行序列（每行一条）。 */
function splitRows(html) {
  return html.split('<div role="row"').slice(1);
}

/** 把一行投影成可访问性树里的 gridcell 序列：丢弃 aria-hidden 子树。 */
function accessibleCells(rowHtml) {
  return rowHtml
    .split('<div role="gridcell"')
    .slice(1)
    .map((piece) => {
      const tagEnd = piece.indexOf(">");
      const attrs = piece.slice(0, tagEnd);
      const content = piece.slice(tagEnd + 1);
      const hidden = /aria-hidden="true"/.test(attrs);

      return {
        label: readAttr(content, "aria-label"),
        colindex: Number(readAttr(attrs, "aria-colindex") ?? Number.NaN),
        hidden,
        hasButton: content.includes("<button "),
      };
    })
    .filter((cell) => !cell.hidden);
}

/** 周一起始的表头里，某日应落在第几列（周一 = 1 … 周日 = 7）。 */
function expectedColumn(year, month, day) {
  return ((dayOfWeek(year, month, day) - 1 + COLUMN_COUNT) % COLUMN_COUNT) + 1;
}

function check(name, run) {
  run();
  console.log(`ok - ${name}`);
}

/** 覆盖月首非周一、周一、周日的月份，以及闰年 2 月。 */
const MONTHS = [
  { year: 2026, month: 11, firstDay: 1 },
  { year: 2026, month: 10, firstDay: 1 },
  { year: 2027, month: 0, firstDay: 1 },
  { year: 2027, month: 1, firstDay: 1 },
  { year: 2024, month: 1, firstDay: 1 },
  { year: 2026, month: 1, firstDay: 1 },
];

function expectedLeadingBlanks(year, month) {
  return (dayOfWeek(year, month, 1) - 1 + COLUMN_COUNT) % COLUMN_COUNT;
}

check("可访问性树：2026-12 首周有 7 个可访问 gridcell，12-01（周二）位于第 2 列", () => {
  const html = renderMonth(2026, 11);

  // 网格必须声明列数；月首占位格不能再被 aria-hidden 从可访问性树里抹掉。
  assert.match(html, /role="grid"[^>]*aria-colcount="7"/);
  assert.equal((html.match(/aria-hidden="true"/g) ?? []).length, 0);

  const rows = splitRows(html);
  // 1 条表头 + 5 个自然周。
  assert.equal(rows.length, 6);

  const headerColumns = rows[0].match(/role="columnheader"[^>]*aria-colindex="(\d+)"/g) ?? [];
  assert.equal(headerColumns.length, 7);

  const firstWeek = accessibleCells(rows[1]);
  assert.equal(firstWeek.length, 7, "首周的可访问列数应为 7，而不是 6");
  assert.deepEqual(
    firstWeek.map((cell) => cell.label),
    [null, "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05", "2026-12-06"],
  );
  assert.equal(firstWeek[0].hasButton, false, "占位格不可聚焦、不含按钮");
  assert.equal(firstWeek[1].colindex, 2, "12-01 的 aria-colindex 应为 2");
  assert.equal(firstWeek.at(-1).colindex, 7);
});

check("可访问性树：每个月每行都是 7 格，aria-colindex 从 1 连续到 7 且与星期表头对齐", () => {
  for (const { year, month, firstDay } of MONTHS) {
    const html = renderMonth(year, month);
    const rows = splitRows(html);
    const weeks = rows.slice(1);
    const monthTitle = `${year}-${String(month + 1).padStart(2, "0")}`;

    assert.match(html, /aria-colcount="7"/);

    let renderedDays = 0;
    for (const [weekIndex, rowHtml] of weeks.entries()) {
      const cells = accessibleCells(rowHtml);

      assert.equal(
        cells.length,
        COLUMN_COUNT,
        `${monthTitle} 第 ${weekIndex + 1} 周的可访问格数应为 7`,
      );
      assert.deepEqual(
        cells.map((cell) => cell.colindex),
        [1, 2, 3, 4, 5, 6, 7],
        `${monthTitle} 第 ${weekIndex + 1} 周的列位应连续`,
      );

      for (const [columnIndex, cell] of cells.entries()) {
        if (!cell.label) {
          // 空白日：有 gridcell 语义和列位，但没有可聚焦内容。
          assert.equal(cell.hasButton, false);
          assert.equal(cell.colindex, columnIndex + 1);
          continue;
        }

        const [cellYear, cellMonth, cellDay] = cell.label.split("-").map(Number);
        assert.equal(cellMonth, month + 1, `${cell.label} 不应出现在 ${monthTitle} 网格里`);
        assert.equal(
          cell.colindex,
          expectedColumn(cellYear, cellMonth - 1, cellDay),
          `${cell.label} 的列位与星期不一致`,
        );
        renderedDays += 1;
      }
    }

    assert.equal(renderedDays, daysInMonth(year, month), `${monthTitle} 日期格数量不对`);

    // 月首空位 + 12-01 的列位，决定首周可访问序列的形状。
    const leadingBlanks = expectedLeadingBlanks(year, month);
    const firstWeek = accessibleCells(weeks[0]);
    const firstDateIndex = firstWeek.findIndex((cell) => cell.label !== null);

    if (leadingBlanks > 0) {
      assert.ok(firstWeek.slice(0, leadingBlanks).every((cell) => cell.label === null));
    }
    assert.equal(firstDateIndex, leadingBlanks, `${monthTitle} 月首空位数不对`);
    assert.equal(
      firstWeek[firstDateIndex].label,
      `${monthTitle}-${String(firstDay).padStart(2, "0")}`,
    );
  }
});

check("可访问性树：月首为周一的月份没有空占位，首格就是 1 日", () => {
  const html = renderMonth(2027, 1);
  const rows = splitRows(html);
  const firstWeek = accessibleCells(rows[1]);

  assert.equal(firstWeek.length, 7);
  assert.equal(firstWeek[0].label, "2027-02-01");
  assert.equal(firstWeek[0].colindex, 1);
});

check("可访问性树：表头 7 列都声明了从 1 开始的列位", () => {
  const html = renderMonth(2026, 11);
  const header = splitRows(html)[0];
  const colindexes = [...header.matchAll(/role="columnheader"[^>]*aria-colindex="(\d+)"/g)].map(
    (match) => Number(match[1]),
  );

  assert.deepEqual(colindexes, [1, 2, 3, 4, 5, 6, 7]);
  assert.equal((header.match(/role="columnheader"/g) ?? []).length, 7);
});

console.log("all a11y tree checks passed");
