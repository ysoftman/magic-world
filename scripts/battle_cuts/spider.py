"""The SPIDER's cuts. Its front legs do the striking: they rear up over the
head in the wind-up and come down in front of it, while the back ones keep
their claws where they stand and the body slides over them (_limbs.braced).
"""

from __future__ import annotations

from collections.abc import Callable

import numpy as np

from ._limbs import braced, limb, sealed
from .drawn import Between, Sheet
from .pins import joints, mixed, pinned, turned
from .rig import (
    CANVAS,
    Pic,
    Point,
    cut,
    empty,
    moved,
    over,
    painted,
    sampled,
    stamped,
    tidied,
    without,
)

BETWEEN = Between(
    "spider-between.png",
    0.72,
    {
        "pushB": (0, 2, 112, 0.96),
        "recoverA": (1, 1, 100, 1.03),
        "recoverB": (1, 2, 84, 1.04),
    },
)
# The first battle sheet's idle3 stands as high as its charge and its recover
# is its idle1 again, which has more black in it than the breath's others:
# those three are the second's, which came larger. Not used is the gap sheet's
# first frame, its legs under it: they are stretched out before it and after.
SHEETS = [
    Sheet(
        "spider-battle.png",
        0.5,
        "- - - -  - lunge - -  - reel gather -",
        flat="lunge reel gather",
    ),
    Sheet(
        "spider-battle-2.png",
        20 / 49,
        "- idle1 - idle3  - - - recover  - - - -",
        flat="idle1 idle3",
        at={"recover": (1356, 649)},
    ),
    Sheet(
        "spider-motion-1.png",
        0.5,
        "- ready ready2 -  - draw push -  - flung steady -",
        flat="ready ready2 draw push flung steady",
    ),
]

# fmt: off
# --- idle
HEAD_I = [229,452, 235,440, 239,428, 240,404, 252,403, 256,417, 268,416, 285,412, 298,402, 311,400, 311,420, 321,431, 326,446, 325,468, 316,484, 303,494, 291,504, 279,525, 264,525, 264,509, 251,506, 250,524, 238,524, 227,506, 228,490, 234,480, 228,470]
F1_I = [153,468, 160,450, 200,408, 204,398, 212,388, 225,388, 236,405, 241,440, 232,442, 222,428, 216,420, 210,432, 205,448, 180,476, 172,500, 171,529, 160,529, 152,505]
F1_I_J = [(240, 440), (218, 398), (206, 421), (168, 466), (163, 525)]
F2_I = [234,466, 221,460, 208,460, 197,470, 190,490, 187,530, 200,553, 211,553, 212,520, 222,490, 234,490]
F2_I_J = [(235, 478), (214, 467), (201, 505), (205, 548)]
N1_I = [329,464, 336,455, 346,457, 352,470, 352,515, 345,535, 328,561, 316,561, 318,540, 326,515, 330,490]
N1_I_J = [(340, 462), (340, 507), (324, 555)]
PINS_I = [(410, 556), (475, 528), (480, 462)]
# --- charge
HEAD_C = [236,410, 240,398, 249,390, 257,378, 260,362, 270,348, 275,352, 276,373, 290,375, 300,372, 315,364, 326,361, 326,376, 336,376, 350,369, 351,378, 340,398, 334,404, 341,408, 340,418, 330,420, 318,419, 312,428, 303,440, 296,454, 291,477, 268,477, 266,466, 256,464, 256,476, 242,476, 238,462, 236,440, 240,432, 236,425]
F1_C = [168,418, 171,398, 185,386, 212,368, 230,366, 240,380, 247,394, 244,402, 236,412, 226,410, 220,396, 212,396, 204,408, 186,420, 182,445, 169,445]
F1_C_J = [(240, 404), (220, 376), (186, 402), (174, 441)]
F3_C = [228,370, 229,350, 238,325, 262,311, 285,311, 286,337, 272,343, 255,351, 243,362, 238,372]
F2_C = [240,436, 228,432, 214,434, 206,446, 196,470, 195,492, 206,515, 219,531, 229,531, 226,500, 222,480, 230,462, 240,462]
F2_C_J = [(240, 450), (220, 443), (208, 482), (222, 527)]
A_C = [312,428, 319,418, 333,418, 336,430, 326,455, 313,480, 309,519, 291,519, 287,495, 287,470, 296,454, 303,440]
A_C_J = [(326, 425), (303, 470), (300, 514)]
PINS_C = [(337, 555), (415, 546), (463, 465), (400, 505)]
# --- attack
HEAD_A = [204,425, 206,410, 222,400, 232,390, 235,374, 246,359, 251,360, 254,385, 290,385, 300,389, 322,385, 323,393, 317,405, 326,418, 322,428, 322,440, 308,452, 309,459, 296,471, 282,483, 262,495, 226,496, 222,478, 221,466, 211,452, 210,440, 205,434]
F1_A = [163,408, 170,392, 206,348, 214,342, 226,342, 243,358, 241,372, 234,392, 230,392, 228,382, 220,369, 210,384, 200,400, 180,412, 176,432, 164,432]
F1_A_J = [(240, 390), (219, 354), (182, 392), (169, 428)]
F2_A = [150,480, 158,460, 180,450, 200,449, 214,456, 226,466, 226,480, 214,485, 200,482, 186,477, 176,490, 165,516, 153,516]
F2_A_J = [(228, 474), (192, 463), (165, 478), (158, 511)]
S_A = [212,545, 211,518, 226,500, 240,493, 262,496, 284,494, 290,484, 312,480, 322,482, 330,490, 326,504, 310,508, 290,522, 262,522, 246,522, 232,532, 224,546]
S_A_J = [(330, 491), (288, 506), (243, 504), (219, 541)]
PINS_A = [(430, 556), (483, 508), (485, 470)]
# --- idle2
HEAD_2 = [226,470, 230,452, 240,438, 240,416, 245,413, 252,420, 256,428, 268,424, 288,424, 297,412, 306,408, 312,408, 311,430, 320,442, 324,462, 320,484, 308,500, 292,506, 282,531, 266,531, 264,514, 251,513, 250,532, 240,531, 230,518, 228,496, 232,490, 227,484]
F1_2 = [153,492, 162,474, 186,448, 188,430, 200,416, 216,416, 226,428, 234,440, 232,462, 226,462, 212,452, 205,452, 198,480, 180,500, 174,538, 163,538, 155,518]
F1_2_J = [(234, 452), (207, 428), (194, 446), (167, 486), (166, 534)]
N1_2 = [272,560, 273,545, 300,518, 312,513, 318,478, 323,467, 335,467, 341,478, 337,518, 322,540, 286,560]
N1_2_J = [(330, 473), (324, 519), (278, 556)]

# the slivers of the mouth and the striking leg between HEAD_A and S_A
SLIVERS_A = [200,480, 278,480, 286,468, 304,480, 320,494, 330,512, 330,560, 200,560]
# --- the shade under a head and between the legs, where a part leaves the body bare
UNDER_I = [246,430, 262,418, 312,412, 326,436, 330,455, 352,455, 352,510, 312,508, 290,500, 262,500, 246,486, 240,470, 240,448]
UNDER_C = [264,384, 300,372, 345,376, 345,498, 318,492, 304,484, 290,460, 262,456, 252,440, 250,410]
UNDER_A = [240,404, 262,398, 326,386, 345,440, 345,498, 322,496, 306,476, 280,460, 250,458, 232,452]
UNDER_2 = [246,440, 262,426, 312,418, 330,466, 342,478, 342,518, 300,512, 250,506, 238,490, 238,460]
# --- the ball where the head and its ears were on it, from how far away it is filled; the attack's far leg, cut off behind the head, too
BALL_I = [[282,398, 314,396, 328,426, 300,426, 284,416]], (0, -28)
STUB_I = [[250,408, 274,408, 280,434, 256,434]], (-7, -20)
BALL_C = [[318,362, 352,362, 352,392, 340,404, 322,396]], (-4, -30)
BALL_A = [[298,380, 328,378, 332,420, 322,442, 308,412, 298,398]], (8, -26)
STUB_A = [[260,384, 292,384, 292,414, 260,414]], (0, -16)
BALL_2 = [[288,404, 316,402, 328,434, 300,434, 290,424]], (0, -30)
STUB_2 = [[254,412, 278,412, 284,440, 258,440]], (-6, -18)
# the near leg's rim, under the belly
SLIVER_I = [312,512, 362,508, 354,562, 312,562]
# the rim between idle2's fang and near leg
SLIVER_2 = [262,514, 314,514, 314,564, 262,564]
# its chest, seen under the raised head
# where a head meets the body
NECK = [225,340, 350,340, 356,520, 225,520]
CHEST_C = [304,436, 334,424, 338,474, 318,484, 308,470]
# --- the lids and the line where they meet, on the idle
LIDS = [
    [232,456, 236,451, 243,451, 249,459, 251,472, 247,476, 232,476],
    [259,466, 262,456, 272,450, 284,450, 292,457, 294,468, 288,476, 262,476],
    [291,446, 298,440, 306,444, 308,452, 304,456, 294,456],
]
SHUT = [
    [229,466, 239,472, 251,466, 251,472, 240,479, 229,473],
    [257,465, 275,474, 295,463, 295,470, 276,481, 257,472],
    [290,447, 299,452, 309,446, 309,451, 299,457, 290,452],
]
# --- the later sheets
# the idle's upper far leg behind the ball, which the motion sheet's cells came
# without, and how far off it goes in each
FAR_LEG = [392,446, 394,404, 411,375, 424,366, 444,366, 458,382, 488,420, 490,470, 474,468, 468,451, 456,437, 445,424, 437,408, 428,420, 418,432, 404,444]
FAR_LEG_BY = {"ready": (11, -7), "ready2": (14, 11), "draw": (17, 2), "steady": (5, 5)}
# the ready's two left legs: the upper comes down and the lower steps out under it
READY_UP = [138,474, 138,448, 160,414, 186,398, 226,386, 246,390, 258,418, 262,432, 242,452, 236,440, 226,420, 195,434, 178,440, 166,468, 152,476]
READY_UP_J = [(250, 440), (235, 397), (185, 418), (152, 458)]
READY_LOW = [178,548, 176,520, 188,490, 204,460, 218,446, 238,449, 239,486, 228,482, 216,500, 206,520, 200,548]
READY_LOW_J = [(243, 468), (222, 458), (198, 498), (190, 540)]
# the reel's eyes came round and with no brow: idle1's over them, from so far off
EYES_R = [
    ([240,428, 246,420, 262,424, 270,436, 268,452, 256,460, 244,456], (-12, 34)),
    ([274,432, 284,424, 304,426, 309,436, 309,456, 302,468, 286,470, 276,460], (-16, 25)),
]
# the background left in the loop of the lunge's far leg
BLOT_L = [256,384, 266,378, 274,386, 274,398, 262,402, 256,398]
# fmt: on
READY = joints("""
 eyeL 252 463  eyeR 285 469  eyeS 311 452  fangL 248 500  fangR 282 505  ear 318 417  crown 278 425  cheek 325 480
 kneeC 276 392  top 380 340  mark 378 380  left 312 380  right 440 385  low 335 505
 kneeN 354 465  shinN 355 515  clawN 340 553  kneeM 387 445  shinM 427 505  clawM 423 553
 kneeE 433 430  shinE 473 465  clawE 489 518
""")
READY2 = joints("""
 eyeL 249 484  eyeR 283 487  eyeS 309 470  fangL 249 515  fangR 282 525  ear 315 433  crown 275 443  cheek 325 497
 kneeC 270 397  top 368 353  mark 363 396  left 300 395  right 430 400  low 335 518
 kneeN 350 465  shinN 345 510  clawN 315 555  kneeM 387 447  shinM 427 495  clawM 436 545
 kneeE 432 430  shinE 473 465  clawE 488 515
""")
GATHER = joints("""
 clawA 162 525  clawB 222 545  clawC 272 556  clawD 405 558  clawE 463 538  clawF 477 502
 kneeA 205 428  shinA 185 490  kneeB 232 405  shinB 195 485  kneeC 262 395
 kneeN 330 475  shinN 312 520  kneeM 365 440  shinM 403 510
 kneeE 437 455  shinE 455 498  kneeF 440 418  shinF 470 465
 eyeL 237 488  eyeR 280 488  fangL 245 530  fangR 272 532  ear 303 432  crown 270 445  cheek 305 500
 top 360 357  mark 360 400  left 285 400  right 428 410  low 345 525
""")
DARK = (13, 9, 28)
CHEST = (45, 29, 79)
LID = (110, 54, 156)
BLACK = (3, 3, 8)


def cuts(p: dict[str, Pic]) -> dict[str, Pic]:
    idle, idle2, charge, attack = (p[k] for k in ("idle", "idle2", "charge", "attack"))

    def bare(pic: Pic, under: list[int], patches: list, *gone: list[int]) -> Pic:
        out = over(painted(empty(), under, DARK), without(pic, *gone))
        for (poly,), by in patches:
            out = stamped(out, poly, by, pic)
        return tidied(out, 300)

    body_i = bare(idle, UNDER_I, [STUB_I, BALL_I], HEAD_I, F1_I, F2_I, N1_I, SLIVER_I)
    body_2 = bare(idle2, UNDER_2, [STUB_2, BALL_2], HEAD_2, F1_2, N1_2)
    body_c = bare(charge, UNDER_C, [BALL_C], HEAD_C, F1_C, F2_C, F3_C, A_C)
    body_c = painted(body_c, CHEST_C, CHEST)
    body_a = bare(attack, UNDER_A, [BALL_A, STUB_A], HEAD_A, F1_A, F2_A, S_A, SLIVERS_A)
    head_i, head_2, head_c = cut(idle, HEAD_I), cut(idle2, HEAD_2), cut(charge, HEAD_C)
    head_a = cut(attack, HEAD_A)

    # a leg of a pose, to be put at other joints
    def leg(pic: Pic, poly: list[int], was: list[Point]) -> Callable[..., Pic]:
        part = cut(pic, poly)
        return lambda *now: limb(part, was, now)

    f1i, f2i, n1i = (
        leg(idle, F1_I, F1_I_J),
        leg(idle, F2_I, F2_I_J),
        leg(idle, N1_I, N1_I_J),
    )
    f12, n12 = leg(idle2, F1_2, F1_2_J), leg(idle2, N1_2, N1_2_J)
    f1c, f2c, ac = (
        leg(charge, F1_C, F1_C_J),
        leg(charge, F2_C, F2_C_J),
        leg(charge, A_C, A_C_J),
    )
    # the wind-up's third far leg curls up and back; what is drawn of it has no
    # root to raise it by, so it is the first one's, the other way round
    part = moved(cut(charge, F1_C), size=(-1, 1))
    f3c = lambda *now: limb(part, [(640 - x, y) for x, y in F1_C_J], now)
    f1a, f2a, strike = (
        leg(attack, F1_A, F1_A_J),
        leg(attack, F2_A, F2_A_J),
        leg(attack, S_A, S_A_J),
    )

    out = {}
    out["coil"] = over(
        f1c((250, 404), (218, 356), (184, 366), (160, 398)),
        f3c((258, 404), (232, 360), (226, 332), (242, 320)),
        f2c((246, 456), (220, 440), (206, 474), (208, 516)),
        braced(body_c, (8, 6), 2, pins=PINS_C),
        moved(head_c, 7, (310, 420), (8, 2)),
        strike((338, 452), (332, 396), (300, 352), (262, 356)),
    )
    out["swing"] = over(
        f2a((228, 472), (195, 460), (169, 479), (163, 515)),
        f1a((240, 391), (215, 357), (175, 394), (160, 435)),
        braced(body_a, (-3, -2), -1.5, pins=PINS_A),
        moved(head_a, 3, (300, 430), (0, 6)),
        strike((331, 491), (301, 516), (259, 523), (231, 553)),
    )
    out["follow"] = over(
        f2a((224, 484), (192, 474), (166, 486), (156, 518)),
        f1a((236, 402), (208, 372), (174, 414), (158, 458)),
        braced(body_a, (-6, 8), -3, pins=PINS_A),
        moved(_half_shut(head_a, 0.72), -8, (310, 440), (-6, 14)),
        strike((330, 500), (286, 510), (240, 514), (210, 547)),
    )
    out["settle"] = over(
        f1i((238, 446), (212, 404), (200, 428), (160, 470), (156, 524)),
        f2i((235, 486), (212, 474), (198, 512), (200, 548)),
        braced(body_i, (-3, 9), -1, pins=PINS_I),
        moved(head_i, -4, (320, 460), (-4, 10)),
        n1i((336, 470), (322, 508), (298, 552)),
    )
    out["uncurl"] = over(
        f1i((238, 454), (212, 412), (201, 432), (170, 480), (172, 532)),
        f2i((236, 490), (216, 476), (204, 512), (208, 549)),
        braced(body_i, (2, 14), 0, pins=PINS_I),
        moved(head_i, -4, (320, 460), (1, 18)),
        n1i((340, 474), (336, 514), (308, 554)),
    )
    # the breath's other half steps: the belly goes first, the head after it.
    # The second drawing stands with its hind claws lower, so they step half way
    low = without(body_2, SLIVER_2)
    steps = [(402, 556), (468, 542, 3, -7), (484, 490, -2, -14), (214, 538)]
    out["idle01"] = over(
        f1i((239, 443), (217, 402), (205, 425), (167, 469), (163, 527)),
        f2i((235, 481), (214, 469), (201, 506), (205, 548)),
        braced(body_i, (0, 5), 0, pins=PINS_I),
        moved(head_i, -1, (320, 460), (0, 2)),
        n1i((339, 465), (338, 508), (318, 555)),
    )
    out["idle12"] = over(
        f12((235, 449), (210, 421), (197, 441), (167, 481), (165, 532)),
        braced(low, (1, 0), 0, pins=steps),
        moved(head_2, -1, (320, 470), (1, -3)),
        n12((334, 471), (328, 515), (294, 552)),
    )
    out["idle23"] = over(
        f12((235, 447), (209, 419), (196, 439), (166, 479), (163, 530)),
        braced(low, (0, 0), 0, pins=steps),
        moved(head_2, 1, (320, 470), (0, -1.5)),
        n12((333, 470), (326, 514), (287, 551)),
    )
    out["idle30"] = over(
        f1i((239, 440), (216, 400), (204, 423), (166, 467), (161, 523)),
        f2i((235, 479), (214, 468), (200, 505), (203, 545)),
        braced(body_i, (0, 6), 0, pins=PINS_I),
        moved(head_i, 1, (320, 460), (0, 3)),
        n1i((339, 464), (334, 507), (312, 552)),
    )
    out["draw2"] = over(
        f1c((241, 409), (219, 378), (185, 405), (172, 448)),
        f3c((254, 410), (232, 368), (240, 338), (267, 325)),
        f2c((242, 455), (218, 446), (207, 486), (220, 530)),
        braced(body_c, (-2, 4), 0, pins=PINS_C),
        moved(head_c, -2, (310, 420), (-1, 4)),
        ac((325, 431), (304, 476), (302, 519)),
    )
    # the near leg's knee is up before its claw
    out["coil2"] = over(
        f1c((245, 404), (219, 366), (185, 383), (166, 420)),
        f3c((256, 404), (232, 362), (232, 332), (252, 318)),
        f2c((243, 453), (220, 442), (207, 478), (215, 522)),
        braced(body_c, (4, 3), 1, pins=PINS_C),
        moved(head_c, 3.5, (310, 420), (4, 1)),
        strike((336, 446), (340, 394), (318, 360), (288, 382)),
    )
    out["swing2"] = over(
        f2a((228, 473), (193, 462), (167, 479), (160, 513)),
        f1a((240, 390), (218, 355), (180, 392), (166, 430)),
        braced(body_a, (-1, -1), -0.5, pins=PINS_A),
        moved(head_a, 1, (300, 430), (0, 1)),
        strike((330, 491), (293, 510), (248, 511), (223, 545)),
    )
    out["uncurl2"] = over(
        f1i((239, 445), (216, 403), (204, 425), (169, 471), (166, 527)),
        f2i((235, 482), (215, 470), (202, 507), (206, 548)),
        braced(body_i, (0, 5), 0, pins=PINS_I),
        moved(head_i, -1.5, (320, 460), (0, 7)),
        n1i((340, 466), (339, 509), (319, 555)),
    )
    out["steady2"] = over(
        f1i((241, 441), (219, 399), (207, 422), (170, 465), (165, 523)),
        f2i((236, 479), (215, 467), (202, 505), (207, 548)),
        braced(body_i, (2, 1), 0.3, pins=PINS_I),
        moved(head_i, 2, (320, 460), (3, 2)),
        n1i((341, 463), (339, 507), (320, 555)),
    )
    shut = idle
    for lid, line in zip(LIDS, SHUT, strict=True):
        shut = painted(painted(shut, lid, LID), line, BLACK)
    out["blink"] = shut
    # it goes by turns with gather, whose gap behind the ear is too wide to
    # seal: were its own sealed, the gap would blink
    gaps = {"gather2": 5}
    return {
        k: v if k == "blink" else tidied(sealed(v, gaps.get(k, 9), NECK), 200)
        for k, v in out.items()
    }


def redrawn(new: dict[str, Pic], poses: dict[str, Pic]) -> dict[str, Pic]:
    """The cells that came a leg short with the idle's, the reel with idle1's eyes, and the gather's breath in."""
    new = {n: ungreened(p) for n, p in new.items()}
    out = dict(new)
    leg = cut(poses["idle"], FAR_LEG)
    for name, by in FAR_LEG_BY.items():
        out[name] = over(moved(leg, by=by), new[name])
    legs = [
        limb(cut(new["ready"], poly), was, now)
        for poly, was, now in (
            (READY_UP, READY_UP_J, [(250, 446), (234, 404), (193, 438), (166, 482)]),
            (READY_LOW, READY_LOW_J, [(244, 474), (217, 454), (186, 494), (168, 538)]),
        )
    ]
    rest = without(new["ready"], READY_UP, READY_LOW)
    rest = pinned(rest, READY, mixed(READY, READY2, 0.5))
    out["ready3"] = tidied(over(moved(leg, by=(12, 2)), *legs, rest), 200)
    for poly, by in EYES_R:
        out["reel"] = stamped(out["reel"], poly, by, new["idle1"])
    out["lunge"] = without(new["lunge"], BLOT_L)
    at = turned(GATHER, "eyeL eyeR fangL fangR ear crown cheek", by=(-1, -7))
    at = turned(at, "top mark", by=(0, -6))
    at = turned(at, "left right kneeA kneeB kneeC kneeM kneeF", by=(0, -4))
    at = turned(at, "kneeN kneeE shinB", by=(0, -2))
    out["gather2"] = pinned(new["gather"], GATHER, at)
    return out


def ungreened(pic: Pic) -> Pic:
    """`pic` with the green the key left in its lines made outline: it has none of its own."""
    r, g, b = pic[..., 0], pic[..., 1], pic[..., 2]
    out = pic.copy()
    out[(g > r + 0.03) & (g > b - 0.02), :3] = [c / 255 for c in BLACK]
    return out


def _half_shut(head: Pic, open_: float) -> Pic:
    """The bite's head with its jaw `open_` times as far down: what is under the upper fangs' roots pressed up to them."""
    top, foot = 452, 496
    y, x = np.mgrid[0:CANVAS, 0:CANVAS].astype(np.float64)
    down = y - top
    was = np.where(
        down < (foot - top) * open_, down / open_, down + (foot - top) * (1 - open_)
    )
    return sampled(head, x, np.where(down > 0, top + was, y))
