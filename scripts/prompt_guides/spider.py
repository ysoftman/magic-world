"""The pose guide of the SPIDER's map card: a grey dummy on eight legs, in the
twenty-eight poses of docs/sprite-prompts/cards/gaits/spider.js. Change the two
together.

It is laid out flat, a table a view, and not in the round as the other bodies:
eight legs that are only turned about hide one another, and a guide is counted
off, so each leg has its place on the picture where its knee and its tip show.
What moves them (`Step`) is the same in every view.

Measured on the received sheet (art-src/sheets/spider.png), by the standing
height: the abdomen 0.6 wide and 0.74 high, its top the figure's; the head 0.4;
a leg 0.12 thick with its outline, in a thigh, a shin and a claw; the legs'
span 1.4 from behind and 1.5 from the side, which is 1.5 here from every side.
"""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass, field, replace

import numpy as np

from .base import (
    BODY,
    FOOT,
    HAIR,
    HEAD,
    LIMB,
    LINE,
    OUTWARD,
    WHITE,
    Dummy,
    Figure,
    Moment,
    Point,
    curve,
    dim,
    foe_guide,
)

# x to the right and up from the line, px of the picture
Spot = tuple[float, float]


@dataclass(frozen=True)
class Leg:
    """Where a leg is on a picture that stands, and its size there."""

    root: Spot
    knee: Spot
    tip: Spot
    size: float
    dark: bool
    # how far its claw points outward or ahead, where it does not hang
    point: float = 0


# From the head back. From the front and from behind the legs of the picture's
# RIGHT, the others mirrored.
FRONT = [
    Leg((12, 40), (32, 53), (29, 0), 1.1, False),
    Leg((18, 46), (51, 68), (57, 11), 1.0, False),
    Leg((22, 54), (65, 86), (79, 28), 0.92, True),
    Leg((18, 72), (43, 101), (62, 46), 0.84, True),
]
BACK = [
    Leg((18, 72), (43, 101), (62, 46), 0.84, True),
    Leg((22, 60), (65, 86), (79, 28), 0.92, True),
    Leg((18, 46), (49, 63), (57, 11), 1.0, False),
    Leg((11, 34), (25, 49), (28, 0), 1.1, False),
]
# From the side it is turned a little to the viewer, as the design is: the far
# first two show ahead of the head and the near first behind it, so that no leg
# crosses the face. The far third and fourth keep clear of the near tips on
# either side in every column.
NEAR = [
    Leg((0, 40), (-3, 64), (-16, 0), 1.0, False),
    Leg((4, 40), (21, 71), (16, 0), 1.04, False),
    Leg((9, 42), (46, 71), (48, 0), 1.04, False),
    Leg((14, 46), (67, 75), (80, 1), 1.0, False),
]
# The near first in the crawl. Where it stands it would go over the small eye as
# it reaches, and with its knee ahead of its root its shin leans over the cheek:
# so it goes from a little farther back, less far, its knee hardly moving.
NEAR_FIRST = Leg((0, 40), (2, 64), (-13, 0), 1.0, False)
FAR = [
    Leg((-22, 48), (-71, 77), (-83, 13), 0.9, True),
    Leg((-18, 54), (-47, 90), (-60, 15), 0.88, True),
    Leg((-10, 54), (-22, 95), (-4, 15), 0.88, True),
    Leg((10, 50), (58, 93), (70, 13), 0.88, True),
]


@dataclass(frozen=True)
class Step:
    """What a leg does: how far forward of its place it is (1: as far as it
    reaches, -1: as far as it is left), how high its tip is, and how much it is
    drawn in to the body."""

    ahead: float = 0
    up: float = 0
    tuck: float = 0


# The cycle of one set of four, from the column in which it reaches: on the
# ground from the second to the fifth, a third of its way back a column.
ROUND = [
    Step(0.5, 36),
    Step(1),
    Step(1 / 3),
    Step(-1 / 3),
    Step(-1),
    Step(-0.55, 12, 1),
]
# how high the body is, by phase of a step (reach, set down, carry)
BOB = {"step": -2.0, "weight": -6.0, "passing": 0.0}


def step_of(m: Moment, own: str, nth: int) -> Step:
    if not m.beat:
        return Step()
    # its own left first and third with its right second and fourth
    first = (own == "L") == (nth % 2 == 0)
    return ROUND[(m.beat - 1 + (0 if first else 3)) % 6]


@dataclass
class Body:
    """The body of a picture: moved by (`x`, `up`) and tilted by `tilt`
    degrees (its head up) about where the hind legs hold it."""

    x: float = 0
    up: float = 0
    tilt: float = 0
    about: Spot = (30, 40)

    def at(self, p: Spot) -> Spot:
        c, s = np.cos(np.radians(self.tilt)), np.sin(np.radians(self.tilt))
        x, y = p[0] - self.about[0], p[1] - self.about[1]
        return (
            float(self.about[0] + x * c + y * s + self.x),
            float(self.about[1] - x * s + y * c + self.up),
        )


@dataclass
class Look:
    """What a standing side view does otherwise."""

    body: Body = field(default_factory=Body)
    eyes: str = "open"
    fangs: float = 0
    # knee and tip of a leg that leaves its place
    near: dict[int, tuple[Spot, Spot]] = field(default_factory=dict)
    far: dict[int, tuple[Spot, Spot]] = field(default_factory=dict)


LOOKS = {
    "stand": Look(),
    "breath": Look(Body(up=-6)),
    "blink": Look(eyes="shut"),
    "notice": Look(Body(up=1, tilt=3), "wide", far={0: ((-74, 94), (-91, 40))}),
    "alert": Look(
        Body(up=6, tilt=17),
        "wide",
        1,
        near={0: ((-12, 116), (-42, 148))},
        far={0: ((-54, 118), (-84, 138)), 3: ((63, 97), (70, 13))},
    ),
    "alert2": Look(
        Body(x=-10, up=-9, tilt=-7),
        "wide",
        0.4,
        near={
            # down behind the head, its claw alone forward under the chin
            0: ((-8, 54), (-37, 0)),
            2: ((36, 80), (34, 0)),
            3: ((58, 86), (60, 1)),
        },
        far={
            0: ((-78, 54), (-93, 13)),
            1: ((-54, 84), (-73, 14)),
            3: ((46, 98), (48, 14)),
        },
    ),
}


def paint_leg(d: Dummy, own: str, leg: Leg) -> None:
    """Thigh, shin and claw, each outlined, so that its joints are seen."""

    def flat(p: Spot) -> Point:
        return p[0], -p[1]

    root, knee, tip = np.array(leg.root), np.array(leg.knee), np.array(leg.tip)
    # the claw hangs from a shin that goes on outward and turns in at its end
    shin = tip - knee
    bow = np.sign(knee[0] - root[0]) or 1.0
    ankle = knee + 0.62 * shin + np.array([4.5 * bow, 0.0])
    tip = tip + np.array([leg.point, 0.25 * abs(leg.point)])
    ink, claw = LIMB[own][int(leg.dark)], FOOT[own][int(leg.dark)]
    n = leg.size
    d.taper([flat(leg.root), flat(leg.knee)], [7 * n, 9 * n], ink)
    ankle_ = (float(ankle[0]), float(ankle[1]))
    middle = (ankle + tip) / 2 + np.array([1.8 * bow, 0.0])
    hook = curve(
        [ankle_, (float(middle[0]), float(middle[1])), (float(tip[0]), float(tip[1]))],
        False,
        5,
    )
    widths = [float(w) for w in np.linspace(7.2 * n, 1.6, len(hook))]
    d.taper([flat((p[0], p[1])) for p in hook], widths, claw)
    d.taper([flat(leg.knee), flat(ankle_)], [9.6 * n, 7.6 * n], ink)


def moved(leg: Leg, step: Step, view: str, nth: int, body: Body) -> Leg:
    """A leg of a table that takes that step under that body."""
    (kx, ky), (tx, ty) = leg.knee, leg.tip
    root = body.at(leg.root)
    lift, size = step.up, leg.size
    # the claw of a leg that reaches points where it goes
    reaching = step.up > 0 and step.ahead > 0
    point = 0.0
    if view == "side":
        stride = 8.0 if nth == 0 or (leg.dark and nth == 1) else 11.0
        knee = 1.0 if nth == 0 and not leg.dark else 0.55 * stride
        tx, kx = tx - stride * step.ahead, kx - knee * step.ahead
        if leg.dark and nth > 1:
            # it would go up out of sight behind the belly
            lift *= 0.22
        if reaching:
            # the first two keep off the face and off each other
            point = -9.0 if nth > 1 or leg.dark == (nth == 0) else -3.0
            lift *= 0.75 if nth == 0 and not leg.dark else 1
    else:
        # forward is toward the viewer from the front and away from behind
        near = step.ahead * (1 if view == "front" else -1)
        ty, ky = ty - 9 * near, ky - 4 * near
        # a leg swings about its root, so its tip goes round the body
        swing = [-3, -1, 1, 3][nth] * step.ahead
        tx, kx = tx + swing, kx + swing / 2
        size *= 1 + 0.12 * near
        farthest = nth == (3 if view == "front" else 0)
        if reaching and farthest:
            # hung in the gap beside the abdomen, or its tip would run into
            # the knee of the next leg and the two read as one
            tx, ty, lift = tx - 9, ty + (11 if view == "front" else 0), lift + 7
        elif reaching:
            point = 1.0 if view == "front" and nth == 0 else 5.0
            lift += 8 if view == "front" else 0
    ty, ky = ty + lift, ky + 0.5 * lift
    if view != "side" or not leg.dark:
        tx += (root[0] - tx) * 0.16 * step.tuck
    kx, ky = kx + body.x * 0.4, ky + 0.5 * body.up
    return replace(leg, root=root, knee=(kx, ky), tip=(tx, ty), size=size, point=point)


# the hourglass on the abdomen, from its middle
MARK = [(-11, 25), (11, 25), (3.5, 12), (11, -2), (-11, -2), (-3.5, 12)]


def abdomen(d: Dummy, at: Spot, rx: float, ry: float, mark: Spot, high: float) -> None:
    d.oval((at[0], -at[1]), rx, ry, BODY)
    points = [(at[0] + mark[0] + x, -(at[1] + mark[1] + high * y)) for x, y in MARK]
    d.shape(points, dim(BODY, 0.84), 0)


def head(d: Dummy, at: Spot, side: bool, look: Look) -> None:
    """The head, its tufts, eyes and fangs."""
    x, y = at[0], -at[1]
    turn = np.radians(-look.body.tilt)

    def on(p: Spot) -> Point:
        c, s = float(np.cos(turn)), float(np.sin(turn))
        return x + p[0] * c - p[1] * s, y - p[0] * s - p[1] * c

    tufts = [(-6.0, 1.0), (10.0, 1.0)] if side else [(-12.0, -1.0), (12.0, 1.0)]
    for at_, way in tufts:
        d.shape([on((at_ - 5, 15)), on((at_ + 4 * way, 25)), on((at_ + 5, 15))], HAIR)
    fangs = [-13.0, 2.0] if side else [-8.0, 8.0]
    for n, at_ in enumerate(fangs):
        out = (-1 if n == 0 else 1) * 4 * look.fangs
        hook = [on((at_, -14)), on((at_ + out, -21)), on((at_ + 0.4 * out, -29))]
        d.taper([(p[0], p[1]) for p in curve([*hook], False, 4)], TOOTH, WHITE, 2)
    d.oval((x, y), 22, 20.5, HEAD)
    big = [(-13.0, -3.0), (2.0, -3.0)] if side else [(-9.0, -3.0), (9.0, -3.0)]
    small = [(13.0, 4.0)] if side else [(-17.0, 6.0), (17.0, 6.0)]
    for (ex, ey), r in [*((p, 5.4) for p in big), *((p, 2.6) for p in small)]:
        px, py = on((ex, ey))
        if look.eyes == "shut":
            dip = 2.5 if r > 3 else 0
            d.stroke([(px - r, py), (px, py + dip), (px + r, py)], 2.5)
        elif look.eyes == "wide" and r > 3:
            d.oval((px, py), r + 1.2, r + 2.4, WHITE, 2)
            d.oval((px, py), 2.8, 3.6, LINE, 0)
        else:
            d.oval((px, py), r, 1.2 * r, LINE, 0)


TOOTH = [float(w) for w in np.linspace(7, 1.4, 9)]


def spider(view: str, m: Moment) -> Figure:
    f = Figure(view)
    look = LOOKS.get(m.name, LOOKS["stand"])
    body = Body(up=BOB[m.phase]) if m.beat else look.body
    legs: list[tuple[str, int, Leg]] = []
    for own in "LR":
        table = {"front": FRONT, "back": BACK}.get(view, NEAR if own == "L" else FAR)
        put = (look.near if own == "L" else look.far) if view == "side" else {}
        # which side of the picture it is on
        way = OUTWARD[own] * (1 if view == "front" else -1)
        if view == "side" and own == "L" and m.beat:
            table = [NEAR_FIRST, *table[1:]]
        for nth, stood in enumerate(table):
            leg = moved(stood, step_of(m, own, nth), view, nth, body)
            if nth in put:
                knee, tip = put[nth]
                leg = replace(leg, knee=knee, tip=tip)
            if m.name == "breath":
                # the knees give outward
                (kx, ky), out = leg.knee, 3 if leg.knee[0] > leg.root[0] else -3
                leg = replace(leg, knee=(kx + out, ky))
            if view != "side" and way < 0:
                leg = replace(
                    leg,
                    root=(-leg.root[0], leg.root[1]),
                    knee=(-leg.knee[0], leg.knee[1]),
                    tip=(-leg.tip[0], leg.tip[1]),
                    point=-leg.point,
                )
            legs.append((own, nth, leg))
    # the lowest tip of the picture on the line
    low = min(leg.tip[1] for _, _, leg in legs)

    for own, nth, leg in legs:
        leg = replace(leg, tip=(leg.tip[0], leg.tip[1] - low))
        order = {"front": -nth, "back": nth}.get(view, [0, 3, 2, 1][nth])
        depth = (-50 if leg.dark and view == "side" else 0) + float(order)
        # over the abdomen (at -2.5 from the front, 2.5 from behind) or under it
        f.paint(depth, lambda d, own=own, leg=leg: paint_leg(d, own, leg))
    if view == "front":
        up = body.up
        f.paint(-2.5, lambda d: abdomen(d, (0, 69 + up), 34, 40.5, (0, 6), 0.62))
        f.paint(-2.4, lambda d: d.oval((0, -(48 + up)), 27, 17, BODY))
        f.paint(1, lambda d: head(d, (0, 45 + up), False, look))
    elif view == "back":
        at = (0.0, 69 + body.up)
        f.paint(2.5, lambda d: abdomen(d, at, 34, 40.5, (0, 4), 1))
    else:
        rear, chest = body.at((20, 69)), body.at((-10, 45))
        f.paint(-12, lambda d: abdomen(d, rear, 35.5, 40.5, (3, 2), 1))
        f.paint(-11, lambda d: d.oval((chest[0], -chest[1]), 25, 16.5, BODY))
        f.paint(-10, lambda d: head(d, body.at((-36, 47)), True, look))
    return f


GUIDES: dict[str, Callable[[], np.ndarray]] = {
    "spider": lambda: foe_guide("spider", spider)
}
