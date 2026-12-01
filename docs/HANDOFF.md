# HANDOFF — P1-D 交接（已合并，待下一阶段任务）

`feature/p1d-windows-app`（`bacb8c48406`、`9a734e9f210`、`94d5dd03ff1`）
已于 `1c39060251b` 合入 `agentnexus` 并推送；功能分支保留未删。
技术测试 PASS；人工验收 PASS（产品名/启动与重开/双开共存）。
合并不重新打包：`dist/win-unpacked/AgentNexus.exe`（推荐，约 5.4s）与
`dist/AgentNexus-0.1.0-portable.exe`（备用，约 39.1s）保持人工验收原样。

后续事项：独立安装器、正式品牌图标、更新系统、R5 CLI PID 身份校验局限、
Orca 上游同步、Antigravity CLI 真实可用性核验。

`feature/p1b-app-isolation`（`0a28544c188`、`234f42b4a36`）已于 `fa6d48e05cd`
合入 `agentnexus` 并推送；功能分支保留未删；人工验收（窗口名/双开并行）PASS。
P1-C 本轮：纯调查零 Runtime 改动 + 受控三段式验证 + 4 份 P1C 文档 + 状态更新；
用户现存实例与正式数据全程未动。

P1-A 已合并（`d357e355eb6`）；`feature/p1a-agent-permissions` 保留。
本轮改动：身份 env 门控（`dev-instance-identity.ts` + 1 行调用收拢）

- 身份测试 5 项 + 4 份 P1B 文档 + 状态文档更新。

* 新增 `src/shared/agent-launch/permissions/fresh-install-permission-defaults.test.ts`（8 项）
* 本目录 5 份文档 + `.gitignore` 白名单。

## Windows 启动命令（AgentNexus 独立身份 + 隔离数据）

```powershell
cd F:\AI_workspace\AgentNexus
git checkout feature/p1b-app-isolation
$env:ORCA_DEV_APP_NAME='AgentNexus'
$env:ORCA_DEV_APP_USER_MODEL_ID_BASE='com.agentnexus.app'
$env:ORCA_DEV_USER_DATA_PATH='F:\AI_workspace\AgentNexus\.local-data'
& 'F:\AI_workspace\AgentNexus\node_modules\.bin\electron.cmd' 'out/main/index.js' '--user-data-dir=F:\AI_workspace\AgentNexus\.local-data'
```

注意：`out/` 须包含本轮构建（已用 `pnpm run build:electron-vite` 重建）；
标题栏应显示 `AgentNexus: ...`。不要同时运行已安装 Orca。

## 用户人工测试（7 步，最小方案）

1. 备份并清空隔离数据（授權后）：确认 `.local-data` 仅为测试数据后删除，
   以模拟"新用户"。
2. 启动本分支构建 → 完成 onboarding（不拨 Yolo 开关）→ 新建 Codex 终端：
   预期终端启动含 `-a on-request -s read-only` 且无 `--dangerously-bypass-approvals-and-sandbox`。
3. 设置页 → Agent 权限：预期全局显示"请求批准"（Ask），与终端实际旗一致。
4. 将某 Agent（如 Codex）覆盖为 Full Access → 新建终端：预期出现 bypass 旗
   （显式选择被尊重）；改回 Ask 即消失。
5. 新建 Chat（Codex/Claude）：执行一条写文件指令，预期弹出审批。
6. 旧 profile 回归：恢复备份的 `.local-data`，确认原有 Agent 选择与历史会话行为不变。
7. 全程不登录、不触发真实模型收费调用；如需真实审批测试，另立方案报批。

## 遗留风险

- R1：agy（Antigravity CLI）本机未安装，其 `--dangerously-skip-permissions` 语义只核了源码，
  未做 CLI 侧核验。
- R2：`projectAgentLaunchProfile` legacy YOLO 回退仍在（不可达但存在），见 D-P1A-03。
- R3：设置页渲染与真实启动一致性未经 CDP/E2E 验证，靠本交接人工步骤覆盖。
- R4：上游仍落后（P0 时 20 提交），合并窗口越大冲突风险越高。

## 下一步（P1-A 后，需立项）

- 真实审批 E2E（CDP 隐藏渲染器方案，按 AGENTS.md 电子验证规范）。
- 品牌/图标分叉、`pnpm build:win` 打包、Runtime 重构均不在本轮。
