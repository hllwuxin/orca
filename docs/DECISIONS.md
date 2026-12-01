# DECISIONS — AgentNexus 决策记录

## P1-D 合并记录

- M-P1D-01：技术测试 PASS、人工验收 PASS（产品名/启动与重开/双开共存）后，
  以 `--no-ff` 普通合并 `feature/p1d-windows-app` → `agentnexus`
  （合并提交 `1c39060251b`），原始提交 `bacb8c48406`、`9a734e9f210`、
  `94d5dd03ff1` 完整保留；`main` 未动。
- M-P1D-02：合并不重新打包；人工验收过的 EXE 原样保留：
  `dist/win-unpacked/AgentNexus.exe`（推荐，Ready 均值约 5.4s）、
  `dist/AgentNexus-0.1.0-portable.exe`（备用，约 39.1s）。

## P1-D（本轮，`feature/p1d-windows-app`，未合并）

- D-P1D-01：未用 dev env 做正式身份；正式身份只认构建期常量 + 打包配置，
  dev 构建行为与 P1-B 验证一致。
- D-P1D-02：`orca://` 不抢注、更新源不指向 Orca（AgentNexus 构建内显式跳过）；
  独立协议与更新通道列为后续事项。
- D-P1D-03：随包 CLI 启动器缺 exe 名回退（硬编码找 `Orca.exe`），本轮不重建 Rust；
  应用内 CLI（pinned env）不受影响；文档化为已知缺口。
- D-P1D-06：日常使用版本优先采用 win-unpacked 解包版（实测约 5.4s），
  后续可制作 Windows 安装器；Portable 单文件保留为备用分发方式，
  本阶段不再优化 Portable 解压速度。
- D-P1D-07：品牌修改只针对 AgentNexus 用户可见的产品自身文案；
  保留 Orca 开源归属、许可证、第三方名称、现有协议与内部兼容标识；
  优先复用现有 i18n 或产品身份配置，不新增复杂架构。
- D-P1D-08：CLI 启动器只在自身所在应用目录相邻位置查找
  `AgentNexus.exe` / `Orca.exe`（由 launcher 自身路径派生，不搜索 PATH、
  不读 cwd、不跟随其他目录），不会误启动系统其他位置的程序。
- D-P1D-05：AgentNexus 便携构建默认启用 `ORCA_REUSE_PREPARED_NATIVE_RUNTIME`
  （官方逃生通道）：构建脚本先跑 `ensure:electron-runtime` 校验/重建运行时，
  打包阶段复用即可；开发机常驻自身 daemon 时 `--force` unlink 必 EPERM，
  该通道正是为此设计。上游 `build:win` 保持默认不变。

## P1-B 合并记录

- M-P1B-01：人工验收（窗口名 + 双开并行 PASS）后，以 `--no-ff` 普通合并
  `feature/p1b-app-isolation` → `agentnexus`（合并提交 `fa6d48e05cd`），
  原始提交 `0a28544c188`、`234f42b4a36` 完整保留；`main` 未动。

## P1-C 合并记录

- M-P1C-01：人工验收（正常启动/关闭/重开无异常）通过后，以 `--no-ff` 普通合并
  `feature/p1c-runtime-stability` → `agentnexus`（合并提交 `5c4ad4e1988`），
  原始提交 `66f02dcc621` 完整保留；`main` 未动。

## P1-C（`feature/p1c-runtime-stability`，零 Runtime 代码改动）

- D-P1C-01：无可复现/可证实的缺陷不改 Runtime——8 项历史异常全部已有防护或属按设计。
- D-P1C-02：CLI `isProcessRunning` 的 legacy `kill(pid,0)` 不动：误判方向是报
  `runtime_unavailable` 而非静默 Ready，且 daemon 侧已有强身份校验；改它超出最小修复。
- D-P1C-03：Daemon 窗口关闭后滞留是温重连设计（disconnect 非 kill），按 profile 归属判定，
  禁止仅凭进程名清理（任务 §四 C + §八 9）。
- D-P1C-04：受控测试必须双 env 对齐（dev 启动只认 `ORCA_DEV_USER_DATA_PATH`），
  测试 profile 一律放仓库外、事后删除；用户实例只读观察。

## P1-B（本轮，`feature/p1b-app-isolation`）

- D-P1B-01：身份走 env 门控覆盖，不做全局字符串替换；内部协议名/`orca` CLI/DB 字段/资源路径
  全部保留以保上游兼容（任务 §四）。
- D-P1B-02：工作区根目录原生可用，不重复开发；只配不写码。
- D-P1B-03：原 `.local-data` 只读核查、不迁移；新 profile 独立验证，用户现存实例全程不碰。
- D-P1B-04：打包身份（`appId`）本轮不动，留待打包轮次，避免与 `sync/*` 反向冲突。

## P1-A 合并记录

- M-P1A-01：旧 profile 人工验收通过后，以 `--no-ff` 普通合并
  `feature/p1a-agent-permissions` → `agentnexus`（合并提交 `d357e355eb6`），
  原始提交 `9c6d0a20be6` 完整保留；`main` 未动。
  （清理：原文此处曾有重复条目，P1-B 已合并为一条。）

## P0

- D-P0-01：未提前开发功能；Orca 原生能力只复用（原生能力清单 14 项分级）。
- D-P0-02：`main` 为官方同步基线零修改；产品主线 `agentnexus`；`feature/*` 开发。
- D-P0-03：隔离靠 `--user-data-dir` + `ORCA_DEV_USER_DATA_PATH`（程序实际读取），
  不靠同名改名（与已安装 Orca 同 `appId`，改名不可行）。
- D-P0-04：上游更新必须经 `sync/*` 验证，用户批准后合入，禁止自动合并。

## P1-A

- D-P1A-01：复用 Orca 原生权限机制（typed choice + 配方 + 迁移），不建独立权限系统。
- D-P1A-02：只改新鲜配置文件两处种子为 ask；历史迁移逻辑不动——老用户行为零变化，
  新用户默认安全。强行改写老用户选择违反任务 §五/§八。
- D-P1A-03：`projectAgentLaunchProfile` 的 legacy YOLO 回退不动。迁移后实际不可达；
  动它会改变未迁移历史路径行为，超出最小修复范围，留待后续轮次评估。
- D-P1A-04：`seed-permission` / `isUntouchedAgentPermission` 不动。新鲜两端均为 ask 后，
  种子语义自然变为 ask 传播；旧版 Host 的 untouched 判定仍以其自身默认度量。
- D-P1A-05：Codex `-s read-only` 审批频繁是设计意图（edit 必问），不切换全盘访问；
  提供 Auto 档作用户可选。`approvals_reviewer=user` 经源码注释与 CLI 双重核验。
- D-P1A-06：测试遵循仓库规则——仅安全边界提交新测试（默认种子回归），
  其余用启动参数捕获与既有套件回归，不伪造模型响应，不做真实模型调用。
