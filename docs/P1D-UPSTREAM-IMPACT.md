# P1D-UPSTREAM-IMPACT — 上游同步影响评估

## 一、改动面（相对 `agentnexus`，`feature/p1d-windows-app`）

| 文件                                                                                                                      | 性质                                                | 上游冲突风险                                               |
| ------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- | ---------------------------------------------------------- |
| `src/shared/app-lifecycle/identity/app-product-identity.ts`（新）                                                         | 加法；默认 `orca`                                   | 无（新文件）                                               |
| `src/shared/app-lifecycle/identity/app-product-identity.test.ts`（新）                                                    | 测试                                                | 无                                                         |
| `src/main/startup/profile-startup/dev-instance-identity.ts`                                                               | 基座产品化（默认 Orca 不变）+ 1 字段                | 低（dev 身份文件，上游偶改；默认行为逐字节一致，测试锁定） |
| `src/main/startup/main-window/main-window-controller.ts`                                                                  | `did-finish-load` 后定制身份重断言（P1-B）          | 低                                                         |
| `src/main/startup/open-routing/orca-protocol-registration.ts`                                                             | AgentNexus 跳过 `orca://` 注册（+1 import +1 条件） | 低                                                         |
| `src/main/updater/lifecycle/updater-release-feed.ts`（新）                                                                | feed 设置抽取 + AgentNexus 跳过                     | 无（新文件；原文件反而减 5 行）                            |
| `src/main/updater/lifecycle/updater-setup.ts`                                                                             | 调用抽取函数（-5 行）                               | 低                                                         |
| `electron.vite.config.ts` / `src/types/build-constants.d.ts`                                                              | 构建期常量声明+注入                                 | 低（加法）                                                 |
| `config/tsconfig.{web,cli,tc.web,tc.bot-evals}.json`                                                                      | 加入 ambient 声明 include                           | 低（只加包含）                                             |
| `config/electron-builder.agentnexus.cjs`（新）`config/scripts/build-windows-agentnexus.mjs`（新）`package.json`（1 脚本） | 独立打包通道                                        | 无（新文件；`package.json` 加 1 行）                       |
| `resources/build/agentnexus-icon.ico`（新，占位）                                                                         | 临时图标                                            | 无                                                         |
| `docs/P1D-*.md`（4 份）                                                                                                   | 文档                                                | 无                                                         |

## 二、兼容性结论

- Orca 默认构建（不设 `ORCA_PRODUCT_IDENTITY`）行为逐字节一致：
  dev 身份、协议注册、更新源、userData 路径全部走原分支（测试锁定）。
- 上游若改动 dev 身份/更新器/打包配置，合并时以 `sync/*` 流程处理；
  P1-D 新增文件无冲突面，改动文件均为小范围条件分支。
- 打包身份（`appId` 等）只存在于 AgentNexus 专用配置中，不污染 Orca 主配置。
- `publish: null` 仅限 AgentNexus 配置；Orca 发布管线 untouched。
