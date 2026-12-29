"""The walk sheets of the NPCs who stand (src/npcWalk.ts), put together from
those of one way that were handed over.

    ~/.local/share/mise/installs/python/3.14/bin/python3 -I scripts/npc-walk-sheets.py [folder] [--only id,...]

reads   art-src/sheets/npc-<id>-walk-front.png  4x2, toward the camera, 340 px tall
        art-src/sheets/npc-<id>-walk-back.png   4x2, away from it, 301 to 305
        art-src/sheets/npc-<id>-walk-side.png   4x2, to the left, 331 to 337, GAMBLER 365
        art-src/sheets/npc-hunter.png           4x1, HUNTER's stand, 379
writes  art-src/sheets/npc-<id>-walk.png        7x3: a way a row (down, up, left),
        its stand and its six steps, on the background they came on

Into `folder` instead, to look at them. HUNTER has no side, which was refused as
his front was: his two rows go to a folder only.

Nothing is resized, so each way takes a ratio of its own in the packer
(`scales`): what makes its stand as tall on a map as the standing sheet's.

A cell came with the head and the trunk of its stand, moved. What is made anew is
the height they are carried at, one of two a texel of the map apart (6 px here
from the front and the side, 5 from behind), down while a foot lands and takes
the weight; and what did not come right:

  front  The two in which a foot swings past came in each other's row, or both
         on the same foot, but for ARENA's, and most of the first with the wrong
         foot ahead or none: it is the fifth's legs, turned left to right under
         the stand. In the second and the sixth the foot behind had come down to
         the ground: they are the stand with that boot lifted (`on_one`), or
         changed places. HUNTER's was refused: every step is made of his stand's
         boots.
  back   GUARD's boot is brown in two, BLACKSMITH's hand on the hammer gloved in
         four, and ELDER's staff ends in the air.
  side   npc_walk_side.py.

Every row begins with the same foot, his left: the one on the right from the
front, and from the side the near one.
"""

from __future__ import annotations

import sys
from collections.abc import Callable
from dataclasses import dataclass
from pathlib import Path

import numpy as np

# run with -I, which leaves this folder out of the path
sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.dont_write_bytecode = True

from battle_cuts.rig import (
    FEET,
    Pic,
    cut,
    empty,
    moved,
    outlined,
    over,
    painted,
    tidied,
    without,
)
from npc_walk_side import ALL, SIDE, SLIT, from_the_side, greened, shifted
from walk_cells import GREEN, INK, SRC, cuts_script, from_cell, inked, saved
from walk_people import Points, at, cells, closed, let_down, lit, turned

WIDE, HIGH, GROUND = 340, 404, 390
MAGENTA = (255, 0, 255)


def purged(pic: Pic) -> Pic:
    """`inked` for a figure on magenta."""
    out = inked(pic, SLIT, 2)
    r, g, b = (out[..., i] for i in range(3))
    out[(np.minimum(r, b) > g + 0.1) & (out[..., 3] > 0), :3] = INK
    return out


def mirrored(points: Points, axis: float) -> Points:
    return [(round(2 * axis - x), y) for x, y in points]


def raised(pic: Pic, up: int, *legs: list[int]) -> Pic:
    """`pic` with all but its `legs` so far up: what the hem bares of them is
    their top rows drawn out."""
    own = cut(pic, *legs)
    longer = own.copy()
    for x in np.flatnonzero((own[..., 3] > 0.5).any(axis=0)):
        top = np.flatnonzero(own[:, x, 3] > 0.5)[0]
        longer[top - up : top + up, x] = np.repeat(own[top : top + up, x], 2, axis=0)
    return over(longer, moved(without(pic, *legs), by=(0, -up)))


# ---- from behind


@dataclass(frozen=True)
class Back:
    """A sheet from behind, by the px of its cells."""

    # the column he is over and the ground
    feet: tuple[float, int]
    # how much lower the head came in the first step and the second than the stand's
    low: tuple[int, int]
    # the leg he stands on in the second, up into the black of the hem; the
    # sixth's is it turned left to right
    leg: Points
    # what is wrong in the cells, put right
    mend: Callable[[dict[int, Pic], tuple[int, int]], None] | None = None


def steel(came: dict[int, Pic], feet: tuple[int, int]) -> None:
    """GUARD: the boot he stands on in the sixth and the seventh is brown. It is
    the second's and the third's, turned left to right."""
    for n, of, boot, by in (
        (6, 2, [(106, 326), (156, 326), (157, 338), (160, 364), (104, 364)], 0),
        (7, 3, [(112, 326), (157, 326), (166, 340), (166, 366), (110, 366)], -4),
    ):
        there = turned(cut(came[of], at(boot, feet)), FEET[0] + 0.5)
        under = shifted(mirrored(boot, feet[0] + 0.5), (by, 0))
        rest = without(came[n], at(under, feet))
        came[n] = closed(over(rest, moved(there, by=(by, 0))), at(under, feet))


def bare(came: dict[int, Pic], feet: tuple[int, int]) -> None:
    """BLACKSMITH: the hand on the hammer is bare from the front and in half of
    these, gloved in the others."""
    box: Points = [(196, 222), (249, 222), (249, 263), (196, 263)]
    hand = cut(came[4], at(box, feet))
    for n, down in ((1, 5), (3, 0), (5, 5), (7, 0)):
        rest = without(came[n], at(shifted(box, (0, down)), feet))
        came[n] = over(rest, moved(hand, by=(0, down)))


def staff(came: dict[int, Pic], feet: tuple[int, int]) -> None:
    """ELDER: the staff ends 38 px over the ground, and stands on it from the
    front. Its shaft is drawn on down to there, and not as far as he walks."""
    for n, down in ((1, 5), (2, 9), (3, 0), (4, 0), (5, 5), (6, 9), (7, 0)):
        longer = 38 if n == 4 else 28
        end: Points = [(210, 310), (240, 310), (240, 345), (210, 345)]
        shaft: Points = [(210, 270), (240, 270), (240, 312), (210, 312)]
        foot = cut(came[n], at(shifted(end, (0, down)), feet))
        more = cut(came[n], at(shifted(shaft, (0, down)), feet))
        rest = without(came[n], at(shifted(end, (0, down)), feet))
        came[n] = over(rest, moved(more, by=(0, 38)), moved(foot, by=(0, longer)))
        # the shaft under the end
        below = down + longer + 330
        came[n] = without(
            came[n], at([(210, below), (240, below), (240, 416), (210, 416)], feet)
        )


BACK = {
    "guard": Back(
        (145.5, 362),
        (5, 9),
        [
            (105, 310), (142, 310), (142, 326), (151, 327), (152, 338), (157, 343),
            (157, 366), (106, 366), (110, 346), (112, 334), (104, 322),
        ],
        steel,
    ),
    "peddler": Back(
        (152.5, 362),
        (5, 9),
        [
            (113, 311), (144, 312), (150, 322), (150, 327), (158, 327), (159, 340),
            (165, 345), (165, 366), (112, 366), (112, 316),
        ],
    ),
    "blacksmith": Back(
        (139.5, 362),
        (5, 10),
        [
            (99, 301), (133, 301), (133, 316), (140, 325), (143, 327), (143, 338),
            (151, 345), (151, 366), (98, 366), (98, 304),
        ],
        bare,
    ),
    "arena": Back(
        (156, 363),
        (4, 9),
        [
            (115, 320), (147, 320), (152, 314), (153, 326), (161, 327), (162, 338),
            (168, 345), (168, 366), (118, 366), (114, 324),
        ],
    ),
    "elder": Back(
        (138, 363),
        (5, 9),
        [
            (105, 335), (130, 335), (134, 329), (146, 329), (147, 340), (150, 346),
            (150, 366), (101, 366), (104, 345),
        ],
        staff,
    ),
    "shop": Back(
        (155.5, 362),
        (5, 8),
        [
            (121, 327), (145, 327), (146, 321), (150, 321), (151, 327), (160, 327),
            (161, 338), (167, 345), (167, 366), (118, 366), (121, 340),
        ],
    ),
    "gambler": Back(
        (155.5, 362),
        (5, 9),
        [
            (119, 324), (146, 324), (149, 319), (152, 325), (160, 327), (160, 342),
            (166, 348), (166, 366), (120, 366), (122, 330),
        ],
    ),
    "hunter": Back(
        (150, 362),
        (4, 9),
        [
            (109, 321), (141, 321), (144, 319), (146, 326), (155, 327), (156, 337),
            (161, 345), (161, 366), (113, 366), (116, 334),
        ],
    ),
}  # fmt: skip
# how much lower the body is carried as a foot lands: a texel of the map
DOWN = 5


def from_behind(pack: dict, who: str) -> list[Pic]:
    way = BACK[who]
    feet = (int(way.feet[0]), way.feet[1])
    clean = purged if who == "hunter" else greened
    came = cells(pack, f"npc-{who}-walk-back.png", clean, feet)
    if way.mend:
        way.mend(came, feet)
    lands, stands = way.low
    legs = {2: way.leg, 6: mirrored(way.leg, way.feet[0])}
    out = [came[4]]
    for n in (1, 2, 3, 5, 6, 7):
        step = came[n]
        if n in (1, 5):
            step = moved(step, by=(0, DOWN - lands))
        elif n in (2, 6):
            # the foot he stands on came 2 px over the ground
            own = at(shifted(legs[n], (0, 2)), feet)
            step = raised(moved(step, by=(0, 2)), stands + 2 - DOWN, own)
        out.append(tidied(step))
    return out


# ---- toward the camera

# how much lower the body is carried as a foot lands
SINK = 6


@dataclass(frozen=True)
class Boots:
    """The boots of a stand, the one on the left and the one on the right, for
    the steps that are made of it."""

    feet: tuple[int, int]
    left: Points
    right: Points
    # how far a boot goes up as he stands on the other
    up: int
    # where what covers them ends: its edge is made outline
    hem: Points

    def part(self, stand: Pic, right: bool) -> Pic:
        return cut(stand, at(self.right if right else self.left, self.feet))

    def body(self, stand: Pic) -> Pic:
        return without(stand, at(self.left, self.feet), at(self.right, self.feet))


def middle(pic: Pic) -> tuple[float, float, float]:
    """The column in the middle of `pic`, its top and its lowest row."""
    ys, xs = np.where(pic[..., 3] > 0.5)
    return (xs.min() + xs.max()) / 2, ys.min(), ys.max()


def lifted(boot: Pic, small: float, dark: float, by: tuple[int, int]) -> Pic:
    """`boot` off the ground: further away, so smaller and darker."""
    x, _, low = middle(boot)
    return lit(moved(boot, about=(x, low), size=(small, small), by=by), ALL, dark)


def on_one(stand: Pic, boots: Boots, right: bool, *, past: bool = False) -> Pic:
    """The stand on its boot on the `right` or the left. `past`: the other swings
    by it, else it is still behind, and the body down on the one."""
    own, other = boots.part(stand, right), boots.part(stand, not right)
    # a boot further back in the stand is drawn over the ground: down to it
    own = over(own, moved(own, by=(0, round(FEET[1] - middle(own)[2]))))
    inward = 1 if right else -1
    if past:
        other = lifted(other, 0.94, 0.84, (6 * inward, -boots.up - 5))
        own = moved(own, by=(-5 * inward, 0))
    else:
        other = lifted(other, 0.9, 0.66, (3 * inward, -boots.up))
    body = moved(boots.body(stand), by=(0, 0 if past else SINK))
    step = outlined(over(other, own, body), at(boots.hem, boots.feet), width=3)
    return tidied(closed(step, at(boots.hem, boots.feet)))


def ahead(stand: Pic, boots: Boots, right: bool) -> Pic:
    """The stand with its boot on the `right` or the left put out toward us."""
    own, other = boots.part(stand, right), boots.part(stand, not right)
    x, top, low = middle(own)
    side = 1 if right else -1
    own = moved(own, -13 * side, about=(x, top), by=(10 * side, 0), size=(1.36, 1.36))
    own[..., 3] = own[..., 3] > 0.5
    own = moved(own, by=(0, round(low + 5 - middle(own)[2])))
    other = lifted(other, 0.86, 0.6, (0, -round(boots.up * 1.25)))
    step = over(other, own, moved(boots.body(stand), by=(0, SINK)))
    step = outlined(step, at(boots.hem, boots.feet), width=3)
    return tidied(closed(step, at(boots.hem, boots.feet)))


def came_front(pack: dict, who: str, feet: tuple[int, int]) -> dict[int, Pic]:
    return cells(pack, f"npc-{who}-walk-front.png", greened, feet)


GUARD = Boots(
    (157, 374),
    [(100, 332), (166, 332), (166, 380), (100, 380)],
    [(167, 334), (204, 334), (204, 342), (232, 342), (232, 380), (167, 380)],
    12,
    [(98, 326), (236, 326), (236, 352), (98, 352)],
)
# all of the stand but its legs, under the plates of the skirt
GUARD_LEGS: Points = [
    (100, 331), (168, 331), (168, 333), (200, 333), (210, 343), (232, 343),
    (232, 380), (100, 380),
]  # fmt: skip
# the legs of a step with the foot on the left ahead
GUARD_STEP: tuple[Points, Points] = (
    [(104, 313), (128, 316), (133, 335), (143, 345), (143, 385), (75, 385), (78, 341),
     (98, 337)],
    [(174, 339), (190, 334), (222, 322), (236, 330), (236, 385), (150, 385), (174, 360)],
)  # fmt: skip
GUARD_PAST: Points = [
    (118, 322), (150, 335), (163, 322), (192, 322), (208, 330), (212, 385),
    (130, 385), (118, 352),
]  # fmt: skip
GUARD_SEAM: Points = [(96, 312), (240, 312), (240, 350), (96, 350)]


def guard(pack: dict) -> list[Pic]:
    feet = GUARD.feet
    came = came_front(pack, "guard", feet)
    stand, seam = came[4], at(GUARD_SEAM, feet)
    above = without(stand, at(GUARD_LEGS, feet))
    step = turned(cut(came[1], *(at(p, feet) for p in GUARD_STEP)), FEET[0])
    first = outlined(over(step, moved(above, by=(0, SINK))), seam, width=3)
    past = turned(cut(came[7], at(GUARD_PAST, feet)), FEET[0])
    return [
        stand,
        closed(first, seam),
        on_one(stand, GUARD, right=True),
        moved(came[7], by=(1, -2)),
        guard_fifth(came[5], feet),
        on_one(stand, GUARD, right=False),
        closed(over(moved(past, by=(0, -2)), above), seam),
    ]


def guard_fifth(step: Pic, feet: tuple[int, int]) -> Pic:
    """It came 5 px lower than a foot that lands takes him."""
    legs = [at(shifted(p, (0, 3)), feet) for p in GUARD_STEP]
    return closed(moved(raised(step, 5, *legs), by=(2, 0)), at(GUARD_SEAM, feet))


PEDDLER = Boots(
    (143, 374),
    [(77, 332), (145, 332), (145, 380), (77, 380)],
    [(146, 333), (211, 333), (211, 380), (146, 380)],
    12,
    [(74, 326), (214, 326), (214, 346), (74, 346)],
)
# the legs of the fifth; the arm, the pouch and the pack of the first; the skirt
# as it hangs on the stand, and the pouch on its left that three cells lost
PEDDLER_LEGS: Points = [
    (60, 318), (80, 315), (103, 318), (116, 303), (119, 321), (135, 329), (153, 331),
    (166, 333), (196, 318), (207, 323), (214, 327), (230, 330), (230, 385), (60, 385),
]  # fmt: skip
PEDDLER_TOP: Points = [
    (0, 0), (311, 0), (311, 330), (207, 330), (207, 322), (168, 322), (168, 288),
    (0, 288),
]  # fmt: skip
PEDDLER_SKIRT: Points = [
    (70, 279), (172, 279), (172, 310), (181, 312), (181, 319), (168, 325), (157, 325),
    (153, 321), (110, 321), (92, 318), (88, 334), (72, 334),
]  # fmt: skip
PEDDLER_POUCH: Points = [(72, 303), (84, 309), (90, 322), (90, 334), (72, 334)]
PEDDLER_SEAM: Points = [(60, 280), (240, 280), (240, 350), (60, 350)]


def peddler(pack: dict) -> list[Pic]:
    feet = PEDDLER.feet
    came = came_front(pack, "peddler", feet)
    stand = came[4]
    first = over(
        turned(cut(came[5], at(PEDDLER_LEGS, feet)), FEET[0]),
        moved(cut(stand, at(PEDDLER_SKIRT, feet)), by=(0, 8)),
        cut(came[1], at(PEDDLER_TOP, feet)),
    )
    pouch = moved(cut(stand, at(PEDDLER_POUCH, feet)), by=(0, 1))
    past = {n: moved(over(pouch, came[n]), by=(0, -1)) for n in (3, 7)}
    return [
        stand,
        moved(closed(first, at(PEDDLER_SEAM, feet)), by=(0, -1)),
        on_one(stand, PEDDLER, right=True),
        past[7],
        moved(came[5], by=(0, -1)),
        on_one(stand, PEDDLER, right=False),
        past[3],
    ]


BLACKSMITH = Boots(
    (180, 373),
    [(112, 339), (182, 339), (182, 380), (112, 380)],
    [(183, 339), (252, 339), (252, 380), (183, 380)],
    10,
    [(112, 334), (252, 334), (252, 352), (112, 352)],
)
# the legs of the fifth, under the apron and behind it
BLACKSMITH_STEP: tuple[Points, Points] = (
    [(88, 342), (100, 335), (113, 327), (130, 330), (150, 337), (162, 344), (162, 380),
     (88, 380)],
    [(205, 344), (218, 341), (226, 331), (238, 316), (252, 316), (264, 330), (264, 376),
     (205, 376)],
)  # fmt: skip
# the boots of the two in which a foot swings past
BLACKSMITH_PAST: Points = [(113, 343), (232, 343), (232, 380), (113, 380)]
BLACKSMITH_SEAM: Points = [(96, 326), (270, 326), (270, 356), (96, 356)]


def blacksmith(pack: dict) -> list[Pic]:
    feet = BLACKSMITH.feet
    came = came_front(pack, "blacksmith", feet)
    stand, seam = came[4], at(BLACKSMITH_SEAM, feet)
    legs = turned(cut(came[5], *(at(p, feet) for p in BLACKSMITH_STEP)), FEET[0])
    first = over(legs, moved(BLACKSMITH.body(stand), by=(0, SINK)))

    def past(n: int) -> Pic:
        """It came as low as the steps before it: up, all but the boots."""
        own = at(shifted(BLACKSMITH_PAST, (0, -2)), feet)
        return tidied(let_down(moved(came[n], by=(0, -2)), own, -3))

    return [
        stand,
        closed(outlined(first, seam, width=3), seam),
        on_one(stand, BLACKSMITH, right=True),
        past(7),
        moved(came[5], by=(0, 1)),
        on_one(stand, BLACKSMITH, right=False),
        past(3),
    ]


# the boots of the first, which came as high as the stand
ARENA_BOOTS: tuple[Points, Points] = (
    [(98, 342), (118, 341), (147, 338), (147, 358), (98, 358)],
    [(161, 336), (176, 333), (186, 322), (200, 320), (206, 326), (214, 340), (220, 346),
     (222, 380), (166, 380), (164, 348)],
)  # fmt: skip
ARENA_SEAM: Points = [(96, 316), (224, 316), (224, 356), (96, 356)]


def arena(pack: dict) -> list[Pic]:
    feet = (149, 374)
    came = came_front(pack, "arena", feet)
    boots = [at(p, feet) for p in ARENA_BOOTS]
    first = over(
        cut(came[1], *boots), moved(without(came[1], *boots), by=(0, SINK - 1))
    )
    return [
        came[4],
        tidied(closed(first, at(ARENA_SEAM, feet))),
        came[2],
        moved(came[3], by=(0, -1)),
        came[5],
        came[6],
        moved(came[7], by=(0, -1)),
    ]


def sunk(pic: Pic, legs: Points, feet: tuple[int, int], down: int, by: int = 0) -> Pic:
    """`pic` moved `by` px down, and all of it but its `legs` `down` more."""
    own = at(shifted(legs, (0, by)), feet)
    return tidied(let_down(moved(pic, by=(0, by)), own, down))


# the legs under the skirt, by the cell
GAMBLER_LEGS: dict[int, Points] = {
    4: [(106, 350), (110, 343), (117, 337), (148, 337), (156, 332), (178, 334),
        (186, 342), (196, 352), (196, 380), (106, 380)],
    5: [(112, 350), (126, 347), (136, 338), (140, 330), (142, 326), (165, 330),
        (183, 337), (190, 338), (200, 345), (200, 382), (112, 382)],
    6: [(112, 349), (116, 347), (150, 346), (158, 342), (163, 334), (175, 334),
        (179, 346), (196, 351), (196, 375), (112, 375)],
    7: [(110, 344), (116, 338), (122, 336), (146, 336), (150, 331), (172, 332),
        (180, 340), (186, 345), (186, 382), (110, 382)],
}  # fmt: skip
GAMBLER_SEAM: Points = [(100, 325), (205, 325), (205, 356), (100, 356)]
# under the skirt where the turned leg does not reach it
GAMBLER_SHADE: Points = [(150, 336), (182, 336), (182, 349), (150, 349)]


def gambler(pack: dict) -> list[Pic]:
    """It came with the foot on the left ahead in the first two, down in the
    second, and the one on the right down in the last three."""
    feet = (147, 374)
    came = came_front(pack, "gambler", feet)
    stand, legs = came[4], GAMBLER_LEGS
    above = without(stand, at(legs[4], feet))
    ahead_, past = (
        moved(turned(cut(came[n], at(legs[n], feet)), FEET[0]), by=(0, -3))
        for n in (5, 7)
    )
    shade = painted(empty(), at(GAMBLER_SHADE, feet), (8, 5, 10))
    row = [
        stand,
        over(shade, ahead_, moved(above, by=(0, SINK))),
        sunk(came[6], legs[6], feet, -5, 5),
        sunk(came[7], legs[7], feet, 3, -3),
        sunk(came[5], legs[5], feet, 8, -3),
        came[2],
        over(past, above),
    ]
    return [tidied(closed(p, at(GAMBLER_SEAM, feet))) for p in row]


SHOP_LEGS: dict[int, Points] = {
    5: [(80, 336), (86, 332), (106, 332), (108, 322), (116, 322), (140, 334),
        (146, 341), (175, 343), (196, 338), (206, 328), (210, 332), (210, 380),
        (80, 380)],
    6: [(110, 345), (116, 340), (133, 336), (150, 341), (162, 342), (190, 337),
        (204, 330), (208, 335), (208, 380), (110, 380)],
}  # fmt: skip
# all of the fifth under the chin but the hair
SHOP_DRESS: Points = [
    (118, 210), (128, 207), (150, 213), (168, 204), (178, 207), (193, 205),
    (208, 222), (218, 238), (216, 250), (210, 262), (206, 283), (222, 296),
    (236, 311), (232, 325), (214, 338), (214, 380), (74, 380), (72, 309), (90, 297),
    (86, 276), (94, 262), (94, 240), (104, 222),
]  # fmt: skip
# the hair the dress was over, and a lock in it
SHOP_HAIR: list[tuple[Points, tuple[int, int, int]]] = [
    ([(92, 198), (206, 198), (222, 238), (222, 262), (212, 284), (96, 284),
      (84, 250)], (62, 36, 32)),
    ([(198, 212), (212, 232), (211, 258), (203, 274), (203, 250), (196, 230)],
     (88, 52, 42)),
]  # fmt: skip
SHOP_SEAM: Points = [(76, 318), (226, 318), (226, 350), (76, 350)]


def shop(pack: dict) -> list[Pic]:
    """The first came with both arms down: it is the fifth, turned left to right
    from the neck down."""
    feet = (146, 374)
    came = came_front(pack, "shop", feet)
    fifth = came[5]
    hair = empty()
    for lock, colour in SHOP_HAIR:
        hair = painted(hair, at(lock, feet), colour)
    dress = turned(cut(fifth, at(SHOP_DRESS, feet)), FEET[0])
    first = over(hair, without(fifth, at(SHOP_DRESS, feet)), dress)
    row = [
        sunk(first, mirrored(SHOP_LEGS[5], feet[0]), feet, 2, -1),
        came[2],
        moved(came[7], by=(0, -1)),
        sunk(fifth, SHOP_LEGS[5], feet, 2, -1),
        sunk(came[6], SHOP_LEGS[6], feet, 5),
        moved(came[3], by=(0, -1)),
    ]
    seam = at(SHOP_SEAM, feet)
    return [came[4], *(tidied(closed(p, seam)) for p in row)]


ELDER_LEGS: dict[int, Points] = {
    2: [(110, 350), (118, 347), (146, 347), (152, 355), (196, 356), (204, 349),
        (246, 347), (258, 355), (258, 380), (110, 380)],
    3: [(118, 348), (126, 346), (160, 348), (176, 346), (186, 334), (200, 328),
        (218, 328), (226, 336), (236, 344), (246, 350), (246, 380), (118, 380)],
    4: [(98, 362), (100, 352), (112, 345), (146, 346), (150, 353), (176, 355),
        (204, 353), (208, 347), (244, 344), (256, 350), (256, 380), (104, 380),
        (101, 372)],
    5: [(98, 338), (102, 333), (125, 332), (150, 342), (162, 350), (200, 354),
        (210, 348), (240, 346), (250, 350), (250, 380), (98, 380), (98, 350)],
    6: [(101, 352), (116, 347), (146, 347), (152, 355), (196, 356), (204, 349),
        (246, 347), (258, 355), (258, 380), (103, 380), (101, 366)],
    7: [(110, 352), (118, 347), (150, 349), (160, 350), (185, 346), (190, 342),
        (228, 344), (232, 348), (232, 380), (110, 380)],
}  # fmt: skip
ELDER_SEAM: Points = [(76, 325), (256, 325), (256, 360), (76, 360)]


def elder(pack: dict) -> list[Pic]:
    """The one in which his left swings past did not come: it is the seventh's
    feet turned under the stand."""
    feet = (176, 374)
    came = came_front(pack, "elder", feet)
    stand = came[4]
    # the staff was cut off flat 12 px over the ground in the steps
    foot = moved(
        cut(stand, at([(78, 340), (101, 340), (103, 378), (78, 378)], feet)),
        by=(-1, -8),
    )
    for n in (1, 2, 3, 5, 6, 7):
        # in the fifth the shoe is before it
        x = 97 if n == 5 else 102
        rest = without(came[n], at([(76, 342), (x, 342), (x, 366), (76, 366)], feet))
        came[n] = over(foot, rest) if n == 5 else over(rest, foot)
    above = without(
        stand,
        at(ELDER_LEGS[4], feet),
        at([(76, 342), (103, 342), (103, 380), (76, 380)], feet),
    )
    past = turned(cut(came[7], at(ELDER_LEGS[7], feet)), FEET[0])
    row = [
        sunk(came[3], ELDER_LEGS[3], feet, 4),
        sunk(came[2], ELDER_LEGS[2], feet, 3),
        over(moved(past, by=(0, -1)), above, foot),
        sunk(came[5], ELDER_LEGS[5], feet, 3),
        sunk(came[6], ELDER_LEGS[6], feet, 3),
        moved(came[7], by=(0, -1)),
    ]
    seam = at(ELDER_SEAM, feet)
    return [stand, *(tidied(closed(p, seam)) for p in row)]


# by the px of npc-hunter.png
HUNTER = Boots(
    (226, 643),
    [(155, 612), (223, 612), (223, 650), (155, 650)],
    [(229, 612), (287, 612), (287, 650), (229, 650)],
    10,
    [(155, 604), (296, 604), (296, 624), (155, 624)],
)


def hunter(pack: dict) -> list[Pic]:
    rgba = pack["load"](SRC / "npc-hunter.png", 1)
    (x, y), half = HUNTER.feet, 160
    cell = rgba[y - 390 : y + 10, x - half : x + half]
    stand = purged(tidied(from_cell(cell, (half, 390))))
    return [
        stand,
        ahead(stand, HUNTER, right=True),
        on_one(stand, HUNTER, right=True),
        on_one(stand, HUNTER, right=True, past=True),
        ahead(stand, HUNTER, right=False),
        on_one(stand, HUNTER, right=False),
        on_one(stand, HUNTER, right=False, past=True),
    ]


FRONT = {
    "guard": guard,
    "peddler": peddler,
    "blacksmith": blacksmith,
    "arena": arena,
    "gambler": gambler,
    "shop": shop,
    "elder": elder,
    "hunter": hunter,
}

# ---- together


# How far along the front goes, so that its stand is on a map where the standing
# sheet's idle is (npc-<id>.png as src/assets/sheets has it): it jumped up to
# 3.6 px there and back with every stroll. Within 0.3 px with these.
ALONG = {
    "guard": 3,
    "peddler": -13,
    "blacksmith": -1,
    "arena": -5,
    "elder": 21,
    "shop": -8,
    "gambler": -15,
}


def rows_of(pack: dict, who: str) -> list[list[Pic]]:
    """What there is of the three ways: down, up and left."""
    down = [moved(p, by=(ALONG.get(who, 0), 0)) for p in FRONT[who](pack)]
    rows = [down, from_behind(pack, who)]
    return [*rows, from_the_side(pack, who)] if who in SIDE else rows


def main() -> None:
    args = sys.argv[1:]
    folder = Path(args.pop(0)).resolve() if args and args[0] != "--only" else SRC
    only = args[1].split(",") if args[:1] == ["--only"] else list(BACK)
    pack = cuts_script().packer()
    for who in only:
        if who not in SIDE and folder == SRC:
            print(f"npc-{who}-walk.png: no side yet, only into a folder")
            continue
        ground = MAGENTA if who == "hunter" else GREEN
        file = str(folder / f"npc-{who}-walk.png")
        saved(file, rows_of(pack, who), WIDE, HIGH, GROUND, on=ground)


if __name__ == "__main__":
    main()
