"""The battle guides of the foes on four legs: the WOLF, the SALAMANDER and the
FLAME DRAKE (docs/sprite-prompts/refs/battle-<id>.png), in the twelve frames of
their cards (docs/sprite-prompts/cards/monsters.js and bosses.js: change the
words and the pictures together), and of their second sheets, the frames between
(motion-<id>.png, cards/betweens/quadruped.js).

The dummies are the ones of the gait guides (quadruped.py), their parts the same
size. There the body only sinks and rises; here it rears, stretches and folds,
so a `Pose` is told in angles and the lengths stay: from the rump to the chest,
from the chest to the head, the bones of the tail and of the wings. What hangs
on two parts, the mane and the crest, is stretched between them.

Which feet carry it is what a generator gets wrong first, so a foot is either
flat on the row's line, on its toes there or well off it, and at rest the far
two stand ahead of the near two by most of a foot, all four in sight.
"""

from __future__ import annotations

from collections.abc import Callable, Sequence
from dataclasses import dataclass, replace
from itertools import pairwise

import numpy as np

from .base import (
    BODY,
    EAR,
    HAIR,
    HEAD,
    HORN,
    LINE,
    OUTWARD,
    WHITE,
    WING,
    Colour,
    Figure,
    Joint,
    Moment,
    Point,
    bent,
    curve,
    dim,
)
from .battle import battle_guide, between, motion_guide
from .quadruped import DRAKE, NOSE, SALAMANDER, WOLF, Build, flat_piece, ragged

# the inside of a mouth
MAW: Colour = (82, 76, 80)


@dataclass(frozen=True)
class Paw:
    """A foot: how far forward its ankle is, its toe up by so many degrees
    (less than 0: its heel is) and how high its lowest is, 0 on the ground."""

    x: float
    toe: float = 0
    lift: float = 0


@dataclass(frozen=True)
class Wings:
    """Degrees up from straight back: the arm from the shoulder to the wrist and
    the three fingers from there, the outermost first. `long`: how much of
    their length is seen, less where they are folded."""

    arm: float
    fingers: tuple[float, float, float]
    long: float = 1


@dataclass(frozen=True)
class Pose:
    # the rump, and the chest from there: degrees up from straight ahead
    rump: Point
    pitch: float
    # the head from the chest, the same way, and how much of the neck's length
    neck: float
    reach: float
    # the forefeet and the hind feet, the near one of each first
    fore: tuple[Paw, Paw]
    hind: tuple[Paw, Paw]
    # its bones one after the other, degrees up from straight back
    tail: tuple[float, ...]
    # the muzzle down by so many degrees
    nod: float = 0
    # chest, middle of the back, rump and head let down by so much
    sink: tuple[float, float, float, float] = (0, 0, 0, 0)
    # the end of the tail and the loose fur or the wings' tips, up from where
    # the body has them
    trail: float = 0
    eyes: str = "open"
    # degrees the jaws are open; the teeth shown in a shut mouth
    jaws: float = 0
    teeth: bool = False
    # degrees the ears are laid back
    ears: float = 0
    # how far the points of the mane and the chest fur are flung: ahead and up
    mane: Point = (0, 0)
    fur: Point = (0, 0)
    # the hair along the back up, from the neck so far to the rump (0 to 1)
    hackles: float = 0
    # how high the crest stands and how far its points lie back
    crest: float = 1
    lean: float = 26
    # a long neck bowed: its middle ahead of the chest and up from it, how thick
    bow: tuple[float, float, float] | None = None
    # the elbows drawn up beside the back
    folded: bool = False
    wings: Wings = Wings(77, (-34, -59, -77))
    # off the ground: the feet stay as high as `lift` says
    air: bool = False


@dataclass(frozen=True)
class Frame:
    """The joints of a body in a pose."""

    chest: Point
    back: Point
    rump: Point
    head: Joint
    # how far the body is turned from its stand
    turn: float

    def on(self, nod: float) -> Callable[[float, float], Joint]:
        """Places on the head: so far ahead of its middle and up from it."""
        return lambda a, z: placed(self.head, (a, z), -nod)


def spun(p: Point, by: float) -> Point:
    """(ahead, up) turned with its front up by `by` degrees."""
    c, s = np.cos(np.radians(by)), np.sin(np.radians(by))
    return float(p[0] * c - p[1] * s), float(p[0] * s + p[1] * c)


def placed(at: Joint, p: Point, by: float, y: float = 0) -> Joint:
    a, z = spun(p, by)
    return at[0] + a, y, at[2] + z


def even(r: float) -> Joint:
    """The radii of a round ball."""
    return r, r, r


def way(degrees: float, long: float) -> Point:
    """A bone (ahead, up), its degrees up from straight back."""
    turn = np.radians(degrees)
    return float(-long * np.cos(turn)), float(long * np.sin(turn))


def frame_of(p: Pose, trunk: Point, neck: Point) -> Frame:
    """`trunk`: from the rump to the chest where it stands, `neck` from there to
    the head. Their lengths are kept."""
    stand = float(np.degrees(np.arctan2(trunk[1], trunk[0])))
    x, z = spun((float(np.hypot(*trunk)), 0), p.pitch)
    chest = (p.rump[0] + x, p.rump[1] + z)
    x, z = spun((p.reach * float(np.hypot(*neck)), 0), p.neck)
    c, b, r, h = p.sink
    middle = ((chest[0] + p.rump[0]) / 2, (chest[1] + p.rump[1]) / 2 - b)
    return Frame(
        (chest[0], chest[1] - c),
        middle,
        (p.rump[0], p.rump[1] - r),
        (chest[0] + x, 0.0, chest[1] + z - h),
        p.pitch - stand,
    )


def ankle_of(b: Build, paw: Paw) -> float:
    """How high the ankle is over a foot whose lowest is `lift` up."""
    long, heel, high, _ = b.foot
    corners = [(-heel, -high), (long, -high), (0, 0.45 * high)]
    return paw.lift - min(spun(corner, paw.toe)[1] for corner in corners)


def legs(f: Figure, b: Build, p: Pose, roots: tuple[Point, Point]) -> None:
    """The four legs from their joints on the body, the fore one first."""
    long, heel, high, wide = b.foot
    for own, far in (("L", False), ("R", True)):
        out = OUTWARD[own]
        for g, root, paws in ((b.fore, roots[0], p.fore), (b.hind, roots[1], p.hind)):
            paw = paws[far]
            top = (root[0] + 9 * far, out * g.out, root[1])
            ankle = (paw.x, out * g.foot_out, ankle_of(b, paw))
            knee = bent(top, ankle, g.bone, g.way)
            if p.folded and b.elbow:
                knee = (ankle[0] - 7 * g.way, knee[1], top[2] + 0.8 * g.bone)
            # an elbow that points back does not go down to the ground
            low = (top[2] + ankle[2]) / 2
            knee = (knee[0], knee[1] + out * b.elbow, max(knee[2], low))
            f.member(own, [top, knee, ankle], list(g.widths), 2, far)
            f.foot(
                ankle,
                own,
                paw.toe,
                long,
                wide=wide,
                heel=heel,
                high=high,
                dark=far,
                toes=3,
                claws=b.claws,
                over=3,
            )


def tail_of(p: Pose, root: Point, bones: Sequence[float]) -> list[Joint]:
    """A tail of those bones from its root, its end moved by `trail`."""
    out = [root]
    for degrees, long in zip(p.tail, bones, strict=True):
        a, z = way(degrees, long)
        out.append((out[-1][0] + a, out[-1][1] + z))
    n = len(out) - 1
    return [(a, 0.0, z + p.trail * (i / n) ** 1.5) for i, (a, z) in enumerate(out)]


@dataclass(frozen=True)
class Jaws:
    """A head from the side: its radii, the cheek and the snout from its middle
    and how large they are, and the line of the shut mouth."""

    radii: Joint
    cheek: Point
    r: float
    snout: Point
    tip: float
    line: tuple[Point, Point]


def jaws(
    f: Figure, on: Callable[[float, float], Joint], j: Jaws, gape: float, teeth: bool
) -> Joint:
    """A head with its mouth shut, or its jaws open by `gape` degrees. Where
    the end of its snout is now."""
    if not gape:
        snout = on(*j.snout)
        f.trunk(
            [
                (on(0, 0), j.radii),
                (on(*j.cheek), even(j.r)),
                (snout, even(j.tip)),
            ],
            HEAD,
            30,
            True,
        )
        (a, b), (c, d) = j.line
        if not teeth:
            line = [f.flat(on(a, b)), f.flat(on(c, d))]
            f.paint(37, lambda dummy: dummy.stroke(line, 3))
            return snout
        # clenched: a row of teeth where the line was
        f.shape([on(a, b + 3), on(c, d + 3), on(c, d - 3), on(a, b - 3)], WHITE, 37, 1)
        for n in range(1, 6):
            x, z = a + (c - a) * n / 6, b + (d - b) * n / 6
            tick = [f.flat(on(x, z + 3)), f.flat(on(x, z - 3))]
            f.paint(37.5, lambda dummy, tick=tick: dummy.stroke(tick, 2))
        return snout

    # the upper jaw goes up a little and the lower one far down, about a joint
    # in the cheek, which the mouth is cut into
    hinge = (j.line[1][0] - 3, j.line[1][1] + 4)

    def about(p: Point, by: float) -> Point:
        a, z = spun((p[0] - hinge[0], p[1] - hinge[1]), by)
        return hinge[0] + a, hinge[1] + z

    tip, up, down = 0.8 * j.tip, 0.25 * gape, -0.75 * gape
    top = about((j.snout[0], j.snout[1] + 0.4 * j.tip), up)
    cheek = about((j.cheek[0], j.cheek[1] + 0.5 * j.r), up)
    low = about((j.snout[0] - 4, j.snout[1] - 0.3 * j.tip), down)
    f.trunk(
        [
            (on(0, 0.08 * j.radii[2]), (j.radii[0], j.radii[1], 0.94 * j.radii[2])),
            (on(*cheek), even(0.6 * j.r)),
            (on(*top), even(tip)),
        ],
        HEAD,
        30,
        True,
    )
    roof = on(top[0] + 0.3 * tip, top[1] - 0.8 * tip)
    f.shape([on(*hinge), roof, on(*low)], MAW, 31, 1)
    middle = ((hinge[0] + low[0]) / 2, (hinge[1] + low[1]) / 2 - 2)
    widths = [0.45 * j.r, 0.65 * j.r, 1.2 * tip]
    f.taper([on(hinge[0], hinge[1] - 3), on(*middle), on(*low)], widths, HEAD, 32)
    for end, thick, sign, along, size in (
        (top, tip, -1, 0.98, 6.5),
        (top, tip, -1, 0.74, 5),
        (low, 0.6 * tip, 1, 0.92, 5.5),
    ):
        a = hinge[0] + (end[0] - hinge[0]) * along
        z = hinge[1] + (end[1] - hinge[1]) * along + sign * 0.85 * thick
        n = size * min(1.0, gape / 32)
        fang = [on(a + 0.4 * n, z), on(a - 0.4 * n, z), on(a, z + sign * n)]
        f.shape(fang, WHITE, 36, 1)
    return on(*top)


def eyes(f: Figure, p: Pose, eye: Joint, both: tuple[Joint, Joint]) -> None:
    """The near eye, or where the head is tilted to the viewer `both`: the near
    one still shut and the far one open."""
    if p.eyes == "one":
        f.face(both[0], 1, "shut", 0, 0, 0, 0.8, 40)
        f.face(both[1], 1, "open", 0, 0, 0, 0.62, 40)
    else:
        f.face(eye, 1, p.eyes, 0, 0, 0, 1 if p.eyes == "shut" else 0.72, 40)


def spine(points: Sequence[Point], s: float) -> tuple[Point, Point]:
    """A place on a smooth line through the points, `s` 0 to 1 along it, and the
    way it runs there."""
    line = np.array(curve([*points], False))
    steps = np.hypot(*np.diff(line, axis=0).T)
    along = np.concatenate([[0], np.cumsum(steps)]) / steps.sum()

    def at(t: float) -> np.ndarray:
        return np.array([np.interp(t, along, line[:, i]) for i in (0, 1)])

    here = at(s)
    run = at(min(1, s + 0.2)) - at(max(0, s - 0.2))
    run /= max(float(np.hypot(*run)), 1e-6)
    return (float(here[0]), float(here[1])), (float(run[0]), float(run[1]))


def ridge(
    points: Sequence[Point],
    heights: Sequence[float],
    lean: float,
    notch: float,
    deep: float,
) -> list[Point]:
    """Spikes along a line from the head to the tail, leaning back by `lean`
    degrees: the outline, its base `deep` under the line, less toward its end."""

    def off(s: float, high: float, back: float) -> Point:
        (x, z), (a, b) = spine(points, s)
        c, d = np.cos(np.radians(back)), np.sin(np.radians(back))
        # over the line, the body on its other side
        return (
            float(x + high * (b * c + a * d)),
            float(z + high * (-a * c + b * d)),
        )

    n = len(heights)
    tips = [off((i + 0.35) / n, h, lean) for i, h in enumerate(heights)]
    notches = [off((i + 1) / n, notch, 0) for i in range(n - 1)]
    base = [off(s, -deep * (1 - s * s), 0) for s in (1, 0.8, 0.6, 0.4, 0.2, 0)]
    return ragged(tips, notches, base)


def lie(f: Figure, points: Sequence[Point], colour: Colour, over: float) -> None:
    flat_piece(f, (0, 0, 0), points, colour, over)


# ---- at rest: one breath. The back sinks before the chest and rises after it,
# and the loose ends half a beat behind both

ART = {"wolf": 130 / 45, "salamander": 112 / 42, "flameDrake": 135 / 64}


def breaths(rest: Pose, art: float) -> dict[str, Pose]:
    """The four frames of rest, `art` units an art px of the card: the third is
    3 of them lower than the first."""
    return {
        "idle": rest,
        "idle1": replace(
            rest, sink=(0.6 * art, 2 * art, 1.8 * art, 1.2 * art), trail=1.8 * art
        ),
        "idle2": replace(rest, sink=(3 * art, 3 * art, 3 * art, 3 * art)),
        "idle3": replace(
            rest, sink=(0.8 * art, 2.2 * art, 2 * art, 1.8 * art), trail=-1.4 * art
        ),
    }


# ---- the WOLF

WOLF_TRUNK, WOLF_NECK = (47.0, 2.0), (24.0, 31.0)
WOLF_TAIL = (12, 13, 13, 16)
WOLF_JAWS = Jaws((23, 25, 21), (10, -7), 13.5, (30, -12), 6.5, ((33, -14), (13, -15)))
WOLF_POSES = {
    **breaths(
        Pose(
            (-34, 50),
            2.4,
            52.3,
            1,
            fore=(Paw(13), Paw(31)),
            hind=(Paw(-36), Paw(-18)),
            tail=(35, 70, 92, 112),
        ),
        ART["wolf"],
    ),
    "charge": Pose(
        (-38, 40),
        -8,
        24,
        0.86,
        fore=(Paw(29), Paw(49)),
        hind=(Paw(-35), Paw(-16)),
        tail=(78, 86, 90, 92),
        nod=6,
        teeth=True,
        ears=66,
        mane=(4, 8),
        hackles=0.8,
    ),
    "lunge": Pose(
        (-31, 72),
        3,
        18,
        0.86,
        fore=(Paw(51, -8, 34), Paw(62, 0, 40)),
        hind=(Paw(-65, -146, 39), Paw(-46, -128, 26)),
        tail=(55, 45, 38, 30),
        jaws=22,
        ears=55,
        mane=(-9, -3),
        fur=(-10, 4),
        air=True,
    ),
    "attack": Pose(
        (-30, 64),
        -27,
        20,
        1.08,
        fore=(Paw(33), Paw(53)),
        hind=(Paw(-44, -50), Paw(-22, -50)),
        tail=(78, 98, 122, 142),
        nod=-2,
        jaws=66,
        ears=40,
        mane=(5, 3),
        fur=(28, 4),
    ),
    "recover": Pose(
        (-38, 42),
        8,
        24,
        0.82,
        fore=(Paw(29), Paw(47)),
        hind=(Paw(-36), Paw(-17)),
        tail=(84, 78, 62, 10),
        nod=5,
        ears=22,
    ),
    "hurt": Pose(
        (-38, 40),
        20,
        82,
        0.92,
        fore=(Paw(16), Paw(47, -44, 24)),
        hind=(Paw(-34), Paw(-15)),
        tail=(-30, -72, -92, -112),
        nod=-28,
        eyes="shut",
        teeth=True,
        ears=70,
        mane=(24, 6),
        fur=(20, 16),
    ),
    "reel": Pose(
        (-30, 47),
        -3,
        6,
        0.92,
        fore=(Paw(0, -20), Paw(37)),
        hind=(Paw(-41), Paw(-22)),
        tail=(5, -35, -55, -70),
        nod=26,
        eyes="one",
        ears=36,
        fur=(6, 0),
    ),
    "gather": Pose(
        (-30, 37),
        -3,
        38,
        0.66,
        fore=(Paw(13), Paw(29)),
        hind=(Paw(-25), Paw(-8)),
        tail=(-52, -66, -34, 14),
        nod=4,
        sink=(0, -9, 0, 0),
        ears=66,
    ),
    "rage": Pose(
        (-35, 51),
        3,
        34,
        0.95,
        fore=(Paw(4), Paw(42)),
        hind=(Paw(-39), Paw(-20)),
        tail=(72, 78, 80, 80),
        nod=-6,
        jaws=66,
        ears=66,
        mane=(-3, 9),
        hackles=1,
    ),
}
WOLF_POSES = between(
    WOLF_POSES,
    {
        # stalking, its weight on the forefeet, and a bounce lower
        "ready": Pose(
            (-30, 49),
            -7,
            30,
            0.95,
            fore=(Paw(14), Paw(33)),
            hind=(Paw(-40, -26), Paw(-17)),
            tail=(48, 40, 34, 30),
            nod=2,
            ears=-6,
        ),
        "ready2": Pose(
            (-27, 44),
            -9,
            25,
            0.92,
            fore=(Paw(14), Paw(33)),
            hind=(Paw(-40, -38), Paw(-17)),
            tail=(48, 40, 30, 18),
            nod=2,
            ears=-6,
            trail=-3,
            mane=(0, -3),
        ),
        # the haunches go down first
        "draw": Pose(
            (-40, 41),
            9,
            44,
            0.86,
            fore=(Paw(20), Paw(40)),
            hind=(Paw(-36), Paw(-17)),
            tail=(58, 76, 86, 98),
            nod=3,
            ears=34,
            mane=(3, 4),
        ),
        # as far back as it goes, a hind heel up for the spring; the back round,
        # or the belly hides the far hind foot
        "coil": Pose(
            (-44, 39),
            -6,
            20,
            0.68,
            fore=(Paw(29), Paw(49)),
            hind=(Paw(-41, -20), Paw(-19)),
            tail=(84, 98, 106, 116),
            nod=4,
            sink=(0, -9, 0, 0),
            teeth=True,
            ears=72,
            mane=(6, 11),
            hackles=1,
        ),
        # the hind toes shoving off, the forefeet just up
        "push": Pose(
            (-30, 55),
            14,
            26,
            0.8,
            fore=(Paw(40, -16, 14), Paw(55, -6, 24)),
            hind=(Paw(-52, -52), Paw(-33, -46)),
            tail=(62, 60, 56, 50),
            nod=2,
            teeth=True,
            ears=60,
            mane=(-4, 2),
            fur=(-4, 0),
        ),
        # coming down, the far forefoot first
        "swing": Pose(
            (-31, 71),
            -14,
            16,
            1,
            fore=(Paw(39, -20, 19), Paw(61, -14)),
            hind=(Paw(-57, -112, 28), Paw(-37, -98, 19)),
            tail=(66, 72, 78, 82),
            nod=-2,
            jaws=46,
            ears=48,
            mane=(-5, 2),
            fur=(6, 6),
        ),
        # the bite carried on down
        "follow": Pose(
            (-31, 52),
            -13,
            8,
            1,
            fore=(Paw(30), Paw(50)),
            hind=(Paw(-39, -30), Paw(-18)),
            tail=(84, 100, 104, 88),
            nod=8,
            jaws=26,
            ears=32,
            mane=(9, -2),
            fur=(14, 0),
        ),
        # the near forefoot stepping back in
        "settle": Pose(
            (-35, 39),
            4,
            32,
            0.74,
            fore=(Paw(22, -26, 5), Paw(38)),
            hind=(Paw(-31), Paw(-13)),
            tail=(60, 34, 0, -34),
            nod=4,
            sink=(0, -4, 0, 0),
            ears=44,
        ),
        # sat back on its haunches, the head already on its way over
        "flung": Pose(
            (-43, 33),
            26,
            72,
            0.9,
            fore=(Paw(15, 12), Paw(45, -30, 13)),
            hind=(Paw(-33), Paw(-14)),
            tail=(-14, -40, -40, -34),
            nod=-10,
            eyes="shut",
            teeth=True,
            ears=54,
            mane=(9, 4),
            fur=(14, 8),
        ),
        # (a mix holds the tail straight out, too long for the cell)
        "steady": Pose(
            (-32, 48),
            0,
            32,
            0.96,
            fore=(Paw(7, -10), Paw(34)),
            hind=(Paw(-39), Paw(-20)),
            tail=(44, 36, 46, 62),
            nod=11,
            ears=16,
            fur=(3, 0),
        ),
        "blink": replace(WOLF_POSES["idle"], eyes="shut"),
    },
)


def wolf(view: str, m: Moment) -> Figure:
    f = Figure(view)
    p = WOLF_POSES[m.name]
    f.air = p.air
    fr = frame_of(p, WOLF_TRUNK, WOLF_NECK)
    on = fr.on(p.nod)
    (cx, cz), (bx, bz), (rx, rz) = fr.chest, fr.back, fr.rump
    a, z = spun((2, -4), fr.turn)
    c, d = spun((-1, -4), fr.turn)
    legs(f, WOLF, p, ((cx + a, cz + z), (rx + c, rz + d)))
    f.trunk(
        [
            (on(-8, -6), (20, 20, 19)),
            ((cx, 0, cz), (26, 25, 27)),
            ((bx, 0, bz), (22, 23, 23)),
            ((rx, 0, rz), (21, 24, 22)),
        ],
        joined=True,
    )
    for own, far in (("L", False), ("R", True)):
        by, out = 19.0 * far, OUTWARD[own]
        up = 7 * (not far)
        # laid back, its tip goes down behind the head and its root stays
        a, z = spun((-6, 25), p.ears)
        ear = [
            placed(fr.head, (1 + by, 17 + up), -p.nod, out * 5),
            placed(fr.head, (-8 + by + a, 13 + up + z), -p.nod, out * 23),
            placed(fr.head, (-18 + by, 6 + up), -p.nod, out * 23),
        ]
        f.shape(ear, dim(EAR) if far else EAR, -30 if far else 24)
        if not far:
            mid = np.mean(ear, axis=0)
            inner = [tuple(map(float, mid + 0.5 * (np.array(q) - mid))) for q in ear]
            f.shape([(q[0], q[1], q[2]) for q in inner], dim(EAR), 25, 0)

    # the mane, from the head down to the chest: the lower a corner the more it
    # goes with the chest
    def hair(q: Point, flung: float) -> Point:
        t = min(1.0, max(0.0, (14 - q[1]) / 52))
        top, fall = on(*q), (cx + 24 + q[0], cz + 31 + q[1])
        # behind the body by half a beat, in the breath
        a = top[0] * (1 - t) + fall[0] * t
        z = top[2] * (1 - t) + fall[1] * t + p.trail * flung * 0.8
        loose = p.fur if q[1] < -30 else p.mane
        return a + flung * loose[0], z + flung * loose[1]

    tips = [
        (-29, 32),
        (-48, 21),
        (-61, 3),
        (-62, -18),
        (-47, -39),
        (-24, -54),
        (0, -50),
    ]
    notches = [(-30, 17), (-45, 5), (-52, -12), (-44, -28), (-28, -40), (-12, -41)]
    base = [(12, -22), (6, 0), (-8, 18)]
    mane = ragged(
        [hair(q, 1) for q in tips],
        [hair(q, 0.35) for q in notches],
        [hair(q, 0) for q in base],
    )
    lie(f, mane, HAIR, 14)
    if p.hackles:
        line = [(cx - 20, cz + 24), (bx, bz + 20), (rx, rz + 19), (rx - 16, rz + 14)]
        cut = [spine(line, p.hackles * i / 5)[0] for i in range(6)]
        high = [15.0, 16, 16, 15, 13][: 3 + round(2 * p.hackles)]
        lie(f, ridge(cut, high, 24, 2, 8), HAIR, 1)

    snout = jaws(f, on, WOLF_JAWS, p.jaws, p.teeth)
    nose = placed(snout, (5, 4), -p.nod)
    f.ball(nose, (4, 4, 3.5), NOSE, 36.5)
    eyes(f, p, on(10.6, 3.8), (on(4, 5), on(16, 4)))

    a, z = spun((-10, 11), fr.turn)
    tail = tail_of(p, (rx + a, rz + z), WOLF_TAIL)
    widths = [15.0, 25, 27, 19, 2]
    f.taper(tail, widths, BODY, -2, True)
    if m.name == "rage":
        # bristling: points out of both its sides, from under it
        for i, (q, r) in enumerate(pairwise(tail[1:5])):
            run = np.array([r[0] - q[0], r[2] - q[2]])
            run /= np.hypot(*run)
            for side in (-1, 1):
                aside = np.array([-run[1], run[0]]) * side
                at = np.array([q[0], q[2]])
                wide = widths[i + 1] / 2
                tip = at + aside * (wide + 7) + run * 7
                ends = [at - run * 6 + aside * wide * 0.7, tip]
                ends.append(at + run * 7 + aside * wide * 0.5)
                lie(f, [(float(e[0]), float(e[1])) for e in ends], BODY, -3)
    return f


# ---- the SALAMANDER

SALAMANDER_TRUNK, SALAMANDER_NECK = (44.0, 5.0), (32.0, 28.0)
SALAMANDER_TAIL = (18, 16, 16.5, 15, 11)
SALAMANDER_JAWS = Jaws((21, 24, 16), (8, -4), 13, (26, -7), 9.5, ((34, -10), (4, -11)))
SALAMANDER_POSES = {
    **breaths(
        Pose(
            (-36, 33),
            6.5,
            41.2,
            1,
            fore=(Paw(11), Paw(29)),
            hind=(Paw(-36), Paw(-18)),
            tail=(4, 32, 82, 138, 198),
        ),
        ART["salamander"],
    ),
    "charge": Pose(
        (-30, 31),
        47,
        66,
        0.84,
        fore=(Paw(23, -72, 28), Paw(34, -58, 42)),
        hind=(Paw(-33), Paw(-13)),
        tail=(-32, -4, 34, 84, 140),
        nod=4,
        crest=1.15,
        lean=8,
    ),
    "lunge": Pose(
        (-29, 50),
        2,
        20,
        0.86,
        fore=(Paw(37, -10, 19), Paw(52, 2, 23)),
        hind=(Paw(-53, -146, 31), Paw(-30, -122, 12)),
        tail=(24, 32, 48, 82, 132),
        nod=-3,
        jaws=22,
        crest=0.8,
        lean=54,
        air=True,
    ),
    "attack": Pose(
        (-28, 44),
        -19,
        28,
        1,
        fore=(Paw(27), Paw(46)),
        hind=(Paw(-37, -45), Paw(-14, -45)),
        tail=(62, 86, 112, 152, 205),
        nod=-4,
        jaws=64,
        crest=0.95,
        lean=16,
    ),
    "recover": Pose(
        (-41, 31),
        3,
        50,
        0.84,
        fore=(Paw(16), Paw(36)),
        hind=(Paw(-39), Paw(-20)),
        tail=(28, 52, 92, 138, 188),
        crest=0.85,
        lean=36,
    ),
    "hurt": Pose(
        (-34, 31),
        33,
        96,
        0.86,
        fore=(Paw(20, -70, 20), Paw(29, -56, 32)),
        hind=(Paw(-35), Paw(-15)),
        tail=(8, 60, 128, 198, 268),
        nod=-28,
        eyes="shut",
        teeth=True,
        crest=0.6,
        lean=66,
    ),
    "reel": Pose(
        (-34, 34),
        -4,
        14,
        0.95,
        fore=(Paw(0, -24), Paw(37)),
        hind=(Paw(-38), Paw(-20)),
        tail=(-22, 12, 56, 78, 52),
        nod=16,
        sink=(0, 5, 0, 0),
        eyes="one",
        crest=0.85,
        lean=40,
    ),
    "gather": Pose(
        (-32, 25),
        -2,
        24,
        0.7,
        fore=(Paw(15), Paw(32)),
        hind=(Paw(-30), Paw(-12)),
        tail=(-10, 20, 92, 172, 250),
        crest=0.66,
        lean=58,
        folded=True,
    ),
    "rage": Pose(
        (-36, 34),
        8,
        64,
        0.97,
        fore=(Paw(3), Paw(31)),
        hind=(Paw(-37), Paw(-19)),
        tail=(48, 66, 76, 82, 96),
        nod=-10,
        jaws=66,
        crest=1.3,
        lean=6,
    ),
}
SALAMANDER_POSES = between(
    SALAMANDER_POSES,
    {
        # low over its forefeet, and a bounce lower
        "ready": Pose(
            (-33, 35),
            -3,
            24,
            0.95,
            fore=(Paw(12), Paw(31)),
            hind=(Paw(-39, -24), Paw(-17)),
            tail=(26, 50, 92, 142, 200),
            crest=1.12,
            lean=14,
        ),
        "ready2": Pose(
            (-30, 30),
            -5,
            20,
            0.92,
            fore=(Paw(12), Paw(31)),
            hind=(Paw(-39, -36), Paw(-17)),
            tail=(26, 48, 86, 134, 192),
            trail=-3,
            crest=1.05,
            lean=20,
        ),
        # rearing, the far forefoot off the ground first
        "draw": Pose(
            (-33, 32),
            25,
            54,
            0.9,
            fore=(Paw(19, -46), Paw(35, -34, 20)),
            hind=(Paw(-34), Paw(-15)),
            tail=(-14, 14, 58, 110, 168),
            nod=2,
            crest=1.05,
            lean=18,
        ),
        # as far back as it goes, sat on the root of its tail
        "coil": Pose(
            (-33, 27),
            57,
            88,
            0.74,
            fore=(Paw(9, -82, 35), Paw(19, -70, 47)),
            hind=(Paw(-31), Paw(-11)),
            tail=(-24, 4, 50, 108, 166),
            nod=8,
            crest=1.24,
            lean=2,
        ),
        # the hind toes shoving off
        "push": Pose(
            (-28, 41),
            23,
            36,
            0.84,
            fore=(Paw(33, -36, 22), Paw(47, -24, 31)),
            hind=(Paw(-44, -50), Paw(-22, -44)),
            tail=(4, 18, 44, 84, 136),
            crest=0.95,
            lean=36,
        ),
        # coming down, the far forefoot first
        "swing": Pose(
            (-28, 51),
            -11,
            22,
            0.94,
            fore=(Paw(27, -20, 17), Paw(52, -12)),
            hind=(Paw(-46, -108, 20), Paw(-23, -92, 11)),
            tail=(44, 60, 82, 118, 168),
            nod=-3,
            jaws=44,
            crest=0.85,
            lean=38,
        ),
        # the bite carried on down
        "follow": Pose(
            (-31, 38),
            -13,
            10,
            0.96,
            fore=(Paw(25), Paw(45)),
            hind=(Paw(-38, -28), Paw(-17)),
            tail=(56, 82, 116, 160, 212),
            nod=6,
            jaws=26,
            crest=0.95,
            lean=8,
        ),
        # the near forefoot stepping back in
        "settle": Pose(
            (-37, 28),
            1,
            36,
            0.78,
            fore=(Paw(17, -28, 5), Paw(34)),
            hind=(Paw(-35), Paw(-16)),
            tail=(8, 34, 92, 154, 216),
            crest=0.76,
            lean=48,
        ),
        # sat back, the head already on its way over
        "flung": Pose(
            (-38, 27),
            31,
            76,
            0.88,
            fore=(Paw(15, -50), Paw(32, -40, 14)),
            hind=(Paw(-34), Paw(-15)),
            tail=(-12, 26, 82, 134, 176),
            nod=-12,
            eyes="shut",
            teeth=True,
            crest=0.72,
            lean=54,
        ),
        "blink": replace(SALAMANDER_POSES["idle"], eyes="shut"),
    },
)


def salamander(view: str, m: Moment) -> Figure:
    f = Figure(view)
    p = SALAMANDER_POSES[m.name]
    f.air = p.air
    fr = frame_of(p, SALAMANDER_TRUNK, SALAMANDER_NECK)
    on = fr.on(p.nod)
    (cx, cz), (bx, bz), (rx, rz) = fr.chest, fr.back, fr.rump
    a, z = spun((4, -8), fr.turn)
    c, d = spun((0, -4), fr.turn)
    legs(f, SALAMANDER, p, ((cx + a, cz + z), (rx + c, rz + d)))
    f.trunk(
        [
            (on(-6, -5), (14, 14, 13)),
            ((cx, 0, cz), (22, 22, 19)),
            ((bx, 0, bz), (20, 22, 16)),
            ((rx, 0, rz), (19, 20, 16)),
        ],
        joined=True,
    )
    a, z = spun((-8, 3), fr.turn)
    tail = tail_of(p, (rx + a, rz + z), SALAMANDER_TAIL)
    f.taper(tail, [33, 26, 18, 12, 7, 1], BODY, -2, True)

    def over(q: Point, a: float, z: float) -> Point:
        a, z = spun((a, z), fr.turn)
        return q[0] + a, q[1] + z

    crown, nape = on(3, 16), on(-15, 9)
    line = [
        (crown[0], crown[2]),
        (nape[0], nape[2]),
        over(fr.chest, -10, 20),
        over(fr.back, -2, 18),
        over(fr.rump, -4, 17),
        (0.6 * tail[0][0] + 0.4 * tail[1][0], 0.6 * tail[0][2] + 0.4 * tail[1][2] + 14),
    ]
    heights = [p.crest * h for h in (33, 28, 24, 21, 16, 12)]
    crest = ridge(line, heights, p.lean - 1.6 * p.trail, 5, 8)
    lie(f, crest, HAIR, 6)

    jaws(f, on, SALAMANDER_JAWS, p.jaws, p.teeth)
    eyes(f, p, on(8, 8), (on(2, 8), on(13.5, 7)))
    return f


# ---- the FLAME DRAKE

DRAKE_TRUNK, DRAKE_NECK = (45.0, 8.0), (27.0, 37.0)
DRAKE_TAIL = (14, 13, 11, 8)
DRAKE_JAWS = Jaws((20, 21, 17), (8, -5), 13, (27, -10), 8.5, ((34, -13), (6, -13)))
# the wing's arm and its three fingers
WING_BONES = (56.5, 72.7, 84.3, 75)
DRAKE_POSES = {
    **breaths(
        Pose(
            (-32, 42),
            10,
            53.9,
            1,
            fore=(Paw(13), Paw(31)),
            hind=(Paw(-33), Paw(-15)),
            tail=(-24, 8, 52, 92),
        ),
        ART["flameDrake"],
    ),
    "charge": Pose(
        (-36, 40),
        16,
        75,
        1.04,
        fore=(Paw(12), Paw(29)),
        hind=(Paw(-35), Paw(-16)),
        tail=(-14, 12, 48, 88),
        nod=4,
        bow=(-3, 30, 14),
        wings=Wings(92, (14, -20, -52)),
    ),
    "lunge": Pose(
        (-29, 45),
        5,
        22,
        0.86,
        fore=(Paw(46, -4, 18), Paw(56, 6, 24)),
        hind=(Paw(-49, -52), Paw(-27, -52)),
        tail=(14, 16, 16, 16),
        wings=Wings(38, (-4, -14, -24), 0.72),
    ),
    "attack": Pose(
        (-30, 45),
        0,
        26,
        0.96,
        fore=(Paw(6), Paw(44)),
        hind=(Paw(-37), Paw(-19)),
        tail=(8, 22, 52, 78),
        nod=-4,
        jaws=64,
        wings=Wings(95, (24, 3, -25)),
    ),
    "recover": Pose(
        (-38, 40),
        12,
        62,
        0.9,
        fore=(Paw(20), Paw(35)),
        hind=(Paw(-36), Paw(-17)),
        tail=(8, 26, 30, 4),
        nod=3,
        jaws=15,
        bow=(2, 24, 16),
        wings=Wings(72, (-16, -42, -64)),
    ),
    "hurt": Pose(
        (-36, 39),
        18,
        90,
        0.96,
        fore=(Paw(15), Paw(37, -48, 24)),
        hind=(Paw(-30), Paw(-12)),
        tail=(-36, -62, -138, -176),
        nod=-26,
        eyes="shut",
        teeth=True,
        wings=Wings(60, (-54, -70, -86), 0.88),
    ),
    "reel": Pose(
        (-32, 41),
        5,
        58,
        0.92,
        fore=(Paw(5), Paw(38)),
        hind=(Paw(-36), Paw(-18)),
        tail=(-38, -14, 8, -6),
        nod=14,
        eyes="one",
        wings=Wings(78, (0, -30, -60)),
    ),
    "gather": Pose(
        (-31, 31),
        1,
        30,
        0.7,
        fore=(Paw(17), Paw(33)),
        hind=(Paw(-28), Paw(-11)),
        tail=(-54, -18, 0, 4),
        wings=Wings(52, (-20, -27, -34), 0.74),
    ),
    "rage": Pose(
        (-34, 40),
        17,
        68,
        1.04,
        fore=(Paw(13), Paw(44, -14, 32)),
        hind=(Paw(-34), Paw(-15)),
        tail=(-4, 12, 46, 84),
        nod=-12,
        jaws=66,
        crest=2.6,
        lean=0,
        bow=(-4, 30, 15),
        wings=Wings(76, (20, -6, -36)),
    ),
}
DRAKE_POSES = between(
    DRAKE_POSES,
    {
        # the neck reaching for the hero, and a bounce lower
        "ready": Pose(
            (-29, 43),
            1,
            36,
            0.98,
            fore=(Paw(14), Paw(33)),
            hind=(Paw(-37, -24), Paw(-15)),
            tail=(-6, 22, 58, 88),
            wings=Wings(88, (-6, -34, -60)),
        ),
        "ready2": Pose(
            (-26, 38),
            -1,
            32,
            0.95,
            fore=(Paw(14), Paw(33)),
            hind=(Paw(-37, -36), Paw(-15)),
            tail=(-6, 20, 50, 76),
            trail=-3,
            wings=Wings(84, (-16, -43, -67)),
        ),
        # sat back as far as it goes, the wings at their highest
        "coil": Pose(
            (-39, 34),
            24,
            90,
            0.98,
            fore=(Paw(9, -26), Paw(27, -34, 16)),
            hind=(Paw(-35), Paw(-16)),
            tail=(-22, 2, 44, 92),
            nod=10,
            bow=(-7, 28, 14),
            wings=Wings(101, (32, -4, -40)),
        ),
        # the hind toes shoving off, the wings beating down
        "push": Pose(
            (-29, 45),
            13,
            46,
            0.92,
            fore=(Paw(29, -22, 9), Paw(44, -10, 18)),
            hind=(Paw(-43, -36), Paw(-22, -32)),
            tail=(0, 14, 32, 52),
            nod=2,
            bow=(3, 22, 17),
            wings=Wings(62, (6, -16, -38), 0.86),
        ),
        # coming down, the far forefoot first
        "swing": Pose(
            (-29, 48),
            -3,
            20,
            0.94,
            fore=(Paw(25, -18, 13), Paw(52, -10)),
            hind=(Paw(-45, -48), Paw(-24, -44)),
            tail=(12, 20, 34, 46),
            nod=-2,
            jaws=42,
            wings=Wings(66, (12, -4, -24), 0.86),
        ),
        # the bite carried on down, the wings behind it
        "follow": Pose(
            (-33, 42),
            -3,
            14,
            0.98,
            fore=(Paw(10), Paw(43)),
            hind=(Paw(-37), Paw(-18)),
            tail=(14, 34, 58, 72),
            nod=6,
            jaws=26,
            wings=Wings(90, (8, -14, -42)),
        ),
        "settle": Pose(
            (-35, 35),
            6,
            44,
            0.8,
            fore=(Paw(18, -26, 5), Paw(35)),
            hind=(Paw(-32), Paw(-14)),
            tail=(-22, 4, 16, 6),
            nod=2,
            wings=Wings(62, (-20, -36, -50), 0.86),
        ),
        # sat back, the head already on its way over
        "flung": Pose(
            (-39, 34),
            23,
            76,
            0.95,
            fore=(Paw(12, 10), Paw(37, -30, 12)),
            hind=(Paw(-31), Paw(-12)),
            tail=(-34, -36, -42, -30),
            nod=-10,
            eyes="shut",
            teeth=True,
            wings=Wings(74, (-28, -50, -74), 0.94),
        ),
        "blink": replace(DRAKE_POSES["idle"], eyes="shut"),
    },
)


def drake_wing(f: Figure, own: str, at: Point, p: Pose, far: bool) -> None:
    """A wing from its shoulder, in the plane of the body as the gait guide's is
    from the side."""
    out, w = OUTWARD[own] * 0.3, p.wings
    arm, *fingers = (w.long * long for long in WING_BONES)
    a, z = way(w.arm, arm)
    wrist = (at[0] + a, at[1] + z)
    tips = []
    for turn, long, wide in zip(w.fingers, fingers, (77, 60, 38), strict=True):
        a, z = way(turn, long)
        tips.append((wrist[0] + a, out * wide, wrist[1] + z + p.trail))
    f.wing(
        (at[0], out * 12, at[1]),
        (wrist[0], out * 44, wrist[1]),
        tips,
        (at[0] - 14, out * 12, at[1] - 8),
        dim(WING) if far else WING,
        -90 if far else -4,
        4,
    )


def flame_drake(view: str, m: Moment) -> Figure:
    f = Figure(view)
    p = DRAKE_POSES[m.name]
    f.air = p.air
    fr = frame_of(p, DRAKE_TRUNK, DRAKE_NECK)
    on = fr.on(p.nod)
    (cx, cz), (bx, bz), (rx, rz) = fr.chest, fr.back, fr.rump
    a, z = spun((1, -10), fr.turn)
    c, d = spun((0, -5), fr.turn)
    legs(f, DRAKE, p, ((cx + a, cz + z), (rx + c, rz + d)))
    neck = [((cx + p.bow[0], 0.0, cz + p.bow[1]), even(p.bow[2]))] if p.bow else []
    f.trunk(
        [
            (on(-8, -6), (19, 19, 18)),
            *neck,
            ((cx, 0, cz), (25, 26, 27)),
            ((bx, 0, bz), (21, 23, 21)),
            ((rx, 0, rz), (19, 23, 18)),
        ],
        joined=True,
    )
    a, z = spun((-17, 14), fr.turn)
    for own, far in (("L", False), ("R", True)):
        drake_wing(f, own, (cx + a + 13 * far, cz + z), p, far)
        by, out = 15.0 * far, OUTWARD[own]
        horn = [
            placed(fr.head, q, -p.nod, out * y)
            for q, y in (
                ((-7 + by, 14), 11),
                ((-18 + by, 29), 17),
                ((-33 + by, 42), 20),
            )
        ]
        f.taper(horn, [12, 9, 2], dim(HORN) if far else HORN, -30 if far else 24, True)
    frill = [(-7, 9), (-30, 13), (-18, 3), (-31, -2), (-16, -5), (-24, -14), (-6, -11)]
    f.shape([placed(fr.head, (a, 4 + z), -p.nod, 18) for a, z in frill], EAR, 14)

    nape, low = on(-20, 4), spun((-18, 22), fr.turn)
    line = [(nape[0], nape[2]), (cx + low[0], cz + low[1])]
    line.insert(1, ((line[0][0] + line[1][0]) / 2 - 1, (line[0][1] + line[1][1]) / 2))
    crest = ridge(line, [p.crest * h for h in (10, 11, 10)], p.lean + 8, 2, 9)
    lie(f, crest, HAIR, 4)

    snout = jaws(f, on, DRAKE_JAWS, p.jaws, p.teeth)
    f.ball(placed(snout, (4, 4), -p.nod), (1.8, 2, 1.6), LINE, 37, 0)
    eyes(f, p, on(8.4, 7.2), (on(3, 7), on(14, 6)))

    a, z = spun((-10, 0), fr.turn)
    tail = tail_of(p, (rx + a, rz + z), DRAKE_TAIL)
    f.taper(tail, [24, 18, 13, 9, 6], BODY, -2, True)
    # its arrowhead goes on where the tail ends
    turn = np.degrees(np.arctan2(tail[-1][2] - tail[-2][2], tail[-1][0] - tail[-2][0]))
    barbs = [(-3, 9), (15, 0), (-3, -9), (1, 0)]
    f.shape([placed(tail[-1], q, float(turn)) for q in barbs], HORN, 5)
    return f


# its second sheet's, the frames between (battle.py MOTION)
MOTIONS: dict[str, Callable[[], np.ndarray]] = {
    "wolf": lambda: motion_guide("wolf", wolf),
    "salamander": lambda: motion_guide("salamander", salamander),
    "flameDrake": lambda: motion_guide("flameDrake", flame_drake),
}
GUIDES: dict[str, Callable[[], np.ndarray]] = {
    "wolf": lambda: battle_guide("wolf", wolf),
    "salamander": lambda: battle_guide("salamander", salamander),
    "flameDrake": lambda: battle_guide("flameDrake", flame_drake),
}
