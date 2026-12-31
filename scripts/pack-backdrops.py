#!/usr/bin/env python3
"""Packs the supplied backdrop pictures into what the game stands a battle, or its title, before.

    python3 scripts/pack-backdrops.py [NAME ...] [--debug DIR]
    python3 scripts/pack-backdrops.py NAME --from FILE --out DIR [--set KEY=VALUE[,...]] [--debug DIR]

art-src/scenery/<file>            the pictures as they were handed over, never edited
src/assets/scenery/bg-<name>.webp what the game loads (src/sceneryBackdrops.ts)

The first form packs the names in PICTURES, all of them with none given. The
second tries a picture that is not in the table, or other values for one that
is, and writes to DIR alone.

A picture is cut to 16:9 with its ground line on the battle's, y 440 of 720
(the title's and the epilogue's are lower), sized to 1280x720, toned where it
is over what the fighters and the text in front of it can stand (LIMITS), and
measured again as it was written. What it prints with a "!" is over a limit,
with the value that would bring it under.
--debug draws the lines and boxes it was measured in over it.

Needs numpy and opencv-python.
"""

from __future__ import annotations

import argparse
import dataclasses
import sys
from collections.abc import Sequence
from dataclasses import dataclass
from pathlib import Path

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "art-src" / "scenery"
OUT = ROOT / "src" / "assets" / "scenery"
W, H = 1280, 720

# A box and how much darker it is made: x0, y0, x1, y1 on the screen, the
# share of its light it keeps, let in over FEATHER px outside it.
Dim = tuple[int, int, int, int, float]
FEATHER = 48
# Where Gemini puts its mark on a 1248x832, a star of white laid on at STAR of
# its strength: no cut takes it in, unless the picture has it lifted off.
MARK = (1103, 686, 1152, 737)
STAR = 0.3


@dataclass(frozen=True)
class Picture:
    """One picture: where it is cut, in its own px, and how it is toned (1, 1, 1, 0: as it is)."""

    file: str
    # the row the far ground meets what stands on it, set on the screen's ground line
    horizon: int
    # the width kept and its left edge: a narrower cut is drawn larger. None: all of it, in the middle
    width: int | None = None
    left: int | None = None
    # every colour's distance from grey, and every tone's from the band's mean
    chroma: float = 1
    contrast: float = 1
    # the ground under the battle's menu: its light, and how much of what is
    # brighter than it (a snow bank) is mixed into its own colour (0..1)
    floor: float = 1
    calm: float = 0
    # snow in shade in place of the ground the picture has there (a dark sheet
    # under a straight white edge is a lake): its colour, the ground's own light
    # kept, and the lit snow's edge broken into banks that go down into it
    shade: str | None = None
    dims: tuple[Dim, ...] = ()
    # how much brighter all of it is made
    light: float = 1
    # the screen's row the horizon is set on. None: a battle's
    ground: int | None = None
    # the mark taken off what it was laid on, where the cut has to take it in
    lifted: bool = False
    # what came out wrong and what is laid over it, in its own px and in turn:
    # x0, y0, x1, y1 and the left and top of the piece copied there
    mends: tuple[tuple[int, int, int, int, int, int], ...] = ()


PICTURES: dict[str, Picture] = {
    # a little less of the dusk behind the subtitle's second line
    "title": Picture(
        "bg-title.png", horizon=742, ground=600, dims=((400, 350, 880, 432, 0.92),)
    ),
    # a season's look is the same view, so it is cut as the first one is
    "forest": Picture("bg-forest.png", horizon=428, width=1168),
    "forest-autumn": Picture("bg-forest-autumn.png", horizon=428, width=1168),
    "forest-winter": Picture(
        "bg-forest-winter.png", horizon=428, width=1168, calm=0.45
    ),
    "town": Picture("bg-town.png", horizon=430, width=1168),
    "town-autumn": Picture(
        "bg-town-autumn.png", horizon=430, width=1168, contrast=0.97
    ),
    "town-winter": Picture(
        "bg-town-winter.png", horizon=430, width=1168, calm=0.65, shade="#202a38"
    ),
    "dungeon": Picture("bg-dungeon.png", horizon=430, width=1168),
    "volcano": Picture("bg-volcano.png", horizon=430, width=1168),
    # its banks come down into the lists' first line at both ends
    "snow": Picture("bg-snow.png", horizon=438, width=1120, calm=0.7, shade="#2f3b4c"),
    "abyss": Picture("bg-abyss.png", horizon=430, width=1168),
    # The story's end (src/ui/endingPicture.ts): its land low, so that most of
    # what the words stand on, and all the fireworks have, is sky. The far left
    # cottage's chimney came as a heap of rubble: the wood behind it, then the
    # chimney of the cottage by it. Its smoke makes way for the scene's own,
    # which moves: the wood, the meadow and the sky from beside it. And it came
    # darker than the text needs, where the scene can only dim it.
    "epilogue": Picture(
        "bg-epilogue.png",
        horizon=551,
        ground=530,
        light=1.4,
        # the mist among the firs, behind TOWN and its arrow
        dims=((206, 494, 330, 526, 0.62),),
        lifted=True,
        mends=(
            (64, 582, 108, 601, 18, 560),
            (80, 582, 96, 588, 156, 584),
            (80, 588, 94, 601, 156, 590),
            (159, 527, 176, 583, 77, 527),
            (1052, 524, 1071, 584, 1080, 524),
            (1160, 527, 1180, 583, 1182, 527),
            (1083, 207, 1121, 322, 1124, 207),
        ),
    ),
}

# The screen's lines (src/backdrops.ts): where a battle's ground starts; the
# ground the fighters' feet are on; the menu's rows.
GROUND = 440
FEET = 456
MENU = (474, 586)
# Where the ground's own toning comes in: from under the companion's feet, the
# lowest there are, to whole on the first line of text; and how much brighter
# than the ground its grass and cracks may stay.
TONED = (464, 480)
MARKS = 14
# Snow in shade (Picture.shade) is drifts one before the other, the rim of each
# in what light it still has: its middle and foot in px, half its width and its
# height. BANKS stand before the lit snow and are where it ends, their hollows
# at EDGE. Their rims keep these shares of its light, so many px deep, over by
# the lists' first line; the DRIFTS' so much luma over the ground, under MARKS.
Drift = tuple[int, int, int, int]
EDGE = 476
BANKS: tuple[Drift, ...] = (
    (30, 482, 170, 25),
    (262, 480, 84, 13),
    (440, 484, 150, 27),
    (622, 479, 60, 9),
    (770, 483, 124, 21),
    (948, 480, 76, 12),
    (1096, 484, 150, 28),
    (1262, 481, 96, 17),
)
RIMS = ((4, 0.6), (5, 0.34), (6, 0.15))
DRIFTS: tuple[Drift, ...] = (
    (612, 500, 90, 8),
    (150, 508, 140, 13),
    (905, 512, 160, 14),
    (380, 545, 170, 18),
    (1190, 552, 150, 19),
    (745, 566, 120, 13),
    (60, 598, 150, 20),
    (1010, 622, 190, 23),
    (500, 640, 200, 24),
    (215, 688, 180, 22),
    (1230, 696, 170, 24),
    (800, 706, 170, 20),
)
CRESTS = ((2, 7), (4, 4), (6, 2))
# The snow between light and shade is bluer than a mix of the two.
HALF_LIT = "#66829f"
# The ground's dark starts no higher than this, under the bushes' feet.
BARE = 451
# The texels the drifts are drawn in, the pictures' own size.
CELL = 2

# What a battle's chroma and contrast are read in: the strip behind the
# fighters, without the boxes they stand in.
BAND = (204, 436)
HERO = (256, 336, 384, 464)
FOE = (864, 256, 1056, 466)
# The notes drawn straight onto the sky between the stat windows, and the
# windows (filled 0.96, so 4% of what is behind shows).
NOTE = (518, 36, 762, 116)
WINDOWS = ((32, 24, 496, 200), (784, 24, 1248, 200), (510, 122, 770, 202))

# The most a battle's picture may have. chroma and std: the mean chroma and
# the luma's deviation in the band, under the hero's and the plainest foe's
# own (AGENTS.md). The rest are what the drawn backdrops keep to. floor and
# floor_std: the 95th percentile of the menu rows' luma (the autumn town's 83
# is the drawn ones' brightest) and their deviation (the snow's 11, its banks
# at the edges). glare: how far the brightest half percent of a box that text
# or a fighter is in stands over its median (85 behind the town's foe, a cloud).
LIMITS = {"chroma": 0.37, "std": 42.0, "floor": 85.0, "floor_std": 12.0, "glare": 90.0}

# The text with no window behind it on the pictures that are no battle's: its
# box, its colour, and the contrast it needs on the lightest twentieth of the
# box (WCAG's 4.5, the title's menu by its outline, so 3 of the picture).
TEXT = {
    "title": {
        "logo": ((112, 168, 1168, 264), "#ffd166", 4.5),
        "subtitle": ((400, 350, 880, 432), "#c4b5fd", 4.5),
        "prompt": ((460, 574, 816, 608), "#ffffff", 4.5),
        "menu": ((210, 645, 1070, 675), "#8ecbff", 3),
        "stamp": ((1000, 0, 1280, 44), "#808096", 4.5),
    },
    # as src/scenes/EndingScene.ts sets it, before the scene's own light
    "epilogue": {
        "headline": ((136, 66, 1144, 114), "#fb923c", 4.5),
        "sub": ((160, 134, 1120, 166), "#c4b5fd", 4.5),
        "summary": ((340, 182, 940, 478), "#f5f5f5", 4.5),
        "journey": ((210, 502, 1070, 522), "#86e89a", 4.5),
        "its arrow": ((306, 502, 326, 522), "#8ecbff", 4.5),
        "the end": ((256, 554, 1024, 626), "#ffd166", 4.5),
        "prompt": ((432, 652, 848, 684), "#ffffff", 4.5),
        "note": ((248, 694, 1032, 710), "#ffd166", 4.5),
        "version": ((1040, 12, 1264, 28), "#c8c8dc", 4.5),
    },
}

# The file's size aimed at, and the least quality it is bought with
TARGET_KB = 300
QUALITIES = (94, 92, 90, 88, 86, 84, 82)


def luma(rgb: np.ndarray) -> np.ndarray:
    return rgb @ np.array([0.299, 0.587, 0.114], np.float32)


def box(a: np.ndarray, b: tuple[int, int, int, int]) -> np.ndarray:
    return a[b[1] : b[3], b[0] : b[2]]


def band_of(a: np.ndarray) -> np.ndarray:
    keep = np.zeros(a.shape[:2], bool)
    keep[BAND[0] : BAND[1]] = True
    for x0, y0, x1, y1 in (HERO, FOE):
        keep[y0:y1, x0:x1] = False
    return a[keep]


def near(shape: tuple[int, int], at: Sequence[int], feather: int) -> np.ndarray:
    """1 in the box `at`, falling smoothly to 0 `feather` px outside it."""
    x0, y0, x1, y1 = at
    ys, xs = np.mgrid[0 : shape[0], 0 : shape[1]].astype(np.float32)
    away = np.hypot(
        np.maximum(np.maximum(x0 - xs, xs - x1), 0),
        np.maximum(np.maximum(y0 - ys, ys - y1), 0),
    )
    t = np.clip(1 - away / feather, 0, 1)
    return (t * t * (3 - 2 * t))[..., None]


def unmarked(raw: np.ndarray) -> np.ndarray:
    """`raw` with Gemini's star taken off: its white subtracted, its soft rim filled from both sides."""
    out = raw.copy()
    there = box(out, MARK)
    # nothing under so much white is darker than it
    lit = (there.min(2) >= 255 * STAR - 4).astype(np.uint8)
    _, labels, stats, _ = cv2.connectedComponentsWithStats(lit, connectivity=4)
    star = (labels == 1 + stats[1:, cv2.CC_STAT_AREA].argmax()).astype(np.uint8)
    star = cv2.morphologyEx(star, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
    under = np.clip((there - 255 * STAR) / (1 - STAR), 0, 255)
    clean = np.round(np.where(star[..., None] > 0, under, there)).astype(np.uint8)
    rim = cv2.morphologyEx(star, cv2.MORPH_GRADIENT, np.ones((3, 3), np.uint8))
    there[:] = cv2.inpaint(clean, rim, 2, cv2.INPAINT_TELEA)
    return out


def mended(raw: np.ndarray, p: Picture) -> np.ndarray:
    out = unmarked(raw) if p.lifted else raw.copy()
    for x0, y0, x1, y1, fx, fy in p.mends:
        out[y0:y1, x0:x1] = raw[fy : fy + y1 - y0, fx : fx + x1 - x0]
    return out


def cut(name: str, raw: np.ndarray, p: Picture) -> np.ndarray:
    """The 16:9 of `raw` whose row `horizon` comes out on the row `ground`, at 1280x720."""
    h, w = raw.shape[:2]
    ground = p.ground or GROUND
    width = p.width or w
    height = round(width * H / W)
    left = (w - width) // 2 if p.left is None else p.left
    top = round(p.horizon - height * ground / H)
    mark = (w, h) == (1248, 832) and not p.lifted
    marked = mark and top + height > MARK[1] and left + width > MARK[0]
    if top < 0 or top + height > h or left < 0 or left + width > w or marked:
        foot = MARK[1] if mark else h
        most = (
            int(min(p.horizon / ground, (foot - p.horizon) / (H - ground), w / W) * W)
            // 16
            * 16
        )
        what = "takes in the mark" if marked else f"is not all inside {w}x{h}"
        sys.exit(
            f"{name}: {width}x{height} at ({left}, {top}) {what}; width {most} is the most with the horizon at {p.horizon}"
        )
    print(f"  cut {width}x{height} at ({left}, {top}) of {w}x{h}, x{W / width:.3f}")
    how = cv2.INTER_AREA if width > W else cv2.INTER_CUBIC
    return np.clip(
        cv2.resize(
            raw[top : top + height, left : left + width], (W, H), interpolation=how
        ),
        0,
        255,
    )


def rgb(colour: str) -> np.ndarray:
    return np.array([int(colour[i : i + 2], 16) for i in (1, 3, 5)], np.float32)


def crest(drift: Drift) -> np.ndarray:
    """The row a drift's rim is on in each column of CELLs, H beside it."""
    middle, foot, half, high = drift
    xs = np.arange(W // CELL) * CELL
    # steeper on the side away from the wind
    at = (xs - middle) / np.where(xs < middle, half, half * 0.6)
    waver = np.sin(xs / 17 + middle) * 0.8 + np.sin(xs / 7.3 + foot) * 0.6
    return np.where(np.abs(at) < 1, foot - high * (1 - at * at) + waver, H)


def shaded(a: np.ndarray, colour: str) -> np.ndarray:
    """The ground as snow in shade: the light it had in `colour`'s hue, and
    drifts for the straight edge the lit snow had and across the ground."""
    light = luma(a)
    own = float(np.median(light[MENU[0] : MENU[1]]))
    lit = np.median(a[GROUND + 4 : BARE].reshape(-1, 3), axis=0)
    dark, half = rgb(colour), rgb(HALF_LIT)
    dark *= own / float(luma(dark))
    at = np.array([own, float(luma(half)), float(luma(lit))])

    def snow(level: np.ndarray) -> np.ndarray:
        """Snow of this luma: lit, half lit, or in shade, black below that."""
        stops = np.stack([dark, half, lit])
        up = np.stack([np.interp(level, at, stops[:, c]) for c in range(3)], -1)
        return up * np.minimum(level / own, 1)[..., None]

    ys = (np.arange(H // CELL) * CELL)[:, None]
    level = np.full((H // CELL, W // CELL), at[2])
    xs = np.arange(W // CELL) * CELL
    under = ys - np.minimum(np.minimum.reduce([crest(d) for d in BANKS]), EDGE)
    level[under >= 0] = own
    top = np.zeros(len(xs))
    for i, (deep, share) in enumerate(RIMS):
        # thick here and thin there, or they are the stripes of a kerb
        foot = top + deep * (1 + 0.6 * np.sin(xs / (31 + 9 * i) + 2 * i))
        level[(under >= top) & (under < foot)] = own + (at[2] - own) * share
        top = foot
    for d in DRIFTS:
        below, top = ys - crest(d), 0
        on = (below >= 0) & (level < own + MARKS)
        level[on] = own
        for deep, more in CRESTS:
            level[on & (below >= top) & (below < top + deep)] = own + more
            top += deep
    level = level.repeat(CELL, 0).repeat(CELL, 1)

    rows = np.arange(H)[:, None]
    ground = (rows >= BARE) & (light < (own + at[2]) / 2)
    shade = level < at[2]
    # its grass and flecks stay on it, not its own banks and edge
    broad = cv2.medianBlur(np.clip(light, 0, 255).astype(np.uint8), 31)
    marks = np.clip(np.where(broad < own + MARKS, light - broad, 0), -8, 10)
    level = level + np.where(shade, marks, 0)
    return np.where((ground | shade)[..., None], snow(level), a)


def toned(name: str, a: np.ndarray, p: Picture) -> np.ndarray:
    grey = luma(a)[..., None]
    a = grey + (a - grey) * p.chroma
    if p.contrast != 1:
        mean = float(luma(band_of(a)).mean())
        a = a + (luma(a)[..., None] - mean) * (p.contrast - 1)
    a = np.clip(a * p.light, 0, 255)
    if p.shade:
        a = shaded(a, p.shade)
    if name not in TEXT and (p.floor != 1 or p.calm):
        by = np.interp(np.arange(H), TONED, (0, 1)).astype(np.float32)[:, None, None]
        own = np.median(a[MENU[0] : MENU[1]].reshape(-1, 3), axis=0)
        over = luma(a)[..., None] - luma(own)
        more = np.maximum(over - MARKS, 0) * p.calm * by
        a = own + (a - own) * (1 - more / np.maximum(over, 1))
        a *= 1 + (p.floor - 1) * by
    for *at, keep in p.dims:
        a = a * (1 + (keep - 1) * near((H, W), at, FEATHER))
    return np.clip(a, 0, 255)


def written(a: np.ndarray, path: Path) -> np.ndarray:
    """`a` as WebP at the best quality under TARGET_KB, or QUALITIES' last over it; what it decodes to."""
    bgr = np.round(a[..., ::-1]).astype(np.uint8)
    for quality in QUALITIES:
        ok, data = cv2.imencode(".webp", bgr, [cv2.IMWRITE_WEBP_QUALITY, quality])
        if not ok:
            sys.exit(f"{path.name}: this OpenCV writes no WebP")
        if len(data) <= TARGET_KB * 1024:
            break
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(data.tobytes())
    back = cv2.imdecode(data, cv2.IMREAD_COLOR)
    print(
        f"  {path} {len(data) / 1024:.0f}KB, quality {quality}, PSNR {cv2.PSNR(bgr, back):.1f}"
    )
    return back[..., ::-1].astype(np.float32)


def measured(a: np.ndarray, p: Picture) -> bool:
    """Prints a battle picture against LIMITS; whether it is within them."""
    band, light = band_of(a), luma(a)
    floor = light[MENU[0] : MENU[1]]
    got = {
        "chroma": float(((band.max(1) - band.min(1)) / 255).mean()),
        "std": float(luma(band).std()),
        "floor": float(np.percentile(floor, 95)),
        "floor_std": float(floor.std()),
    }
    # the value that would bring each under, from the one it has now
    share = {k: 0.98 * LIMITS[k] / max(v, 1e-6) for k, v in got.items()}
    fix = {
        "chroma": f"chroma {p.chroma * share['chroma']:.2f}",
        "std": f"contrast {p.contrast * share['std']:.2f}",
        "floor": f"floor {p.floor * share['floor']:.2f}",
        "floor_std": f"calm {1 - (1 - p.calm) * share['floor_std']:.2f}",
    }
    fine = True
    for key, value in got.items():
        over = value >= LIMITS[key]
        fine = fine and not over
        print(
            f"  {'!' if over else ' '} {key:10s}{value:8.3f} under {LIMITS[key]:g}{'   try ' + fix[key] if over else ''}"
        )
    for what, at in (("note", NOTE), ("hero", HERO), ("foe", FOE)):
        there = box(light, at)
        glare = float(np.percentile(there, 99.5) - np.median(there))
        over = glare >= LIMITS["glare"]
        fine = fine and not over
        print(
            f"  {'!' if over else ' '} {what:10s}{glare:8.1f} brightest over its median {np.median(there):.0f}, under {LIMITS['glare']:g}{'   try a dim there' if over else ''}"
        )
    return fine


def linear(rgb: np.ndarray) -> np.ndarray:
    c = rgb / 255
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4) @ np.array(
        [0.2126, 0.7152, 0.0722]
    )


def read_through(name: str, a: np.ndarray) -> bool:
    """Prints the bare text on `name` against the picture under it; whether all of it reads."""
    fine = True
    for what, (at, colour, need) in TEXT[name].items():
        ink = float(
            linear(
                np.array([int(colour[i : i + 2], 16) for i in (1, 3, 5)], np.float32)
            )
        )
        under = float(np.percentile(linear(box(a, at)), 95))
        ratio = (max(ink, under) + 0.05) / (min(ink, under) + 0.05)
        low = ratio < need or under > ink
        fine = fine and not low
        print(
            f"  {'!' if low else ' '} {what:10s}{ratio:8.2f}:1, {need:g} needed{'   try a dim there' if low else ''}"
        )
    return fine


def drawn_over(name: str, a: np.ndarray, ground: int, path: Path) -> None:
    out = np.round(a[..., ::-1]).astype(np.uint8).copy()
    if name in TEXT:
        boxes, rows = [at for at, _, _ in TEXT[name].values()], []
    else:
        boxes, rows = [HERO, FOE, NOTE, *WINDOWS], [FEET, *MENU]
    for x0, y0, x1, y1 in boxes:
        cv2.rectangle(out, (x0, y0), (x1, y1), (255, 255, 255), 1)
    for y in (ground, *rows):
        cv2.line(out, (0, y), (W, y), (0, 255, 255), 1)
    path.parent.mkdir(parents=True, exist_ok=True)
    cv2.imwrite(str(path), out)


def pack(name: str, p: Picture, source: Path, out: Path, debug: Path | None) -> bool:
    print(name)
    raw = cv2.imread(str(source), cv2.IMREAD_COLOR)
    if raw is None:
        sys.exit(f"{name}: no picture at {source}")
    whole = mended(raw[..., ::-1].astype(np.float32), p)
    a = toned(name, cut(name, whole, p), p)
    back = written(a, out / f"bg-{name}.webp")
    if debug:
        drawn_over(name, back, p.ground or GROUND, debug / f"bg-{name}-over.png")
    return read_through(name, back) if name in TEXT else measured(back, p)


def main() -> None:
    args = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter
    )
    args.add_argument("names", nargs="*")
    args.add_argument("--from", dest="source", type=Path)
    args.add_argument("--out", type=Path, default=OUT)
    args.add_argument("--set", dest="values", default="")
    args.add_argument("--debug", type=Path)
    a = args.parse_args()
    if a.source or a.values:
        if len(a.names) != 1 or a.out == OUT:
            sys.exit("--from and --set try one NAME, into an --out of their own")
        name = a.names[0]
        p = PICTURES.get(name)
        given = dict(pair.split("=", 1) for pair in a.values.split(",") if pair)
        kinds = {
            f.name: int
            if f.name in ("horizon", "width", "left", "ground")
            else str
            if f.name == "shade"
            else float
            for f in dataclasses.fields(Picture)
        }
        values = {k: kinds[k](v) for k, v in given.items()}
        if not p:
            if not a.source or "horizon" not in values:
                sys.exit(
                    f"{name} is not in PICTURES: give it --from and --set horizon=ROW"
                )
            p = Picture(file=a.source.name, horizon=values["horizon"])
        p = dataclasses.replace(p, **values)
        fine = pack(name, p, a.source or SRC / p.file, a.out, a.debug)
    else:
        names = a.names or list(PICTURES)
        unknown = [n for n in names if n not in PICTURES]
        if unknown:
            sys.exit(f"not in PICTURES: {', '.join(unknown)}")
        # every one packed, whatever the ones before it came to
        results = [
            pack(n, PICTURES[n], SRC / PICTURES[n].file, a.out, a.debug) for n in names
        ]
        fine = all(results)
    if not fine:
        sys.exit(1)


if __name__ == "__main__":
    main()
