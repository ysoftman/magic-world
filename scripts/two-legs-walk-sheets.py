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
from walk_side import FEET, Pic, alerted, at, cells, cleaned, moved, tidied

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


@dataclass(frozen=True)
class Foe:
    name: str
    # the point of a way's cell that lies on the canvas' FEET: the middle of the
    # stand, and the row under its soles
    feet: dict[str, tuple[int, int]]
    # the output's cell and its ground line
    cell: tuple[int, int, int]
    # what the packer takes the side and `alert` at, and the near eye's column in
    # the side's stand (px of its cell) and in the battle's `charge` (the canvas)
    ratio: tuple[int, int]
    alert_ratio: tuple[int, int]
    eyes: tuple[int, int]
    # how far each step goes to have its head over the stand's
    level: dict[str, tuple[int, ...]]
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


FOES = {
    "salamander": Foe(
        name="salamander",
        feet={"front": (156, 360), "back": (156, 359), "side": (125, 357)},
        cell=(340, 320, 310),
        ratio=(5, 16),
        alert_ratio=(5, 24),
        eyes=(58, 224),
        level={
            "front": (-5, -5, 0, 1, 1, -5),
            "back": (0, 0, 0, -5, -5, 0),
            "side": (0, 1, 0, 0, 1, 0),
        },
        mend=salamander,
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
    # the first battle sheet's, whichever the packer takes by now
    battle, _ = script.poses_of(key, {**pack, "PACKED": pack["SHEETS"]})
    eye, _ = at([(foe.eyes[0], 0)], foe.feet["side"])
    charge = cleaned(battle["charge"], foe.key, SPECK, foe.spill)
    rows = []
    for way, (_, stand, steps) in WAYS.items():
        still = grounded(ways[way][stand])
        last = still
        if way == "side":
            last = alerted(
                charge, (foe.eyes[1], 0), (eye, 0), foe.ratio, foe.alert_ratio
            )
        moving = [
            grounded(ways[way][i], by)
            for i, by in zip(steps, foe.level[way], strict=True)
        ]
        rows.append([tidied(pic) for pic in (still, *moving, last)])
    return rows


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
