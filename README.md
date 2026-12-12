# 山河弈 · Shanheyi

> 山河似局，古今为弈。

[在线体验](https://ximatai.github.io/shanheyi/) · [下载离线版与配乐视频](https://github.com/ximatai/shanheyi/releases/tag/v0.5.0) · [English](README.en.md)

山河弈是一个在浏览器里播放历史战役的地图动画引擎。用 JSON 编排行军路线、部队编组、主将动作和章节解说。一份剧本可以生成离线互动页面，也可以导出带章节的视频和独立字幕。项目提供两分钟的《官渡之战》及其原创配乐，初次创作可从 12 秒的《白马前奏》开始。

![官渡之战第 41 秒，关羽和颜良离开各自的队列，主将与本部同时在地图上可见](docs/images/baima.jpg)

*《官渡之战》00:41　关羽与颜良交会，张辽部和颜良部的前排在上方接阵。*

## 快速开始

建议使用 Node.js 22 和 npm。最低版本为 Node.js 20，CI 配置覆盖 22 和 24。在项目根目录执行

```sh
npm ci
npm run build
```

用浏览器打开 `dist/index.html`，按空格播放。地图、脚本和样式全部内嵌，无需另外启动服务器。想先看一个容易改写的例子，可以运行 `npm run example`，打开 `dist/baima.html`。

| 剧本 | 内容 | 数据入口 |
|---|---|---|
| 官渡之战 | 2 分钟、6 章、15 位将领、23 段编组 | [guandu.json](data/guandu.json) |
| 白马前奏 | 12 秒、两支队伍、一次主将离队 | [baima.json](data/baima.json) |

### 跟着地图看战役

- **缩放**　从黄河两岸到白马城外，全程使用同一张地图。滚轮或双指调整远近，拖图自由观察。
- **跟随**　点姓名牌、队形或名册跟随人物，按 `0` 恢复自动运镜。桌面端悬停名册可比较各队图示规模。
- **复看**　在「片段」中选择白马、延津或乌巢，按需循环播放。也可以在页面地址末尾加 `?t=41`，直接定位到第 41 秒。
- **查证**　点「史料」查看各章取材和演绎说明。原文链接需要联网。

剧本决定事件与结局。兵种、队形权重、行程和古地名位置均有示意成分，横条不代表可考的兵力数字。详见[史料与演绎](docs/03-业务.md)。

## 观察队形变化

- **00:25**　跟随关羽，观察骑兵转向时后队沿原路跟进。
- **00:41**　放大白马，拖动地图观察接阵的前排。点击兵俑可跟随其所属将领。
- **01:03**　文丑部开始散开。名册横条保留原有绘图权重，不用于推算伤亡。
- **01:39**　乌巢段可同时看到曹操、步骑混编的本部和粮屯。队形与兵种比例均为画面演绎。

## 编写自己的故事

复制 `data/baima.json` 为 `data/my-story.json`，修改标题、文字或轨迹后运行

```sh
npm run dev -- --story data/my-story.json --out dist/my-story.html
```

打开 `dist/my-story.html`。改动 `src/`、`data/`、`assets/` 或 `tools/` 中的 JS、CSS、HTML、JSON 或 WebP 文件并保存后，脚本会重新构建，刷新浏览器即可查看。按 Ctrl+C 结束。完整字段和示例见[剧本编写指南](docs/剧本编写.md)。

## 开发与验证

| 命令 | 用途 |
|---|---|
| `npm run dev` | 监听源文件，更新官渡互动版 |
| `npm test` | 运行数据、时间轴、播放器、投影与布局测试 |
| `npm run check` | 检查格式、运行测试、构建两份示例、核对内嵌数据与文档链接 |
| `npm run score` | 在本地生成《河朔长风》的双声道 WAV 和分轨 MIDI |
| `npm run check:identity` | 本地检查 Git 作者和提交者邮箱是否符合 GitHub noreply 格式，不显示邮箱 |
| `npm run format` | 格式化 JavaScript、CSS 和剧本数据 |

代码使用 JavaScript ES 模块、Canvas 2D 与原生 HTML 控件，esbuild 负责打包。普通构建使用自带底图。浏览器回归、视频导出和重建地形才需要安装可选的 Python 工具。

- [《官渡之战》配乐《河朔长风》](music/README.md) · 运行 `npm run score` 生成 WAV 和分轨 MIDI，可选配乐版视频导出。
- [引擎结构与数据流](docs/开发指南.md) · [浏览器测试和视频导出](docs/开发指南.md#浏览器测试和视频导出)
- [贡献指南](CONTRIBUTING.md) · [更新记录](CHANGELOG.md) · [数据与素材署名](NOTICE.md)

## 许可与署名

© 2026 Ximatai。引擎、工具及合成器代码采用 [MIT](LICENSE)。原创剧本、文档、乐谱、配乐和影片中的原创内容采用 [CC BY 4.0](LICENSES/CC-BY-4.0.txt)，允许商用和改编，请保留署名、许可链接并说明修改。第三方数据、各文件的适用范围及署名示例见 [NOTICE.md](NOTICE.md)。
