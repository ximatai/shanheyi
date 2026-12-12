# 来源与署名

## 授权范围

Copyright (c) 2026 Ximatai

- [MIT](LICENSE) 适用于引擎、构建与导出工具、测试、配置和音频合成及渲染程序。分发代码或包含代码的离线 HTML 时请保留 MIT 声明。
- [CC BY 4.0](LICENSES/CC-BY-4.0.txt) 适用于项目享有权利的原创内容，包括剧本与地图标注、说明文档、演示图、字幕、影片、乐谱及音频。`music/guandu.js` 中的乐曲创作适用 CC BY 4.0，程序实现适用 MIT。可商用和改编，请标注作者、作品来源、[许可链接](https://creativecommons.org/licenses/by/4.0/)和所作修改，并保留已有修改说明。
- 两种许可分别适用。第三方数据、依赖及公有领域史料不在上述授权范围内。使用引擎创作独立作品时，作者可自行决定新创内容的许可。

复用示例，按实际使用的内容和改动调整下列文字。

> 《官渡之战》及配乐《河朔长风》© 2026 Ximatai，来自[山河弈](https://github.com/ximatai/shanheyi)，按 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 使用。改动为节选和重新剪辑。

如保留底图，请同时保留下文的地形数据署名。

## 引擎与图形

山河弈的角色、步骑编组、旗帜、营帐、植物、城邑和界面图标由项目代码绘制。README 配图来自《官渡之战》出片模式第 41 秒。运行时使用系统字体，不在仓库内分发字体文件。

## 配乐

[《河朔长风》](music/README.md) 为《官渡之战》编写。乐谱与音色合成代码随项目提供，未使用外部音乐或乐器采样。

## 历史与地理

[官渡之战](data/guandu.json) 与 [白马前奏](data/baima.json) 的章节列出史料篇目。历史叙事依据陈寿《三国志》及裴松之注编写，具体采用的篇目与取舍见 [史料与演绎](docs/03-业务.md)。地图中标记的古代河道、城址、部队规模和时间压缩均为叙事示意。

## 地形数据

`assets/land.webp` 由 [地形脚本](tools/terrain.py) 处理现代高程数据得到。重建步骤见 [地形重建](docs/开发指南.md#地形重建)。

Terrain Tiles was accessed on 2026-12-12 from [AWS Open Data · Terrain Tiles](https://registry.opendata.aws/terrain-tiles/). Mapzen Terrain Tiles. SRTM and GMTED2010 data courtesy of the U.S. Geological Survey. Global ETOPO1 terrain data courtesy of the U.S. National Oceanic and Atmospheric Administration (NOAA).

2026 年 12 月 12 日核对中原地图覆盖的 195 张 Terrarium 第 9 级瓦片的来源标头，其中 195 张标有 SRTM，179 张标有 GMTED，17 张标有 ETOPO1。同一张瓦片可包含多个来源。项目对高程数据重采样、晕渲和设色。更改地图范围时请重新核对[数据源清单](https://github.com/tilezen/joerd/blob/master/docs/data-sources.md)及[署名要求](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)。

## 开发工具

Node.js 开发工具及版本见 [package-lock.json](package-lock.json)，可选的浏览器与视频工具见 [requirements.txt](requirements.txt)，可选的地形工具见 [requirements-terrain.txt](requirements-terrain.txt)。这些依赖由各自的包管理器安装，适用各自的许可证。
