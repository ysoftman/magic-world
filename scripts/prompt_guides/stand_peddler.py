"""Row 3 of the PEDDLER's standing guide (stand.py): he holds his potion up
beside his face, tips it to the one side and the other, and is pleased with it."""

from __future__ import annotations

import numpy as np

from .base import WHITE, WOOD
from .people import CLOTH_DARK, HAIR, Cell, Peddler
from .stand import ART, Arm, Pose, Stance


class Standing(Peddler):
    """His bottle can be tipped and the ends of his bandana's knot trail; from
    the side there is room for the near hand."""

    # a little farther out than on the walk, or the near hand of row 4 is on it
    grip_side = (58, -26)

    def thing(self, c: Cell, x: float, y: float) -> None:
        """The bottle of people.py, the potion level however it is tipped."""
        tilt = np.radians(c.pose.tilt) if isinstance(c, Stance) else 0.0
        x += -2 if c.view == "front" else 2

        # the cork and the neck, by half their width and how far over the hand
        for top, up, low, down, ink in ((4, 38, 4, 30, WOOD), (4, 31, 5, 20, WHITE)):
            edge = [(x - top, y - up), (x + top, y - up)]
            edge += [(x + low, y - down), (x - low, y - down)]
            c.d.shape(c.up(edge), ink)
        c.oval((x, y - 14), 11, 11, WHITE)
        # Up to 4 px over the middle, or the hand hides it. `c.d` turns all that
        # is drawn on it about the hand, so the level is turned back here
        brim = np.arcsin(4 / 10.5)
        round_ = np.linspace(-brim, np.pi + brim, 33) - tilt
        pool = [(x + 10.5 * np.cos(t), y - 14 + 10.5 * np.sin(t)) for t in round_]
        c.d.shape(c.up([(float(a), float(b)) for a, b in pool]), HAIR, 0)

    def knot(self, c: Cell, x: float, y: float, s: int) -> None:
        lag = ART * c.pose.lag if isinstance(c, Stance) else 0.0
        c.blob(
            [(x, y), (x + s * 9, y - 12 + lag), (x + s * 14, y - 4 + lag)], CLOTH_DARK
        )
        c.blob(
            [(x, y), (x + s * 14, y + 4 + lag), (x + s * 8, y + 14 + lag)], CLOTH_DARK
        )
        c.oval((x, y), 5, 5, CLOTH_DARK)


# under the bottle at the height of his eyes, the elbow at that of his chest
UP = Arm((-66, -65), (-52, -31))
AT_IT = (-5, 0)

ACT = [
    # at the height of his chin, the elbow bending at his side
    Pose(hold=Arm((-60, -38), (-46, -23))),
    # upright beside his face, his eyes on it
    Pose(hold=UP, gaze=AT_IT),
    # tipped at the wrist: away from him, and to him as far
    Pose(hold=UP, tilt=-32, gaze=AT_IT),
    Pose(hold=UP, tilt=32, gaze=AT_IT),
    # upright again: he is pleased
    Pose(hold=UP, eyes="half", mouth="smile"),
    # back by his chin, his eyes to the camera
    Pose(hold=Arm((-58, -36), (-45, -21)), mouth="smile"),
    # 2 art pixels over its rest
    Pose(hold=Arm((-55, -22), (-44, -25))),
]
WHO = Standing()
