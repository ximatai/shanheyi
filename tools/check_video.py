"""Decode the complete delivery. Require exact frame count, H.264 and no blank frames."""

import argparse
import json
import re
import subprocess
from pathlib import Path

import imageio_ffmpeg

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument("movie", type=Path, nargs="?", default=root / "dist/movie.mp4")
parser.add_argument("--story", type=Path, default=root / "data/guandu.json")
parser.add_argument("--fps", type=int, default=24)
parser.add_argument("--music", action="store_true", help="校验带配乐的成片")
opt = parser.parse_args()
story = json.loads(opt.story.read_text(encoding="utf-8"))
duration = story["duration"]
target = opt.movie.resolve()
frames = imageio_ffmpeg.read_frames(str(target))
meta = next(frames)
frames.close()
assert meta["size"] == (1920, 1080), meta
assert meta["codec"] == "h264", meta
assert meta["pix_fmt"].startswith("yuv420p"), meta
assert meta["fps"] == opt.fps, meta
assert abs(meta["duration"] - duration) <= 1 / opt.fps, meta

# Scale only inside the analyzer, after full decoding. Keep no extracted user media.
cmd = [
    imageio_ffmpeg.get_ffmpeg_exe(),
    "-v",
    "error",
    "-xerror",
    "-i",
    str(target),
    "-an",
    "-vf",
    "scale=192:108,signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-",
    "-f",
    "null",
    "-",
]
proc = subprocess.run(cmd, check=True, capture_output=True, text=True)
luma = list(map(float, re.findall(r"YAVG=([0-9.]+)", proc.stdout)))
assert len(luma) == round(duration * opt.fps), len(luma)
assert min(luma) > 25 and max(luma) < 230, (min(luma), max(luma))
maximum_step = max(abs(current - previous) for current, previous in zip(luma[1:], luma))
print(f"{len(luma)} 帧全片解码完成，{duration} 秒，{opt.fps} fps，1920 × 1080，H.264")
print(f"抽样帧均亮度区间 {min(luma):.2f} – {max(luma):.2f}，相邻帧均亮度最大差 {maximum_step:.2f}")
print(meta["pix_fmt"])

info = subprocess.run(
    [
        imageio_ffmpeg.get_ffmpeg_exe(),
        "-hide_banner",
        "-i",
        str(target),
        "-map_metadata",
        "0",
        "-map_chapters",
        "0",
        "-f",
        "ffmetadata",
        "-",
    ],
    text=True,
    capture_output=True,
    check=True,
)
if opt.music:
    tracks = [line for line in info.stderr.splitlines() if "Audio:" in line]
    assert len(tracks) == 1 and all(x in tracks[0] for x in ("aac", "48000 Hz", "stereo")), tracks
    audio = subprocess.run([
        imageio_ffmpeg.get_ffmpeg_exe(), "-v", "error", "-xerror", "-i", str(target),
        "-map", "0:a:0", "-f", "s16le", "-"
    ], check=True, stdout=subprocess.PIPE).stdout
    assert abs(len(audio) // 4 - duration * 48000) <= 1024, len(audio)
    assert any(audio), "音轨为空"
    print("双声道 AAC 配乐完整解码，48 kHz，音画时长一致。")
else:
    assert "Audio:" not in info.stderr
parts = info.stdout.split("[CHAPTER]")[1:]
assert len(parts) == len(story["chapters"]), len(parts)
for i, (chapter, block) in enumerate(zip(story["chapters"], parts)):
    values = dict(line.split("=", 1) for line in block.splitlines() if "=" in line)
    a, b = map(int, values["TIMEBASE"].split("/"))
    expected_end = story["chapters"][i + 1]["start"] if i + 1 < len(parts) else duration
    assert abs(int(values["START"]) * a / b - chapter["start"]) < 0.001
    assert abs(int(values["END"]) * a / b - expected_end) < 0.001
    assert values["title"] == chapter["title"]
print(f"全部 {len(parts)} 章的起止时间与标题一致。")
