"""Row 3 of the GUARD's standing guide (stand.py): he salutes, the flat hand at
the edge of his helmet, and nods."""

from __future__ import annotations

import numpy as np

from .base import LIMB, Point
from .people import DARK, Cell, Guard
from .stand import ART, Arm, Pose, Stance, share


class Standing(Guard):
    """His plume from the front too as IMAGE 1 has it: from the top of the helmet
    back over its side, its end beside the brow. The walk guide shows the root
    alone, which has no end to come behind in row 1, column 4."""

    def head(self, c: Cell) -> None:
        super().head(c)
        if c.view != "front":
            return
        lag = ART * c.pose.lag if isinstance(c, Stance) else 0

        def hung(points: list[Point]) -> list[Point]:
            return [(x, y + lag * share(x, 10, 50)) for x, y in points]

        over = [(-13, -130), (-13, -139), (-4, -146), (14, -146), (32, -142)]
        end = [(47, -132), (57, -114), (60, -94), (51, -105), (40, -119)]
        c.blob(hung([*over, *end, (25, -128), (6, -130)]), DARK)
        c.fold(hung([(2, -139), (26, -136), (44, -123), (55, -103)]))


def flat(
    hand: Point, elbow: Point, turn: float, eyes: str = "open", bent: float = 0
) -> Pose:
    """The hand of a salute: the palm down, so that the fingers, straight and
    together, are seen from their backs and the thumb lies along under them.
    `HANDS["flat"]` has its thumb up, the palm to the chest."""
    along = np.array([np.sin(np.radians(turn)), -np.cos(np.radians(turn))])
    under = np.array([along[1], -along[0]])

    def draw(c: Cell) -> None:
        root, ink = np.array(c.up([hand])[0]), LIMB["L"][0]

        def on(far: float, low: float) -> Point:
            x, y = root + far * along + low * under
            return float(x), float(y)

        c.d.taper([on(0, 6), on(14, 7)], [7, 5], ink, 1.8)
        c.d.taper([on(0, -1), on(22, -1)], [14, 9], ink, 2)
        for by in (-3.2, 0.8):
            c.d.stroke([on(11, by), on(21, by * 0.8)], 1.4)
        c.d.oval(on(0, 0), 9.5, 9.5, ink)

    return Pose(free=Arm(hand, elbow), eyes=eyes, bent=bent, extra=draw)


ACT = [
    # off his side, the elbow bending: the fist opens at the height of the belt
    Pose(free=Arm((37, -14), (49, -25), "half", -60)),
    # up before the chest plate, the elbow still low
    flat((18, -30), (43, -20), -70),
    # the salute: at the helmet's edge beside his eye, the elbow at the height of
    # the shoulder; the chin up
    flat((46, -80), (68, -45), -46, bent=-1),
    # held there in a nod, the hand down with the helmet
    flat((46, -67), (68, -38), -46, eyes="half", bent=2),
    # off the helmet, still flat
    flat((72, -60), (69, -32), -28),
    # down before the belt, the elbow at his side, the fingers closing
    Pose(free=Arm((17, -10), (39, -18), "half", 250)),
    # beside the hip plate, a hand's width short of its rest
    Pose(free=Arm((28, -1), (41, -19), "half", 200)),
]
WHO = Standing()
