"""The guides of the second battle sheets (battle.py MOTION) of the bodies without
limbs: the jellies (SLIME, its rare kinds and KING SLIME) and the NIGHT WISP.

They have no blue and no orange, so the outline is the whole pose: how flat or
drawn out it is, which way it goes, and what comes half a beat late (the tip,
the crown, the tongues of the fire). The words for it are
docs/sprite-prompts/cards/betweens/soft.js: change both together. The dummies
are the map guides' own (jelly.py, flame.py).

A jelly that stands is one of jelly.py's, squashed or drawn up (`Stood`); one in
the air, landing or struck has an outline of its own (`Thrown`), drawn once for
the SLIME and once for the KING. Both keep about the area it has at rest, for
jelly that came larger as it stretched would pass for another size.
"""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass, replace

import cv2
import numpy as np

from .base import (
    BODY,
    LID,
    LINE,
    RIM,
    WHITE,
    Colour,
    Dummy,
    Figure,
    Moment,
    Point,
    curve,
    dim,
    lit,
)
from .battle import motion_guide
from .flame import CORE, CORE_R, CORE_UP, INNER, OUTER, flame, lick
from .flame import POSES as FLICKER
from .flame import Pose as Flicker
from .jelly import (
    GOLD,
    KING,
    MAGMA,
    SHAPES,
    SLIME,
    STAND,
    Jelly,
    Kind,
    band_of,
    crown,
    disc,
    down,
    eyes_of,
    joined,
    patches_of,
    tongue,
    turned,
)
from .jelly import Pose as Jell

# ---- faces


def eye(
    d: Dummy, at: Point, radii: Point, look: str, way: int, brow: float = 4
) -> None:
    """One eye, the other on its side `way` (1: to the RIGHT). `look`: "open",
    "wide" (with a glint), "half" (a level lid halfway down), "level" (under a
    level brow), "narrow" (under a brow that comes down toward the other),
    "squeezed" (a crease that points at the other), "shut" (one short line)."""
    (x, up), (rx, ry) = at, radii
    if look == "shut":
        d.stroke([(x + a, b - up + 4) for a, b in LID], 3.5)
        return
    if look == "squeezed":
        a, b = way * 0.95 * rx, 0.42 * ry
        d.stroke([(x - a, -up - b), (x + a, -up), (x - a, -up + b)], 4)
        return
    if look in ("open", "wide"):
        d.oval((x, -up), rx, ry, LINE, 0)
        if look == "wide":
            d.oval((x - 0.3 * rx, -up - 0.45 * ry), 2.6, 3.4, WHITE, 0)
        return
    high, slope = {"half": (0.05, 0), "level": (0.3, 0), "narrow": (0.42, 0.33)}[look]

    def lid(u: float) -> float:
        return ry * (high - way * slope * u / rx)

    ring = []
    for t in np.linspace(0, 2 * np.pi, 40, endpoint=False):
        u, v = rx * float(np.cos(t)), ry * float(np.sin(t))
        ring.append((x + u, -up - min(v, lid(u))))
    d.shape(ring, LINE, 0)
    more = 2 if look == "half" else 3.5
    ends = (-rx - more, rx + more)
    d.stroke([(x + u, -up - lid(u)) for u in ends], 3 if look == "half" else brow)


# ---- jellies

# half an outline more (jelly.py SHAPES): run out all round and round again only
# in the middle, so that a tip flopped over it hangs clear of its shoulder
HEAP: list[Point] = [(0, 0), (0.5, 0), (0.86, 0.015), (0.98, 0.1), (1, 0.2)]
HEAP += [(0.93, 0.32), (0.74, 0.42), (0.56, 0.53), (0.47, 0.68), (0.35, 0.86)]
HEAP += [(0.18, 0.97), (0, 1)]


@dataclass(frozen=True)
class Stood:
    """A jelly on its base. `high` and `wide`: times the stand's, the body alone,
    without what is on top; `shape`: its half outline, `mix` of the way from the
    first of the two named (jelly.py SHAPES, "own" or "heap") to the second;
    `lean`, `behind`, `eye_up`: as in jelly.py."""

    high: float
    wide: float
    shape: tuple[str, str] = ("own", "own")
    mix: float = 0
    lean: float = 0
    # the SLIME's tip: it bends from the first angle to the second (degrees from
    # upright to the RIGHT), so long; the KING's crown: turned by so much to the
    # RIGHT, so far up, of px over where it sits at rest
    piece: tuple[float, float, float] = (0, 0, 0)
    behind: float = 0
    eye_up: float = 0.48
    # the eyes' size, and how each looks, the one farther LEFT first
    eyes: float = 1
    looks: tuple[str, str] = ("open", "open")
    brow: float = 4
    # how much farther out the rim stands, how deep its waves are, and how far
    # (px) its rear end is still off the ground
    flare: float = 0
    waves: float = 1
    up: float = 0
    # how high the shine is, of the body's height
    shine: float = 0.78


@dataclass(frozen=True)
class Thrown:
    """A jelly that is off its base, in px of the map guide's dummy, up being
    up: `back`, its outline from the front end of its rim over the top to the
    rear end, and `rim`, on from there to the front end again. The first and the
    last point of `rim` are `back`'s last and first."""

    back: list[Point]
    rim: list[Point]
    # where the tip grows out of it, or the crown's foot, and as in Stood
    root: Point
    piece: tuple[float, float, float]
    eyes: tuple[Point, Point]
    looks: tuple[str, str]
    shine: tuple[Point, float]
    # the middles of the MAGMA SLIME's patches
    patches: tuple[Point, ...] = ()
    waves: float = 1


@dataclass
class Shape:
    """A jelly as it is drawn."""

    kind: Kind
    outline: list[Point]
    piece: list[tuple[list[Point], Colour]]
    bend: float
    bands: list[list[Point]]
    patches: list[list[Point]]
    shine: list[Point]
    eyes: list[Point]


def tip(root: Point, bend: tuple[float, float, float]) -> list[Point]:
    """The SLIME's point, drawn out of the body at `root`."""
    start, end, long = bend
    line = [root]
    for share, by in ((0.24, 0), (0.24, 0.3), (0.22, 0.58), (0.17, 0.82), (0.13, 1)):
        turn = np.radians(start + (end - start) * by)
        x, y = line[-1]
        line.append((x + share * long * np.sin(turn), y + share * long * np.cos(turn)))
    return tongue(line, [0, 0.3, 0.5, 0.78, 1], [21, 17, 11.5, 6, 3.5])


def halves(kind: Kind, names: tuple[str, str], mix: float) -> list[Point]:
    """A half outline between two others, point by point along both."""
    lines = []
    for name in names:
        shapes = {**SHAPES, "own": kind.own, "heap": HEAP}
        line = np.array(curve([*shapes[name]], False))
        steps = np.hypot(*np.diff(line, axis=0).T)
        along = np.concatenate([[0], np.cumsum(steps)]) / steps.sum()
        at = np.linspace(0, 1, 40)
        lines.append(np.stack([np.interp(at, along, line[:, i]) for i in (0, 1)], 1))
    between = (1 - mix) * lines[0] + mix * lines[1]
    return [(float(u), float(v)) for u, v in between]


def stood(kind: Kind, pose: Stood) -> Shape:
    own = kind.own
    if pose.mix or pose.shape[0] != "own":
        own = halves(kind, pose.shape, pose.mix)
    own = [
        (u * (1 + pose.flare * float(np.exp(-(((v - 0.1) / 0.11) ** 2)))), v)
        for u, v in own
    ]

    def piece(
        top: Point, _tip: float, _ride: float
    ) -> list[tuple[list[Point], Colour]]:
        if kind.smooth:
            return [(tip((top[0], top[1] - 11), pose.piece), BODY)]
        turn, up, _ = pose.piece
        return crown((top[0], top[1] + up), turn / 14, 0)

    shaped = replace(
        kind, own=own, piece=piece, behind=pose.behind, wavy=kind.wavy * pose.waves
    )
    same = Jell(
        1,
        pose.wide,
        lean=pose.lean,
        eyes=pose.eyes,
        eye_up=pose.eye_up,
    )
    jelly = Jelly(shaped, same, "side", False)
    jelly.high = pose.high * Jelly(kind, STAND, "side", True).high
    outline = [
        (x, y + pose.up * max(0.0, x / jelly.half - 0.3) * max(0.0, 1 - y / 45))
        for x, y in jelly.outline()
    ]
    left, right = jelly.edges(outline, pose.shine + 0.02)
    at = left + 0.2 * (right - left), jelly.base + pose.shine * jelly.high
    # a point laid over hangs free, one that stands has the body run up into it
    laid = min(1.0, abs(pose.piece[0] + pose.piece[1]) / 110)
    return Shape(
        kind,
        outline,
        jelly.piece(),
        28 - 23 * laid,
        [band_of(jelly, outline)],
        patches_of(jelly, outline),
        disc(at, 8.5, 4.8, -30),
        eyes_of(jelly, outline),
    )


def within(outline: list[Point], points: np.ndarray, r: float) -> list[list[Point]]:
    """What of a shape is no farther than `r` from a line's points, as outlines."""
    fine, room = 8, 4
    low = np.min(np.array(outline), axis=0) - room
    size = np.max(np.array(outline), axis=0) + room - low
    whole = np.zeros((round(size[1] * fine), round(size[0] * fine)), np.uint8)
    near = whole.copy()
    cv2.fillPoly(whole, [np.rint((np.array(outline) - low) * fine).astype(np.int32)], 1)
    for x, y in np.rint((points - low) * fine).astype(int):
        cv2.circle(near, (int(x), int(y)), round(r * fine), 1, -1)
    lines, _ = cv2.findContours(
        whole & near, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE
    )
    return [
        [(float(x), float(y)) for x, y in line[:, 0] / fine + low] for line in lines
    ]


def thrown(kind: Kind, pose: Thrown) -> Shape:
    # as wide as the kind is at rest, which the SLIME's are drawn for
    wide = kind.wide / (SLIME if kind.smooth else KING).wide

    def fit(p: Point) -> Point:
        return p[0] * wide, p[1]

    ring = [*map(fit, pose.back), *map(fit, pose.rim[1:-1])]
    steps = 12
    smooth: list[Point] = [(p[0], p[1]) for p in curve([*ring], True, steps)]
    from_ = (len(pose.back) - 1) * steps
    edge, rest = [*smooth[from_:], smooth[0]], smooth[1:from_]
    # the rim's waves, notches into the jelly: to the right hand, as the outline
    # goes round clockwise
    points = np.array(edge)
    way = np.gradient(points, axis=0)
    way /= np.maximum(np.hypot(*way.T), 1e-6)[:, None]
    wave = 0.5 - 0.5 * np.cos(np.linspace(0, 8 * np.pi, len(edge)))
    inward = np.stack([way[:, 1], -way[:, 0]], axis=1)
    points = points + pose.waves * kind.wavy * wave[:, None] * inward
    line: list[Point] = [(float(x), float(y)) for x, y in points]
    outline = [*rest, *line]
    bands = within(outline, points, 30 if kind.smooth else 21)
    root = fit(pose.root)
    if kind.smooth:
        piece = [(tip(root, pose.piece), BODY)]
    else:
        turn, up, _ = pose.piece
        piece = crown((root[0], root[1] + 14 + up), turn / 14, 0)
    # each kind's own space between its eyes
    apart = kind.beside[1] - kind.beside[0]
    (x, y), (x2, y2) = pose.eyes
    more = apart / float(np.hypot(x2 - x, y2 - y))
    near = (x * wide, y)
    eyes = [near, (near[0] + (x2 - x) * more, y + (y2 - y) * more)]
    marks = [size for _, size in kind.patches.get("side", [])]
    patches = [
        disc(fit(at), *size) for at, size in zip(pose.patches, marks, strict=False)
    ]
    shine = disc(fit(pose.shine[0]), 8.5, 4.8, pose.shine[1])
    return Shape(kind, outline, piece, 6, bands, patches, shine, eyes)


def jellied(kind: Kind, pose: Stood | Thrown) -> Figure:
    s = stood(kind, pose) if isinstance(pose, Stood) else thrown(kind, pose)
    size, brow = (pose.eyes, pose.brow) if isinstance(pose, Stood) else (1, 4)
    f = Figure("side")
    f.air = True

    def body(d: Dummy) -> None:
        whole = [s.outline, *[points for points, _ in s.piece]] if kind.smooth else []
        d.shape(down(joined(whole, s.bend) if whole else s.outline), BODY)
        for band in s.bands:
            d.shape(down(band), dim(BODY, 0.86), 0)
        for patch in s.patches:
            d.shape(down(patch), dim(BODY, 0.62), 0)
        d.shape(down(s.shine), lit(BODY), 0)
        if not kind.smooth:
            for points, ink in s.piece:
                d.shape(down(points), ink)
        radii = kind.eye[0] * size, kind.eye[1] * size
        for at, look, way in zip(s.eyes, pose.looks, (1, -1), strict=True):
            eye(d, at, radii, look, way, brow)

    f.paint(0, body)
    return f


BOTH = ("squeezed", "squeezed")
ANGRY = ("narrow", "narrow")
HALF = ("half", "half")
SET = ("level", "level")
SHUT = ("shut", "shut")

# The SLIME's poses, by a frame's name. At rest an art px of the card's (44 to
# its height) is 3.2 px here.
SLIMES: dict[str, Stood | Thrown] = {
    "idle": Stood(1, 1, piece=(6, 40, 43), behind=0.1),
}

# All given by hand: a `Stood` and a `Thrown` do not mix, nor do two shapes. None
# leaves the ground, so what goes to and from the lunge has one end of its base on
# it.
SLIMES |= {
    "ready": Stood(
        0.9,
        1.08,
        ("own", "cushion"),
        0.45,
        lean=-0.1,
        piece=(-6, 16, 50),
        eye_up=0.47,
        looks=ANGRY,
        brow=3,
    ),
    "ready2": Stood(
        0.82,
        1.13,
        ("own", "cushion"),
        0.7,
        lean=-0.13,
        piece=(-10, -4, 57),
        eye_up=0.46,
        looks=ANGRY,
        brow=3,
    ),
    "draw": Stood(
        0.83,
        1.11,
        ("own", "cushion"),
        0.5,
        lean=0.08,
        piece=(18, 78, 50),
        eye_up=0.47,
    ),
    "coil": Stood(
        0.58,
        1.36,
        ("cushion", "cushion"),
        lean=0.19,
        piece=(44, 104, 66),
        eye_up=0.44,
        eyes=1.12,
        looks=("wide", "wide"),
    ),
    "push": Thrown(
        back=[(6, 7), (-24, 21), (-58, 29), (-86, 40), (-99, 62), (-92, 86)]
        + [(-70, 101), (-40, 104), (-8, 96), (26, 82), (58, 65), (85, 45)]
        + [(98, 25)],
        rim=[(98, 25), (96, 10), (80, 3), (44, 2.5), (6, 7)],
        root=(-12, 91),
        piece=(36, 108, 74),
        eyes=((-76, 70), (-42, 70)),
        looks=("open", "open"),
        shine=((-56, 94), -24),
        patches=((62, 40), (22, 46)),
    ),
    "swing": Thrown(
        back=[(-34, 4), (-68, 2.5), (-94, 11), (-104, 32)]
        + [(-100, 56), (-84, 75), (-58, 85), (-28, 90), (6, 98), (42, 110)]
        + [(74, 115), (94, 107), (100, 91)],
        rim=[(100, 91), (100, 74), (86, 60), (60, 50), (28, 34), (0, 16)] + [(-34, 4)],
        root=(-18, 86),
        piece=(14, 92, 78),
        eyes=((-80, 49), (-46, 49)),
        looks=ANGRY,
        shine=((-62, 73), -16),
        patches=((70, 82), (28, 62)),
    ),
    "follow": Thrown(
        back=[(-92, 3), (-105, 14), (-99, 29), (-82, 41), (-66, 56), (-44, 72)]
        + [(-14, 81), (18, 81), (48, 75), (74, 62), (94, 46), (102, 30)],
        rim=[(102, 30), (94, 18), (74, 11), (48, 7), (18, 3), (-30, 2.5)] + [(-92, 3)],
        root=(8, 74),
        piece=(0, -84, 72),
        eyes=((-56, 42), (-22, 42)),
        looks=ANGRY,
        shine=((-34, 66), -24),
        patches=((66, 46), (24, 28)),
    ),
    "settle": Stood(
        0.74,
        1.14,
        ("heap", "ball"),
        0.55,
        lean=0.02,
        piece=(-20, -84, 56),
        eye_up=0.43,
        looks=HALF,
        shine=0.7,
    ),
    "flung": Thrown(
        back=[(-62, 3.5), (-74, 16), (-66, 31), (-44, 42), (-28, 58), (-22, 78)]
        + [(-10, 100), (14, 116), (46, 120), (78, 110), (99, 88), (104, 60)]
        + [(97, 30), (86, 10), (72, 3)],
        rim=[(72, 3), (36, 2.5), (0, 2.5), (-62, 3.5)],
        root=(34, 108),
        piece=(-16, 40, 64),
        eyes=((16, 80), (50, 80)),
        looks=BOTH,
        shine=((22, 104), -14),
        patches=((76, 60), (34, 28)),
    ),
    "steady": Stood(
        1.05,
        1.04,
        ("own", "straight"),
        0.5,
        lean=-0.12,
        piece=(10, 76, 54),
        behind=0.05,
        eye_up=0.5,
    ),
    "uncurl": Stood(
        0.9,
        1.0,
        ("own", "ball"),
        0.5,
        piece=(5, 28, 36),
        behind=0.06,
        eye_up=0.5,
    ),
    "blink": replace(SLIMES["idle"], looks=SHUT),
}

# KING SLIME's. An art px of its card (64 to its height) is 2 px here.
KINGS: dict[str, Stood | Thrown] = {
    "idle": Stood(1, 1),
}

KINGS |= {
    "ready": Stood(
        0.93,
        1.05,
        ("own", "cushion"),
        0.35,
        lean=-0.08,
        piece=(-6, 0, 0),
        eye_up=0.47,
        looks=SET,
        brow=5,
        flare=0.03,
    ),
    "ready2": Stood(
        0.86,
        1.09,
        ("own", "cushion"),
        0.55,
        lean=-0.1,
        piece=(-6, 5, 0),
        eye_up=0.46,
        looks=SET,
        brow=5,
        flare=0.05,
    ),
    "draw": Stood(
        0.82,
        1.09,
        ("own", "cushion"),
        0.5,
        lean=0.07,
        piece=(4, -2, 0),
        eye_up=0.47,
        looks=SET,
        flare=0.05,
    ),
    "coil": Stood(
        0.56,
        1.26,
        ("cushion", "cushion"),
        lean=0.19,
        piece=(14, -6, 0),
        eye_up=0.45,
        looks=ANGRY,
        flare=0.1,
    ),
    "push": Thrown(
        back=[(-74, 26), (-90, 43), (-88, 65), (-70, 81), (-42, 88), (-10, 85)]
        + [(24, 76), (56, 62), (80, 44), (94, 24)],
        rim=[(94, 24), (88, 8), (66, 3), (34, 4), (2, 8), (-34, 13), (-74, 26)],
        root=(-12, 73),
        piece=(14, 0, 0),
        eyes=((-68, 55), (-38, 55)),
        looks=("open", "open"),
        shine=((-56, 76), -26),
        waves=1.4,
    ),
    "swing": Thrown(
        back=[(-82, 11), (-96, 29), (-92, 53), (-75, 72), (-48, 86), (-16, 92)]
        + [(18, 95), (50, 92), (76, 82), (90, 66)],
        rim=[(90, 66), (80, 52), (56, 45), (28, 34), (-2, 18), (-30, 6)]
        + [(-56, 2.5), (-82, 11)],
        root=(-16, 81),
        piece=(-6, 0, 0),
        eyes=((-72, 45), (-42, 45)),
        looks=ANGRY,
        shine=((-60, 70), -32),
        waves=1.4,
    ),
    "follow": Thrown(
        back=[(-82, 4), (-93, 14), (-89, 29), (-75, 43), (-57, 59), (-32, 72)]
        + [(-4, 78), (26, 77), (52, 69), (74, 55), (88, 40), (94, 27)],
        rim=[(94, 27), (84, 18), (64, 14), (44, 8), (16, 3), (-34, 2.5)] + [(-82, 4)],
        root=(-14, 64),
        piece=(-22, 0, 0),
        eyes=((-58, 35), (-28, 35)),
        looks=ANGRY,
        shine=((-46, 57), -36),
        waves=1.1,
    ),
    "settle": Stood(
        0.77,
        1.09,
        ("bell", "straight"),
        0.55,
        piece=(-8, -1, 0),
        eye_up=0.45,
        looks=HALF,
        flare=0.03,
        up=10,
        shine=0.7,
    ),
    "flung": Thrown(
        back=[(-66, 24), (-57, 34), (-42, 34), (-28, 45), (-20, 63), (-12, 85)]
        + [(10, 102), (42, 107), (74, 98), (95, 76), (100, 48), (94, 20)],
        rim=[(94, 20), (78, 4), (40, 2.5), (4, 2.5), (-28, 4), (-54, 10)] + [(-66, 24)],
        root=(58, 88),
        piece=(40, 0, 0),
        eyes=((12, 68), (42, 68)),
        looks=BOTH,
        shine=((14, 91), -34),
        waves=1.2,
    ),
    "steady": Stood(
        1.04,
        1.05,
        ("own", "ball"),
        0.15,
        lean=-0.1,
        piece=(9, 0, 0),
        eye_up=0.49,
    ),
    "uncurl": Stood(
        0.88,
        0.97,
        ("own", "straight"),
        0.5,
        piece=(0, -3, 0),
        eye_up=0.49,
    ),
    "blink": replace(KINGS["idle"], looks=SHUT),
}

# ---- the wisp


@dataclass(frozen=True)
class Blaze:
    """The flame out of its flicker, in px of the map guide's dummy round its
    middle, up being up: `ball`, the fire round the core (middle, half width and
    height), `tongues` with lighter fire inside and `licks` without, each the
    line it follows and its half width at the root. `core`: its middle; `dent`:
    how far it is pushed in on the LEFT; `tilt`: how far the face is turned to
    the RIGHT, degrees."""

    ball: tuple[Point, float, float]
    tongues: list[tuple[list[Point], float]]
    licks: list[tuple[list[Point], float]]
    core: Point
    looks: tuple[str, str]
    mouth: str
    # how far aside the point under the core is, if it is out
    point: float | None = 0
    tilt: float = 0
    dent: float = 0
    brow: float = 4


@dataclass(frozen=True)
class Rest:
    """One of its flicker (flame.py), the face as at rest."""

    pose: Flicker
    looks: tuple[str, str] = ("open", "open")


# the lick under the core, one: two would pass for feet
POINT = [(46, 40), (31, 23), (16, 15), (9, 9), (5, RIM + 0.5), (0, 10), (-14, 16)]
POINT += [(-31, 23), (-46, 40), (0, 60)]

WISPS: dict[str, Rest | Blaze] = {
    # its tip straight over the flame's middle, not leaning as on the map
    "idle": Rest(replace(FLICKER["stand"], side=[])),
}


# No two have the same tongues, and its rest is the flicker's own drawing: all of
# these are drawn.
WISPS |= {
    "ready": Blaze(
        ball=((-3, 62), 61, 50),
        tongues=[
            ([(4, 82), (4, 116), (-6, 146), (-30, 168), (-58, 180)], 40),
            ([(-40, 62), (-60, 78), (-64, 100), (-72, 124)], 22),
            ([(38, 62), (62, 78), (66, 102), (58, 128)], 24),
        ],
        licks=[],
        core=(-25, CORE_UP),
        looks=ANGRY,
        mouth="line",
    ),
    "ready2": Blaze(
        ball=((-2, 60), 64, 48),
        tongues=[
            ([(4, 80), (2, 112), (-14, 138), (-42, 152), (-74, 148)], 41),
            ([(-42, 58), (-66, 70), (-76, 90), (-88, 110)], 22),
            ([(38, 60), (66, 70), (80, 90), (76, 116)], 27),
        ],
        licks=[],
        core=(-25, CORE_UP),
        looks=ANGRY,
        mouth="line",
    ),
    "draw": Blaze(
        ball=((4, 62), 54, 49),
        tongues=[([(8, 82), (18, 114), (40, 138), (66, 144), (84, 132)], 39)],
        licks=[
            ([(-28, 58), (-52, 72), (-50, 100)], 24),
            ([(38, 52), (62, 60), (66, 90)], 24),
        ],
        core=(-12, CORE_UP),
        looks=ANGRY,
        mouth="line",
        point=3,
    ),
    "coil": Blaze(
        ball=((10, 60), 49, 45),
        tongues=[([(16, 74), (32, 102), (58, 113), (82, 100), (86, 74)], 34)],
        licks=[([(-14, 58), (-32, 70), (-32, 92)], 20)],
        core=(3, CORE_UP),
        looks=ANGRY,
        mouth="line",
        point=8,
    ),
    "push": Blaze(
        ball=((-24, 59), 56, 47),
        tongues=[
            ([(-20, 74), (6, 100), (36, 114), (66, 116), (94, 130)], 36),
            ([(-10, 56), (24, 64), (52, 66), (78, 82)], 32),
            ([(-20, 42), (14, 32), (42, 30), (64, 38)], 26),
        ],
        licks=[],
        core=(-39, 59),
        looks=ANGRY,
        mouth="line",
        point=None,
    ),
    "swing": Blaze(
        ball=((-24, 58), 61, 48),
        tongues=[
            ([(-14, 76), (12, 110), (12, 140), (-8, 160), (-36, 168)], 36),
            ([(-6, 64), (32, 74), (58, 86), (74, 108)], 32),
            ([(-14, 42), (16, 28), (44, 22), (70, 30)], 28),
        ],
        licks=[],
        core=(-46, 57),
        looks=ANGRY,
        mouth="closing",
        point=None,
    ),
    "follow": Blaze(
        ball=((8, 58), 66, 47),
        tongues=[
            ([(6, 80), (-2, 112), (-26, 128), (-58, 122), (-80, 98)], 37),
            ([(-8, 74), (-46, 78), (-76, 62), (-92, 34)], 24),
            ([(10, 36), (-26, 20), (-54, 13), (-78, 21)], 26),
            ([(34, 74), (62, 84), (84, 80), (98, 60)], 27),
        ],
        licks=[],
        core=(-18, 59),
        looks=("open", "open"),
        mouth="open",
        point=None,
    ),
    "settle": Blaze(
        ball=((1, 57), 62, 47),
        tongues=[
            ([(5, 80), (7, 104), (9, 124), (17, 143)], 37),
            ([(-20, 76), (-46, 80), (-64, 64), (-68, 40)], 25),
            ([(24, 76), (48, 80), (68, 64), (74, 42)], 25),
        ],
        licks=[],
        core=(-6, CORE_UP),
        looks=("open", "open"),
        mouth="line",
    ),
    "flung": Blaze(
        ball=((14, 60), 54, 48),
        tongues=[
            ([(20, 82), (32, 116), (54, 142), (82, 154), (112, 150)], 37),
            ([(38, 64), (70, 76), (94, 94), (104, 118)], 28),
            ([(32, 44), (64, 40), (92, 50), (112, 68)], 26),
        ],
        licks=[([(-14, 58), (-36, 72), (-42, 100)], 20)],
        core=(6, CORE_UP),
        looks=BOTH,
        mouth="wavy",
        point=14,
        tilt=14,
        dent=6,
    ),
    "steady": Blaze(
        ball=((-2, 62), 59, 51),
        tongues=[
            ([(0, 82), (-6, 116), (-14, 146), (-34, 174)], 40),
            ([(12, 88), (16, 116), (12, 134), (16, 152)], 26),
            ([(-42, 58), (-64, 68), (-70, 84), (-72, 104)], 24),
            ([(36, 54), (60, 62), (70, 76), (74, 94)], 26),
        ],
        licks=[],
        core=(-24, CORE_UP),
        looks=("open", "open"),
        mouth="line",
        point=-4,
    ),
    "uncurl": Blaze(
        ball=((1, 61), 55, 50),
        tongues=[([(4, 84), (8, 112), (12, 136), (22, 158)], 37)],
        licks=[
            ([(-30, 54), (-56, 62), (-62, 86)], 24),
            ([(32, 54), (58, 62), (64, 86)], 24),
        ],
        core=(-16, CORE_UP),
        looks=("open", "open"),
        mouth="line",
    ),
    "blink": Rest(replace(FLICKER["stand"], side=[]), SHUT),
}


def blazing(pose: Blaze, inner: bool) -> list[list[Point]]:
    """Its parts, each an outline, or the lighter fire's inside them."""
    (x, y), across, high = pose.ball
    if inner:
        parts = [disc((x - 3, y), 0.78 * across, 0.8 * high)]
    else:
        parts = [disc((x, y), across, high)]
    for line, root in pose.tongues:
        radii = [root, 0.84 * root, 0.52 * root, 0.2 * root, 1]
        parts.append(lick(line, [0, 0.3, 0.6, 0.85, 1], radii, inner))
    if not inner:
        for line, root in pose.licks:
            parts.append(tongue(line, [0, 0.4, 0.75, 1], [root, 0.7 * root, 7, 1]))
        if pose.point is not None:
            thin = min(1.0, across / 60)
            under = [(thin * a + x + pose.point * (1 - b / 60), b) for a, b in POINT]
            parts.append([(p[0], p[1]) for p in curve([*under], True)])
    return parts


def mouth(d: Dummy, at: Point, kind: str) -> None:
    x, y = at[0], -at[1]
    if kind == "smile":
        d.stroke([(x - 5.6, y), (x - 2.8, y + 3), (x, y + 4), (x + 2.8, y + 3)], 3)
        d.stroke([(x + 2.8, y + 3), (x + 5.6, y)], 3)
    elif kind == "line":
        d.stroke([(x - 5, y), (x + 5, y)], 3)
    elif kind == "wavy":
        ups = (1, -2.5, 2.5, -2.5, 1)
        d.stroke([(x + 4 * n - 8, y + up) for n, up in enumerate(ups)], 3)
    else:
        rx, ry = {"open": (7, 7), "closing": (5, 2.6), "wide": (11, 8.5)}[kind]
        d.oval((x, y), rx, ry, LINE, 0)


def wisp(m: Moment) -> Figure:
    of = WISPS[m.name]
    if isinstance(of, Rest):
        parts, inside = (flame(of.pose, "side", inner) for inner in (False, True))
        pose = Blaze(((0, 0), 0, 0), [], [], (-23, CORE_UP), of.looks, "smile")
    else:
        pose, parts, inside = of, blazing(of, False), blazing(of, True)
    f = Figure("side")
    f.air = True

    def body(d: Dummy) -> None:
        for part in parts:
            d.shape(down(part), OUTER)
        for part in parts:
            d.shape(down(part), OUTER, 0)
        for part in inside:
            d.shape(down(part), INNER, 0)
        cx, cy = pose.core
        round_ = []
        for x, y in disc((0, 0), CORE_R, CORE_R):
            turn = float(np.arctan2(y, -x))
            round_.append((cx + x + pose.dent * np.exp(-((turn / 0.6) ** 2)), cy + y))
        d.shape(down(round_), CORE, 0)
        x = cx - 7 + 0.7 * pose.dent
        places = [(x - 17, cy + 3), (x + 17, cy + 3), (x, cy - 17)]
        far, near, low = turned(
            [(a - cx, b - cy) for a, b in places], (cx, cy), pose.tilt
        )
        for at, look, way in zip((far, near), pose.looks, (1, -1), strict=True):
            eye(d, at, (6, 12), look, way, pose.brow)
        mouth(d, low, pose.mouth)

    f.paint(0, body)
    return f


def posed(kind: Kind) -> Callable[[str, Moment], Figure]:
    poses = KINGS if kind is KING else SLIMES
    return lambda _view, m: jellied(kind, poses[m.name])


MOTIONS: dict[str, Callable[[], np.ndarray]] = {
    kind.who: (lambda kind=kind: motion_guide(kind.who, posed(kind)))
    for kind in (SLIME, GOLD, MAGMA, KING)
}
MOTIONS["wisp"] = lambda: motion_guide("wisp", lambda _view, m: wisp(m))
