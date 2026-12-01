# P1A-TEST-RESULT — 自动测试结果

分支：`feature/p1a-agent-permissions`；门禁：`pnpm run check:changed` **28/28 通过**（含 format/lint/typecheck/ratchets/受影响测试）。

## 新增（安全边界回归，8 项）

`src/shared/agent-launch/permissions/fresh-install-permission-defaults.test.ts` — **8/8 通过**：
新鲜默认 ask（全局+legacy chat）、4 个 Agent（codex/claude/antigravity/opencode）终端与 Chat
解析为 ask、新鲜终端启动含 ask 旗且无 bypass 旗、显式 full-access 仍被尊重、
历史 bypass 文本迁移后保持 full-access（老用户行为不变）。

## 回归（全部通过，共 129 项既有）

| 套件                                                                      | 结果  |
| ------------------------------------------------------------------------- | ----- |
| `permissions/` + `startup/tui-agent-startup,resume`（6 文件）             | 42/42 |
| `terminal-settings-migrations` + `existing-profile-default-cohorts`       | 12/12 |
| worker start（receipt/retry-defaults/model-seed/chat-permission，4 文件） | 47/47 |
| `retained-worker-follow-up`（worker 权限继承）                            | 20/20 |
| worker start terminal-usage + selector-refusal                            | 8/8   |

注：`retained-worker-follow-up` 需用准确路径
`src/main/runtime/rpc/orchestration/callers/retained-worker-follow-up.test.ts`
（含 `methods/` 的路径不存在，"No test files found" 为调用失误，非失败）。

## 覆盖对照（任务 §七 12 项）

1 新 Agent 默认权限 ✓（新增） 2 继承全局 ✓（新增+既有）
3 单 Agent 覆盖 ✓（既有 permission-choice 语义 + 新增 resolve 断言）
4 设置持久化 ✓（migration/cohort 12 项） 5 新建 Chat ✓（permission-mode 解析链既有测试）
6 新建 Terminal ✓（startup 42 项 + 新增 argv 断言） 7 Worker Dispatch ✓（47+20 项）
8 旧会话恢复 ✓（resume-startup 既有 + 新增迁移保持断言）
9 危险参数拒绝/显式授权 ✓（antigravity 既有 + 新增双向断言）
10 不支持安全模式的 Agent ✓（opencode ACP 无 bypass 设计 + CLI 实证无此旗）
11 模型+权限组合 ✓（worker model-seed/receipt/terminal-usage 既有）
12 编排回归 ✓（上表 worker 相关 75 项）

## 未做

真实模型调用、真实收费审批、高权限 Agent 启动：均未执行（任务明确禁止）。
UI 渲染验证（设置页显示与真实启动一致性）留待用户人工测试（步骤见 `docs/HANDOFF.md`）。
