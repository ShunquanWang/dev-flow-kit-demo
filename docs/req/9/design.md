# 需求 #9 首页背景优化（整页深色画布）— 设计

- Issue：https://github.com/ShunquanWang/dev-flow-kit-demo/issues/9
- Spec：`docs/req/9/spec.md`（commit `4bf1a13`，首行 `ui: true`，9 条 AC，主人已确认「全部同意」，本次不再改 spec）
- 基准：`origin/main` `1483264`，开发分支 `orca/req-9`
- 静态原型：`docs/req/9/prototype.html`（单文件、零依赖、浏览器直接打开）
- 设计阶段结论：**只换颜色**。布局、字体、字号、字重、行高、间距、DOM 结构、组件拆分、交互与日期逻辑全部不动；不做浅/深切换；无渐变/阴影/纹理/模糊。

## 1. 目标与不做的事

目标：打开首页即是一块连续的近黑画布（含日历区块），所有文字在夜底上清晰可读（正文 ≥ 4.5:1，边框/分隔线/聚焦环 ≥ 3:1）。

不做：主题切换、`prefers-color-scheme`、`localStorage`/`matchMedia`/`data-theme`、切换按钮；不改布局类；不新增依赖、脚本、组件、CSS 文件；不改 `src/lib`、`scripts/`、`index.html`、`package.json`。

## 2. Token 表

改动全部落在 `src/index.css` 的 `@theme` 块与 `body` 规则里。

| token | 值 | 处理 | 用途 | 引用位置 |
| --- | --- | --- | --- | --- |
| `--color-night` | `#0d0b09` | **新增** | 整页画布底色；同时作 `ring-offset` 底色 | `body { background }`、`ring-offset-night` |
| `--color-night-raised` | `#191612` | **新增** | 抬升面：技术栈卡片底（替代 `bg-white/40`） | `App` 卡片 `bg-night-raised` |
| `--color-night-line` | `#7a6f62` | **新增** | 边框、分隔线、日期格描边（替代 `rule`） | 卡片/导航按钮/普通日期格 `border-night-line`、日历区块 `border-t` |
| `--color-night-accent` | `#f97316` | **新增** | 强调色：顶部小字、今天、hover、聚焦环（替代 `accent`） | `text-night-accent`、`border-night-accent`、`ring-night-accent` |
| `--color-paper` | `#f4efe4` | **保留，值不变** | 主前景文字（`body color`）与反色块底色（主按钮、选中格） | `body { color }`、`text-paper`、`text-paper/70`、`bg-paper`、`border-paper` |
| `--color-ink` | `#161410` | 保留（不再被类引用） | 旧浅色主题正文色 | 无类引用；`@theme` 定义保留 |
| `--color-rule` | `#d8d0c2` | 保留（不再被类引用） | 旧浅色分隔线 | 无类引用；`@theme` 定义保留 |
| `--color-accent` | `#c2410c` | 保留（不再被类引用） | 旧强调色（在 `night` 上仅 3.79:1，不达标，故弃用） | 无类引用；`@theme` 定义保留 |

关于保留旧 token：`ink`/`rule`/`accent` 三个定义留着不影响任何渲染（Tailwind 只是多生成未使用的工具类），diff 最小、回滚最容易，**建议保留**。若主人希望清理死配置，可一并删除，但删除时必须保证 `grep -rnE 'text-ink|bg-ink|border-ink|border-rule|text-accent|bg-accent|border-accent' src/` 无输出（即 AC-2 已覆盖）。

`html, body, #root` 的 `min-height` 规则不动；另把 `html` 的 `background` 也设为 `var(--color-night)`（见 §6 overscroll）。

## 3. 组件颜色与状态映射

下表的「新类」就是实现阶段要落的 Tailwind 类，逐条可核对；旧类来自当前 `src/` 实测。

### 3.1 `body`（`src/index.css`）

| 属性 | 旧 | 新 |
| --- | --- | --- |
| `background` | `var(--color-paper)` | `var(--color-night)` |
| `color` | `var(--color-ink)` | `var(--color-paper)` |

### 3.2 `html` 滚动回弹区（`src/index.css`）

在**既有的** `html, body, #root { min-height: 100% }` 规则里追加一行 `background: var(--color-night);`（不新增选择器、不动 `min-height`）。用途：macOS/iOS 回弹、超宽屏横向溢出时不露白底。不影响布局，也不引入新的布局词，AC-5 的 word-diff 检查不受影响。

### 3.3 首页顶部小字（`App.tsx`，`Frontend starter`）

| 状态 | 旧 | 新 | 前景 | 背景 |
| --- | --- | --- | --- | --- |
| 默认 | `text-accent` | `text-night-accent` | `#f97316` | `#0d0b09` |

### 3.4 H1（`App.tsx`）

无颜色类，继承 `body color`。改后自动变为 `paper` on `night`。**不要给 H1 加任何颜色类**（加了就会多出 diff）。

### 3.5 正文段落（含段落内 `code`）

| 状态 | 旧 | 新 | 前景 | 背景 |
| --- | --- | --- | --- | --- |
| 默认 | `text-ink/70` | `text-paper/70` | `#afaba2`（合成） | `#0d0b09` |

段落内的 `<code className="font-mono text-sm">` 不含颜色类，继承 `paper/70`，字号/字重不变。

### 3.6 技术栈卡片（`App.tsx` `<li>`）

| 部位 | 旧 | 新 |
| --- | --- | --- |
| 底/框 | `border-rule bg-white/40` | `border-night-line bg-night-raised` |
| 名称（`font-medium`） | 继承 `ink` | 继承 `paper`（`body color`） |
| 右侧说明（`text-xs`） | `text-ink/55`（旧值 3.90:1，本身不达标） | `text-paper/70` |

卡片无 hover/active 态（现状即无），不新增。

### 3.7 主按钮 `Count is N`（`App.tsx`）

| 状态 | 旧 | 新 | 前景 / 背景 |
| --- | --- | --- | --- |
| 默认 | `border-ink bg-ink text-paper` | `border-paper bg-paper text-night` | `#0d0b09` / `#f4efe4` |
| hover | `hover:bg-accent hover:border-accent` | `hover:bg-night-accent hover:border-night-accent hover:text-night` | `#0d0b09` / `#f97316` |
| focus-visible | 无自定义（UA 默认聚焦环） | **保持不变**，风险见 §8 R1 | — |
| `transition` | 保留 | 保留（未改动，`transition` 也在白色列表外，属原状） |

`w-fit`、`px-4 py-2`、`font-mono text-sm`、`mt-10` 全部不动。注意 hover 时必须显式 `hover:text-night`：默认态文字已经是 `text-night`，与 `text-paper` 的老类不同，漏写会在深色底上出现「night 字 on accent 底」，仍是 7.01:1 可用，但语义上应写全，便于 review 对照。

### 3.8 日历区块分隔线（`CalendarPanel.tsx`）

| 旧 | 新 |
| --- | --- |
| `border-t border-rule` | `border-t border-night-line` |

`mt-12 pt-10` 不动。这是整页「日历区块」与上方内容的分界，也是 AC-4 里「分隔线 ≥ 3:1」的被测对象（`#7a6f62` on `#0d0b09` = 4.00:1）。

### 3.9 实时时钟与「选中日期」行（`CalendarPanel.tsx`）

| 部位 | 旧 | 新 | 前景 / 背景 |
| --- | --- | --- | --- |
| 时钟 `formatDateTime` | 继承 `ink` | 继承 `paper` | `17.13:1` |
| `选中日期：…`（`text-xs`） | `text-ink/55` | `text-paper/70` | `8.58:1` |

### 3.10 月份标题（`CalendarPanel.tsx`，`2026 年 2 月`）

无颜色类，继承 `body color` → `paper` on `night`，不改类。

### 3.11 六个导航按钮（`CalendarControls.tsx`，`BUTTON_CLASS`）

| 状态 | 旧 | 新 | 前景/边框 / 背景 |
| --- | --- | --- | --- |
| 默认 | `border border-rule`（文字继承 `ink`） | `border border-night-line`（文字继承 `paper`） | 边框 `#7a6f62`、文字 `#f4efe4` / `#0d0b09` |
| hover | `hover:border-accent hover:text-accent` | `hover:border-night-accent hover:text-night-accent` | `#f97316` / `#0d0b09`（7.01:1） |
| focus-visible | 无自定义（UA 默认） | **保持不变**，风险见 §8 R1 | — |

`px-3 py-1.5 font-mono text-xs transition` 不动。

### 3.12 星期表头（`CalendarGrid.tsx`，7 个 `columnheader`）

| 旧 | 新 | 前景 / 背景 |
| --- | --- | --- |
| `text-ink/55` | `text-paper/70` | `#afaba2` / `#0d0b09` = 8.58:1 |

`h-8 font-mono text-xs` 不动。

### 3.13 日期格（`CalendarGrid.tsx`，`BASE_CELL_CLASS` + `getCellClass`）

`BASE_CELL_CLASS` 里只改焦点环颜色，其余（`flex h-10 w-full items-center justify-center border font-mono text-sm transition`、`focus-visible:ring-2`、`focus-visible:ring-offset-1`、`focus-visible:outline-none`）不动：

| 旧 | 新 |
| --- | --- |
| `focus-visible:ring-accent` | `focus-visible:ring-night-accent` |
| `focus-visible:ring-offset-paper` | `focus-visible:ring-offset-night` |

四种格状态：

| 状态 | 判定 | 旧 | 新 | 文字 / 边框 / 底 | 文字对比度 |
| --- | --- | --- | --- | --- | --- |
| 普通格 | 默认 | `border-rule text-ink` | `border-night-line text-paper` | `#f4efe4` / `#7a6f62` / 透明（`night`） | 17.13:1 |
| 普通格 hover | `:hover` | `hover:border-accent hover:text-accent` | `hover:border-night-accent hover:text-night-accent` | `#f97316` / `#f97316` / `night` | 7.01:1 |
| 今天 | `aria-current="date"` | `border-accent text-accent` | `border-night-accent text-night-accent` | `#f97316` / `#f97316` / `night` | 7.01:1 |
| 选中格 | `aria-selected="true"` | `border-ink bg-ink text-paper` | `border-paper bg-paper text-night` | `#0d0b09` / `#f4efe4` / `#f4efe4` | 17.13:1 |
| 选中且今天 | 两者同时 | 选中类 + `ring-2 ring-accent ring-offset-2 ring-offset-paper` | 选中类 + `ring-2 ring-night-accent ring-offset-2 ring-offset-night` | 同选中格，外圈 `#f97316` 环，环与格之间 2px `night` 空隙 | 17.13:1；环 7.01:1 |
| 焦点环（任意格） | `:focus-visible` | `ring-2 ring-accent ring-offset-1 ring-offset-paper` | `ring-2 ring-night-accent ring-offset-1 ring-offset-night` | 外圈 `#f97316` 环 + 1px `night` 空隙 | 环 7.01:1 |

要点：

- **今天与普通格只差颜色**（边框/文字从 `night-line`+`paper` 换成 `night-accent`），这是现状就有的表现，不新增视觉手段；区分度靠亮度差（4.00:1 → 7.01:1 的边框，17.13:1 → 7.01:1 的文字）与色相差（中性棕灰 vs 橙），不是单靠色相。
- **今天格现状没有 hover 样式**，深色化后同样不加 hover 类（加了就是新增交互视觉，超出「只换颜色」）。选中格同理。
- 选中且今天格的 `ring-offset-night`：`ring-offset` 颜色必须跟着画布走，否则会在反色块外出现一圈米白，等于把浅色底漏进深色页。
- 空白日 `p-0.5` 包裹层不含颜色类，不动。

### 3.14 无颜色类的结构（确认不需要改）

`src/main.tsx`、`src/hooks/useCurrentTime.ts`、`src/lib/calendar.ts`、`scripts/*`、`index.html`、`vite.config.ts` 均不含颜色；DOM 层级、`role`/`aria-*`/`tabIndex`/键盘处理保持原样（`check-render.mjs`、`check-a11y-tree.mjs`、`check-calendar.mts` 就是靠这一点才能继续通过）。

## 4. 对比度实测表（WCAG 2.1）

方法：sRGB 通道线性化后按 0.2126/0.7152/0.0722 加权求相对亮度 `L`，比值 `(L1+0.05)/(L2+0.05)`；带 alpha 的前景先按 `round(fg*α + bg*(1-α))` 合成到实际背景上再算；不先取整再比较。阈值：文字 ≥ 4.5:1，非文本（边框/分隔线/聚焦环）≥ 3:1。

| # | 前景 | 背景 | 合成前景 | 比值 | 阈值 | 结论 | 用在哪 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | `paper #f4efe4` | `night #0d0b09` | `#f4efe4` | **17.13:1** | 4.5 | ✅ | 正文、H1、时钟、月份标题、普通日期格数字、导航按钮文字 |
| 2 | `paper/70` | `night #0d0b09` | `#afaba2` | **8.58:1** | 4.5 | ✅ | 正文段落、选中日期行、星期表头 |
| 3 | `paper/70` | `night-raised #191612` | `#b2aea5` | **8.15:1** | 4.5 | ✅ | 技术栈卡片右侧说明 |
| 4 | `night-accent #f97316` | `night #0d0b09` | `#f97316` | **7.01:1** | 4.5 | ✅ | 顶部小字、今天格文字、普通格 hover 文字 |
| 5 | `night-accent #f97316` | `night-raised #191612` | `#f97316` | **6.43:1** | 4.5 | ✅ | 强调色若出现在卡片上的最差情形 |
| 6 | `night #0d0b09` | `paper #f4efe4` | `#0d0b09` | **17.13:1** | 4.5 | ✅ | 选中日期格文字、主按钮默认文字 |
| 7 | `night #0d0b09` | `night-accent #f97316` | `#0d0b09` | **7.01:1** | 4.5 | ✅ | 主按钮 hover 文字 |
| 8 | `night-line #7a6f62` | `night #0d0b09` | `#7a6f62` | **4.00:1** | 3 | ✅ | 卡片边框、导航按钮边框、普通日期格边框、日历区块分隔线 |
| 9 | `night-line #7a6f62` | `night-raised #191612` | `#7a6f62` | **3.67:1** | 3 | ✅ | 卡片边框贴着卡片底时的最差情形 |
| 10 | `night-accent #f97316` | `night #0d0b09` | `#f97316` | **7.01:1** | 3 | ✅ | 日期格聚焦环、今天格边框、普通格 hover 边框 |
| 11 | `paper #f4efe4` | `night #0d0b09` | `#f4efe4` | **17.13:1** | 3 | ✅ | 选中格/反色块与画布的分界 |

参照（改前，仅作对照，不参与验收）：

| 组合 | 比值 | 说明 |
| --- | --- | --- |
| 旧正文 `ink` on `paper` | 16.04:1 | 旧浅色主题正文 |
| 旧说明 `ink/55` on `paper` | **3.90:1** | 本身已低于 AA，本次一并修到 8.15:1 |
| 旧强调 `accent #c2410c` on `night` | **3.79:1** | 这就是必须换 `night-accent` 的原因 |
| `raised` on `night`（面差） | 1.09:1 | 只作抬升提示，不承担识别职责；卡片边界由 `night-line` 边框提供（4.00:1） |

最差文字对：**6.43:1**（`night-accent` on `night-raised`）→ 距 4.5 有 43% 余量。最差非文本对：**3.67:1**（`night-line` on `night-raised`）→ 距 3.0 有 22% 余量。这两处都不在「4.5±0.05」临界带，`color-mix` 与 sRGB 直混的千分位差异不会翻转结论。

自检命令：spec 附录 A（零依赖，读 `src/index.css` 的 token，退出码 0 = 全过）。设计阶段已把本设计的 `@theme` 改动落到 `src/index.css` 的**临时副本**上跑过一遍，输出与上表 #1–#10 逐项一致，末行 `all contrast checks passed`、退出码 0；实装阶段在仓库根原样再跑一次即可。上表 #11（选中块与画布的 3:1 分界）不在该脚本的 10 组里，是设计阶段额外补算的。

## 5. 无障碍说明

- **WCAG 1.4.3 文字对比度**：页面上所有文字（含 12px 次级说明）≥ 4.5:1；最小 6.43:1。旧版 `text-ink/55`（3.90:1）的不达标在本次一并修掉，字号、字重、位置不变。
- **WCAG 1.4.11 非文本对比度**：卡片/按钮/日期格边框 4.00:1（卡片上 3.67:1）、日历分隔线 4.00:1、聚焦环 7.01:1、选中块与画布分界 17.13:1，全部 ≥ 3:1。
- **WCAG 1.4.1 不只靠颜色**：今天格与普通格除色相外还有亮度差（文字 17.13 → 7.01，边框 4.00 → 7.01）与形状外框的实心/描边差；选中格是整块反色填充 + `aria-selected="true"`；今天另有 `aria-current="date"`。色觉障碍（红色盲/绿色盲）下，橙与米白在 HSL 亮度上差异明显，仍可分辨。
- **WCAG 2.4.7 焦点可见**：日期格的聚焦环从 `ring-accent/#c2410c`（在 night 上 3.79:1，不可靠）换成 `ring-night-accent`（7.01:1），且 `ring-offset-night` 保证环与格子之间永远有一条画布色空隙，避免环贴在反色块上被"吃掉"。环宽 2px + 1px offset 未变（只换色），不改变 Tab 顺序：整张网格仍只有 1 个 `tabIndex=0` 停靠点。
- **无切换、无系统偏好依赖**：`body` 直接引用 `--color-night`，不接 `prefers-color-scheme`、不加 `data-theme`、不写 `localStorage`/`matchMedia`/`classList`，页面上也不出现切换按钮/`role="switch"`。系统外观切到浅色后刷新仍是深色。
- **AT 结构零变化**：`role="grid"`/`row`/`gridcell`/`columnheader`、`aria-colindex`/`aria-colcount`/`aria-label`/`aria-current`/`aria-selected`、7 列固定、空白日仍是真实 `gridcell` —— 全部不动，`scripts/check-a11y-tree.mjs` 与 `check-render.mjs` 的断言因此继续成立。
- **不给文字加阴影/描边**：深色底上常见的「text-shadow 提升可读性」属于新增视觉效果，本次不做，对比度已由 token 本身保证（≥ 6.43:1）。
- **UA 控件**：滚动条/表单控件外观仍跟随系统外观（浅色系统 → 浅色滚动条）。这是唯一可能出现的浅色像素，见 §8 R2。

## 6. 状态与边界

- **空 / 加载 / 错误**：本需求不新增数据依赖，页面仍只有本地时钟与本地日期，无空态、加载态、错误态需要重新设计；这三态的视觉与本需求无关，保持不变。
- **窄屏**：颜色方案与视口宽度无关，不新增任何媒体查询；`sm:` 断点只控制 `sm:grid-cols-2`、`sm:text-5xl` 的布局/字号，均不动。深色化后窄屏同样成立（`max-w-md` 日历网格、`flex-wrap` 按钮组换行行为不变）。
- **overscroll / 回弹**：`html` 也设为 `--color-night`，避免 macOS/iOS 回弹与超宽内容溢出时露出浅色（spec 假设 6，不单列 AC）。
- **文本选中 `::selection`**：不主动改，保持浏览器默认（深色系统下默认选中色可读；不属于本次口径）。
- **打印样式**：无，本次不新增。
- **交互状态完整性**：hover / active / focus-visible / aria-current 的**触发条件与元素范围**不变，只把这些状态的**颜色**从浅色组换到深色组。

## 7. 复用与新增

- **复用**：`@theme` token 机制、现有 Tailwind 工具类命名（`text-night-accent` 等由新增 token 自动生成，无需手写 CSS）、现有组件结构与全部交互代码。
- **新增**：仅 4 个 token（`night`、`night-raised`、`night-line`、`night-accent`）+ `html` 一条 `background` 声明。**不新增组件、不新增 CSS 文件、不新增类名体系、不新增依赖、不改构建配置**。
- 为什么不需要新组件：本需求是纯配色替换，所有被换色的元素都已存在；新增组件必然带来 DOM 结构变化，与 AC-5 冲突。

## 8. 风险与可选建议（不改变已确认的 token 值）

**R1（建议主人过稿时决定）导航按钮与主按钮的 UA 默认聚焦环在夜底上可能不足 3:1。**
现状这两类按钮没有自定义 `focus-visible` 样式，聚焦环由浏览器绘制。按 Chrome 亮色模式的 `-webkit-focus-ring-color` 系色值实测：`#005fcc` on `#0d0b09` = **3.28:1**、`#0b57d0` = **3.08:1**、`#1a73e8` = **4.36:1**，属于 3:1 上下浮动。AC-4 只把「日期格聚焦环」列为阻断项，故这不算阻断，但键盘用户可能看不清当前焦点在哪个导航按钮上。两个可选修法（都属颜色/状态层，不改布局）：

- **(a) 推荐**：给 6 个导航按钮与主按钮补 `focus-visible:ring-2 focus-visible:ring-night-accent focus-visible:ring-offset-1 focus-visible:ring-offset-night focus-visible:outline-none`，与日期格完全一致，环对比度 7.01:1。代价：`CalendarControls.tsx` / `App.tsx` 各多几个类，属"新增焦点态颜色"而非纯替换。
- **(b)** 在 `:root` 加 `color-scheme: dark`，让 UA 聚焦环切到浅色变体，同时滚动条/表单控件也转深色（见 R2）。代价：影响所有 UA 控件外观，且它是"声明页面为深色"，与 AC-6 不冲突但超出"只换颜色"的直觉。

若主人要求严格「只换颜色、不加新状态」，则保持现状并接受 R1 为已知限制。

**R2（非阻断）滚动条与 UA 控件**：系统为浅色外观时，深色页面上仍会出现浅色滚动条。归 R1(b) 可一并解决；不解决也不影响 AC。

**R3（可选等价色，需主人点头才改）`night-line` 余量偏小**：`#7a6f62` 在 `night` 上 4.00:1、在 `night-raised` 上 3.67:1，达标但离 3:1 只有 22–33% 余量。若嫌分隔线在夜底上偏淡，等价候选（同为暖中性灰，只提亮不换色相）：

| 候选 | on `night` | on `night-raised` |
| --- | --- | --- |
| `#7a6f62`（已确认，保留） | 4.00:1 | 3.67:1 |
| `#857a6c` | 4.68:1 | 4.29:1 |
| `#8f8478` | 5.37:1 | 4.93:1 |

**R4（可选等价色）强调色**：`#f97316` 在 `night` 上 7.01:1。若主人觉得它比原 `#c2410c` 亮太多、想要更"烧"的红橙，`#ea580c` 是唯一仍 ≥ 4.5:1 的更暗选项（on `night` 5.52:1、on `night-raised` 5.06:1、`night` 字 on `#ea580c` 5.52:1）；再暗一档退到 `#c2410c` 就只有 3.79:1，会破 AC-3，不可用。**默认按已确认的 `#f97316`，不自行改。**

**R5（已核实，非风险）**主按钮 hover 让文字底色从 `paper`（17.13:1）切到 `night-accent`（7.01:1），两种状态都 ≥ 4.5:1，hover 不会出现"文字突然糊掉"。

## 9. 静态原型

`docs/req/9/prototype.html` —— 单文件、零外部请求（不引 Google Fonts，字体按 `IBM Plex Sans → PingFang SC → Noto Sans SC → sans-serif` 逐级回退）、内联 CSS + 内联 JS，双击即可在浏览器打开，不需要 `npm run dev`。

- **上半部分**：按实现后的类名逐项复刻首页（顶部小字 / H1 / 正文 / 4 张技术栈卡片 / 主按钮 / 日历区块），尺寸、间距、字号与当前 `src/` 完全一致，只换颜色，用来判断"深色后还是不是同一张页面"。字体走系统回退，字宽与行盒会与加载了 IBM Plex 的线上页面有细微差异，**颜色判断不受影响**。
- **可交互**：日期格可点选；6 个导航按钮（上/下一年、月、日）可用；方向键、Home/End 移焦；全网格只有 1 个 Tab 停靠点。行为逻辑与 `src/lib/calendar.ts` 对齐（周一为每周首日、边月留空格）。
- **状态对照条**（原型附加，实装中不存在）：底部并排静态展示「普通 / hover / 今天 / 选中 / 选中+今天 / focus-visible」六种状态与对应 token、对比度，不用鼠标、不用 Tab 就能验证配色。
- **已自检**：Chrome 无头渲染 500 / 768 / 1280 三个宽度，`scrollWidth == clientWidth`（无横向溢出）；点选日期后焦点留在被选格，方向键 / Home / End / 六个导航按钮的选中日期推进正确（含 12-31 → 1-31 的月末截断、1-31 → 2-01 的跨月进位），`tabindex="0"` 的日期格恒为 1 个。
- 原型只用于过稿看色，**不要把它的 HTML/CSS 拷进 `src/`**；实装以 §3 的类名映射为准。

## 10. 与验收标准的对照（设计层证据）

| AC | 设计层如何保证 |
| --- | --- |
| AC-1 画布底色 | §2：`--color-night: #0d0b09` 唯一一条，`body`/`html` 背景均引用它 |
| AC-2 token 组与组件换色 | §3 逐组件给出「旧类 → 新类」，覆盖 App 卡片与主按钮、Panel 分隔线与选中日期行、Grid 表头/四种格/焦点环、Controls 六个按钮 |
| AC-3 文字 ≥ 4.5:1 | §4 #1–#7 全部达标，最小 6.43:1 |
| AC-4 非文本 ≥ 3:1 | §4 #8–#11 全部达标，最小 3.67:1；聚焦环 7.01:1；R1 说明未覆盖的 UA 聚焦环 |
| AC-5 只换颜色 | §1/§7：改动只有 token 与颜色类，无布局/字体/结构/交互项；§3.14 列出确认不需要改的文件 |
| AC-6 永久深色 | §5：不接 `prefers-color-scheme`、无 `data-theme`/`localStorage`/`matchMedia`/`classList`、无切换按钮 |
| AC-7 build/lint/test | 设计不引依赖、不改构建配置；实装无需新增脚本 |
| AC-8 改前改后截图 | 与设计无关，由实装阶段按 spec 假设 5 出图（不入库） |
| AC-9 线上验证 | 合并后验证项，设计不涉及 |
