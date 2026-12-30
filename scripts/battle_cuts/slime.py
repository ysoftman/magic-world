"""SLIME: a drop with a tip that trails behind it (_jelly.py)."""

from __future__ import annotations

from ._jelly import DROP, Skin, drops, rested, skin
from .drawn import Between, Sheet
from .rig import Pic

BETWEEN = Between(
    "slime-between.png",
    0.76,
    {
        "coilA": (0, 1, 130, 0.94),
        "coilB": (0, 2, 106, 0.97),
        "followA": (1, 1, 95, 1),
        "followB": (1, 2, 101, 1),
    },
)
SHEETS = [
    Sheet(
        "slime-battle.png",
        0.514,
        "- - - -  - lunge - recover  - reel gather -",
        by={"recover": (-4, 0)},
        size={"gather": (1.02, 0.94)},
    ),
    Sheet(
        "slime-motion-1.png",
        0.514,
        "- ready ready2 -  - draw push -  - flung steady -",
        # it came taller than the idle, which it is to be lower than
        size={"ready": (0.94, 0.94)},
        by={"push": (-4, 0)},
    ),
]

# fmt: off
# where its rim is held, off the --grid pictures: the tip, the notch behind it,
# its right end, where it leaves the ground right and left, its left end
RIM = {
    "idle": [(375, 352), (367, 386), (428, 505), (395, 548), (245, 548), (212, 505)],
    "idle2": [(375, 360), (369, 394), (430, 505), (395, 548), (240, 548), (212, 505)],
    "charge": [(362, 380), (353, 402), (452, 515), (400, 548), (235, 548), (188, 510)],
    "attack": [(322, 370), (308, 397), (440, 535), (425, 548), (225, 548), (168, 475)],
    "hurt": [(362, 375), (350, 402), (432, 520), (385, 545), (235, 548), (206, 480)],
    # the received
    "ready": [(338, 351), (343, 385), (419, 508), (395, 548), (240, 548), (215, 505)],
    "ready2": [(329, 370), (339, 405), (432, 512), (405, 548), (240, 548), (205, 512)],
    "gather": [(354, 392), (363, 424), (434, 515), (400, 548), (235, 548), (204, 515)],
}
EYES = {
    "idle": [[230, 442, 325, 442, 325, 508, 230, 508]],
    "idle2": [[230, 452, 325, 452, 325, 516, 230, 516]],
    "charge": [[218, 464, 303, 464, 303, 528, 218, 528]],
    # its near brow runs on into the outline: no more of it than is over the skin
    "attack": [[177, 506, 177, 460, 184, 456, 181, 448, 179, 440, 190, 440, 202, 460, 202, 506], [226, 408, 264, 408, 264, 506, 226, 506]],
    "hurt": [[216, 456, 320, 456, 320, 512, 216, 512]],
    "ready": [[228, 446, 310, 446, 310, 506, 228, 506]],
    "ready2": [[236, 460, 326, 460, 326, 522, 236, 522]],
    "gather": [[228, 470, 334, 470, 334, 518, 228, 518]],
}
# the shine, and the middle of the body
WITHIN = {
    "idle": [(282, 420), (330, 490)],
    "idle2": [(282, 430), (330, 497)],
    "charge": [(267, 442), (330, 500)],
    "attack": [(215, 420), (300, 490)],
    "hurt": [(264, 436), (325, 495)],
    "ready": [(277, 424), (330, 490)],
    "ready2": [(283, 446), (330, 497)],
    "gather": [(274, 448), (325, 501)],
}
# its shut eyes: middle, row, squares across
LIDS = ((245, 480, 6), (302, 480, 6))
# fmt: on


# half way from the idle's kind of draw, taller than the received one and the
# charge it would go between
LEFT_OUT = "draw2"


def skins(poses: dict[str, Pic]) -> dict[str, Skin]:
    return {
        n: skin(poses[n], EYES[n], RIM[n], DROP, WITHIN[n], dot=5, rim=2)
        for n in RIM
        if n in poses
    }


def cuts(poses: dict[str, Pic]) -> dict[str, Pic]:
    return drops(skins(poses), poses, LIDS)


def redrawn(new: dict[str, Pic], poses: dict[str, Pic]) -> dict[str, Pic]:
    return rested(skins(new), 0.9)
