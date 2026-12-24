ui: true

# 需求 #9 首页背景优化（整页深色画布） — Spec

- Issue：https://github.com/ShunquanWang/dev-flow-kit-demo/issues/9
- 需求口径：Issue 评论 [8029289416](https://github.com/ShunquanWang/dev-flow-kit-demo/issues/9#issuecomment-8029289416)（主人已确认「按建议执行」）
- intake 结论：原 Issue 只有「首页背景改成黑色」一句，NEEDS_INFO 后已补齐口径（见下）
- 基准分支：`origin/main`（基线 `1483264`），开发分支 `orca/req-9`（已 `git fetch origin`，落后 0 个提交）
- 状态：待确认（spec 阶段产出，未实现）

## 背景与目标

首页是浅色纸感主题：`body` 用 `--color-paper #f4efe4`，正文用 `--color-ink #161410`，卡片是 `bg-white/40`，日历格与分隔线用 `--color-rule`。本需求把整页画布（含日历区块）永久改为深色，底色为新增的近黑 token `--color-night: #0d0b09`，并把文字、边框、卡片、按钮、日历格同步改成深色方案，正文对比度 ≥ 4.5:1。

目标：打开首页即是一块连续的近黑画布，所有内容在深色底上清晰可读，布局、字体、组件结构与交互行为全部保持不变。

## 需求口径（主人已确认，逐条作为验收依据）

1. **范围**：整页画布（含日历区块）背景改为深色。
2. **色值**：新增近黑 token `--color-night: #0d0b09`，由 `body` 引用；本次只换底色，不加渐变/纹理/阴影。
3. **文字与组件**：文字、边框、卡片、按钮、日历格同步改为深色方案，正文对比度 ≥ 4.5:1；布局、字体、组件结构不变。
4. **切换方式**：永久深色，不做浅/深切换，不跟随 `prefers-color-scheme`。
5. **验收口径**：body 背景为指定色值 + 正文对比度 ≥ 4.5:1 + build/lint/test 全绿 + 改前改后截图。

## 现状（实测）

- `src/index.css`：`@theme` 定义 `--color-ink #161410`、`--color-paper #f4efe4`、`--color-rule #d8d0c2`、`--color-accent #c2410c`；`body { background: var(--color-paper); color: var(--color-ink) }`。
- 颜色类只出现在 `src/App.tsx`、`src/components/CalendarPanel.tsx`、`src/components/CalendarGrid.tsx`、`src/components/CalendarControls.tsx` 与 `src/index.css` 的 `body` 规则里；`src/lib/calendar.ts`、`scripts/`、`index.html` 不含颜色。
- 现状对比度（WCAG 2.1，sRGB）：正文 `ink` on `paper` **16.04:1**；`ink/70` on `paper` **6.38:1**；`ink/55` on `paper` **3.90:1**（已低于 AA 4.5）；`accent` on `paper` **4.52:1**。
- 关键约束：`accent #c2410c` 直接放到 `--color-night` 上只有 **3.79:1**，不满足 4.5:1，因此深色方案必须同时引入更亮的强调色 token；`ink` 在 night 上只有 **1.07:1**，正文前景必须换成 `paper`。

## 范围

### 做

- 在 `src/index.css` 的 `@theme` 中新增深色 token 组，并让 `body` 的背景与文字引用新 token（`background: var(--color-night)`）。
- 把整站现有颜色类替换为深色方案，覆盖：顶部小字、正文段落、技术栈卡片（底/框/次要文字）、主按钮（含 hover）、日历区块分隔线、选中日期行、星期表头、普通日期格（含 hover）、今天、选中格、选中+今天、焦点环与 `ring-offset`、六个导航按钮（含 hover）。
- 记录并在回执中给出对比度自检结果（用附录 A 的零依赖命令，不新增脚本文件与依赖）。
- 产出改前/改后截图（见「假设 5」）。

### 不做什么

- 不做浅/深切换、不跟随 `prefers-color-scheme`、不做主题持久化（无 `localStorage`/`matchMedia`/`data-theme`），不出现切换按钮。
- 不加渐变、纹理、阴影、光晕、圆角/描边改造；除颜色外不改任何视觉样式。
- 不改布局、字体、字号、字重、行高、间距、DOM 层级、组件拆分与文案。
- 不改交互逻辑与日期逻辑（`src/lib/calendar.ts` 不动），不改 `scripts/`、`.devflow/project.yaml`、`index.html`。
- 不新增 npm 依赖，不改 `build`/`lint`/`test` 命令语义，不新增测试框架。
- 不把截图二进制提交进仓库（见假设 5）。
- 不做 SEO / i18n / meta（如 `theme-color`）增强。

## 实现口径与假设（intake 理解，待主人确认）

### 假设 1：token 命名与取值

在 `src/index.css` 的 `@theme` 中新增（已有 token 保留，其中的 `paper` 继续作为深色方案的前景/反色块颜色）：

| token | 值 | 用途 |
| --- | --- | --- |
| `--color-night` | `#0d0b09` | 画布底色，`body` 引用（口径指定，不可改） |
| `--color-night-raised` | `#191612` | 卡片 / 抬升面（替代 `bg-white/40`） |
| `--color-night-line` | `#7a6f62` | 边框、分隔线、日历格描边（替代 `rule` / `ink` 描边） |
| `--color-night-accent` | `#f97316` | 强调色：顶部小字、今天、hover、焦点环（替代 `accent`） |
| `--color-paper` | `#f4efe4` | 保留原值，作为深色方案的主前景文字与按钮/选中格的反色底 |

命名只是约定，若实现时采用等价命名，需在回执里列出「旧类 → 新类」映射；但 `--color-night: #0d0b09` 这一条必须原样存在且被 `body` 引用。

### 假设 2：组件换色映射

| 位置 | 现状 | 深色方案 |
| --- | --- | --- |
| `body`（`index.css`） | `background: var(--color-paper); color: var(--color-ink)` | `background: var(--color-night); color: var(--color-paper)` |
| 顶部小字（App） | `text-accent` | `text-night-accent` |
| 正文段落（App） | `text-ink/70` | `text-paper/70` |
| 技术栈卡片（App） | `border-rule bg-white/40` | `border-night-line bg-night-raised` |
| 卡片右侧说明（App） | `text-ink/55` | `text-paper/70` |
| 主按钮（App） | `border-ink bg-ink text-paper hover:bg-accent hover:border-accent` | `border-paper bg-paper text-night hover:bg-night-accent hover:border-night-accent hover:text-night` |
| 日历区块上边线（Panel） | `border-t border-rule` | `border-t border-night-line` |
| 「选中日期：…」（Panel） | `text-ink/55` | `text-paper/70` |
| 星期表头（Grid） | `text-ink/55` | `text-paper/70` |
| 普通日期格（Grid） | `border-rule text-ink hover:border-accent hover:text-accent` | `border-night-line text-paper hover:border-night-accent hover:text-night-accent` |
| 今天（Grid） | `border-accent text-accent` | `border-night-accent text-night-accent` |
| 选中格（Grid） | `border-ink bg-ink text-paper` | `border-paper bg-paper text-night` |
| 选中且今天 / 焦点环（Grid） | `ring-accent ring-offset-paper`、`focus-visible:ring-accent focus-visible:ring-offset-paper` | `ring-night-accent ring-offset-night` |
| 导航按钮（Controls） | `border-rule hover:border-accent hover:text-accent` | `border-night-line hover:border-night-accent hover:text-night-accent` |

「选中日期格 / 主按钮」用 `paper` 底 + `night` 字，是与现状 `ink` 底 + `paper` 字最直接的镜像，且对比度最高；强调色则换成更亮的 `night-accent`，保留原来「强调用暖色」的观感。

### 假设 3：对比度计算方法

- 按 WCAG 2.1 相对亮度公式（sRGB 通道线性化后按 0.2126/0.7152/0.0722 加权）计算 `(L1+0.05)/(L2+0.05)`，不取整、不做四舍五入后再比较。
- 带透明度的前景（如 `text-paper/70`）先把 alpha 合成到实际父级背景上（得到不透明色）再计算；由于 Tailwind v4 的 `/70` 走 `color-mix`，浏览器实际像素与 sRGB 直混可能有千分位差异，任一侧计算只要 ≥ 4.5 即通过；临界值（4.5±0.05）必须用 DevTools 取实际渲染像素复核。
- 阈值：所有文字（含次级说明文字）≥ 4.5:1；非文本的组件边框、分隔线、聚焦环 ≥ 3:1（WCAG 1.4.11）。
- 复核用附录 A 的零依赖命令（`node` + 正则读取 `src/index.css`），结果写进实现回执与 review/verify 结论。

### 假设 4：次级文字一并达标

现状 `text-ink/55` 是 3.90:1，本身就低于 AA。深色化时把这类说明文字统一换成 `text-paper/70`（8.58:1 / 卡片上 8.15:1），字号、字重、位置均不变。这是修复既有不达标，不是扩大需求。

### 假设 5：截图位置与工具

- 改前截图：`origin/main`（`1483264`）本地面貌；改后截图：本分支实现后的本地面貌。两张都取 `npm run dev` 的首页，**视口 1280×800、devicePixelRatio 1、整页（full page）**，滚动位置与视口完全一致。
- 用当前环境可用的浏览器截图能力（Orca 内嵌浏览器 / 系统截图），不为此安装 Playwright 等新依赖。
- 保存为 `before.png`、`after.png`，以附件形式贴在 Issue #9 或 PR 描述中（需可打开的链接），本地临时路径 `/tmp/req-9-screenshots/`；**不提交进仓库**，避免二进制入库。

### 假设 6：其他

- `html` 元素滚动回弹（overscroll）区域允许一并设为 `--color-night` 以避免露出白边，这属于底色实现细节，不单独计为一条 AC。
- 深色化后正文、次级文字、边框、按下/悬停/聚焦态都必须可读、可辨；不要求色相与浅色版一致，只要求暖色调性不变。
- `--color-accent` 原值可保留但不再被引用，也可删除；删除时需保证全仓无引用（AC-2 已覆盖）。
- 无后端、无路由：这是单页应用，只有一页需要深色化；无其他页面/弹窗/打印样式需要考虑。

## 验收标准

- **AC-1 画布底色为指定色值**：`src/index.css` 的 `@theme` 中存在 `--color-night: #0d0b09`，且 `body` 的 `background` 引用 `var(--color-night)`（不再引用 `--color-paper` 作为背景）。验证：`grep -nE -- '--color-night:' src/index.css` 有且仅有一条 `#0d0b09`；`grep -n -A6 '^body' src/index.css` 中 `background:` 为 `var(--color-night)`；`npm run dev` 后浏览器控制台执行 `getComputedStyle(document.body).backgroundColor`，输出 `rgb(13, 11, 9)`；整页滚动到底（含日历区块）目视无浅色大块底。

- **AC-2 深色 token 组与组件同步换色**：`src/index.css` 中存在 `--color-night-raised`、`--color-night-line`、`--color-night-accent`（或回执中说明的等价命名，并给映射表）；`src/` 下不再出现浅色语义的旧类。验证：`grep -rnE 'bg-white|bg-ink|text-ink|border-ink|border-rule|ring-offset-paper|ring-accent|text-accent|bg-accent|border-accent' src/` **无输出**（退出码 1）；且 `grep -rnE 'night-raised|night-line|night-accent' src/` 覆盖上表全部位置（App 卡片/主按钮、Panel 分隔线与选中日期行、Grid 表头/三种格/焦点环、Controls 按钮）。

- **AC-3 文字对比度 ≥ 4.5:1**：按假设 3 的方法，下列文字对全部 ≥ 4.5:1，且实现回执中给出每对的实测比值：正文 `paper` on `night`；次级说明 `paper/70` on `night` 与 on `night-raised`；强调小字 / 今天 `night-accent` on `night` 与 on `night-raised`；反色文字 `night` on `paper`（选中格、主按钮）；按钮 hover `night` on `night-accent`。验证：在仓库根执行附录 A 命令，输出 `all contrast checks passed` 且退出码 0；并在浏览器 DevTools 中抽查正文段落（`<p class="…text-paper/70">`）实际渲染对比度 ≥ 4.5。

- **AC-4 非文本对比度 ≥ 3:1**：组件边框（卡片、导航按钮、普通日期格）、日历区块分隔线、日期格聚焦环，与其相邻背景的对比度 ≥ 3:1。验证：附录 A 命令的边框/聚焦环三项全部 `ok`；键盘 Tab 到日期格时聚焦环在深色背景上清晰可辨（人工目视 + DevTools 取色核对）。

- **AC-5 只换颜色，布局/字体/结构/交互不变**：验证：① `git diff --stat origin/main -- src/lib scripts .devflow index.html package.json package-lock.json` 为空；② 用 word-diff 逐词核对（整行 diff 会把未改的布局类一起显示出来，故不能按行判定）：`git diff --word-diff=porcelain origin/main -- src/ | grep -E '^[+-][^+-]' | grep -E 'grid-cols|flex|gap-|font-|text-(xs|sm|base|lg|xl|2xl|4xl|5xl)|(^|[^a-z:])(px|py|pt|mt|max-w|h-|w-)-'` **无输出**，即被改动的词只有颜色类/`@theme` token 行；③ `node scripts/check-render.mjs`、`node scripts/check-a11y-tree.mjs` 通过（它们断言 `role="row"`/7 列/`aria-*`/Tab 停靠结构未变）；④ `node scripts/check-calendar.mts` 通过（断言组件结构源码）；⑤ `grep -rnE 'gradient|shadow|blur-|texture|noise' src/` 无输出（无渐变/纹理/阴影/模糊）；⑥ 浏览器手测：点选日期、上/下一日/月/年、键盘方向键跨月移焦、Tab 仅一个日期停靠，行为与改前一致。

- **AC-6 永久深色，无切换**：验证：`grep -rnE 'prefers-color-scheme|data-theme|localStorage|matchMedia|classList' src/ index.html` 无输出；页面上不存在主题切换按钮（Tab 遍历与 DOM 中无相关按钮/`role="switch"`）；系统切到浅色外观后刷新页面，页面仍为深色（手动操作：系统外观切换 → 刷新 → `getComputedStyle(document.body).backgroundColor` 仍为 `rgb(13, 11, 9)`）。

- **AC-7 构建、lint、回归检查全绿且无新依赖**：验证：在仓库根依次执行 `.devflow/project.yaml` 中的命令——`node scripts/check-calendar.mts && node scripts/check-render.mjs && node scripts/check-a11y-tree.mjs && TZ=Pacific/Apia node scripts/check-calendar.mts && TZ=Pacific/Apia node scripts/check-render.mjs && TZ=Pacific/Apia node scripts/check-a11y-tree.mjs`（即 `test`），`npm run lint`，`npm run build`：三条命令退出码均为 0，无新增 lint 错误或 TypeScript 错误；`git diff --stat origin/main -- package.json package-lock.json` 为空。

- **AC-8 改前 / 改后截图齐全**：提供两张同视口（1280×800、DPR 1、整页）截图：改前取自 `origin/main`（`1483264`，浅色纸底），改后取自本分支（深色夜底，正文清晰可读、卡片/按钮/日历格均为深色方案）；两张图都在 Issue #9 或 PR 描述中可打开（不只是本机文件），回执中给出链接或附件名。

- **AC-9（post-merge）线上首页为深色**：合并到 `main` 且 Pages 部署完成后，访问 `https://shunquanwang.github.io/dev-flow-kit-demo/`，`getComputedStyle(document.body).backgroundColor` 为 `rgb(13, 11, 9)`，H1 与说明文字在深色底上可读，日历区块同为深色。该条只能在合并后验证，**不计入合并前阻断**；当前 `GET /repos/ShunquanWang/dev-flow-kit-demo/pages` 仍为 404（Pages 未启用），因此本条以「#5 的站点已上线」为前提，未上线时标记为无法验证而非失败。

## 待确认问题（请主人 / 协调者确认，不阻断 spec 定稿）

1. **强调色换亮橙**：现状 `#c2410c` 在 `--color-night` 上仅 3.79:1，spec 拟改为 `--color-night-accent: #f97316`（7.01:1）。可接受吗？若希望保留更深红橙，需接受更低对比度或进一步增大字号（后者超出「字体不变」口径）。
2. **反色块策略**：主按钮与选中日期格改为 `paper` 底 + `night` 字（17.13:1），hover 变 `night-accent` 底 + `night` 字。是否接受这种「深色底上的浅色块」，还是希望按钮也用深底 + 亮边框？
3. **非文本对比度 3:1（AC-4）**：口径只写了正文 ≥ 4.5:1，spec 按 WCAG 1.4.11 追加了边框/聚焦环 ≥ 3:1。是否作为阻断项保留？若降级为非阻断项，AC-4 改为建议项。
4. **截图是否入库**：spec 默认不提交 PNG，只贴到 Issue/PR（假设 5）。若希望归档到 `docs/req/9/screenshots/`，请在合并前说明，否则按「不入库」执行。
5. **顺带修 55% 说明文字**：现有 `text-ink/55`（3.90:1）低于 AA，spec 统一提到 `text-paper/70`（8.58:1），字号位置不变。确认这不是「超范围」。

## 附录 A：对比度自检命令

在仓库根执行（零依赖，仅 Node 内置模块；退出码 0 表示全部通过）。命令按假设 1 的 token 名读取 `src/index.css`，若采用等价命名需同步调整 `token(...)` 的入参。

```bash
node --input-type=module - <<'NODE'
import { readFileSync } from "node:fs";

const css = readFileSync("src/index.css", "utf8");

function token(name) {
  const match = css.match(new RegExp(`--color-${name}\\s*:\\s*(#[0-9a-fA-F]{6})\\b`));
  if (!match) throw new Error(`缺少 token --color-${name}`);
  return match[1].toLowerCase();
}

function rgb(hex) {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
}

// 带 alpha 的前景色先合成到实际背景，再按 WCAG 2.1 计算。
function over(fg, alpha, bg) {
  const f = rgb(fg);
  const b = rgb(bg);
  return (
    "#" +
    f
      .map((c, i) => Math.round(c * alpha + b[i] * (1 - alpha)).toString(16).padStart(2, "0"))
      .join("")
  );
}

function luminance(hex) {
  const [r, g, b] = rgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const night = token("night");
const raised = token("night-raised");
const line = token("night-line");
const accent = token("night-accent");
const paper = token("paper");

const pairs = [
  ["正文 / 日历日期（paper on night）", paper, 1, night, 4.5],
  ["次级说明（paper/70 on night）", paper, 0.7, night, 4.5],
  ["次级说明（paper/70 on night-raised）", paper, 0.7, raised, 4.5],
  ["强调小字 / 今天（night-accent on night）", accent, 1, night, 4.5],
  ["强调小字（night-accent on night-raised）", accent, 1, raised, 4.5],
  ["反色文字（night on paper，选中格 / 主按钮）", night, 1, paper, 4.5],
  ["反色 hover（night on night-accent）", night, 1, accent, 4.5],
  ["边框（night-line on night）", line, 1, night, 3],
  ["边框（night-line on night-raised）", line, 1, raised, 3],
  ["聚焦环（night-accent on night）", accent, 1, night, 3],
];

let failed = 0;
for (const [label, fg, alpha, bg, min] of pairs) {
  const ratio = contrast(over(fg, alpha, bg), bg);
  const ok = ratio >= min;
  if (!ok) failed += 1;
  console.log(`${ok ? "ok  " : "FAIL"} ${ratio.toFixed(2)}:1 (≥${min}) ${label}`);
}
console.log(failed === 0 ? "all contrast checks passed" : `${failed} contrast checks failed`);
process.exit(failed === 0 ? 0 : 1);
NODE
```

按假设 1 的取值，预期输出（实测于临时副本）：

```
ok   17.13:1 (≥4.5) 正文 / 日历日期（paper on night）
ok   8.58:1 (≥4.5) 次级说明（paper/70 on night）
ok   8.15:1 (≥4.5) 次级说明（paper/70 on night-raised）
ok   7.01:1 (≥4.5) 强调小字 / 今天（night-accent on night）
ok   6.43:1 (≥4.5) 强调小字（night-accent on night-raised）
ok   17.13:1 (≥4.5) 反色文字（night on paper，选中格 / 主按钮）
ok   7.01:1 (≥4.5) 反色 hover（night on night-accent）
ok   4.00:1 (≥3) 边框（night-line on night）
ok   3.67:1 (≥3) 边框（night-line on night-raised）
ok   7.01:1 (≥3) 聚焦环（night-accent on night）
all contrast checks passed
```
