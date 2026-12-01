# P1C-RUNTIME-LIFECYCLE — Runtime 生命周期（源码实测）

分支：`feature/p1c-runtime-stability`。全部路径可在 `src/` 核对行号。

## 一、调用链（10 步）

1. 桌面启动：`src/main/index.ts:159-166` preflight →
   `app.whenReady().then(initializeMainProcessReady)`（`:211-213`）。
2. Daemon 自动拉起：`main-process-pty-startup.ts:123-139`
   → `DaemonSpawner.ensureRunning()`（`daemon-provider-init.ts:62-83`），
   crash-loop 节流（`daemon-spawner.ts:81-96` 抛 `DaemonCrashLoopError`），
   endpoint 被占则 adopt，发布失败但 socket 通则 `degraded-new-pty-fallback`。
3. Graph 初始化：`runtimeId=randomUUID(), graphStatus='unavailable'`
   （`runtime-identity-state.ts:81-113`）→ `attachWindow`
   （`session-graph-promotion.ts:161-181`）→ `syncWindowGraph` →
   `markGraphReady`（`session-window-graph.ts:234`，回包三重校验 `:287-291`）。
4. Runtime Ready：`getStatus()`（`runtime-status.ts:203-211`，含 graphStatus、
   authoritativeWindowId、capabilities/degradations）→ `status.get` RPC
   （`host-management/status.ts:8-35`）→ `writeRuntimeMetadata` 即清 restart 标记
   （`runtime-metadata.ts:10-15`）。
5. CLI 连接：`readMetadata` 验 transport+authToken（`profile/metadata.ts:12-21`）
   → socket 目录信任门（`transport.ts:51-70`）→ 先 `status.get` 再发真实方法
   （`:270-275`），在途换 runtimeId 即判 changed（`:209-218`）。
6. 窗口关闭：`window-all-closed`（serve 保活）→ close 即 `markGraphUnavailable`
   （`runtime-window-lifecycle.ts:298-310`），进程/daemon 不动。
7. Daemon 温重连：退出仅 disconnect（`daemon-provider-state.ts:121-133`，
   注释明示保留温会话可恢复）；dev-parent/卸载才 shutdown。
8. 正常退出：两遍 will-quit（第二遍不写新数据）→ 有界 teardown（具名超时警告）
   → 数据存储关闭 → 仅全完成才做 orchestration DB 维护
   （`main-process-quit.ts:92-207`，`quit-teardown-deadline.ts:57-97`）。
9. 再次启动：单实例锁 → profile 锁 → preflight（含 profile-state 恢复预检）
   → restart offer + kept chats（`chat-journal-startup.ts`）→ stale 元数据降级。
10. 异常退出恢复：durable 面包屑（环形 30 条）+ 渲染存活取证
    （`renderer-liveness-at-death.ts`）+ profile-state 独占恢复进程
    （双锁 + rollback + relaunch，`profile-state-recovery-preflight.ts:21-45`）。

## 二、状态语义（全部按 userData 划分，无跨 profile 串扰）

`not_running | stale_bootstrap | graph_not_ready | ready(+reloading/unavailable 中间态)`，
见 `runtime-session-contracts.ts:105-134`。`stale_bootstrap` =
有 metadata 但（无 transport/auth）或（请求失败且有 restart 标记或 pid 已死）；
绝不静默显示 Ready（要么显式状态，要么抛错）。
