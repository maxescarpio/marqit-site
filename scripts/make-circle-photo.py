#!/usr/bin/env python3
"""Make a question photo that sits right inside the round frame on the Play screen.

Why: the site zooms every question photo 1.6x from the top center (transform scale 1.6,
object-position 50% 0). So only the top-middle 62.5% of the 400x400 image shows
(x 75 to 325, y 0 to 250). Put the face center at (200, 125) and keep the face about 190px tall.

Usage:
  python3 scripts/make-circle-photo.py SRC OUT FACE_X FACE_Y SCALE [LEFT TOP RIGHT BOTTOM]

  SRC, OUT   image paths (OUT is saved 400x400, name it with the date, e.g. name-2026-12-11.png)
  FACE_X/Y   center of the face in the source image (pixels)
  SCALE      zoom for the source (face height in source px x SCALE should be about 190)
  LEFT..     optional crop box to cut off borders or captions in the source first

Examples used on Dec 11 (all approved by the owner):
  Joshua: ... 157 150 0.8 12 15 306 310
  Fury:   ... 122 72 1.5
  Tatum:  ... 175 85 1.7 10 22 300 320
"""
import sys
from PIL import Image, ImageFilter

src, out = sys.argv[1], sys.argv[2]
fx, fy, s = float(sys.argv[3]), float(sys.argv[4]), float(sys.argv[5])
im = Image.open(src).convert("RGB")
if len(sys.argv) >= 10:
    box = tuple(int(v) for v in sys.argv[6:10])
    im = im.crop(box)
    fx -= box[0]
    fy -= box[1]
bg = im.resize((400, 400), Image.LANCZOS).filter(ImageFilter.GaussianBlur(25))
big = im.resize((int(im.width * s), int(im.height * s)), Image.LANCZOS)
bg.paste(big, (int(200 - fx * s), int(125 - fy * s)))
bg.save(out)
print("saved", out)
