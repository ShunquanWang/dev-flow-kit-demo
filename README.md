# dev-flow-kit-demo

React + TypeScript + Tailwind CSS + Vite 前端项目。

## 开发

```bash
npm install
npm run dev
```

## 常用命令

- `npm run dev`：启动开发服务器
- `npm run build`：类型检查并构建生产包
- `npm run preview`：预览生产构建
- `npm run lint`：运行 oxlint

## 回归检查

仓库没有单元测试框架，使用零依赖的 Node 检查脚本（需 Node ≥ 22.18）：

```bash
node scripts/check-calendar.mts    # 日历纯函数与日期规则
node scripts/check-render.mjs      # 日历网格静态渲染
node scripts/check-a11y-tree.mjs   # 日历可访问性树列语义
```

涉及日期/时区改动时，再加 `TZ=Pacific/Apia` 前缀各跑一遍。`.devflow/project.yaml` 的 `test` 命令已包含以上全部组合。

## 部署

线上地址：<https://shunquanwang.github.io/dev-flow-kit-demo/>

站点部署在 GitHub Pages 的项目子路径下，构建与发布由 GitHub Actions 工作流 `.github/workflows/deploy-pages.yml` 完成：

- 自动部署：改动合并（push）到 `main` 后自动触发。步骤依次为 `npm ci` → `npm run lint` → `npm run build`，全部通过后才发布 `dist/`；任何一步失败都不会发布，线上停留在上一次成功部署。
- 手动触发：在仓库 Actions 页面选择左侧的 “Deploy to GitHub Pages”，点击右侧 “Run workflow” 并选择 `main` 分支。只有 ref 大小写严格等于 `refs/heads/main` 的 run 会执行发布，其他分支手动触发只做校验、不部署。
- 触发条件与分支门禁：`push` 到 `main` 与 `workflow_dispatch`。`build` job 用 shell 的 `[ "$GITHUB_REF" = "refs/heads/main" ]` 做**大小写敏感**比较，把结果写入 job output，`deploy` job 只在该 output 为 `true` 时执行；因此 `refs/heads/MAIN` 之类的 ref 不会被当作 `main`，也绝不会通过 deploy 门禁。`on.push.branches: [main]` 的分支名匹配同样区分大小写（glob 字符类把 `a-z` 与 `A-Z` 分开定义），所以推到 `MAIN` 分支不会触发本 workflow，`MAIN` 只可能通过手动 `workflow_dispatch` 选到。
- 并发：并发锁挂在 **workflow 级**（`concurrency` 在 run 入队时立即生效），同一 `main` 的连续 push 不会并行构建——新 run 入队时直接取消仍在跑的旧 run（`cancel-in-progress: true`），只有最新一次 `main` 提交会走到发布，不会出现旧提交晚完成再把新版本覆盖回去。GitHub 官方文档说明并发组名称**大小写不敏感**（`prod` 与 `Prod` 视为同一组），所以组名不拼 `github.ref`，改为按事件区分：`push` 固定使用 `deploy-pages-main` 组；`workflow_dispatch` 可以是任意分支（含 `MAIN`），每次 run 用 `run_id` 生成独有组名，既不与 `deploy-pages-main` 同组，也不会取消 `main` 的部署、不会被 `main` 的部署取消。`deploy` job 另保留 job 级 `pages` 组（`cancel-in-progress: true`）作为发布阶段的第二把锁：只有通过门禁的 `main` run 才会走到 `deploy`，因此该组里同一时刻最多只有一个发布在跑。

查看结果与重跑：

- 在 Actions → “Deploy to GitHub Pages” 里查看每次 run 的 job 日志（`build` 校验与构建、`deploy` 发布），失败时点开对应步骤看报错。
- 需要重跑时，进入失败 run 的页面点 “Re-run all jobs”，或者按上面的方式重新 “Run workflow”。
- 发布记录（含时间与线上地址）可在仓库右侧 “Environments → github-pages” 查看。

首次上线前提：仓库 Settings → Pages → Build and deployment 的 Source 需选择 “GitHub Actions”（当前 Pages 尚未启用）。这一步是一次性的仓库设置，代码无法代劳；完成后下一次 `main` 上的 workflow 成功运行即会发布站点。

本地预览：因为生产构建使用子路径 `base`（`/dev-flow-kit-demo/`），`npm run dev` 与 `npm run preview` 请访问 <http://localhost:5173/dev-flow-kit-demo/> / <http://localhost:4173/dev-flow-kit-demo/>；访问根路径 `/` 会自动 302 跳转到子路径。
