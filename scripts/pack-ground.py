#!/usr/bin/env python3
"""Packs the drawn lava and water into the picture the maps lay in their pools.

    python3 scripts/pack-ground.py [--src DIR] [--out DIR] [--debug DIR]

art-src/scenery/ground-lava.png   the sheets as they were handed over, never
art-src/scenery/ground-water.png  edited. Both hold lava on the left and water
                                  on the right; each gives the better of its two
src/assets/scenery/ground.png     what src/sceneryGround.ts lays from them
src/assets/scenery/ground.json    where each part of it is

Three parts. "lava", a piece of the drawing that goes on at its own far edge
both ways, so it covers a pool of any size. "water", the same, kept as how
light it is and no colour: every region wears it in its own five. "bank", the
ground's edge round a pool of either, drawn here and not by hand: a tile for
each way four cells can meet (autotile.ts cornerMask, 1 to 14) in LOOKS looks,
each texel the number of what is there (ROLES), which the game colours, in the
ground's own texels where it is the ground.

--src    reads the sheets from DIR instead (ones on trial)
--out    writes both files to DIR instead
--debug  in DIR: the pieces four times over, for the eye to find a seam, and
         the banks

Each piece is measured as it is packed, and one past a limit is marked OVER:
how far its lightness is spread, and how much of it is near the ground's own
colour (the forest's water is, as its grid was: the bank and its bright line
part them).

Needs numpy and opencv-python.
"""

from __future__ import annotations

import sys
from pathlib import Path

import cv2
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
import scenery_cut
from scenery_cut import LUMA, SRC, option

TILE = 64

# ---- the drawing ----

# Each piece's sheet, the half of it asked for, from and to in its px across,
# and the size of the piece taken of it. The generator signs a sheet's lower
# right corner (688 to 736 down), so the water ends above it.
LAYOUT = (1248, 832)
PANELS = {
    "lava": ("ground-lava", (0, 608), (256, 352)),
    "water": ("ground-water", (640, 1248), (256, 300)),
}
# the sheet's px a texel, and what is left off each side of a half
SCALE = 2
MARGIN = 12
# how far a piece's two ends lie over one another where the cut is looked for
OVERLAP = (48, 36)
# broad light and dark come round again with every repeat: this much of what is
# wider than BROAD texels is taken out
BROAD = 40
EVENED = 0.8

# the shares of the water that are no lighter than its five colours, dark to
# light (sceneryGround.ts): the two lightest are its ripples', a twentieth of it,
# and its broad lighter water keeps to the third
STEPS = [4, 50, 94, 97, 99.3]

SPREAD_MOST = 25
NEAR_MOST = 5
NEAR = 40
# the ground beside each liquid, and the water's own colours there, to measure by
BESIDE = {
    "lava": [("volcano", 0x3B3537, None)],
    "water": [
        ("town", 0x1F5C42, [0x0F327F, 0x133B95, 0x1C46A0, 0x4070B9, 0x8DC4E6]),
        ("forest", 0x2F4B30, [0x122F31, 0x163A3C, 0x1C4646, 0x2F5F5A, 0x8DB8A0]),
        ("snow", 0xAEBFCE, [0x235A82, 0x2A6690, 0x35739D, 0x5D9AC0, 0xC4E6F5]),
        ("cave", 0x3C362C, [0x0C1A2C, 0x102136, 0x162A42, 0x24405F, 0x6A8FB0]),
    ],
}


def rgb(value: int) -> np.ndarray:
    return np.array([value >> 16, value >> 8 & 255, value & 255], np.float32)


def evened(piece: np.ndarray) -> np.ndarray:
    """A piece without its broad light and dark, its small shapes as they were."""
    lab = cv2.cvtColor(piece.astype(np.float32) / 255, cv2.COLOR_RGB2LAB)
    light, pad = lab[..., 0], 3 * BROAD
    blurred = cv2.GaussianBlur(np.pad(light, pad, mode="reflect"), (0, 0), BROAD)
    broad = blurred[pad:-pad, pad:-pad]
    lab[..., 0] = light - (broad - broad.mean()) * EVENED
    back = cv2.cvtColor(lab, cv2.COLOR_LAB2RGB)
    return (np.clip(back, 0, 1) * 255 + 0.5).astype(np.uint8)


def joined(piece: np.ndarray, over: int) -> np.ndarray:
    """A piece `over` narrower whose right edge goes on at its left: the two ends
    lie over one another and part along the line where they differ least."""
    wide = piece.shape[1] - over
    head = piece[:, :over].astype(np.float32)
    tail = piece[:, wide:].astype(np.float32)
    cost = ((head - tail) ** 2).sum(-1)
    for y in range(1, len(cost)):
        before = np.pad(cost[y - 1], 1, constant_values=np.inf)
        cost[y] += np.minimum(np.minimum(before[:-2], before[1:-1]), before[2:])
    out = piece[:, :wide].copy()
    x = int(cost[-1].argmin())
    for y in range(len(cost) - 1, -1, -1):
        # left of the line the far end goes on, right of it the near one starts
        out[y, :x] = piece[y, wide : wide + x]
        if y:
            lo = max(0, x - 1)
            x = lo + int(cost[y - 1][lo : x + 2].argmin())
    return out


def piece_of(name: str) -> np.ndarray:
    file, (x0, x1), (wide, tall) = PANELS[name]
    path = (option("--src") or SRC) / f"{file}.png"
    sheet = cv2.imread(str(path))
    if sheet is None:
        sys.exit(f"no {path}")
    sheet = sheet[..., ::-1]
    if sheet.shape[1::-1] != LAYOUT:
        sheet = cv2.resize(sheet, LAYOUT, interpolation=cv2.INTER_AREA)
    half = sheet[MARGIN : LAYOUT[1] - MARGIN, x0 + MARGIN : x1 - MARGIN]
    size = (half.shape[1] // SCALE, half.shape[0] // SCALE)
    half = cv2.resize(half, size, interpolation=cv2.INTER_AREA)
    over_x = min(OVERLAP[0], half.shape[1] - wide)
    over_y = min(OVERLAP[1], half.shape[0] - tall)
    # cut first: what is not taken must not colour what is
    cut = evened(half[: tall + over_y, : wide + over_x])
    return joined(joined(cut, over_x).transpose(1, 0, 2), over_y).transpose(1, 0, 2)


def levels(water: np.ndarray) -> np.ndarray:
    """How light each texel of the water is, 0..255 over its five colours."""
    luma = water @ LUMA
    at = np.maximum.accumulate(np.percentile(luma, STEPS) + np.arange(5) * 1e-3)
    return np.interp(luma, at, np.linspace(0, 255, 5)).round().astype(np.uint8)


def worn(level: np.ndarray, ramp: list[int]) -> np.ndarray:
    """The water in a region's five colours, as sceneryGround.ts wears it."""
    steps, colours = np.linspace(0, 255, 5), np.array([rgb(v) for v in ramp])
    return np.stack([np.interp(level, steps, colours[:, c]) for c in range(3)], -1)


def measured(name: str, piece: np.ndarray, ground: int) -> str:
    spread = float((piece @ LUMA).std())
    apart = np.sqrt(((piece.astype(np.float32) - rgb(ground)) ** 2).sum(-1))
    near = float((apart < NEAR).mean() * 100)
    edge = [
        np.abs(np.diff(np.concatenate([p[-1:], p[:1]]).astype(np.float32), axis=0))
        for p in (piece, piece.transpose(1, 0, 2))
    ]
    inside = [
        np.abs(np.diff(p.astype(np.float32), axis=0))
        for p in (piece, piece.transpose(1, 0, 2))
    ]
    seams = [e.mean() / max(i.mean(), 1e-6) for e, i in zip(edge, inside, strict=True)]
    over = "  OVER" if spread > SPREAD_MOST or near > NEAR_MOST else ""
    return (
        f"{name:8} lightness {float((piece @ LUMA).mean()):4.0f} spread {spread:4.1f}"
        f"  near its ground {near:3.0f}%  seams {seams[0]:.2f} {seams[1]:.2f}{over}"
    )


# ---- the banks ----

MASKS = range(1, 15)
LOOKS = 4
# What a bank's texel is, by its number in the picture (x ROLE_STEP, to be seen
# there by eye). "open" is the pool's, "face" the four steps of the drop under
# a north bank, top to foot.
ROLES = [
    "open",
    "land",
    "lit",
    "shaded",
    "brow",
    "face1",
    "face2",
    "face3",
    "face4",
    "side",
    "line",
    "cast",
]
ROLE_STEP = 20

# px the ground reaches into a pool's cells, and how far its edge strays from that
INSET = 6
STRAY = 2.6
LIP = 2
FACE = 9
SIDE = 2
FOOT = 1
LINE = 1.6
# the share of the edge its bright line leaves out
GAPS = 0.55
CAST = 5
# where three of a corner's cells are the pool, how far onto the fourth its
# bank is drawn: the ground's corner is cut round there (sceneryGround.ts lays
# the liquid under so much of it)
TUCK = 24
PAD = 32


def noise(rng: np.random.Generator, step: int) -> np.ndarray:
    """Soft noise over a tile, -0.5..0.5, that goes on at its far edges."""
    cells = TILE // step
    grid = np.pad(rng.random((cells, cells)), 2, mode="wrap").astype(np.float32)
    big = cv2.resize(grid, None, fx=step, fy=step, interpolation=cv2.INTER_CUBIC)
    return big[2 * step : 2 * step + TILE, 2 * step : 2 * step + TILE] - 0.5


def wrapped(tile: np.ndarray) -> np.ndarray:
    return np.pad(tile, PAD, mode="wrap")


def pool(mask: int, look: int) -> tuple[np.ndarray, np.ndarray]:
    """Where the pool lies open in the tile for `mask`, and where its banks may
    be, its cells and a TUCK, PAD px past the tile's sides. Its corners are as round as the grids' shores
    (gen-terrain.ts), and it is the same in every look along the tile's sides,
    where any look may meet any other."""
    cells = np.zeros((TILE, TILE), np.uint8)
    half = TILE // 2
    bits = [mask >> i & 1 for i in range(4)]
    for bit, (y, x) in zip(
        bits, [(0, 0), (0, half), (half, 0), (half, half)], strict=True
    ):
        cells[y : y + half, x : x + half] = bit
    cells = np.pad(cells, PAD, mode="edge")
    inside = cv2.distanceTransform(cells, cv2.DIST_L2, 5)

    along = np.clip((np.arange(-PAD, TILE + PAD) + 0.5) / TILE, 0, 1)
    along = along * along * (3 - 2 * along)
    u, v = along[None], along[:, None]
    parts = [
        bits[0] * (1 - u) * (1 - v),
        bits[1] * u * (1 - v),
        bits[2] * (1 - u) * v,
        bits[3] * u * v,
    ]
    # two pools corner to corner stay two
    field = np.maximum.reduce(parts) if mask in (6, 9) else sum(parts)
    # the blend as px in from the cells' edge
    at = np.linspace(0, 1, 601)
    depth = (0.5 - np.interp(1 - field, at * at * (3 - 2 * at), at)) * TILE
    # past the tile it stands still, and the cells' own edges go on
    here = np.pad(np.ones((TILE, TILE), bool), PAD)
    depth = np.where(here, depth, np.where(cells > 0, np.minimum(inside, half), 0))

    shared, own = np.random.default_rng(5), np.random.default_rng(100 + look)
    edge = noise(shared, 16) + noise(shared, 8) * 0.6
    middle = noise(own, 16) * 2.2 + noise(own, 8) * 1.1 + noise(own, 4) * 0.35
    fade = np.minimum(1, 2.2 * np.sin(np.pi * (np.arange(TILE) + 0.5) / TILE))
    fade = fade[:, None] * fade[None]
    stray = STRAY * wrapped(edge * (1 - fade) + middle * fade)
    least = max(3, INSET - 3) + stray * 0.5
    open_, banks_ = depth > INSET + stray, cells > 0
    if sum(bits) < 3:
        return open_ & (inside > least), banks_
    y, x = ((0, 0), (0, 1), (1, 0), (1, 1))[bits.index(0)]
    top, left = (PAD + half - TUCK * (1 - at) for at in (y, x))
    banks_[top : top + TUCK, left : left + TUCK] = True
    if (open_ & ~banks_ & here).any():
        sys.exit(f"the round corner of bank {mask} goes past its {TUCK} px")
    return open_ & banks_, banks_


def run(on: np.ndarray, axis: int, back: bool) -> np.ndarray:
    """How many px it is from each set px to the first that is not, up or left (or `back`, down or right)."""
    turned = np.moveaxis(np.flip(on, axis) if back else on, axis, 0)
    out = np.zeros(turned.shape, int)
    out[0] = np.where(turned[0], 99, 0)
    for i in range(1, len(turned)):
        out[i] = np.where(turned[i], out[i - 1] + 1, 0)
    out = np.moveaxis(np.minimum(out, 99), 0, axis)
    return np.flip(out, axis) if back else out


def bank(mask: int, look: int) -> np.ndarray:
    """One bank's tile, a role's number a texel."""
    open_, ground = pool(mask, look)
    up, down = run(open_, 0, False), run(open_, 0, True)
    left, right = run(open_, 1, False), run(open_, 1, True)
    rng = np.random.default_rng(look * 31 + 7)
    grain = wrapped(rng.random((TILE, TILE)))
    streaks = rng.random((TILE // 8, TILE // 3 + 1)).repeat(8, 0).repeat(3, 1)
    streaks = wrapped(streaks[:TILE, :TILE])

    out = np.zeros(open_.shape, int)
    land = ground & ~open_
    out[land] = ROLES.index("land")
    near = cv2.distanceTransform((~open_).astype(np.uint8), cv2.DIST_L2, 5)
    lip = land & (near <= LIP)
    # lit where the pool is below it or to its right, as the pictures are
    lit = np.roll(open_, -2, 0) | np.roll(open_, -2, 1)
    out[lip & lit] = ROLES.index("lit")
    out[lip & ~lit] = ROLES.index("shaded")
    out[land & ~lip & (near <= LIP + 1.5) & (grain > 0.55)] = ROLES.index("brow")

    uneven = np.random.default_rng(look + 50)
    tall = FACE + np.round(wrapped(noise(uneven, 8)) * 3)
    face = open_ & (up <= tall)
    step = np.clip(up / np.maximum(tall, 1), 0, 1) * 4 + (streaks - 0.5) * 1.3
    out[face] = ROLES.index("face1") + np.clip(step.astype(int), 0, 3)[face]
    side = open_ & ~face & ((left <= SIDE) | (right <= SIDE) | (down <= FOOT))
    out[side] = ROLES.index("side")

    # where it meets what lies in it: a broken bright line, then its own shade
    free = open_ & ~face & ~side
    away = cv2.distanceTransform(free.astype(np.uint8), cv2.DIST_L2, 5)
    line = free & (away <= LINE) & (streaks + grain * 0.5 > GAPS)
    out[line] = ROLES.index("line")
    out[free & ~line & (up <= tall + CAST)] = ROLES.index("cast")
    return out[PAD:-PAD, PAD:-PAD]


def banks() -> np.ndarray:
    rows = [np.hstack([bank(m, look) for m in MASKS]) for look in range(LOOKS)]
    return (np.vstack(rows) * ROLE_STEP).astype(np.uint8)


# ---- the picture ----


def grey(level: np.ndarray) -> np.ndarray:
    return level[..., None].repeat(3, -1)


def solid(picture: np.ndarray) -> np.ndarray:
    alpha = np.full((*picture.shape[:2], 1), 255, np.uint8)
    return np.concatenate([picture, alpha], -1).astype(np.float32) / 255


def debug(
    folder: Path, pieces: dict[str, np.ndarray], roles: np.ndarray, zoom: int = 2
) -> None:
    folder.mkdir(parents=True, exist_ok=True)
    for name, piece in pieces.items():
        four = np.tile(piece, (2, 2, 1)).astype(np.uint8)
        cv2.imwrite(str(folder / f"{name}.png"), four[..., ::-1])
    big = roles.repeat(zoom, 0).repeat(zoom, 1)
    cv2.imwrite(str(folder / "bank.png"), big)


def main() -> None:
    lava = piece_of("lava")
    level = levels(piece_of("water"))
    pieces = {"lava": lava}
    for name, ground, _ in BESIDE["lava"]:
        print(measured(name, lava, ground))
    for name, ground, ramp in BESIDE["water"]:
        pieces[name] = worn(level, ramp)
        print(measured(name, pieces[name], ground))

    roles = banks()
    # its --out is where the shared writer puts the two files
    scenery_cut.OUT = option("--out") or scenery_cut.OUT
    scenery_cut.write_sheet(
        "ground",
        {"lava": solid(lava), "water": solid(grey(level)), "bank": solid(grey(roles))},
        {},
    )
    folder = option("--debug")
    if folder:
        debug(folder, pieces, roles)


if __name__ == "__main__":
    main()
