# ruff: noqa: N999
"""GOLDEN SLIME: the SLIME's cuts (_jelly.py drops) out of its own sheet."""

from __future__ import annotations

from dataclasses import replace

from ._jelly import DROP, Skin, drops, skin
from .drawn import Between
from .rig import Pic

BETWEEN = Between(
    "golden-slime-between.png",
    0.76,
    {
        "coilA": (0, 1, 130, 0.94),
        "coilB": (0, 2, 105, 0.96),
        "attackA": (1, 1, 120, 0.97, 16),
        "attackB": (1, 2, 123, 0.96),
    },
)

# fmt: off
# where its rim is held, off the --grid pictures: the tip, the notch behind it,
# its right end, where it leaves the ground right and left, its left end
RIM = {
    "idle": [(360, 338), (359, 376), (424, 500), (375, 552), (265, 552), (212, 495)],
    "idle2": [(355, 372), (356, 405), (428, 505), (375, 552), (262, 552), (216, 505)],
    "charge": [(345, 398), (345, 426), (440, 510), (380, 552), (258, 552), (203, 510)],
    "attack": [(340, 352), (325, 378), (430, 550), (380, 522), (205, 492), (165, 445)],
    "hurt": [(340, 370), (340, 398), (425, 500), (385, 552), (260, 552), (216, 480)],
}
EYES = {
    "idle": [[227, 442, 316, 442, 316, 506, 227, 506]],
    "idle2": [[228, 460, 316, 460, 316, 522, 228, 522]],
    "charge": [[215, 468, 304, 468, 304, 528, 215, 528]],
    "attack": [[175, 456, 175, 424, 182, 420, 184, 409, 200, 405, 200, 396, 254, 396, 254, 456]],
    "hurt": [[222, 454, 320, 454, 320, 508, 222, 508]],
}
# the shine, the middle of the body, and the left and the right of the edge its
# shade has there: where that is told, a push bends it to one slope
WITHIN = {
    "idle": [(270, 420), (330, 490), (285, 524), (375, 466)],
    "idle2": [(273, 444), (330, 500), (280, 523), (375, 482)],
    "charge": [(258, 454), (330, 505), (270, 527), (375, 487)],
    "attack": [(221, 392), (300, 455), (242, 485), (370, 465)],
    "hurt": [(258, 438), (325, 490), (270, 530), (382, 477)],
}
# its shut eyes: middle, row, squares across
LIDS = ((242, 478, 5), (297, 478, 5))
# the beads it sheds as it strikes (attack)
BEADS = [[395, 394, 455, 394, 455, 460, 485, 460, 485, 536, 446, 536, 446, 500, 424, 496, 424, 460, 395, 452]]
# fmt: on


def skins(poses: dict[str, Pic]) -> dict[str, Skin]:
    parts = {
        n: skin(poses[n], EYES[n], RIM[n], DROP, WITHIN[n], dot=6, rim=1) for n in RIM
    }
    return {n: replace(s, calm=True) for n, s in parts.items()}


def cuts(poses: dict[str, Pic]) -> dict[str, Pic]:
    return drops(skins(poses), poses, LIDS, BEADS)
