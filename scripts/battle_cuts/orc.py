"""The ORC's cuts: a club in the far hand, brought down with both."""

from __future__ import annotations

import cv2
import numpy as np

from .drawn import Between, Sheet
from .pins import Joints, joints, mixed, pinned
from .pins import turned as swung
from .puppet import INK, Step, behind, bent, cleared, lifted, part, sealed, turned
from .rig import Pic, Point, Poly, cut, empty, outlined, over, painted, tidied, without

BETWEEN = Between(
    "orc-between.png",
    0.72,
    {
        "lungeA": (0, 1, 55, 1),
        "lungeB": (0, 2, 82, 1),
        "followA": (1, 1, 80, 0.97),
        "followB": (1, 2, 71, 0.95),
    },
)
SHEETS = [
    Sheet(
        "orc-battle.png",
        0.595,
        "- idle1 - -  - lunge - follow  - reel gather -",
        at={"follow": 1099},
    ),
    Sheet(
        "orc-motion-1.png",
        0.595,
        "- ready ready2 -  - draw - -  - flung steady -",
        at={"draw": 482, "flung": 468},
    ),
    # its ready2 is not used: all but the idle2 again, its club out of the cell
    Sheet("orc-motion-2.png", 0.595, "- - - -  - - push -  - - - -"),
]

SHADE = (52, 84, 38)
LID = (118, 160, 48)

# fmt: off
# idle
HEAD_I = [205, 395, 216, 400, 231, 409, 245, 414, 262, 412, 285, 413, 302, 408, 314, 400, 322, 390, 328, 378, 331, 366, 338, 365, 347, 358, 354, 345, 361, 330, 368, 326, 374, 300, 382, 297, 382, 225, 290, 225, 205, 300]
FIST_I = [196, 497, 100, 430, 100, 335, 205, 338, 214, 400, 214, 426, 226, 431, 234, 436, 235, 446, 231, 456, 231, 466, 234, 474, 240, 477, 238, 489, 234, 500, 226, 503]
UPPER_I = [237, 420, 242, 414, 248, 414, 253, 420, 255, 430, 262, 440, 266, 452, 259, 462, 250, 466, 246, 475, 234, 474, 231, 466, 231, 456, 235, 446, 234, 436, 231, 429]
NEAR_I = [362, 346, 356, 357, 349, 368, 347, 384, 351, 398, 362, 401, 364, 414, 374, 424, 379, 432, 380, 444, 370, 455, 365, 466, 366, 482, 378, 494, 395, 502, 440, 502, 445, 400, 405, 360, 385, 344]
FRONT_I = [200, 580, 200, 516, 232, 516, 236, 504, 238, 488, 245, 477, 252, 473, 264, 474, 273, 480, 280, 490, 283, 502, 291, 509, 300, 512, 300, 580]
BACK_I = [350, 580, 350, 535, 352, 518, 347, 508, 348, 496, 352, 490, 360, 493, 365, 484, 372, 482, 378, 492, 400, 500, 412, 502, 440, 520, 440, 580]
# the strap's end over the shoulder, which the ear hides
STRAP_I = [335, 330, 374, 330, 374, 345, 353, 347, 345, 358, 338, 363]
LIDS_I = [
    ([268, 350, 276, 343, 290, 337, 294, 340, 294, 350, 288, 357, 278, 360, 270, 358], [265, 351, 272, 356, 281, 358, 289, 355, 296, 347, 297, 351, 291, 359, 282, 363, 272, 361, 265, 356]),
    ([231, 345, 234, 345, 240, 352, 242, 356, 238, 361, 232, 357], [230, 354, 236, 357, 243, 354, 243, 358, 237, 362, 230, 359]),
]
# charge
ARMS_C = [240, 420, 236, 404, 233, 392, 231, 378, 225, 366, 221, 356, 222, 342, 218, 330, 218, 318, 226, 312, 234, 302, 240, 290, 245, 278, 248, 275, 262, 269, 272, 264, 280, 260, 290, 257, 298, 254, 305, 251, 314, 247, 332, 240, 350, 215, 350, 160, 290, 150, 240, 165, 225, 205, 210, 235, 180, 245, 150, 290, 145, 340, 160, 395, 210, 412]
HEAD_C = [236, 404, 243, 412, 262, 414, 278, 412, 292, 406, 303, 399, 313, 389, 321, 377, 326, 364, 330, 361, 340, 360, 347, 350, 352, 343, 362, 332, 365, 305, 372, 303, 385, 280, 385, 240, 332, 240, 314, 247, 305, 251, 298, 254, 290, 257, 280, 260, 272, 264, 262, 269, 248, 275, 245, 278, 240, 290, 234, 302, 226, 312, 218, 318, 218, 330, 222, 342, 221, 356, 225, 366, 231, 378, 233, 392]
FRONT_C = [180, 580, 180, 518, 214, 518, 214, 480, 224, 467, 234, 462, 244, 465, 254, 469, 264, 474, 267, 486, 270, 498, 276, 504, 284, 508, 286, 580]
BACK_C = [362, 580, 362, 530, 350, 520, 344, 510, 340, 500, 340, 488, 352, 492, 358, 486, 361, 474, 368, 467, 380, 470, 390, 470, 398, 476, 440, 500, 445, 580]
# attack
HEAD_A = [203, 415, 222, 426, 233, 435, 245, 440, 262, 441, 275, 438, 290, 432, 302, 424, 310, 414, 315, 402, 317, 390, 318, 378, 326, 374, 333, 360, 336, 346, 341, 334, 345, 312, 352, 300, 352, 230, 270, 228, 180, 330, 190, 390]
ARM_A = [340, 349, 352, 344, 368, 345, 381, 354, 388, 370, 387, 386, 380, 397, 366, 408, 365, 430, 359, 445, 352, 452, 351, 466, 345, 482, 328, 495, 328, 514, 322, 531, 312, 541, 290, 541, 272, 537, 258, 529, 250, 523, 130, 535, 130, 415, 185, 415, 215, 437, 240, 457, 255, 470, 268, 478, 274, 472, 290, 471, 290, 455, 295, 441, 303, 432, 306, 414, 312, 402, 319, 397, 318, 384, 322, 367, 330, 356]
FRONT_A = [228, 580, 228, 534, 243, 526, 258, 529, 272, 537, 290, 541, 312, 541, 322, 538, 326, 580]
BACK_A = [395, 580, 395, 530, 385, 520, 378, 510, 370, 500, 374, 488, 382, 480, 390, 470, 402, 464, 415, 467, 428, 474, 440, 474, 480, 520, 480, 580]
# side
HEAD_S = [200, 378, 210, 395, 222, 401, 238, 398, 250, 397, 262, 392, 272, 384, 281, 373, 286, 361, 288, 351, 297, 350, 306, 341, 315, 327, 322, 306, 334, 290, 352, 280, 365, 240, 365, 200, 260, 200, 165, 320, 175, 365]
FAR_S = [228, 430, 232, 422, 240, 421, 244, 430, 249, 441, 257, 449, 265, 456, 269, 464, 267, 474, 266, 500, 258, 510, 235, 508, 195, 504, 100, 440, 100, 365, 185, 370, 205, 410, 214, 434]
NEAR_S = [324, 352, 332, 346, 345, 341, 365, 343, 400, 365, 450, 410, 450, 450, 425, 470, 385, 466, 379, 456, 376, 446, 372, 430, 367, 418, 364, 408, 345, 407, 336, 398, 330, 392, 320, 388, 318, 378, 318, 365]
FRONT_S = [215, 580, 215, 516, 258, 514, 268, 500, 272, 486, 282, 478, 292, 477, 302, 478, 310, 484, 316, 491, 325, 491, 333, 494, 338, 500, 330, 512, 322, 530, 322, 580]
BACK_S = [335, 580, 335, 535, 348, 525, 335, 512, 336, 500, 345, 497, 355, 500, 367, 500, 369, 490, 372, 484, 384, 484, 392, 482, 425, 480, 425, 580]
# hurt
HEAD_H = [232, 378, 243, 392, 252, 396, 262, 399, 285, 399, 305, 396, 320, 389, 330, 380, 338, 368, 341, 355, 350, 356, 360, 346, 368, 333, 373, 322, 385, 322, 415, 320, 415, 250, 340, 250, 300, 250, 225, 290, 215, 330, 215, 360]
FAR_H = [248, 397, 262, 402, 264, 412, 268, 425, 268, 445, 264, 455, 254, 465, 246, 468, 250, 478, 248, 492, 232, 497, 190, 485, 120, 430, 120, 325, 200, 325, 220, 360, 224, 412, 240, 412]
NEAR_H = [362, 362, 366, 352, 380, 345, 410, 350, 445, 390, 440, 442, 385, 443, 375, 434, 355, 430, 340, 420, 331, 405, 331, 390, 338, 378, 350, 370]
FRONT_H = [205, 580, 205, 516, 235, 516, 240, 480, 250, 472, 266, 473, 275, 480, 284, 492, 290, 505, 300, 512, 300, 580]
BACK_H = [345, 580, 345, 520, 347, 505, 347, 490, 356, 486, 362, 474, 375, 470, 388, 476, 396, 486, 404, 494, 412, 505, 430, 520, 430, 580]
# fmt: on


def cuts(poses: dict[str, Pic]) -> dict[str, Pic]:
    return Orc(poses).all()


HAIR_I = [
    290,
    225,
    294,
    270,
    304,
    276,
    306,
    284,
    318,
    288,
    330,
    290,
    345,
    300,
    390,
    300,
    390,
    225,
]
HAIR_C = [
    303,
    235,
    301,
    270,
    307,
    282,
    318,
    288,
    334,
    296,
    350,
    305,
    395,
    305,
    395,
    235,
]
HAIR_A = [
    255,
    225,
    255,
    280,
    268,
    288,
    270,
    296,
    290,
    298,
    312,
    302,
    330,
    305,
    355,
    300,
    355,
    225,
]
HAIR_S = [
    262,
    205,
    262,
    250,
    272,
    258,
    274,
    266,
    288,
    270,
    300,
    276,
    325,
    286,
    365,
    280,
    365,
    205,
]
HAIR_H = [
    333,
    250,
    333,
    270,
    338,
    284,
    350,
    296,
    362,
    306,
    373,
    307,
    381,
    322,
    395,
    328,
    420,
    320,
    420,
    250,
]
TIES = {
    "I": (315, 284),
    "C": (315, 284),
    "A": (283, 296),
    "S": (283, 268),
    "H": (348, 292),
}
CORE_I = [
    246,
    408,
    266,
    384,
    330,
    352,
    372,
    350,
    396,
    372,
    392,
    410,
    372,
    450,
    366,
    485,
    260,
    480,
    268,
    450,
    254,
    425,
]
CORE_C = [
    238,
    400,
    262,
    375,
    330,
    350,
    372,
    360,
    372,
    440,
    362,
    480,
    262,
    480,
    262,
    440,
    246,
    420,
]
CORE_S = [
    232,
    396,
    262,
    370,
    300,
    345,
    345,
    342,
    372,
    360,
    374,
    400,
    368,
    440,
    372,
    480,
    275,
    480,
    264,
    440,
    240,
    425,
]
# under the skirt, where a hip that has moved leaves a gap over a leg
LAP = {
    "I": [246, 462, 368, 462, 364, 484, 345, 494, 285, 494],
    "C": [250, 456, 370, 460, 362, 476, 345, 490, 276, 486],
    "A": [362, 455, 425, 455, 415, 474, 385, 484, 362, 500],
    "S": [276, 462, 372, 462, 376, 488, 330, 496, 280, 482],
}
HIP = (320, 475)
# the far arm above its elbow, when it is held off the chest that hides it: (x, y, radius)
SHOULDER, ELBOW = (276, 414, 16), (251, 443, 13)


# the idle's joints, for the cuts that only sway it: held by them it bends in
# one piece, with no cut edge to line (lines drawn in made its breath blink)
AT_I = joints("""
    tuft 335 250  tip 365 290  tie 312 280  skull 262 300  nape 325 330
    brow 235 345  eye 285 350  ear 350 335  jaw 300 400  chin 235 400
    neck 356 358  chest 300 432  belt 320 465  skirt 312 505
    shoulder 385 375  elbow 408 425  fist 400 480
    far 252 445  wrist 215 470  grip 205 440  club 170 395  tip2 150 360
    knee 255 490  shin 262 522  knee2 385 498  shin2 390 522
    s1 208 550  s2 235 550  s3 262 550  s4 290 550
    s5 360 555  s6 383 555  s7 406 555  s8 428 555
""")
# where the sheet has them breathed out
AT_I2 = joints("""
    tuft 335 272  tip 368 306  tie 311 303  skull 260 326  nape 322 356
    brow 232 373  eye 283 377  ear 345 358  jaw 298 427  chin 234 427
    neck 354 369  chest 301 446  belt 321 472  skirt 313 508
    shoulder 382 386  elbow 406 433  fist 402 485
    far 256 454  wrist 218 476  grip 208 446  club 173 401  tip2 153 366
    knee 256 495  shin 262 523  knee2 386 502  shin2 390 523
    s1 208 550  s2 235 550  s3 262 550  s4 290 550
    s5 360 555  s6 383 555  s7 406 555  s8 428 555
""")
HAIR = "tuft tip"
HEAD = "tie skull nape brow eye ear jaw chin"
TRUNK = "neck chest belt"
NEAR = "shoulder elbow fist"
FAR = "far wrist grip club tip2"


def moved(x: float, y: float, *steps: Step) -> Point:
    """Where `steps` put a point."""
    for deg, about, by in steps:
        c, s = np.cos(np.radians(deg)), np.sin(np.radians(deg))
        dx, dy = x - about[0], y - about[1]
        x, y = about[0] + by[0] + c * dx - s * dy, about[1] + by[1] + s * dx + c * dy
    return x, y


def sleeve(upper: Step, body: Step) -> Pic:
    """The far upper arm, in its shade, from the chest to where the elbow went."""
    x, y, r = SHOULDER
    ends = [(*moved(x, y, body), r)]
    x, y, r = ELBOW
    ends.append((*moved(x, y, upper, body), r))
    ring = np.radians(np.arange(0, 360, 15))
    rim = np.concatenate(
        [np.stack([x + r * np.cos(ring), y + r * np.sin(ring)], 1) for x, y, r in ends]
    )
    hull = cv2.convexHull(rim.astype(np.float32)).reshape(-1)
    return outlined(painted(empty(), hull.tolist(), SHADE), width=4, colour=INK)


# the new ready, and where the new ready2 has what it is held by
AT_R = joints("""
    tuft 317 235  tip 362 282  tie 303 275  skull 260 285  nape 332 315
    brow 220 330  eye 272 347  ear 340 325  jaw 285 400  chin 230 392
    neck 330 375  chest 295 435  belt 310 465  skirt 312 515
    shoulder 367 365  elbow 420 390  fist 427 445
    far 210 435  wrist 185 430  grip 160 412  club 157 340  tip2 155 250  butt 170 465
    knee 252 490  shin 255 520  knee2 380 490  shin2 395 525
    s1 215 545  s2 245 545  s3 275 545  s5 372 550  s6 400 550  s7 427 550
""")
AT_R2 = joints("""
    tuft 307 254  tip 350 302  tie 292 292  skull 247 305  nape 320 335
    brow 207 347  eye 262 367  ear 325 345  jaw 275 417  chin 217 412
    neck 317 390  chest 285 445  belt 305 476  skirt 310 522
    shoulder 360 380  elbow 415 405  fist 427 455
    far 215 460  wrist 192 452  grip 165 455  club 140 380  tip2 117 320  butt 192 492
    knee 252 497  shin 260 525  knee2 372 502  shin2 387 530
    s1 220 545  s2 250 545  s3 280 545  s5 365 550  s6 393 550  s7 420 550
""")
# the new gather
AT_G = joints("""
    tuft 302 262  tip 352 312  tie 292 302  skull 255 315  nape 322 340
    brow 212 362  eye 270 382  ear 332 352  jaw 280 430  chin 225 420
    neck 330 400  chest 290 460  belt 305 480  skirt 315 525
    shoulder 367 380  elbow 415 435  fist 410 475
    far 230 455  wrist 207 485  grip 205 505  club 150 465  tip2 112 445
    knee 250 495  shin 255 525  knee2 370 500  shin2 390 525
    s1 215 545  s2 245 545  s3 275 545  s5 380 550  s6 405 550  s7 430 550
""")
# the club in the new ready2 with the fist on it, and in the gather and the
# follow as far as the hand it is slid under
CLUB_R2 = [
    60,
    290,
    177,
    290,
    180,
    418,
    196,
    422,
    202,
    440,
    198,
    464,
    206,
    496,
    212,
    520,
    60,
    520,
]
CLUB_G = [60, 400, 170, 400, 196, 448, 196, 494, 184, 497, 180, 520, 60, 520]
CLUB_F = [60, 440, 175, 440, 222, 480, 222, 575, 60, 575]


def redrawn(new: dict[str, Pic], poses: dict[str, Pic]) -> dict[str, Pic]:
    """The new ones' clubs back in the cell, which they reached out of, and what moves with them made of them."""
    at = swung(AT_R2, "grip club tip2 butt", 10, "wrist")
    fist = turned(cut(new["ready2"], CLUB_R2), (10, AT_R2["wrist"], (0, 0)))
    ready2 = sealed(over(cleared(new["ready2"], CLUB_R2, by=0), fist))
    # a thread of the butt's old edge
    ready2 = without(ready2, [201, 485, 216, 485, 216, 510, 201, 510])
    clubs = {}
    for name, poly, turn in (
        ("gather", CLUB_G, (12, (200, 490), (10, 0))),
        ("follow", CLUB_F, (0, (0, 0), (15, 0))),
    ):
        club = turned(cut(new[name], poly), turn)
        clubs[name] = over(club, without(new[name], poly))
    risen = swung(AT_G, f"{HAIR} {HEAD}", by=(1, -9))
    risen = swung(risen, TRUNK, by=(0, -5))
    risen = swung(risen, NEAR, by=(1, -5))
    risen = swung(risen, "grip club tip2", 3, "wrist")
    return {
        **clubs,
        "ready2": ready2,
        "ready3": pinned(new["ready"], AT_R, mixed(AT_R, at, 0.5)),
        "gather2": pinned(clubs["gather"], AT_G, risen),
    }


class Orc:
    def __init__(self, p: dict[str, Pic]) -> None:
        idle, wind, blow, side, hurt = (
            p[n] for n in ("idle", "charge", "attack", "side", "hurt")
        )
        self.p = p
        self.heads = {}
        for k, pic, head, hair in (
            ("I", idle, HEAD_I, HAIR_I),
            ("C", wind, HEAD_C, HAIR_C),
            ("A", blow, HEAD_A, HAIR_A),
            ("S", side, HEAD_S, HAIR_S),
            ("H", hurt, HEAD_H, HAIR_H),
        ):
            h = part(pic, head)
            self.heads[k] = (
                part(without(h, hair), [0, 0, 640, 0, 640, 640, 0, 640]),
                part(h, hair),
            )
        self.fistI, self.upperI, self.nearI = (
            part(idle, b) for b in (FIST_I, UPPER_I, NEAR_I)
        )
        self.headI, self.bodyI = lifted(idle, HEAD_I)
        self.armsC, self.armA = part(wind, ARMS_C), part(blow, ARM_A)
        self.farS, self.nearS = part(side, FAR_S), part(side, NEAR_S)
        self.farH, self.nearH = part(hurt, FAR_H), part(hurt, NEAR_H)
        self.legs = {
            "I": (part(idle, FRONT_I), part(idle, BACK_I)),
            "C": (part(wind, FRONT_C), part(wind, BACK_C)),
            "A": (part(blow, FRONT_A), part(blow, BACK_A)),
            "S": (part(side, FRONT_S), part(side, BACK_S)),
            "H": (part(hurt, FRONT_H), part(hurt, BACK_H)),
        }

        def trunk(pic: Pic, over_it: list[Poly], legs: list[Poly]) -> Pic:
            return tidied(without(cleared(pic, *over_it), *legs), 200)

        self.trunks = {
            "I": behind(
                trunk(
                    idle, [HEAD_I, FIST_I, UPPER_I, NEAR_I, STRAP_I], [FRONT_I, BACK_I]
                ),
                CORE_I,
                SHADE,
            ),
            "C": behind(
                trunk(wind, [HEAD_C, ARMS_C], [FRONT_C, BACK_C]), CORE_C, SHADE
            ),
            "A": trunk(blow, [HEAD_A, ARM_A], [FRONT_A, BACK_A]),
            "S": behind(
                trunk(side, [HEAD_S, FAR_S, NEAR_S], [FRONT_S, BACK_S]), CORE_S, SHADE
            ),
        }
        # its near arm hides the attack's chest: the side's, bent as far
        self.trunks["A"] = over(
            turned(self.trunks["S"], (-20, HIP, (34, 6))), self.trunks["A"]
        )
        for k, lap in LAP.items():
            self.trunks[k] = behind(self.trunks[k], lap, INK)

    def head(self, k: str, *steps: Step, tail: float = 0) -> Pic:
        """A pose's head with its tuft of hair turned `tail` more about the tie."""
        skull, hair = self.heads[k]
        return over(
            turned(hair, (tail, TIES[k], (0, 0)), *steps), turned(skull, *steps)
        )

    def all(self) -> dict[str, Pic]:
        names = """idle1 idle3 ready ready2 draw coil push lunge swing follow recover settle gather uncurl flung reel steady
            idle01 idle12 idle23 idle30 ready3 draw2 coil2 swing2 gather2 uncurl2 steady2"""
        return {
            **{n: getattr(self, n)() for n in names.split()},
            "blink": self.blink(),
        }

    def legged(
        self,
        k: str,
        by: Point,
        front: Point = (0, 0),
        back: Point = (0, 0),
        knee: float = 0,
        rear: str | None = None,
        heel: float = 0,
        toe: float = 0,
    ) -> Pic:
        """A pose's legs (`rear` another's back one) under hips that went `by`, the feet moved `front` and `back`, the front one turned `heel` about its heel and the back one `toe` about its toes."""
        f, b = self.legs[k][0], self.legs[rear or k][1]
        return over(
            turned(bent(b, by, back, knee), (toe, (380 + back[0], 556), (0, 0))),
            turned(bent(f, by, front, -knee), (heel, (285 + front[0], 552), (0, 0))),
        )

    def standing(
        self,
        lean=0.0,
        by=(0, 0),
        head=(0, (0, 0)),
        tail=0.0,
        near=(0, (0, 0)),
        club=(0, (0, 0)),
        arm=(0, (0, 0)),
        face="I",
        legs=None,
        knee=0.0,
    ) -> Pic:
        """The idle taken apart: `lean` and `by` are the trunk's over the hips, the rest is on top of it."""
        body = (lean, HIP, by)
        upper = (arm[0], (250, 412), arm[1])
        return sealed(
            over(
                sleeve(upper, body),
                turned(self.upperI, upper, body),
                self.legged("I", by, knee=knee) if legs is None else legs,
                turned(self.trunks["I"], body),
                turned(self.fistI, (club[0], (228, 458), club[1]), upper, body),
                self.head(face, (head[0], (290, 395), head[1]), body, tail=tail),
                turned(self.nearI, (near[0], (378, 378), near[1]), body),
            )
        )

    def winding(
        self,
        turn,
        lean,
        by,
        legs,
        head="C",
        nod=(0, (0, 0)),
        tail=0.0,
        arms_by=(0, 0),
        apart=False,
    ) -> Pic:
        """The club over the shoulder: `turn` is both arms' about where they come from under the chin."""
        body = (lean, HIP, by)
        arms = turned(self.armsC, (turn, (236, 392), arms_by), body)
        rest = over(
            legs,
            turned(self.trunks["C"], body),
            self.head(head, (nod[0], (290, 395), nod[1]), body, tail=tail),
        )
        # a club this near the hair is not to be inked into one with it
        if apart:
            return sealed(over(arms, sealed(rest)), reach=1, hole=40)
        return sealed(over(arms, rest))

    def blow(
        self, turn, lean, by, legs, trunk="A", nod=(0, (0, 0)), tail=0.0, arm_by=(0, 0)
    ) -> Pic:
        """The club brought down: `turn` is the near arm's about its shoulder, from where it is on the ground."""
        return sealed(
            over(
                legs,
                turned(self.trunks[trunk], (lean, HIP, by)),
                self.head("A", (nod[0], (300, 420), nod[1]), tail=tail),
                turned(self.armA, (turn, (350, 378), arm_by)),
            )
        )

    def bending(self, at: Joints) -> Pic:
        """The idle held by its joints at `at`, the head over the rest."""
        body = " ".join(n for n in AT_I if n not in f"{HAIR} {HEAD}".split())
        return over(
            pinned(self.bodyI, AT_I, at, body),
            pinned(self.headI, AT_I, at, f"{HAIR} {HEAD}"),
        )

    def breathing(self, chest, head, club, hair) -> Pic:
        """The idle on its way to the breath let out, each of its own share of it."""
        at = mixed(
            AT_I, AT_I2, chest, (HEAD, head), (f"{FAR} fist", club), (HAIR, hair)
        )
        return self.bending(at)

    def swaying(
        self, lean, by, head=(0, (0, 0)), tail=0.0, near=0.0, club=0.0, knee=0.0
    ) -> Pic:
        """The idle bent at its joints over feet that stay: `lean` and `by` are the trunk's over the hips, the rest is on top of it."""
        at = swung(AT_I, HAIR, tail, "tie")
        at = swung(at, f"{HAIR} {HEAD}", head[0], (290, 395), head[1])
        at = swung(at, NEAR, near, (378, 378))
        at = swung(at, "grip club tip2", club, "wrist")
        at = swung(at, f"{HAIR} {HEAD} {TRUNK} {NEAR} {FAR}", lean, HIP, by)
        at = swung(at, "skirt", by=by)
        at = swung(at, "knee knee2", by=(by[0] / 2 - knee, by[1] / 2))
        return self.bending(at)

    def idle01(self) -> Pic:
        return self.breathing(0.5, 0.15, 0.1, 0.05)

    def idle1(self) -> Pic:
        return self.breathing(0.8, 0.5, 0.4, 0.35)

    def idle12(self) -> Pic:
        return self.breathing(1, 0.85, 0.8, 0.75)

    def idle23(self) -> Pic:
        return self.breathing(0.55, 0.85, 0.9, 0.95)

    def idle3(self) -> Pic:
        return self.breathing(0.2, 0.45, 0.6, 0.65)

    def idle30(self) -> Pic:
        return self.breathing(0, 0.12, 0.2, 0.3)

    def ready(self) -> Pic:
        return self.standing(
            lean=-5,
            by=(0, 5),
            head=(-2, (-2, 4)),
            tail=3,
            near=(8, (0, 0)),
            club=(-14, (0, 0)),
            arm=(22, (-8, -8)),
            # its near thigh is cut where the fist hid it: only unmoved does the fist still hide that
            legs=self.legged("I", (0, 0)),
        )

    def ready2(self) -> Pic:
        return self.standing(
            lean=-8,
            by=(-2, 14),
            head=(0, (-2, 8)),
            tail=-8,
            near=(16, (0, 0)),
            club=(-11, (0, 0)),
            arm=(34, (-12, -10)),
            legs=self.legged("I", (0, 0)),
        )

    def ready3(self) -> Pic:
        return self.standing(
            lean=-6.5,
            by=(-1, 10),
            head=(-1, (-2, 6)),
            tail=-2,
            near=(12, (0, 0)),
            club=(-12, (0, 0)),
            arm=(28, (-10, -9)),
            legs=self.legged("I", (0, 0)),
        )

    def draw(self) -> Pic:
        by = (4, 3)
        return self.winding(
            -46,
            2,
            by,
            self.legged("C", by),
            head="I",
            nod=(1, (-2, -4)),
            tail=6,
            arms_by=(8, 0),
        )

    def draw2(self) -> Pic:
        by = (2, 2)
        return self.winding(
            -13, 1, by, self.legged("C", by), nod=(1, (0, 0)), tail=8, arms_by=(2, 6)
        )

    def coil(self) -> Pic:
        by = (8, 8)
        return self.winding(
            11,
            4,
            by,
            self.legged("C", by, knee=3),
            nod=(-2, (0, 4)),
            tail=40,
            arms_by=(2, -15),
            apart=True,
        )

    def coil2(self) -> Pic:
        by = (4, 4)
        return self.winding(
            6,
            2,
            by,
            self.legged("C", by, knee=1.5),
            nod=(-1, (0, 2)),
            tail=20,
            arms_by=(1, -7),
            apart=True,
        )

    def push(self) -> Pic:
        by = (-10, 4)
        return self.winding(
            -14,
            -7,
            by,
            self.legged("S", (-20, 4), front=(-24, -6), rear="C", back=(10, 0), heel=8),
            tail=12,
            arms_by=(12, 4),
        )

    def lunge(self) -> Pic:
        by = (-8, 8)
        return self.winding(
            -42,
            -13,
            by,
            self.legged("S", (-22, 8), front=(-40, 0), rear="C", back=(26, 0)),
            nod=(5, (0, 0)),
            tail=16,
            arms_by=(58, 22),
        )

    def swing(self) -> Pic:
        by = (8, 8)
        return self.blow(
            36,
            -13,
            by,
            self.legged("S", (0, 8), front=(-24, 0), rear="A", back=(4, 0)),
            "S",
            (7, (18, -18)),
            14,
            (4, -4),
        )

    def swing2(self) -> Pic:
        legs = self.legged("S", (4, 2), front=(0, 0), rear="A")
        return self.blow(9, 1, (2, 0), legs, "A", (3, (6, -8)), 10, (2, -4))

    def follow(self) -> Pic:
        by = (-8, 14)
        return self.blow(
            -14,
            -8,
            by,
            self.legged("A", by, knee=4),
            "A",
            (-10, (-6, 22)),
            -14,
            (0, -7),
        )

    def recover(self) -> Pic:
        by = (4, 6)
        return self.blow(
            20, -5, by, self.legged("C", by), "S", (6, (14, -14)), 8, (4, -6)
        )

    def settle(self) -> Pic:
        return self.standing(
            lean=-4,
            by=(0, 10),
            head=(-1, (-2, 8)),
            tail=-8,
            near=(5, (0, 2)),
            club=(-22, (4, 4)),
            arm=(-4, (0, 0)),
            knee=4,
        )

    def gather(self) -> Pic:
        return self.standing(
            lean=-8,
            by=(4, 20),
            head=(-5, (-4, 18)),
            tail=8,
            near=(10, (0, 4)),
            club=(-42, (6, 0)),
            arm=(-6, (4, 0)),
            knee=7,
            face="C",
        )

    def gather2(self) -> Pic:
        return self.standing(
            lean=-7,
            by=(3, 13),
            head=(-3, (-3, 17)),
            tail=0,
            near=(8, (0, 0)),
            club=(-41, (6, 2)),
            arm=(-5, (4, 0)),
            knee=6,
            face="C",
        )

    def uncurl(self) -> Pic:
        return self.standing(
            lean=-4,
            by=(0, 10),
            head=(-2, (-2, 8)),
            tail=-10,
            near=(4, (0, 0)),
            club=(-20, (4, 0)),
            arm=(-4, (0, 0)),
            knee=4,
        )

    def uncurl2(self) -> Pic:
        return self.swaying(
            -1.5, (0, 3), (-1, (-1, 5)), tail=5, near=1, club=-8, knee=1
        )

    def flung(self) -> Pic:
        by = (14, 2)
        return self.standing(
            9,
            by,
            (10, (0, 9)),
            14,
            (-34, (0, 0)),
            (-30, (0, 0)),
            (16, (-2, -6)),
            "H",
            self.legged("H", by, front=(2, -8), heel=10),
        )

    def reel(self) -> Pic:
        by = (4, 10)
        return self.standing(
            -4,
            by,
            (-5, (-2, 13)),
            -14,
            (-14, (0, 0)),
            (-36, (4, 2)),
            (-2, (8, -2)),
            "H",
            self.legged("H", by, front=(8, 0), knee=4),
        )

    def steady(self) -> Pic:
        return self.standing(
            lean=3,
            by=(3, 4),
            head=(4, (2, 3)),
            tail=8,
            near=(-8, (0, 0)),
            club=(-8, (0, 2)),
            arm=(-4, (0, 0)),
            knee=2,
        )

    def steady2(self) -> Pic:
        return self.swaying(1, (1, 1), (2.5, (1, 2)), tail=-5, near=-2, club=-4)

    def blink(self) -> Pic:
        out = self.p["idle"]
        for lid, lash in LIDS_I:
            out = painted(painted(out, lid, LID), lash, INK)
        return out
