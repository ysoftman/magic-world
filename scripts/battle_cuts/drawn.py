"""Frames a generator drew between two of a species' cuts.

It is given a sheet of ours with the cells between two poses left empty
(`battle-cuts.py --gaps`) and fills them in (docs/sprite-prompts/between.md), so
the rest of the sheet holds it to the same body: an arm changing hands or a neck
coming down is drawn, where turning the parts can only leave one out.

The sheets are kept as they came, art-src/sheets/<name>-between.png. A frame
comes in the middle of its cell, not where its feet were, and now and then a
little large: each has the x its cell's left edge goes to on the canvas (the one
it lies best over its two neighbours at, or the next that keeps it in the
packed cell) and its size over theirs. Its lowest row is put on the ground, or
as far over it as a leap was drawn over its cell's ground line.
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
# a flat ground none of the species' own colours is near, as its sheet's is
BACKS = {"blue": (0.0, 0.0, 1.0), "green": (0.0, 1.0, 0.0), "magenta": (1.0, 0.0, 1.0)}

# a file, the size the sheet was given at (its px over the received sheet's),
# and by its name each frame's cell (row, column), x, size and, off the ground,
# how high (canvas px; under 0 for a flier's wing that sweeps below its feet)
Frame = tuple[int, int, int, float] | tuple[int, int, int, float, int]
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
    "goblin": (
        "goblin-between.png",
        0.90,
        {
            "lungeA": (0, 1, 149, 0.97, 7),
            "lungeB": (0, 2, 99, 0.98),
            "followA": (1, 1, 95, 1),
            "followB": (1, 2, 85, 0.98),
        },
    ),
    "cursedGoblin": (
        "cursed-goblin-between.png",
        0.80,
        {
            "lungeA": (0, 1, 59, 1),
            "lungeB": (0, 2, 74, 1),
            "followA": (1, 1, 63, 0.97),
            "followB": (1, 2, 51, 1),
        },
    ),
    "orc": (
        "orc-between.png",
        0.72,
        {
            "lungeA": (0, 1, 55, 1),
            "lungeB": (0, 2, 82, 1),
            "followA": (1, 1, 80, 0.97),
            "followB": (1, 2, 71, 0.95),
        },
    ),
    "wolf": (
        "wolf-between.png",
        0.70,
        {
            "lungeA": (0, 1, 101, 1),
            "lungeB": (0, 2, 108, 0.98, 20),
            "attackA": (1, 1, 98, 1, 17),
            "attackB": (1, 2, 105, 0.97),
        },
    ),
    "yeti": (
        "yeti-between.png",
        0.70,
        {
            "drawA": (0, 1, 86, 1),
            "drawB": (0, 2, 77, 1),
            "pushA": (1, 1, 42, 1),
            "pushB": (1, 2, 46, 0.97),
        },
    ),
    # its third frame of the way home is the blow itself again
    "iceGolem": (
        "glacier-golem-between.png",
        0.66,
        {
            "pushA": (0, 1, 50, 0.96),
            "pushB": (0, 2, 58, 0.97),
            "attackB": (1, 2, 27, 1),
        },
    ),
    # both of the frames off the ground came a fifth over its bulk
    "fireImp": (
        "fire-imp-between.png",
        0.76,
        {
            "drawA": (0, 1, 120, 0.97),
            "drawB": (0, 2, 125, 0.93, 7),
            "attackA": (1, 1, 140, 0.93, 28),
            "attackB": (1, 2, 91, 0.95),
        },
    ),
    # its lunge is the drawn one: the arm turned at the shoulder hid the face
    "gildedImp": (
        "gilded-imp-between.png",
        0.76,
        {
            "pushA": (0, 1, 102, 1.02, 7),
            "lunge": (0, 2, 105, 1, 10),
            "attackA": (1, 1, 119, 0.95),
            "attackB": (1, 2, 116, 0.93),
        },
    ),
    # its second frame up came a fifth over its bulk and taller than push is
    "king": (
        "king-slime-between.png",
        0.72,
        {
            "dashA": (0, 1, 113, 0.94),
            "attackA": (1, 1, 91, 1.03),
            "attackB": (1, 2, 97, 1),
        },
    ),
    "spider": (
        "spider-between.png",
        0.72,
        {
            "pushA": (0, 1, 84, 1.06),
            "pushB": (0, 2, 108, 0.96),
            "recoverA": (1, 1, 100, 1.03),
            "recoverB": (1, 2, 84, 1.04),
        },
    ),
    "slime": (
        "slime-between.png",
        0.76,
        {
            "coilA": (0, 1, 130, 0.94),
            "coilB": (0, 2, 106, 0.97),
            "followA": (1, 1, 95, 1),
            "followB": (1, 2, 101, 1),
        },
    ),
    "goldSlime": (
        "golden-slime-between.png",
        0.76,
        {
            "coilA": (0, 1, 130, 0.94),
            "coilB": (0, 2, 105, 0.96),
            "attackA": (1, 1, 120, 0.97, 16),
            "attackB": (1, 2, 123, 0.96),
        },
    ),
    "magmaSlime": (
        "magma-slime-between.png",
        0.76,
        {
            "coilA": (0, 1, 135, 0.93),
            "coilB": (0, 2, 110, 0.93),
            "attackA": (1, 1, 112, 1),
            "attackB": (1, 2, 115, 1),
        },
    ),
    "salamander": (
        "salamander-between.png",
        0.72,
        {
            "coilA": (0, 1, 140, 1),
            "coilB": (0, 2, 126, 0.98),
            "followA": (1, 1, 114, 1),
            "followB": (1, 2, 114, 0.98),
        },
    ),
    # the fliers, down to the wasps, are laid by their eyes, on the way from one
    # neighbour's to the other's: by the whole of them the wings pull the body about
    "wisp": (
        "wisp-between.png",
        0.70,
        {
            "pushA": (0, 1, 99, 1, 11),
            "pushB": (0, 2, 97, 1, 20),
            "followA": (1, 1, 81, 1, 9),
            "followB": (1, 2, 83, 1, 9),
        },
    ),
    "bat": (
        "bat-between.png",
        0.70,
        {
            "coilA": (0, 1, 101, 0.98, -3),
            "coilB": (0, 2, 90, 1, -12),
            "attackA": (1, 1, 93, 1, -4),
            "attackB": (1, 2, 81, 1, -14),
        },
    ),
    "frostMoth": (
        "frost-moth-between.png",
        0.78,
        {
            "coilA": (0, 1, 129, 1, 13),
            "coilB": (0, 2, 124, 1, 33),
            "attackA": (1, 1, 123, 1, 14),
            "attackB": (1, 2, 115, 1, 17),
        },
    ),
    "auroraMoth": (
        "aurora-moth-between.png",
        0.78,
        {
            "coilA": (0, 1, 130, 1, -8),
            "coilB": (0, 2, 126, 0.98, 20),
            "attackA": (1, 1, 115, 1, 1),
            "attackB": (1, 2, 130, 0.95, 20),
        },
    ),
    "wasp": (
        "wasp-between.png",
        0.80,
        {
            "coilA": (0, 1, 149, 1.02, 5),
            "coilB": (0, 2, 141, 1.02, 10),
            "followA": (1, 1, 116, 0.98, 17),
            "followB": (1, 2, 114, 1, -20),
        },
    ),
    "silverWasp": (
        "silver-wasp-between.png",
        0.80,
        {
            "coilA": (0, 1, 145, 1, -14),
            "coilB": (0, 2, 140, 1, -24),
            "followA": (1, 1, 122, 1.02, 9),
            "followB": (1, 2, 112, 1.02, -26),
        },
    ),
}


def cuts(key: str, load) -> dict[str, Pic]:
    """`key`'s frames on the canvas, their ground keyed out as the packer does (`load`)."""
    if key not in DRAWN:
        return {}
    file, zoom, frames = DRAWN[key]
    sheet = load(SHEETS / file, True, 0, 0).astype(np.float32)
    w, h = SIZE[0] // ACROSS, SIZE[1] // DOWN
    out = {}
    for name, (row, col, x, size, *up) in frames.items():
        cell = sheet[row * h : (row + 1) * h, col * w : (col + 1) * w].copy()
        cell[..., :3] *= cell[..., 3:]
        k = size / zoom
        low = np.where((cell[..., 3] > 0.5).any(axis=1))[0].max() + 1
        at = np.array([[k, 0, x], [0, k, FEET[1] - sum(up) - low * k]], np.float32)
        pic = cv2.warpAffine(cell, at, (CANVAS, CANVAS), flags=cv2.INTER_CUBIC)
        pic = np.clip(pic, 0, 1)
        a = pic[..., 3:]
        pic[..., :3] = np.where(a > 1e-3, pic[..., :3] / np.maximum(a, 1e-3), 0)
        out[name] = np.clip(pic, 0, 1).astype(np.float32)
    return out


def gaps(
    poses: dict[str, Pic], rows: list[list[str]], zoom: float, back: str = "blue"
) -> np.ndarray:
    """The sheet to be filled in (BGR): `rows` of poses' names, "-" an empty cell."""
    w, h = SIZE[0] // ACROSS, SIZE[1] // DOWN
    sheet = np.empty((SIZE[1], SIZE[0], 3), np.float32)
    sheet[:] = BACKS[back]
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
