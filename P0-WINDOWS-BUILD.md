# P0-WINDOWS-BUILD — 独立 Windows 构建

日期：2026-12-01
基线：`agentnexus @ 3e95bd920f`，`package.json v1.4.214`，`electron 45.4.1`

## 1. 所需环境（按仓库文档）

- `docs/development.md` + `.github/CONTRIBUTING.md`：
  - Node 24（实测 `v24.18.0`）
  - `packageManager: pnpm@12.18.0`（实测 `corepack prepare pnpm@12.18.0` 激活后 `pnpm --version = 12.18.0`）
  - Bun（按 `config/.bun-version`，构建未强制要求）
  - Windows：Python 3 + VS BuildTools "Desktop development with C++"（实测 Python 3.14.7 + VS2022 17.14 可用）
  - 另需 `pnpm -C mobile install --frozen-lockfile`（mobile 独立 lockfile；P0 仅桌面主链，未执行 mobile 安装 → 记为 PARTIAL 范围外事项）

## 2. 依赖安装

命令：`pnpm install --frozen-lockfile`

结果：**PASS**

- 1212 packages added
- supply-chain lockfile 1446 entries verified（9.3s）
- `node-pty` prebuild + `conpty.dll/OpenConsole.exe` 拷贝成功
- `cpu-features`、`node-pty`（NAPI）、`@vscode/windows-process-tree` 经 `node-gyp@12.4.0` + VS2022 编译成功（`gyp info ok`）
- `postinstall`：`process-host dist: 104 written`，Electron 二进制修复（`Repaired Electron path.txt`），`husky Done`
- 仅警告：`MODULE_TYPELESS_PACKAGE_JSON`（`orcad-artifacts.ts` 等 ES 模块重解析性能警告，不影响构建）+ npm registry 测速 WARN（个别 tarball <50 KiB/s，重试后完成）

## 3. 代码检查

命令：`pnpm run check:changed`（基线变更仅 `.gitignore`）

结果：**PASS**

- `1 changed file(s) since origin/main (3e95bd920f); running 2 check(s)`
- `format (0.1s)` ✓，`changed-code quality (0.5s)` ✓，`2 check(s) passed in 0.9s`

## 4. 现有自动测试（抽查）

完整 `pnpm test` 未在 P0 全量执行（仓库规模大、耗时高，记为 PARTIAL/后续 `sync/*` 门禁补齐）。
已执行抽查（`--maxWorkers=2`，Windows 按仓库要求隔离 worker）：

| 用例                                                                                                                                               | 结果                                                                                   |
| -------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `src/main/startup/shell-environment/login-shell-environment.test.ts`                                                                               | 1 文件 skipped（平台门控），2 用例 skipped — harness 本身正常，记 UNVERIFIED（非失败） |
| `src/shared/agent-launch/permissions/antigravity-permission-args.test.ts` + `src/shared/agent-launch/permissions/workspace-pretrust-scope.test.ts` | **2 passed，24 passed**（841ms），与 P0 安全基线直接相关                               |

结论：测试 harness 可用；权限回归抽查通过；全量套件留待 `sync/*` 自动测试门禁。

## 5. 源码编译

命令：`pnpm run build:electron-vite`（隐含 `build:packages`）

结果：**PASS**

- main/preload/renderer 构建成功，`built in 10.51s`
- 产物抽查存在：`out/main/index.js`、`out/preload/index.js`、`out/renderer/index.html`
- renderer：`426 chunks, 8026.0 KB minified`；`Sandbox preload verified: index.js; imports=electron`
- 最大 chunk：`workers-DZGS_qRE.js 3619 KB`、`App-CekIF9Wz.js 2220 KB`、`Settings 2098 KB`（性能基线记录，未优化）

## 6. 桌面启动（隔离，详见 P0-ISOLATION）

命令（可复制，PowerShell）：

```powershell
$env:ORCA_BACKGROUND_LAUNCH='1'
$env:ORCA_DEV_USER_DATA_PATH='F:\AI_workspace\AgentNexus\.local-data'
$env:ELECTRON_DISABLE_SANDBOX='1'
Start-Process -FilePath 'F:\AI_workspace\AgentNexus\node_modules\.bin\electron.cmd' `
  -ArgumentList 'out/main/index.js','--user-data-dir=F:\AI_workspace\AgentNexus\.local-data' `
  -WorkingDirectory 'F:\AI_workspace\AgentNexus'
```

验证脚本：后台两次启动/退出循环，日志 `F:\AI_workspace\AgentNexus\.local-data-verify.log`

- GUI/daemon/graph 的 CDP 级渲染验证未在 P0 执行（需隐藏 renderer 截图管线），`pnpm dev` 热构建亦未验证
- 进程级结论以 P0-ISOLATION 为准；本文件仅确认“官方预编译 EXE 未被使用，均为源码构建产物”

## 7. 失败记录

P0 构建链无失败。唯一需说明：

- `ls out` 在构建前不存在（预期内，非失败）
- `check:changed` 初次 PowerShell 管道 `head` 误用已纠正为 `Select-Object`（操作失误，非源码问题）
- mobile 安装未执行（范围外，PARTIAL）

## 8. 结论

- 依赖安装：PASS
- 代码检查（changed）：PASS
- 编译（electron-vite）：PASS
- 抽查测试：PASS（24/24）；全量测试：PARTIAL（未全量跑）
- 启动验证：见 P0-ISOLATION（进程级）；渲染级验证：UNVERIFIED（P0 范围裁剪，如实标记）
