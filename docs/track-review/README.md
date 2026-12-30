# STARLINE 赛道篇 P1–P5

浏览器内打开 [黑洞发车](http://127.0.0.1:5210/?world=event-horizon&track=arc) 或 [星弦试飞段](http://127.0.0.1:5210/?world=atlantis&track=chord)。选 v2。单人计时易观察磁轨，八人经典模式可看尾流，战斗模式可看虹膜与缩管。起跑镜头、分段牌和弯向提示只影响显示。原生裁判、赛道配置、Bot 接口与回放格式没有调整。

[实际起跑截图](event-horizon-grid.jpg) · [六世界同位置对照](worlds-final.jpg) · [效果测试镜头](highlights.jpg)

## 渲染分工

入口在 [view.js](../../web/view.js) 和 [circuit/index.js](../../web/render/circuit/index.js)。选择世界或赛道时释放旧资源并重建。菜单隐藏赛道。自定义赛道需要给外圈装饰预留空间。

| 模块 | 范围 |
|---|---|
| P1 horizon-track.js、path.js | 闭合网格、实体光脊、外环、随视角进度裁剪。截面采样表与缩管量由顶点着色器共享 |
| P2 signals.js、flow.js、iris.js | 由每步事件生成冲击、碎光、弹射、爆发与圈线反馈。虹膜和预警随实际缩管量变化 |
| P3 race.js、foundry.js | 发车灯、车位、门头、分段牌、弯道标志。读取赛道检查面及局部曲率 |
| P4 gates.js、lanes.js | 金环与穿心区、磁轨与弹射板、按真实轨迹采样的尾流。尾流光带标记中心路径，宽度随借力状态变化，不表示判定半径 |
| P5 worlds.js | 六套外环造型、光脊配色及环境粒子。互动装置颜色不随世界更换 |

## 复查

在项目根目录运行以下命令。画面和性能脚本使用 Vite 5211 和本机数据接口 5210。实飞脚本只在独立测试副本上运行，测试目录的 replays 需有用当前 arena 生成的 arc、chord、wave 三条赛道的 v2 录像，按“赛道ID-模式-v2.slr”命名，覆盖 classic、battle。

```powershell
node web/circuit-check.mjs sheet all collar,gate worlds-final 1600
node web/circuit-check.mjs sheet event-horizon launch,sector,alert,full,hit,graze,riding,bounce,pull highlights 1600
node web/circuit-check.mjs cycle all collar,rail,pull lifecycle 960
node web/circuit-check.mjs bench event-horizon bend,throat,pack,draft,rail finalbench 1920
node web/circuit-flight.mjs http://127.0.0.1:5227 both all
```

世界对照和效果测试采用预设位置及事件，测试游戏本身的渲染器。实飞使用 Chrome 与原生 host，通过输入和真实录像检查状态。资源测试切换四轮后对照相同镜头的几何体、纹理和程序计数，不测驱动层的显存。性能测试每组预热 25 帧，采样 120 帧，包含 GPU 同步读回，不代表整局帧率。

本机 Intel Arc B580、Chrome ANGLE D3D11，1920×1080 黑洞八人尾流预设镜头中位耗时从 P1 的 4.2 ms 变为 4.7 ms，P95 从 5.8 ms 变为 5.4 ms。提交三角形从 428067 降至 268089。不同场景负载会变化。
