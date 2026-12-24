# AGENTS.md

## 目录结构
- `README.md`：项目说明与常用命令。
- `AGENTS.md`：给编码代理看的仓库结构、约束与验证方式。
- `.devflow/project.yaml`：devflow 流程配置与验证命令。
- `orca.yaml`：Orca worktree / agent 配置。
- `index.html`：Vite 入口 HTML。
- `vite.config.ts`：Vite 配置，启用 React 与 Tailwind CSS 插件。
- `tsconfig.json`、`tsconfig.app.json`、`tsconfig.node.json`：TypeScript 工程配置。
- `.oxlintrc.json`：oxlint 规则。
- `src/main.tsx`：React 应用入口。
- `src/App.tsx`：根组件。
- `src/index.css`：Tailwind CSS 入口与主题 token。
- `src/components/`：日历界面组件（`CalendarPanel`、`CalendarGrid`、`CalendarControls`）。
- `src/hooks/useCurrentTime.ts`：每秒刷新的时钟 hook。
- `src/lib/calendar.ts`：与时刻/本地时区无关的日期模型、日期纯函数与格式化。
- `scripts/check-calendar.mts`、`scripts/check-render.mjs`、`scripts/check-a11y-tree.mjs`：零依赖回归检查脚本。
- `docs/req/<n>/`：需求 spec 与 plan。
- `public/`：静态资源。

## 架构约束
- 前端栈固定为 React + TypeScript + Tailwind CSS + Vite。
- 样式优先使用 Tailwind 工具类；主题色和字体通过 `src/index.css` 的 `@theme` 扩展。
- 不要引入与上述技术栈无关的 UI 框架，除非需求明确要求。
- 日期运算集中在 `src/lib/calendar.ts`，使用与时刻/本地时区无关的 `CalendarDateParts` 整数公历模型；只有 `todayFrom` 读取本地实时时钟。不要在组件里裸写月份 `±1` 或依赖本地时区的日期运算。

## 测试方式
- 安装依赖：`npm install`（新 worktree 的 Orca setup 使用 `npm ci`，按 `package-lock.json` 精确安装）
- 本地开发：`npm run dev`
- 类型检查与构建：`npm run build`
- 代码检查：`npm run lint`
- 回归检查（零依赖脚本，需 Node ≥ 22.18 才能直接运行 `.mts`）：
  - `node scripts/check-calendar.mts`
  - `node scripts/check-render.mjs`
  - `node scripts/check-a11y-tree.mjs`
  - 涉及日期/时区改动时，再用 `TZ=Pacific/Apia` 各跑一遍。
- 构建预览：`npm run preview`

仓库目前没有独立单元测试框架，也没有 `npm test` 脚本；`.devflow/project.yaml` 的 `test` 命令会依次运行上述三个回归脚本及其 `TZ=Pacific/Apia` 变体。验证改动时至少运行 `.devflow/project.yaml` 里的 `test`、`lint`、`build`。
