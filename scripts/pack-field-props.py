#!/usr/bin/env python3
"""Packs what grows and lies about in the open fields: logs, stumps, bushes, ferns, drifts.

    python3 scripts/pack-field-props.py [--src DIR] [--debug DIR]

art-src/scenery/field-props.png     the sheet as it was handed over, never edited
src/assets/scenery/field-props.png  every look of every drawing, each in its own box
src/assets/scenery/field-props.json where each is on it

They stand in for no grid: src/sceneryField.ts lays them, and only what is
packed. So a texture is as large as its drawing, a texel to four px of the
sheet, and stands on its bottom row. One drawing is packed once for each look
it has (LOOKS): the bushes in each map's greens (pack-nature.py's, the trees'
beside them), turned in autumn, and what stands there in winter, which for
some is another drawing.

--src    reads the sheet from DIR instead (a new one tried before it is kept)
--debug  field-props.png in DIR, every texture on the grounds of the maps

Needs numpy and opencv-python.
"""

from __future__ import annotations

import sys
import zlib
from collections.abc import Callable
from pathlib import Path

import cv2
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from scenery_cut import (
    LUMA,
    SRC,
    background_of,
    bounds,
    keyed,
    keyed_rim,
    option,
    over_ground,
    script,
    set_down,
    shrunk,
    write_sheet,
)

SHEET = "field-props.png"
# the generator's mark is in the last cell
SPEC = {"despill": True, "erase": [(1096, 680, 1160, 744)]}
# px of the sheet to a texel: the size its dots were drawn at
DOT = 4

# each drawing's cell on the sheet, x0, y0, x1, y1
CELLS = {
    "log": (40, 70, 490, 265),
    "stump": (520, 70, 760, 265),
    "mushrooms": (780, 130, 950, 265),
    "fern": (980, 90, 1200, 265),
    "drift": (70, 400, 350, 530),
    "frozen": (400, 340, 640, 530),
    "rock": (690, 300, 960, 530),
    "straw": (1010, 400, 1180, 530),
    "bush": (40, 590, 290, 780),
    "hedge": (320, 630, 610, 780),
    "tuft": (640, 650, 800, 780),
    "reeds": (830, 590, 1010, 780),
}

# drawn with no line along the ground, sunk in the snow or the grass
SUNK = ("drift", "rock", "straw", "tuft", "reeds", "fern")
# all fronds, a dot across: an outline as dark as the rest have left a black net
UNLINED = ("fern",)

Tone = Callable[[np.ndarray, np.ndarray], np.ndarray]
nature = script("pack-nature")
buildings = script("pack-landmarks")


def all_of_it(tone: Tone) -> Tone:
    """A tree's `tone` on what is leaves down to the ground: it leaves a tree's lowest fifth, its trunk, so the picture is stood on black."""

    def on(rgb: np.ndarray, alpha: np.ndarray) -> np.ndarray:
        tall = len(rgb)
        under = tall // 3
        stood = np.pad(rgb, ((0, under), (0, 0), (0, 0)))
        solid = np.pad(alpha, ((0, under), (0, 0)), constant_values=1)
        return tone(stood, solid)[:tall]

    return on


def capped(picture: np.ndarray, key: str) -> np.ndarray:
    """Snow along the top of a texture, under its outline: 6 to 10 texels deep, its edge in soft lumps, in shade along its foot (as pack-landmarks.py `snowed`)."""
    pic = picture.copy()
    h, w = pic.shape[:2]
    rand = np.random.default_rng(zlib.crc32(key.encode()))
    deep = np.round(6 + 4 * buildings.lumps(rand, w, 7)).astype(int)
    solid, luma = pic[..., 3] >= 0.5, pic[..., :3] @ LUMA
    for x in np.where(solid.any(axis=0))[0]:
        y = int(np.argmax(solid[:, x]))
        for _ in range(2):
            y += int(y + 1 < h and luma[y, x] < buildings.INK)
        # nothing on a side that falls straight down to the ground
        reach = min(int(deep[x]), (h - y) // 2)
        for k in range(reach):
            left = reach - 1 - k
            pic[y + k, x, :3] = (
                buildings.SNOW_EDGE
                if not left
                else buildings.SNOW_SHADE
                if left < 3
                else buildings.SNOW_LOW
                if left < 5
                else buildings.SNOW
            )
    return pic


# What the game asks for by name (src/sceneryField.ts): the kind and, after a
# dash, the look of the map it stands on; without one it is the same in every
# look that has none of its own. Each is a drawing in a tone, None as drawn.
LOOKS: dict[str, tuple[str, Tone | None]] = {
    "log": ("log", None),
    "log-winter": ("log", None),
    "stump": ("stump", None),
    "stump-winter": ("stump", None),
    "mushrooms": ("mushrooms", None),
    # what comes up in the lowland's autumn stands over winter dry
    "fern-forest": ("fern", all_of_it(nature.foliage(0.47, 0.085, 150))),
    "fern-forestautumn": ("fern", all_of_it(nature.foliage(0.5, 0.1, 62, own=-0.5))),
    "fern-winter": ("straw", None),
    "bush-town": ("bush", all_of_it(nature.TOWN)),
    "bush-forest": ("bush", all_of_it(nature.FOREST)),
    "bush-autumn": ("bush", all_of_it(nature.AUTUMN)),
    "bush-forestautumn": ("bush", all_of_it(nature.FOREST_AUTUMN)),
    "bush-winter": ("frozen", None),
    "hedge-town": ("hedge", all_of_it(nature.TOWN)),
    "hedge-forest": ("hedge", all_of_it(nature.FOREST)),
    "hedge-autumn": ("hedge", all_of_it(nature.AUTUMN)),
    "hedge-forestautumn": ("hedge", all_of_it(nature.FOREST_AUTUMN)),
    "hedge-winter": ("hedge", all_of_it(nature.snowed)),
    "tuft-town": ("tuft", None),
    "tuft-forest": ("tuft", None),
    "tuft-autumn": ("tuft", all_of_it(nature.foliage(0.55, 0.1, 84, own=-0.5))),
    "tuft-forestautumn": ("tuft", all_of_it(nature.foliage(0.48, 0.09, 78, own=-0.5))),
    "tuft-winter": ("straw", None),
    "reeds": ("reeds", None),
    "reeds-winter": ("straw", None),
    "rock-winter": ("rock", None),
    "drift-winter": ("drift", None),
}
CAPPED = ("log-winter", "stump-winter")

# the maps' grounds (src/art/tiles.ts GRASS; tilesets.ts FOREST_, AUTUMN_, SNOW_GRASS_PALETTE)
GROUNDS = [
    (0x1F, 0x5C, 0x42),
    (0x2F, 0x4B, 0x30),
    (0x4A, 0x60, 0x28),
    (0xAE, 0xBF, 0xCE),
]


def cut_out(rgba: np.ndarray, cell: tuple[int, int, int, int]) -> np.ndarray:
    """A drawing alone, to its own edges."""
    x0, y0, x1, y1 = cell
    part = rgba[y0:y1, x0:x1]
    x0, y0, x1, y1 = bounds(part[..., 3] >= 0.5)
    return part[y0:y1, x0:x1].copy()


def texture(key: str, name: str, cut: np.ndarray, tone: Tone | None) -> np.ndarray:
    if tone:
        cut = cut.copy()
        cut[..., :3] = tone(cut[..., :3], cut[..., 3])
    wide, tall = (max(1, round(n / DOT)) for n in cut.shape[1::-1])
    small = drawn = shrunk(cut, wide, tall)
    if name not in UNLINED:
        small = script("pack-sheets").outlined(drawn, cut, 1)
    if name in SUNK:
        small[-1] = drawn[-1]
    # even across, so that its middle is between two texels
    small = set_down(small, 0, tall, (wide + wide % 2, tall))
    return capped(small, key) if key in CAPPED else small


def debug_picture(textures: dict[str, np.ndarray]) -> np.ndarray:
    rows, row, wide = [], [], 0
    tall = max(p.shape[0] for p in textures.values()) + 4
    for picture in textures.values():
        h, w = picture.shape[:2]
        row.append(np.pad(picture, ((tall - h, 0), (2, 2), (0, 0))))
        wide += w + 4
        if wide > 400:
            rows.append(np.hstack(row))
            row, wide = [], 0
    if row:
        rows.append(np.hstack(row))
    across = max(r.shape[1] for r in rows)
    whole = np.vstack(
        [np.pad(r, ((0, 0), (0, across - r.shape[1]), (0, 0))) for r in rows]
    )
    return np.vstack([over_ground(whole, 2, ground) for ground in GROUNDS])


def main() -> None:
    src, debug = option("--src") or SRC, option("--debug")
    textures: dict[str, np.ndarray] = {}
    if (src / SHEET).exists():
        rgba, background = keyed(src / SHEET, SPEC), background_of(src / SHEET)
        cuts = {name: cut_out(rgba, cell) for name, cell in CELLS.items()}
        for key, (name, tone) in LOOKS.items():
            textures[key] = picture = texture(key, name, cuts[name], tone)
            rim, left = keyed_rim(picture, background)
            print(
                f"{key}: {picture.shape[1]}x{picture.shape[0]},"
                f" rim {rim} texels, {left} in the background's hue"
            )
    else:
        print(f"{SHEET}: not in {src}, left out")
    if debug and textures:
        debug.mkdir(parents=True, exist_ok=True)
        cv2.imwrite(str(debug / SHEET), debug_picture(textures)[..., ::-1])
    write_sheet("field-props", {f"field-{k}": p for k, p in textures.items()}, {})


if __name__ == "__main__":
    main()
