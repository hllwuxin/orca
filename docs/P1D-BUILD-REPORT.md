# P1D-BUILD-REPORT — Windows 便携版构建报告

分支：`feature/p1d-windows-app`。构建命令（仓库外 profile，不碰用户数据）：
`node config/scripts/build-windows-agentnexus.mjs`
（等价 `pnpm run build:win-agentnexus`；前者在后台 shell 下更可靠，见 §4）。

## 一、构建链（复用 Orca 原生管线，未另建）

`build:desktop`（typecheck + `build:desktop:assets`：wsl-guest、CLI、
electron-vite、skills 校验、web-client、mobile-web）
→ `ensure:electron-runtime`（Electron ABI 原生模块校验/重建）
→ `electron-builder --config config/electron-builder.agentnexus.cjs --win --x64 --publish never`。

AgentNexus 差异全部收敛在三处（详见 `docs/P1D-IDENTITY-ISOLATION.md`）：
构建期产品常量（`ORCA_PRODUCT_IDENTITY=agentnexus`）＋独立打包配置
（appId/productName/executableName/空 protocols/publish:null/extraMetadata name/icon/便携 target）
＋三处运行时门控（窗口标题重断言复用 P1-B、orca:// 注册跳过、更新源跳过）。

## 二、构建结果

- EXE：`dist/AgentNexus-0.1.0-portable.exe`（版本号来自 `ORCA_LOCAL_BUILD_VERSION`
  覆盖机制，默认 `0.1.0`；任务要求的目标文件名，未采用 1.4.214 以避免与 Orca
  发布线混淆）。
- 文件大小 249,171,529 字节 ✓（FIX1 修正构建，19:47）
- SHA-256：`7688675EB01D6C353773AF081829CEE9C7011D15564FCEA35E887710A7C542B0` ✓
- 解包版 `dist/win-unpacked/AgentNexus.exe`：249,978,368 字节，
  SHA-256 `33A1A01FF66C5C5EB711E1141802F7469EDE5260E5223DA7030CC73786BFF41E` ✓
  （推荐日常使用）
  （构建日志 `.p1d-fix1-build2.log`，`FIX1_BUILD2_EXIT=0`；首轮 FIX1 构建发现
  renderer 未注入产品常量，修正后重建，以上为修正构建产物。）
- PE：外层为 32 位 NSIS 便携 stub（electron-builder portable 正常形态）；
  内层 `dist/win-unpacked/AgentNexus.exe` 为 **x64**（`Machine=0x8664`）✓
- 文件版本信息：ProductName=`AgentNexus` ✓，FileVersion=ProductVersion=`0.1.0` ✓；
  FileDescription 沿用 Orca 描述文案（中性），CompanyName=`stablyai`（沿用配置，
  正式品牌确定后替换，见遗留项）。
- 解包诊断版：`dist/win-unpacked/`（完整保留，可直接运行内层 EXE 诊断）。
- 打包内全部随包校验通过：node-pty 加载、daemon-entry（plain Node 可加载）、
  插件×2、serve payload 119 项、902 文件 minify、签名（自签名，本地构建无证书）。
- 打包产物含产品常量（`com.agentnexus.app` 已进 `app.asar`），
  出包时 `extraMetadata.name='agentnexus'` 已写入。

## 三、构建过程问题与处理（诚实记录）

1. `build:desktop:assets` 含 `mobile-web` 打包，要求 `pnpm -C mobile install --frozen-lockfile`
   （与官方 `build:win` 同等要求，非 AgentNexus 新增；已按仓库文档补装）。
2. 打包前 `beforeBuild` 原生 `--force` 重建因用户进程锁文件失败
   （`EPERM unlink .../orca_windows_registry.node`，持有者为用户现存的两个
   daemon 进程 22228/32132，按设计滞留）。
   未终止任何用户进程；改用仓库官方逃生通道 `ORCA_REUSE_PREPARED_NATIVE_RUNTIME=1`
   并已 bake 进构建脚本 `build-windows-agentnexus.mjs`（含注释说明理由；
   上游 `build:win` 保持默认严格行为）。
3. 后台 shell 下 `pnpm run build:win-agentnexus` 报"脚本不存在"而前台正常：
   harness 后台环境 quirks；改用绝对路径 `node config/scripts/...` 执行，
   `package.json` 入口保留（前台可用）。

## 四、产物验证（已完成，以上结论来自实测）

- [x] EXE 存在且大小非零（FIX1 修正构建 249,171,529 字节）
- [x] 内层为 x64（`dist/win-unpacked/AgentNexus.exe`，`Machine=0x8664`；
      外层为便携 stub，属正常形态）
- [x] 文件版本信息产品名为 AgentNexus，版本 0.1.0
- [x] SHA-256 已记录（FIX1 修正构建 `7688675E...A7C542B0`）
- [x] 打包产物含产品常量（`app.asar` 内含 `com.agentnexus.app` 分支）
- [ ] 双击以普通用户权限启动——待用户人工验收（程序化启动已验证 Ready，
      见 `docs/P1D-WINDOWS-ACCEPTANCE.md`）

## 五、启动性能实测（A=便携版，B=解包版直启，同机隔离 profile，各 3 次）

| 指标              | A 便携版                                    | B 解包直启             |
| ----------------- | ------------------------------------------- | ---------------------- |
| 窗口出现          | 未测得（stub 进程无窗口句柄，见方法说明）   | 2.1s / 1.3s / 1.3s     |
| runtime.json 落盘 | run1 35.1s；run2/3 读到旧文件（伪影，见下） | run1 2.2s；run2/3 同左 |
| CLI status Ready  | 39.9s / 39.6s / 37.9s                       | 7.1s / 4.3s / 4.8s     |

结论：**便携 stub 解包是主导瓶颈**。相同 payload 下解包直启约 5s 可用，
便携版稳定在约 38-40s（每次启动全量解压 237MB + 安全软件扫描，无缓存收益；
run2/3 无加速即证）。run2/3 的 runtime.json 时间为读到旧文件所致
（新进程覆盖前采样），属测量伪影，不影响 Ready 结论（CLI 查的是 live 状态）。
更快形态：发布 `win-unpacked` 解包版压缩包（用户解压一次，
之后每次 5s 级启动；见 `docs/P1D-WINDOWS-ACCEPTANCE.md` 备选方案）。
测量脚本为仓库外临时脚本（未入库），方法：前台启动 → 轮询窗口句柄 /
runtime.json / CLI status，每种 3 次。

原始数据（保留备查）：A Ready = 39.9 / 39.6 / 37.9s（均值约 39.1s）；
B Ready = 7.1 / 4.3 / 4.8s（均值约 5.4s）；B 窗口出现 = 2.1 / 1.3 / 1.3s。
用户决定：日常使用优先 win-unpacked 解包版，后续可制作安装器；
Portable 保留为备用分发，不再优化其解压速度（见 DECISIONS D-P1D-06）。
