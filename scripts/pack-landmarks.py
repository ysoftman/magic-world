#!/usr/bin/env python3
"""Packs the drawn buildings into the textures the town puts up in the grids' place.

    python3 scripts/pack-landmarks.py [--src DIR] [--debug DIR] [--trial]

art-src/scenery/<name>.png       the sheets as they were handed over (SHEETS), never edited
src/assets/scenery/landmarks.png  every building of them, and its looks in autumn and winter, in the grids' boxes
src/assets/scenery/landmarks.json where each is on it, and where its roofline, lamps and fire are

What src/sceneryLandmarks.ts puts in the place of the grids of
src/art/landmarks.ts: a building keyed out of its sheet (pack-sheets.py
`load`), resized once (an area filter) and set down in the box the grid had,
on its bottom row and about its middle, so the footprint, the ground's shadow
and the tag stay where they are. Nothing is redrawn but the snow (snowed) and
the grass on a roof (turned).

--src    reads the sheets from DIR instead (a new one tried before it is kept)
--debug  a picture a building in DIR: the grid, the drawing, the drawing under
         the grid's outline with its marks, its other looks; and <key>-sheet.png, it
         on its sheet with a ruler in sheet px, what the marks are read off
--trial  a set (SETS) that is not whole is packed all the same, to look at

A sheet that is not there is left out. With none, an empty landmarks.png and
.json are written and the game keeps the grids.

Needs numpy and opencv-python.
"""

from __future__ import annotations

import sys
import zlib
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
#   outline  how far the edge goes back to the darkest px drawn under it
#          (pack-sheets.py outlined): a line thinner than the other sheets' is
#          washed out by the resize
#   erase  what is not of the drawings (a generator's mark): x0, y0, x1, y1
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
        "scale": 13 / 32,
        "despill": 1,
        "refill": 0.2,
    },
    "town-home.png": {
        "cols": 4,
        # its fourth house is town-buildings.png's, there for the others' measure
        "keys": ["house", "house-1", "house-2", "", "sign", "abyss-gate", "farm-field"],
        "scale": 1 / 2,
        "despill": 1,
        "refill": 0.2,
        "outline": 1,
        # the generator's star; the background in the nook of the gate's foot
        "erase": [(1096, 680, 1160, 744), (502, 644, 506, 648)],
    },
}

# What is particular to a drawing, every point in px of its sheet (the ruler of
# --debug's <key>-sheet.png). Read again when the drawing is.
#   scale  in place of its sheet's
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
#   lanterns the two by HOME's door, which no grid has (TownScene lightBeds)
#   torches the feet of the cave's two torches on its rock (DungeonScene)
# A mark left out stays the grid's.
DRAWN: dict[str, dict] = {
    "hut-elder": {
        "roof": 98,
        "lights": [(261, 322), (183, 184)],
        "roofs": [[(183, 98), (364, 255), (24, 255)]],
        # the round window, and the chimney under its own cap
        "clear": [
            [(170, 160), (197, 160), (209, 184), (197, 208), (170, 208), (157, 184)],
            [(252, 140), (312, 140), (312, 200), (252, 200)],
        ],
        "sills": [(218, 308, 362)],
    },
    "stall-shop": {
        # By its height, not the box's width (0.386): with road above it the
        # tag hangs on its top edge (TownScene tagAt), 15px down the awning at
        # that size and 7 at this.
        "scale": 0.36,
        "roof": 141,
        "lights": [(461, 276)],
        "roofs": [[(424, 142), (732, 142), (741, 232), (414, 232)]],
    },
    "forge": {
        "roof": 171,
        "lights": [(1024, 384)],
        "hearth": ((1024, 410), (962, 298, 1088, 414)),
        "roofs": [[(820, 172), (1110, 172), (1128, 262), (795, 262)]],
        # the chimney under its own cap
        "clear": [[(830, 130), (896, 130), (896, 192), (830, 192)]],
    },
    "gate-arena": {
        "roof": 146,
        "lights": [(1344, 256)],
        # the shield, but for a line along its top
        "clear": [[(1306, 142), (1380, 142), (1380, 222), (1306, 222)]],
        "sills": [(1312, 1376, 152)],
    },
    "tent-gambler": {
        "roof": 570,
        "lights": [(129, 782)],
        "roofs": [[(193, 570), (352, 690), (36, 690)]],
        # the pennant
        "clear": [[(184, 526), (250, 526), (250, 570), (184, 570)]],
    },
    "lodge-hunter": {
        # the tips of its blades, not the turf's line under them
        "roof": 606,
        "lights": [(571, 762)],
        "roofs": [[(404, 606), (748, 606), (748, 690), (404, 690)]],
    },
    "house": {
        "lights": [(84, 215), (228, 215)],
        "roofs": [[(29, 119), (284, 119), (284, 182), (29, 182)]],
        "sills": [(56, 112, 240), (200, 256, 240)],
    },
    "house-1": {
        "lights": [(396, 215), (540, 215)],
        "roofs": [[(341, 119), (596, 119), (596, 182), (341, 182)]],
        "sills": [(368, 424, 240), (512, 568, 240)],
    },
    "house-2": {
        "lights": [(708, 215), (853, 215)],
        "roofs": [[(653, 119), (908, 119), (908, 182), (653, 182)]],
    },
    "house-3": {
        "lights": [(866, 722), (1058, 722), (962, 633)],
        "lanterns": [(903, 791), (1015, 791)],
        "roofs": [[(808, 590), (1116, 590), (1128, 672), (796, 672)]],
        # the dormer and the chimney under their own caps
        "clear": [
            [(962, 584), (1012, 630), (1000, 672), (926, 672), (914, 630)],
            [(1032, 566), (1086, 566), (1086, 604), (1032, 604)],
        ],
    },
    "cave": {"torches": [(1234, 763), (1450, 763)]},
}


class Placed:
    """A drawing in its box: the picture, and sheet px turned into the box's."""

    def __init__(
        self,
        key: str,
        rgba: np.ndarray,
        mask: np.ndarray,
        grid: np.ndarray,
        scale: float,
        outline: float = 0,
    ):
        spec = DRAWN.get(key, {})
        self.key, self.spec, self.sheet = key, spec, rgba
        self.box = bounds(mask & (rgba[..., 3] >= 0.5))
        x0, y0, x1, y1 = self.box
        h, w = grid.shape[:2]
        left, _, right, bottom = bounds(grid[..., 3] > 0)
        self.scale = min(
            spec.get("scale", scale), (right - left) / (x1 - x0), bottom / (y1 - y0)
        )
        cut = rgba[y0:y1, x0:x1].copy()
        cut[..., 3] *= mask[y0:y1, x0:x1]
        tw, th = (max(1, round(n * self.scale)) for n in (x1 - x0, y1 - y0))
        self.left = round((left + right - tw) / 2 + spec.get("dx", 0))
        self.top = bottom - th
        small = shrunk(cut, tw, th)
        if outline := spec.get("outline", outline):
            small = script("pack-sheets").outlined(small, cut, outline)
        self.picture = set_down(small, self.left, bottom, (w, h))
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
        for name in ("lights", "lanterns", "torches"):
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


def snowed(placed: Placed, picture: np.ndarray) -> np.ndarray:
    """
    The `picture` of a drawing under snow. On every column's top, under its
    outline, a cap 5 to 9 texels deep whose edge goes up and down in soft
    lumps, in shade along its foot: the gables, the chimney, the points of the
    palisade. On the faces in `roofs` it lies deeper, down a third to two
    thirds of the face, and a little of it holds on the lit edges of the
    shingles under that, so the roof keeps its colour. A thin line on `sills`.
    What is in `clear` stays as it is.
    """
    pic = picture.copy()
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


# ---- the autumn look ----

# What grows on a building is green in one piece of this many texels: the turf
# is 3149. Glass and moss stay as they are, the shop's largest bottle 74.
GROWN = 300
# Dry grass, OKLab's light, chroma and hue: yellower than the town's olive
# ground, paler than its rust trees, which carry the season. And how much of its
# own hue's strays it keeps: turned about, gold where it is lit and not greener.
STRAW, STRAYS = (0.575, 0.092, 80), -0.8


def turned(pic: np.ndarray) -> np.ndarray:
    """The picture with what grows on it dried to straw, its light and shade kept."""
    nature = script("pack-nature")
    lab = nature.oklab(pic[..., :3])
    green = nature.ramp(-lab[..., 1], 0.008, 0.03) * (pic[..., 3] > 0)
    _, piece, stats, _ = cv2.connectedComponentsWithStats(
        (green > 0.5).astype(np.uint8), connectivity=8
    )
    grown = np.isin(piece, np.where(stats[1:, 4] >= GROWN)[0] + 1)
    if not grown.any():
        return pic
    # and the half-green texels at its edge
    weight = green * cv2.dilate(grown.astype(np.uint8), np.ones((5, 5), np.uint8))
    light, a, b = (nature.mean(lab[..., i], weight) for i in range(3))
    chroma = np.hypot(lab[..., 1], lab[..., 2])
    chroma *= STRAW[1] / nature.mean(chroma, weight)
    stray = np.arctan2(lab[..., 2], lab[..., 1]) - np.arctan2(b, a)
    hue = np.radians(STRAW[2]) + STRAYS * np.arctan2(np.sin(stray), np.cos(stray))
    dry = [lab[..., 0] * STRAW[0] / light, chroma * np.cos(hue), chroma * np.sin(hue)]
    out = pic.copy()
    out[..., :3] = nature.srgb(lab + (np.stack(dry, -1) - lab) * weight[..., None])
    return out


def laid_over(look: np.ndarray, summer: np.ndarray) -> np.ndarray:
    """What of another season's picture is not the summer's: laid over HOME (TownScene houseCover)."""
    out = look.copy()
    out[np.abs(look - summer).max(axis=2) < 1 / 512] = 0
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
        dry = turned(pic)
        # the snow lies on what dried in the autumn
        looks = {key: pic, f"{key}-winter": snowed(placed, dry)}
        return looks if dry is pic else {**looks, f"{key}-autumn": dry}
    if key in HOUSES:
        house, dry = f"house-{HOUSES.index(key)}", turned(pic)
        # an empty one where nothing grows: HOME is one house in four levels
        return {
            key: pic,
            f"{house}-snow": laid_over(snowed(placed, dry), pic),
            f"{house}-autumn": laid_over(dry, pic),
        }
    if key == "abyss-gate":
        return {key: pic, "abyss-gate-glow": glowing(pic)}
    return {key: pic}


# ---- the pictures to check it by ----

ZOOM = 4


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
    over = over_ground(placed.picture, ZOOM)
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
    for name, colour in (
        ("lights", (255, 60, 60)),
        ("lanterns", (255, 60, 200)),
        ("torches", (255, 140, 0)),
    ):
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
    tiles = [over_ground(grid, ZOOM), over_ground(placed.picture, ZOOM), over]
    # its winter whole, or the cap over it
    for look in looks:
        both = placed.picture.copy()
        both[look[..., 3] > 0] = look[look[..., 3] > 0]
        tiles.append(over_ground(both, ZOOM))
    return np.hstack(tiles)


# ---- the pack ----


def cut_sheet(name: str, spec: dict, src: Path, grids: dict) -> dict[str, Placed]:
    """The drawings of a sheet by their keys."""
    keys = spec["keys"]

    rgba = keyed(src / name, spec)
    masks = script("pack-sheets").frames_of(rgba, len(keys), spec["cols"])
    background = background_of(src / name)
    out = {}
    for key, mask in zip(keys, masks):
        if not key:
            continue
        mine = keyed(src / name, spec, DRAWN.get(key))
        out[key] = placed = Placed(
            key, mine, mask, grids[key], spec["scale"], spec.get("outline", 0)
        )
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


def main() -> None:
    src, debug = option("--src") or SRC, option("--debug")
    grids = grids_of(GRIDS)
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
                ("-sheet", ruled(placed.sheet, placed.box)),
            ):
                cv2.imwrite(str(debug / f"{key}{tail}.png"), picture[..., ::-1])

    write_sheet("landmarks", textures, {k: p.marks() for k, p in drawn.items()})


if __name__ == "__main__":
    main()
