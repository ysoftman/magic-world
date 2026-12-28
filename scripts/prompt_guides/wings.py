"""The guides of the foes on wings: the bat, the wasp and the frost moth.

One beat of the wings in six pictures, the body hanging still. The words for the
same poses are docs/sprite-prompts/cards/gaits/wings.js: change them together.

The wings are told by their angle on the picture and not in the round: seen from
the side a wing held straight out would point at the viewer, a stub. There they
are swept back instead, the near one over the flank, the far one over the back
or under the belly, where the card asks for a whole one. The received bat's
attack has its far wing cut off beside the face.

A wing is 0.6 (the bat) to 0.85 of the design's: level it is the widest picture,
and at the design's length it would leave the bat 75 px tall in its column.
"""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass

import numpy as np

from .base import (
    BODY,
    EAR,
    HAIR,
    HEAD,
    HORN,
    LIMB,
    OUTWARD,
    TILT,
    WHITE,
    WOOD,
    Colour,
    Dummy,
    Figure,
    Joint,
    Moment,
    Point,
    dim,
    foe_guide,
    leant,
)

# How near the viewer the wings are: behind the body from the front, over it
# from behind and the near one from the side
NEAR, FAR = 60.0, -60.0
# "breath": the body lower by about 2 art px
SUNK = 5.0
# a collar of fur, lighter than the head
FUR: Colour = (240, 238, 238)
LOOKS = {"blink": "shut", "notice": "wide", "alert": "wide"}


def key(m: Moment) -> str:
    """The moment's name, a column of the cycle's by its beat."""
    return str(m.beat) if m.beat else m.name


def way_of(view: str, own: str) -> int:
    """To which side of the picture that side's wing goes."""
    return 1 if view == "side" else OUTWARD[own] * (1 if view == "front" else -1)


def is_far(view: str, own: str) -> bool:
    return view == "side" and own == "R"


def layer(view: str, own: str) -> float:
    if view == "side":
        return NEAR if own == "L" else FAR
    return NEAR if view == "back" else FAR


def on_picture(f: Figure, root: Joint, own: str) -> Point:
    """Where a wing's root is, the far one's farther up and to the LEFT."""
    x, y = f.flat(root)
    return (x - 7, y - 5) if is_far(f.view, own) else (x, y)


def polar(at: Point, way: int, angle: float, long: float) -> Point:
    """`long` px from there, `angle` degrees up from straight out."""
    a = np.radians(angle)
    return at[0] + way * long * float(np.cos(a)), at[1] - long * float(np.sin(a))


# ---- a skin wing: an arm to the joint, a hand of three fingers from there


@dataclass(frozen=True)
class Skin:
    """`arm` and `hand`: their angles up from straight out (from the side:
    straight back). `long`: the hand's length, shorter as it folds."""

    arm: float
    hand: float
    long: float = 1
    # hanging down, seen from the side: its front edge is on the LEFT and the
    # fingers fan to the RIGHT, by so many degrees
    hung: bool = False
    fan: float = 115
    # the arm's length, shorter as it folds against the body
    reach: float = 1


ARM, HAND = 42.0, 46.0
# a finger's place from the hand's line to the line to the body, and its length:
# all long, so the skin hangs from over the shoulder to the feet
OPEN = [(0.0, 1.0), (0.32, 1.16), (0.64, 1.36)]
# the same four closed on each other, a bundle of pleats
SHUT = [(0.0, 1.0), (0.36, 0.95), (0.7, 0.88), (1.0, 0.78)]
BAT_AHEAD = {
    "stand": Skin(46, -46),
    "1": Skin(72, 62),
    "2": Skin(42, -18),
    "3": Skin(-26, -80),
    "4": Skin(18, -98, 0.9),
    "5": Skin(56, -98, 0.8),
    "6": Skin(66, 6, 0.94),
    "breath": Skin(37, -55),
}
BAT_ASIDE = {
    "stand": Skin(52, -40),
    "1": Skin(97, 70),
    "2": Skin(30, -4),
    "3": Skin(-78, -96, hung=True),
    "4": Skin(58, -66, 0.9),
    "5": Skin(86, -14, 0.82),
    "6": Skin(86, 32, 0.94),
    "breath": Skin(42, -50),
    "notice": Skin(56, -8, 0.92),
    "alert": Skin(80, 48),
    "alert2": Skin(40, 2, 0.95),
}
BAT_ASIDE["blink"] = BAT_ASIDE["stand"]


def skin_wing(f: Figure, own: str, root: Joint, heel: Joint, pose: Skin) -> None:
    far = is_far(f.view, own)
    # the far one shows over the back, or in front of the near one as they hang
    turn = (-24 if pose.hung else 14) if far else 0
    at, end = on_picture(f, root, own), f.flat(heel)
    skin(f, own, at, end, way_of(f.view, own), turn, pose)


def skin(
    f: Figure, own: str, at: Point, end: Point, way: int, turn: float, pose: Skin
) -> None:
    """The wing itself: `at` its root and `end` its heel on the picture, `way`
    the side it goes to, `turn` added to the angles."""
    far = is_far(f.view, own)
    wrist = polar(at, way, pose.arm + turn, ARM * pose.reach)
    # the fingers fan out from the hand's line to the line to the body
    down = np.degrees(np.arctan2(wrist[1] - end[1], way * (end[0] - wrist[0])))
    first = pose.hand + turn
    span = (first - down + 180) % 360 - 180
    shut = not pose.hung and span < 25
    if pose.hung:
        span = -pose.fan
    elif shut:
        # folded past that line
        span = -34
    tips = [
        polar(wrist, way, first - by * span, HAND * pose.long * of)
        for by, of in (SHUT if shut else OPEN)
    ]
    # `wing` wants joints: any that fall on these px
    y = layer(f.view, own)

    def joint(p: Point) -> Joint:
        side = {"front": (y, p[0]), "back": (-y, -p[0]), "side": (-p[0], y)}
        ahead, left = side[f.view]
        return ahead, left, TILT * y - p[1]

    colour = LIMB[own][int(far)]
    line = joint(at), joint(wrist)
    if shut:
        # the folds behind show past its edge: the skin is thick there
        under = [joint((x - way * 5, y + 5)) for x, y in tips]
        f.wing(*line, under, joint(end), dim(colour, 0.72), -1)
    f.wing(*line, [joint(t) for t in tips], joint(end), colour)


# ---- a stiff wing: one blade, turned edge on to be narrow

# along it from the root, across it (up when it is held out level)
Outline = list[Point]
LEAF: Outline = [
    (0, 0.05),
    (0.3, 0.3),
    (0.62, 0.5),
    (0.88, 0.4),
    (1, 0.1),
    (0.9, -0.24),
    (0.6, -0.46),
    (0.25, -0.26),
    (0, -0.05),
]
FORE: Outline = [
    (0, 0.06),
    (0.35, 0.12),
    (0.72, 0.2),
    (0.96, 0.18),
    (1, 0.0),
    (0.94, -0.24),
    (0.92, -0.5),
    (0.74, -0.64),
    (0.4, -0.48),
    (0.08, -0.14),
]
HIND: Outline = [
    (0, 0.08),
    (0.35, 0.4),
    (0.72, 0.56),
    (0.96, 0.38),
    (0.9, 0.12),
    (1, -0.12),
    (0.74, -0.32),
    (0.35, -0.26),
    (0, -0.08),
]


@dataclass(frozen=True)
class Blade:
    long: float
    broad: float
    outline: Outline
    # an eyespot, by its place along the wing and across it
    spot: Point | None = None
    # bands of colour across it, and light dots along its edge
    banded: bool = False
    # where its veins end across it
    veins: tuple[float, float, float] = (0.24, 0.0, -0.24)
    # how far out to its edge the dots are
    dots: float = 0.84


@dataclass(frozen=True)
class Stiff:
    """The large wing's angle up from straight out (from the side: straight
    back) and the small one's, how broad they show and how long."""

    large: float
    small: float
    broad: float = 1
    long: float = 1
    # as Skin's: the front edge on the LEFT, the small wing behind the large
    hung: bool = False
    # its outer half turned up by so many degrees
    crook: float = 0


def across(outline: Outline, u: float) -> Point:
    """The lowest and the highest of a wing's outline at `u` along it."""
    at: list[float] = []
    for (a, v), (b, w) in zip(outline, outline[1:] + outline[:1], strict=True):
        if min(a, b) <= u <= max(a, b) and a != b:
            at.append(v + (w - v) * (u - a) / (b - a))
    return min(at), max(at)


def blade(
    f: Figure,
    own: str,
    root: Joint,
    b: Blade,
    pose: Stiff,
    small: bool,
    lap: int = -1,
) -> None:
    # as in `skin_wing`
    turn = (-26 if pose.hung else 17) if is_far(f.view, own) else 0
    at = on_picture(f, root, own)
    stiff(f, own, at, way_of(f.view, own), turn, b, pose, small, lap)


def stiff(
    f: Figure,
    own: str,
    at: Point,
    way: int,
    turn: float,
    b: Blade,
    pose: Stiff,
    small: bool,
    lap: int = -1,
) -> None:
    """The wing itself, as `skin`. `lap`: whether the small wing is behind the
    large (-1) or before it (1)."""
    far = is_far(f.view, own)
    angle = (pose.small if small else pose.large) + turn
    edge = -1 if pose.hung else 1
    colour = LIMB[own][int(far)]
    colour = dim(colour, 0.88) if small else colour
    long, broad = b.long * pose.long, b.broad * pose.broad

    def on(u: float, v: float) -> Point:
        if pose.crook and u > 0.5:
            bow = angle + pose.crook
            x, y = polar(polar(at, way, angle, 0.5 * long), way, bow, (u - 0.5) * long)
            return polar((x, y), way, bow + 90, edge * v * broad)
        x, y = polar(at, way, angle, u * long)
        return polar((x, y), way, angle + 90, edge * v * broad)

    def draw(d: Dummy) -> None:
        d.blob([on(u, v) for u, v in b.outline], colour)
        for v in b.veins:
            vein = [on(0.06, 0), on(0.45, 0.7 * v), on(0.84, v)]
            d.stroke(vein, 1.6, dim(colour, 0.66))
        if pose.broad < 0.6:
            # turned edge on: the thick front edge is what shows of it
            rim = [on(u, v - 0.06) for u, v in b.outline[:4]]
            d.stroke(rim, 4, dim(colour, 0.62))
        if b.banded:
            for u, wide, by in ((0.36, 5, 0.8), (0.6, 5, 0.66), (0.8, 6, 0.5)):
                low, high = across(b.outline, u)
                ring = [
                    on(
                        u + 0.07 * (1 - t * t),
                        (low + high) / 2 + t * (high - low) / 2.5,
                    )
                    for t in (-1, -0.5, 0, 0.5, 1)
                ]
                d.stroke(ring, wide, dim(colour, by))
            for u in (0.5, 0.7, 0.86):
                x, y = on(u, b.dots * across(b.outline, u)[0])
                d.oval((x, y), 2.4, 2.4, FUR, 0)
        if b.spot:
            r = 0.15 * b.broad
            for by, ink in ((1.0, dim(colour, 0.5)), (0.45, colour)):
                # a turned wing's spot is as narrow as the wing
                ring = [
                    (b.spot[0] + by * r * np.cos(t) / long, by * 0.15 * np.sin(t))
                    for t in np.arange(16) * np.pi / 8
                ]
                d.shape([on(u, b.spot[1] + v) for u, v in ring], ink, 0)

    f.paint(layer(f.view, own) + (lap if small else 0), draw)


# ---- the bodies

Place = Callable[[Joint], Joint]


def placed(m: Moment, about: Joint, bow: float, drop: float = 0) -> Place:
    """The body of a moment: sunk as it breathes out, bowed about its middle;
    `drop`: how much nearer the line than its joints say."""
    low = drop + (SUNK if m.name == "breath" else 0)

    def place(p: Joint) -> Joint:
        x, y, z = leant(p, about, bow)
        return x, y, z - low

    return place


def bands(
    f: Figure,
    line: list[Joint],
    widths: list[float],
    at: list[float],
    wide: float,
    colour: Colour,
    over: float,
) -> None:
    """Rings round a tapered body, each a bow across it at `at` of its length."""
    points = np.array([f.flat(p) for p in line])
    n = np.arange(len(line)) / (len(line) - 1)

    def draw(d: Dummy) -> None:
        for t in at:
            x, y = (float(np.interp(t, n, points[:, i])) for i in (0, 1))
            half = float(np.interp(t, n, widths)) / 2 - wide / 3
            i = min(int(t * (len(line) - 1)), len(line) - 2)
            along = points[i + 1] - points[i]
            u, v = along / np.hypot(*along)
            bow = 0.3 * half
            across = [(-1, 0.0), (-0.5, 0.8), (0, 1.0), (0.5, 0.8), (1, 0.0)]
            ring = [
                (x + v * half * a + u * bow * b, y - u * half * a + v * bow * b)
                for a, b in across
            ]
            d.stroke(ring, wide, colour)

    f.paint(over, draw)


def bat(view: str, m: Moment) -> Figure:
    f = Figure(view)
    f.air = True
    aside = view == "side"
    bow = {"alert": -24.0, "alert2": 20.0}.get(m.name, 0) if aside else 0
    middle = (-6.0, 0.0, 80.0)
    on = placed(m, middle, bow)
    poses = BAT_ASIDE if aside else BAT_AHEAD
    pose = poses[key(m)]

    nod = {"notice": (6.0, 5.0), "alert": (-2.0, 3.0), "alert2": (5.0, -5.0)}
    ahead, up = nod.get(m.name, (0.0, 0.0)) if aside else (0.0, 0.0)
    head = on(((18.0 if aside else 6.0) + ahead, 0.0, 95.0 + up))
    f.trunk([(on((-14 if aside else 0, 0, 76)), (26, 20, 21))])
    f.trunk([(head, (25, 26, 24))], HEAD, 12)

    for own in "LR":
        out, far = OUTWARD[own], is_far(view, own)
        root = on((-10.0, out * 16.0, 89.0))
        heel = on((-26.0 if aside else -8.0, out * 14.0, 58.0 if aside else 53.0))
        skin_wing(f, own, root, heel, pose)

        # an ear: a point, its hollow toward the front; the far one ahead of the
        # near one and narrower, its foot still inside the head
        x, y, z = head
        ahead_by, broad = (15.0, 0.7) if far else (0.0, 1.0)
        base = (x - 2 + ahead_by, y + out * 13.0, z + (9 if far else 12))
        tip = (x - 9 + ahead_by, y + out * 23.0, z + 47)
        sides = [
            (base[0] + broad * a, base[1] + out * b, base[2] + c)
            for a, b, c in EAR_FOOT
        ]
        shown = [sides[0], tip, sides[1]]
        over = 0 if view != "side" else (16 if own == "L" else 4)
        f.shape(shown, dim(EAR, 0.86) if far else EAR, over - out * 16 * aside)
        if view != "back" and not far:
            inner = [
                tuple(
                    0.62 * a + 0.38 * b for a, b in zip(p, mid_of(shown), strict=True)
                )
                for p in shown
            ]
            f.shape(
                [(p[0], p[1], p[2]) for p in inner],
                dim(EAR, 0.7),
                over + 2 - out * 16 * aside,
                0,
            )

        # the feet tucked under it, three claws each
        hip = on((-18.0 if aside else -4.0, out * 9.0, 61.0))
        foot = on((-24.0 if aside else -2.0, out * 11.0, 50.0))
        shift = -13.0 if aside and own == "L" else 0.0
        hip, foot = (hip[0] + shift, *hip[1:]), (foot[0] + shift, *foot[1:])
        colour = dim(HAIR) if far else HAIR
        f.taper([hip, foot], [11, 9], colour, 18 if view == "back" else -12)
        for n in (-1, 0, 1):
            claw = (foot[0] - 3 + (4 * n if aside else 0), foot[1], foot[2] - 6)
            claw = (claw[0], claw[1] + (0 if aside else 4 * n), claw[2])
            f.taper([foot, claw], [5, 3], colour, 18 if view == "back" else -11)

    f.face(head, 25, LOOKS.get(m.name, "open"), 0.42, 0.5, 0.02)
    if view != "back":
        snout = (head[0] + 23, 0.0, head[2] - 6) if aside else (head[0] + 26, 0.0, 91.0)
        snout = snout if aside else (snout[0], 0.0, head[2] - 4)
        f.ball(snout, (6, 5, 4), HEAD, 60)
        for y in (-7.0, 7.0) if view == "front" else (0.0,):
            fang = (head[0] + (15 if aside else 24), y, head[2] - 15)
            f.plate(fang, [(-3, 0), (3, 0), (0, 8)], WHITE, 60, 1.6)
    return f


EAR_FOOT = [(13.0, -12.0, 2.0), (-13.0, 12.0, -8.0)]


def mid_of(points: list[Joint]) -> Joint:
    x, y, z = np.mean(np.array(points), axis=0)
    return float(x), float(y), float(z)


@dataclass(frozen=True)
class Stinger:
    """What a wasp has of its own: its wings, the abdomen's widths from the
    chest down, the chest's half sizes, the head's, and how far its feelers
    reach."""

    wings: tuple[Blade, Blade]
    widths: list[float]
    chest: Joint
    head: float
    feeler: float


WASP = Stinger(
    (Blade(80, 40, LEAF), Blade(60, 31, LEAF)),
    [26.0, 48.0, 50.0, 24.0],
    (20.0, 21.0, 18.0),
    25.0,
    1.0,
)
# slimmer in the chest and the abdomen, its wings longer and narrower
SILVER = Stinger(
    (Blade(80, 35, LEAF), Blade(60, 26, LEAF)),
    [20.0, 40.0, 44.0, 22.0],
    (17.0, 18.0, 17.0),
    23.0,
    1.12,
)
WASP_AHEAD = {
    "stand": Stiff(-14, -50),
    "1": Stiff(64, 20),
    "2": Stiff(6, -32),
    # no lower: the legs, which hang over the wings from the front, hid the small
    # pair at -80 and -62
    "3": Stiff(-48, -66),
    "4": Stiff(-30, -50, 0.42, 0.88),
    "5": Stiff(4, -28, 0.42, 0.74),
    "6": Stiff(36, -2, 0.74, 0.92),
    "breath": Stiff(-24, -60),
}
WASP_ASIDE = {
    "stand": Stiff(-10, -48),
    "1": Stiff(86, 42),
    "2": Stiff(16, -22),
    "3": Stiff(-88, -48, hung=True),
    "4": Stiff(-38, -64, 0.42, 0.85),
    "5": Stiff(24, -8, 0.42, 0.78),
    "6": Stiff(54, 14, 0.74, 0.92),
    "breath": Stiff(-20, -58),
    "notice": Stiff(18, -16, 0.72, 0.94),
    "alert": Stiff(74, 30),
    "alert2": Stiff(28, 0, 0.5, 0.94),
}
WASP_ASIDE["blink"] = WASP_ASIDE["stand"]


def wasp(view: str, m: Moment, k: Stinger = WASP) -> Figure:
    f = Figure(view)
    f.air = True
    aside = view == "side"
    bow = {"alert": -20.0, "alert2": 16.0}.get(m.name, 0) if aside else 0
    middle = (0.0, 0.0, 112.0)
    # its wings at the top of the beat are near the canvas's edge
    on = placed(m, middle, bow, 11)
    pose = (WASP_ASIDE if aside else WASP_AHEAD)[key(m)]

    # hung upright seen along it, slanting from the side: the head high, the
    # stinger low
    if aside:
        tail = [(-14, 100), (-28, 91), (-42, 79), (-52, 63)]
        sting = (-68.0, 0.0, 32.0)
    else:
        tail = [(0, 100), (-1, 88), (-2, 70), (-2, 50)]
        sting = (-2.0, 0.0, 14.0)
    widths = k.widths
    line = [on((float(x), 0.0, float(z))) for x, z in tail]
    f.taper([line[-1], on(sting)], [17, 1], HORN, -30)
    f.taper(line, widths, BODY, -28 if view != "back" else 6, smooth=True)
    over = -27 if view != "back" else 9
    bands(f, line, widths, [0.36, 0.58, 0.8], 7, dim(BODY, 0.66), over)
    f.trunk([(on((0, 0, 113)), k.chest)], dim(HEAD, 0.92), 8 if aside else 5)

    nod = {"notice": (5.0, 5.0), "alert": (-3.0, 3.0), "alert2": (4.0, -6.0)}
    ahead, up = nod.get(m.name, (0.0, 0.0)) if aside else (0.0, 0.0)
    if aside:
        head = on((33.0 + ahead, 0.0, 131.0 + up))
    else:
        head = on((14.0, 0.0, 136.0))
    r = (k.head, k.head + 2, k.head) if view != "back" else (k.head, k.head, 19.0)
    f.ball(head, r, HEAD, 12 if view != "back" else 2)
    f.face(head, k.head, LOOKS.get(m.name, "open"), 0.5, 0.35, 0.05, 1.35)

    for own in "LR":
        out, far = OUTWARD[own], is_far(view, own)
        root = on((-6.0, out * 13.0, 122.0))
        for b, small in zip(reversed(k.wings), (True, False), strict=True):
            # the small pair is on the belly's side of the large
            blade(f, own, root, b, pose, small, 1 if view == "front" else -1)

        x, y, z = head
        back = 9.0 if far else 0.0
        if aside:
            bend = (
                [(4, 20), (12, 38), (33, 42)]
                if not far
                else [(-2, 20), (2, 44), (20, 53)]
            )
            feeler = [(x + k.feeler * a, y, z + c) for a, c in bend]
        else:
            bend = [(9, 16), (17, 36), (30, 42)]
            feeler = [(x, y + out * k.feeler * a, z + c) for a, c in bend]
        colour = dim(HAIR) if far else HAIR
        f.taper(feeler, [5, 5, 6.5], colour, 6 - back, smooth=True)

        # three legs a side, hanging; from behind the body hides their hips
        for n, (hip, knee, toe) in enumerate(WASP_LEGS[view]):
            leg = [
                on((a - 5 * far * aside, out * b, c + 5 * far * aside))
                for a, b, c in (hip, knee, toe)
            ]
            depth = {"front": 2.0, "back": -30.0, "side": 14.0}[view]
            ink = dim(WOOD, 0.72) if far else WOOD
            f.taper(leg, [6.5, 6, 4.5], ink, depth - n - 24 * far)
    return f


# hip, knee and foot of the front, the middle and the hind leg
WASP_LEGS: dict[str, list[tuple[Joint, Joint, Joint]]] = {
    "front": [
        ((8, 12, 106), (10, 27, 96), (10, 20, 78)),
        ((4, 14, 103), (4, 35, 90), (4, 30, 66)),
        ((0, 12, 98), (-2, 36, 74), (-2, 31, 48)),
    ],
    "back": [
        ((8, 12, 108), (10, 30, 100), (10, 34, 84)),
        ((4, 14, 103), (4, 36, 90), (4, 36, 68)),
        ((0, 12, 98), (-2, 35, 74), (-2, 32, 50)),
    ],
    "side": [
        ((14, 6, 104), (27, 9, 90), (33, 9, 66)),
        ((7, 6, 100), (13, 9, 82), (16, 9, 56)),
        ((-3, 6, 100), (-5, 9, 80), (-12, 9, 54)),
    ],
}

MOTH_WINGS = Blade(65.5, 58, FORE, (0.68, -0.2)), Blade(55, 48, HIND, (0.64, 0.02))
AURORA_WINGS = Blade(66, 60, FORE, banded=True), Blade(53, 44, HIND, banded=True)
MOTH_AHEAD = {
    "stand": Stiff(-4, -57),
    "1": Stiff(68, 8),
    "2": Stiff(20, -40),
    "3": Stiff(-41, -80),
    "4": Stiff(-42, -74, 0.4, 0.88),
    "5": Stiff(10, -34, 0.38, 0.76),
    "6": Stiff(44, -16, 0.7, 0.92),
    "breath": Stiff(-13, -64),
}
MOTH_ASIDE = {
    "stand": Stiff(18, -46),
    "1": Stiff(88, 24),
    "2": Stiff(38, -26),
    "3": Stiff(-92, -34, hung=True),
    "4": Stiff(-28, -68, 0.38, 0.88),
    "5": Stiff(30, -16, 0.38, 0.8),
    "6": Stiff(62, 2, 0.7, 0.92),
    "breath": Stiff(8, -54),
    "notice": Stiff(34, -26, 0.7, 0.94),
    "alert": Stiff(80, 16),
    "alert2": Stiff(30, -14, 0.48, 0.94),
}
MOTH_ASIDE["blink"] = MOTH_ASIDE["stand"]


def ruff(r: float, high: float, n: int) -> Outline:
    """A tufted ring, for a collar of fur."""
    turn = np.arange(2 * n) * np.pi / n
    by = np.where(np.arange(2 * n) % 2, 0.8, 1.06)
    x, y = by * r * np.sin(turn), by * high * np.cos(turn)
    return [(float(a), float(b)) for a, b in zip(x, y, strict=True)]


def moth(view: str, m: Moment, aurora: bool = False) -> Figure:
    """`aurora`: the rare one, bands on its wings for the eyespots, the collar
    fuller in front and none on its back."""
    f = Figure(view)
    f.air = True
    aside = view == "side"
    bow = {"alert": -20.0, "alert2": 22.0}.get(m.name, 0) if aside else 0
    middle = (0.0, 0.0, 100.0)
    on = placed(m, middle, bow)
    pose = (MOTH_ASIDE if aside else MOTH_AHEAD)[key(m)]
    wings = AURORA_WINGS if aurora else MOTH_WINGS

    if aside:
        tail = [(-4, 94), (-13, 80), (-22, 62), (-31, 42)]
    else:
        tail = [(0, 94), (0, 76), (0, 54), (0, 24)]
    widths = [30.0, 35.0, 29.0, 5.0]
    line = [on((float(x), 0.0, float(z))) for x, z in tail]
    over = 6 if view == "back" else -12
    f.taper(line, widths, BODY, over, smooth=True)
    bands(f, line, widths, [0.3, 0.48, 0.66, 0.82], 2.6, dim(BODY, 0.6), over + 1)

    nod = {"notice": (5.0, 5.0), "alert": (-3.0, 3.0), "alert2": (4.0, -6.0)}
    ahead, up = nod.get(m.name, (0.0, 0.0)) if aside else (0.0, 0.0)
    head = on(((15.0 if aside else 10.0) + ahead, 0.0, 119.0 + up))
    f.ball(head, (19, 21, 18), HEAD, 14 if view != "back" else 2)
    f.face(head, 20, LOOKS.get(m.name, "open"), 0.48, 0.42, 0.0, 1.05)
    # the collar over the chest from the front, over the nape from behind
    collar = on((3, 0, 101)) if view != "back" else on((-4, 0, 108))
    size = (27, 17, 9) if view != "back" else (22, 18, 10)
    if aurora and view != "back":
        size = (29, 20, 10)
    if not aurora or view != "back":
        f.plate(collar, ruff(*size), FUR, 8)

    for own in "LR":
        out, far = OUTWARD[own], is_far(view, own)
        for b, small in zip(reversed(wings), (True, False), strict=True):
            # the small one from lower on the back: the four make an X
            root = on((-6.0, out * 13.0, 92.0 if small else 103.0))
            blade(f, own, root, b, pose, small)

        feather(f, view, own, head)
        # two short legs a side, held to the chest
        for n, (hip, toe) in enumerate(MOTH_LEGS["side" if aside else "front"]):
            leg = [on((a + 5 * far, out * b, c + 4 * far)) for a, b, c in (hip, toe)]
            depth = -30 if view == "back" else 6 - n - 26 * far
            f.taper(leg, [8, 6], dim(WOOD, 0.72) if far else WOOD, depth)
    return f


MOTH_LEGS: dict[str, list[tuple[Joint, Joint]]] = {
    "front": [((6, 10, 90), (8, 21, 80)), ((2, 10, 80), (4, 19, 66))],
    "side": [((8, 6, 86), (17, 8, 72)), ((-2, 6, 80), (4, 8, 62))],
}


def feather(f: Figure, view: str, own: str, head: Joint) -> None:
    """A feathery antenna: a stem with barbs to both sides."""
    out, far = OUTWARD[own], is_far(view, own)
    x, y = f.flat(head)
    if view == "side":
        stem = (
            [(-3, -15), (-6, -32), (3, -50)]
            if not far
            else [(-9, -14), (-20, -28), (-20, -45)]
        )
    else:
        way = way_of(view, own)
        stem = [(way * 7, -14), (way * 13, -30), (way * 24, -41)]
    points = [(x + a, y + b) for a, b in stem]
    plume(f, points, far, f.depth(head) + (-20 if far else 20) + out)


def plume(f: Figure, points: list[Point], far: bool, depth: float) -> None:
    """The antenna itself, along three points of the picture."""
    colour = dim(HAIR) if far else HAIR
    leaf = [
        points[0],
        *(shifted(points, 0.5, -5)),
        points[2],
        *(shifted(points, 0.5, 5)),
    ]

    def draw(d: Dummy) -> None:
        d.blob(leaf, colour, 2)
        d.stroke(points, 2, dim(HAIR, 0.55))
        for t in (0.35, 0.55, 0.75):
            a, b = shifted(points, t, -4)[0], shifted(points, t, 4)[0]
            mid = shifted(points, t - 0.12, 0)[0]
            d.stroke([a, mid, b], 1.4, dim(HAIR, 0.55))

    f.paint(depth, draw)


def shifted(points: list[Point], t: float, by: float) -> list[Point]:
    """A point at `t` along a line of three, `by` px beside it."""
    p = np.array(points, float)
    a, b, c = (1 - t) ** 2, 2 * t * (1 - t), t * t
    # through the middle one
    mid = 2 * p[1] - (p[0] + p[2]) / 2
    at = a * p[0] + b * mid + c * p[2]
    along = 2 * (1 - t) * (mid - p[0]) + 2 * t * (p[2] - mid)
    u, v = along / np.hypot(*along)
    return [(float(at[0] - v * by), float(at[1] + u * by))]


GUIDES: dict[str, Callable[[], np.ndarray]] = {
    "bat": lambda: foe_guide("bat", bat),
    "wasp": lambda: foe_guide("wasp", wasp),
    "frostMoth": lambda: foe_guide("frostMoth", moth),
    "silverWasp": lambda: foe_guide("silverWasp", lambda v, m: wasp(v, m, SILVER)),
    "auroraMoth": lambda: foe_guide("auroraMoth", lambda v, m: moth(v, m, True)),
}
