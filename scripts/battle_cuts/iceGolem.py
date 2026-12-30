# ruff: noqa: N999
"""GLACIER GOLEM's cuts: a body of stones bent a little by pins (_golem_drake.py),
and its two arms, parts of their own that turn at the shoulder.

Its blow is a punch from overhead: the fist goes up behind (draw, the sheet's
charge, coil), stays there as the weight goes forward (push), comes over the
head (lunge), down and out (swing) to the sheet's attack, and on past it
(follow). The arm it lands with is the far one, so after lunge it is that one
that comes down, from ahead of the brow, and the near one swings against it.
"""

from __future__ import annotations

from dataclasses import dataclass, field

from battle_cuts._golem_drake import backed, bent, carried, grounded, part, turned
from battle_cuts.drawn import Between, Sheet
from battle_cuts.pins import joints, mixed, pinned
from battle_cuts.pins import turned as swung
from battle_cuts.rig import Pic, cut, empty, moved, over, painted, tidied, without

# its third frame of the way home is the blow itself again. Of its dash only
# the second is used, after the received lunge, whose fist is further back: in
# the first the head is 15px lower than in the frames either side of it
BETWEEN = Between(
    "glacier-golem-between.png",
    0.66,
    {
        "lungeA": (0, 2, 58, 0.97),
        "attackB": (1, 2, 27, 1),
    },
)
SHEETS = [
    Sheet(
        "glacier-golem-battle.png",
        0.908,
        "- - - -  - lunge - recover  - reel gather -",
        stand={"recover": (1025, 1195), "reel": (391, 547)},
        by={"gather": (-32, 0)},
    ),
    Sheet(
        "glacier-golem-motion-1.png",
        0.908,
        "- ready - -  - draw - -  - flung steady -",
        at={"ready": 474, "flung": 421},
    ),
    Sheet(
        "glacier-golem-motion-2.png",
        0.908,
        "- - ready2 -  - - push -  - - - -",
        # its feet where ready's are, and its head between coil's and lunge's
        by={"ready2": (-7, 0), "push": (-12, 0)},
    ),
]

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
}
NEAR = {
    "idle": [370,376, 390,364, 440,362, 452,355, 470,358, 490,420, 488,450, 470,492, 440,520, 380,512, 362,490, 366,455, 382,440, 380,420],
    "attack": [345,395, 362,380, 400,378, 415,380, 445,380, 445,495, 402,500, 390,522, 340,520, 312,480, 316,440, 330,420],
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
}
# charge's far leg: its knee touches the chin, which is to come off it
FAR_LEG = [185,480, 215,462, 248,458, 264,462, 294,474, 300,490, 288,500, 306,508, 306,568, 185,568]
# and a spur of ink between its fist and the ice
SPUR = [262,255, 281,255, 283,292, 262,292]
# the joints they turn about
FAR_AT = {"idle": (216, 388), "attack": (224, 402)}
NEAR_AT = {"idle": (408, 378), "attack": (380, 394), "charge": (346, 360)}
# Pins: the feet stay on the ground, the head goes about `neck`
PINS = {
    "idle": {"feet": [(200,552),(295,552),(345,552),(435,552)], "hip": [(300,470),(350,470)], "knee": [(245,495),(395,505)], "chest": [(330,420),(360,400)], "back": [(345,275),(395,300)], "neck": (300,400), "head": [(225,380),(300,410),(272,235),(270,350),(310,330)]},
    "attack": {"feet": [(200,552),(290,552),(370,552),(440,552)], "hip": [(290,470),(320,480)], "knee": [(235,500),(265,470),(400,510)], "chest": [(300,430),(340,400)], "back": [(340,275),(370,310)], "neck": (300,410), "head": [(205,400),(260,440),(258,265),(240,370),(290,360)]},
    "charge": {"feet": [(200,552),(290,552),(375,552),(440,552)], "hip": [(300,475),(370,480)], "knee": [(225,505),(260,470),(400,515)], "chest": [(320,440),(325,380)], "back": [(300,300)], "neck": (310,400), "head": [(200,390),(245,440),(240,270),(235,370),(270,360)]},
}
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
        layers += [bent(g.body, pins), arm(g.near, NEAR_AT[base], near)]
        return over(*layers, bent(g.front, pins))

    # fmt: off
    return {
        "idle1": golem("idle", (0, 6), (0, 13), head=(1, 0, -2), far=(4, 0, 0), near=(-4, 0, 0)),
        "idle3": backed(golem("idle", (0, 5), (-3, 11), head=(-4, 0, 5), back=-2, far=(-4, 0, 2), near=(5, 0, 1)), INK, (411, 373), (421, 374), (212, 402), (209, 521), half=6),
        "coil": golem("charge", (8, 8), (10, 10), 4, (5, 0, 2), 3, near=(18, 0, 0)),
        "swing": golem("attack", (2, 0), (3, 0), 3, (0, 0, 0), 2, far=(38, 0, 0), near=(12, 0, 0)),
        "follow": golem("attack", (-8, 6), (-10, 12), -7, (-6, 0, 2), 4, far=(-16, 0, 0), near=(-26, 0, 0), feet={3: (-4, -8)}),
        "settle": golem("idle", (-2, 8), (-4, 16), 0, (-3, 0, 2), far=(12, 0, 0), near=(-8, 0, 0)),
        "uncurl": golem("idle", (0, 10), (0, 20), 0, (-4, 0, 4), far=(-4, 0, 0), near=(4, 0, 0)),
        "blink": shut(poses["idle"]),
        # half way between two of those: what is light goes last
        "idle01": golem("idle", (0, 3), (0, 8), head=(0, 0, -4), far=(1, 0, -3), near=(-1, 0, -3)),
        "idle12": grounded(golem("idle", (0, 10), (0, 20), head=(0, 0, 0), far=(-6, 3, 0), near=(5, -3, 0))),
        "idle23": backed(grounded(golem("idle", (0, 9), (-1, 17), head=(-3, 0, 6), back=-1, far=(-6, 2, 2), near=(6, -2, 1))), INK, (413, 380), (422, 382), (214, 407), half=6),
        "idle30": backed(golem("idle", (0, 2), (-1, 4), head=(-2, 0, 3), back=-2, far=(-3, 0, 2), near=(3, 0, 1)), INK, (414, 367), (423, 368), (215, 389), half=6),
        "draw2": golem("charge", (1, 0), (2, 0), 2, (2, 0, 0), -2, near=(20, -4, 1)),
        "coil2": backed(golem("charge", (4, 4), (5, 5), 2, (2, 0, 1), 1.5, near=(10, 0, 0)), INK, (344, 317)),
        "swing2": golem("attack", (1, 0), (1, 0), 1, (0, 0, 0), 1, far=(11, 0, 0), near=(4, 0, 0)),
        "uncurl2": golem("idle", (0, 4), (0, 8), 0, (-2, 0, 2), far=(-2, 0, 1), near=(2, 0, 1)),
        "steady2": golem("idle", (1, 2), (2, 2), 0.8, (1.5, 0, 0), 1.5, far=(5, 0, 0), near=(-6, 0, 0)),
    }
    # fmt: on


# where the received ones have their joints: ready, gather and flung
AT_R = joints("""
    crown 250 270  brow 230 370  jaw 260 430  back 340 280  shoulder 345 340  chest 310 440
    far 195 430  fist 140 460  elbow 430 370  near 450 440  tip 470 330  waist 310 460
    knee 240 495  knee2 385 505  s1 200 557  s2 295 557  s3 400 557  s4 460 557
""")
AT_G = joints("""
    crown 225 320  brow 200 430  jaw 230 465  back 310 330  shoulder 330 400  elbow 340 470
    chest 290 470  far 160 430  bend 150 480  fist 120 550  fist2 180 550  near 310 550  near2 380 550
    knee 230 510  s1 210 550  s2 280 550  hip 400 500  s3 400 550  s4 430 550
""")
AT_F = joints("""
    crown 410 260  brow 360 290  jaw 370 360  back 450 270  far 300 370  fist 260 310
    chest 350 400  waist 350 440  hip 400 450  foot 270 520  toes 220 490  knee 370 490  s1 360 557  s2 430 557
    shoulder 460 370  elbow 490 410  near 540 440  tips 560 470
""")
# idle2's mask and eyes, for the crouch, which came with a glow and no mask
# fmt: off
VISOR = [220,366, 232,374, 246,394, 254,397, 264,388, 284,374, 303,364, 304,392, 290,407, 276,410, 246,410, 232,404, 222,402]
# the brows of the one that reels, down to the nose as the hurt one's are, not up
STONE = (194, 226, 250)
BROWS = (
    ([226,343, 236,335, 243,335, 246,352, 243,357], STONE),
    ([256,330, 286,330, 262,349, 256,351], STONE),
    ([218,342, 227,344, 244,356, 243,364, 234,369, 224,366, 219,357], (17, 18, 59)),
    ([284,334, 299,327, 300,345, 294,353, 280,350], (17, 18, 59)),
    ([226,354, 236,359, 236,363, 226,358], (89, 211, 230)),
)
# the backdrop between the stones
DOTS = {"lunge": [256,456, 265,456, 265,465, 256,465], "flung": [307,335, 317,335, 317,345, 307,345]}
# fmt: on


def redrawn(new: dict[str, Pic], poses: dict[str, Pic]) -> dict[str, Pic]:
    """The received ones with the first sheet's face, and what goes between them made of them."""
    # the ready2's joints: lower, and the near arm let down
    low = swung(AT_R, "far fist jaw back shoulder chest waist", by=(0, 21))
    low = swung(low, "crown brow", by=(3, 16))
    low = swung(low, "knee knee2", by=(0, 10))
    low |= {"elbow": (428, 401), "near": (421, 473), "tip": (442, 356)}
    gather = over(new["gather"], moved(cut(poses["idle2"], VISOR), by=(-52, 41)))
    risen = swung(AT_G, "crown brow jaw", by=(1, -8))
    risen = swung(risen, "back shoulder chest", by=(0, -6))
    risen = swung(risen, "elbow far hip", by=(0, -3))
    flung = painted(new["flung"], DOTS["flung"], INK)
    reel = new["reel"]
    for poly, colour in BROWS:
        reel = painted(reel, poly, colour)
    return {
        "ready3": pinned(new["ready"], AT_R, mixed(AT_R, low, 0.5), grip=2),
        "lunge": painted(new["lunge"], DOTS["lunge"], INK),
        "gather": gather,
        "gather2": pinned(gather, AT_G, risen),
        "flung": pinned(flung, AT_F, swung(AT_F, "elbow near tips", 5, "shoulder")),
        "reel": reel,
    }
