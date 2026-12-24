/**
 * 日历网格静态渲染检查（第 1 轮修复：语义行列 / 单一 Tab 停靠点 / 跳过整天的时区）。
 *
 * 仓库没有测试框架、也不允许新增依赖，所以借 Vite 的 SSR 模块加载器把 TSX 组件
 * 渲染成静态 HTML，再用 Node 内置断言核对结构：
 *   node scripts/check-render.mjs
 *   TZ=Pacific/Apia node scripts/check-render.mjs
 *
 * 该文件是 .mjs（普通 JS），不参与 tsc 构建；依赖的 vite / react-dom 都是现有 devDependencies。
 */
import assert from "node:assert/strict";
import { createServer } from "vite";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const server = await createServer({
  appType: "custom",
  logLevel: "error",
  server: { middlewareMode: true },
});

let CalendarGrid;
let addDays;
let CalendarPanel;

try {
  ({ CalendarGrid } = await server.ssrLoadModule("/src/components/CalendarGrid.tsx"));
  ({ addDays } = await server.ssrLoadModule("/src/lib/calendar.ts"));
  ({ CalendarPanel } = await server.ssrLoadModule("/src/components/CalendarPanel.tsx"));
} finally {
  await server.close();
}

const TODAY = { year: 2026, month: 11, day: 24 };

function render(view, selected) {
  return renderToStaticMarkup(
    createElement(CalendarGrid, {
      viewDate: view,
      selectedDate: selected,
      today: TODAY,
      onSelect: () => {},
    }),
  );
}

function count(html, pattern) {
  return (html.match(pattern) ?? []).length;
}

function dateLabels(html) {
  return html.match(/aria-label="\d{4}-\d{2}-\d{2}"/g) ?? [];
}

function check(name, run) {
  run();
  console.log(`ok - ${name}`);
}

check("2026-12 每个自然周都是一条 role=\"row\"", () => {
  const html = render({ year: 2026, month: 11, day: 1 }, { year: 2026, month: 11, day: 1 });

  // 表头 1 行 + 5 个日期周 = 6 行；此前 35 个日期格共用一个 role="row"。
  assert.equal(count(html, /role="row"/g), 6);
  assert.equal(count(html, /role="columnheader"/g), 7);
  assert.equal(count(html, /role="gridcell"/g), 35);
  assert.equal(count(html, /<button /g), 31);
});

check("只有一个日期进入 Tab 顺序，且只有一格 aria-selected / aria-current", () => {
  const html = render({ year: 2026, month: 11, day: 1 }, { year: 2026, month: 11, day: 1 });

  assert.equal(count(html, /tabindex="0"/g), 1);
  assert.equal(count(html, /tabindex="-1"/g), 30);
  assert.equal(count(html, /aria-selected="true"/g), 1);
  assert.equal(count(html, /aria-current="date"/g), 1);
  assert.equal(new Set(dateLabels(html)).size, 31);
});

check("Tab 停靠点跟随选中日期，占位格既不含按钮也不带 aria-label", () => {
  const html = render({ year: 2026, month: 11, day: 15 }, { year: 2026, month: 11, day: 15 });
  const tabStop = html.match(/aria-label="([^"]+)"[^>]*tabindex="0"/)?.[1];

  assert.equal(tabStop, "2026-12-15");
  // 2026-12：首 1 个 + 末尾 3 个补位格，共 35 格、31 个日期按钮。
  assert.equal(count(html, /<div role="gridcell" aria-colindex="\d+" class="p-0.5"><\/div>/g), 4);
  assert.equal(count(html, /<button /g), 31);
});

check("跳过整天的时区：2011-12 仍是 31 个不重复的日期格，上一日落到 2011-12-30", () => {
  const skipped = render({ year: 2011, month: 11, day: 30 }, { year: 2011, month: 11, day: 30 });
  const labels = dateLabels(skipped);

  assert.equal(labels.length, 31);
  assert.equal(new Set(labels).size, 31);
  assert.equal(count(skipped, /aria-selected="true"/g), 1);
  assert.equal(count(skipped, /tabindex="0"/g), 1);

  const previous = addDays({ year: 2011, month: 11, day: 31 }, -1);
  const previousGrid = render(
    { year: previous.year, month: previous.month, day: previous.day },
    previous,
  );
  const selectedLabel = previousGrid.match(
    /aria-selected="true"[^>]*>.*?<button[^>]*aria-label="([^"]+)"/s,
  )?.[1];

  assert.equal(selectedLabel, "2011-12-30");
});

check("首屏跨本地午夜：时钟与选中日期取自同一快照，仍有一格 aria-current=\"date\"", () => {
  const RealDate = globalThis.Date;
  const lateNight = new RealDate(2026, 11, 31, 23, 59, 59, 999).getTime();
  const afterMidnight = new RealDate(2027, 0, 1, 0, 0, 0, 0).getTime();
  let clockReads = 0;

  // 模拟真机上「两次读时钟恰好跨过午夜」的退化情况。
  class FakeDate extends RealDate {
    constructor(...args) {
      if (args.length === 0) {
        super(clockReads === 0 ? lateNight : afterMidnight);
        clockReads += 1;
      } else {
        super(...args);
      }
    }
  }

  globalThis.Date = FakeDate;
  let html;
  try {
    html = renderToStaticMarkup(createElement(CalendarPanel));
  } finally {
    globalThis.Date = RealDate;
  }

  assert.equal(count(html, /aria-current="date"/g), 1);
  assert.ok(html.includes("2026-12-31 23:59:59"), "时钟与选中日期应同为 2026-12-31");
  assert.ok(html.includes("选中日期：2026-12-31"));
});

console.log("all render checks passed");
