#!/usr/bin/env python3
"""Packs the drawn props into the textures the maps put up in the grids' place.

    python3 scripts/pack-props.py [--src DIR] [--debug DIR]

art-src/scenery/<name>.png     the sheets as they were handed over (SHEETS), never edited
src/assets/scenery/props.png   every prop of them, in the grid's own box
src/assets/scenery/props.json  where each is on it

What src/sceneryProps.ts puts in the place of the grids of src/art/props.ts,
caveDecor.ts, ui/Nest.ts, ui/Seal.ts and the ABYSS's stairs: a prop keyed out
of its sheet (pack-sheets.py `load`), resized once with its outline as dark as
it was drawn, and set down on the grid's bottom row and about its middle, so
what stands on it, bumps into it or is written over it stays where it is. The
looks that are only another colour (a spent shrine, the SEAL, an unlit plate,
a nest gone still) are toned from the one drawing (LOOKS).

--src    reads the sheets from DIR instead (a new one tried before it is kept)
--debug  <key>.png in DIR, the grid beside the drawing on the grounds it lies
         on; and <key>-sheet.png, it on its sheet with a ruler in sheet px

A sheet that is not there is left out, and so is a set (SETS) that is not
whole. With none, an empty props.png and .json are written and the game keeps
the grids.

Needs numpy and opencv-python.
"""

from __future__ import annotations

import sys
from collections.abc import Callable
from pathlib import Path

import cv2
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from scenery_cut import (
    LUMA,
    ROOT,
    SRC,
    background_of,
    bounds,
    grids_of,
    keyed,
    keyed_rim,
    option,
    over_ground,
    ruled,
    script,
    set_down,
    shrunk,
    write_sheet,
)

# what bakes the grids, for their boxes
GRIDS = [
    "art/props.ts",
    "art/caveDecor.ts",
    "ui/Nest.ts",
    "ui/Seal.ts",
    "scenes/AbyssScene.ts",
]

CROPS = ["corn", "bean", "pumpkin", "moonflower"]

# `keys` in reading order, "" for a cell left empty. A prop is what lies in its
# cell of the sheet (`cols` across, the rows parted at the heights in `rows`)
# and not one outline, since the flowers, the stones and the bones are several
# apiece. `rows` and `scale` (texels a px) are in px of the layout asked for,
# LAYOUT across: a sheet handed over larger is read by the same ones.
LAYOUT = 1248
SHEETS: dict[str, dict] = {
    "props.png": {
        "cols": 5,
        "rows": [343, 575],
        "scale": 1 / 3,
        "despill": 1,
        "keys": [
            *("chest", "chest-open", "shrine", "nest", "anvil"),
            *("produce-crate", "seal-plate-lit"),
            *("abyss-stairs-down", "abyss-stairs-up", "flowers"),
            *("stones", "cave-stalagmite", "cave-crystal", "cave-bones", ""),
        ],
    },
    "crops.png": {
        "cols": 5,
        "rows": [306],
        "scale": 1 / 4,
        "despill": 1,
        # the generator's star
        "erase": [(1096, 680, 1160, 744)],
        "keys": [
            "crop-sprout",
            *(f"crop-{crop}-young" for crop in CROPS),
            "",
            *(f"crop-{crop}" for crop in CROPS),
        ],
    },
}

# A drawing's own: `scale` in place of its sheet's (one drawn smaller or larger
# than its grid; the same for two swapped in play), `dx` texels aside of the
# grid's middle, `dim` how light it is kept, `rune` the row of the texture's own
# drawing RUNE is cut from in place of the one drawn, `lit` a glow of its own in
# the background's hue (`unspilt` leaves it), and pack-sheets.py `load`'s
# options.
DRAWN: dict[str, dict] = {
    # to its grid's width. Its rune came as a thin cross under a star: a grave
    "shrine": {"scale": 0.357, "rune": 23},
    "abyss-stairs-down": {"lit": True},
    "flowers": {"scale": 0.31},
    # What lies on the floor and stops nobody, as low as its grid: taller, the
    # pebbles were a rock to walk round. And darker than drawn, not to be seen
    # before a chest or a star shard on the CAVE's and the ABYSS's floor (the
    # lightest tenth of the bones was 219 of 255, the grid's 190).
    "stones": {"scale": 0.262, "dim": 0.85},
    "cave-stalagmite": {"scale": 0.24, "dim": 0.85},
    "cave-crystal": {"scale": 0.284},
    "cave-bones": {"scale": 0.3, "dim": 0.78},
}

# The shrine's rune, a character a texel: an eye, and out of its foot two
# stalks wound about each other down to a point. Nothing upright with a bar
# over it, which is a grave's; all one figure, since apart they were letters;
# and not parted at the foot, where they were a man's legs.
RUNE = [
    "....rrrrr....",
    "..rrRRRRRrr..",
    ".rRRRrrrRRRr.",
    ".rRRr...rRRr.",
    "rRRr.rRr.rRRr",
    "rRRr.RWR.rRRr",
    "rRRr.RWR.rRRr",
    "rRRr.rRr.rRRr",
    ".rRRr...rRRr.",
    ".rRRRrrrRRRr.",
    "..rRRRrRRRr..",
    "...rRRRRRr...",
    "....rRWRr....",
    "...rRRRRRr...",
    "..rRRr.rRRr..",
    ".rRRr...rRRr.",
    ".rRr.....rRr.",
    ".rRRr...rRRr.",
    "..rRRr.rRRr..",
    "...rRRRRRr...",
    "....rRWRr....",
    "...rRRrRRr...",
    "...rRr.rRr...",
    "...rRr.rRr...",
    "...rRRrRRr...",
    "....rRRRr....",
    ".....rRr.....",
    ".....rRr.....",
    "......r......",
]
RUNE_INKS = {"r": (69, 194, 247), "R": (150, 228, 252), "W": (240, 250, 255)}

# Swapped for one another in play, so all drawn or all left to the grids.
SETS = [
    ["chest", "chest-open"],
    ["abyss-stairs-down", "abyss-stairs-up"],
    ["crop-sprout", *(f"crop-{c}{age}" for c in CROPS for age in ("-young", ""))],
]

# under a texel: a speck of the key's, not a pebble
SPECK = 12

Tone = Callable[[np.ndarray, np.ndarray], np.ndarray]

BLUES, ORANGES = (190, 290), (25, 95)


def unspilt(rgb: np.ndarray) -> np.ndarray:
    """The sheet's blue out of the dark px inside a drawing, which `despill` does not reach: navy specks in the gaps of its outline."""
    out = rgb.copy()
    most = rgb[..., :2].max(axis=2)
    dark = rgb @ LUMA < 0.2
    out[..., 2] = np.where(dark, np.minimum(rgb[..., 2], most), rgb[..., 2])
    return out


def engraved(cut: np.ndarray, scale: float, top: int) -> np.ndarray:
    """A stone with RUNE in place of the blue one drawn on it, from the texel row `top` and about the same middle."""
    colour = script("pack-nature")
    lab = colour.oklab(cut[..., :3])
    c = np.hypot(lab[..., 1], lab[..., 2])
    hue = np.degrees(np.arctan2(lab[..., 2], lab[..., 1])) % 360
    blue = (hue > BLUES[0]) & (hue < BLUES[1]) & (cut[..., 3] > 0.9)
    x0, y0, x1, y1 = bounds(blue & (c > 0.08))
    # the old one and the light about it, stone again from what is round it
    old = np.zeros(c.shape, np.uint8)
    about = np.s_[y0 - 4 : y1 + 4, x0 - 4 : x1 + 4]
    old[about] = (blue & (c > 0.03))[about]
    old = cv2.morphologyEx(old, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    old = cv2.dilate(old, np.ones((7, 7), np.uint8))
    whole = (np.clip(cut[..., :3], 0, 1) * 255 + 0.5).astype(np.uint8)
    stone = cv2.inpaint(whole, old, 5, cv2.INPAINT_TELEA) / 255
    out = cut.copy()
    out[old > 0, :3] = stone[old > 0]
    # each texel's px, as the resize will gather them
    tall, wide = c.shape
    across, down = round(wide * scale), round(tall * scale)
    left = round((x0 + x1) / 2 / wide * across - len(RUNE[0]) / 2)
    columns = np.arange(wide) * across // wide - left
    rows = np.arange(tall) * down // tall - top
    for y, row in enumerate(RUNE):
        for x, ink in enumerate(row):
            if ink in RUNE_INKS:
                at = np.ix_(rows == y, columns == x)
                out[..., :3][at] = np.array(RUNE_INKS[ink]) / 255
    return out


def shut_eyes(rgb: np.ndarray, alpha: np.ndarray) -> np.ndarray:
    """A nest with nobody in: the yellow in its mouth goes as dark as the mouth."""
    k = max(3, rgb.shape[1] // 40) | 1
    # the mouth: the largest dark patch, the eyes in it closed over
    dark = ((rgb @ LUMA < 0.16) & (alpha > 0.5)).astype(np.uint8)
    dark = cv2.morphologyEx(dark, cv2.MORPH_OPEN, np.ones((k, k), np.uint8))
    n, labels, stats, _ = cv2.connectedComponentsWithStats(dark)
    if n < 2:
        sys.exit("nest: no dark mouth in it")
    mouth = labels == 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    outline, _ = cv2.findContours(
        mouth.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE
    )
    whole = cv2.drawContours(np.zeros_like(dark), outline, -1, 1, cv2.FILLED) > 0
    out = rgb.copy()
    out[whole & ~mouth] = np.median(rgb[mouth], axis=0)
    return out


def carved(
    hues: tuple[float, float],
    stone: tuple[float, float, float] | None = None,
    rune: tuple[float, float, float] | None = None,
) -> Tone:
    """
    A stone with its rune, the one thing on it of a hue within `hues` (OKLab's,
    degrees), in `rune` (its light, chroma and hue; paler at its white-hot
    middle), or gone dark at None. The stone about `stone` (OKLab's L, a, b) with its light
    and shade kept, and its moss as grey as the rest; at None, stone and moss as
    they were drawn. By hue, since the moss is as strong a colour as the rune.
    """
    colour = script("pack-nature")

    def tone(rgb: np.ndarray, alpha: np.ndarray) -> np.ndarray:
        lab = colour.oklab(rgb)
        c = np.hypot(lab[..., 1], lab[..., 2])
        hue = np.degrees(np.arctan2(lab[..., 2], lab[..., 1])) % 360
        lit = colour.ramp(c, 0.045, 0.08) * ((hue > hues[0]) & (hue < hues[1]))
        # and its white-hot middle, what light there is among it
        k = max(3, rgb.shape[1] // 14) | 1
        among = cv2.morphologyEx(
            (lit > 0.5).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((k, k), np.uint8)
        )
        hot = (among > 0) * colour.ramp(lab[..., 0], 0.92, 0.99)
        lit = np.maximum(lit, hot)
        rock = alpha * (1 - lit) * (c < 0.05)
        was = np.array([colour.mean(lab[..., n], rock) for n in range(3)])
        to = lab.copy()
        if stone:
            to[..., 0] *= stone[0] / max(was[0], 1e-3)
            grey = colour.ramp(c, 0.03, 0.06)[..., None]
            to[..., 1:] += (np.array(stone[1:]) - was[1:]) * (1 - grey)
            to[..., 1:] += (np.array(stone[1:]) - to[..., 1:]) * grey
            was = np.array(stone)
        if rune:
            light, chroma, turn = rune
            # its own light and shade about `light`
            shade = lab[..., 0] / max(colour.mean(lab[..., 0], lit * alpha), 1e-3)
            far = chroma * (1 - 0.7 * hot)
            on = np.stack(
                [
                    light * shade + (0.89 - light) * hot,
                    far * np.cos(np.radians(turn)),
                    far * np.sin(np.radians(turn)),
                ],
                -1,
            )
        else:
            on = np.broadcast_to(was * [0.7, 1, 1], lab.shape)
        return colour.srgb(to + (on - to) * lit[..., None])

    return tone


# What is another prop's drawing in other colours: the drawing it is of, and how
LOOKS: dict[str, tuple[str, Tone]] = {
    "shrine-spent": ("shrine", carved(BLUES)),
    # a dark basalt with a red rune (src/art/props.ts SEAL_PALETTE)
    "seal": ("shrine", carved(BLUES, (0.42, 0.022, -0.022), (0.62, 0.21, 25))),
    "seal-plate": ("seal-plate-lit", carved(ORANGES)),
    "nest-still": ("nest", shut_eyes),
}


# ---- cutting ----


def cells_of(rgba: np.ndarray, spec: dict) -> dict[str, np.ndarray]:
    """What lies in each cell of the sheet, a mask by key: every piece whose middle is there."""
    solid = (rgba[..., 3] >= 0.5).astype(np.uint8)
    # the rim's soft px go with the piece they are the rim of
    joined = cv2.dilate(solid, np.ones((3, 3), np.uint8))
    n, labels, stats, mids = cv2.connectedComponentsWithStats(joined)
    wide, rows = rgba.shape[1] / spec["cols"], spec["rows"]
    larger = rgba.shape[1] / LAYOUT
    pieces: dict[int, list[int]] = {}
    for i in range(1, n):
        if stats[i, cv2.CC_STAT_AREA] >= SPECK:
            row = int(np.searchsorted(rows, mids[i][1] / larger))
            cell = row * spec["cols"] + int(mids[i][0] // wide)
            pieces.setdefault(cell, []).append(i)
    out = {}
    for cell, key in enumerate(spec["keys"]):
        if key and cell not in pieces:
            sys.exit(f"{key}: nothing in its cell")
        if key:
            out[key] = np.isin(labels, pieces[cell]) & (rgba[..., 3] > 0)
    for cell in set(pieces) - {c for c, key in enumerate(spec["keys"]) if key}:
        print(f"cell {cell + 1} is to be empty, and is not: left out")
    return out


class Cut:
    """A prop cut out of its sheet, in sheet px, and how it goes in its grid's box."""

    def __init__(
        self,
        key: str,
        rgba: np.ndarray,
        mask: np.ndarray,
        grid: np.ndarray,
        scale: float,
    ):
        own = DRAWN.get(key, {})
        self.sheet, self.box = rgba, bounds(mask & (rgba[..., 3] >= 0.5))
        x0, y0, x1, y1 = self.box
        left, _, right, self.bottom = bounds(grid[..., 3] > 0)
        self.size = (grid.shape[1], grid.shape[0])
        # no larger than the box holds
        self.scale = min(
            own.get("scale", scale) * LAYOUT / rgba.shape[1],
            self.size[0] / (x1 - x0),
            self.bottom / (y1 - y0),
        )
        self.cut = rgba[y0:y1, x0:x1].copy()
        self.cut[..., 3] *= mask[y0:y1, x0:x1]
        if not own.get("lit"):
            self.cut[..., :3] = unspilt(self.cut[..., :3])
        self.cut[..., :3] *= own.get("dim", 1)
        if "rune" in own:
            self.cut = engraved(self.cut, self.scale, own["rune"])
        self.middle = (left + right) / 2 + own.get("dx", 0)

    def set(self, tone: Tone | None = None) -> np.ndarray:
        """The texture, in its own colours or in `tone`."""
        cut = self.cut
        if tone:
            cut = cut.copy()
            cut[..., :3] = tone(cut[..., :3], cut[..., 3])
        wide, tall = (max(1, round(n * self.scale)) for n in cut.shape[1::-1])
        small = shrunk(cut, wide, tall)
        small = script("pack-sheets").outlined(small, cut, 1)
        left = min(max(round(self.middle - wide / 2), 0), self.size[0] - wide)
        return set_down(small, left, self.bottom, self.size)


def cut_sheet(name: str, spec: dict, src: Path, grids: dict) -> dict[str, Cut]:
    """The props of a sheet by their keys."""
    masks = cells_of(keyed(src / name, spec), spec)
    background = background_of(src / name)
    out = {}
    for key, mask in masks.items():
        mine = keyed(src / name, spec, DRAWN.get(key))
        out[key] = cut = Cut(key, mine, mask, grids[key], spec["scale"])
        now, was = cut.set(), grids[key]
        (x0, y0, x1, y1), (gx0, gy0, gx1, gy1) = (
            bounds(p[..., 3] >= 0.5) for p in (now, was)
        )
        rim, left = keyed_rim(now, background)
        print(
            f"{key}: {cut.box[2] - cut.box[0]}x{cut.box[3] - cut.box[1]} sheet px at"
            f" {cut.scale:.3f}, {x1 - x0}x{y1 - y0} for the grid's {gx1 - gx0}x{gy1 - gy0},"
            f" x {x0}..{x1} ({gx0}..{gx1}), foot {y1} ({gy1});"
            f" rim {rim} texels, {left} in the background's hue"
        )
    return out


# ---- the pictures to check it by ----

# the grounds of the maps (src/art/tiles.ts GRASS, ASH; tilesets.ts SNOW, CAVE)
GROUNDS = [
    (0x1F, 0x5C, 0x42),
    (0xAE, 0xBF, 0xCE),
    (0x3C, 0x36, 0x2C),
    (0x3B, 0x35, 0x37),
]


def debug_picture(picture: np.ndarray, grid: np.ndarray) -> np.ndarray:
    """The grid over the drawing, on each of the grounds."""
    pair = np.vstack([grid, picture])
    return np.hstack([over_ground(pair, 4, ground) for ground in GROUNDS])


# ---- the pack ----


def main() -> None:
    src, debug = option("--src") or SRC, option("--debug")
    grids: dict[str, np.ndarray] = {}
    for source in GRIDS:
        grids.update(grids_of(ROOT / "src" / source))
    drawn: dict[str, Cut] = {}
    for name, spec in SHEETS.items():
        if (src / name).exists():
            drawn.update(cut_sheet(name, spec, src, grids))
        else:
            print(f"{name}: not in {src}, left out")
    for whole in SETS:
        lacking = [key for key in whole if key not in drawn]
        if lacking and len(lacking) < len(whole):
            print(f"left out, their set lacks {', '.join(lacking)}")
            drawn = {k: v for k, v in drawn.items() if k not in whole}

    textures = {key: cut.set() for key, cut in drawn.items()}
    textures.update(
        {k: drawn[of].set(tone) for k, (of, tone) in LOOKS.items() if of in drawn}
    )
    if debug:
        debug.mkdir(parents=True, exist_ok=True)
        for key, picture in textures.items():
            side = debug_picture(picture, grids[key])
            cv2.imwrite(str(debug / f"{key}.png"), side[..., ::-1])
        for key, cut in drawn.items():
            on = ruled(cut.sheet, cut.box)
            cv2.imwrite(str(debug / f"{key}-sheet.png"), on[..., ::-1])
    write_sheet("props", textures, {})


if __name__ == "__main__":
    main()
