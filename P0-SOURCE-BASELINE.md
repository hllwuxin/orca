# P0-SOURCE-BASELINE — 正式源码基线

日期：2026-12-01（UTC+8）
目录：`F:\AI_workspace\AgentNexus`
分支：`agentnexus`（产品主线），基线 `main` 保持官方同步基线

## 1. 目录检查结论

- 初始状态：`F:\AI_workspace\AgentNexus` 为空目录（0 条目），直接执行 `git clone https://github.com/hllwuxin/orca.git .`
- 未覆盖、未删除任何用户文件；`git status` 基线干净
- `E:\OpenCode\Orca-Evaluation`、bothouse、Multi-Agent MVP、已安装 Orca 桌面版均未触碰

## 2. Git Remote

```
origin    https://github.com/hllwuxin/orca.git (fetch/push)
upstream  https://github.com/stablyai/orca.git (fetch/push)
```

## 3. 基线 Commit

- `origin/main` / `main` / `agentnexus` 起点（同一 SHA）：
  - `3e95bd920fb7887577a81935f2021de451766e89`
  - `2026-11-30 20:38:11 -0800`
  - `fix(google): use card-colored ring on Google service icon discs (#53063)`
  - `package.json` 版本：`1.4.214`
- `agentnexus` 创建方式：`git branch agentnexus 3e95bd920f`（显式 SHA，不覆盖已存在分支；本次为首次创建）
- `main` 无定制提交，专用于官方同步基线

## 4. Fork vs 上游差异（P0 记录）

- 上游默认分支：`main`
- 上游最新（`git ls-remote https://github.com/stablyai/orca.git HEAD`）：`b81feb294f...`，后经 `git fetch upstream main` 确认 `upstream/main = ba3f86f214`
- `git rev-list --left-right --count origin/main...upstream/main` = `0 ahead / 20 behind`
  - Fork 零分叉，落后上游 20 提交
- 上游前 5 提交（`upstream/main`）：
  - `ba3f86f214 fix(clone): suggest the Azure DevOps project... (#53665)`
  - `0c98cc97a5 fix(updater): add Off/Check/Install update controls... (#53707)`
  - `b81feb294f fix(editor): highlight Dockerfile.dev-style names... (#53675)`
  - `41a85efe80 fix(ssh): treat ProxyJump/ProxyCommand none... (#53678)`
  - `c1e3f7466e fix(cli): reject a non-positive or fractional --issue... (#53671)`
- 上游与 Fork `package.json` 版本同为 `1.4.214`（`git show upstream/main:package.json`）

## 5. 源码结构速览（详见 P0-NATIVE-CAPABILITIES / 各专项）

- Electron 主入口：`src/main/index.ts`（`import { app } from 'electron'`），构建入口 `config/build-plugins/main-build-entry-points.ts`（`index` + `daemon-entry` 等），`package.json:main=./out/main/index.js`
- GUI：`src/renderer/src/main.tsx` → `App.tsx`（`AppWorkspaceShell`/`AppRootSurfaces`），多 HTML 入口 `index/popout/space/web-index.html`
- Runtime/Daemon：`src/main/daemon/daemon-entry.ts`（`startDaemon`），`src/main/orcad/`，`src/packages/process-host`（`@orca/process-host`），`src/main/runtime/`（30+ 子目录）
- 编排：`src/main/runtime/orchestration/`（`coordinator/crew/workers/dispatch/mailbox/...`）
- Agent 矩阵：`src/main/{antigravity,codex,codex-cli,claude,copilot,cursor,droid,opencode,opencode2,gemini→google,grok,...}`（`src/main` 约 165 条目）
- 品牌/身份：`config/electron-builder.config.cjs: appId='com.stablyai.orca', productName='Orca', protocols orca://`；图标 `resources/build/icon.icns`、`resources/icon.png`
- 许可：顶层 `LICENSE`（MIT, Copyright 2026 Lovecast Inc.）；捆绑 `resources/licenses/{ripgrep,shadcn}/LICENSE-MIT`；无顶层 `NOTICE/THIRD-PARTY`

## 6. 构建环境

- `node v24.18.0`，`pnpm 12.18.0`（`packageManager` 要求，`corepack prepare pnpm@12.18.0` 激活），`bun` 按 `config/.bun-version`
- Windows：Python 3.14.7 + VS2022 BuildTools（`node-gyp` 实测调用成功），`node-pty`/`windows-process-tree` 原生编译通过
- `pnpm install --frozen-lockfile`：1212 包，supply-chain 1446 项通过
- `pnpm run build:electron-vite`：成功（renderer 426 chunks / 8026 KB minified，详见 P0-WINDOWS-BUILD）
- `pnpm run check:changed`：通过（`format` + `changed-code quality`，基线仅 `.gitignore` 变更）
- 抽查测试：`antigravity-permission-args` + `workspace-pretrust-scope`，2 文件 24 用例全部通过

## 7. 修改文件（P0，`agentnexus`）

- `.gitignore`：追加隔离项 `.local-data/`, `.workspaces/`, `out/dev-instance.json`（保留原有 `.local/static-analysis-research/`）
- `docs/UPSTREAM_SYNC.md` + `P0-*.md` 文档（本次交付）
- 无产品代码变更；`main` 分支零修改

## 8. 遗留风险

- 上游落后 20 提交，需按 `docs/UPSTREAM_SYNC.md` 走 `sync/*` 验证后合并，不直接合入 `agentnexus`
- 与已安装 Orca 同 `appId/productName`，必须坚持 `--user-data-dir` 隔离（详见 P0-ISOLATION）
