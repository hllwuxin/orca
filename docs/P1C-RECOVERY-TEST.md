# P1C-RECOVERY-TEST — 受控运行验证与回归

分支：`feature/p1c-runtime-stability`。禁模型、禁付费调用、只动自有 PID；
用户现存实例全程只读观察、未触碰。

## 一、隔离 profile 三段式受控运行（证据 `.p1c-verify2.log`）

全新目录 `F:\AI_workspace\.p1c-runtime`（仓库外，事后已删），
双 env 对齐（`ORCA_DEV_USER_DATA_PATH` + `ORCA_USER_DATA_PATH`，缺一即跑偏，
见 §四教训）。

| 阶段         | `orca status` 结果                                                                                                                              | 判定                                   |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| 启动 40s 后  | `appRunning true / pid=36268（一致）/ runtimeState ready / reachable / runtimeId 73e0531d / graphState ready`                                   | PASS（Ready 可达）                     |
| 强杀主进程后 | `appRunning false / runtimeState stale_bootstrap / reachable false / graph not_running`                                                         | PASS（残留元数据被识别，不静默 Ready） |
| 重启 35s 后  | `ready / 新 runtimeId 468d606b（代际正确更新）/ graph ready`，`profile-state.db` 57KB、`orca-profile-index.json`、`orchestration.db` 1.1MB 均在 | PASS（恢复+历史保留）                  |
| 退出清理     | 仅杀自有 PID；`*.p1c-runtime*` electron 归零                                                                                                    | PASS                                   |

方法论教训（已文档化）：dev 启动的 userData **无条件**走
`configureDevUserDataPath`（`ORCA_DEV_USER_DATA_PATH` 或 `orca-dev` 兜底），
`--user-data-dir` 会被覆盖；CLI 侧只认 `ORCA_USER_DATA_PATH`。
首轮测试因只设后者而跑偏（应用跑在共享 `orca-dev`、CLI 查空目录），
已修正重跑；误建的空 `orca-dev`（无用户内容，今日新建）已定向清理。

## 二、回归（合并前最终跑，精确计数见提交时门禁）

- 身份 5 + P1-A 新鲜默认 8 + 权限三件套 + 工作区路径 10 + 迁移/cohort 12
- CLI 连接层（restart-wait/error-recovery/preflight/fence/framing）+ daemon 会话层
- `pnpm run check:changed` 全绿（含 typecheck 四工程与 max-lines 预算）

## 三、人工验收步骤（复制执行，需全新隔离目录）

```powershell
$td='F:\AI_workspace\.p1c-accept2'
$env:ORCA_BACKGROUND_LAUNCH='1'
$env:ORCA_DEV_USER_DATA_PATH=$td
$env:ORCA_USER_DATA_PATH=$td
$exe='F:\.pnpm-store\v11\links\@\electron\45.4.1\5427463f378d4ed0a990f1b0794b2cb2a6e37d9984c27c34e8903c8c322853ed\node_modules\electron\dist\electron.exe'
$p=Start-Process -FilePath $exe -ArgumentList 'F:\AI_workspace\AgentNexus\out\main\index.js',"--user-data-dir=$td" -WorkingDirectory 'F:\AI_workspace\AgentNexus' -PassThru
Start-Sleep -Seconds 40
node F:\AI_workspace\AgentNexus\out\cli\index.js status
# 预期：appRunning true / runtimeState ready / graphState ready
Stop-Process -Id $p.Id -Force
```

随后（同一 shell，env 保留）：`node .../out/cli/index.js status` 应为
`stale_bootstrap`；再次启动同命令应回到 `ready` 且历史文件仍在。
退出后按 `CommandLine like '*<目录名>*'` 查无残留（daemon 按设计滞留除外，
见 `docs/P1B-APP-IDENTITY.md` §七判定规则）。Agent 不代判通过。
