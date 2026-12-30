"""WOLF: drawn on four legs, it gathers itself and throws itself at the hero."""

from __future__ import annotations

from .drawn import Between
from .pins import Doll, Joints, Part, joints, mixed, turned
from .rig import FEET, Pic, above, curled, cut, moved, over, stamped, without

BETWEEN = Between(
    "wolf-between.png",
    0.70,
    {
        "lungeA": (0, 1, 101, 1),
        "lungeB": (0, 2, 108, 0.98, 20),
        "attackA": (1, 1, 98, 1, 17),
        "attackB": (1, 2, 105, 0.97),
    },
)

# Where the joints are in each drawing: N the near side's, F the far one's, H
# the hind foot's.
IDLE = joints("""
 nose 150 414  chin 196 452  jaw 240 436  brow 170 372  eye 222 392
 earF 198 304  earFb 204 345  earN 273 288  earNb 262 350  cheek 290 432
 neck 285 395  maneA 317 308  maneB 340 344  maneC 362 388
 chest 262 470  bib 285 495  shoulder 325 420  elbowN 345 484  wristN 332 520
 toeN 284 556  soleN 318 558  heelN 352 556
 elbowF 246 490  toeF 196 552  soleF 226 553  heelF 256 552
 back 375 412  rump 398 432  hip 382 458  knee 372 500  belly 350 500
 hock 432 495  toeH 386 552  soleH 412 553  heelH 440 552
 tailA 410 446  tailB 440 415  tailC 432 375  tailD 402 344  tailO 472 390
""")
CHARGE = joints("""
 nose 162 480  chin 206 508  jaw 250 488  brow 176 438  eye 228 455
 earF 194 358  earFb 196 412  earM 233 350  earN 274 330  earNb 262 405  cheek 292 478
 neck 300 420  maneA 314 336  maneB 340 358  maneC 356 384
 bib 290 500  shoulder 328 440  elbowN 342 485  wristN 312 520
 toeN 266 556  soleN 290 557  heelN 316 556
 elbowF 258 508  toeF 194 551  soleF 220 552  heelF 248 551
 belly 365 512  back 360 404  rump 388 420  hip 372 455  knee 372 495  hock 432 495
 toeH 382 551  soleH 412 552  heelH 446 551
 tailA 402 432  tailB 425 405  tailC 420 365  tailD 380 322  tailO 455 385
""")
ATTACK = joints("""
 nose 158 370  fang 172 412  fangB 196 412  hinge 240 392  chin 198 440  jaw 225 446
 brow 178 350  eye 222 367  earF 203 308  earFb 208 345  earM 240 290  earN 310 290
 earNb 270 345  cheek 290 395  neck 300 370  maneA 345 314  maneB 362 341  maneC 370 370
 chest 262 428  shoulder 320 408  elbowN 292 458  wristN 240 468  toeN 202 482
 elbowF 232 456  toeF 164 470  heelF 190 476
 belly 340 445  back 375 385  rump 412 408  hip 392 422  knee 425 455  hock 445 485
 toeH 466 522  heelH 482 498  kneeF 365 465  hockF 392 498  toeG 404 528  heelG 426 512
 tailA 424 412  tailB 455 405  tailC 440 365  tailD 456 326  tailO 480 410
""")
HURT = joints("""
 nose 150 430  chin 205 474  jaw 250 455  brow 166 400  eye 214 402
 earF 188 354  earFb 190 390  earM 226 336  earN 275 312  earNb 258 375  cheek 290 425
 neck 300 395  maneA 320 334  maneB 350 362  maneC 370 392
 bib 290 485  shoulder 325 430  elbowN 345 500  wristN 305 520
 toeN 268 556  soleN 290 557  heelN 314 556
 elbowF 285 510  wristF 232 502  toeF 240 540
 belly 352 520  back 375 410  rump 402 430  hip 385 465  knee 365 490  hock 415 510
 toeH 364 556  soleH 390 557  heelH 412 556
 tailA 412 450  tailB 440 430  tailC 420 385  tailD 422 340  tailO 470 410
""")
SIDE = joints("""
 nose 130 422  chin 170 450  jaw 225 434  brow 148 382  eye 195 395
 earF 176 306  earFb 178 350  earN 236 290  earNb 226 352  cheek 262 420
 neck 260 385  maneA 280 302  maneB 308 336  maneC 336 372
 bib 262 475  shoulder 290 420  elbowN 300 480  wristN 285 520
 toeN 248 556  soleN 272 557  heelN 298 556
 elbowF 238 478  wristF 212 505  toeF 228 538
 back 345 400  rump 385 405  hip 372 445  knee 372 485  hock 420 485
 toeH 384 550  soleH 404 551  heelH 428 550
 kneeF 340 475  hockF 365 505  toeG 318 548  soleG 340 549  heelG 360 548
 tailA 398 420  tailB 440 415  tailC 480 410  tailD 516 428  tailO 430 368
""")
HEAD = "nose chin jaw brow eye earF earFb earM earN earNb cheek fang fangB hinge"
EARS = "earF earN"
MANE = "neck maneA maneB maneC"
FACE = f"{HEAD} {MANE}"
CHEST = "chest bib shoulder elbowN elbowF belly back"
TAIL = "tailA tailB tailC tailD tailO"
FOOT_N, FOOT_F, FOOT_H = "toeN soleN heelN", "toeF soleF heelF", "toeH soleH heelH"

# fmt: off
CHARGE_HEAD = [
    156, 470, 165, 464, 182, 460, 176, 448, 169, 435, 169, 426, 182, 426, 180, 400, 187, 370,
    190, 355, 198, 356, 213, 374, 229, 346, 238, 346, 241, 357, 270, 327, 277, 327, 277, 350,
    281, 350, 280, 375, 278, 404, 282, 422, 298, 415, 301, 419, 292, 432, 316, 442, 300, 453,
    304, 470, 296, 474, 284, 480, 286, 486, 270, 487, 272, 498, 262, 498, 250, 494, 232, 499,
    215, 510, 212, 522, 206, 523, 200, 517, 185, 516, 175, 506, 163, 492, 156, 480,
]
# what the charge's head takes the place of
ATTACK_FACE = [
    145, 355, 168, 355, 168, 340, 190, 325, 195, 300, 210, 300, 240, 284, 300, 272, 325, 282,
    322, 295, 306, 318, 304, 330, 280, 350, 270, 372, 262, 400, 246, 420, 238, 446, 225, 454, 190, 452,
    185, 425, 145, 425,
]
ATTACK_TAIL = [
    398, 330, 440, 312, 500, 340, 505, 450, 460, 452, 447, 444, 437, 432, 428, 420, 418, 406, 416, 397,
    398, 380,
]
ATTACK_NEAR_FORE = [
    195, 467, 202, 459, 228, 452, 250, 444, 272, 438, 290, 436, 306, 450, 324, 470, 324, 484,
    300, 496, 270, 486, 246, 486, 230, 503, 204, 503, 195, 490,
]
ATTACK_FAR_FORE = [
    150, 455, 170, 450, 188, 447, 205, 445, 240, 449, 246, 446, 228, 453, 200, 459, 191, 467, 187, 478,
    184, 496, 150, 496,
]
ATTACK_FAR_HIND = [
    335, 455, 350, 446, 372, 445, 392, 462, 402, 470, 405, 488, 432, 500, 434, 540, 390, 540,
    370, 492, 340, 484,
]
IDLE_TAIL = [
    390, 332, 444, 332, 488, 362, 488, 440, 442, 468, 424, 470, 418, 474, 412, 462, 404, 440, 398, 424, 397, 414,
    405, 402, 406, 386, 394, 376,
]
CHARGE_TAIL = [
    368, 312, 402, 312, 465, 365, 468, 425, 440, 460, 418, 458, 411, 444, 404, 424, 396, 407, 388, 400,
    383, 396, 386, 372, 380, 350, 370, 338,
]
CHARGE_NEAR_FORE = [
    260, 562, 260, 534, 288, 522, 300, 506, 310, 488, 326, 478, 346, 474, 360, 488, 352, 512,
    334, 524, 320, 538, 322, 562,
]
CHARGE_FAR_FORE = [
    188, 556, 188, 530, 200, 525, 214, 524, 222, 512, 236, 503, 252, 498, 274, 499, 276, 512, 264, 530, 254, 544,
    252, 556,
]
CHARGE_BIB = [266, 478, 285, 474, 306, 474, 312, 494, 306, 510, 288, 514, 270, 500]
HURT_FACE = [
    141, 420, 166, 417, 159, 412, 157, 398, 170, 396, 178, 380, 180, 352, 188, 348, 200, 354, 207, 360,
    212, 345, 222, 332, 232, 330, 234, 344, 246, 330, 262, 313, 270, 307, 281, 307, 281, 330, 278, 352,
    277, 366, 280, 379, 296, 381, 292, 392, 304, 398, 312, 410, 302, 419, 290, 420, 296, 440, 279, 438,
    275, 449, 262, 460, 250, 459, 236, 463, 226, 476, 208, 483, 188, 479, 172, 469, 158, 456, 141, 436,
]
HURT_TAIL = [
    380, 384, 392, 360, 392, 340, 405, 326, 446, 326, 480, 380, 482, 430, 460, 478, 425, 486, 419, 470,
    408, 448, 400, 432, 392, 420, 384, 408,
]
HURT_FAR_FORE = [
    208, 505, 222, 491, 240, 487, 262, 490, 290, 500, 300, 508, 292, 524, 275, 527, 258, 527, 258, 545,
    240, 552, 218, 545,
]
HURT_NEAR_FORE = [
    262, 564, 262, 535, 284, 526, 296, 512, 312, 500, 326, 493, 345, 493, 362, 498, 362, 512, 345, 524,
    330, 532, 318, 540, 318, 564,
]
HURT_MARKS = [155, 270, 236, 270, 236, 316, 214, 316, 214, 340, 196, 340, 155, 316]
SIDE_TAIL = [
    383, 402, 398, 380, 420, 355, 480, 360, 530, 415, 530, 440, 480, 468, 440, 460, 424, 453,
    411, 441, 404, 432, 392, 410,
]
SIDE_FAR_FORE = [
    195, 490, 206, 480, 214, 470, 210, 455, 225, 458, 252, 480, 256, 492, 238, 500, 250, 520, 246, 545,
    222, 550, 196, 530,
]
RAGE_BIB = [
    234, 425, 262, 408, 300, 402, 312, 420, 322, 482, 300, 490, 292, 492, 289, 501, 278, 498,
    262, 479, 246, 464, 232, 462,
]
RAGE_FAR_FORE = [
    160, 500, 172, 490, 195, 480, 214, 468, 212, 455, 225, 440, 240, 446, 262, 477, 264, 494,
    236, 508, 224, 522, 205, 537, 170, 537,
]
# Less than the part itself where the two overlap: what turns has more of the
# drawing under it than it needs.
CHARGE_HEAD_HOLE = [
    150, 480, 150, 462, 175, 440, 165, 430, 165, 422, 178, 405, 185, 350, 200, 350, 213, 370, 226, 340, 240, 340,
    242, 354, 268, 322, 280, 322, 280, 350, 266, 380, 262, 425, 256, 450, 252, 478, 250, 496, 232, 499,
    215, 510, 212, 524, 200, 524, 175, 510,
]
CHARGE_NEAR_HOLE = [
    255, 565, 255, 534, 280, 520, 300, 506, 312, 492, 334, 490, 350, 500, 345, 524, 326, 545, 326, 565,
]
ATTACK_NEAR_HOLE = [
    185, 467, 203, 460, 228, 455, 250, 446, 272, 439, 284, 438, 298, 456, 312, 474, 330, 480, 330, 500,
    300, 505, 270, 500, 230, 510, 185, 510,
]
ATTACK_FAR_HOLE = [145, 450, 170, 448, 188, 446, 205, 445, 240, 449, 246, 446, 240, 456, 205, 470, 205, 505, 145, 505]
ATTACK_FAR_HIND_HOLE = [
    325, 462, 350, 449, 374, 449, 388, 462, 404, 473, 410, 488, 440, 500, 440, 545, 385, 545, 360, 495, 330, 492,
]
CHARGE_FAR_HOLE = [185, 560, 185, 520, 205, 515, 224, 499, 250, 495, 274, 499, 280, 512, 270, 530, 256, 545, 256, 560]
HURT_FAR_HOLE = [
    200, 505, 222, 488, 240, 485, 262, 490, 290, 500, 300, 508, 296, 524, 284, 534, 262, 536, 262, 552,
    240, 560, 205, 550,
]
HURT_NEAR_HOLE = [
    262, 564, 262, 535, 284, 526, 296, 512, 312, 502, 334, 504, 348, 514, 345, 524, 330, 532, 318, 540,
    318, 564,
]
HURT_FACE_HOLE = [
    141, 420, 166, 417, 159, 412, 157, 398, 170, 396, 178, 380, 180, 352, 188, 348, 200, 354, 207, 360,
    212, 345, 222, 332, 232, 330, 234, 344, 246, 330, 262, 313, 270, 307, 281, 307, 281, 330, 270, 350,
    262, 375, 258, 400, 250, 440, 246, 459, 236, 463, 226, 476, 208, 483, 188, 479, 172, 469, 158, 456, 141, 436,
]
# the idle's eye and brow, which the hurt's shut ones are laid on
EYE = [192, 388, 193, 379, 208, 365, 226, 353, 238, 353, 246, 360, 248, 376, 240, 396, 226, 406, 206, 407, 194, 398]
ATTACK_NEAR_RIM = [262, 430, 300, 430, 330, 478, 326, 492, 262, 460]
ATTACK_FACE_RIM = [262, 288, 326, 288, 326, 330, 300, 385, 255, 420, 250, 380]
# fmt: on

IDLES = Doll(IDLE, {"tail": Part(IDLE_TAIL, TAIL)}, {}, TAIL)
CROUCH = Doll(
    CHARGE,
    {
        "tail": Part(CHARGE_TAIL, TAIL),
        "far": Part(CHARGE_FAR_FORE, "elbowF " + FOOT_F, CHARGE_FAR_HOLE),
        "bib": Part(CHARGE_BIB, "bib shoulder elbowN"),
    },
    {
        "near": Part(
            CHARGE_NEAR_FORE, "shoulder elbowN wristN " + FOOT_N, CHARGE_NEAR_HOLE
        ),
        "face": Part(CHARGE_HEAD, HEAD, CHARGE_HEAD_HOLE),
    },
    f"{TAIL} elbowF {FOOT_F} {FOOT_N}",
)
FAR_HIND = "kneeF hockF toeG heelG"
_leap_back = {
    "tail": Part(ATTACK_TAIL, TAIL),
    "farHind": Part(ATTACK_FAR_HIND, FAR_HIND + " belly hip", ATTACK_FAR_HIND_HOLE),
    "far": Part(ATTACK_FAR_FORE, "elbowF toeF heelF chest", ATTACK_FAR_HOLE),
}
_leap_front = {
    "near": Part(ATTACK_NEAR_FORE, "shoulder elbowN wristN toeN", ATTACK_NEAR_HOLE)
}
_leap_loose = f"{TAIL} {FAR_HIND} elbowF toeF heelF wristN toeN"
LEAP = Doll(ATTACK, _leap_back, _leap_front, _leap_loose, [ATTACK_NEAR_RIM])
# the leap with room for another head
LEAP_BARE = Doll(
    ATTACK,
    _leap_back,
    {**_leap_front, "face": Part(ATTACK_FACE, "eye")},
    _leap_loose,
    [ATTACK_NEAR_RIM, ATTACK_FACE_RIM],
)
STRUCK = Doll(
    HURT,
    {
        "tail": Part(HURT_TAIL, TAIL),
        "far": Part(HURT_FAR_FORE, "elbowF wristF toeF bib", HURT_FAR_HOLE),
    },
    {
        "near": Part(
            HURT_NEAR_FORE, "shoulder elbowN wristN " + FOOT_N, HURT_NEAR_HOLE
        ),
        "face": Part(HURT_FACE, HEAD, HURT_FACE_HOLE),
    },
    f"{TAIL} elbowF wristF toeF {FOOT_N}",
)
STEP = Doll(
    SIDE,
    {
        "tail": Part(SIDE_TAIL, TAIL),
        "far": Part(SIDE_FAR_FORE, "elbowF wristF toeF bib"),
    },
    {},
    f"{TAIL} elbowF wristF toeF",
)


def sunk(at: Joints, head: float, front: float, back: float, x: float = 0) -> Joints:
    """`at` with its feet where they are and the rest let down, the head, the shoulders and the rump by their own, and all of it `x` along."""
    at = turned(at, HEAD, by=(x, head))
    at = turned(at, MANE, by=(x * 0.8, (head + front) / 2))
    at = turned(at, "shoulder bib chest", by=(x * 0.6, front))
    at = turned(at, "elbowN elbowF", by=(x * 0.4, front * 0.8))
    at = turned(at, "back rump hip belly " + TAIL, by=(x * 0.4, back))
    return turned(at, "knee hock", by=(x * 0.2, back * 0.6))


def tail_of(side: Pic, at: Joints, deg: float, curl: float = 0) -> Pic:
    """The walk's level tail at the rump of `at`, turned `deg` and its tip `curl` more."""
    tail = curled(cut(side, SIDE_TAIL), curl, SIDE["tailA"], 120, 20)
    x, y = at["rump"][0] - SIDE["rump"][0], at["rump"][1] - SIDE["rump"][1]
    return moved(tail, deg, SIDE["tailA"], (x - 6, y + 6))


def drawn() -> Joints:
    """The draw's, on the idle's drawing."""
    at = sunk(IDLE, 36, 24, 4, 4)
    at = turned(at, HEAD, -4, "neck")
    at = turned(at, FOOT_N, by=(-10, 0))
    return turned(at, TAIL, -14, "tailA")


def stand(poses: dict[str, Pic]) -> dict[str, Pic]:
    idle = poses["idle"]
    out = {}

    # out: the head goes first, the tail after; in: the chest lifts it all
    at = sunk(IDLE, 12, 8, 7, 1)
    at = turned(at, HEAD, -3, "neck")
    at = turned(at, EARS, 5, "earNb")
    at = turned(at, FOOT_H, by=(-5, 0))
    falls = turned(at, TAIL, -7, "tailA")
    at = sunk(IDLE, 10, 9, 13)
    at = turned(at, HEAD, 3, "neck")
    at = turned(at, FOOT_H, by=(-5, 0))
    rises = turned(at, TAIL, 9, "tailA")
    # where the idle's joints are in idle2
    low = turned(sunk(IDLE, 22, 11, 9, 1), FOOT_H, by=(-10, 0))
    low = turned(low, TAIL, by=(-2, 9))
    breath = {
        "idle01": mixed(IDLE, falls, 0.4, (CHEST, 0.7), (TAIL, 0)),
        "idle1": falls,
        "idle12": mixed(falls, low, 0.55, (TAIL, 0.35)),
        "idle23": mixed(low, rises, 0.45, (FACE, 0.35), (CHEST, 0.8)),
        "idle3": rises,
        "idle30": mixed(rises, IDLE, 0.65, (CHEST, 0.85), (TAIL, 0.4)),
    }
    out |= {n: IDLES.put(idle, at) for n, at in breath.items()}

    # the weight on the forelegs, the tail laid back and beating
    at = sunk(IDLE, 26, 20, 2, -12)
    at = turned(at, HEAD, -3, "neck")
    ready = turned(at, TAIL, 20, "tailA")
    at = sunk(IDLE, 46, 36, 14, -14)
    at = turned(at, HEAD, 2, "neck")
    at = turned(at, EARS, 10, "earNb")
    ready2 = turned(at, TAIL, 40, "tailA")
    out["ready"] = IDLES.put(idle, ready)
    out["ready2"] = IDLES.put(idle, ready2)
    out["ready3"] = IDLES.put(idle, mixed(ready, ready2, 0.5))

    out["draw"] = IDLES.put(idle, drawn())
    out["settle"] = IDLES.put(idle, sunk(IDLE, 28, 22, 16, 4))

    out["blink"] = stamped(idle, EYE, (-8, 22), poses["hurt"])
    return out


def crouched(poses: dict[str, Pic]) -> dict[str, Pic]:
    charge = poses["charge"]
    out = {}
    at = sunk(CHARGE, 18, 19, -2, 17)
    at = turned(at, HEAD, 4, "neck")
    at = turned(at, TAIL, 22, "tailA", (-6, 5))
    out["coil"] = CROUCH.put(charge, at)
    out["coil2"] = CROUCH.put(charge, mixed(CHARGE, at, 0.5, (TAIL, 0.4)))
    out["draw2"] = CROUCH.put(charge, mixed(CHARGE, drawn(), 0.28, (FACE, 0.12)))
    return out


def chest(rage: Pic, at: Joints, pitch: float, paw: float, bend: float = 0) -> Pic:
    """The rage's far foreleg, turned `paw`, and its bib over it, where the leap's shoulder is."""
    by = (at["shoulder"][0] - 322, at["shoulder"][1] - 424)
    leg = curled(cut(rage, RAGE_FAR_FORE), bend, (238, 488), 60, 20)
    leg = moved(leg, paw, (246, 462))
    return moved(over(leg, cut(rage, RAGE_BIB)), pitch, (322, 424), by)


def blow(poses: dict[str, Pic]) -> dict[str, Pic]:
    attack, charge, rage = poses["attack"], poses["charge"], poses["rage"]
    every = " ".join(ATTACK)
    head, jaw = HEAD, "chin jaw"
    hind = "knee hock toeH heelH"
    near = "elbowN wristN toeN"
    face = cut(charge, CHARGE_HEAD)
    out = {}

    at = turned(ATTACK, every, -6, "hip", (4, 14))
    at = turned(at, near, -6, "shoulder", (0, -14))
    at = turned(at, "wristN toeN", -4, "elbowN")
    at = turned(at, "toeN", -40, "wristN")
    at = turned(at, hind, 24, "hip")
    at = turned(at, FAR_HIND, 12, "hip")
    at = turned(at, TAIL, 25, "tailA", (-4, 0))
    out["push"] = LEAP_BARE.put(
        attack,
        at,
        face=moved(face, 4, CHARGE["neck"], (0, -32)),
        far=chest(rage, at, -6, 14, -30),
    )

    at = turned(ATTACK, every, -5, "hip", (0, 16))
    at = turned(at, jaw, 18, "hinge")
    at = turned(at, near, -20, "elbowN")
    at = turned(at, hind, 10, "hip")
    at = turned(at, FAR_HIND, 4, "hip")
    at = turned(at, TAIL, 18, "tailA", (-4, 0))
    out["lunge"] = LEAP.put(attack, at, far=chest(rage, at, -4, 14))

    at = turned(ATTACK, every, 6, "hip", (2, -4))
    at = turned(at, head, 7, "neck", (2, -2))
    at = turned(at, jaw, -10, "hinge")
    at = turned(at, near, -14, "elbowN")
    at = turned(at, hind, 8, "hip")
    at = turned(at, FAR_HIND, 14, "hip")
    at = turned(at, TAIL, 12, "tailA", (-4, 0))
    out["swing"] = LEAP.put(attack, at, far=chest(rage, at, 6, 20))
    # the bite three quarters shut, the paws all but there
    out["swing2"] = LEAP.put(attack, mixed(at, ATTACK, 0.72, (TAIL, 0.5)))

    # down on the forelegs, the rump still up behind and the jaws shut
    at = turned(ATTACK, every, -13, "hip", (2, 8))
    at = turned(at, hind, 18, "hip")
    at = turned(at, FAR_HIND, 22, "hip")
    at = turned(at, TAIL, 34, "tailA", (-4, 0))
    x = at["shoulder"][0] - CHARGE["shoulder"][0]
    paws = [
        moved(cut(charge, p), by=(round(x) + dx, 0))
        for p, dx in ((CHARGE_FAR_FORE, -16), (CHARGE_BIB, 0), (CHARGE_NEAR_FORE, 0))
    ]
    out["follow"] = LEAP_BARE.put(
        attack,
        at,
        far=over(paws[0], paws[1]),
        near=paws[2],
        face=moved(face, -4, CHARGE["neck"], (x + 4, -8)),
    )
    return out


def home(poses: dict[str, Pic]) -> dict[str, Pic]:
    side, charge, hurt = poses["side"], poses["charge"], poses["hurt"]
    out = {}
    # backing off: the far paw lifted, the tail not yet round
    at = turned(SIDE, " ".join(SIDE), by=(14, 0))
    at = sunk(at, 22, 12, 6, 0)
    at = turned(at, HEAD, -4, "neck")
    at = turned(at, TAIL, -38, "tailA")
    out["recover"] = STEP.put(side, at)

    # winded: the belly low, the head hanging with the mouth open, the tail down
    at = sunk(CHARGE, 10, 10, 10, 6)
    out["gather"] = CROUCH.put(
        charge,
        at,
        face=moved(cut(hurt, HURT_FACE), -4, HURT["neck"], (8, 44)),
        tail=tail_of(side, at, 14, 20),
    )
    # a breath in: the back and the shoulders swell and lift the head a little
    at = sunk(CHARGE, 2, 3, 2, 5)
    at = turned(at, "belly", by=(0, 2))
    out["gather2"] = CROUCH.put(
        charge,
        at,
        face=moved(cut(hurt, HURT_FACE), -2, HURT["neck"], (7, 36)),
        tail=tail_of(side, at, 9, 16),
    )
    at = sunk(IDLE, 30, 22, 16, 4)
    at = turned(at, HEAD, 5, "neck")
    out["uncurl"] = IDLES.put(poses["idle"], at, tail=tail_of(side, at, -32, 14))
    at = turned(mixed(at, IDLE, 0.62), TAIL, 24, "tailA")
    out["uncurl2"] = IDLES.put(poses["idle"], at)
    return out


def struck(poses: dict[str, Pic]) -> dict[str, Pic]:
    hurt, side, idle = without(poses["hurt"], HURT_MARKS), poses["side"], poses["idle"]
    out = {}
    # thrown back on its haunches
    at = turned(
        HURT,
        " ".join(n for n in HURT if n not in f"{FOOT_N} {FOOT_H}".split()),
        7,
        "toeH",
        (8, 4),
    )
    at = turned(at, HEAD + " " + MANE, 8, "shoulder")
    at = turned(at, HEAD, 6, "neck")
    at = turned(at, "wristF toeF", 24, "elbowF")
    at = turned(at, FOOT_N, by=(6, 0))
    at = turned(at, TAIL, -16, "tailA")
    at = turned(at, TAIL, by=(-6, 0))
    out["flung"] = STRUCK.put(hurt, at)

    # and forward again, past where it stood
    at = sunk(HURT, 12, 10, -4, -4)
    at = turned(at, HEAD, -9, "neck")
    at = turned(at, "wristF toeF", -14, "elbowF", (0, -4))
    out["reel"] = STRUCK.put(hurt, at, tail=tail_of(side, at, -6, 22))

    at = sunk(IDLE, 22, 14, 10, 4)
    at = turned(at, HEAD, -5, "neck")
    at = turned(at, EARS, 12, "earNb")
    out["steady"] = IDLES.put(idle, at, tail=tail_of(side, at, -50, -10))
    at = mixed(at, IDLE, 0.7, (FACE, 0.55))
    out["steady2"] = IDLES.put(idle, turned(at, TAIL, 16, "tailA"))
    return out


def cuts(poses: dict[str, Pic]) -> dict[str, Pic]:
    made = stand(poses) | crouched(poses) | blow(poses) | home(poses) | struck(poses)
    # a sole that bent with its leg is cut off at the ground
    return {n: above(p, FEET[1]) for n, p in made.items()}
