"""Row 3 of the HUNTER's standing guide (stand.py): he brings his bow before the
chest, leaning, draws the string a little with two fingers and lets it go."""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass, replace

import numpy as np

from .base import LIMB, LINE, Colour, Point
from .people import HIP, Cell, Hunter
from .stand import Arm, Moved, Pose, Stance

# The bow is as long as from the soles to the eyes: upright before the chest it
# hides an eye or the mouth. So its upper end leans to the LEFT, past the edge of
# the face. As it is here the drawn string is 4 px off the eye and 6 off the
# mouth; at 30 degrees it touches the eye.
CHEST, LEAN = Arm((-24, -12), (-46, -21)), -34
# half leaning, the hand before the shoulder; the elbow is out past the bow, which
# lies along the arm there
SHOULDER = Arm((-37, -11), (-54, -19))
# the string beside the hand on a bow that is upright, from that hand, and how
# far it is drawn: a hand's width
STRING, DRAWN = (9, -16), 18


@dataclass(frozen=True)
class Draw(Pose):
    """A pose with the string drawn."""


class Bent(Moved):
    """What the bow of people.py is drawn on when it is bent, before it is
    turned: its string, the only stroke of it, goes by `nock`."""

    def __init__(
        self, d: Moved, bend: Callable[[float, float], Point], nock: Point
    ) -> None:
        super().__init__(d, lambda x, y: d.move(*bend(x, y)))
        self.nock = nock

    def stroke(
        self, points: list[Point], wide: float = 2.5, colour: Colour = LINE
    ) -> None:
        super().stroke([points[0], self.nock, points[-1]], wide, colour)


class Standing(Hunter):
    # as low from the side as in row 1, where the bow's lower end is over the line:
    # the card has it never under. And clear of the nose
    grip_side = (68, -11)

    def thing(self, c: Cell, x: float, y: float) -> None:
        drawn = isinstance(c, Stance) and isinstance(c.pose, Draw)
        if not (drawn and isinstance(c.d, Moved)):
            # from behind its upper end is all behind the ear: a px of it past the
            # ear's edge is a dot there
            super().thing(c, x - 3 * (c.view == "back"), y)
            return
        # the string's middle, and half of it
        middle, half = HIP["stand"] + y - 9.5, 58.5

        def bend(a: float, b: float) -> Point:
            t = (b - middle) / half
            return a + 6 * t * t, b - 2 * t

        nock = c.up([(x + STRING[0] + DRAWN, y + STRING[1])])[0]
        super().thing(replace(c, d=Bent(c.d, bend, nock)), x, y)


def string(drawn: float) -> Point:
    """Where the fingers have the string of the leaning bow."""
    (x, y), turn = CHEST.hand, np.radians(LEAN)
    a, b = STRING[0] + drawn, STRING[1]
    c, s = float(np.cos(turn)), float(np.sin(turn))
    return x + a * c - b * s, y + a * s + b * c


def draws(at: Point, elbow: Point) -> Arm:
    """The arm whose fingers (`hooked`) have the string at `at`."""
    return Arm((at[0] + 17, at[1]), elbow, last=True)


def hooked(at: Point) -> Callable[[Cell], None]:
    def fingers(c: Cell) -> None:
        for down in (3.5, -3.5):
            ends = c.up([(at[0] + 13, at[1] + down), (at[0] - 1, at[1] + down)])
            c.d.taper(ends, [7, 6], LIMB["L"][0], 1.8)

    return fingers


TAKEN, PULLED = string(0), string(DRAWN)
ACT = [
    # the bow before the shoulder, half leaning; the other hand leaves his side
    Pose(
        free=Arm((35, -15), (45, -23), "half", 300),
        hold=SHOULDER,
        tilt=LEAN / 2,
        bent=1,
    ),
    # before the chest, two fingers on the string, his eyes on them
    Pose(
        free=draws(TAKEN, (41, -19)),
        hold=CHEST,
        tilt=LEAN,
        gaze=(-1, 4),
        bent=1,
        extra=hooked(TAKEN),
    ),
    # the string drawn, the elbow out; the eye on the bow's side shut
    Draw(
        free=draws(PULLED, (57, -34)),
        hold=CHEST,
        tilt=LEAN,
        eyes=("shut", "open"),
        gaze=(-2, 2),
        bent=1,
        extra=hooked(PULLED),
    ),
    # let go: the hand open beside the chest
    Pose(free=Arm((47, -30), (46, -11), "open", 25), hold=CHEST, tilt=LEAN, bent=1),
    # the head up, a smile; the hand before the belt
    Pose(
        free=Arm((24, -13), (41, -17), "half", 300),
        hold=CHEST,
        tilt=LEAN,
        mouth="smile",
    ),
    # the bow before the shoulder again, the other hand beside the belt
    Pose(
        free=Arm((31, -8), (42, -19), "half", 230),
        hold=SHOULDER,
        tilt=LEAN / 2,
    ),
    # almost upright, and both hands a little short of row 1
    Pose(
        free=Arm((36, -10), (42, -23)),
        hold=Arm((-52, -11), (-42, -25)),
        tilt=LEAN / 6,
    ),
]
WHO = Standing()
