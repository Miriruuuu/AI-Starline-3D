# 深海亚特兰蒂斯 · 1.0.0-rc.1

原生 Three.js 背景包，使用程序化网格和 GLSL。无外部贴图、在线资源、足球规则或 Vue 依赖。默认种子 731，单位为米，Y 轴向上。两座主殿、十组遗迹、两处沉船、珊瑚与海藻环绕中心，水层中有一头巨鲸、五只蝠鲼、十二群共 360 条鱼、44 只水母和 1,800 个浮游光点。

## 预览

在游戏底栏选择「🌊 深海亚特兰蒂斯」，或使用 `/?theme=atlantis`。在 `web` 下运行开发服后，打开 `/tools/world-viewer/?t=7&paused` 查看独立全景。拖动旋转，滚轮缩放，H 隐藏界面。可切换四个视角、单独隐藏各层、拖动时间和触发庆祝。

在 `web` 运行 `node tools/world-viewer/export.mjs atlantis.html` 可生成包含 Three.js 与许可说明的离线查看器。直接用支持 WebGL 2 的浏览器打开 HTML。「导出巨鲸 GLB」会在浏览器中生成带有约 21.52 秒 Swim 循环的模型。它用六个形变目标近似着色器运动并烘焙体色，未包含实时焦散、轮廓光或环游路径。跨引擎需检查负权重形变支持。只在 Three.js 中回读过该文件。

## 在新项目中使用

将 `src/worlds/core` 与 `src/worlds/atlantis` 按原相对位置复制到新项目。使用 Three.js 0.170.0 和支持 TypeScript 的构建工具，提供宿主的 scene、camera 和渲染循环即可。完整依赖见 [manifest.json](./manifest.json)。

```ts
import { createAtlantis } from './worlds/atlantis'

const ocean = createAtlantis({ seed: 731, clearRadius: 55 })
scene.add(ocean.root)
camera.position.set(0, 19, 15)
camera.lookAt(15, 41, -100)

// 在宿主渲染前调用，时间单位为秒
function updateBackground(time: number, delta: number, age?: number) {
  ocean.update({
    time, delta,
    celebration: age === undefined ? undefined : { age, intensity: 1, color: 0x63ffe4 },
  })
}

// 卸载时调用一次，自动从父节点移除
function unloadBackground() { ocean.dispose() }
```

- 背景同步创建，支持创建前取消。由于无网络资源，首版没有异步资源加载器。宿主保持场景时间不变即可暂停。鲸鱼绕行一周为 72 秒，其他生物独立运动。庆祝参数可省略，建议从 0 到 4 秒传入经过时间。
- `layers` 下的 `temple`、`whale`、`fauna`、`particles`、`water` 可分别设置 `.visible`。单独使用巨鲸可从 `./worlds/atlantis/whale` 导入 `createWhale`，挂载返回的 `root`，每帧调用 `update(time)`。此时位置、朝向与路径完全由宿主控制，头朝局部 +X。
- `clearRadius` 大于 55 时等比放大整个世界。移动原点通过 `root.position` 实现，建议使用统一缩放。天空跟随相机，场景自带水下明暗，不修改宿主雾、灯光或后处理。建议摄像机垂直视角 54°，近远裁剪面 0.24 和 850，放大时同步扩大远裁剪面。
- 独立查看器的 GLB 导出器和打包脚本在 `tools/world-viewer`。运行场景本身不需要它们。工程资产归档时保留这两个源码目录、查看器、清单、预览和基准记录。

## 验证记录

2026-12-13，Windows、Intel Arc B580、无头 Chrome、D3D11。采用默认全明星回放 `v1_allstar_meta_4v4`，从开场到 tick 265，首次进球为 tick 224。2560×1440 视口，150% 渲染，实际绘制 3840×2160，锐化 100，画质开关全开。每个主题新开浏览器测三次，按相邻呈现回调间隔统计。分段样本不足时低帧列留空。详见 [逐轮数据](./benchmark.csv)。

| 主题 | 平均 FPS | 1% Low | 0.1% Low | 最慢帧 | 超过 100 ms |
| --- | --- | --- | --- | --- | --- |
| 星夜浮空城 | 86.9–87.4 | 21.2–22.0 | 18.2–19.0 | 55.1 ms | 0 |
| 深海亚特兰蒂斯 | 101.6–102.6 | 26.1–26.5 | 23.0–23.1 | 45.1 ms | 0 |

深海加载到阵容可见约 1.56–2.08 秒，含预热。播放阶段每轮仍有 35–41 帧超过 33 ms。未观察到着色器重新链接。测试覆盖开场与首球，不代表整场、其他显卡或桌面前台帧率。

1280×720 暂停在同一位置往返切换星夜与深海十轮，深海稳定为 307 个几何体、38 个纹理、64 个程序。切换仍会重建场馆，从开始切换到两个动画帧回调完成约 432–480 ms。另检查了第一和第二次进球跳转、四个旧主题和超宽屏。离线空项目只复制世界与 Three.js，整套首次绘制 11 次调用，单鲸 1 次。高空俯视可见为宿主预留的中央空间，建筑与生物按场内及环礁视角设计。
