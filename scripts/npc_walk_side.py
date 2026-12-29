"""The rows to the left of npc-walk-sheets.py, which runs this: an NPC's stand
and six steps from the side, from the sheet of it that was handed over.

reads   art-src/sheets/npc-<id>-walk-side.png   4x2, the near foot first; the
        fourth and the eighth are the stand that was sent, not from the side
        art-src/sheets/npc-hunter.png           4x1, its first cell

Most came with the near foot ahead in both rows. So in the second half of a step
its legs are lit the other way about, the far one darker, the near arm comes
forward where it was behind, and what is missing is made of the legs of another
cell under the body of one (`Cells.step`). No stand came: it is a body whose
legs are closed over its near leg, twice. HUNTER's was refused: `hunter_side`
stands in for it.
"""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass

import numpy as np
from battle_cuts.rig import (
    FEET,
    Pic,
    area,
    cut,
    empty,
    moved,
    outlined,
    over,
    painted,
    tidied,
    without,
)
from walk_cells import INK, SRC, from_cell, inked
from walk_people import Points, at, cells, closed, lit

ALL = [0, 0, 640, 0, 640, 640, 0, 640]
# a gap in a figure of fewer px than this is no gap on a map: under two texels
SLIT = 60


def greened(pic: Pic) -> Pic:
    return inked(pic, SLIT)


def shifted(points: Points, by: tuple[int, int]) -> Points:
    return [(x + by[0], y + by[1]) for x, y in points]


# the legs of a cell, the one ahead first
Legs = dict[int, list[Points]]
Light = float | tuple[float, float, float]
# how light the far leg is of the near one
FAR = 0.76


@dataclass(frozen=True)
class Leg:
    """A leg of a cell, `light` times as light."""

    cell: int
    part: Points
    light: Light = 1
    by: tuple[int, int] = (0, 0)
    # so many rows of it are drawn on up under what it was cut from
    up: int = 8


@dataclass(frozen=True)
class Arm:
    """The near arm of a cell, swung `deg` forward about the shoulder, in the
    place of a body's own."""

    cell: int
    part: Points
    shoulder: tuple[int, int]
    deg: float
    own: Points
    by: tuple[int, int] = (0, 0)
    # what is before it, and of which cell
    before: tuple[int, Points] | None = None
    # what the body's own was over, each in its colour: the first is the edge
    bared: tuple[tuple[Points, tuple[int, int, int]], ...] = ()
    # where the body has no edge without its own
    edge: Points | None = None


@dataclass(frozen=True)
class Side:
    """A sheet from the side, by the px of its cells."""

    feet: tuple[int, int]
    # the box in which legs and body meet
    seam: tuple[int, int, int, int]
    steps: Callable[[Cells], list[Pic]]


@dataclass(frozen=True)
class Cells:
    """The cells that came and where he stands in them."""

    came: dict[int, Pic]
    feet: tuple[int, int]

    def part(self, n: int, points: Points) -> Pic:
        return cut(self.came[n], at(points, self.feet))

    def rest(self, n: int, *parts: Points) -> Pic:
        return without(self.came[n], *(at(p, self.feet) for p in parts))

    def leg(self, leg: Leg) -> Pic:
        pic = self.part(leg.cell, leg.part)
        if leg.up:
            pic = longer(pic, self.came[leg.cell], leg.up)
        if leg.light != 1:
            pic = lit(pic, ALL, np.array(leg.light, np.float32))
        return tidied(moved(pic, by=leg.by), 60)

    def step(self, n: int, legs: list[Points], down: int, *new: Leg) -> Pic:
        """The body of cell `n`, `down` lower without its `legs`, on `new` ones:
        the last is the nearest."""
        body = moved(tidied(self.rest(n, *legs), 120), by=(0, down))
        return tidied(over(*(self.leg(leg) for leg in new), body))

    def stand(self, n: int, legs: list[Points], down: int, near: Points) -> Pic:
        """On both feet: the `near` leg twice, the far one a little ahead."""
        far = Leg(n, near, FAR, (-9, -2))
        return self.step(n, legs, down, far, Leg(n, near))

    def armed(self, n: int, arm: Arm) -> Pic:
        rest = self.rest(n, arm.own)
        if arm.edge:
            rest = outlined(rest, at(arm.edge, self.feet), width=3)
        if arm.bared:
            shape = at(arm.bared[0][0], self.feet)
            cloth = empty()
            for part, colour in arm.bared:
                cloth = painted(cloth, at(part, self.feet), colour)
            rest = over(outlined(cut(cloth, shape), width=3), rest)
        own = moved(
            self.part(arm.cell, arm.part),
            arm.deg,
            about=at([arm.shoulder], self.feet),
            by=arm.by,
        )
        own[..., 3] = own[..., 3] > 0.5
        before = self.part(*arm.before) if arm.before else empty()
        seam = at(box(150, 200, 236, 330), self.feet)
        return closed(over(rest, tidied(own, 100), before), seam)

    def held(
        self, n: int, own: Points, of: int, arm: Points, by: tuple[int, int] = (0, 0)
    ) -> Pic:
        """Cell `n` with the far `arm` of cell `of`, and what it holds, in the
        place of its `own`: a thing held that went its own way from cell to
        cell trembled on a map."""
        rest = self.rest(n, own)
        rest = outlined(rest, at(shifted(own, (2, 0)), self.feet), width=3)
        return tidied(over(rest, moved(self.part(of, arm), by=by)))


def box(x0: int, y0: int, x1: int, y1: int) -> Points:
    return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]


def longer(leg: Pic, whole: Pic, up: int) -> Pic:
    """`leg` drawn on up where there is some of `whole` over it."""
    out = leg.copy()
    solid = leg[..., 3] > 0.5
    for x in np.flatnonzero(solid.any(axis=0)):
        top = np.flatnonzero(solid[:, x])[0]
        if (whole[top - 9 : top - 1, x, 3] > 0.5).all():
            out[top - up : top + 2, x] = leg[top + 2, x]
    return out


ARENA_SIDE: Legs = {
    2: [[(109, 323), (118, 308), (126, 322), (138, 324), (172, 316), (178, 318),
         (178, 322), (185, 324), (185, 378), (116, 378), (122, 345), (108, 334)]],
    3: [[(92, 316), (98, 310), (106, 306), (113, 298), (122, 298), (135, 319),
         (137, 322), (133, 330), (125, 340), (118, 370), (62, 370), (62, 328),
         (92, 322)],
        [(152, 320), (192, 302), (195, 318), (224, 322), (224, 378), (180, 378),
         (178, 345), (160, 335)]],
    5: [[(98, 322), (104, 315), (110, 308), (118, 297), (124, 303), (131, 322),
         (146, 324), (153, 328), (140, 340), (130, 352), (122, 378), (60, 378),
         (60, 335), (96, 328)],
        [(150, 323), (190, 308), (194, 320), (224, 324), (224, 378), (170, 378),
         (165, 345), (150, 330)]],
    6: [[(108, 322), (117, 308), (126, 322), (138, 323), (170, 316), (177, 317),
         (187, 322), (187, 378), (116, 378), (122, 345), (108, 334)]],
    7: [[(84, 308), (87, 294), (98, 293), (102, 298), (109, 302), (118, 299),
         (124, 303), (136, 319), (131, 328), (122, 338), (113, 362), (60, 362),
         (60, 328), (84, 322)],
        [(154, 319), (194, 303), (197, 320), (222, 324), (222, 378), (172, 378),
         (175, 345), (158, 330)]],
}  # fmt: skip
# the leg he stands on in the second and its boot; the thigh ahead in two strides
ARENA_LEG: Points = [
    (134, 324), (170, 317), (167, 330), (167, 341), (168, 352), (170, 378), (114, 378),
    (116, 356), (131, 352), (133, 340),
]  # fmt: skip
ARENA_BOOT: Points = [
    (133, 328), (166, 328), (167, 341), (168, 352), (170, 378), (114, 378), (116, 356),
    (131, 352),
]  # fmt: skip
ARENA_THIGH_3: Points = [
    (92, 316), (98, 310), (106, 306), (113, 298), (122, 298), (135, 319), (137, 322),
    (133, 330), (127, 334), (112, 329), (97, 320),
]  # fmt: skip
ARENA_THIGH_5: Points = [
    (98, 322), (104, 315), (110, 308), (118, 297), (124, 303), (131, 322), (146, 324),
    (153, 328), (136, 343), (118, 339), (104, 332),
]  # fmt: skip


def arena_side(c: Cells) -> list[Pic]:
    """Both rows are the same steps, and the third a stride again. The two in
    which a foot swings past are the second, the boots a little apart; those
    on one foot are made of its boot and the thighs of a stride."""
    legs = ARENA_SIDE
    near, planted = legs[3][1], (-32, 0)
    return [
        c.stand(2, legs[2], -6, ARENA_LEG),
        c.came[1],
        c.step(
            5, legs[5], 2, Leg(5, legs[5][1]), Leg(2, ARENA_BOOT, 1, planted, 0),
            Leg(5, ARENA_THIGH_5),
        ),
        c.step(2, legs[2], -6, Leg(2, legs[2][0])),
        c.step(7, legs[7], 6, Leg(3, legs[3][0], FAR, (0, 8), 3), Leg(3, near, 1, (0, 2))),
        c.step(
            3, legs[3], 6, Leg(2, ARENA_BOOT, FAR, planted, 0),
            Leg(3, ARENA_THIGH_3, FAR, (0, 5)), Leg(3, near, 1, (4, 2)),
        ),
        c.step(6, legs[6], -5, Leg(6, legs[6][0], FAR), Leg(3, near, 1.05, (-28, -8))),
    ]  # fmt: skip


SHOP_SIDE: Legs = {
    1: [[(106, 326), (116, 327), (137, 334), (134, 345), (122, 360), (120, 378),
         (64, 378), (64, 328), (100, 332)],
        [(182, 331), (200, 324), (210, 318), (232, 330), (232, 378), (176, 378),
         (178, 350), (188, 345), (180, 336)]],
    2: [[(104, 332), (109, 332), (118, 336), (135, 341), (135, 378), (74, 378),
         (74, 338), (104, 338)],
        [(180, 337), (192, 330), (205, 324), (232, 322), (232, 378), (184, 378),
         (188, 345)]],
    3: [[(133, 330), (160, 330), (160, 344), (174, 352), (174, 378), (112, 378),
         (112, 352), (132, 344)],
        [(164, 329), (184, 323), (200, 315), (206, 311), (216, 318), (216, 368),
         (176, 368), (176, 338), (166, 336)]],
    5: [[(103, 325), (112, 326), (133, 334), (130, 345), (122, 360), (120, 378),
         (64, 378), (64, 325), (98, 330)],
        [(180, 335), (200, 328), (212, 322), (236, 330), (236, 380), (180, 380),
         (182, 355), (196, 348), (186, 340)]],
    6: [[(113, 334), (140, 336), (142, 350), (144, 380), (82, 380), (82, 342),
         (111, 342)],
        [(180, 336), (195, 330), (206, 322), (212, 319), (234, 322), (234, 378),
         (190, 378), (192, 344)]],
    7: [[(108, 322), (125, 320), (140, 326), (160, 330), (182, 328), (186, 326),
         (188, 378), (126, 378), (126, 350), (134, 342)]],
}  # fmt: skip


def shop_side(c: Cells) -> list[Pic]:
    """The one whose rows came as they were asked for. The second is lower on
    its feet than the others: it has the body of the seventh."""
    legs = SHOP_SIDE
    second = c.step(
        7, legs[7], 6, Leg(2, legs[2][1], FAR, up=14), Leg(2, legs[2][0], 1.08, up=14)
    )
    return [
        c.stand(3, legs[3], 0, legs[3][0]),
        c.step(1, legs[1], 2, Leg(1, legs[1][1]), Leg(1, legs[1][0])),
        outlined(second, at(box(96, 322, 115, 343), c.feet), width=3),
        c.came[3],
        c.step(5, legs[5], 1, Leg(5, legs[5][0], FAR), Leg(5, legs[5][1])),
        c.step(6, legs[6], 1, Leg(6, legs[6][0], 0.8), Leg(6, legs[6][1], 1.1)),
        c.came[7],
    ]


PEDDLER_SIDE: Legs = {
    1: [[(100, 312), (108, 309), (122, 290), (131, 290), (143, 317), (152, 318),
         (158, 324), (142, 335), (130, 352), (122, 378), (60, 378), (60, 335),
         (98, 325)],
        [(156, 319), (180, 313), (199, 308), (201, 322), (232, 330), (232, 378),
         (180, 378), (182, 355), (176, 345), (160, 328)]],
    2: [[(98, 306), (112, 305), (120, 290), (124, 291), (133, 318), (150, 317),
         (149, 325), (146, 335), (146, 374), (88, 374), (88, 352), (100, 345)],
        [(154, 318), (180, 316), (204, 306), (206, 312), (232, 318), (232, 374),
         (190, 374), (190, 348), (178, 342), (160, 330), (150, 322)]],
    3: [[(112, 309), (119, 306), (121, 290), (126, 290), (134, 312), (146, 313),
         (152, 316), (165, 319), (177, 312), (180, 308), (182, 320), (200, 325),
         (200, 378), (118, 378), (122, 345), (112, 330)]],
    5: [[(98, 312), (106, 304), (116, 300), (124, 288), (133, 292), (145, 318),
         (153, 319), (140, 334), (130, 350), (122, 378), (60, 378), (60, 335),
         (98, 322)],
        [(156, 319), (182, 314), (203, 305), (207, 312), (238, 330), (238, 378),
         (186, 378), (188, 350), (176, 342), (160, 328)]],
}  # fmt: skip
PEDDLER_LEG: Points = [
    (135, 306), (180, 306), (180, 334), (176, 378), (118, 378), (122, 350), (136, 345),
]  # fmt: skip
# the legs without what the slit of the coat shows of them
PEDDLER_LOW: Legs = {
    1: [[(100, 312), (109, 308), (139, 311), (143, 317), (152, 318), (158, 324),
         (142, 335), (130, 352), (122, 378), (60, 378), (60, 335), (98, 325)],
        [(156, 319), (180, 313), (199, 308), (201, 322), (232, 330), (232, 378),
         (180, 378), (182, 355), (176, 345), (160, 328)]],
    3: [[(112, 309), (134, 310), (146, 313), (152, 316), (165, 319), (177, 312),
         (180, 308), (182, 320), (200, 325), (200, 378), (118, 378), (122, 345),
         (112, 330)]],
    5: [[(98, 312), (106, 305), (141, 311), (145, 318), (153, 319), (140, 334),
         (130, 350), (122, 378), (60, 378), (60, 335), (98, 322)],
        [(156, 319), (182, 314), (203, 305), (207, 312), (238, 330), (238, 378),
         (186, 378), (188, 350), (176, 342), (160, 328)]],
}  # fmt: skip
# the potion and the glove on it in the first
PEDDLER_POTION: Points = [
    (30, 185), (85, 185), (85, 215), (93, 236), (99, 243), (100, 280), (30, 280),
]  # fmt: skip


def peddler_side(c: Cells) -> list[Pic]:
    """The seventh came on the near foot, as the third: it is the third with the
    leg behind of the second. The potion is held as in the third."""
    legs, low = PEDDLER_SIDE, PEDDLER_LOW
    ahead_, behind = legs[2]
    c.came[1] = c.held(1, PEDDLER_POTION, 1, PEDDLER_POTION, (8, 7))
    return [
        c.stand(3, low[3], 0, PEDDLER_LEG),
        c.step(1, legs[1], 6, Leg(1, legs[1][1]), Leg(1, legs[1][0])),
        c.step(1, low[1], 6, Leg(2, behind, 0.8, (0, 4), 3), Leg(2, ahead_, 1, (0, 4))),
        c.came[3],
        c.step(5, legs[5], 6, Leg(5, legs[5][0], FAR), Leg(5, legs[5][1], 1.05)),
        c.step(5, low[5], 6, Leg(2, ahead_, FAR, (0, 4)), Leg(2, behind, 1.07, (0, 4), 3)),
        c.step(3, low[3], 0, Leg(3, legs[3][0], FAR), Leg(2, behind, 1.07, (-32, -2))),
    ]  # fmt: skip


BLACKSMITH_SIDE: Legs = {
    1: [[(118, 324), (127, 318), (155, 323), (163, 321), (174, 300), (184, 298),
         (213, 298), (214, 312), (242, 330), (242, 378), (92, 378), (92, 330),
         (116, 328)]],
    2: [[(112, 322), (122, 322), (150, 333), (158, 335), (156, 378), (98, 378),
         (98, 352), (114, 346)],
        [(180, 336), (196, 336), (198, 303), (225, 300), (226, 315), (260, 330),
         (260, 378), (212, 378), (214, 350), (200, 345)]],
    3: [[(122, 326), (135, 327), (165, 326), (170, 295), (179, 300), (180, 312),
         (192, 316), (196, 314), (197, 320), (212, 326), (212, 378), (130, 378),
         (133, 355), (142, 345), (140, 338)]],
    5: [[(110, 318), (118, 313), (143, 323), (151, 321), (160, 306), (172, 299),
         (196, 299), (182, 312), (172, 326), (158, 335), (146, 352), (128, 378),
         (74, 378), (74, 330), (100, 328)],
        [(197, 299), (213, 299), (214, 312), (254, 330), (254, 378), (200, 378),
         (204, 350), (196, 344), (180, 335), (173, 327), (183, 312)]],
    6: [[(112, 322), (122, 322), (150, 333), (158, 335), (156, 378), (98, 378),
         (98, 352), (114, 346)],
        [(174, 338), (194, 337), (194, 313), (204, 316), (226, 316), (232, 306),
         (264, 318), (264, 378), (208, 378), (196, 354), (174, 346)]],
}  # fmt: skip
BLACKSMITH_LEG: Points = [
    (148, 326), (165, 326), (170, 295), (179, 300), (180, 312), (190, 316), (189, 340),
    (192, 378), (130, 378), (133, 355), (146, 350),
]  # fmt: skip
BLACKSMITH_ARM = Arm(
    2,
    [
        (184, 203), (206, 203), (222, 222), (238, 240), (238, 262), (230, 284),
        (217, 300), (212, 318), (190, 318), (168, 304), (166, 285), (180, 268),
        (194, 264), (186, 262), (178, 245), (180, 225),
    ],
    (203, 212),
    16,
    [
        (202, 207), (236, 206), (246, 226), (264, 250), (274, 285), (264, 308),
        (234, 308), (216, 284), (218, 262), (205, 252), (206, 235),
    ],
    (0, -6),
)  # fmt: skip
# the far arm with the hammer in the third, and that of the first and the fifth
BLACKSMITH_HAMMER: Points = [
    (20, 140), (100, 140), (99, 214), (118, 218), (122, 226), (123, 240), (124, 285),
    (109, 285), (109, 330), (20, 330),
]  # fmt: skip
BLACKSMITH_OWN: Points = [
    (20, 140), (99, 140), (99, 214), (118, 218), (122, 226), (123, 240), (123, 285),
    (103, 285), (103, 330), (20, 330),
]  # fmt: skip


def blacksmith_side(c: Cells) -> list[Pic]:
    """All six came on the near foot, with that arm behind in the fifth. The
    hammer went two texels up in the strides: it is the third's."""
    legs = BLACKSMITH_SIDE
    ahead_, behind = legs[2]
    for n in (1, 5):
        c.came[n] = c.held(n, BLACKSMITH_OWN, 3, BLACKSMITH_HAMMER)
    c.came[9] = c.armed(5, BLACKSMITH_ARM)
    lighter = (1.28, 1.36, 1.1)
    return [
        c.stand(3, legs[3], 0, BLACKSMITH_LEG),
        c.step(1, legs[1], 6, Leg(1, legs[1][0])),
        c.step(6, legs[6], 2, Leg(2, behind, 0.88), Leg(2, ahead_)),
        c.came[3],
        c.step(9, legs[5], 6, Leg(5, legs[5][0], FAR), Leg(5, legs[5][1], lighter)),
        c.step(2, legs[2], 0, Leg(2, ahead_, FAR), Leg(2, behind, 1.18)),
        c.step(3, legs[3], 0, Leg(3, legs[3][0], FAR), Leg(2, behind, 1.18, (-42, -3))),
    ]


GAMBLER_SIDE: Legs = {
    1: [[(122, 304), (132, 306), (142, 312), (158, 314), (154, 322), (148, 330),
         (130, 350), (128, 372), (112, 394), (58, 394), (58, 348), (92, 345),
         (104, 326), (112, 320), (120, 316)],
        [(158, 314), (168, 314), (176, 318), (190, 332), (198, 331), (206, 332),
         (234, 345), (234, 394), (184, 394), (188, 365), (180, 352), (160, 335),
         (152, 328)]],
    2: [[(131, 311), (142, 313), (165, 314), (160, 325), (158, 340), (152, 356),
         (152, 394), (92, 394), (92, 375), (112, 365), (112, 345), (122, 330),
         (124, 318)],
        [(168, 314), (176, 318), (186, 330), (196, 333), (204, 332), (226, 345),
         (226, 388), (190, 388), (190, 360), (175, 350), (160, 338), (163, 322)]],
    5: [[(114, 306), (126, 306), (140, 312), (156, 314), (154, 322), (148, 330),
         (130, 350), (128, 372), (112, 394), (58, 394), (58, 348), (92, 345),
         (104, 326), (108, 314)],
        [(158, 314), (166, 314), (172, 318), (186, 332), (198, 331), (206, 332),
         (236, 345), (236, 394), (184, 394), (188, 365), (180, 352), (160, 335),
         (152, 328)]],
    6: [[(119, 312), (126, 311), (138, 311), (141, 317), (166, 318), (172, 320),
         (180, 332), (196, 336), (212, 338), (212, 394), (119, 394), (119, 375),
         (136, 362), (136, 350), (124, 335)]],
    7: [[(98, 312), (108, 304), (122, 304), (134, 308), (138, 316), (132, 325),
         (140, 335), (154, 350), (154, 368), (138, 380), (114, 380), (112, 360),
         (112, 342), (98, 330)],
        [(142, 315), (168, 316), (176, 318), (184, 332), (186, 340), (182, 350),
         (194, 356), (194, 394), (140, 394), (140, 378), (158, 368), (153, 345),
         (150, 330)]],
}  # fmt: skip
GAMBLER_LEG: Points = [
    (141, 317), (166, 318), (169, 330), (169, 350), (172, 394), (119, 394), (119, 378),
    (138, 364), (141, 340),
]  # fmt: skip
GAMBLER_SLEEVE: Points = [
    (160, 232), (186, 236), (198, 244), (210, 258), (222, 270), (224, 278), (212, 284),
    (213, 300), (204, 305), (188, 304), (184, 294), (174, 296), (166, 272), (158, 245),
]  # fmt: skip
# her own arm in the fifth and in the second, and the coat it was over
GAMBLER_ARMS: dict[int, tuple[Points, Points]] = {
    5: ([(162, 236), (188, 236), (200, 245), (232, 262), (230, 300), (196, 300),
         (184, 294), (178, 276), (166, 258)],
        [(160, 234), (196, 236), (214, 246), (230, 260), (240, 284), (240, 298),
         (230, 306), (180, 312), (158, 262)]),
    2: ([(162, 236), (188, 236), (200, 245), (226, 268), (238, 298), (216, 312),
         (196, 314), (184, 302), (176, 298), (166, 272)],
        [(160, 234), (196, 236), (214, 246), (230, 260), (240, 284), (238, 300),
         (214, 318), (186, 324), (158, 262)]),
}  # fmt: skip
# the short cape over the sleeve, the coat's lighter fold and the hair behind it
GAMBLER_CAPE: Points = [
    (110, 200), (196, 200), (196, 234), (150, 235), (140, 240), (120, 240),
]  # fmt: skip
GAMBLER_FOLD: Points = [(200, 244), (210, 248), (232, 300), (212, 310), (206, 284)]
GAMBLER_HAIR: Points = [(192, 236), (240, 256), (240, 284), (212, 276), (192, 252)]


def gambler_side(c: Cells) -> list[Pic]:
    """The fifth is the first again, that arm behind, and the sixth the third."""
    legs = GAMBLER_SIDE
    for new, n, deg in ((9, 5, 26), (10, 2, 14)):
        own, coat = GAMBLER_ARMS[n]
        bared = ((coat, (76, 40, 106)), (GAMBLER_FOLD, (112, 54, 132)))
        c.came[new] = c.armed(
            n,
            Arm(
                6, GAMBLER_SLEEVE, (174, 234), deg, own, (0, 0), (n, GAMBLER_CAPE),
                bared, GAMBLER_HAIR,
            ),
        )  # fmt: skip
    far, near = (0.78, 0.73, 0.8), (1.27, 1.38, 1.2)
    return [
        c.stand(6, legs[6], 0, GAMBLER_LEG),
        c.step(1, legs[1], 6, Leg(1, legs[1][1]), Leg(1, legs[1][0])),
        c.step(2, legs[2], 6, Leg(2, legs[2][1]), Leg(2, legs[2][0])),
        c.came[7],
        c.step(9, legs[5], 6, Leg(5, legs[5][0], far), Leg(5, legs[5][1], near)),
        c.step(10, legs[2], 6, Leg(2, legs[2][0], far), Leg(2, legs[2][1], near)),
        c.step(7, legs[7], 0, Leg(7, legs[7][1], far), Leg(7, legs[7][0], near, up=0)),
    ]


GUARD_SIDE: Legs = {
    1: [[(120, 312), (128, 309), (138, 307), (150, 296), (156, 296), (163, 314),
         (172, 321), (166, 330), (160, 345), (145, 362), (142, 380), (92, 380),
         (91, 350), (91, 338), (112, 336), (118, 326)],
        [(168, 322), (196, 320), (204, 316), (206, 322), (232, 330), (232, 380),
         (180, 380), (188, 356), (180, 346), (164, 338), (164, 330)]],
    2: [[(104, 318), (110, 313), (118, 313), (128, 314), (132, 322), (148, 325),
         (153, 330), (152, 345), (147, 376), (88, 376), (88, 358), (108, 348),
         (104, 335)],
        [(160, 324), (166, 312), (172, 318), (196, 321), (206, 317), (210, 322),
         (236, 326), (236, 376), (200, 376), (204, 352), (190, 348), (174, 342),
         (166, 334)]],
    3: [[(134, 326), (146, 325), (152, 316), (158, 318), (176, 322), (186, 316),
         (192, 320), (212, 326), (212, 378), (120, 378), (122, 360), (138, 350),
         (136, 338)]],
    5: [[(114, 318), (120, 311), (128, 308), (140, 304), (150, 294), (153, 296),
         (158, 312), (168, 320), (160, 332), (152, 346), (138, 364), (136, 380),
         (90, 380), (86, 352), (86, 338), (108, 336), (114, 330)],
        [(170, 321), (196, 320), (204, 316), (206, 322), (238, 334), (238, 380),
         (186, 380), (194, 354), (186, 346), (166, 338), (162, 330)]],
    6: [[(130, 330), (136, 322), (146, 318), (150, 312), (158, 318), (176, 322),
         (196, 319), (206, 316), (216, 322), (216, 380), (118, 380), (120, 362),
         (138, 352), (134, 340)]],
    7: [[(112, 324), (116, 314), (126, 316), (134, 322), (146, 321), (152, 312),
         (160, 318), (178, 322), (200, 318), (208, 316), (230, 322), (230, 380),
         (98, 380), (98, 355), (114, 348)]],
}  # fmt: skip
GUARD_LEG: Points = [
    (134, 326), (146, 325), (152, 316), (158, 318), (176, 322), (177, 378), (120, 378),
    (122, 360), (138, 350), (136, 338),
]  # fmt: skip
GUARD_FOREARM: Points = [
    (180, 250), (212, 248), (217, 262), (216, 277), (206, 294), (194, 314), (176, 314),
    (160, 302), (163, 286), (174, 284), (176, 262),
]  # fmt: skip
GUARD_SHOULDER: Points = [
    (156, 220), (166, 215), (190, 208), (212, 203), (224, 226), (224, 242), (213, 258),
    (182, 259), (170, 250), (157, 246),
]  # fmt: skip
# his own arm in the fifth and in the second
GUARD_ARMS: dict[int, Points] = {
    5: [(160, 217), (190, 209), (214, 203), (234, 222), (236, 238), (262, 280),
        (260, 306), (226, 308), (214, 292), (203, 282), (200, 260), (194, 257),
        (170, 252), (160, 240)],
    2: [(160, 217), (190, 209), (214, 203), (234, 222), (236, 238), (246, 256),
        (246, 290), (240, 316), (212, 314), (203, 298), (198, 262), (194, 257),
        (170, 252), (160, 240)],
}  # fmt: skip


def guard_side(c: Cells) -> list[Pic]:
    """The fifth is the first again and the sixth the third; the seventh came on
    the far foot, but on a brown leg."""
    legs = GUARD_SIDE
    ahead_, behind = legs[2]
    for new, n, deg in ((9, 5, 22), (10, 2, 8)):
        arm = Arm(
            6, GUARD_FOREARM, (196, 236), deg, GUARD_ARMS[n], before=(6, GUARD_SHOULDER)
        )
        c.came[new] = c.armed(n, arm)
    lighter = (1.25, 1.3, 1.32)
    return [
        c.stand(3, legs[3], 0, GUARD_LEG),
        c.step(1, legs[1], 6, Leg(1, legs[1][1]), Leg(1, legs[1][0])),
        c.step(2, legs[2], 6, Leg(2, behind, 0.8, (0, 2)), Leg(2, ahead_, 1.05, (0, 2))),
        c.came[3],
        c.step(9, legs[5], 6, Leg(5, legs[5][0], FAR), Leg(5, legs[5][1], lighter)),
        c.step(10, legs[2], 6, Leg(2, ahead_, FAR, (0, 2)), Leg(2, behind, 1.08, (0, 2))),
        c.step(7, legs[7], 0, Leg(3, GUARD_LEG, FAR), Leg(2, behind, 1.08, (-36, -2))),
    ]  # fmt: skip


ELDER_SIDE: Legs = {
    1: [[(98, 324), (110, 326), (125, 333), (133, 344), (125, 360), (118, 378),
         (60, 378), (60, 330), (72, 326), (90, 330)],
        [(204, 350), (215, 347), (236, 338), (250, 328), (262, 340), (262, 378),
         (200, 378), (200, 362), (212, 356)]],
    2: [[(112, 356), (130, 348), (137, 347), (178, 350), (178, 378), (110, 378)],
        [(219, 346), (235, 336), (250, 326), (262, 322), (262, 375), (218, 375)]],
    3: [[(100, 362), (116, 347), (126, 346), (164, 348), (166, 350), (166, 378),
         (98, 378)],
        [(200, 346), (215, 342), (238, 328), (250, 330), (250, 378), (198, 378)]],
    5: [[(98, 324), (110, 326), (125, 333), (133, 344), (125, 360), (118, 378),
         (60, 378), (60, 330), (72, 326), (90, 330)],
        [(204, 350), (215, 347), (236, 338), (250, 328), (262, 340), (262, 378),
         (200, 378), (200, 362), (212, 356)]],
    6: [[(112, 362), (130, 350), (137, 348), (178, 349), (180, 378), (112, 378)],
        [(204, 346), (220, 341), (236, 332), (246, 322), (250, 325), (250, 375),
         (204, 375)]],
    7: [[(102, 326), (112, 327), (128, 334), (138, 344), (130, 360), (124, 378),
         (66, 378), (66, 332), (78, 328), (96, 331)],
        [(196, 350), (212, 346), (235, 337), (247, 325), (256, 328), (256, 378),
         (192, 378)]],
}  # fmt: skip
# the staff's end, which the shoe ahead hides in the strides
ELDER_STAFF: Points = [(66, 310), (98, 310), (100, 376), (74, 376)]
# the near arm and all behind it
ELDER_BACK: Points = [
    (172, 190), (312, 190), (312, 303), (216, 303), (206, 300), (199, 301), (190, 294),
    (187, 300), (180, 309), (165, 308), (152, 300), (148, 290), (150, 278), (156, 271),
    (157, 263), (164, 256), (172, 244),
]  # fmt: skip


def elder_side(c: Cells) -> list[Pic]:
    """The first, the fifth and the seventh are the same stride, and the others
    on the near foot. The near arm is ahead in the sixth."""
    legs = ELDER_SIDE
    ahead_, behind = legs[2]
    lower = moved(c.came[5], by=(0, 6))
    back = at(ELDER_BACK, c.feet)
    c.came[9] = over(without(lower, back), cut(c.came[6], back))
    return [
        c.stand(3, legs[3], 0, legs[3][0]),
        c.step(1, legs[1], 6, Leg(1, legs[1][1], FAR), Leg(1, legs[1][0])),
        c.step(
            7, [*legs[7], box(60, 322, 94, 334)], 6, Leg(2, ELDER_STAFF, up=0),
            Leg(2, behind, 0.72, (-6, 0)), Leg(2, ahead_, 1, (-8, 0)),
        ),
        c.step(3, legs[3], 0, Leg(6, legs[6][1], 0.72, (-42, 0)), Leg(3, legs[3][0])),
        c.step(
            9, [shifted(p, (0, 6)) for p in legs[5]], 0,
            Leg(5, legs[5][0], FAR), Leg(5, legs[5][1]),
        ),
        c.step(2, legs[2], -1, Leg(2, ahead_, FAR), Leg(2, behind)),
        c.step(3, legs[3], 0, Leg(3, legs[3][0], FAR), Leg(6, legs[6][1], 1, (-42, 0))),
    ]  # fmt: skip


# by the px of npc-hunter.png: the leg on the left, whose boot points that way,
# its hip, and all there is of the two
HUNTER_FEET = (226, 643)
HUNTER_LEG: Points = [
    (176, 589), (197, 589), (199, 578), (217, 578), (217, 641), (157, 641), (157, 622),
    (168, 611), (173, 600),
]  # fmt: skip
HUNTER_HIP = (200, 572)
HUNTER_LEGS: Points = [
    (149, 594), (168, 594), (168, 572), (300, 572), (307, 594), (307, 646), (149, 646),
]  # fmt: skip
# the inside of the cape behind them, its edge first
HUNTER_LINING: list[tuple[Points, tuple[int, int, int]]] = [
    ([(144, 570), (309, 570), (309, 612), (144, 612)], (3, 3, 8)),
    ([(147, 570), (309, 570), (309, 606), (147, 606)], (46, 58, 38)),
]
# what is before them: all down to the belt, the tunic under it, the hand
# and the outside of the cape
HUNTER_BEFORE: list[Points] = [
    [(40, 200), (400, 200), (400, 560), (40, 560)],
    [(162, 555), (205, 555), (204, 574), (199, 590), (176, 590), (170, 584),
     (170, 574), (162, 570)],
    [(203, 555), (225, 555), (225, 577), (203, 577)],
    [(222, 555), (250, 555), (250, 590), (240, 596), (232, 588)],
    [(246, 555), (290, 555), (290, 584), (278, 601), (245, 601)],
    [(306, 555), (364, 555), (364, 640), (307, 640)],
]  # fmt: skip
HUNTER_BOW: Points = [
    (96, 555), (136, 555), (138, 575), (146, 592), (148, 625), (140, 642), (104, 642),
]  # fmt: skip
HUNTER_SEAM = (144, 556, 306, 646)


def purged(pic: Pic) -> Pic:
    """`inked` for a figure on magenta."""
    out = inked(pic, SLIT, 2)
    r, g, b = (out[..., i] for i in range(3))
    out[(np.minimum(r, b) > g + 0.1) & (out[..., 3] > 0), :3] = INK
    return out


def hunter_stand(pack: dict) -> Pic:
    rgba = pack["load"](SRC / "npc-hunter.png", 1)
    (x, y), half = HUNTER_FEET, 160
    cell = rgba[y - 390 : y + 10, x - half : x + half]
    return purged(tidied(from_cell(cell, (half, 390))))


def hunter_side(pack: dict) -> list[Pic]:
    """HUNTER's side was refused, and no sheet has his face from there: this
    stands in for it. It is the stand from the front, which is turned a little to
    the left, on two of its left leg, whose boot points that way."""
    stand, feet = hunter_stand(pack), HUNTER_FEET
    leg = cut(stand, at(HUNTER_LEG, feet))
    back = without(stand, at(HUNTER_LEGS, feet))
    lining = empty()
    for part, colour in HUNTER_LINING:
        lining = painted(lining, at(part, feet), colour)
    back = over(lining, back)
    front = cut(stand, *(at(p, feet) for p in HUNTER_BEFORE))
    bow = cut(stand, at(HUNTER_BOW, feet))

    def foot(x: int, deg: float, up: int = 0, *, far: bool = False) -> Pic:
        """The leg swung `deg` forward, its boot over the column `x` and so far up."""
        pic = moved(leg, deg, about=at([HUNTER_HIP], feet))
        pic[..., 3] = pic[..., 3] > 0.5
        ys, xs = np.where(pic[..., 3] > 0.5)
        low = ys.max()
        there = xs[ys > low - 24]
        ground = FEET[1] - (4 if far else 0) - up
        column = at([(x, 0)], feet)[0]
        by = (round(column - (there.min() + there.max()) / 2), round(ground - low))
        pic = moved(pic, by=by)
        return lit(pic, ALL, FAR) if far else pic

    def step(near: Pic, far: Pic, down: int) -> Pic:
        whole = over(
            moved(back, by=(0, down)), far, moved(bow, by=(0, down)), near,
            moved(front, by=(0, down)),
        )  # fmt: skip
        return tidied(closed(whole, at(box(*HUNTER_SEAM), feet)))

    lands, stands, past = (169, 31), (204, 0), (238, 0)
    leaves, lifts, swings = (270, -30), (258, -36, 12), (216, -14, 12)
    return [
        stand,
        step(foot(*lands), foot(*leaves, far=True), 6),
        step(foot(*stands), foot(*lifts, far=True), 6),
        step(foot(*past), foot(*swings, far=True), 0),
        step(foot(*leaves), foot(*lands, far=True), 6),
        step(foot(*lifts), foot(*stands, far=True), 6),
        step(foot(*swings), foot(*past, far=True), 0),
    ]


def glass(pic: Pic, neck: list[int]) -> Pic:
    """GAMBLER: the green the bottle's `neck` shows of the background, as glass."""
    out = pic.copy()
    r, g, b = (pic[..., i] for i in range(3))
    here = area(neck) & (g > np.maximum(r, b))
    light = pic[here, :3] @ np.array([0.299, 0.587, 0.114], np.float32)
    tint = np.array([0.88, 0.9, 1.06], np.float32)
    out[here, :3] = np.clip(light[:, None] * tint, 0, 1)
    out[here, 3] = 1
    return out


SIDE = {
    "arena": Side((145, 374), (90, 290, 210, 350), arena_side),
    "shop": Side((142, 374), (90, 300, 220, 345), shop_side),
    "peddler": Side((150, 374), (96, 280, 215, 345), peddler_side),
    "blacksmith": Side((163, 374), (100, 280, 235, 350), blacksmith_side),
    "gambler": Side((150, 391), (100, 295, 215, 345), gambler_side),
    "guard": Side((150, 374), (104, 285, 216, 345), guard_side),
    "elder": Side((145, 374), (92, 300, 250, 350), elder_side),
}


def from_the_side(pack: dict, who: str) -> list[Pic]:
    """The stand and the six steps to the left."""
    if who == "hunter":
        return hunter_side(pack)
    way = SIDE[who]
    neck = at(
        [(70, 220), (92, 220), (92, 234), (98, 243), (62, 243), (70, 234)], way.feet
    )

    def clean(pic: Pic) -> Pic:
        return greened(glass(pic, neck) if who == "gambler" else pic)

    came = cells(pack, f"npc-{who}-walk-side.png", clean, way.feet)
    seam = at(box(*way.seam), way.feet)
    return [closed(p, seam) for p in way.steps(Cells(came, way.feet))]
