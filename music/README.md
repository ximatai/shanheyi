# 河朔长风

为《山河弈 · 官渡之战》两分钟版写的器乐曲。以 D、F、G、A、C 为主要旋律音，速度为每分钟 120 拍。乐谱按画面的秒数排列，允许独奏略早或略晚于拍点。箫、筝、鼓、铜钟与管弦声部均在本地合成，未引入录音、采样包或外部音乐服务。

| 时间 | 章节 | 音乐处理 |
| --- | --- | --- |
| 00:00 | 南北对峙 | 低音与拨弦起势，箫奏出主题 |
| 00:16 | 白马解围 | 弦乐逐步加密，40.58 秒收声，41.27 秒主鼓落在交会光圈峰值附近 |
| 00:56 | 延津西行 | 三连音推进至 01:02.45，文丑部溃散后由箫接替 |
| 01:12 | 官渡相持 | 粮车出现时加入木击，书信段只留钟、箫和弦乐回应 |
| 01:28 | 乌巢夜变 | 01:33 夜行加速，01:38 起火，01:39.04 火光铺开时合奏 |
| 01:44 | 袁军北撤 | 01:45.4 随袁军溃散拆开齐奏，主题回落，以拨弦与钟声收尾 |

## 生成与合片

在项目根目录运行下列命令。生成音乐只需 Node.js 20 或更高版本，不依赖浏览器。合片和验片沿用项目的 Python 环境与 imageio-ffmpeg。先按开发指南导出无声版，或将命令中的 `dist/movie.mp4` 换成已有的《官渡之战》无声版路径。

```sh
npm run score
.venv/bin/python tools/soundtrack.py dist/movie.mp4 --output dist/guandu-scored.mp4
.venv/bin/python tools/check_video.py dist/guandu-scored.mp4 --music
```

配乐命令会重新生成 `dist/guandu.wav`（48 kHz、16 位、立体声）和 `dist/guandu.mid`（分轨 MIDI，含章节标记）。MIDI 供编曲软件编辑音符和力度，未包含合成器的滑音、揉弦与混响。成片音色以 WAV 为准。合片工具保留视频码流和章节，不覆盖已有文件。互动页面不加载音乐。

## 修改

- [guandu.js](guandu.js) 写旋律与配器。每个音符依次指定声部、开始秒数、MIDI 音高、持续秒数、力度和可选的弯音半音数。
- [synth.js](synth.js) 顶部的 `mix` 控制各声部的音量、左右位置与混响量。固定随机种子使每次演奏的微小偏移保持一致。
- [render.js](render.js) 校验章节起点与总时长并输出两种文件。剧本节奏变化后需要重写对应乐句。当前乐谱专用于官渡，其他战役可以复用音色和合成方法。

## 给其他战役合片

默认合片会读取 `npm run score` 同步生成的 `dist/guandu.score.json`，其中的战役名和曲名来自剧本与乐谱。使用旧版生成的 WAV 时，先重新运行配乐命令。

为其他战役准备与无声视频等长的 PCM WAV，显式指定曲名和战役名。例如已有 12 秒的白马无声版和自编的《序曲》时，可运行以下命令。

```sh
.venv/bin/python tools/soundtrack.py dist/baima.mp4 --music dist/baima.wav --title 白马前奏 --track 序曲
.venv/bin/python tools/check_video.py dist/baima-scored.mp4 --story data/baima.json --music
```

自定义模式默认在原视频旁生成带 `-scored.mp4` 后缀的文件。时长容差为一帧。合片保留章节及其标题，重新写入片名、曲名和说明。发布前请核对章节文字及配乐授权。示例验片按 24 fps 执行，其他帧率请传入 `--fps`。
