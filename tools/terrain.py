"""Optional Mapzen Terrarium elevation reprojection for the supplied map.

No invocation is needed for an ordinary offline build. Use --offline to require
a complete prior cache. The default output is a new file, never the bundled DEM.
"""

import argparse
import concurrent.futures
import json
import math
import time
import urllib.request
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as blur

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument("--map", type=Path, default=ROOT / "data/central-plains.json")
parser.add_argument("--cache", type=Path, default=ROOT / "tiles")
parser.add_argument("--out", type=Path, default=ROOT / "dist/land.webp")
parser.add_argument("--offline", action="store_true")
args = parser.parse_args()
west, south, east, north = json.loads(args.map.read_text(encoding="utf-8"))["bounds"]
args.cache.mkdir(parents=True, exist_ok=True)


def xy(lon, lat):
    return (lon + 180) / 360 * 512, (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) * 256


left, top = xy(west, north)
right, bottom = xy(east, south)
tiles = [(i, j) for i in range(int(left), int(right) + 1) for j in range(int(top), int(bottom) + 1)]


def fetch(tile):
    i, j = tile
    file = args.cache / f"{i}-{j}.png"
    if file.exists():
        return file
    if args.offline:
        raise FileNotFoundError(file)
    for attempt in range(5):
        try:
            address = f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/9/{i}/{j}.png"
            with urllib.request.urlopen(address, timeout=20) as reply:
                data = reply.read()
            if not data.startswith(b"\x89PNG"):
                raise ValueError(f"Bad Terrarium tile {tile}")
            file.write_bytes(data)
            return file
        except (OSError, ValueError):
            if attempt == 4:
                raise
            time.sleep(1 + attempt)


with concurrent.futures.ThreadPoolExecutor(6) as pool:
    files = list(pool.map(fetch, tiles))

width, height = 3700, 3150
dem = Image.new("RGB", ((int(right) - int(left) + 1) * 256, (int(bottom) - int(top) + 1) * 256))
for (i, j), file in zip(tiles, files):
    with Image.open(file) as im:
        dem.paste(im, ((i - int(left)) * 256, (j - int(top)) * 256))

channels = np.asarray(dem, dtype="f")
z = channels[:, :, 0] * 256 + channels[:, :, 1] + channels[:, :, 2] / 256 - 32768
crop = (
    (left - int(left)) * 256,
    (top - int(top)) * 256,
    (right - int(left)) * 256,
    (bottom - int(top)) * 256,
)
z = np.asarray(Image.fromarray(z).resize((width, height), Image.Resampling.BICUBIC, box=crop))
rng = np.random.default_rng(27)


def noise(period):
    array = rng.normal(size=(height // period, width // period)).astype("f")
    return np.asarray(Image.fromarray(array).resize((width, height), Image.Resampling.BICUBIC))


grain = noise(55) * 4 + noise(15) * 2 + noise(4) * 2 + noise(1) * 3
z = blur(z, 0.65)
shade = np.zeros_like(z)
for radius, gain in [(0, 0.85), (2, 1.25), (8, 1.35), (25, 1.25)]:
    dy, dx = np.gradient(blur(z, radius) if radius else z)
    shade += gain * (dx + dy) / np.sqrt(95 + dx * dx + dy * dy)

shade = shade * 17 + np.minimum(shade, 0) * 3 + grain
surface = np.empty((height, width, 3), "uint8")
for i, levels in enumerate(
    [
        [192, 218, 232, 200, 133, 92, 72],
        [184, 204, 215, 199, 157, 126, 104],
        [142, 162, 176, 158, 127, 107, 93],
    ]
):
    base = np.interp(z + grain, [0, 55, 90, 140, 280, 650, 1800], levels)
    surface[:, :, i] = np.clip(base + shade, 0, 255)
args.out.parent.mkdir(parents=True, exist_ok=True)
Image.fromarray(surface).save(args.out, quality=87)
print("Created", args.out, "from", len(tiles), "Terrarium tiles.")
