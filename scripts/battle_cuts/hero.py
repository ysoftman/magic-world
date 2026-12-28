"""The hero's cuts. He faces RIGHT: a body leaning into the foe turns over 0.

His parts are one size in every frame, so a cut takes each from the frame that
drew it whole: the trunk of atk0, whose arm is drawn back off it, under the
arm of atk1; the cocked fist of atk4 over a run's legs.
"""

from __future__ import annotations

import cv2
import numpy as np

from battle_cuts.rig import (
    CANVAS,
    FEET,
    Pic,
    Point,
    Poly,
    area,
    cut,
    outlined,
    over,
    stamped,
    tidied,
    without,
)

# fmt: off
# the head with its hair, down to the outline under the jaw
HEAD0 = [250,340, 410,340, 410,425, 385,453, 372,453, 361,446, 361,458, 352,464, 342,467, 330,465, 320,460, 315,455, 311,451, 305,449, 296,447, 284,450, 250,440]
HEAD1 = [280,365, 425,365, 425,452, 398,481, 389,480, 388,474, 380,478, 376,484, 368,488, 350,488, 341,483, 332,473, 326,469, 320,463, 314,458, 306,455, 300,450, 293,447, 280,440]
HEAD3 = [262,350, 412,350, 412,430, 385,460, 373,456, 371,462, 366,467, 360,470, 345,470, 335,466, 330,461, 326,457, 316,452, 300,449, 288,449, 262,440]
HEAD4 = [275,330, 425,330, 425,395, 402,430, 391,432, 384,428, 382,434, 376,441, 370,446, 352,446, 344,440, 338,433, 330,428, 322,424, 300,424, 275,412]
HEADH = [245,330, 425,330, 400,395, 388,425, 372,441, 365,444, 358,447, 351,452, 331,452, 322,448, 310,442, 296,442, 292,445, 280,447, 245,420]
# the near arm: drawn back (atk0), struck out (atk3, both fists)
ARM0 = [241,454, 266,453, 276,457, 283,449, 299,448, 303,454, 306,462, 307,471, 300,479, 285,480, 283,488, 270,489, 256,484, 242,482]
ARM3 = [322,480, 333,470, 345,469, 370,466, 392,470, 412,470, 424,480, 424,496, 412,501, 385,503, 362,500, 344,494, 332,491, 323,486]
# the outline the arm leaves over the shoulder
NIB0 = [262,446, 286,446, 286,456, 276,462, 262,462]
# what hangs behind: the cape's red tail and its lining
CAPE0 = [226,478, 244,480, 262,484, 270,489, 283,488, 285,480, 299,479, 299,492, 292,497, 285,504, 279,508, 279,514, 282,517, 276,523, 262,523, 226,520]
CAPE1 = [225,440, 293,447, 300,466, 302,480, 303,500, 296,506, 285,511, 283,518, 288,523, 270,526, 256,540, 225,540]
CAPE6 = [222,447, 283,446, 290,460, 287,470, 285,478, 286,500, 283,506, 278,509, 278,515, 281,518, 274,524, 250,540, 222,540]
CAPE3 = [230,448, 292,449, 300,470, 300,498, 290,503, 279,509, 279,516, 273,519, 266,516, 261,515, 259,533, 230,536]
# as far as they go under the shoulder
CAPE1_UNDER = [290,447, 316,460, 316,480, 300,480]
CAPE3_UNDER = [290,449, 316,452, 316,500, 299,498]
SCARF6 = [281,447, 305,446, 312,452, 320,460, 330,466, 345,467, 358,460, 356,470, 347,477, 335,480, 322,474, 313,465, 303,460, 285,462, 274,462]
# atk0's belt and the flap under it, its near skirt, the lining behind; its fist, less the pauldron
BELT0 = [300,486, 312,493, 341,493, 341,498, 334,503, 337,519, 335,523, 317,523, 313,512, 313,500, 300,496]
PANEL0 = [279,506, 292,496, 300,492, 315,498, 315,503, 301,521, 296,520, 279,512]
LINING0 = [285,480, 300,478, 312,480, 312,500, 290,508, 285,500]
LOBE0 = [262,488, 300,478, 303,480, 303,497, 290,515, 282,519, 276,523, 265,520]
CHEST0_BACK = [308,472, 343,476, 345,498, 308,498]
TAIL0 = [300,506, 340,506, 340,540, 303,540]
FIST0 = [241,454, 266,453, 280,458, 282,463, 290,468, 304,469, 300,479, 285,480, 283,488, 270,489, 256,484, 242,482]
# atk1's skirt under the arm; its pauldron and sleeve, and the arm below them
PANEL1 = [283,508, 292,506, 300,499, 306,500, 311,509, 319,520, 321,524, 314,532, 298,526, 283,516]
HUNG1 = [303,490, 316,492, 329,491, 332,498, 334,507, 338,512, 345,517, 348,527, 343,537, 331,538, 321,532, 319,522, 317,516, 311,509, 306,500]
SHOULDER_1 = [299,476, 304,469, 312,467, 321,468, 326,474, 328,480, 330,485, 329,491, 316,492, 303,490, 301,486]
# a run's legs, with the skirt; atk4's other leg and the cape between
LEGS_R2 = [286,505, 300,503, 326,505, 328,484, 353,484, 353,496, 351,503, 349,507, 354,511, 380,520, 380,565, 262,565, 262,515, 288,517]
SIDE_R2 = [346,482, 356,482, 356,506, 346,506]
FIST_R2 = [298,488, 327,488, 327,501, 323,510, 312,514, 300,513]
HEM4 = [300,483, 333,483, 336,476, 340,466, 350,466, 344,494, 300,502]
STAND4 = [300,494, 312,494, 322,490, 340,491, 362,496, 362,512, 350,560, 300,560, 303,520]
# the kicking leg of atk4: its thigh, knee and boot
KICK4 = [343,470, 352,463, 366,459, 384,460, 387,474, 400,478, 400,492, 392,502, 381,513, 364,513, 360,498, 352,499, 341,499, 340,490]
THIGH4 = [340,468, 352,463, 362,461, 361,472, 350,484, 340,488]
LINING4 = [225,472, 262,470, 290,466, 296,472, 318,472, 320,478, 312,488, 306,494, 300,500, 303,530, 225,530]
# ...cut as short as a run's flies (it showed for the one cut as a blue flap to his heels)
LINING4_SHORT = [225,472, 318,472, 320,478, 312,488, 306,494, 292,500, 276,499, 266,493, 252,500, 250,510, 225,510]
HEM4_CUT = [264,484, 306,484, 306,504, 264,504]
# the underside of its sleeve, that the leg covered
SLEEVE4 = [366,455, 388,452, 388,466, 366,466]
LINING4_UP = [240,466, 296,466, 296,472, 318,464, 326,476, 316,490, 240,490]
# atk3's arm past the sleeve
FISTS3 = [340,470, 345,469, 370,466, 392,470, 412,470, 424,480, 424,496, 412,501, 385,503, 362,500, 344,494, 340,492]
# the arms of hurt0, off their pauldrons
ARMHN = [245,478, 252,467, 262,464, 270,457, 283,457, 291,462, 312,461, 313,470, 303,476, 291,482, 284,488, 275,495, 268,492, 259,501, 246,493]
ARMHF = [366,462, 378,460, 386,454, 396,458, 408,455, 421,465, 421,480, 410,488, 398,481, 388,486, 378,485, 372,480, 366,476]
HANDHN = [245,478, 252,467, 262,464, 270,457, 283,457, 291,462, 298,463, 296,480, 291,482, 284,488, 275,495, 268,492, 259,501, 246,493]
UNDERHN = [283,457, 312,455, 312,465, 283,465]
HANDHF = [374,465, 380,460, 386,454, 396,458, 408,455, 421,465, 421,480, 410,488, 398,481, 388,486, 378,485, 374,480]
# the hand atk1 has at its back besides, and what lies there with none
SPARE1 = [265,486, 276,478, 283,472, 292,469, 292,504, 276,503, 268,496]
SLEEVE1 = [291,477, 296,473, 303,474, 303,498, 291,504]
# atk2's head and the arm it casts with; atk3's near pauldron
HEAD2 = [250,330, 425,330, 425,424, 400,428, 390,458, 378,458, 373,452, 371,460, 366,466, 356,470, 343,470, 335,466, 328,461, 320,454, 312,451, 302,449, 292,446, 262,440]
CAST2 = [354,476, 361,477, 372,471, 373,466, 392,465, 398,455, 404,450, 426,450, 426,492, 380,496, 372,491, 354,491]
PAULDRON3 = [303,466, 312,462, 326,462, 335,467, 336,474, 327,481, 319,487, 308,486, 303,479]
# where a cut's parts meet and may leave a seam: under the hair, down the
# scarf and the shoulder; the skirt over a run's legs; the cape at the thigh
SEAMS = [
    [276,420, 330,420, 334,470, 276,470], [300,484, 336,484, 336,518, 300,518],
    [274,506, 290,506, 290,528, 274,528],
]
# ...and in these besides: under the shoulder and the skirt of a crouch, the
# chin over the arm, the cape at the ribs
CROUCHED = [[292,460, 312,460, 312,484, 292,484], [294,496, 324,496, 324,538, 294,538]]
MORE_SEAMS = {
    "dip2": CROUCHED, "coil2": CROUCHED,
    "swing2": [[332,470, 354,470, 354,480, 332,480]],
    "steady2": [[290,474, 304,474, 304,502, 290,502]],
}
# fmt: on


def bent(pic: Pic, u: np.ndarray, v: np.ndarray) -> Pic:
    """The picture whose px at (x, y) is `pic`'s at (u, v)[y, x], as rig.py's
    `sampled` but by cubics: he breathes the whole battle, a cut that much
    softer than the drawing it comes out of showed as his outline blinking."""
    pre = pic.copy()
    pre[..., :3] *= pre[..., 3:]
    out = cv2.remap(pre, u.astype(np.float32), v.astype(np.float32), cv2.INTER_CUBIC)
    out[..., :3] = np.clip(out[..., :3] / np.maximum(out[..., 3:], 1e-4), 0, 1)
    out[..., 3:] = np.clip(out[..., 3:], 0, 1)
    return out


def places() -> np.ndarray:
    y, x = np.mgrid[0:CANVAS, 0:CANVAS].astype(np.float64)
    return x + 1j * y


def turned(
    pic: Pic, deg: float, about: Point, by: Point = (0, 0), trail: tuple | None = None
) -> Pic:
    """`pic` turned `deg` about `about` and moved `by`. With `trail` (by,
    root, reach, stiff), what is `reach` px from `root` and further stays
    `by` behind, nothing within `stiff`: hair and cloth, a beat late."""
    at = complex(*about)
    v = places()
    if trail:
        (dx, dy), root, reach, stiff = trail
        # `root` as it is after the turn
        root = (complex(*root) - at) * np.exp(1j * np.radians(deg)) + at + complex(*by)
        share = np.clip((np.abs(v - root) - stiff) / (reach - stiff), 0, 1) ** 1.5
        v = v - complex(dx, dy) * share
    v = (v - at - complex(*by)) * np.exp(-1j * np.radians(deg)) + at
    return bent(pic, v.real, v.imag)


def pinned(pic: Pic, *pins: tuple[float, float, float, float]) -> Pic:
    """`pic` pulled by its pins, each (x, y, across, down): a px goes as those
    round it do, turning with them but keeping its size, so an outline stays
    as thick (Schaefer's rigid moving least squares, read backwards)."""
    p = np.array(pins, np.float64)
    source = p[:, 0] + 1j * p[:, 1]
    goal = source + p[:, 2] + 1j * p[:, 3]
    v = places()
    w = np.stack([1 / (np.abs(v - g) ** 2 + 1) for g in goal])
    total = w.sum(axis=0)
    middle = (w * goal[:, None, None]).sum(axis=0) / total
    came = (w * source[:, None, None]).sum(axis=0) / total
    turn = sum(
        w[i] * np.conj(goal[i] - middle) * (source[i] - came) for i in range(len(p))
    )
    turn /= np.maximum(np.abs(turn), 1e-9)
    at = (v - middle) * turn + came
    return bent(pic, at.real, at.imag)


# fmt: off
# atk0's joints, its feet first (they stay where they are)
FEET0 = [(261, 556), (291, 556), (347, 556), (382, 556)]
KNEES0 = [(283, 530), (358, 530)]
HIPS0 = [(300, 505), (345, 505)]
CHEST0 = [(300, 465), (325, 480), (355, 465)]
# fmt: on
# the crown's roots, that its spikes trail about; the neck
CROWN = (335, 425)
NECK0 = (325, 462)
SHOULDER0 = (294, 462)
SHOULDER1 = (314, 480)


def stance(
    pic: Pic, hips: Point, chest: Point, *more: tuple[float, float, float, float]
) -> Pic:
    """A trunk that stands as atk0's does, its hips and its chest moved by so
    much over its feet, the knees a third of the way with the hips."""
    pins = [(x, y, 0, 0) for x, y in FEET0]
    pins += [(x, y, hips[0] / 3, hips[1] / 3) for x, y in KNEES0]
    pins += [(x, y, *hips) for x, y in HIPS0]
    pins += [(x, y, *chest) for x, y in CHEST0]
    return pinned(pic, *pins, *more)


def head_of(pic: Pic, poly: Poly, deg: float, by: Point, lag: Point = (0, 0)) -> Pic:
    """A head turned about atk0's neck and moved, its spikes `lag` behind."""
    return turned(cut(pic, poly), deg, NECK0, by, (lag, CROWN, 85, 45))


def breath(own: dict[str, Pic], s: float) -> Pic:
    """atk0 breathing out, `s` of a head's 6 px down (1.3 at the end of it)."""
    rest = own["atk0"]
    trunk = without(rest, HEAD0, ARM0, CAPE0)
    far_fist = [(352, 487, -1 * s, 6 * s), (370, 492, 0, 6 * s)]
    soles = still((276, 560), (364, 560))
    trunk = stance(trunk, (0, 3 * s), (0, 4 * s), *far_fist, *soles)
    arm = turned(cut(rest, ARM0), -5 * s, SHOULDER0, (0, 4 * s))
    cape = turned(
        cut(rest, CAPE0),
        0,
        FEET,
        (0, 3 * s),
        ((-3 * s, -5 * s), (298, 485), 70, 15),
    )
    head = head_of(rest, HEAD0, 1.5 * s, (1 * s, 6 * s), (0, -2 * s))
    return over(cape, trunk, arm, head)


def halfway(
    own: dict[str, Pic],
    hips: Point,
    chest: Point,
    head: Pic,
    arm: float,
    cape: float,
) -> Pic:
    """Between the stance and what is on the other side of it: atk0's trunk,
    its shoulder and scarf as atk6 has them, the near arm hanging `arm`
    degrees back of atk1's."""
    trunk = without(own["atk0"], HEAD0, ARM0, CAPE0)
    trunk = stance(trunk, hips, chest)
    at = (-15 + chest[0], -11 + chest[1])
    hung = turned(cut(own["atk1"], HUNG1), arm, SHOULDER1, at)
    shoulder = turned(cut(own["atk1"], SHOULDER_1), arm / 4, SHOULDER1, at)
    lobe = turned(cut(own["atk0"], LOBE0), 0, FEET, chest)
    behind = turned(cut(own["atk6"], CAPE6), cape, (290, 460), chest)
    scarf = turned(cut(own["atk6"], SCARF6), 0, FEET, chest)
    return over(lobe, behind, trunk, hung, shoulder, scarf, head)


def carried(points: list[Point], deg: float, about: Point, by: Point) -> list:
    """The pins of a trunk that keep its collar on a head turned and moved so."""
    v = np.array([complex(*p) for p in points])
    at = complex(*about)
    to = (v - at) * np.exp(1j * np.radians(deg)) + at + complex(*by)
    return [(p.real, p.imag, d.real, d.imag) for p, d in zip(v, to - v, strict=True)]


def still(*points: Point) -> list:
    return [(x, y, 0, 0) for x, y in points]


def collared(pic: Pic, poly: Poly, *turn: tuple) -> Pic:
    """The 9 px of `pic` round the outline of the head `poly`, turned with the
    head: what a head going off its collar would bare. (3 px of its own too,
    or a line of what is behind shows between the two.)"""
    head = area(poly).astype(np.uint8)
    disc = cv2.getStructuringElement
    near = cv2.dilate(head, disc(cv2.MORPH_ELLIPSE, (19, 19)))
    own = cv2.erode(head, disc(cv2.MORPH_ELLIPSE, (7, 7)))
    out = pic.copy()
    out[..., 3] *= near & (1 - own)
    return turned(out, *turn)


def crouched(
    own: dict[str, Pic],
    nod: tuple[float, Point, Point],
    hips: float,
    behind: Pic,
    arm: Pic,
    skirt: bool = True,
) -> Pic:
    """atk1 with its head turned and moved by `nod`, its shoulders after it and
    its hips `hips` lower; its hanging arm as `arm`, what that hid of the
    trunk off atk0 (the `skirt` too, or its own), and `behind` for its cape."""
    low, rest = own["atk1"], own["atk0"]
    down = [
        *still((271, 556), (303, 556), (352, 556), (388, 556)),
        *((290, 535, 0, min(hips, 0) / 2), (368, 530, 0, min(hips, 0) / 2)),
        *((300, 512, 0, hips), (355, 512, 0, hips)),
        *carried([(303, 455), (330, 478), (352, 492)], *nod),
    ]
    under = turned(cut(rest, LINING0, CHEST0_BACK, TAIL0), 0, FEET, (13, 11 + hips))
    belt = turned(cut(rest, BELT0, PANEL0), 0, FEET, (13, 10 + hips))
    trunk = over(under, without(low, HEAD1, HUNG1, CAPE1, PANEL1), belt)
    if not skirt:
        trunk = over(trunk, without(cut(low, PANEL1), HUNG1))
    return over(
        turned(cut(rest, LOBE0), 0, FEET, (13, 10 + hips)),
        behind,
        pinned(trunk, *down),
        collared(low, HEAD1, *nod),
        arm,
        pinned(cut(low, SHOULDER_1), *down),
        turned(cut(low, HEAD1), *nod, ((-3, -4), (385, 420), 85, 45)),
    )


def coil(own: dict[str, Pic]) -> Pic:
    """atk1 wound up: its hanging fist drawn back to the hip, as atk0 holds it."""
    tail = [(240, 480, -6, 7), (248, 528, -9, 1), (275, 460, -2, 4)]
    tail += [(300, 466, 1, 3), (290, 505, 0, 1)]
    cape = pinned(cut(own["atk1"], CAPE1, CAPE1_UNDER), *tail)
    fist = turned(cut(own["atk0"], FIST0), -8, SHOULDER0, (18, 18))
    return crouched(own, (4, (345, 485), (3, 5)), 1, cape, fist)


def hung(own: dict[str, Pic], deg: float, by: Point, tail: Point) -> tuple[Pic, Pic]:
    """atk1's cape, less the hand at its back, its tail moved `tail`, and its
    hanging arm swung `deg` back."""
    low = own["atk1"]
    cape = stamped(cut(low, CAPE1, CAPE1_UNDER), SPARE1, (2, 2), own["atk2"])
    cape = stamped(cape, SLEEVE1, (-6, 2), own["atk2"])
    x, y = tail
    cape = pinned(
        cape,
        *((240, 480, x, y), (248, 528, 1.4 * x, y), (275, 460, *by)),
        *((300, 466, *by), (290, 505, 0, by[1] / 3)),
    )
    return cape, turned(cut(low, HUNG1), deg, SHOULDER1, by)


def dip2(own: dict[str, Pic]) -> Pic:
    """Nearly down in atk1, the arm still coming forward."""
    nod = (-1, (345, 485), (-2, -5))
    return crouched(own, nod, -3, *hung(own, 17, (-2, -5), (3, -4)), skirt=False)


def coil2(own: dict[str, Pic]) -> Pic:
    """atk1's arm on its way back to the hip, the head going down over it."""
    return crouched(own, (2, (345, 485), (1, 2)), 0, *hung(own, 62, (1, 2), (-3, 4)))


def swing(own: dict[str, Pic]) -> Pic:
    """Off a run's legs into the blow: atk4's trunk, its fist cocked, leaning in."""
    hit = own["atk4"]
    lean = (6, (340, 480), (-14, 30))
    legs = without(cut(own["run2"], LEGS_R2), FIST_R2)
    legs = outlined(legs, SIDE_R2, width=2)
    # the skirt the run's fist lay on
    legs = stamped(legs, [298, 500, 315, 500, 315, 515, 300, 514], (5, 4))
    legs = stamped(legs, [313, 503, 329, 503, 324, 511, 313, 512], (-3, 6))
    legs = stamped(legs, [318, 494, 331, 494, 329, 504, 318, 504], (-2, 8))
    # (up under the rest, or a line of what is behind shows at the cut)
    cloth = outlined(cut(hit, LINING4_SHORT, LINING4_UP), HEM4_CUT, width=3)
    cloth = turned(cloth, *lean)
    top = without(hit, KICK4, STAND4, LINING4, HEM4)
    top = turned(outlined(top, SLEEVE4, width=2), *lean)
    return over(cloth, legs, top)


def swing2(own: dict[str, Pic]) -> Pic:
    """The fists nearly there, off the hip; the lead foot coming down on its heel."""
    hit = own["atk3"]
    nod = (3, (345, 465), (3, 5))
    trunk = pinned(
        without(hit, HEAD3, ARM3, CAPE3),
        *((252, 556, -2, -6), (281, 556, 1, -1), (268, 535, 1, -1)),
        *((352, 556, 0, -2), (389, 556, -1, -8), (365, 530, 1, 0)),
        *((300, 510, 1, 2), (345, 510, 1, 2)),
        *((318, 475, 1, 3), (330, 495, 1, 3)),
        *carried([(300, 453), (330, 464), (350, 472)], *nod),
    )
    cape = pinned(
        cut(hit, CAPE3, CAPE3_UNDER),
        *((298, 460, 2, 4), (300, 495, 1, 3), (285, 510, 0, 1)),
        *((250, 480, -4, -3), (245, 500, -6, -7), (252, 530, -9, -11)),
    )
    arm = turned(without(cut(hit, ARM3), HEAD3), 6, (322, 478), (-15, 1))
    collar = collared(without(hit, ARM3), HEAD3, *nod)
    pauldron = turned(cut(hit, PAULDRON3), 4, (318, 474), (1, 3))
    head = turned(cut(hit, HEAD3), *nod, ((-5, -3), (355, 425), 85, 45))
    return over(cape, trunk, arm, pauldron, collar, head)


def follow(own: dict[str, Pic]) -> Pic:
    """atk3 gone through: the shoulder behind the fist, the fist on down."""
    hit = own["atk3"]
    nod = (6, (345, 465), (9, 8))
    trunk = pinned(
        without(hit, HEAD3, FISTS3, CAPE3),
        *still((252, 556), (281, 556), (352, 556), (389, 556), (268, 535)),
        *((300, 510, 3, 2), (345, 510, 4, 2), (365, 530, 3, 1)),
        *((318, 475, 7, 4), (330, 495, 6, 4)),
        *carried([(300, 453), (330, 464), (350, 472)], *nod),
    )
    cape = pinned(
        cut(hit, CAPE3, CAPE3_UNDER),
        *((298, 460, 8, 3), (300, 495, 5, 3), (285, 510, 3, 2)),
        *((250, 480, -1, -6), (245, 500, -3, -10), (252, 530, -7, -14)),
    )
    arm = turned(cut(hit, ARM3), 11, (322, 478), (8, 4))
    collar = collared(without(hit, FISTS3), HEAD3, *nod)
    head = turned(cut(hit, HEAD3), *nod, ((-5, -3), (355, 425), 85, 45))
    return over(cape, trunk, collar, arm, head)


def follow2(own: dict[str, Pic]) -> Pic:
    """atk4 gone through: the leg on its way down, the trunk after it."""
    hit = own["atk4"]
    nod = (5, (345, 445), (7, 7))
    trunk = over(without(hit, KICK4, HEAD4), cut(hit, THIGH4))
    trunk = pinned(
        trunk,
        *still((312, 540), (325, 552)),
        *((330, 510, 1, 1), (325, 475, 3, 4), (345, 470, 3, 4)),
        *((318, 440, 5, 6), (350, 455, 5, 5), (395, 462, 0, 9)),
        *carried([(322, 426), (345, 441), (365, 447)], *nod),
        *((245, 460, 1, -5), (244, 500, -3, -10), (285, 520, -3, 0)),
    )
    leg = turned(cut(hit, KICK4), 38, (350, 472), (2, 4))
    head = turned(cut(hit, HEAD4), *nod, ((-4, -4), (380, 385), 85, 45))
    return over(trunk, leg, collared(hit, HEAD4, *nod), head)


def casting(
    own: dict[str, Pic],
    nod: tuple[float, Point, Point],
    hips: Point,
    fist: Point,
    tail: Point,
    hand: tuple[float, Point],
    lag: Point,
) -> Pic:
    """atk2 with its head turned and moved by `nod`, its shoulders after it;
    its near fist, its cape's tail and its casting hand moved by so much."""
    hit = own["atk2"]
    trunk = pinned(
        without(hit, HEAD2, CAST2),
        *still((268, 556), (302, 556), (352, 556), (390, 556)),
        *((285, 532, hips[0] / 3, hips[1] / 3), (370, 530, hips[0] / 3, hips[1] / 3)),
        *((305, 508, *hips), (358, 508, *hips), (340, 503, *fist)),
        *carried([(306, 452), (330, 465), (350, 472), (312, 474)], *nod),
        *((240, 495, *tail), (247, 530, 1.4 * tail[0], tail[1])),
    )
    arm = turned(cut(hit, CAST2), hand[0], (358, 482), hand[1])
    head = turned(cut(hit, HEAD2), *nod, (lag, (355, 415), 85, 45))
    return over(arm, trunk, collared(without(hit, CAST2), HEAD2, *nod), head)


def reach(own: dict[str, Pic]) -> Pic:
    """Up out of atk1, the hand half out."""
    nod = (3, (345, 470), (4, 8))
    return casting(own, nod, (1, 4), (0, 12), (-2, 5), (14, (-11, 9)), (2, 4))


def recoil(own: dict[str, Pic]) -> Pic:
    """The spell gone: the hand thrown up and back, the shoulders with it."""
    nod = (-3, (345, 470), (-5, 1))
    return casting(own, nod, (-2, 1), (-5, 1), (3, -5), (-15, (-9, 0)), (4, -2))


def flung(own: dict[str, Pic]) -> Pic:
    """hurt0 thrown further: the head back, the arms and a foot left behind."""
    hit = own["hurt0"]
    nod = (-9, (335, 450), (-10, 2))
    trunk = pinned(
        without(hit, HEADH, HANDHN, HANDHF),
        *still((277, 560), (310, 560), (300, 535)),
        *((362, 556, 0, -2), (400, 556, -2, -9), (380, 530, -1, -4)),
        *((320, 490, -4, 0), (365, 490, -4, 0)),
        *((300, 455, -8, 2), (372, 455, -8, 0), (340, 470, -7, 1)),
        *carried([(300, 446), (335, 453), (365, 446)], *nod),
        *((245, 540, 7, -3), (280, 505, 1, 0)),
    )
    near = turned(cut(hit, ARMHN), 22, (308, 465), (-8, 2))
    far = turned(cut(hit, ARMHF), -24, (370, 468), (-8, 0))
    head = turned(cut(hit, HEADH), *nod, ((5, -3), (340, 390), 85, 45))
    return over(near, trunk, far, collared(hit, HEADH, *nod), head)


def steady(own: dict[str, Pic]) -> Pic:
    """Nearly up from hurt0: its arms still out, coming down, the eyes on the foe."""
    hit = own["hurt0"]
    trunk = pinned(
        without(hit, HEADH, HANDHN, HANDHF),
        *((277, 560, -6, -3), (310, 560, -6, -3), (362, 556, -5, 0), (400, 556, -5, 0)),
        *((300, 535, -7, 0), (380, 530, -4, 3)),
        *((320, 490, -10, 9), (365, 490, -10, 9)),
        *((300, 455, -13, 11), (372, 455, -12, 11), (340, 470, -12, 11)),
        *((245, 540, 2, -14), (280, 505, -5, 0)),
    )
    near = turned(cut(hit, ARMHN, UNDERHN), 2, (308, 465), (-12, 11))
    far = turned(cut(hit, ARMHF), 32, (370, 462), (-12, 11))
    head = head_of(own["atk0"], HEAD0, -5, (-3, 1), (3, 3))
    return over(near, trunk, far, head)


def steady2(own: dict[str, Pic]) -> Pic:
    """All but back in the stance, the fists last to come up."""
    rest = own["atk0"]
    bare = without(rest, ARM0, CAPE0, NIB0)
    trunk = without(bare, HEAD0)
    far_fist = [(352, 487, 3, 7), (370, 492, 5, 9)]
    trunk = stance(trunk, (-1, 2), (-2, 3), *far_fist)
    arm = turned(cut(rest, ARM0), -15, SHOULDER0, (-2, 3))
    cape = turned(
        cut(rest, CAPE0), -9, (298, 485), (-2, 2), ((-3, 3), (298, 485), 70, 15)
    )
    nod = (-2, NECK0, (-2, 2))
    collar = collared(bare, HEAD0, *nod)
    head = head_of(rest, HEAD0, nod[0], nod[2], (3, 2))
    return over(cape, trunk, arm, collar, head)


def sealed(pic: Pic, *polys: Poly, gap: int = 5) -> Pic:
    """`pic` with the seams its parts left in `polys` shut: what is up to 2 `gap`
    px wide between solid px, in the colours round it."""
    solid = (pic[..., 3] > 0.98).astype(np.uint8)
    disc = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * gap + 1,) * 2)
    shut = cv2.morphologyEx(solid, cv2.MORPH_CLOSE, disc)
    seam = area(*polys) & (shut > 0) & (solid == 0)
    size = (4 * gap + 1,) * 2
    seen = cv2.GaussianBlur(pic[..., :3] * solid[..., None], size, gap / 2)
    much = cv2.GaussianBlur(solid.astype(np.float32), size, gap / 2)[..., None]
    fill = seen / np.maximum(much, 1e-4)
    out = pic.copy()
    out[..., :3] = np.where(
        seam[..., None],
        pic[..., :3] * pic[..., 3:] + fill * (1 - pic[..., 3:]),
        out[..., :3],
    )
    out[seam, 3] = 1
    return out


def cuts(poses: dict[str, Pic]) -> dict[str, Pic]:
    made = {
        "breath01": breath(poses, 0.3),
        "breath": breath(poses, 0.65),
        "breath12": breath(poses, 1),
        "breath2": breath(poses, 1.3),
        "dip": halfway(
            poses,
            (4, 7),
            (10, 10),
            head_of(poses["atk0"], HEAD0, 2, (10, 11), (-3, -4)),
            38,
            10,
        ),
        "dip2": dip2(poses),
        "coil2": coil2(poses),
        "coil": coil(poses),
        "swing": swing(poses),
        "swing2": swing2(poses),
        "follow": follow(poses),
        "follow2": follow2(poses),
        "settle": halfway(
            poses,
            (0, 3),
            (-1, 4),
            head_of(poses["atk0"], HEAD0, -1, (-1, 4), (3, -2)),
            60,
            -12,
        ),
        "reach": reach(poses),
        "recoil": recoil(poses),
        "flung": flung(poses),
        "steady": steady(poses),
        "steady2": steady2(poses),
    }
    return {
        name: tidied(sealed(pic, *SEAMS, *MORE_SEAMS.get(name, [])))
        for name, pic in made.items()
    }
