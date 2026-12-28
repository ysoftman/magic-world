"""Row 3 of the ELDER's standing guide (stand.py): he strokes his beard, from
under the mouth to its tip, and nods."""

from __future__ import annotations

from .base import Point
from .people import CLOTH, CLOTH_DARK, Cell, Elder
from .stand import Arm, Pose


class Standing(Elder):
    """His wide sleeve hangs from the wrist of an arm that lies across him."""

    def sleeve(self, c: Cell, own: str, arm: list[Point]) -> None:
        _, (ax, ay), (bx, by) = arm
        if ax - bx < 25:
            super().sleeve(c, own, arm)
            return

        def on(t: float, down: float) -> Point:
            return ax + (bx - ax) * t, ay + (by - ay) * t + down

        # open at the wrist, its lower corner the lowest
        top, low = on(0.62, -9), on(0.6, 22)
        c.d.blob([on(-0.1, -7), top, low, on(0.3, 16), on(-0.15, 8)], CLOTH_DARK)
        c.d.limb([top, low], 3.5, CLOTH)


ACT = [
    # up before the belt, the palm to the chest, the fingers loose
    Pose(free=Arm((20, -17), (39, -15), "half", -80)),
    # round the top of the beard, under the mouth, the elbow out
    Pose(free=Arm((4, -46), (45, -34), "grip", -90)),
    # halfway down it
    Pose(free=Arm((1, -36), (43, -27), "grip", -90), eyes="half", bent=1),
    # at its tip, the elbow at his side: the nod
    Pose(free=Arm((-1, -24), (40, -19), "grip", -90), eyes="shut", bent=3),
    # let go: open beside the tip, the palm up
    Pose(free=Arm((18, -22), (39, -15), "palm", -90)),
    # beside the belt, the elbow opening
    Pose(free=Arm((29, -9), (42, -19), "half", 230)),
    # a hand's width short of its rest
    Pose(free=Arm((35, -13), (42, -25))),
]
WHO = Standing()
