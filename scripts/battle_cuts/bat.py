"""BAT: the wings, ears, feet and jaw of its drawings, turned about where they join it."""

from __future__ import annotations

from dataclasses import dataclass, field

from battle_cuts._moth import (
    Step,
    between,
    crisp,
    curl,
    grown,
    hinge,
    parted,
    placed,
    smoothed,
    stroked,
    turn,
)
from battle_cuts.drawn import Between, Sheet
from battle_cuts.rig import Pic, Point, Poly, area, cut, over, painted, tidied

BETWEEN = Between(
    "bat-between.png",
    0.70,
    {
        "coilA": (0, 1, 101, 0.98, -3),
        "coilB": (0, 2, 90, 1, -12),
        "attackA": (1, 1, 93, 1, -4),
        "attackB": (1, 2, 81, 1, -14),
    },
)
# where the middle of its near eye is in the first sheet's idle
EYE = (287.3, 468.3)
SHEETS = [
    # its gather is not used: nothing crouches that beats its wings (its battle
    # hangs it at its strokes), and in one picture they stood still for 0.6-1.6s
    Sheet(
        "bat-battle.png",
        0.429,
        "- idle1 - idle3  - lunge - recover  - reel - -",
        eye=EYE,
        # up as the wings come down, and sinking as they go up, whose tips were
        # behind its plate in a pack (ui/FoePlates.ts) else
        eyes={
            "idle1": (447.5, 177.7, 0, -2),
            "idle3": (1065.7, 182.1, 0, 4),
            "lunge": (417, 486.3, -14, -5),
            "recover": (1058.5, 435.9, -4, -4),
            "reel": (431.8, 695.1, 2, -4),
        },
    ),
    Sheet(
        "bat-motion-1.png",
        0.429,
        "- ready ready2 -  - - push -  - flung steady -",
        eye=EYE,
        eyes={
            "ready": (440.2, 158.6, -6, -3),
            "ready2": (742.5, 182.4, -7, 0),
            "push": (735.8, 422.3, -10, -8),
            "flung": (444, 695, 2, -6),
            "steady": (758.4, 719.6, 1, -3),
        },
    ),
    Sheet(
        "bat-motion-2.png",
        0.429,
        "- - - -  - draw - -  - - - -",
        eye=EYE,
        # between the idle's and the charge's
        eyes={"draw": (435.3, 449.3, -3, -4)},
        # the backdrop seen between the far ear and the wing
        key_hue=0.1,
    ),
]

# Where each part is in each drawing it is taken from. A wing's polygon keeps
# off the head's and the body's outline, which stay with those.
# fmt: off
PARTS: dict[str, dict[str, Poly]] = {
    "idle": {
        "near": [345, 464, 338, 458, 345, 450, 356, 441, 356, 427, 366, 424, 368, 330, 520, 330, 520, 570, 375, 570, 370, 515, 363, 508, 364, 490, 356, 478],
        "far": [130, 360, 218, 360, 222, 400, 229, 425, 226, 440, 226, 470, 232, 480, 230, 506, 225, 512, 215, 540, 130, 540],
        "ear": [296, 412, 284, 403, 287, 385, 300, 330, 366, 330, 366, 412, 345, 425, 330, 437, 318, 434, 308, 428],
        "ear2": [224, 422, 224, 330, 262, 330, 283, 385, 270, 398, 258, 405, 245, 415, 240, 424],
        "foot": [326, 537, 340, 530, 350, 520, 375, 545, 375, 575, 326, 575],
        "foot2": [245, 512, 262, 512, 285, 533, 285, 575, 245, 575],
    },
    "charge": {
        "near": [318, 452, 330, 444, 342, 432, 349, 420, 346, 395, 342, 370, 346, 340, 400, 250, 520, 250, 520, 420, 460, 490, 385, 520, 366, 508, 361, 492, 356, 476, 350, 466, 340, 468, 328, 468, 320, 462],
        "far": [140, 310, 210, 310, 236, 345, 232, 375, 230, 394, 220, 408, 211, 425, 211, 445, 214, 462, 215, 475, 216, 492, 140, 492],
        "ear": [283, 395, 279, 384, 286, 345, 310, 300, 347, 300, 346, 388, 344, 410, 330, 409, 316, 414, 304, 410],
        "ear2": [233, 400, 232, 360, 262, 315, 286, 315, 284, 380, 262, 384, 240, 398],
        "foot": [326, 527, 344, 518, 362, 518, 372, 545, 372, 570, 326, 570],
        "foot2": [268, 530, 285, 522, 302, 534, 310, 560, 310, 575, 268, 575],
    },
    "attack": {
        "near": [312, 466, 318, 452, 333, 441, 346, 424, 345, 395, 342, 372, 346, 350, 400, 270, 530, 270, 530, 440, 460, 510, 378, 504, 368, 490, 358, 480, 345, 474, 330, 478, 318, 476],
        "far": [[130, 395, 178, 395, 192, 418, 188, 440, 184, 455, 178, 475, 130, 475], [184, 412, 180, 300, 260, 300, 258, 340, 250, 352, 232, 376, 214, 396, 208, 406]],
        "jaw": [262, 470, 256, 484, 244, 480, 222, 484, 200, 488, 188, 500, 188, 545, 255, 545, 266, 524, 266, 500, 262, 485],
        "ear": [262, 404, 268, 392, 285, 372, 320, 350, 348, 350, 345, 400, 336, 412, 312, 440, 296, 444, 284, 436, 280, 418],
        "ear2": [208, 406, 214, 396, 232, 376, 250, 352, 258, 338, 278, 338, 287, 372, 268, 402],
        "foot": [363, 505, 376, 495, 410, 520, 410, 550, 372, 550],
        "foot2": [325, 542, 350, 532, 360, 545, 360, 575, 325, 575],
    },
    "hurt": {
        "marks": [170, 320, 255, 320, 255, 374, 226, 403, 170, 403],
        "near": [334, 470, 330, 462, 340, 450, 354, 436, 358, 415, 358, 330, 520, 330, 520, 570, 360, 570, 356, 512, 352, 500, 346, 480],
        "far": [130, 410, 196, 410, 205, 425, 214, 440, 212, 458, 211, 484, 212, 496, 218, 508, 236, 524, 250, 525, 236, 560, 130, 560],
        "ear": [268, 428, 264, 412, 268, 392, 290, 335, 340, 335, 340, 424, 322, 436, 300, 442, 285, 432],
        "ear2": [216, 426, 225, 400, 240, 380, 266, 380, 268, 405, 258, 420, 240, 426],
        "foot": [325, 530, 345, 522, 365, 540, 365, 570, 325, 570],
        "foot2": [275, 540, 300, 530, 312, 545, 312, 575, 275, 575],
    },
    "side": {
        "near": [262, 478, 270, 465, 288, 450, 292, 430, 290, 392, 300, 380, 330, 300, 500, 300, 500, 450, 425, 510, 392, 505, 370, 492, 340, 490, 318, 490, 305, 480, 285, 486, 268, 488],
    },
}
# fmt: on


GROWN = 16
NONE = [0, 0, 0, 0, 0, 0]
# what the jaw of `attack` hangs before, bare when it shuts
CHEST = [236, 476, 280, 476, 290, 534, 266, 530, 246, 512]


@dataclass
class Joints:
    near: Point
    far: Point
    ear: Point
    ear2: Point
    foot: Point
    foot2: Point
    neck: Point
    # which way the head lies from it
    up: float
    jaw: Point = (0, 0)


JOINTS = {
    "idle": Joints(
        (345, 462),
        (240, 455),
        (312, 424),
        (244, 420),
        (345, 528),
        (272, 520),
        (308, 482),
        -125,
    ),
    "charge": Joints(
        (328, 460),
        (238, 430),
        (306, 402),
        (256, 392),
        (346, 520),
        (290, 526),
        (302, 468),
        -125,
    ),
    "attack": Joints(
        (325, 468),
        (222, 425),
        (284, 424),
        (244, 402),
        (365, 500),
        (342, 535),
        (292, 474),
        -150,
        (264, 476),
    ),
    "hurt": Joints(
        (340, 464),
        (232, 470),
        (290, 430),
        (248, 424),
        (340, 525),
        (296, 530),
        (302, 490),
        -125,
    ),
    "side": Joints((280, 475), (0, 0), (0, 0), (0, 0), (0, 0), (0, 0), (0, 0), 0),
}


@dataclass
class Wing:
    """`of`: whose drawing. The rest as `curl` has it; a far wing's degrees go the other way round."""

    of: str
    deg: float = 0
    fold: float = 1
    axis: float = 0
    whole: float = 0.35
    by: Point = (0, 0)
    size: float = 1


@dataclass
class Bat:
    of: str
    near: Wing
    far: Wing
    lean: float = 0
    by: Point = (0, 0)
    nod: float = 0
    ears: tuple[float, float] = (0, 0)
    feet: tuple[float, float] = (0, 0)
    # shut by so many degrees
    jaw: float = 0
    about: Point = field(default=(320, 490))


def dolls(poses: dict[str, Pic]) -> dict[str, dict[str, Pic]]:
    out = {}
    for name, polys in PARTS.items():
        parts = parted(poses[name], **polys)
        body = parts["rest"]
        for part in polys:
            # what lies behind the body goes on under it
            if part not in ("marks", "ear", "jaw"):
                parts[part] = grown(parts[part], body, GROWN, 4, 6)
            parts[part] = smoothed(parts[part])
        body = grown(body, area(polys.get("ear", NONE)), 5)
        parts["rest"] = body
        if "jaw" in polys:
            parts["chest"] = cut(grown(body, area(CHEST), 40, 5, 7), CHEST)
        out[name] = parts
    return out


def drawn(doll: dict[str, dict[str, Pic]], bat: Bat) -> Pic:
    parts, at = doll[bat.of], JOINTS[bat.of]
    body = turn(bat.lean, bat.about, bat.by)
    # the ears are far enough off the neck to turn with the head whole
    head = turn(bat.nod, at.neck)

    def wing(side: str, w: Wing) -> Pic:
        root, to = getattr(JOINTS[w.of], side), getattr(at, side)
        steps: list[Step] = [curl(w.deg, root, 160, 6, w.fold, w.axis, w.whole)]
        move = (to[0] - root[0] + w.by[0], to[1] - root[1] + w.by[1])
        steps.append(turn(0, root, move, (w.size, w.size)))
        return placed(doll[w.of][side], *steps, body)

    def ear(name: str, deg: float) -> Pic:
        return placed(parts[name], curl(deg, getattr(at, name), 70, 8), head, body)

    def foot(name: str, deg: float) -> Pic:
        return placed(parts[name], curl(deg, getattr(at, name), 25, 0, whole=0.5), body)

    skull = [hinge(bat.nod, at.neck, at.up), body]
    layers = [
        wing("far", bat.far),
        ear("ear2", bat.ears[1]),
        foot("foot2", bat.feet[1]),
        foot("foot", bat.feet[0]),
    ]
    if "jaw" in parts:
        layers.append(placed(parts["chest"], *skull))
        layers.append(placed(parts["jaw"], turn(bat.jaw, at.jaw), head, body))
    layers += [
        wing("near", bat.near),
        placed(parts["rest"], *skull),
        ear("ear", bat.ears[0]),
    ]
    return crisp(tidied(over(*layers)), 0.7)


CUTS: dict[str, Bat] = {
    "idle1": Bat(
        "idle", Wing("idle", 32), Wing("idle", -32), ears=(4, -3), feet=(-6, -6)
    ),
    "idle3": Bat(
        "idle", Wing("idle", -42), Wing("idle", 42), ears=(-3, 2), feet=(5, 5)
    ),
    "ready": Bat(
        "charge",
        Wing("idle", 14),
        Wing("idle", -10),
        lean=-7,
        by=(-6, 8),
        nod=3,
        ears=(14, 10),
        feet=(14, 14),
    ),
    "ready2": Bat(
        "charge",
        Wing("charge", 14),
        Wing("charge", -10),
        lean=-7,
        by=(-6, 13),
        nod=3,
        ears=(18, 12),
        feet=(20, 20),
    ),
    "draw": Bat(
        "charge",
        Wing("idle", -44),
        Wing("idle", 40),
        lean=2,
        by=(10, 6),
        ears=(-4, -4),
        feet=(-8, -8),
    ),
    "coil": Bat(
        "charge",
        Wing("charge", -16, 0.85, -40),
        Wing("charge", 20),
        lean=12,
        by=(12, 12),
        nod=-10,
        ears=(12, 10),
        feet=(22, 22),
    ),
    "push": Bat(
        "charge",
        Wing("idle", 34),
        Wing("idle", -26),
        lean=-10,
        by=(-14, 4),
        nod=4,
        ears=(22, 18),
        feet=(-20, -20),
    ),
    "lunge": Bat(
        "attack",
        Wing("attack", 40, 0.62, -40, size=0.9),
        Wing("attack", 24),
        lean=-4,
        by=(-4, 0),
        nod=4,
        ears=(14, 12),
        feet=(-8, -8),
        jaw=34,
    ),
    "swing": Bat(
        "attack",
        Wing("attack", 21, 0.85, -40, size=0.98),
        Wing("attack", 12),
        lean=-3,
        nod=2,
        ears=(8, 6),
        feet=(4, 4),
        jaw=17,
    ),
    "follow": Bat(
        "attack",
        Wing("idle", 26),
        Wing("idle", -10),
        lean=-7,
        by=(-4, 6),
        nod=-3,
        ears=(-10, -8),
        feet=(12, 12),
        jaw=20,
    ),
    "recover": Bat(
        "charge",
        Wing("idle", -6),
        Wing("idle", 0),
        lean=-4,
        by=(0, 6),
        ears=(-8, -6),
        feet=(6, 6),
    ),
    "settle": Bat(
        "idle",
        Wing("idle", -26),
        Wing("idle", 26),
        lean=-2,
        by=(0, 6),
        nod=-3,
        ears=(6, 5),
        feet=(8, 8),
    ),
    "flung": Bat(
        "hurt",
        Wing("hurt", -24),
        Wing("hurt", 20),
        lean=16,
        by=(12, 0),
        nod=8,
        ears=(-14, -12),
        feet=(-24, -24),
    ),
    "reel": Bat(
        "hurt",
        Wing("hurt", 18),
        Wing("hurt", 24),
        lean=-5,
        by=(4, 0),
        nod=-6,
        ears=(12, 10),
        feet=(16, 16),
    ),
    "steady": Bat(
        "idle",
        Wing("idle", -18),
        Wing("idle", 34),
        lean=5,
        by=(6, 2),
        nod=-3,
        ears=(-6, -4),
        feet=(-8, -8),
    ),
}


def still(of: str) -> Bat:
    return Bat(of, Wing(of), Wing(of))


# half way between two of those, or between one and the sheet's own drawing
CUTS |= {
    "idle01": between(still("idle"), CUTS["idle1"], 0.5),
    "idle30": between(still("idle"), CUTS["idle3"], 0.5),
    # the wings of `ready2` are `charge`'s: these are `idle`'s on their way up
    "ready3": Bat(
        "charge",
        Wing("idle", -16),
        Wing("idle", 14),
        lean=-7,
        by=(-6, 10),
        nod=3,
        ears=(16, 11),
        feet=(17, 17),
    ),
    "draw2": Bat(
        "charge",
        Wing("charge", 7),
        Wing("charge", -6),
        lean=0.5,
        by=(3, 2),
        ears=(4, 3),
        feet=(-3, -3),
    ),
    "coil2": between(
        still("charge"), CUTS["coil"], 0.5, near=Wing("charge", -8, 0.92, -40)
    ),
    # the jaw is the last to open
    "swing2": between(
        still("attack"), CUTS["swing"], 0.3, near=Wing("attack", 6, 0.95, -40), jaw=8
    ),
    # and the ears to stand
    "steady2": between(still("idle"), CUTS["steady"], 0.3, nod=-2, ears=(5, 4)),
}


# the yellow of the eyes of `idle`, pupils and all, and the line of the lids over the black under them
# fmt: off
EYES = [[262, 468, 276, 462, 290, 452, 302, 450, 303, 470, 294, 480, 276, 481, 266, 478], [230, 455, 235, 455, 244, 468, 244, 477, 238, 478, 231, 470]]
LIDS = [[260, 472, 270, 482, 286, 485, 300, 479, 305, 470], [228, 470, 235, 481, 245, 481]]
# fmt: on
LID = (128, 66, 160)


# the wings of the new ready2, up
# fmt: off
NEAR_R = [322, 453, 319, 441, 323, 423, 334, 405, 340, 389, 340, 260, 540, 260, 540, 459, 440, 459, 380, 489, 368, 489, 364, 479, 355, 470, 345, 465, 335, 468, 325, 464]
FAR_R = [120, 260, 238, 260, 239, 361, 234, 375, 222, 396, 218, 414, 216, 428, 210, 429, 205, 419, 120, 419]
# what is left of their old edges over where they join it now
CRUMBS = [[336, 411, 366, 411, 366, 418, 349, 426, 336, 418], [202, 359, 222, 359, 222, 375, 213, 375, 202, 370]]
# fmt: on


def redrawn(new: dict[str, Pic], poses: dict[str, Pic]) -> dict[str, Pic]:
    """The new ready2 with its wings level, on their way down to the ready's."""
    parts = parted(new["ready2"], near=NEAR_R, far=FAR_R)
    body = parts["rest"]
    wings = [
        placed(
            grown(parts[name], body, GROWN, 4, 6),
            curl(deg, root, 160, 6, 0.95, axis, 0.35),
            turn(0, root, size=(size, 0.88)),
        )
        for name, root, deg, axis, size in (
            ("near", (334, 456), 56, -40, 0.84),
            ("far", (222, 421), -62, -135, 0.76),
        )
    ]
    level = crisp(tidied(over(wings[1], wings[0], body)), 0.4)
    level[..., 3] *= ~area(*CRUMBS)
    return {"ready3": level}


def cuts(poses: dict[str, Pic]) -> dict[str, Pic]:
    doll = dolls(poses)
    asleep = poses["idle"]
    for eye, lids in zip(EYES, LIDS, strict=True):
        asleep = stroked(painted(asleep, eye, LID), lids)
    return {
        **{name: drawn(doll, bat) for name, bat in CUTS.items()},
        "blink": asleep,
    }
