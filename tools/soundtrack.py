"""Mux a silent movie with the bundled score or an explicitly named WAV."""
import argparse
import json
import subprocess
import wave
from contextlib import closing
from pathlib import Path

if __package__:
    from .export_files import export_files
else:
    from export_files import export_files

DIST = Path(__file__).resolve().parents[1] / "dist"


def parse_options(args=None, dist=DIST):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("movie", type=Path, nargs="?", default=dist / "movie.mp4")
    parser.add_argument("--output", type=Path)
    parser.add_argument("--music", type=Path, help="自定义 WAV，需同时指定 --title 和 --track")
    parser.add_argument("--title", help="战役名")
    parser.add_argument("--track", help="曲名")
    opt = parser.parse_args(args)
    if opt.music is None:
        if opt.title is not None or opt.track is not None:
            parser.error("自定义署名请同时提供 --music、--title 和 --track")
        opt.music = dist / "guandu.wav"
        manifest = dist / "guandu.score.json"
        if not opt.music.is_file() or not manifest.is_file():
            parser.error("请先运行 npm run score")
        score = json.loads(manifest.read_text(encoding="utf-8"))
        opt.title, opt.track = score.get("story"), score.get("track")
        opt.output = opt.output or dist / "guandu-scored.mp4"
    else:
        opt.output = opt.output or opt.movie.with_name(opt.movie.stem + "-scored.mp4")
    if not all(isinstance(s, str) and s.strip() for s in (opt.title, opt.track)):
        parser.error("请提供有效的战役名 --title 和曲名 --track")
    if not opt.movie.is_file() or not opt.music.is_file():
        parser.error("请检查无声视频和 WAV 文件是否存在")
    if opt.output.suffix.lower() != ".mp4":
        parser.error("输出文件应使用 .mp4 扩展名")
    if opt.output.exists() or opt.output.is_symlink():
        parser.error("输出已存在，请用 --output 指定新文件")
    return opt


def mux(opt):
    import imageio_ffmpeg

    with closing(imageio_ffmpeg.read_frames(str(opt.movie.resolve()))) as frames:
        meta = next(frames)
    if meta.get("audio_codec"):
        raise ValueError("请使用无声版视频")
    with wave.open(str(opt.music), "rb") as song:
        if abs(song.getnframes() / song.getframerate() - meta["duration"]) > 1 / meta["fps"]:
            raise ValueError("音乐和视频时长不一致，请检查剧本和乐谱")
    with export_files(opt.movie, [opt.output]) as staged:
        subprocess.run([
            imageio_ffmpeg.get_ffmpeg_exe(), "-hide_banner", "-n", "-xerror",
            "-i", str(opt.movie.resolve()), "-i", str(opt.music.resolve()),
            "-map", "0:v:0", "-map", "1:a:0", "-map_chapters", "0",
            "-map_metadata:g", "-1:g", "-map_metadata:s", "-1:s",
            "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-ac", "2",
            "-metadata", f"title=山河弈 · {opt.title}",
            "-metadata:s:a:0", f"handler_name={opt.track}",
            "-metadata", f"comment=山河弈 · {opt.title} · 配乐《{opt.track}》",
            "-movflags", "+faststart", str(staged[opt.output].resolve()),
        ], check=True)


if __name__ == "__main__":
    try:
        mux(parse_options())
    except ValueError as error:
        raise SystemExit(str(error)) from None
