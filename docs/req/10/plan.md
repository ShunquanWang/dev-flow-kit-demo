risk: low

# 需求 #10 对外显示站点名称（首页新增「DevFlow」站点名称） — Plan

- Issue：https://github.com/ShunquanWang/dev-flow-kit-demo/issues/10
- Spec：`docs/req/10/spec.md`（commit `c392c64`，首行 `ui: true`，AC-1..AC-8，AC-8 为 post-merge）
- Design：`docs/req/10/design/design.md`（commit `f96384d`，已由需求方确认定稿）+ 静态原型 `docs/req/10/design/prototype.html`
- 基准分支：`origin/main`（基线 `6f7ac0d`，开工时已 `git fetch origin`，落后 0 个提交）；开发分支 `orca/req-10`
- 规范文件：`docs/standards/ui.md` **不存在**（已确认），本需求遵循 `AGENTS.md` + spec + design 定稿口径
- 状态：待实现（本文件为 plan 阶段产出，仓库内 `src/` 与 `index.html` 尚未改动）
- 本轮范围：**只写本 plan 文档并本地 commit**；不改业务代码，不 push、不开 PR、不改 Issue 与看板。

## 风险判定

`risk: low`。改动只落在 2 个文件：`src/App.tsx`（在现有 `<main>` 前插入 1 个 `<header>`，返回值用 Fragment 包住，`<main>` 逐字不动）与 `index.html`（仅第 13 行 `<title>` 文本）。不触碰 `.devflow/project.yaml` 的 `approval_required_paths`（`migrations/`、`auth/`、`.github/`），无数据迁移、无权限变更、无对外接口变更，**不新增依赖、不改 `package.json` / `package-lock.json`、不新增 token / 组件 / CSS 文件**。可回滚粒度是 2 个文件的整组，见末节。

需要留意的三处（都不构成 high，但都可能让验收返工）：

1. **Fragment 与 `<main>` 缩进**：必须用 `<>…</>` 包住 `<header>` 与 `<main>`（不产生额外 DOM 节点），且尽量保持 `<main>` 现有行逐字不动；多包一层 `<div>` 或改动 `<main>` 的 `justify-center` / `min-h-svh` 都会改变布局语义，见风险 R1/R2。
2. **页头高度与纵向滚动**：design 已定稿保留 `<main>` 的 `min-h-svh`，页头 69px 会让整页可滚动高度多约 69px（spec 明确允许纵向滚动）；实现时不要「顺手」去改 `min-h-svh` 或加外层 flex，否则偏离定稿。
3. **现有脚本不覆盖页头**：已读 `scripts/` 三个脚本确认它们都不渲染 `App`、不依赖 `#root` 子结构（详见「风险与回滚」R5）；`test` 全绿只能证明日历回归未被破坏，页头相关 AC 必须按 V2 在浏览器两档视口取证。

## 方案概述

一句话：在 `src/App.tsx` 的 `return` 中用 Fragment 包住现有 `<main>`，并在 `<main>` 之前按 design §3.1 插入顶层 `<header>`（内层 `div.mx-auto.max-w-3xl.px-6.py-5` + `<span>DevFlow</span>`）；把 `index.html` 第 13 行 `<title>` 从 `dev-flow-kit-demo` 精确改为 `DevFlow`。**不改 `<main>` 及其子节点、类名、文案、事件处理，不改 `src/index.css` 与任何组件。**

关键取舍（design 已定稿，实现不要另做主张）：

- **纯文本 `<span>`，不是链接**：无 `href` / `tabindex` / 事件；规避线上子路径 `/dev-flow-kit-demo/` 下 `a href="/"` 跳到域名根的问题，也免去 focus ring 与非文本对比度要求（AC-5 链接附加项不适用）。
- **页头外层只用 `border-b border-night-line`**：底边线写在 `<header>` 外层，横跨 1280/375 整宽；内层不加边框。外层不加背景色、`max-w-*`、`px-*`、阴影、圆角。
- **内层容器复用 `mx-auto max-w-3xl px-6 py-5`**：与 `<main>` 的 `max-w-3xl px-6` 同一包含块自然对齐，两档视口左边缘误差 0px（≤1px）。
- **站点名类串照抄 design §3.1**：`text-lg font-semibold tracking-tight text-paper`，不写 `font-sans`（继承 `body`），文案 `DevFlow` 原样大小写、不做 `text-transform`。
- **不写 `role="banner"`**：顶层 `<header>` 的直接父节点是 `#root`（`div`，非 `section`/`article`/`main`/`nav`/`aside`），按 HTML-AAM 隐式映射为 `banner`；不写 `aria-label`（避免重复朗读 `DevFlow DevFlow`）。若后续结构变化导致隐式映射失效，可显式补 `role="banner"`，视觉与 AC 不变。
- **`<main>` 的 `min-h-svh` 保持不变**：接受由此产生的约 69px 额外纵向滚动（spec 补充假设允许），换取最小改动与原有垂直居中基准不变。
- **不新增 token / 组件 / 依赖 / CSS 文件**：复用现有 `--color-paper`、`--color-night`、`--color-night-line`。

## 改哪些文件（恰好 2 个业务文件 + 本 plan）

按实施顺序：

| # | 文件 | 动作 | 预估改动 | 改动内容提要 |
| --- | --- | --- | --- | --- |
| 1 | `src/App.tsx` | 修改 | **+7 / −0** | 第 15 行 `<main>` 前插入 `<header>`（5 行）；`return (` 后与 `);` 前各加 `<>`、`</>`（2 行）；`<main>` 块逐字不动 |
| 2 | `index.html` | 修改 | **+1 / −1** | 第 13 行 `<title>dev-flow-kit-demo</title>` → `<title>DevFlow</title>` |
| — | `docs/req/10/plan.md` | 新增 | 文档 | 本文件（plan 阶段单独提交，实现 commit 不包含它） |

实现 commit 的 `git diff --stat origin/main -- src index.html` 预期恰好这 2 个文件、**+8 / −1**（`src/App.tsx | 7 +++++++`、`index.html | 2 +-`）。若出现其他文件、或 `App.tsx` 出现 `-` 行（`<main>` 被改动/重排），回头查。

**明确禁区（实现时一律不改）**：

- 业务禁区：`src/lib/`（含 `src/lib/calendar.ts`）、`src/components/`（`CalendarPanel.tsx` / `CalendarGrid.tsx` / `CalendarControls.tsx`）、`src/hooks/useCurrentTime.ts`、`src/index.css`、`src/main.tsx`、`vite.config.ts`、`tsconfig*.json`、`.oxlintrc.json`、`README.md`、`public/`。
- 流程/脚本禁区：`scripts/`（`check-calendar.mts` / `check-render.mjs` / `check-a11y-tree.mjs`）、`.devflow/`（含 `project.yaml`）、`package.json`、`package-lock.json`、`.github/`、`orca.yaml`。
- 文档/原型禁区：`docs/req/10/spec.md`、`docs/req/10/design/`（`design.md`、`prototype.html`）不改；**不要把 `prototype.html` 的 CSS/HTML/工具条/辅助线拷进 `src/`**。
- 不新增任何文件（除本 plan）：不新增 CSS 文件、组件文件、token、依赖、脚本、测试框架；不提交 `dist/`（已在 `.gitignore`）、`node_modules/`、截图或其他二进制。
- 不 push、不开 PR、不改 GitHub Issue 与看板（由协调者处理）。

## 前置检查（Step 0，实现开工前先做）

```bash
cd <此 worktree>
git status --short                      # 必须干净；有残留改动先问协调者
git fetch origin
git rev-list --count HEAD..origin/main  # 期望 0；若 >0 先 git rebase origin/main
git rev-parse --short HEAD              # 记下实现基线 sha（用于回滚点名）
test -d node_modules || npm ci          # 本 worktree 当前无 node_modules；test/lint/build 前必须先装（不改 lockfile）
node --version                          # 需 ≥ 22.18 才能直接跑 scripts/check-calendar.mts（本机 v22.20.0 已满足）
```

若 rebase 到最新 `origin/main` 时 `src/App.tsx` 或 `index.html` 有冲突：按下面 Step 1–2 的最终内容重新落一遍，**不要**整块 ours/theirs 覆盖（可能夹带他人改动，破 AC-6）。rebase 后重跑 V0 / V1 / V2 并重取 `toBeVerified` 证据。

## 分步改动（每步都可单独核对）

行号基于基线 `6f7ac0d`。改动只涉及 `src/App.tsx` 与 `index.html`。

### Step 1 `src/App.tsx`：Fragment 包住 `<header>` + 现有 `<main>`

定位：第 14–15 行 `return (` 与 `<main …>` 之间插入 `<header>` 块，并在 `return (` 后加 `<>`、第 48–49 行 `</main>` 与 `);` 之间加 `</>`。**`<main>` 及其子节点、类名、文案、事件处理逐字不动；不要重新缩进 `<main>` 块（缩进不影响 JSX 语义，重新缩进只会制造 `-`/`+` diff 噪声，违反 spec「逐字不动」）。**

改后 `return` 部分应为（`<main>` 内部略，保持现状）：

```tsx
  return (
    <>
      <header className="border-b border-night-line">
        <div className="mx-auto max-w-3xl px-6 py-5">
          <span className="text-lg font-semibold tracking-tight text-paper">DevFlow</span>
        </div>
      </header>
      <main className="mx-auto flex min-h-svh max-w-3xl flex-col justify-center px-6 py-16">
        {/* 现有全部子节点、类名、文案、事件处理逐字不动 */}
      </main>
    </>
  );
```

可直接照抄的插入块（design §3.1 定稿类串，一个字都不要改）：

```tsx
      <header className="border-b border-night-line">
        <div className="mx-auto max-w-3xl px-6 py-5">
          <span className="text-lg font-semibold tracking-tight text-paper">DevFlow</span>
        </div>
      </header>
```

要点：

- **必须用 Fragment `<>…</>`**，不要多包 `<div>`，不要给 `#root` 加类或样式；`jsx: "react-jsx"`（`tsconfig.app.json`）下 Fragment 不需要 import，也不要写 `import React`（会触发 `noUnusedLocals` 或多余 import）。
- `<header>` 在文档流中位于 `<main>` 之前，默认 `position: static`；**不要加** `fixed` / `sticky` / `top-*` / `z-*` / `shadow` / `bg-*` / `rounded-*`。
- 底边线 `border-b border-night-line` 只在**外层 `<header>`**；内层 `div` 不加边框，保证线横跨整宽。
- 站点名是 `<span>`：**不要**用 `<h1>`/`<h2>`/`<a>`/`<p>`/`<button>`，不加 `role`、`aria-label`、`tabIndex`、`href`、`onClick`、`title`。
- 类串必须与 design 一致（`text-lg font-semibold tracking-tight text-paper`），不要加 `font-sans`、`uppercase`、`underline` 等；不要改 `src/index.css`（`text-night-line` / `text-paper` 对应现有 token）。
- 页头总高应为 69px = 20（上）+ 28（`text-lg` 行高）+ 20（下）+ 1（底边线）；内层 `div` 的实际高度 68px，外层含 1px 边框 69px。

### Step 2 `index.html`：改 `<title>`

定位：第 13 行，整行唯一改动：

```diff
-    <title>dev-flow-kit-demo</title>
+    <title>DevFlow</title>
```

- 文案大小写精确 `DevFlow`，无副标题、无前后多余字符/空格，不保留旧名；不改 `<html lang>`、`favicon`、字体链接、viewport、`#root`、入口 script。

### Step 3 提交（实现阶段，不在本轮执行）

实现与验证全部通过后本地提交，例如：

```bash
git add src/App.tsx index.html
git commit -m "feat(ui): 需求 #10 首页新增 DevFlow 站点名称"
```

提交前核对：`git diff --cached --stat` 只应包含 `src/App.tsx` 与 `index.html`（本 plan 已在独立 commit 中）。不 push、不建 PR。

## AC → 验证方式映射

| AC | 实现步骤 | 证明方式 | 阻断 |
| --- | --- | --- | --- |
| AC-1 顶层 banner 页头、顶部、非 fixed/sticky、与内容列左对齐 | Step 1 | V2 两档视口 Console 断言：`header` 存在、`parentElement.id === 'root'`、`compareDocumentPosition(main)` 含 `FOLLOWING`、`position === 'static'`、`header.top === 0`、`header.bottom <= main.top`、`nameLeft` 与首个内容元素 `Frontend starter` 左边缘 `delta <= 1`（期望 0）；两档目视/截图佐证 | 合并前阻断 |
| AC-2 站点名精确 `DevFlow`、不与 H1 冲突 | Step 1 | V2：`nameEl.textContent.trim() === 'DevFlow'`、非 `h1` 且不在 `h1` 内；`document.querySelectorAll('h1').length === 1`、唯一 `h1` 文本为 `React + TypeScript + Tailwind + Vite` 且在 `main` 内；页头无可聚焦元素（`headerFocusables === 0`）；V1 中 `node scripts/check-a11y-tree.mjs` 通过 | 合并前阻断 |
| AC-3 文档标题 `DevFlow` | Step 2 | V0 `grep -nF '<title>DevFlow</title>' index.html dist/index.html` 各命中 1 行；V2 `document.title === 'DevFlow'`；V1 `npm run build` 产出 `dist/index.html` 后复检 | 合并前阻断 |
| AC-4 两档视口无横向滚动、不遮挡不挤压 | Step 1 | V2 在 1280×800 与 375×667 分别取证：`documentElement.scrollWidth <= innerWidth` 且 `body.scrollWidth <= innerWidth`；站点名 `rect.left >= 0 && rect.right <= innerWidth`；`header.bottom <= main.top` 且滚动后 header 不吸顶（`position: static`）；`main` 宽度 1280 下为 **768px**、375 下为 **375px**（与改前基线一致，误差 ≤1px）；日历 `role="columnheader"` 7 列、表头/日期格/6 个导航按钮完整可见可点击（手动点击核对）；手动滚动全页核对现有内容与日历均可见可交互 | 合并前阻断 |
| AC-5 现有 token、对比度 ≥ 4.5:1 | Step 1 | V3 复算 `paper #f4efe4` on `night #0d0b09` = **17.13:1**（≥4.5）、底边线 `night-line #857a6c` on `night` = **4.68:1**（≥3）；V2 取站点名 computed `color: rgb(244, 239, 228)`、背景透明透出 `body` 的 `rgb(13, 11, 9)`，字号 18px / 字重 600 / 行高 28px / 字距约 -0.45px，页头 border-bottom 1px `rgb(133, 122, 108)`；纯文本无链接，不适用 focus ring 3:1 | 合并前阻断 |
| AC-6 保留现有内容与交互、范围受控 | Step 1/2 | V0 `git diff --stat origin/main -- src/lib src/components src/hooks scripts .devflow package.json package-lock.json` 为空；`git diff --stat origin/main -- src index.html` 仅 2 个文件 +8/−1；V4 逐项核对文案与 6 类交互（Count 递增、点选日期、上一日/下一日/上一月/下一月/上一年/下一年、方向键、单一 Tab 日期停靠点）；V1 三个脚本全过 | 合并前阻断 |
| AC-7 test / lint / build 全绿、无新依赖 | Step 1/2 | V1 逐条执行 `.devflow/project.yaml` 三条真实命令，退出码均为 0；`git diff --stat origin/main -- package.json package-lock.json` 为空 | 合并前阻断 |
| AC-8（post-merge）合并部署后线上首页正常 | 合并 + Pages 部署后执行 | **不计入合并前阻断**：合并 PR 且 Pages 部署完成后访问 `https://shunquanwang.github.io/dev-flow-kit-demo/`，在两档视口复用 V2 断言（title、banner、对齐、无横向滚动、交互、Console 无报错）；若 Pages 未启用/未部署，标记「无法验证」而非失败。合并前只做静态检查：站点名为纯文本，规避了子路径 `href="/"` 风险；`npm run build` 后 `dist/index.html` 的 `<title>` 已为 `DevFlow` | 不阻断 |

## 验证步骤与命令

分 V0–V4（合并前）+ V5（post-merge），全在仓库根执行。V1/V2 在 Step 1–2 落完后跑。

### V0 静态断言（AC-3 / AC-6）

```bash
# 标题：源码命中 1 行；build 后再查 dist
grep -nF '<title>DevFlow</title>' index.html
grep -nF 'dev-flow-kit-demo</title>' index.html; echo "exit=$?"   # 期望无输出、exit=1

# 页头类串与站点名文案存在且唯一
grep -nF '<header className="border-b border-night-line">' src/App.tsx
grep -nF '<span className="text-lg font-semibold tracking-tight text-paper">DevFlow</span>' src/App.tsx
grep -nF '<main className="mx-auto flex min-h-svh max-w-3xl flex-col justify-center px-6 py-16">' src/App.tsx

# 禁区零改动（期望无输出）
git diff --stat origin/main -- src/lib src/components src/hooks scripts .devflow package.json package-lock.json src/index.css src/main.tsx

# 改动范围与规模（期望恰好 2 个文件、+8 / −1；App.tsx 只有新增行）
git diff --stat origin/main -- src index.html
git diff --numstat origin/main -- src/App.tsx index.html
git diff origin/main -- src/App.tsx
```

- 期望 `src/App.tsx` 只有 `+7`（`<>`、5 行 `<header>` 块、`</>`），`index.html` 为 `+1/−1`。任何 `App.tsx` 的删除行、或 `<main>` 行出现在 diff 中，都说明改到了不该改的地方。
- 期望 `grep -c 'DevFlow' index.html` 为 1（仅 `<title>`），`src/App.tsx` 中 `DevFlow` 也只在站点名 span 出现。

### V1 `.devflow/project.yaml` 的 test / lint / build（AC-2 / AC-6 / AC-7，阻断项）

```bash
# 依赖（worktree 当前无 node_modules；npm ci 按 lockfile 精确安装，不改 package*.json）
npm ci

# ① test（.devflow/project.yaml 的 commands.test 原文，含 TZ=Pacific/Apia 变体）
node scripts/check-calendar.mts && node scripts/check-render.mjs && node scripts/check-a11y-tree.mjs && TZ=Pacific/Apia node scripts/check-calendar.mts && TZ=Pacific/Apia node scripts/check-render.mjs && TZ=Pacific/Apia node scripts/check-a11y-tree.mjs

# ② lint
npm run lint

# ③ build（tsc -b && vite build）
npm run build

# 补充：标题进入构建产物 & 无新依赖
grep -nF '<title>DevFlow</title>' dist/index.html
git diff --stat origin/main -- package.json package-lock.json   # 期望无输出
```

三条命令退出码都必须为 0，且无新增 lint / TypeScript 警告或错误。已读脚本确认：三个脚本不渲染 `App`、不读 `index.html`，页头改动不会影响其断言（详见 R5）；但若 `test` 失败，优先检查是否误改了 `src/components/` 或 `src/lib/`。

### V2 浏览器两档视口取证（AC-1 / AC-2 / AC-4 / AC-5，阻断项；`toBeVerified` 主要证据）

启动开发服务：

```bash
npm run dev     # 默认 http://localhost:5173/；也可用 npm run build && npm run preview 验证构建产物
```

用 Chrome DevTools Device Toolbar（Responsive 模式）分别设置 **1280×800** 与 **375×667**，每个视口下先回到页面顶部（Console 执行 `scrollTo(0, 0)`），再执行下面同一段 Console 断言，把两档返回的 JSON 完整贴进实现回执 / verify 的 `toBeVerified` 证据：

```js
(() => {
  const pick = (el) => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
  };
  const header = document.querySelector('header');
  const main = document.querySelector('main');
  const nameEl = header?.querySelector('span');
  const firstContentEl = main?.querySelector('p');
  const h1s = [...document.querySelectorAll('h1')];
  const nameRect = pick(nameEl);
  const firstRect = pick(firstContentEl);
  const hCs = header ? getComputedStyle(header) : null;
  const nCs = nameEl ? getComputedStyle(nameEl) : null;
  return {
    viewport: { width: innerWidth, height: innerHeight, dpr: devicePixelRatio },
    scrollY,
    title: document.title,
    headerPresent: !!header,
    headerParentId: header?.parentElement?.id ?? null,
    headerBeforeMain: !!(header && main && (header.compareDocumentPosition(main) & Node.DOCUMENT_POSITION_FOLLOWING)),
    position: hCs?.position ?? null,
    headerRect: pick(header),
    headerHeight: pick(header)?.height ?? null,
    borderBottom: hCs ? `${hCs.borderBottomWidth} ${hCs.borderBottomStyle} ${hCs.borderBottomColor}` : null,
    headerBackground: hCs?.backgroundColor ?? null,
    noOverlap: !!(header && main && header.getBoundingClientRect().bottom <= main.getBoundingClientRect().top + 0.5),
    nameText: nameEl?.textContent.trim() ?? null,
    nameIsHeading: !!(nameEl && (nameEl.tagName === 'H1' || nameEl.closest('h1'))),
    nameColor: nCs?.color ?? null,
    nameFont: nCs ? `${nCs.fontSize} / ${nCs.fontWeight} / ${nCs.lineHeight} / ${nCs.letterSpacing}` : null,
    nameRect,
    alignment: {
      nameLeft: nameRect?.left ?? null,
      firstContentLeft: firstRect?.left ?? null,
      delta: nameRect && firstRect ? Math.abs(nameRect.left - firstRect.left) : null,
    },
    mainRect: pick(main),
    h1Count: h1s.length,
    h1Text: h1s[0]?.textContent.trim() ?? null,
    h1InsideMain: !!main?.querySelector('h1'),
    columnHeaders: document.querySelectorAll('[role="columnheader"]').length,
    headerFocusables: header
      ? header.querySelectorAll('a[href],button,input,select,textarea,[tabindex]:not([tabindex="-1"])').length
      : null,
    scrollWidth: {
      doc: document.documentElement.scrollWidth,
      body: document.body.scrollWidth,
      inner: innerWidth,
    },
    noHorizontalScroll:
      document.documentElement.scrollWidth <= innerWidth &&
      document.body.scrollWidth <= innerWidth,
    nameInsideViewport: !!nameRect && nameRect.left >= 0 && nameRect.right <= innerWidth,
  };
})()
```

两档视口的期望值（DevTools 设备模式，DPR 1，`scrollTo(0, 0)` 后）：

| 断言项 | 1280×800 | 375×667 | 对应 AC |
| --- | --- | --- | --- |
| `title` | `"DevFlow"` | `"DevFlow"` | AC-3 |
| `headerPresent` / `headerParentId` | `true` / `"root"` | `true` / `"root"` | AC-1 |
| `headerBeforeMain` | `true` | `true` | AC-1 |
| `position` | `"static"` | `"static"` | AC-1 |
| `headerRect.top` / `headerHeight` | `0` / `69`（允许 ±0.5 取整误差） | `0` / `69` | AC-1 |
| `headerRect.width` | `1280` | `375` | AC-1 |
| `borderBottom` | `"1px solid rgb(133, 122, 108)"`（`#857a6c`） | 同左 | AC-5 |
| `headerBackground` | `"rgba(0, 0, 0, 0)"`（透明，透出 night） | 同左 | AC-5 |
| `noOverlap` | `true`（header 底 69 ≤ main 顶 69） | `true` | AC-4 |
| `nameText` / `nameIsHeading` | `"DevFlow"` / `false` | 同左 | AC-2 |
| `nameColor` / `nameFont` | `"rgb(244, 239, 228)"` / `18px / 600 / 28px / ≈-0.45px` | 同左 | AC-5 |
| `nameRect.left`（理论值） | 280（256 居中 + 24 `px-6`） | 24 | AC-1 |
| `alignment.delta` | **≤ 1**（期望 0） | **≤ 1**（期望 0） | AC-1 |
| `mainRect.width` | **768**（±1） | **375**（±1） | AC-4 |
| `h1Count` / `h1Text` / `h1InsideMain` | `1` / `"React + TypeScript + Tailwind + Vite"` / `true` | 同左 | AC-2 |
| `columnHeaders` | `7` | `7` | AC-4 |
| `headerFocusables` | `0` | `0` | AC-2 / AC-6 |
| `scrollWidth.doc/body <= inner`（`noHorizontalScroll`） | `true` | `true` | AC-4 |
| `nameInsideViewport` | `true` | `true` | AC-4 |

再手工核对（同样作为 `toBeVerified` 证据的文字/截图记录）：

1. **AC-4 遮挡/吸顶**：向下滚动到日历区块，页头随文档滚出视口（`position: static`），不遮挡日历；滚回顶部页头恢复。整页滚动到底确认 `Frontend starter`、H1、说明段落、4 项技术栈、Count 按钮、`选中日期：…`、星期表头、日期按钮、6 个导航按钮全部可见可点击。
2. **AC-4 挤压/宽度**：1280 下 `main` 内容列 768px 居中、页头内层同为 768px 居中；375 下两者均贴内容列（左右各 24px `px-6`），站点名单行不换行、不出视口。
3. **AC-6 交互**：点击 `Count is 0` 变 `Count is 1`；点选日期、上一日/下一日/上一月/下一月/上一年/下一年导航正常；方向键跨格/跨月移焦、Home/End 正常；Tab 序列与改前一致（仍从 Count 按钮进入日历，页头无停靠点，日历只有一个 `tabindex="0"` 日期格）。
4. **Console**：页面加载与交互后 Console 无报错。
5. **可选截图**：如需人工附证，可按 1280×800 与 375×667 各截一张（不入库，不依赖截图提交；spec 未要求截图入库）。若截图或用 headless 测量，注意 375 视口下经典滚动条可能把可用宽度缩到约 360px 导致 `mainRect.width` 不为 375：请用 DevTools 设备模式（overlay 滚动条）或在同一环境下对比改前基线，不要误判为回归（见 R4）。

> `toBeVerified` 的证据形式：两档视口各一份上述 JSON（把关键字段与上表逐项比对并记录结论）+ 手工交互/滚动核对记录；AC-8 不在本轮取证，合并部署后补线上访问记录，若 Pages 未部署则记「无法验证」。

### V3 对比度复算（AC-5，阻断项）

按 `docs/req/9/spec.md` 附录 A / design §8 的 WCAG 2.1 方法零依赖复算（不新建脚本文件）：

```bash
node --input-type=module - <<'NODE'
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const lum = (h) => {
  const [r, g, b] = rgb(h).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const night = "#0d0b09", paper = "#f4efe4", line = "#857a6c";
console.log("站点名 paper on night:", ratio(paper, night).toFixed(2) + ":1"); // 期望 17.13:1
console.log("底边线 night-line on night:", ratio(line, night).toFixed(2) + ":1"); // 期望 4.68:1
NODE
```

期望输出 `17.13:1`（≥4.5，站点名 `DevFlow`）与 `4.68:1`（≥3，页头底边线）。同时用 `grep -nE -- '--color-(paper|night|night-line):' src/index.css` 确认 token 值与上面脚本一致，并确认 `git diff origin/main -- src/index.css` 为空（未新增/篡改 token）。站点名为纯文本 `<span>`，无链接/按钮，**不需要** focus ring 3:1 验证。

### V4 合并前收尾（AC-6 / AC-7）

```bash
git fetch origin
git rev-list --count HEAD..origin/main    # 若 >0：git rebase origin/main，再重跑 V0 / V1 / V2
git status --short                        # 只应有计划内的 2 个业务文件改动；无 dist/截图/二进制
git log --oneline -3
```

- 实现完成后按 V0→V1→V2→V3 顺序跑完，把两档 JSON、对比度两条实测值、三条命令退出码写进实现回执；本地 commit（不 push）。
- **不要**在实现 commit 中包含 `docs/req/10/plan.md`（已在独立文档 commit 中）、`dist/`、截图或任何新文件。

### V5 AC-8（post-merge，不阻断合并）

合并到 `main` 且 GitHub Pages 部署完成后：

1. 访问 `https://shunquanwang.github.io/dev-flow-kit-demo/`。
2. 在 1280×800 与 375×667 两档视口复用 V2 的 Console 断言（`title`、banner、左对齐 `delta <= 1`、`main` 宽度、无横向滚动、无页头遮挡、`h1`、日历交互、Console 无报错）。
3. 若 Pages 尚未启用/部署（404），按 spec 标记为「无法验证」而非失败；不为此修改代码或跳过合并。

## 风险与回滚

| # | 风险 | 触发条件 | 影响 | 缓解 / 检查 |
| --- | --- | --- | --- | --- |
| R1 | 用额外 `<div>` 包住 `<header>` + `<main>`，或把 `justify-center` / 布局类移到外层 | 实现时图省事多包一层容器 | 根 DOM 与设计 §2.1 不符；可能改变 `#root` 子结构与垂直居中基准，引入额外 `min-h-svh`/flex 计算 | 必须用 Fragment `<>…</>`，`<header>` 与 `<main>` 同为 `#root` 直接子节点；`<main>` 及其类名、子节点逐字不动；V0 核对 diff 只有 `+7` 行 |
| R2 | `min-h-svh` + 页头导致整页多约 69px 纵向滚动 | 保留 `<main>` 的 `min-h-svh`（design 定稿） | 页面总高 = 69px + max(100svh, `<main>` 内容高)，出现约 69px 额外纵向滚动 | spec 明确允许纵向滚动（只禁止横向滚动与遮挡/挤压）；design §5 已定稿保持 `min-h-svh` 不动；**不要**为此改 `min-h-svh` 或加外层 flex（偏离定稿） |
| R3 | 左对齐失败（误差 >1px） | 页头内层漏写 `mx-auto max-w-3xl px-6` 之一、把 `px-6` 写到外层 `<header>`、或改了 `<main>` 的容器类 | AC-1 失败 | 内层 `div` 必须逐字 `mx-auto max-w-3xl px-6 py-5`，与 `<main>` 同为 `mx-auto max-w-3xl px-6`；底边线放外层且外层不写 `px-*`/`max-w-*`；V2 实测两档 `alignment.delta <= 1` |
| R4 | 滚动条/视口环境导致宽度读数偏差 | 用桌面窗口缩窄到 375 或 headless 经典滚动条占位 | `mainRect.width` 可能显示约 360 而非 375，或 `innerWidth` 与 `clientWidth` 不一致 | 两档用 DevTools 设备模式（overlay 滚动条）或 CDP `Emulation.setDeviceMetricsOverride` 固定 1280×800 / 375×667；经典滚动条环境下与改前基线同环境对比，确认「宽度与改前一致」而非绝对值偏差；页头内层与 `<main>` 共享同一包含块，滚动条不会破坏二者对齐（Δ 仍为 0） |
| R5 | 现有回归脚本对新增 `<header>` 是否敏感 | 担心 `check-render.mjs` / `check-a11y-tree.mjs` / `check-calendar.mts` 断言 `#root` 或全页结构 | 可能导致 `test` 失败 | **已读三个脚本确认不敏感**：`check-render.mjs` 只通过 Vite SSR 渲染 `CalendarGrid` / `CalendarPanel` 与 `src/lib/calendar.ts`，从不 import `App`；`check-a11y-tree.mjs` 只 SSR 渲染 `CalendarGrid` 并按 `role="row"` 切分日历网格；`check-calendar.mts` 只读 `CalendarGrid.tsx` / `CalendarPanel.tsx` 源码做匹配（其 `header` 变量与 `role="columnheader"` 是日历星期表头，与 DOM `<header>` 无关）。**没有任何断言依赖 `#root` 子结构或页面 `<title>`**，因此新增顶层 `<header>` 与改 `<title>` 不会影响它们；但脚本也不能证明页头正确，AC-1~AC-5 仍以 V2 浏览器证据为准。唯一容易误伤的是实现时误改 `CalendarGrid.tsx` 的 `class="p-0.5"` 等被脚本逐字匹配的字符串——本 plan 禁止改 `src/components/` 与 `src/lib/` |
| R6 | 标题只在源码改了、构建产物未复验 | 改完 `index.html` 没跑 `npm run build` | `dist/index.html` 仍可能是旧标题（实际由 Vite 构建自动复制，但需取证） | V1 必须跑 `npm run build` 并 `grep -nF '<title>DevFlow</title>' dist/index.html`；`dist/` 在 `.gitignore`，不入库 |
| R7 | 类名/ token 拼错导致样式静默丢失 | 写成不存在的类（如 `border-night_line`、`text-paperr`）或误以为要新增 token | Tailwind 不生成对应样式，build 不报错，但视觉/高度不对 | 类串逐字照抄 design §3.1；V2 取 computed style 核对 `position`、`borderBottom`、`nameColor`、`nameFont`、`headerHeight`；不新增 token、不改 `src/index.css` |
| R8 | 破坏无障碍语义 | 站点名误用 `<h1>`、加 `role="banner"` 同时加 `aria-label` 造成重复朗读、或改成 `a href="/"` / 加 `tabIndex` | 破坏 AC-2（`h1` 数量/文本）、AC-5（链接要求）或线上子路径跳转问题 | 站点名严格用纯文本 `<span>`，非标题、非链接、无 `tabindex`/事件；不写 `aria-label`；V2 断言 `h1Count === 1`、`h1Text` 正确、`headerFocusables === 0` |
| R9 | 改动超出 2 个文件 / 把原型搬进 `src/` | `git add -A`、顺手调 `main.tsx` 或 `index.css`、拷 `prototype.html` 的工具条/辅助线 | 违反 AC-6/AC-7/禁区，diff 膨胀 | V0 `git diff --stat` 与禁区 diff 检查；提交前 `git diff --cached --name-only` 只应有 `src/App.tsx`、`index.html` |
| R10 | 分支落后 `origin/main` 或夹带无关提交 | 开工前未 fetch/rebase | 合并冲突、验收基线不对 | Step 0 检查 `HEAD..origin/main` 为 0；V4 收尾强制 fetch 复核 |
| R11 | 实现时把 `App.tsx` 里 `<main>` 块重新缩进/格式化 | 用格式化工具一次性整理 | 产生大量 `-`/`+` 行，违反「`<main>` 逐字不动」且掩盖真实改动 | 只插入 `<header>` 与 `<>`/`</>`，不重排 `<main>` 内任何行；V0 期望 `App.tsx` 只有 `+7`、0 删除行 |

回滚点（按粒度，从细到粗）：

1. **单文件回滚**：`git checkout origin/main -- src/App.tsx index.html`（这两个文件是一组，一起回滚；只回滚其一会留下「有页头但标题旧」或「标题新但无页头」的半成品）。
2. **整个实现回滚**：`git reset --hard <Step 0 记下的基线 sha>`（本分支未 push，安全），或对实现 commit `git revert <实现 commit>`；页面回到无页头、标题为 `dev-flow-kit-demo` 的基线，无残留依赖/配置/数据需要清理。
3. **合并后回滚**：`git revert <实现 commit>` 并等待 Pages 重新部署；回滚不影响任何日期逻辑、组件或构建配置。
4. **无数据/依赖影响**：无迁移、无新增依赖、无 `package-lock.json` 变化，回滚不需要重装依赖或清理数据。

## 不做的事（重申）

- 不改 `src/lib/`、`src/components/`、`src/hooks/`、`src/index.css`、`src/main.tsx`、`scripts/`、`.devflow/`、`package*.json`、`vite.config.ts`、`tsconfig*.json`、`.oxlintrc.json`、`README.md`、`.github/`。
- 不改 `docs/req/10/spec.md`、`docs/req/10/design/`；不把 `prototype.html` 的样式/DOM/脚本拷进 `src/`。
- 不做固定/吸顶页头、导航、链接品牌、Logo/图标、副标题、搜索、登录、主题切换、页脚；不新增 `<h1>`；不新增 token、组件、CSS 文件、依赖、测试框架。
- 不改 `<main>` 的 `min-h-svh`、宽度、内边距、内容顺序、文案与交互；不改日历组件与日期逻辑。
- 不提交 `dist/`、`node_modules/`、截图或其他二进制；不 push、不开 PR、不改 GitHub Issue 与看板。

## 附：实现完成的最低交付清单

- [ ] `src/App.tsx` 仅新增 7 行（Fragment + design §3.1 的 `<header>` 块），`<main>` 及子节点/类名/文案/事件逐字不动，`git diff --numstat` 为 `7 0`
- [ ] `index.html` 仅第 13 行 `<title>` 改为 `DevFlow`，`git diff --numstat` 为 `1 1`
- [ ] 禁区文件（`src/lib/`、`src/components/`、`scripts/`、`.devflow/`、`package*.json`、`src/index.css`）diff 为空
- [ ] V1 `test` / `lint` / `build` 三条命令退出码 0，`dist/index.html` 的 `<title>` 为 `DevFlow`，`package.json` 未变
- [ ] V2 两档视口（1280×800 / 375×667）`toBeVerified` JSON 与期望表逐项一致：`title`、banner、`position: static`、`delta <= 1`、`main` 宽度 768/375、无横向滚动、无重叠、`h1` 数量/文本、无页头可聚焦元素、7 列日历、Console 无报错；交互手测通过
- [ ] V3 对比度复算输出 `paper on night: 17.13:1`（≥4.5）与 `night-line on night: 4.68:1`（≥3）
- [ ] V4 已 fetch/rebase 到最新 `origin/main`（若 main 更新）并重跑验证；本地 commit 仅含上述 2 个文件（+7/−0、+1/−1），未 push
- [ ] AC-8 记录为 post-merge 待验证项，不阻断合并；合并部署后补线上两档视口检查或记「无法验证」
