# ruff: noqa: N999
"""FROST MOTH: its four wings, feelers, belly and legs, turned about where they join it."""

from __future__ import annotations

from dataclasses import replace

from battle_cuts._moth import (
    Dolls,
    Joints,
    Moth,
    Wing,
    between,
    curl,
    fitted,
    moth,
    moths,
    placed,
    stroked,
    turn,
)
from battle_cuts.drawn import Between, Sheet
from battle_cuts.rig import Pic, Point, Poly, cut, over, painted, tidied

BETWEEN = Between(
    "frost-moth-between.png",
    0.78,
    {
        "coilA": (0, 1, 129, 1, 13),
        "coilB": (0, 2, 124, 1, 33),
        "attackA": (1, 1, 123, 1, 14),
        "attackB": (1, 2, 115, 1, 17),
    },
)

# where the middle of its near eye is in the first sheet's idle
EYE = (276.5, 429.5)
SHEETS = [
    Sheet(
        "frost-moth-battle.png",
        0.452,
        "- idle1 - idle3  - lunge - recover  - reel - -",
        eye=EYE,
        eyes={
            "idle1": (434.5, 138.5, 0, 0),
            "idle3": (1042, 164.5, 0, 0),
            "lunge": (409.5, 413.5, -12, 7),
            "recover": (1060.5, 421.5, -7, 6),
            "reel": (438.5, 702.5, 4, -1),
        },
    ),
    Sheet(
        "frost-moth-motion-1.png",
        0.452,
        "- ready ready2 -  - - push -  - - steady -",
        eye=EYE,
        eyes={
            "ready": (435.5, 128.5, -8, 6),
            "ready2": (737, 177.5, -8, 6),
            "push": (741.5, 439.5, -7, 7),
            "steady": (753, 699, 2, 0),
        },
    ),
]

# fmt: off
PARTS: dict[str, dict[str, Poly | list[Poly]]] = {
    "idle": {
        "horn": [262, 398, 264, 375, 275, 340, 285, 310, 305, 275, 330, 270, 330, 330, 314, 360, 298, 372, 290, 382, 278, 392, 272, 400],
        "horn2": [201, 325, 212, 322, 220, 334, 227, 343, 232, 356, 232, 370, 236, 380, 243, 392, 250, 402, 246, 409, 238, 408, 226, 397, 214, 385, 207, 370, 204, 350, 202, 337],
        "arm": [324, 450, 334, 447, 352, 450, 366, 465, 366, 480, 345, 478, 330, 470, 322, 462],
        "leg": [259, 490, 281, 486, 284, 500, 290, 510, 290, 530, 262, 530, 255, 508, 260, 497],
        "fore": [312, 414, 309, 404, 313, 394, 317, 375, 322, 360, 360, 300, 400, 262, 470, 262, 470, 400, 440, 433, 400, 441, 372, 439, 345, 433, 336, 425, 326, 418, 318, 414],
        "hind": [336, 433, 345, 433, 372, 439, 400, 441, 440, 433, 480, 470, 480, 540, 430, 575, 395, 575, 372, 530, 351, 500, 342, 488, 341, 476, 350, 470, 350, 452, 336, 445],
        "fore2": [262, 388, 252, 390, 243, 398, 238, 408, 230, 420, 228, 440, 205, 440, 185, 436, 165, 380, 165, 270, 215, 270, 250, 320, 275, 360, 277, 380, 270, 386],
        "hind2": [228, 440, 234, 450, 236, 462, 238, 472, 244, 478, 252, 482, 260, 486, 260, 497, 254, 508, 245, 530, 230, 555, 205, 555, 180, 520, 180, 470, 185, 436, 205, 440],
    },
    "charge": {
        "junk": [208, 398, 220, 398, 220, 417, 215, 417],
        "horn": [234, 428, 236, 408, 241, 390, 246, 376, 250, 366, 256, 357, 260, 349, 267, 341, 276, 335, 290, 331, 299, 331, 301, 334, 293, 341, 287, 346, 283, 353, 280, 362, 274, 371, 268, 379, 262, 389, 257, 399, 250, 403, 247, 412, 246, 428],
        "horn2": [180, 325, 225, 325, 225, 345, 205, 370, 203, 395, 212, 410, 222, 418, 224, 430, 214, 428, 195, 417, 178, 385],
        "arm": [302, 462, 315, 456, 335, 460, 346, 472, 344, 482, 325, 482, 308, 474],
        "leg": [262, 512, 270, 506, 282, 508, 290, 525, 302, 530, 302, 548, 275, 548, 262, 530],
        "fore": [277, 427, 276, 402, 283, 380, 296, 352, 312, 330, 330, 308, 350, 286, 400, 260, 445, 260, 445, 300, 470, 325, 470, 360, 450, 440, 440, 452, 400, 452, 352, 446, 345, 450, 330, 453, 312, 449, 304, 436, 290, 430],
        "hind": [312, 449, 330, 453, 345, 450, 352, 446, 400, 452, 420, 480, 455, 510, 455, 550, 420, 550, 390, 525, 360, 507, 340, 490, 340, 478, 330, 462, 314, 460],
        "fore2": [215, 412, 215, 378, 240, 362, 250, 330, 290, 296, 326, 296, 326, 310, 312, 330, 296, 352, 283, 380, 277, 392, 268, 394, 256, 402, 246, 408, 236, 410, 226, 414],
    },
    "attack": {
        "junk": [192, 404, 212, 404, 212, 414, 192, 414],
        "horn": [225, 428, 227, 405, 228, 390, 233, 371, 239, 360, 244, 351, 248, 345, 256, 341, 268, 338, 282, 335, 298, 332, 300, 338, 287, 347, 279, 354, 273, 362, 266, 371, 258, 380, 250, 388, 244, 396, 238, 403, 235, 412, 234, 428],
        "horn2": [150, 440, 158, 415, 180, 398, 208, 400, 214, 408, 210, 432, 200, 430, 188, 427, 182, 440, 180, 475, 155, 475],
        "leg": [274, 512, 283, 505, 295, 512, 302, 530, 312, 535, 312, 552, 285, 552, 270, 530],
        "leg2": [303, 514, 312, 500, 322, 502, 322, 520, 340, 535, 342, 552, 318, 552, 302, 530],
        "fore": [270, 432, 269, 415, 273, 392, 279, 372, 285, 359, 292, 350, 298, 341, 302, 332, 310, 322, 325, 306, 345, 288, 400, 252, 465, 252, 465, 375, 435, 390, 418, 402, 405, 410, 385, 420, 350, 426, 320, 427, 300, 428, 288, 430],
        "hind": [292, 431, 300, 428, 320, 427, 350, 426, 385, 420, 405, 410, 418, 402, 435, 390, 490, 370, 490, 420, 468, 475, 430, 468, 405, 474, 380, 477, 345, 470, 330, 455, 318, 444, 304, 440],
        "fore2": [214, 410, 200, 402, 158, 365, 158, 318, 200, 296, 262, 296, 262, 325, 285, 332, 301, 341, 280, 372, 272, 390, 262, 388, 245, 400, 230, 405],
    },
    "hurt": {
        "marks": [[170, 270, 250, 270, 250, 337, 222, 353, 170, 353], [224, 340, 265, 340, 265, 402, 246, 398, 228, 384]],
        "horn": [264, 425, 264, 395, 268, 370, 285, 330, 310, 292, 334, 282, 334, 322, 320, 347, 300, 377, 284, 393, 276, 410, 274, 425],
        "horn2": [176, 388, 195, 390, 215, 398, 235, 409, 248, 419, 246, 430, 225, 430, 200, 427, 180, 412],
        "arm": [336, 468, 350, 464, 368, 472, 374, 482, 372, 492, 352, 490, 340, 480],
        "leg": [274, 502, 290, 510, 297, 530, 297, 546, 284, 544, 272, 525],
        "fore": [318, 422, 312, 412, 315, 395, 322, 375, 345, 340, 390, 288, 460, 282, 460, 380, 445, 440, 410, 447, 380, 446, 350, 445, 344, 432, 333, 421],
        "hind": [344, 445, 380, 446, 410, 447, 445, 440, 475, 470, 470, 545, 435, 556, 400, 540, 372, 520, 362, 500, 362, 486, 368, 480, 355, 466, 343, 455],
        "fore2": [247, 418, 240, 395, 215, 370, 172, 360, 168, 400, 180, 450, 196, 487, 235, 492, 244, 482, 238, 470, 234, 455, 234, 440, 240, 428],
        "hind2": [244, 484, 235, 493, 222, 500, 222, 530, 240, 560, 275, 582, 292, 577, 290, 546, 285, 540, 274, 528, 272, 512, 262, 500, 254, 490],
    },
}
JOINTS = {
    "idle": Joints({"fore": (316, 424), "hind": (336, 440), "fore2": (256, 418), "hind2": (250, 455), "horn": (268, 396), "horn2": (244, 402), "leg": (268, 492), "arm": (328, 458)}, (290, 445), -125, (318, 480), 70),
    "charge": Joints({"fore": (290, 432), "hind": (312, 455), "fore2": (256, 405), "hind2": (236, 470), "horn": (244, 420), "horn2": (220, 424), "leg": (276, 510), "arm": (308, 466)}, (262, 452), -130, (305, 492), 65),
    "attack": Joints({"fore": (284, 428), "hind": (304, 432), "fore2": (222, 404), "hind2": (232, 470), "horn": (231, 424), "horn2": (206, 426), "leg": (283, 508), "leg2": (313, 505)}, (258, 458), -150, (318, 482), 35),
    "hurt": Joints({"fore": (326, 428), "hind": (346, 450), "fore2": (250, 428), "hind2": (258, 496), "horn": (269, 420), "horn2": (244, 424), "arm": (340, 472), "leg": (282, 508)}, (292, 462), -125, (335, 495), 75),
}
# fmt: on


# The wings of `back`, which nothing crosses, and three marks on each: its
# root, its tip or tail, and an eye or a corner. Where those are on `idle`.
# fmt: off
BACK: dict[str, tuple[Poly, list[Point], list[Point]]] = {
    "fore2": ([289, 416, 270, 424, 255, 432, 235, 443, 200, 446, 140, 400, 140, 270, 200, 270, 250, 318, 268, 342, 282, 360, 287, 374, 284, 385, 278, 398, 284, 407], [(286, 412), (158, 285), (200, 384)], [(264, 412), (182, 289), (207, 390)]),
    "fore": ([352, 412, 366, 420, 382, 428, 398, 436, 415, 444, 440, 448, 500, 400, 500, 260, 440, 270, 395, 312, 372, 344, 356, 364, 353, 378, 357, 388, 361, 398, 354, 406], [(354, 412), (482, 283), (425, 440)], [(310, 424), (450, 285), (412, 437)]),
    "hind2": ([291, 417, 270, 425, 255, 433, 235, 444, 180, 500, 200, 530, 250, 565, 268, 562, 279, 510, 288, 475, 297, 447, 299, 432, 292, 424], [(290, 430), (253, 548), (206, 502)], [(258, 440), (224, 543), (191, 500)]),
    "hind": ([352, 414, 366, 421, 382, 429, 398, 437, 415, 445, 470, 490, 460, 520, 440, 530, 400, 565, 385, 562, 376, 530, 362, 497, 352, 470, 349, 440, 352, 428], [(350, 430), (402, 548), (452, 508)], [(334, 438), (409, 551), (457, 504)]),
}
# fmt: on


def dolls(
    poses: dict[str, Pic], parts: dict[str, dict[str, Poly | list[Poly]]]
) -> Dolls:
    whole = {
        ("idle", name): fitted(cut(poses["back"], poly), points, to)
        for name, (poly, points, to) in BACK.items()
    }
    return moths(poses, parts, JOINTS, whole)


def still(of: str) -> Moth:
    return Moth(of, Wing(of), Wing(of), Wing(of), Wing(of))


def beat(
    fore: float,
    hind: float,
    far: float,
    far2: float,
    fold: float = 1,
    by: Point = (0, 0),
    near: Point = (0, 0),
) -> tuple[Wing, ...]:
    """The four wings of `idle` turned so far (over 0 is clockwise: down for a
    near one, up for a far one), the far ones moved `by` and the near fore one
    `near`: a wing beaten right down has its root in further."""
    return (
        Wing("idle", fore, fold, by=near),
        Wing("idle", hind, fold),
        Wing("idle", far, fold, by=by),
        Wing("idle", far2, fold, by=by),
    )


def swept(
    of: str, fore: float, hind: float, far: float, fold: float = 1
) -> tuple[Wing, ...]:
    return Wing(of, fore, fold), Wing(of, hind, fold), Wing(of, far, fold)


# fmt: off
CUTS: dict[str, Moth] = {
    "idle1": Moth("idle", *beat(36, 14, -36, -14), tail=-6, horns=(-2, 5), legs=(-6, -6)),
    "idle3": Moth("idle", *beat(-24, -18, 24, 18), tail=5, horns=(5, -4), legs=(6, 6)),
    "ready": Moth("charge", *beat(24, 12, -24, -8), lean=-8, by=(4, 4), nod=3, tail=-10, horns=(10, 8), legs=(12, 12), arm=8),
    "ready2": Moth("charge", *beat(-18, -8, 14, 14), lean=-8, by=(2, 9), nod=3, tail=4, horns=(16, 14), legs=(18, 18), arm=14),
    "draw": Moth("charge", *beat(-12, -10, 32, 20, 0.85), lean=5, by=(12, -2), nod=-3, tail=8, horns=(-10, -8), legs=(6, 6)),
    "coil": Moth("charge", *swept("charge", -12, -5, 12, 0.92), lean=11, by=(12, 8), nod=-10, tail=34, horns=(16, 14), legs=(20, 20), arm=18),
    "push": Moth("charge", *beat(58, 26, -84, -6, 0.95, near=(-16, 4)), lean=-12, by=(8, 0), nod=5, tail=-22, horns=(20, 18), legs=(-22, -22), arm=-14),
    "lunge": Moth("attack", Wing("attack", 38, 0.75), Wing("attack", 18, 0.75), Wing("idle", 74, 0.75, by=(10, 4)), lean=-5, by=(0, 0), nod=4, tail=-10, horns=(14, 24), legs=(-26, -26)),
    "swing": Moth("attack", *swept("attack", 19, 8, 20, 0.85), lean=-2, nod=2, tail=8, horns=(8, 12), legs=(26, 26)),
    "follow": Moth("attack", *beat(54, 30, -92, -8, 0.95, (20, 6), (-20, 4)), lean=-7, by=(8, 2), nod=-3, tail=-16, horns=(-12, -8), legs=(10, 10)),
    "recover": Moth("charge", *beat(10, 6, -10, -4), lean=-3, by=(2, 4), tail=-6, horns=(-10, -8), legs=(8, 8)),
    "settle": Moth("idle", *beat(-16, -10, 16, 12, 0.92), lean=-2, by=(-2, 6), nod=-2, tail=14, horns=(8, 6), legs=(12, 12), arm=8),
    "flung": Moth("hurt", *swept("hurt", -20, -10, -14), Wing("hurt", -10), lean=15, by=(14, 0), nod=8, tail=26, horns=(-24, -18), legs=(24, 24), arm=-20),
    "reel": Moth("hurt", *swept("hurt", 22, 14, 20), Wing("hurt", 12), lean=-5, by=(4, 0), nod=-6, tail=-14, horns=(18, 14), legs=(-14, -14), arm=12),
    "steady": Moth("idle", *beat(18, 6, 12, 8), lean=5, by=(6, 2), nod=-3, tail=10, horns=(-12, -10), legs=(8, 8)),
}
# fmt: on


def held(of: str) -> Moth:
    """`of` as it is drawn: three wings, the far hind one behind them."""
    return Moth(of, *swept(of, 0, 0, 0))


# half way between two of those, or between one and the sheet's own drawing
# fmt: off
CUTS |= {
    "idle01": between(still("idle"), CUTS["idle1"], 0.5),
    "idle30": between(still("idle"), CUTS["idle3"], 0.5),
    "ready3": between(CUTS["ready"], CUTS["ready2"], 0.5),
    "draw2": Moth("charge", *swept("charge", -1, 10, -9, 1.08), lean=1, by=(3, 0), nod=-1, tail=3, horns=(6, 5), legs=(3, 3)),
    "coil2": between(held("charge"), CUTS["coil"], 0.5),
    "swing2": between(held("attack"), CUTS["swing"], 0.3),
    "steady2": between(still("idle"), CUTS["steady"], 0.3, nod=-2, horns=(6, 5)),
}
# fmt: on


# the eyes of `idle` with the black round them, and the line of the lids
# fmt: off
EYES = [[258, 424, 263, 412, 274, 405, 286, 405, 295, 413, 298, 428, 294, 441, 284, 449, 270, 450, 260, 441], [231, 424, 236, 418, 242, 420, 249, 432, 251, 443, 246, 449, 238, 446, 232, 436]]
LIDS = [[261, 430, 268, 438, 279, 440, 289, 436, 295, 427], [232, 430, 238, 438, 248, 440]]
# fmt: on
LID = (212, 206, 234)
# Sharpened as far as the others (0.7) the navy marks of the wings go black:
# 23.4% of `idle01` was dark, 20.5% of `idle` is, and the beat flickered.
EDGE = 0.35


def cuts(poses: dict[str, Pic]) -> dict[str, Pic]:
    doll = dolls(poses, PARTS)
    asleep = poses["idle"]
    for eye, lids in zip(EYES, LIDS, strict=True):
        asleep = stroked(painted(asleep, eye, LID), lids, 6)
    made = {name: moth(doll, JOINTS, m, EDGE) for name, m in CUTS.items()}
    return {**made, "blink": asleep}


# The later sheets' wings, and the new ready2 in its parts
# fmt: off
NEW: dict[str, dict[str, Poly | list[Poly]]] = {
    # wings beaten down
    "idle1": {
        "fore": [338,426, 345,428, 360,438, 380,453, 400,472, 415,488, 424,502, 430,520, 428,532, 433,545, 431,558, 425,572, 425,600, 418,618, 395,618, 380,592, 365,572, 352,550, 346,530, 342,510, 338,490, 334,470, 330,455, 335,448, 334,440, 340,432],
        "hind": [334,406, 345,411, 370,421, 400,435, 425,453, 445,475, 462,503, 470,528, 455,538, 445,533, 428,523, 424,504, 415,490, 400,474, 380,455, 360,440, 345,430, 337,424],
        "fore2": [230,440, 212,460, 197,485, 188,508, 184,540, 183,570, 185,588, 196,598, 208,597, 222,585, 234,565, 247,557, 258,547, 265,532, 270,524, 264,520, 258,512, 257,500, 260,487, 254,488, 248,482, 240,474, 237,462, 240,452, 234,444],
    },
    # and gathered over the back
    "idle3": {
        "horn": [262,405, 268,385, 270,365, 276,345, 290,328, 305,317, 318,306, 331,308, 327,330, 320,342, 311,352, 301,365, 289,378, 278,390, 272,405],
        "fore": [312,416, 314,400, 322,378, 329,360, 342,335, 367,307, 397,282, 428,264, 455,258, 470,260, 470,290, 465,305, 469,320, 466,335, 457,350, 466,362, 464,380, 456,398, 448,412, 432,424, 420,428, 400,431, 370,431, 345,430, 338,426, 334,418, 326,412],
        "hind": [338,428, 345,431, 370,432, 400,432, 420,429, 428,424, 447,433, 463,452, 476,475, 476,490, 466,505, 464,522, 452,532, 438,532, 423,520, 398,512, 378,501, 363,491, 350,476, 364,472, 364,462, 352,455, 345,447, 336,443, 341,436],
        "fore2": [253,386, 247,362, 244,335, 248,305, 258,278, 272,260, 286,259, 297,278, 301,292, 310,302, 316,315, 326,342, 332,358, 330,362, 321,382, 313,402, 312,380, 305,372, 295,376, 280,382, 268,385],
    },
    # all four out to the sides
    "push": {
        "fore": [308,416, 324,399, 354,380, 384,365, 414,354, 446,348, 481,347, 502,355, 504,370, 495,382, 486,392, 484,408, 474,422, 464,426, 464,442, 449,455, 433,464, 411,463, 386,461, 356,458, 331,452, 314,448, 318,440, 309,432, 308,424],
        "hind": [314,450, 331,453, 356,459, 386,462, 411,464, 430,474, 442,490, 448,502, 446,512, 435,524, 425,535, 422,548, 411,551, 399,547, 384,538, 369,528, 354,514, 341,492, 328,475, 316,465],
        "fore2": [114,368, 120,354, 141,353, 166,360, 186,372, 206,388, 214,396, 222,418, 216,430, 210,445, 210,458, 206,464, 191,464, 174,456, 160,443, 152,428, 148,415, 137,404, 130,394, 120,382],
        "hind2": [212,460, 220,470, 222,478, 224,490, 236,503, 246,506, 246,520, 244,530, 238,541, 228,545, 217,538, 211,527, 198,517, 186,505, 184,490, 188,473, 199,463],
    },
    "ready": {
        "fore": [304,430, 312,430, 327,438, 347,456, 367,476, 387,496, 402,512, 414,528, 417,548, 416,560, 419,575, 416,592, 412,605, 412,639, 380,639, 356,624, 341,607, 328,582, 318,557, 314,535, 311,510, 309,490, 307,470, 306,450, 305,440],
        "hind": [342,450, 360,458, 380,468, 400,474, 422,489, 438,510, 450,535, 452,550, 440,557, 425,552, 413,544, 411,530, 400,513, 385,497, 365,477, 345,458],
        "fore2": [209,455, 197,464, 181,483, 168,503, 156,528, 148,555, 146,580, 151,600, 168,604, 183,598, 198,583, 208,573, 220,568, 233,553, 243,543, 246,532, 240,520, 240,505, 232,504, 225,494, 217,490, 218,476, 218,470, 212,462],
    },
    "ready2": {
        "horn": [240,428, 243,404, 234,400, 219,388, 208,375, 199,362, 189,347, 189,329, 212,333, 228,337, 246,343, 260,360, 266,383, 264,400, 256,412, 248,428],
        "horn2": [148,351, 160,355, 180,366, 196,373, 210,386, 220,402, 226,418, 220,424, 212,418, 195,413, 178,407, 163,391, 152,374],
        "fore": [301,414, 301,395, 304,375, 309,352, 322,325, 342,296, 367,269, 393,249, 420,240, 437,240, 437,262, 435,280, 440,292, 440,310, 436,322, 443,338, 442,355, 434,370, 432,382, 417,396, 402,404, 385,411, 360,416, 335,421, 314,425, 310,420],
        "hind": [312,426, 335,422, 360,417, 385,412, 402,405, 414,394, 432,398, 453,412, 466,430, 464,442, 461,457, 449,470, 446,487, 437,495, 420,494, 400,488, 375,480, 355,470, 335,458, 320,446, 316,436],
        "fore2": [228,407, 218,392, 208,370, 202,345, 198,320, 198,295, 202,268, 211,247, 222,239, 234,241, 246,256, 250,267, 260,270, 271,285, 277,300, 289,304, 300,323, 305,340, 304,360, 303,385, 300,400, 296,412, 289,416, 288,400, 287,387, 280,390, 268,397, 255,400, 240,403],
        "arm": [198,430, 222,405, 240,398, 262,395, 290,384, 292,410, 302,413, 314,424, 319,437, 318,452, 316,464, 309,468, 309,478, 299,480, 297,491, 286,494, 280,503, 272,510, 262,507, 252,497, 244,504, 232,500, 222,493, 215,470, 200,460],
    },
}
# the new ready's feelers, with nothing behind them
HORNS: list[Poly] = [
    [240,428, 246,405, 238,398, 225,385, 205,365, 195,350, 190,333, 198,333, 215,345, 235,350, 252,366, 259,385, 258,400, 250,428],
    [130,386, 160,386, 185,381, 205,386, 220,400, 228,415, 226,422, 218,422, 210,414, 180,416, 150,411, 133,395],
]
# its far wing's whole outline, a feeler before it
FAR2: Poly = [228,407, 221,392, 211,370, 206,345, 202,320, 202,295, 205,270, 212,253, 222,245, 232,247, 241,258, 247,271, 257,275, 267,287, 274,304, 286,308, 296,325, 301,345, 304,365, 303,385, 299,400, 293,412]
# the new ready2's back, where its wings leave it bare
BACK2 = [317,444, 335,457, 355,469, 375,479]
# fmt: on
# The first two are laid with their eye on the idle's: what holds there holds
# for them. The push and the readies were moved with it.
HELD = JOINTS["idle"].at


def off(by: Point) -> Joints:
    at = {name: (x + by[0], y + by[1]) for name, (x, y) in HELD.items()}
    return replace(JOINTS["idle"], at=at)


JOINTS |= {
    "idle1": off((0, 0)),
    "idle3": off((0, 0)),
    "push": off((-20, 20)),
    "ready": off((-23, 17)),
    "ready2": off((-23, 17)),
}
# under the idle's collar, which is a little narrower than theirs
IN = (-11, 2)
CUTS2: dict[str, Moth] = {
    "idle1": replace(CUTS["idle1"], fore=Wing("idle1", by=IN), hind=Wing("idle1", by=IN), fore2=Wing("idle1", by=(5, -2)), hind2=None),
    "idle01": replace(CUTS["idle01"], fore=Wing("push", by=IN), hind=Wing("push", by=IN), fore2=Wing("push"), hind2=Wing("push")),
    "idle30": replace(CUTS["idle30"], fore=Wing("idle3", by=IN), hind=Wing("idle3", by=IN), fore2=Wing("idle3", -16), hind2=Wing("idle", 8)),
    "idle3": replace(CUTS["idle3"], fore=Wing("idle3", -9, by=IN), hind=Wing("idle3", -8, by=IN), fore2=Wing("idle3"), hind2=Wing("idle", 16)),
}  # fmt: skip


def wingless(part: Pic, more: float = 0.05) -> Pic:
    """A part of the body without the bits of wing its outline left on it: only
    a wing is of a light blue with more green (`more`) than red in it."""
    red, green, blue = part[..., 0], part[..., 1], part[..., 2]
    out = part.copy()
    out[(green > red + more) & (blue > 0.3) & (blue > green)] = 0
    return tidied(out, 60)


def redrawn(new: dict[str, Pic], poses: dict[str, Pic]) -> dict[str, Pic]:
    """The later sheets' wings on one body, the idle's or the new ready2's, for
    a beat goes round twice a second and another body in it flickers."""
    doll = dolls(
        {"idle": poses["idle"], "back": poses["back"]}, {"idle": PARTS["idle"]}
    )
    # its near feeler, before nothing, has some blue of its own
    for name in ("rest", "arm", "leg", "horn2", "horn"):
        doll["idle"][name] = wingless(
            doll["idle"][name], 0.1 if name == "horn" else 0.05
        )
    doll |= moths(new, NEW, JOINTS, shapes={("ready2", "fore2"): FAR2}, ring=0)
    beats = {name: moth(doll, JOINTS, m, EDGE) for name, m in CUTS2.items()}
    back = stroked(tidied(doll["ready2"]["rest"]), BACK2, 9)
    head = over(wingless(doll["ready2"]["arm"]), cut(new["ready"], *HORNS))

    def ready(of: str, by: Point = (0, 0), near: float = 0, far: float = 0) -> Pic:
        wings = {"fore2": far, "hind": near, "fore": near}
        fore2, hind, fore = (
            placed(
                # the far one goes on behind the feelers, the near ones end at the collar
                doll[of][name] if name == "fore2" else cut(new[of], NEW[of][name]),
                curl(deg, JOINTS[of].at[name], 170, whole=0.7),
                turn(by=by),
            )
            for name, deg in wings.items()
        )
        return tidied(over(fore2, back, hind, fore, head))

    return {
        **beats,
        "ready": ready("ready", near=-12),
        "ready2": ready("ready2"),
        "ready3": ready("push", (1, -3)),
    }
