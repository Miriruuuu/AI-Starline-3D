# SLR 回放 v1

每个文件第一行是后续二进制内容的 FNV-1a 64 位十进制校验值，仅用于检测损坏。主体为 MessagePack。写入临时文件再改名。只打开自己生成或信任的录像。

| 字段 | 内容 |
|---|---|
| format / engine / rules | 格式版本、引擎版本与 Clang 构建标识、裁判版本 |
| track / digest / cfg | 赛道 ID、含采样表的配置摘要、种子、圈数、发车轮换、辅助及策略 |
| roster / faults | 身份、外观、发车位、驱动与故障归责 |
| inputs | 每步 8 × 17 字节，每人两个小端 double 加一个位域，低三位为推进、刹车、开火，进入内核时再统一限幅 |
| keys | 第 0 步起每 240 步的完整状态，含选手、弹幕、冷却、检查面位置、事件序号 |
| events / result | 带序号和空间位置的比赛事件、终局快照及排名 |

--verify 从零重演，对比完整关键帧、全部事件和终局，再将 20 个跳转点与顺播比较。--inspect 输出可读 JSON。--observe 重建选手所见。版本、校验、赛道摘要不匹配时拒绝重算。每次变更裁判应更新规则版本，保留对应程序与赛道文件。没有跨平台或任意旧版播放保证。首版仅有两秒快照和事件作为历史数据，未存逐帧渲染视频。

网页打开录像先验证，随后从第 0 步暂停。单步为 1/120 秒。拖动会暂停，恢复之前最近关键帧并推进至目标，清尾迹，补最近一秒有效事件。粒子角度随机，不承诺像素一致。自由观察使用轨道相机。单人幽灵只读取相同赛道的单人计时录像，第一圈按静止发车，之后用最快飞行圈；仅剩第一圈时后两圈不显示。取样按圈内时间与 120 Hz 轨迹对齐，不参与比赛、计时或判罚。

## M3b 三道具战斗录像

v2 Battle 沿用格式 2，engine 改为 starline-2.0-arsenal-zones2- 加编译器版本。支持 arsenal-zones1 断管旧判定，更早的星导录像请用原构建播放。关键帧保存 inventory（含 warp）、mines、seekers、短尾迹和 prev_fire，胶囊布局由赛道和规则版本重建。launch 的 seq 为星导 ID，commit、blast、direct、impact、seeker_wall、lost 的 value 引用该 ID，i 和 other 分别为发射者及目标。blast 与 seeker_wall 为爆点，direct 和 impact 每位受击者各一条，other 指受击者。pickup 的 value 为胶囊编号，整除 3 得到组号。

warp_in、warp_out、warp_wall 表示跃迁开始、自然结束、撞壁退出。mine_drop 记录施放，mine_blast 和 mine_hit 的 value 均引用同一颗水雷 ID。每颗雷可独立起爆，已触发的雷从快照移除。
