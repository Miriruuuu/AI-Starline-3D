# STARLINE v1 基线归档（`v1-baseline`）

> 本目录归档 Gameplay v2 开工前的完整可运行 v1 规则基线（`rules = 1`），用于后续 M1/M2/M3 实飞对照、回放兼容性验证与性能基准比较。

## 归档内容
- Git 标签：`v1-baseline`
- 规则文档：[../../game-rules.md](../../game-rules.md)（Rules v1）
- 参考录像：
  - `arc-solo-seed0.slr`（`arc` / `solo` / `seed = 0` / 3 圈 / `9938 ticks` / `13 events` / 完赛 `82.812s`）
  - `arc-battle-seed0.slr`（`arc` / `battle` / `seed = 0` / 3 圈 / `10241 ticks` / `904 events` / 冠军 `71.249s`）

## 启动与复验命令（Windows PowerShell）
```powershell
# 1. 构建 C++ 内核与前端
. ./scripts/env.ps1
cmake --build build -j
ctest --test-dir build --output-on-failure
Push-Location web; npm.cmd run build; Pop-Location

# 2. 复验 v1 参考录像（含 20 次关键帧跳转校验）
./build/starline_arena.exe --verify docs/archive/v1-baseline/arc-solo-seed0.slr --runs 5
./build/starline_arena.exe --verify docs/archive/v1-baseline/arc-battle-seed0.slr --runs 5

# 3. 启动本地 Web 对战服务（默认 http://127.0.0.1:5210）
./build/starline_host.exe
```
