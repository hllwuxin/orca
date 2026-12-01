# P2B02-ANTIGRAVITY — Antigravity 总指挥接入实测

日期：2026-12-01。分支 `feature/p2a-capability-audit`（仅文档）。

## 一、纠正 P2A 的错误结论

P2A 曾判定"本机无 `agy`"，依据是 `Get-Command agy` 失败。**该结论错误**：

| 项                 | 实测                                                                                                        |
| ------------------ | ----------------------------------------------------------------------------------------------------------- |
| Antigravity 桌面版 | `C:\Users\Administrator\AppData\Local\Programs\antigravity\Antigravity.exe`                                 |
| CLI 二进制         | **`C:\Users\Administrator\AppData\Local\agy\bin\agy.exe`**（存在，只是未加入 PATH）                         |
| 版本               | `agy --version` → **1.5.20**                                                                                |
| 登录               | 启动横幅显示 `hllwuxin1@gmail.com (Google AI Pro)` ⇒ 订阅渠道                                               |
| 模型               | `Gemini 4 Neon (High)`                                                                                      |
| Orca 支持          | `tui-agent-config.ts:166` `detectCmd: 'agy'`；ACP 聊天走 `agy acp`；安装目录探测含 `%LOCALAPPDATA%\agy\bin` |
| Orca 能否发现      | **能**——即便不在 PATH，Orca 也成功拉起                                                                      |

结论：Antigravity **可以**被 AgentNexus 原生启动，凭 Google AI Pro 订阅运行，未使用独立 Gemini API Key。

## 二、真实启动记录（隔离 profile）

- 实例：`F:\AI_workspace\.p2b-profile`（WMI 脱离启动，app pid 13344，runtimeId `8eafee8f…`）
- 命令：`orca agent launch --agent antigravity --worktree path:…/p2b-coord --surface terminal --prompt "Read COORDINATOR.md …"`
- 结果：`ok: true`，终端 `term_7d239497-bf4b-495c-9ca3-88e8ee296cd4`
- 会话表现：已读 `COORDINATOR.md`，`Thought for 6.8s`，`Explored 2 files`，
  并尝试读取技能 `C:/Users/Administrator/.agents/skills/orchestration/SKILL.md`

## 三、当前阻塞：技能文件跨工作区读取审批（Ask，正常）

终端停在：

```
Read: C:/Users/Administrator/.agents/skills/orchestration/SKILL.md
Reason: outside workspace
Allow access to this file?
> 1. Yes, allow access
  2. Yes, and always allow non-workspace access
  3. No, deny access
```

这是 Antigravity 自身的文件访问审批（非 Orca 的 Agent 权限弹窗），必须由用户选择。
批准后它才能读编排技能并执行 `orca orchestration run-create`。

## 四、尚未发生（等审批后继续）

- Run / Task / Dispatch：无
- Codex Developer、OpenCode Reviewer：未启动
- 代码修改与测试：无

## 五、状态判定

- Antigravity 能否被启动：**PASS**（实测启动并进入推理）
- 能否担任 Coordinator：**进行中**（已读协调说明，等待技能访问审批）
- 端到端双 Worker 协作：**BLOCKED — 等待用户批准技能文件访问**

## 六、用户操作

打开 AgentNexus（隔离实例）→ 进入 `p2b-coord` 终端 → 在 `Allow access to this file?`
处选择 **`1. Yes, allow access`**（推荐，仅本次）或 `2`（永久允许非工作区访问）。

随后若出现 `orca orchestration run-create` 的命令审批，同样批准即可。
