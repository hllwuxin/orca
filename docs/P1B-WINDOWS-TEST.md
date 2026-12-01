# P1B-WINDOWS-TEST — 隔离启动与回归验证

分支：`feature/p1b-app-isolation`（构建含身份改动，`built in 9.41s`）。
用户现存实例全程未触碰（复核时仅剩用户自己的 2 个 daemon 进程，均存活）。

## 一、新身份隔离启动（实测，日志 `.p1b-verify.log`）

全新仓库外 profile `F:\AI_workspace\.p1b-nexus-data` + env：
`ORCA_DEV_APP_NAME=AgentNexus`、`ORCA_DEV_APP_USER_MODEL_ID_BASE=com.agentnexus.app`、
`ORCA_DEV_USER_DATA_PATH=<同目录>`、`ORCA_BACKGROUND_LAUNCH=1`。

| 检查                       | 结果                                                                                     |
| -------------------------- | ---------------------------------------------------------------------------------------- |
| 主进程 35s+ 存活           | PASS（PID 与 `orca-runtime.json` 一致，新 runtimeId）                                    |
| runtime 状态文件独立       | PASS（落于测试根；`%APPDATA%\orca` 条目数 65→65，零写入）                                |
| daemon pipe 独立           | PASS（新增 `orca-terminal-host-v67-<新哈希>`，与现存两实例 pipe 不同）                   |
| 任务栏 AppUserModelID 实测 | UNVERIFIED（后台启动无可见窗口句柄，P/Invoke 探针无目标；逻辑由 5 项单元测试覆盖，见下） |
| 退出清理                   | PASS（仅杀自有 PID；`*.p1b-nexus-data*` electron 归零；用户实例未动）                    |
| 测试数据目录               | 已删除（一次性验证，无残留）                                                             |

## 二、回归测试（本轮分支，全部通过）

| 套件                                                                                | 结果                            |
| ----------------------------------------------------------------------------------- | ------------------------------- |
| 新增 `dev-instance-identity.test.ts`                                                | 5/5                             |
| P1-A `fresh-install-permission-defaults` + 权限对（antigravity/workspace-pretrust） | 32/32（合并 37/37 含身份 5 项） |
| `worktree-logic.test.ts`（新 worktree 根路径逻辑）                                  | 10/10                           |
| 迁移/cohort（P1-A，分支基线）                                                       | 12/12                           |
| `pnpm run check:changed`（format/lint/typecheck/ratchets/受影响测试）               | 32/32                           |

P1-A worker/编排大套件（75 项）在本轮未重跑：身份改动不触碰编排/权限/工作区代码，
调用点收拢经 typecheck + max-lines 门禁；合并前由 `check:changed` 的受影响测试覆盖。

## 三、用户人工验收步骤（复制执行）

```powershell
# 1) 新身份前台启动（看标题 AgentNexus: ... 与任务栏分组）
$env:ORCA_DEV_APP_NAME='AgentNexus'
$env:ORCA_DEV_APP_USER_MODEL_ID_BASE='com.agentnexus.app'
$env:ORCA_DEV_USER_DATA_PATH='F:\AI_workspace\.p1b-nexus-data'
& 'F:\AI_workspace\AgentNexus\node_modules\.bin\electron.cmd' 'F:\AI_workspace\AgentNexus\out\main\index.js' '--user-data-dir=F:\AI_workspace\.p1b-nexus-data'
```

1. 窗口标题含 `AgentNexus`（设置页 Agent 权限应为请求批准——P1-A 行为）。
2. 设置 → 通用 → Workspaces，将目录改为 `F:\AI_workspace\AgentNexus\.workspaces`；
   重启后确认设置保留，新建 worktree 落点在该目录，旧 worktree 引用不变。
3. 与已安装 Orca（如在运行）并排确认：任务栏分组不同、托盘/窗口互不干扰。
4. 关闭本程序后执行（应无输出）：

```powershell
Get-CimInstance Win32_Process -Filter "Name='electron.exe'" | Where-Object { $_.CommandLine -like '*.p1b-nexus-data*' } | Select-Object ProcessId
```

Agent 不代判以上任何一项通过。
