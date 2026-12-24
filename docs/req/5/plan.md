risk: high

# 需求 #5 部署到 GitHub Pages — Plan

- Issue：https://github.com/ShunquanWang/dev-flow-kit-demo/issues/5
- Spec：`docs/req/5/spec.md`（commit `fdb96ef`，主人已确认，`ui: false`）
- 基准分支：`main`（基线 `b3bbd2f`），工作分支：`ShunquanWang/req-5`
- 实现代理：claude；评审代理：codex（见 `.devflow/project.yaml`）
- 已确认的默认假设：默认项目站点 `https://shunquanwang.github.io/dev-flow-kit-demo/`；Pages Source 由主人在 Settings → Pages 手动切到 “GitHub Actions”；不做 PR 阶段 lint/build 门禁，仅 `push main` 与 `workflow_dispatch`；Node 22（写作 `22`）；README 不加徽章；接受深链 404，不做 PR 预览；AC-7/AC-8 以 Pages 启用后首次成功部署为起点。

## 风险判定

`risk: high`。按 skill 规则，改动落在 `.devflow/project.yaml` 的 `approval_required_paths`（`migrations/`、`auth/`、`.github/`）即判 high；本需求必须新增 `.github/workflows/deploy-pages.yml`，确定性命中。因此**合并前需要主人对 `.github/` 改动做显式确认**，评审也要按高风险面检查。

判定为 high 的具体风险面（而不是形式上的目录命中）：

1. **线上白屏风险**：`base` 写错（拼写、大小写、少斜杠）会让 `dist/index.html` 引用不存在的路径，所有访问者看到空白页，而本地 `dev` 可能仍然正常，容易漏检。
2. **仓库设置依赖**：Pages 当前未启用（今天复核 `gh api repos/ShunquanWang/dev-flow-kit-demo/pages` 仍返回 404，workflow 数量 0，`main` 无分支保护），首次部署是否成功取决于主人提前把 Source 切成 “GitHub Actions”，代码无法自证。
3. **权限面**：`pages: write` + `id-token: write` 是发布类权限，workflow 里任何越权动作（例如自动开启 Pages 改仓库设置）都会被放大，必须把权限与动作范围收到最小。

其余改动本身风险低：无数据迁移、无权限模型变更、无对外接口契约变更、不新增依赖。缓解手段：AC-2/AC-3 在合并前用本地构建与预览证明子路径可用；AC-4 静态逐项核对 workflow；AC-5/AC-6 用临时分支证明“失败不发布”和“非 main 不发布”；回滚方案见末节。

## 方案概述

一句话：给 Vite 加一行静态 `base`、新增一个两 job 的官方 Pages 部署 workflow、README 补部署小节。不改业务代码，不改 `index.html`，不新增依赖。

关键设计取舍与实测依据（均在本 worktree 今天验证过）：

1. **静态 `base`，不用按 `command` 条件注入。**
   - `vite build --base=/dev-flow-kit-demo/` 实测：`dist/index.html` 的同源引用被重写为 `/dev-flow-kit-demo/favicon.svg`、`/dev-flow-kit-demo/assets/index-*.js`、`/dev-flow-kit-demo/assets/index-*.css`，`dist/` 含 `favicon.svg` 与 `assets/`。
   - base 生效时 `vite`(dev) 与 `vite preview` 实测：`/dev-flow-kit-demo/` 返回 200，`/` 返回 302 跳转到子路径，子路径下的 favicon / JS / CSS 全部 200。
   - 实测 `vite preview` 解析配置时的 env 是 `{"mode":"production","command":"serve","isPreview":true}`，即 `command === 'build'` 的条件注入会让 preview 退回 `/` 前缀，必须再额外处理 `isPreview` 分支——多一处易错逻辑。静态 base 只有一行，dev / build / preview 语义统一。
   - 代价（可接受、写进 README）：本地开发地址变为 `http://localhost:5173/dev-flow-kit-demo/`，访问 `/` 会自动 302 过去。
2. **不改 `index.html` 的绝对路径。** Vite 构建期会把 `/favicon.svg`、`/src/main.tsx` 按 base 重写；手工改成相对或前缀路径反而与 base 叠加，可能双重前缀。今天已复核重写结果正确，`index.html` 保持原样。
3. **单一 workflow 文件、两个 job（`build` + `deploy`）。** `build` 负责安装 / lint / 构建 / 上传产物；`deploy` 只做 `deploy-pages`，通过 `needs: build` 与 `if` 分支判定两层保证只在“main 且校验通过”时发布。这样 AC-5 与 AC-6 各由一层确定性机制覆盖，Actions UI 里 job 语义也清晰。
4. **不自动开启 Pages。** `actions/configure-pages` 只用默认参数（读取站点信息并配合上传），不传 `enablement: true`；Source 切换由主人在合并前手动完成。理由：workflow 自带管理员权限去改仓库设置超出本需求范围，且默认假设就是手动切。
5. **失败即不发布，不吞错。** 不用 `continue-on-error`，不在 lint/build 失败时继续上传；任何失败都让线上停在上一次成功部署。

## 改哪些文件（按实施顺序）

1. **`vite.config.ts`（修改，+1 行）** — 在 `defineConfig({` 对象里、`plugins` 之前加 `base: '/dev-flow-kit-demo/',`。不新增 import，不动 plugins。
2. **`.github/workflows/deploy-pages.yml`（新增，约 55–70 行）** — 命中 `approval_required_paths`，合并前需主人确认。内容结构：
   - `name: Deploy to GitHub Pages`。
   - `on:` → `push: branches: [main]`；`workflow_dispatch:`（无入参，保持最小）。
   - workflow 级 `permissions:` → `contents: read`、`pages: write`、`id-token: write`（job 级不重复声明，避免权限扩散）。
   - workflow 级 `concurrency:` → `group: pages`、`cancel-in-progress: true`（同一时间只有一个 Pages 部署，新 run 取消旧 run）。
   - job `build`（`runs-on: ubuntu-latest`）：`actions/checkout@v4` → `actions/setup-node@v4`（`node-version: 22`、`cache: npm`，用 `package-lock.json`）→ `npm ci` → `npm run lint` → `npm run build` → `actions/configure-pages@v5`（不传 enablement）→ `actions/upload-pages-artifact@v3`（`path: dist`）。
   - job `deploy`：`needs: build`；`if: github.ref == 'refs/heads/main'`；`environment: { name: github-pages, url: ${{ steps.deployment.outputs.page_url }} }`；`runs-on: ubuntu-latest`；单步 `actions/deploy-pages@v4`（`id: deployment`）。
   - 所有 action 固定当前 major（v3/v4/v5），不写 `@main`，不引入第三方 action；实施时若某 major 已废弃，只升 major、不改语义。
3. **`README.md`（修改，+1 节）** — 新增 `## 部署`：线上地址、自动触发（merge 到 `main`）、手动触发（Actions → Deploy to GitHub Pages → Run workflow）、在哪里看部署日志 / 如何重跑、首次上线前提（Settings → Pages → Source 选 “GitHub Actions”）、本地按子路径访问（`/dev-flow-kit-demo/`，访问 `/` 会 302）。不加徽章。

**不修改**：`package.json`、`package-lock.json`、`index.html`、`src/**`、`.devflow/project.yaml`、`.gitignore`、`scripts/**`。

## 状态与边界处理

| 场景 | 期望行为 | 覆盖 AC |
| --- | --- | --- |
| push 到 `main` 且校验通过 | `build` 成功 → `deploy` 执行 → 产生新部署 | AC-7 / AC-8 |
| push 到 `main` 但 lint 或 tsc 失败 | `build` 失败 → `deploy` 因 `needs` 未满足而 skipped，线上不变 | AC-5 |
| `workflow_dispatch` 在 `main` | 与 push 相同路径，产生新部署 | AC-11 |
| `workflow_dispatch` 在非 `main` 分支 | `build` 可成功 → `deploy` 被 `if` 判定 skipped，无 Pages 部署 | AC-6 |
| PR / 其他分支 push | workflow 无 `pull_request` 事件，完全不触发 | AC-12（无额外噪声） |
| Pages 未启用就首次部署 | `configure-pages` / `deploy-pages` 报错，`build` 仍成功；属设置问题 | 合并前主人先切 Source |
| 连续两次 push `main` | `concurrency` 取消旧 run，只有最后一次部署成功 | AC-7 |
| 深链 `/dev-flow-kit-demo/foo` | 404（无 SPA 回退，spec 明确不做） | 已知限制 |
| 本地 dev / preview | `/dev-flow-kit-demo/` 200，`/` 302 跳转 | AC-3 |

权限与安全：workflow 的 token 权限仅 `contents: read` + `pages: write` + `id-token: write`；不使用 `pull_request_target`；不打印任何 secret；`configure-pages` 不开启 enablement，所以 workflow 不会改动仓库设置。

## 验收：每条 AC 怎么证明

验证工具：本地 `npm`（本机 `node v22.20.0` / `npm 10.9.3`，与 CI 的 Node 22 对齐）、`git`、`gh`（本机 2.48.0）、浏览器。分三段：**A 本地（合并前必须全绿）**、**B 合并后线上**、**C 合并后临时分支负向验证**。

### A. 合并前（本地）

| AC | 证明方式 |
| --- | --- |
| AC-1 | 在 worktree 根目录依次执行 `npm ci && npm run lint && npm run build`，三条退出码均为 0；先 `rm -rf dist` 再跑，确认是干净构建；输出中无新增 oxlint 告警 / TypeScript 报错 |
| AC-2 | `npm run build` 后执行 `grep -o -e 'src="[^"]*"' -e 'href="[^"]*"' dist/index.html`，逐条核对：同源引用只有 `/dev-flow-kit-demo/favicon.svg`、`/dev-flow-kit-demo/assets/index-*.js`、`/dev-flow-kit-demo/assets/index-*.css`（其余是 `https://fonts.*` 外链）。旧形式断言为 0，三条独立固定串命令分别执行并确认输出 `0`：`grep -Fc 'src="/src/main.tsx"' dist/index.html`、`grep -Fc 'href="/favicon.svg"' dist/index.html`、`grep -Fc '="/assets/' dist/index.html`；再用 `ls dist/favicon.svg dist/assets/*.js dist/assets/*.css` 确认三者都存在（今天已用 `--base` 覆盖预验证过这组断言） |
| AC-3 | `npm run build && npm run preview`，然后 `curl -s -o /dev/null -w '%{http_code}' http://localhost:4173/dev-flow-kit-demo/` 得 200；对上一步三个同源资源逐个 curl 得 200；浏览器打开该子路径，Console 无报错，页面渲染出标题、4 项技术栈、Count 按钮、日历区块（今天已在 base 生效的 preview 上跑过：子路径 200、favicon/JS/CSS 200、`/` 302） |
| AC-4 | 静态核对（合并前唯一可做的）：`test -f .github/workflows/deploy-pages.yml`；再逐条 grep 断言——`branches: [main]`、`workflow_dispatch`、`pages: write`、`id-token: write`、`environment: github-pages`、`concurrency`、`cancel-in-progress: true`、`needs: build`、`if: github.ref == 'refs/heads/main'`、`actions/deploy-pages@`、`path: dist`。合并后再用 `gh workflow list` / `gh workflow view deploy-pages.yml --yaml` 确认 GitHub 已接受并注册 |

### B / C. 合并后（线上与负向验证）

| AC | 证明方式 |
| --- | --- |
| AC-5 | 操作前先 `curl -s -o /tmp/site-before.html https://shunquanwang.github.io/dev-flow-kit-demo/` 并 `shasum /tmp/site-before.html`，记下基线合并后的部署条数 `gh api repos/ShunquanWang/dev-flow-kit-demo/deployments --jq 'length'`。从 `main` 拉临时分支 `verify/req5-fail`，在 `src/App.tsx` 注入一个确定的 TypeScript 错误（如 `const broken: string = 1`），提交并 push；`gh workflow run deploy-pages.yml --ref verify/req5-fail`；用 `gh run list --branch verify/req5-fail` 取 run id，再 `gh run view <run-id> --json jobs --jq '.jobs[].name'` 与 `gh run view <run-id> --json jobs --jq '.jobs[].conclusion'` 确认 `build`=failure、`deploy`=skipped；重新 `curl` 到 `/tmp/site-after.html` 比对 `shasum` 不变，`deployments` 条数不变；随后 `git push origin --delete verify/req5-fail` 删除分支并丢弃本地改动 |
| AC-6 | 从 `main` 再拉 `verify/req5-noop`，用 `git commit --allow-empty` 或不影响构建的注释改动，push 后 `gh workflow run deploy-pages.yml --ref verify/req5-noop`；确认该 run 的 `build`=success、`deploy`=skipped（唯一原因是 `if` 分支判定）；`deployments` 数量不变、站点摘要不变；删除临时分支 |
| AC-7 | 合并 PR 进 `main` 后：`gh run list --branch main --limit 1` 显示结论 success；`gh api repos/ShunquanWang/dev-flow-kit-demo/deployments --jq '.[0].created_at'` 晚于 `gh api repos/ShunquanWang/dev-flow-kit-demo/commits/main --jq '.commit.committer.date'`；`gh api repos/ShunquanWang/dev-flow-kit-demo/pages` 由 404 变为含 `html_url`；全过程无人工触发 |
| AC-8 | `curl -s https://shunquanwang.github.io/dev-flow-kit-demo/` 返回 200，正文含首页标题 `React + TypeScript + Tailwind + Vite`、4 项技术栈文案、`Count is` 按钮与日历区块文案；浏览器打开非白屏，与本地 `npm run preview` 子路径截图对照一致 |
| AC-9 | 从线上 `index.html` 抓出三个同源 URL，逐个 `curl -s -o /dev/null -w '%{http_code}'` 得 200；路径均以 `/dev-flow-kit-demo/` 开头；浏览器 Network 无红色、Console 无 404 |
| AC-10 | 浏览器在线上页面：点 Count 数字递增；日历的实时时间秒数递增；点「上一年 / 下一年 / 上一月 / 下一月 / 上一日 / 下一日」，选中日期与月度网格按预期切换 |
| AC-11 | `gh workflow run deploy-pages.yml --ref main`（或 Actions UI 的 Run workflow）；run 成功；`gh api repos/.../deployments` 新增一条且创建时间晚于触发时刻；站点仍 200 |
| AC-12 | `git diff --stat main...ShunquanWang/req-5` 只出现 `vite.config.ts`、`.github/workflows/deploy-pages.yml`、`README.md`、`docs/req/5/plan.md`（及 spec 提交）；`git diff main -- src/ index.html package.json package-lock.json .devflow .gitignore` 输出为空；`test -z "$(git ls-files dist)"` 退出码 0；`package.json` 的 dependencies / devDependencies 无变化 |

## 实施与验收顺序（有强依赖，别乱序）

1. 改 `vite.config.ts` → 立刻做 AC-2 / AC-3（尽早暴露 base 问题，避免和 workflow 混在一起排查）。
2. 新增 workflow → AC-4 静态断言。
3. 补 README 部署小节。
4. AC-1 全绿 → 提交（实现阶段 commit 只含这 3 个文件，本 plan 单独提交）。
5. **合并前主人动作**：Settings → Pages → Source 选 “GitHub Actions”；同时对 `.github/` 改动做合并确认（approval_required_paths）。
6. 开 PR → 合并 → AC-7 / AC-8 / AC-9 / AC-10。
7. 合并后做 AC-5 / AC-6：GitHub 只允许对“已存在于默认分支”的 workflow 做 `workflow_dispatch`，所以负向验证必须排在合并之后，临时分支要基于合并后的 `main` 创建（保证分支上也有 workflow 文件）。
8. AC-11 手动重跑 → AC-12 收尾核对。

## 回滚

- 代码回滚：revert 三个改动 commit；Pages 仍会发布 revert 后的产物，站点不会因 revert 直接空白。
- 若 base 写错导致线上白屏：只 revert / 修正 `vite.config.ts` 的单行 `base`，workflow 无需改动。
- 若 workflow 反复失败且需要临时止血：在 Actions 里 Disable workflow（不改代码），线上停留在上一次成功部署。

## 不做的事

- 不自动开启 Pages、不调用 GitHub API 改仓库设置、不申请管理员权限。
- 不做 PR 门禁与 PR 预览部署、不做自定义域名 / HTTPS 配置、不做 `404.html` 深链回退。
- 不新增 npm 依赖、不引入测试框架、不改 `build` / `lint` 命令、不把 `scripts/` 下检查脚本纳入 CI。
- 不改首页 UI / 文案 / 交互（`ui: false`），不改 `index.html`、`src/**`。
- 不提交 `dist/` 或其他构建产物，不改 `.gitignore`；README 不加部署徽章。
