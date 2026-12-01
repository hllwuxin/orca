# P1A-PERMISSION-AUDIT — Agent 权限安全核查与修复

分支：`feature/p1a-agent-permissions`（自 `agentnexus@319bbfa`）
范围：只读调查 + 最小修复；未动 CLI 全局安全配置，未建独立权限系统，未碰 Run/Task/Worker 编排。

## 一、原生权限机制（实际源码）

类型：`AgentPermissionChoice = 'own' | 'ask' | 'accept-edits' | 'auto' | 'full-access'`
（`src/shared/agent-launch/permissions/tui-agent-permission-choice.ts:12-20`；
`own` = 不加旗，走 Agent 自身配置）。

- 全局默认 key：`agentPermissionDefault`；单 Agent 覆盖 key：`agentPermissionOverrides`
  （同文件 `:22-28`）；读取 `resolveAgentPermission`（`:115-126`）：覆盖命中即用，
  否则全局，否则 `'own'`。
- Ask 配方（与 YOLO 完全分表）：
  `ASK_TUI_AGENT_ARGS = { claude: '--permission-mode default', codex: '-a on-request -s read-only -c approvals_reviewer=user', ... }`
  （同文件 `:34-40`）；`AUTO`/`YOLO` 见 `tui-agent-permissions.ts:6-49`。
- 注入规则 `agentPermissionArgsForLaunch`（`agent-permission-args.ts:274-284`）：
  `own` → `''`；用户原文已带权限旗 → `null`（不重复注入）；否则按 choice 配方注入。
- 持久化：renderer `AgentLaunchSettingsSection` → `window.api.settings` → main `profile-state`
  （SQLite `profiles/<id>/profile-state.db`）；设置即时写、无重启要求，
  新会话/下条消息生效（`NativeChatPermissionModePicker.tsx:149-155` 文案实证）。
- Codex 三档（`codex-permission-policy.ts:20-46`）：
  Ask `{on-request, read-only, reviewer user}` / Auto `{on-request, workspace-write, auto_review}` /
  Full `{never, danger-full-access}`；不支持的模式回落 Ask，永不回落 Full（`:42-46`）。
- Chat（structured）：Codex 走 app-server RPC `permissionPolicy`，
  用户 CLI 权限旗（`--dangerously-bypass-approvals-and-sandbox/--yolo/-a/-s/-c` 权限 key）全部丢弃
  （`codex-structured-launch-args.ts:30-42,68-110`）；Claude Ask → `permissionMode: default`，
  仅显式 Full 才带 `extraArgs: {'dangerously-skip-permissions': null}`
  （`claude-structured-permission-options.ts:24-34`）。
- Worker：coordinator 的 `own`/pending 权限快照降为 ask（`worker-chat-permission.ts:17-45`）；
  跨 agent 不继承 `own`（`worker-placement-topology.ts:127-136`）。
- 恢复：Codex resume 主动丢弃已记录权限旗（`tui-agent-resume-startup.ts:58-63`），防覆盖会话内降级；
  仅 Claude 上报 `bypassPermissions` 的 provider 会话回填 YOLO（`resume-launch-recipe.ts:10-27`），
  属实际会话状态还原，非程序注入。
- 旧配置迁移 `migrateAgentPermissionChoice`（`tui-agent-permission-lift.ts:103-178`）：
  lifting 存储文本 → 取最常见 choice 为全局默认、其余进覆盖；已有显式选择原样保留。
  **本次未动。**

## 二、发现的实际缺陷（当前源码有，非旧报告臆测）

**D1：新鲜配置文件默认 Full Access（唯一系统性漏洞，已修）。**
`src/shared/settings/default-global-settings.ts:176`（`nativeChatPermissionMode`）与
`:275`（`agentPermissionDefault`）均为 `'full-access'`。后果：新用户/新 profile 的
终端启动注入 YOLO 旗（经 `projectAgentLaunchProfile` legacy 回退 `YOLO_TUI_AGENT_ARGS`），
Chat 以 full-access 发布给旧客户端。新用户从未做过任何选择即运行在最高权限。
现有防护（配方分表、清洗、resume 丢弃、worker 降级）全部只在"已转换为 typed choice 之后"
生效，挡不住这个种子值。

**D2（连带，非独立缺陷）：onboarding 跳过即继承 D1。**
`onboardingChatPermissionSetting`（`use-onboarding-flow-persistence.ts:44-52`）
仅在用户显式拨动后写入 ask/full-access；跳过 onboarding 的用户停留在种子 full-access。

未发现"用户选 Ask、程序注入 bypass"：Ask 与 YOLO 分表、用户原文优先（返回 null 不注入）、
Chat 丢弃 bypass 旗、resume 丢弃记录旗，均为反向防范（证据见上）。

## 三、修复（2 行，行为仅影响新鲜 profile）

`src/shared/settings/default-global-settings.ts`：
`nativeChatPermissionMode: 'full-access'` → `'ask'`；
`agentPermissionDefault: 'full-access'` → `'ask'`。

- 老用户：迁移逻辑未动，存储的 full-access/覆盖/原文全部保留，来访行为不变。
- 新用户：终端按 Ask 配方启动（Codex `-a on-request -s read-only -c approvals_reviewer=user`，
  本机 Codex CLI 已核验三旗合法有效），Chat 新会话 ask，WSL 新 Host 经种子同步为 ask。
- 用户仍可在设置页显式选择 Full Access（仍注入 bypass 旗，但出自明确选择）。
- `projectAgentLaunchProfile` 的 legacy YOLO 回退刻意未动：迁移后不可达，动它会改变
  未迁移历史路径行为，超出最小修复范围（见 `docs/DECISIONS.md` D-P1A-03）。

## 四、Codex 专项核查结论（§六）

- `-a on-request`：模型自行决定何时请求审批（本机 `codex --help` 实证，合法）。
- `-s read-only`：最严格沙盒；正是它让"每次编辑必问"成立（交互 CLI 只有 on-request/never
  两档，靠 read-only 补 edit 审批——源码注释 `codex-permission-policy.ts:48-53` 已写明设计意图，
  与本机 CLI 行为一致）。
- `-c approvals_reviewer=user`：人类复核（`codex-subagent-reviewer.ts:13`）。
- 若 read-only 导致正常开发审批频繁：原生提供 Auto 档
  （`--approve-for-me` / workspace-write + auto_review），用户可按 Agent 覆盖选用；
  未切换到全盘访问，未动用户全局 AGENTS.md 与 Codex 登录/认证文件。

## 五、OpenCode / Antigravity 映射

- OpenCode：TUI 无 bypass 旗（`UNSUPPORTED_TUI_AGENT_ARGS` 清洗 `--dangerously-skip-permissions`，
  本机 `opencode --help` 实证无此类旗）；ACP 无 bypass，走逐请求审批。
  不存在"不支持安全模式"的情况，无需阻止启动。
- Antigravity（agy ACP）：`--dangerously-skip-permissions` 仅 full-access 显式选择时附加；
  Ask/Accept-edits 无提权。agy 本机未安装，未做 CLI 侧核验（遗留风险 R3）。
