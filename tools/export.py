"""Export the offline film as JPEG samples or a chaptered H.264 file."""

import argparse
import base64
import subprocess
import tempfile
import time
from pathlib import Path

import imageio_ffmpeg
from playwright.sync_api import sync_playwright

from export_files import export_files

ROOT = Path(__file__).resolve().parents[1]
args = argparse.ArgumentParser()
args.add_argument("--page", type=Path, default=ROOT / "dist/index.html")
args.add_argument("--fps", type=int, choices=[24, 25, 30, 50, 60], default=24)
args.add_argument("--crf", type=int, choices=range(14, 26), default=20)
args.add_argument("--browser", choices=["chrome", "chromium"], default="chrome")
args.add_argument("--samples", type=Path, help="Write JPG previews only")
args.add_argument("--srt", type=Path, help="Also save text captions for editing")
args.add_argument(
    "--times",
    type=float,
    nargs="+",
    default=[0, 12, 21, 29, 36, 41, 41.25, 46, 55, 63, 76, 92, 99, 104.5, 108, 118, 119.95],
)
args.add_argument("--output", type=Path, default=ROOT / "dist/movie.mp4")
args.add_argument("--overwrite", action="store_true")
opt = args.parse_args()


def stamp(seconds):
    whole = round(seconds * 1000)
    hours, rest = divmod(whole, 3600000)
    minutes, rest = divmod(rest, 60000)
    seconds, ms = divmod(rest, 1000)
    return f"{hours:02}:{minutes:02}:{seconds:02},{ms:03}"


def write_subtitles(path, subtitles):
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8") as out:
        for i, cue in enumerate(subtitles, 1):
            out.write(f"{i}\n{stamp(cue['start'])} --> {stamp(cue['end'])}\n{cue['body']}\n\n")


def chapter_file(chapters):
    lines = [";FFMETADATA1"]
    for ch in chapters:
        title = "".join(
            ("\\" if char in "\\;#=" else "") + char for char in ch["title"].replace("\n", " ")
        )
        lines += [
            "[CHAPTER]",
            "TIMEBASE=1/1000",
            f"START={round(ch['start'] * 1000)}",
            f"END={round(ch['end'] * 1000)}",
            f"title={title}",
        ]
    return "\n".join(lines) + "\n"


def render(page, t):
    data = page.evaluate(
        """t=>{
      window.ShanheFilm.draw(t)
      return document.querySelector('#movie').toDataURL('image/jpeg',.96).split(',')[1]
    }""",
        t,
    )
    return base64.b64decode(data)


def encode(page, duration, chapters, output):
    with tempfile.TemporaryDirectory(dir=output.parent) as temp:
        work = Path(temp) / "rendering.mp4"
        metadata = Path(temp) / "chapters.txt"
        metadata.write_text(chapter_file(chapters), encoding="utf-8")
        cuts = ",".join(str(ch["start"]) for ch in chapters)
        cmd = [
            imageio_ffmpeg.get_ffmpeg_exe(),
            "-loglevel",
            "error",
            "-y",
            "-f",
            "image2pipe",
            "-framerate",
            str(opt.fps),
            "-vcodec",
            "mjpeg",
            "-i",
            "pipe:0",
            "-f",
            "ffmetadata",
            "-i",
            str(metadata),
            "-map",
            "0:v:0",
            "-map_chapters",
            "1",
            "-an",
            "-vf",
            "scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p",
            "-color_primaries",
            "bt709",
            "-color_trc",
            "bt709",
            "-colorspace",
            "bt709",
            "-color_range",
            "tv",
            "-c:v",
            "libx264",
            "-preset",
            "medium",
            "-crf",
            str(opt.crf),
            "-tune",
            "animation",
            "-force_key_frames",
            cuts,
            "-g",
            str(opt.fps * 5),
            "-movflags",
            "+faststart",
            "-metadata",
            "title=" + page.title(),
            "-metadata",
            "comment=山河弈 · 山河似局，古今为弈。",
            str(work),
        ]
        count = round(duration * opt.fps)
        start = time.monotonic()
        with subprocess.Popen(cmd, stdin=subprocess.PIPE) as proc:
            for i in range(count):
                proc.stdin.write(render(page, i / opt.fps))
                if (i + 1) % (opt.fps * 10) == 0:
                    print(
                        f"{i + 1:4d} / {count} 帧　已用 {time.monotonic() - start:.0f} 秒",
                        flush=True,
                    )
            proc.stdin.close()
            if proc.wait() != 0:
                raise RuntimeError("H.264 编码失败")
        work.replace(output)


targets = [opt.samples / f"{t:g}.jpg" for t in opt.times] if opt.samples else [opt.output]
if opt.srt:
    targets.append(opt.srt)


def render_all(pw, staged):
    browser = (
        pw.chromium.launch(channel="chrome") if opt.browser == "chrome" else pw.chromium.launch()
    )
    try:
        page = browser.new_page(
            viewport={"width": 1920, "height": 1080}, device_scale_factor=1, offline=True
        )
        page.on("pageerror", lambda exc: print("ERROR", str(exc), flush=True))
        page.goto(opt.page.resolve().as_uri() + "#film")
        page.wait_for_function("window.ShanheFilm !== undefined", timeout=12000)
        page.evaluate("document.fonts.ready")
        duration, chapters, cues = page.evaluate(
            "[ShanheFilm.duration,ShanheFilm.chapters,ShanheFilm.subtitles]"
        )
        if opt.srt:
            write_subtitles(staged[opt.srt], cues)
        if opt.samples:
            for t, target in zip(opt.times, targets):
                staged[target].write_bytes(render(page, t))
        else:
            encode(page, duration, chapters, staged[opt.output])
    finally:
        browser.close()


try:
    with export_files(opt.page, targets, opt.overwrite) as staged, sync_playwright() as pw:
        render_all(pw, staged)
except (FileExistsError, ValueError) as exc:
    args.error(str(exc))
if opt.samples:
    print("已生成预览", len(opt.times), "帧", flush=True)
else:
    print("已生成", opt.output.resolve(), flush=True)
