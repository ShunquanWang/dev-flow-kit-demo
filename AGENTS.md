# AGENTS.md

## 目录结构
- `README.md`：项目说明（Demo project for the development workflow kit）。
- `.devflow/project.yaml`：devflow 流程配置。
- `orca.yaml`：Orca worktree / agent 配置。

## 架构约束
当前仓库只有说明与流程配置文件，没有业务代码，没有可从代码中确认的架构约束。

## 测试方式
仓库没有源代码、构建配置、CI 配置或依赖清单，test/lint/build 命令都不存在，
`.devflow/project.yaml` 的 `commands` 为空。新增代码和命令后请同步补充 `project.yaml` 与本文件。
