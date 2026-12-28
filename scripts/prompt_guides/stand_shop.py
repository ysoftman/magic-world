"""Row 3 of the SHOP's standing guide (stand.py): she waves to a passer-by, from
the wrist, her hand beside her cheek."""

from __future__ import annotations

from collections.abc import Callable

import numpy as np

from .base import CLOTH, HAIR, HEAD, LIMB, Point, lit
from .people import Cell, Shop
from .stand import Arm, Pose

# the forearm of columns 2 to 5, upright: the hand alone tips, from its wrist
WRIST: Point = (42, -55)
FOREARM = Arm(WRIST, (45, -22))


class Standing(Shop):
    """What an arm that hangs hides in the walk: her sleeve goes on round the
    elbow to its cuff, and her hair is behind it down to the skirt."""

    def under(self, c: Cell) -> None:
        if c.view != "front":
            super().under(c)
            return
        c.both(
            [(0, -146), (26, -144), (46, -130), (55, -106), (53, -86), (61, -70)]
            + [(56, -54), (62, -36), (54, -20), (57, -4), (44, 2), (20, 0)],
            HAIR,
        )

    def sleeve(self, c: Cell, own: str, arm: list[Point]) -> None:
        shoulder, elbow, hand = arm
        half = (elbow[0] + hand[0]) / 2, (elbow[1] + hand[1]) / 2
        c.d.limb([shoulder, elbow, half], 14, CLOTH)
        super().sleeve(c, own, arm)


def waving(turn: float) -> Callable[[Cell], None]:
    """Her open hand on that wrist, the palm to the camera, the fingers straight
    and together, `turn` degrees clockwise from up. The thumb is on the side of
    her face whichever way it tips."""
    c, s = np.cos(np.radians(turn)), np.sin(np.radians(turn))

    def draw(cell: Cell) -> None:
        d, ink = cell.d, LIMB["L"][0]

        def on(x: float, up: float) -> Point:
            at = WRIST[0] + x * c + up * s, WRIST[1] + x * s - up * c
            return cell.up([(float(at[0]), float(at[1]))])[0]

        d.taper([on(-3, 4), on(-14, 12)], [7, 5.5], ink, 1.8)
        for x, up in ((-6.3, 24), (6.3, 23), (-2.1, 27), (2.1, 26.5)):
            d.taper([on(x, 8), on(x, up)], [5.5, 5], ink, 1.8)
        d.taper([on(0, 1), on(0, 10)], [17, 17.5], ink, 2)
        # the heel of it and the wrist are one
        d.taper([on(0, 0), on(0, 6)], [18.6, 17], ink, 0)
        d.oval(on(0, 7), 4.5, 4.5, lit(ink), 0)

    return draw


def lesser_smile(cell: Cell) -> None:
    """Half the smile of the wave, over the plain mouth of the pose."""
    x, y = -12.0, -62.0
    cell.d.stroke(cell.up([(x - 5, y), (x + 5, y)]), 4.5, HEAD)
    cell.fold([(x - 6, y - 2), (x, y + 0.5), (x + 6, y - 2)], 2.5)


ACT = [
    # up before the waist, the elbow at her side, the fingers loose
    Pose(free=Arm((21, -18), (40, -17), "half", 300)),
    # beside her cheek, straight up
    Pose(free=FOREARM, mouth="smile", extra=waving(0)),
    # the wave: away from her face, toward it, and away with the eyes shut
    Pose(free=FOREARM, mouth="smile", extra=waving(32)),
    Pose(free=FOREARM, mouth="smile", extra=waving(-32)),
    Pose(free=FOREARM, mouth="smile", eyes="smile", extra=waving(32)),
    # down before the chest, the palm to her
    Pose(free=Arm((26, -36), (42, -19), "half", 320), extra=lesser_smile),
    # a hand's width short of its rest
    Pose(free=Arm((47, -18), (44, -29))),
]
WHO = Standing()
