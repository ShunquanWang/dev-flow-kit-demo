# 需求 #9 首页背景优化（整页深色画布）— 设计

- Issue：https://github.com/ShunquanWang/dev-flow-kit-demo/issues/9
- Spec：`docs/req/9/spec.md`（commit `4bf1a13`，首行 `ui: true`，9 条 AC，主人已确认「全部同意」，spec 不再改）
- 基准：`origin/main` `1483264`，开发分支 `orca/req-9`
- 静态原型：`docs/req/9/prototype.html`（单文件、零依赖、浏览器直接打开）
- 设计阶段结论：**只换颜色**。布局、字体、字号、字重、行高、间距、DOM 结构、组件拆分、交互与日期逻辑全部不动；不做浅/深切换；无渐变/阴影/纹理/模糊。
- 本版说明：过稿后主人已对 design 初版的 3 条建议（R1 聚焦环、R3 边框、R4 强调色）**全部按建议拍板**，本文件已是定稿值；对比度全部按新值重算。

> **与 spec 初始值的差异**：spec 假设 1 的表格里 `--color-night-line: #7a6f62`、`--color-night-accent: #f97316`、`#c2410c` 等是 spec 阶段给出的**初始建议值**；过稿时主人已同意把强调色加深、边框提亮，并给按钮补聚焦环。因此**最终以本 design 为准**：`--color-night-line: #857a6c`、`--color-night-accent: #ea580c`，实装、review、verify 都以本文件的映射与数值为验收依据（spec 的 AC-1 只钉死 `--color-night: #0d0b09` 与 `body` 引用，不受影响）。

## 1. 目标与不做的事

目标：打开首页即是一块连续的近黑画布（含日历区块），所有文字在夜底上清晰可读（正文 ≥ 4.5:1，边框/分隔线/聚焦环 ≥ 3:1）。

不做：主题切换、`prefers-color-scheme`、`localStorage`/`matchMedia`/`data-theme`、切换按钮；不改布局类；不新增依赖、脚本、组件、CSS 文件；不改 `src/lib`、`scripts/`、`index.html`、`package.json`。

## 2. Token 表

改动全部落在 `src/index.css` 的 `@theme` 块与 `body` 规则里。

| token | 值 | 处理 | 用途 | 引用位置 |
| --- | --- | --- | --- | --- |
| `--color-night` | `#0d0b09` | **新增** | 整页画布底色；同时作 `ring-offset` 底色 | `body { background }`、`ring-offset-night` |
| `--color-night-raised` | `#191612` | **新增** | 抬升面：技术栈卡片底（替代 `bg-white/40`） | `App` 卡片 `bg-night-raised` |
| `--color-night-line` | `#857a6c` | **新增**（过稿提亮，原建议 `#7a6f62`） | 边框、分隔线、日期格描边（替代 `rule`） | 卡片/导航按钮/普通日期格 `border-night-line`、日历区块 `border-t` |
| `--color-night-accent` | `#ea580c` | **新增**（过稿加深，原建议 `#f97316`） | 强调色：顶部小字、今天、hover、聚焦环（替代 `accent`） | `text-night-accent`、`border-night-accent`、`ring-night-accent` |
| `--color-paper` | `#f4efe4` | **保留，值不变** | 主前景文字（`body color`）与反色块底色（主按钮、选中格） | `body { color }`、`text-paper`、`text-paper/70`、`bg-paper`、`border-paper` |
| `--color-ink` | `#161410` | 保留（不再被类引用） | 旧浅色主题正文色 | 无类引用；`@theme` 定义保留 |
| `--color-rule` | `#d8d0c2` | 保留（不再被类引用） | 旧浅色分隔线 | 无类引用；`@theme` 定义保留 |
| `--color-accent` | `#c2410c` | 保留（不再被类引用） | 旧强调色（在 `night` 上仅 3.79:1，不达标，故弃用） | 无类引用；`@theme` 定义保留 |

为什么这两个值这么定（过稿决定，理由保留备查）：

- `--color-night-accent: #ea580c`：`#f97316` 在夜底上偏亮偏"荧光"，与原设计稿 `#c2410c` 的"烧橙"观感差得远；`#ea580c` 是**仍能达到 4.5:1 的最暗一档**（在 `night` 上 5.52:1、`night-raised` 上 5.06:1），再暗到 `#c2410c` 就只剩 3.79:1，会破 AC-3。
- `--color-night-line: #857a6c`：`#7a6f62` 虽达标但离 3:1 只有 22–33% 余量，深色屏 + 低亮度环境下偏弱；`#857a6c` 同色相提亮一档后到 4.68:1 / 4.29:1，仍明显弱于文字（17.13:1），不会抢正文。

关于保留旧 token：`ink`/`rule`/`accent` 三个定义留着不影响任何渲染（Tailwind 只是多生成未使用的工具类），diff 最小、回滚最容易，**建议保留**。若主人希望清理死配置，可一并删除，但删除时必须保证 `grep -rnE 'text-ink|bg-ink|border-ink|border-rule|text-accent|bg-accent|border-accent' src/` 无输出（即 AC-2 已覆盖）。

`html, body, #root` 的 `min-height` 规则不动；另在**既有**的 `html, body, #root` 规则里追加一行 `background: var(--color-night);`（不新增选择器、不动 `min-height`，见 §3.2）。

## 3. 组件颜色与状态映射

下表的「新类」就是实现阶段要落的 Tailwind 类，逐条可核对；旧类来自当前 `src/` 实测。

### 3.1 `body`（`src/index.css`）

| 属性 | 旧 | 新 |
| --- | --- | --- |
| `background` | `var(--color-paper)` | `var(--color-night)` |
| `color` | `var(--color-ink)` | `var(--color-paper)` |

### 3.2 `html` 滚动回弹区（`src/index.css`）

在既有的 `html, body, #root { min-height: 100% }` 规则里追加 `background: var(--color-night);`。用途：macOS/iOS 回弹、超宽屏横向溢出时不露白底。不影响布局，也不引入新的布局词，AC-5 的 word-diff 检查不受影响。

### 3.3 首页顶部小字（`App.tsx`，`Frontend starter`）

| 状态 | 旧 | 新 | 前景 | 背景 |
| --- | --- | --- | --- | --- |
| 默认 | `text-accent` | `text-night-accent` | `#ea580c` | `#0d0b09`（5.52:1） |

### 3.4 H1（`App.tsx`）

无颜色类，继承 `body color`。改后自动变为 `paper` on `night`。**不要给 H1 加任何颜色类**（加了就会多出 diff）。

### 3.5 正文段落（含段落内 `code`）

| 状态 | 旧 | 新 | 前景 | 背景 |
| --- | --- | --- | --- | --- |
| 默认 | `text-ink/70` | `text-paper/70` | `#afaba2`（合成） | `#0d0b09`（8.58:1） |

段落内的 `<code className="font-mono text-sm">` 不含颜色类，继承 `paper/70`，字号/字重不变。

### 3.6 技术栈卡片（`App.tsx` `<li>`）

| 部位 | 旧 | 新 |
| --- | --- | --- |
| 底/框 | `border-rule bg-white/40` | `border-night-line bg-night-raised` |
| 名称（`font-medium`） | 继承 `ink` | 继承 `paper`（`body color`） |
| 右侧说明（`text-xs`） | `text-ink/55`（旧值 3.90:1，本身不达标） | `text-paper/70`（卡片上 8.15:1） |

卡片无 hover/active 态（现状即无），不新增。卡片边框：`#857a6c` on `#191612` = 4.29:1（≥3）。

### 3.7 主按钮 `Count is N`（`App.tsx`）

| 状态 | 旧 | 新 | 前景 / 背景 |
| --- | --- | --- | --- |
| 默认 | `border-ink bg-ink text-paper` | `border-paper bg-paper text-night` | `#0d0b09` / `#f4efe4`（17.13:1） |
| hover | `hover:bg-accent hover:border-accent` | `hover:bg-night-accent hover:border-night-accent hover:text-night` | `#0d0b09` / `#ea580c`（5.52:1） |
| focus-visible | 无自定义（依赖 UA 默认聚焦环） | **新增聚焦环**（过稿决定 R1）：`focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-night-accent focus-visible:ring-offset-1 focus-visible:ring-offset-night` | 环 `#ea580c` on `#0d0b09` = 5.52:1 |
| `transition` | 保留 | 保留（未改动） | — |

最终类串（主按钮，可直接照抄）：

```
mt-10 w-fit border border-paper bg-paper px-4 py-2 font-mono text-sm text-night transition hover:bg-night-accent hover:border-night-accent hover:text-night focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-night-accent focus-visible:ring-offset-1 focus-visible:ring-offset-night
```

`w-fit`、`px-4 py-2`、`font-mono text-sm`、`mt-10` 全部不动。注意 hover 时必须显式 `hover:text-night`：默认态文字已经是 `text-night`，但写上才能与旧类一一对应、便于 review 对照。

### 3.8 日历区块分隔线（`CalendarPanel.tsx`）

| 旧 | 新 |
| --- | --- |
| `border-t border-rule` | `border-t border-night-line` |

`mt-12 pt-10` 不动。这是整页「日历区块」与上方内容的分界，也是 AC-4 里「分隔线 ≥ 3:1」的被测对象（`#857a6c` on `#0d0b09` = 4.68:1）。

### 3.9 实时时钟与「选中日期」行（`CalendarPanel.tsx`）

| 部位 | 旧 | 新 | 前景 / 背景 |
| --- | --- | --- | --- |
| 时钟 `formatDateTime` | 继承 `ink` | 继承 `paper` | 17.13:1 |
| `选中日期：…`（`text-xs`） | `text-ink/55` | `text-paper/70` | 8.58:1 |

### 3.10 月份标题（`CalendarPanel.tsx`，`2026 年 2 月`）

无颜色类，继承 `body color` → `paper` on `night`，不改类。

### 3.11 六个导航按钮（`CalendarControls.tsx`，`BUTTON_CLASS`）

| 状态 | 旧 | 新 | 前景/边框 / 背景 |
| --- | --- | --- | --- |
| 默认 | `border border-rule`（文字继承 `ink`） | `border border-night-line`（文字继承 `paper`） | 边框 `#857a6c`（4.68:1）、文字 `#f4efe4`（17.13:1） / `#0d0b09` |
| hover | `hover:border-accent hover:text-accent` | `hover:border-night-accent hover:text-night-accent` | `#ea580c` / `#0d0b09`（5.52:1） |
| focus-visible | 无自定义（依赖 UA 默认） | **新增聚焦环**（过稿决定 R1）：`focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-night-accent focus-visible:ring-offset-1 focus-visible:ring-offset-night` | 环 `#ea580c` on `#0d0b09` = 5.52:1 |

最终类串（`CalendarControls.tsx` 的 `BUTTON_CLASS`，可直接照抄）：

```
border border-night-line px-3 py-1.5 font-mono text-xs transition hover:border-night-accent hover:text-night-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-night-accent focus-visible:ring-offset-1 focus-visible:ring-offset-night
```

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
| 普通格 | 默认 | `border-rule text-ink` | `border-night-line text-paper` | `#f4efe4` / `#857a6c` / 透明（`night`） | 17.13:1（边框 4.68:1） |
| 普通格 hover | `:hover` | `hover:border-accent hover:text-accent` | `hover:border-night-accent hover:text-night-accent` | `#ea580c` / `#ea580c` / `night` | 5.52:1 |
| 今天 | `aria-current="date"` | `border-accent text-accent` | `border-night-accent text-night-accent` | `#ea580c` / `#ea580c` / `night` | 5.52:1 |
| 选中格 | `aria-selected="true"` | `border-ink bg-ink text-paper` | `border-paper bg-paper text-night` | `#0d0b09` / `#f4efe4` / `#f4efe4` | 17.13:1 |
| 选中且今天 | 两者同时 | 选中类 + `ring-2 ring-accent ring-offset-2 ring-offset-paper` | 选中类 + `ring-2 ring-night-accent ring-offset-2 ring-offset-night` | 同选中格，外圈 `#ea580c` 环，环与格之间 2px `night` 空隙 | 17.13:1；环 5.52:1 |
| 焦点环（任意格） | `:focus-visible` | `ring-2 ring-accent ring-offset-1 ring-offset-paper` | `ring-2 ring-night-accent ring-offset-1 ring-offset-night` | 外圈 `#ea580c` 环 + 1px `night` 空隙 | 环 5.52:1（≥3） |

要点：

- **今天与普通格只差颜色**（边框/文字从 `night-line`+`paper` 换成 `night-accent`），这是现状就有的表现，不新增视觉手段。注意提亮 `night-line`、加深 `night-accent` 之后，两者边框亮度已经很接近（`#ea580c` 与 `#857a6c` 之间仅 1.18:1），所以「今天」的辨识**主要落在数字颜色上**（`paper` 17.13:1 → `night-accent` 5.52:1，亮度差约 3.1 倍，色相从米白变橙），外框颜色只作辅助；AT 侧仍由 `aria-current="date"` 标识。这是"只换颜色"口径下能给出的最强组合。
- **今天格现状没有 hover 样式**，深色化后同样不加 hover 类（加了就是新增交互视觉，超出「只换颜色」）。选中格同理。
- 选中且今天格的 `ring-offset-night`：`ring-offset` 颜色必须跟着画布走，否则会在反色块外出现一圈米白，等于把浅色底漏进深色页。
- 空白日 `p-0.5` 包裹层不含颜色类，不动。

### 3.14 新增的两个按钮聚焦环（过稿决定 R1）

给 `App.tsx` 主按钮与 `CalendarControls.tsx` 六个导航按钮补一组与日期格**完全一致**的聚焦环类：

```
focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-night-accent focus-visible:ring-offset-1 focus-visible:ring-offset-night
```

- **为什么加**：这两类按钮原本没有自定义焦点样式，聚焦环由浏览器绘制；Chrome 亮色模式的默认环色在 `#0d0b09` 上只有 3.08–4.36:1（详见 §8 R1 的历史数据），键盘用户可能看不清焦点在哪。补环后固定为 `#ea580c` on `#0d0b09` = 5.52:1。
- **为什么这样写**：与 `BASE_CELL_CLASS` 用的类逐字一致（`ring-2` + `ring-offset-1` + `ring-offset-night` + `outline-none`），环宽、偏移、过渡都与日期格统一，不引入第二套焦点语言。
- **对 AC-5 的影响**：新增的只有焦点态样式，不含任何布局/字体/间距类，AC-5 ② 的 word-diff 过滤规则（`grid-cols|flex|gap-|font-|text-(xs|sm|…)`、`px-|py-|pt-|mt-|max-w-|h-|w-`）不会命中；`check-render.mjs` / `check-a11y-tree.mjs` 断言的是 `role`/7 列/`aria-*`/Tab 停靠结构，不涉及按钮焦点样式，不受影响；键盘 Tab 顺序、可聚焦元素数量完全不变。

### 3.15 无颜色类的结构（确认不需要改）

`src/main.tsx`、`src/hooks/useCurrentTime.ts`、`src/lib/calendar.ts`、`scripts/*`、`index.html`、`vite.config.ts` 均不含颜色；DOM 层级、`role`/`aria-*`/`tabIndex`/键盘处理保持原样（`check-render.mjs`、`check-a11y-tree.mjs`、`check-calendar.mts` 就是靠这一点才能继续通过）。

## 4. 对比度实测表（WCAG 2.1，按定稿新值）

方法：sRGB 通道线性化后按 0.2126/0.7152/0.0722 加权求相对亮度 `L`，比值 `(L1+0.05)/(L2+0.05)`；带 alpha 的前景先按 `round(fg*α + bg*(1-α))` 合成到实际背景上再算；不先取整再比较。阈值：文字 ≥ 4.5:1，非文本（边框/分隔线/聚焦环）≥ 3:1。

| # | 前景 | 背景 | 合成前景 | 比值 | 阈值 | 结论 | 用在哪 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | `paper #f4efe4` | `night #0d0b09` | `#f4efe4` | **17.13:1** | 4.5 | ✅ | 正文、H1、时钟、月份标题、普通日期格数字、导航按钮文字 |
| 2 | `paper/70` | `night #0d0b09` | `#afaba2` | **8.58:1** | 4.5 | ✅ | 正文段落、选中日期行、星期表头 |
| 3 | `paper/70` | `night-raised #191612` | `#b2aea5` | **8.15:1** | 4.5 | ✅ | 技术栈卡片右侧说明 |
| 4 | `night-accent #ea580c` | `night #0d0b09` | `#ea580c` | **5.52:1** | 4.5 | ✅ | 顶部小字、今天格文字、普通格 hover 文字、导航按钮 hover |
| 5 | `night-accent #ea580c` | `night-raised #191612` | `#ea580c` | **5.06:1** | 4.5 | ✅ | 强调色若出现在卡片上的最差情形（防御性上界） |
| 6 | `night #0d0b09` | `paper #f4efe4` | `#0d0b09` | **17.13:1** | 4.5 | ✅ | 选中日期格文字、主按钮默认文字 |
| 7 | `night #0d0b09` | `night-accent #ea580c` | `#0d0b09` | **5.52:1** | 4.5 | ✅ | 主按钮 hover 文字 |
| 8 | `night-line #857a6c` | `night #0d0b09` | `#857a6c` | **4.68:1** | 3 | ✅ | 卡片边框、导航按钮边框、普通日期格边框、日历区块分隔线 |
| 9 | `night-line #857a6c` | `night-raised #191612` | `#857a6c` | **4.29:1** | 3 | ✅ | 卡片边框贴着卡片底时的最差情形 |
| 10 | `night-accent #ea580c` | `night #0d0b09` | `#ea580c` | **5.52:1** | 3 | ✅ | 日期格聚焦环、按钮聚焦环、今天格边框、普通格 hover 边框 |
| 11 | `paper #f4efe4` | `night #0d0b09` | `#f4efe4` | **17.13:1** | 3 | ✅ | 选中格/反色块与画布的分界 |

参照（改前与过稿前后对照，不参与验收）：

| 组合 | 改前 | 过稿前 | 定稿 | 说明 |
| --- | --- | --- | --- | --- |
| 强调色 on `night` | — | `#f97316` 7.01:1 | `#ea580c` **5.52:1** | 加深后仍 ≥4.5 |
| 强调色 on `night-raised` | — | 6.43:1 | **5.06:1** | 同上 |
| `night` 字 on 强调底（hover） | — | 7.01:1 | **5.52:1** | 同上 |
| 边框 on `night` | — | `#7a6f62` 4.00:1 | `#857a6c` **4.68:1** | 提亮后余量从 33% 到 56% |
| 边框 on `night-raised` | — | 3.67:1 | **4.29:1** | 同上 |
| 旧正文 `ink` on `paper` | 16.04:1 | — | — | 旧浅色主题正文 |
| 旧说明 `ink/55` on `paper` | **3.90:1** | — | — | 本身已低于 AA，本次修到 8.15:1 |
| 旧强调 `accent #c2410c` on `night` | **3.79:1** | — | — | 这就是必须换 night-accent 的原因；`#c2410c` 至今仍不可用 |
| `raised` on `night`（面差） | — | 1.09:1 | 1.09:1 | 只作抬升提示，不承担识别职责；卡片边界由 `night-line` 边框提供（4.68:1） |

最差文字对：**5.06:1**（`night-accent` on `night-raised`，防御性上界）→ 距 4.5 有 12% 余量；**页面上实际出现的最低文字对是 5.52:1**（强调色 on `night`）→ 距 4.5 有 23% 余量。最差非文本对：**4.29:1**（`night-line` on `night-raised`）→ 距 3.0 有 43% 余量。均不在「4.5±0.05 / 3±0.05」临界带，`color-mix` 与 sRGB 直混的千分位差异不会翻转结论。

自检命令：spec 附录 A（零依赖，读 `src/index.css` 的 token，退出码 0 = 全过）。设计阶段已把本设计的 `@theme` 改动（含定稿新值）落到 `src/index.css` 的**临时副本**上跑过一遍，10 组输出与上表 #1–#10 逐项一致，末行 `all contrast checks passed`、退出码 0；实装阶段在仓库根原样再跑一次即可。上表 #11（选中块与画布的 3:1 分界）不在该脚本的 10 组里，是设计阶段额外补算的。

## 5. 无障碍说明

- **WCAG 1.4.3 文字对比度**：页面上所有文字（含 12px 次级说明）≥ 4.5:1；实际最低 5.52:1（强调色 on 夜底），反色块 17.13:1。旧版 `text-ink/55`（3.90:1）的不达标在本次一并修掉，字号、字重、位置不变。
- **WCAG 1.4.11 非文本对比度**：卡片/按钮/日期格边框 4.68:1（卡片上 4.29:1）、日历分隔线 4.68:1、聚焦环 5.52:1、选中块与画布分界 17.13:1，全部 ≥ 3:1。
- **WCAG 1.4.1 不只靠颜色**：今天格与普通格除色相外还有亮度差（数字 17.13 → 5.52，约 3.1 倍）与实心/描边差；边框亮度接近（1.18:1），因此今天的辨识主要靠数字颜色，外框色只作辅助；选中格是整块反色填充 + `aria-selected="true"`；今天另有 `aria-current="date"`，AT 不依赖视觉色。色觉障碍（红色盲/绿色盲）下橙 `#ea580c` 呈褐黄，与米白 `#f4efe4` 的亮度差仍足以区分。
- **WCAG 2.4.7 / 2.4.11 焦点可见**：三类可聚焦元素（主按钮、6 个导航按钮、日期格）统一用 2px `#ea580c` 环 + 1px `#0d0b09` 偏移，环对夜底 5.52:1、对反色块外的画布同样 5.52:1，面积与对比度都远超 3:1 要求；`ring-offset-night` 保证环与元素之间永远有一条画布色空隙，避免环贴在反色块（paper 底）上被"吃掉"。不再依赖浏览器默认聚焦环（其色值随系统亮/暗外观变化，在夜底上只有 3.08–4.36:1）。Tab 顺序不变：网格仍只有 1 个 `tabIndex=0` 停靠点，按钮不新增可聚焦节点。
- **无切换、无系统偏好依赖**：`body` 直接引用 `--color-night`，不接 `prefers-color-scheme`、不加 `data-theme`、不写 `localStorage`/`matchMedia`/`classList`，页面上也不出现切换按钮/`role="switch"`。系统外观切到浅色后刷新仍是深色。
- **AT 结构零变化**：`role="grid"`/`row`/`gridcell`/`columnheader`、`aria-colindex`/`aria-colcount`/`aria-label`/`aria-current`/`aria-selected`、7 列固定、空白日仍是真实 `gridcell` —— 全部不动，`scripts/check-a11y-tree.mjs` 与 `check-render.mjs` 的断言因此继续成立。
- **不给文字加阴影/描边**：深色底上常见的「text-shadow 提升可读性」属于新增视觉效果，本次不做，对比度已由 token 本身保证（≥ 5.52:1）。
- **UA 控件**：滚动条/表单控件外观仍跟随系统外观（浅色系统 → 浅色滚动条）。这是唯一可能出现的浅色像素，见 §8 R2 与 `color-scheme: dark` 评估。

## 6. 状态与边界

- **空 / 加载 / 错误**：本需求不新增数据依赖，页面仍只有本地时钟与本地日期，无空态、加载态、错误态需要重新设计；这三态的视觉与本需求无关，保持不变。
- **窄屏**：颜色方案与视口宽度无关，不新增任何媒体查询；`sm:` 断点只控制 `sm:grid-cols-2`、`sm:text-5xl` 的布局/字号，均不动。深色化后窄屏同样成立（`max-w-md` 日历网格、`flex-wrap` 按钮组换行行为不变）。
- **overscroll / 回弹**：`html` 也设为 `--color-night`，避免 macOS/iOS 回弹与超宽内容溢出时露出浅色（spec 假设 6，不单列 AC）。
- **文本选中 `::selection`**：不主动改，保持浏览器默认（深色系统下默认选中色可读；不属于本次口径）。
- **打印样式**：无，本次不新增。
- **交互状态完整性**：hover / active / focus-visible / aria-current 的**触发条件与元素范围**不变（R1 只是给两个原本就没有自定义焦点的按钮补上与日期格一致的环），只把这些状态的**颜色**从浅色组换到深色组。

## 7. 复用与新增

- **复用**：`@theme` token 机制、现有 Tailwind 工具类命名（`text-night-accent` 等由新增 token 自动生成，无需手写 CSS）、现有组件结构与全部交互代码。
- **新增**：4 个 token（`night`、`night-raised`、`night-line`、`night-accent`）+ `html/body/#root` 一条 `background` 声明 + 主按钮/导航按钮各一组 `focus-visible:ring-night-accent` 焦点类（R1）。**不新增组件、不新增 CSS 文件、不新增类名体系、不新增依赖、不改构建配置、不改 DOM 结构**。
- 为什么不需要新组件：本需求是纯配色替换，所有被换色的元素都已存在；新增组件必然带来 DOM 结构变化，与 AC-5 冲突。

## 8. 已定稿的三项决定（原 R1 / R3 / R4）与剩余提示

> 以下三项已由主人过稿拍板，**不再是待定项**；数值已写进 §2 / §3 / §4。R2、R5 仍作提示保留。

**R1（已决定：补聚焦环）按钮聚焦环不再依赖 UA 默认值。**
原风险：主按钮与 6 个导航按钮没有自定义焦点样式，环由浏览器绘制；Chrome 亮色模式默认环色在 `#0d0b09` 上实测 `#005fcc` = 3.28:1、`#0b57d0` = 3.08:1、`#1a73e8` = 4.36:1，3:1 上下浮动，键盘用户可能看不清焦点。
**决定**：给主按钮与 6 个导航按钮补与日期格一致的 `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-night-accent focus-visible:ring-offset-1 focus-visible:ring-offset-night`，环对比度固定为 `#ea580c` on `#0d0b09` = **5.52:1**（§3.14 有完整类串与 AC-5 影响说明）。这样三类可聚焦元素只有一套焦点语言。

**R3（已决定：提亮边框）`--color-night-line` 由 `#7a6f62` 改为 `#857a6c`。**
理由：原值 4.00:1 / 3.67:1 达标但余量只有 22–33%，深色屏与低亮度环境下偏弱；提亮一档后 4.68:1 / 4.29:1，余量 56% / 43%，同色相不变、仍明显弱于正文（17.13:1），不抢视觉层级。

**R4（已决定：加深强调色）`--color-night-accent` 由 `#f97316` 改为 `#ea580c`。**
理由：`#f97316` 在近黑底上偏亮偏荧光，与原 `#c2410c` 的暖橙调性差得远；`#ea580c` 是仍 ≥ 4.5:1 的最暗一档（5.52:1 / 5.06:1 / 反色 5.52:1），再暗一档 `#c2410c` 只有 3.79:1 会破 AC-3，所以停在这一档。**结论：`#c2410c` 不可用于 text/border/ring 的强调，只能作为历史 token 保留。**

**R2（提示，未纳入实现范围）滚动条与 UA 控件**：系统为浅色外观时，深色页面上仍会出现浅色滚动条（唯一可能出现的浅色像素）。不影响任何 AC。

**`color-scheme: dark` 评估（仅建议，不默认加入实现）**
若想连滚动条、表单控件、UA 选中态一起变深，可在 `:root` 或 `html` 加一行 `color-scheme: dark`。

- **收益**：滚动条轨道/滑块、原生控件（本页只有 `<button>`）、UA 默认选中色、以及浏览器默认聚焦环都会切到浅色变体，整页不再有任何浅色控件像素；同时给浏览器一个明确的"本页是深色"信号。
- **代价/影响**：① 它声明的是 UA 控件配色，不是本页 token，属于"超出只换颜色"的额外改动；② 会把页面里所有 UA 控件强制为深色，未来若有人加 `<input>`/`<select>`，外观会与当前设计稿不一致；③ 与 AC-6 不冲突（不是主题切换、不读 `prefers-color-scheme`、无 `data-theme`），但 reviewer 需要知道这是一条新的样式声明；④ R1 已补了显式聚焦环，聚焦可见性不再依赖它。
- **结论**：**默认不加**。如果后续验收时觉得浅色滚动条碍眼，再作为独立小改动加（一行，`html { color-scheme: dark }`，不影响布局与 AC-1 的 `body` 背景断言）。

**R5（已核实，非风险）**主按钮 hover 让文字底色从 `paper`（17.13:1）切到 `night-accent`（5.52:1），两种状态都 ≥ 4.5:1，hover 不会出现"文字突然糊掉"。

## 9. 静态原型

`docs/req/9/prototype.html` —— 单文件、零外部请求（不引 Google Fonts，字体按 `IBM Plex Sans → PingFang SC → Noto Sans SC → sans-serif` 逐级回退）、内联 CSS + 内联 JS，双击即可在浏览器打开，不需要 `npm run dev`。已同步本次定稿色值（`#ea580c` 强调、`#857a6c` 边框）。

- **上半部分**：按实现后的类名逐项复刻首页（顶部小字 / H1 / 正文 / 4 张技术栈卡片 / 主按钮 / 日历区块），尺寸、间距、字号与当前 `src/` 完全一致，只换颜色，用来判断"深色后还是不是同一张页面"。字体走系统回退，字宽与行盒会与加载了 IBM Plex 的线上页面有细微差异，**颜色判断不受影响**。
- **可交互**：日期格可点选；6 个导航按钮（上/下一年、月、日）可用；方向键、Home/End 移焦；全网格只有 1 个 Tab 停靠点；主按钮与导航按钮 Tab 到时有 `#ea580c` 聚焦环（真按 Tab 或点击后按 Tab 即可看到）。行为逻辑与 `src/lib/calendar.ts` 对齐（周一为每周首日、边月留空格）。
- **状态对照条**（原型附加，实装中不存在）：底部并排静态展示「普通 / hover / 今天 / 选中 / 选中+今天 / 日期格 focus-visible / 主按钮 / 主按钮 hover / 导航按钮 / 导航按钮 hover / **按钮 focus-visible**」及卡片文字、分隔线、正文段落，每格标注 token 与对比度，不用鼠标、不用 Tab 就能验证配色。
- **已自检**：Chrome 无头渲染 500 / 768 / 1280 三个宽度，`scrollWidth == clientWidth`（无横向溢出）；点选日期后焦点留在被选格，方向键 / Home / End / 六个导航按钮的选中日期推进正确（含 12-31 → 1-31 的月末截断、1-31 → 2-01 的跨月进位），`tabindex="0"` 的日期格恒为 1 个。
- 原型只用于过稿看色，**不要把它的 HTML/CSS 拷进 `src/`**；实装以 §3 的类名映射为准。

## 10. 与验收标准的对照（设计层证据）

| AC | 设计层如何保证 |
| --- | --- |
| AC-1 画布底色 | §2：`--color-night: #0d0b09` 唯一一条，`body` 与 `html` 背景均引用它（强调色/边框色的调整不影响本条） |
| AC-2 token 组与组件换色 | §3 逐组件给出「旧类 → 新类」，覆盖 App 卡片与主按钮、Panel 分隔线与选中日期行、Grid 表头/四种格/焦点环、Controls 六个按钮，以及新增的按钮聚焦环 |
| AC-3 文字 ≥ 4.5:1 | §4 #1–#7 全部达标；实际最低 5.52:1（强调色 on 夜底），防御性上界 5.06:1 |
| AC-4 非文本 ≥ 3:1 | §4 #8–#11 全部达标：边框 4.68:1 / 卡片上 4.29:1、分隔线 4.68:1、聚焦环 5.52:1、选中块分界 17.13:1；R1 已把按钮聚焦环从 UA 默认值改为固定 5.52:1，本条覆盖全部可聚焦元素 |
| AC-5 只换颜色 | §1/§7：改动只有 token、颜色类与 R1 的焦点环类（不含任何布局/字体/间距类，§3.14 有 AC-5 影响说明）；§3.15 列出确认不需要改的文件 |
| AC-6 永久深色 | §5：不接 `prefers-color-scheme`、无 `data-theme`/`localStorage`/`matchMedia`/`classList`、无切换按钮；`color-scheme: dark` 未纳入默认范围（§8 评估） |
| AC-7 build/lint/test | 设计不引依赖、不改构建配置；实装无需新增脚本 |
| AC-8 改前改后截图 | 与设计无关，由实装阶段按 spec 假设 5 出图（不入库） |
| AC-9 线上验证 | 合并后验证项，设计不涉及 |
