#!/usr/bin/env python3
"""Select a Caelestia wallpaper with Fuzzel's searchable thumbnail list."""

import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys

from PIL import Image, ImageOps


config_home = Path(os.environ.get("XDG_CONFIG_HOME", Path.home() / ".config"))
cache_home = Path(os.environ.get("XDG_CACHE_HOME", Path.home() / ".cache"))
config_file = config_home / "caelestia" / "shell.json"
wallpaper_dir = "~/Pictures/Wallpapers"
if config_file.is_file():
    wallpaper_dir = json.loads(config_file.read_text()).get("paths", {}).get("wallpaperDir", wallpaper_dir)
wallpaper_dir = Path(os.environ.get("CAELESTIA_WALLPAPERS_DIR", wallpaper_dir)).expanduser()

if not wallpaper_dir.is_dir():
    sys.exit(f"Wallpaper directory not found: {wallpaper_dir}")

images = sorted(
    (p for p in wallpaper_dir.rglob("*") if p.is_file() and p.suffix.lower() in {".png", ".jpg", ".jpeg", ".webp", ".bmp", ".gif"}),
    key=lambda p: str(p.relative_to(wallpaper_dir)).casefold(),
)
if not images:
    sys.exit(f"No wallpapers found in {wallpaper_dir}")

thumbnails = cache_home / "caelestia" / "wallpaper-picker"
thumbnails.mkdir(parents=True, exist_ok=True)
entries = []
for path in images:
    stat = path.stat()
    key = hashlib.sha256(f"{path}:{stat.st_mtime_ns}:{stat.st_size}".encode()).hexdigest()
    icon = thumbnails / f"{key}.png"
    if not icon.exists():
        try:
            with Image.open(path) as image:
                image = ImageOps.exif_transpose(image)
                image.thumbnail((120, 80))
                image.convert("RGB").save(icon, "PNG")
        except (OSError, ValueError):
            icon = None
    label = str(path.relative_to(wallpaper_dir)).replace("\n", " ")
    entries.append(f"{label}\0icon\x1f{icon}\n" if icon else f"{label}\n")

result = subprocess.run(
    ["fuzzel", "--dmenu", "--index", "--prompt=Wallpaper: ", "--lines=8", "--line-height=68", "--width=52"],
    input="".join(entries), text=True, capture_output=True, check=False,
)
if result.returncode != 0:  # Esc (or a closed picker) leaves the wallpaper alone.
    sys.exit(0 if result.returncode == 1 else result.stderr.strip() or "Fuzzel failed")

try:
    index = int(result.stdout.strip())
    wallpaper = images[index]
    if index < 0:
        raise IndexError
except (ValueError, IndexError):
    sys.exit("Select a wallpaper from the list")

subprocess.run(["caelestia", "wallpaper", "--file", str(wallpaper)], check=True)
