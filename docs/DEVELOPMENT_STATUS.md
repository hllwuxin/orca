# DEVELOPMENT_STATUS — AgentNexus 开发状态

> P1-A 任务要求建档；`PROJECT_OVERVIEW.md` / `ARCHITECTURE.md` 尚不存在（P0 未建），
> 本文件先行记录可验证的状态，后续轮次再补全。

## P0（已完成，`agentnexus@319bbfa`，已推送）

- 空目录克隆 Fork，`origin` + `upstream`（落后上游 20 提交，零分叉）。
- `pnpm install` / `build:electron-vite` / `check:changed` 通过；抽查测试通过。
- 隔离启动验证：`--user-data-dir=F:\AI_workspace\AgentNexus\.local-data`，
  首启 35s+ 存活、干净重启 30s+ 存活、`%APPDATA%\orca` 未动。
- 交付：`P0-*.md` + `docs/UPSTREAM_SYNC.md`。

## P1-A（已合并至 `agentnexus`，合并提交 `d357e355eb6`）

- 缺陷：新鲜配置文件默认 Full Access（`default-global-settings.ts` 两处种子）。
- 修复：两处种子改为 `'ask'`；迁移逻辑、编排、CLI 安全配置均未动。
- 测试：新增安全边界回归 8 项；新+既有回归合并后复验 54/54；`check:changed` 28/28（P1-A 分支）。
- 验收：新 profile 截图确认 Ask；旧 profile（`local-default`，ask/ask/空覆盖/空参数文本）
  只读核查零改动，用户人工确认旧项目正常后合并。
- 报告：`docs/P1A-PERMISSION-AUDIT.md`、`docs/P1A-TEST-RESULT.md`。
- 不做：品牌修改、Runtime 重构、EXE 打包、上游合并。
