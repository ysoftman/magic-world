"""A foe's battle sheet with its own poses in and the rest left empty
(refs/fill-<id>.png), the one picture its battle card attaches (foe.js
fillSheet: the same cells).

The poses are the present sheet's, read as battle-cuts.py reads them: `idle` to
`rage`, each in its place on the 4x3, all at one scale, the feet of a row on one
line, or as high over it as they were drawn. A generator that is shown a grey
dummy takes its looks too, its thin smooth line with them; between two drawings
of the character itself it goes on drawing that one.
"""

from __future__ import annotations

from collections.abc import Callable

import cv2
import numpy as np

WIDE, HIGH = 1248, 832
ROWS = [
    ["idle", "", "idle2", ""],
    ["charge", "", "attack", ""],
    # the generator's pale star lands on the last cell, one that is kept anyway
    ["hurt", "", "", "rage"],
]
COLS = len(ROWS[0])
CELL_W, CELL_H = WIDE // COLS, HIGH // len(ROWS)
# what the largest pose leaves of its cell, and the line under the feet
GAP, LIFT = 34, 16

type Colour = tuple[float, float, float]
# The canvas is battle_cuts/rig.py's, and so is a polygon: x and y by turns.
type Poly = list[float]


def box(x0: float, y0: float, x1: float, y1: float) -> Poly:
    return [x0, y0, x1, y0, x1, y1, x0, y1]


INK: Colour = (0.01, 0.01, 0.04)
# What the received poses have joined to them that is not theirs, which a new
# frame would be given too: taken off (None), or painted over in a colour. In
# the game they are as they came.
MENDS: dict[str, dict[str, list[tuple[Colour | None, Poly]]]] = {
    # the splinters round the club's head
    "troll": {
        "attack": [
            (None, box(150, 512, 192, 570)),
            (None, box(283, 552, 386, 570)),
            (INK, box(192, 541, 204, 552)),
            (INK, box(304, 531, 336, 543)),
            (INK, box(283, 541, 378, 552)),
        ]
    },
    # specks over the horns, scraps between them, green under an arm
    "fireImp": {
        "charge": [(None, box(215, 255, 241, 274))],
        "idle2": [
            (None, box(335, 294, 347, 310)),
            (None, box(278, 316, 306, 340)),
            (None, box(306, 316, 331, 336)),
            (INK, box(288, 340, 306, 349)),
            (INK, box(306, 336, 320, 345)),
        ],
        "rage": [(INK, box(355, 442, 362, 452))],
    },
    # a third antenna, and what is left of wings with no outline
    "frostMoth": {
        "idle2": [
            (
                None,
                [
                    *[292, 336, 333, 336, 334, 345, 327, 351, 314, 369],
                    *[288, 371, 289, 352, 292, 350],
                ],
            ),
            (INK, box(284, 352, 289, 368)),
        ],
        "charge": [
            (
                None,
                [
                    *[341, 452, 378, 456, 381, 459, 395, 465, 406, 471],
                    *[415, 483, 415, 492, 406, 491, 400, 484, 385, 475],
                    *[371, 468, 360, 461, 345, 455],
                ],
            ),
            (
                None,
                [
                    *[334, 482, 343, 477, 352, 484, 362, 496, 370, 503],
                    *[362, 506, 345, 498, 338, 491],
                ],
            ),
        ],
    },
    # the raised leg hangs over the head: the length of it that is missing
    "spider": {
        "charge": [
            (INK, [231, 364, 247, 360, 270, 386, 252, 396]),
            ((0.25, 0.17, 0.43), [236, 358, 242, 358, 263, 387, 255, 391]),
        ]
    },
    # green under the chin, and a third antenna
    "silverWasp": {
        "charge": [
            (None, box(253, 455, 275, 465)),
            (INK, box(282, 456, 300, 469)),
        ],
        "attack": [
            (
                None,
                [
                    *[145, 374, 180, 374, 200, 394, 203, 399, 197, 405],
                    *[188, 409, 180, 409, 170, 402, 145, 400],
                ],
            )
        ],
    },
    # a loop of line under the wing
    "auroraMoth": {
        "hurt": [
            (
                None,
                [
                    *[339, 507, 351, 518, 358, 523, 356, 538, 337, 538],
                    *[337, 531, 340, 528],
                ],
            )
        ]
    },
    # a third foot
    "gildedImp": {
        "idle2": [
            (None, box(284, 533, 312, 553)),
            (INK, box(312, 531, 320, 552)),
        ]
    },
}


def mended(key: str, poses: dict[str, np.ndarray]) -> dict[str, np.ndarray]:
    """`key`'s poses without what is not theirs (MENDS)."""
    out = dict(poses)
    for name, spots in MENDS.get(key, {}).items():
        pic = out[name] = poses[name].copy()
        for colour, poly in spots:
            spot = np.zeros(pic.shape[:2], np.uint8)
            cv2.fillPoly(spot, [np.array(poly).reshape(-1, 2).astype(np.int32)], (1,))
            pic[spot > 0] = (*colour, 1) if colour else 0
    return out


def sheet(
    poses: dict[str, np.ndarray],
    feet: int,
    colour: np.ndarray,
    figure: Callable[[np.ndarray], np.ndarray],
    aside: dict[str, int],
    rows: list[list[str]] = ROWS,
) -> np.ndarray:
    """`poses` (RGBA 0..1 on one square canvas, the ground on row `feet`) in
    their cells (`rows`) on `colour`, RGB 0..1. `figure` takes the marks beside
    a pose off it, `aside` moves one so many px to the right of its cell's
    middle."""
    drawn = {n: figure(poses[n]) for row in rows for n in row if n}
    spans = {}
    for name, pic in drawn.items():
        ys, xs = np.nonzero(pic[..., 3] > 0.5)
        spans[name] = (xs.min(), xs.max() + 1, ys.min(), max(ys.max() + 1, feet))
    zoom = min(
        min((CELL_W - GAP) / (right - left) for left, right, _, _ in spans.values()),
        min((CELL_H - GAP) / (low - top) for _, _, top, low in spans.values()),
    )
    out = np.empty((HIGH, WIDE, 3), np.float32)
    out[:] = colour
    for r, row in enumerate(rows):
        for c, name in enumerate(row):
            if not name:
                continue
            pic = drawn[name].copy()
            pic[..., :3] *= pic[..., 3:]
            side = round(len(pic) * zoom)
            small = cv2.resize(pic, (side, side), interpolation=cv2.INTER_AREA)
            left, right, _, _ = spans[name]
            middle = (c + 0.5) * CELL_W + aside.get(name, 0)
            x = round(middle - (left + right) / 2 * zoom)
            y = round((r + 1) * CELL_H - LIFT - feet * zoom)
            move = np.array([[1, 0, x], [0, 1, y]], np.float32)
            laid = cv2.warpAffine(small, move, (WIDE, HIGH), flags=cv2.INTER_NEAREST)
            out = laid[..., :3] + out * (1 - laid[..., 3:])
    return out
