"""A foe's sheet of three movements between battle poses it has
(refs/motion-<id>.png), the one picture its card for the drawings between
attaches (docs/sprite-prompts/cards/foe.js motionSheet, betweens/*.js: the same
cells): the pose a row goes from in column 1, the one it goes to in column 4 and
the two cells between them empty, to be filled in as a battle card's are
(fill.py). Three movements and not six on a sheet, so that a figure is as large
as on the sheet its poses came on.

Six of the poses are fill-<id>.png's, the others those that came back on it
(art-src/sheets/<name>-battle.png). A cell is moved whole, so a pose keeps its
size and its place over the ground.
"""

from __future__ import annotations

import cv2
import numpy as np

from .fill import CELL_W, COLS, HIGH, WIDE

# the battle sheet's cells (foe.js BATTLE_FRAMES), and which of them were sent
CELLS = [
    ["idle", "idle1", "idle2", "idle3"],
    ["charge", "lunge", "attack", "recover"],
    ["hurt", "reel", "gather", "rage"],
]
SENT = {"idle", "idle2", "charge", "attack", "hurt", "rage"}
ROWS = len(CELLS)
# What row 2 goes from and to: into the blow, or for these the part of it whose
# cuts were the poorest. Rows 1 and 3 are everyone's: set on the hero, and struck
# and upright again.
BLOW = ("idle", "lunge")
BLOWS = {
    "salamander": ("charge", "lunge"),
    "wisp": ("charge", "lunge"),
    "goldSlime": ("gather", "idle"),
    "magmaSlime": ("gather", "idle"),
    "wasp": ("attack", "idle"),
    "silverWasp": ("attack", "idle"),
}
# Whose poses came 1 to 3 px off one another's line: all of a row are stood on
# column 1's.
UNEVEN = {"magmaSlime", "spider"}
# What the generator left of the background between the legs of the SPIDER's
# `lunge`: the rows and columns of the cell, and how green is too green for them
# (the grey end of the first blot has less, and no purple leg as much).
BLOTS = [((116, 132), (102, 117), 62), ((184, 200), (84, 100), 255)]


def rows(key: str) -> list[list[str]]:
    """The cells of `key`'s sheet, "" an empty one."""
    # the generator's pale star lands on the last cell, an idle, kept anyway
    ends = [("idle", "idle2"), BLOWS.get(key, BLOW), ("hurt", "idle")]
    return [[first, "", "", last] for first, last in ends]


def cell(r: int, c: int) -> tuple[slice, slice]:
    high = HIGH / ROWS
    return np.s_[round(r * high) : round((r + 1) * high), c * CELL_W : (c + 1) * CELL_W]


def lowest(pic: np.ndarray, ground: np.ndarray) -> int:
    far = np.abs(pic.astype(int) - ground.astype(int)).max(axis=2)
    return int(np.nonzero((far > 60).any(axis=1))[0][-1])


def mended(key: str, name: str, pic: np.ndarray, ground: np.ndarray) -> np.ndarray:
    """A pose without what came beside it that is not the foe."""
    if (key, name) == ("wisp", "lunge"):
        # an ember over its head, which a new frame would have too
        ink = (pic != ground).any(axis=2).astype(np.uint8)
        _, marks, stats, _ = cv2.connectedComponentsWithStats(ink, connectivity=8)
        pic[marks != 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))] = ground
    if (key, name) == ("spider", "lunge"):
        for (top, low), (left, right), most in BLOTS:
            spot = pic[top:low, left:right]
            blue, green, red = np.moveaxis(spot.astype(int), 2, 0)
            more = (green - np.maximum(blue, red) > 14) & (green > 70)
            spot[more | (green > most)] = ground
    return pic


def sheet(key: str, sent: np.ndarray, came: np.ndarray) -> np.ndarray:
    """`key`'s, out of the battle sheet as it was `sent` and as it `came`, BGR."""
    if came.shape != sent.shape:
        came = cv2.resize(came, (WIDE, HIGH), interpolation=cv2.INTER_AREA)
    ground = sent[2, 2]
    out = np.full_like(sent, ground)
    where = {n: (r, c) for r, row in enumerate(CELLS) for c, n in enumerate(row)}
    for r, row in enumerate(rows(key)):
        for c in (0, COLS - 1):
            name = row[c]
            pic = (sent if name in SENT else came)[cell(*where[name])].copy()
            # the ground comes back a shade off the one it was sent
            far = np.abs(pic.astype(int) - pic[2, 2].astype(int)).max(axis=2)
            pic[far < 40] = ground
            pic = mended(key, name, pic, ground)
            # a row is 277 or 278 px high: by its foot, where the ground line is
            place = out[cell(r, c)]
            high = min(len(place), len(pic))
            place[-high:] = pic[-high:]
            if c and key in UNEVEN:
                off = lowest(out[cell(r, 0)], ground) - lowest(place, ground)
                place[:] = np.roll(place, off, axis=0)
    return out
