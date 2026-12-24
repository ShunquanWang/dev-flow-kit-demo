risk: low

# 需求 #9 首页背景优化（整页深色画布） — Plan

- Issue：https://github.com/ShunquanWang/dev-flow-kit-demo/issues/9
- Spec：`docs/req/9/spec.md`（commit `4bf1a13`，首行 `ui: true`，9 条 AC，主人已确认、不再改）
- Design：`docs/req/9/design.md`（commit `5deda52`，定稿：色值 / 组件映射 / 对比度表 / 按钮聚焦环）+ 静态原型 `docs/req/9/prototype.html`
- 基准分支：`origin/main`（基线 `1483264`，已 `git fetch origin`，落后 0 个提交）；开发分支 `orca/req-9`
- 状态：待实现（本文件为 plan 阶段产出，仓库内 `src/` 未被改动）

## 0. 色值口径（先看这段，用错值会白干）

| token | 定稿值（**以此为准**） | spec 里的初始建议值（**作废**） |
| --- | --- | --- |
| `--color-night` | `#0d0b09` | `#0d0b09`（唯一被 AC-1 钉死的值） |
| `--color-night-raised` | `#191612` | `#191612` |
| `--color-night-line` | **`#857a6c`** | `#7a6f62` |
| `--color-night-accent` | **`#ea580c`** | `#f97316` |

`#857a6c` / `#ea580c` 是主人过稿时提亮边框、加深强调色的结果，design `§2`、`§4`、`§8`（R3/R4）已按新值重算全部对比度。用 spec 的旧值**也能过 AC-3/AC-4**（旧值同样达标），但会与 design 定稿不一致，review / verify 会按 design 判不通过，且之后还要再改一次颜色。实现时**只认 design 的两个值**。

## 风险判定

`risk: low`。改动只落在 `src/index.css` 的 `@theme` / `body` / `html, body, #root` 与 4 个组件里的 Tailwind 颜色类；不触碰 `.devflow/project.yaml` 的 `approval_required_paths`（`migrations/`、`auth/`、`.github/`），无数据迁移、无权限变更、无对外接口变更、**不新增依赖、不改 `package.json` / `package-lock.json`**。可回滚粒度是「5 个文件整组」，见末节。

需要留意的三处（都不构成 high，但都会让验收挂）：

1. **AC-5 ② 的 word-diff 门禁最容易被误伤**：它按「词」对比 `origin/main`，只要实现时顺手重排 className 词序、把类串折成多行、或跑了一次格式化，就会冒出看起来像布局类的 `+`/`-` 行。缓解：只替换颜色词、保持单行与词序，见 Step 3–9 的「只换这两处」写法与验证 V3。
2. **截图口径**：`1280×800`、DPR 1、**整页**、不入库。本 worktree 的首页内容高于 800px，浏览器窗口截图只能拿到 800px 高，必须用「整页」方式出图，见 V6。
3. **收尾合流**：实现完成前必须把分支 rebase 到最新 `origin/main` 并重跑验证 + 重出截图，否则截图/结论可能对应旧基线，见 V6。

## 方案概述

一句话：在 `@theme` 里加 4 个深色 token、把 `body`（以及 `html, body, #root` 的回弹区）背景换成 `--color-night`，然后把 5 个文件里所有浅色 Tailwind 颜色类按 design `§3` 逐条换成 `night-*` / `paper` 系，最后给主按钮与 6 个导航按钮补上与日期格一致的聚焦环。**不新增组件、不新增 CSS 文件、不改布局/字体/DOM/交互/日期逻辑。**

关键取舍（均已由 design 定稿，实现不要另做主张）：

- **保留 `ink` / `rule` / `accent` 三个旧 token 定义**，只是不再被任何类引用。理由：diff 最小、回滚最容易，删死 token 不是本需求的目标。
- **反色块策略**：主按钮默认态与选中日期格用 `paper` 底 + `night` 字（17.13:1），hover 用 `night-accent` 底 + `night` 字（5.52:1）。这是现状 `ink` 底 + `paper` 字的最直接镜像。
- **两个按钮补聚焦环**（过稿决定 R1）：主按钮与 6 个导航按钮原本靠 UA 默认环（Chrome 亮色模式在 `#0d0b09` 上仅 3.08–4.36:1），补上与日期格逐字一致的 `ring-2 + ring-offset-1 + ring-offset-night`，环固定 5.52:1。
- **`html, body, #root` 追加一行 `background`**：避免 macOS/iOS 回弹与横向溢出露白边（spec 假设 6，不单列 AC）。
- **今天格 / 选中格不新增 hover 样式**：现状即无，加了就是新增交互视觉，超出「只换颜色」。
- **不使用 `color-scheme: dark`**：design `§8` 评估后定为「默认不加」。

## 改哪些文件（预期恰好 5 个业务文件 + 本 plan）

按实施顺序（文档放在最前面提交，业务代码按「底层 token → 上层组件」推进，便于中途用浏览器核对）：

| # | 文件 | 动作 | 预估改动 | 改动内容提要 |
| --- | --- | --- | --- | --- |
| 1 | `src/index.css` | 修改 | +7 / −2 | `@theme` 加 4 个 token；`html, body, #root` 加 `background`；`body` 换背景与文字色 |
| 2 | `src/App.tsx` | 修改 | +5 / −5 | 顶部小字、正文段落、技术栈卡片（底/框/说明文字）、主按钮（含 hover + 新聚焦环） |
| 3 | `src/components/CalendarPanel.tsx` | 修改 | +2 / −2 | 日历区块上边线、`选中日期：…` 说明文字 |
| 4 | `src/components/CalendarGrid.tsx` | 修改 | +6 / −6 | 星期表头、`BASE_CELL_CLASS` 的两个聚焦环色、`getCellClass` 四种格状态 |
| 5 | `src/components/CalendarControls.tsx` | 修改 | +1 / −1 | `BUTTON_CLASS`（边框/hover + 新聚焦环） |
| — | `docs/req/9/plan.md` | 新增 | 文档 | 本文件（plan 阶段单独提交） |

合计预估 **5 个文件、+21 / −16**（今天已在一份临时副本上按下面 Step 1–9 的字符串逐条模拟过，`git diff --numstat` 与上表逐项一致，可直接当验收的 diff 规模基准；数字差异 ±2 说明实现顺手改了别的东西，要回头查）。

**不修改**：`src/lib/calendar.ts`、`src/hooks/useCurrentTime.ts`、`src/main.tsx`、`scripts/**`、`index.html`、`package.json`、`package-lock.json`、`.devflow/project.yaml`、`vite.config.ts`、`.oxlintrc.json`、`README.md`、`docs/req/9/spec.md`、`docs/req/9/design.md`、`docs/req/9/prototype.html`（原型只用来对照看色，**不要把它的 HTML/CSS 拷进 `src/`**）。

**不新增依赖**：`package.json` 的 `dependencies` / `devDependencies` 一行都不动；需要装依赖时只允许 `npm ci`（按现有 lockfile 复现，不新增包）。

## 前置检查（Step 0，实现开工前先做）

```bash
cd <此 worktree>
git status --short                 # 必须干净；有残留改动先问协调者
git fetch origin
git rev-list --count HEAD..origin/main   # 期望 0；若 >0 立即 git rebase origin/main
git rev-parse --short HEAD         # 记下基线 sha（用于回滚点名）
test -d node_modules || npm ci     # 本 worktree 目前没有 node_modules；test/lint/build 前必须先装
node --version                     # 需 ≥ 22.18 才能直接跑 scripts/check-calendar.mts（本机 v22.20.0 满足）
```

若 rebase 到最新 `origin/main` 时 `src/` 下有冲突：按「design §3 的旧类 → 新类映射」重新落一遍类名，**不要**用整块 ours/theirs 了事（那样会夹带别人的布局改动，直接破 AC-5）。

## 分步改动（每步都可单独核对）

行号基于基线 `1483264`（`src/index.css` 在 Step 1 之后行号 +4，Step 2 之后 `body` 规则再 +1）。所有替换都要求**保持单行、保持词序**，只换颜色词。

### Step 1 `src/index.css`：`@theme` 新增 4 个深色 token

定位：`@theme { … }` 块内、`--color-accent: #c2410c;` 之后（基线第 9 行后），纯新增 4 行。

```css
  --color-night: #0d0b09;
  --color-night-raised: #191612;
  --color-night-line: #857a6c;
  --color-night-accent: #ea580c;
```

- 这 4 行必须**追加在块尾**，不要插在 `paper` 与 `rule` 之间：纯 `+4` 行，review 时一眼看清。
- `--color-ink` / `--color-rule` / `--color-accent` **保留原样**（design §2 明确建议保留）。
- `#0d0b09` 全文件只能出现这 1 次（AC-1 断言）。

### Step 2 `src/index.css`：`html, body, #root` 与 `body`

1) `html, body, #root` 规则内、`min-height: 100%;` 之后追加一行（不新增选择器、不动 `min-height`）：

```css
  background: var(--color-night);
```

2) `body` 规则里两行对换：

| 旧 | 新 |
| --- | --- |
| `background: var(--color-paper);` | `background: var(--color-night);` |
| `color: var(--color-ink);` | `color: var(--color-paper);` |

`margin: 0;` 与 `font-family: var(--font-sans);` 不动。

### Step 3 `src/App.tsx`：顶部小字 + 正文段落

| 位置（基线行） | 旧 | 新 |
| --- | --- | --- |
| 第 16 行 `<p>`（`Frontend starter`） | `text-xs tracking-[0.22em] text-accent uppercase` | `text-xs tracking-[0.22em] text-night-accent uppercase` |
| 第 22 行 `<p>`（说明段落） | `text-base leading-7 text-ink/70` | `text-base leading-7 text-paper/70` |

- 第 19–21 行 H1 **不加任何颜色类**（它继承 `body color`，加了就多出 diff）。
- 第 23 行段落内 `<code className="font-mono text-sm">` 不动（继承 `paper/70`）。

### Step 4 `src/App.tsx`：技术栈卡片（4 张 `<li>`）

| 位置（基线行） | 旧 | 新 |
| --- | --- | --- |
| 第 31 行 `<li>` className | `flex items-baseline justify-between border border-rule bg-white/40 px-4 py-3` | `flex items-baseline justify-between border border-night-line bg-night-raised px-4 py-3` |
| 第 34 行右侧说明 `<span>` | `font-mono text-xs text-ink/55` | `font-mono text-xs text-paper/70` |

- 第 33 行名称 `<span className="font-medium">` 不动（继承 `paper`）。
- 卡片不加 hover / active（现状即无）。

### Step 5 `src/App.tsx`：主按钮 `Count is N`

定位：第 41 行 `className`。整串替换（这是 design §3.7 的最终类串，可直接照抄）：

旧：

```
mt-10 w-fit border border-ink bg-ink px-4 py-2 font-mono text-sm text-paper transition hover:bg-accent hover:border-accent
```

新：

```
mt-10 w-fit border border-paper bg-paper px-4 py-2 font-mono text-sm text-night transition hover:bg-night-accent hover:border-night-accent hover:text-night focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-night-accent focus-visible:ring-offset-1 focus-visible:ring-offset-night
```

- 只有颜色词 + 末尾新增的 5 个 `focus-visible:*` 变化；`mt-10 w-fit px-4 py-2 font-mono text-sm transition` **原样保留在原位置**。
- `hover:text-night` 必须显式写上（默认态已是 `text-night`，写上才能与旧类一一对应，也方便 review 对照词级 diff）。

### Step 6 `src/components/CalendarPanel.tsx`：分隔线 + 选中日期行

| 位置（基线行） | 旧 | 新 |
| --- | --- | --- |
| 第 27 行 `<section>` | `mt-12 border-t border-rule pt-10` | `mt-12 border-t border-night-line pt-10` |
| 第 32 行 `<span>`（`选中日期：…`） | `font-mono text-xs text-ink/55` | `font-mono text-xs text-paper/70` |

- 第 28 行 `<h2>`、第 31 行时钟 `<span>`、第 46 行月份标题 `<p>` 都不带颜色类，**不要加**。
- `mt-12 … pt-10` 是布局类，一个字都不能动（AC-5 ② 会命中 `mt-`）。

### Step 7 `src/components/CalendarGrid.tsx`：星期表头 + `BASE_CELL_CLASS`

1) 第 131 行 `columnheader` 的 className：

| 旧 | 新 |
| --- | --- |
| `flex h-8 items-center justify-center font-mono text-xs text-ink/55` | `flex h-8 items-center justify-center font-mono text-xs text-paper/70` |

2) 第 22–23 行 `BASE_CELL_CLASS` 只换两个焦点环色（其余 `flex h-10 w-full items-center justify-center border font-mono text-sm transition`、`focus-visible:ring-2`、`focus-visible:ring-offset-1`、`focus-visible:outline-none` 不动）：

| 旧 | 新 |
| --- | --- |
| `focus-visible:ring-accent` | `focus-visible:ring-night-accent` |
| `focus-visible:ring-offset-paper` | `focus-visible:ring-offset-night` |

### Step 8 `src/components/CalendarGrid.tsx`：`getCellClass` 四种格状态

按「先长串、后短串」的顺序替换，避免短串全局替换把长串改残：

| 基线行 | 状态 | 旧（整串上下文） | 新 |
| --- | --- | --- | --- |
| 43 | 选中且今天 | `border-ink bg-ink text-paper ring-2 ring-accent ring-offset-2 ring-offset-paper` | `border-paper bg-paper text-night ring-2 ring-night-accent ring-offset-2 ring-offset-night` |
| 44 | 选中 | `border-ink bg-ink text-paper` | `border-paper bg-paper text-night` |
| 48 | 今天（`aria-current="date"`） | `border-accent text-accent` | `border-night-accent text-night-accent` |
| 51 | 普通格 | `border-rule text-ink hover:border-accent hover:text-accent` | `border-night-line text-paper hover:border-night-accent hover:text-night-accent` |

要点（design §3.13）：

- **今天格 / 选中格不新增 hover 类**；普通格保留原有 hover 语义，只换色。
- 选中且今天格的 `ring-offset-night` 必须跟着画布走，否则反色块外会漏一圈米白。
- 空白日包裹层 `<div role="gridcell" … className="p-0.5" />` 不动——`scripts/check-render.mjs` 有一条第 86 行的断言**逐字**匹配 `class="p-0.5"`。
- `getCellClass` 的判定逻辑、`tabStopDate`、键盘处理一个字都不改（`check-render.mjs` / `check-a11y-tree.mjs` / `check-calendar.mts` 靠这些继续通过）。

### Step 9 `src/components/CalendarControls.tsx`：`BUTTON_CLASS`

定位：第 15–16 行。整串替换（design §3.11 的最终类串）：

旧：

```
border border-rule px-3 py-1.5 font-mono text-xs transition hover:border-accent hover:text-accent
```

新：

```
border border-night-line px-3 py-1.5 font-mono text-xs transition hover:border-night-accent hover:text-night-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-night-accent focus-visible:ring-offset-1 focus-visible:ring-offset-night
```

- `px-3 py-1.5 font-mono text-xs transition` 原样保留（布局类）。
- 6 个按钮共用这一个常量，改一处即可，**不要**逐个按钮加类。

## 验证步骤与命令

分 7 段（V0–V6），全在仓库根执行。V3 / V4 必须在 Step 1–9 全部落完后跑。

### V0 静态断言（AC-1 / AC-2 / AC-6）

```bash
# AC-1：token 唯一且 body 引用
grep -nE -- '--color-night:' src/index.css          # 只 1 行，值为 #0d0b09
grep -c '#0d0b09' src/index.css                     # 1
grep -n -A6 '^body' src/index.css                   # 输出里 background: var(--color-night)

# AC-2：旧浅色类不得残留（无输出、退出码 1）
grep -rnE 'bg-white|bg-ink|text-ink|border-ink|border-rule|ring-offset-paper|ring-accent|text-accent|bg-accent|border-accent' src/; echo "exit=$?"

# AC-2 反向覆盖（逐位置核对，不要求次数精确）
grep -rn -oE 'night-(raised|line|accent)' src/ | sort

# AC-6：无主题切换痕迹（无输出、退出码 1）
grep -rnE 'prefers-color-scheme|data-theme|localStorage|matchMedia|classList' src/ index.html; echo "exit=$?"

# AC-5 ⑤：无渐变/纹理/阴影/模糊（无输出、退出码 1）
grep -rnE 'gradient|shadow|blur-|texture|noise' src/; echo "exit=$?"
```

`night-*` 的覆盖位置应当正好是这些（多一处、少一处都要查）：

- `App.tsx`：16 行 `night-accent`；31 行 `night-line` + `night-raised`；41 行 `night-accent`（默认无、`hover:bg`/`hover:border`/`ring` 三处）。
- `CalendarPanel.tsx`：27 行 `night-line`。
- `CalendarGrid.tsx`：23 行 `night-accent` + `ring-offset-night`；43 行 `night-accent` + `ring-offset-night`；48 行 `night-accent`；51 行 `night-line` + `night-accent`（hover）。
- `CalendarControls.tsx`：16 行 `night-line` + `night-accent`。
- `index.css`：`--color-night` / `-raised` / `-line` / `-accent` 四个定义。

### V1 对比度自检（AC-3 / AC-4，阻断项）

把 spec **附录 A** 那段零依赖脚本原样粘到仓库根执行（`node --input-type=module - <<'NODE' … NODE`，不新建脚本文件、不加依赖）。它按 token 名读 `src/index.css`。

期望输出（今天已在一份按本文 Step 1–9 改好的临时副本上跑过，逐行一致，退出码 0）：

```
ok   17.13:1 (≥4.5) 正文 / 日历日期（paper on night）
ok   8.58:1 (≥4.5) 次级说明（paper/70 on night）
ok   8.15:1 (≥4.5) 次级说明（paper/70 on night-raised）
ok   5.52:1 (≥4.5) 强调小字 / 今天（night-accent on night）
ok   5.06:1 (≥4.5) 强调小字（night-accent on night-raised）
ok   17.13:1 (≥4.5) 反色文字（night on paper，选中格 / 主按钮）
ok   5.52:1 (≥4.5) 反色 hover（night on night-accent）
ok   4.68:1 (≥3) 边框（night-line on night）
ok   4.29:1 (≥3) 边框（night-line on night-raised）
ok   5.52:1 (≥3) 聚焦环（night-accent on night）
all contrast checks passed
```

数字只要与上面**不同**，先查用的色值是不是 design 定稿（`#857a6c` / `#ea580c`），再查 token 名。脚本退出码 0 才算过；把完整输出贴进实现回执（AC-3 要求「给出每对的实测比值」）。

浏览器侧抽查（Tailwind 的 `/70` 走 `color-mix`，取实际渲染像素，不要只看 computed-strings）：

- 正文段落与 `选中日期：…` 行：DevTools 取色器读前景色，对比度 ≥ 4.5。
- 技术栈卡片右侧说明（在 `night-raised` 卡上）≥ 4.5。
- 今天格数字、顶部小字（`#ea580c`）≥ 4.5。
- 卡片边框 / 导航按钮边框 / 普通日期格边框 / 日历分隔线 / Tab 到日期格时的环 ≥ 3。

### V2 只换颜色（AC-5，阻断项）

```bash
# ① 非颜色文件零改动（应无输出）
git diff --stat origin/main -- src/lib scripts .devflow index.html package.json package-lock.json

# ② 词级 diff 里不得出现布局/字体/间距词（应无输出）
git diff --word-diff=porcelain origin/main -- src/ | grep -E '^[+-][^+-]' | grep -E 'grid-cols|flex|gap-|font-|text-(xs|sm|base|lg|xl|2xl|4xl|5xl)|(^|[^a-z:])(px|py|pt|mt|max-w|h-|w-)-'

# ③ 改动规模基准（应正好 5 个文件）
git diff --stat origin/main -- src/
```

②的预期：无输出。今天在一份按本 plan 改好的临时副本上实测过，被改动的词只有 `text-accent→text-night-accent`、`text-ink/70→text-paper/70`、`border-rule→border-night-line`、`bg-white/40→bg-night-raised`、`border-ink bg-ink→border-paper bg-paper`、`ring-accent→ring-night-accent`、`ring-offset-paper→ring-offset-night` 这一类，以及新增的 5 个 `focus-visible:*` 串，全部**不命中**上面的过滤器。

若 ② 有输出，几乎一定是实现时重排了 className 词序 / 折行 / 跑了格式化——改回去，不要放宽过滤器（放宽就等于放弃这条 AC）。

③的预期：

```
 src/App.tsx                         | 10 +++++-----
 src/components/CalendarControls.tsx |  2 +-
 src/components/CalendarGrid.tsx     | 12 ++++++------
 src/components/CalendarPanel.tsx    |  4 ++--
 src/index.css                       |  9 +++++++--
```

其它文件出现在这份 stat 里 = 越界，回头查。

### V3 `.devflow/project.yaml` 的 test / lint / build（AC-7，阻断项）

```bash
# 依赖：本 worktree 目前没有 node_modules，先 npm ci（不改 package.json / lockfile）
npm ci

# test（.devflow/project.yaml 的 commands.test 原文，含 TZ=Pacific/Apia 变体）
node scripts/check-calendar.mts && node scripts/check-render.mjs && node scripts/check-a11y-tree.mjs && TZ=Pacific/Apia node scripts/check-calendar.mts && TZ=Pacific/Apia node scripts/check-render.mjs && TZ=Pacific/Apia node scripts/check-a11y-tree.mjs

# lint
npm run lint

# build（tsc -b && vite build）
npm run build

# 无新依赖
git diff --stat origin/main -- package.json package-lock.json   # 应无输出
```

三条命令退出码都必须为 0，且无新增警告/类型错误。`build` 顺带证明 `night-*` / `ring-offset-night` 这些新工具类都被 Tailwind 正常生成（类名拼错时构建不报错，所以还要靠 V4 的 computed style 与目视兜底）。

### V4 浏览器手测（AC-3/AC-4/AC-5 ⑥/AC-6）

```bash
npm run dev     # 默认 http://localhost:5173/
```

在浏览器控制台：

```js
getComputedStyle(document.body).backgroundColor   // 期望 "rgb(13, 11, 9)"
getComputedStyle(document.body).color             // 期望 "rgb(244, 239, 228)"
```

逐项过：

1. 整页滚动到底（含日历区块）**无浅色大块底**；拖动窗口缩放/回弹也不露白边。
2. 卡片、导航按钮、普通日期格边框可见；普通日期格 hover 变橙；今天格为橙字橙框；选中格为米白块 + 近黑字；选中且今天格外面有橙环 + 1px 夜底空隙。
3. **Tab 序列**：主按钮 → 6 个导航按钮 → 1 个日期格；每个都有 2px 橙环 + 1px 夜底偏移，深色底上清晰（AC-4 的「按钮聚焦环」在这里证明，V0 的 grep 证明不了视觉）。
4. 网格仍只有 **1 个 `tabindex=0`**；方向键跨月移焦、Home/End、点选日期、6 个导航按钮推进行为与改前一致。
5. 系统外观切到浅色 → 刷新 → `document.body` 背景仍是 `rgb(13, 11, 9)`；页面无任何主题切换按钮/`role="switch"`（AC-6）。

### V5 整页截图（AC-8，按 spec 假设 5）

口径固定：**视口 1280×800、devicePixelRatio 1、整页（full page）、滚动位置一致**；两张图都取 `npm run dev` 的首页；保存到 `/tmp/req-9-screenshots/{before,after}.png`；**不入库**，以附件形式贴 Issue #9 或 PR 描述；不为此装 Playwright 等依赖。

改前图要取「改前代码」的面貌，用临时 worktree 起一个 dev server，别去 stash 当前工作区：

```bash
git worktree add /tmp/req9-before 1483264
ln -s "$PWD/node_modules" /tmp/req9-before/node_modules   # 复用已装依赖，避免二次安装
(cd /tmp/req9-before && npm run dev -- --port 5174 --strictPort)
# 出图后清理
rm /tmp/req9-before/node_modules && git worktree remove --force /tmp/req9-before
```

整页出图（本机 Chrome 159 验证可用；`--screenshot` 只截 800px 视口，所以要显式截整页）。把下面脚本存成 **`/tmp/req9-shot.mjs`（临时文件，不入库）**：

```js
// node /tmp/req9-shot.mjs <url> <out.png> [width] [height]
import { writeFileSync } from "node:fs";
const [, , url, out, width = "1280", height = "800"] = process.argv;
const base = `http://127.0.0.1:${process.env.CDP_PORT ?? "9222"}`;
async function target() {
  for (let i = 0; i < 60; i += 1) {
    try {
      const pages = await (await fetch(`${base}/json/list`)).json();
      const page = pages.find((p) => p.type === "page" && p.webSocketDebuggerUrl);
      if (page) return page;
    } catch {}
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error("CDP 未就绪");
}
const page = await target();
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
let id = 0; const pending = new Map(); const events = [];
ws.onmessage = (msg) => {
  const data = JSON.parse(msg.data);
  if (data.id && pending.has(data.id)) {
    const { resolve, reject } = pending.get(data.id); pending.delete(data.id);
    data.error ? reject(new Error(data.error.message)) : resolve(data.result);
  } else if (data.method) events.push(data.method);
};
const send = (method, params = {}) => new Promise((resolve, reject) => {
  id += 1; pending.set(id, { resolve, reject });
  ws.send(JSON.stringify({ id, method, params }));
});
await send("Page.enable");
await send("Emulation.setDeviceMetricsOverride", { width: +width, height: +height, deviceScaleFactor: 1, mobile: false });
await send("Page.navigate", { url });
for (let i = 0; i < 80 && !events.includes("Page.loadEventFired"); i += 1) await new Promise((r) => setTimeout(r, 100));
await new Promise((r) => setTimeout(r, 800)); // 等字体与首帧时钟
const { cssContentSize } = await send("Page.getLayoutMetrics");
const shot = await send("Page.captureScreenshot", {
  format: "png", captureBeyondViewport: true,
  clip: { x: 0, y: 0, width: +width, height: Math.ceil(cssContentSize.height), scale: 1 },
});
writeFileSync(out, Buffer.from(shot.data, "base64"));
console.log(`${out} ${width}x${Math.ceil(cssContentSize.height)} @dpr1`);
process.exit(0);
```

```bash
mkdir -p /tmp/req-9-screenshots
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --hide-scrollbars \
  --force-device-scale-factor=1 --user-data-dir=/tmp/req9-chrome-profile \
  --remote-debugging-port=9222 --window-size=1280,800 about:blank >/dev/null 2>&1 &
sleep 3
node /tmp/req9-shot.mjs http://localhost:5174/ /tmp/req-9-screenshots/before.png 1280 800
node /tmp/req9-shot.mjs http://localhost:5173/ /tmp/req-9-screenshots/after.png  1280 800
sips -g pixelWidth -g pixelHeight /tmp/req-9-screenshots/before.png /tmp/req-9-screenshots/after.png
# 期望：宽度都是 1280；高度 = 整页内容高度（本页内容高于 800，两张图应基本一致）；若高度恰为 800 说明截的是视口而不是整页
```

- 若 Chrome/CDP 路径不可用（端口被占、headless 行为异常），退路是 Orca 的 computer-use 截图能力或系统 `screencapture`：仍必须满足 1280×800 视口、DPR 1、整页（可先在最宽内容下滚动拼接），并在回执里说明用的哪种工具。
- 出图后确认 `git status --short` 里**没有** png（截图不许入库）。
- 附到 Issue #9 / PR 后，把附件名或链接写进回执（AC-8 要求「可打开」，不能只留本机路径）。

### V6 收尾合流（**完成前必做，不能跳**）

实现与本地验证全绿之后、宣布完成之前：

```bash
git fetch origin
git rev-list --count HEAD..origin/main    # 若 >0：git rebase origin/main
# rebase 后重跑 V0 / V2 / V3，确认仍全绿；冲突按 design §3 映射重落类名
git status --short && git log --oneline -3
```

- **截图必须重出**（`after.png` 要对应最终代码 + 最新基线；若 rebase 带来了 `src/` 改动，`before.png` 也要改用新的 `origin/main` 重出）。
- 提交：`git add src/index.css src/App.tsx src/components/CalendarPanel.tsx src/components/CalendarGrid.tsx src/components/CalendarControls.tsx`，commit message 建议 `feat(ui): 需求 #9 首页整页深色画布`。不 push、不建 PR（由协调者处理）。
- 回执里给出：commit sha、5 个改动文件、diffstat、对比度 10 行实测值、截图附件名/链接、三条验证命令的退出码、rebase 后的基线 sha。

## AC → 验证方式映射

| AC | 证明方式 | 阻断 |
| --- | --- | --- |
| AC-1 画布底色 `#0d0b09` | V0 三条 grep（token 唯一 + `body` 引用 `var(--color-night)`）+ V4 控制台 `rgb(13, 11, 9)` + 整页目视无浅色块 | 合并前阻断 |
| AC-2 token 组与组件换色 | V0 反向 grep 无旧类 + `night-*` 覆盖清单逐位置核对 | 合并前阻断 |
| AC-3 文字 ≥ 4.5:1 | V1 附录 A 脚本 10 项全 `ok`、退出码 0（贴实测比值）+ DevTools 取实际渲染像素抽查正文/次级文字/强调色 | 合并前阻断 |
| AC-4 非文本 ≥ 3:1 | V1 脚本的边框/聚焦环三项 `ok` + V4 第 3 条 Tab 逐个看环、取色核对 | 合并前阻断 |
| AC-5 只换颜色 | V2 ① 非颜色文件 diff 为空 + ② word-diff 过滤器无输出 + V3 三个回归脚本与 build 通过 + V4 第 4 条交互手测 + V0 无 gradient/shadow/blur | 合并前阻断 |
| AC-6 永久深色、无切换 | V0 的 `prefers-color-scheme` / `data-theme` / `localStorage` / `matchMedia` / `classList` 均无输出 + V4 第 5 条（系统切浅色后刷新仍是深色，页面无切换按钮） | 合并前阻断 |
| AC-7 build/lint/test 全绿、无新依赖 | V3 三条命令退出码 0 + `package.json` / `package-lock.json` diff 为空 | 合并前阻断 |
| AC-8 改前/改后截图 | V5 两张 1280×800 / DPR 1 / 整页 PNG，贴 Issue #9 或 PR，回执给附件名或链接；仓库内无 png | 合并前阻断 |
| AC-9 合并后线上为深色 | 合并 + Pages 部署后访问 `https://shunquanwang.github.io/dev-flow-kit-demo/`，`getComputedStyle(document.body).backgroundColor` 为 `rgb(13, 11, 9)` | 不阻断（post-merge；Pages 当前为 404，未上线则标「无法验证」而非失败） |

## 风险与回滚点

| # | 风险 | 触发条件 | 影响 | 缓解 / 检查 |
| --- | --- | --- | --- | --- |
| R1 | 用了 spec 初始色值 | 抄了 spec 假设 1 的表 | review/verify 按 design 判不一致 | Step 1 的值逐字照 design；V1 比值必须是 4.68 / 4.29 / 5.52 / 5.06 |
| R2 | AC-5 ② word-diff 误伤 | 重排类名、className 折行、跑格式化 | 门禁失败，且掩盖真实改动 | 只替换颜色词、保持单行词序；V2 ② |
| R3 | 新 token 名拼错 | `--color-night_line`、`night-acccent` 之类 | 类名不生成，样式静默丢失，build 不报错 | V0 覆盖清单 + V4 computed style/目视；`npm run build` 后浏览器确认卡片有底色、按钮有环 |
| R4 | 顺手加视觉效果 | 给 today/选中格加 hover、给 H1 加颜色、加 `color-scheme: dark` | 破 AC-5、超出需求口径 | Step 3/8 的「不要加」条目 + V2 ② + V0 ⑤ |
| R5 | 删了旧 token | 认为 ink/rule/accent 是死配置 | 与 design §2 建议相反，diff 变大且可能误伤 | 保留三行；V0 里 `--color-ink` / `--color-rule` / `--color-accent` 仍在 |
| R6 | 截图口径不符 | 只截 800px 视口 / DPR 2 / 滚动位置不同 | AC-8 不被认可 | V5 的 `sips -g pixelWidth` 必须 1280；出图走 CDP 整页 clip |
| R7 | 截图被提交 | `git add -A` | 二进制入库，违反假设 5 | 提交前 `git status --short` 核对；`git diff --cached --stat` 只应有 5 个 src 文件 |
| R8 | 收尾没合最新 main | 忘记 V6 | 截图/结论对应旧基线，合并时可能冲突 | V6 是宣布完成前的硬门禁，rebase 后重跑 V0/V2/V3 并重出截图 |
| R9 | 把原型代码拷进 `src/` | 直接复用 `prototype.html` 的样式 | 布局/DOM 全变，AC-5 直接破 | 原型只用来对照颜色；V2 ② 会立刻抓到 `flex` / `grid-cols` / `px-` 等词 |

回滚点（按粒度，从细到粗）：

1. **单文件回滚**：`git checkout origin/main -- <file>`。注意 `index.css` 与 4 个组件是**一组**——只回滚 `index.css` 会留下 `night-*` 类（工具类不再生成，颜色静默失效），所以要么整组回滚，要么整组保留。
2. **整个实现回滚**：`git reset --hard <Step 0 记下的基线 sha>`（本分支未 push，安全），或对实现 commit 做 `git revert`。页面回到浅色纸底，功能与结构不受影响。
3. **合并后回滚**：`git revert <实现 commit>`，Pages 重新部署即回到浅色版；`ink/rule/accent` 保留意味着 revert 后旧类仍然可用，不需要补 token。
4. **无数据/依赖影响**：无迁移、无新增依赖、无 `package-lock.json` 变化，回滚不需要额外清理或重装。

## 不做的事

- 不做浅/深切换、不跟随 `prefers-color-scheme`、不做主题持久化、不加切换按钮、不加 `color-scheme: dark`。
- 不加渐变 / 纹理 / 阴影 / 光晕 / 文字阴影 / 圆角描边改造；除颜色外不改任何视觉样式。
- 不改布局、字体、字号、字重、行高、间距、DOM 层级、组件拆分、文案；不改 `src/lib/calendar.ts` 的日期逻辑。
- 不改 `scripts/`、`index.html`、`package.json`、`package-lock.json`、`.devflow/project.yaml`、`vite.config.ts`。
- 不新增 npm 依赖、不引入测试框架、不改 `test`/`lint`/`build` 命令语义、不新增入库脚本文件。
- 不提交截图或其他二进制；不做 SEO / i18n / meta（如 `theme-color`）增强。
- 不 push、不建 PR、不动 GitHub Issue 看板（以上由协调者处理）。

## 附：实现完成的最低交付清单

- [ ] 5 个 `src/` 文件按 Step 1–9 改完，diffstat 与本文「改哪些文件」表一致
- [ ] V0 grep 全过（旧类 0、`#0d0b09` 唯一、无主题切换痕迹）
- [ ] V1 附录 A 10 行实测值贴进回执，末行 `all contrast checks passed`
- [ ] V2 word-diff 过滤器无输出、非颜色文件 diff 为空
- [ ] V3 `test` / `lint` / `build` 三条退出码 0，`package.json` 未变
- [ ] V4 Tab 三类可聚焦元素都有橙环，交互与改前一致
- [ ] V5 两张 1280×800 / DPR 1 / 整页截图已贴 Issue #9 或 PR，仓库无 png
- [ ] V6 rebase 到最新 `origin/main` 并重跑/重出图，本地 commit（不 push）
