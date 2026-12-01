# P2A-AGENT-INTEGRATION — 本机 Agent CLI 核验（只读）

日期：2026-12-01。未输出任何 Token/凭据；未登录或登出。

## Codex

| 项              | 实测                                                                                                                                                                       |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 可执行          | `codex`（npm 全局 `@openai/codex`）                                                                                                                                        |
| 版本            | `codex-cli 0.172.0`                                                                                                                                                        |
| 登录状态        | `codex login status` → `Logged in using ChatGPT`（订阅制，无按量计费）                                                                                                     |
| 模型            | CLI 通过 `-m/--model` 指定；Orca 用不透明 provider model id 透传                                                                                                           |
| 推理强度        | CLI 无独立 `--effort`；Orca 侧为 `-c model_reasoning_effort=…`（`agent-session-option-catalog-claude-codex.ts:187-190`）                                                   |
| Orca 传入参数   | Terminal Ask：`-a on-request -s read-only -c approvals_reviewer="user"`（`codex-permission-policy.ts:54-61`）；Chat：app-server + RPC `permissionPolicy`（不带 bypass 旗） |
| Ask 是否生效    | 是；P1-A 单测锁定，模板中 Ask 配方与 YOLO 分表                                                                                                                             |
| Chat / Terminal | 均可用（源码路径 `src/main/codex/structured/*`、TUI 启动表）                                                                                                               |
| 真实调用        | **本轮未执行**（见 P2A-ORCHESTRATION-TEST 的计费判定）                                                                                                                     |

## OpenCode

| 项              | 实测                                                                                                  |
| --------------- | ----------------------------------------------------------------------------------------------------- |
| 可执行          | `opencode`（npm 全局 `opencode-ai`）                                                                  |
| 版本            | `1.19.6`                                                                                              |
| 凭据            | 2 credentials：`Agnes AI (api)`、`OpenCode Go (api)`；文件位置仅显示路径，未读取内容                  |
| 模型            | 46 个（`opencode/*-free` 免费档与 `opencode-go/*` 计划档）                                            |
| 权限机制        | TUI 无 bypass 旗（`--dangerously-skip-permissions` 被清洗）；ACP 逐请求审批，full-access 仅自动答请求 |
| Chat / Terminal | 均可用（`src/main/opencode/*`、`acp-launch-registry.ts`）                                             |
| 模型回退        | 由 OpenCode 自身配置决定；Orca 不代选、不回退                                                         |
| 真实调用        | **未执行**：凭据为 API key，无法确认不触发按量付费（任务 §6 约束）                                    |

## Antigravity

| 项               | 实测                                                                                                            |
| ---------------- | --------------------------------------------------------------------------------------------------------------- |
| `agy` 是否存在   | **否**（`Get-Command agy` 无结果）                                                                              |
| 版本/帮助        | 无法取得                                                                                                        |
| 登录状态         | 无从检查（CLI 缺失）；仅 UI 已登录的证据不予采纳                                                                |
| Orca 支持度      | 代码支持（`src/main/antigravity/*`，ACP + `--mode auto` 映射；`--dangerously-skip-permissions` 仅 full-access） |
| 可作 Worker      | 理论可（`--agent antigravity`），**本机不可验证**                                                               |
| 可作 Coordinator | 理论可（任意 TUI agent 可当协调者），**本机不可验证**                                                           |

## 结论

- Codex 与 OpenCode 的 CLI 层均就绪，Orca 侧启动/权限映射有源码与单测支撑。
- Antigravity 处于 **BLOCKED（缺少 CLI）**：不能因为 UI 已登录就宣称调用可用。
- 真实模型协作的阻塞点不在 Orca，而在 **OpenCode 计费来源不确定**。
