# STARLINE 1.0 本机验收

Windows x64，LLVM-MinGW Clang 23.1.5，CMake 4.4.4，Release，核心关闭浮点运算融合。Node 22.19、Vite 6.4.6，Chrome 无头模式。数据是单台开发机的实测，不能外推其他机器。

## 原型迁移与裁判

- [原型清单](reference/manifest.json)、[八人基线](reference/battle.json)、原型截图在 reference。tools/freeze.mjs 在项目根执行，依赖相邻的原 Demo，会重新生成测试与赛道参照，仅在更新基线时使用。
- tests/reference.txt 包含巡航、反向制动、上拉、贴壁、追环、缩管战斗六组，每组 3600 步。CTest 比较 s、截面、速度、能量和计数。21,600 步未触发差异阈值，最大位置误差 6.594 × 10⁻¹² 米。C++ 重烘焙首圈长度差 2.501 × 10⁻¹² 米，正式首图仍用导出帧。
- --casual 默认八人全自动战斗对照，八人顺序和命中、碰撞统计一致，最大冲线时间差 6.04 × 10⁻¹² 秒。刻意改动包括允许套圈接触与命中、分模式纪录和算法预设关闭追赶。原型 CPU 计时不能与不同策略频率的 C++ 数字直接比较。
- CTest 的 race 通过两图三模式各 18 场共 108 场、跨圈挤撞、跨圈命中、保护和输入校验。faults 用 5 个故障进程与 3 个正常参考进程同场，正确记录 exit、timeout、invalid、stale、overflow，降级后完赛和重演通过。
- 最终包 reference.slr 为 9483 步，893 个事件，1,548,695 字节。100 次从零重演和 20 个跳转对照通过。临时 trial 图把 wave 的 Y 乘 0.85，长度约 1739.5 米。带参考 Bot 完赛后，重启服务，网页定位到第 105 步的 strike 事件。已验证新增地图无需修改内核。

## 性能与交付

| 测项 | 记录 |
|---|---|
| arena --runs 100 --quiet | arc 八人算法战斗，seed 0，无写盘。总计 1895 ms，52.76 场/秒，纯 step 平均每场 18.04 ms，单步 P99 0.003 ms，进程峰值工作集 12.48 MiB |
| 单个参考进程与录像 | 最终打包样本总计 786 ms，其中落盘约 6.72 ms，包含序列化 |
| 八个独立参考进程 | 最终包一场约 2504 ms，无故障，含进程启动、通信、计算和退出 |
| 1080p 八人战斗 | Chrome ANGLE D3D11，Intel Arc B580，参考 Bot 开启。1597 个 rAF 间隔 P50/P95/P99 为 5.0/5.1/5.1 ms，超过 50 ms 一次。137 条有确认的输入记录 P50/P95/P99 为 15/20/20.1 ms |
| 最终 ZIP 解压运行 | Chrome 1200 × 720 自动操控跑完三圈 72.37 秒，命中 18、中弹 4、碰撞 13，重开、暂停、切换模式通过。没有依赖 Vite 开发服务 |

rAF 与 ack 在网页绘制前采样，包含输入合并，不能代表物理屏幕显示时间。1080p 是短程采样，未做长期掉帧或多机测试。手感、双击启动时系统默认浏览器行为及另一台干净 Windows 的安装体验待真人确认。重放保证仅限同一构建。真实恶意 Bot 沙箱、精确场景穿模检测和线上联机均不在本次验收内。

## 复测

~~~powershell
. ./scripts/env.ps1
ctest --test-dir build -V
./build/starline_arena.exe --runs 100 --quiet
./build/starline_arena.exe --verify release/STARLINE-1.0/replays/reference.slr --runs 100
$bots = @('--bot','./build/reference_bot.exe') * 8
./build/starline_arena.exe @bots
~~~

先在另一个窗口运行试玩包 host，保持 5210 可用。以下测试需要 Chrome 和已安装 web 依赖，会在启动目录写录像。

~~~powershell
Set-Location web
node check.js --full
node verify.js http://127.0.0.1:5210
~~~

[菜单](screens/menu.jpg) · [收缩区](screens/throat.jpg) · [弹幕](screens/barrage.jpg) · [结算](screens/end.jpg)
