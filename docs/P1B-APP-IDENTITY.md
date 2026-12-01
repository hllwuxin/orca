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

新增 `dev-instance-identity.test.ts`（5 项）：打包恒为 Orca、无覆盖时 stock dev
不变、同 checkout 定制 id 与官方 id 互异、跨 checkout 哈希区分、win32 解析规则
（含非 win32 不调用）。P1-B 验收另发现窗口标题问题，见 §五（已修）。

## 五、验收发现的问题与修复（用户 14:36 实测）

- 现象：进程身份正确（`--app-user-model-id=com.agentnexus.app.dev.1556113c32`，
  Crashpad `_productName=AgentNexus Dev`），但窗口/任务栏仍显示 Orca。
- 根因：`BrowserWindow` 构造标题取身份名（`main-window-controller.ts:156`），但
  `index.html <title>Orca</title>` 在页面加载后覆盖了它（Electron 以 document.title
  同步窗口标题）；任务栏按钮文本即窗口标题，故显示 Orca。
- 关系：`app.name`（菜单/钥匙串）≠ `BrowserWindow` 标题（任务栏按钮文本）
  ≠ AppUserModelId（任务栏分组/通知身份）≠ exe 文件元数据（打包时才有正式身份）。
  本轮只修窗口标题；exe 元数据随正式打包轮次处理。
- 修复：`onFirstWindowLoad` 内对 `usesCustomProductBase` 重 `setTitle(identity.name)`；
  渲染器主窗口无 `document.title` 写入（仅 popout 有），SPA 无导航覆盖；
  reload 会重走 `did-finish-load` 从而重断言。

## 六、四层身份验收结论（P1-B 验收实测）

- 代码身份隔离：**PASS**。env 门控产物 `AgentNexus Dev` /
  `com.agentnexus.app.dev.<hash>`，用户实测进程命令行与 Crashpad 均已呈现。
- 运行时身份隔离：**PASS**。userData 根不同 → 单实例锁/pipe/runtime 状态全部分离；
  三 profile 并存时各 daemon pipe 哈希互异。
- 任务栏显示名称：**PARTIAL**。AppUserModelId 与分组逻辑已就绪（单元测试覆盖），
  但后台启动无窗口句柄可供程序化核验；窗口标题修复后需用户前台确认。
- 正式 EXE 身份：**FAIL（本轮范围外）**。未打包，无独立 `appId`/签名/安装程序；
  现阶段与已安装 Orca 共存只能靠 dev profile 隔离 + 不同时前台运行（见并行测试步骤）。

## 七、Daemon 残留核查结论（只读，证据 `.p1b-orphan-evidence.log`）

- `.local-data` daemon PID 22228：其父 15124 与登记主进程 5352 均已退出，
  属"窗口关闭后 daemon 按设计滞留"（温重连/CLI 复用），非泄漏；持有本 profile
  pipe 与 pid-record，不影响其他 profile。
- `.p1a-accept-data` daemon PID 32132：父 34316 已退出，同上；用户关闭测试窗口后滞留。
- P1-B 自测残留 28776：已确认为本轮测试产物并清理（归零复核通过），用户进程未动。
- 判定规则：归属 = 命令行 userData + 父子链 + 启动时间，不用进程名；
  退出清理只杀自有 PID（P0/P1-B 验证脚本均已遵守）。
