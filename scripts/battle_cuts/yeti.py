"""YETI: two raised fists come round from the shoulders, over the head and down in front."""

from __future__ import annotations

from .drawn import Between, Sheet
from .rig import (
    Pic,
    Point,
    curled,
    cut,
    moved,
    outlined,
    over,
    painted,
    stamped,
    tidied,
    without,
)

BETWEEN = Between(
    "yeti-between.png",
    0.70,
    {
        "drawB": (0, 2, 77, 1),
        "pushA": (1, 1, 42, 1),
        "pushB": (1, 2, 46, 0.97),
    },
)
SHEETS = [
    Sheet(
        "yeti-battle.png",
        0.552,
        # its idle1 is drawn with a third more black than the idle and idle2 it
        # goes between, and blinks as it breathes
        "- - - -  - lunge - recover  - reel gather -",
        key_hue=0.1,
    ),
    Sheet(
        "yeti-motion-1.png",
        0.552,
        "- ready - -  - drawA push -  - flung steady -",
        at={"ready": 467, "drawA": 475, "push": 785, "flung": 467, "steady": 774},
        key_hue=0.1,
    ),
]
# the near arm is up in both, and in the drawn lunge it is already behind
LEFT_OUT = "pushA pushB"

# fmt: off
# standing (idle): the head is the whole mane with its beard, the arms hang
HEAD_I = [214,384, 214,366, 222,356, 224,350, 214,346, 214,332, 240,326, 240,304, 264,304, 276,288, 300,282, 316,274, 350,274, 350,292, 374,294, 374,302, 402,302, 402,322, 398,332, 412,342, 426,352, 426,372, 414,376, 428,384, 428,391, 412,394, 400,400, 386,403, 371,412, 367,426, 356,440, 350,452, 346,463, 340,464, 331,458, 326,480, 319,482, 311,474, 302,490, 291,490, 282,470, 272,466, 262,478, 254,472, 245,471, 242,452, 240,436, 240,424, 226,424, 226,406, 216,404]
FAR_I = [240,412, 240,436, 243,452, 247,470, 252,484, 257,494, 256,503, 249,507, 249,522, 226,530, 200,530, 186,512, 182,480, 184,466, 200,444, 204,430, 218,418, 228,416]
NEAR_I = [410,395, 454,395, 456,420, 468,434, 472,478, 462,496, 448,520, 438,526, 398,526, 384,512, 374,503, 372,488, 379,478, 378,466, 384,460, 386,452, 378,446, 372,432, 367,425, 371,412, 386,403, 400,399]
BELLY_I = [236,430, 384,430, 390,450, 386,466, 382,492, 374,506, 354,514, 354,524, 336,532, 316,532, 300,522, 288,512, 270,498, 254,496, 246,476, 238,452]
BELLY_OPEN = [270,424, 360,430, 372,450, 374,480, 366,498, 354,510, 354,524, 336,532, 316,532, 300,522, 288,512, 270,498, 254,496, 246,476, 242,456, 254,440]
CHEST = [250,430, 238,446, 246,450, 239,464, 250,468, 246,482, 259,484, 258,497, 273,496, 277,510, 290,508, 297,522, 312,520, 318,531, 336,531, 352,522, 372,490, 372,430]
FAR_LEG_I = [255,494, 272,498, 290,512, 304,522, 315,530, 315,556, 232,556, 232,538, 248,524]
NEAR_LEG_I = [362,499, 370,501, 376,512, 384,522, 392,530, 402,534, 418,534, 426,540, 426,562, 346,562, 346,540, 352,522, 351,508]
# wound up (charge): the fists over the shoulders
FAR_C = [240,296, 236,290, 230,272, 200,272, 180,286, 168,306, 168,320, 152,336, 150,366, 154,392, 184,416, 204,426, 222,424, 226,406, 221,390, 218,366, 218,340, 224,338, 224,333, 229,332, 229,322, 240,321]
NEAR_C = [338,300, 350,284, 400,282, 420,296, 436,326, 444,350, 444,378, 432,398, 416,412, 402,420, 362,421, 348,418, 340,404, 342,384, 350,364, 352,350, 337,350, 337,339, 333,339, 333,321, 338,321]
TORSO_C = [250,430, 270,410, 340,390, 350,366, 365,392, 395,414, 398,420, 412,445, 406,482, 396,490, 380,500, 356,512, 342,522, 325,530, 305,530, 285,520, 262,500, 248,484, 238,470, 238,455]
BEARD_C = [230,400, 345,360, 345,400, 342,440, 330,458, 318,468, 304,474, 286,486, 268,482, 250,474, 230,476]
TUFTS_C = [212,406, 240,406, 250,474, 234,478, 224,470, 224,452, 212,452]
KNEE_C = [340,522, 344,500, 356,486, 380,476, 400,476, 400,494, 380,504, 356,516]
FAR_LEG_C = [224,484, 240,484, 252,484, 264,500, 284,516, 292,526, 294,554, 212,556, 212,536, 226,524]
HEEL_C = [374,510, 386,510, 402,503, 420,512, 430,540, 374,540]
NEAR_LEG_C = [350,494, 362,482, 388,480, 400,488, 416,502, 418,524, 427,540, 427,562, 355,562, 355,544, 342,524, 344,504]
# its roar (rage): fists clenched in front
FAR_R = [214,414, 195,418, 180,426, 158,434, 146,448, 140,464, 140,486, 148,500, 160,512, 196,516, 202,506, 220,502, 234,494, 240,484, 236,474, 232,470, 230,452, 222,450, 218,440, 216,430]
NEAR_R = [402,392, 412,389, 440,389, 440,405, 458,420, 470,450, 468,500, 456,516, 436,528, 404,528, 396,512, 385,505, 368,498, 364,478, 372,466, 382,462, 378,450, 368,444, 356,436, 352,424, 354,408, 368,398, 390,394]
# the blow (attack): one fist out, the other arm across the chest
FAR_A = [72,432, 84,418, 98,396, 130,394, 148,390, 176,390, 182,398, 184,410, 188,425, 196,440, 202,452, 204,466, 196,478, 180,490, 148,492, 130,486, 92,486, 78,470, 72,455]
NEAR_A = [325,390, 345,390, 357,402, 358,420, 355,445, 348,470, 338,488, 322,500, 300,514, 284,518, 272,520, 266,534, 228,536, 204,524, 204,506, 222,494, 218,478, 214,474, 218,458, 238,440, 256,426, 266,418, 298,417, 306,406, 314,398]
PAW_A = [198,462, 216,476, 242,478, 252,486, 268,492, 274,504, 276,520, 266,520, 258,536, 228,540, 202,526, 202,506, 218,496, 198,500]
# struck (hurt)
FAR_H = [250,398, 222,398, 206,412, 186,428, 176,450, 178,476, 186,492, 214,492, 226,486, 244,482, 254,480, 264,466, 270,452, 274,436, 264,430, 258,412]
NEAR_H = [388,330, 404,312, 430,312, 452,324, 470,348, 482,372, 480,402, 468,422, 448,434, 424,434, 408,430, 394,422, 390,408, 400,396, 392,384, 380,376, 376,358, 384,342]
FAR_LEG_H = [254,466, 272,466, 284,474, 292,490, 302,502, 298,526, 290,538, 240,538, 230,520, 232,502, 244,496, 246,476]
HEAD_H = [238,385, 228,384, 228,352, 236,338, 246,330, 246,306, 262,306, 270,294, 276,282, 292,282, 304,282, 308,276, 338,276, 338,288, 374,288, 374,300, 394,300, 402,306, 400,318, 392,326, 382,334, 378,345, 371,360, 372,378, 382,390, 396,398, 412,402, 400,420, 385,440, 372,455, 350,466, 330,478, 318,472, 306,462, 296,462, 290,458, 278,452, 270,440, 266,428, 258,416, 254,402, 246,398, 246,388]
# what of the mane stands behind the raised arm of `hurt`, off `idle`
MANE_BACK = [370,300, 440,320, 440,420, 370,420]
# of the received frames, what stays on the ground when the body sinks: both
# legs of `gather`, and of `ready` the front leg and the foot behind
# (with some of its thigh, for under the one that sinks)
GATHER_LEGS = (
    [255,499, 290,516, 296,524, 303,535, 303,562, 214,562, 214,530, 234,529, 244,514, 252,500],
    [350,532, 372,531, 392,524, 410,516, 422,520, 426,540, 436,548, 436,562, 360,562, 360,548],
)
READY_LEG = [226,562, 226,534, 242,528, 236,505, 248,490, 262,487, 268,493, 284,501, 300,509, 312,515, 304,524, 304,532, 316,540, 316,562]
READY_FOOT = [410,474, 424,474, 442,490, 450,530, 448,558, 390,558, 390,540, 411,533, 421,512, 421,498, 412,488]
READY_HEEL = [380,474, 424,474, 442,490, 450,530, 448,558, 400,558, 380,535]
# each eye's lid and its lashes
EYES = (
    ([244,375, 256,374, 263,380, 263,392, 244,392], [246,385, 254,388, 262,387, 262,391, 254,392, 246,389]),
    ([278,381, 290,375, 296,370, 309,368, 313,372, 313,392, 278,392], [280,385, 294,388, 310,383, 310,387, 294,393, 280,389]),
)
RIM = (3, 3, 30)
LID = (92, 150, 216)
# fmt: on

# joints, each where its own drawing has it
HIP = (322, 505)
NECK = (310, 430)
FAR_SH = {
    "I": (244, 428),
    "C": (226, 408),
    "R": (230, 428),
    "A": (232, 440),
    "H": (258, 422),
}
NEAR_SH = {
    "I": (396, 418),
    "C": (366, 398),
    "R": (384, 414),
    "A": (336, 418),
    "H": (402, 414),
}

type Turn = tuple[float, Point, Point]


def placed(pic: Pic, *turns: Turn) -> Pic:
    """`pic` turned about one joint after another: (degrees, about, by)."""
    for deg, about, by in turns:
        pic = moved(pic, deg, about, by)
    return pic


def redrawn(new: dict[str, Pic], poses: dict[str, Pic]) -> dict[str, Pic]:
    """The received `ready` and `gather` let down over their own feet."""
    ready, gather = new["ready"], new["gather"]

    def crouched(by: float) -> Pic:
        return over(
            cut(ready, READY_LEG),
            cut(ready, READY_HEEL),
            moved(without(ready, READY_LEG, READY_FOOT), by=(0, by)),
        )

    return {
        "ready3": crouched(11),
        "ready2": crouched(22),
        "gather2": over(
            cut(gather, *GATHER_LEGS),
            moved(without(gather, *GATHER_LEGS), by=(0, 9)),
        ),
    }


def parts(p: dict[str, Pic]) -> dict[str, Pic]:
    idle, up, roar, blow, hurt = (
        unspecked(p[n]) for n in ("idle", "charge", "rage", "attack", "hurt")
    )
    torso = cut(up, TORSO_C)
    # the belly goes on under the beard, for a head that lifts off it, and
    # under the knee
    bare = torso
    for k in range(5):
        y = 456 - 24 * k
        band = [200, y, 420, y, 420, y + 24, 200, y + 24]
        bare = over(bare, cut(stamped(torso, BEARD_C, (30, 24 * (k + 1))), band))
    bare = stamped(bare, KNEE_C, (0, -34))
    mane = cut(idle, HEAD_I)
    d = {
        "head": mane,
        # with no arm hanging beside it the beard needs its own rim: the raised one's
        "headUp": over(moved(cut(up, TUFTS_C), by=(17, 14)), mane),
        "blink": blinking(mane),
        "farI": cut(idle, FAR_I),
        "nearI": cut(idle, NEAR_I),
        "torso": bare,
        "open": over(moved(bare, by=(16, 4)), cut(idle, BELLY_OPEN)),
        "chest": outlined(cut(idle, CHEST), width=5),
        "belly": over(moved(bare, by=(20, 4)), cut(idle, BELLY_I)),
        "farLegI": cut(idle, FAR_LEG_I),
        # its heel, which the hanging paw hides, off the other drawing
        "nearLegI": over(cut(up, HEEL_C), cut(idle, NEAR_LEG_I)),
        "farLegC": cut(up, FAR_LEG_C),
        "nearLegC": cut(up, NEAR_LEG_C),
        "farC": cut(up, FAR_C),
        "nearC": cut(up, NEAR_C),
        "farR": cut(roar, FAR_R),
        "nearR": cut(roar, NEAR_R),
        "farA": cut(blow, FAR_A),
        "nearA": cut(blow, NEAR_A),
        "bodyA": without(blow, FAR_A, PAW_A),
        "headH": over(cut(moved(mane, by=(-4, 2)), MANE_BACK), cut(hurt, HEAD_H)),
        "farH": cut(hurt, FAR_H),
        "nearH": cut(hurt, NEAR_H),
        "farLegH": cut(hurt, FAR_LEG_H),
        "restH": without(hurt, FAR_H, NEAR_H, FAR_LEG_H),
    }
    return {k: tidied(v, 60) for k, v in d.items()}


def unspecked(pic: Pic) -> Pic:
    """`pic` with the specks of the sheet's green background on its rim blacked out."""
    r, g, b = pic[..., 0], pic[..., 1], pic[..., 2]
    out = pic.copy()
    out[(pic[..., 3] > 0) & (g > r * 1.15) & (g > b * 1.05), :3] = [
        c / 255 for c in RIM
    ]
    return out


def blinking(face: Pic) -> Pic:
    """The eyes shut under their brows: a lid, and the lashes' line."""
    for lid, lash in EYES:
        face = painted(painted(face, lid, LID), lash, RIM)
    return face


def cuts(p: dict[str, Pic]) -> dict[str, Pic]:
    d = parts(p)

    def standing(
        lean: float = 0,
        by: Point = (0, 0),
        head: tuple[float, Point] = (0, (0, 0)),
        far: tuple[str, float, Point] = ("I", 0, (0, 0)),
        near: tuple[str, float, Point] = ("I", 0, (0, 0)),
        legs: tuple[Pic, Pic] | None = None,
        torso: str = "belly",
        face: str = "head",
        hair: float = 0,
    ) -> Pic:
        """The whole of it on its legs: arms and head turn on their joints, then
        lean with the body over the hip; the mane's ends go `hair` degrees on."""
        whole = (lean, HIP, by)
        fl, nl = legs or (d["farLegI"], d["nearLegI"])
        mane = curled(d[face], hair, (300, 420), 150, 50) if hair else d[face]
        return over(
            placed(d["far" + far[0]], (far[1], FAR_SH[far[0]], far[2]), whole),
            fl,
            placed(d[torso], whole),
            nl,
            placed(mane, (head[0], NECK, head[1]), whole),
            placed(d["near" + near[0]], (near[1], NEAR_SH[near[0]], near[2]), whole),
        )

    def struck(
        far: tuple[float, Point],
        near: tuple[str, float, Point],
        body: tuple[float, Point] = (0, (0, 0)),
    ) -> Pic:
        """The blow's body with its arms turned `far` and `near`."""
        whole = (body[0], (270, 556), body[1])
        return over(
            placed(d["farA"], (far[0], FAR_SH["A"], far[1]), whole),
            placed(d["chest"], (-14, HIP, (-24, -4)), whole),
            placed(d["bodyA"], whole),
            placed(d["near" + near[0]], (near[1], NEAR_SH[near[0]], near[2]), whole),
        )

    step = (
        moved(d["farLegI"], 0, (280, 510), (-6, 0)),
        moved(d["nearLegI"], -9, (352, 556)),
    )
    push_off = (
        moved(d["farLegC"], 10, (260, 500), (-14, -8)),
        moved(d["nearLegC"], -14, (362, 556)),
    )
    lifted = (moved(d["farLegC"], 12, (290, 552)), d["nearLegC"])
    tensed = (moved(d["farLegC"], 6, (290, 552)), d["nearLegC"])
    braced = (moved(d["farLegI"], 7, (275, 554), (4, 0)), d["nearLegI"])
    out = {
        "idle1": standing(
            0, (0, 3), (-1, (4, 8)), ("I", 1, (0, 1)), ("I", -2, (1, 1)), hair=-3
        ),
        "idle3": standing(
            0, (0, 1), (1, (3, 11)), ("I", 3, (-2, -4)), ("I", -2, (2, -4)), hair=5
        ),
        "ready": standing(
            -6,
            (-4, 4),
            (-3, (-6, 4)),
            ("R", 8, (14, 0)),
            ("R", 6, (12, 4)),
            step,
            hair=4,
        ),
        "ready2": standing(
            -9,
            (-6, 12),
            (-3, (-6, 8)),
            ("R", -4, (14, 0)),
            ("R", 14, (12, 4)),
            step,
            hair=-3,
        ),
        "draw": standing(
            1,
            (-4, 0),
            (0, (-8, -4)),
            ("R", 34, (24, -2)),
            ("R", -32, (6, -10)),
            torso="open",
            hair=-3,
        ),
        "coil": standing(
            6,
            (4, 4),
            (4, (-17, -8)),
            ("C", 20, (0, 0)),
            ("C", 20, (0, 0)),
            lifted,
            "torso",
            "headUp",
            4,
        ),
        "push": standing(
            -9,
            (-14, 6),
            (-2, (-17, -10)),
            ("C", 6, (0, 0)),
            ("C", 12, (0, 0)),
            push_off,
            "torso",
            "headUp",
            8,
        ),
        "lunge": struck((42, (0, 0)), ("C", -34, (-24, 18))),
        "swing": struck((18, (0, 0)), ("A", 14, (0, 0)), (4, (0, 0))),
        "follow": struck((-32, (24, -4)), ("A", -6, (0, 0)), (-3, (0, 0))),
        "recover": standing(
            -9, (-14, 8), (-2, (-8, 4)), ("R", -6, (14, 4)), ("I", 26, (0, 0)), step
        ),
        "settle": standing(
            -3, (-4, 8), (-2, (2, 12)), ("I", 6, (4, 0)), ("I", 10, (0, 2))
        ),
        "gather": standing(
            -4, (-2, 14), (-6, (-4, 26)), ("I", -6, (6, 6)), ("I", 14, (-8, 8))
        ),
        "uncurl": standing(
            -2, (0, 8), (-3, (0, 13)), ("I", 0, (2, 2)), ("I", 6, (-2, 4))
        ),
        "reel": standing(
            5,
            (4, 0),
            (4, (8, 0)),
            ("I", 26, (10, 0)),
            ("I", -36, (0, 0)),
            braced,
            "open",
            "headH",
            -6,
        ),
        "steady": standing(
            2,
            (2, 4),
            (3, (4, 4)),
            ("I", 10, (6, 0)),
            ("I", -14, (0, 0)),
            torso="open",
            hair=4,
        ),
        "blink": over(p["idle"], d["blink"]),
        # half way between two of those: the chest goes first, the head and the arms after it
        "idle01": standing(
            0, (0, 3), (0, (1, 1)), ("I", 0, (0, -2)), ("I", 0, (0, -2)), hair=-1
        ),
        "idle12": standing(
            0, (0, 4), (-1, (5, 13)), ("I", 1, (0, -2)), ("I", -1, (0, -4)), hair=-2
        ),
        "idle23": standing(
            0, (0, 2), (0, (5, 15)), ("I", 2, (-1, -4)), ("I", -1, (1, -5)), hair=2
        ),
        "idle30": standing(
            0, (0, 0), (0, (1, 5)), ("I", 1, (-1, -2)), ("I", -1, (1, -2)), hair=3
        ),
        "ready3": standing(
            -7.5,
            (-5, 8),
            (-3, (-6, 6)),
            ("R", 2, (17, 0)),
            ("R", 10, (12, 4)),
            step,
            hair=1,
        ),
        "draw2": standing(
            0,
            (-1, 0),
            (0, (-17, -8)),
            ("C", -22, (0, 0)),
            ("C", 32, (0, 0)),
            (d["farLegC"], d["nearLegC"]),
            "torso",
            "headUp",
            -3,
        ),
        "coil2": standing(
            3,
            (2, 2),
            (2, (-17, -8)),
            ("C", 10, (0, 0)),
            ("C", 10, (0, 0)),
            tensed,
            "torso",
            "headUp",
            2,
        ),
        "swing2": struck((4, (0, 0)), ("A", 0, (0, 0)), (1, (0, 0))),
        "gather2": standing(
            -3.5,
            (-2, 11),
            (-5, (-4, 22)),
            ("I", -4, (6, 5)),
            ("I", 12, (-7, 6)),
            hair=3,
        ),
        "uncurl2": standing(
            -1, (0, 3), (-1, (1, 5)), ("I", 0, (1, 1)), ("I", 3, (-1, 2)), hair=2
        ),
        "steady2": standing(
            1,
            (1, 2),
            (2, (2, 2)),
            ("I", 6, (3, 0)),
            ("I", -8, (0, 0)),
            torso="open",
            hair=3,
        ),
    }
    lean = (9, (370, 552), (4, 0))
    out["flung"] = over(
        placed(d["farH"], (16, FAR_SH["H"], (6, 0)), lean),
        placed(d["farLegH"], (26, (290, 490), (0, 0)), lean),
        placed(d["restH"], lean),
        placed(d["headH"], lean),
        placed(d["nearH"], (22, NEAR_SH["H"], (0, 0)), lean),
    )
    return out
