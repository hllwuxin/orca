# P1B-UPSTREAM-IMPACT — 上游同步影响评估

## 一、改动面（P1-B 相对 `agentnexus`）

| 文件                                                             | 性质                                   | 上游冲突风险                                                  |
| ---------------------------------------------------------------- | -------------------------------------- | ------------------------------------------------------------- |
| `src/main/startup/profile-startup/dev-instance-identity.ts`      | 加法（env 覆盖 + 新导出函数 + 1 字段） | 低：dev 身份文件上游偶改；字段/函数均为新增，默认路径行为不变 |
| `src/main/startup/main-process-ready-foundation.ts`              | 3 行→1 行调用收拢                      | 低：若上游改动同一 win32 块，合并时保留双方语义即可           |
| `src/main/startup/profile-startup/dev-instance-identity.test.ts` | 新增测试                               | 无                                                            |
| `docs/P1B-*.md` + 状态文档                                       | 新增文档                               | 无（`.gitignore` 白名单模式已有先例）                         |

## 二、兼容性结论（12 项对照任务 §九.12）

- 内部命名（`orca://`、DB 表/字段、`orca` CLI、资源路径、daemon pipe 前缀）
  全部保留 → 上游代码可直接合入，无需改名适配。
- 权限/编排/模型/Agent 接入：零改动（P1-A 回归 + worktree/permission 套件复验）。
- 唯一行为分叉点：设置了 `ORCA_DEV_APP_NAME*` env 的 dev 启动。
  上游合入时该 env 在官方场景恒为空 → 走原分支，CI 不受影响。
- 打包身份未分叉：`electron-builder.config.cjs` 零改动；未来打包轮次需独立 `appId`，
  届时以 `sync/*` 流程先合上游再做品牌分叉，避免反向冲突。

## 三、sync 流程适用性

`docs/UPSTREAM_SYNC.md` 流程继续有效。新增注意：

- 合入上游后重跑 `dev-instance-identity.test.ts`（5 项）+ `pnpm run check:changed`。
- 若上游重构 dev 身份模块（如改名/拆分文件），P1-B 覆盖逻辑需手动跟随，
  以"默认关闭零行为差"为验收线。
