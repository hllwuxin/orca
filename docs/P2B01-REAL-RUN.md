# P2B01-REAL-RUN — 真实 Coordinator 执行记录

日期：2026-12-01。分支：`feature/p2a-capability-audit`（仅文档，未合并）。
本次**未消耗可计量的模型完成回合**；Codex 在首个 CLI 调用前即按规则停止。

## 一、环境与成功项

| 项                   | 实测                                                                                                          |
| -------------------- | ------------------------------------------------------------------------------------------------------------- |
| 隔离实例             | `F:\AI_workspace\.p2b-profile`（WMI 脱离启动，pid 28516，runtimeId `95453cfe…`），Runtime ready               |
| 测试仓库             | `F:\AI_workspace\AgentNexus-P2B-Test`，分支 `p2b01-base`                                                      |
| 项目登记             | `project setup-existing-folder` 成功（`github:p2b-local/p2b-test`）                                           |
| Coordinator Worktree | `C:\Users\Administrator\orca\workspaces\AgentNexus-P2B-Test\p2b-coord`（分支 `sang/p2b-coord`）               |
| Coordinator 会话     | Codex 0.172.0 终端 `term_aa0ccf66-7016-45c3-b9e1-d848f18cd994`（首启为 `term_8115c90f…`，因宿主会话超时重建） |
| 技能加载             | 已读 `COORDINATOR.md` + orchestration skill                                                                   |

## 二、阻塞点（两个，均在 Coordinator 首个 CLI 调用之前）

### B1. Codex 订阅额度接近耗尽（硬阻塞）

Codex 自身在会话内提示：

- `Heads up, you have less than 25% of your weekly limit left.`
- `Heads up, you have less than 10% of your 5h limit left.`
- 随后弹出降级建议：`Switch to gpt-6-luna for lower credit usage?`

按任务 §5「如无法保证调用预算，不执行真实测试」⇒ 不启动 Developer/Reviewer 回合。
（仍为 ChatGPT 订阅，非按量计费；但额度会中途耗尽，无法保证完整流程。）

### B2. Coordinator 沙箱为只读（需人工审批，属设计）

Codex 首个动作前判断：

> 当前文件系统沙箱为只读，而 run-create 需要创建协调运行记录，必须获得写入权限。
> 因此，待批准的操作：协调者执行 orca orchestration run-create…

首启会话中它实际尝试过一次，沙箱内返回
`runtime_access_denied (EPERM)`，随后请求脱离沙箱执行（Ask 审批）。

### 对照验证：`run-create` 在 Orca 终端内本身可用

用独立探针终端（同一 worktree、同一 profile）执行成功：

```
orca orchestration run-create --objective "probe" --json
{"ok":true,"result":{"runId":"run_f5286cbf82fb","objective":"probe"}}
```

⇒ 阻塞不是 Orca 能力缺陷，而是 ①Codex 额度 ②Coordinator 沙箱/审批边界。

## 三、已产生的记录

- 探针 Run：`run_f5286cbf82fb`（诊断用，非 Coordinator Run；未分派 Worker）
- Coordinator Run / Task / Dispatch：**无**（未越过首个 CLI 调用）
- Codex / OpenCode Worker：**未启动**
- 文件修改：无（测试仓库仅在 base 分支有 `COORDINATOR.md` 提交）

## 四、修复记录（执行过程中排除的假阻塞）

1. `Could not resolve a default base ref` → 需显式 `--base-branch`（无 remote 的独立仓库）。
2. `agent_session_operation_unknown` → 上述错误的连带表现 + 无法访问的占位 remote 触发 fetch 等待；
   移除 remote、显式基分支后 worktree 与 Codex 均正常启动。
3. 长驻 shell 超时把实例带走 → 改用 WMI `Win32_Process.Create` 脱离启动。

## 五、解锁所需的用户操作（按顺序）

1. **确认 Codex 额度**：等待 5 小时窗口重置，或明确接受剩余额度风险（当前 <10%）。
2. 打开 AgentNexus 窗口（托盘 → Open AgentNexus），进入 `p2b-coord` 终端：
   - 若停在模型降级提示，选择 `2. Keep current model`（不改全局模型）。
   - 若停在 `orca orchestration run-create` 审批，按 `1` 批准。
3. 之后每次审批（task-create、worker-start、写文件、OpenCode 审查）由你批准；
   我可继续推进并在每个审批点报告。

批准后我会回收：Run/Task/Dispatch ID、Codex diff、单元测试结果、OpenCode 审查结论。

## 六、状态判定

- 协调者真实完成两次分派与汇总：**未发生**
- 当前判定：**BLOCKED — 预算（Codex 额度）+ 人工审批边界**
- 阻塞位置：Coordinator 第 1 条命令 `orca orchestration run-create` 之前
- 是否 Orca 缺陷：否（探针验证 CLI 与编排原语可用）
