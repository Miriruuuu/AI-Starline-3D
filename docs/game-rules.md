> v2 战斗竞速采用 [P1.1 追踪星导](ITEM_DESIGN.md)。右键或空格发射，三胶囊单槽，锁定前方 8–220 m，爆炸半径 6 m，最大损速 25 m/s。原版射击规则只适用于 v1。

# STARLINE · 星轨竞速 — 游戏规则与物理规格书（Rules v1）

> 本文档是 **STARLINE · 星轨竞速** 的权威规则说明书与 AI 算法对抗大赛官方参考手册，精确定义当前 C++20 确定性内核（`rules = 1`）的坐标系、三维管道几何、飞行物理、能量管理、碰壁反弹、金环加速、动态缩管、碰撞与弹幕战斗、计圈仲裁及 Bot 通信协议。  
> 人类操控与本地游玩指引见 [PLAY.md](../PLAY.md)；开发愿景与后续机制路线见 [GAME_DESIGN.md](GAME_DESIGN.md)。

---

## 1. 坐标系、时间步长与比赛框架

### 1.1 管道局部坐标系 `(s, x, y)`
STARLINE 的所有物理判定均在**沿赛道中心曲线建立的局部管道标架**中进行，确保立体翻滚与急弯赛道无万向节锁且物理与渲染完全一致：

- **`s`（累计弧长，单位 `m`）**：沿赛道中心线前进的累计有效里程，`s >= 0`；圈内位置取模 `wrap(s) ∈ [0, length)`。
- **`x`（截面水平坐标，单位 `m`）**：沿管道当前截面右向单位向量 `r`，**向右为正**。
- **`y`（截面竖直坐标，单位 `m`）**：沿管道当前截面向上单位向量 `u = r × t`，**向上为正**。
- **跨圈最短有向距离 `delta(ds)`**：将任意两名选手或弹丸的里程差折叠至 `[-length/2, +length/2]`，用于允许**套圈时的物理碰撞与弹幕命中**，同时避免三维欧氏空间中立交交叉段误判。

### 1.2 仿真步长与决策频率
| 参数 | 数值 | 说明 |
|---|---:|---|
| 物理固定步长 `hz` / `dt` | `120 Hz` (`1/120 s ≈ 8.333 ms`) | 全程整数 `tick` 推进，确定性复现 |
| 外部 Bot 默认决策间隔 `interval` | `6 ticks` (`20 Hz`) | 每 6 步采样观测一次并保持动作，可通过 `--interval 1..120` 调整 |
| 标准比赛圈数 `laps` | `3` 圈 | 支持 `1 ~ 3` 圈（1 圈常用于热身与快速测试） |
| 参赛人数 | `8` 人（`battle` / `classic`） / `1` 人（`solo`） | 选手索引 `i ∈ [0, 7]`，外观编号与出生槽位解耦 |
| 单局安全上限 | `120,000 ticks`（`1000 s`） | 无渲染批跑超限判 DNF |

### 1.3 每 Tick 严格裁决顺序
每一物理步（`Race::step`）严格按以下顺序执行：
1. `tick` 递增，清空本步事件队列，计算全场领跑者里程 `leader = max(p.s)`；
2. 校验并归一化所有存活选手输入（`PilotAction::valid()`）；
3. 按选手编号 `i = 0..n-1` 依次执行 `fly()`：更新能量与锁定 → 纵向速度 → 截面加速度与离心外甩 → 管壁碰撞与反弹 → 累计里程推进 → 金环检测 → 检查面与计圈/冲线判定；
4. 若为 `battle` 模式，执行 `battle()`：
   - 存活选手（未冲线）更新冷却/护盾/受击状态，处理开火发射五连弹幕；
   - 执行 **5 遍** 选手间横向分离与管壁约束（首遍施加碰撞冲量与追尾减速）；
   - 按逆序更新所有在途弹丸：位移 → 出界/超时消散 → 命中存活对手判定。

> **冲线优先原则**：同一步内先结算冲线，已冲线选手立即退出战斗交互（不再被击中或碰撞），但其冲线前已发射的在途弹丸继续存在。

---

## 2. 比赛模式与规则预设

| 模式 ID | 中文名 | 人数 | 选手碰撞 | 周期缩管 | 前向弹幕 | 适用场景 |
|---|---|---:|:---:|:---:|:---:|---|
| `battle` | **战斗竞速** | 8 | 开启 | 开启 | 开启 | 主打模式，空间抢位与弹幕博弈 |
| `classic` | **经典竞速** | 8 | 关闭 | 关闭 | 关闭 | 纯竞速走线与能量规划对照 |
| `solo` | **极限计时** | 1 | 关闭 | 关闭 | 关闭 | 单人刷圈与同赛道幽灵追逐 |

### 娱乐预设 vs 算法标准赛（`contest`）
- **娱乐预设（`assist = true`）**：仅在 `battle` 模式生效，为落后领跑者超过 `22 m` 的选手提供温和追赶速度加成（见第 4.2 节），便于真人娱乐局保持悬念。
- **算法标准赛（`contest = true`，`starline_arena` 默认）**：强制 `assist = false`，所有选手严格共享同一套物理上限，支持 `--rotate` 8 槽位轮换消除出生位置偏差。
- 本地最快圈纪录按 `(track, mode, assist/standard)` 严格分榜保存。

---

## 3. 选手动作接口与输入校验

每名选手（真人或 Bot）每步提交统一动作结构 `PilotAction`：

| 字段 | 类型 / 范围 | 规则与校验 |
|---|---|---|
| `x` | `double ∈ [-1, 1]` | 截面水平推力，**向右为正** |
| `y` | `double ∈ [-1, 1]` | 截面竖直推力，**向上为正** |
| `boost` | `bool (0/1)` | 超频推进（消耗能量） |
| `brake` | `bool (0/1)` | 姿态制动（减速并强化横向阻尼） |
| `fire` | `bool (0/1)` | 发射前向五连齐射（仅 `battle` 模式有效） |

**统一校验规则**：
1. 若 `x` 或 `y` 为非有限数值（`NaN` / `Inf`），整帧动作归零为 `{0, 0, false, false, false}`；
2. 二维推力向量按**单位圆限幅**：若 `hypot(x, y) > 1`，则除以 `hypot(x, y)` 归一化（斜向推力不大于轴向推力）；
3. **制动优先**：同时按下 `boost` 与 `brake` 时，强制 `boost = false`。

---

## 4. 飞行物理与能量系统

### 4.1 能量与过载锁定
| 参数 | 数值 | 说明 |
|---|---:|---|
| 能量范围 | `[0, 100]` | 开局满能 `100` |
| 耗尽锁定阈值 | `energy <= 0` | 触发 `lock = true`，锁定期间无法开启 `boost` |
| 解锁恢复阈值 | `energy >= 26` | 能量回充至 `26` 以上自动解除锁定 |
| 推进耗能速率 | `-21 / s` | 满能可持续推进约 `4.76 s` |
| 自然回能速率 | `+8 / s` | 未推进时匀速恢复；从 `0` 回至解锁需 `3.25 s` |
| 穿金环回能 | `+24` | 上限钳位在 `100`，并附带 `0.84 s` 穿环爆发加速 |

### 4.2 纵向速度模型（自动巡航 + 推进/制动/穿环）
令追赶系数：
$$\text{catchup} = \begin{cases} \text{clamp}\!\left(\dfrac{s_{\text{leader}} - s - 22}{83},\, 0,\, 1\right) & \text{若 } \text{assist} = \text{true} \\ 0 & \text{否则} \end{cases}$$

各状态的目标巡航极速 `top` 与加/减速度上限如下（优先级从上到下）：

| 状态 | 触发条件 | 目标速度 `top` | 加速上限 | 减速上限 |
|---|---|---:|---:|---:|
| **制动** | `brake == true` | `24 m/s` (`86 km/h`) | `27 m/s²` | `58 m/s²` |
| **穿环加速** | `charge > 0`（持续 `0.84 s`） | `91 m/s` (`328 km/h`) | `76 m/s²` | `14 m/s²` |
| **超频推进** | `boost == true` 且未锁定 | `80 + 5·catchup` m/s（标准 `288 km/h`） | `42 m/s²` | `14 m/s²` |
| **自动巡航** | 默认状态 | `51 + 13·catchup` m/s（标准 `184 km/h`） | `27 m/s²` | `14 m/s²` |

每步速度更新：
$$v \leftarrow v + \text{clamp}(\text{top} - v,\; -\text{decel}\cdot dt,\; +\text{accel}\cdot dt)$$

### 4.3 弯道内外线、离心外甩与截面惯性
在当前里程 `s` 处读取赛道曲率 `(kx, ky)`（单位 `1/m`，沿截面右/上方向的弯曲率）：

- **内外线弧长修正系数**：
  $$\text{bend} = \max\!\left(0.48,\; 1 - x\cdot k_x - y\cdot k_y\right)$$
  - **战术意义**：切入弯道内侧时 `x·kx + y·ky > 0` → `bend < 1` → 相同速度 `v` 下每步获得的赛道里程增量 $\Delta s = \dfrac{v\cdot dt}{\text{bend}}$ **显著增大**（内线更短更快）！
- **高速离心外甩加速度**：
  $$\text{lateral} = \frac{v^2}{\text{bend}} \cdot \left(1 - \text{clamp}\!\left(1 - \frac{v}{83},\; 0.15,\; 0.82\right)\right)$$
  - 速度越接近 `83 m/s`，高速跟弯辅助越弱、外甩越强，必须提前抢线或适当降速过弯。
- **截面横向阻尼 `drag`**：
  $$\text{drag} = \begin{cases} 5.4\text{ /s} & \text{制动状态} \\ 2.36 - 0.64\sqrt{a_x^2 + a_y^2}\text{ /s} & \text{常规状态} \end{cases}$$
  - 松开转向时阻尼更高（`2.36 /s`），方便回稳；满推转向时阻尼较低（`1.72 /s`），保持流畅惯性滑行。
- **截面速度与位置积分**：
  $$v_x \leftarrow v_x + (48 a_x - \text{drag}\cdot v_x - k_x\cdot\text{lateral})\,dt, \quad x \leftarrow x + v_x\,dt$$
  $$v_y \leftarrow v_y + (48 a_y - \text{drag}\cdot v_y - k_y\cdot\text{lateral})\,dt, \quad y \leftarrow y + v_y\,dt$$
- **向前里程积分**：
  $$s \leftarrow s + \frac{v\cdot dt}{\text{bend}}$$

### 4.4 管壁碰撞与反弹
- 选手碰撞体半径预留 **`1.24 m`**，当前可用中心净空半径为：
  $$\text{room} = R_{\text{track}} - 1.24 - \text{squeeze}\!\left(s + \frac{v\cdot dt}{\text{bend}},\, t\right)$$
  （`classic` / `solo` 模式 `squeeze ≡ 0`）
- 当 $r = \sqrt{x^2 + y^2} > \text{room}$ 时触发管壁碰撞：
  1. 位置钳位至管壁内缘 $(x, y) \leftarrow \text{room}\cdot(n_x, n_y)$，其中 $(n_x, n_y) = (x/r, y/r)$；
  2. 计算法向撞击速度 $v_n = \max(0,\; n_x v_x + n_y v_y)$；
  3. **弹性反弹**（法向恢复系数 `e = 0.63`）：
     $$(v_x, v_y) \leftarrow (v_x, v_y) - 1.63\,v_n\,(n_x, n_y)$$
  4. **撞壁损速惩罚**：若 $v_n > 2.2\text{ m/s}$ 且不处于撞壁冷却（`hit == 0`）：
     - 进入 `0.24 s` 撞壁冷却（`hit = 0.24`），`hits += 1`；
     - 纵向速度衰减：$v \leftarrow \max\!\big(16,\; v - \min(30,\; 0.83\,v_n)\big)$，触发 `hit` 事件。

---

## 5. 金环、检查面与计圈排名

### 5.1 金色加速环（Gold Gates）
- 判定条件：本步里程跨越下一金环位置 `wrap(g.s - old_s) <= s - old_s`，且穿过瞬间截面距离 $\sqrt{(x - g_x)^2 + (y - g_y)^2} < 3.85\text{ m}$。
- 穿环奖励：能量 `+24`（上限 `100`），激活 **`0.84 s`** 穿环加速（目标速度跃升至 **`91 m/s`**，加速度 `76 m/s²`），触发 `gate` 事件。
- 金环可跳过，不强制穿过。

### 5.2 有序检查面与高精度冲线
- 每条赛道定义严格递增且以 `1.0` 结尾的检查面数组 `planes`（当前赛道为 `[0.25, 0.50, 0.75, 1.00]`），必须按顺序依次触发，防止越界刷圈。
- 越过末检查面 `1.0` 完成一圈时，采用**步内线性插值**计算精确过线时刻：
  $$t_{\text{finish}} = t - \frac{s - s_{\text{lap\_end}}}{s - s_{\text{old}}}\,dt$$
- **排名规则**：
  1. 优先比较累计里程 `s`（大者靠前）；
  2. 里程相同时（均已完赛锁在终点里程）比较未取整的精确完赛时间 `done`（小者靠前）；
  3. 完全并列时保持选手编号 `i` 顺序。

---

## 6. 战斗竞速专属机制（`battle` 模式）

### 6.1 动态周期缩管（Dynamic Squeeze）
沿赛道均匀分布 `bands` 处（需为 3 的倍数，当前为 `6` 处）周期性开合的收缩喉部，相邻三处相差 $120^\circ$ 相位：
- 喉部中心间距 $\text{spacing} = \text{length} / \text{bands}$，第 `band` 处相对距离 $d_{\text{rel}} = |(s - \text{offset}\cdot\text{length}) - \text{band}\cdot\text{spacing}|$；
- 纵向轮廓：喉部中心两侧 **`±14 m` 平直最窄段**，向外 **`14 m ~ 39 m` 平滑缓肩**（三次平滑插值 $f = \text{clamp}((39 - d_{\text{rel}})/25,\, 0,\, 1)$）；
- 收缩量公式：
  $$\text{squeeze}(s, t) = f^2(3 - 2f)\cdot\left(\text{depth} + \text{pulse}\cdot\cos\!\left(t\cdot\text{frequency} + \text{band}\cdot\frac{2\pi}{3} - 2.95\right)\right)$$
- 当前默认参数（`R = 14 m`, `depth = 8.7 m`, `pulse = 1.65 m`, `frequency = 2.34 rad/s`, `offset = 0.025`）：喉部管壁半径在 **`3.65 m ~ 6.95 m`** 之间周期脉动（中心净空 `2.41 m ~ 5.71 m`）。

### 6.2 选手间物理挤撞与追尾
- **椭球接触判定**（支持跨圈最短里程差 `gap = delta(b.s - a.s)`）：
  - 纵向容差 `|gap| < 3.25 m`；
  - 截面有效半径 $w = 2.95\sqrt{1 - (\text{gap}/3.25)^2}$，当截面距离 $d < w$ 时触发接触。
- **5 遍分离求解**：每遍将重叠二人沿截面连线各外推 $(w - d)/2$，并立刻将所有人钳位回当前管壁净空内，彻底防止多人夹墙穿模或卡死。
- **冲量与追尾减速**（仅首遍且该对选手不在 `46 ticks ≈ 0.383 s` 接触冷却内触发）：
  - 截面反弹冲量：`force = clamp(((a.vx - b.vx)·nx + (a.vy - b.vy)·ny)·0.78 + 4, 3, 15)`，双方反向各加减 `force`；
  - 追尾动能传递：后车减速 `loss = min(7, max(0, v_rear - v_front) * 0.32)`，前车获得顺推 `+0.35 * loss`；双方 `bumps += 1`，触发 `contact` 事件。

### 6.3 前向五连弹幕与受击保护
| 参数 | 数值 | 说明 |
|---|---:|---|
| 初始武器冷却 | `0.42 + i × 0.087 s` | 错开发车首轮齐射相位 |
| 射击冷却 CD | `0.91 s` | 当前 `rules = 1` 开火不消耗能量 |
| 单轮弹数 | `5` 发扇形齐射 | 序号 `j ∈ {-2, -1, 0, +1, +2}`，扇面倾角 `angle = t·1.6 + i` |
| 生成位置 | `s + 0.9 m`，截面偏移 `0.5·j` | 沿 `angle` 方向均匀排布 |
| 弹丸速度 | 纵向 **`147 m/s`**，横向 `4·j + 0.13·v_self` | 弹速远高于选手极速（`91 m/s`），无追踪 |
| 有效射程 / 存活 | `0.88 s`（约 `129.4 m`） | 超时或撞击当前动态管壁立即消散 |
| 命中判定盒 | 纵向 `|delta(b.s - p.s)| <= 1.65 m` 且截面 `<= 1.56 m` | 忽略发射者与已冲线选手，允许跨圈命中 |
| 命中效果（无护盾时） | 侧推 **`10 m/s`** + 降速 **`-11 m/s`**（最低保底 `19 m/s`） | 触发 `strike` 事件，发射者 `tags++`，受击者 `received++` |
| 受击保护护盾 | **`1.05 s`**（视觉震颤 `0.32 s`） | 护盾期间仍可吸收弹丸但不吃二次减速与击退 |

---

## 7. 当前官方赛道与六大世界

赛道几何由闭合向心 Catmull-Rom 样条经 6400 段弧长重采样生成，所有赛道与配置哈希（`digest`）随比赛与录像锁定。赛道配图规范与 v2 种子动态布局规范（加速环切面位置、星弦/弹射滑轨 `90°~180°` 硬宽度范围与软区间种子采样）见 [TRACKS.md](TRACKS.md)。

| 赛道 ID | 中文名 | 圈长 | 管径 `R` | 金环数 | 缩管带 | 默认世界 | 路线特征 |
|---|---|---:|---:|---:|---:|---|---|
| `arc` | **引力弧线** | `1585.56 m` | `14 m` | 12 | 6 | `event-horizon` | 基准赛道，节奏舒展、适合验证高速切弯与缩管抢位 |
| `wave` | **潮汐折返** | `1841.32 m` | `14 m` | 12 | 6 | `event-horizon` | 大落差垂直起伏（`Y ∈ [-97, +97]`）与连续折返弯 |

当前引擎支持 6 个视觉世界场景（不影响物理裁决与赛道摘要）：`event-horizon`（黑洞事件视界）、`clockwork`（蒸汽机械帝国）、`atlantis`（深海亚特兰蒂斯）、`celestial`（东方云海天宫）、`frostheim`（极光冰封王国）、`evergreen`（精灵永恒之森）。

---

## 8. AI 选手接入协议速查（Pilot Protocol v1）

外部 C++ Bot 以独立进程运行，通过 `stdin / stdout` 交换空格分隔的单行文本消息（SDK 头文件见 [sdk/cpp/pilot.hpp](../sdk/cpp/pilot.hpp)，参考实现见 [sdk/cpp/reference.cpp](../sdk/cpp/reference.cpp)，完整细节见 [PILOT_PROTOCOL.md](PILOT_PROTOCOL.md)）。

### 8.1 引擎下发观测格式（每 `interval` 步一行）
```text
1 tick me interval battle assist laps seed length gap gx gy kx ky radius ahead n m rules hz track trackVersion digest
  [n 组选手: s x y v vx vy energy cd shield done]
  [m 组弹丸: owner s x y vx vy life]
```
- `gap / gx / gy`：距下一金环沿线距离与截面坐标；
- `kx / ky`：前方 `s + v * 0.29` 处预采样曲率；
- `radius / ahead`：当前位置与前方 `30 m` 处**当前时刻**的管壁半径（中心净空需另减 `1.24 m`）。

### 8.2 选手回复格式（单行并立即刷新）
```text
tick x y boost brake fire
```
- **时限与容错**：所有存活外部进程同一时刻并发派发观测，单步默认预算 **`25 ms`**（首轮至少 `250 ms`，`--budget` 可调）；
- 若发生断管退出（`exit`）、超时（`timeout`）、格式非法（`invalid`）、帧号不符（`stale`）或单行超 512 字节（`overflow`），裁判记录故障归责（`faults`）并自动将该席位平滑降级至内置策略完成余程，绝不阻塞整局。

### 8.3 本地无渲染评测命令
```powershell
# 运行 100 场无渲染基准性能测试
./build/starline_arena.exe --track arc --mode battle --runs 100 --quiet

# 多随机种子 + 8 发车槽位轮换公平性评测（输出 JSONL）
./build/starline_arena.exe --track arc --mode battle --seeds "0,7,19" --rotate --bot ./build/mybot.exe > build/series.jsonl

# 保存并 100 次确定性复验录像
./build/starline_arena.exe --bot ./build/mybot.exe --save replays/test.slr
./build/starline_arena.exe --verify replays/test.slr --runs 100
```
