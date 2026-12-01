# P1B-DATA-ISOLATION — 运行数据隔离

## 一、结论

AgentNexus 与原版 Orca 的运行数据隔离点只有两个，且都已验证：

1. **userData 根不同** → 其下的一切（SQLite、profile、runtime 状态、daemon、
   会话记录、工作区索引、缓存、日志）天然独立。
2. **dev 身份不同**（P1-B 新增 env 门控）→ hook 端点命名空间与任务栏身份独立。

除显式 `--user-data-dir` / `ORCA_DEV_USER_DATA_PATH` 外，无需也不做任何路径重写。

## 二、userData 下的隔离物（全部随根目录走，逐一核对）

| 数据                      | 位置（相对 userData）                                                                                                                   | 独立性依据                                                                            |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| SQLite `profile-state.db` | `profiles/<id>/profile-state.db`（P1-A 只读核查实证）                                                                                   | 同根；`local-default` profile 与用户原数据共存于 `.local-data`，测试 profile 自建新库 |
| profile 索引              | `orca-profile-index.json`                                                                                                               | 同根                                                                                  |
| runtime 状态              | `orca-runtime.json`（`runtime-bootstrap.ts:42-46`，`PRIMARY_RUNTIME_METADATA_FILE`）                                                    | 同根；CLI status 按 userData 寻址（`status.ts`）                                      |
| daemon                    | `daemon/daemon-v67.{sock,token,pid}` + pipe `\\?\pipe\orca-terminal-host-v67-<sha256(runtimeDir)[0:12]>`（`daemon-spawner.ts:122-140`） | pipe 名含 runtimeDir 哈希，不同根必然不同 pipe；`orcad.lock` 同根                     |
| 会话/工作区记录           | `profiles/<id>/` 下文档库 + `worktreeMeta/lineage`                                                                                      | 同根                                                                                  |
| 文件缓存/日志             | `Cache/、GPUCache/、logs/、blob_storage` 等                                                                                             | 同根（P0/P1-B 启动落盘实证）                                                          |

`graph_not_ready / stale_bootstrap / not_running` 全部按 userData 划分
（`cli/runtime/status/status.ts`），不存在跨 profile 串扰。

## 三、验证记录（P1-B 实测，日志 `.p1b-verify.log`）

- 全新目录 `F:\AI_workspace\.p1b-nexus-data`（仓库外，避免污染）+ AgentNexus env 启动：
  35s+ 存活，`orca-runtime.json`（新 runtimeId/PID）落于测试根。
- daemon pipe 新增 `orca-terminal-host-v67-<新哈希>`，与用户现存实例 pipe 不同。
- `$env:APPDATA\orca` 条目数启动前后一致（零写入）。
- 退出：仅杀自有主进程 PID；复查 `CommandLine like *.p1b-nexus-data*` 的 electron 为 0；
  用户现存实例（`.local-data` 会话与验收测试会话）全程未触碰。
- 进程归属判定统一用 `CommandLine + PID + 启动时间`，不用进程名
  （`isProcessRunning` 仅为 legacy PID 观察，`runtime-pid-liveness.ts:1`）。

## 四、工作区根目录（原生复用，零代码改动）

- 设置项 `workspaceDir`（默认 `~/orca/workspaces`），设置页可改
  （`WorkspaceDirectorySetting.tsx`，支持相对/绝对路径），
  变更只预建新根 + 同步 watcher，不改写已有 checkout
  （`settings-update-side-effects.ts:102-108`）。
- 新 worktree 落点 = `computeWorkspacePath`（repo/设置/WSL 镜像规则），
  旧引用由 `workspaceDirHistory` + 建时布局快照保护，不被搬移
  （`settings-update.ts:259-265`，`ownership.ts:28-66`）。
- folder-workspace 路径由用户显式选择，与 `workspaceDir` 无关。
- P1-B 接受标准：测试 profile 中将 `workspaceDir` 指向
  `F:\AI_workspace\AgentNexus\.workspaces`，新建 worktree 落点验证（人工步骤，
  见 `docs/P1B-WINDOWS-TEST.md`）；已有 `.local-data` 的 workspaceDir 不动，
  不迁移、不重建。
