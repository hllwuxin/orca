# DEVELOPMENT_STATUS — AgentNexus 开发状态

> P1-A 任务要求建档；`PROJECT_OVERVIEW.md` / `ARCHITECTURE.md` 尚不存在（P0 未建），
> 本文件先行记录可验证的状态，后续轮次再补全。

## P0（已完成，`agentnexus@319bbfa`，已推送）

- 空目录克隆 Fork，`origin` + `upstream`（落后上游 20 提交，零分叉）。
- `pnpm install` / `build:electron-vite` / `check:changed` 通过；抽查测试通过。
- 隔离启动验证：`--user-data-dir=F:\AI_workspace\AgentNexus\.local-data`，
  首启 35s+ 存活、干净重启 30s+ 存活、`%APPDATA%\orca` 未动。
- 交付：`P0-*.md` + `docs/UPSTREAM_SYNC.md`。

## P1-A（本轮，`feature/p1a-agent-permissions`，待验收未合入 `agentnexus`）

- 缺陷：新鲜配置文件默认 Full Access（`default-global-settings.ts` 两处种子）。
- 修复：两处种子改为 `'ask'`；迁移逻辑、编排、CLI 安全配置均未动。
- 测试：新增安全边界回归 8 项；既有回归 129 项；`check:changed` 28/28。
- 报告：`docs/P1A-PERMISSION-AUDIT.md`、`docs/P1A-TEST-RESULT.md`。
- 不做：品牌修改、Runtime 重构、EXE 打包、上游合并。
