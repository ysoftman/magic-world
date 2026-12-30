"""The TROLL KING's cuts: a club lifted over the crown and brought to the ground with both hands."""

from __future__ import annotations

from .drawn import Between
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

INK = (1, 1, 20)
# the shaded green under its chin and arms
SHADE = (70, 86, 42)
LID = (120, 126, 44)

# fmt: off
# idle
HEAD_I = [185, 200, 312, 196, 312, 214, 307, 234, 297, 243, 295, 262, 299, 272, 306, 267, 318, 262, 336, 262, 341, 268, 339, 292, 332, 300, 328, 315, 318, 321, 307, 320, 307, 340, 304, 350, 297, 353, 295, 363, 286, 366, 284, 374, 208, 374, 200, 366, 183, 350, 183, 312, 193, 300, 190, 270]
CROWN_I = [200, 196, 312, 196, 312, 214, 307, 234, 296, 244, 286, 250, 286, 260, 219, 260, 219, 250, 207, 245]
FIST_I = [88, 440, 88, 395, 110, 374, 160, 374, 194, 414, 202, 432, 207, 448, 216, 449, 232, 451, 240, 460, 238, 475, 237, 490, 236, 511, 210, 513, 186, 512, 150, 492]
UPPER_I = [208, 374, 250, 374, 252, 388, 264, 397, 268, 410, 268, 425, 262, 435, 256, 442, 250, 452, 246, 461, 240, 460, 232, 451, 216, 449, 207, 448, 204, 430, 203, 410, 208, 395]
NEAR_I = [352, 352, 346, 335, 345, 305, 353, 285, 370, 268, 405, 262, 432, 290, 442, 330, 460, 360, 460, 505, 440, 515, 400, 516, 372, 512, 350, 500, 349, 478, 354, 464, 364, 452, 372, 446, 373, 400, 365, 390, 360, 370]
FRONT_I = [190, 580, 190, 530, 205, 522, 212, 514, 236, 511, 237, 490, 238, 475, 241, 458, 252, 450, 260, 441, 272, 443, 280, 450, 285, 460, 294, 465, 297, 478, 306, 482, 301, 495, 300, 515, 310, 518, 310, 580]
BACK_I = [345, 580, 345, 535, 352, 520, 350, 504, 372, 513, 400, 517, 440, 514, 446, 580]
LIDS_I = [
    ([250, 306, 276, 306, 276, 316, 264, 316, 264, 318, 250, 318], [248, 317, 264, 317, 264, 315, 276, 315, 276, 320, 266, 320, 266, 324, 248, 324]),
    ([208, 307, 226, 307, 226, 316, 208, 316], [207, 315, 226, 315, 226, 322, 207, 322]),
]
# the far arm and the club up to the lines they share with the body
ARM_I = [80, 440, 80, 395, 110, 360, 160, 366, 206, 418, 206, 374, 216, 372, 244, 372, 244, 388, 254, 388, 254, 398, 264, 398, 264, 428, 258, 431, 254, 440, 254, 449, 243, 450, 242, 459, 237, 461, 236, 471, 234, 484, 235, 500, 235, 511, 205, 512, 180, 512, 150, 500]
# charge
ARMS_C = [185, 385, 222, 392, 232, 387, 240, 372, 250, 361, 250, 350, 262, 346, 272, 337, 272, 300, 262, 295, 261, 276, 270, 268, 277, 262, 276, 237, 285, 233, 289, 226, 304, 217, 318, 215, 327, 225, 345, 227, 370, 230, 415, 205, 415, 165, 380, 120, 330, 120, 300, 135, 265, 170, 230, 175, 195, 205, 150, 240, 125, 285, 125, 310, 150, 350]
HEAD_C = [277, 262, 270, 268, 261, 276, 262, 295, 272, 300, 273, 337, 268, 347, 275, 357, 295, 358, 325, 357, 335, 352, 340, 338, 352, 334, 367, 335, 378, 333, 377, 322, 366, 316, 366, 305, 380, 303, 380, 275, 357, 268, 354, 262, 354, 228, 345, 227, 327, 225, 318, 215, 304, 217, 289, 226, 285, 233, 276, 237]
CROWN_C = [276, 237, 285, 233, 289, 226, 304, 217, 318, 215, 327, 225, 345, 227, 354, 228, 354, 262, 340, 267, 283, 267, 280, 262, 276, 262]
FRONT_C = [175, 580, 175, 525, 198, 510, 190, 500, 190, 475, 205, 455, 222, 445, 233, 443, 243, 448, 252, 452, 253, 461, 262, 468, 268, 477, 274, 486, 277, 500, 275, 515, 286, 520, 286, 580]
BACK_C = [362, 580, 362, 530, 375, 518, 365, 512, 350, 508, 343, 497, 344, 482, 350, 472, 356, 464, 362, 455, 375, 447, 385, 444, 397, 450, 405, 455, 415, 470, 440, 490, 450, 515, 462, 530, 462, 580]
# attack
HEAD_A = [230, 230, 337, 230, 337, 262, 322, 264, 314, 282, 316, 297, 325, 300, 328, 316, 338, 305, 352, 296, 369, 297, 369, 322, 362, 342, 347, 352, 335, 351, 336, 372, 334, 386, 326, 389, 314, 392, 314, 403, 262, 404, 252, 396, 243, 390, 242, 372, 238, 360, 232, 350, 225, 345, 228, 312, 236, 296, 240, 285, 230, 278]
CROWN_A = [230, 230, 337, 230, 337, 262, 322, 264, 314, 282, 313, 292, 306, 297, 248, 297, 245, 290, 240, 280, 230, 278]
NEAR_A = [345, 375, 336, 388, 333, 405, 325, 420, 318, 430, 312, 445, 303, 455, 295, 465, 285, 470, 272, 470, 262, 480, 258, 500, 258, 525, 265, 533, 300, 537, 325, 530, 335, 518, 345, 505, 345, 490, 352, 478, 365, 470, 375, 460, 385, 448, 395, 437, 402, 425, 410, 418, 418, 400, 420, 380, 432, 368, 442, 355, 447, 330, 437, 303, 420, 295, 395, 298, 378, 313, 370, 335, 368, 352, 358, 365]
FRONT_S = [200, 580, 200, 498, 240, 498, 247, 480, 255, 468, 265, 455, 280, 452, 296, 452, 300, 465, 308, 475, 318, 482, 318, 500, 305, 535, 300, 545, 290, 580]
BACK_S = [345, 580, 345, 530, 335, 512, 335, 495, 338, 482, 348, 480, 350, 470, 358, 460, 372, 458, 380, 470, 390, 478, 392, 490, 420, 492, 435, 500, 435, 580]
# hurt
HEAD_H = [250, 262, 252, 287, 276, 290, 300, 306, 324, 310, 326, 322, 368, 323, 372, 312, 378, 310, 380, 297, 396, 298, 410, 286, 418, 278, 424, 262, 424, 244, 408, 243, 413, 235, 413, 180, 325, 180, 325, 195, 290, 205, 270, 230, 262, 245]
CROWN_H = [325, 180, 413, 180, 413, 235, 400, 245, 388, 246, 386, 235, 366, 234, 362, 224, 335, 222, 328, 212, 325, 200]
FAR_H = [250, 288, 276, 290, 278, 330, 280, 370, 276, 388, 270, 400, 262, 408, 252, 415, 252, 425, 250, 436, 240, 443, 226, 447, 205, 444, 185, 430, 110, 370, 110, 285, 200, 285, 222, 340, 240, 330, 240, 290]
NEAR_H = [380, 300, 378, 330, 380, 362, 388, 368, 393, 374, 388, 385, 385, 402, 390, 412, 400, 420, 405, 428, 430, 446, 465, 446, 490, 415, 490, 355, 472, 332, 462, 290, 430, 276, 400, 290]
MARKS_H = [200, 170, 275, 170, 275, 205, 262, 245, 200, 250]
FRONT_H = [195, 580, 195, 515, 215, 508, 232, 503, 228, 490, 226, 455, 232, 445, 246, 436, 258, 432, 272, 436, 276, 443, 285, 452, 288, 460, 295, 468, 299, 480, 294, 492, 292, 510, 300, 512, 300, 580]
BACK_H = [355, 580, 355, 532, 367, 520, 364, 506, 350, 498, 346, 488, 338, 480, 338, 452, 352, 448, 360, 441, 376, 440, 390, 446, 400, 450, 404, 470, 425, 490, 433, 510, 445, 520, 445, 580]
BACK_A = [388, 580, 388, 530, 400, 515, 393, 505, 385, 490, 387, 478, 395, 470, 400, 455, 410, 450, 418, 444, 445, 444, 452, 450, 465, 455, 485, 520, 485, 580]
# a near arm without the ball it turns in: that stays under it on the trunk
LOWER_I = [352, 352, 368, 354, 390, 350, 408, 336, 418, 314, 450, 306, 460, 360, 460, 505, 440, 515, 400, 516, 372, 512, 350, 500, 349, 478, 354, 464, 364, 452, 372, 446, 373, 400, 365, 390, 360, 370]
LOWER_H = [386, 366, 400, 356, 440, 352, 472, 332, 490, 355, 490, 415, 465, 446, 430, 446, 405, 428, 400, 420, 390, 412, 385, 402, 388, 385, 393, 374]
# the outline of the back leg beside the loincloth
SCRAP_I = [343, 470, 362, 470, 362, 522, 343, 522]
# and past the loincloth's corners
SCRAPS_C = [[401, 420, 415, 420, 415, 475, 401, 455], [212, 425, 229, 425, 229, 455, 212, 455]]
# the loincloth, open where the legs were cut from under it
CLOTH = [200, 428, 480, 428, 480, 540, 200, 540]
CLOTH_H = [200, 398, 480, 398, 480, 540, 200, 540]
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
BARE_HEAD_I = [285, 236, 313, 236, 313, 277, 290, 277, 290, 316, 313, 316, 313, 346, 300, 346, 300, 300, 285, 280]
BARE_NEAR_I = [340, 262, 384, 262, 384, 345, 356, 358, 340, 358]
BARE_WRIST_I = [209, 440, 236, 440, 236, 464, 209, 464]
BARE_NEAR_H = [370, 276, 408, 276, 408, 366, 370, 366]
# the body where the head and the arms were
CORE_I = [255, 395, 262, 300, 296, 240, 340, 240, 385, 262, 425, 300, 432, 345, 410, 380, 376, 420, 372, 440, 270, 436]
CORE_C = [236, 385, 240, 330, 264, 290, 330, 268, 382, 285, 402, 330, 398, 385, 375, 420, 345, 432, 270, 432, 246, 412]
CORE_H = [277, 300, 300, 280, 390, 262, 440, 282, 464, 320, 440, 360, 395, 400, 385, 420, 278, 408, 277, 340]
# the grip and the club of the wind-up, without the arms
GRIP_C = [150, 312, 125, 310, 125, 285, 150, 240, 195, 205, 230, 175, 265, 170, 300, 135, 330, 120, 380, 120, 415, 165, 415, 205, 370, 230, 345, 227, 327, 225, 318, 215, 304, 217, 289, 226, 285, 233, 276, 237, 272, 262, 240, 262, 232, 275, 200, 278, 188, 290, 180, 305]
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
HEAD = "crown brow jaw ear temple chin cheek"
TRUNK = "neck hump chest waist side"
NEAR = "shoulder elbow fist"
FAR = "far bend wrist club tip"

HIP = (320, 430)
# where each head's crown sits
SEAT = {"I": (252, 258), "C": (310, 265), "A": (276, 296), "H": (378, 236)}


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
        idle, wind, blow, side, hurt = (
            p[n] for n in ("idle", "charge", "attack", "side", "hurt")
        )
        self.p = p
        self.heads = {
            k: (
                limb(without(pic, crown), head, bare=BARE_HEAD_I if k == "I" else None),
                limb(pic, crown),
            )
            for k, pic, head, crown in (
                ("I", idle, HEAD_I, CROWN_I),
                ("C", wind, HEAD_C, CROWN_C),
                ("A", blow, HEAD_A, CROWN_A),
                ("H", hurt, HEAD_H, CROWN_H),
            )
        }
        self.fistI, self.upperI = (
            limb(idle, b, bare=BARE_WRIST_I) for b in (FIST_I, UPPER_I)
        )
        self.armI, self.restI = lifted(idle, ARM_I)
        stick, self.blowA = lifted(
            rimmed(tidied(without(blow, GROUND_A), 300), UNDER_A), STICK_A
        )
        self.stickA = rimmed(without(stick, SPUR_A), STICK_RIM_A, 6)
        self.jawI = cut(self.restI, HEAD_I)
        self.nearI = limb(idle, NEAR_I, bare=BARE_NEAR_I)
        self.armsC = limb(wind, ARMS_C)
        self.nearA = limb(blow, NEAR_A)
        self.legs = {
            "I": (limb(idle, FRONT_I), limb(hurt, BACK_H)),
            "C": (limb(wind, FRONT_C), limb(wind, BACK_C)),
            "A": (limb(wind, FRONT_C), limb(blow, BACK_A)),
            "S": (limb(side, FRONT_S), limb(side, BACK_S)),
            "H": (limb(hurt, FRONT_H), limb(hurt, BACK_H)),
        }

        def trunk(
            pic: Pic,
            over_it: list[Poly],
            legs: list[Poly],
            core: Poly | None = None,
            cloth: Poly = CLOTH,
        ) -> Pic:
            rest = tidied(without(cleared(pic, *over_it), *legs), 200)
            rest = outlined(rest, cloth, width=7, colour=INK)
            return (
                over(outlined(painted(empty(), core, SHADE), width=8, colour=INK), rest)
                if core
                else rest
            )

        self.trunks = {
            "I": trunk(
                idle,
                [HEAD_I, FIST_I, UPPER_I],
                [LOWER_I, FRONT_I, BACK_I, SCRAP_I],
                CORE_I,
            ),
            "C": trunk(wind, [HEAD_C, ARMS_C], [FRONT_C, BACK_C, *SCRAPS_C], CORE_C),
            "H": trunk(
                hurt,
                [HEAD_H, FAR_H, NEAR_H, MARKS_H],
                [FRONT_H, BACK_H],
                CORE_H,
                cloth=CLOTH_H,
            ),
        }
        self.farH, self.nearH = limb(hurt, FAR_H), limb(hurt, NEAR_H)
        # the far arm behind the swing's fists, with a line all round
        self.grip, self.sleeve = limb(wind, GRIP_C), limb(idle, UPPER_I)

    def all(self) -> dict[str, Pic]:
        names = """idle1 idle3 ready ready2 draw coil push lunge swing follow recover settle gather uncurl flung reel steady
            idle01 idle12 idle23 idle30 ready3 draw2 coil2 swing2 gather2 uncurl2 steady2"""
        return {
            **{n: sealed(getattr(self, n)()) for n in names.split()},
            "blink": self.blink(),
        }

    def head(self, k: str, *steps: Step, crown: float = 0) -> Pic:
        """A pose's head, its crown tipped `crown` more on it."""
        skull, gold = self.heads[k]
        return over(
            turned(skull, *steps), turned(gold, (crown, SEAT[k], (0, 0)), *steps)
        )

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

    def standing(
        self,
        lean=0.0,
        by=(0, 0),
        head=(0, (0, 0)),
        crown=0.0,
        near=(0, (0, 0)),
        club=(0, (0, 0)),
        arm=(0, (0, 0)),
        legs=None,
        knee=0.0,
    ) -> Pic:
        """The idle taken apart: `lean` and `by` are the trunk's over the hips, the rest is on top of it."""
        body = (lean, HIP, by)
        upper = (arm[0], (235, 385), arm[1])
        return over(
            turned(self.upperI, upper, body),
            self.legged("I", by, knee=knee) if legs is None else legs,
            turned(self.trunks["I"], body),
            turned(self.fistI, (club[0], (224, 475), club[1]), upper, body),
            self.head("I", (head[0], (290, 345), head[1]), body, crown=crown),
            turned(self.nearI, (near[0], (390, 310), near[1]), body),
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
        apart=None,
    ) -> Pic:
        """The idle bent at its joints over feet that stay: `lean` and `by` are the trunk's over the hips, the rest is on top of it. A far arm that goes further than the drawing gives is `apart`, "behind" or "before" the rest."""
        at = swung(AT_I, "crown", crown, SEAT["I"])
        at = swung(at, HEAD, head[0], (290, 345), head[1])
        at = swung(at, NEAR, near[0], (390, 310), near[1])
        at = swung(at, "wrist club tip", club[0], "wrist", club[1])
        at = swung(at, FAR, arm[0], (235, 385), arm[1])
        at = swung(at, f"{HEAD} {TRUNK} {NEAR} {FAR}", lean, HIP, by)
        at = swung(at, "cloth", by=by)
        at = swung(at, "knee", by=(by[0] / 2 - knee, by[1] / 2))
        if apart is None:
            return pinned(self.p["idle"], AT_I, at)
        body = " ".join(n for n in AT_I if n not in FAR.split())
        arm, rest = pinned(self.armI, AT_I, at, FAR), pinned(self.restI, AT_I, at, body)
        if apart == "behind":
            return over(arm, rest)
        # the jaw hangs over the arm all the same
        return over(rest, arm, pinned(self.jawI, AT_I, at, body))

    def winding(
        self, turn, lean, by, legs, head="C", nod=(0, (0, 0)), crown=0.0, arms_by=(0, 0)
    ) -> Pic:
        """The club over the shoulder: `turn` is both arms' about the far shoulder."""
        body = (lean, HIP, by)
        return over(
            legs,
            turned(self.trunks["C"], body),
            turned(self.armsC, (turn, (245, 360), arms_by), body),
            self.head(head, (nod[0], (305, 350), nod[1]), body, crown=crown),
        )

    def bringing(
        self, arm, club, at, lean, by, legs, nod=(0, (0, 0)), crown=0.0, arm_by=(0, 0)
    ) -> Pic:
        """The club on its way down: `arm` is the near arm's turn from where it ends on the ground, `club` the club's from over the shoulder, its grip (200, 250) at `at`."""
        body = (lean, HIP, by)
        return over(
            legs,
            turned(self.trunks["C"], body),
            turned(self.sleeve, (34, (240, 380), (2, 2))),
            self.head("A", (nod[0], (290, 385), nod[1]), crown=crown),
            turned(self.grip, (club, (200, 250), (at[0] - 200, at[1] - 250))),
            turned(self.nearA, (arm, (400, 330), arm_by)),
        )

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

    def ready(self) -> Pic:
        return self.swaying(
            lean=-5,
            by=(0, 5),
            head=(-2, (-2, 4)),
            crown=3,
            near=(4, (0, 0)),
            club=(6, (0, 0)),
            arm=(26, (8, -12)),
            apart="behind",
            knee=3,
        )

    def ready2(self) -> Pic:
        return self.swaying(
            lean=-8,
            by=(-2, 14),
            head=(0, (-2, 8)),
            crown=-4,
            near=(4, (0, 0)),
            club=(-2, (0, 0)),
            arm=(30, (12, -4)),
            apart="behind",
            knee=6,
        )

    def ready3(self) -> Pic:
        return self.swaying(
            lean=-6.5,
            by=(-1, 10),
            head=(-1, (-2, 6)),
            crown=0,
            near=(4, (0, 0)),
            club=(2, (0, 0)),
            arm=(28, (10, -8)),
            apart="behind",
            knee=4.5,
        )

    def draw(self) -> Pic:
        return self.standing(
            lean=3,
            by=(4, 3),
            head=(3, (4, 0)),
            crown=5,
            near=(18, (0, -6)),
            club=(4, (0, 0)),
            arm=(60, (0, -22)),
            knee=2,
        )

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

    def push(self) -> Pic:
        by = (-10, 8)
        return self.winding(
            -24,
            -8,
            by,
            self.legged("S", by, front=(-10, -6), rear="C", back=(10, 0)),
            head="A",
            nod=(6, (26, -36)),
            crown=5,
            # (any higher and the club is in the foe window as it sets off, stretched)
            arms_by=(16, 40),
        )

    def lunge(self) -> Pic:
        by = (-10, 8)
        return self.winding(
            -44,
            -12,
            by,
            self.legged("S", (-20, 8), front=(-36, 0), rear="C", back=(26, 0)),
            head="A",
            nod=(10, (24, -34)),
            crown=8,
            arms_by=(34, 34),
        )

    def swing(self) -> Pic:
        by = (2, 10)
        return self.bringing(
            20,
            -106,
            (247, 441),
            -12,
            by,
            self.legged("S", (-6, 10), front=(-30, 0), rear="C", back=(14, 0)),
            (5, (4, -34)),
            6,
            (-8, 0),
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

    def follow(self) -> Pic:
        return self.landed(
            -3,
            (-4, 8),
            self.legged("A", (0, 8), front=(80, 0)),
            (-6, (-4, 8)),
            -8,
            (-2, 2),
            -8,
        )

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
            apart="before",
            knee=4,
        )

    def gather(self) -> Pic:
        return self.swaying(
            lean=-8,
            by=(4, 20),
            head=(-5, (-4, 16)),
            crown=5,
            near=(8, (0, 2)),
            club=(-24, (6, -8)),
            arm=(-4, (4, -6)),
            apart="before",
            knee=7,
        )

    def gather2(self) -> Pic:
        return self.swaying(
            lean=-7,
            by=(3, 14),
            head=(-3, (-3, 15)),
            crown=1,
            near=(6, (0, -2)),
            club=(-24, (6, -8)),
            arm=(-4, (4, -5)),
            apart="before",
            knee=6,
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
            apart="before",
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

    def struck(self, lean, by, legs, head, crown, far, near) -> Pic:
        body = (lean, HIP, by)
        return over(
            legs,
            turned(self.farH, (far[0], (258, 310), far[1]), body),
            turned(self.trunks["H"], body),
            self.head("H", (head[0], (345, 300), head[1]), body, crown=crown),
            turned(self.nearH, (near[0], (415, 320), near[1]), body),
        )

    def flung(self) -> Pic:
        by = (14, 4)
        return self.struck(
            7,
            by,
            self.legged("H", by, front=(2, -8), heel=10),
            (6, (4, 2)),
            8,
            (4, (8, 0)),
            (-24, (0, 0)),
        )

    def reel(self) -> Pic:
        by = (0, 14)
        return self.struck(
            -7,
            by,
            self.legged("H", by, front=(4, 0), knee=4),
            (-14, (-4, 8)),
            -8,
            (10, (0, 4)),
            (10, (0, 0)),
        )

    def steady(self) -> Pic:
        return self.swaying(
            lean=4,
            by=(4, 4),
            head=(5, (3, 2)),
            crown=5,
            near=(-3, (0, 0)),
            club=(-6, (0, 2)),
            arm=(-3, (0, 0)),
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
