#!/usr/bin/env python3
"""Packs the supplied pictures of trees and rocks into the one the maps load.

    python3 scripts/pack-nature.py [--debug DIR] [--src DIR] [--out DIR]

art-src/scenery/<file>.png        the sheets as they were handed over, never
                                 edited (SHEETS; --src reads another folder)
src/assets/scenery/nature.png    every picture, cut out and set in its cell
src/assets/scenery/nature.json   where each lies (src/sceneryNature.ts); --out
                                 writes both elsewhere, for a sheet on trial

A picture is cut out by its outline and its flat background keyed away with
its rim (pack-sheets.py `load` and `frames_of`, the same as a character's),
set in the middle of a cell the size of the one it takes the place of, its
foot on the same row, and resized once with an area filter. The regions and
the seasons that wear a tree or a rock in another colour are toned from the
one picture here (LOOKS), so the game only copies. --debug writes the cells
large on the ground they stand on, the foot's row and the middle drawn in, and
the sheets with what was cut out of them.

Needs numpy and opencv-python.
"""

from __future__ import annotations

import json
import runpy
import sys
from collections.abc import Callable
from dataclasses import dataclass, field
from pathlib import Path

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "art-src" / "scenery"
OUT = ROOT / "src" / "assets" / "scenery"

# the atlas's width; 2048 is the most a phone's GPU is sure to take
ATLAS_W = 1024


@dataclass(frozen=True)
class Cell:
    """A cell of the game's, `wide` x `tall`, and how a picture stands in it: its
    foot on row `foot` (the first empty one under it), no larger than `box`."""

    wide: int
    tall: int
    foot: int
    box: tuple[int, int]
    # a ratio a picture, not one for all of a sheet's of this kind: a wall is
    # rocks side by side, and one drawn narrower than the rest left gaps in it
    each: bool = False
    # a soft shadow on the ground under it, (half its width, half its height),
    # for what the scenes give none; its strength is SHADE
    shadow: tuple[int, int] | None = None
    # one at half the size too (the wall's dressing, sceneCommon halfTile)
    half: bool = False


# The tiles the grids have now, their drawings' foot row and size
# (src/art/tiles.ts). The props are scripts/pack-props.py's.
CELLS: dict[str, Cell] = {
    "tree": Cell(64, 64, 60, (62, 59), shadow=(17, 4), half=True),
    "rock": Cell(64, 64, 60, (64, 57), each=True, half=True),
}
SHADE = 0.34


@dataclass(frozen=True)
class Sheet:
    """A supplied sheet: `cols` pictures a row on a flat background, `names` in reading order."""

    file: str
    cols: int
    # a picture's name, and the kind of cell it goes in; None for one not used
    names: tuple[tuple[str, str] | None, ...]
    # pack-sheets.py `load`'s: the rim's background colour taken out, the
    # smudges of it inside erased (a share), its own colours taken back
    despill: float = 1
    key_hue: float = 0
    refill: float = 0
    # specks drawn by mistake, painted over from what is about them: boxes in
    # the sheet's px (left, top, right, bottom)
    mends: tuple[tuple[int, int, int, int], ...] = ()


def row(kind: str, *names: str) -> tuple[tuple[str, str] | None, ...]:
    return tuple((name, kind) for name in names)


SHEETS: tuple[Sheet, ...] = (
    Sheet(
        "nature.png",
        4,
        (
            *row("tree", "tree1", "tree2", "tree3", "tree4"),
            *row("rock", "basalt1", "basalt2", "stone1", "stone2"),
        ),
        # the background's colour in a chink under the first two crowns, and a
        # cream speck in the gap at the fourth tree's upper left
        mends=((131, 259, 140, 269), (475, 246, 485, 256), (1031, 145, 1040, 155)),
    ),
)

Tone = Callable[[np.ndarray, np.ndarray], np.ndarray]


# ---- colour ----------------------------------------------------------------
TO_LMS = np.array(
    [
        [0.4122214708, 0.5363325363, 0.0514459929],
        [0.2119034982, 0.6806995451, 0.1073969566],
        [0.0883024619, 0.2817188376, 0.6299787005],
    ]
)
TO_LAB = np.array(
    [
        [0.2104542553, 0.7936177850, -0.0040720468],
        [1.9779984951, -2.4285922050, 0.4505937099],
        [0.0259040371, 0.7827717662, -0.8086757660],
    ]
)


def oklab(rgb: np.ndarray) -> np.ndarray:
    c = np.clip(rgb, 0, 1).astype(np.float64)
    c = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    return np.cbrt(c @ TO_LMS.T) @ TO_LAB.T


def srgb(lab: np.ndarray) -> np.ndarray:
    c = (lab @ np.linalg.inv(TO_LAB).T) ** 3 @ np.linalg.inv(TO_LMS).T
    c = np.clip(c, 0, 1)
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)


def ramp(x: np.ndarray, lo: float, hi: float) -> np.ndarray:
    t = np.clip((x - lo) / (hi - lo), 0, 1)
    return t * t * (3 - 2 * t)


def leaves(lab: np.ndarray, alpha: np.ndarray) -> np.ndarray:
    """How much of a px is foliage: what is green, the trunk's browns and the
    black outline not, nor the moss at a trunk's foot (its lowest fifth)."""
    ys = np.where((alpha > 0.5).any(axis=1))[0]
    up = (ys.max() + 1 - np.arange(len(alpha))) / (ys.max() + 1 - ys.min())
    return ramp(-lab[..., 1], 0.008, 0.03) * ramp(up, 0.19, 0.24)[:, None]


def mean(values: np.ndarray, weight: np.ndarray) -> float:
    return float((values * weight).sum() / max(weight.sum(), 1e-6))


def foliage(light: float, chroma: float, hue: float, own: float = 1) -> Tone:
    """The leaves about `light`, `chroma` and `hue` (OKLab's, degrees), their
    own light and shade kept and `own` of what each strays from the mean hue:
    a green crown is yellower where it is lit and bluer in the shade, and one
    turned to rust by that much of the wheel came out redder where it is lit,
    so an autumn's strays the other way (under 0), gold over rust."""

    def tone(rgb: np.ndarray, alpha: np.ndarray) -> np.ndarray:
        lab = oklab(rgb)
        w = leaves(lab, alpha)
        on = w * alpha
        was = [mean(lab[..., k], on) for k in range(3)]
        c = np.hypot(lab[..., 1], lab[..., 2])
        stray = np.arctan2(lab[..., 2], lab[..., 1]) - np.arctan2(was[2], was[1])
        h = np.radians(hue) + own * np.arctan2(np.sin(stray), np.cos(stray))
        c *= chroma / max(mean(c, on), 1e-3)
        lum = lab[..., 0] * light / max(was[0], 1e-3)
        to = np.stack([lum, c * np.cos(h), c * np.sin(h)], -1)
        return srgb(lab + (to - lab) * w[..., None])

    return tone


# snow: a cool white, blue in its shade (src/art/tilesets.ts SNOW_TREE_PALETTE H, c)
SNOW_LIT = np.array([0.965, -0.004, -0.012])
SNOW_DIM = np.array([0.74, -0.012, -0.035])


def snowed(rgb: np.ndarray, alpha: np.ndarray) -> np.ndarray:
    """A crown under snow: dark spruce green, white where it is lit and high."""
    lab = oklab(rgb)
    w = leaves(lab, alpha)
    dark = oklab(foliage(0.34, 0.045, 172)(rgb, alpha))
    on = w * alpha > 0.5
    ys = np.where(on)[0]
    top, foot = ys.min(), ys.max() + 1
    high = 1 - (np.arange(rgb.shape[0]) - top)[:, None] / (foot - top)
    lum = lab[..., 0]
    lo, hi = np.percentile(lum[on], [5, 97])
    lit = np.clip((lum - lo) / (hi - lo), 0, 1)
    # in patches, not px by px: the light of the leaves about it
    k = max(3, rgb.shape[0] // 24) | 1
    about = cv2.GaussianBlur((lit * w * alpha).astype(np.float32), (k, k), 0)
    about /= np.maximum(
        cv2.GaussianBlur((w * alpha).astype(np.float32), (k, k), 0), 1e-3
    )
    lies = ramp(0.55 * about + 0.6 * high, 0.52, 0.62) * w
    snow = SNOW_DIM + (SNOW_LIT - SNOW_DIM) * ramp(lit, 0.1, 0.75)[..., None]
    return srgb(dark + (snow - dark) * lies[..., None])


def stony(light: float, a: float, b: float) -> Tone:
    """A rock about `light` in the grey (a, b), OKLab's, its light and shade
    kept, and what glows in its cracks gone dark."""

    def tone(rgb: np.ndarray, alpha: np.ndarray) -> np.ndarray:
        lab = oklab(rgb)
        c = np.hypot(lab[..., 1], lab[..., 2])
        # a crack's white-hot middle too, which has no colour left
        k = max(3, lab.shape[1] // 14) | 1
        among = cv2.morphologyEx(
            (c > 0.08).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((k, k), np.uint8)
        )
        lit = np.maximum(ramp(c, 0.06, 0.108), (among > 0) & (lab[..., 0] > 0.8))
        rock = alpha * (1 - lit)
        was = [mean(lab[..., k], rock) for k in range(3)]
        # as if in less light: all of it by one factor, nothing cut off
        to = (lab - [0, *was[1:]]) * light / max(was[0], 1e-3) + [0, a, b]
        seam = np.array([light * 0.5, a, b])
        return srgb(to + (seam - to) * lit[..., None])

    return tone


def as_drawn(rgb: np.ndarray, _alpha: np.ndarray) -> np.ndarray:
    return rgb


# What the game asks for by name (src/sceneryNature.ts), each from a sheet's
# picture and in a tone. The trees' tones are the means of the canopies the
# grids are painted in (src/art/tilesets.ts *_TREE_PALETTE), the rocks' of
# ROCK_PALETTE and CAVE_ROCK_PALETTE.
TOWN = foliage(0.463, 0.091, 154)
FOREST = foliage(0.379, 0.074, 153)
AUTUMN = foliage(0.565, 0.125, 54, own=-0.8)
FOREST_AUTUMN = foliage(0.467, 0.111, 47, own=-0.7)
BASALT = stony(0.307, 0.023, -0.002)
# as light as the grid's boulder (a mean luma of 57), a little over the cave's
# floor (55): as drawn, at 94, the walls were seen before the hero
CAVE = stony(0.35, -0.004, -0.016)

LOOKS: dict[str, tuple[str, Tone]] = {
    **{f"tree-town-{i}": (f"tree{i}", TOWN) for i in range(1, 5)},
    **{f"tree-forest-{i}": (f"tree{i}", FOREST) for i in range(1, 5)},
    **{f"tree-autumn-{i}": (f"tree{i}", AUTUMN) for i in range(1, 5)},
    **{f"tree-forestautumn-{i}": (f"tree{i}", FOREST_AUTUMN) for i in range(1, 5)},
    **{f"tree-snow-{i}": (f"tree{i}", snowed) for i in range(1, 5)},
    # each region's own two, and the other's in its stone: not the split one in
    # the cave, whose gap reads as a way through the wall with no lava in it
    "rock-volcano-1": ("basalt1", as_drawn),
    "rock-volcano-2": ("basalt2", as_drawn),
    "rock-volcano-3": ("stone1", BASALT),
    "rock-volcano-4": ("stone2", BASALT),
    "rock-cave-1": ("stone1", CAVE),
    "rock-cave-2": ("stone2", CAVE),
    "rock-cave-3": ("basalt1", CAVE),
}


# ---- cutting and setting ---------------------------------------------------
@dataclass
class Picture:
    """A picture on its cell in the sheet's own px, RGBA, not resized yet."""

    kind: str
    cell: np.ndarray
    box: tuple[int, int, int, int] = field(default=(0, 0, 0, 0))


def cut(sheet: Sheet, folder: Path, tools: dict) -> dict[str, Picture]:
    rgba = tools["load"](
        folder / sheet.file, sheet.despill, sheet.key_hue, sheet.refill
    )
    if sheet.mends:
        over = np.zeros(rgba.shape[:2], np.uint8)
        for x0, y0, x1, y1 in sheet.mends:
            over[y0:y1, x0:x1] = 1
        drawn = (np.clip(rgba[..., :3], 0, 1) * 255 + 0.5).astype(np.uint8)
        clean = cv2.inpaint(drawn, over, 3, cv2.INPAINT_TELEA)
        rgba[over > 0, :3] = clean[over > 0] / 255
        rgba[over > 0, 3] = 1
    masks = tools["frames_of"](rgba, len(sheet.names), sheet.cols)
    solid = rgba[..., 3] >= 0.5
    found: dict[str, tuple[str, np.ndarray, tuple[int, int, int, int], float]] = {}
    for spec, mask in zip(sheet.names, masks, strict=True):
        if spec is None:
            continue
        name, kind = spec
        body = mask & solid
        ys, xs = np.where(body)
        box = (int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1)
        # what stands on the ground: its lowest eighth's middle
        low = np.where(body[box[3] - max(1, (box[3] - box[1]) // 8) : box[3]])[1]
        found[name] = (kind, mask, box, float(low.min() + low.max() + 1) / 2)

    def px_of(kind: str, box: tuple[int, int, int, int]) -> float:
        """The sheet px to a px of a cell of `kind` with `box` as large as it may be."""
        most = CELLS[kind].box
        return max((box[2] - box[0]) / most[0], (box[3] - box[1]) / most[1])

    shared = {
        kind: max(px_of(kind, box) for k, _, box, _ in found.values() if k == kind)
        for kind in {k for k, *_ in found.values()}
    }
    out: dict[str, Picture] = {}
    for name, (kind, mask, box, stands) in found.items():
        cell = CELLS[kind]
        k = px_of(kind, box) if cell.each else shared[kind]
        wide, tall = int(np.ceil(cell.wide * k)), int(np.ceil(cell.tall * k))
        # its foot in the middle, moved in as far as its sides need to fit
        margin = (cell.wide - cell.box[0]) / 2 * k
        x = wide / 2 - (stands - box[0])
        x = min(max(x, margin), wide - margin - (box[2] - box[0]))
        dx = round(x) - box[0]
        dy = round(cell.foot * k) - box[3]
        canvas = np.zeros((tall, wide, 4), np.float32)
        ys, xs = np.where(mask)
        inside = (ys + dy >= 0) & (ys + dy < tall) & (xs + dx >= 0) & (xs + dx < wide)
        ys, xs = ys[inside], xs[inside]
        canvas[ys + dy, xs + dx] = rgba[ys, xs]
        out[name] = Picture(kind, canvas, box)
    return out


def sized(src: np.ndarray, wide: int, tall: int, tools: dict) -> np.ndarray:
    """`src` resized to `wide` x `tall`, its colours weighed by their alpha and its
    outline as dark as it was drawn (pack-sheets.py `outlined`)."""
    pre = src.copy()
    pre[..., :3] *= pre[..., 3:4]
    small = cv2.resize(pre, (wide, tall), interpolation=cv2.INTER_AREA)
    a = small[..., 3:4]
    small[..., :3] = np.where(a > 1e-4, small[..., :3] / np.maximum(a, 1e-4), 0)
    return tools["outlined"](small, src, 1)


def grounded(cell: np.ndarray, spec: Cell) -> np.ndarray:
    """`cell` over its soft shadow: alpha alone, so it darkens whatever ground it is on."""
    if not spec.shadow:
        return cell
    scale = cell.shape[0] / spec.tall
    rx, ry = (r * scale for r in spec.shadow)
    y, x = np.mgrid[0 : cell.shape[0], 0 : cell.shape[1]] + 0.5
    d = np.hypot(
        (x - cell.shape[1] / 2) / rx,
        (y - (spec.foot - spec.shadow[1] / 2) * scale) / ry,
    )
    under = SHADE * (1 - ramp(d, 0.6, 1.05))
    a = cell[..., 3]
    out = cell.copy()
    out[..., 3] = a + under * (1 - a)
    out[..., :3] *= (a / np.maximum(out[..., 3], 1e-4))[..., None]
    return out


def shelved(cells: dict[str, np.ndarray]) -> tuple[np.ndarray, dict[str, list[int]]]:
    """The cells on shelves, the tallest first, and where each lies: x, y, its width and height."""
    at: dict[str, list[int]] = {}
    x = y = shelf = 0
    for name, cell in sorted(cells.items(), key=lambda c: -c[1].shape[0]):
        tall, wide = cell.shape[:2]
        if x + wide > ATLAS_W:
            x, y, shelf = 0, y + shelf, 0
        at[name] = [x, y, wide, tall]
        x, shelf = x + wide, max(shelf, tall)
    atlas = np.zeros((y + shelf, ATLAS_W, 4), np.float32)
    for name, (left, top, wide, tall) in at.items():
        atlas[top : top + tall, left : left + wide] = cells[name]
    return atlas, at


# ---- the debug pictures ----------------------------------------------------
# the ground each look stands on (src/art/tilesets.ts, tiles.ts), for --debug
GROUNDS = {
    "tree-town": 0x1F5C42,
    "tree-forest": 0x2F4B30,
    "tree-autumn": 0x4A6028,
    "tree-forestautumn": 0x3A5226,
    "tree-snow": 0xAEBFCE,
    "rock-volcano": 0x33292A,
    "rock-cave": 0x3C362C,
}
ZOOM = 4


def debug_cells(
    cells: dict[str, np.ndarray], feet: dict[str, int], folder: Path
) -> None:
    rows: dict[str, list[np.ndarray]] = {}
    for name, cell in cells.items():
        look = name.removesuffix("@half").rsplit("-", 1)[0]
        ground = GROUNDS.get(look, 0x555555)
        back = np.array([ground >> 16, ground >> 8 & 255, ground & 255]) / 255
        a = cell[..., 3:4]
        img = (cell[..., :3] * a + back * (1 - a)).repeat(ZOOM, 0).repeat(ZOOM, 1)
        if name in feet:
            img[min(feet[name] * ZOOM, len(img) - 1), ::3] = (1, 1, 0)
            img[::3, img.shape[1] // 2] = (0, 1, 1)
        img[:, 0] = img[0] = 0.4
        rows.setdefault(look, []).append(img)
    wide = max(sum(i.shape[1] for i in line) for line in rows.values())
    lines = []
    for line in rows.values():
        tall = max(i.shape[0] for i in line)
        strip = np.zeros((tall, wide, 3))
        x = 0
        for img in line:
            strip[: img.shape[0], x : x + img.shape[1]] = img
            x += img.shape[1]
        lines.append(strip)
    out = np.concatenate(lines)
    cv2.imwrite(
        str(folder / "nature-cells.png"), (out[..., ::-1] * 255).astype(np.uint8)
    )


def debug_sheet(sheet: Sheet, folder: Path, src: Path, found: dict) -> None:
    img = cv2.imread(str(src / sheet.file))
    for name, pic in found.items():
        x0, y0, x1, y1 = pic.box
        cv2.rectangle(img, (x0, y0), (x1, y1), (255, 255, 0), 2)
        cv2.putText(
            img, f"{name} {x1 - x0}x{y1 - y0}", (x0, y0 - 6), 0, 0.6, (255, 255, 255), 2
        )
    cv2.imwrite(str(folder / f"{Path(sheet.file).stem}-cut.png"), img)


def folder_of(flag: str) -> Path | None:
    args = sys.argv[1:]
    if flag not in args:
        return None
    at = args.index(flag)
    if at + 1 >= len(args):
        sys.exit(f"{flag} needs a folder")
    return Path(args[at + 1])


def main() -> None:
    tools = runpy.run_path(str(ROOT / "scripts" / "pack-sheets.py"), run_name="nature")
    src, debug = folder_of("--src") or SRC, folder_of("--debug")
    to = folder_of("--out") or OUT
    if debug:
        debug.mkdir(parents=True, exist_ok=True)
    pictures: dict[str, Picture] = {}
    for sheet in SHEETS:
        if not (src / sheet.file).exists():
            sys.exit(f"no {src / sheet.file}")
        found = cut(sheet, src, tools)
        pictures.update(found)
        if debug:
            debug_sheet(sheet, debug, src, found)

    cells: dict[str, np.ndarray] = {}
    feet: dict[str, int] = {}
    for name, (of, tone) in LOOKS.items():
        pic = pictures[of]
        spec = CELLS[pic.kind]
        big = pic.cell.copy()
        big[..., :3] = tone(big[..., :3], big[..., 3])
        feet[name] = spec.foot
        cells[name] = grounded(sized(big, spec.wide, spec.tall, tools), spec)
        if spec.half:
            half = sized(big, spec.wide // 2, spec.tall // 2, tools)
            cells[f"{name}@half"] = grounded(half, spec)

    atlas, at = shelved(cells)
    out = (np.clip(atlas, 0, 1) * 255 + 0.5).astype(np.uint8)
    out[out[..., 3] < 8] = 0
    to.mkdir(parents=True, exist_ok=True)
    cv2.imwrite(
        str(to / "nature.png"),
        out[..., [2, 1, 0, 3]],
        [cv2.IMWRITE_PNG_COMPRESSION, 9],
    )
    lines = ",\n".join(f"  {json.dumps(k)}: {json.dumps(v)}" for k, v in at.items())
    (to / "nature.json").write_text(f"{{\n{lines}\n}}\n")
    if debug:
        debug_cells(cells, feet, debug)
    print(f"{len(at)} cells, {out.shape[1]}x{out.shape[0]}px")


if __name__ == "__main__":
    main()
