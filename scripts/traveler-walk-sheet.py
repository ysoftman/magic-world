"""The traveler's walk sheet, put together from the three of one way each.

    ~/.local/share/mise/installs/python/3.14/bin/python3 -I scripts/traveler-walk-sheet.py [folder]

reads   art-src/sheets/traveler-walk-front.png  4x2, toward the camera, 301 px tall
        art-src/sheets/traveler-walk-back.png   4x2, away from it, 301
        art-src/sheets/traveler-walk-side.png   4x2, to the right, 302
writes  art-src/sheets/traveler-walk-ways.png   7x3: a way a row (down, up, right),
        its stand and its six steps (the first 21 names of pack-sheets.py WALK)
        with a folder, the sheet twice as large there too

All as they were handed over, on green, and drawn at one size: 7/36 in the
packer, 59 px tall on a map. (The first sheet, traveler-walk.png, is no part of
it.)

A row has one head and veil, its stand's: each drawing of them is a little off
the others, and they would shimmer as she walks. They are carried at two heights
a whole texel of the map apart (5 px here), down while a foot lands and takes
the weight: at any other the resize would draw them anew.

  front  The steps all came right, but the two in which a foot swings past came
         in each other's row (FRONT).
  back   Those two came as the step before them over again. The one here is made
         of the stand and the first step; the second and it are turned left to
         right for the other foot (BACK).
  side   In those two the shoes are the same as each other's, and so far back
         that they would slide: moved, and the near one lit, the far one not
         (SIDE).

The three begin with the same foot, as the farmer's do (farmer-walk-sheet.py).
"""

from __future__ import annotations

import sys
from pathlib import Path

# run with -I, which leaves this folder out of the path
sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.dont_write_bytecode = True

from battle_cuts.rig import FEET, Pic, cut, moved, over, tidied, without
from walk_cells import INK, cuts_script, inked, write
from walk_people import Points, at, cells, closed, column, headed, let_down, lit, turned

AHEAD, BEHIND, ASIDE = (
    f"traveler-walk-{name}.png" for name in ("front", "back", "side")
)
WIDE, HIGH, GROUND = 252, 324, 312

# ---- the front

# Under the veil's two ends and the chin, over the collar and the sleeves
FRONT_CHIN: Points = [
    (0, 0), (312, 0), (312, 226), (214, 226), (206, 222), (198, 218), (190, 208),
    (182, 206), (170, 209), (154, 210), (138, 209), (126, 206), (118, 208),
    (110, 218), (102, 222), (94, 226), (0, 226),
]  # fmt: skip
# A step's cell: how far its head is from the stand's, how far the body is let
# down over the shoes (or up, off them), and the shoes: all under the hem.
FRONT_FIRST: Points = [
    (118, 340), (142, 336), (149, 329), (154, 322), (161, 317), (175, 317),
    (181, 321), (185, 332), (188, 341), (188, 370), (118, 370),
]  # fmt: skip
FRONT_SECOND: Points = [
    (147, 331), (152, 326), (168, 326), (177, 331), (183, 337), (184, 345),
    (189, 349), (189, 370), (138, 370), (138, 349), (145, 344),
]  # fmt: skip
# the column the two feet's drawings are alike about
FRONT_AXIS = 155


def mirrored(points: Points, axis: int) -> Points:
    return [(2 * axis - x, y) for x, y in points]


FRONT: list[tuple[int, tuple[int, int], int, Points]] = [
    (1, (1, -1), 6, FRONT_FIRST),
    (2, (0, 11), -6, FRONT_SECOND),
    (7, (1, 0), 0, []),
    (5, (1, -1), 6, mirrored(FRONT_FIRST, FRONT_AXIS)),
    (6, (0, 11), -6, mirrored(FRONT_SECOND, FRONT_AXIS)),
    (3, (1, 0), 0, []),
]


def front(pack) -> list[Pic]:
    came = cells(pack, AHEAD, inked)
    stand, chin = came[4], at(FRONT_CHIN)
    head = cut(stand, chin)
    out = [stand]
    for n, by, down, shoes in FRONT:
        step = headed(came[n], head, chin, by)
        out.append(tidied(let_down(step, at(shoes), down) if shoes else step))
    return out


# ---- the back

# Under the veil's hem
VEIL: Points = [
    (0, 0), (312, 0), (312, 205), (246, 214), (222, 229), (205, 235), (180, 244),
    (156, 247), (132, 244), (107, 236), (90, 231), (66, 214), (0, 205),
]  # fmt: skip
# where the arms and the belt come out from under it
VEIL_SEAM: Points = [(70, 214), (242, 214), (242, 256), (70, 256)]
BACK_AXIS = 156
# The shoes of the first step and of the one on the other foot, under the hem
BACK_FIRST: Points = [
    (125, 331), (145, 329), (156, 322), (160, 314), (188, 314), (192, 330),
    (200, 334), (200, 370), (120, 370),
]  # fmt: skip
BACK_FOURTH: Points = [
    (187, 331), (167, 329), (156, 322), (152, 314), (124, 314), (120, 330),
    (112, 334), (112, 370), (192, 370),
]  # fmt: skip
# The step in which a foot swings past, from the top down: the stand's veil,
# arms and belt; the first step's robe, with the hem over the foot; the sole of
# that one's foot, smaller, for it is further up; the stand's other shoe, under
# her; and the dark under the hem.
PASSING_TOP: Points = [
    (0, 0), (311, 0), (311, 300), (218, 300), (214, 290), (203, 288), (196, 262),
    (192, 248), (122, 248), (122, 262), (112, 288), (104, 290), (96, 300), (0, 300),
]  # fmt: skip
PASSING_ROBE: Points = [
    (118, 240), (206, 240), (215, 280), (222, 300), (235, 312), (235, 336),
    (196, 336), (194, 318), (190, 313), (180, 310), (166, 311), (156, 318),
    (152, 326), (146, 330), (140, 334), (92, 334), (92, 300), (108, 280),
]  # fmt: skip
PASSING_SOLE: Points = [
    (153, 312), (190, 312), (196, 322), (196, 365), (152, 365), (152, 330),
]  # fmt: skip
PASSING_SHOE: Points = [
    (110, 335), (158, 335), (158, 353), (155, 359), (149, 365), (110, 365),
]  # fmt: skip
PASSING_DARK: Points = [(150, 308), (192, 308), (196, 334), (150, 334)]
PASSING_SEAM: Points = [(84, 226), (232, 226), (232, 342), (84, 342)]


def passing(stand: Pic, step: Pic) -> Pic:
    dark = moved(cut(step, at(PASSING_DARK)), by=(-3, 4))
    dark[dark[..., 3] > 0, :3] = INK
    sole = cut(step, at(PASSING_SOLE))
    about = (column(173), 312 + FEET[1] - 361)
    parts = [
        moved(cut(stand, at(PASSING_SHOE)), by=(12, 0)),
        dark,
        moved(sole, about=about, by=(-6, -3), size=(0.88, 0.88)),
        moved(cut(step, at(PASSING_ROBE)), by=(-3, 4)),
        cut(stand, at(PASSING_TOP)),
    ]
    return closed(over(*parts), at(PASSING_SEAM))


def back(pack) -> list[Pic]:
    came = cells(pack, BEHIND, inked)
    stand, veil = came[4], at(VEIL)
    head, axis = cut(stand, veil), column(BACK_AXIS)
    past = passing(stand, came[1])

    def other(step: Pic, by: tuple[int, int]) -> Pic:
        """The step on the other foot, without its veil: that is not turned."""
        return turned(without(step, [v + by[i % 2] for i, v in enumerate(veil)]), axis)

    # a step, how far its veil is from the stand's, how far the body is let
    # down over the shoes, and the shoes
    steps = [
        (came[1], (3, -2), 7, BACK_FIRST),
        (came[2], (2, 4), 1, []),
        (past, (0, 0), 0, []),
        (came[5], (3, -2), 7, BACK_FOURTH),
        (other(came[2], (2, 4)), (-2, 4), 1, []),
        (other(past, (0, 0)), (0, 0), 0, []),
    ]
    out = [stand]
    for step, by, down, shoes in steps:
        step = closed(headed(step, head, veil, by), at(VEIL_SEAM))
        out.append(tidied(let_down(step, at(shoes), down) if shoes else step))
    return out


# ---- the side, to the right

# Under the veil and the chin, over the collar and what hangs behind her
SIDE_CHIN: Points = [
    (0, 0), (312, 0), (312, 205), (226, 205), (213, 211), (200, 212), (188, 210),
    (172, 203), (162, 197), (152, 204), (144, 221), (138, 227), (104, 229),
    (92, 243), (78, 246), (0, 246),
]  # fmt: skip
SIDE_HEAD = {1: (3, -2), 2: (0, 2), 3: (3, 3), 5: (5, 1), 6: (3, 6), 7: (3, 3)}
# how far down a cell's head goes from the stand's
LOW = {1: 5, 2: 5, 3: 0, 5: 5, 6: 5, 7: 0}
# A cell's shoes, all under the hem
SIDE_SHOES: dict[int, Points] = {
    1: [(60, 300), (96, 300), (110, 314), (123, 325), (135, 334), (150, 337),
        (165, 336), (178, 329), (192, 323), (210, 322), (240, 318), (240, 380),
        (60, 380)],
    2: [(60, 334), (97, 334), (110, 338), (122, 344), (136, 348), (152, 348),
        (164, 344), (176, 339), (190, 335), (204, 334), (240, 334), (240, 380),
        (60, 380)],
    3: [(40, 336), (104, 336), (123, 340), (137, 344), (170, 344), (183, 339),
        (193, 333), (206, 326), (300, 326), (300, 380),
        (40, 380)],
    5: [(60, 312), (97, 312), (112, 324), (128, 333), (142, 341), (157, 345),
        (176, 344), (192, 339), (207, 334), (222, 330), (240, 330), (240, 380),
        (60, 380)],
    6: [(60, 326), (98, 326), (108, 322), (122, 329), (138, 340), (150, 347),
        (164, 351), (180, 351), (192, 345), (203, 340), (216, 338), (240, 338),
        (240, 380), (60, 380)],
    7: [(40, 333), (104, 333), (122, 334), (138, 341), (167, 341), (181, 335),
        (193, 328), (206, 326), (300, 326), (300, 380),
        (40, 380)],
}  # fmt: skip
# Of the two in which a foot swings past: the column between the shoes, how far
# the planted one goes and the lifted one, and how bright each is made. In the
# third the near foot is planted, in the seventh the far one.
SIDE_PAST = {3: (176, 18, -14, 1.2, 0.66), 7: (174, 16, -14, 0.62, 1.4)}
ALL: Points = [(0, 0), (312, 0), (312, 416), (0, 416)]
SIDE_SEAM: Points = [(100, 312), (236, 312), (236, 352), (100, 352)]


def past_side(pic: Pic, n: int) -> Pic:
    """The third or the seventh cell with its shoes where and as they should be."""
    between, on, off, planted_lit, lifted_lit = SIDE_PAST[n]
    under = at(SIDE_SHOES[n])
    shoes, robe = cut(pic, under), without(pic, under)
    left = at([(0, 0), (between, 0), (between, 416), (0, 416)])
    planted = lit(moved(cut(shoes, left), by=(on, 0)), at(ALL), planted_lit)
    lifted = lit(moved(without(shoes, left), by=(off, 0)), at(ALL), lifted_lit)
    # the near one before the far one
    pair = (lifted, planted) if n == 3 else (planted, lifted)
    up = LOW[n] - SIDE_HEAD[n][1]
    # the robe is lifted off them a little: what shows between is dark
    raised = [moved(shoe, by=(0, up)) for shoe in pair]
    return closed(over(*raised, *pair, moved(robe, by=(0, up))), at(SIDE_SEAM))


def side(pack) -> list[Pic]:
    came = cells(pack, ASIDE, inked)
    stand, chin = came[4], at(SIDE_CHIN)
    head = cut(stand, chin)
    out = [stand]
    for n in (5, 6, 7, 1, 2, 3):
        step = headed(came[n], head, chin, SIDE_HEAD[n])
        if n in SIDE_PAST:
            step = past_side(step, n)
        else:
            step = let_down(step, at(SIDE_SHOES[n]), LOW[n] - SIDE_HEAD[n][1])
        out.append(tidied(step))
    return out


def main() -> None:
    pack = cuts_script().packer()
    rows = [front(pack), back(pack), side(pack)]
    write("traveler-walk-ways.png", rows, WIDE, HIGH, GROUND)


if __name__ == "__main__":
    main()
