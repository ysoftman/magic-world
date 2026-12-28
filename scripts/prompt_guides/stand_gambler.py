"""Row 3 of the GAMBLER's standing guide (stand.py): she flips a coin over her
open hand, catches it and winks."""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import replace

from .base import PAPER, WOOD, Point
from .people import CLOTH_DARK, PALE, Cell, Gambler
from .stand import Arm, Pose


class Standing(Gambler):
    """What the cards say of her that the walk's dummy has no need of."""

    def under(self, c: Cell) -> None:
        super().under(c)
        if c.view == "front":
            # no hair in the gap between the hat and its bent tip
            edge = [(-60, -130), (60, -130), (60, -101), (-60, -101)]
            c.d.shape(c.up([(float(x), float(y)) for x, y in edge]), PAPER, 0)

    def sleeve(self, c: Cell, own: str, arm: list[Point]) -> None:
        super().sleeve(c, own, arm)
        if c.view == "back" and own == "L":
            # the other arm's, bent before her, with this one: over the coat,
            # which that arm is behind, and half of its hand and its bottle
            c.blob(
                [(24, -46), (37, -38), (47, -25), (51, -8), (47, 3), (36, 0)]
                + [(28, -20)],
                CLOTH_DARK,
            )

    def head(self, c: Cell) -> None:
        # from the side the eye is clear of an open mouth
        super().head(replace(c, gaze=(0, -4)) if c.view == "side" else c)


def coin(y: float, thin: float = 1, turn: float = 0) -> Callable[[Cell], None]:
    """The coin over the open hand, its middle at `y`: 14 px wide with its
    outline, `thin` of that across when it is turned."""

    def draw(c: Cell) -> None:
        at = c.up([(36, y)])[0]
        c.d.oval(at, 5 * thin, 5, PALE, 2, turn)
        if thin == 1:
            # the ring on its face, or it is a ball
            c.d.oval(at, 3.4, 3.4, WOOD, 0)
            c.d.oval(at, 2.2, 2.2, PALE, 0)

    return draw


# where the hand waits for the coin, from its toss to its fall
OPEN = Arm((33, -19), (43, -13), "palm", -90)

ACT = [
    # a loose fist before the belt, the elbow at her side
    Pose(free=Arm((24, -9), (39, -18), "fist")),
    # open before the chest, the coin flat on the palm
    Pose(free=OPEN, gaze=(3, 4), extra=coin(-23, 0.45, 90)),
    # tossed, a hand's width over the hand
    Pose(free=OPEN, gaze=(4, 2), extra=coin(-49)),
    # at its highest, level with the mouth, nearly edge-on
    Pose(free=OPEN, gaze=(4, 1), extra=coin(-59, 0.4, 15)),
    # falling, just over the hand
    Pose(free=OPEN, gaze=(4, 3), extra=coin(-37)),
    # caught, the knuckles to the camera: the wink
    Pose(free=Arm((30, -25), (43, -14), "fist"), eyes=("open", "smile"), mouth="smile"),
    # a hand's width short of its rest
    Pose(free=Arm((37, -11), (41, -23), "half", 200)),
]
WHO = Standing()
