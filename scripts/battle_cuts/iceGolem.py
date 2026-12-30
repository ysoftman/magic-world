# ruff: noqa: N999
"""GLACIER GOLEM's cuts: a body of stones bent a little by pins (_golem_drake.py),
and its two arms, parts of their own that turn at the shoulder.

Its blow is a punch from overhead: the fist goes up behind (draw, the sheet's
charge, coil), stays there as the weight goes forward (push), comes over ahead
of the brow (lunge), down and out (swing) to the sheet's attack, and on past
it (follow). The arm it lands with is the far one, so from lunge on it is that
one that comes down, behind the head, and the near one swings against it.
"""

from __future__ import annotations

from dataclasses import dataclass, field

from battle_cuts._golem_drake import backed, bent, carried, grounded, part, turned
from battle_cuts.drawn import Between
from battle_cuts.rig import Pic, empty, moved, over, painted, tidied, without

# its third frame of the way home is the blow itself again
BETWEEN = Between(
    "glacier-golem-between.png",
    0.66,
    {
        "pushA": (0, 1, 50, 0.96),
        "pushB": (0, 2, 58, 0.97),
        "attackB": (1, 2, 27, 1),
    },
)

INK = (3, 3, 24)
# the stones in the shade, for what an arm that moves off bares
SHADE = (38, 44, 104)
MASK = (6, 10, 48)
GLOW = (24, 120, 196)
# the stones' lines are thin and have holes
STONES = {"rim": 8, "under": 0.16, "shared": 5, "gap": 5}

# fmt: off
# the arms, and the stones and ice that lie over the near one's shoulder
FAR = {
    "idle": [140,385, 175,380, 187,372, 205,368, 222,380, 232,400, 236,418, 240,440, 232,470, 225,500, 190,510, 140,505],
    "attack": [75,350, 130,350, 165,358, 185,372, 202,385, 206,410, 212,430, 215,452, 180,470, 90,462, 75,420],
    "hurt": [185,392, 200,335, 245,318, 282,332, 288,360, 296,385, 296,420, 270,434, 245,442, 205,425],
}
NEAR = {
    "idle": [370,376, 390,364, 440,362, 452,355, 470,358, 490,420, 488,450, 470,492, 440,520, 380,512, 362,490, 366,455, 382,440, 380,420],
    "attack": [345,395, 362,380, 400,378, 415,380, 445,380, 445,495, 402,500, 390,522, 340,520, 312,480, 316,440, 330,420],
    "hurt": [372,400, 400,383, 441,388, 441,350, 482,345, 496,380, 496,445, 470,452, 456,484, 420,490, 395,496, 365,480, 350,445, 356,415],
    "charge": [275,200, 320,192, 360,205, 430,265, 432,350, 405,355, 402,385, 375,414, 338,410, 330,388, 314,352, 312,335, 318,305, 300,287, 275,280],
}
OVER = {
    "idle": [340,320, 380,290, 395,275, 450,310, 455,360, 435,368, 400,376, 370,378, 345,368],
    "attack": [320,345, 345,330, 360,298, 415,312, 418,378, 388,386, 355,396, 326,386],
}
# what shows between the trunk and a near arm that swings back
SOCKET = {
    "attack": [325,385, 372,378, 385,400, 372,445, 356,450, 352,500, 314,490, 312,452],
    "idle": [352,372, 396,370, 392,398, 372,404],
    "hurt": [376,362, 428,358, 430,392, 376,408],
}
# charge's far leg: its knee touches the chin, which is to come off it
FAR_LEG = [185,480, 215,462, 248,458, 264,462, 294,474, 300,490, 288,500, 306,508, 306,568, 185,568]
# and a spur of ink between its fist and the ice
SPUR = [262,255, 281,255, 283,292, 262,292]
# the joints they turn about
FAR_AT = {"idle": (216, 388), "attack": (224, 402), "hurt": (292, 385)}
NEAR_AT = {"idle": (408, 378), "attack": (380, 394), "hurt": (408, 398), "charge": (346, 360)}
# Pins: the feet stay on the ground, the head goes about `neck`
PINS = {
    "idle": {"feet": [(200,552),(295,552),(345,552),(435,552)], "hip": [(300,470),(350,470)], "knee": [(245,495),(395,505)], "chest": [(330,420),(360,400)], "back": [(345,275),(395,300)], "neck": (300,400), "head": [(225,380),(300,410),(272,235),(270,350),(310,330)]},
    "attack": {"feet": [(200,552),(290,552),(370,552),(440,552)], "hip": [(290,470),(320,480)], "knee": [(235,500),(265,470),(400,510)], "chest": [(300,430),(340,400)], "back": [(340,275),(370,310)], "neck": (300,410), "head": [(205,400),(260,440),(258,265),(240,370),(290,360)]},
    "charge": {"feet": [(200,552),(290,552),(375,552),(440,552)], "hip": [(300,475),(370,480)], "knee": [(225,505),(260,470),(400,515)], "chest": [(320,440),(325,380)], "back": [(300,300)], "neck": (310,400), "head": [(200,390),(245,440),(240,270),(235,370),(270,360)]},
    "hurt": {"feet": [(215,535),(290,535),(365,552),(425,552)], "hip": [(300,460),(350,470)], "knee": [(245,485),(275,462),(355,500)], "chest": [(310,410),(370,390)], "back": [(400,265),(430,320)], "neck": (330,400), "head": [(290,340),(320,370),(338,260),(330,310),(370,330)]},
}
# the blow's marks by the hurt head
MARKS = [195,232, 275,232, 275,306, 195,306]
# charge's near leg, whole there, less the ice on the thigh: it goes under where an arm hid one
LEGS = [312,430, 420,440, 450,480, 450,565, 340,565, 340,505]
THIGH_ICE = [345,415, 415,418, 422,495, 402,505, 385,484, 352,452]
# rage's near leg, for idle's
RAGE_LEG = [340,455, 400,470, 440,470, 470,565, 370,565, 345,530]
# the two lights of its eyes, and the slits they shut to
EYES = [[229,355, 240,355, 248,368, 248,378, 236,378, 229,370], [268,362, 284,352, 291,352, 291,376, 268,377]]
SLITS = [[230,366, 238,370, 247,371, 246,374, 236,373, 230,369], [269,372, 280,371, 290,366, 290,369, 281,374, 269,375]]
# a px of the sheet's backdrop left between charge's stones
SPECK = [320,304, 340,304, 340,320, 320,320]
# fmt: on


@dataclass
class Golem:
    """A pose taken apart: the trunk and head with what is not a part, the
    arms, charge's far leg, and the ice over the near shoulder."""

    body: Pic
    near: Pic
    leg: Pic = field(default_factory=empty)
    far: Pic = field(default_factory=empty)
    front: Pic = field(default_factory=empty)


def apart(poses: dict[str, Pic], name: str) -> Golem:
    pic = poses[name]
    if name == "hurt":
        pic = without(pic, MARKS)
    if name == "charge":
        pic = painted(pic, SPECK, INK)
    near, body = part(pic, NEAR[name], **STONES)
    out = Golem(tidied(body), tidied(near))
    if name == "charge":
        out.near = without(out.near, SPUR)
        leg, body = part(out.body, FAR_LEG, **STONES)
        out.body, out.leg = tidied(body), tidied(leg)
    if name in FAR:
        far, body = part(out.body, FAR[name], **STONES)
        out.body, out.far = tidied(body), tidied(far)
    if name in OVER:
        out.front = tidied(part(out.body, OVER[name], **STONES)[0])
    return out


def shut(pic: Pic) -> Pic:
    for eye in EYES:
        pic = painted(pic, eye, MASK)
    for slit in SLITS:
        pic = painted(pic, slit, GLOW)
    return pic


def cuts(poses: dict[str, Pic]) -> dict[str, Pic]:
    parts = {n: apart(poses, n) for n in PINS}
    whole = part(poses["charge"], LEGS, **STONES)[0]
    legs = tidied(part(whole, THIGH_ICE, **STONES)[1])
    near_leg = moved(part(poses["rage"], RAGE_LEG, **STONES)[0], by=(-12, 0))
    under = {"attack": legs, "idle": near_leg}

    def golem(
        base: str,
        hip: tuple = (0, 0),
        chest: tuple = (0, 0),
        lean: float = 0,
        head: tuple = (0, 0, 0),
        back: float = 0,
        far: tuple = (0, 0, 0),
        near: tuple = (0, 0, 0),
        feet: dict | None = None,
        behind: bool = False,
    ) -> Pic:
        """The hip moved, the trunk leant over it and moved `chest`, the head
        turned on that, the ice of the back `back` degrees late; each arm
        turned (degrees on the screen) and moved off its shoulder."""
        at, g = PINS[base], parts[base]
        waist = at["hip"][0]

        def trunk(points: list, more: float = 0) -> list:
            return [b for _, b in turned(points, lean + more, waist, chest)]

        # each foot by two pins, one on its sole: it does not sink or tilt
        pins = [
            ((x, v), (x + d[0], v + d[1]))
            for i, (x, y) in enumerate(at["feet"])
            for d in [(feet or {}).get(i, (0, 0))]
            for v in (y, y + 8)
        ]
        pins += [(p, (p[0] + hip[0], p[1] + hip[1])) for p in at["hip"]]
        for p in at["knee"]:
            # half way between the hip and its foot
            d = (feet or {}).get(0 if p[0] < 300 else 3, (0, 0))
            pins.append((p, (p[0] + (hip[0] + d[0]) / 2, p[1] + (hip[1] + d[1]) / 2)))
        leg_pins = list(pins)
        pins += zip(at["chest"], trunk(at["chest"]), strict=True)
        pins += zip(at["back"], trunk(at["back"], back), strict=True)
        skull = [b for _, b in turned(at["head"], head[0], at["neck"], head[1:])]
        pins += zip(at["head"], trunk(skull), strict=True)

        def arm(pic: Pic, joint: tuple, how: tuple) -> Pic:
            x, y = carried(joint, pins)
            by = (x - joint[0] + how[1], y - joint[1] + how[2])
            return moved(pic, how[0], joint, by)

        layers = [bent(under[base], pins)] if base in under else []
        if base in FAR:
            layers.append(arm(g.far, FAR_AT[base], far))
        if base in SOCKET:
            layers.insert(0, bent(painted(empty(), SOCKET[base], SHADE), pins))
        layers.append(bent(g.leg, leg_pins))
        trunk_and_arm = [bent(g.body, pins), arm(g.near, NEAR_AT[base], near)]
        layers += trunk_and_arm[::-1] if behind else trunk_and_arm
        return over(*layers, bent(g.front, pins))

    # fmt: off
    return {
        "idle1": golem("idle", (0, 6), (0, 13), head=(1, 0, -2), far=(4, 0, 0), near=(-4, 0, 0)),
        "idle3": backed(golem("idle", (0, 5), (-3, 11), head=(-4, 0, 5), back=-2, far=(-4, 0, 2), near=(5, 0, 1)), INK, (411, 373), (421, 374), (212, 402), (209, 521), half=6),
        "ready": golem("idle", (-8, 4), (-10, 6), -3, (-4, -4, 4), 3, far=(40, 0, 0), near=(-16, 0, 0)),
        "ready2": golem("idle", (-6, 16), (-10, 26), -4, (-5, -4, 4), 4, far=(24, 0, 0), near=(-26, 0, 0)),
        "draw": golem("charge", (4, -2), (6, -4), 6, (6, 0, -2), -3, near=(64, -14, 4), behind=True),
        "coil": golem("charge", (8, 8), (10, 10), 4, (5, 0, 2), 3, near=(18, 0, 0)),
        "push": golem("charge", (-12, 2), (-16, 2), -6, (-3, 0, 0), 3, near=(-8, 0, 0), feet={3: (-4, -10), 2: (-4, 0)}),
        "lunge": golem("attack", (6, -2), (8, -2), 6, (3, 0, 0), 3, far=(78, 0, 0), near=(24, 0, 0), feet={0: (-8, -12), 1: (-8, -8)}),
        "swing": golem("attack", (2, 0), (3, 0), 3, (0, 0, 0), 2, far=(38, 0, 0), near=(12, 0, 0)),
        "follow": golem("attack", (-8, 6), (-10, 12), -7, (-6, 0, 2), 4, far=(-16, 0, 0), near=(-26, 0, 0), feet={3: (-4, -8)}),
        "recover": golem("attack", (4, 2), (6, 0), 3, (0, 0, 0), -2, far=(-40, 14, 6), near=(-12, 0, 0)),
        "settle": golem("idle", (-2, 8), (-4, 16), 0, (-3, 0, 2), far=(12, 0, 0), near=(-8, 0, 0)),
        "gather": golem("idle", (2, 18), (0, 36), 0, (-6, -2, 6), far=(-7, 0, 0), near=(8, 0, 0)),
        "uncurl": golem("idle", (0, 10), (0, 20), 0, (-4, 0, 4), far=(-4, 0, 0), near=(4, 0, 0)),
        "flung": golem("hurt", (8, 0), (10, 0), 7, (8, 0, 0), 4, far=(28, 0, 0), near=(-14, 0, 0), feet={0: (-2, -14), 1: (0, -10)}),
        "reel": golem("hurt", (-2, 4), (-4, 6), -6, (-8, 0, 2), -3, far=(-22, 0, 0), near=(10, 0, 0), feet={0: (0, 17), 1: (0, 17)}),
        "steady": golem("idle", (4, 4), (8, 6), 3, (2, 0, 0), 2, far=(8, 0, 0), near=(-10, 0, 0)),
        "blink": shut(poses["idle"]),
        # half way between two of those: what is light goes last
        "idle01": golem("idle", (0, 3), (0, 8), head=(0, 0, -4), far=(1, 0, -3), near=(-1, 0, -3)),
        "idle12": grounded(golem("idle", (0, 10), (0, 20), head=(0, 0, 0), far=(-6, 3, 0), near=(5, -3, 0))),
        "idle23": backed(grounded(golem("idle", (0, 9), (-1, 17), head=(-3, 0, 6), back=-1, far=(-6, 2, 2), near=(6, -2, 1))), INK, (413, 380), (422, 382), (214, 407), half=6),
        "idle30": backed(golem("idle", (0, 2), (-1, 4), head=(-2, 0, 3), back=-2, far=(-3, 0, 2), near=(3, 0, 1)), INK, (414, 367), (423, 368), (215, 389), half=6),
        "ready3": grounded(golem("idle", (-7, 10), (-10, 16), -3.5, (-4.5, -4, 4), 3.5, far=(33, 0, 0), near=(-20, 0, 0))),
        "draw2": golem("charge", (1, 0), (2, 0), 2, (2, 0, 0), -2, near=(20, -4, 1)),
        "coil2": backed(golem("charge", (4, 4), (5, 5), 2, (2, 0, 1), 1.5, near=(10, 0, 0)), INK, (344, 317)),
        "swing2": golem("attack", (1, 0), (1, 0), 1, (0, 0, 0), 1, far=(11, 0, 0), near=(4, 0, 0)),
        "gather2": grounded(golem("idle", (2, 17), (0, 34.5), 0, (-4, -2, 3), 3, far=(-4, 0, 0), near=(5, 0, 0))),
        "uncurl2": golem("idle", (0, 4), (0, 8), 0, (-2, 0, 2), far=(-2, 0, 1), near=(2, 0, 1)),
        "steady2": golem("idle", (1, 2), (2, 2), 0.8, (1.5, 0, 0), 1.5, far=(5, 0, 0), near=(-6, 0, 0)),
    }
    # fmt: on
