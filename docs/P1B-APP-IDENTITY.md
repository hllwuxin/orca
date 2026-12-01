# P1B-APP-IDENTITY — AgentNexus 独立应用身份

分支：`feature/p1b-app-isolation`。原则：复用 Orca 原生 dev-instance 身份系统，
加 env 门控覆盖；默认关闭时行为与官方 Orca 逐字节一致。

## 一、身份锚点实测（全部只读源码）

| 锚点               | Orca 原生行为                                                                                             | AgentNexus（本轮后）                                                          |
| ------------------ | --------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Windows 任务栏 ID  | 打包用 `com.stablyai.orca`；dev 用 `process.execPath`（`main-process-ready-foundation.ts`）               | dev + 覆盖 env 时用独立 id（`com.agentnexus.app.dev.<hash>`），否则沿用旧行为 |
| appName / Keychain | 打包 `Orca`；dev `Orca Dev`（`dev-instance-identity.ts`，pre-ready 仅 dev 可改名）                        | dev + 覆盖 env 时 `AgentNexus Dev`                                            |
| 窗口/菜单标题      | `Orca: <branch>`                                                                                          | `AgentNexus: <branch>`（同一 env 开关）                                       |
| hook 端点命名空间  | dev 用其 AppUserModelId（`main-process-preflight.ts:144-145`）                                            | 自动跟随独立 id，无需另改                                                     |
| 单实例锁           | userData 确定后获取，按 profile 隔离（P0 已验证）                                                         | 不变，天然独立                                                                |
| protocol `orca://` | 仅打包注册（`orca-protocol-registration.ts`，dev 不抢）                                                   | 不变；dev 构建不注册、不劫持                                                  |
| 安装程序身份       | `appId com.stablyai.orca`（electron-builder，打包时）                                                     | 本轮不打包，不动（见 §四）                                                    |
| 默认 userData 名   | `Orca`（Electron getName）→ `%APPDATA%\orca`                                                              | 打包未改；dev/隔离靠显式 `--user-data-dir` + `ORCA_DEV_USER_DATA_PATH`        |
| daemon pipe/锁     | `orca-terminal-host-v67-<sha256(runtimeDir)[0:12]>`，`orcad.lock`、`orca-runtime.json` 均位于 userData 下 | 不变，天然随 userData 独立                                                    |
| CLI 名             | `orca` / `orca-dev`                                                                                       | 不变（内部协议与第三方集成要求，任务 §四）                                    |

## 二、本轮改动（2 个文件，env 未设时零行为差）

`src/main/startup/profile-startup/dev-instance-identity.ts`：

- 新增 `ORCA_DEV_APP_NAME`（默认 `Orca`）、`ORCA_DEV_APP_USER_MODEL_ID_BASE`
  （默认 `com.stablyai.orca`）覆盖；`getDevInstanceIdentity` 仍默认返回官方值。
- 新增 `usesCustomProductBase` 标记 + `applyWindowsAppUserModelId(app, identity, platform?)`
  （stock dev 保持 `execPath` 分组，打包与定制 dev 用身份 id；非 win32 直接返回）。

`src/main/startup/main-process-ready-foundation.ts`：

- 3 行 win32 分支收拢为 1 行 `applyWindowsAppUserModelId(app, identity)` 调用
  （max-lines 预算要求，行为等价）。

AgentNexus 启动 env（dev/隔离运行专用）：

```powershell
$env:ORCA_DEV_APP_NAME='AgentNexus'
$env:ORCA_DEV_APP_USER_MODEL_ID_BASE='com.agentnexus.app'
```

效果：`AgentNexus Dev` + `com.agentnexus.app.dev.<repo-hash>`，与已安装 Orca
（`com.stablyai.orca`）及任何 stock Orca dev（`com.stablyai.orca.dev.*`）互不相同；
hook 端点命名空间同步独立。

## 三、刻意不动

- `orca://` scheme、内部协议名、DB 字段、资源路径、`orca` CLI 名：内部兼容要求，
  按任务 §四保留。
- `projectAgentLaunchProfile` legacy YOLO 回退：D-P1A-03 延续。
- 打包身份（`appId/productName/NSIS`）：本轮不做 EXE，留待打包轮次；届时
  `electron-builder.config.cjs` 需独立 `appId`（另立方案，不在本轮偷改）。

## 四、测试

新增 `dev-instance-identity.test.ts`（5 项，见 `docs/P1B-TEST-RESULT.md`）：
打包恒为 Orca、无覆盖时 stock dev 不变、同 checkout 定制 id 与官方 id 互异、
跨 checkout 哈希区分、win32 解析规则（含非 win32 不调用）。
