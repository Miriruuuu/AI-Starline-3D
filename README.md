# STARLINE · 星轨竞速

黑洞事件视界与六大宇宙世界中的三维飞行竞速。Windows x64 本地版。权威规则书见 [游戏规则与物理规格书](docs/game-rules.md)，设计愿景见 [GAME_DESIGN.md](docs/GAME_DESIGN.md)，历史 1.0 交接与验收归档在 `docs/archive/`。

## 开始飞行

当前开发版支持四条世界主赛道，默认进入引力断层·极光。可在主页选择主场，在对局配置单独换景。详见 [赛道清单](docs/game-rules.md#7-检查面计圈排名与官方赛道)。

历史发行版可解压 [15 款载具试玩包](release/STARLINE-Crafts-R4.zip)，双击 start.bat，保留启动窗口。游戏与 Bot 都在本机运行，网页地址为 [本机入口](http://127.0.0.1:5210/)。关闭窗口即可停止。首次建议选引力弧线和战斗竞速，再换潮汐折返。按 Esc 看说明，完整操作见 [PLAY.md](PLAY.md)。

点击 START 进入展示台，选择载具，按住 Shift 试飞。可同时拖动旋转、滚轮缩放。最后四款为东方游龙、绯樱和伞、零式光轮和深海梦境。

[全 15 款动态展示](release/STARLINE-15.mp4)使用游戏渲染器、演示镜头和模拟飞行事件。[载具清单和开发记录](docs/CRAFT_DESIGN.md) · [初版九款验收](docs/craft-review/DELIVERY.md) · [历史 1.0 试玩包](release/STARLINE-1.0.zip)

网页在同一浏览器、同一端口保存灵敏度、音效、输入方式、辅助开关和按模式划分的最快圈。录像在启动目录 replays，示例为 reference.slr。网页载入错误时先确认端口、目录可写、Chrome 或 Edge 启用 WebGL 2。切换构建前退出旧进程。直接打开 index.html 无法连接比赛。

## 开发

使用 PowerShell 7、LLVM-MinGW x64 UCRT、CMake、Node.js 22 和 npm。脚本优先用本机 AI-Mage/build/tools 的 CMake 4.4.4 和 LLVM-MinGW 20261104，也可将相同工具加入 PATH。原生依赖已随源码收录，前端锁定 package-lock.json。首装 npm 需要网络或已缓存依赖。CivetWeb 1.16 和 nlohmann/json 3.11.3 的授权在 third_party 下。

~~~powershell
Set-Location D:/SOLO/AI-Starline-3D
./scripts/build.ps1
./start.bat
~~~

只改网页可在 web 中执行 npm.cmd run build 再刷新，或启动 npm.cmd run dev 并访问 5211。修改核心后停止旧 host，重新构建。打包用 ./scripts/package.ps1 -Name STARLINE-next，目标目录需为新目录。原 Demo 仅用于重新提取对照数据，运行和构建无须其他游戏源码。

~~~powershell
./build/starline_arena.exe --rules 2 --track horizon-aurora --mode classic --seeds '0,7,19' --rotate > build/series.jsonl
./build/starline_arena.exe --bot ./build/reference_bot.exe --save replays/sample.slr
./build/starline_arena.exe --verify replays/sample.slr --runs 100
./build/starline_arena.exe --inspect replays/sample.slr > build/sample.json
~~~

arena 每场向标准输出写一行 JSON，耗时在标准错误。--quiet 只报汇总。--casual 开启娱乐预设，--style 1 巡航、2 追环、3 追击，默认混合。--rotate 为同一组人轮换 8 个发车位。--laps 1 适合快速测试。仅接入可信 Bot。

[游戏规则](docs/game-rules.md) · [设计愿景](docs/GAME_DESIGN.md) · [架构](docs/ARCHITECTURE.md) · [赛道](docs/TRACKS.md) · [选手协议](docs/PILOT_PROTOCOL.md) · [录像](docs/REPLAY.md)

