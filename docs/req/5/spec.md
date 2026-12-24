ui: false

# 需求 #5 部署到 GitHub Pages — Spec

- Issue：https://github.com/ShunquanWang/dev-flow-kit-demo/issues/5
- 基准分支：`main`（基线 `b3bbd2f`），开发分支 `ShunquanWang/req-5`
- 状态：待确认

## 背景与目标

本仓库是纯前端 Vite 项目（React 19 + TypeScript + Tailwind CSS v4），目前只能本地 `npm run dev` / `npm run preview` 查看，没有任何 CI，也没有线上站点：

- 用 `gh` 确认仓库为 **PUBLIC**，默认分支 `main`，`/repos/.../pages` 返回 404（**Pages 尚未启用**），Actions workflow 数量为 **0**，`.github/` 目录不存在。
- `vite.config.ts` 未设置 `base`，构建产物中资源默认从站点根 `/` 解析；`index.html` 用绝对路径引用 `/favicon.svg` 和 `/src/main.tsx`。

目标：main 更新后由 GitHub Actions 自动完成安装 → lint → 构建 → 发布，把 `dist/` 发布到 GitHub Pages 的默认项目站点（形如 `https://shunquanwang.github.io/dev-flow-kit-demo/`，以项目名子路径承载），访问者通过浏览器可直接使用现有首页（技术栈列表、Count 按钮、日历区块）。

本需求不改界面，`ui: false`。

## 范围

### 做

- 新增 GitHub Actions 部署 workflow（放在 `.github/workflows/`）：在 push 到 `main` 时自动执行，并支持 `workflow_dispatch` 手动重跑。
- CI 步骤顺序：安装依赖（`npm ci`，用 package-lock.json）→ `npm run lint` → `npm run build` → 发布 `dist/`。
- 用官方 GitHub Pages actions（`actions/configure-pages`、`actions/upload-pages-artifact`、`actions/deploy-pages` 或等价方案）发布；workflow 需具备 `pages: write`、`id-token: write` 权限，使用 `environment: github-pages`，并设置 `concurrency`（同一时间只跑一个 Pages 部署，默认取消进行中的旧部署）。
- 发布 job 必须通过 `needs` 依赖校验 job，且加分支判定（仅 `main` 可发布）：lint 或 build 失败、或从非 main 分支手动触发时，都不发布，线上保持上一次成功部署。
- 让生产构建按项目站点子路径解析资源：在 Vite 配置中设置 `base: '/dev-flow-kit-demo/'`（或等价的构建期注入），使 `dist/index.html` 里的入口 JS、CSS、favicon 全部带 `/dev-flow-kit-demo/` 前缀；本地 `npm run dev` 仍可直接用 `/` 访问。
- README 增加“部署”小节：线上地址、触发方式（merge 到 main 自动部署 / Actions 手动 Run workflow）、在哪里看部署结果与重跑、首次启用 Pages 的前提。

已实测（临时副本中仅加 `base` 后构建）：

- `dist/index.html` 自动重写为 `/dev-flow-kit-demo/favicon.svg`、`/dev-flow-kit-demo/assets/index-*.js`、`/dev-flow-kit-demo/assets/index-*.css`，产物含 `dist/favicon.svg`。
- `vite preview` 下 `/dev-flow-kit-demo/`、favicon、入口 JS/CSS 均返回 200，`/` 返回 302 跳转到子路径。

即：正常情况下只需加 `base`，不必逐条改 `index.html` 的绝对路径。

### 不做什么

- 不改首页 UI、样式、文案、交互（`ui: false`）；上线页面须与本地预览一致。
- 不新增 npm 依赖，不改 `build` / `lint` 命令语义，不引入测试框架，`scripts/` 下现有检查脚本不纳入 CI 门禁（见待确认问题 3）。
- 不做客户端路由（当前无 router），因此不做 SPA 的 `404.html` 回退；只保证项目站点根路径 `/dev-flow-kit-demo/` 与其中引用的静态资源可用，深链路径（如 `/dev-flow-kit-demo/foo`）出现 404 属已知限制。
- 不做自定义域名、自定义 HTTPS 证书、CDN/缓存策略调优、PR 预览部署、多分支/多环境预览。
- 不提交 `dist/` 或其他构建产物，不修改 `.gitignore` 中对 `dist` 的忽略。
- 不做 i18n / SEO 增强（sitemap、robots、meta 分享卡片），不引入部署状态徽章（见待确认问题 5）。
- 不处理 Pages 之外的托管（Vercel / Netlify / 自建服务器）。

## 假设（待确认）

- 站点形态为 **默认项目站点**：`https://shunquanwang.github.io/dev-flow-kit-demo/`（owner 小写）。仓库公开，不受私有仓库 Pages 限制。
- Pages 发布源需设为 **GitHub Actions**（当前未启用）。这一步是仓库设置而非代码：由主人在 Settings → Pages 把 Source 切到 “GitHub Actions”，或由 workflow 里的 `actions/configure-pages` 显式启用（该 action 支持开启 Pages，需要 token 具备相应权限）。
- CI 运行在 `ubuntu-latest`，Node 使用 22 LTS（本机 `node v22.20.0`、`npm 10.9.3`、`package-lock.json` lockfileVersion 3；Vite 8 要求 Node 20.19+ / 22.12+）。
- 部署只在 `main` 上发生；PR 阶段是否跑校验见待确认问题 3。

## 验收标准

- **AC-1 本地校验通过**：仓库根目录执行 `npm ci && npm run lint && npm run build`，三条命令退出码均为 0，无新增 lint 错误或 TypeScript 错误。
- **AC-2 构建产物使用子路径前缀**：`npm run build` 后，`dist/index.html` 中所有同源绝对引用（`<script src>`、`<link rel="stylesheet">`、`<link rel="icon">`）均以 `/dev-flow-kit-demo/` 开头；不出现 `src="/src/main.tsx"`、`href="/favicon.svg"` 或 `/assets/...` 开头的旧形式；`dist/favicon.svg`、`dist/assets/*.js`、`dist/assets/*.css` 均存在。可用 `grep -o 'src="[^"]*"\|href="[^"]*"' dist/index.html` 逐条核对。
- **AC-3 本地子路径预览可用**：`npm run build && npm run preview` 后，`http://localhost:4173/dev-flow-kit-demo/` 返回 200；该页引用的入口 JS、CSS、`favicon.svg` 全部 200，无 404；浏览器 Console 无资源加载错误；页面渲染出标题、技术栈列表、Count 按钮、日历区块。
- **AC-4 workflow 定义正确**：仓库中存在新增的 `.github/workflows/*.yml`，满足：触发含 `push` 到 `main` 与 `workflow_dispatch`；权限含 `pages: write`、`id-token: write`；使用 `environment: github-pages` 与 `concurrency`；发布 job 通过 `needs` 依赖安装/lint/build job，且带仅 `main` 可发布的分支判定；发布步骤使用 `actions/deploy-pages`（或等价 Pages 官方方案）发布 `dist/`。
- **AC-5 失败不发布**：以 `workflow_dispatch` 在一个临时分支上触发一次故意失败的构建（临时改动不合并），结果是 lint/build 步骤失败、发布 job 状态为 skipped，`https://shunquanwang.github.io/dev-flow-kit-demo/` 仍返回 200 且内容与上一次成功部署一致；测试后删除临时分支与临时改动。
- **AC-6 非 main 不发布**：在同一临时分支上触发一次能成功完成的 seed（无失败改动）时，发布 job 因分支判定被跳过，Actions 运行记录中无 Pages 部署产生，站点内容不变。
- **AC-7 main 合并后自动部署**：PR 合并进 `main` 后，对应的 Actions run 所有 job 成功，Pages 部署记录时间晚于该次 merge 时间，无需任何人工操作。
- **AC-8 线上首页可访问**：`https://shunquanwang.github.io/dev-flow-kit-demo/` 返回 200，页面不是白屏，包含首页标题、技术栈列表、Count 按钮与日历区块；页面视觉与本地 `npm run preview` 一致。
- **AC-9 线上静态资源全部成功**：用浏览器 Network 面板或 `curl -s -o /dev/null -w '%{http_code}'` 逐个检查首页引用的同源资源（入口 JS、CSS、`favicon.svg`），全部返回 200，路径均带 `/dev-flow-kit-demo/` 前缀，Console 无 404 或加载失败。
- **AC-10 线上交互可用**：线上页面点击 Count 按钮数字递增；日历显示当前日期时间且秒数递增；点击上一年/下一年、上一月/下一月、上一日/下一日，选中日期按预期变化且网格跟随切换。
- **AC-11 手动重跑可用**：在 Actions 中对 workflow 执行一次 “Run workflow”（`workflow_dispatch`），run 成功并产生新的 Pages 部署记录，站点仍 200。
- **AC-12 无越界改动**：`git diff --stat main...HEAD` 显示改动仅限新增 workflow、`vite.config.ts` 的 `base` 配置、README 部署小节与 `docs/req/5/`；`package.json` 依赖无新增；无 `dist/` 等构建产物被提交；`src/` 下无功能性改动（`git diff main -- src/` 为空或仅为不可豁免的 base 相关必要调整）。

## 约束与风险

- `.github/` 属于 `.devflow/project.yaml` 中的 `approval_required_paths`，涉及该目录的改动在合并前需要主人确认；本需求的 workflow 文件必然落在其中。
- Pages 未启用：若首次部署前 Source 不是 “GitHub Actions”，发布 job 会失败；这属于仓库设置问题，不是代码问题。
- Pages 发布后可能存在 CDN 缓存延迟（分钟级）；验收以 Actions 里的部署记录与稍后刷新结果为准。
- 若 `actions/configure-pages` 的自动启用不被接受，则首次上线依赖主人手动改一次设置，AC-7 以“启用后首次成功部署”为起点。
- Vite 8 对 Node 版本有下限要求；CI 中若使用过旧 Node 会导致构建失败，因此需固定 LTS 版本。
- 临时分支验证（AC-5/AC-6）会产生一次失败的 Actions run，属预期噪声，验收后应清理分支。

## 待确认问题

1. 站点形态是否确认用默认项目站点 `https://shunquanwang.github.io/dev-flow-kit-demo/`（不是 `https://shunquanwang.github.io/` 用户站点根，也不是自定义域名）？
2. Pages 启用方式：接受“实现阶段由主人在 Settings → Pages 把 Source 切为 GitHub Actions”，还是在 workflow 里用 `actions/configure-pages` 的启用能力自动开启？两种都能满足验收，但后者会改动仓库设置，需主人授权。
3. PR 阶段是否也要自动跑 lint/build 作为合并门禁（不部署）？当前默认只在 `push` 到 `main` 与 `workflow_dispatch` 时运行；如需 PR 门禁，请在 spec 确认时一并指定。
4. CI 是否固定 Node 22 LTS（写作 `22`）？还是希望固定到具体小版本（如 `22.20.0`）？
5. README 部署小节是否需要加部署状态徽章？默认不加，只写文字说明。
6. 是否可以接受深链 404（不做 SPA `404.html` 回退）？当前无客户端路由，默认不做。
7. 是否需要 PR 预览部署（每次 PR 生成临时站点）？默认不做，仅 main 部署。
8. 若首次上线必须由主人手动启用 Pages，AC-7/AC-8 以“启用后第一次成功部署”为验收起点，是否可接受？
