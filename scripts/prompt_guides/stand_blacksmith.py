"""Row 3 of the BLACKSMITH's standing guide (stand.py): he lays the head of his
hammer in his open glove, twice, and nods at its weight."""

from __future__ import annotations

from dataclasses import replace

import numpy as np

from .base import RIM, WOOD, Colour, Point
from .people import Blacksmith, Cell
from .stand import Arm, Moved, Pose, Stance

APRON: Colour = (172, 186, 198)


class Paler(Moved):
    """Draws what is WOOD in the colour of the apron."""

    def shape(self, points: list[Point], colour: Colour, rim: float = RIM) -> None:
        super().shape(points, APRON if colour == WOOD else colour, rim)

    def limb(self, points: list[Point], wide: float, colour: Colour) -> None:
        super().limb(points, wide, APRON if colour == WOOD else colour)


class Standing(Blacksmith):
    """His glove and his hammer lie on the apron all through the act: it is
    paler than they are."""

    # from the side as low as from the front (`KEEPERS`)
    grip_side = (66, -12)

    def body(self, c: Cell) -> None:
        if isinstance(c.d, Moved):
            c = replace(c, d=Paler(c.d, c.d.move))
        super().body(c)

    def glove(self, c: Cell, own: str, arm: list[Point], r: float) -> None:
        # raised, its hand has fingers (`draw_hand`), and the ball of the walk
        # guide's would be a ring round them
        if not (isinstance(c, Stance) and c.pose.free):
            super().glove(c, own, arm, r)
            return
        _, (ax, ay), (bx, by) = arm
        long = float(np.hypot(ax - bx, ay - by))
        ends = [(bx + (ax - bx) * t, by + (ay - by) * t) for t in (8 / long, 14 / long)]
        c.d.limb(ends, 16, WOOD)


# where the glove waits for the hammer, and where the weight brings it
UNDER = Arm((19, -3), (42, -12), "palm", -90)
LADEN = Arm((19, 3), (43, -7), "palm", -90)
# the hammer in it, held out from an elbow that stands off
LAID = Arm((-29, -14), (-54, -29))
# his eyes on it
DOWN = (2, 3)

ACT = [
    # the glove on its way up; the hammer starts to tip, its grip in place
    Pose(
        free=Arm((27, -7), (41, -16), "palm", -90),
        hold=Arm((-58, -12), (-43, -24)),
        tilt=14,
    ),
    # slanted across the chest, a hand's width over the glove
    Pose(free=UNDER, hold=Arm((-25, -23), (-52, -31)), tilt=56, gaze=DOWN, bent=1),
    # in the glove, which sinks
    Pose(free=LADEN, hold=LAID, tilt=84, gaze=DOWN, bent=1),
    # half a hand's width over it
    Pose(free=UNDER, hold=Arm((-28, -23), (-54, -32)), tilt=70, gaze=DOWN, bent=1),
    # in it again, held: the nod
    Pose(
        free=replace(LADEN, hand=(23, 0), shape="grip", last=True),
        hold=LAID,
        tilt=84,
        eyes="half",
        bent=2,
    ),
    # back upright, the glove left open
    Pose(
        free=Arm((25, -8), (41, -15), "palm", -90),
        hold=Arm((-50, -9), (-45, -22)),
        tilt=36,
    ),
    # a hand's width short of its rest
    Pose(
        free=Arm((36, -7), (41, -22), "half", 200),
        hold=Arm((-57, -11), (-43, -23)),
        tilt=22,
    ),
]
WHO = Standing()
