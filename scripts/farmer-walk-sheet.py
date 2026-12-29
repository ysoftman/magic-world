"""The farmer's walk sheet, put together from the three that were handed over.

    ~/.local/share/mise/installs/python/3.14/bin/python3 -I scripts/farmer-walk-sheet.py [folder]

reads   art-src/sheets/farmer-walk.png        7x4, the whole card's, 204 px tall
        art-src/sheets/farmer-walk-front.png  4x2, toward the camera alone, 300
        art-src/sheets/farmer-walk-side.png   4x2, to the right alone, 300
writes  art-src/sheets/farmer-walk-ways.png   7x3: a way a row (down, up, right),
        its stand and its six steps (the first 21 names of pack-sheets.py WALK)
        with a folder, the sheet twice as large there too

All as they were handed over, on magenta. Nothing is resized but one pair of
legs, so the back is drawn at 0.68 of the other two's size and takes a ratio of
its own in the packer (`scales`): 2/7 where the front and the side take 7/36.
He stands 59, 56 and 58 px tall on a map so, from the front, behind and the side.

A row has one head, its stand's: each drawing of it is a little off the others,
and it would shimmer as he walks. It is carried at two heights a whole texel of
the map apart (5 px here, 4 from behind), down while a foot lands and takes the
weight: at any other the resize would draw it anew.

  front  The steps all came right, but the two in which a foot swings past came
         in each other's row. The body is let down over the legs where a foot
         lands, as it is from behind: the sheet has it a little up there (FRONT).
  back   There was no second step in it: the fifth and the sixth frame go
         backwards and the first is the stand. The arms and the legs of what
         there is, as drawn or turned left to right, under one trunk (BACK).
  side   The second and the sixth came in each other's place, the sixth with the
         arm of the other step, the seventh with the first step's legs (SIDE).

A villager keeps the number of his step when he turns (ui/Villagers.ts), so the
three begin with the same foot, his own left: on the right of the picture from
the front, on the left from behind, the far one to the right. To the left the
game mirrors the side, and there it is always the other.
"""

from __future__ import annotations

import sys
from pathlib import Path

import numpy as np

# run with -I, which leaves this folder out of the path
sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.dont_write_bytecode = True

from battle_cuts.rig import FEET, Pic, area, cut, moved, outlined, over, tidied, without
from walk_cells import INK, SRC, cuts_script, from_cell, write
from walk_people import (
    Points,
    Row,
    Step,
    at,
    cells,
    column,
    first,
    headed,
    let_down,
    lit,
    stepped,
)

FIRST = "farmer-walk.png"
AHEAD, ASIDE = (f"farmer-walk-{name}.png" for name in ("front", "side"))
WIDE, HIGH, GROUND = 252, 324, 312


def unspecked(pic: Pic) -> Pic:
    """`pic` with what its sheet's magenta left inside it in the outline's black."""
    r, g, b = (pic[..., i] for i in range(3))
    out = pic.copy()
    out[(np.minimum(r, b) - g > 0.09) & (pic[..., 3] > 0), :3] = INK
    return out


# ---- the front, on LARGE

FRONT_CHIN: Points = [
    (0, 0), (312, 0), (312, 221), (186, 221), (180, 224), (168, 229), (158, 231),
    (150, 231), (140, 229), (128, 224), (122, 221), (0, 221),
]  # fmt: skip
# A step's cell: how far its head is from the stand's, how far the body is let
# down over the legs, and the legs: all under the tunic's hem.
FRONT: list[tuple[int, tuple[int, int], int, Points]] = [
    (1, (-2, -6), 11, [
        (100, 298), (113, 299), (124, 304), (146, 306), (149, 303), (152, 298),
        (160, 294), (178, 294), (188, 301), (194, 303), (194, 370), (100, 370),
    ]),
    (2, (-3, -6), 11, [
        (100, 305), (122, 306), (146, 307), (151, 304), (155, 300), (166, 297),
        (181, 298), (190, 302), (195, 304), (195, 370), (100, 370),
    ]),
    (7, (-1, 0), 0, []),
    (5, (-2, -6), 11, [
        (206, 298), (193, 299), (182, 304), (160, 306), (157, 303), (154, 298),
        (146, 294), (128, 294), (118, 301), (112, 303), (112, 370), (206, 370),
    ]),
    (6, (-1, 0), 5, [
        (112, 303), (122, 305), (140, 307), (150, 309), (156, 312), (170, 312),
        (185, 310), (194, 307), (200, 308), (200, 370), (100, 370), (100, 305),
    ]),
    (3, (-2, 0), 0, []),
]  # fmt: skip
# Between the belt and a cuff, by cell: what is left there of a speck of the
# sheet's magenta, too pale for `unspecked`
FRONT_SPOTS: dict[int, Points] = {
    1: [(186, 265), (190, 265), (190, 270), (186, 270)],
    5: [(117, 265), (121, 265), (121, 269), (117, 269)],
    6: [(115, 272), (121, 272), (121, 281), (115, 281)],
}


def front(pack) -> list[Pic]:
    came = cells(pack, AHEAD, unspecked)
    for n, spot in FRONT_SPOTS.items():
        came[n][area(at(spot)), :3] = INK
    stand, chin = came[4], at(FRONT_CHIN)
    head = cut(stand, chin)
    out = [stand]
    for n, by, down, legs in FRONT:
        step = headed(came[n], head, chin, by)
        if legs:
            step = let_down(step, at(legs), down)
        out.append(tidied(step))
    return out


# ---- the back, on SMALL

# The arms are the fifth frame's, and the stand's where a foot swings past; the
# legs are cut with the hem, which rises with them.
BACK = Row(
    places=[(x, 473) for x in (118, 340, 557, 772, 987, 1202, 1418)],
    off=[(0, 0), (2, 0), (1, 0), (1, -1), (3, 0), (3, -1), (3, 0)],
    axis=100,
    trunk=[
        (0, 0), (200, 0), (200, 129), (124, 129), (121, 134), (121, 167), (79, 167),
        (79, 134), (76, 129), (0, 129),
    ],
    left=[
        (40, 138), (60, 138), (72, 132), (77, 131), (80, 134), (80, 164), (76, 172),
        (73, 182), (71, 187), (66, 192), (40, 192),
    ],
    right=[
        (160, 138), (140, 138), (128, 132), (123, 131), (120, 134), (120, 164),
        (125, 172), (129, 182), (131, 187), (136, 192), (160, 192),
    ],
    legs=[
        (80, 160), (120, 160), (127, 172), (131, 184), (131, 190), (150, 192),
        (150, 240), (50, 240), (50, 191), (72, 190), (73, 184), (77, 172),
    ],
    steps=[
        Step((4, True, -2), (5, False, 3), 4),
        Step((6, False, -2), (5, False, 0), 4),
        Step((5, False, -2), (0, False, 0), 0),
        Step((4, False, -2), (5, True, 3), 4),
        Step((2, False, 0), (5, True, 0), 4),
        Step((3, False, 1), (0, False, 0), 0),
    ],
    hand=[(118, 154), (160, 150), (160, 192), (118, 192)],
    # of the stand's hem, that comes with its left arm beside the legs' own
    slivers={
        (5, 0): [(77, 166), (80, 166), (77, 186), (71, 186), (72, 177), (75, 172)]
    },
)  # fmt: skip


# ---- the side, to the right, on LARGE

SIDE_CHIN: Points = [
    (0, 0), (312, 0), (312, 212), (204, 212), (194, 222), (184, 231), (168, 231),
    (150, 225), (132, 220), (122, 219), (0, 219),
]  # fmt: skip
# Where a cell's head goes from the stand's: across, where it was drawn, and down
# within 4 px of there, to be one of two heights
SIDE_HEAD = {1: (3, 5), 2: (5, 5), 3: (2, 0), 5: (4, 5), 7: (2, 0)}
# The first cell over its hem, let down 4 px onto the legs of the sixth: what
# this one has over them is the other step's.
OVER_HEM: Points = [
    (0, 0), (311, 0), (311, 300), (178, 300), (178, 308), (131, 308), (131, 292),
    (113, 292), (113, 306), (0, 306),
]  # fmt: skip
SIXTH_LEGS: Points = [
    (60, 284), (150, 284), (158, 313), (210, 313), (210, 370), (60, 370),
]  # fmt: skip
SIXTH_REST: Points = [(179, 305), (200, 303), (200, 322), (177, 322)]
# The seventh down to its hem, over the legs of the last frame to the left of
# the first sheet: mirrored, as large as these, the lifted one lit as a near one.
# That frame's place on the sheet, how many times as large, the column of its middle.
SEVENTH: Points = [
    (0, 0), (311, 0), (311, 304), (180, 304), (180, 302), (164, 302), (163, 306),
    (146, 306), (144, 309), (112, 309), (108, 306), (0, 306),
]  # fmt: skip
LAST, LAST_SIZE, LAST_AT = 27, 1.47, 136
LAST_LEGS: Points = [
    (112, 303), (180, 303), (180, 370), (96, 370), (96, 312), (106, 309),
]  # fmt: skip
LAST_LIFTED: Points = [
    (95, 303), (150, 303), (150, 326), (137, 330), (137, 370), (95, 370),
]  # fmt: skip


def side(pack) -> list[Pic]:
    came = cells(pack, ASIDE, unspecked)
    stand, chin = came[4], at(SIDE_CHIN)
    head = cut(stand, chin)
    sixth = over(
        cut(came[6], at(SIXTH_LEGS)), moved(cut(came[1], at(OVER_HEM)), by=(0, 4))
    )
    sixth = outlined(
        without(sixth, at(SIXTH_REST)),
        at([(163, 304), (200, 304), (200, 326), (163, 326)]),
        width=4,
    )

    rgba = pack["load"](SRC / FIRST, 1)
    own = pack["frames_of"](rgba, 28, 7)[LAST]
    ys, xs = np.where(own & (rgba[..., 3] >= 0.5))
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    cell = rgba[y0:y1, x0:x1].copy()
    cell[..., 3] *= own[y0:y1, x0:x1]
    last = unspecked(from_cell(cell, ((x1 - x0) // 2, y1 - y0 - 1)))
    last = moved(
        last,
        about=FEET,
        by=(column(LAST_AT) - FEET[0], 0),
        size=(-LAST_SIZE, LAST_SIZE),
    )
    legs = lit(cut(last, at(LAST_LEGS)), at(LAST_LIFTED), 1.22)
    seventh = over(legs, cut(came[7], at(SEVENTH)))

    steps = {5: came[5], 2: came[2], 7: seventh, 1: came[1], 6: sixth, 3: came[3]}
    # the sixth is the first over its hem
    at_head = SIDE_HEAD | {6: SIDE_HEAD[1]}
    return [stand, *(tidied(headed(steps[n], head, chin, at_head[n])) for n in steps)]


def main() -> None:
    pack = cuts_script().packer()
    back = stepped(first(pack, FIRST, BACK.places, unspecked), BACK)
    rows = [front(pack), back, side(pack)]
    write("farmer-walk-ways.png", rows, WIDE, HIGH, GROUND)


if __name__ == "__main__":
    main()
