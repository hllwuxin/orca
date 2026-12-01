# DECISIONS — AgentNexus 决策记录

## P1-A 合并记录

- M-P1A-01：旧 profile 人工验收通过后，以 `--no-ff` 普通合并

- M-P1A-01：旧 profile 人工验收通过后，以 `--no-ff` 普通合并
  `feature/p1a-agent-permissions` → `agentnexus`（合并提交 `d357e355eb6`），
  原始提交 `9c6d0a20be6` 完整保留；`main` 未动。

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
