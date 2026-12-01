# P1C-UPSTREAM-IMPACT — 上游同步影响评估

## 一、改动面

P1-C 为纯调查轮：**零源码改动**（除非受控运行发现可复现缺陷，届时另立最小补丁）。
上游同步影响：无。

## 二、兼容性（沿用 P1-A/P1-B 结论，复验通过）

- P1-A Ask 默认：`fresh-install-permission-defaults` 8/8（合并后复验）。
- P1-B 独立身份：`dev-instance-identity` 5/5；`main-window-controller` 标题重断言
  已进构建产物（`main-runtime.js` 实测含重断言逻辑）。
- Run/Task/Dispatch/Worker、Agent 接入、工作区与历史：未触碰；worker 相关既有
  75 项在 P1-A 已全过，本轮按需抽验（见 `docs/P1C-RECOVERY-TEST.md`）。
- 原版 Orca 同时运行：隔离机制不变（独立 userData/profile/pipe/锁）；本轮不启动、
  不终止原版进程（用户现存实例全程只读观察）。

## 三、sync 流程适用性

`docs/UPSTREAM_SYNC.md` 继续有效。P1-C 未新增任何上游合入负担；
若未来上游改动 Runtime/daemon/恢复路径，以本轮两份调查文档为对照基线。
