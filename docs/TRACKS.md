# 配一条赛道

复制 assets/tracks/wave.json 到 assets/tracks/test.json，改 id 为 test、name 为显示名，修改 points 中的 Y 或 X。重启 host 前先从项目根目录运行以下命令。

~~~powershell
./build/starline_arena.exe --track test --bake build/test.frames
./build/starline_arena.exe --track test --seeds '1,2,3' --rotate --quiet
~~~

重启后从下拉列表选择它，点赛道预览检查俯视和侧视金环。只有 .json 源配置放进 tracks。新增赛道默认启动时烘焙，--bake 可导出同一几何供检查。arc 是特例，直接读取原型 arc.frames，修改它的控制点时请改用新 ID。

- id 限小写英文、数字、下划线和短横线。版本 version、世界 world（支持 event-horizon、clockwork、atlantis、celestial、frostheim、evergreen）、modes 数组（solo、classic、battle）进入摘要。
- points 是米制闭合控制点，不重复末点。向心 Catmull-Rom，6400 段估算弧长，samples 个等距截面。平行移动初始右轴并沿圈分配接缝扭转。原始参考文件由 tools/freeze.mjs 导出。
- radius 为管壁半径，选手中心留 1.24 米。bands 是缩管数，需为 3 的倍数，offset 为首处圈长比例。depth、pulse 是平均和振幅，frequency 单位为弧度每秒。喉部两侧 14 米平段，再各 25 米缓肩。仅战斗模式收缩。
- grid 是八个 [x,y] 出发点。gates 是有序 [圈长比例,x,y] 数组，金环半径 3.85 米。planes 递增且以 1 结束，检查面不可跳过。
- 加载时校验法线、闭合、出发间距、最小净空、金环最窄时的可达性、世界径向边界。径向检查无法覆盖每件场景装饰或排除自交，请实飞检查。Web 预览是二维投影，未包含管壁厚度。
