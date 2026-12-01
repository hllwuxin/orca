# P0-ISOLATION — 数据与运行隔离

基线：`agentnexus @ 3e95bd920f`。候选隔离路径：

- 数据目录：`F:\AI_workspace\AgentNexus\.local-data`
- 测试工作区：`F:\AI_workspace\AgentNexus\.workspaces`

## 1. 机制结论（源码实证，非 env 假设）

| 项               | 结论                                                                                                               | 证据                                                                                                                                                                   |
| ---------------- | ------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 用户数据目录锚点 | Electron `userData` 为唯一锚                                                                                       | `src/main/startup/configure-process.ts:205-257`                                                                                                                        |
| Windows 默认     | `%APPDATA%\orca`                                                                                                   | `src/cli/runtime/profile/metadata.ts:83-99`（`join(appData,'orca')`，注释 `Match Electron's packaged userData path`）                                                  |
| Dev 覆盖         | `ORCA_DEV_USER_DATA_PATH` → `app.setPath('userData', ...)`，否则 `appData/orca-dev`                                | `configure-process.ts:225-232`                                                                                                                                         |
| 打包覆盖         | `--user-data-dir=` 被尊重，已显式解析则不覆盖                                                                      | `src/main/startup/windows-startup/windows-app-data-path.ts:49-53`                                                                                                      |
| CLI 传递         | `pinLaunchUserDataPath` 同时写 `--user-data-dir=` + `ORCA_USER_DATA_PATH`（serve 再加 `SERVE_USER_DATA_PATH_ENV`） | `src/cli/runtime/profile/launch-user-data-path.ts:11-34`                                                                                                               |
| 最终回写         | `process.env.ORCA_USER_DATA_PATH = app.getPath('userData')` + serve-profile 拒绝检查                               | `configure-process.ts:243-257`                                                                                                                                         |
| 单实例锁         | 在 userData 确定后获取，按 profile 命名空间隔离                                                                    | `src/main/startup/profile-startup/single-instance-lock.ts:20-30`（注释 `Acquire after userData overrides so dev/packaged instances lock distinct profile namespaces`） |
| 绕过/跳过        | 绕过仅 `darwin && !isDev && !isServe && ORCA_BYPASS_SINGLE_INSTANCE_LOCK=1`；跳过仅 E2E 一次性 profile             | 同文件 `32-61`                                                                                                                                                         |
| Electron 身份    | `appId='com.stablyai.orca'`, `productName='Orca'`, `protocols orca://`；无 `stableName` 字段                       | `config/electron-builder.config.cjs:148,300-302`                                                                                                                       |
| SQLite/状态      | `join(userDataPath,'profile-state.db')` + `join(userDataPath,'orca-data.json')`                                    | `src/cli/agents/agent-hooks.ts:41-46`                                                                                                                                  |

**关键判断：与已安装 Orca 同 `appId/productName`，必然争单实例/协议；隔离只能靠不同 `userData` profile，不能靠改名。上述 `--user-data-dir` + `ORCA_DEV_USER_DATA_PATH` 是程序实际读取的变量，已确认非假隔离。**

## 2. P0 隔离操作

```powershell
New-Item -ItemType Directory -Force F:\AI_workspace\AgentNexus\.local-data, F:\AI_workspace\AgentNexus\.workspaces | Out-Null
$env:ORCA_BACKGROUND_LAUNCH='1'
$env:ORCA_DEV_USER_DATA_PATH='F:\AI_workspace\AgentNexus\.local-data'
$env:ELECTRON_DISABLE_SANDBOX='1'
Start-Process -FilePath 'F:\AI_workspace\AgentNexus\node_modules\.bin\electron.cmd' `
  -ArgumentList 'out/main/index.js','--user-data-dir=F:\AI_workspace\AgentNexus\.local-data' `
  -WorkingDirectory 'F:\AI_workspace\AgentNexus'
```

`.gitignore` 已追加：`.local-data/`, `.workspaces/`, `out/dev-instance.json`（见 `git diff .gitignore`）。

已安装 Orca 数据（`$env:APPDATA\orca`）在 P0 全程仅做只读目录列举，未写入、未删除。

## 3. 验证结果

验证脚本：后台两次启动/退出循环，日志 `.local-data-verify.log`（首轮）+ `.local-data-verify2.log`（干净重启）。
**实测结果（2026-12-01）：**

- [x] 首次启动：PASS — 主进程存活 ≥35s，`.local-data` 落盘完整 profile（`orca-runtime.json`、`orchestration.db`、`agent-session-domain.db` 等 50+ 条目），daemon 日志 `ready` + `client-hello-accepted` + `session-created`，命令行实证 `electron.exe out/main/index.js --user-data-dir=F:\AI_workspace\AgentNexus\.local-data`，renderer/GPU/network/daemon 子进程全部携带本 profile 路径
- [x] 正常退出：PASS（主进程级）— `Stop-Process -Id <electron主PID>` 后主进程退出；教训：杀 `electron.cmd` wrapper PID 只杀外壳，electron 主进程残留并继续持锁（此残留导致紧随的第二次 wrapper 启动因单实例锁快速退出，反证锁按 profile 生效）。最终清理：主 + daemon + crashpad 全部归零（`electron.exe Count=0`）
- [x] 再次启动：PASS — 直连 `electron.exe` 干净重启，主 PID 存活 ≥30s，`orca-runtime.json` 更新为新 `runtimeId`/新 PID（`pid=29776` 一致），`--user-data-dir` 同一 profile 可重复进入
- [x] `$env:APPDATA\orca` 未被修改 — 全程仅只读列举；其 `orca-runtime.json` 不存在（已安装 Orca 未运行），构建进程命令行无一指向 `%APPDATA%\orca`
- GUI 渲染/CDP 截图、Runtime graph 状态查询未在 P0 执行 → 记 UNVERIFIED（见 §5）
- 正常 UI 退出路径（窗口关闭/菜单退出触发的 daemon 优雅下线）未验证 → 记 UNVERIFIED；`Stop-Process -Force` 后 daemon/crashpad 需额外清理属强杀场景预期行为，非 FAIL

## 4. 安全基线（旧 1.4.284 事故对照，当前源码）

基于只读源码调查（第三方 subagent 实测 + 抽查复核）：

- 默认权限双轨：无类型化新会话缺省 `ask`（`agent-chat-permission-mode.ts:60-67`）；TUI 缺省回落 `own`（用 Agent 自身配置，不加旗，`tui-agent-permission-choice.ts:118-126`）；例外 WSL 新 Host 无本地选择时播种 `full-access`（`wsl-host-permission-seed.ts:24-26`，需后续运行验证是否影响默认）
- 老文本兼容：`DEFAULT_TUI_AGENT_ARGS = YOLO_TUI_AGENT_ARGS`，注释明确“未迁移的老文本默认带 bypass；一旦存为 Manual 则显式空值覆盖”（`tui-agent-launch-defaults.ts:61-63,214`）
- 用户覆盖：`all-agents + per-agent`（`agentPermissionDefault/agentPermissionOverrides`）+ 单次启动覆盖（`agentLaunchPermissionSettings` 叠加为 `overrides[agent]`，不改用户文本）
- 启动参数三类：
  - TUI 通用：`AUTO`（如 `claude --permission-mode auto`、`codex --approve-for-me`）vs `YOLO`（如 `claude --dangerously-skip-permissions`、`codex --dangerously-bypass-approvals-and-sandbox`、`--yolo` 系列），并有清洗防逃逸（`agent-permission-args.ts:18-71` 按 `--` 截断识别 prompt 伪装）
  - Codex TUI 默认即 bypass（fixtures 实证）；Codex Chat（app-server）走 `approvalPolicy/sandbox` 下发，不拼 CLI bypass 旗
  - Antigravity/Gemini（agy acp）：`--dangerously-skip-permissions` 仅在 `fullAccess` 时附加（含连探活），仓库内无独立 `gemini` CLI spec
  - OpenCode：TUI 明确不支持自动注入并清洗 `--dangerously-skip-permissions`；ACP 无 bypass 旗（`fullAccessAnswersRequests=true`，逐个回答请求）
- Codex 沙盒三档：`full-access={never, danger-full-access}` / `auto={on-request, workspace-write, auto_review}` / `ask={on-request, read-only, user}`，显式下发防继承提权；`auto` 缺 prepared 即抛错；Windows 托管 home 读授权单列
- 新建/恢复继承：新会话跟持久化记录；TUI 恢复重放 `SleepingAgentLaunchConfig`；Codex `own` 不下发 `permissionPolicy`（新线程走配置、恢复走保存策略）；ACP 忙时重连延迟 `full-access` 写但不提升命令自动批准
- **P0 未为通过测试启用危险权限；未做真实收费模型批量测试；登录凭据未入仓库**

## 5. 诚实标记

- 进程级隔离启动：以 `.local-data-verify.log` 为准（PASS/FAIL 按日志填写，不虚报）
- GUI 打开 / Runtime 状态 / graph 状态：UNVERIFIED（P0 仅进程存活 + 文件落盘 + 命令行证据；CDP 渲染验证留待后续）
- 若验证显示与已安装 Orca 争锁/串 profile：结论记为 FAIL/BLOCKED，并执行“不同时运行两应用”纪律
