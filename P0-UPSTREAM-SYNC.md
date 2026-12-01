# P0-UPSTREAM-SYNC — 上游更新机制验证记录

（流程文档见 `docs/UPSTREAM_SYNC.md`，本文件为 P0 实际执行记录。）

## 1. 配置

```powershell
git remote add upstream https://github.com/stablyai/orca.git
git fetch upstream --tags
git fetch upstream main --depth=50
```

- `origin`: `https://github.com/hllwuxin/orca.git`
- `upstream`: `https://github.com/stablyai/orca.git`
- 默认分支：`main`（两侧一致）

## 2. P0 实测差异

- `origin/main = 3e95bd920f`（2026-11-30，`fix(google): use card-colored ring... (#53063)`）
- `upstream/main = ba3f86f214`（`fix(clone): suggest the Azure DevOps project... (#53665)`）
- `git rev-list --left-right --count origin/main...upstream/main` → `0 ahead / 20 behind`
- 版本：两侧 `package.json` 同为 `1.4.214`
- 上游前 8 提交已记录于 P0-SOURCE-BASELINE §4

## 3. 本轮动作

- [x] 拉取 upstream 并对比（`fetch` + `log` + `rev-list` + `show package.json`）
- [x] 编写 `docs/UPSTREAM_SYNC.md`（含 PowerShell 全流程、门禁、安全回归、迁移检查、回滚策略）
- [ ] 建立 `sync/*` 临时分支并合并测试 — **未执行**（P0 按任务要求仅建立机制，不提前合上游更新；记为后续首个 sync 周期事项）
- [ ] 合并冲突检测 — **未触发**（未建 sync 分支；机制已文档化）
- [ ] 自动测试/Windows 构建/安全回归/迁移检查 — **未在 sync 分支执行**（主线构建与抽查测试已通过，见 P0-WINDOWS-BUILD；sync 门禁留待首次同步时执行）

## 4. 结论

上游同步机制：文档 **PASS**（可复制命令已给出）；首次实际同步演练：**PARTIAL**（有意推迟，非失败，需用户验收 P0 后再排期）。
不自动将未经测试的上游更新合并到 `agentnexus` — 本轮零合并，符合要求。
