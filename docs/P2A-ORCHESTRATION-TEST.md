# P2A-ORCHESTRATION-TEST — 原生编排实测与真实协作判定

## 一、环境

- 二进制：`dist/win-unpacked/AgentNexus.exe`（人工验收通过的同一份，未重打包）
- 隔离 profile：`F:\AI_workspace\.p2a-profile`（`--user-data-dir`）
- 测试项目：`F:\AI_workspace\AgentNexus-P2A-Test`（独立 git 仓库，initial commit `88214cc`）
- 全程未触碰用户真实 profile 与原版 Orca；未调用模型。

## 二、Stage 3 实测（CLI，零模型调用）

日志：`.p2a-orchestration.log`。Runtime 进入 Ready 后执行：

| 步骤        | 命令                                                               | 结果                                                                    |
| ----------- | ------------------------------------------------------------------ | ----------------------------------------------------------------------- |
| 启动        | `AgentNexus.exe --user-data-dir=.p2a-profile`                      | `runtimeState ready` / `graphState ready`                               |
| 创建 Run    | `orca orchestration run-create --objective "P2A audit run" --json` | `{"ok":true,"runId":"run_c7927c91f9a8"}`                                |
| 列出 Run    | `run-list --json`                                                  | 新 Run + `run_legacy_local`（legacy 标记）                              |
| 创建 Task   | `task-create --spec "…" --json`                                    | `{"taskId":"task_5a64b29cc979","status":"ready"}`                       |
| Worker 校验 | `worker-start --spec noop --agent does-not-exist --json`           | `agent_unconfigured` + `orchestrationRequestId`（**在模型调用前失败**） |
| 决策门      | `gate-list --json`                                                 | `{"gates":[],"runId":"run_c7927c91f9a8"}`                               |
| Worker 列表 | `worker-list --json`                                               | 空列表，scope 正确绑定该 Run                                            |
| 收尾        | `orca status`                                                      | 仍 `ready`（无副作用）                                                  |

结论：Run/Task 数据层、Worker 前置校验、决策门与 Worker 作用域均 **TESTED**；
未知 agent 在派发前被拒，不会产生模型调用。

## 三、自动化证据（仓库内假 Worker / 状态机）

`pnpm test` 定向编排套件：**6 文件 52 项全过**，覆盖
`decision-gate-resolution`、`run-coordinator-handover`、
`workers/restart-resume`、`message-batch-atomicity`、`worker-chat-permission`。

## 四、真实双 Agent 协作（Stage 4）：BLOCKED

判定依据（任务 §6）：

1. **Codex**：`codex login status` → ChatGPT 订阅，无按量计费 ⇒ 可用。
2. **OpenCode**：`opencode auth list` → 两个 **api** 凭据（Agnes AI / OpenCode Go）。
   Orca 启动 OpenCode 时使用其自身配置的默认模型，**我们无法在不修改用户全局配置的前提下
   锁定到 `*-free` 模型**，因此无法确认“不触发额外按量付费”。
3. 任务约束明确：无法确认计费来源 → **停在前三阶段，不进行真实调用**。

因此 **未执行**任何真实模型回合；无 Token 消耗记录（0 次调用，0 token）。
不存在“伪造成功”的结论。

## 五、如要解锁 Stage 4 的最小条件

任一即可（由用户决定，不在本轮执行）：

- 在 OpenCode 中显式把默认模型设为 `opencode/*-free`（用户自行操作，不改仓库代码）；
- 或确认 OpenCode Go 订阅为固定费率、无按量计费；
- 或在隔离 profile 中把 worker 的 OpenCode 启动参数固定为免费模型（需要用户授权修改
  该测试 profile 的 agent 启动参数）。

满足后执行脚本（可复制，需在 AgentNexus 运行且已注册测试项目时使用）：

```powershell
$env:ORCA_USER_DATA_PATH='F:\AI_workspace\.p2a-profile'
cd F:\AI_workspace\AgentNexus-P2A-Test
node F:\AI_workspace\AgentNexus\out\cli\index.js orchestration run-create --objective "P2A dual-agent todo module"
node F:\AI_workspace\AgentNexus\out\cli\index.js orchestration task-create --spec "Add remove() and list() with unit tests"
node F:\AI_workspace\AgentNexus\out\cli\index.js orchestration worker-start --task <task_id> --agent codex --worktree current
# OpenCode 审查任务
node F:\AI_workspace\AgentNexus\out\cli\index.js orchestration worker-start --spec "Review the Codex diff and report findings" --agent opencode --worktree current
```
