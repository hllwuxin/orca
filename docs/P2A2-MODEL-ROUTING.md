# P2A2-MODEL-ROUTING — 计费路由与 Coordinator 能力核查

基线：`agentnexus @ 30171f404f2`，分支 `feature/p2a-capability-audit`。
本轮**未执行任何真实模型调用**（0 次、0 token）；未输出任何凭据。

## 一、OpenCode 计费来源（不再以 `api` 类型推断）

本地事实（只读，未读取凭据值）：

- `~/.local/share/opencode/auth.json`：`agnes`、`opencode-go`，两条均为 `type=api`。
- `~/.local/share/opencode/account.json`：active 映射为
  `deepseek / opencode-go / agnes / gemma-4`，条目字段为 `id, serviceID, description, credential`。
- `~/.config/opencode/opencode.jsonc`：**没有全局 `model` 默认键**；
  自定义 provider 为 `agnes`、本地 `gemma-4`、`bonsai*`（本地/局域网端点）。
- `opencode models` 输出 46 个：`opencode/*`（含 `*-free` 免费档）与 `opencode-go/*`（Go 档）。

公开文档（opencode.ai/docs/go）确认：

- **OpenCode Go 是月订阅**（Go $10/月，Go Plus $40/月），用量从"月度额度"扣减，
  并非按 token 直接计费；5 小时/每周/每月三层限额，超限**默认阻断**。
- 只有在控制台开启 **Extra Usage** 时，超限部分才转按量（Console credit）计费。
- 免费模型（`opencode/*-free`）始终可用，即使额度用尽。

结论：

1. `api` 类型 ≠ 按量计费——它是订阅密钥（Go）或第三方兼容端点密钥（agnes）。
2. 存在**额外收费风险点**：若控制台已开启 Extra Usage，超限会转按量；本机无法只读确认该项。
3. 可控规避：把 OpenCode Worker 固定到 `opencode/*-free` 模型 → 无计费可能。

## 二、Codex 核查（0.172.0）

- 登录：`codex login status` → `Logged in using ChatGPT`。
- 环境：`OPENAI_API_KEY`、`ANTHROPIC_API_KEY` **均未设置** ⇒ 不会走 API 计费通道。
- **用户全局 Codex 配置含 `sandbox_mode="danger-full-access"`、`approval_policy="never"`、
  `model="gpt-6.1-terra"`、`model_reasoning_effort="high"`**（`~/.codex/config.toml`）。
  这是用户机器级现状；Orca 的 Ask 会在启动参数中显式覆盖为
  `-a on-request -s read-only -c approvals_reviewer="user"`，Chat 走 app-server `permissionPolicy`。
  ⇒ Orca 侧安全，但**任何绕过 Orca 直接运行 codex 的行为都会是全权限**，属用户级风险。
- 模型/强度：Orca 通过 `--model` 与 `-c model_reasoning_effort` 控制；缺省沿用 CLI 配置。

## 三、Orca 启动参数与模型锁定证据

- 终端 Ask 配方：`src/shared/agent-launch/permissions/codex-permission-policy.ts:54-61`。
- OpenCode 模型：`worker-opencode-model-preflight.ts` 要求
  `runtime.resolveOrchestrationAgentLauncher(agent)==='opencode'` 且主机探测通过；
  规范文本：**OpenCode 模型选择需要已有 worktree**（`worker-retry-launch-defaults.test.ts:492`）。
- 重试时 OpenCode 模型不会带到新建 worktree（同上测试 447/515/558）。
- 结论：可在**已存在的测试 worktree** 上为 OpenCode Worker 指定 `--model opencode/<free>`，
  该参数仅作用于本次 Worker，不写用户全局配置。

## 四、Coordinator 能力（源码结论）

| 问题                            | 结论                                                                     | 证据                               |
| ------------------------------- | ------------------------------------------------------------------------ | ---------------------------------- |
| Codex 能否当 Coordinator        | 能（任意 agent 终端 + `run-create`）                                     | `run-binding.ts` 绑定 caller 终端  |
| Coordinator 能否调 Codex Worker | 能（`worker-start --agent codex`）                                       | `worker-launch-handler.ts`         |
| 能否分别指定模型                | 能（`--model`/`--effort`，OpenCode 需已有 worktree）                     | `worker-launch-preferences.ts`     |
| 能否中途更换执行者              | 能（`worker-stop`/`worker-abandon` + `--retry-of` 或 `--terminal` 复用） | `recovery-and-cleanup.md`          |
| 多 Worker 顺序交接              | 能（Task `--deps` + `worker-start`）                                     | `orchestration-worker-specs.ts`    |
| 重试/循环限制                   | escalation 熔断 3 次；`maxConcurrent` 默认 4；无自动无限重试             | `coordinator-escalation-triage.ts` |
| 调用次数/上下文控制             | 无内建 token 上限；靠任务粒度 + 单回合 + `--keep-open` 控制              | 同上                               |

## 五、真实测试解锁判定：**BLOCKED（不是计费，而是审批）**

- 计费层已可满足：Codex=订阅；OpenCode 可固定免费模型 → 零按量费用。
- **剩余阻塞：Ask 审批边界。** 默认 Ask 下 Codex Worker 的写文件需要人工在 UI 批准；
  无人值守的自动化回合会停在审批处（这正是 P1-A 想要的行为）。
- 规则明确"不得为了测试绕过用户审批"，因此本轮**不执行**真实双 Agent 测试。

## 六、用户在场时的最小执行步骤（未执行）

```powershell
$env:ORCA_USER_DATA_PATH='F:\AI_workspace\.p2a-profile'
cd F:\AI_workspace\AgentNexus-P2A-Test
$cli='F:\AI_workspace\AgentNexus\out\cli\index.js'
node $cli project setup-existing-folder --path . # 把测试仓库登记到隔离 profile
node $cli orchestration run-create --objective "P2A dual-agent todo module"
node $cli orchestration task-create --spec "Add remove() and list() with unit tests"
node $cli orchestration worker-start --task <task_id> --agent codex --worktree current
# 在 AgentNexus UI 中批准 Codex 的写文件请求；用 worker-read 取回结果与 diff
node $cli orchestration worker-start --spec "Review the Codex diff, report issues" --agent opencode --worktree current --model opencode/deepseek-v4.1-flash-free
# 再次在 UI 中批准 OpenCode 的必要操作，最后汇总
```

预算：Codex 1 回合、OpenCode 1 回合、人工审批若干；无自动重试。

## 七、剩余风险

1. 若控制台开启 Extra Usage，Go 超限会转按量；使用 `*-free` 模型可完全规避。
2. 用户级 Codex 配置为 full-access/never —— 不经 Orca 直接运行时无审批保护（非本产品缺陷，但需告知）。
3. Coordinator 若也由模型担任，会额外产生模型回合；本轮方案用 CLI 驱动协调以控制成本。
4. Antigravity 仍缺 CLI，未纳入本轮。
