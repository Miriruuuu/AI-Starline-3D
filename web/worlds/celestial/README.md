# 东方云海天宫 · 1.0.0-rc.1

独立 Three.js 场景。十二座主峰由白玉桥相连，其中两座布置南天门与日轮，十座布置一至三层楼阁。背景含峰林、迎客松、二十四道瀑布、双层云海和四队共三十六只仙鹤。金龙每分钟绕场一周，庆祝时抬升盘曲，日轮与金色装饰同步响应。

## 查看和导出

游戏内在底栏选「🐉 东方云海天宫」，或以 `/?theme=celestial` 打开。开发服的独立入口为 `/tools/celestial-viewer/?t=2.1&paused`。可切换四个机位，隐藏各层，拖动时间轴，触发庆祝。H 隐藏控制条。

在 `web` 或独立源码包目录执行 `node tools/celestial-viewer/export.mjs celestial.html`，生成含 Three.js 及许可说明的离线 HTML。浏览器需要支持 WebGL 2。

查看器中的「导出金龙 GLB」将 57 个脊柱关节的位移与旋转按 12 Hz 采样，导出带公共根节点的 12 秒循环动画。保留顶点色和蒙皮，转场路径由宿主控制。环绕宫殿的路线与庆祝抬升只在实时场景中运行。已在 Three.js 回读，尚未在其他引擎测试。

## 迁移

将 `src/worlds/core` 和 `src/worlds/celestial` 按相对位置复制，依赖 Three.js 0.170.0。模型、牌匾笔画与着色器均在本地生成。无足球、Vue、网络或外部字体依赖。

```ts
import { createCelestial } from './worlds/celestial'

const world = createCelestial({seed: 916, clearRadius: 55})
scene.add(world.root)
camera.position.set(0,26,17)
camera.lookAt(12,44,-100)

function beforeRender(time: number, delta: number, age?: number) {
  world.update({time, delta,
    celebration: age === undefined ? undefined : {age, intensity: 1},
  })
}

function unload() { world.dispose() }
```

场景同步创建，支持创建前取消。传入秒数，固定 time 即可暂停。庆祝以 0 至 4 秒的 age 驱动，沿用鎏金配色。通过 `world.layers` 中的 sky、palace、dragon、clouds、cranes 控制可见性。使用 `root.position` 移动中心，clearRadius 超过 55 米时等比放大，需相应增加相机远裁剪距离。云海位于场地基准面附近，低于地面的宿主场景可隐藏 clouds。

只用金龙时从 `./worlds/celestial/dragon` 导入 `createDragon`。挂载返回的 root，每帧调用 `update(time)`。局部 +X 朝前，原点靠近头部，宿主负责位移。结束后调用 `dispose()`。独立查看器和导出工具位于 `tools/celestial-viewer`。

## 测试记录

2026-12-13，Intel Arc B580、Windows、无头 Chrome、D3D11。默认全明星回放 `v1_allstar_meta_4v4` 从开场至 tick 265，首球在 tick 224。视口 2560×1440，150% 缩放，实际绘制 3840×2160，锐化 100，画质开关全开。每轮重新打开浏览器。星夜与深海沿用相同环境和回放的三轮记录。

| 场景 | 平均 FPS | 1% Low | 0.1% Low | 最慢帧 |
| --- | --- | --- | --- | --- |
| 星夜浮空城 | 86.9–87.4 | 21.2–22.0 | 18.2–19.0 | 55.1 ms |
| 深海亚特兰蒂斯 | 101.6–102.6 | 26.1–26.5 | 23.0–23.1 | 45.1 ms |
| 东方云海天宫 | 88.8–89.1 | 21.1–22.1 | 18.7–20.0 | 55 ms |

天宫加载至阵容出现约 1.64–2.05 秒，含预热。每轮 46–55 帧超过 33 ms，未出现超过 100 ms 的帧或播放时新增着色器链接。未覆盖整场。分段样本不足时低帧列留空，见 [逐轮数据](./benchmark.csv)。测试后小幅调整了石阶下山石位置。

暂停在 tick 67，1280×720 往返切换星夜与天宫十轮，回到天宫后均为 320 个几何体、39 个纹理和 65 个程序。从切换至两个动画帧回调结束为 462–510 ms，场馆重建仍有可见停顿。另检查两个进球附近的跳转、五个旧主题、宽屏与场内机位。场内部分视线会被顶棚、看台和灯架遮挡。

脱离原项目单独加载时，整套世界一次渲染为 17 次绘制调用，单独金龙为 1 次。已验证离线 HTML、图层开关、调整窗口、导出和 GLB 动画回读。
