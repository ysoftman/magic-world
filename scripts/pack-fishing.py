#!/usr/bin/env python3
"""Packs the drawn fishing views and float into what the FISHING panel shows.

    python3 scripts/pack-fishing.py [--src DIR] [--debug DIR]

art-src/scenery/fishing.png      the sheet as it was handed over, never edited
src/assets/scenery/fishing.png   the views and the float, a texel a screen px
src/assets/scenery/fishing.json  where each is on it

What src/sceneryFishing.ts puts in the panel in the place of its ellipse of
water (src/ui/Fishing.ts): the village pond, the same in autumn (toned from
it), the snow field's lake, which is the village's pond in winter too, and the
float. The water about the float is laid flat in the blue of the panel's
effects (POND_RAMP's second step), which draw their still water in it: any
other blue there would show their box.

--src    reads the sheet from DIR instead (a new one tried before it is kept)
--debug  <key>.png in DIR, each picture at three times its size

With no sheet an empty fishing.png and .json are written and the panel keeps
its ellipse.

Needs numpy and opencv-python.
"""

from __future__ import annotations

import sys
from pathlib import Path

import cv2
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from scenery_cut import SRC, Box, bounds, keyed, option, script, shrunk, write_sheet

SHEET = "fishing.png"
# the options of pack-sheets.py `load`; a view is cut whole, so only the float
# has a rim for them to clean
SPEC = {"despill": 1}

# Where each lies, in px of the layout asked for, LAYOUT across: a sheet handed
# over larger is read by the same ones. Only its middle has to be in the box.
LAYOUT = 1248
PLACES: dict[str, Box] = {
    "fishing-pond": (24, 60, 1224, 244),
    "fishing-lake": (24, 344, 1224, 528),
    "fishing-float": (100, 640, 196, 748),
}

# The view in the panel: 600 across, and 82 up from its foot, which leaves the
# top of the drawn sky out. Taller, it ran under the panel's count and, on
# touch, its LOG chip (src/ui/Fishing.ts VIEW_TOP).
VIEW = (600, 82)
# px of the sheet left off at a view's sides and foot: its edge's soft px,
# which have the background in them
RIM = 2
# How wide the float is, in texels
FLOAT = 16

# The float's place on the view, and the water about it that is laid flat: all
# of it as far as the first of REACH aside of there, none past the second; and
# down from the first of DOWN's rows (none yet) to the second (all of it).
FLOAT_AT = (300, 52)
REACH = (72, 104)
DOWN = (36, 42)
STILL = (0x1A, 0x35, 0x94)


def piece(rgba: np.ndarray, place: Box) -> Box:
    """The box of the largest thing in `place`."""
    k = rgba.shape[1] / LAYOUT
    x0, y0, x1, y1 = (round(n * k) for n in place)
    near = np.zeros(rgba.shape[:2], bool)
    pad = round(24 * k)
    near[max(y0 - pad, 0) : y1 + pad, max(x0 - pad, 0) : x1 + pad] = True
    solid = ((rgba[..., 3] >= 0.5) & near).astype(np.uint8)
    n, labels, stats, _ = cv2.connectedComponentsWithStats(solid)
    if n < 2:
        sys.exit(f"nothing drawn at {place}")
    return bounds(labels == 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA])))


def is_water(rgb: np.ndarray) -> np.ndarray:
    """How much of a px is the deep blue of the water, 0..1."""
    nature = script("pack-nature")
    return nature.ramp(-nature.oklab(rgb)[..., 2], 0.06, 0.1)


def stilled(key: str, view: np.ndarray) -> np.ndarray:
    """The view with the water about the float laid flat in STILL."""
    ramp = script("pack-nature").ramp
    ys, xs = np.mgrid[0 : view.shape[0], 0 : view.shape[1]]
    about = 1 - ramp(np.abs(xs - FLOAT_AT[0]), *REACH)
    about *= ramp(ys, *DOWN)
    lacking = int(((about > 0.99) & (is_water(view) < 0.5)).sum())
    if lacking:
        print(f"! {key}: {lacking} texels about the float are not water")
    return view + (np.array(STILL) / 255 - view) * about[..., None]


def view_of(key: str, rgba: np.ndarray) -> np.ndarray:
    """A view of the sheet at the panel's size, opaque."""
    x0, y0, x1, y1 = piece(rgba, PLACES[key])
    x0, x1, y1 = x0 + RIM, x1 - RIM, y1 - RIM
    top = y1 - round((x1 - x0) * VIEW[1] / VIEW[0])
    print(
        f"{key}: {x1 - x0}x{y1 - y0} sheet px, the top {top - y0} left out,"
        f" at {VIEW[0] / (x1 - x0):.3f}"
    )
    if top < y0:
        sys.exit(f"{key}: too low for {VIEW[0]}x{VIEW[1]}")
    cut = rgba[top:y1, x0:x1, :3]
    if (rgba[top:y1, x0:x1, 3] < 0.5).any():
        print(f"! {key}: the background shows through it")
    small = cv2.resize(cut, VIEW, interpolation=cv2.INTER_AREA)
    return np.dstack([stilled(key, small), np.ones(VIEW[::-1], np.float32)])


def turned(view: np.ndarray) -> np.ndarray:
    """The village's view in autumn: its greens the olive of the town's grass then (src/art/tilesets.ts AUTUMN_GRASS_PALETTE), those that are darkest, the bushes, on to rust."""
    nature = script("pack-nature")
    lab = nature.oklab(view[..., :3])
    green = nature.ramp(-lab[..., 1], 0.012, 0.035) * nature.ramp(
        lab[..., 2], -0.02, 0.01
    )
    c = np.hypot(lab[..., 1], lab[..., 2])
    bush = 1 - nature.ramp(lab[..., 0], 0.38, 0.46)
    hue = np.radians(118 - 58 * bush)
    c = c * (1.05 + 0.5 * bush)
    to = np.stack(
        [lab[..., 0] * (1 + 0.12 * bush), c * np.cos(hue), c * np.sin(hue)], -1
    )
    out = view.copy()
    out[..., :3] = nature.srgb(lab + (to - lab) * green[..., None])
    return out


def float_of(rgba: np.ndarray) -> np.ndarray:
    """The float, FLOAT texels wide, its outline as dark as it was drawn."""
    x0, y0, x1, y1 = piece(rgba, PLACES["fishing-float"])
    cut = rgba[y0:y1, x0:x1]
    small = shrunk(cut, FLOAT, round((y1 - y0) * FLOAT / (x1 - x0)))
    small = script("pack-sheets").outlined(small, cut, 1)
    small[small[..., 3] < 1 / 16] = 0
    print(
        f"fishing-float: {x1 - x0}x{y1 - y0} sheet px, {small.shape[1]}x{small.shape[0]}"
    )
    return small


def main() -> None:
    src = option("--src") or SRC
    debug = option("--debug")
    textures: dict[str, np.ndarray] = {}
    if (src / SHEET).exists():
        rgba = keyed(src / SHEET, SPEC)
        pond = view_of("fishing-pond", rgba)
        textures = {
            "fishing-pond": pond,
            "fishing-pond-autumn": turned(pond),
            "fishing-lake": view_of("fishing-lake", rgba),
            "fishing-float": float_of(rgba),
        }
    write_sheet("fishing", textures, {})
    if debug:
        debug.mkdir(parents=True, exist_ok=True)
        for key, pic in textures.items():
            big = (np.clip(pic, 0, 1) * 255 + 0.5).astype(np.uint8)
            big = big[..., [2, 1, 0, 3]].repeat(3, 0).repeat(3, 1)
            cv2.imwrite(str(debug / f"{key}.png"), big)


if __name__ == "__main__":
    main()
