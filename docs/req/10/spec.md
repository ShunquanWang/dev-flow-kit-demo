ui: true

# 需求 #10 对外显示站点名称（首页新增「DevFlow」站点名称） — Spec

- Issue：https://github.com/ShunquanWang/dev-flow-kit-demo/issues/10
- 需求口径：Issue 正文 + intake 提出的 5 个问题已由需求方确认「全部按建议执行」（逐条见下方「需求口径与已确认假设」）
- intake 结论：原 Issue 仅有标题与一句验收「页面展示正常」，结论 NEEDS_INFO；5 个问题确认后信息充分
- 基准分支：`origin/main`（基线 `6f7ac0d`），开发分支 `orca/req-10`（已 `git fetch origin`，与 `origin/main` 同步，落后 0 个提交）
- 涉及界面：是（本 spec 首行 `ui: true`，后续进入 design 阶段定型视觉细节）
- 状态：待确认（spec 阶段产出，未实现）

## 背景与目标

首页是 React + TypeScript + Tailwind CSS + Vite starter，当前没有任何页头或站点名称：打开首页，页面内容列（`mx-auto max-w-3xl px-6`）在 `min-h-svh` 中垂直居中，最上方是 `Frontend starter` 小字与 H1，日历 `CalendarPanel` 位于 `<main>` 底部；`index.html` 的 `<title>` 为 `dev-flow-kit-demo`；全仓没有 `DevFlow` 字样。

本需求在首页顶部新增一个非固定页头，展示站点名称「DevFlow」，用于丰富站点内容，并把文档标题同步为 `DevFlow`。除此之外保留现有 starter 内容（`Frontend starter` 小字、H1、技术栈列表、Count 按钮）与日历区块、交互不变。

目标：打开首页，在页面顶部与现有 `max-w-3xl` 内容列左对齐地看到文案精确为 `DevFlow` 的站点名称；在桌面 1280×800 与移动 375×667 下位置正确、不遮挡不挤压日历与现有内容、无横向滚动；文字对比度 ≥ 4.5:1；现有内容、交互与 `test`/`lint`/`build` 全部保持正常。

## 需求口径与已确认假设

以下 5 条为需求方已确认输入（「全部按建议执行」），直接作为验收依据，不再重问：

1. **位置**：新增非固定 header 横跨页面顶部，内容与现有 `max-w-3xl` 内容列左对齐，位于现有内容之上；除容纳页头所必需外不改其余布局。
2. **样式**：只显示文本 `DevFlow`，沿用现有主题 token；视觉细节（字号、字重、行高、间距、颜色 token、是否带下划线/边框/底纹等）由 design 阶段出方案后在 spec/design 中固化（接受由设计阶段决定视觉）。
3. **链接与标题**：站点名用纯文本或 `a href="/"`；并同步把 `index.html` 的 `<title>` 从 `dev-flow-kit-demo` 改为 `DevFlow`。
4. **范围**：保留现有 starter 内容（`Frontend starter` 小字、H1、技术栈、按钮）与日历区块、交互不变，仅新增页头；布局改动限于容纳页头所必需，不顺手删除现有文案。
5. **AC 口径**：桌面 1280×800 与移动 375×667 下站点名称处于约定位置、文案精确为 `DevFlow`、不遮挡不挤压日历与现有内容、无横向滚动；使用 `header`/`banner` landmark 且不与现有 H1 冲突；文本对比度 ≥ 4.5:1（沿用 #9 口径）；现有 test/lint/build 全绿。

### 补充实现假设（不改变上述已确认口径）

- **页头结构与位置**：页头作为页面顶层 `<header>`（在无嵌套于 `section`/`article` 时隐式 `role="banner"`，或显式 `role="banner"`）放在现有 `<main>` 之前，处于正常文档流且 `position` 不是 `fixed`/`sticky`。内部内容容器复用与 `<main>` 相同的 `mx-auto max-w-3xl px-6`（或等价实现），使站点名称左边缘与现有内容列左边缘对齐，而不是贴浏览器视口左边缘。
- **与 `<main>` 高度的关系**：当前 `<main>` 使用 `min-h-svh`；新增页头后整页高度可能大于一个视口、出现纵向滚动。需求只禁止横向滚动与遮挡/挤压，纵向滚动本身可接受。实现/设计阶段可以选择调整 `<main>` 的最小高度或外层容器以容纳页头（`min-h-[calc(100svh-<header高度>)]` / flex 布局等），但必须保证：不遮挡内容、不改变内容列宽度、不删除或重排现有内容；选择保持不变也允许。
- **站点名称元素与标题层级**：站点名不承担页面主标题职责，不新增 `<h1>`；页面仍只有 `<main>` 内原有的唯一 `<h1>`（`React + TypeScript + Tailwind + Vite`），文案不改。站点名可用 `<span>`/`<p>`/`<a href="/">` 等非标题元素，位于页头内。
- **对比度计算**：沿用 #9 的方法（见 `docs/req/9/spec.md` 附录 A）：按 WCAG 2.1 相对亮度公式计算 `(L1+0.05)/(L2+0.05)`，不取整后再比较；带透明度的前景先 alpha 合成到实际父级背景。阈值：站点名称文字 ≥ 4.5:1；若实现为链接，键盘聚焦指示（focus ring/outline）与非相邻背景的非文本对比度 ≥ 3:1，且默认可见、可 Tab 聚焦。现有 token 参考值（实测）：`paper #f4efe4` on `night #0d0b09` = **17.13:1**；`night-accent #ea580c` on `night` = **5.52:1**；`paper/70` on `night` = **8.58:1**。若 design 阶段需要新 token，必须加在 `src/index.css` 的 `@theme` 并记录，不得破坏 #9 已有对比度。
- **文档标题**：`index.html` 的 `<title>` 精确改为 `DevFlow`（大小写敏感，不加副标题、不保留旧名），构建产物 `dist/index.html` 同步生效。
- **链接形式与子路径风险**：按已确认口径，站点名允许纯文本或 `a href="/"`。注意本仓库线上部署在 GitHub Pages 项目子路径 `/dev-flow-kit-demo/`（见需求 #5），`a href="/"` 在线上会跳到域名根而非本站首页；因此**建议优先纯文本**。若保留 `a href="/"`，按已确认口径验收，不因该已知行为判失败，但需在文档中记录。若实现为纯文本，则无链接/聚焦相关要求。若想在链接形式下改用 `BASE_URL` 等站内路径，属于对已确认 `href="/"` 的偏离，需先与协调者确认，不在本 spec 默认授权范围内。
- **不做新增依赖/测试框架**：沿用现有零依赖回归脚本与浏览器手测，不引入 Playwright 等新依赖；现有 `scripts/` 不渲染 `App`，页头相关验收以 AC-1~AC-5 的浏览器检查为准。
- **线上验证前提**：线上地址为 `https://shunquanwang.github.io/dev-flow-kit-demo/`，依赖 Pages 部署环境（#5）；未上线或 Pages 未启用时，post-merge AC 标记为「无法验证」而非失败。
- **截图**：本需求确认口径未要求截图入库；验收不依赖截图提交，如需设计原型/截图由 design 阶段产出，二进制不提交进仓库。

## 现状（intake 已核实，并复核于 `6f7ac0d`）

- `src/App.tsx`：`<main className="mx-auto flex min-h-svh max-w-3xl flex-col justify-center px-6 py-16">`，子元素依次为 `Frontend starter` 小字、H1、说明段落、4 项技术栈卡片、`Count is {count}` 按钮、`<CalendarPanel />`；无 `<header>`。
- `index.html`：第 13 行 `<title>dev-flow-kit-demo</title>`。
- 全仓（除本 spec 与历史文档外）无 `DevFlow` 字样，无冲突命名。
- `src/index.css`：`@theme` 含 `--color-ink #161410`、`--color-paper #f4efe4`、`--color-rule #d8d0c2`、`--color-accent #c2410c`、`--color-night #0d0b09`、`--color-night-raised #191612`、`--color-night-line #857a6c`、`--color-night-accent #ea580c`；`body` 为深色画布（`background: var(--color-night); color: var(--color-paper)`）。
- `scripts/check-render.mjs`、`scripts/check-a11y-tree.mjs` 只通过 SSR 渲染 `CalendarGrid` / `CalendarPanel`，不渲染 `App`；`scripts/check-calendar.mts` 检查日历纯函数与组件源码约束；因此新增页头不会改变这些脚本断言，但必须继续保持全绿。

## 范围

### 做

- 在首页顶部新增非固定 `<header>`/banner 页头，横跨页面顶部，位于现有 `<main>` 内容之上；内部内容与现有 `max-w-3xl px-6` 内容列左对齐。
- 页头内展示站点名称文本 `DevFlow`（纯文本或 `a href="/"`，形式由 design/plan 决定并记录）；文案精确、大小写一致，不额外附带副标题/图标/导航链接。
- 视觉样式沿用现有主题 token；视觉细节由 design 阶段出方案并在 `docs/req/10/design.md`（或 spec 附录）固化；若需新 token 仅允许在 `src/index.css` 的 `@theme` 中新增并记录。
- 为保证页头不遮挡/不挤压现有内容，按需做最小布局调整（如外层容器或 `main` 最小高度适配页头高度），不改变内容列宽度与现有内容顺序、文案、间距（除非容纳页头所必需且已记录）。
- 将 `index.html` 的 `<title>` 从 `dev-flow-kit-demo` 改为 `DevFlow`。
- 实现完成后按本 spec 的 AC 在 1280×800 与 375×667 两个视口自检位置、文案、无横向滚动、无遮挡/挤压、对比度，并跑通 `.devflow/project.yaml` 的 `test`/`lint`/`build`。

### 不做什么

- 不删除或改写现有 starter 内容与文案：`Frontend starter` 小字、H1 `React + TypeScript + Tailwind + Vite`、说明段落、4 项技术栈（React 19 / TypeScript strict / Tailwind CSS v4 / Vite dev server）、`Count is {count}` 按钮均保留。
- 不改日历区块与交互：`CalendarPanel`/`CalendarGrid`/`CalendarControls`、日期逻辑 `src/lib/calendar.ts`、`useCurrentTime`、选中日期/导航/键盘方向键/单一 Tab 停靠点全部保持现状。
- 不做固定（fixed）/吸顶（sticky）/滚动隐藏/滚动变色页头；不做导航栏、多级菜单、Logo 图形、搜索、登录、主题切换、页脚等额外内容。
- 不改 #9 的深色画布方案与既有 token 取值语义；不删除现有 token；不新增与 React + TypeScript + Tailwind CSS + Vite 无关的 UI 框架或任何 npm 依赖。
- 不改 `scripts/`、`.devflow/project.yaml`、`package.json`、`package-lock.json` 的命令语义；不新增测试框架。
- 不改其他页面/路由（本仓库为单页应用，无路由），不做 `meta`/Open Graph/SEO/i18n 扩展（仅改 `<title>`）。
- 不把设计原型/截图等二进制文件提交进仓库。

## 验收标准

以下 AC 除非标注 post-merge，均在合并前验证。视口操作以 `npm run dev`（或 `npm run preview` 构建产物）的首页为准，浏览器 DevTools 切换设备尺寸；所有 DOM/几何断言在页面滚动到顶部（`scrollY = 0`）后执行。

- **AC-1 页头存在且位于页面顶部（非固定、与内容列左对齐）**：DOM 中存在顶层 `<header>`（可访问性角色为 `banner`，即隐式或显式 `role="banner"`），在 DOM 顺序上位于现有 `<main>` 之前；其计算样式 `position` 不是 `fixed` 也不等于 `sticky`；在 1280×800 与 375×667 下，页头横跨页面顶部且页面顶部无被遮挡区域，站点名称左边缘与现有内容列（`<main>` 内第一个内容元素如 `Frontend starter` 小字或 H1 的左边缘）左对齐，误差 ≤ 1px，并且位于现有内容之上（页头及其内容不覆盖 `<main>` 内容）。验证：DevTools Console 断言示例：`const h=document.querySelector('header,[role=banner]'); const m=document.querySelector('main'); h && m && (h.compareDocumentPosition(m) & Node.DOCUMENT_POSITION_FOLLOWING) && !['fixed','sticky'].includes(getComputedStyle(h).position)` 为真；`Math.abs(nameEl.getBoundingClientRect().left - firstContentEl.getBoundingClientRect().left) <= 1`；两个视口分别截图/量取确认。

- **AC-2 站点名称文案精确为 DevFlow，且不与现有 H1 冲突**：页头内站点名称元素的去除首尾空白后的文本精确等于 `DevFlow`（区分大小写，无多余字符、无副标题、无隐藏重复文本）；若实现为链接，元素为 `<a>` 且 `href="/"`（可访问名称为 `DevFlow`）；页面 `<h1>` 数量恰好为 1，文本仍为 `React + TypeScript + Tailwind + Vite` 且位于 `<main>` 内，站点名称不是 `<h1>`、也不包含在 `<h1>` 内（不新增其他 `<h1>`）。验证：DevTools Console 执行 `document.querySelector('header,[role=banner]')` 存在，取站点名称元素 `textContent.trim() === 'DevFlow'`；`document.querySelectorAll('h1').length === 1` 且 `document.querySelector('h1').textContent.trim() === 'React + TypeScript + Tailwind + Vite'`；若为链接则 `a.getAttribute('href') === '/'`；`node scripts/check-a11y-tree.mjs` 仍通过（日历可访问树未受影响）。

- **AC-3 文档标题为 DevFlow**：`index.html` 的 `<title>` 精确为 `DevFlow`（不再为 `dev-flow-kit-demo`）；浏览器打开首页后 `document.title === 'DevFlow'`；`npm run build` 后的 `dist/index.html` 中 `<title>` 同样为 `DevFlow`。验证：`grep -nF '<title>DevFlow</title>' index.html dist/index.html` 各命中 1 行；浏览器 Console 执行 `document.title === 'DevFlow'` 为 `true`。

- **AC-4 桌面 1280×800 与移动 375×667 下无横向滚动、不遮挡不挤压日历与现有内容**：在两个视口下分别验证：① 无横向滚动：`document.documentElement.scrollWidth <= window.innerWidth`（同时 `document.body.scrollWidth <= window.innerWidth`），且站点名称完整位于视口内（`rect.left >= 0`、`rect.right <= window.innerWidth`）；② 页头与 `<main>` 内容无重叠：页头 `rect.bottom <= <main>` 内容起点 `rect.top`，向下滚动到日历区块时页头不固定、不遮挡日历；③ 不挤压：`<main>` 计算宽度与改前基线一致（1280×800 下为 `max-w-3xl` 限定的 768px，375×667 下为 375px，误差 ≤ 1px），日历网格仍为 7 列、表头/日期格/导航按钮完整可见且可点击，不因页头出现被裁切或挤压；④ 现有内容全部可滚动到达并可见：`Frontend starter`、H1、说明段落、4 项技术栈、Count 按钮、日历区块（`选中日期`、星期表头、日期按钮、上一日/下一日/上一月/下一月/上一年/下一年）。验证：两视口下 DevTools Console 执行上述宽度/边界断言；手动滚动整页核对；`CalendarPanel` 控件与日期按钮可点击。

- **AC-5 样式沿用现有主题 token，站点名称文字对比度 ≥ 4.5:1**：站点名称的颜色、背景/边框（若有）使用 `src/index.css` 中现有 `@theme` token（如 `paper`、`paper/70`、`night-accent`、`night-line` 等）或 design 阶段在 `@theme` 中新增并记录的 token，不出现脱离主题的硬编码颜色；视觉细节（字号/字重/间距等）与 design 阶段定稿一致。站点名称文本颜色与其实际渲染背景（含 alpha 合成后）按 WCAG 2.1 计算的对比度 ≥ 4.5:1；若为链接，键盘聚焦可见且聚焦指示与非相邻背景对比度 ≥ 3:1（非文本对比度，沿用 #9 口径）。验证：DevTools 取站点名称元素计算后的 `color` 与实际背景色（含透明度合成），按 `docs/req/9/spec.md` 附录 A 的公式/脚本计算并记录比值（例如使用现有 token 时参考：`paper` on `night` 17.13:1、`night-accent` on `night` 5.52:1、`paper/70` on `night` 8.58:1）；实现回执列出实际色对与实测比值；如为链接，按 Tab 聚焦确认焦点指示清晰可见并量取其对比度 ≥ 3:1。

- **AC-6 保留现有内容与交互，改动范围受控**：现有文案与区块全部保留且未被改写/删除：`Frontend starter`、`React + TypeScript + Tailwind + Vite`、说明段落（`项目已初始化。编辑 src/App.tsx 后保存，即可看到热更新。`）、4 项技术栈及说明、`Count is {count}` 按钮、日历区块（`选中日期：…`、星期表头、日期按钮、导航按钮）；交互行为不变：点击 Count 按钮数字递增、点击日期选中、上一日/下一日/上一月/下一月/上一年/下一年导航、方向键移动焦点、Tab 仅一个日期停靠点；改动仅限页头展示与容纳页头所必需的布局/标题改动，未改 `src/lib/calendar.ts`、`src/components/CalendarPanel.tsx`、`src/components/CalendarGrid.tsx`、`src/components/CalendarControls.tsx`、`scripts/`、`.devflow/project.yaml`、`package.json`、`package-lock.json`。验证：`git diff --stat origin/main -- src/lib/calendar.ts src/components/CalendarPanel.tsx src/components/CalendarGrid.tsx src/components/CalendarControls.tsx scripts .devflow/project.yaml package.json package-lock.json` 为空；人工对照改前 `origin/main` 首页核对文案与 6 类交互；`node scripts/check-render.mjs`、`node scripts/check-a11y-tree.mjs` 通过。

- **AC-7 test / lint / build 全绿且无新增依赖**：在仓库根依次执行 `.devflow/project.yaml` 定义的三条真实命令（不编造命令）：① `test`：`node scripts/check-calendar.mts && node scripts/check-render.mjs && node scripts/check-a11y-tree.mjs && TZ=Pacific/Apia node scripts/check-calendar.mts && TZ=Pacific/Apia node scripts/check-render.mjs && TZ=Pacific/Apia node scripts/check-a11y-tree.mjs`；② `lint`：`npm run lint`；③ `build`：`npm run build`。三条命令退出码均为 0，无新增 lint 错误或 TypeScript 错误；`git diff --stat origin/main -- package.json package-lock.json` 为空（未新增依赖）。验证：逐条执行并记录退出码与输出结论；`npm run build` 成功产出 `dist/`。

- **AC-8（post-merge）合并部署后线上首页展示正常**：合并到 `main` 且 Pages 部署完成后，访问 `https://shunquanwang.github.io/dev-flow-kit-demo/`：浏览器标签页标题为 `DevFlow`；页面顶部左上角显示 `DevFlow` 站点名称，与内容列左对齐，不遮挡不挤压现有内容与日历；1280×800 与 375×667 下无横向滚动；现有 starter 内容、Count 按钮与日历交互正常；Console 无报错。该条只能在合并并部署后验证，**不计入合并前阻断**；若 Pages 尚未启用/未部署，标记为「无法验证」而非失败。

## 待协调者 / 需求方注意

以下不阻断 spec 定稿（5 个 intake 问题已全部确认），请在 design/plan 阶段确认或知悉：

1. **`a href="/"` 与线上子路径**：线上站点部署在 `https://shunquanwang.github.io/dev-flow-kit-demo/` 子路径（需求 #5），`a href="/"` 在线上会跳到域名根 `https://shunquanwang.github.io/` 而非本站首页。已确认口径允许纯文本或 `a href="/"`，因此 spec 不建议把它作为阻断项；推荐 design/plan 优先选择纯文本以规避该问题；若选 `a href="/"` 记录为已知行为，若想改用 `BASE_URL` 等站内路径则需先经协调者/需求方确认。
2. **视觉细节待 design 定稿**：字号、字重、字距、上下留白、是否加分隔线/底色、链接是否带下划线/聚焦样式等由 design 阶段决定并写入 design 文档；无论选择何种样式，必须满足 AC-5 的 ≥ 4.5:1（链接聚焦 ≥ 3:1）且不破坏 #9 已有对比度。
3. **页头高度与纵向滚动**：保持 `<main>` 的 `min-h-svh` 不变时，新增页头会让页面整体高度超过一个视口并出现纵向滚动（需求只约束无横向滚动、无遮挡/挤压，纵向滚动可接受）。若 design/plan 选择调整最小高度/外层 flex 来消除多余纵向滚动，属于「容纳页头所必需」的允许范围，但需保证内容列宽度与现有内容间距不变并在 plan/回执中说明。
4. **「左上角」的解释**：按已确认口径解释为「页面顶部、与现有 `max-w-3xl` 内容列左对齐」，而非贴浏览器视口左边缘；在 1280×800 宽屏下页头内容与正文列同宽居中，在 375×667 下贴内容列左边缘（两侧 `px-6` 留白）。
5. **现有回归脚本覆盖范围**：`test` 中的三个脚本均不渲染 `App`，不会自动断言页头；页头的位置/文案/布局/对比度验收按 AC-1~AC-5 在浏览器（1280×800、375×667）执行并记录。若实现阶段希望增加自动化断言，不得新增依赖或改变现有命令语义。
