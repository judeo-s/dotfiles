#!/usr/bin/env python3
"""Generate HyprQuickPaper thumbnails with Pillow instead of ImageMagick."""

from pathlib import Path
import sys

from PIL import Image, ImageOps


source, destination = map(Path, sys.argv[1:3])
with Image.open(source) as image:
    image = ImageOps.exif_transpose(image)
    image.thumbnail((1000, 500))
    image.convert("RGB").save(destination, quality=85)
