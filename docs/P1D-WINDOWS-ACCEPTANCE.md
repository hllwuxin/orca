# P1D-WINDOWS-ACCEPTANCE — 人工验收步骤

前提：`dist/AgentNexus-0.1.0-portable.exe` 已产出（见 `docs/P1D-BUILD-REPORT.md`）。
全程不创建付费任务、不登录、不改动原版 Orca。Agent 不代判以下任何一项。

## 一、双击启动（普通用户权限）

1. 双击 `dist/AgentNexus-0.1.0-portable.exe`（不要右键"以管理员身份运行"）。
2. 确认：正常打开主界面（首次启动做 onboarding，不要拨 Yolo 开关）。
3. 确认：窗口标题栏含 `AgentNexus`；任务栏为独立分组，不与已安装 Orca 合并。
4. 确认：未弹出管理员提权（UAC）请求。

## 二、Runtime 与隔离

5. 新建 Codex 终端，执行一条只读命令（如 `dir`），预期正常返回；
   执行写文件操作，预期弹出审批（P1-A Ask 默认对正式版同样生效）。
6. 设置页 → Agent 权限显示"请求批准"；`%APPDATA%\agentnexus` 已自动创建，
   `%APPDATA%\orca` 的修改时间未变（正式版不读写原版数据）。
7. 正常关闭程序 → 重新双击打开 → 历史/设置保留。

## 三、与原版 Orca 共存

8. 启动原版 Orca（开始菜单），与 AgentNexus 便携版同时前台运行：
   确认两个窗口标题不同、任务栏分组不同、互不抢占、无一方退出。
9. 在 AgentNexus 中点击任何 `orca://` 链接（如有）：预期仍由原版 Orca 打开
   （正式版不抢注；独立协议为后续事项）。

## 四、退出清理

10. 关闭 AgentNexus 后，用任务管理器确认无残留的 `AgentNexus.exe` 主进程
    （daemon 按设计可能短暂滞留温会话；判定归属看命令行中的 userData 路径，
    禁止仅凭进程名结束他人进程）。

## 五、更快启动备选方案（如便携版 40 秒不可接受）

将 `dist/win-unpacked/` 整体打成 ZIP（`AgentNexus-0.1.0-win-x64.zip`）分发；
用户解压到固定目录后直接双击其中 `AgentNexus.exe`，实测约 5 秒可用。
该形态跳过每次启动的全量解压；更新方式为整体替换目录（本轮不做自动更新）。
是否采用由用户验收后决定；采用则需补充解压包 SHA-256 与目录锁定说明。
