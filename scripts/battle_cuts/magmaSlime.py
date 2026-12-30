# ruff: noqa: N999
"""MAGMA SLIME: the SLIME's cuts (_jelly.py drops) out of its own sheet."""

from __future__ import annotations

from ._jelly import DROP, Skin, drops, skin
from .drawn import Between
from .rig import Pic

BETWEEN = Between(
    "magma-slime-between.png",
    0.76,
    {
        "coilA": (0, 1, 135, 0.93),
        "coilB": (0, 2, 110, 0.93),
        "attackA": (1, 1, 112, 1),
        "attackB": (1, 2, 115, 1),
    },
)

# fmt: off
# where its rim is held, off the --grid pictures: the tip, the notch behind it,
# its right end, where it leaves the ground right and left, its left end
RIM = {
    "idle": [(350, 345), (352, 372), (428, 480), (370, 552), (262, 552), (210, 490)],
    "idle2": [(335, 362), (340, 390), (434, 505), (375, 552), (260, 552), (208, 500)],
    "charge": [(325, 390), (330, 415), (445, 512), (380, 552), (255, 552), (198, 510)],
    "attack": [(285, 345), (278, 375), (448, 550), (370, 530), (215, 510), (158, 440)],
    "hurt": [(345, 355), (342, 385), (434, 495), (385, 552), (262, 552), (212, 480)],
}
EYES = {
    "idle": [[222, 440, 312, 440, 312, 502, 222, 502]],
    "idle2": [[220, 456, 306, 456, 306, 518, 220, 518]],
    "charge": [[212, 470, 298, 470, 298, 532, 212, 532]],
    "attack": [[162, 468, 162, 431, 166, 431, 169, 418, 238, 406, 238, 468]],
    "hurt": [[216, 450, 312, 450, 312, 504, 216, 504]],
}
# the shine, and the middle of the body
WITHIN = {
    "idle": [(267, 420), (330, 490)],
    "idle2": [(260, 440), (330, 500)],
    "charge": [(252, 458), (330, 505)],
    "attack": [(203, 404), (300, 470)],
    "hurt": [(256, 430), (325, 490)],
}
# its shut eyes: middle, row, squares across
LIDS = ((235, 474, 5), (291, 474, 5))
# the beads it sheds as it strikes (attack)
BEADS = [[402, 390, 465, 390, 465, 450, 494, 480, 494, 528, 456, 528, 456, 494, 436, 490, 436, 450, 402, 446]]
# fmt: on


def skins(poses: dict[str, Pic]) -> dict[str, Skin]:
    return {
        n: skin(poses[n], EYES[n], RIM[n], DROP, WITHIN[n], dot=6, rim=1) for n in RIM
    }


def cuts(poses: dict[str, Pic]) -> dict[str, Pic]:
    return drops(skins(poses), poses, LIDS, BEADS, level=False, firm=0.7)
