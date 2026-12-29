"""The fisher's walk sheet, put together from the two that were handed over.

    ~/.local/share/mise/installs/python/3.14/bin/python3 -I scripts/fisher-walk-sheet.py [folder]

reads   art-src/sheets/fisher-walk.png       7x4, the whole card's, 196 px tall
        art-src/sheets/fisher-walk-side.png  4x2, to the right alone, 300
writes  art-src/sheets/fisher-walk-ways.png  7x3: a way a row (down, up, right),
        its stand and its six steps (the first 21 names of pack-sheets.py WALK)
        with a folder, the sheet twice as large there too

As they were handed over, on green, and nothing is resized: the front and the
back take 2/7 in the packer, the side a ratio of its own, 7/37 (`scales`). He
stands 57 px tall on a map from every side.

In the first sheet the same foot came ahead twice running from the front, and
from behind the fifth and the sixth frame go backwards and the first is the
stand. So a step there is the arms and the legs of what there is, as drawn or
turned left to right, under one head and trunk, the stand's: each drawing of
those is a little off the others, and they would shimmer as he walks. They are
carried at two heights a texel of the map apart (4 px here), down while a foot
lands and takes the weight. (`stepped` in walk_people.py, as the farmer's back.)

  front  The left fist of the third frame is before the jacket: its arms go over
         the trunk (FRONT).
  back   BACK.
  side   The steps as they came, under the stand's head, but for the seventh: in
         it the near foot is down already, where it should swing past the far
         one. The far leg is the third's near one there, darker, and the near
         boot is turned and moved back under its knee (PAST).

The three begin with the same foot, as the farmer's do (farmer-walk-sheet.py):
the side came with the near one first.
"""

from __future__ import annotations

import sys
from pathlib import Path

# run with -I, which leaves this folder out of the path
sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.dont_write_bytecode = True

from battle_cuts.rig import Pic, cut, moved, outlined, over, tidied
from walk_cells import cuts_script, inked, write
from walk_people import (
    Points,
    Row,
    Step,
    at,
    cells,
    closed,
    column,
    first,
    headed,
    let_down,
    lit,
    stepped,
)

FIRST, ASIDE = "fisher-walk.png", "fisher-walk-side.png"
WIDE, HIGH, GROUND = 252, 324, 312

FRONT = Row(
    places=[(x, 237) for x in (114, 340, 560, 772, 990, 1200, 1420)],
    off=[(0, 0), (-1, 0), (-1, 5), (0, 2), (1, 1), (1, 0), (0, 0)],
    axis=100.5,
    trunk=[
        (0, 0), (200, 0), (200, 126), (127, 126), (126, 132), (126, 160), (128, 172),
        (128, 181), (74, 181), (74, 172), (77, 160), (77, 132), (74, 126), (0, 126),
    ],
    left=[
        (40, 126), (76, 126), (78, 132), (78, 158), (75, 172), (72, 182), (67, 190),
        (40, 190),
    ],
    right=[
        (160, 126), (126, 126), (125, 132), (125, 160), (128, 172), (130, 182),
        (135, 190), (160, 190),
    ],
    legs=[
        (76, 174), (127, 174), (131, 178), (131, 188), (150, 189), (150, 240),
        (50, 240), (50, 188), (71, 187), (72, 177),
    ],
    steps=[
        Step((5, False, 0), (3, False, 0), 4),
        Step((6, True, 0), (1, False, 0), 4),
        Step((3, True, -2), (0, False, 0), 0),
        Step((5, True, 0), (3, True, 0), 4),
        Step((6, False, 0), (1, True, 0), 4),
        Step((3, False, -2), (0, False, 0), 0),
    ],
    fists={3: [(66, 150), (84, 150), (84, 180), (66, 180)]},
)  # fmt: skip

BACK = Row(
    places=[(x, 482) for x in (114, 343, 559, 774, 989, 1203, 1421)],
    off=[(0, 0), (0, 0), (0, 4), (0, -1), (0, 3), (1, 1), (-1, 0)],
    axis=101,
    trunk=[
        (0, 0), (200, 0), (200, 126), (127, 126), (125, 132), (125, 156), (129, 172),
        (129, 180), (73, 180), (73, 172), (77, 156), (77, 132), (74, 126), (0, 126),
    ],
    left=[
        (40, 126), (75, 126), (78, 132), (78, 158), (74, 172), (72, 181), (68, 188),
        (40, 188),
    ],
    right=[
        (160, 126), (126, 126), (124, 132), (124, 158), (128, 172), (130, 181),
        (134, 188), (160, 188),
    ],
    legs=[
        (76, 172), (127, 172), (131, 176), (131, 186), (150, 187), (150, 240),
        (50, 240), (50, 187), (71, 186), (72, 176),
    ],
    steps=[
        Step((4, True, 0), (5, False, 0), 4),
        Step((6, False, -1), (4, False, 0), 4),
        Step((5, False, -3), (0, False, 0), 0),
        Step((4, False, 0), (3, False, 0), 4),
        Step((2, False, 0), (4, True, 0), 4),
        Step((3, False, 1), (0, False, 0), 0),
    ],
)  # fmt: skip

# ---- the side, to the right, on LARGE

# Under the hat, the hair and the chin, over the neckerchief
SIDE_CHIN: Points = [
    (0, 0), (312, 0), (312, 214), (208, 214), (200, 220), (180, 221), (168, 216),
    (150, 210), (135, 207), (122, 207), (116, 211), (113, 217), (0, 217),
]  # fmt: skip
# Where a cell's head goes from the stand's: across, where it was drawn, and at
# one of two heights a texel of the map apart
SIDE_HEAD = {2: (2, 5), 3: (0, 0), 5: (0, 5), 6: (0, 5), 7: (0, 0)}
# The first cell's was drawn 7 px over the lower one: its jacket goes down there
# with it, over the legs
SIDE_LEGS: Points = [
    (40, 303), (106, 303), (114, 297), (138, 295), (152, 287), (170, 284),
    (178, 292), (184, 298), (230, 298), (230, 370), (40, 370),
]  # fmt: skip
SIDE_HEM: Points = [(60, 290), (230, 290), (230, 322), (60, 322)]
# The seventh cell: the jacket, the near thigh over it, and the boot; the leg the
# third stands on.
PAST_JACKET: Points = [
    (0, 0), (312, 0), (312, 301), (192, 301), (186, 297), (180, 291), (170, 290),
    (168, 285), (152, 285), (150, 289), (133, 290), (122, 300), (112, 305), (0, 305),
]  # fmt: skip
PAST_THIGH: Points = [
    (122, 300), (133, 290), (150, 289), (152, 285), (168, 285), (170, 290),
    (180, 291), (186, 297), (192, 301), (191, 314), (181, 316), (175, 322),
    (168, 326), (160, 329), (151, 330), (144, 323), (136, 312),
]  # fmt: skip
PAST_BOOT: Points = [
    (196, 316), (181, 316), (175, 322), (168, 326), (161, 330), (156, 334),
    (163, 345), (170, 364), (190, 366), (224, 345), (224, 312), (204, 312),
]  # fmt: skip
PAST_LEG: Points = [
    (112, 293), (159, 293), (159, 322), (150, 326), (149, 336), (158, 341),
    (166, 344), (168, 364), (108, 364), (112, 345),
]  # fmt: skip
# the open sides of the thigh and the boot, and where all of it meets
PAST_KNEE: Points = [
    (186, 297),
    (200, 297),
    (200, 325),
    (140, 345),
    (150, 326),
    (176, 318),
]
PAST_ANKLE: Points = [(150, 300), (200, 300), (200, 322), (150, 345)]
PAST_SEAM: Points = [(95, 285), (215, 285), (215, 362), (95, 362)]
ALL: Points = [(0, 0), (312, 0), (312, 416), (0, 416)]


def past(seventh: Pic, third: Pic) -> Pic:
    leg = outlined(lit(cut(third, at(PAST_LEG)), at(ALL), 0.76), width=3)
    boot = outlined(cut(seventh, at(PAST_BOOT)), at(PAST_ANKLE), width=2)
    ankle = (column(176), at([(176, 322)])[1])
    boot = moved(boot, 30, about=ankle, by=(-13, -8))
    # its edge is half see-through once it is turned, and of the ground's colour
    boot[..., 3] = boot[..., 3] > 0.5
    parts = [
        moved(leg, by=(11, 0)),
        outlined(boot, width=2),
        cut(seventh, at(PAST_JACKET)),
        outlined(cut(seventh, at(PAST_THIGH)), at(PAST_KNEE), width=4),
    ]
    return closed(over(*parts), at(PAST_SEAM))


def side(pack) -> list[Pic]:
    came = cells(pack, ASIDE, inked)
    stand, chin = came[4], at(SIDE_CHIN)
    head = cut(stand, chin)
    steps = came | {7: past(came[7], came[3])}
    out = [stand]
    for n in (5, 6, 7, 1, 2, 3):
        if n == 1:
            low = let_down(headed(steps[n], head, chin, (1, -2)), at(SIDE_LEGS), 7)
            step = closed(low, at(SIDE_HEM))
        else:
            step = headed(steps[n], head, chin, SIDE_HEAD[n])
        out.append(tidied(step))
    return out


def main() -> None:
    pack = cuts_script().packer()
    rows = [
        stepped(first(pack, FIRST, way.places, inked), way) for way in (FRONT, BACK)
    ]
    write("fisher-walk-ways.png", [*rows, side(pack)], WIDE, HIGH, GROUND)


if __name__ == "__main__":
    main()
