"""The battle guide of the SPIDER: the dummy of its map guide (spider.py) in the
twelve frames of its battle card (docs/sprite-prompts/cards/monsters.js
`spider`). Change the two together.

A table a frame and flat, as there: where the head, the chest and the abdomen
are, and the knee and the tip of every leg. The head and the abdomen each have
their own place, as the card has the one sink before the other. The outer legs
stand 3 px nearer than on the map, or the four stands would be 16 px too wide
for the canvas.
"""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass, field, replace

import numpy as np

from .base import (
    BODY,
    HAIR,
    HEAD,
    LINE,
    WHITE,
    Dummy,
    Figure,
    Moment,
    Point,
    curve,
)
from .battle import battle_guide, between, motion_guide
from .spider import FAR, NEAR, TOOTH, Leg, Spot, abdomen, paint_leg

MOUTH = (72, 62, 58)
# one art pixel of the card: the stand is about 40 of them tall
ART = 2.83


@dataclass(frozen=True)
class Tufts:
    """How they are moved from their place on the head, and how much longer."""

    x: float = 0
    up: float = 0
    long: float = 0


@dataclass(frozen=True)
class Pose:
    # x to the right and up from the line
    head: Spot
    chest: Spot
    abdomen: Spot
    # root, knee and tip of every leg, from the head back
    near: list[tuple[Spot, Spot, Spot]]
    far: list[tuple[Spot, Spot, Spot]]
    # degrees, its face up
    tilt: float = 0
    # the big eye farther from the viewer, the near one with the small one
    eyes: tuple[str, str] = ("open", "open")
    # how far its fangs are apart, and from a half on its mouth open
    bite: float = 0
    tufts: Tufts = field(default_factory=Tufts)


def rest(head: float, back: float, knees: float, tufts: float) -> Pose:
    """The stand with the head that much lower, the abdomen (`back`), the knees
    given outward by `knees`, the tufts by `tufts` over their place."""
    chest = (head + back) / 2

    def legs(table: list[Leg], last: float) -> list[tuple[Spot, Spot, Spot]]:
        out = []
        for n, leg in enumerate(table):
            (rx, ry), (kx, ky), (tx, ty) = leg.root, leg.knee, leg.tip
            # the outermost legs, nearer than on the map
            near = 3.0 if n == last else 0.0
            way = 1 if kx > rx else -1
            kx, tx = kx - way * near, tx - way * near
            knee = (kx + way * knees, ky - 0.5 * chest)
            out.append(((rx, ry - chest), knee, (tx, ty)))
        return out

    return Pose(
        head=(-36, 47 - head),
        chest=(-10, 45 - chest),
        abdomen=(20, 69 - back),
        near=legs(NEAR, 3),
        far=legs(FAR, 0),
        tufts=Tufts(up=tufts),
    )


POSES: dict[str, Pose] = {
    "idle": rest(0, 0, 0, 0),
    # the head goes first, both ways, the abdomen and the tufts after it
    "idle1": rest(1.5 * ART, 0.4 * ART, 1.5, ART),
    "idle2": rest(3 * ART, 3 * ART, 3, 0),
    "idle3": rest(1.5 * ART, 2.6 * ART, 1.5, -ART),
    "charge": Pose(
        head=(-26, 74),
        chest=(-2, 58),
        abdomen=(34, 57),
        tilt=14,
        near=[
            ((-4, 62), (2, 126), (-33, 112)),
            ((4, 48), (18, 72), (8, 0)),
            ((10, 46), (46, 70), (44, 0)),
            ((16, 46), (66, 70), (77, 1)),
        ],
        far=[
            ((-22, 78), (-52, 128), (-84, 112)),
            ((-16, 62), (-48, 82), (-54, 14)),
            ((-10, 60), (-24, 84), (-14, 14)),
            ((10, 50), (62, 88), (70, 13)),
        ],
        tufts=Tufts(x=2),
    ),
    # off the ground, its lowest tip well over the line
    "lunge": Pose(
        head=(-40, 53),
        chest=(-12, 52),
        abdomen=(28, 66),
        tilt=-4,
        near=[
            ((-12, 56), (-26, 98), (-74, 80)),
            ((-2, 46), (12, 44), (-14, 14)),
            ((6, 46), (30, 42), (12, 12)),
            ((14, 50), (56, 58), (84, 20)),
        ],
        far=[
            ((-24, 62), (-52, 110), (-92, 96)),
            ((-14, 48), (-18, 34), (-38, 16)),
            ((4, 44), (44, 38), (34, 18)),
            ((12, 54), (62, 74), (88, 38)),
        ],
        bite=0.4,
        tufts=Tufts(x=5, up=-1),
    ),
    "attack": Pose(
        head=(-46, 38),
        chest=(-14, 54),
        abdomen=(24, 90),
        tilt=-10,
        near=[
            ((-10, 56), (-14, 88), (-30, 0)),
            ((0, 54), (14, 72), (8, 0)),
            ((8, 58), (42, 78), (40, 0)),
            ((14, 62), (62, 86), (76, 0)),
        ],
        far=[
            ((-26, 58), (-62, 92), (-88, 5)),
            ((-16, 60), (-36, 98), (-8, 13)),
            ((0, 60), (24, 60), (24, 14)),
            ((12, 66), (62, 106), (66, 13)),
        ],
        bite=1,
        tufts=Tufts(x=2, up=1),
    ),
    "recover": Pose(
        head=(-22, 31),
        chest=(0, 38),
        abdomen=(26, 54),
        near=[
            ((0, 46), (-46, 82), (-62, 0)),
            ((4, 40), (12, 78), (2, 0)),
            ((10, 40), (40, 88), (28, 0)),
            ((16, 42), (63, 86), (52, 0)),
        ],
        far=[
            ((-14, 48), (-64, 90), (-86, 7)),
            ((-10, 48), (-30, 98), (-34, 12)),
            ((-4, 48), (-6, 102), (14, 14)),
            ((12, 48), (59, 104), (65, 13)),
        ],
        tufts=Tufts(up=2),
    ),
    "hurt": Pose(
        head=(-12, 37),
        chest=(10, 40),
        abdomen=(42, 55),
        tilt=9,
        near=[
            ((8, 54), (-55, 81), (-38, 0)),
            ((8, 42), (18, 70), (12, 0)),
            ((14, 42), (52, 78), (46, 0)),
            ((20, 44), (80, 78), (78, 0)),
        ],
        far=[
            ((-6, 52), (-76, 82), (-57, 8)),
            ((-4, 54), (-26, 96), (-22, 13)),
            ((2, 54), (2, 100), (-2, 14)),
            ((20, 48), (74, 94), (66, 12)),
        ],
        eyes=("shut", "shut"),
        tufts=Tufts(x=-4),
    ),
    "reel": Pose(
        head=(-46, 55),
        chest=(-14, 54),
        abdomen=(28, 73),
        tilt=-9,
        near=[
            ((-6, 52), (-10, 80), (-28, 0)),
            ((0, 48), (18, 74), (6, 0)),
            ((8, 48), (52, 74), (58, 3)),
            ((14, 52), (70, 78), (84, 0)),
        ],
        far=[
            ((-28, 58), (-70, 102), (-92, 58)),
            ((-24, 62), (-56, 98), (-70, 12)),
            ((-14, 60), (-24, 100), (-10, 14)),
            ((12, 58), (62, 98), (68, 14)),
        ],
        eyes=("open", "shut"),
        tufts=Tufts(x=4),
    ),
    "gather": Pose(
        head=(-24, 30),
        chest=(-4, 32),
        abdomen=(20, 45),
        near=[
            ((0, 40), (4, 88), (-4, 0)),
            ((4, 38), (22, 98), (14, 0)),
            ((10, 38), (44, 100), (32, 0)),
            ((16, 40), (66, 90), (50, 0)),
        ],
        far=[
            ((-18, 42), (-60, 86), (-54, 7)),
            ((-14, 46), (-40, 100), (-38, 12)),
            ((-8, 46), (-14, 106), (-16, 13)),
            ((14, 46), (56, 108), (66, 12)),
        ],
    ),
    "rage": Pose(
        head=(-28, 76),
        chest=(-4, 64),
        abdomen=(30, 86),
        tilt=10,
        near=[
            ((-4, 72), (6, 124), (34, 156)),
            ((2, 58), (12, 80), (-4, 0)),
            ((10, 58), (44, 82), (40, 0)),
            ((16, 62), (68, 84), (78, 0)),
        ],
        far=[
            ((-24, 82), (-58, 112), (-82, 152)),
            ((-20, 66), (-52, 92), (-66, 12)),
            ((-12, 62), (-28, 92), (-28, 14)),
            ((14, 60), (64, 104), (70, 13)),
        ],
        eyes=("glare", "glare"),
        bite=1,
        tufts=Tufts(up=1, long=9),
    ),
}

# The near front leg goes from one side of the face to the other between some of
# them: it is lifted over the head there, as a mix takes it across the eyes.
POSES = between(
    POSES,
    {
        # the front pair just off the ground, feeling for the hero
        "ready": Pose(
            head=(-40, 50),
            chest=(-13, 48),
            abdomen=(18, 71),
            tilt=3,
            near=[
                ((-3, 43), (-4, 86), (-19, 24)),
                ((1, 43), (20, 73), (16, 0)),
                ((7, 44), (45, 73), (48, 0)),
                ((12, 48), (63, 77), (77, 1)),
            ],
            far=[
                ((-26, 51), (-74, 94), (-94, 42)),
                ((-21, 57), (-49, 92), (-60, 15)),
                ((-13, 57), (-24, 97), (-4, 15)),
                ((8, 52), (57, 95), (70, 13)),
            ],
            bite=0.3,
            tufts=Tufts(up=2),
        ),
        "ready2": Pose(
            head=(-42, 44),
            chest=(-14, 42),
            abdomen=(17, 65),
            near=[
                ((-4, 37), (-3, 77), (-19, 10)),
                ((0, 37), (23, 70), (16, 0)),
                ((6, 39), (48, 70), (48, 0)),
                ((11, 43), (66, 74), (77, 1)),
            ],
            far=[
                ((-28, 45), (-78, 86), (-95, 28)),
                ((-23, 51), (-52, 88), (-60, 15)),
                ((-15, 51), (-27, 93), (-4, 15)),
                ((7, 47), (60, 92), (70, 13)),
            ],
            bite=0.3,
            tufts=Tufts(up=4),
        ),
        "draw": Pose(
            head=(-31, 61),
            chest=(-6, 52),
            abdomen=(27, 63),
            tilt=7,
            near=[
                ((-2, 52), (6, 112), (-9, 62)),
                ((4, 44), (20, 72), (12, 0)),
                ((10, 44), (46, 71), (46, 0)),
                ((15, 46), (65, 73), (77, 1)),
            ],
            far=[
                ((-22, 63), (-60, 104), (-84, 64)),
                ((-17, 58), (-48, 86), (-57, 14)),
                ((-10, 57), (-23, 90), (-9, 14)),
                ((10, 50), (60, 91), (70, 13)),
            ],
        ),
        # reared the furthest, the front pair cocked over it
        "coil": Pose(
            head=(-17, 80),
            chest=(5, 58),
            abdomen=(39, 51),
            tilt=22,
            near=[
                ((3, 66), (17, 130), (-12, 144)),
                ((8, 48), (22, 74), (8, 0)),
                ((14, 45), (50, 72), (44, 0)),
                ((20, 44), (71, 72), (77, 1)),
            ],
            far=[
                ((-14, 86), (-34, 138), (-68, 146)),
                ((-10, 64), (-46, 84), (-54, 14)),
                ((-4, 61), (-18, 84), (-14, 14)),
                ((14, 49), (66, 90), (70, 13)),
            ],
            tufts=Tufts(x=5),
        ),
        # the hind legs straightening on the ground behind it
        "push": Pose(
            head=(-34, 65),
            chest=(-7, 56),
            abdomen=(30, 61),
            tilt=5,
            near=[
                ((-8, 60), (-12, 116), (-54, 99)),
                ((1, 48), (18, 68), (2, 0)),
                ((8, 47), (42, 66), (36, 0)),
                ((15, 48), (64, 64), (86, 0)),
            ],
            far=[
                ((-23, 70), (-52, 121), (-90, 106)),
                ((-15, 56), (-44, 79), (-52, 14)),
                ((-6, 54), (-20, 84), (-14, 14)),
                ((11, 52), (62, 82), (80, 14)),
            ],
            bite=0.2,
            tufts=Tufts(x=4),
        ),
        "swing": Pose(
            head=(-44, 46),
            chest=(-13, 53),
            abdomen=(26, 79),
            tilt=-8,
            near=[
                ((-11, 56), (-12, 110), (-51, 73)),
                ((-1, 50), (14, 62), (-6, 0)),
                ((7, 52), (38, 64), (28, 0)),
                ((14, 56), (60, 74), (82, 0)),
            ],
            far=[
                ((-25, 60), (-62, 108), (-96, 52)),
                ((-15, 54), (-36, 90), (-24, 14)),
                ((2, 52), (30, 52), (14, 14)),
                ((12, 60), (62, 92), (78, 14)),
            ],
            bite=0.8,
            tufts=Tufts(x=4),
        ),
        "follow": Pose(
            head=(-44, 30),
            chest=(-10, 45),
            abdomen=(25, 73),
            tilt=-6,
            near=[
                ((-5, 50), (-7, 86), (-21, 0)),
                ((2, 47), (14, 76), (6, 0)),
                ((9, 49), (41, 84), (36, 0)),
                ((15, 52), (62, 86), (68, 0)),
            ],
            far=[
                ((-20, 53), (-64, 90), (-88, 6)),
                ((-13, 54), (-34, 98), (-20, 13)),
                ((-2, 54), (10, 84), (20, 14)),
                ((12, 57), (61, 105), (66, 13)),
            ],
            bite=0.4,
            tufts=Tufts(x=2, up=3),
        ),
        "settle": Pose(
            head=(-23, 30),
            chest=(-2, 35),
            abdomen=(23, 49),
            near=[
                ((0, 43), (6, 108), (-31, 68)),
                ((4, 39), (17, 88), (8, 0)),
                ((10, 39), (42, 94), (30, 0)),
                ((16, 41), (64, 88), (51, 0)),
            ],
            far=[
                ((-16, 45), (-62, 88), (-70, 7)),
                ((-12, 47), (-35, 99), (-36, 12)),
                ((-6, 47), (-17, 106), (-3, 14)),
                ((13, 47), (58, 106), (66, 12)),
            ],
            tufts=Tufts(up=1),
        ),
        "flung": Pose(
            head=(-10, 43),
            chest=(14, 43),
            abdomen=(46, 53),
            tilt=17,
            near=[
                ((8, 54), (-6, 112), (-47, 92)),
                ((12, 44), (23, 72), (14, 0)),
                ((16, 43), (54, 78), (46, 0)),
                ((22, 44), (81, 78), (78, 0)),
            ],
            far=[
                ((-4, 56), (-68, 92), (-86, 38)),
                ((-3, 56), (-26, 96), (-28, 13)),
                ((3, 55), (8, 102), (-3, 14)),
                ((20, 48), (74, 94), (66, 12)),
            ],
            eyes=("shut", "shut"),
            tufts=Tufts(x=-5),
        ),
        "blink": replace(POSES["idle"], eyes=("shut", "shut")),
    },
)


def eye(d: Dummy, at: Point, r: float, look: str) -> None:
    x, y = at
    if look == "shut":
        dip = 2.5 if r > 3 else 0
        d.stroke([(x - r, y), (x, y + dip), (x + r, y)], 3)
        return
    d.oval((x, y), r, 1.2 * r, LINE, 0)
    if look == "glare" and r > 3:
        lid = [(x - 1.3 * r, y - 0.2 * r), (x + 1.3 * r, y - 1.1 * r)]
        lid += [(x + 1.3 * r, y - 1.6 * r), (x - 1.3 * r, y - 1.6 * r)]
        d.shape(lid, HEAD, 0)
        d.stroke(lid[:2], 3)


def head(d: Dummy, p: Pose) -> None:
    """The map guide's, with a mouth, an eye apart from the other and tufts that
    come after it."""
    x, y = p.head[0], -p.head[1]
    c, s = float(np.cos(np.radians(p.tilt))), float(np.sin(np.radians(p.tilt)))

    def on(a: float, b: float) -> Point:
        # to the right and up on the head
        return x + a * c + b * s, y + a * s - b * c

    for at in (-6.0, 10.0):
        tip = (at + 4 + p.tufts.x, 25 + p.tufts.up + p.tufts.long)
        d.shape([on(at - 5, 13), on(*tip), on(at + 5, 13)], HAIR)
    # shut, the fangs come out from under the chin, open they are in the mouth
    wide = p.bite >= 0.5
    if wide:
        d.oval((x, y), 22, 20.5, HEAD)
        lips = [(-15.0, -10.0), (-5.5, -8.0), (4.0, -10.0), (2.0, -22.0)]
        d.blob([on(*q) for q in [*lips, (-5.5, -26.0), (-13.0, -22.0)]], MOUTH, 2)
    for at, out in ((-13.0, -4 * p.bite), (2.0, 4 * p.bite)):
        root = -11 if wide else -14
        hook = [on(at, root), on(at + out, root - 7), on(at + 0.4 * out, root - 15)]
        d.taper([(q[0], q[1]) for q in curve([*hook], False, 4)], TOOTH, WHITE, 2)
    if not wide:
        d.oval((x, y), 22, 20.5, HEAD)
    # over an open mouth the eyes are a little higher
    up = 1.5 if wide else -3.0
    eye(d, on(-13, up), 5.4, p.eyes[0])
    eye(d, on(2, up), 5.4, p.eyes[1])
    eye(d, on(13, up + 7), 2.6, p.eyes[1])


def spider(view: str, m: Moment) -> Figure:
    f = Figure(view)
    p = POSES[m.name]
    for own, table, like in (("L", p.near, NEAR), ("R", p.far, FAR)):
        for nth, (root, knee, tip) in enumerate(table):
            leg = Leg(root, knee, tip, like[nth].size, own == "R")
            depth = [0, 3, 2, 1][nth] - (50 if own == "R" else 0)
            f.paint(depth, lambda d, own=own, leg=leg: paint_leg(d, own, leg))
    f.paint(-12, lambda d: abdomen(d, p.abdomen, 35.5, 40.5, (3, 2), 1))
    f.paint(-11, lambda d: d.oval((p.chest[0], -p.chest[1]), 25, 16.5, BODY))
    f.paint(-10, lambda d: head(d, p))
    return f


# its second sheet's, the frames between (battle.py MOTION)
MOTIONS: dict[str, Callable[[], np.ndarray]] = {
    "spider": lambda: motion_guide("spider", spider)
}
GUIDES: dict[str, Callable[[], np.ndarray]] = {
    "spider": lambda: battle_guide("spider", spider)
}
