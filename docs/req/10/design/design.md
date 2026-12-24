# 需求 #10 对外显示站点名称（首页新增「DevFlow」站点名称）— 设计

- Issue：https://github.com/ShunquanWang/dev-flow-kit-demo/issues/10
- Spec：`docs/req/10/spec.md`（commit `c392c64`，首行 `ui: true`，AC-1..AC-8，AC-8 为 post-merge）
- 基准：`origin/main` `6f7ac0d`，开发分支 `orca/req-10`
- 静态原型：`docs/req/10/design/prototype.html`（单文件、零依赖、离线双击即可打开）
- 本轮范围：**只做设计**，产出 `docs/req/10/design/` 下本文件与原型；不改 `src/`、`scripts/`、`.devflow/`、`index.html`、`package*.json`。
- 设计结论摘要：页头为**非固定顶层 `<header>`**（隐式 `role="banner"`），位于 `<main>` 之前；站点名是**纯文本**（`<span>`，不做链接，无交互），文案原样 `DevFlow`；视觉为 **18px / 600 / tracking-tight / `paper` 文字 + 页面整宽底部 1px `night-line` 分隔线**，内容容器复用 `mx-auto max-w-3xl px-6`，上下内边距 `py-5`（20px），页头总高 **69px**；**不新增 token、不新增组件、不新增依赖**；`<main>` 保持原样（`min-h-svh` 不改）。

## 1. 目标与不做的事

目标：打开首页，在页面顶部、与现有 `max-w-3xl` 内容列左边缘对齐地看到站点名称 `DevFlow`；在 1280×800 与 375×667 下不遮挡、不挤压现有内容与日历，无横向滚动；文字对比度 ≥ 4.5:1；现有 starter 内容与日历交互全部不变；`<title>` 同步为 `DevFlow`。

不做：固定（`fixed`）/吸顶（`sticky`）页头、滚动隐藏/变色；导航、菜单、搜索、登录、主题切换、页脚；Logo 图形/图标/副标题/装饰线；把站点名做成链接或按钮；新增 `<h1>`；新增主题 token、组件、CSS 文件、依赖或脚本；调整 `<main>` 宽度、内边距、内容顺序与文案。

## 2. 页面结构与交互流程

### 2.1 DOM 结构（实现后）

```
#root
├─ <header>                          ← 顶层 header，隐式 role="banner"，position 为 static，横跨视口
│  └─ <div class="mx-auto max-w-3xl px-6 py-5">   ← 与 <main> 相同的对齐容器
│     └─ <span class="text-lg font-semibold tracking-tight text-paper">DevFlow</span>
└─ <main>                            ← 现有结构零改动
   ├─ <p>Frontend starter</p>
   ├─ <h1>React + TypeScript + Tailwind + Vite</h1>
   ├─ 说明段落 / 技术栈卡片 / Count 按钮
   └─ <CalendarPanel />（日历区块）
```

- `App.tsx` 实现时在现有 `<main>` 前插入 `<header>`，并用 Fragment（`<>…</>`）包住两者；`<main>` 及其所有子节点、类名、文案、事件处理逐字不动。
- `<header>` 外层**不加** `max-w-*`/`px-*`/背景色，使底部 `border-b` 横跨整页宽度；对齐只由内层 `div` 负责（见 §4）。
- 顶层 `<header>` 的直接父节点是 `#root`（非 `section`/`article`/`main`），按 HTML-AAM 隐式映射为 `banner` landmark；不额外写 `role="banner"`（若实现方因结构变化需要显式声明，写 `role="banner"` 亦等价，不影响设计）。
- 站点名称不是标题元素：用 `<span>`，页面 `<h1>` 数量仍恰好为 1，且仍是 `<main>` 内的 `React + TypeScript + Tailwind + Vite`。

### 2.2 交互流程

本需求是**纯展示的静态文本**，没有状态机、没有用户操作：

1. 页面加载 → `body` 深色画布（`--color-night: #0d0b09`）铺满，浏览器按 `index.html` 的 `<title>DevFlow</title>` 设置标签页标题（AC-3）。
2. 正常文档流自上而下渲染：`<header>`（69px 高，底边线 1px）→ `<main>`（现有内容垂直居中）。
3. 页面滚动时页头随文档一起滚出视口（`position: static`，非固定、不吸顶），不遮挡日历。
4. 站点名不可点击、不可聚焦、无 hover/active/focus 态、不注册任何事件；键盘 Tab 顺序与可聚焦元素集合与改前完全一致（仍从 `Count is N` 按钮进入日历）。

### 2.3 文档标题

`index.html` 第 13 行 `<title>dev-flow-kit-demo</title>` 精确改为 `<title>DevFlow</title>`（无副标题、保留原大小写），`npm run build` 后 `dist/index.html` 同步生效（AC-3）。

## 3. 站点名称与页头视觉规格（定稿）

所有颜色只使用 `src/index.css` 的 `@theme` 现有 token：

| 规格项 | 定稿值 | token / 数值 | 定稿理由 |
| --- | --- | --- | --- |
| 元素 | `<span>`，页头内唯一子元素 | 非标题、非链接、不可聚焦 | 不新增 `h1`，不引入 `a href="/"` 子路径风险，不增加 Tab 停靠点 |
| 文案 / 大小写 | 精确 `DevFlow`，原样大小写，**不做** `text-transform` | `DevFlow` | 与 `<title>`、需求口径大小写一致；避免视觉全大写与 DOM 文案不一致 |
| 字体族 | 继承 `body` 的 `--font-sans`（`"IBM Plex Sans", "PingFang SC", "Noto Sans SC", sans-serif`） | 不加 `font-sans` 类 | 与 H1/正文同一无衬线字族；品牌字标不走等宽技术字（等宽留给 eyebrow/元数据） |
| 字号 / 行高 | `text-lg` = **18px** / **28px**（1.125rem / 1.75rem） | 1.125rem / 1.75rem | 层级：H1 36/48px > 站点名 18px > eyebrow 12px；桌面与窄屏同值，不随断点缩放 |
| 字重 | `font-semibold` = **600** | 600 | 与 H1、h2 的 600 一致，在深底上有足够分量但不抢标题 |
| 字距 | `tracking-tight` = **-0.025em**（18px 下约 -0.45px） | -0.025em | 与 H1/h2 同一个 `tracking-tight` 标题处理，保持排版语言统一 |
| 文字颜色 | `text-paper` = **#f4efe4** | `--color-paper` | 主前景色；夜底对比度 **17.13:1**。强调橙已被 eyebrow/今天/hover/focus 占用，站点名用橙会与 eyebrow 争色；`paper/70` 会降级为说明文字观感 |
| 页头背景 | 无背景色（透明，透出 `body` 的 `--color-night` #0d0b09） | `--color-night`（继承） | 与整页同一块连续深色画布，符合 #9 口径；不新增底纹/渐变/阴影 |
| 页头底边线 | 1px 实线，横跨整个视口宽度，`border-b border-night-line` | `--color-night-line` #857a6c | 与日历区块 `border-t border-night-line` 同一分隔语言；非文本对比度 **4.68:1**（≥3:1） |
| 页头顶边线 | 无 | — | 页面顶部无需额外框线 |
| 上下内边距 | `py-5` = **20px / 20px** | 1.25rem | 20px 上下与 24px 左右留白比例协调；两档视口一致，页头高度恒定 |
| 左右内边距 | `px-6` = **24px** | 1.5rem | 与 `<main>` 的 `px-6` 完全一致，是左对齐的关键（§4） |
| 圆角 / 阴影 / 渐变 | 无 | — | 与现有直角硬边风格一致，不引入新视觉元素 |
| 交互态 | 无 hover / active / focus / 选中态 | — | 纯文本不可交互，不注册事件 |
| 页头总高 | **69px** = 20（上）+ 28（行高）+ 20（下）+ 1（底边线） | 固定值，不随视口变化 | 两档视口布局可预测 |

### 3.1 实现时可直接照抄的类串

```tsx
<header className="border-b border-night-line">
  <div className="mx-auto max-w-3xl px-6 py-5">
    <span className="text-lg font-semibold tracking-tight text-paper">DevFlow</span>
  </div>
</header>
```

要点：

- `text-paper` 显式写出，便于 AC-5 核对 token 来源（虽然 `body` 已设 `color: var(--color-paper)`）。
- `font-sans` 不写（继承 `body`）；`text-lg` 自带 `line-height: 1.75rem`。
- `px-6 py-5` 与 `mx-auto max-w-3xl` 全部是现有 `App.tsx`/`CalendarPanel.tsx` 已在用的工具类，没有新类名体系。
- `border-b border-night-line` 写在**外层 `<header>`**，内层 `div` 不加边框，保证分隔线横跨 1280/375 全宽。

### 3.2 为什么不做其他候选

| 候选 | 未采用原因 |
| --- | --- |
| `a href="/"` 可点击品牌 | 线上部署在 `/dev-flow-kit-demo/` 子路径（需求 #5），`href="/"` 会跳到域名根；spec 建议优先纯文本；纯文本也免去 focus ring 与非文本对比度要求 |
| 字号 14px / 12px 等宽大写 | 比 eyebrow（12px mono 橙色大写）只大一点，品牌识别弱；且全大写在视觉上与精确文案 `DevFlow` 不一致 |
| 字号 24px 以上 | 与 H1（36/48px）层级过近，喧宾夺主；页头应安静 |
| 橙色 `night-accent` | 5.52:1 虽达标，但 eyebrow 已是橙色，页头再橙会形成两个强调焦点；站点名应是中性品牌标识 |
| `paper/70` | 8.58:1 达标，但观感像次级说明文字，不像站点名称 |
| 抬升底 `bg-night-raised` + 边框 | 增加一条横跨全宽的色带，与整页连续画布（#9）和克制的需求范围不符；无需新增视觉手段 |
| 吸顶 / fixed | spec 明确不做固定页头；非固定可避免遮挡日历 |

## 4. 与内容列左对齐的做法

**做法：复用同一套容器类 `mx-auto max-w-3xl px-6`，与 `<main>` 完全一致；靠同一 CSS 包含块自然对齐，不用固定 margin、不用媒体查询、不用 JS 测量。**

- `<main>`：`mx-auto flex min-h-svh max-w-3xl flex-col justify-center px-6 py-16`（现状不动）
- 页头内层 `div`：`mx-auto max-w-3xl px-6 py-5`
- Tailwind preflight 使所有元素 `box-sizing: border-box`，两者的 `max-width: 48rem` 都包含左右各 24px 的 `px-6`；同一视口下两者的包含块宽度相同，因此内容区左边缘完全重合。
- 对齐对象：站点名 `span` 左边缘 vs `<main>` 内第一个内容元素 `Frontend starter` 小字（及 H1）左边缘。

### 4.1 两档视口对齐计算

| 视口 | 可用宽度 | `max-w-3xl` 容器宽 | 居中左边距 | `px-6` 内边距 | 站点名 / 内容列左边缘 | `<main>` 计算宽度 | 对齐误差 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1280×800 | 1280px | min(768, 1280) = **768px** | (1280 − 768) / 2 = **256px** | 24px | 256 + 24 = **280px** | **768px**（不变） | **0px**（≤ 1px） |
| 375×667 | 375px | min(768, 375) = **375px** | 0px | 24px | 0 + 24 = **24px** | **375px**（不变） | **0px**（≤ 1px） |

- 即使页面出现纵向滚动条，页头内层与 `<main>` 共享同一包含块宽度（都按滚动条占位后的可用宽度居中），两者左边缘仍同步移动，Δ 保持 0px。
- 页头外层 `<header>` 是块级元素，宽度自动撑满视口（1280px / 375px），底边线与页面同宽。
- 375px 下可用内容宽 375 − 48 = 327px，`DevFlow` 18px/600 宽度约 68–75px，单行不换行、不出视口。

## 5. 两档视口行为与布局影响

| 维度 | 桌面 1280×800 | 移动 375×667 |
| --- | --- | --- |
| 页头形态 | 非固定顶层 banner，横跨 1280px，内容列 768px 居中 | 同结构，横跨 375px，内容列占满 375px 含左右 24px 留白 |
| 站点名位置 | 左边缘 280px，位于页面顶部（top 20px）、基线随 28px 行盒 | 左边缘 24px，位于页面顶部（top 20px） |
| 页头高度 | 69px | 69px |
| `<main>` 宽度 | 768px（改前基线一致，不变） | 375px（改前基线一致，不变） |
| 遮挡 / 重叠 | 无：header 高 69px，main 紧随其后从 y=69px 开始，无负 margin / 绝对定位 | 同左 |
| 横向滚动 | 无（header 无固定宽度、无超宽内容，`scrollWidth ≤ innerWidth`） | 无 |
| 纵向滚动 | 保留 `<main>` 的 `min-h-svh` 后，页面总高 = 69px + max(100svh, 内容高)；原本内容已超过 800px，页头使可滚动高度再增 69px，滚动时页头随之滚出（非固定） | 同左；页面可纵向滚动，页头随滚动离开，不遮挡日历 |
| 断点 / 媒体查询 | 无新增；现有 `sm:` 断点（H1 字号、卡片两列）不受影响 | 同左 |

**关于 `<main>` 的 `min-h-svh`（设计定稿：保持不变）**：spec 补充假设明确允许保持 `min-h-svh` 不变、接受由此产生的约 69px 纵向滚动；这符合「除容纳页头所必需外不改其余布局」的最小改动口径，避免新增外层 flex 包装改变根 DOM 结构与 `<main>` 的居中基准。仅出现纵向滚动，不违反任何 AC。

## 6. 空 / 加载 / 错误状态

**本需求不需要设计空态、加载态、错误态。** 原因：站点名称 `DevFlow` 是构建期写死的静态纯文本，没有接口请求、没有异步数据、没有用户输入、没有权限依赖、没有路由参数，不存在数据为空、加载中或请求失败的可能；页头本身也没有交互状态（无 hover/active/focus/disabled）。现有页面的本地时钟与日历交互保持现状，未被本需求改动。若未来站点名改为可配置数据源，再单独补对应状态设计，不在本需求范围内。

## 7. 复用与新增

### 7.1 复用

- **组件**：0 个新组件、0 个现有组件修改。页头直接写在 `App.tsx` 的 JSX 中（仅一个 `header > div > span`），`CalendarPanel`/`CalendarGrid`/`CalendarControls` 与 `src/lib/calendar.ts`、`useCurrentTime` 一律不动。
- **样式变量 / token**：复用现有 3 个 token —— `--color-paper` #f4efe4（文字）、`--color-night` #0d0b09（画布，`body` 已设）、`--color-night-line` #857a6c（底边线）。
- **工具类**：复用现有 Tailwind 类与模式 —— `mx-auto max-w-3xl px-6`（对齐容器，来自 `App.tsx` 的 `<main>`）、`border-b border-night-line`（与日历区块 `border-t border-night-line` 同一分隔线语言）、`text-lg font-semibold tracking-tight text-paper`（与 H1/h2 的 `font-semibold tracking-tight` 一致）、`py-5`（现有间距尺度 0.25rem 倍数）。

### 7.2 需要新增（实现阶段，本轮不落盘）

| 文件 | 改动 | 理由 / 必要性 |
| --- | --- | --- |
| `src/App.tsx` | 返回值用 Fragment 包住；在 `<main>` 前新增 §3.1 的 `<header>` | 承载站点名称与 banner landmark（AC-1、AC-2） |
| `index.html` | 第 13 行 `<title>dev-flow-kit-demo</title>` → `<title>DevFlow</title>` | AC-3 文档标题 |

**不需要新增**：`@theme` token（现有 `paper` / `night` / `night-line` 已覆盖全部颜色与边线，且对比度达标；新增 token 只会扩大主题面、增加 review 成本）、CSS 文件、组件文件、npm 依赖、任何脚本/测试框架、`src/index.css` 改动。

## 8. 对比度实测表

**方法（沿用 `docs/req/9/spec.md` 附录 A 的 WCAG 2.1 算法）**：将 hex 拆成 sRGB 三通道，`c = v/255`，`c ≤ 0.03928 ? c/12.92 : ((c+0.055)/1.055)^2.4`，按 `0.2126R + 0.7152G + 0.0722B` 求相对亮度 `L`，对比度 `= (L1+0.05)/(L2+0.05)`（亮者作分子）；带透明度前景先按 `round(fg·α + bg·(1−α))` 合成到实际父级背景；**不先取整再比较**。阈值：文字 ≥ 4.5:1；非文本（边线）≥ 3:1。

| # | 对象 | 前景 token / 色值 | 背景 token / 色值 | 合成后前景 | 实测比值 | 阈值 | 结论 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | **站点名称 `DevFlow`（定稿）** | `paper` `#f4efe4` | `night` `#0d0b09` | `#f4efe4` | **17.13:1**（17.1326） | 4.5 | ✅ 通过 |
| 2 | 页头底边线 1px（非文本，定稿） | `night-line` `#857a6c` | `night` `#0d0b09` | `#857a6c` | **4.68:1**（4.6754） | 3 | ✅ 通过 |
| 3 | 备选（未采用）强调橙文字 | `night-accent` `#ea580c` | `night` `#0d0b09` | `#ea580c` | 5.52:1（5.5193） | 4.5 | ✅ 达标但未选（见 §3.2） |
| 4 | 备选（未采用）次级文字 | `paper/70` | `night` `#0d0b09` | `#afaba2` | 8.58:1（8.5784） | 4.5 | ✅ 达标但未选（见 §3.2） |
| 5 | 防御性备注：本设计不使用的 raised 底 | `paper` `#f4efe4` | `night-raised` `#191612` | `#f4efe4` | 15.72:1（15.7220） | 4.5 | 本设计页头无 raised 背景，不涉及 |

- 实际落地到页头的文字对只有 #1：**17.13:1 ≥ 4.5:1**，余量约 281%，远离 4.5±0.05 临界带，`color-mix` 与 sRGB 直混差异不会影响结论。
- 实际落地到页头的非文本对只有 #2：**4.68:1 ≥ 3:1**，余量约 56%。
- 站点名为纯文本 `<span>`，无链接/按钮语义，因此没有 focus ring 3:1 要求（AC-5 对链接的附加条件不适用）。
- `paper/70` 与 `night-accent` 的比值与 `docs/req/9/design.md` 表中一致，未改变 #9 任何已有对比度（未改 `src/index.css`、未新增 token）。

复算命令（零依赖，站点名 + 边线两对，与上表一致）：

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
console.log("站点名 paper on night:", ratio(paper, night).toFixed(2) + ":1"); // 17.13:1
console.log("底边线 night-line on night:", ratio(line, night).toFixed(2) + ":1"); // 4.68:1
NODE
```

## 9. 无障碍说明

- **Landmark**：顶层 `<header>` 隐式 `role="banner"`，在 DOM 顺序上位于 `<main>` 之前；页面 landmark 结构为 `banner` + `main`，不新增 `nav`/重复区域。
- **标题层级**：站点名用 `<span>`，不是 `<h1>` 也不是其他 heading；页面 `<h1>` 仍恰好 1 个（`<main>` 内 `React + TypeScript + Tailwind + Vite`），不新增标题层级。
- **纯文本、无链接**：不使用 `a href="/"`，不给站点名加 `tabindex`/`role`/事件；页头内没有可聚焦元素，页面的 Tab 顺序与停靠点数量与改前完全一致。因此线上子路径 `/dev-flow-kit-demo/` 下也不存在「点站点名跳到域名根」的问题。
- **对比度**：文字 17.13:1（≥4.5:1），底边线 4.68:1（≥3:1）。
- **屏幕阅读器**：进入页面先读出 banner 名（文本 `DevFlow` 本身即名称），不需要额外 `aria-label`（避免「DevFlow DevFlow」重复朗读）。
- **缩放**：18px 文字加粗，200% 文本缩放时仍在 327px 内容宽度内单行显示；不固定高度、无溢出裁切。
- **不新增 `color-scheme`、不新增动画/过渡**：站点名为静态文字，无 `transition`；不引入 `prefers-reduced-motion` 相关处理。

## 10. 与 spec 的偏差、拍板点

- **与 spec 的偏差：无**。所有已确认口径均严格落实：非固定顶层 `<header>`（banner）位于 `<main>` 前、左对齐内容列、纯文本 `DevFlow`、非标题、不挤压 `<main>` 宽度、仅用现有 token、不改现有内容与交互、title 同步 `DevFlow`、无自动化脚本/依赖新增。
- **spec 留给 design 定稿的视觉项，本文件已固化**（供实现 / review / verify 直接引用）：§3 全部数值与 §3.1 类串；纯文本而非链接；页头带 1px 整宽 `night-line` 底边线；`<main>` 保持 `min-h-svh` 不变（接受约 69px 额外纵向滚动）；不新增 token。
- **需要协调者 / 需求方拍板的点：无阻断项。** 仅记录两个可选项，默认按本设计执行即可：
  1. **页头底边线**：本设计定稿为加 1px 整宽 `border-b border-night-line`（与日历分隔线统一）。若需求方偏好更极简的「无分隔线」页头，实现时去掉 `border-b border-night-line` 即可，其余规格不变，也不影响任何 AC。
  2. **保留 `<main>` 的 `min-h-svh`**：会产生约 69px 的额外纵向滚动（spec 待注意 #3 已明确允许）。若希望首屏恰好一屏不滚动，可改为外层 `min-h-svh flex flex-col` + `<main>` `flex-1`（去掉 `min-h-svh`），但会改动根 DOM 结构，默认不采用。

## 11. 静态原型说明

`docs/req/10/design/prototype.html` —— 单文件、零外部请求（不引 Google Fonts，字体按 `IBM Plex Sans → PingFang SC → Noto Sans SC → sans-serif` 回退）、CSS 与 JS 全部内联，双击即可离线打开。

- **主体**：按实现后的结构复刻首页 —— 顶部 `<header>` 站点名 `DevFlow`（18px/600/tracking-tight/paper + 整宽 1px `night-line` 底边线，`py-5`，内容容器 `mx-auto max-w-3xl px-6`）→ `<main>` 现有 starter 内容与可交互日历（点选日期、6 个导航按钮、方向键 / Home / End、单 Tab 停靠点，行为逻辑与 `src/lib/calendar.ts` 对齐；日期区块为简化复刻）。
- **两档视口查看**：顶部原型工具条提供 `自适应 / 1280×800 / 375×667` 切换。选择 `1280×800` 或 `375×667` 后，下方出现对应尺寸的视口框（1280 帧在窗口不足时自动等比缩小适配），**框内可独立纵向滚动**——可看到页头随滚动离开、不吸顶不遮挡日历；内容列宽度严格为 768px / 375px，站点名左边缘分别为 280px / 24px。
- **对齐辅助线**：工具条「显示对齐辅助线」在内容列左右边界画 1px 橙色虚线，可直观看到站点名左边缘与 `Frontend starter`、H1、日历的左右边界对齐。
- **实时读数条**：原型工具条下方实时显示当前帧的 `站点名 left`、`内容列 left`、`Δ`、`<main>` 宽度、页头高度、`scrollWidth / clientWidth`、横向溢出判定，切换模式时自动更新。
- **状态说明区**（页面最下方，原型附加）：复列 §3 视觉规格与 §8 对比度表，便于不用切回文档就核对数值。
- 工具条、读数条、对齐辅助线、状态说明区均为**原型附加物**，实装中不存在；点「隐藏原型说明」可隐藏它们得到干净首页观感。原型只用于设计过稿，CSS/HTML 不要拷进 `src/`，实装以 §3.1 类串与 §7.2 为准。

## 12. 与验收标准的对照（设计层证据）

| AC | 设计层如何保证 |
| --- | --- |
| AC-1 页头存在、顶部、非固定、左对齐 | §2.1 顶层 `<header>` 在 `<main>` 前、隐式 `banner`、`position: static`；§4 容器复用 `mx-auto max-w-3xl px-6`，1280/375 两档对齐误差均为 0px；§3 页头在正常文档流中从 y=0 开始，不遮挡 |
| AC-2 文案精确 DevFlow、不与 H1 冲突 | §3 元素为 `<span>`，文案原样 `DevFlow`（无 `text-transform`、无隐藏重复）；§2.1 不新增 heading，`<h1>` 仍恰好 1 个且不动；纯文本无 `a`，无 `href` 要求 |
| AC-3 文档标题 DevFlow | §2.3 `index.html` 的 `<title>` 精确改为 `DevFlow`，构建产物同步 |
| AC-4 两档视口无横向滚动、不遮挡不挤压 | §5 两档视口逐项结论：无横向滚动、页头 69px 位于 main 之前无重叠、main 宽度 768px / 375px 不变、日历 7 列与控件不受影响；原型可切换两档视口与滚动验证 |
| AC-5 token 与对比度 ≥ 4.5:1 | §3 仅用 `paper` / `night` / `night-line` 三个现有 token，无硬编码色；§8 #1 站点名 `paper` on `night` = **17.13:1**；#2 底边线 4.68:1；不新增 token |
| AC-6 保留现有内容与交互、范围受控 | §2.1 `<main>` 与所有组件零改动；§7.2 实现只改 `App.tsx`（新增 header）与 `index.html`（title）；纯文本页头不新增交互/焦点 |
| AC-7 test/lint/build 全绿、无新依赖 | 设计不新增依赖/脚本/构建配置，不改 `scripts/`、`.devflow/`、`package*.json`；实装仅加 JSX 与 title 文本 |
| AC-8（post-merge）线上首页正常 | 设计层面纯文本规避了子路径 `href="/"` 风险，`<title>DevFlow` 与页头对齐规格在部署后同样成立；线上验证待合并部署后执行 |
