# 来源与署名

## 引擎与图形

山河弈的角色、步骑编组、旗帜、营帐、植物、城邑和界面图标由项目代码绘制。README 配图来自《官渡之战》出片模式第 41 秒。运行时使用系统字体，不在仓库内分发字体文件。

## 配乐

[《河朔长风》](music/README.md) 为《官渡之战》编写。乐谱与音色合成代码随项目提供，未使用外部音乐或乐器采样。

## 历史与地理

[官渡之战](data/guandu.json) 与 [白马前奏](data/baima.json) 的章节列出史料篇目。历史叙事依据陈寿《三国志》及裴松之注编写，具体采用的篇目与取舍见 [史料与演绎](docs/03-业务.md)。地图中标记的古代河道、城址、部队规模和时间压缩均为叙事示意。

## 地形数据

`assets/land.webp` 由 [地形脚本](tools/terrain.py) 处理现代高程数据得到。重建步骤见 [地形重建](docs/开发指南.md#地形重建)。

Terrain Tiles was accessed on 2026-12-12 from [AWS Open Data · Terrain Tiles](https://registry.opendata.aws/terrain-tiles/). Mapzen terrain data. SRTM data courtesy of the U.S. Geological Survey. 处理脚本使用 Terrarium 格式的第 9 级瓦片。合成瓦片可能包含多个数据源，重建或扩展地图范围时请按[上游数据源清单](https://github.com/tilezen/joerd/blob/master/docs/data-sources.md)核对适用署名。 本作对该区域的现代高程数据重采样、晕渲和设色，详见 [Mapzen 数据署名与许可](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)。

## 开发工具

Node.js 开发工具及版本见 [package-lock.json](package-lock.json)，可选的浏览器与视频工具见 [requirements.txt](requirements.txt)，可选的地形工具见 [requirements-terrain.txt](requirements-terrain.txt)。这些依赖由各自的包管理器安装。项目许可证待定。
