# ruff: noqa: N999
"""FLAME DRAKE's cuts: neck, head, jaw, wing, tail and legs each go by their
own pins (_golem_drake.py). The wing is a part of its own, a beat behind the body.

Its blow is a bite on the run: head drawn back over the shoulders (draw), low
and forward (push), up with the jaw opening (lunge), wide open overhead
(swing), down on the hero (the sheet's attack), snapped shut past him (follow).
"""

from __future__ import annotations

import numpy as np

from battle_cuts._golem_drake import backed, bent, part, turned
from battle_cuts.drawn import Between
from battle_cuts.rig import Pic, empty, moved, over, painted, tidied, without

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

# fmt: off
# round the wing of each pose, roughly: `part` keeps to its outline
WING = {
    "idle": [327,285, 342,272, 357,272, 405,288, 445,310, 480,345, 496,378, 496,394, 455,390, 436,408, 430,443, 418,443, 405,425, 362,425, 355,434, 340,434, 320,428, 305,423, 297,410, 298,395, 310,385, 325,375, 337,358, 341,345, 341,312, 333,308],
    "idle2": [332,292, 340,280, 360,280, 400,290, 440,305, 470,335, 491,372, 490,385, 460,390, 440,405, 435,446, 415,446, 408,427, 372,425, 358,440, 320,427, 302,415, 297,402, 320,387, 345,370, 345,307, 335,300],
    "charge": [345,265, 425,212, 478,212, 478,230, 470,250, 468,290, 480,320, 496,338, 480,346, 442,340, 432,355, 428,375, 428,420, 410,420, 402,407, 385,404, 364,408, 355,412, 325,408, 300,405, 295,390, 304,370, 326,352, 331,335, 331,310, 325,292, 322,292, 322,270],
    "attack": [307,292, 335,282, 402,258, 440,258, 476,272, 476,284, 457,300, 457,325, 490,370, 487,382, 450,373, 435,390, 433,436, 422,436, 410,412, 365,412, 360,428, 327,420, 302,412, 297,397, 316,382, 326,362, 323,335, 320,310, 307,306],
    "side": [312,254, 345,252, 360,260, 400,262, 440,285, 470,307, 484,332, 482,346, 456,350, 440,370, 436,406, 418,406, 410,394, 368,390, 364,408, 355,412, 312,403, 297,395, 297,378, 317,365, 330,340, 328,290, 312,276],
    "hurt": [352,272, 360,265, 382,265, 440,295, 470,330, 489,380, 487,392, 450,385, 432,400, 427,428, 420,428, 412,405, 375,402, 362,420, 335,415, 312,405, 307,392, 325,380, 355,355, 365,340, 365,300, 360,282, 352,280],
    "rage": [332,232, 360,217, 420,220, 470,240, 520,292, 522,305, 485,300, 472,320, 472,370, 465,370, 455,355, 420,350, 395,375, 392,388, 360,380, 337,375, 330,365, 347,345, 365,325, 367,300, 355,255, 332,247],
}
# Where each pose's pins are: its feet stay on the ground, `paw` is a raised
# one, `head` goes about `neck`, `jaw` about `hinge`, `tail` about its first
PINS = {
    "idle": {"feet": [(180,552),(238,552),(265,552),(330,552),(350,552),(402,552)], "chest": [(225,465),(300,470)], "hip": [(368,475)], "neck": (285,430), "head": [(140,405),(200,378),(235,330),(303,262),(243,262),(280,360)], "tail": [(395,490),(440,512),(478,480),(472,425),(490,460)]},
    "idle2": {"feet": [(175,552),(235,552),(265,552),(335,552),(350,552),(405,552)], "chest": [(225,475),(305,480)], "hip": [(370,485)], "neck": (290,440), "head": [(150,420),(208,392),(240,345),(310,265),(248,272),(290,370)], "tail": [(395,495),(440,517),(478,485),(475,425),(492,460)]},
    "charge": {"feet": [(185,552),(240,552),(275,552),(345,552),(365,552),(420,552)], "chest": [(225,440),(310,450)], "hip": [(375,470)], "neck": (280,390), "head": [(160,340),(227,320),(335,210),(290,218),(300,300),(200,250)], "tail": [(395,480),(440,510),(484,470),(475,405),(497,455)]},
    "attack": {"feet": [(178,552),(250,552),(270,552),(348,552),(375,552),(430,552)], "chest": [(240,470),(320,470)], "hip": [(385,470)], "neck": (285,430), "head": [(127,360),(160,374),(203,345),(290,272),(220,270),(270,345),(230,365)], "jaw": [(158,418),(170,440),(195,432),(212,408)], "hinge": (214,374), "tail": [(400,490),(440,512),(480,480),(472,415),(490,455)]},
    "side": {"feet": [(265,552),(332,552),(368,552),(415,552)], "paw": [(190,480),(205,522),(235,515)], "chest": [(240,440),(310,450)], "hip": [(380,470)], "neck": (280,400), "head": [(135,380),(195,355),(295,238),(240,238),(275,315),(182,262)], "tail": [(400,480),(440,500),(482,460),(468,400),(487,430)]},
    "hurt": {"feet": [(215,552),(275,552),(290,552),(345,552),(368,552),(420,552)], "chest": [(225,430),(310,440)], "hip": [(380,470)], "neck": (285,390), "head": [(168,340),(220,325),(333,255),(270,255),(305,325)], "tail": [(400,480),(440,505),(485,460),(470,400),(490,440)]},
    "rage": {"feet": [(265,552),(310,552),(320,552),(380,552),(395,552),(448,552)], "paw": [(170,500),(180,535),(220,530)], "chest": [(265,440),(370,450)], "hip": [(410,470)], "neck": (320,380), "head": [(160,320),(200,328),(225,305),(310,212),(265,225),(305,285),(255,320)], "jaw": [(215,395),(235,410),(253,380)], "hinge": (255,330), "tail": [(430,480),(470,505),(515,450),(490,390),(508,415)]},
}
# the wing's: where it is joined to the back (two), its wrist, and its finger ends
WINGS = {
    "idle": [(312,415),(348,430),(345,290),(423,432),(485,380)],
    "idle2": [(312,418),(350,428),(350,295),(427,430),(480,372)],
    "charge": [(305,400),(350,400),(337,280),(418,408),(480,330),(470,220)],
    "attack": [(308,405),(350,418),(322,295),(428,428),(482,370),(468,278)],
    "side": [(305,392),(350,402),(322,265),(427,392),(475,335)],
    "hurt": [(318,398),(355,410),(370,278),(422,422),(482,382)],
    "rage": [(340,365),(385,380),(350,240),(467,362),(513,297)],
}
# the raised paw of the hurt pose, over the foot it still stands on
PAW = [160,450, 215,446, 230,462, 236,488, 228,500, 230,532, 188,532, 160,500]
# ink of the foot on the paw, and of the paw on the foot
UNDER_PAW = [228,492, 246,492, 246,540, 200,540, 214,532, 226,526]
BY_FOOT = [195,498, 228,498, 228,523, 222,527, 214,535, 195,537]
SHOULDER = (228, 472)
# the marks of the blow over the hurt head
MARKS = [170,205, 240,205, 240,262, 215,275, 170,275]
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
    if name == "hurt":
        pic = without(pic, MARKS)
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

    def drake(
        base: str, wing: tuple = (0, 0), wing_by: tuple | None = None, **how
    ) -> Pic:
        chest, hip = how.get("chest", (0, 0)), how.get("hip", (0, 0))
        by = wing_by or ((chest[0] + hip[0]) / 2, (chest[1] + hip[1]) / 2)
        b, w = apart[base]
        return over(body(b, PINS[base], **how), wing_of(w, WINGS[base], *wing, by))

    def struck(paw: tuple, **how) -> Pic:
        """From the hurt pose, its raised paw a part of its own."""
        return over(drake("hurt", **how), moved(claw, paw[0], SHOULDER, paw[1:]))

    claw, rest = part(apart["hurt"][0], PAW)
    claw = without(claw, UNDER_PAW)
    apart["hurt"] = (tidied(without(rest, BY_FOOT)), apart["hurt"][1])

    # fmt: off
    return {
        "idle1": drake("idle", (1, -1), head=(0, 2, 3), nod=-1, chest=(-1, 6), hip=(0, 3), tail=-7),
        "idle3": drake("idle", (-5, -10), head=(0, 4, 4), nod=-1, chest=(1, 0), hip=(0, 1), tail=9),
        "ready": backed(drake("idle", (-7, -20), head=(-2, -8, 10), nod=6, chest=(-10, 4), hip=(-6, -3), tail=-14), INK, (294, 424)),
        "ready2": backed(drake("idle", (2, -2), head=(-3, -4, 30), nod=8, chest=(-6, 20), hip=(-2, 14), tail=8), INK, (298, 440)),
        "draw": drake("idle", (-8, -18), head=(16, 28, -10), nod=-18, chest=(16, -4), hip=(12, 6), tail=16),
        "coil": drake("charge", (4, 8), head=(10, 20, 14), nod=-10, chest=(14, 12), hip=(10, 10), tail=14),
        "push": drake("side", (10, 20), head=(-6, -6, 22), nod=10, chest=(-14, 8), hip=(-14, 0), tail=10, paw=(14, -10, -4)),
        "lunge": drake("attack", (4, 10), head=(4, 4, 2), jaw=24, chest=(-8, -4), hip=(-12, -6), tail=4, feet={0: (-10, -16), 1: (-12, -10), 5: (6, -6), 4: (6, 0)}),
        "swing": drake("rage", (0, 0), head=(-4, -30, 20), chest=(-30, 6), hip=(-26, 0), tail=-4, paw=(0, -20, 0), feet=dict.fromkeys(range(6), (-30, 0))),
        "follow": drake("idle2", (-14, -22), head=(-8, -14, 22), nod=-4, chest=(-12, 12), hip=(-8, -4), tail=-18),
        "recover": drake("idle2", (-4, -12), head=(6, 8, -2), nod=-4, chest=(4, 2), hip=(4, 2), tail=-8),
        "settle": drake("idle", (5, 6), head=(0, 3, 12), nod=2, chest=(1, 8), hip=(1, 5), tail=5),
        "gather": drake("idle2", (12, 18), head=(-4, 2, 26), nod=-8, chest=(0, 14), hip=(0, 12), tail=10),
        "uncurl": drake("idle2", (5, 8), head=(-1, 2, 9), chest=(0, 6), hip=(0, 6), tail=3),
        "flung": struck((28, 6, -4), wing=(-10, -18), head=(14, 16, 6), nod=8, chest=(14, 0), hip=(10, 4), tail=18),
        "reel": struck((-14, 0, 6), wing=(8, 6), head=(-6, -6, 16), chest=(-4, 6), hip=(0, 4), tail=-10),
        "steady": drake("idle", (5, 2), head=(6, 12, 4), nod=-2, chest=(6, 4), hip=(3, 4), tail=-8),
        "blink": painted(painted(poses["idle"], LID, RED), LASH, INK),
        # half way between two of those: the head, the wing and the tail go last
        "idle01": drake("idle", (0, -2), head=(0, 1, 1), chest=(-1, 4), hip=(0, 2), tail=-3),
        "idle12": drake("idle", (3, 3), head=(0, 6, 7), nod=-3, chest=(0, 9), hip=(1, 6), tail=-5),
        "idle23": drake("idle2", (-1, -3), head=(0, -1, -1), nod=0, chest=(0, -5), hip=(0, -4), tail=3),
        "idle30": drake("idle", (-3, -7), head=(0, 2, 2), nod=-0.5, chest=(1, -1), hip=(0, 0), tail=6),
        "ready3": backed(drake("idle", (-3, -11), head=(-2.5, -6, 20), nod=7, chest=(-8, 12), hip=(-4, 6), tail=-4), INK, (296, 434)),
        "draw2": drake("charge", (2, 14), head=(4, 10, 12), nod=-6, chest=(5, 3), hip=(4, 3), tail=6),
        "coil2": drake("charge", (1, 2), head=(5, 10, 7), nod=-5, chest=(7, 6), hip=(5, 5), tail=6),
        "swing2": drake("attack", (-3, -6), head=(3, -2, -8), jaw=2, chest=(-4, -3), hip=(-6, -2), tail=-3, feet={0: (-4, -14), 1: (-4, -10)}),
        "gather2": backed(drake("idle2", (5, 8), head=(-3, 2, 18), nod=-5, chest=(0, 7), hip=(0, 10), tail=4), INK, (296, 413)),
        "uncurl2": drake("idle", (3, 3), head=(0, 3, 5), nod=-1, chest=(0, 4), hip=(0, 3), tail=2),
        "steady2": drake("idle", (3, 2), head=(3, 6, 2), nod=-1, chest=(2, 1), hip=(1, 1), tail=-5),
    }
    # fmt: on
