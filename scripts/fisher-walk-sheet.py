"""The fisher's walk sheet, put together from the first that was handed over.

    ~/.local/share/mise/installs/python/3.14/bin/python3 -I scripts/fisher-walk-sheet.py [folder]

reads   art-src/sheets/fisher-walk.png       7x4, the whole card's, 196 px tall
writes  art-src/sheets/fisher-walk-ways.png  7x3: a way a row (down, up, right),
        its stand and its six steps (the first 21 names of pack-sheets.py WALK)
        with a folder, the sheet twice as large there too

As it was handed over, on green, and nothing is resized: 2/7 in the packer.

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
  side   To come, 4x2 and drawn half as large again (fisher-walk-side.png, the
         card fisher-way-side). Until then it is the first sheet's, as it came.

The front and the back begin with the same foot, as the farmer's do
(farmer-walk-sheet.py).
"""

from __future__ import annotations

import sys
from pathlib import Path

# run with -I, which leaves this folder out of the path
sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.dont_write_bytecode = True

from walk_cells import cuts_script, inked, write
from walk_people import Row, Step, first, stepped

FIRST = "fisher-walk.png"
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

# The first sheet's frames to the right, by the middle of each one's box
SIDE_AT = [(x, 725) for x in (117, 344, 562, 779, 994, 1209, 1426)]


def main() -> None:
    pack = cuts_script().packer()
    rows = [
        stepped(first(pack, FIRST, way.places, inked), way) for way in (FRONT, BACK)
    ]
    rows.append(first(pack, FIRST, SIDE_AT, inked))
    write("fisher-walk-ways.png", rows, WIDE, HIGH, GROUND)


if __name__ == "__main__":
    main()
