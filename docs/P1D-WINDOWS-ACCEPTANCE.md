# P1D-WINDOWS-ACCEPTANCE — 人工验收步骤

前提：两份产物均已产出（见 `docs/P1D-BUILD-REPORT.md`）：
`dist/win-unpacked/AgentNexus.exe`（**推荐日常使用**，实测约 5.4s 可用）与
`dist/AgentNexus-0.1.0-portable.exe`（单文件备用，实测约 39.1s）。
全程不创建付费任务、不登录、不改动原版 Orca。Agent 不代判以下任何一项。

## 一、启动（普通用户权限）

1. 双击 `dist\win-unpacked\AgentNexus.exe`（推荐；便携版同样可验收）。
2. 确认：正常打开主界面（首次启动做 onboarding，不要拨 Yolo 开关）。
3. 确认：窗口标题为 `AgentNexus`；任务栏为独立分组，不与已安装 Orca 合并。
4. 确认：未弹出管理员提权（UAC）请求。

## 一之二、产品文案品牌（FIX1 重点）

5. onboarding/首启引导：标题与品牌位显示 `AgentNexus`，不再出现 `Orca` 字样。
6. Bots 引导弹窗（截图问题项）：eyebrow 显示 `AgentNexus Bots`（非 `Orca Bots`）。
7. 菜单/托盘：`About AgentNexus`、`Hide AgentNexus`、托盘提示 `AgentNexus`。
8. 设置 → 卸载/关于/退出确认对话框：产品名显示 `AgentNexus`。
9. 刻意保留：账号登录、更新提示、`Orca CLI skill`、`Update Orca on …`、
   `orca://` 协议、`.orca` 目录等仍显示 Orca（事实性表述，属预期）。

## 二、Runtime 与隔离

10. 新建 Codex 终端，执行一条只读命令（如 `dir`），预期正常返回；
    执行写文件操作，预期弹出审批（P1-A Ask 默认对正式版同样生效）。
11. 设置页 → Agent 权限显示"请求批准"；`%APPDATA%\agentnexus` 已自动创建，
    `%APPDATA%\orca` 的修改时间未变（正式版不读写原版数据）。
12. 正常关闭程序 → 重新双击打开 → 历史/设置保留。

## 三、与原版 Orca 共存

13. 启动原版 Orca（开始菜单），与 AgentNexus 便携版同时前台运行：
    确认两个窗口标题不同、任务栏分组不同、互不抢占、无一方退出。
14. 在 AgentNexus 中点击任何 `orca://` 链接（如有）：预期仍由原版 Orca 打开
    （正式版不抢注；独立协议为后续事项）。

## 四、退出清理

15. 关闭 AgentNexus 后，用任务管理器确认无残留的 `AgentNexus.exe` 主进程
    （daemon 按设计可能短暂滞留温会话；判定归属看命令行中的 userData 路径，
    禁止仅凭进程名结束他人进程）。

## 五、更快启动备选方案（如便携版 40 秒不可接受）

将 `dist/win-unpacked/` 整体打成 ZIP（`AgentNexus-0.1.0-win-x64.zip`）分发；
用户解压到固定目录后直接双击其中 `AgentNexus.exe`，实测约 5 秒可用。
该形态跳过每次启动的全量解压；更新方式为整体替换目录（本轮不做自动更新）。
是否采用由用户验收后决定；采用则需补充解压包 SHA-256 与目录锁定说明。
