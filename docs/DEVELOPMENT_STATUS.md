# DEVELOPMENT_STATUS — AgentNexus 开发状态

> P1-A 任务要求建档；`PROJECT_OVERVIEW.md` / `ARCHITECTURE.md` 尚不存在（P0 未建），
> 本文件先行记录可验证的状态，后续轮次再补全。
>
> 注：DECISIONS.md 曾出现 M-P1A-01 重复条目（P1-A 合并时编辑失误），P1-B 已清理。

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

## P1-D（`feature/p1d-windows-app`，构建完成待验收，未合并）

- 身份：构建期产品常量 `ORCA_PRODUCT_IDENTITY`（electron-vite define + d.ts，
  4 工程 typecheck 通过）；dev 分支 P1-B env 覆盖不受影响。
- 打包配置 `config/electron-builder.agentnexus.cjs`（继承基座全量，只覆盖身份/
  协议/publish/extraMetadata name+version/icon/便携 target）；全链路构建脚本
  `build:win-agentnexus`（`--no-ff` 式全量构建 exit 0，产物见下）。
- 三处运行时门控：窗口标题（P1-B 已有）、`orca://` 注册跳过、更新源跳过
  （抽取为 `updater-release-feed.ts` 独立模块）。
- 产物：`dist/AgentNexus-0.1.0-portable.exe`（237MB，内层 x64，
  ProductName/AgentNexus、版本 0.1.0、SHA 已记录）；`win-unpacked` 诊断版保留。
- 隔离验证：全新 profile 下 Ready/graph ready/`%APPDATA%\agentnexus` 独立落盘/
  独立 daemon pipe/`%APPDATA%\orca` 零改动/orca:// 未抢占/干净退出。
- 门禁：`check:changed` 55/55；报告 `docs/P1D-*.md`（4 份）。

## P1-C（已合并至 `agentnexus`，合并提交 `5c4ad4e1988`）

- 结论：10 步生命周期 + 8 项历史异常全部已有防护或属按设计行为，**零 Runtime 代码改动**。
- 受控验证：隔离 profile 三段式（Ready → 强杀 → stale_bootstrap → 重启 Ready+历史保留），
  方法论教训（dev userData 只认 `ORCA_DEV_USER_DATA_PATH`）已文档化。
- 遗留：CLI `isProcessRunning` 仅 `kill(pid,0)`（可诊断、不静默，不改，见 D-P1C-02）。
- 报告：`docs/P1C-*.md`（4 份）。

## P1-B（已合并至 `agentnexus`，合并提交 `fa6d48e05cd`）

- 身份：env 门控产品基座（`ORCA_DEV_APP_NAME` / `ORCA_DEV_APP_USER_MODEL_ID_BASE`），
  未设时与官方 Orca 行为一致；win32 调用点收拢 1 行；新增身份测试 5 项；
  验收追加窗口标题重断言（`main-window-controller.ts`）。
- 数据：userData 根隔离（显式 `--user-data-dir`），daemon pipe/runtime 状态随根独立；
  新 profile 实测 35s+ 存活、`%APPDATA%\orca` 零写入、干净退出。
- 工作区：原生 `workspaceDir` 复用，零代码改动；`worktree-logic` 10/10。
- 门禁：`check:changed` 32/32；报告 `docs/P1B-*.md`（4 份）。
- 不做：Coordinator/调度重构、付费 API、主界面重设计、全面品牌视觉、EXE 打包、Runtime 重构、上游合并。
