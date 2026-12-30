# ruff: noqa: N999
"""FLAME DRAKE's cuts: neck, head, jaw, wing, tail and legs each go by their
own pins (_golem_drake.py). The wing is a part of its own, a beat behind the body.

Its blow is a bite on the run: head drawn back over the shoulders (draw), low
and forward (push), up with the jaw opening (lunge), wide open overhead
(swing), down on the hero (the sheet's attack), snapped shut past him (follow).
"""

from __future__ import annotations

import numpy as np

from battle_cuts._golem_drake import bent, part, turned
from battle_cuts.drawn import Between, Sheet
from battle_cuts.pins import joints, mixed, pinned
from battle_cuts.pins import turned as swung
from battle_cuts.rig import (
    Pic,
    cut,
    empty,
    moved,
    outlined,
    over,
    painted,
    tidied,
    without,
)

BETWEEN = Between(
    "flame-drake-between.png",
    0.68,
    {
        "dashA": (0, 1, 98, 1),
        "dashB": (0, 2, 90, 1),
        "attackA": (1, 1, 87, 1),
        "attackB": (1, 2, 78, 1),
    },
)
# The battle sheet's `recover` stands on its hind legs between two frames on all
# fours, for two ticks: it would hop on its way home
SHEETS = [
    Sheet(
        "flame-drake-battle.png",
        0.911,
        "- - - -  - - - -  - reel gather -",
        by={"reel": (-4, 0), "gather": (9, 0)},
    ),
    Sheet("flame-drake-motion-1.png", 0.909, "- - - -  - draw - -  - - - -"),
    Sheet(
        "flame-drake-motion-2.png",
        0.741,
        "- ready ready2 -  - - push lunge  - flung steady -",
        at={"ready": 582, "ready2": 969, "flung": 582, "steady": 967},
        by={"push": (6, 0)},
    ),
]

# fmt: off
# round the wing of each pose, roughly: `part` keeps to its outline
WING = {
    "idle": [327,285, 342,272, 357,272, 405,288, 445,310, 480,345, 496,378, 496,394, 455,390, 436,408, 430,443, 418,443, 405,425, 362,425, 355,434, 340,434, 320,428, 305,423, 297,410, 298,395, 310,385, 325,375, 337,358, 341,345, 341,312, 333,308],
    "idle2": [332,292, 340,280, 360,280, 400,290, 440,305, 470,335, 491,372, 490,385, 460,390, 440,405, 435,446, 415,446, 408,427, 372,425, 358,440, 320,427, 302,415, 297,402, 320,387, 345,370, 345,307, 335,300],
    "charge": [345,265, 425,212, 478,212, 478,230, 470,250, 468,290, 480,320, 496,338, 480,346, 442,340, 432,355, 428,375, 428,420, 410,420, 402,407, 385,404, 364,408, 355,412, 325,408, 300,405, 295,390, 304,370, 326,352, 331,335, 331,310, 325,292, 322,292, 322,270],
    "attack": [307,292, 335,282, 402,258, 440,258, 476,272, 476,284, 457,300, 457,325, 490,370, 487,382, 450,373, 435,390, 433,436, 422,436, 410,412, 365,412, 360,428, 327,420, 302,412, 297,397, 316,382, 326,362, 323,335, 320,310, 307,306],
    "rage": [332,232, 360,217, 420,220, 470,240, 520,292, 522,305, 485,300, 472,320, 472,370, 465,370, 455,355, 420,350, 395,375, 392,388, 360,380, 337,375, 330,365, 347,345, 365,325, 367,300, 355,255, 332,247],
}
# Where each pose's pins are: its feet stay on the ground, `paw` is a raised
# one, `head` goes about `neck`, `jaw` about `hinge`, `tail` about its first
PINS = {
    "idle": {"feet": [(180,552),(238,552),(265,552),(330,552),(350,552),(402,552)], "chest": [(225,465),(300,470)], "hip": [(368,475)], "neck": (285,430), "head": [(140,405),(200,378),(235,330),(303,262),(243,262),(280,360)], "tail": [(395,490),(440,512),(478,480),(472,425),(490,460)]},
    "idle2": {"feet": [(175,552),(235,552),(265,552),(335,552),(350,552),(405,552)], "chest": [(225,475),(305,480)], "hip": [(370,485)], "neck": (290,440), "head": [(150,420),(208,392),(240,345),(310,265),(248,272),(290,370)], "tail": [(395,495),(440,517),(478,485),(475,425),(492,460)]},
    "charge": {"feet": [(185,552),(240,552),(275,552),(345,552),(365,552),(420,552)], "chest": [(225,440),(310,450)], "hip": [(375,470)], "neck": (280,390), "head": [(160,340),(227,320),(335,210),(290,218),(300,300),(200,250)], "tail": [(395,480),(440,510),(484,470),(475,405),(497,455)]},
    "attack": {"feet": [(178,552),(250,552),(270,552),(348,552),(375,552),(430,552)], "chest": [(240,470),(320,470)], "hip": [(385,470)], "neck": (285,430), "head": [(127,360),(160,374),(203,345),(290,272),(220,270),(270,345),(230,365)], "jaw": [(158,418),(170,440),(195,432),(212,408)], "hinge": (214,374), "tail": [(400,490),(440,512),(480,480),(472,415),(490,455)]},
    "rage": {"feet": [(265,552),(310,552),(320,552),(380,552),(395,552),(448,552)], "paw": [(170,500),(180,535),(220,530)], "chest": [(265,440),(370,450)], "hip": [(410,470)], "neck": (320,380), "head": [(160,320),(200,328),(225,305),(310,212),(265,225),(305,285),(255,320)], "jaw": [(215,395),(235,410),(253,380)], "hinge": (255,330), "tail": [(430,480),(470,505),(515,450),(490,390),(508,415)]},
}
# the wing's: where it is joined to the back (two), its wrist, and its finger ends
WINGS = {
    "idle": [(312,415),(348,430),(345,290),(423,432),(485,380)],
    "idle2": [(312,418),(350,428),(350,295),(427,430),(480,372)],
    "charge": [(305,400),(350,400),(337,280),(418,408),(480,330),(470,220)],
    "attack": [(308,405),(350,418),(322,295),(428,428),(482,370),(468,278)],
    "rage": [(340,365),(385,380),(350,240),(467,362),(513,297)],
}
# fmt: on
INK = (3, 3, 8)
# fmt: off
# the shut eye: a lid over the white and the red of it, and the line it shuts on
LID = [188,378, 199,369, 214,366, 214,389, 188,389]
LASH = [184,381, 194,385, 206,385, 215,379, 216,385, 206,391, 192,391, 184,387]
# fmt: on
RED = (226, 72, 46)


def held(*points: tuple) -> list:
    return [(p, p) for p in points]


def bodied(poses: dict[str, Pic], name: str) -> tuple[Pic, Pic]:
    """A pose without its wing, and the wing."""
    pic = poses[name]
    wing, body = part(pic, WING[name])
    (x, y), (u, v) = WINGS[name][:2]
    # under the wing's root, where one that goes up bares the cut
    root = [x - 10, y - 10, x + 8, y - 20, u, v - 8, u + 2, v + 6, x - 4, y + 10]
    return over(painted(empty(), root, INK), tidied(body)), tidied(wing)


def curl(points: list, root: tuple, deg: float, reach: float) -> list:
    """Pins of a chain that turns the more the further along it."""
    out = []
    for p in points:
        far = min(np.hypot(p[0] - root[0], p[1] - root[1]) / reach, 1)
        out += turned([p], deg * far, root)
    return out


def shifted(pins: list, by: tuple) -> list:
    return [(a, (b[0] + by[0], b[1] + by[1])) for a, b in pins]


def body(
    pic: Pic,
    at: dict,
    head: tuple = (0, 0, 0),
    nod: float = 0,
    jaw: float = 0,
    chest: tuple = (0, 0),
    hip: tuple = (0, 0),
    tail: float = 0,
    paw: tuple = (0, 0, 0),
    feet: dict | None = None,
) -> Pic:
    """`pic` with its head turned about the neck and moved, nodded about its
    own middle, and so on. The feet stay, but those `feet` moves."""
    # each foot by two pins, one on its sole: it does not sink or tilt
    pins = [
        ((x, v), (x + d[0], v + d[1]))
        for i, (x, y) in enumerate(at["feet"])
        for d in [(feet or {}).get(i, (0, 0))]
        for v in (y, y + 8)
    ]
    pins += shifted(held(*at["chest"]), chest) + shifted(held(*at["hip"]), hip)

    def skull(points: list) -> list:
        ends = [b for _, b in turned(points, head[0], at["neck"], head[1:])]
        mid = turned([at["head"][1]], head[0], at["neck"], head[1:])[0][1]
        return [b for _, b in turned(ends, nod, mid)]

    pins += zip(at["head"], skull(at["head"]), strict=True)
    if "jaw" in at:
        ends = [b for _, b in turned(at["jaw"], jaw, at["hinge"])]
        pins += zip(at["jaw"], skull(ends), strict=True)
    if "paw" in at:
        pins += turned(at["paw"], paw[0], at["chest"][0], paw[1:])
    pins += shifted(curl(at["tail"], at["tail"][0], tail, 90), hip)
    return bent(pic, pins)


def wing_of(pic: Pic, at: list, deg: float, tip: float, by: tuple) -> Pic:
    """The wing raised (under 0) `deg` at its wrist and `tip` at its ends."""
    root = at[0]
    pins = held(*at[:2]) + turned(at[2:3], deg, root) + turned(at[3:], tip, root)
    return bent(pic, shifted(pins, by))


def cuts(poses: dict[str, Pic]) -> dict[str, Pic]:
    apart = {n: bodied(poses, n) for n in WING}

    def drake(base: str, wing: tuple = (0, 0), **how) -> Pic:
        chest, hip = how.get("chest", (0, 0)), how.get("hip", (0, 0))
        by = ((chest[0] + hip[0]) / 2, (chest[1] + hip[1]) / 2)
        b, w = apart[base]
        return over(body(b, PINS[base], **how), wing_of(w, WINGS[base], *wing, by))

    # fmt: off
    return {
        "idle1": drake("idle", (1, -1), head=(0, 2, 3), nod=-1, chest=(-1, 6), hip=(0, 3), tail=-7),
        "idle3": drake("idle", (-5, -10), head=(0, 4, 4), nod=-1, chest=(1, 0), hip=(0, 1), tail=9),
        "coil": drake("charge", (4, 8), head=(10, 20, 14), nod=-10, chest=(14, 12), hip=(10, 10), tail=14),
        "swing": drake("rage", (0, 0), head=(-4, -30, 20), chest=(-30, 6), hip=(-26, 0), tail=-4, paw=(0, -20, 0), feet=dict.fromkeys(range(6), (-30, 0))),
        "follow": drake("idle2", (-14, -22), head=(-8, -14, 22), nod=-4, chest=(-12, 12), hip=(-8, -4), tail=-18),
        "recover": drake("idle2", (-4, -12), head=(6, 8, -2), nod=-4, chest=(4, 2), hip=(4, 2), tail=-8),
        "settle": drake("idle", (5, 6), head=(0, 3, 12), nod=2, chest=(1, 8), hip=(1, 5), tail=5),
        "uncurl": drake("idle2", (5, 8), head=(-1, 2, 9), chest=(0, 6), hip=(0, 6), tail=3),
        "blink": painted(painted(poses["idle"], LID, RED), LASH, INK),
        # half way between two of those: the head, the wing and the tail go last
        "idle01": drake("idle", (0, -2), head=(0, 1, 1), chest=(-1, 4), hip=(0, 2), tail=-3),
        "idle12": drake("idle", (3, 3), head=(0, 6, 7), nod=-3, chest=(0, 9), hip=(1, 6), tail=-5),
        "idle23": drake("idle2", (-1, -3), head=(0, -1, -1), nod=0, chest=(0, -5), hip=(0, -4), tail=3),
        "idle30": drake("idle", (-3, -7), head=(0, 2, 2), nod=-0.5, chest=(1, -1), hip=(0, 0), tail=6),
        "draw2": drake("charge", (2, 14), head=(4, 10, 12), nod=-6, chest=(5, 3), hip=(4, 3), tail=6),
        "coil2": drake("charge", (1, 2), head=(5, 10, 7), nod=-5, chest=(7, 6), hip=(5, 5), tail=6),
        "swing2": drake("attack", (-3, -6), head=(3, -2, -8), jaw=2, chest=(-4, -3), hip=(-6, -2), tail=-3, feet={0: (-4, -14), 1: (-4, -10)}),
        "uncurl2": drake("idle", (3, 3), head=(0, 3, 5), nod=-1, chest=(0, 4), hip=(0, 3), tail=2),
        "steady2": drake("idle", (3, 2), head=(3, 6, 2), nod=-1, chest=(2, 1), hip=(1, 1), tail=-5),
    }
    # fmt: on


# where the received ones have their joints: ready, the same in ready2, and gather
AT_R = joints("""
    horn 247 278  horn2 308 277  ear 294 348  snout 142 415  jaw 177 451  eye 211 393
    wrist 347 298  tip 494 387  low 427 434  arrow 475 411  bend 480 470  chest 219 453  back 376 453
    s1 172 557  s2 240 557  s3 254 557  s4 331 557  s5 347 557  s6 413 557
""")
AT_R2 = joints("""
    horn 233 306  horn2 293 302  ear 282 372  snout 127 439  jaw 161 478  eye 198 420
    wrist 335 322  tip 491 399  low 423 450  arrow 468 429  bend 475 488  chest 215 467  back 374 455
    s1 172 557  s2 240 557  s3 254 557  s4 331 557  s5 347 557  s6 413 557
""")
AT_G = joints("""
    horn 235 345  horn2 280 340  ear 270 405  snout 130 460  jaw 160 490  eye 195 440
    root 320 430  wrist 330 350  tip 480 425  low 420 430  arrow 480 440  bend 490 480
    chest 230 490  back 380 450  hip 380 490
    s1 160 557  s2 220 557  s3 250 557  s4 310 557  s5 360 557  s6 420 557
""")
# fmt: off
# push's tail, for the two that came with no arrow on theirs, what is cut off of
# those, how it is turned about its root and moved, and its under side where the leg was
TAIL = [411,445, 415,452, 419,470, 422,500, 440,500, 448,512, 530,512, 530,400, 470,400, 480,450, 450,444, 427,444, 424,447]
BARE = {
    "reel": [403,425, 403,456, 392,460, 393,500, 400,512, 400,524, 540,524, 540,425],
    "gather": [417,448, 417,480, 416,503, 424,512, 424,562, 520,562, 520,440, 417,440],
}
ROOT = (415, 470)
TAIL_BY = {"reel": (0, (-33, 15)), "gather": (14, (-7, 10))}
UNDER = [418,494, 456,494, 456,520, 418,520]
# the backdrop between the crouch's legs
DOT = [362,522, 376,522, 376,535, 362,535]
# fmt: on


def redrawn(new: dict[str, Pic], _: dict[str, Pic]) -> dict[str, Pic]:
    """The received ones with their tails mended, and what goes between them."""
    tail = outlined(cut(new["push"], TAIL), UNDER, width=5)

    def tailed(name: str) -> Pic:
        deg, by = TAIL_BY[name]
        return over(moved(tail, deg, ROOT, by), without(new[name], BARE[name]))

    gather = painted(tailed("gather"), DOT, INK)
    risen = swung(AT_G, "horn horn2 ear snout jaw eye", by=(2, -12))
    risen = swung(risen, "root wrist tip low chest back", by=(0, -8))
    risen = swung(risen, "arrow bend hip", by=(0, -4))
    return {
        "ready3": pinned(new["ready"], AT_R, mixed(AT_R, AT_R2, 0.5), grip=2),
        "reel": tailed("reel"),
        "gather": gather,
        "gather2": pinned(gather, AT_G, risen, grip=2),
    }
