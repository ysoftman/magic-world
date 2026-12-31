#!/usr/bin/env python3
"""Packs the drawn buildings into the textures the town puts up in the grids' place.

    python3 scripts/pack-landmarks.py [--src DIR] [--debug DIR] [--trial]

art-src/scenery/<name>.png       the sheets as they were handed over (SHEETS), never edited
src/assets/scenery/landmarks.png  every building of them, and its winter look, in the grids' boxes
src/assets/scenery/landmarks.json where each is on it, and where its roofline, lamps and fire are

What src/sceneryLandmarks.ts puts in the place of the grids of
src/art/landmarks.ts: a building keyed out of its sheet (pack-sheets.py
`load`), resized once (an area filter) and set down in the box the grid had,
on its bottom row and about its middle, so the footprint, the ground's shadow
and the tag stay where they are. Nothing is redrawn but the snow (snowed).

--src    reads the sheets from DIR instead (a new one tried before it is kept)
--debug  a picture a building in DIR: the grid, the drawing, the drawing under
         the grid's outline with its marks, its winter; and <key>-sheet.png, it
         on its sheet with a ruler in sheet px, what the marks are read off
--trial  a set (SETS) that is not whole is packed all the same, to look at

A sheet that is not there is left out. With none, an empty landmarks.png and
.json are written and the game keeps the grids.

Needs numpy and opencv-python.
"""

from __future__ import annotations

import importlib.util
import re
import sys
import zlib
from functools import cache
from pathlib import Path

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "art-src" / "scenery"
OUT = ROOT / "src" / "assets" / "scenery"
GRIDS = ROOT / "src" / "art" / "landmarks.ts"

WORKPLACES = [
    "hut-elder",
    "stall-shop",
    "forge",
    "gate-arena",
    "tent-gambler",
    "lodge-hunter",
]
HOUSES = ["house", "house-1", "house-2", "house-3"]
# What goes in together or not at all: the town's keepers' buildings stand in
# one view, and HOME is one house that is built on.
SETS = [WORKPLACES, HOUSES]

# The sheets, each with its keys in reading order ("" a cell not used), and
# how its background is keyed out (pack-sheets.py load).
#   scale  box px to a sheet px, less for a drawing that is wider or taller than
#          its box
#   erase  what is not of the drawings (the generator's mark): x0, y0, x1, y1
SHEETS: dict[str, dict] = {
    "town-buildings.png": {
        "cols": 4,
        "keys": [
            "hut-elder",
            "stall-shop",
            "forge",
            "gate-arena",
            "tent-gambler",
            "lodge-hunter",
            "house-3",
            "cave",
        ],
        "scale": 0.5,
        "despill": 1,
        "refill": 0.2,
        "erase": [(1096, 680, 1160, 744)],
    },
}

# What is particular to a drawing, every point in px of its sheet (the ruler of
# --debug's <key>-sheet.png). Read again when the drawing is.
#   dx     px it is moved right of the middle
#   roof   the y its tag stands over: the apex, the eaves' ridge, not a chimney
#          or a pennant (TownScene WORKPLACES roof)
#   lights the middles of its lamps, in the order of WORKPLACES' lights; HOME's
#          two windows and, last, its dormer
#   hearth the middle of its fire's foot (propFx.ts HEARTH), and the opening's
#          left, top, right and bottom that the fire is cut to
#   roofs  the faces that lie under snow in winter, a polygon each
#   clear  what snow does not lie on (a window in a roof), a polygon each
#   sills  what catches a line of it: [x0, x1, y]
#   torches the feet of the cave's two torches on its rock (DungeonScene)
# A mark left out stays the grid's.
DRAWN: dict[str, dict] = {
    "hut-elder": {
        "roof": 92,
        "lights": [(207, 246), (155, 139)],
        "roofs": [[(155, 94), (282, 199), (30, 199)]],
        # the round window, and the chimney under its own cap
        "clear": [
            [(147, 124), (164, 124), (172, 139), (164, 154), (147, 154), (139, 139)],
            [(205, 122), (237, 122), (237, 157), (205, 157)],
        ],
        "sills": [(173, 240, 272)],
    },
    "stall-shop": {
        "roof": 117,
        "lights": [(376, 191)],
        "roofs": [[(350, 118), (584, 118), (594, 178), (341, 178)]],
    },
    "forge": {
        "roof": 147,
        "lights": [(836, 300)],
        "hearth": ((836, 310), (790, 226, 883, 322)),
        "roofs": [[(654, 148), (906, 148), (906, 199), (654, 199)]],
    },
    "gate-arena": {
        "roof": 124,
        "lights": [(1087, 198)],
        # the shield, but for a line along its top
        "clear": [[(1064, 126), (1119, 126), (1119, 180), (1064, 180)]],
        "sills": [(1070, 1115, 133)],
    },
    "tent-gambler": {
        "roof": 442,
        "lights": [(96, 613)],
        "roofs": [[(155, 444), (281, 536), (31, 536)]],
        # the pennant
        "clear": [[(150, 410), (202, 410), (202, 440), (150, 440)]],
    },
    "lodge-hunter": {
        # the sheet's blue shows between the blades of the turf
        "key_hue": 0.1,
        # the tips of its blades, not the turf's line under them
        "roof": 473,
        "lights": [(448, 589)],
        "roofs": [[(338, 480), (598, 480), (598, 543), (338, 543)]],
    },
    "house-3": {
        "lights": [(710, 558), (851, 558), (780, 496)],
        "roofs": [[(654, 467), (906, 467), (906, 523), (654, 523)]],
        # the dormer under its own cap
        "clear": [[(780, 472), (822, 498), (804, 527), (756, 527), (738, 498)]],
    },
    "cave": {"torches": [(1004, 599), (1182, 599)]},
}


@cache
def pack_sheets():
    """pack-sheets.py, whose keying and cutting these are."""
    spec = importlib.util.spec_from_file_location(
        "pack_sheets", ROOT / "scripts" / "pack-sheets.py"
    )
    if spec is None or spec.loader is None:
        sys.exit("cannot load scripts/pack-sheets.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def grid_pictures() -> dict[str, np.ndarray]:
    """The grids' textures as the game bakes them, RGBA 0..1, by key."""
    text = GRIDS.read_text()
    rows = {
        m[1]: re.findall(r'"([^"]*)"', m[2])
        for m in re.finditer(r"const (\w+) = \[\n(.*?)\n\];", text, re.DOTALL)
    }
    palettes = {
        m[1]: {k: int(v, 16) for k, v in re.findall(r"(\w): 0x([0-9a-f]{6})", m[2])}
        for m in re.finditer(r"const (\w+_PALETTE) = \{(.*?)\};", text, re.DOTALL)
    }
    out = {}
    for key, grid, palette in re.findall(
        r'makeTexture\(this, "([^"]+)", (\w+), (\w+), ART_PX\)', text
    ):
        cells = np.zeros((len(rows[grid]), len(rows[grid][0]), 4), np.float32)
        for y, row in enumerate(rows[grid]):
            for x, c in enumerate(row):
                if c != ".":
                    v = palettes[palette][c]
                    cells[y, x] = [v >> 16, v >> 8 & 255, v & 255, 255]
        out[key] = cells.repeat(2, axis=0).repeat(2, axis=1) / 255
    return out


def bounds(solid: np.ndarray) -> tuple[int, int, int, int]:
    """The box of what is set: left, top, right, bottom."""
    ys, xs = np.where(solid)
    return int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1


class Placed:
    """A drawing in its box: the picture, and sheet px turned into the box's."""

    def __init__(
        self,
        key: str,
        rgba: np.ndarray,
        mask: np.ndarray,
        grid: np.ndarray,
        scale: float,
    ):
        spec = DRAWN.get(key, {})
        self.key, self.spec, self.sheet = key, spec, rgba
        self.box = bounds(mask & (rgba[..., 3] >= 0.5))
        x0, y0, x1, y1 = self.box
        h, w = grid.shape[:2]
        left, _, right, bottom = bounds(grid[..., 3] > 0)
        self.scale = min(scale, (right - left) / (x1 - x0), bottom / (y1 - y0))
        cut = rgba[y0:y1, x0:x1].copy()
        cut[..., 3] *= mask[y0:y1, x0:x1]
        tw, th = (max(1, round(n * self.scale)) for n in (x1 - x0, y1 - y0))
        # its colours weighted by their alpha, so an edge takes none from the empty beside it
        pre = cut.copy()
        pre[..., :3] *= pre[..., 3:4]
        small = cv2.resize(pre, (tw, th), interpolation=cv2.INTER_AREA)
        a = small[..., 3:4]
        small[..., :3] = np.where(a > 1e-4, small[..., :3] / np.maximum(a, 1e-4), 0)
        self.left = round((left + right - tw) / 2 + spec.get("dx", 0))
        self.top = bottom - th
        self.picture = np.zeros((h, w, 4), np.float32)
        sx, ex = max(self.left, 0), min(self.left + tw, w)
        self.picture[self.top : bottom, sx:ex] = small[
            :, sx - self.left : ex - self.left
        ]
        # nothing under a sixteenth: the resize's faintest fringe
        self.picture[self.picture[..., 3] < 1 / 16] = 0
        self.size = (w, h)

    def at(self, x: float, y: float) -> tuple[float, float]:
        """A point of the sheet in the box."""
        return (
            self.left + (x - self.box[0]) * self.scale,
            self.top + (y - self.box[1]) * self.scale,
        )

    def off(self, x: float, y: float) -> tuple[int, int]:
        """A point of the sheet from the box's middle, as TownScene has them."""
        px, py = self.at(x, y)
        return round(px - self.size[0] / 2), round(py - self.size[1] / 2)

    def marks(self) -> dict:
        """What the game reads of it, in px of the box."""
        spec = self.spec
        out: dict[str, object] = {}
        if "roof" in spec:
            out["roof"] = round(self.at(0, spec["roof"])[1])
        for name in ("lights", "torches"):
            if name in spec:
                out[name] = [
                    dict(zip(("dx", "dy"), self.off(*point))) for point in spec[name]
                ]
        if "hearth" in spec:
            (x, y), (x0, y0, x1, y1) = spec["hearth"]
            (dx, dy), (l, t), (r, b) = (
                self.off(x, y),
                self.off(x0, y0),
                self.off(x1, y1),
            )
            # the opening from the fire's own foot, what the fire is cut to
            out["hearth"] = {
                "dx": dx,
                "dy": dy,
                "opening": [l - dx, t - dy, r - dx, b - dy],
            }
        return out


# ---- the winter look ----

SNOW = np.array([0xF2, 0xF7, 0xFB], np.float32) / 255
SNOW_LOW = np.array([0xE2, 0xEB, 0xF3], np.float32) / 255
SNOW_SHADE = np.array([0xC9, 0xD9, 0xE6], np.float32) / 255
SNOW_EDGE = np.array([0x8F, 0xA6, 0xBC], np.float32) / 255
LUMA = np.array([0.299, 0.587, 0.114], np.float32)
# an outline's texel, which the snow lies under and not over (the grids' "b")
INK = 0.2


def lumps(rand: np.random.Generator, n: int, step: int) -> np.ndarray:
    """A smooth line of 0..1 over n texels, a new height every `step`."""
    points = rand.random(n // step + 3)
    x = np.arange(n) / step
    i = x.astype(int)
    f = x - i
    f = f * f * (3 - 2 * f)
    return points[i] * (1 - f) + points[i + 1] * f


def snowed(placed: Placed) -> np.ndarray:
    """
    The picture under snow. On every column's top, under its outline, a cap 5 to
    9 texels deep whose edge goes up and down in soft lumps, in shade along its
    foot: the gables, the chimney, the points of the palisade. On the faces in
    `roofs` it lies deeper, down a third to two thirds of the face, and a little
    of it holds on the lit edges of the shingles under that, so the roof keeps
    its colour. A thin line on `sills`. What is in `clear` stays as it is.
    """
    pic = placed.picture.copy()
    h, w = pic.shape[:2]
    rand = np.random.default_rng(zlib.crc32(placed.key.encode()))
    rgb, luma = pic[..., :3], pic[..., :3] @ LUMA

    def inside(face) -> np.ndarray:
        mask = np.zeros((h, w), np.uint8)
        points = np.array([placed.at(*p) for p in face])
        cv2.fillPoly(mask, [np.round(points).astype(np.int32)], 1)
        return mask > 0

    solid = pic[..., 3] >= 0.5
    for face in placed.spec.get("clear", []):
        solid &= ~inside(face)

    def drift(x: int, y: int, deep: int) -> None:
        """Snow down a column from y, in shade towards its foot."""
        lying = False
        for k in range(min(deep, h - y)):
            if not solid[y + k, x]:
                # over the picture's own top, or through to what it does not lie on
                if lying:
                    return
                continue
            lying = True
            left = deep - 1 - k
            tone = SNOW_SHADE if left < 3 else SNOW_LOW if left < deep * 0.45 else SNOW
            rgb[y + k, x] = tone if left else SNOW_EDGE

    def under_outline(x: int, y: int) -> int:
        """The first texel under the outline at y, three texels of it at the most."""
        for _ in range(3):
            if y + 1 < h and luma[y, x] < INK:
                y += 1
        return y

    def level(starts: dict[int, int]) -> dict[int, int]:
        """The rows snow starts in, less the notches a seam between two shingles makes in them."""
        near = {
            x: [starts.get(x + d, y) for d in (-2, -1, 0, 1, 2)]
            for x, y in starts.items()
        }
        return {
            x: min(y, int(np.median(near[x]))) if y - np.median(near[x]) <= 3 else y
            for x, y in starts.items()
        }

    for face in placed.spec.get("roofs", []):
        whole = inside(face)
        on = whole & solid
        share = 0.34 + 0.2 * lumps(rand, w, 15) + 0.14 * lumps(rand, w, 5)
        columns = [int(x) for x in np.where(on.any(axis=0))[0]]
        starts = level(
            {x: under_outline(x, int(np.where(on[:, x])[0][0])) for x in columns}
        )
        for x in columns:
            # down to a share of the whole face, whatever stands in it: under a
            # chimney as far as beside it
            rows = np.where(whole[:, x])[0]
            foot = int(np.where(on[:, x])[0][-1])
            end = max(starts[x], round(rows[0] + (foot - rows[0]) * share[x]))
            # what holds on the shingles below, less of it the lower
            for y in range(end, foot):
                lip = luma[y, x] - luma[max(y - 1, 0), x]
                hold = 0.75 * (1 - (y - end) / max(foot - end, 1))
                if on[y, x] and lip > 0.04:
                    rgb[y, x] += (SNOW_SHADE - rgb[y, x]) * hold
            drift(x, starts[x], end - starts[x])

    depth = 5 + 4 * lumps(rand, w, 7)
    roofs = np.zeros((h, w), bool)
    for face in placed.spec.get("roofs", []):
        roofs |= inside(face)
    for x in range(w):
        column = np.where(pic[:, x, 3] >= 0.5)[0]
        # a roof's face has its own
        if not len(column) or roofs[min(int(column[0]) + 4, h - 1), x]:
            continue
        drift(x, under_outline(x, int(column[0])), round(depth[x]))

    for x0, x1, y in placed.spec.get("sills", []):
        (left, line), (right, _) = placed.at(x0, y), placed.at(x1, y)
        for x in range(max(0, round(left)), min(w, round(right))):
            for k in range(2 + (depth[x] > 7)):
                if pic[round(line) - k, x, 3] >= 0.5:
                    rgb[round(line) - k, x] = SNOW_SHADE if k == 0 else SNOW
    return pic


def laid_over(winter: np.ndarray, summer: np.ndarray) -> np.ndarray:
    """What of the winter picture is not the summer's: HOME's cap, laid over it (TownScene houseSnow)."""
    out = winter.copy()
    out[np.abs(winter - summer).max(axis=2) < 1 / 512] = 0
    return out


def glowing(summer: np.ndarray) -> np.ndarray:
    """The ABYSS gate's violet a step brighter, laid over it and breathed in and out (TownScene addAbyssGate)."""
    r, g, b = (summer[..., i] for i in range(3))
    out = summer.copy()
    out[~((summer[..., 3] >= 0.5) & (b > g + 0.2) & (b > 0.35) & (r > g))] = 0
    out[..., :3] = np.clip(out[..., :3] * 1.1 + 0.12, 0, 1) * (out[..., 3:4] > 0)
    return out


def with_looks(placed: Placed) -> dict[str, np.ndarray]:
    """A drawing's textures: itself and what the scenes show with it, never one without the other."""
    key, pic = placed.key, placed.picture
    if key in WORKPLACES:
        return {key: pic, f"{key}-winter": snowed(placed)}
    if key in HOUSES:
        cap = laid_over(snowed(placed), pic)
        return {key: pic, f"house-{HOUSES.index(key)}-snow": cap}
    if key == "abyss-gate":
        return {key: pic, "abyss-gate-glow": glowing(pic)}
    return {key: pic}


# ---- the pictures to check it by ----

ZOOM = 4


def over_grass(pic: np.ndarray, zoom: int = ZOOM) -> np.ndarray:
    """A picture on the town's grass, 0..255 RGB."""
    a = pic[..., 3:4]
    flat = pic[..., :3] * a + np.array([33, 84, 64], np.float32) / 255 * (1 - a)
    return (flat.repeat(zoom, 0).repeat(zoom, 1) * 255).astype(np.uint8).copy()


def lit(pic: np.ndarray) -> list[tuple[int, float, float]]:
    """The patches of lamplight in a picture: size and middle, the largest first."""
    hsv = cv2.cvtColor(pic[..., :3].astype(np.float32), cv2.COLOR_RGB2HSV)
    warm = (
        (hsv[..., 0] > 28)
        & (hsv[..., 0] < 62)
        & (hsv[..., 1] > 0.25)
        & (hsv[..., 2] > 0.85)
        & (pic[..., 3] > 0.5)
    ).astype(np.uint8)
    warm = cv2.morphologyEx(warm, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
    n, _, stats, mid = cv2.connectedComponentsWithStats(warm, connectivity=8)
    found = [
        (int(stats[i, 4]), float(mid[i, 0]), float(mid[i, 1])) for i in range(1, n)
    ]
    return sorted((f for f in found if f[0] >= 8), reverse=True)


def debug_picture(
    placed: Placed, grid: np.ndarray, looks: list[np.ndarray]
) -> np.ndarray:
    """The grid, the drawing, the drawing with the grid's outline and the marks on it, and its other look."""
    w, h = placed.size
    over = over_grass(placed.picture)
    # the grid's dark parts (a door, a hearth) in blue, its lit panes in yellow, and its outline over both
    for part, colour in (
        ((grid[..., 3] > 0) & (grid[..., :3] @ LUMA < 0.11), (90, 120, 255)),
        ((grid[..., :3] @ LUMA > 0.8) & (grid[..., 2] < 0.75), (255, 230, 60)),
        (grid[..., 3] > 0, (0, 255, 255)),
    ):
        big = part.astype(np.uint8).repeat(ZOOM, 0).repeat(ZOOM, 1)
        edges, _ = cv2.findContours(big, cv2.RETR_LIST, cv2.CHAIN_APPROX_NONE)
        cv2.drawContours(over, edges, -1, colour, 1)
    marks = placed.marks()
    mx, my = w * ZOOM // 2, h * ZOOM // 2
    if "roof" in marks:
        cv2.line(
            over,
            (0, marks["roof"] * ZOOM),
            (w * ZOOM, marks["roof"] * ZOOM),
            (255, 0, 0),
            1,
        )
    for name, colour in (("lights", (255, 60, 60)), ("torches", (255, 140, 0))):
        for m in marks.get(name, []):
            at = (mx + m["dx"] * ZOOM, my + m["dy"] * ZOOM)
            cv2.circle(over, at, 10, colour, 2)
            cv2.drawMarker(over, at, colour, cv2.MARKER_CROSS, 10, 1)
    if "hearth" in marks:
        hearth = marks["hearth"]
        fx, fy = mx + hearth["dx"] * ZOOM, my + hearth["dy"] * ZOOM
        l, t, r, b = (n * ZOOM for n in hearth["opening"])
        cv2.rectangle(over, (fx + l, fy + t), (fx + r, fy + b), (255, 0, 255), 1)
        cv2.drawMarker(over, (fx, fy), (255, 0, 255), cv2.MARKER_CROSS, 14, 2)
    # a ruler from the middle, every 16px
    for d in range(-w // 2, w // 2 + 1, 16):
        cv2.line(over, (mx + d * ZOOM, my - 3), (mx + d * ZOOM, my + 3), (255,) * 3, 1)
    for d in range(-h // 2, h // 2 + 1, 16):
        cv2.line(over, (mx - 3, my + d * ZOOM), (mx + 3, my + d * ZOOM), (255,) * 3, 1)
    tiles = [over_grass(grid), over_grass(placed.picture), over]
    # its winter whole, or the cap over it
    for look in looks:
        both = placed.picture.copy()
        both[look[..., 3] > 0] = look[look[..., 3] > 0]
        tiles.append(over_grass(both))
    return np.hstack(tiles)


def ruled(placed: Placed) -> np.ndarray:
    """The drawing on its sheet, twice its size, with a ruler in sheet px."""
    x0, y0, x1, y1 = placed.box
    x0, y0 = max(0, x0 // 20 * 20 - 20), max(0, y0 // 20 * 20 - 20)
    pic = placed.sheet[y0 : y1 + 20, x0 : x1 + 20]
    out = over_grass(pic, 2)
    for x in range(x0, x0 + pic.shape[1], 20):
        at = (x - x0) * 2
        cv2.line(out, (at, 0), (at, 12 if x % 100 else out.shape[0]), (255,) * 3, 1)
        if x % 40 == 0:
            cv2.putText(out, str(x), (at + 2, 24), 0, 0.4, (255, 255, 0), 1)
    for y in range(y0, y0 + pic.shape[0], 20):
        at = (y - y0) * 2
        cv2.line(out, (0, at), (12 if y % 100 else out.shape[1], at), (255,) * 3, 1)
        if y % 40 == 0:
            cv2.putText(out, str(y), (14, at + 4), 0, 0.4, (255, 255, 0), 1)
    return out


def keyed_rim(pic: np.ndarray, background: np.ndarray) -> tuple[int, int]:
    """How many texels are at the picture's edge, and how many of those keep the background's hue."""
    solid = pic[..., 3] > 0
    inner = cv2.erode(np.pad(solid, 1).astype(np.uint8), np.ones((3, 3), np.uint8))
    rim = solid & (inner[1:-1, 1:-1] == 0)
    key = background > (background.max() + background.min()) / 2
    if not key.any() or key.all():
        return int(rim.sum()), 0
    rgb = pic[..., :3]
    spill = rgb[..., key].min(axis=2) - rgb[..., ~key].max(axis=2)
    return int(rim.sum()), int((rim & (spill > 0.1)).sum())


# ---- the pack ----


def cut_sheet(name: str, spec: dict, src: Path, grids: dict) -> dict[str, Placed]:
    """The drawings of a sheet by their keys."""
    keys = spec["keys"]
    options = {k: spec.get(k, 0) for k in ("despill", "key_hue", "refill")}

    def load(**how) -> np.ndarray:
        rgba = pack_sheets().load(src / name, **how)
        for x0, y0, x1, y1 in spec.get("erase", []):
            rgba[y0:y1, x0:x1, 3] = 0
        return rgba

    rgba = load(**options)
    masks = pack_sheets().frames_of(rgba, len(keys), spec["cols"])
    raw = cv2.imread(str(src / name), cv2.IMREAD_COLOR)
    if raw is None:
        sys.exit(f"cannot read {src / name}")
    corner = raw[:16, :16].astype(np.float64).reshape(-1, 3)
    background = np.median(corner, axis=0)[::-1] / 255
    out = {}
    for key, mask in zip(keys, masks):
        if not key:
            continue
        own = {k: DRAWN.get(key, {}).get(k, options[k]) for k in options}
        mine = rgba if own == options else load(**own)
        out[key] = placed = Placed(key, mine, mask, grids[key], spec["scale"])
        x0, y0, x1, y1 = bounds(placed.picture[..., 3] >= 0.5)
        rim, left = keyed_rim(placed.picture, background)
        lamps = "  ".join(
            f"({x - placed.size[0] / 2:+.0f},{y - placed.size[1] / 2:+.0f} {n}px)"
            for n, x, y in lit(placed.picture)[:6]
        )
        print(
            f"{key}: {placed.box[2] - placed.box[0]}x{placed.box[3] - placed.box[1]} sheet px"
            f" at {placed.scale:.3f}, x {x0}..{x1} y {y0}..{y1} of {placed.size[0]}x{placed.size[1]};"
            f" rim {rim} texels, {left} in the background's hue; lit {lamps or 'nowhere'}"
        )
    return out


def shelved(sizes: dict[str, tuple[int, int]], across: int = 1024) -> dict:
    """A place for each picture on the sheet, in rows."""
    places, x, y, tall = {}, 0, 0, 0
    for key, (w, h) in sorted(sizes.items(), key=lambda s: -s[1][1]):
        if x + w > across:
            x, y, tall = 0, y + tall, 0
        places[key] = (x, y, w, h)
        x, tall = x + w, max(tall, h)
    return places


def main() -> None:
    def option(name: str) -> Path | None:
        return (
            Path(sys.argv[sys.argv.index(name) + 1]).resolve()
            if name in sys.argv
            else None
        )

    src, debug = option("--src") or SRC, option("--debug")
    grids = grid_pictures()
    drawn: dict[str, Placed] = {}
    for name, spec in SHEETS.items():
        if (src / name).exists():
            drawn.update(cut_sheet(name, spec, src, grids))
        else:
            print(f"{name}: not in {src}, left out")
    if "--trial" not in sys.argv:
        for whole in SETS:
            lacking = [key for key in whole if key not in drawn]
            if lacking and len(lacking) < len(whole):
                print(f"left out, their set lacks {', '.join(lacking)}")
                drawn = {k: v for k, v in drawn.items() if k not in whole}

    textures: dict[str, np.ndarray] = {}
    for key, placed in drawn.items():
        looks = with_looks(placed)
        textures.update(looks)
        if debug:
            debug.mkdir(parents=True, exist_ok=True)
            others = [pic for k, pic in looks.items() if k != key]
            for tail, picture in (
                ("", debug_picture(placed, grids[key], others)),
                ("-sheet", ruled(placed)),
            ):
                cv2.imwrite(str(debug / f"{key}{tail}.png"), picture[..., ::-1])

    places = shelved({k: (p.shape[1], p.shape[0]) for k, p in textures.items()})
    w = max((x + pw for x, _, pw, _ in places.values()), default=1)
    h = max((y + ph for _, y, _, ph in places.values()), default=1)
    sheet = np.zeros((h, w, 4), np.float32)
    for key, (x, y, pw, ph) in places.items():
        sheet[y : y + ph, x : x + pw] = textures[key]
    out = (np.clip(sheet, 0, 1) * 255 + 0.5).astype(np.uint8)
    OUT.mkdir(parents=True, exist_ok=True)
    png = OUT / "landmarks.png"
    cv2.imwrite(str(png), out[..., [2, 1, 0, 3]], [cv2.IMWRITE_PNG_COMPRESSION, 9])
    meta = {
        key: {"at": list(places[key]), **(drawn[key].marks() if key in drawn else {})}
        for key in textures
    }
    pack_sheets().write_meta(OUT / "landmarks.json", meta)
    print(f"{len(textures)} pictures, {w}x{h}, {png.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
