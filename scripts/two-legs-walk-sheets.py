"""The walk sheets of the foes on two legs, put together from the three that were
handed over for each.

    ~/.local/share/mise/installs/python/3.14/bin/python3 -I scripts/two-legs-walk-sheets.py [--only key[,key...]] [folder]

reads   art-src/sheets/<name>-walk-front.png  4x2, toward the camera
        art-src/sheets/<name>-walk-back.png   4x2, away from it
        art-src/sheets/<name>-walk-side.png   5x2, to the left
        art-src/sheets/<name>.png             the first battle sheet, for `alert`
writes  art-src/sheets/<name>-walk.png        8x3: a way a row, its stand, its
        six steps and one more (pack-sheets.py MAP_BY_WAY)
        with a folder, the sheet twice as large there too

The names and what is put right in each are in FOES: --only takes its keys. The
cells came in the order of a round, which begins with the foe's own left foot
from every side: on the right of the picture from the front, on the left from
behind, the near one to the left. A step is moved so that its lowest px is on the
ground line and its head over the stand's.

The ways are drawn at sizes of their own, so each takes its own ratio in the
packer. `alert`, the battle's `charge`, is moved so that its near eye is over the
side's once both are packed. The eighth of the front and of the back is the stand
again: the cell that came for it has the generator's star on it.
"""

from __future__ import annotations

import argparse
import sys
from collections.abc import Callable, Sequence
from dataclasses import dataclass, field
from pathlib import Path

import cv2
import numpy as np

# run with -I, which leaves this folder out of the path
sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.dont_write_bytecode = True

from walk_cells import BLUE, GREEN, INK, cuts_script, enlarged, saved
from walk_side import (
    FEET,
    Pic,
    alerted,
    at,
    cells,
    cleaned,
    cut,
    moved,
    over,
    painted,
    relit,
    shorn,
    tidied,
)

# a way's sheet: its cells to a row, the one that stands, its steps in the order
# of a round
WAYS = {
    "front": (4, 4, (1, 2, 3, 5, 6, 7)),
    "back": (4, 4, (1, 2, 3, 5, 6, 7)),
    "side": (5, 4, (1, 2, 3, 6, 7, 8)),
}
# a gap of fewer px than this is a speck, not a gap
SPECK = 40

# a way's cells by their number, on the canvas
type Cells = dict[int, Pic]
type Points = list[tuple[float, float]]


@dataclass(frozen=True)
class Foe:
    name: str
    # the point of a way's cell that lies on the canvas' FEET: the middle of the
    # stand, and the row under its soles
    feet: dict[str, tuple[int, int]]
    # the output's cell and its ground line
    cell: tuple[int, int, int]
    # how far a way's steps go to have their heads over the stand's
    level: dict[str, tuple[int, ...]]
    # `alert`, either the battle's `charge`: the packer's ratios for the side and
    # for it, and the near eye's column in the side's stand (px of its cell) and
    # in it (the canvas); or a cell of the side's sheet, and how far it goes
    charge: tuple[tuple[int, int], tuple[int, int], int, int] | None = None
    alert: tuple[int, int] = (5, 0)
    # what is put right in the cells that came, in place
    mend: Callable[[dict[str, Cells]], None] = lambda ways: None
    # how far over the others the background's colour is in what it left inside
    spill: float = 0.25
    # the background that came, and the output's
    green: bool = True
    # gaps that are narrower than 5 px somewhere and still gaps
    gaps: bool = field(default=False)

    @property
    def key(self) -> Sequence[int]:
        return (1,) if self.green else (2,)


# ----------------------------------------------------------------- salamander

# how wide its outline is, and what is as dark there is outline
BAND, BROWN = 7, 0.36


def blackened(pic: Pic) -> Pic:
    """`pic` with its outline in black: it came a dark olive from the front and
    from behind, and black from the side."""
    solid = (pic[..., 3] > 0.5).astype(np.uint8)
    disc = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * BAND + 1,) * 2)
    rim = cv2.erode(solid, disc) == 0
    out = pic.copy()
    out[rim & (pic[..., 3] > 0) & (pic[..., :3].max(axis=2) < BROWN), :3] = INK
    return out


def salamander(ways: dict[str, Cells]) -> None:
    for way in ("front", "back"):
        for i, pic in ways[way].items():
            ways[way][i] = blackened(pic)


# ------------------------------------------------------------------------ orc

ORC_SIDE = (137, 361)
# its skin and its leathers, the darkest first
ORC_SKIN = [(28, 36, 28), (43, 54, 37), (56, 73, 42), (70, 98, 42), (88, 124, 43), (112, 143, 52), (138, 174, 60), (160, 200, 72)]  # fmt: skip
ORC_HIDE = [(40, 26, 20), (62, 40, 30), (98, 62, 36), (130, 84, 46), (168, 112, 60)]
# a leg's light brought down to the far one's, and its shade let up to the near's
ORC_FAR = [(0.17, 0.17), (0.35, 0.25), (0.70, 0.41), (0.80, 0.55)]
ORC_NEAR = [(0.17, 0.17), (0.21, 0.27), (0.29, 0.42), (0.42, 0.60), (0.54, 0.74), (0.65, 0.80)]  # fmt: skip


def orc(ways: dict[str, Cells]) -> None:
    """The legs of the far foot's step in the other's light, and the second step
    with the third's body: its own has the fist ahead, where the ones beside it
    have it at the hip. The far foot the fist hid is the last step's."""
    side = ways["side"]

    def lit(i: int, far: Points, near: Points) -> Pic:
        dark = relit(side[i], at(far, ORC_SIDE), [ORC_SKIN], ORC_FAR, [ORC_HIDE])
        return relit(dark, at(near, ORC_SIDE), [ORC_SKIN], ORC_NEAR, [ORC_HIDE])

    side[6] = lit(
        6,
        [(66, 330), (92, 322), (100, 308), (108, 303), (130, 312), (132, 322), (130, 362), (66, 362)],
        [(140, 318), (160, 322), (196, 318), (222, 305), (222, 362), (160, 362), (172, 340), (140, 335)],
    )  # fmt: skip
    behind = [(152, 322), (180, 322), (200, 303), (212, 294), (232, 294), (232, 354), (190, 354), (192, 334), (152, 338)]  # fmt: skip
    foot = cut(side[7], at(behind, ORC_SIDE))
    side[7] = lit(
        7,
        [(95, 320), (104, 310), (122, 320), (142, 324), (150, 330), (155, 362), (95, 362)],
        behind,
    )  # fmt: skip
    # the leg it stands on, without the skirt over it
    leg = at([(92, 312), (150, 312), (156, 362), (92, 362)], ORC_SIDE)
    leg = shorn(cut(side[2], leg), leg, [ORC_HIDE], [ORC_SKIN])
    # nor the outline of its tip
    tip = [(117, 312), (134, 312), (131, 332), (121, 332)]
    leg = painted(leg, at(tip, ORC_SIDE), ORC_SKIN[5])
    # the body down to the skirt's hem, and none of the near thigh in it
    hem = at([(0, 140), (240, 140), (240, 345), (182, 345), (178, 326), (120, 326), (112, 318), (104, 308), (94, 299), (80, 322), (0, 336)], ORC_SIDE)  # fmt: skip
    thigh = at([(108, 300), (179, 300), (179, 330), (108, 330)], ORC_SIDE)
    body = shorn(cut(side[3], hem), thigh, [ORC_SKIN], [ORC_HIDE])
    side[2] = over(
        moved(foot, by=(-6, 4)), moved(leg, by=(-4, 0)), moved(body, by=(-3, 9))
    )


FOES = {
    "salamander": Foe(
        name="salamander",
        feet={"front": (156, 360), "back": (156, 359), "side": (125, 357)},
        cell=(340, 320, 310),
        charge=((5, 16), (5, 24), 58, 224),
        level={
            "front": (-5, -5, 0, 1, 1, -5),
            "back": (0, 0, 0, -5, -5, 0),
            "side": (0, 1, 0, 0, 1, 0),
        },
        mend=salamander,
    ),
    "orc": Foe(
        name="orc",
        feet={"front": (177, 359), "back": (135, 359), "side": ORC_SIDE},
        cell=(340, 320, 310),
        level={"side": (0, 0, -3, -6, 0, -3)},
        alert=(5, 4),
        mend=orc,
        green=False,
        gaps=True,
    ),
}


def grounded(pic: Pic, by: int = 0) -> Pic:
    """`pic` with its lowest px on the ground line, moved `by` px to the right."""
    low = int(np.where(pic[..., 3] > 0.5)[0].max())
    return moved(pic, by=(by, FEET[1] - 1 - low))


def rows_of(key: str, foe: Foe, script, pack: dict) -> list[list[Pic]]:
    ways = {
        way: cells(
            pack,
            f"{foe.name}-walk-{way}.png",
            across,
            foe.feet[way],
            foe.key,
            SPECK,
            foe.spill,
        )
        for way, (across, _, _) in WAYS.items()
    }
    foe.mend(ways)
    rows = []
    for way, (_, stand, steps) in WAYS.items():
        still = grounded(ways[way][stand])
        moving = [
            grounded(ways[way][i], by)
            for i, by in zip(steps, foe.level.get(way, (0,) * 6), strict=True)
        ]
        rows.append([still, *moving, still])
    cell, by = foe.alert
    rows[-1][-1] = grounded(ways["side"][cell], by)
    if foe.charge:
        ratio, its, stands, eye = foe.charge
        # the first battle sheet's, whichever the packer takes by now
        battle, _ = script.poses_of(key, {**pack, "PACKED": pack["SHEETS"]})
        charge = cleaned(battle["charge"], foe.key, SPECK, foe.spill)
        x, _ = at([(stands, 0)], foe.feet["side"])
        rows[-1][-1] = alerted(charge, (eye, 0), (x, 0), ratio, its)
    return [[tidied(pic) for pic in row] for row in rows]


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--only", default=",".join(FOES))
    parser.add_argument("folder", nargs="?", type=Path)
    args = parser.parse_args()
    script = cuts_script()
    pack = script.packer()
    for key in args.only.split(","):
        if key not in FOES:
            sys.exit(f"{key}: one of {', '.join(FOES)}")
        foe = FOES[key]
        file = f"{foe.name}-walk.png"
        rows = rows_of(key, foe, script, pack)
        on = GREEN if foe.green else BLUE
        sheet = saved(file, rows, *foe.cell, gaps=foe.gaps, on=on)
        if args.folder:
            enlarged(sheet, file, args.folder)


if __name__ == "__main__":
    main()
