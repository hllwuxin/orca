# P1D-IDENTITY-ISOLATION — 正式身份与隔离结论

分支：`feature/p1d-windows-app`。正式产品身份**只认构建期**，
开发 env（`ORCA_DEV_*`）在打包产物中恒无效。

## 一、身份来源对照表

| 身份项                      | Orca 打包版（未动）             | AgentNexus 打包版（本轮）                                                 | 机制                                                    |
| --------------------------- | ------------------------------- | ------------------------------------------------------------------------- | ------------------------------------------------------- |
| `appId`                     | `com.stablyai.orca`             | `com.agentnexus.app`                                                      | 独立 builder 配置覆盖                                   |
| `productName` / EXE 名      | `Orca` / `Orca.exe`             | `AgentNexus` / `AgentNexus.exe`                                           | 同上                                                    |
| `package.json:name`（打包） | `orca`                          | `agentnexus`（extraMetadata）                                             | 同上；决定默认 userData 目录名                          |
| 默认 userData               | `%APPDATA%\orca`                | `%APPDATA%\agentnexus`（构建后实测为准）                                  | Electron 默认 + `windows-app-data-path.ts` 拼接 getName |
| AppUserModelId              | `com.stablyai.orca`             | `com.agentnexus.app`                                                      | `dev-instance-identity` 产品基座（构建期常量）          |
| 窗口标题                    | `Orca...`                       | `AgentNexus...`（P1-B 重断言逻辑复用）                                    | 同上                                                    |
| `orca://` 协议              | 注册（仅 win32 打包桌面启动）   | **不注册**（`registerOrcaProtocolClient` 内首行返回）                     | 源码门控；独立协议为后续事项                            |
| 更新源                      | `stablyai/orca` feed            | 无 feed（`configureReleaseUpdateFeed` 内跳过）                            | 新模块 `updater-release-feed.ts`；`publish: null`       |
| CLI 启动器                  | `bin/orca.exe`（找 `Orca.exe`） | 原样随包（**已知缺口**：仍找 `Orca.exe`，外部调用会明确报错，不读写数据） | 未重建 Rust，见 §四                                     |
| 内部协议/DB/CLI 名          | `orca*`                         | 全部保留                                                                  | 任务 §4、§8 要求                                        |

## 二、dev 身份不受影响

- 未设 `ORCA_PRODUCT_IDENTITY` 的构建（含全部 dev/`pnpm dev`/测试）走 `orca` 分支，
  与 P1-B 行为逐字节一致（P1-B 身份测试 5/5 在本轮复验通过）。
- P1-B 的 `ORCA_DEV_APP_NAME*` 覆盖层保留：dev 调试仍可用 env 覆盖，与正式产品正交。

## 三、已知缺口（诚实记录，不伪装）

1. 随包 `bin/orca.exe` 启动器硬编码查找 `Orca.exe`
   （`native/windows-cli-launcher/src/main.rs:41-60`），便携包内无此文件，
   外部调用以明确错误退出，不触碰任何 profile。应用内 CLI（pinned env）不受影响。
   修复需重建 Rust 启动器并加 exe 名回退探测，超出 P1-D 最小范围。
2. 便携包无自动更新（按任务要求）；更新检查将报无可用源，不会拉取 Orca 版本。
3. 图标为程序化中性占位（`resources/build/agentnexus-icon.ico`），正式品牌待定。
4. 独立 `agentnexus://` 协议未注册（任务明确列为后续事项）。
