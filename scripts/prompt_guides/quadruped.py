"""The gait guides of the foes on four legs: the WOLF, the SALAMANDER and the
FLAME DRAKE (docs/sprite-prompts/refs/gait-<id>.png).

The legs are one trot for the three (`legs`), as its lines are
(docs/sprite-prompts/cards/gaits/quadruped.js: the same twenty-eight poses, so
change them together); a `Build` says how long, thick and splayed they are, and
each foe's own function puts its body, head and tail on them. The builds are
read off the received sheets (art-src/sheets, `idle` and `back`) at the size the
cards ask for, so a unit here is about a px of the guide.

Two things are bent for the picture's sake. The pair of legs farther from the
viewer stands a little wider than it does from the side (`Build.peek`), or it
would be hidden behind the nearer pair from the front and from behind. And there
a foot that comes nearer is lower on the picture, which would lift the body off
the line with it: the body is let down as much (`Stance.level`), so it sinks and
rises with the steps as it does from the side.

From behind that is so of the SALAMANDER alone, whose elbows do stand out. The
other two carry their legs under them, and a foreleg beside the rump reads as an
arm there: the first WOLF map sheet came with a wolf upright on two legs in all
of row 2, its forelegs held out. Theirs show between the hind feet (`tucked`).
"""

from __future__ import annotations

from collections.abc import Callable, Sequence
from dataclasses import dataclass, replace

import numpy as np

from .base import (
    BODY,
    EAR,
    HAIR,
    HEAD,
    HORN,
    OUTWARD,
    TILT,
    WING,
    Colour,
    Figure,
    Joint,
    Moment,
    Point,
    bent,
    dim,
    foe_guide,
)

NOSE = (84, 78, 74)


@dataclass(frozen=True)
class Girdle:
    """A pair of legs: how far forward its joint is, how high, how far out the
    joint and the foot are, the bone's length, the way it bends (1: forward) and
    how thick it is at the joint, the bend and the ankle."""

    x: float
    top: float
    out: float
    foot_out: float
    bone: float
    way: int
    widths: tuple[float, float, float]
    # how far its foot reaches ahead of the joint, and is left behind it. The
    # fore one is left less far and the hind one reaches less far than they
    # go the other way: so the two that meet under the belly do not cross
    ahead: float
    behind: float
    # how far behind it is once off the ground, the body having gone on, and
    # how far ahead when it swings past, folded: far enough for a far leg to
    # come out from behind the near one, or a short-legged foe shows three
    trail: float
    swing: float
    # how far out the foot is while it swings past, if nearer than it stands
    folded: float | None = None


@dataclass(frozen=True)
class Build:
    fore: Girdle
    hind: Girdle
    # a foot: from the ankle to the toe, behind the ankle, how high, how wide
    foot: tuple[float, float, float, float]
    claws: bool
    # how high a folded leg holds its foot
    fold: float
    # how far the bend of a leg stands out from the body
    elbow: float
    # how much wider the farther pair stands from the front and from behind
    peek: float
    # from the side, for a low belly and the near legs not to hide a far foot in
    # the air: the share of its lift it has, how much farther back a forefoot is
    low: float
    clear: float


def tucked(b: Build, thin: tuple[float, float, float], folded: float) -> Build:
    """The legs from behind of a body that has them under it: the forefeet small
    and dark between the hind feet, which stand wider for it, nothing of a
    foreleg beside the rump. `thin`: how thick the forelegs are there; `folded`:
    a hind foot off the ground stays under the hip, or it hangs beside it as a
    hand does. The hind feet stand as wide as the whole did with the forelegs
    beside them: `foe_guide` puts every back view in its cell by that."""
    return replace(
        b,
        fore=replace(b.fore, out=10, foot_out=12, widths=thin),
        hind=replace(b.hind, out=21, foot_out=30, folded=folded),
        peek=0,
    )


@dataclass(frozen=True)
class Stance:
    """How the body is carried in a moment: the chest and the rump let down by
    so much, all of it moved forward, the head from there, the tail up."""

    chest: float = 0
    rump: float = 0
    x: float = 0
    head: Point = (0, 0)
    tail: float = 0
    # what the slope of the picture would lift it by
    level: float = 0


STANCES = {
    "stand": Stance(),
    "blink": Stance(),
    "step": Stance(3, 3),
    "weight": Stance(6, 6),
    "passing": Stance(),
    "breath": Stance(5, 4, head=(0, -1)),
    "notice": Stance(0, 0, head=(-2, 7), tail=2),
    "alert": Stance(-3, 0, head=(-5, 13), tail=9),
    "alert2": Stance(12, 4, -7, head=(9, -14), tail=-3),
}


def leads(own: str, fore: bool, m: Moment) -> bool:
    """Whether a leg is of the leading pair: a foreleg and the hind leg across."""
    return (own == m.lead) == fore


def tread(b: Build, own: str, fore: bool, m: Moment) -> tuple[float, float, float]:
    """A foot: how far forward of its joint, how far off the ground, its toe up."""
    leading = leads(own, fore, m)
    g = b.fore if fore else b.hind
    if m.phase == "step":
        return (g.ahead, 0, 14) if leading else (-g.behind, 0, -40)
    if m.phase == "weight":
        lift = 0.5 * b.fold
        return (0.3 * g.ahead * fore, 0, 0) if leading else (-g.trail, lift, -58)
    if m.phase == "passing":
        return (0, 0, 0) if leading else (g.swing, b.fold, -38)
    if m.name == "notice" and fore and own == "L":
        return 0.35 * g.ahead, 0.85 * b.fold, -34
    if m.name == "alert" and fore:
        return (0.1 if own == "L" else 0.3) * g.ahead, 0, 0
    if m.name == "alert2":
        return (0.62 * g.ahead, 0, 0) if fore else (-0.5 * g.behind, 0, -30)
    return 0, 0, 0


def ankle_up(b: Build, lift: float, toe: float) -> float:
    """How high the ankle is, for the lowest of the foot to be `lift` up."""
    long, heel, high, _ = b.foot
    c, s = np.cos(np.radians(toe)), np.sin(np.radians(toe))
    return float(high * c + (heel * s if toe > 0 else -long * s) + lift)


def stance_of(b: Build, view: str, m: Moment) -> Stance:
    s = STANCES[m.phase]
    if view == "side":
        return s
    # the nearer pair's foot that stands lowest on the picture
    fore, way = view == "front", 1 if view == "front" else -1
    down = [
        way * x for x, lift, _ in (tread(b, own, fore, m) for own in "LR") if not lift
    ]
    return replace(s, level=TILT * max(down))


def legs(f: Figure, m: Moment, b: Build, s: Stance) -> None:
    long, heel, high, wide = b.foot
    for own in "LR":
        out = OUTWARD[own]
        for fore, g in ((True, b.fore), (False, b.hind)):
            nearer = f.view == "side" or fore == (f.view == "front")
            aside = 0 if nearer else b.peek
            step, lift, toe = tread(b, own, fore, m)
            if f.view == "side" and own == "R" and lift:
                lift *= b.low
                step -= b.clear if fore and m.phase == "weight" else 0
            sole = f.view == "back" and not fore and toe < 0
            if sole:
                # steeper than it is, for the whole sole to be seen
                toe = -62 if m.phase == "step" else -72
            # from the side the far feet show beside the near ones that stand
            still = not m.beat or m.phase == "passing"
            by = f.aside(own, 0.62 * long) if still else f.aside(own, 2)
            passes = m.phase == "passing" and lift > 0 and g.folded is not None
            ankle = (
                g.x + step + by,
                out * ((g.folded if passes else g.foot_out) + aside),
                ankle_up(b, lift, toe),
            )
            root = (
                g.x + s.x + 0.6 * by,
                out * (g.out + aside),
                g.top - (s.chest if fore else s.rump) - s.level,
            )
            knee = bent(root, ankle, g.bone, g.way)
            if f.view == "front" and fore and lift and step < 0:
                # a knee bent forward comes down before the foot that hangs
                # behind it: held up, for the toes to show under it
                knee = (knee[0], knee[1], max(knee[2], ankle[2] - 1))
            knee = (knee[0], knee[1] + out * b.elbow * (1 if nearer else 0.4), knee[2])
            thin = 1.0 if nearer else 0.84
            leading = leads(own, fore, m)
            under = not nearer
            if f.view == "front" and fore:
                under = not leading and m.phase in ("step", "weight")
            elif f.view == "back" and not fore:
                under = leading and m.phase == "step"
            dark = own == "R" if f.view == "side" else under
            # out from under the body, or over it
            over = 2.0 if f.view == "side" else (-70.0 if under else 4.0)
            # and a foot nearer than where it stands is larger than the px of
            # depth alone would have it
            swell = 0.0 if f.view == "side" else f.depth((step, 0, 0))
            swell = 1 + (0.008 if swell > 0 else 0.004) * swell
            f.member(own, [root, knee, ankle], [thin * w for w in g.widths], over, dark)
            f.foot(
                ankle,
                own,
                toe,
                long,
                wide=wide * swell,
                heel=heel,
                high=high,
                dark=dark,
                toes=3,
                claws=b.claws,
                over=over + (40 if sole else 1),
            )


def look_of(m: Moment) -> str:
    return {"blink": "shut", "alert": "wide"}.get(m.name, "open")


def ragged(
    tips: Sequence[Point], notches: Sequence[Point], base: Sequence[Point]
) -> list[Point]:
    """The outline of a mane or a crest: a tip, a notch, a tip ..., then its
    base back to the first."""
    out: list[Point] = []
    for n, tip in enumerate(tips):
        out.append(tip)
        if n < len(notches):
            out.append(notches[n])
    return [*out, *base]


def both(half: Sequence[Point]) -> list[Point]:
    """An outline from its right half, from the top down."""
    return [*half] + [(-x, y) for x, y in reversed(half) if x]


def skull(
    f: Figure,
    head: Joint,
    radii: Joint,
    jaw: Joint,
    r: float,
    snout: Joint,
    tip: float,
) -> None:
    """A head, from the side with its muzzle in one outline (from the front
    the muzzle points at the viewer, a ball on the face)."""
    parts = [(head, radii)]
    if f.view == "side":
        parts += [(jaw, (r, r, r)), (snout, (tip, tip, tip))]
    f.trunk(parts, HEAD, 30 + f.depth(head), True)


def carried(tail: Sequence[Joint], x: float, up: float) -> list[Joint]:
    """A tail moved with the rump it hangs from."""
    return [(a + x, y, z + up) for a, y, z in tail]


def flat_piece(
    f: Figure, at: Joint, points: Sequence[Point], colour: Colour, over: float
) -> None:
    """A piece on the body's middle plane, as the side sees it: its corners
    forward of `at` and up from it."""
    f.shape([(at[0] + a, at[1], at[2] + z) for a, z in points], colour, over)


# ---- the WOLF: a shaggy head with tall ears and a long muzzle on a short
# body, thin legs, a bushy tail held out behind

WOLF = Build(
    fore=Girdle(15, 48, 14, 16, 20.5, 1, (25, 20, 17), 25, 10, 14, 10),
    hind=Girdle(-35, 46, 15, 17, 20.5, -1, (31, 21, 16), 14, 26, 28, 9),
    foot=(18, 7, 13, 23),
    claws=False,
    fold=17,
    elbow=0,
    peek=15,
    low=0.6,
    clear=4,
)
WOLF_BEHIND = tucked(WOLF, (18, 16, 14), 24)


# its mane round the head from the front and from behind, in tufts that hang
MANE: list[Point] = [
    (0, -22),
    (19, -22),
    (28, -12),
    (41, -8),
    (35, 1),
    (46, 11),
    (37, 15),
    (41, 26),
    (29, 25),
    (26, 35),
    (14, 34),
    (0, 52),
]


def wolf(view: str, m: Moment) -> Figure:
    f = Figure(view)
    s = stance_of(WOLF, view, m)
    legs(f, m, WOLF_BEHIND if view == "back" else WOLF, s)
    front, rear = -s.chest - s.level, -s.rump - s.level
    head = (37 + s.x + s.head[0], 0.0, 83 + front + s.head[1])
    hx, _, hz = head
    f.trunk(
        [
            ((hx - 8, 0, hz - 6), (20, 20, 19)),
            ((13 + s.x, 0, 52 + front), (26, 25, 27)),
            ((-11 + s.x, 0, 50 + (front + rear) / 2), (22, 23, 23)),
            ((-34 + s.x, 0, 50 + rear), (21, 24, 22)),
        ],
        joined=True,
    )
    for own in "LR":
        out, by = OUTWARD[own], f.aside(own, 19)
        far = own == "R" and view == "side"
        up = 7 if view == "side" and not far else 0
        ear: list[Joint] = [
            (hx + 1 + by, out * 5, hz + 17 + up),
            (hx - 14 + by, out * 23, hz + 38 + up),
            (hx - 18 + by, out * 23, hz + 6 + up),
        ]
        over = {"front": 0, "back": 0, "side": -30 if far else 24}[view]
        f.shape(ear, dim(EAR) if far else EAR, over)
        if view != "back" and not far:
            x, y, z = (sum(p[i] for p in ear) / 3 for i in range(3))
            inner = [
                (x + 0.5 * (p[0] - x), y + 0.5 * (p[1] - y), z + 0.5 * (p[2] - z))
                for p in ear
            ]
            f.shape(inner, dim(EAR), over + 1, 0)
    if view == "side":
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
        # the head sinks onto the chest: the fur under it is pushed together
        push = 1 + min(0.0, s.head[1]) / 45
        tips = [(x, z * push if z < 0 else z) for x, z in tips]
        notches = [(x, z * push if z < 0 else z) for x, z in notches]
        flat_piece(f, head, ragged(tips, notches, base), HAIR, 14)
    elif view == "front":
        f.plate(head, both(MANE), HAIR, -8)
    else:
        f.plate(head, both([(0.92 * x, y) for x, y in MANE]), HAIR, 90)
    if view != "back":
        snout = (hx + 30, 0.0, hz - 12)
        skull(f, head, (23, 25, 21), (hx + 10, 0, hz - 7), 13.5, snout, 6.5)
        if view == "side":
            f.ball((snout[0] + 5, 0, snout[2] + 4), (4, 4, 3.5), NOSE, 36)
            mouth = [
                f.flat((snout[0] + 3, 0, snout[2] - 2)),
                f.flat((hx + 13, 0, hz - 15)),
            ]
            f.paint(37, lambda d: d.stroke(mouth, 2))
        else:
            f.ball((snout[0], 0, snout[2] + 5), (10, 11, 9), HEAD, 34)
            f.ball((snout[0], 0, snout[2] + 10), (4, 5, 3.5), NOSE, 36)
        f.face(head, 24, look_of(m), 0.48, 0.44, 0.16, 0.72, 40)
    if view == "side":
        tail: list[Joint] = [
            (-44, 0, 61),
            (-54, 0, 66 + 0.4 * s.tail),
            (-64, 0, 69 + s.tail),
            (-72, 0, 72 + 1.4 * s.tail),
            (-83, 0, 79 + 1.8 * s.tail),
        ]
        f.taper(carried(tail, s.x, rear), [15, 26, 28, 19, 2], BODY, -2, True)
    elif view == "back":
        # up and out over the hip, so that both hind legs are seen
        tail = [
            (-46, -4, 60),
            (-58, -20, 69),
            (-62, -38, 73),
            (-64, -54, 68),
            (-66, -75, 53),
        ]
        f.taper(carried(tail, 0, rear), [11, 19, 25, 21, 2], BODY, 20, True)
    return f


# ---- the SALAMANDER: a low body with its belly near the ground, short legs
# with the elbows out, a jagged crest from the head to the tail, which curls

SALAMANDER = Build(
    fore=Girdle(12, 30, 19, 25, 13, -1, (17, 14, 12), 23, 11, 16, 9),
    hind=Girdle(-36, 29, 20, 27, 13, 1, (22, 16, 13), 14, 25, 30, 15),
    foot=(16, 5, 8, 21),
    claws=True,
    fold=11,
    elbow=9,
    peek=13,
    low=0.35,
    clear=6,
)


def salamander(view: str, m: Moment) -> Figure:
    f = Figure(view)
    s = stance_of(SALAMANDER, view, m)
    # so low that it cannot sink as far as the others
    s = replace(s, chest=0.75 * s.chest, rump=0.75 * s.rump)
    legs(f, m, SALAMANDER, s)
    front, rear = -s.chest - s.level, -s.rump - s.level
    head = (40 + s.x + s.head[0], 0.0, 66 + front + s.head[1])
    hx, _, hz = head
    f.trunk(
        [
            ((hx - 6, 0, hz - 5), (14, 14, 13)),
            ((8 + s.x, 0, 38 + front), (22, 22, 19)),
            ((-14 + s.x, 0, 34 + (front + rear) / 2), (20, 22, 16)),
            ((-36 + s.x, 0, 33 + rear), (19, 20, 16)),
        ],
        joined=True,
    )
    if view == "side":
        tips = [(-10, 44), (-32, 37), (-48, 24), (-62, 8), (-76, -6), (-91, -13)]
        notches = [(-15, 26), (-29, 20), (-42, 6), (-55, -7), (-68, -17)]
        base = [(-78, -24), (-52, -24), (-20, -2), (8, 14)]
        # its one end goes with the head, the other with the rump
        moved = []
        for a, z in ragged(tips, notches, base):
            t = min(1.0, max(0.0, -a / 78))
            moved.append((a - s.head[0] * t, z + (rear - front - s.head[1]) * t))
        flat_piece(f, head, moved, HAIR, 6)
    elif view == "front":
        tips = [(-29, 1), (-27, -24), (-13, -34), (0, -47), (13, -34), (27, -24)]
        notches = [(-22, -9), (-15, -20), (-6, -27), (6, -27), (15, -20), (22, -9)]
        f.plate(head, ragged([*tips, (29, 1)], notches, [(0, 12)]), HAIR, -8)
    else:
        tips = [(-29, 1), (-26, -24), (0, -44), (26, -24), (29, 1), (0, 44)]
        notches = [(-21, -8), (-13, -20), (13, -20), (21, -8), (12, 14), (-12, 14)]
        f.plate((hx, 0, hz), ragged(tips, notches, []), HAIR, 90)
    if view != "back":
        snout = (hx + 26, 0.0, hz - 7)
        skull(f, head, (21, 24, 16), (hx + 8, 0, hz - 4), 13, snout, 9.5)
        if view == "side":
            mouth = [(snout[0] + 8, snout[2] - 3), (hx + 4, hz - 11)]
            line = [f.flat((x, 0, z)) for x, z in mouth]
            f.paint(37, lambda d: d.stroke(line, 2))
        else:
            f.ball((snout[0], 0, snout[2] + 2), (10, 20, 8), HEAD, 34)
            x, y = f.flat((snout[0], 0, snout[2] - 1))
            f.paint(
                90,
                lambda d: d.stroke([(x - 18, y - 2), (x, y + 2), (x + 18, y - 2)], 2),
            )
            for by in (-5, 5):
                f.ball((snout[0], by, snout[2] + 6), (2, 2, 1.6), NOSE, 40, 0)
        f.face(head, 21, look_of(m), 0.74, 0.38, 0.38, 0.68, 40)
    if view == "side":
        up = s.tail
        tail: list[Joint] = [
            (-44, 0, 36),
            (-62, 0, 35 + 0.3 * up),
            (-77, 0, 41 + 0.6 * up),
            (-81, 0, 57 + up),
            (-71, 0, 68 + up),
            (-60, 0, 66 + up),
        ]
        f.taper(carried(tail, s.x, rear), [33, 26, 18, 12, 7, 1], BODY, -2, True)
    elif view == "back":
        tail = [
            (-40, 0, 49),
            (-52, -22, 58),
            (-58, -44, 58),
            (-60, -60, 69),
            (-60, -55, 85),
            (-60, -44, 86),
        ]
        f.taper(carried(tail, 0, rear), [27, 22, 16, 11, 7, 1], BODY, 20, True)
    return f


# ---- the FLAME DRAKE: a horned head on a thick neck, wings half folded over
# the back, thick legs, a tail with a pointed tip

DRAKE = Build(
    fore=Girdle(14, 40, 16, 18, 17, -1, (25, 21, 18), 24, 11, 16, 9),
    hind=Girdle(-32, 37, 17, 19, 16, 1, (28, 21, 18), 14, 25, 30, 12),
    foot=(16, 6, 9, 22),
    claws=True,
    fold=15,
    elbow=2,
    peek=14,
    low=0.3,
    clear=9,
)
# its folded foot nearer yet, out from under the tail
DRAKE_BEHIND = tucked(DRAKE, (20, 17, 15), 20)


def drake_wing(f: Figure, own: str, at: Point, spread: float, far: bool) -> None:
    """A wing half folded: up from the shoulder to the wrist, its fingers down
    and back from there. `spread`: 1 half open."""
    # from the side nearly in one plane, or the near one would hang lower
    out = OUTWARD[own] * (0.3 if f.view == "side" else 1)

    def on(back: float, wide: float, up: float) -> Joint:
        return at[0] - back, out * wide, at[1] + up

    f.wing(
        on(0, 12, 64),
        on(13, 44, 119 + 7 * spread),
        [
            on(73, 77, 78 + 22 * spread),
            on(56, 60, 47 + 16 * spread),
            on(30, 38, 46 + 6 * spread),
        ],
        on(14, 12, 56),
        dim(WING) if far else WING,
        {"front": -60, "back": 0, "side": -90 if far else -4}[f.view],
        4,
    )


def flame_drake(view: str, m: Moment) -> Figure:
    f = Figure(view)
    s = stance_of(DRAKE, view, m)
    legs(f, m, DRAKE_BEHIND if view == "back" else DRAKE, s)
    front, rear = -s.chest - s.level, -s.rump - s.level
    head = (40 + s.x + s.head[0], 0.0, 87 + front + s.head[1])
    hx, _, hz = head
    f.trunk(
        [
            ((hx - 8, 0, hz - 6), (19, 19, 18)),
            ((13 + s.x, 0, 50 + front), (25, 26, 27)),
            ((-10 + s.x, 0, 45 + (front + rear) / 2), (21, 23, 21)),
            ((-32 + s.x, 0, 42 + rear), (19, 23, 18)),
        ],
        joined=True,
    )
    # the wings are half open the moment it has seen someone
    spread = {"alert": 1.0, "notice": 0.25}.get(m.name, 0.0)
    for own in "LR":
        by, far = f.aside(own, 13), own == "R" and view == "side"
        drake_wing(f, own, (-4 + s.x + by, front), spread, far)
    for own in "LR":
        out, by = OUTWARD[own], f.aside(own, 15)
        far = own == "R" and view == "side"
        horn: list[Joint] = [
            (hx - 7 + by, out * 11, hz + 14),
            (hx - 18 + by, out * 17, hz + 29),
            (hx - 33 + by, out * 20, hz + 42),
        ]
        over = {"front": 0, "back": 60, "side": -30 if far else 24}[view]
        f.taper(horn, [12, 9, 2], dim(HORN) if far else HORN, over, True)
        if far:
            continue
        # the frill at the cheek, swept back too
        frill = [
            (-7, 9),
            (-30, 13),
            (-18, 3),
            (-31, -2),
            (-16, -5),
            (-24, -14),
            (-6, -11),
        ]
        if view == "side":
            f.shape([(hx + a, 18, hz + 4 + z) for a, z in frill], EAR, 14)
        else:
            f.shape([(hx - 8, -out * (a - 9), hz + z) for a, z in frill], EAR, -6)
    if view == "side":
        tips = [(-26, -4), (-34, -19), (-42, -31)]
        notches = [(-22, -14), (-30, -27)]
        flat_piece(f, head, ragged(tips, notches, [(-30, -38), (-14, -12)]), HAIR, 4)
    elif view == "back":
        for n in range(6):
            y, r = -12 + 13 * n, 4 + 0.7 * n
            f.plate(head, [(-r, y - r), (0, y + 1.4 * r), (r, y - r)], HAIR, 92 + n)
    if view != "back":
        snout = (hx + 27, 0.0, hz - 10)
        skull(f, head, (20, 21, 17), (hx + 8, 0, hz - 5), 13, snout, 8.5)
        if view == "side":
            f.ball((snout[0] + 4, 0, snout[2] + 4), (1.8, 2, 1.6), NOSE, 37, 0)
            mouth = [(snout[0] + 7, snout[2] - 3), (hx + 6, hz - 13)]
            line = [f.flat((a, 0, b)) for a, b in mouth]
            f.paint(37, lambda d: d.stroke(line, 2))
        else:
            f.ball((snout[0], 0, snout[2] + 3), (10, 13, 8.5), HEAD, 34)
            a, b = f.flat((snout[0], 0, snout[2]))
            f.paint(
                90,
                lambda d: d.stroke([(a - 11, b - 1), (a, b + 2), (a + 11, b - 1)], 2),
            )
            for by in (-5, 5):
                f.ball((snout[0], by, snout[2] + 8), (2, 2, 1.8), NOSE, 40, 0)
        f.face(head, 20, look_of(m), 0.55, 0.42, 0.36, 0.68, 40)
    else:
        f.ball(head, (20, 21, 17), HEAD, 60)
    if view != "front":
        up = s.tail
        if view == "side":
            tail: list[Joint] = [
                (-42, 0, 42),
                (-58, 0, 36 + 0.3 * up),
                (-73, 0, 40 + 0.6 * up),
                (-80, 0, 51 + up),
            ]
        else:
            # over the hip and down past the legs, its end up again under the
            # wing: lower over the leg it would hide a foot that is folded up
            tail = [
                (-40, -2, 54),
                (-50, -24, 51),
                (-56, -46, 40),
                (-58, -61, 33),
                (-58, -71, 39),
            ]
        widths: list[float] = [24, 16, 10, 6] if view == "side" else [19, 15, 11, 8, 6]
        tail = carried(tail, s.x if view == "side" else 0, rear)
        f.taper(tail, widths, BODY, -2 if view == "side" else 20, True)
        point: list[Point] = [(-9, 2), (0, -15), (9, 2), (0, -2)]
        f.plate(tail[-1], point, HORN, 5 if view == "side" else 40)
    return f


GUIDES: dict[str, Callable[[], np.ndarray]] = {
    "wolf": lambda: foe_guide("wolf", wolf),
    "salamander": lambda: foe_guide("salamander", salamander),
    "flameDrake": lambda: foe_guide("flameDrake", flame_drake),
}
