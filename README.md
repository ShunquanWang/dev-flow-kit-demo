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

## 部署

线上地址：<https://shunquanwang.github.io/dev-flow-kit-demo/>

站点部署在 GitHub Pages 的项目子路径下，构建与发布由 GitHub Actions 工作流 `.github/workflows/deploy-pages.yml` 完成：

- 自动部署：改动合并（push）到 `main` 后自动触发。步骤依次为 `npm ci` → `npm run lint` → `npm run build`，全部通过后才发布 `dist/`；任何一步失败都不会发布，线上停留在上一次成功部署。
- 手动触发：在仓库 Actions 页面选择左侧的 “Deploy to GitHub Pages”，点击右侧 “Run workflow” 并选择 `main` 分支。只有 `main` 分支的 run 会执行发布，其他分支手动触发只做校验、不部署。
- 触发条件与并发：`push` 到 `main` 与 `workflow_dispatch`。`main` 上的发布共用 `pages` 并发组，同一时间只保留一个发布，新触发的 run 会取消进行中的旧 run；其他分支的手动触发按各自分支使用独立的并发组，只做校验、不参与排队，因此既不会取消 `main` 的发布，也不会被 `main` 的发布取消（这些 run 的发布 job 仍因分支判定被跳过）。

查看结果与重跑：

- 在 Actions → “Deploy to GitHub Pages” 里查看每次 run 的 job 日志（`build` 校验与构建、`deploy` 发布），失败时点开对应步骤看报错。
- 需要重跑时，进入失败 run 的页面点 “Re-run all jobs”，或者按上面的方式重新 “Run workflow”。
- 发布记录（含时间与线上地址）可在仓库右侧 “Environments → github-pages” 查看。

首次上线前提：仓库 Settings → Pages → Build and deployment 的 Source 需选择 “GitHub Actions”（当前 Pages 尚未启用）。这一步是一次性的仓库设置，代码无法代劳；完成后下一次 `main` 上的 workflow 成功运行即会发布站点。

本地预览：因为生产构建使用子路径 `base`（`/dev-flow-kit-demo/`），`npm run dev` 与 `npm run preview` 请访问 <http://localhost:5173/dev-flow-kit-demo/> / <http://localhost:4173/dev-flow-kit-demo/>；访问根路径 `/` 会自动 302 跳转到子路径。
