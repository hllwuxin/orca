# P1D-BRAND-FIX — 用户可见品牌残留修复（FIX1）

分支：`feature/p1d-windows-app`。范围限定为 D-P1D-07：只改 AgentNexus
用户可见的**产品自身文案**；Orca 开源归属、许可证、第三方名称、协议、
CLI/服务器/账号/更新等事实性表述全部保留。

## 一、机制（复用现有 i18n，不新增架构）

1. **集中产品名**：`src/shared/app-lifecycle/identity/app-product-brand.ts`
   - `productDisplayName()`：Orca 构建返回 `Orca`，AgentNexus 构建返回 `AgentNexus`
     （来自构建期常量 `ORCA_PRODUCT_IDENTITY`，与 P1-D 身份同源）。
   - `PRODUCT_BRANDED_I18N_KEYS`：**白名单**（53 个 key）——只含标题、菜单项、
     托盘、卸载向导、退出确认、崩溃/恢复对话框、窗口标题、onboarding 品牌位。
   - `applyProductBrandCopy(text, key, product)`：仅当 key 在白名单且产品为
     AgentNexus 时，替换独立的品牌 token（`Orca` / `ORCA`）。
     正则 `(?<![\w./:\\-])Orca(?![\w-])` 保证不误伤 `orca://`、`.orca`、`ORCA_*`、
     路径与标识符；`Orca's` 属格同样命中（`(?![\w-])` 允许 `'`）。
2. **接入点两处**（既有翻译函数，无新框架）：
   - renderer：`src/renderer/src/i18n/i18n.ts` 的 `translate()`（缓存前后一致）。
   - main：`src/main/i18n/main-i18n.ts` 的 `translateMain()`（菜单/托盘/对话框共用）。
3. **硬编码处改用产品名**：
   - `createMainWindow.ts` 默认窗口标题；`main-window-close-lifecycle.ts` 托盘通知标题；
   - `src/main/tray/tray-tooltip.ts`（新，抽出以守住 max-lines 预算）托盘 tooltip。
4. **web/fixtures 构建**补同一 `ORCA_PRODUCT_IDENTITY` define（`vite.web.config.ts`），
   使打包内 web client 与预览一致。

## 二、白名单（53 key，按截图与任务 §1 四类区域）

- 截图项：`featureTips.botsTeammate.product`（Orca Bots）、
  onboarding 标题/`Orca onboarding`/Landing 字标与 logo alt、主题名。
- 主窗口/托盘：`tray.openOrca`、`tray.activityWaiting`、`tray.minimizeNotice.body`。
- 菜单：`menu.exploreOrca`、`menu.gettingStarted`、`menu.about`、`menu.hide`、
  `menu.quitAndStopAllSessionsTooltip`。
- 设置/卸载：`settings.uninstall.*`（title/quit/next._/summary._/path.appData/stepFailed）。
- 退出确认：`quitAndStopAllSessions.*`、`profileState.startupRecovery.quitDetail`。
- 窗口标题：`native.dialog.dashboardTitle`、`native.dialog.spaceTitle`、
  `dashboardPopout.recoverableError.title`。
- 崩溃/恢复：`app.recoverableError.*`、`rendererRecovery.*`、`gpuFallback.*`、
  `auto.components.crash.report.CrashReportDialogSurface.*`。

## 三、刻意不改（保留事实表述）

账号/登录、更新源、CLI/服务器名（`Update Orca on this host`、`Orca CLI skill`）、
remote host、Orca Relay、第三方（Slack/GitHub/Linear）、`orca://` 协议、
`.orca` 目录、`ORCA_*` 变量、LICENSE/版权、i18n key 名、CSS 类名。

## 四、Orca 构建零影响

未设 `ORCA_PRODUCT_IDENTITY` 时 `productDisplayName()` 返回 `Orca`，
`applyProductBrandCopy` 直接透传；已由单测锁定（13 项中 3 项专测透传/幂等/不误伤）。

## 五、构建期注入范围修正（诚实记录）

首轮 FIX1 构建（exit 0）后发现 renderer 包内仍保留未替换的
`ORCA_PRODUCT_IDENTITY` 标识符：该常量此前只注入 `main.define`，
未注入 `renderer.define`。已补注入（`electron.vite.config.ts` renderer 段），
main 侧替换经产物核验已生效（打包版窗口标题实测 `AgentNexus`）。
随后执行了**一次修正构建**，以其产物作为最终交付（SHA 见构建报告）。
