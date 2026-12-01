# P2A-FEATURE-GAPS — 缺陷、限制与建议

## 一、Coordinator 机制的真实形态（本轮重点结论）

1. **存在可执行的 Coordinator 模式，但不是独立调度进程。**
   Coordinator = 绑定到某个 Run 的普通 agent 终端/会话
   （`run-binding.ts`：`bindRun` 写入 `coordinator_handle`）；Run 只是命名空间 + 信箱。
2. **谁拆 Task**：协调者模型自己拆（Orca 不提供自动任务分解算法）。
3. **谁选 Worker**：协调者调用 `worker-start --agent … --model … --effort …`；
   Orca 只校验合法性（`agent_unconfigured` 等），不替你决策。
4. **能否指定某模型当 Coordinator**：能——用该 agent 开启终端并执行 `run-create`。
5. **中途更换**：能——`run-use` 重绑 + `run-coordinator-handover` 转移未读邮件（有单测）。
6. **是否产生新模型会话**：每个 worker 是新会话；协调者换绑不新建其会话。
7. **上下文交接**：交接含 Run 元数据、未读邮件重指向、任务图；不包含协调者私有对话历史。
8. **Worker 完成如何回报**：`worker_done`/`send` 消息 + `worker-read`；协调者轮次消费。
9. **是否需要模型持续参与**：是——拆解、决策、汇总都靠协调者模型；Orca 不代为推理。
10. **循环与额度控制**：`maxConcurrent`（默认 4）、escalation 熔断（3 次）、
    `--keep-open`/`release` 生命周期、无自动无限重试。

**结论：多个终端窗口 ≠ 自动多 Agent 协作；真正的自动性来自协调者模型的决策，
Orca 提供原语、状态机与围栏。**

## 二、明确的能力缺口

| 缺口                     | 影响                                                | 是否可用现有配置解决             |
| ------------------------ | --------------------------------------------------- | -------------------------------- |
| 无自动任务分解器         | 需协调者模型拆解，质量取决于模型                    | 是（换更强协调者模型）           |
| 无自动代码审查门         | 审查需显式 `worker-start` 另一个 agent              | 是（如本轮计划的 OpenCode 审查） |
| Agent 自动选择           | `--agent` 必填，无缺省智能选择                      | 否（需功能开发）                 |
| OpenCode 计费不确定      | 无法保证零按量付费                                  | 是（用户把默认模型设为 free 档） |
| Antigravity CLI 缺失     | 无法实测 Q 项                                       | 是（用户安装 agy）               |
| 随包 CLI 启动器 exe 探测 | 已修，但仅探测应用目录两款 exe                      | 已修，无剩余动作                 |
| daemon-host 共享根       | 跨产品共用 `%LOCALAPPDATA%\Orca` 根（按 hash 隔离） | 后续品牌化可解决                 |
| 便携版启动 39s           | 每次全量解压                                        | 是（用解包版，已定 D-P1D-06）    |

## 三、建议（不在本轮实施）

1. 若产品需要“全自动拆解”，优先在**协调者提示词/技能**层做，而非新写调度器
   （Orca 的 `skill-guides/orchestration` 已覆盖监督环）。
2. OpenCode 免费档固定：提供产品级“默认免费模型”预设，避免误计费。
3. Antigravity：作为 P2A 后续项，安装 `agy` 后复测 Q 项。
4. 自动审查：以 `worker-start --spec "review …" --agent …` 组合实现，
   由协调者汇总，无需新架构。

## 四、未验证项（诚实标注）

- 真实双 Agent 协作（Stage 4）：BLOCKED（OpenCode 计费来源）
- UI 视觉/交互：由用户人工验收（本轮仅技术验证）
- Antigravity 运行时：BLOCKED（无 CLI）
- SSH/远程 host、Bots 真实触发、GitHub PR 实际写入：未在本轮实测（需账号/凭据）
