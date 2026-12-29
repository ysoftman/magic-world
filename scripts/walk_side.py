"""What the walk sheets of the foes on two legs share: they came a way a sheet,
the front and the back 4x2 and the side 5x2, and the side of each wants the same
put right (docs/sprite-prompts/received.md).

  light  The near leg is the bright one and the far leg the dark one in all six
         steps, or two of them read as the same foot: `relit`.
  fist   The second step's near fist is ahead of its neighbours': its body is
         the third's, over its own legs (`cut` and `moved` of battle_cuts/rig.py
         do for that).
  foot   A trailing foot came as a thin plate: `jointed` puts one that was drawn
         flat on the ground there, turned about its ankle.

A point is in px of a cell as the sheet came, x then y, and `at` has it on the
canvas of the battle's cuts (battle_cuts/rig.py), where all this is done.
"""

from __future__ import annotations

import sys
from collections.abc import Sequence
from pathlib import Path

import cv2
import numpy as np

# run with -I, which leaves this folder out of the path
sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.dont_write_bytecode = True

from battle_cuts.rig import (
    FEET,
    Pic,
    area,
    cut,
    moved,
    over,
    painted,
    tidied,
    without,
)
from walk_cells import INK, SRC, from_cell

# a sheet's px across, and a cell's down
SHEET_W, H = 1248, 416
# what is as dark is outline
LINE = 0.17
# how far from a ramp a colour is still of it
KIN = 0.13

type Points = Sequence[tuple[float, float]]
type Colour = tuple[int, int, int]


def at(points: Points, feet: tuple[int, int]) -> list[float]:
    """Points read off a cell, on the canvas, as rig.py takes a polygon."""
    x, y = FEET[0] - feet[0], FEET[1] - feet[1]
    return [v for px, py in points for v in (px + x, py + y)]


def cleaned(pic: Pic, key: Sequence[int], least: int = 0, by: float = 0.1) -> Pic:
    """`pic` with what its sheet's background left inside it in the outline's
    black, and with it the gaps of under `least` px. `key`: the channels the
    background is high in, (1,) of a green, (2,) of a blue, (0, 2) of a magenta;
    `by`: how far they are over the others in what is the background's."""
    rest = [i for i in range(3) if i not in key]
    spill = pic[..., list(key)].min(axis=2) - pic[..., rest].max(axis=2)
    speck = (spill > by) & (pic[..., 3] > 0)
    clear = (pic[..., 3] < 0.5).astype(np.uint8)
    _, labels, stats, _ = cv2.connectedComponentsWithStats(clear, connectivity=4)
    speck |= (clear > 0) & (stats[labels, cv2.CC_STAT_AREA] < least)
    out = pic.copy()
    out[speck, :3] = INK
    out[speck & (clear > 0), 3] = 1
    return out


def cells(
    pack: dict,
    file: str,
    across: int,
    feet: tuple[int, int],
    key: Sequence[int],
    least: int = 0,
    by: float = 0.1,
) -> dict[int, Pic]:
    """The cells of a sheet of one way by their number, from 1, `across` to a
    row, the point `feet` of each on the canvas' FEET and `cleaned`."""
    sheet = pack["load"](SRC / file, 1)
    wide = SHEET_W / across
    out = {}
    for i in range(2 * across):
        r, c = divmod(i, across)
        x = round(c * wide)
        cell = sheet[r * H : (r + 1) * H, x : x + int(wide)]
        out[i + 1] = tidied(cleaned(from_cell(cell, feet), key, least, by))
    return out


def toned(ramp: Sequence[Colour], bright: np.ndarray) -> np.ndarray:
    """The colours of `ramp` that are so `bright`, 0..1."""
    tones = np.array(ramp, np.float32) / 255
    steps = tones.max(axis=1)
    return np.stack([np.interp(bright, steps, tones[:, i]) for i in range(3)], axis=2)


def kin(
    pic: Pic, ramps: Sequence[Sequence[Colour]], kept: Sequence[Sequence[Colour]]
) -> tuple[np.ndarray, np.ndarray]:
    """Which of `ramps` a px of `pic` is of, -1 for none, and whether it is
    nearer to one of `kept` than to that."""
    rgb = pic[..., :3]
    bright = rgb.max(axis=2)
    nearest = np.full(bright.shape, KIN, np.float32)
    of = np.full(bright.shape, -1)
    for i, ramp in enumerate(ramps):
        off = np.linalg.norm(rgb - toned(ramp, bright), axis=2)
        of[off < nearest] = i
        nearest = np.minimum(nearest, off)
    other = np.zeros(bright.shape, bool)
    for ramp in kept:
        other |= np.linalg.norm(rgb - toned(ramp, bright), axis=2) < nearest
    return of, other


def relit(
    pic: Pic,
    poly: Sequence[float],
    ramps: Sequence[Sequence[Colour]],
    light: Sequence[tuple[float, float]],
    kept: Sequence[Sequence[Colour]] = (),
) -> Pic:
    """`pic` with what is in `poly` in another light, in the foe's own colours.

    A colour's brightness is its highest channel (0..1), and `light` says what
    becomes of it: (from, to) pairs, what is between them in proportion. `ramps`
    are the colours of its skin, its fur, its moss (0..255, the darkest first):
    what is near one of them takes that one's colour at the new brightness, and
    the rest, a claw or a buckle, its own colour as much brighter or darker. What
    is nearer to a ramp of `kept`, a skirt over the leg, stays, and so does the
    outline."""
    rgb = pic[..., :3]
    was = rgb.max(axis=2)
    of, other = kin(pic, ramps, kept)
    here = area(poly) & (pic[..., 3] > 0) & (was > LINE) & ~other
    to = np.interp(was, *zip(*light, strict=True))
    new = np.clip(rgb * (to / np.maximum(was, 1e-3))[..., None], 0, 1)
    for i, ramp in enumerate(ramps):
        # what it is off its ramp by, it stays off by half
        own = np.clip(toned(ramp, to) + (rgb - toned(ramp, was)) * 0.5, 0, 1)
        new[of == i] = own[of == i]
    out = pic.copy()
    out[here, :3] = new[here]
    return out


def shorn(
    pic: Pic,
    poly: Sequence[float],
    ramps: Sequence[Sequence[Colour]],
    kept: Sequence[Sequence[Colour]] = (),
) -> Pic:
    """`pic` without what is of `ramps` in `poly`: the legs under a skirt whose
    hem no polygon follows. What is nearer to one of `kept` stays, and the
    outline."""
    of, other = kin(pic, ramps, kept)
    out = pic.copy()
    gone = area(poly) & (of >= 0) & ~other & (pic[..., :3].max(axis=2) > LINE)
    out[gone] = 0
    return out


def jointed(
    pic: Pic,
    piece: Pic,
    joint: tuple[float, float],
    to: tuple[float, float],
    deg: float = 0,
    size: tuple[float, float] = (1, 1),
    front: Sequence[float] | None = None,
) -> Pic:
    """`pic` with `piece`, a part cut off a cell, joined on: its point `joint`
    on `to`, both on the canvas, made `size` and turned `deg` about it (clockwise).
    It lies over `pic`, but for what `pic` has in `front`: a fist over a foot."""
    by = to[0] - joint[0], to[1] - joint[1]
    piece = moved(piece, deg, joint, by, size)
    return over(pic, piece) if front is None else over(pic, piece, cut(pic, front))


def alerted(
    charge: Pic,
    eye: tuple[float, float],
    stand: tuple[float, float],
    ratio: tuple[int, int],
    alert_ratio: tuple[int, int],
) -> Pic:
    """The battle sheet's `charge` for the map's `alert`, moved so that its near
    `eye` falls on the side `stand`'s, once each is packed at its own ratio
    (all on the canvas). Its ground stays."""
    size = ratio[0] / ratio[1] / (alert_ratio[0] / alert_ratio[1])
    return moved(charge, by=(round(FEET[0] + (stand[0] - FEET[0]) * size - eye[0]), 0))


__all__ = [
    "FEET",
    "Pic",
    "alerted",
    "at",
    "cells",
    "cleaned",
    "cut",
    "jointed",
    "moved",
    "over",
    "painted",
    "relit",
    "shorn",
    "tidied",
    "without",
]
