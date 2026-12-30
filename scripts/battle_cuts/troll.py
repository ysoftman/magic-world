"""The TROLL KING's cuts: a club lifted over the crown and brought to the ground with both hands."""

from __future__ import annotations

import numpy as np

from .drawn import Between, Sheet
from .pins import joints, mixed, pinned
from .pins import turned as swung
from .puppet import Step, bent, cleared, lifted, rimmed, sealed, turned
from .rig import (
    Pic,
    Point,
    Poly,
    area,
    cut,
    empty,
    outlined,
    over,
    painted,
    tidied,
    without,
)

# the club from one hand into two and up over the crown, then down. drawB is
# as tall as the foe's window lets it stand as it rears (y 203, the window's
# foot 202: BattleScene FOE_REAR_SHAPE)
BETWEEN = Between(
    "troll-king-between.png",
    0.70,
    {
        "drawA": (0, 1, 60, 0.97),
        "drawB": (0, 2, 75, 0.955),
        "swingA": (1, 1, 58, 1),
        "swingB": (1, 2, 68, 1),
    },
)

SHEETS = [
    # its two of the breath are not used: their lines are blacker and thicker
    # than the first sheet's either side of them, and it blinked as it breathed
    Sheet(
        "troll-king-battle.png",
        0.951,
        "- - - -  - lunge - follow  - reel gather -",
        stand={"follow": (1048, 1194), "reel": (406, 561)},
        # its back foot where the attack's is
        by={"follow": (14.5, 0)},
    ),
    Sheet(
        "troll-king-motion-1.png",
        0.951,
        "- ready ready2 -  - draw push -  - flung steady -",
        at={"ready": 487, "flung": 447},
    ),
]

INK = (1, 1, 20)
# the shaded green under its chin and arms
SHADE = (70, 86, 42)
LID = (120, 126, 44)

# fmt: off
# idle
HEAD_I = [185, 200, 312, 196, 312, 214, 307, 234, 297, 243, 295, 262, 299, 272, 306, 267, 318, 262, 336, 262, 341, 268, 339, 292, 332, 300, 328, 315, 318, 321, 307, 320, 307, 340, 304, 350, 297, 353, 295, 363, 286, 366, 284, 374, 208, 374, 200, 366, 183, 350, 183, 312, 193, 300, 190, 270]
LIDS_I = [
    ([250, 306, 276, 306, 276, 316, 264, 316, 264, 318, 250, 318], [248, 317, 264, 317, 264, 315, 276, 315, 276, 320, 266, 320, 266, 324, 248, 324]),
    ([208, 307, 226, 307, 226, 316, 208, 316], [207, 315, 226, 315, 226, 322, 207, 322]),
]
# the far arm and the club up to the lines they share with the body
ARM_I = [80, 440, 80, 395, 110, 360, 160, 366, 206, 418, 206, 374, 216, 372, 244, 372, 244, 388, 254, 388, 254, 398, 264, 398, 264, 428, 258, 431, 254, 440, 254, 449, 243, 450, 242, 459, 237, 461, 236, 471, 234, 484, 235, 500, 235, 511, 205, 512, 180, 512, 150, 500]
# charge
ARMS_C = [185, 385, 222, 392, 232, 387, 240, 372, 250, 361, 250, 350, 262, 346, 272, 337, 272, 300, 262, 295, 261, 276, 270, 268, 277, 262, 276, 237, 285, 233, 289, 226, 304, 217, 318, 215, 327, 225, 345, 227, 370, 230, 415, 205, 415, 165, 380, 120, 330, 120, 300, 135, 265, 170, 230, 175, 195, 205, 150, 240, 125, 285, 125, 310, 150, 350]
HEAD_C = [277, 262, 270, 268, 261, 276, 262, 295, 272, 300, 273, 337, 268, 347, 275, 357, 295, 358, 325, 357, 335, 352, 340, 338, 352, 334, 367, 335, 378, 333, 377, 322, 366, 316, 366, 305, 380, 303, 380, 275, 357, 268, 354, 262, 354, 228, 345, 227, 327, 225, 318, 215, 304, 217, 289, 226, 285, 233, 276, 237]
FRONT_C = [175, 580, 175, 525, 198, 510, 190, 500, 190, 475, 205, 455, 222, 445, 233, 443, 243, 448, 252, 452, 253, 461, 262, 468, 268, 477, 274, 486, 277, 500, 275, 515, 286, 520, 286, 580]
BACK_C = [362, 580, 362, 530, 375, 518, 365, 512, 350, 508, 343, 497, 344, 482, 350, 472, 356, 464, 362, 455, 375, 447, 385, 444, 397, 450, 405, 455, 415, 470, 440, 490, 450, 515, 462, 530, 462, 580]
# attack
HEAD_A = [230, 230, 337, 230, 337, 262, 322, 264, 314, 282, 316, 297, 325, 300, 328, 316, 338, 305, 352, 296, 369, 297, 369, 322, 362, 342, 347, 352, 335, 351, 336, 372, 334, 386, 326, 389, 314, 392, 314, 403, 262, 404, 252, 396, 243, 390, 242, 372, 238, 360, 232, 350, 225, 345, 228, 312, 236, 296, 240, 285, 230, 278]
CROWN_A = [230, 230, 337, 230, 337, 262, 322, 264, 314, 282, 313, 292, 306, 297, 248, 297, 245, 290, 240, 280, 230, 278]
FRONT_S = [200, 580, 200, 498, 240, 498, 247, 480, 255, 468, 265, 455, 280, 452, 296, 452, 300, 465, 308, 475, 318, 482, 318, 500, 305, 535, 300, 545, 290, 580]
BACK_S = [345, 580, 345, 530, 335, 512, 335, 495, 338, 482, 348, 480, 350, 470, 358, 460, 372, 458, 380, 470, 390, 478, 392, 490, 420, 492, 435, 500, 435, 580]
# hurt
BACK_A = [388, 580, 388, 530, 400, 515, 393, 505, 385, 490, 387, 478, 395, 470, 400, 455, 410, 450, 418, 444, 445, 444, 452, 450, 465, 455, 485, 520, 485, 580]
# a near arm without the ball it turns in: that stays under it on the trunk
# the outline of the back leg beside the loincloth
# and past the loincloth's corners
SCRAPS_C = [[401, 420, 415, 420, 415, 475, 401, 455], [212, 425, 229, 425, 229, 455, 212, 455]]
# the loincloth, open where the legs were cut from under it
CLOTH = [200, 428, 480, 428, 480, 540, 200, 540]
# the dirt the club throws up, to the club and the fist, and the foot behind them
GROUND_A = [140, 505, 203, 505, 203, 541, 264, 541, 264, 533, 322, 533, 330, 520, 337, 506, 344, 500, 356, 512, 372, 512, 388, 505, 392, 520, 392, 580, 140, 580]
# the club up to the line it shares with the far arm
STICK_A = [130, 440, 130, 395, 150, 365, 190, 365, 203, 392, 206, 410, 214, 420, 214, 438, 224, 442, 224, 452, 234, 462, 234, 470, 244, 472, 244, 480, 253, 482, 253, 520, 264, 522, 264, 560, 170, 560, 170, 505, 150, 470]
# the far arm's line over the club
SPUR_A = [197, 330, 250, 330, 250, 410, 214, 410, 212, 388, 197, 382]
# the club's side that was against the arm
STICK_RIM_A = [197, 382, 280, 382, 280, 490, 244, 490, 197, 400]
# where the club and the fist are lined under
UNDER_A = [190, 500, 382, 500, 382, 551, 190, 551]
# where a part runs on into the body with no line between
# the body where the head and the arms were
CORE_C = [236, 385, 240, 330, 264, 290, 330, 268, 382, 285, 402, 330, 398, 385, 375, 420, 345, 432, 270, 432, 246, 412]
# the grip and the club of the wind-up, without the arms
# the received ones' clubs up to the fist, and the butt past it
CLUB_R = [20, 260, 160, 260, 172, 395, 172, 403, 160, 415, 150, 420, 138, 422, 131, 427, 20, 427]
KNOB_R = [181, 466, 190, 461, 200, 460, 211, 463, 222, 470, 222, 505, 180, 505, 178, 478]
CLUB_R2 = [20, 320, 140, 320, 160, 400, 167, 432, 166, 446, 158, 455, 150, 460, 138, 463, 128, 466, 20, 466]
KNOB_R2 = [184, 492, 195, 483, 205, 484, 214, 490, 224, 500, 224, 525, 186, 525, 183, 505]
CLUB_G = [20, 380, 130, 390, 172, 448, 179, 460, 179, 486, 172, 492, 166, 498, 158, 502, 20, 512]
CLUB_W = [20, 420, 140, 426, 150, 429, 172, 429, 174, 445, 172, 458, 165, 461, 158, 468, 150, 480, 150, 560, 20, 560]
KNOB_W = [203, 419, 228, 418, 231, 424, 231, 441, 214, 444, 203, 441]
CLUB_F = [20, 440, 195, 478, 207, 482, 215, 486, 224, 492, 231, 500, 233, 512, 226, 522, 215, 528, 205, 532, 190, 545, 170, 575, 20, 575]
CLUB_S = [20, 340, 150, 350, 185, 410, 196, 425, 197, 452, 188, 458, 176, 463, 160, 468, 20, 480]
# fmt: on

# the idle's joints, for the cuts that only sway it: held by them it bends in
# one piece, with no cut edge to line (lines drawn in made its breath blink)
AT_I = joints("""
    crown 252 215  brow 245 285  jaw 250 362  ear 325 285
    temple 195 290  chin 205 362  cheek 292 340
    neck 332 350  hump 372 262  chest 320 380  waist 270 425  side 368 430  cloth 320 495
    shoulder 415 300  elbow 415 410  fist 400 490
    far 232 380  bend 235 440  wrist 222 475  club 150 445  tip 105 400
    knee 262 480  shin 262 522  calf 395 522
    s1 200 552  s2 225 552  s3 250 552  s4 275 552  s5 302 552
    s6 350 556  s7 372 556  s8 395 556  s9 418 556  s10 440 556
""")
# where the sheet has them breathed out: further back, hardly lower
AT_I2 = joints("""
    crown 265 218  brow 256 286  jaw 260 363  ear 334 286
    temple 206 291  chin 216 363  cheek 302 341
    neck 339 351  hump 375 263  chest 329 381  waist 279 426  side 375 431  cloth 327 495
    shoulder 420 302  elbow 420 411  fist 405 490
    far 243 381  bend 246 441  wrist 232 478  club 166 446  tip 121 401
    knee 269 481  shin 265 522  calf 396 522
    s1 200 552  s2 225 552  s3 250 552  s4 275 552  s5 302 552
    s6 350 556  s7 372 556  s8 395 556  s9 418 556  s10 440 556
""")
# the wind-up's
AT_C = joints("""
    crown 310 232  gold 284 258  gold2 337 258  brow 310 285  nose 300 325  ear 372 300  jaw 290 345  jowl 370 345
    chest 310 395  belly 290 425  waist 375 420  cloth 305 470  hem 308 510
    shoulder 252 350  elbow 200 345  bend 205 285  fists 250 220  butt 160 290  club 330 185  tip 380 170
    knee 235 475  shin 235 515  knee2 390 480  shin2 405 515
    s1 195 552  s2 222 552  s3 248 552  s4 275 552  s5 372 556  s6 397 556  s7 420 556  s8 445 556
""")
# the attack's
AT_A = joints("""
    crown 285 250  brow 285 330  jaw 285 390  ear 350 325
    temple 243 312  chin 255 385  cheek 318 385
    hump 390 285  chest 310 430  waist 440 425  cloth 365 490
    shoulder 405 335  elbow 365 430  fist 295 505
    far 235 330  bend 235 420  wrist 258 480
    grip 250 505  club 205 440  tip 180 395  butt 235 540
    knee 430 475  calf 435 515  s1 395 556  s2 420 556  s3 445 556  s4 470 556
""")
# the received ones': ready, ready2, gather, draw and flung
AT_R = joints("""
    crown 255 235  brow 235 270  jaw 245 360  ear 315 290  tusk 202 335
    hump 320 260  shoulder 370 295  chest 320 370  belly 330 410  waist 300 430  cloth 322 495
    elbow 445 355  fist 455 430
    bend 220 420  wrist 165 445  club 115 360  tip 95 305  knob 195 477
    knee 255 470  s1 220 535  s2 290 535  knee2 380 490  shin2 440 500  s3 405 545  s4 450 545
""")
AT_R2 = joints("""
    crown 247 265  brow 230 305  jaw 235 387  ear 307 320  tusk 192 360
    hump 315 275  shoulder 365 330  chest 320 400  belly 325 435  waist 285 450  cloth 322 510
    elbow 425 390  fist 430 465
    bend 210 440  wrist 165 465  club 105 410  tip 75 360  knob 200 497
    knee 255 475  s1 220 535  s2 285 535  knee2 375 500  shin2 420 510  s3 385 545  s4 425 545
""")
AT_G = joints("""
    crown 255 265  brow 240 305  jaw 245 395  ear 320 315  tusk 205 370
    hump 340 280  shoulder 375 340  chest 300 410  back 430 370  waist 430 435  cloth 307 490
    elbow 370 420  fist 345 520
    bend 210 430  wrist 190 490  club 120 440  tip 80 430
    knee 250 470  s1 230 540  s2 280 540  knee2 420 490  s3 415 542  s4 460 542
""")
AT_D = joints("""
    crown 315 215  brow 300 260  jaw 305 330  ear 385 265  tusk 260 310
    chest 320 370  belly 320 410  shoulder 415 325  elbow 470 390  fist 400 440
    bend 225 390  wrist 155 355  club 170 260  tip 175 180  knob 155 410
    cloth 320 500  knee 265 470  s1 215 535  s2 285 535  knee2 375 485  s3 370 545  s4 420 545
""")
AT_F = joints("""
    crown 445 220  brow 420 255  jaw 385 300  chin 430 320  ear 490 285
    chest 380 350  belly 390 395  side 450 390  waist 400 420  cloth 350 460  hem 440 450
    shoulder 480 315  elbow 520 360  hand 545 430  tips 570 470
    far 345 310  wrist 255 390  tip 160 290
    knee 310 440  toes 225 475  knee2 405 480  s1 375 545  s2 430 545
""")
HEAD = "crown brow jaw ear temple chin cheek"
TRUNK = "neck hump chest waist side"
NEAR = "shoulder elbow fist"
FAR = "far bend wrist club tip"

HIP = (320, 430)
# where each head's crown sits
SEAT = {"I": (252, 258), "C": (310, 265), "A": (276, 296)}


def limb(pic: Pic, *polys: Poly, bare: Poly | None = None) -> Pic:
    """What of `pic` is in `polys`, outlined where it was cut but for in `bare`, where it runs on into the body."""
    out = tidied(cut(pic, *polys), 300)
    lined = outlined(out, width=7, colour=INK)
    if bare is not None:
        open_side = area(bare)
        lined[open_side] = out[open_side]
    return lined


class Troll:
    def __init__(self, p: dict[str, Pic]) -> None:
        idle, wind, blow, side = (p[n] for n in ("idle", "charge", "attack", "side"))
        self.p = p
        self.skull, self.gold = (
            limb(without(blow, CROWN_A), HEAD_A),
            limb(blow, CROWN_A),
        )
        self.armI, self.restI = lifted(idle, ARM_I)
        stick, self.blowA = lifted(
            rimmed(tidied(without(blow, GROUND_A), 300), UNDER_A), STICK_A
        )
        self.stickA = rimmed(without(stick, SPUR_A), STICK_RIM_A, 6)
        self.jawI = cut(self.restI, HEAD_I)
        self.armsC = limb(wind, ARMS_C)
        self.legs = {
            "C": (limb(wind, FRONT_C), limb(wind, BACK_C)),
            "A": (limb(wind, FRONT_C), limb(blow, BACK_A)),
            "S": (limb(side, FRONT_S), limb(side, BACK_S)),
        }
        bare = without(cleared(wind, HEAD_C, ARMS_C), FRONT_C, BACK_C, *SCRAPS_C)
        core = outlined(painted(empty(), CORE_C, SHADE), width=8, colour=INK)
        self.trunkC = over(
            core, outlined(tidied(bare, 200), CLOTH, width=7, colour=INK)
        )

    def all(self) -> dict[str, Pic]:
        names = """idle1 idle3 coil swing recover settle uncurl
            idle01 idle12 idle23 idle30 draw2 coil2 swing2 uncurl2 steady2"""
        return {
            **{n: sealed(getattr(self, n)()) for n in names.split()},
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
            turned(
                bent(b, by, back, knee, 450, 515), (toe, (380 + back[0], 556), (0, 0))
            ),
            turned(
                bent(f, by, front, -knee, 450, 515),
                (heel, (285 + front[0], 552), (0, 0)),
            ),
        )

    def swaying(
        self,
        lean=0.0,
        by=(0, 0),
        head=(0, (0, 0)),
        crown=0.0,
        near=(0, (0, 0)),
        club=(0, (0, 0)),
        arm=(0, (0, 0)),
        knee=0.0,
        apart=False,
    ) -> Pic:
        """The idle bent at its joints over feet that stay: `lean` and `by` are the trunk's over the hips, the rest is on top of it. A far arm that goes further than the drawing gives is `apart`, over the rest."""
        at = swung(AT_I, "crown", crown, SEAT["I"])
        at = swung(at, HEAD, head[0], (290, 345), head[1])
        at = swung(at, NEAR, near[0], (390, 310), near[1])
        at = swung(at, "wrist club tip", club[0], "wrist", club[1])
        at = swung(at, FAR, arm[0], (235, 385), arm[1])
        at = swung(at, f"{HEAD} {TRUNK} {NEAR} {FAR}", lean, HIP, by)
        at = swung(at, "cloth", by=by)
        at = swung(at, "knee", by=(by[0] / 2 - knee, by[1] / 2))
        if not apart:
            return pinned(self.p["idle"], AT_I, at)
        body = " ".join(n for n in AT_I if n not in FAR.split())
        arm, rest = pinned(self.armI, AT_I, at, FAR), pinned(self.restI, AT_I, at, body)
        # the jaw hangs over the arm all the same
        return over(rest, arm, pinned(self.jawI, AT_I, at, body))

    def breathing(self, chest, head, club, crown) -> Pic:
        """The idle on its way to the breath let out, each of its own share of it."""
        at = mixed(
            AT_I,
            AT_I2,
            chest,
            (HEAD, head),
            ("wrist club tip", club),
            ("crown", crown),
        )
        return pinned(self.p["idle"], AT_I, at)

    def idle01(self) -> Pic:
        return self.breathing(0.45, 0.2, 0.1, 0.05)

    def idle1(self) -> Pic:
        return self.breathing(0.8, 0.55, 0.4, 0.4)

    def idle12(self) -> Pic:
        return self.breathing(1, 0.85, 0.75, 0.75)

    def idle23(self) -> Pic:
        return self.breathing(0.55, 0.85, 0.9, 0.95)

    def idle3(self) -> Pic:
        return self.breathing(0.2, 0.45, 0.6, 0.6)

    def idle30(self) -> Pic:
        return self.breathing(0, 0.15, 0.25, 0.3)

    def wound(self, turn, lean, by, crown=0.0, knee=0.0) -> Pic:
        """The wind-up bent at its joints over feet that stay: `turn` is the arms' about the far shoulder."""
        at = swung(AT_C, "crown gold gold2", crown, SEAT["C"])
        at = swung(at, "elbow bend fists butt club tip", turn, "shoulder")
        upper = "crown gold gold2 brow nose ear jaw jowl chest belly waist shoulder"
        at = swung(at, f"{upper} elbow bend fists butt club tip", lean, HIP, by)
        at = swung(at, "cloth hem", by=by)
        at = swung(at, "knee", by=(by[0] / 2 - knee, by[1] / 2))
        at = swung(at, "knee2", by=(by[0] / 2 + knee, by[1] / 2))
        return pinned(self.p["charge"], AT_C, at)

    def draw2(self) -> Pic:
        return self.wound(-9, -4, (-2, 19), crown=4, knee=4)

    def coil2(self) -> Pic:
        return self.wound(4, 2, (4, 5), crown=-3, knee=2)

    def coil(self) -> Pic:
        return self.wound(9, 4, (8, 10), crown=-5, knee=4)

    def swing(self) -> Pic:
        """The club upright on its way over: both arms are turned about the far shoulder."""
        body = (-12, HIP, (-10, 8))
        nod = (10, (305, 350), (24, -34))
        return over(
            self.legged("S", (-20, 8), front=(-36, 0), rear="C", back=(26, 0)),
            turned(self.trunkC, body),
            turned(self.armsC, (-44, (245, 360), (34, 34)), body),
            turned(self.skull, nod, body),
            turned(self.gold, (8, SEAT["A"], (0, 0)), nod, body),
        )

    def landed(self, lean, by, legs, head, crown, hands, club) -> Pic:
        """The attack bent at its joints, without its dirt: `hands` is how far both fists went with the club in them, `club` its turn in them."""
        at = swung(AT_A, "crown", crown, SEAT["A"])
        # the far shoulder is against the cheek, and goes with it
        at = swung(at, f"{HEAD} far", head[0], (300, 400), head[1])
        at = swung(at, f"{HEAD} hump chest shoulder far", lean, (430, 440), by)
        at = swung(at, "waist cloth knee", by=(by[0] / 2, by[1] / 2))
        at = swung(
            at, "elbow bend", by=((by[0] + hands[0]) / 2, (by[1] + hands[1]) / 2)
        )
        at = swung(at, "grip club tip butt", club, "grip")
        at = swung(at, "fist wrist grip club tip butt", by=hands)
        rest = " ".join(n for n in AT_A if n not in ["grip", "club", "tip", "butt"])
        return over(
            legs,
            pinned(self.stickA, AT_A, at, "grip club tip butt"),
            pinned(self.blowA, AT_A, at, rest),
        )

    def swing2(self) -> Pic:
        legs = self.legged("S", (4, 0), front=(0, 0), rear="A")
        return self.landed(3, (0, -8), legs, (2, (0, -4)), 4, (-6, -28), -14)

    def recover(self) -> Pic:
        return self.landed(
            5,
            (-6, -8),
            self.legged("A", (0, 0), front=(36, 0)),
            (3, (0, -6)),
            6,
            (-6, -24),
            -28,
        )

    def settle(self) -> Pic:
        return self.swaying(
            lean=-4,
            by=(0, 10),
            head=(-1, (-2, 8)),
            crown=-4,
            near=(4, (0, 2)),
            club=(-10, (4, 2)),
            arm=(-2, (0, 0)),
            apart=True,
            knee=4,
        )

    def uncurl(self) -> Pic:
        return self.swaying(
            lean=-4,
            by=(0, 10),
            head=(-2, (-2, 7)),
            crown=-5,
            near=(4, (0, 0)),
            club=(-12, (4, -2)),
            arm=(-4, (0, 0)),
            apart=True,
            knee=4,
        )

    def uncurl2(self) -> Pic:
        return self.swaying(
            lean=-1.5,
            by=(0, 4),
            head=(-1, (-1, 3)),
            crown=3,
            near=(1, (0, 0)),
            club=(-5, (1, 0)),
            arm=(-1, (0, 0)),
            knee=1,
        )

    def steady2(self) -> Pic:
        return self.swaying(
            lean=1.2,
            by=(1, 1),
            head=(3, (1, 1)),
            crown=-3,
            near=(-1, (0, 0)),
            club=(-4, (0, 1)),
            arm=(-1, (0, 0)),
        )

    def blink(self) -> Pic:
        out = self.p["idle"]
        for lid, lash in LIDS_I:
            out = painted(painted(out, lid, LID), lash, INK)
        return out


def cuts(poses: dict[str, Pic]) -> dict[str, Pic]:
    return Troll(poses).all()


def wielded(pic: Pic, step: Step, *polys: Poly) -> Pic:
    """`pic` with the club, in `polys`, turned behind the hand that holds it."""
    rest, clubs = pic, []
    for poly in polys:
        club, rest = lifted(rest, poly)
        clubs.append(turned(club, step))
    held = over(*clubs, rest)
    # the fist lined where the club was drawn against it
    x, y = step[1]
    grip = area([x - 45, y - 45, x + 45, y - 45, x + 45, y + 45, x - 45, y + 45])
    return np.where(grip[..., None], sealed(held, hole=0), held)


def redrawn(new: dict[str, Pic], poses: dict[str, Pic]) -> dict[str, Pic]:
    """The new ones' clubs back in the cell, which they reached out of, and what goes between them made of them."""
    club = "club tip knob"
    ready = wielded(new["ready"], (11, AT_R["wrist"], (0, 0)), CLUB_R, KNOB_R)
    at = swung(AT_R, club, 11, "wrist")
    # the back foot stays where the other has it
    low = {**AT_R2, "s3": (405, 545), "s4": (448, 545), "shin2": (436, 507)}
    ready2 = pinned(
        wielded(new["ready2"], (25, AT_R2["wrist"], (0, 0)), CLUB_R2, KNOB_R2),
        swung(AT_R2, club, 25, "wrist"),
        swung(low, club, 25, "wrist"),
    )
    gather = wielded(new["gather"], (18, AT_G["wrist"], (15, 6)), CLUB_G)
    crouched = swung(AT_G, "club tip", 18, "wrist", (15, 6))
    risen = swung(crouched, "crown brow jaw ear tusk", by=(1, -9))
    risen = swung(risen, "hump shoulder chest back", by=(0, -5))
    risen = swung(risen, "elbow bend wrist club tip", by=(0, -3))
    # it had straightened up, further back than the next that leans in again
    legs = ["cloth", "knee", "s1", "s2", "knee2", "s3", "s4"]
    upper = " ".join(n for n in AT_D if n not in legs)
    flung = swung(AT_F, "elbow", 18, "shoulder")
    return {
        "ready": ready,
        "ready2": ready2,
        "ready3": pinned(ready, at, mixed(at, swung(low, club, 25, "wrist"), 0.5)),
        "draw": pinned(new["draw"], AT_D, swung(AT_D, upper, -8, (316, 442))),
        "follow": wielded(new["follow"], (0, (225, 505), (12, 0)), CLUB_F),
        "gather": gather,
        "gather2": pinned(gather, crouched, risen),
        "flung": pinned(new["flung"], AT_F, swung(flung, "hand tips", 22, "shoulder")),
        "reel": wielded(
            without(new["reel"], KNOB_W), (-26, (182, 440), (18, -7)), CLUB_W
        ),
        "steady": wielded(new["steady"], (8, (205, 455), (0, 0)), CLUB_S),
    }
