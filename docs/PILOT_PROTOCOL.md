# 选手接口

## 三道具协议 5 · v2 战斗竞速

更新并重新编译 SDK。首字段为 5，rules 仍为 2。v2 Solo 和 Classic 保持协议 2。基础字段顺序沿用下文，v2 的 energy 是格数，cd 是剩余爆发步数，brake 忽略，fire 上升沿使用库存，必须先回 0 再次按下。旧式 shots 数为 0。

协议 5 在基础记录末尾依次追加以下字段，以空格分隔。

- 每名选手一组 item collected target warp canDrop。item 为 0 空、1 星导、4 水雷或 9 跃迁。warp 是剩余跃迁步数，canDrop 是当前可布雷位置标记。collected 按圈和组编号标位。target 为当前预计可锁定选手下标，空槽或不可用时为 -1，实际以飞行后裁决为准。
- 胶囊总数，随后每枚 s x y item，s 为圈内里程。连续三枚一组，collected 位号为圈号 × 每圈组数 + 组号，均从零开始。
- 星导数，随后每枚 id owner target born freeze s x y ax ay。born、freeze 采用绝对步号，freeze 为 -1 表示仍在追踪。s 为累计里程，ax ay 为目标截面落点。

- 水雷数，随后每枚 id owner born index s x y。同组共用 owner 与 born，index 为 0–2。出生 54 步后武装，第 600 步移除。距离按环线计算。

## v1 原版

使用 [pilot.hpp](../sdk/cpp/pilot.hpp) 的 pilot::run 回调。先试 [reference.cpp](../sdk/cpp/reference.cpp)。仅限本地可信选手。进程有当前用户权限，独立进程不提供沙箱。

~~~powershell
. ./scripts/env.ps1
clang++ -std=c++20 -O2 -static sdk/cpp/reference.cpp -o build/mybot.exe
Get-Content sdk/cpp/sample.txt | ./build/mybot.exe
./build/starline_arena.exe --bot ./build/mybot.exe --track arc --save replays/first.slr
./build/starline_arena.exe --observe replays/first.slr --pilot 0 > build/obs.txt
Get-Content build/obs.txt | ./build/mybot.exe > build/replies.txt
~~~

--bot 按选手编号重复传入，最多 8 个。--observe 从已验真的录像按决策间隔重建观测，可单独检查任意编号。不要把诊断写入 stdout。观测序列首行包括初始化信息，此后每行重复元数据，不需要握手。

## 空格分隔的单行协议

~~~text
1 tick me interval battle assist laps seed length gap gx gy kx ky radius ahead n m rules hz track trackVersion digest
随后同一行依次追加 n 组选手和 m 组弹丸
s x y v vx vy energy cd shield done
owner s x y vx vy life
~~~

米、秒制。me 和 owner 从零开始。s 累计，截面右和上为正，v 为纵向速度。done 为冲线时刻，0 代表未完赛。gap 是下一环沿线距离，gx、gy 为环心。曲率在 s + v × 0.29 处取样。radius、ahead 分别为当前位置和前方 30 米在当前时刻的管壁半径，中心净空另减 1.24 米。digest 标识烘焙配置。rules 为 1，hz 为 120。

每行回复 tick x y boost brake fire 并刷新，后三位为 0 或 1。向量超长会归一，刹车优先。持续射击由裁判检查冷却。标准算法赛默认每 6 步取样并保持动作，--interval 可改为 1 至 120。真人局内置策略每步决策，外部保持 20 Hz。赛前按种子、发车轮换和规则区分成绩。

同一边界先向全部存活进程送出观测，再轮询回复。默认 25 ms，首轮至少 250 ms，--budget 以毫秒设置。按各自送出时间记截止。异常会记录选手号、tick 与原因，切换内置策略完成余程。exit 代表断管或退出，timeout 为等待超时，invalid 为非法格式，stale 为观测编号不符，overflow 为缓冲超过 512 字节。结果由 arena 输出到 JSON 行或读取录像 result、faults，Bot 从标准输入读至结束即可。当前采用 Windows 管道和软时限，尚未做针对恶意程序的资源隔离或严格实时仲裁。
