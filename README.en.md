# Shanheyi · 山河弈

[中文](README.md) · [Play Guandu](https://ximatai.github.io/shanheyi/) · [Try the 12-second example](https://ximatai.github.io/shanheyi/baima.html) · [Download v0.5.0](https://github.com/ximatai/shanheyi/releases/tag/v0.5.0)

Shanheyi turns a JSON scenario into an animated historical map. Follow a commander, pan across the battlefield, or replay a chapter. The same timeline drives the interactive map and the video export. The interface and sample narratives are in Chinese.

![Two commanders meet near Baima while their units remain visible on the map](docs/images/baima.jpg)

At [00:41](https://ximatai.github.io/shanheyi/?t=41), Guan Yu and Yan Liang cross paths near Baima. Zoom in to watch the front ranks meet. Unit bars show relative strength within the scenario. Positions, movements and formations are narrative interpretations. The terrain is based on modern elevations.

## Watch offline

Download the Guandu HTML file from the release and open it in a browser. Press Space to play or pause. The terrain, scenario and engine are embedded in the file. Choose the MP4 for the two-minute film with the original score. The interactive page is silent.

## Build and edit

Use Node.js 22 and npm. The minimum Node.js version is 20. CI runs on 22 and 24.

```sh
npm ci
npm run build
npm run example
```

Open `dist/index.html` for Guandu or `dist/baima.html` for the short example. No server is required. To make a new scenario, copy [the Baima script](data/baima.json) to `data/my-story.json` and run the following command.

```sh
npm run dev -- --story data/my-story.json --out dist/my-story.html
```

Change the first unit's `weight` from 24 to 36, save and refresh the new HTML file. The unit bar changes from about one third of the other unit's length to one half. See the [scenario guide](docs/剧本编写.md) for timing, routes and chapter references.

## Test and export

```sh
npm run check
python3 -m unittest discover -s tests -p 'test_*.py'
npm run score
```

The checks cover the engine, both offline builds, local documentation links and export safeguards. The score renderer writes WAV, MIDI and credits to `dist/`. The [export guide](docs/开发指南.md) covers browser setup, H.264 rendering and subtitles. The [music guide](music/README.md) explains how to add the score or a custom WAV. See [Contributing](CONTRIBUTING.md) before submitting changes.

## Licensing

© 2026 Ximatai. The engine, tools and synthesis code use the [MIT License](LICENSE). Original scenarios, writing, artwork, musical compositions and recordings use [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Credit Ximatai, link to the project and license, and indicate changes. Third-party terrain data retains its own terms. See [credits and scope](NOTICE.md).
