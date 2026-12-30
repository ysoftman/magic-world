"""What the walk sheets put together from a foe's own drawings share
(spider-walk-sheet.py, flame-drake-walk-sheet.py, map-walk-sheets.py): the
drawings on the canvas of the battle's cuts (battle_cuts/rig.py), and the sheet
they are written to.

The sheet is on the flat green the generators are asked for (BGR, as cv2 has
it), or on another colour that is none of the foe's (`on`), a px that is part
see-through as far to it as pack-sheets.py `load` keys back out, so nothing of a
drawing is lost on the way to the game and back.
"""

from __future__ import annotations

import importlib.util
import sys
from collections.abc import Sequence
from pathlib import Path
from types import ModuleType

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "art-src" / "sheets"
# run with -I, which leaves this folder out of the path, and no __pycache__ in it
sys.path.insert(0, str(ROOT / "scripts"))
sys.dont_write_bytecode = True

from battle_cuts.rig import FEET, Pic, empty

GREEN = (0, 255, 0)
# for a foe that is green itself
BLUE = (255, 0, 0)
# the outline's black
INK = (0.02, 0.02, 0.05)
# where pack-sheets.py has a px out and in, by its RGB distance from the background
OUT, IN = 0.24, 0.5
# a gap of fewer px than this is a speck, not a gap
SPECK = 40


def cuts_script() -> ModuleType:
    """battle-cuts.py, which reads a foe's battle poses onto the canvas."""
    path = ROOT / "scripts" / "battle-cuts.py"
    spec = importlib.util.spec_from_file_location("battle_cuts_script", path)
    if spec is None or spec.loader is None:
        sys.exit(f"cannot read {path}")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def inked(pic: Pic, least: int = 0, green: float = 0.1) -> Pic:
    """`pic` with what its sheet's green left inside it in the outline's black,
    and with it the gaps of under `least` px it shows the ground through: a
    speck of either is a hole in the figure on the map. What is greener than
    red and blue by `green` is the sheet's: more than that for a figure with a
    green of its own."""
    r, g, b = (pic[..., i] for i in range(3))
    speck = (g > np.maximum(r, b) + green) & (pic[..., 3] > 0)
    clear = (pic[..., 3] < 0.5).astype(np.uint8)
    _, labels, stats, _ = cv2.connectedComponentsWithStats(clear, connectivity=4)
    speck |= (clear > 0) & (stats[labels, cv2.CC_STAT_AREA] < least)
    out = pic.copy()
    out[speck, :3] = INK
    out[speck & (clear > 0), 3] = 1
    return out


def slits(solid: np.ndarray, under: float = np.inf) -> np.ndarray:
    """The gaps in what is `solid` that are nowhere 5 px wide, those of `under`
    so many px."""
    clear = (solid == 0).astype(np.uint8)
    _, labels, stats, _ = cv2.connectedComponentsWithStats(clear, connectivity=4)
    wide = labels[cv2.erode(clear, np.ones((5, 5), np.uint8)) > 0]
    slit = (clear > 0) & ~np.isin(labels, np.unique(wide))
    return slit & (stats[labels, cv2.CC_STAT_AREA] < under)


def filled(pic: Pic, gaps: bool = False) -> Pic:
    """`pic` with no px inside it part see-through, but on its rim: on the
    sheet's green one there is mixed with the green, and keyed back out it
    keeps some, where `despill` clears the two px next to the empty alone.
    A gap in it is bridged where it is under 5 px wide, unless `gaps` are kept:
    then only a SPECK that is as narrow all over goes."""
    solid = (pic[..., 3] > 0.5).astype(np.uint8)
    disc = np.ones((5, 5), np.uint8)
    deep = cv2.erode(cv2.morphologyEx(solid, cv2.MORPH_CLOSE, disc), disc) > 0
    out = pic.copy()
    a = out[deep, 3:]
    out[deep, :3] = out[deep, :3] * a + np.array(INK, np.float32) * (1 - a)
    out[deep, 3] = 1
    if gaps:
        kept = (solid == 0) & ~slits(solid, SPECK)
        out[kept] = pic[kept]
    return out


def rimmed(
    pic: Pic,
    wide: int,
    ink: Sequence[float] = INK,
    band: int = 0,
    dark: float = 0.36,
) -> Pic:
    """`pic` with `wide` px more of outline round it in `ink`: over its old edge
    too, whose soft px have the sheet's background in them. With a `band` the
    outline it came with is in `ink` as well: what is as `dark` (its highest
    channel) no further than that from the edge. The edge of a gap that is
    nowhere 5 px wide stays as it came: between two legs it was one black blot."""

    def disc(by: int) -> np.ndarray:
        return cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * by + 1,) * 2)

    solid = (pic[..., 3] > 0.5).astype(np.uint8)
    solid[slits(solid)] = 1
    out = pic.copy()
    if band:
        near = (cv2.erode(solid, disc(band)) == 0) & (pic[..., 3] > 0)
        out[near & (pic[..., :3].max(axis=2) < dark), :3] = ink
    edge = cv2.erode(solid, np.ones((3, 3), np.uint8)) == 0
    out[(cv2.dilate(solid, disc(wide)) > 0) & edge] = [*ink, 1]
    return out


def from_cell(cell: np.ndarray, feet: tuple[int, int]) -> Pic:
    """A cell of a sheet on the canvas, its point `feet` (x, y) on FEET."""
    high, wide = cell.shape[:2]
    x, y = FEET[0] - feet[0], FEET[1] - feet[1]
    pic = empty()
    pic[y : y + high, x : x + wide] = cell
    return pic


def saved(
    file: str,
    rows: Sequence[Sequence[Pic]],
    wide: int,
    high: int,
    feet: int,
    gaps: bool = False,
    on: tuple[int, int, int] = GREEN,
) -> np.ndarray:
    """The sheet `file` of `rows` in cells `wide` x `high`, written: a picture's
    column FEET[0] in the middle of its cell, its ground `feet` px under the top.
    `gaps` as `filled` has it; `on`: the background's colour."""
    x, y = FEET[0] - wide // 2, FEET[1] - feet
    sheet = np.full((high * len(rows), wide * len(rows[0]), 3), on, np.uint8)
    for r, row in enumerate(rows):
        for c, pic in enumerate(row):
            pic = filled(pic, gaps)
            inside = pic[y : y + high, x : x + wide]
            if np.count_nonzero(pic[..., 3]) != np.count_nonzero(inside[..., 3]):
                sys.exit(f"{file}: the picture {c + 1} of row {r + 1} leaves its cell")
            a = inside[..., 3:].astype(np.float64)
            bgr, ground = inside[..., 2::-1] * 255, np.array(on)
            apart = np.linalg.norm(bgr - ground, axis=2, keepdims=True) / 255
            share = np.minimum((OUT + (IN - OUT) * a) / np.maximum(apart, IN), 1)
            share = np.where(a >= 1, 1, np.where(a > 0, share, 0))
            bgr = bgr * share + ground * (1 - share)
            sheet[r * high : (r + 1) * high, c * wide : (c + 1) * wide] = bgr.round()
    cv2.imwrite(str(SRC / file), sheet)
    print(f"{file} {sheet.shape[1]}x{sheet.shape[0]}")
    return sheet


def enlarged(sheet: np.ndarray, file: str, folder: Path) -> None:
    """The sheet `file` twice as large, into `folder` to look at."""
    big = cv2.resize(sheet, None, fx=2, fy=2, interpolation=cv2.INTER_NEAREST)
    cv2.imwrite(str(folder / f"{Path(file).stem}-2x.png"), big)


def write(
    file: str,
    rows: Sequence[Sequence[Pic]],
    wide: int,
    high: int,
    feet: int,
    gaps: bool = False,
    on: tuple[int, int, int] = GREEN,
) -> None:
    """`saved`, and `enlarged` into the folder a script of one sheet was given."""
    sheet = saved(file, rows, wide, high, feet, gaps, on)
    if len(sys.argv) > 1:
        enlarged(sheet, file, Path(sys.argv[1]))


__all__ = [
    "BLUE",
    "FEET",
    "GREEN",
    "INK",
    "SPECK",
    "SRC",
    "Pic",
    "cuts_script",
    "enlarged",
    "filled",
    "from_cell",
    "inked",
    "rimmed",
    "saved",
    "write",
]
