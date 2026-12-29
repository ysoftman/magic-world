"""What the villagers' walk sheets share (farmer-walk-sheet.py,
fisher-walk-sheet.py, traveler-walk-sheet.py): the frames of the sheets that
were handed over on the canvas of the battle's cuts (battle_cuts/rig.py), their
points in px of a cell, and the ways a step is put together of their parts.

They came two ways: a sheet of one way, 4x2 in even cells, 300 px tall (`cells`,
its points by LARGE), and the first ones, 7x4 of the whole card, 200 px tall and
not in even cells (`first`, by SMALL).
"""

from __future__ import annotations

import sys
from collections.abc import Callable
from dataclasses import dataclass, field
from pathlib import Path
from typing import NamedTuple

import cv2
import numpy as np

# run with -I, which leaves this folder out of the path
sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.dont_write_bytecode = True

from battle_cuts.rig import FEET, Pic, area, cut, moved, over, tidied, without
from walk_cells import INK, SRC, from_cell

# A cell of the sheets of one way, and in it the ground and the column he is over
W, H = 312, 416
LARGE = (156, 361)
# What LARGE is of a cell, of a frame of a first sheet cut out around its own
SMALL = (100, 228)
SMALL_W, SMALL_H = 200, 240

type Points = list[tuple[int, int]]


def at(points: Points, feet: tuple[int, int] = LARGE) -> list[int]:
    """A polygon read off a cell, on the canvas."""
    x, y = FEET[0] - feet[0], FEET[1] - feet[1]
    return [v for px, py in points for v in (px + x, py + y)]


def column(x: float, feet: tuple[int, int] = LARGE) -> float:
    return x + FEET[0] - feet[0]


def turned(pic: Pic, axis: float) -> Pic:
    """`pic` left to right about the column `axis` of the canvas."""
    return moved(pic, about=(axis, 0), size=(-1, 1))


def closed(pic: Pic, seam: list[int], wide: int = 5) -> Pic:
    """`pic` with the slits between its parts in the outline's black, within
    `seam`: elsewhere a gap is a gap."""
    solid = (pic[..., 3] > 0.5).astype(np.uint8)
    full = cv2.morphologyEx(solid, cv2.MORPH_CLOSE, np.ones((wide, wide), np.uint8))
    slit = (full > 0) & (pic[..., 3] < 1) & area(seam)
    # what is half see-through there is over the black, not over the ground
    out = pic.copy()
    a = out[slit, 3:]
    out[slit, :3] = out[slit, :3] * a + np.array(INK, np.float32) * (1 - a)
    out[slit, 3] = 1
    return out


def lit(pic: Pic, poly: list[int], share: float) -> Pic:
    """`pic` with its colours in `poly` so much brighter or darker, the outline as it is."""
    out = pic.copy()
    here = area(poly) & (pic[..., :3].max(axis=2) > 0.12)
    out[here, :3] = np.clip(out[here, :3] * share, 0, 1)
    return out


def headed(pic: Pic, head: Pic, chin: list[int], by: tuple[int, int]) -> Pic:
    """`pic` with the stand's `head` for its own, `by` px from where it stands.
    `chin`: all over the head's lower edge."""
    shifted = [v + by[i % 2] for i, v in enumerate(chin)]
    return over(without(pic, shifted), moved(head, by=by))


def cells(
    pack: dict,
    file: str,
    clean: Callable[[Pic], Pic],
    feet: tuple[int, int] = LARGE,
) -> dict[int, Pic]:
    """The eight frames of a sheet of one way by their number, from 1, each
    `clean` of what its background left inside it; `feet`: LARGE of this one."""
    rgba = pack["load"](SRC / file, 1)
    out = {}
    for i in range(8):
        r, c = divmod(i, 4)
        cell = rgba[r * H : (r + 1) * H, c * W : (c + 1) * W]
        out[i + 1] = clean(tidied(from_cell(cell, feet)))
    return out


def let_down(pic: Pic, legs: list[int], down: int) -> Pic:
    """`pic` with all of it but its `legs` so far down over them, or up: they
    are then as much longer, by the px over their own."""
    own = cut(pic, legs)
    body = moved(without(pic, legs), by=(0, down))
    return over(own, body) if down >= 0 else over(moved(own, by=(0, down)), own, body)


def first(
    pack: dict, file: str, places: list[tuple[int, int]], clean: Callable[[Pic], Pic]
) -> list[Pic]:
    """Frames of the first sheet, by where their point SMALL is on it."""
    rgba = pack["load"](SRC / file, 1)
    masks = pack["frames_of"](rgba, 28, 7)
    out = []
    for x, y in places:
        x0, y0 = x - SMALL[0], y - SMALL[1]
        cell = rgba[y0 : y0 + SMALL_H, x0 : x0 + SMALL_W].copy()
        # the frame whose middle this is, without what its neighbours reach in
        own = next(m for m in masks if m[y - 100, x])
        cell[..., 3] *= own[y0 : y0 + SMALL_H, x0 : x0 + SMALL_W]
        out.append(clean(from_cell(cell, SMALL)))
    return out


class Step(NamedTuple):
    """A step of a Row, of the frames' numbers in it, the stand's 0."""

    # the frame of the legs, whether they are turned, how far down they go
    legs: tuple[int, bool, int]
    # the frame of the arms, whether they are turned, how far the hand ahead goes up
    arms: tuple[int, bool, int]
    # how far the arms and the trunk go down
    sink: int


@dataclass(frozen=True)
class Row:
    """A way of a first sheet, for `stepped`: its frames, the stand and the six
    that came, and what its steps are put together of, on SMALL."""

    # where each frame's SMALL is on the sheet, and how far its trunk is from the stand's
    places: list[tuple[int, int]]
    off: list[tuple[int, int]]
    # the column the parts are turned about
    axis: float
    # the head and the trunk, the arms beside it, the legs under it
    trunk: Points
    left: Points
    right: Points
    legs: Points
    steps: list[Step]
    # where the parts meet: the gaps under the hair and the hands are gaps
    seam: Points = field(
        default_factory=lambda: [(68, 136), (134, 136), (134, 184), (68, 184)]
    )
    # the hand ahead, up to under the sleeve, on the right as it was drawn
    hand: Points = field(default_factory=list)
    # by the frame of the arms, what else is of the left one: it is before the trunk
    fists: dict[int, Points] = field(default_factory=dict)
    # by the frames of the legs and the arms, what of the left arm is made outline
    slivers: dict[tuple[int, int], Points] = field(default_factory=dict)


def stepped(came: list[Pic], row: Row) -> list[Pic]:
    """The stand and six steps, of the arms and the legs of the frames `came`, as
    drawn or turned left to right, under the stand's head and trunk."""
    stand, axis = came[0], column(row.axis, SMALL)
    even = [moved(pic, by=(-x, -y)) for pic, (x, y) in zip(came, row.off, strict=True)]
    trunk = cut(stand, at(row.trunk, SMALL))
    out = [stand]
    for (n, turn, dy), (m, swap, lift), sink in row.steps:
        x, y = row.off[n]
        # the hem at the height it was drawn at, over its own legs
        own = [v + (x, y)[i % 2] for i, v in enumerate(at(row.legs, SMALL))]
        legs = moved(cut(came[n], own), by=(-x, 0))
        left, right = (cut(even[m], at(arm, SMALL)) for arm in (row.left, row.right))
        if m in row.fists:
            left = over(left, cut(even[m], at(row.fists[m], SMALL)))
        if (n, m) in row.slivers:
            sliver = area(at(row.slivers[n, m], SMALL))
            left[sliver & (left[..., 3] > 0), :3] = INK
        if lift:
            hand = at(row.hand, SMALL)
            right = over(moved(cut(right, hand), by=(-1, -lift)), without(right, hand))
        if turn:
            legs = turned(legs, axis)
        if swap:
            left, right = turned(left, axis), turned(right, axis)
        body = [trunk, left, right] if m in row.fists else [left, right, trunk]
        parts = [moved(legs, by=(0, dy)), *(moved(pic, by=(0, sink)) for pic in body)]
        out.append(tidied(closed(over(*parts), at(row.seam, SMALL)), 60))
    return out
