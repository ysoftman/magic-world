"""WOLF: drawn on four legs, it gathers itself and throws itself at the hero."""

from __future__ import annotations

from .drawn import Between, Sheet
from .pins import Doll, Joints, Part, joints, mended, mixed, pinned, turned
from .rig import (
    FEET,
    Pic,
    above,
    curled,
    cut,
    moved,
    outlined,
    over,
    stamped,
    tidied,
    without,
)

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
# Not used: the battle sheet's two breaths, another stand with a leg more, and
# the motion sheet's `draw`, a dog sat down. Its "recover", on the forelegs
# with the rump still up, is the game's `follow`.
SHEETS = [
    Sheet(
        "wolf-battle.png",
        0.467,
        "- - - -  - lunge - follow  - reel gather -",
        flat="lunge",
        by={"follow": (-23, 0), "gather": (-3, 0)},
    ),
    Sheet(
        "wolf-motion-1.png",
        0.467,
        "- ready ready2 -  - - push -  - flung steady -",
        flat="push",
    ),
]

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
# the later sheets', which have the far hind leg (G) in sight
READY = joints("""
 nose 155 438  chin 192 485  jaw 235 468  brow 163 400  eye 216 418
 earF 193 328  earFb 195 373  earN 265 313  earNb 255 380  cheek 270 440
 neck 305 417  maneA 313 333  maneB 345 360  maneC 362 387
 bib 290 500  shoulder 327 430  elbowN 357 487  wristN 312 527
 toeN 277 547  soleN 303 558  heelN 327 547
 elbowF 263 513  toeF 173 547  heelF 220 547
 back 387 400  rump 413 420  hip 407 457  belly 363 473  hock 453 487
 toeH 423 548  heelH 467 548  kneeF 370 487  hockF 392 510  toeG 338 547  heelG 370 540
 tailA 425 430  tailB 455 405  tailC 455 350  tailD 430 328  tailO 492 405
""")
READY2 = joints("""
 nose 158 467  chin 193 510  jaw 235 493  brow 163 423  eye 218 442
 earF 193 353  earFb 195 400  earN 267 339  earNb 253 403  cheek 270 463
 neck 312 443  maneA 313 350  maneB 347 372  maneC 360 397
 bib 295 513  shoulder 325 437  elbowN 350 493  wristN 313 530
 toeN 280 548  soleN 303 558  heelN 328 547
 elbowF 270 517  toeF 182 547  heelF 227 548
 back 380 403  rump 407 427  hip 393 460  belly 363 480  hock 447 493
 toeH 417 548  heelH 460 548  kneeF 370 490  hockF 385 510  toeG 335 547  heelG 370 540
""")
GATHER = joints("""
 nose 173 480  chin 197 507  jaw 243 490  brow 180 437  eye 237 458
 earF 238 373  earFb 213 410  earN 317 385  earNb 283 430  cheek 290 463
 neck 313 457  maneA 313 340  maneB 350 352  maneC 377 378
 bib 302 517  shoulder 337 433  elbowN 373 483  wristN 337 527
 toeN 300 548  soleN 320 558  heelN 347 548
 elbowF 257 507  toeF 180 547  heelF 227 547
 back 393 393  rump 420 410  hip 403 453  belly 377 470  hock 453 497
 toeH 420 547  heelH 463 547  kneeF 383 493  hockF 395 510  toeG 357 540  heelG 373 533
 tailA 433 440  tailB 460 467  tailC 483 467  tailD 500 423  tailO 483 487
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
# the idle's eye and brow, which the hurt's shut ones are laid on
EYE = [192, 388, 193, 379, 208, 365, 226, 353, 238, 353, 246, 360, 248, 376, 240, 396, 226, 406, 206, 407, 194, 398]
READY_TAIL = [
    407, 404, 424, 390, 422, 362, 418, 318, 445, 316, 478, 332, 503, 375, 503, 415, 465, 448, 432, 448,
    424, 430, 416, 416,
]
READY2_TAIL = [
    408, 404, 425, 408, 450, 435, 500, 420, 510, 480, 480, 510, 448, 504, 444, 488, 434, 478, 430, 455,
    424, 432, 414, 414,
]
READY2_RUMP = [396, 400, 416, 400, 440, 440, 450, 490, 450, 506, 432, 490, 418, 440]
# the ears laid back, and the crown between them
GATHER_EARS = [
    190, 432, 196, 412, 202, 392, 218, 374, 234, 366, 246, 366, 246, 388, 240, 404, 262, 399, 300, 390,
    313, 382, 317, 392, 312, 414, 300, 432, 288, 440, 276, 434, 262, 426, 250, 424, 235, 426, 215, 440,
    200, 446,
]
# and a tuft of the mane by it, which the other ear stands before
REEL_FAR_EAR = [148, 390, 148, 335, 222, 335, 236, 312, 256, 312, 253, 330, 244, 350, 226, 356, 204, 364, 190, 376, 182, 392]
ATTACK_NEAR_RIM = [262, 430, 300, 430, 330, 478, 326, 492, 262, 460]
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
LEAP = Doll(
    ATTACK,
    {
        "tail": Part(ATTACK_TAIL, TAIL),
        "farHind": Part(ATTACK_FAR_HIND, FAR_HIND + " belly hip", ATTACK_FAR_HIND_HOLE),
        "far": Part(ATTACK_FAR_FORE, "elbowF toeF heelF chest", ATTACK_FAR_HOLE),
    },
    {"near": Part(ATTACK_NEAR_FORE, "shoulder elbowN wristN toeN", ATTACK_NEAR_HOLE)},
    f"{TAIL} {FAR_HIND} elbowF toeF heelF wristN toeN",
    [ATTACK_NEAR_RIM],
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


def chest(rage: Pic, at: Joints, pitch: float, paw: float) -> Pic:
    """The rage's far foreleg, turned `paw`, and its bib over it, where the leap's shoulder is."""
    by = (at["shoulder"][0] - 322, at["shoulder"][1] - 424)
    leg = moved(cut(rage, RAGE_FAR_FORE), paw, (246, 462))
    return moved(over(leg, cut(rage, RAGE_BIB)), pitch, (322, 424), by)


def blow(poses: dict[str, Pic]) -> dict[str, Pic]:
    attack, rage = poses["attack"], poses["rage"]
    every = " ".join(ATTACK)
    head, jaw = HEAD, "chin jaw"
    hind = "knee hock toeH heelH"
    near = "elbowN wristN toeN"
    out = {}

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
    return out


def home(poses: dict[str, Pic]) -> dict[str, Pic]:
    side = poses["side"]
    out = {}
    # backing off: the far paw lifted, the tail not yet round
    at = turned(SIDE, " ".join(SIDE), by=(14, 0))
    at = sunk(at, 22, 12, 6, 0)
    at = turned(at, HEAD, -4, "neck")
    at = turned(at, TAIL, -64, "tailA")
    out["recover"] = STEP.put(side, at)

    at = sunk(IDLE, 30, 22, 16, 4)
    at = turned(at, HEAD, 5, "neck")
    out["uncurl"] = IDLES.put(poses["idle"], at, tail=tail_of(side, at, -50, 0))
    at = turned(mixed(at, IDLE, 0.62), TAIL, 24, "tailA")
    out["uncurl2"] = IDLES.put(poses["idle"], at)
    return out


def struck(poses: dict[str, Pic]) -> dict[str, Pic]:
    idle = poses["idle"]
    out = {}
    at = sunk(IDLE, 22, 14, 10, 4)
    at = turned(at, HEAD, -5, "neck")
    at = turned(at, EARS, 12, "earNb")
    at = mixed(at, IDLE, 0.7, (FACE, 0.55))
    out["steady2"] = IDLES.put(idle, turned(at, TAIL, 16, "tailA"))
    return out


def redrawn(new: dict[str, Pic], poses: dict[str, Pic]) -> dict[str, Pic]:
    """The low ready with the other's tail, the struck head with `gather`'s ears, and the half ways between the new ones."""
    new = {n: ungreened(p) for n, p in new.items()}
    out = dict(new)
    # its own tail hung: up and down by half the wolf at every beat
    lay = {"deg": 14, "about": (418, 425), "by": (-6, 10)}
    tail = moved(cut(new["ready"], READY_TAIL), **lay)
    low = outlined(without(new["ready2"], READY2_TAIL), READY2_RUMP)
    out["ready2"] = mended(over(tail, low))
    at = {**READY2, **{n: READY[n] for n in TAIL.split()}}
    at = turned(at, TAIL, **lay)
    out["ready3"] = pinned(new["ready"], READY, mixed(READY, at, 0.5))
    # its ears folded like a hound's
    ears = moved(cut(new["gather"], GATHER_EARS), by=(8, -46))
    out["reel"] = tidied(mended(over(without(new["reel"], REEL_FAR_EAR), ears)))
    # a breath in, as the first drawings' gather2 has it
    at = turned(GATHER, HEAD, by=(-1, -8))
    at = turned(at, MANE, by=(0, -7))
    at = turned(at, "bib shoulder back rump hip", by=(0, -5))
    at = turned(at, "elbowN elbowF belly", by=(0, -3))
    at = turned(at, TAIL, -5, "tailA", (0, -5))
    at = {n: (x - 8, y) for n, (x, y) in at.items()}
    was = {n: (x - 8, y) for n, (x, y) in GATHER.items()}
    out["gather2"] = pinned(new["gather"], was, at)
    return {n: above(p, FEET[1]) for n, p in out.items()}


def ungreened(pic: Pic) -> Pic:
    """`pic` with the green the key left in its lines made outline: it has none of its own."""
    r, g, b = pic[..., 0], pic[..., 1], pic[..., 2]
    out = pic.copy()
    out[(g > r + 0.03) & (g > b - 0.02), :3] = (3 / 255, 3 / 255, 8 / 255)
    return out


def cuts(poses: dict[str, Pic]) -> dict[str, Pic]:
    made = stand(poses) | crouched(poses) | blow(poses) | home(poses) | struck(poses)
    # a sole that bent with its leg is cut off at the ground
    return {n: above(p, FEET[1]) for n, p in made.items()}
