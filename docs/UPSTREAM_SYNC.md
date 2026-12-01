# docs/UPSTREAM_SYNC — 上游同步机制（可执行文档）

> 目标：官方 `upstream` 更新可追踪、可回滚；未经测试的上游更新**不**进入产品主线 `agentnexus`。
> 约定：`main` = 官方同步基线（不做定制开发）；`agentnexus` = 产品主线；`feature/*` = 日常开发；`sync/*` = 官方更新测试。

## 1. 一次性配置（已完成，记录备查）

```powershell
cd F:\AI_workspace\AgentNexus
git remote -v
# origin    https://github.com/hllwuxin/orca.git
# upstream  https://github.com/stablyai/orca.git
git fetch upstream --tags
git branch -vv
```

## 2. 常规同步流程（每次上游更新必走）

```powershell
cd F:\AI_workspace\AgentNexus
git checkout main
git fetch upstream --tags
git log --oneline -8 upstream/main
git rev-list --left-right --count main...upstream/main   # 左=本地超前 右=落后
git diff --stat main...upstream/main | Select-Object -First 40
# 版本与差异报告
git show upstream/main:package.json | Select-String '"version"'
git log --oneline main..upstream/main | Measure-Object
```

```powershell
# 2. 建立测试分支（命名含日期，如 sync/20261201-upstream）
$date = Get-Date -Format yyyyMMdd
git checkout -b sync/$date-upstream upstream/main
# 或以 main 为起点合并上游，便于对比：
# git checkout -b sync/$date-upstream main
# git merge --no-ff upstream/main -m "sync: merge upstream/main into sync/$date-upstream"
```

```powershell
# 3. 冲突检测与解决（禁止在 main 上直接解冲突）
git status --short
git diff --check
# 有冲突时逐文件解决后：
git add -A
git commit -m "sync: resolve conflicts with upstream"
```

```powershell
# 4. 门禁（sync/* 必须全部通过才能申请合入 agentnexus）
pnpm install --frozen-lockfile
pnpm run check:changed
pnpm test src/shared/agent-launch/permissions/antigravity-permission-args.test.ts src/shared/agent-launch/permissions/workspace-pretrust-scope.test.ts --maxWorkers=2
pnpm run build:electron-vite
# Windows 构建验证（需要时）：
# pnpm run build:win
```

```powershell
# 5. 安全权限回归（P0 基线，旧 1.4.284 事故对照）
# 全局搜索危险默认是否被重新引入：
Select-String -Path src -Pattern 'dangerously-skip-permissions|dangerously-bypass|bypassPermissions|--yolo' -Recurse | Select-Object -First 30
# 重点复核：
# - src/shared/agent-launch/permissions/tui-agent-permissions.ts（AUTO/YOLO 映射）
# - src/shared/agent-launch/permissions/codex-permission-policy.ts（三档 ask/auto/full-access）
# - src/main/acp/launch/acp-launch-registry.ts（OpenCode 无 bypass 旗）
# - 新建/恢复会话权限继承（codex-structured-thread-open.ts，resume 保留原策略）
# 本轮禁止为通过测试启用危险权限；禁止真实收费模型批量测试。
```

```powershell
# 6. 数据迁移兼容性检查
# - 检查 userData/profile-state schema 变更：搜索 profile-state/migration/sqlite 变更
git diff --stat main...sync/$date-upstream -- src/main/orca-profiles src/main/persistence src/main/sqlite
# - 用隔离 profile 启动一次（见 P0-ISOLATION 命令），确认旧 .local-data 可启动、无破坏性迁移
```

```powershell
# 7. 经批准后合入（需用户人工批准，PR 方式，禁止直接 push main）
git checkout agentnexus
git merge --no-ff sync/$date-upstream -m "merge: upstream sync $date (tested)"
git push origin agentnexus
# main 基线推进（仅在 sync 验证通过后）：
git checkout main
git merge --ff-only upstream/main
git push origin main
```

## 3. 冲突解决注意事项

- 不执行 `git reset --hard` / `git clean -fd` 删除用户文件；先 `git status` 确认
- `main` 禁止定制提交；冲突解决只发生在 `sync/*`
- 版本号/签名/发布配置（`electron-builder`、`package.json` version）以上游为准，产品品牌分叉另立 `feature/*` 方案评审
- `.local-data/`、`.workspaces/`、`out/dev-instance.json`、`*.db`、凭据一律不提交（已在 `.gitignore`）
- 合并后如 CI 失败，优先回滚 `agentnexus` 合并提交（`git revert -m 1`），不直接在主线修补上游代码

## 4. P0 实测基线（2026-12-01）

- `origin/main = 3e95bd920f`，`upstream/main = ba3f86f214`，`0 ahead / 20 behind`，版本同为 `1.4.214`
- 本轮未执行合并（按任务要求仅建立机制与文档）
