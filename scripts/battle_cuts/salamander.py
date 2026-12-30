"""SALAMANDER: a long low lizard that rears up on its hind legs and drops on the hero, jaws first."""

from __future__ import annotations

from .drawn import Between, Sheet
from .pins import Doll, Joints, Part, joints, mixed, pinned, turned
from .rig import (
    FEET,
    Pic,
    above,
    area,
    cut,
    empty,
    moved,
    outlined,
    over,
    painted,
    stamped,
)

BETWEEN = Between(
    "salamander-between.png",
    0.72,
    {
        "coilA": (0, 1, 140, 1),
        "coilB": (0, 2, 126, 0.98),
        "followA": (1, 1, 114, 1),
        "followB": (1, 2, 114, 0.98),
    },
)
SHEETS = [
    Sheet(
        "salamander-battle.png",
        0.422,
        # its recover is the attack come down on its forefeet, so the follow
        "- - - -  - lunge - follow  - reel gather -",
        flat="lunge",
        by={"lunge": (4, 0)},
        key_hue=0.1,
    ),
    Sheet(
        "salamander-motion-1.png",
        0.526,
        "- ready ready2 -  - coil push -  - - steady -",
        flat="push",
        at={"coil": (454, 541)},
        # its hind foot where coilA's and swing's are
        by={"push": (10, 0)},
        key_hue=0.1,
    ),
]
# stretched out lower than the drawn push after it, which would rise again
LEFT_OUT = "coilB"

# Where the joints are in each drawing: N the near side's, F the far one's, H
# the near hind foot's, G the far hind one's.
IDLE = joints("""
 snout 188 430  chin 206 454  jaw 262 446  brow 206 385  eye 245 412
 crestA 288 332  crestB 336 338  crestR 262 380  nape 296 400
 neck 312 425  spikeC 366 366  spikeD 386 402  spikeE 416 432  spikeF 432 458
 throat 270 470  belly 305 510  shoulder 335 460  elbowN 352 508
 toeN 272 556  soleN 305 557  heelN 338 556
 elbowF 252 488  toeF 206 540  soleF 230 543  heelF 254 526
 back 385 455  hip 392 495  groin 362 518  hock 420 525
 toeH 370 556  soleH 402 557  heelH 434 556
 tailA 412 485  tailB 465 505  tailC 515 465  tailD 500 408  tailE 448 414
""")
CHARGE = joints("""
 snout 164 385  chin 184 408  jaw 240 402  brow 186 342  eye 226 370
 hornA 230 312  crestA 288 302  crestB 320 312  crestR 250 335  nape 276 355
 neck 290 385  spikeC 348 345  spikeD 352 386  spikeE 374 414  spikeF 384 448
 throat 245 420  belly 255 455  shoulder 298 440  elbowN 314 474  wristN 268 474  clawN 246 478
 elbowF 232 455  wristF 200 450  clawF 176 462
 back 345 445  hip 362 495  groin 310 515  hock 390 530
 toeH 350 556  soleH 380 558  heelH 408 555
 kneeG 262 505  toeG 234 538  soleG 252 543  heelG 278 532
 tailA 378 478  tailB 425 490  tailC 458 440  tailD 440 395  tailE 412 380
""")
ATTACK = joints("""
 snout 156 410  fang 183 424  hinge 226 424  chin 190 486  jaw 236 468
 brow 182 382  hornA 212 380  eye 228 405  crestA 280 355  crestB 316 362  crestR 255 385  nape 298 425
 neck 285 445  spikeB 322 385  spikeC 350 378  spikeD 371 405  spikeE 405 422  spikeF 434 428
 throat 262 478  belly 310 515  shoulder 318 470  elbowN 364 494  clawN 338 514
 elbowF 250 492  wristF 208 516  toeF 168 522  heelF 210 542
 back 355 458  hip 398 478  groin 370 525  knee 400 525  hock 432 520
 toeH 440 556  heelH 472 545
 kneeG 342 528  toeG 318 548  heelG 346 552
 tailA 422 470  tailB 470 462  tailC 498 420  tailD 474 382  tailE 424 382
""")
HURT = joints("""
 snout 170 445  chin 200 470  jaw 242 455  brow 186 392  eye 224 416
 hornA 222 355  crestA 274 332  crestB 322 342  crestR 250 380  nape 274 395
 neck 290 420  spikeC 356 372  spikeD 372 410  spikeE 410 434  spikeF 424 462
 throat 270 465  belly 330 515  shoulder 310 445  elbowN 334 475  clawN 286 505
 elbowF 250 480  clawF 232 520
 back 365 455  hip 375 495  hock 400 528
 toeH 358 556  soleH 385 558  heelH 418 555
 kneeG 290 520  toeG 252 548  soleG 275 551  heelG 300 545
 tailA 392 485  tailB 440 498  tailC 487 450  tailD 470 398  tailE 428 394
""")
SIDE = joints("""
 snout 166 465  chin 190 488  jaw 242 468  brow 190 402  eye 222 442
 hornA 236 354  crestA 282 342  crestB 332 354  crestR 245 395  nape 268 400
 neck 285 430  spikeC 344 394  spikeD 376 408  spikeE 412 432  spikeF 432 450
 throat 262 480  belly 290 508  shoulder 305 465  elbowN 310 505
 toeN 270 556  soleN 300 558  heelN 330 554
 elbowF 245 495  clawF 206 540  heelF 240 535
 back 350 460  hip 380 485  groin 345 525  hock 418 520
 toeH 390 552  soleH 412 555  heelH 438 552
 tailA 400 475  tailB 450 482  tailC 488 435  tailD 470 388  tailE 422 388
""")
HEAD = "snout chin jaw brow eye hornA crestA crestB crestR nape fang hinge"
TAIL = "tailA tailB tailC tailD tailE"
FOOT_N, FOOT_H, FOOT_G = "toeN soleN heelN", "toeH soleH heelH", "toeG soleG heelG"

# fmt: off
CHARGE_NEAR_FORE = [
    236, 478, 240, 462, 250, 458, 268, 454, 290, 458, 300, 462, 318, 452, 324, 464, 324, 480, 316, 487,
    292, 488, 271, 489, 266, 496, 254, 496, 253, 485,
]
CHARGE_NEAR_HOLE = [
    234, 478, 238, 460, 248, 454, 268, 449, 290, 452, 300, 466, 308, 472, 308, 486, 292, 492, 270, 497,
    262, 500, 250, 500, 248, 484,
]
CHARGE_FAR_FORE = [
    164, 478, 164, 446, 180, 432, 212, 432, 218, 424, 236, 424, 238, 478, 218, 480, 196, 470, 184, 480,
]
CHARGE_HEAD = [
    156, 372, 168, 348, 184, 332, 200, 330, 210, 312, 222, 304, 238, 304, 241, 314, 256, 296, 298, 294,
    294, 310, 312, 304, 330, 304, 324, 322, 306, 336, 298, 342, 286, 344, 276, 362, 266, 372, 262, 392,
    250, 404, 228, 414, 172, 414, 156, 396,
]
ATTACK_HEAD = [
    146, 395, 165, 380, 178, 372, 206, 370, 232, 374, 245, 360, 262, 346, 290, 344, 285, 364, 304, 354,
    326, 354, 318, 372, 298, 382, 284, 394, 282, 412, 304, 416, 304, 428, 286, 434, 280, 450, 264, 460,
    246, 470, 238, 482, 216, 496, 180, 496, 176, 460, 146, 445,
]
# the neck stays, under a head that is another's
ATTACK_HEAD_HOLE = [
    146, 395, 165, 380, 178, 372, 206, 370, 232, 374, 245, 360, 262, 346, 290, 344, 285, 364, 304, 354,
    326, 354, 318, 372, 298, 382, 284, 394, 262, 392, 246, 400, 246, 468, 238, 482, 216, 496, 180, 496,
    176, 460, 146, 445,
]
ATTACK_FAR_FORE = [
    155, 510, 176, 500, 212, 496, 236, 484, 240, 470, 256, 472, 264, 494, 276, 502, 268, 514, 250, 526,
    226, 532, 222, 548, 155, 548,
]
# down to its claws only: the belly's own outline runs right under them
ATTACK_NEAR_FORE = [
    306, 470, 318, 460, 336, 460, 350, 474, 368, 474, 376, 488, 370, 505, 361, 508, 354, 512, 352, 519,
    326, 519, 326, 506, 336, 502, 320, 500, 308, 490,
]
ATTACK_NEAR_HOLE = [
    328, 484, 350, 478, 370, 482, 376, 492, 370, 507, 362, 509, 355, 513, 353, 520, 324, 520, 324, 506,
    334, 500,
]
ATTACK_FAR_HIND = [308, 526, 326, 520, 344, 526, 360, 526, 362, 540, 352, 562, 308, 562]
HURT_HEAD = [
    164, 440, 176, 412, 178, 398, 196, 380, 210, 372, 214, 352, 228, 346, 234, 358, 246, 342, 264, 325,
    284, 325, 278, 344, 300, 342, 320, 334, 332, 334, 326, 356, 310, 372, 298, 386, 282, 386, 276, 402,
    268, 424, 262, 440, 250, 456, 238, 466, 228, 478, 196, 478, 188, 466, 166, 456,
]
SIDE_HEAD = [
    156, 446, 172, 424, 186, 410, 186, 396, 204, 394, 206, 374, 220, 350, 246, 346, 244, 364, 262, 342,
    274, 336, 290, 336, 286, 360, 304, 354, 326, 348, 340, 348, 334, 368, 314, 386, 300, 398, 272, 404,
    264, 418, 264, 440, 256, 458, 246, 472, 232, 480, 206, 494, 158, 494,
]
IDLE_HEAD = [
    176, 410, 192, 385, 210, 370, 226, 376, 238, 350, 260, 334, 278, 322, 298, 322, 292, 344, 320, 336,
    344, 330, 342, 350, 324, 366, 314, 380, 304, 388, 298, 402, 288, 414, 286, 432, 276, 444, 264, 454,
    240, 462, 200, 464, 176, 448,
]
HURT_FAR_FORE = [
    208, 512, 222, 508, 224, 494, 238, 478, 232, 464, 262, 462, 272, 488, 262, 498, 260, 524, 250, 534,
    240, 540, 208, 540,
]
IDLE_HEAD_HOLE = [
    176, 410, 192, 385, 210, 370, 226, 376, 238, 350, 260, 334, 278, 322, 298, 322, 292, 344, 320, 336,
    344, 330, 342, 350, 324, 366, 314, 380, 296, 390, 270, 395, 258, 420, 258, 454, 240, 462, 200, 464,
    176, 448,
]
# behind the charge's near foreleg: its belly, in the two tones it has
CHARGE_BELLY = [236, 440, 322, 440, 330, 496, 288, 508, 252, 502, 239, 486]
CHARGE_CHEST = [236, 440, 274, 440, 280, 470, 262, 478, 246, 474]
CHARGE_BELLY_RIM = [225, 446, 250, 446, 256, 486, 256, 510, 225, 510]
ATTACK_BELLY = [320, 494, 350, 484, 374, 478, 380, 500, 378, 530, 324, 526]
# the dark between its elbow and its thigh
ATTACK_CREASE = [356, 474, 386, 474, 386, 512, 366, 512]
ATTACK_BELLY_RIM = [316, 516, 384, 516, 384, 534, 316, 534]
# the idle's eye, which the hurt's shut one is laid on
EYE = [214, 402, 236, 396, 264, 396, 262, 420, 238, 424, 216, 424]
# fmt: on

# of the received frames: the attack's upper teeth, which its lunge was drawn
# without, two claws too many under that one's elbow, and the far foreleg the
# reel has as light as the near one
# fmt: off
ATTACK_TEETH = [160, 418, 204, 418, 204, 436, 190, 436, 178, 432, 172, 441, 160, 441]
LUNGE_CLAWS = ([308, 492, 317, 492, 317, 501, 308, 501], [323, 493, 334, 493, 334, 501, 323, 501])
REEL_FAR_FORE = [180, 548, 180, 518, 200, 505, 212, 484, 240, 470, 262, 470, 268, 500, 250, 516, 248, 548]
# fmt: on

# the two tones of its belly, which is painted in where a foreleg hid it
ORANGE, YELLOW = (214, 135, 38), (253, 192, 60)
# a part that is in no drawing: only what `put` is given for it
NOTHING = [0, 0, 1, 0, 1, 1]

STANDING = Doll(IDLE, {}, {})
SITTING = Doll(IDLE, {}, {"face": Part(IDLE_HEAD, "eye", IDLE_HEAD_HOLE)})
REARED = Doll(
    CHARGE,
    {
        "far": Part(CHARGE_FAR_FORE, "elbowF wristF clawF throat"),
        "belly": Part(NOTHING, "belly"),
    },
    {"near": Part(CHARGE_NEAR_FORE, "shoulder elbowN wristN clawN", CHARGE_NEAR_HOLE)},
    "wristF clawF wristN clawN",
)
_leap_back = {
    "belly": Part(NOTHING, "belly"),
    "farHind": Part(ATTACK_FAR_HIND, "kneeG toeG heelG groin"),
    "far": Part(ATTACK_FAR_FORE, "elbowF wristF toeF heelF throat"),
}
_leap_front = {
    "near": Part(ATTACK_NEAR_FORE, "shoulder elbowN clawN", ATTACK_NEAR_HOLE)
}
_leap_loose = "kneeG toeG heelG elbowF wristF toeF heelF clawN"
LEAP = Doll(ATTACK, _leap_back, _leap_front, _leap_loose)
# the leap with room for another head
LEAP_BARE = Doll(
    ATTACK,
    _leap_back,
    {**_leap_front, "face": Part(ATTACK_HEAD, "eye", ATTACK_HEAD_HOLE)},
    _leap_loose,
)
STRUCK = Doll(
    HURT, {"far": Part(HURT_FAR_FORE, "elbowF clawF throat")}, {}, "clawF elbowF"
)
STEP = Doll(SIDE, {}, {})


UPPER = f"{HEAD} spikeC spikeD spikeE neck throat belly shoulder elbowN wristN clawN elbowF wristF clawF back"
FACE = f"{HEAD} neck"
CHEST = "throat belly shoulder elbowN elbowF spikeB spikeC"


def sunk(at: Joints, head: float, front: float, back: float, x: float = 0) -> Joints:
    """`at` with its feet where they are and the rest let down, the head, the shoulders and the rump by their own, and all of it `x` along."""
    at = turned(at, HEAD, by=(x, head))
    at = turned(at, "neck throat", by=(x * 0.8, (head + front) / 2))
    at = turned(at, "spikeB spikeC", by=(x * 0.8, front))
    at = turned(at, "shoulder belly", by=(x * 0.6, front))
    at = turned(at, "elbowN elbowF", by=(x * 0.4, front * 0.7))
    at = turned(at, "spikeD spikeE spikeF back hip groin " + TAIL, by=(x * 0.4, back))
    return turned(at, "hock", by=(x * 0.2, back * 0.5))


def drawn() -> Joints:
    """The draw's: the forelegs just off the ground."""
    at = turned(CHARGE, UPPER, -9, "hip", (6, 12))
    at = turned(at, "spikeF", -5, "hip", (3, 6))
    at = turned(at, "wristN clawN", -34, "elbowN")
    at = turned(at, "wristF clawF", -26, "elbowF")
    at = turned(at, HEAD, 5, "neck")
    return lashed(at, 6, 8)


def lashed(at: Joints, deg: float, curl: float = 0) -> Joints:
    """`at` with the tail turned `deg` at its root and its end `curl` more."""
    at = turned(at, "tailB tailC tailD tailE", deg, "tailA")
    return turned(at, "tailD tailE", curl, "tailC")


def stand(poses: dict[str, Pic]) -> dict[str, Pic]:
    idle = poses["idle"]
    out = {}
    at = sunk(IDLE, 9, 7, 3, -5)
    falls = lashed(turned(at, HEAD, -4, "neck"), -5, -8)
    at = sunk(IDLE, 9, 7, 6, -3)
    rises = lashed(turned(at, HEAD, 2, "neck"), 4, 10)
    # where the idle's joints are in idle2
    low = turned(sunk(IDLE, 16, 10, 7, -11), HEAD, -9, "nape")
    low = turned(low, TAIL, by=(-10, -2))
    breath = {
        "idle01": mixed(IDLE, falls, 0.4, (CHEST, 0.8), (TAIL, 0)),
        "idle1": falls,
        "idle12": mixed(falls, low, 0.5, (TAIL, 0.35)),
        "idle23": mixed(low, rises, 0.45, (FACE, 0.35), (CHEST, 0.8)),
        "idle3": rises,
        "idle30": mixed(rises, IDLE, 0.65, (CHEST, 0.9), (TAIL, 0.4)),
    }
    out |= {n: STANDING.put(idle, at) for n, at in breath.items()}

    # low over the forelegs, the tail beating
    at = sunk(IDLE, 26, 18, 2, -14)
    at = turned(at, HEAD, -3, "neck")
    ready = lashed(at, -10, -14)
    at = sunk(IDLE, 42, 22, 10, -20)
    at = turned(at, HEAD, 4, "neck")
    ready2 = lashed(at, 2, 14)
    out["ready"] = STANDING.put(idle, ready)
    out["ready2"] = STANDING.put(idle, ready2)
    out["ready3"] = STANDING.put(idle, mixed(ready, ready2, 0.5))

    at = sunk(IDLE, 24, 16, 10, -2)
    out["settle"] = STANDING.put(idle, lashed(at, 6, 8))
    at = sunk(IDLE, 20, 12, 8, 2)
    at = turned(at, HEAD, -5, "neck")
    at = lashed(at, -7, 12)
    out["steady"] = STANDING.put(idle, at)
    out["steady2"] = STANDING.put(idle, mixed(at, IDLE, 0.7, (FACE, 0.55), (TAIL, 0.4)))
    at = sunk(IDLE, 36, 20, 13, -10)
    at = turned(at, HEAD, 5, "neck")
    at = lashed(at, 5, -12)
    out["uncurl"] = STANDING.put(idle, at)
    out["uncurl2"] = STANDING.put(
        idle, mixed(at, IDLE, 0.65, (CHEST, 0.8), (TAIL, 0.4))
    )
    out["blink"] = stamped(idle, EYE, (-17, 7), poses["hurt"])
    return out


def reared(poses: dict[str, Pic]) -> dict[str, Pic]:
    charge = poses["charge"]
    hide = painted(empty(), CHARGE_BELLY, ORANGE)
    hide = painted(hide, CHARGE_CHEST, YELLOW)
    hide = outlined(hide, CHARGE_BELLY_RIM)

    def rear(at: Joints) -> Pic:
        belly = pinned(hide, CHARGE, at, "throat belly shoulder groin")
        return REARED.put(charge, at, belly=belly)

    out = {}
    out["draw"] = rear(drawn())
    out["draw2"] = rear(mixed(CHARGE, drawn(), 0.27))
    # back over the tail, the claws drawn up and the chin in
    at = turned(CHARGE, UPPER, 12, "hip", (4, 18))
    at = turned(at, "spikeF " + TAIL, 5, "hip", (2, 8))
    at = turned(at, HEAD, -9, "neck", (3, 9))
    at = turned(at, "wristN clawN", 12, "elbowN")
    at = turned(at, "elbowF wristF clawF", 9, (240, 436), (6, 0))
    at = lashed(at, 9, 18)
    out["coil"] = rear(at)
    out["coil2"] = rear(mixed(CHARGE, at, 0.65, (TAIL, 0.5)))
    return out


def blow(poses: dict[str, Pic]) -> dict[str, Pic]:
    attack, charge, side = poses["attack"], poses["charge"], poses["side"]
    body = " ".join(n for n in ATTACK if n not in ("toeH", "heelH", "hock"))
    jaw, near, far = "chin jaw", "elbowN clawN", "wristF toeF heelF"
    hide = outlined(painted(empty(), ATTACK_BELLY, ORANGE), ATTACK_BELLY_RIM)
    hide = painted(hide, ATTACK_CREASE, (3, 3, 8))
    out = {}

    def leapt(at: Joints, face: Pic | None = None) -> Pic:
        """The leap at `at`, with its own head or another."""
        belly = pinned(hide, ATTACK, at, "belly groin hip shoulder")
        if face is None:
            return LEAP.put(attack, at, belly=belly)
        return LEAP_BARE.put(attack, at, belly=belly, face=face)

    at = turned(ATTACK, body, 10, "hip")
    at = turned(at, far, -40, "elbowF")
    at = turned(at, near, -14, "shoulder")
    out["push"] = leapt(
        lashed(at, 14, 8), moved(cut(charge, CHARGE_HEAD), -2, CHARGE["nape"], (20, 34))
    )

    at = turned(ATTACK, body, 9, "hip")
    at = turned(at, jaw, 30, "hinge")
    at = turned(at, near, -8, "shoulder")
    at = turned(at, far, -20, "elbowF")
    out["lunge"] = leapt(lashed(at, 10, 6))

    at = turned(ATTACK, body, 7, "hip")
    at = turned(at, HEAD, 10, "neck")
    at = turned(at, jaw, -12, "hinge")
    at = turned(at, near, 12, "shoulder")
    at = turned(at, "elbowF " + far, 17, "elbowF", (6, -3))
    at = lashed(at, 5, 4)
    out["swing"] = leapt(at)
    out["swing2"] = leapt(mixed(at, ATTACK, 0.72, (TAIL, 0.5)))

    # flat on its belly, the jaws shut
    at = turned(ATTACK, body, -4, "hip", (0, 6))
    at = turned(at, far, 6, "elbowF")
    # the near foreleg stays where it is drawn: no belly to paint in
    out["follow"] = LEAP_BARE.put(
        attack,
        lashed(at, -14, -10),
        face=moved(cut(side, SIDE_HEAD), -3, SIDE["nape"], (14, 14)),
    )
    return out


def home(poses: dict[str, Pic]) -> dict[str, Pic]:
    side, idle, hurt = poses["side"], poses["idle"], poses["hurt"]
    out = {}
    at = turned(SIDE, " ".join(SIDE), by=(10, 0))
    at = sunk(at, -8, 0, 4, 4)
    at = turned(at, "clawF heelF", -14, "elbowF")
    out["recover"] = STEP.put(side, lashed(at, -8, -12))
    # winded: the belly on the ground, the head hanging and the mouth open
    at = sunk(IDLE, 46, 22, 14, 0)
    out["gather"] = over(
        SITTING.put(idle, lashed(at, 14, -6), face=None),
        moved(cut(hurt, HURT_HEAD), -3, HURT["nape"], (24, 38)),
    )
    # a breath in: the back swells and the head comes up a little
    at = sunk(IDLE, 39, 14, 7, 0)
    out["gather2"] = over(
        SITTING.put(idle, lashed(at, 10, -2), face=None),
        moved(cut(hurt, HURT_HEAD), -1, HURT["nape"], (24, 30)),
    )
    return out


def struck(poses: dict[str, Pic]) -> dict[str, Pic]:
    hurt = poses["hurt"]
    upper = " ".join(
        n for n in HURT if n not in f"{FOOT_H} {FOOT_G} {TAIL} hock kneeG hip".split()
    )
    out = {}
    at = turned(HURT, upper, 9, "hip", (6, 2))
    at = turned(at, HEAD, 9, "neck")
    at = turned(at, "clawF", 30, "elbowF")
    out["flung"] = STRUCK.put(hurt, lashed(at, -8, -14))
    at = turned(HURT, upper, -7, "hip", (-2, 4))
    at = turned(at, HEAD, -7, "neck")
    out["reel"] = STRUCK.put(hurt, lashed(at, 8, 16))
    return out


def redrawn(new: dict[str, Pic], poses: dict[str, Pic]) -> dict[str, Pic]:
    """The received frames mended, and the ones between them that are only lower or higher."""
    lunge = over(new["lunge"], moved(cut(poses["attack"], ATTACK_TEETH), by=(17, -4)))
    for claw in LUNGE_CLAWS:
        lunge = painted(lunge, claw, (8, 3, 6))
    reel = new["reel"].copy()
    lit = area(REEL_FAR_FORE) & (reel[..., 0] > 0.6) & (reel[..., 1] < 0.5)
    reel[lit, :3] *= (0.66, 0.42, 0.75)
    return {
        "ready3": moved(new["ready"], size=(1, 0.92)),
        "lunge": lunge,
        "reel": reel,
        "gather2": moved(new["gather"], size=(1, 1.05)),
    }


def cuts(poses: dict[str, Pic]) -> dict[str, Pic]:
    made = stand(poses) | reared(poses) | blow(poses) | home(poses) | struck(poses)
    # a sole that bent with its leg is cut off at the ground
    return {n: above(p, FEET[1]) for n, p in made.items()}
