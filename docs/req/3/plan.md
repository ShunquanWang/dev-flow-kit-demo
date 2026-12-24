risk: low

# 需求 #3 首页优化：增加日历 — Plan

- Issue：https://github.com/ShunquanWang/dev-flow-kit-demo/issues/3
- Spec：`docs/req/3/spec.md`（commit `fcd081c`，主人已确认）
- 基准分支：`main`，工作分支：`ShunquanWang/req-3`
- 实现代理：claude；评审代理：codex（见 `.devflow/project.yaml`）

## 风险判定

`risk: low`。本次改动只涉及 `src/` 下的前端组件与纯函数，不触碰 `approval_required_paths`（`migrations/`、`auth/`、`.github/`），无数据迁移、无权限变更、无对外接口变更、不新增依赖。唯一需要留意的边界是日期运算的月末/闰年进位，已在下面的「状态与边界处理」中逐条固定，并由 AC-5/6/7/9 的验证步骤覆盖。

## 方案概述

在首页新增一个日历区块，保持原有 starter 内容不变。用浏览器原生 `Date` 实现日期运算与格式化，不引入第三方日历库。

关键设计取舍：

- **状态最小化**：只保留两个状态——`selectedDate`（用户选中并正在浏览的日期）与 `now`（真实当前时间，每秒刷新）。日历网格、月份标题、日期文本全部由这两者派生，不做冗余状态同步。
- **日期运算写成纯函数**：`addYears` / `addMonths` / `addDays` 等函数只接收参数、返回新的 `Date` 实例，绝不调用 `setFullYear` 之类的原地修改方法（符合不可变约定）。纯函数集中在一个模块里，便于阅读、评审和未来接入测试框架。
- **周起始固定为周一**：spec 允许周一或周日，这里固定周一，中文表头为 `一 二 三 四 五 六 日`，避免实现期摇摆。
- **非本月格子留空**：spec 允许「留空或弱化展示」，选择留空（渲染空占位格），让今天/选中高亮的语义更明确，也省掉一批条件样式。
- **月份索引统一约定**：内部沿用原生 `Date` 的 0 基月份，只在格式化输出时 +1；所有涉及月份的换算都经由本模块的纯函数，禁止在组件里裸写 `±1` 月份运算，避免 off-by-one。

## 改哪些文件（按实施顺序）

1. **`src/lib/calendar.ts`（新增）** — 日期纯函数与格式化，约 90–120 行。
   - 常量：`INTERVAL_MS = 1000`、`WEEK_LABELS`、`WEEK_START_DAY = 1`（周一）、`DAY_MS`。
   - 类型：`export interface CalendarDateParts { year: number; month: number; day: number }`（`month` 为 0 基）。
   - 函数：
     - `daysInMonth(year: number, month: number): number` — 利用 `new Date(year, month + 1, 0).getDate()`，闰年自动正确。
     - `addDays(date: Date, delta: number): Date` — 基于年月日做 `new Date(y, m, d + delta)`，跨月/跨年由 `Date` 规范化处理，规避夏令时下的毫秒加法误差。
     - `addMonths(date: Date, delta: number): Date` — 先月份进位/借位，再把「日」截断到目标月最后一天（`Math.min(day, daysInMonth(target))`）。
     - `addYears(date: Date, delta: number): Date` — 同上对 2 月 29 日截断到 2 月 28 日（非闰年）。
     - `buildMonthCells(viewDate: Date): Array<CalendarDateParts | null>` — 返回当月网格，首位按周一补齐空占位，长度固定为 7 的倍数（含末尾空占位）。
     - `isSameDay(a: Date, b: Date): boolean`、`formatDate(date: Date): string`（`YYYY-MM-DD`）、`formatDateTime(date: Date): string`（`YYYY-MM-DD HH:mm:ss`）、`formatMonthTitle(date: Date): string`（`2026 年 12 月`）。
   - 格式化一律用 `padStart(2, "0")` 手工补零，不用 `toLocaleString` 之类依赖运行时 locale 的 API，保证输出稳定、可断言。
   - 所有函数参数与返回值显式标注类型（公共 API 约定）。

2. **`src/hooks/useCurrentTime.ts`（新增）** — 实时时钟，约 20–30 行。
   - `export function useCurrentTime(intervalMs = INTERVAL_MS): Date`。
   - `useState(() => new Date())` 初始化，`useEffect` 里 `setInterval(() => setNow(new Date()), intervalMs)`，返回清理函数 `clearInterval`。
   - 每次 tick 重新读取 `new Date()` 而不是累加，避免定时器漂移导致时间越走越慢。
   - 兼容 `StrictMode` 的 effect 双调用（清理函数必须归还 interval，否则会双倍刷新）。

3. **`src/components/CalendarGrid.tsx`（新增）** — 月份网格，约 60–80 行。
   - Props：`interface CalendarGridProps { viewDate: Date; selectedDate: Date; today: Date; onSelect: (date: Date) => void }`。
   - 渲染周日历表头 + 日期格；空格子渲染空占位（`aria-hidden`）。
   - 高亮规则：今天用 `border-accent text-accent`（accent 色描边/文字），选中日期用 `bg-ink text-paper`；两者同时成立时选中样式优先，另外保留 `ring` 或角标以仍可辨认「今天」。
   - 单元格为 `<button type="button">`，点击后把该日期通过 `onSelect` 回传给父组件（父组件 `setSelectedDate(date)`），不新增状态。
   - 可访问性：网格用 `role="grid"`，日期格用 `aria-label` 给出完整日期；今天标 `aria-current="date"`，选中标 `aria-selected`。

4. **`src/components/CalendarControls.tsx`（新增）** — 六个切换按钮，约 40–60 行。
   - Props：`{ onPrevYear; onNextYear; onPrevMonth; onNextMonth; onPrevDay; onNextDay }`（全部显式 `() => void`）。
   - 把三组按钮抽成一个 `NAV_GROUPS` 常量数组（`label` + `onClick`）渲染，消除六份重复 JSX（DRY）。
   - 按钮样式复用首页既有风格：`border border-rule px-3 py-1.5 font-mono text-xs`，hover 用 `border-accent text-accent`。
   - 每组按钮用 `aria-label` 说明方向与粒度（如「上一年」），不用纯符号图标。

5. **`src/components/CalendarPanel.tsx`（新增）** — 区块组合与状态，约 80–110 行。
   - 状态：`const [selectedDate, setSelectedDate] = useState(() => new Date())`；`const now = useCurrentTime()`。
   - 派生：`const gridCells = useMemo(() => buildMonthCells(selectedDate), [selectedDate])`。
   - 渲染顺序：区块标题 → 实时时间（`formatDateTime(now)`，`font-mono`）→ 选中日期文本（`formatDate(selectedDate)`）→ `CalendarControls` → 月份标题（`formatMonthTitle`）→ `CalendarGrid`。
   - 回调全部走纯函数：`onNextMonth = () => setSelectedDate((d) => addMonths(d, 1))`，依此类推；每一次更新都产生新 `Date`，不原地改。
   - 区块容器：`mt-12 border-t border-rule pt-10`，与首页上文分隔。

6. **`src/App.tsx`（修改）** — 仅在原有 `<button ...>Count is {count}</button>` 之后追加上 `<CalendarPanel />`，starter 文案、技术栈列表、Count 逻辑一行不动。

7. **不修改**：`package.json`、`package-lock.json`、`.devflow/project.yaml`、`AGENTS.md`、`src/index.css`。现有 theme token（`ink`/`paper`/`rule`/`accent`）已够用，无需扩展主题。

实施约束（来自现有工程配置）：

- `tsconfig.app.json` 开启 `verbatimModuleSyntax`，类型导入必须写 `import type { ... }`。
- 开启 `erasableSyntaxOnly`，不要用 `enum` 或构造器参数属性，月份/粒度之类用字符串字面量联合类型。
- 开启 `noUnusedLocals` / `noUnusedParameters`，删掉不用的 props 与变量。
- oxlint 规则含 `react/rules-of-hooks`，hook 只在组件顶层调用。

## 状态与边界处理

| 场景 | 处理方式 | 覆盖 AC |
| --- | --- | --- |
| 初次打开 | `selectedDate` 与 `now` 均取自同一时刻的 `new Date()`，网格定位当前月，`isSameDay(selectedDate, today)` 成立 → 日期同一格既是今天也是选中 | AC-4 |
| 每秒刷新 | `useCurrentTime` 每 `INTERVAL_MS` 重建 `Date`；时间文本随之更新，网格 `useMemo` 只依赖 `selectedDate`，不因秒级刷新重算 | AC-3 |
| 跨零点 | `today` 由 `now` 派生，零点后高亮自动移到新的一天，选中日期保持不变 | AC-3/4 |
| 下一年 / 上一年 | `addYears` 保持月日，2 月 29 日落到非闰年时截断为 2 月 28 日 | AC-5 |
| 下一月 / 上一月 | `addMonths` 月份进位/借位跨年，目标月无该日时截断到月末（1 月 31 日 → 2 月 28/29 日） | AC-6 |
| 下一日 / 上一日 | `addDays` 用 `new Date(y, m, d ± 1)`，月末、年末自动进位，网格因 `selectedDate` 变化自动切月 | AC-7 |
| 网格首尾补位 | `buildMonthCells` 按周一补齐，末尾补空到 7 的倍数；空占位渲染为无内容格子 | AC-9 |
| 闰年 2 月 | `daysInMonth` 用 `new Date(y, m + 1, 0).getDate()`，2024-02 → 29，2026-02 → 28 | AC-9 |
| 定时器清理 | `useEffect` 返回 `clearInterval`，卸载与 StrictMode 重挂不泄漏 | AC-1（无告警/无重复刷新） |
| 错误处理 | 本功能无 IO、无外部数据源，无需 try/catch；日期运算全部用合法 `Date` 构造，不做用户文本解析 | — |

## 验证方式

仓库无单元测试框架，`.devflow/project.yaml` 显式声明不配置 `test` 命令，且 spec 要求不新增依赖（AC-8），因此本次不引入 vitest 等测试框架。验证分两层：

**A. 自动化命令（必须执行）**

- `npm run lint` → 退出码 0。
- `npm run build`（`tsc -b && vite build`）→ 退出码 0。

**B. 手动验收（`npm run dev` 打开首页，逐条走查）**

| AC | 证明方式 |
| --- | --- |
| AC-1 | 执行上面两条命令，确认退出码 0、无新增 lint/TS 报错 |
| AC-2 | 首页同时可见：标题、技术栈 4 项列表、Count 按钮（点击可自增）+ 新增日历区块（日期、时间、当月网格） |
| AC-3 | 对照系统时钟，区块内 `YYYY-MM-DD HH:mm:ss` 与实际时间一致；静置 ≥2 秒看到秒数递增 |
| AC-4 | 首次打开：网格标题为当前年月，今天格子呈 accent 高亮，选中日期文本等于今天 |
| AC-5 | 点「下一年」→ 年份 +1 且保持同月同日；点「上一年」→ 回到原年份。在浏览器控制台无法直接构造 2 月 29 日选中态时，采用代码走查 + 临时把 `selectedDate` 初值改为 `new Date(2024, 1, 29)` 局部验证：点「下一年」应得到 2025-02-28，页面不报错（验证后还原初值） |
| AC-6 | 选中 12 月点「下一月」→ 下一年 1 月；选中 1 月点「上一月」→ 上一年 12 月；选中 1 月 31 日（或通过连续「下一日」到 1 月 31 日）点「下一月」→ 2 月最后一天 |
| AC-7 | 点「下一日」→ 日期 +1；在月末点「下一日」→ 下月 1 日且网格标题切到下月；走到 12 月 31 日点「下一日」→ 下一年 1 月 1 日；「上一日」对称验证 |
| AC-8 | `git diff main -- package.json package-lock.json` 为空，`dependencies` 与 `devDependencies` 无变化 |
| AC-9 | 切到 2026 年 12 月：确认 12 月 1 日落在表头对应星期列、共 31 个日期格、日期连续无重复遗漏；切到 2024 年 2 月见 29 格、2026 年 2 月见 28 格 |

**C. 后续评审（review 阶段）重点**

- 日期纯函数是否存在原地修改 `Date` 的写法。
- 是否存在组件内裸写月份 `±1` 的运算。
- `useEffect` 清理是否完整、`useMemo` 依赖是否正确。
- 是否引入任何新依赖。

## 不做的事

- 不实现年/月/日三种视图模式（spec 假设 1 已确认）。
- 不实现日程、事件、提醒、节假日、农历。
- 不替换首页 starter 内容。
- 不做国际化切换。
- 不新增 npm 依赖或测试框架。
- 不开 PR（由协调者决定）。
