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
