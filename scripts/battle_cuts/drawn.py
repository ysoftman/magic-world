"""Frames a generator drew between two of a species' cuts.

It is given a sheet of ours with the cells between two poses left empty
(`battle-cuts.py --gaps`) and fills them in (docs/sprite-prompts/between.md), so
the rest of the sheet holds it to the same body: an arm changing hands or a neck
coming down is drawn, where turning the parts can only leave one out.

The sheets are kept as they came, art-src/sheets/<name>-between.png. A frame
comes in the middle of its cell, not where its feet were, and now and then a
little large: each has the x its cell's left edge goes to on the canvas (the one
it lies best over its two neighbours at, or the next that keeps it in the
packed cell) and its size over theirs. Its lowest row is put on the ground.
"""

from __future__ import annotations

from pathlib import Path

import cv2
import numpy as np

from .rig import CANVAS, FEET, Pic

SHEETS = Path(__file__).resolve().parents[2] / "art-src" / "sheets"
# --gaps: a sheet of 4 x 2 cells, their ground line so far over a cell's foot
SIZE = (1248, 832)
ACROSS, DOWN = 4, 2
LIFT = 24
BLUE = (0.0, 0.0, 1.0)

# a file, the size the sheet was given at (its px over the received sheet's),
# and by its name each frame's cell (row, column), x and size
Frame = tuple[int, int, int, float]
DRAWN: dict[str, tuple[str, float, dict[str, Frame]]] = {
    # the club from one hand into two and up over the crown, then down. drawB is
    # as tall as the foe's window lets it stand as it rears (y 203, the window's
    # foot 202: BattleScene FOE_REAR_SHAPE)
    "troll": (
        "troll-king-between.png",
        0.70,
        {
            "drawA": (0, 1, 60, 0.97),
            "drawB": (0, 2, 75, 0.955),
            "swingA": (1, 1, 58, 1),
            "swingB": (1, 2, 68, 1),
        },
    ),
    # both rows came 8-20% over its bulk, and 12-16px over charge's height
    "mossGolem": (
        "moss-golem-between.png",
        0.68,
        {
            "drawA": (0, 1, 83, 0.94),
            "drawB": (0, 2, 89, 0.925),
            "pushA": (1, 1, 66, 0.92),
            "pushB": (1, 2, 54, 0.93),
        },
    ),
    "flameDrake": (
        "flame-drake-between.png",
        0.68,
        {
            "dashA": (0, 1, 98, 1),
            "dashB": (0, 2, 90, 1),
            "attackA": (1, 1, 87, 1),
            "attackB": (1, 2, 78, 1),
        },
    ),
}


def cuts(key: str, load) -> dict[str, Pic]:
    """`key`'s frames on the canvas, their blue keyed out as the packer does (`load`)."""
    if key not in DRAWN:
        return {}
    file, zoom, frames = DRAWN[key]
    sheet = load(SHEETS / file, True, 0, 0).astype(np.float32)
    w, h = SIZE[0] // ACROSS, SIZE[1] // DOWN
    out = {}
    for name, (row, col, x, size) in frames.items():
        cell = sheet[row * h : (row + 1) * h, col * w : (col + 1) * w].copy()
        cell[..., :3] *= cell[..., 3:]
        k = size / zoom
        low = np.where((cell[..., 3] > 0.5).any(axis=1))[0].max() + 1
        at = np.array([[k, 0, x], [0, k, FEET[1] - low * k]], np.float32)
        pic = cv2.warpAffine(cell, at, (CANVAS, CANVAS), flags=cv2.INTER_CUBIC)
        pic = np.clip(pic, 0, 1)
        a = pic[..., 3:]
        pic[..., :3] = np.where(a > 1e-3, pic[..., :3] / np.maximum(a, 1e-3), 0)
        out[name] = np.clip(pic, 0, 1).astype(np.float32)
    return out


def gaps(poses: dict[str, Pic], rows: list[list[str]], zoom: float) -> np.ndarray:
    """The sheet to be filled in (BGR): `rows` of poses' names, "-" an empty cell."""
    w, h = SIZE[0] // ACROSS, SIZE[1] // DOWN
    sheet = np.empty((SIZE[1], SIZE[0], 3), np.float32)
    sheet[:] = BLUE
    for row, names in enumerate(rows):
        for col, name in enumerate(names):
            if name == "-":
                continue
            pic = poses[name].copy()
            pic[..., :3] *= pic[..., 3:]
            xs = np.where(pic[..., 3] > 0.5)[1]
            x = (col + 0.5) * w - (xs.min() + xs.max()) / 2 * zoom
            y = (row + 1) * h - LIFT - FEET[1] * zoom
            side = round(CANVAS * zoom)
            small = cv2.resize(pic, (side, side), interpolation=cv2.INTER_AREA)
            at = np.array([[1, 0, round(x)], [0, 1, round(y)]], np.float32)
            laid = cv2.warpAffine(small, at, SIZE, flags=cv2.INTER_NEAREST)
            sheet = sheet * (1 - laid[..., 3:]) + laid[..., :3]
    return (np.clip(sheet[..., ::-1], 0, 1) * 255).round().astype(np.uint8)
