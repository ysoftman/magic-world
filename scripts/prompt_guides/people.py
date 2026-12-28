"""The people's walk guides: a dummy on the walk sheets' layout, IMAGE 2 of every
walk card (docs/sprite-prompts/cards/walk.js, whose WALK_ROWS says the same
poses in words)."""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass, field
from functools import partial

import cv2
import numpy as np

from .base import (
    BODY,
    CLOTH,
    COLS,
    FINE,
    FOOT,
    GROUND,
    HAIR,
    HEAD,
    HEIGHT,
    LID,
    LIMB,
    LINE,
    PAPER,
    ROWS,
    WHITE,
    WIDTH,
    WOOD,
    Colour,
    Dummy,
    Point,
    curve,
    dim,
    knee_of,
    lit,
)

# The three pictures of a step: "step" (the leading foot out in front),
# "weight" (it takes the body, which is at its lowest) and "passing" (the
# other foot goes by it, the body at its highest). A cycle is the three with
# the left foot leading and the three with the right. y is down, 0 the feet
# line; the hips' height carries the body and the head.
PHASES = ["step", "weight", "passing"]
HIP = {"stand": -51, "step": -48, "weight": -45, "passing": -51}
# From the side, x forward: the leading ankle, how far its toe is up (degrees,
# down where less than 0), the other ankle and its toe; the arms' swing.
SIDE: dict[str, tuple[Point, float, Point, float, float]] = {
    "step": ((30, -14), 18, (-28, -26), -42, 44),
    "weight": ((13, -12), 0, (-34, -36), -62, 24),
    "passing": ((-4, -12), 0, (0, -30), -24, 4),
}
# From the front and the back, x out from the middle on the leg's own side of
# the picture: an ankle, the foot's size and the knee; the leading leg, then
# the other. What is nearer the viewer is lower and larger.
FRONT: dict[str, tuple[tuple[Point, float, Point], tuple[Point, float, Point]]] = {
    "step": (((10, -15), 1.2, (14, -32)), ((15, -27), 0.8, (14, -36))),
    "weight": (((8, -13), 1.1, (18, -28)), ((14, -35), 0.7, (14, -39))),
    "passing": (((4, -12), 1.0, (9, -31)), ((16, -29), 0.95, (18, -46))),
}
BACK: dict[str, tuple[tuple[Point, float, Point], tuple[Point, float, Point]]] = {
    "step": (((12, -24), 0.85, (13, -35)), ((13, -18), 1.1, (14, -34))),
    "weight": (((8, -13), 0.95, (17, -28)), ((16, -31), 1.0, (15, -40))),
    "passing": (((4, -12), 1.0, (9, -31)), ((16, -33), 0.85, (15, -42))),
}
SWING = {"stand": 0.0, "step": 1.0, "weight": 0.55, "passing": 0.0}


@dataclass(frozen=True)
class Cell:
    """One picture of the walk to dress: `view` "front", "back" or "side" (to
    the right), `lead` the picture's side of the leg that leads (1 the right;
    0 from the side). `eyes`: how each is, by its side of the picture (`eye`),
    and `gaze`, how far they are turned (stand.py). `lifelike`: with a waist, a
    face in outline and fingers (people_ways.py)."""

    d: Dummy
    view: str
    phase: str
    lead: int = 0
    eyes: tuple[str, str] = ("open", "open")
    gaze: Point = (0, 0)
    # by its name alone: stand.py's Stance puts a field of its own after these
    lifelike: bool = field(default=False, kw_only=True)

    def waist(self, half: float) -> float:
        """Half the width of what goes round the waist."""
        return half * 0.85 if self.lifelike else half

    def up(self, points: list[Point]) -> list[Point]:
        """Points given from the hips, y down, brought to the feet line."""
        return [(x, HIP[self.phase] + y) for x, y in points]

    def blob(self, points: list[Point], colour: Colour) -> None:
        self.d.blob(self.up(points), colour)

    def both(self, half: list[Point], colour: Colour) -> None:
        """A shape alike on both sides, by its right half from the top down."""
        left = [(-x, y) for x, y in reversed(half) if x]
        self.blob([*half, *left], colour)

    def oval(self, p: Point, rx: float, ry: float, colour: Colour) -> None:
        self.d.oval(self.up([p])[0], rx, ry, colour)

    def fold(self, points: list[Point], wide: float = 2, colour: Colour = LINE) -> None:
        """A plain line, smooth through its points."""
        smooth = curve([*self.up(points)], False)
        self.d.stroke([(p[0], p[1]) for p in smooth], wide, colour)

    def band(self, points: list[Point], wide: float, colour: Colour) -> None:
        """An outlined strip: a belt, a strap, a trim."""
        smooth = curve([*self.up(points)], False)
        self.d.limb([(p[0], p[1]) for p in smooth], wide, colour)


class Person:
    """What a dummy wears and holds: nothing, as the hero's. The others put on
    theirs a layer at a time, and the walk under it stays the same."""

    # It holds a thing: in its right hand (from the front on the picture's
    # left), from the side in the far one. Where that hand is from the hips.
    grip: Point | None = None
    grip_side: Point = (52, -32)
    # its gown hides the knee that is lifted toward the viewer
    gown = False
    # its cloak lies over the arms, and the head over the cloak
    cloaked = False
    # how far out a hand swings back beside a pack, which is in its way
    pack: float = 0
    # Its cape covers the back and the arms from behind, and the hands show past
    # its edges alone: how far out one hangs and one swings back (0: no cape)
    past: tuple[float, float] = (0, 0)
    # its cape hangs over both arms from the front too, open in the middle: the
    # hands show inside its edges
    draped = False
    # How far its pictures stand from the middle of their columns (front, back,
    # side), where a thing held out would come too near the canvas edge
    aside: tuple[float, float, float] = (0, 0, 0)

    def under(self, c: Cell) -> None:
        """Behind the legs and the body (from the side: the far arm is behind
        it): a cape seen from the front, a pack, the inside of a gown."""

    def body(self, c: Cell) -> None:
        """Over the legs."""
        half = [(-22, -50), (22, -50), (23, 2), (-23, 2)]
        if c.view != "side":
            half = [(-29, -50), (29, -50), (27, 3), (-27, 3)]
        c.d.shape(c.up([(float(x), float(y)) for x, y in half]), BODY)

    def head(self, c: Cell) -> None:
        if c.view == "side":
            c.oval((4, -96), 53, 50, HEAD)
            c.oval((52, -84), 7, 6, HEAD)
            c.d.oval(c.up([(34, -92)])[0], 5, 10, LINE, 0)
            return
        c.oval((0, -96), 57, 50, HEAD)
        if c.view == "front":
            for x in (-20, 20):
                c.d.oval(c.up([(x, -88)])[0], 6, 10, LINE, 0)

    def back(self, c: Cell) -> None:
        """On the back, over an arm that hangs and under the near one: long
        hair, a pack (not from the front)."""

    def sleeve(self, c: Cell, own: str, arm: list[Point]) -> None:
        """Over an arm (its shoulder, elbow and hand), under the hand."""

    def glove(self, c: Cell, own: str, arm: list[Point], r: float) -> None:
        """Over a hand that holds nothing."""

    def mantle(self, c: Cell) -> None:
        """Over the arms' shoulders."""

    def thing(self, c: Cell, x: float, y: float) -> None:
        """What it holds, by where the hand is, from the hips."""


BARE = Person()


def fist(
    d: Dummy, arm: list[Point], r: float, ink: Colour, thumb: int, rim: float = 2.5
) -> None:
    """A hand loosely closed at the end of an arm (its elbow and hand), its
    fingers on from there. `thumb`: the side of the picture it is on for an arm
    that hangs (1 the right), 0 where it is hidden."""
    (ax, ay), (x, y) = arm[-2:]
    long = float(np.hypot(x - ax, y - ay))
    u, v = (x - ax) / long, (y - ay) / long

    def on(down: float, out: float) -> Point:
        return x + r * (down * u + out * v), y + r * (down * v - out * u)

    half = [(-0.95, 0.55), (-0.3, 0.86), (0.45, 0.92), (0.98, 0.62)]
    edge = [*half, (1.06, 0.0), *((down, -out) for down, out in reversed(half))]
    d.blob([on(*p) for p in edge], ink, rim)
    for out in (-0.44, 0.0, 0.44):
        d.stroke([on(1.04 - abs(out) * 0.2, out), on(0.3, out * 0.95)], 1.8)
    if thumb:
        ends = [on(-0.45, thumb * 0.7), on(0.3, thumb * 0.8)]
        d.taper(ends, [0.6 * r, 0.5 * r], ink, 1.4)


def grip(d: Dummy, hand: Point, r: float, ink: Colour, out: int) -> None:
    """A hand closed round an upright thing: four fingers one over the other,
    their knuckles to the `out` side of the picture."""
    x, y = hand
    half = [(0.55, -1.1), (0.95, -0.7), (1.0, 0.0), (0.92, 0.75), (0.5, 1.1)]
    edge = [*half, *((-a, b) for a, b in reversed(half))]
    d.blob([(x + r * a, y + r * b) for a, b in edge], ink, 2.5)
    for low in (-0.55, 0.0, 0.55):
        d.stroke([(x + out * r * a, y + r * low) for a in (0.95, -0.35)], 1.8)


def from_side(
    d: Dummy,
    near: str,
    phase: str,
    lead: str,
    who: Person = BARE,
    *,
    lifelike: bool = False,
) -> None:
    """Seen from the side, walking to the right (the dummy's `way` mirrors
    it): `near` the side of its own toward the viewer, `lead` the leading."""
    hip = HIP[phase]
    far = "L" if near == "R" else "R"
    c = Cell(d, "side", phase, lifelike=lifelike)

    def leg(own: str) -> None:
        behind = int(own == far)
        ankle, toe = ((9.0 if behind else -7.0), -12.0), 0.0
        if phase != "stand":
            first, up, second, down, _ = SIDE[phase]
            ankle, toe = (first, up) if own == lead else (second, down)
        top = np.array([2.0 if behind else -2.0, hip + 2.0])
        knee = knee_of(top, np.array(ankle), 19)
        d.limb([(top[0], top[1]), (knee[0], knee[1]), ankle], 17, LIMB[own][behind])
        c, s = np.cos(np.radians(toe)), np.sin(np.radians(toe))
        sole = [(-10, -7), (10, -7), (12, 2), (26, 4), (26, 12), (-11, 12)]
        d.shape(
            [(ankle[0] + x * c + y * s, ankle[1] - x * s + y * c) for x, y in sole],
            FOOT[own][behind],
        )

    def arm(own: str) -> None:
        # an arm goes with the other side's leg
        behind = int(own == far)
        swing = 0.0 if phase == "stand" else SIDE[phase][4]
        turn = np.radians(-swing if own == lead else swing)
        shoulder = (6.0 if behind else -4.0, hip - 40.0)
        elbow = (shoulder[0] + 20 * np.sin(turn), shoulder[1] + 20 * np.cos(turn))
        turn += np.radians(28 if turn > 0 else 14)
        hand = (elbow[0] + 18 * np.sin(turn), elbow[1] + 18 * np.cos(turn))
        holds = who.grip is not None and own == far
        if holds:
            # that arm stays: only the body's rise and fall moves it
            x, y = who.grip_side
            hand = (x, hip + y)
            elbow = ((shoulder[0] + x) / 2, hip - 24.0)
        d.limb([shoulder, elbow, hand], 14, LIMB[own][behind])
        who.sleeve(c, own, [shoulder, elbow, hand])
        if holds:
            who.thing(c, *who.grip_side)
        if not lifelike:
            d.oval(hand, 9.5, 9.5, LIMB[own][behind], 2.5)
        elif holds:
            grip(d, hand, 9.5, LIMB[own][behind], 1)
        else:
            fist(d, [elbow, hand], 9.5, LIMB[own][behind], 1)
        if not holds:
            who.glove(c, own, [shoulder, elbow, hand], 9.5)

    arm(far)
    who.under(c)
    leg(far)
    leg(near)
    who.body(c)
    if not who.cloaked:
        who.head(c)
    who.back(c)
    arm(near)
    who.mantle(c)
    if who.cloaked:
        who.head(c)


def from_front(
    d: Dummy,
    back: bool,
    phase: str,
    lead: str,
    who: Person = BARE,
    *,
    lifelike: bool = False,
) -> None:
    """Seen from the front (its left limbs on the picture's right) or, with
    `back`, from behind (its left limbs on the picture's left)."""
    hip = HIP[phase]
    trail = "L" if lead == "R" else "R"
    side = {"L": -1 if back else 1, "R": 1 if back else -1}
    c = Cell(d, "back" if back else "front", phase, side[lead], lifelike=lifelike)

    def leg(
        own: str, pose: tuple[Point, float, Point], behind: int, sole: bool
    ) -> None:
        (ax, ay), size, (kx, ky) = pose
        s = side[own]
        ankle = (s * ax, ay)
        d.limb([(s * 14, hip + 2), (s * kx, ky), ankle], 18 * size, LIMB[own][behind])
        ink = FOOT[own][behind]
        if sole:
            # its heel up: the sole faces the viewer
            d.oval((ankle[0], ay + 3), 12 * size, 15 * size, ink, 2.5)
            d.oval((ankle[0], ay + 3), 6.5 * size, 9 * size, dim(ink, 0.55), 0)
            return
        top, low = ay - 8 * size, ay + 12 * size
        d.shape(
            [
                (ankle[0] - 12 * size, top),
                (ankle[0] + 12 * size, top),
                (ankle[0] + 15 * size, low),
                (ankle[0] - 15 * size, low),
            ],
            ink,
        )
        if not back and not behind:
            # its toe toward the viewer
            d.oval((ankle[0], ay + 7 * size), 12.5 * size, 6 * size, lit(ink), 2.5)

    def arm(own: str, swing: float) -> None:
        # `swing`: forward, the way it walks, over 0. Forward is toward the
        # viewer from the front and away from it from behind.
        s, m = side[own], abs(swing)
        near = swing != 0 and (swing > 0) != back
        away = swing != 0 and not near
        shoulder = (s * 29.0, hip - 40.0)
        if near:
            elbow, hand = (
                (s * (38 - 2 * m), hip - 22.0),
                (s * max(38 - 16 * m, who.pack * back), hip - 20.0),
            )
            r = 10 + 2.5 * m
        elif away:
            elbow, hand = (
                (s * (39 + 2 * m), hip - 24.0),
                (s * (40 + m), hip - 9 - 5 * m),
            )
            r = 9 - m
        else:
            elbow, hand, r = (s * 38.0, hip - 22.0), (s * 39.0, hip - 5.0), 9.5
        if back and who.past[0] and not away:
            hand = (s * who.past[int(near)], hand[1])
        elif who.draped and not back:
            # nearer the middle, where the cape is open, and clear of the clasp
            # and of a lifted knee
            x, y = 27 - 2 * m, hand[1] - 7 * (phase == "passing")
            if near:
                x, y = 27 - 11 * m, hip - 16.0
            elbow, hand = (s * 36.0, elbow[1]), (s * x, y)
        d.limb([shoulder, elbow, hand], 14, LIMB[own][int(away)])
        who.sleeve(c, own, [shoulder, elbow, hand])
        if lifelike:
            # one that comes toward the viewer is seen from its knuckles, as if
            # it hung
            root = (hand[0] + s * 4, hand[1] - 9) if near else elbow
            fist(d, [root, hand], r, LIMB[own][int(away)], 0 if back else -s)
        else:
            d.oval(hand, r, r, LIMB[own][int(away)], 2.5)
        who.glove(c, own, [shoulder, elbow, hand], r)

    def holding(at: Point, limb: bool) -> None:
        # the arm that holds stays: only the body's rise and fall moves it. Its
        # hand is before the body, so from behind it is the farthest of all.
        s, ink = side["R"], LIMB["R"][int(back)]
        hand = (s * abs(at[0]), hip + at[1])
        if limb:
            points = [(s * 29.0, hip - 40.0), (s * 43.0, hip - 24.0), hand]
            d.limb(points, 14, ink)
            who.sleeve(c, "R", points)
        if back or not limb:
            who.thing(c, hand[0], at[1])
            if lifelike:
                grip(d, hand, 9.5, ink, s)
            else:
                d.oval(hand, 9.5, 9.5, ink, 2.5)

    if who.grip and back:
        holding(who.grip, True)
    who.under(c)
    swings = {lead: -SWING[phase], trail: SWING[phase]}
    if who.grip:
        del swings["R"]
    behind = [own for own in swings if swings[own] and (swings[own] > 0) == back]
    # An arm under a cape is drawn before the cape: from behind that is the
    # body's to draw, from the front the mantle's
    covered = back and bool(who.past[0])
    if not who.draped or back:
        for own in behind:
            arm(own, swings[own])
    if phase == "stand":
        for own in "LR":
            leg(own, ((16, -12), 1, (15, -30)), 0, False)
    elif back:
        first, second = BACK[phase]
        # the foot in front is the farther one; the other shows its sole
        leg(lead, first, int(phase == "step"), False)
        leg(trail, second, int(phase == "passing"), True)
    elif phase == "passing":
        # the lifted knee is in front of the leg it goes by
        first, second = FRONT[phase]
        leg(lead, first, 0, False)
        leg(trail, second, 0, False)
    else:
        first, second = FRONT[phase]
        leg(trail, second, 1, False)
        leg(lead, first, 0, False)
    front = sorted((own for own in swings if own not in behind), key=swings.__getitem__)
    if covered:
        for own in front:
            arm(own, swings[own])
        front = []
    lifted = phase == "passing" and not back and not who.gown
    if lifted and lifelike:
        # the knee under what is worn over it, not a ball before it
        x = side[trail] * 16
        d.taper([(x, hip), (x, hip + 9)], [19, 21], LIMB[trail][0], 2.5)
    who.body(c)
    if lifted and not lifelike:
        d.oval((side[trail] * 16, hip + 8), 11, 11, LIMB[trail][0], 2.5)
    if not who.cloaked:
        who.head(c)
    if who.grip and not back:
        holding(who.grip, True)
    if who.draped and not back:
        for own in behind:
            arm(own, swings[own])
    hang = [own for own in front if not swings[own]]
    for own in hang:
        arm(own, 0)
    if back:
        who.back(c)
    for own in front:
        if own not in hang:
            arm(own, swings[own])
    who.mantle(c)
    if who.cloaked:
        who.head(c)
    if who.grip and not back:
        holding(who.grip, False)


def walk(who: Person = BARE) -> np.ndarray:
    """The dummy's walk on the walk sheets' layout: a row a way (toward the
    camera, away from it, to the right, to the left), each a stand and six.
    Its left foot leads the first step, but in the last row, which is the
    third mirrored, as the game mirrors a side: the far leg leads in both."""
    canvas = np.full((HEIGHT * FINE, WIDTH * FINE, 3), PAPER, np.uint8)
    for row in range(ROWS):
        way = -1 if row == 3 else 1
        for col in range(COLS):
            phase = "stand" if col == 0 else PHASES[(col - 1) % 3]
            first = "R" if row == 3 else "L"
            lead = first if col <= 3 else ("L" if first == "R" else "R")
            x = WIDTH / COLS * (col + 0.5) + way * who.aside[min(row, 2)]
            d = Dummy(canvas, x, GROUND[row], way)
            if row < 2:
                from_front(d, row == 1, phase, lead, who)
            else:
                from_side(d, "R" if row == 2 else "L", phase, lead, who)
    return cv2.resize(canvas, (WIDTH, HEIGHT), interpolation=cv2.INTER_AREA)


# ---- the clothes. All greys and grey browns, so that no colour is read off
# them. Heights are from the hips (y down, the top of a stand's head at -146),
# hems from the ground: a body sinks and rises, its hem stays.
DARK: Colour = (124, 122, 122)
CLOTH_DARK: Colour = dim(CLOTH)
PALE: Colour = (238, 238, 238)
METAL: Colour = (206, 194, 182)

# how far a hem from the side goes out and up over the legs under it, behind
# and before: (out, up), and up in the middle
SIDE_HEM: dict[str, tuple[Point, float, Point]] = {
    "stand": ((0, 0), 0, (0, 0)),
    "step": ((7, 15), 1, (11, 8)),
    "weight": ((6, 20), 5, (5, 2)),
    "passing": ((0, 2), 7, (6, 11)),
}


def hem(c: Cell, low: float) -> Callable[[float], float]:
    """The height of a hem `low` px over the ground, by x, from the front or
    from behind. A foot in front pushes it up and is whole under it, one that
    is behind or lifted shows under it for the most part."""
    ups: list[tuple[float, float, float]] = []
    if c.phase != "stand":
        pose = (BACK if c.view == "back" else FRONT)[c.phase]
        for nth, ((x, y), size, _) in enumerate(pose):
            hides = (6 if nth else 5) if c.view == "back" else (2 if nth else 8)
            ups.append((c.lead * (-x if nth else x), hides * size - y, 15 * size + 10))

    def height(x: float) -> float:
        most = low
        for middle, up, half in ups:
            t = min(max(1 - abs(x - middle) / half, 0) * 2.2, 1)
            most = max(most, low + (up - low) * t * t * (3 - 2 * t))
        return -most

    return height


def skirt(
    c: Cell, side: list[Point], wide: float, low: float, colour: Colour
) -> list[Point]:
    """A skirt, robe or cloak from the front or from behind, by its right side
    from the top down (from the hips) to its hem, `wide` px out. Its hem's
    line, from the right to the left."""
    height = hem(c, low)
    right = curve([*c.up(side), (wide, height(wide))], False)
    line: list[Point] = [(x, height(x)) for x in np.linspace(wide, -wide, 49)]
    left = [(-x, y) for x, y in reversed(right)]
    c.d.shape([*((p[0], p[1]) for p in right[:-1]), *line, *left[1:]], colour)
    return line


def lining(c: Cell, wide: float, low: float) -> None:
    """The far side of a skirt seen inside it, where its hem is pushed up."""
    x, y = wide * 0.72, -low - 7
    c.d.shape([(-x, y - 18), (x, y - 18), (x, y), (-x, y)], DARK)


def panel(
    c: Cell, line: list[Point], top: list[Point], wide: float, up: float, colour: Colour
) -> None:
    """The front of a robe or an apron: from `top` (its right side, from the
    hips) down to `up` px over the hem `line`, `wide` px out."""
    edge = [(x, y - up) for x, y in line if abs(x) <= wide]
    right = c.up(top)
    c.d.shape([*right, *edge, *((-x, y) for x, y in reversed(right))], colour)


def side_hem(c: Cell, back: float, front: float, low: float) -> list[Point]:
    """A skirt's hem from the side, from the front to the back of it."""
    (out, up), middle, (out_front, up_front) = SIDE_HEM[c.phase]
    # a tunic's, over the knees, is not in the feet's way
    part = min((50 - low) / 30, 1)
    up, middle, up_front = up * part, middle * part, up_front * part
    knots: list[tuple[float, ...]] = [
        (front + out_front, -low - up_front),
        ((front * 2 + back) / 3, -low - (up_front + middle) / 2),
        ((front + back * 2) / 3, -low - (up + middle) / 2),
        (back - out, -low - up),
    ]
    return [(p[0], p[1]) for p in curve(knots, False)]


def side_skirt(
    c: Cell,
    front: list[Point],
    back: list[Point],
    line: list[Point],
    colour: Colour,
) -> None:
    """A skirt from the side: its front and its back from the top down, to the
    ends of the hem's `line`."""
    a = curve([*c.up(front), line[0]], False)
    b = curve([*c.up(back), line[-1]], False)
    c.d.shape(
        [
            *((p[0], p[1]) for p in a[:-1]),
            *line,
            *((p[0], p[1]) for p in reversed(b[:-1])),
        ],
        colour,
    )


def cape(c: Cell, top: list[Point], wide: float, low: float, colour: Colour) -> None:
    """A cape's far side seen from the front, behind the legs: as wide on one
    side as on the other, and the same in every column."""
    right = [*c.up(top), (wide, -low)]
    middle = [(wide * 0.5, -low - 3.0), (0.0, -low), (-wide * 0.5, -low - 3.0)]
    left = [(-x, y) for x, y in reversed(right)]
    c.d.shape([*right, *middle, *left], colour)


def side_cape(
    c: Cell, top: list[Point], tail: float, low: float, colour: Colour
) -> None:
    """A cape from the side, behind the back: by its outer edge from the top
    down to its tail, `tail` px behind the middle."""
    outer = curve([*c.up(top), (-tail, -low)], False)
    inner = [(-tail * 0.6, -low + 3.0), (-14.0, -low - 2.0), c.up([(-8, -46)])[0]]
    c.d.shape([*((p[0], p[1]) for p in outer), *inner], colour)


def face(c: Cell, y: float = -85, rx: float = 38, ry: float = 34) -> None:
    c.oval((0, y), rx, ry, HEAD)


def eye(c: Cell, p: Point, rx: float, ry: float, nth: int = 0) -> None:
    """The one on the picture's left, or the `nth` 1: "open", "half" (its lid
    half down), "shut" or "smile" (shut, its line arched)."""
    look = c.eyes[nth]
    if look == "open":
        c.d.oval(c.up([(p[0] + c.gaze[0], p[1] + c.gaze[1])])[0], rx, ry, LINE, 0)
        return
    if look == "half":
        turn = np.linspace(0, np.pi, 13)
        low = [(p[0] + rx * np.cos(t), p[1] + ry * np.sin(t)) for t in turn]
        c.d.shape(c.up([(float(x), float(y)) for x, y in low]), LINE, 0)
        c.fold([(p[0] - rx - 3, p[1] + 1), (p[0], p[1]), (p[0] + rx + 3, p[1] + 1)], 3)
        return
    way = -1 if look == "smile" else 1
    # from the side shorter and farther back, clear of the nose
    size, back = (0.7, 2) if c.view == "side" else (1, 0)
    lid = [(p[0] - back + x * size, p[1] + 4 + way * y * size) for x, y in LID]
    c.fold(lid, 3)


def eyes(c: Cell, y: float = -82, apart: float = 17) -> None:
    for nth, x in enumerate((-apart, apart)):
        eye(c, (x, y), 5, 9, nth)


def profile(c: Cell, x: float = 12, y: float = -84, rx: float = 33, ry: float = 33):
    """A face from the side, its nose and its near eye."""
    if c.lifelike:
        # the nose a small point in the outline, its slope from above
        ring = [(a, 0.0) for a in np.arange(40, 331, 15)]
        nose = [(-20, 0.2), (-6, 1.6), (9, 4.2), (17, 3.4), (24, 0.4)]
        edge: list[Point] = []
        for a, more in [*nose, *ring]:
            t = np.radians(a)
            edge.append((float(x + (rx + more) * np.cos(t)), float(y + ry * np.sin(t))))
        c.blob(edge, HEAD)
    else:
        c.oval((x, y), rx, ry, HEAD)
        c.oval((x + rx - 1, y + 9), 5, 4.5, HEAD)
    eye(c, (x + rx - 15, y + 2), 4.5, 9)


def cuff(c: Cell, arm: list[Point], colour: Colour, wide: float = 17) -> None:
    """The end of a sleeve, above the hand."""
    _, (ax, ay), (bx, by) = arm
    ends = [(ax + (bx - ax) * t, ay + (by - ay) * t) for t in (0.3, 0.55)]
    c.d.limb(ends, wide, colour)


def torso(c: Cell, colour: Colour, low: float = 3) -> None:
    if c.lifelike:
        # round at the shoulders, in at the belt and out again over the hips
        if c.view == "side":
            front: list[Point] = [(8, -51), (20, -46), (23, -34), (19, -10), (22, low)]
            back: list[Point] = [(-21, low), (-18, -10), (-22, -32), (-19, -46)]
            c.blob([*front, *back, (-8, -51)], colour)
            return
        right = [(24, -51), (30, -44), (29, -30), (24, -10), (28, low)]
        c.both([(0, -51), *right, (0, low + 1)], colour)
        return
    half = [(-22, -50), (22, -50), (23, low), (-23, low)]
    if c.view != "side":
        half = [(-29, -50), (29, -50), (28, low), (-28, low)]
    c.d.shape(c.up([(float(x), float(y)) for x, y in half]), colour)


def bottle(c: Cell, x: float, y: float) -> None:
    """A small corked bottle, upright over the hand at (x, y)."""
    c.d.shape(
        c.up([(x - 4, y - 38), (x + 4, y - 38), (x + 4, y - 30), (x - 4, y - 30)]), WOOD
    )
    c.d.shape(
        c.up([(x - 4, y - 31), (x + 4, y - 31), (x + 5, y - 20), (x - 5, y - 20)]),
        WHITE,
    )
    c.oval((x, y - 14), 11, 11, WHITE)
    c.d.shape(
        c.up([(x - 10, y - 14), (x + 10, y - 14), (x + 6, y - 6), (x - 6, y - 6)]),
        HAIR,
        0,
    )


class Elder(Person):
    """A robe to the ankles, long hair, a beard and a staff."""

    grip, grip_side = (57, -30), (64, -32)
    gown = True
    aside = (12, -12, -18)

    def under(self, c: Cell) -> None:
        if c.view == "side":
            return
        lining(c, 43, 18)
        if c.view == "front":
            self.hair(c)

    def hair(self, c: Cell) -> None:
        c.both(
            [(0, -146), (22, -146), (40, -135), (48, -116), (46, -100), (53, -86)]
            + [(47, -76), (52, -58), (40, -46), (20, -50)],
            HAIR,
        )

    def body(self, c: Cell) -> None:
        if c.view == "side":
            line = side_hem(c, -30, 30, 18)
            front: list[Point] = [(18, -50), (23, -30), (25, -6)]
            back: list[Point] = [(-20, -50), (-25, -30), (-27, -6)]
            side_skirt(c, front, back, line, CLOTH_DARK)
            # the robe is open in front: a strip of what is under it
            edge = [(p[0], p[1]) for p in curve([*c.up(front), line[0]], False)]
            wide = 9
            end = [p for p in line if p[0] > line[0][0] - wide]
            inner = [(x - wide, y) for x, y in reversed(edge[:-1])]
            c.d.shape([*edge[:-1], *end, *inner], PALE)
            c.d.stroke([(x, y - 6) for x, y in line if x < end[-1][0] - 5], 2)
            return
        line = skirt(c, [(27, -50), (34, -36), (38, -8)], 43, 18, CLOTH_DARK)
        if c.view == "front":
            panel(c, line, [(11, -48), (13, -8)], 16, 0, PALE)
            c.band([(-13, -10), (13, -10)], 4, CLOTH)
        else:
            c.d.stroke([(x, y - 6) for x, y in line], 2)

    def head(self, c: Cell) -> None:
        if c.view == "back":
            self.hair(c)
            for x in (-22, 0, 22):
                c.fold([(x * 0.6, -128), (x, -96), (x * 0.9, -62)])
        elif c.view == "front":
            face(c, -88, 36, 33)
            eyes(c, -86, 16)
            for s in (-1, 1):
                c.band([(s * 7, -96), (s * 16, -100), (s * 26, -97)], 4, PALE)
            c.both(
                [(0, -73), (12, -74), (26, -66), (36, -84), (37, -66), (28, -46)]
                + [(13, -30), (0, -18)],
                PALE,
            )
            c.fold([(-13, -65), (0, -71), (13, -65)])
        else:
            profile(c, 14, -88, 31, 32)
            c.band([(26, -99), (34, -102), (43, -98)], 4, PALE)
            c.blob(
                [(2, -86), (12, -72), (26, -70), (38, -73), (47, -66), (44, -48)]
                + [(36, -28), (28, -22), (20, -36), (6, -54), (-4, -70)],
                PALE,
            )
            c.blob(
                [(8, -146), (-18, -144), (-38, -130), (-45, -110), (-42, -94)]
                + [(-48, -80), (-42, -70), (-46, -54), (-34, -44), (-14, -48)]
                + [(-2, -64), (4, -82), (8, -104), (22, -116), (38, -118), (40, -132)]
                + [(26, -144)],
                HAIR,
            )
            c.fold([(24, -138), (0, -130), (-14, -108), (-16, -76)])

    def sleeve(self, c: Cell, own: str, arm: list[Point]) -> None:
        cuff(c, arm, CLOTH_DARK, 20)

    def thing(self, c: Cell, x: float, y: float) -> None:
        # its curl turns away from the body from the front and from behind, on
        # from it from the side
        s = -1 if c.view == "front" else 1
        c.d.limb(c.up([(x, y + 53), (x, y - 84)]), 6, WOOD)
        turns = np.linspace(-0.1, 1.72, 30) * np.pi
        ring = [
            (x + s * (8 - 10 * np.cos(t)), -121 - (11 - 0.9 * t) * np.sin(t))
            for t in turns
        ]
        c.d.limb(c.up([(x, -112), *((float(a), float(b)) for a, b in ring)]), 5, WOOD)
        c.d.limb(c.up([(x, y - 58), (x, y - 52)]), 9, PALE)


class Shop(Person):
    """A dress with puffed sleeves, an apron, hair to the waist, a hairband."""

    gown = True

    def under(self, c: Cell) -> None:
        if c.view == "side":
            return
        lining(c, 43, 23)
        if c.view == "front":
            c.both(
                [(0, -146), (26, -144), (46, -130), (55, -106), (53, -86), (61, -70)]
                + [(56, -54), (62, -36), (54, -20), (57, -4), (44, 2), (30, -14)],
                HAIR,
            )

    def body(self, c: Cell) -> None:
        if c.view == "side":
            line = side_hem(c, -34, 32, 23)
            side_skirt(
                c,
                [(17, -50), (20, -32), (18, -20), (28, -4)],
                [(-18, -50), (-18, -32), (-17, -20), (-30, -4)],
                line,
                CLOTH,
            )
            c.d.stroke([(x, y - 5) for x, y in line], 2, PALE)
            edge = [(x, y - 9) for x, y in line if x > 6]
            c.d.shape(
                [
                    *c.up([(6, -48), (18, -48), (20, -34), (19, -20)]),
                    (edge[0][0] - 1, edge[0][1] - 8),
                    *edge[2:],
                    *c.up([(5, -18)]),
                ],
                PALE,
            )
            c.band([(-16, -20), (18, -20)], 4, PALE)
            return
        line = skirt(c, [(25, -50), (24, -32), (22, -20), (33, -3)], 43, 23, CLOTH)
        c.d.stroke([(x, y - 5) for x, y in line], 2, PALE)
        if c.view == "front":
            panel(c, line, [(13, -48), (14, -20), (22, -16)], 26, 9, PALE)
            c.band([(-20, -19), (20, -19)], 4, PALE)
            for s in (-1, 1):
                c.blob([(0, -42), (s * 13, -49), (s * 14, -36)], DARK)
        else:
            c.band([(-20, -19), (20, -19)], 4, PALE)

    def head(self, c: Cell) -> None:
        if c.view == "front":
            face(c, -84, 38, 34)
            eyes(c, -80, 17)
            c.blob(
                [
                    (-41, -84),
                    (-44, -112),
                    (-28, -134),
                    (0, -139),
                    (28, -134),
                    (44, -112),
                ]
                + [(41, -84), (31, -101), (18, -97), (4, -106), (-8, -96), (-22, -103)]
                + [(-33, -98)],
                HAIR,
            )
            c.band(
                [(-49, -108), (-34, -128), (0, -137), (34, -128), (49, -108)], 8, PALE
            )
        elif c.view == "side":
            profile(c, 14, -83, 31, 32)
            c.blob(
                [(8, -146), (-20, -143), (-42, -126), (-50, -102), (-47, -84)]
                + [
                    (-52, -66),
                    (-46, -50),
                    (-53, -32),
                    (-46, -14),
                    (-36, -2),
                    (-26, -10),
                ]
                + [(-18, -30), (-6, -48), (4, -66), (8, -86), (18, -102), (28, -94)]
                + [(37, -100), (47, -90), (45, -114), (34, -136), (24, -144)],
                HAIR,
            )
            c.fold([(-20, -80), (-26, -56), (-32, -34), (-35, -14)])
            c.oval((-1, -80), 5, 7, HEAD)
            c.band([(-13, -78), (-18, -104), (-4, -128), (18, -142)], 8, PALE)

    def back(self, c: Cell) -> None:
        if c.view == "side":
            return
        c.both(
            [(0, -146), (26, -144), (46, -130), (55, -106), (52, -84), (54, -66)]
            + [(38, -48), (32, -30), (33, -12), (24, 2), (12, -4), (0, 3)],
            HAIR,
        )
        for x in (-18, 0, 18):
            c.fold([(x * 0.8, -112), (x * 1.2, -80), (x * 0.8, -48), (x * 1.1, -14)])
        c.band([(-49, -114), (-34, -130), (0, -138), (34, -130), (49, -114)], 8, PALE)

    def sleeve(self, c: Cell, own: str, arm: list[Point]) -> None:
        x, y = arm[0]
        a, b = arm[1]
        c.d.oval((x + (a - x) * 0.35, y + (b - y) * 0.35), 11, 11, CLOTH)
        cuff(c, arm, PALE)


class Guard(Person):
    """A helmet with a plume, plates, and a spear."""

    grip, grip_side = (58, -30), (64, -32)
    aside = (7, -7, -9)

    def body(self, c: Cell) -> None:
        torso(c, METAL)
        side = c.view == "side"
        wide = c.waist(22 if side else 27)
        c.band([(-wide, -7), (wide, -7)], 6, WOOD)
        if c.view == "front":
            c.fold([(0, -48), (0, -12)])
            c.d.shape(c.up([(-6, -12), (6, -12), (6, -2), (-6, -2)]), PALE)
        elif c.lifelike and not side:
            c.fold([(0, -34), (0, -11)])
        for x in (0,) if side else (-c.waist(20), c.waist(20)):
            at = c.up([(x - 12, -3), (x + 12, -3), (x + 14, 11), (x - 14, 11)])
            c.d.shape(at, METAL)
            c.fold([(x - 11, 5), (x + 11, 5)])

    def head(self, c: Cell) -> None:
        if c.view == "front":
            c.blob(
                [
                    (-11, -124),
                    (-13, -138),
                    (-4, -146),
                    (12, -146),
                    (23, -139),
                    (24, -126),
                ],
                DARK,
            )
        if c.view != "side":
            c.both(
                [(0, -135), (22, -132), (40, -117), (47, -96), (47, -74), (53, -58)]
                + [(38, -49), (20, -50)],
                METAL,
            )
        if c.view == "front":
            c.both(
                [(0, -98), (24, -97), (35, -88), (35, -72), (24, -56), (0, -50)], HEAD
            )
            eyes(c, -80, 16)
            c.blob(
                [
                    (-35, -84),
                    (-34, -100),
                    (0, -102),
                    (34, -100),
                    (35, -84),
                    (20, -94),
                    (6, -88),
                    (-10, -94),
                    (-22, -88),
                ],
                HAIR,
            )
            c.both(
                [(0, -121), (26, -116), (45, -102), (46, -89), (24, -97), (0, -99)],
                METAL,
            )
            for x in (-28, -19, -10, 10, 19, 28):
                top = -113 + abs(x) * 0.25
                c.d.stroke(c.up([(x, top), (x, top + 9)]), 3.5)
        elif c.view == "back":
            c.fold([(-47, -74), (0, -68), (47, -74)])
            c.both(
                [(0, -146), (10, -145), (15, -134), (13, -112), (9, -92), (0, -80)],
                DARK,
            )
            c.fold([(0, -138), (0, -92)])
        else:
            c.blob(
                [(6, -136), (-18, -132), (-38, -116), (-46, -94), (-44, -74)]
                + [(-52, -58), (-34, -49), (-8, -52), (10, -66), (30, -96), (40, -112)]
                + [(26, -130)],
                METAL,
            )
            low: list[Point] = [(36, -56), (18, -50), (6, -58)]
            if c.lifelike:
                nose: list[Point] = [(43, -90), (45, -81), (49, -74), (45, -68)]
                c.blob([(4, -96), (30, -97), *nose, *low], HEAD)
            else:
                c.blob([(4, -96), (30, -97), (44, -90), (45, -72), *low], HEAD)
                c.oval((45, -74), 5, 4.5, HEAD)
            eye(c, (31, -80), 4.5, 9)
            c.blob(
                [(4, -80), (4, -100), (42, -100), (40, -88), (28, -94), (16, -86)], HAIR
            )
            c.blob(
                [(-10, -96), (0, -116), (24, -122), (44, -112), (49, -94), (26, -97)],
                METAL,
            )
            for x in (16, 25, 34):
                c.d.stroke(c.up([(x, -113), (x + 1, -103)]), 3.5)
            c.oval((-4, -94), 7, 7, PALE)
            c.blob(
                [
                    (10, -134),
                    (2, -146),
                    (-14, -146),
                    (-34, -138),
                    (-50, -118),
                    (-52, -98),
                ]
                + [(-42, -110), (-28, -124), (-8, -132)],
                DARK,
            )

    def mantle(self, c: Cell) -> None:
        if c.view == "side":
            c.oval((-5, -39), 13, 11, METAL)
            c.fold([(-16, -35), (6, -35)])
            return
        for s in (-1, 1):
            if c.lifelike and c.view == "back":
                # on the shoulder's edge, clear of the plate of the back
                edge = [(25, -50), (36, -50), (45, -42), (46, -32), (35, -31)]
                c.blob([(s * x, y) for x, y in edge], METAL)
                c.fold([(s * 33, -36), (s * 45, -37)])
                continue
            c.oval((s * 31, -39), 12, 10, METAL)
            c.fold([(s * 21, -35), (s * 41, -35)])

    def sleeve(self, c: Cell, own: str, arm: list[Point]) -> None:
        cuff(c, arm, METAL)

    def thing(self, c: Cell, x: float, y: float) -> None:
        c.d.limb(c.up([(x, y + 53), (x, y - 72)]), 5.5, WOOD)
        c.d.shape(
            c.up([(x, -138), (x + 9, -112), (x + 4, -98), (x - 4, -98), (x - 9, -112)]),
            PALE,
        )
        c.fold([(x, -134), (x, -101)], 1.6)
        c.d.limb(c.up([(x, -96), (x, -92)]), 9, CLOTH)


class Hunter(Person):
    """A hood and a cloak, arrows on the back, pointed ears and a bow."""

    grip, grip_side = (61, -32), (62, -32)
    cloaked = True
    past = (47, 49)
    aside = (4, -4, -5)

    def under(self, c: Cell) -> None:
        if c.view == "front":
            self.arrows(c, 1)
            cape(c, [(26, -50), (38, -30), (46, -4)], 54, 26, CLOTH_DARK)
        elif c.view == "side":
            self.arrows(c, -1)
            side_cape(c, [(-10, -50), (-26, -42), (-36, -14)], 48, 26, CLOTH_DARK)

    def arrows(self, c: Cell, s: int) -> None:
        """Three feathered ends over a shoulder, out to that side of the picture."""
        for turn in (68, 48, 28):
            x, y = s * np.sin(np.radians(turn)), -np.cos(np.radians(turn))
            root, tip = (s * 33 + 4 * x, -46 + 4 * y), (s * 33 + 24 * x, -46 + 24 * y)
            c.d.limb(c.up([root, tip]), 6, WHITE)
            c.d.stroke(c.up([root, tip]), 1.5)

    def body(self, c: Cell) -> None:
        torso(c, CLOTH)
        if c.view == "side":
            line = side_hem(c, -24, 24, 37)
            wide = c.waist(21)
            side_skirt(c, [(wide, -8)], [(-wide, -8)], line, CLOTH)
            c.band([(-wide, -8), (wide, -8)], 6, WOOD)
            return
        if c.view == "back":
            c.d.shape(c.up([(-27, -6), (27, -6), (29, 12), (-29, 12)]), CLOTH)
            line = skirt(c, [(27, -50), (36, -30), (41, -4)], 47, 27, CLOTH_DARK)
            for x in (-20, 0, 20):
                c.d.stroke([*c.up([(x * 0.7, -34)]), (x, -34)], 2)
            return
        skirt(c, [(c.waist(27), -8)], 29, 38, CLOTH)
        c.band([(-c.waist(26), -8), (c.waist(26), -8)], 6, WOOD)
        c.d.shape(c.up([(-6, -13), (6, -13), (6, -3), (-6, -3)]), PALE)

    def mantle(self, c: Cell) -> None:
        if c.view == "side":
            c.blob(
                [(18, -56), (22, -42), (12, -32), (-10, -29), (-28, -33), (-26, -52)],
                CLOTH_DARK,
            )
            c.oval((21, -42), 5, 5, PALE)
            return
        c.both(
            [(0, -58), (28, -54), (42, -40), (34, -31), (16, -34), (0, -30)], CLOTH_DARK
        )
        if c.view == "front":
            c.oval((0, -38), 7, 7, PALE)
        else:
            c.d.limb(c.up([(-20, -40), (12, 4)]), 17, WOOD)
            self.arrows(c, -1)

    def head(self, c: Cell) -> None:
        if c.view == "back":
            self.ears(c)
            c.both(
                [(0, -146), (24, -145), (43, -130), (51, -106), (50, -82), (42, -58)]
                + [(22, -46), (0, -44)],
                CLOTH_DARK,
            )
            c.fold([(0, -140), (3, -110), (0, -60)])
            c.fold([(24, -128), (32, -100), (24, -66)])
            c.fold([(-24, -128), (-32, -100), (-24, -66)])
        elif c.view == "front":
            c.both(
                [(0, -146), (24, -145), (43, -130), (51, -106), (50, -82), (42, -58)]
                + [(22, -46), (0, -46)],
                CLOTH_DARK,
            )
            face(c, -84, 37, 33)
            eyes(c, -80, 16)
            c.blob(
                [
                    (-38, -76),
                    (-41, -106),
                    (-22, -124),
                    (0, -128),
                    (22, -124),
                    (41, -106),
                ]
                + [(38, -76), (31, -98), (18, -102), (4, -96), (-10, -92), (-26, -84)],
                HAIR,
            )
            self.ears(c)
        else:
            c.blob(
                [(10, -146), (-16, -145), (-38, -130), (-49, -106), (-48, -80)]
                + [
                    (-38, -56),
                    (-14, -44),
                    (10, -48),
                    (28, -84),
                    (44, -108),
                    (32, -136),
                ],
                CLOTH_DARK,
            )
            profile(c, 15, -83, 31, 32)
            c.blob(
                [(-2, -118), (18, -130), (38, -120), (48, -92), (36, -100), (26, -92)]
                + [(14, -102), (6, -78), (-4, -88)],
                HAIR,
            )
            c.blob([(4, -80), (-4, -92), (-30, -100), (-20, -82), (-2, -70)], HEAD)

    def ears(self, c: Cell) -> None:
        for s in (-1, 1):
            c.blob([(s * 40, -92), (s * 60, -101), (s * 54, -84), (s * 42, -74)], HEAD)

    def thing(self, c: Cell, x: float, y: float) -> None:
        # its string toward the body, its belly away from it
        s = -1 if c.view == "front" else 1
        c.d.stroke(c.up([(x - s * 9, y - 68), (x - s * 9, y + 49)]), 2)
        bow: list[tuple[float, ...]] = [
            (x + s * out, y + down)
            for out, down in ((-4, -73), (-11, -68), (-6, -56), (3, -30), (0, -4))
            + ((3, 16), (-6, 38), (-11, 49), (-4, 54))
        ]
        c.d.limb(c.up([(p[0], p[1]) for p in curve(bow, False)]), 5.5, WOOD)


class Gambler(Person):
    """A tall hat with a bent tip, hair to the waist, a coat and a bottle."""

    grip, grip_side = (50, -22), (54, -26)
    aside = (0, 0, -3)

    def under(self, c: Cell) -> None:
        if c.view == "front":
            c.both(
                [(0, -120), (36, -112), (46, -88), (42, -70), (54, -52), (50, -34)]
                + [(58, -18), (50, -4), (40, -12), (26, -30)],
                HAIR,
            )
            cape(c, [(26, -50), (36, -24), (42, -4)], 50, 24, DARK)
        elif c.view == "side":
            side_cape(c, [(-10, -50), (-26, -40), (-34, -10)], 46, 24, CLOTH_DARK)

    def body(self, c: Cell) -> None:
        torso(c, CLOTH)
        if c.view == "side":
            wide = c.waist(21)
            line = side_hem(c, -24, 24, 38)
            side_skirt(c, [(wide, -10)], [(-wide, -10)], line, CLOTH)
            c.band([(1 - wide, -11), (wide + 1, -11)], 6, WOOD)
            line = [(-6.0, -28.0), (-20.0, -24.0), (-34.0, -26.0)]
            c.d.shape(
                [*c.up([(-22, -50), (4, -50), (6, -20)]), *line, *c.up([(-28, -10)])],
                CLOTH_DARK,
            )
            return
        if c.view == "back":
            line = skirt(c, [(27, -50), (36, -28), (41, -4)], 47, 25, CLOTH_DARK)
            c.d.stroke([(x, y - 6) for x, y in line], 2)
            return
        skirt(c, [(c.waist(27), -10)], 30, 38, CLOTH)
        c.band([(-c.waist(24), -11), (c.waist(24), -11)], 6, WOOD)
        c.d.shape(c.up([(-6, -16), (6, -16), (6, -6), (-6, -6)]), PALE)
        # the coat's two sides, open over the legs
        for s in (-1, 1):
            edge = [(s * 50.0, -24.0), (s * 38.0, -22.0), (s * 27.0, -27.0)]
            c.d.shape(
                [
                    *c.up([(s * 10, -50), (s * 29, -50), (s * 38, -24), (s * 43, -4)]),
                    *edge,
                    *c.up([(s * 19, -12), (s * 13, -30)]),
                ],
                CLOTH_DARK,
            )

    def head(self, c: Cell) -> None:
        if c.view == "front":
            c.oval((0, -41), 6, 6, PALE)
            face(c, -76, 35, 30)
            eyes(c, -72, 15)
            c.blob(
                [
                    (-37, -66),
                    (-40, -92),
                    (0, -104),
                    (40, -92),
                    (37, -66),
                    (30, -86),
                    (16, -84),
                    (4, -90),
                    (-8, -82),
                    (-22, -88),
                ],
                HAIR,
            )
        elif c.view == "side":
            profile(c, 13, -76, 29, 29)
            c.blob(
                [(-34, -98), (-42, -76), (-38, -58), (-50, -40), (-46, -24), (-54, -8)]
                + [(-42, 0), (-28, -10), (-22, -30), (-8, -46), (4, -60), (10, -80)]
                + [(22, -86), (32, -82), (42, -78), (42, -98)],
                HAIR,
            )
            c.fold([(-16, -78), (-22, -56), (-32, -36), (-36, -14)])
            c.oval((18, -44), 4, 4, PALE)
        if c.view != "back":
            self.hat(c)

    def hat(self, c: Cell) -> None:
        """Its tip hangs to its own left, from the side behind."""
        s = 1 if c.view == "front" else -1
        c.d.oval(c.up([(0, -96)])[0], 63, 13, CLOTH_DARK)
        c.blob(
            [(-s * 34, -100), (-s * 28, -118), (-s * 12, -138), (s * 6, -146)]
            + [(s * 26, -146), (s * 42, -134), (s * 50, -120), (s * 61, -109)]
            + [(s * 47, -109), (s * 38, -119), (s * 30, -124), (s * 31, -110)]
            + [(s * 34, -99), (0, -93)],
            CLOTH_DARK,
        )
        c.band([(-32, -103), (0, -97), (32, -103)], 7, PALE)
        if c.view == "front":
            c.d.shape(c.up([(-7, -106), (7, -106), (7, -92), (-7, -92)]), WOOD)
        c.fold([(-61, -94), (-34, -88), (0, -86), (34, -88), (61, -94)], 1.6)

    def back(self, c: Cell) -> None:
        if c.view == "side":
            return
        c.both(
            [(0, -112), (36, -106), (46, -84), (42, -64), (45, -50), (33, -34)]
            + [(36, -14), (24, 2), (12, -6), (0, 2)],
            HAIR,
        )
        for x in (-16, 0, 16):
            c.fold([(x, -80), (x * 1.3, -54), (x * 0.8, -30), (x * 1.2, -8)])
        self.hat(c)

    def sleeve(self, c: Cell, own: str, arm: list[Point]) -> None:
        cuff(c, arm, CLOTH_DARK, 19)

    def thing(self, c: Cell, x: float, y: float) -> None:
        bottle(c, x + (4 if c.view != "front" else -2), y)


class Arena(Person):
    """A cape with a short layer over the shoulders, a tunic, pointed ears."""

    cloaked = True
    draped = True
    past = (50, 52)

    def under(self, c: Cell) -> None:
        if c.view == "front":
            # the inside of the cape, behind the legs
            cape(c, [(26, -50), (42, -28), (48, -6)], 54, 27, DARK)
        elif c.view == "side":
            side_cape(c, [(-10, -50), (-28, -40), (-40, -12)], 54, 25, CLOTH_DARK)

    def body(self, c: Cell) -> None:
        torso(c, CLOTH)
        if c.view == "back":
            line = skirt(c, [(27, -50), (37, -28), (44, -4)], 52, 27, CLOTH_DARK)
            c.d.stroke([(x, y - 6) for x, y in line], 2)
            return
        if c.view == "side":
            front, behind = c.waist(22), -c.waist(21)
            line = side_hem(c, -24, 24, 37)
            side_skirt(c, [(front, -8)], [(behind, -8)], line, CLOTH)
            c.band([(behind, -9), (front, -9)], 6, WOOD)
            return
        skirt(c, [(c.waist(27), -8)], 29, 38, CLOTH)
        c.fold([(0, -30), (0, 4)])
        c.band([(-c.waist(25), -9), (c.waist(25), -9)], 6, WOOD)
        c.d.shape(c.up([(-6, -14), (6, -14), (6, -4), (-6, -4)]), PALE)

    def mantle(self, c: Cell) -> None:
        if c.view == "side":
            c.blob(
                [(18, -58), (22, -44), (14, -33), (-8, -28), (-31, -31), (-29, -46)]
                + [(-22, -58)],
                CLOTH_DARK,
            )
            c.oval((21, -44), 5, 5, PALE)
            return
        if c.view == "front":
            # over both arms, open from the clasp down
            for s in (-1, 1):
                out = curve([*c.up([(30, -52), (44, -30), (52, -6)]), (60, -25)], False)
                within = curve(
                    [(39, -20), *c.up([(30, -2), (21, -24), (8, -46)])], False
                )
                c.d.shape([(s * p[0], p[1]) for p in [*out, *within]], CLOTH_DARK)
                c.d.stroke([(s * 57.0, -31.0), (s * 37.0, -27.0)], 2)
        c.both(
            [(0, -58), (26, -56), (42, -42), (45, -32), (22, -30), (0, -34)], CLOTH_DARK
        )
        c.fold([(-41, -35), (-22, -34), (0, -38), (22, -34), (41, -35)], 1.6)
        if c.view == "front":
            c.oval((0, -39), 7, 7, PALE)

    def head(self, c: Cell) -> None:
        if c.view == "side":
            profile(c, 14, -84, 32, 33)
            c.blob(
                [
                    (12, -139),
                    (4, -146),
                    (-6, -138),
                    (-28, -138),
                    (-34, -124),
                    (-52, -116),
                ]
                + [
                    (-44, -102),
                    (-54, -90),
                    (-42, -82),
                    (-44, -64),
                    (-26, -54),
                    (-8, -54),
                ]
                + [(2, -70), (8, -90), (18, -102), (28, -90), (38, -100), (50, -90)]
                + [(46, -114), (34, -134)],
                HAIR,
            )
            c.blob([(5, -78), (-4, -90), (-26, -100), (-18, -80), (0, -68)], HEAD)
            return
        spikes: list[Point] = [
            (10, -139),
            (28, -138),
            (36, -124),
            (54, -118),
            (47, -104),
            (58, -92),
            (46, -84),
            (48, -68),
            (36, -58),
        ]
        crown: list[Point] = [(-10, -139), (-4, -145), (6, -146), (4, -141)]
        left = [(-x, y) for x, y in reversed(spikes[1:])]
        if c.view == "back":
            for s in (-1, 1):
                c.blob(
                    [(s * 34, -88), (s * 60, -98), (s * 50, -76), (s * 36, -70)], HEAD
                )
            c.blob([*crown, *spikes, (16, -48), (0, -50), (-16, -48), *left], HAIR)
            for x in (-22, 0, 22):
                c.fold([(x * 0.5, -122), (x, -96), (x * 0.9, -66)])
            return
        c.blob([*crown, *spikes, (0, -56), *left], HAIR)
        for s in (-1, 1):
            c.blob([(s * 34, -88), (s * 56, -96), (s * 48, -78), (s * 36, -70)], HEAD)
        face(c, -84, 37, 33)
        eyes(c, -80, 16)
        c.blob(
            [(-38, -76), (-42, -106), (-20, -126), (0, -130), (20, -126), (42, -106)]
            + [(38, -76), (30, -100), (18, -90), (8, -108), (-4, -98), (-20, -88)],
            HAIR,
        )


class Blacksmith(Person):
    """A cloth cap knotted behind, a full beard, an apron to the knees, a
    hammer and one work glove."""

    grip, grip_side = (58, -28), (66, -28)
    gown = True  # its apron
    aside = (9, -11, -14)

    def body(self, c: Cell) -> None:
        torso(c, CLOTH)
        if c.view == "side":
            line = side_hem(c, -24, 27, 32)
            edge = [p for p in line if p[0] > 4]
            c.d.shape(
                [
                    *c.up([(6, -40), (21, -42), (c.waist(25), -14)]),
                    *edge,
                    *c.up([(2, -10)]),
                ],
                WOOD,
            )
            c.band([(4, -38), (-2, -48)], 5, WOOD)
            c.band([(3, -12), (-c.waist(21), -12)], 4, WOOD)
            return
        if c.view == "back":
            c.band([(-20, -50), (12, -10)], 6, WOOD)
            c.band([(20, -50), (-12, -10)], 6, WOOD)
            c.band([(-c.waist(27), -8), (c.waist(27), -8)], 5, WOOD)
            return
        line = skirt(c, [(22, -36), (c.waist(26), -14)], 31, 32, WOOD)
        c.d.stroke([(x, y - 5) for x, y in line], 1.6)
        for s in (-1, 1):
            c.band([(s * 20, -50), (s * 20, -36)], 5, WOOD)
            x = s * 15
            at: list[Point] = [(x - 4, -27), (x + 4, -27), (x + 4, -18), (x - 4, -18)]
            c.d.shape(c.up(at), PALE)

    def head(self, c: Cell) -> None:
        if c.view == "back":
            c.both(
                [
                    (0, -120),
                    (40, -112),
                    (48, -88),
                    (44, -66),
                    (28, -52),
                    (12, -56),
                    (0, -50),
                ],
                HAIR,
            )
            self.cap(c)
            for s in (-1, 1):
                c.blob([(0, -98), (s * 13, -106), (s * 17, -92), (s * 8, -84)], CLOTH)
            c.oval((0, -97), 6, 6, CLOTH)
        elif c.view == "front":
            c.both(
                [
                    (0, -120),
                    (40, -112),
                    (49, -90),
                    (43, -78),
                    (47, -62),
                    (30, -50),
                    (0, -50),
                ],
                HAIR,
            )
            face(c, -84, 36, 32)
            eyes(c, -84, 16)
            for s in (-1, 1):
                c.fold([(s * 8, -96), (s * 24, -100)], 4)
            c.both(
                [(0, -72), (14, -74), (28, -66), (38, -84), (40, -62), (30, -42)]
                + [(14, -30), (0, -28)],
                HAIR,
            )
            c.fold([(-14, -62), (0, -69), (14, -62)])
            c.blob([(45, -100), (55, -106), (57, -95), (50, -90)], CLOTH)
            c.blob([(45, -98), (55, -91), (52, -80), (45, -86)], CLOTH)
            self.cap(c)
        else:
            profile(c, 14, -84, 31, 31)
            c.blob(
                [(2, -92), (10, -70), (26, -68), (40, -72), (50, -64), (47, -46)]
                + [(34, -32), (18, -32), (4, -48), (-6, -72)],
                HAIR,
            )
            c.blob(
                [(-20, -118), (-42, -98), (-39, -82), (-43, -64), (-24, -52), (-6, -54)]
                + [(0, -72), (4, -92), (16, -106), (4, -118)],
                HAIR,
            )
            c.fold([(30, -98), (42, -97)], 4)
            c.oval((-8, -84), 6, 8, HEAD)
            self.cap(c)
            c.blob([(-40, -99), (-52, -105), (-49, -93), (-52, -81), (-41, -89)], CLOTH)

    def cap(self, c: Cell) -> None:
        if c.view == "side":
            c.blob(
                [
                    (6, -146),
                    (-20, -143),
                    (-42, -126),
                    (-48, -102),
                    (-38, -92),
                    (-6, -102),
                ]
                + [(26, -110), (44, -112), (42, -128), (28, -143)],
                CLOTH,
            )
            c.fold([(-43, -104), (-8, -114), (42, -120)])
            return
        c.both(
            [(0, -146), (24, -144), (42, -130), (50, -108), (46, -100), (24, -108)]
            + [(0, -110)],
            CLOTH,
        )
        c.fold([(-46, -110), (-24, -118), (0, -120), (24, -118), (46, -110)])

    def glove(self, c: Cell, own: str, arm: list[Point], r: float) -> None:
        _, (ax, ay), (bx, by) = arm
        long = float(np.hypot(ax - bx, ay - by))
        at = [
            (bx + (ax - bx) * t / long, by + (ay - by) * t / long) for t in (r, r + 4)
        ]
        c.d.limb(at, 17, WOOD)
        if c.lifelike:
            thumb = {"front": 1 if bx < 0 else -1, "back": 0, "side": 1}[c.view]
            fist(c.d, arm, r + 1, WOOD, thumb)
        else:
            c.d.oval((bx, by), r + 1, r + 1, WOOD)

    def thing(self, c: Cell, x: float, y: float) -> None:
        c.d.limb(c.up([(x, y + 50), (x, y - 34)]), 6.5, WOOD)
        head = [(x - 14, y - 53), (x + 14, y - 53), (x + 14, y - 30), (x - 14, y - 30)]
        c.d.shape(c.up(head), DARK)
        c.d.stroke(c.up([(x + 7, y - 52), (x + 7, y - 31)]), 2)


class Peddler(Person):
    """A bandana, a pack with a bedroll on top, and a bottle."""

    grip, grip_side = (54, -18), (54, -26)
    pack = 40
    aside = (1, -2, -1)

    def under(self, c: Cell) -> None:
        if c.view == "front":
            c.both([(0, -46), (44, -44), (50, -20), (46, 4), (0, 8)], WOOD)
            self.roll(c, -56, 58)
        elif c.view == "side":
            c.blob(
                [(-16, -46), (-50, -44), (-60, -26), (-59, -2), (-46, 12), (-18, 10)],
                WOOD,
            )
            c.blob([(-40, -24), (-62, -22), (-63, -4), (-50, 4), (-38, 0)], WOOD)
            c.oval((-43, -56), 15, 14, CLOTH)
            c.d.oval(c.up([(-43, -56)])[0], 8, 7, CLOTH, 1)
            c.d.oval(c.up([(-43, -56)])[0], 2.5, 2.5, LINE, 0)

    def roll(self, c: Cell, y: float, wide: float) -> None:
        c.d.limb(c.up([(-wide + 11, y), (wide - 11, y)]), 22, CLOTH)
        for s in (-1, 1):
            c.fold(
                [
                    (s * (wide - 16), y - 11),
                    (s * (wide - 13), y),
                    (s * (wide - 16), y + 11),
                ]
            )

    def body(self, c: Cell) -> None:
        torso(c, CLOTH_DARK)
        if c.view == "side":
            front, behind = c.waist(22), -c.waist(21)
            line = side_hem(c, -26, 26, 37)
            side_skirt(c, [(front, -6)], [(behind, -6)], line, CLOTH_DARK)
            c.band([(behind, -8), (front, -8)], 6, WOOD)
            return
        skirt(c, [(c.waist(27), -6)], 32, 38, CLOTH_DARK)
        c.band([(-c.waist(26), -8), (c.waist(26), -8)], 6, WOOD)
        if c.view == "front":
            c.d.shape(c.up([(-6, -13), (6, -13), (6, -3), (-6, -3)]), PALE)
            for s in (-1, 1):
                c.band([(s * 19, -49), (s * 20, -30), (s * 25, -16)], 6, WOOD)

    def back(self, c: Cell) -> None:
        if c.view == "side":
            c.band([(4, -50), (8, -36), (-2, -22), (-20, -16)], 6, WOOD)
            return
        c.both([(0, -44), (30, -44), (36, -24), (35, 0), (26, 11), (0, 13)], WOOD)
        c.fold([(-34, -22), (0, -16), (34, -22)])
        c.d.shape(c.up([(-6, -22), (6, -22), (6, -10), (-6, -10)]), PALE)
        self.roll(c, -48, 48)

    def head(self, c: Cell) -> None:
        if c.view == "side":
            profile(c, 14, -84, 32, 33)
            c.blob(
                [
                    (-20, -122),
                    (-46, -100),
                    (-42, -86),
                    (-48, -72),
                    (-30, -56),
                    (-10, -56),
                ]
                + [(0, -70), (8, -84), (18, -98), (29, -89), (38, -99), (49, -90)]
                + [(44, -112), (20, -122)],
                HAIR,
            )
            c.oval((-3, -78), 6, 8, HEAD)
            c.blob(
                [
                    (6, -146),
                    (-20, -143),
                    (-42, -126),
                    (-48, -104),
                    (-28, -106),
                    (10, -114),
                ]
                + [(44, -116), (42, -130), (28, -143)],
                CLOTH_DARK,
            )
            self.knot(c, -48, -106, -1)
            return
        c.both(
            [
                (0, -124),
                (38, -118),
                (52, -98),
                (46, -86),
                (50, -70),
                (34, -56),
                (0, -54),
            ],
            HAIR,
        )
        if c.view == "front":
            self.knot(c, 47, -102, 1)
            face(c, -84, 38, 34)
            eyes(c, -80, 17)
            c.blob(
                [
                    (-39, -76),
                    (-43, -108),
                    (0, -122),
                    (43, -108),
                    (39, -76),
                    (30, -96),
                    (18, -90),
                    (6, -98),
                    (-8, -90),
                    (-24, -96),
                ],
                HAIR,
            )
        c.both(
            [(0, -146), (24, -144), (43, -130), (51, -108), (26, -114), (0, -116)],
            CLOTH_DARK,
        )
        c.fold([(-40, -120), (-20, -128), (0, -130), (20, -128), (40, -120)])
        if c.view == "back":
            self.knot(c, -47, -104, -1)

    def knot(self, c: Cell, x: float, y: float, s: int) -> None:
        c.blob([(x, y), (x + s * 9, y - 12), (x + s * 14, y - 4)], CLOTH_DARK)
        c.blob([(x, y), (x + s * 14, y + 4), (x + s * 8, y + 14)], CLOTH_DARK)
        c.oval((x, y), 5, 5, CLOTH_DARK)

    def thing(self, c: Cell, x: float, y: float) -> None:
        bottle(c, x + (2 if c.view != "front" else -2), y)


class Farmer(Person):
    """Shaggy hair, a belted tunic and wide cuffs."""

    def body(self, c: Cell) -> None:
        torso(c, CLOTH)
        if c.view == "side":
            line = side_hem(c, -28, 25, 37)
            wide = c.waist(22)
            side_skirt(c, [(wide, -8)], [(-wide, -8)], line, CLOTH)
            c.d.stroke([(x, y - 5) for x, y in line], 2, PALE)
            c.band([(-wide, -9), (wide, -9)], 5, WOOD)
            for y in (-40, -34):
                c.fold([(12, y), (20, y + 5)])
                c.fold([(20, y), (12, y + 5)])
            return
        line = skirt(c, [(c.waist(27), -8)], 33, 38, CLOTH)
        c.d.stroke([(x, y - 5) for x, y in line], 2, PALE)
        c.band([(-c.waist(26), -9), (c.waist(26), -9)], 5, WOOD)
        if c.view == "front":
            c.d.shape(c.up([(-5, -14), (5, -14), (5, -4), (-5, -4)]), PALE)
            c.band([(-16, -47), (0, -38), (16, -47)], 5, WOOD)
            for y in (-34, -28):
                c.fold([(-5, y), (5, y + 5)])
                c.fold([(5, y), (-5, y + 5)])

    def sleeve(self, c: Cell, own: str, arm: list[Point]) -> None:
        cuff(c, arm, PALE, 18)

    def head(self, c: Cell) -> None:
        if c.view == "side":
            profile(c, 14, -84, 32, 33)
            c.blob(
                [
                    (18, -135),
                    (12, -146),
                    (4, -137),
                    (-20, -143),
                    (-22, -130),
                    (-46, -130),
                ]
                + [
                    (-38, -114),
                    (-54, -98),
                    (-40, -92),
                    (-46, -74),
                    (-32, -72),
                    (-28, -56),
                ]
                + [(-8, -56), (2, -70), (10, -90), (16, -98), (22, -86), (30, -98)]
                + [
                    (39, -88),
                    (43, -100),
                    (55, -96),
                    (50, -112),
                    (38, -120),
                    (40, -134),
                ],
                HAIR,
            )
            c.oval((-5, -78), 6, 8, HEAD)
            return
        right: list[Point] = [
            (4, -134),
            (10, -146),
            (19, -134),
            (38, -138),
            (38, -122),
            (58, -118),
            (48, -106),
            (61, -94),
            (48, -88),
            (54, -74),
            (40, -72),
            (36, -56),
        ]
        left: list[Point] = [
            (-36, -56),
            (-40, -72),
            (-54, -74),
            (-48, -88),
            (-61, -94),
            (-48, -106),
            (-56, -120),
            (-38, -122),
            (-34, -140),
            (-14, -137),
        ]
        if c.view == "back":
            for s in (-1, 1):
                c.oval((s * 42, -65), 7, 9, HEAD)
            c.blob([*right, (14, -52), (0, -46), (-14, -52), *left], HAIR)
            for s in (-1, 1):
                c.fold([(s * 8, -120), (s * 24, -104), (s * 26, -84)])
            c.fold([(0, -112), (3, -90), (0, -62)])
            return
        c.blob([*right, (0, -56), *left], HAIR)
        face(c, -83, 37, 33)
        eyes(c, -78, 17)
        c.blob(
            [(-38, -76), (-44, -106), (-22, -124), (0, -128), (22, -124), (44, -106)]
            + [(38, -76), (30, -98), (22, -93), (14, -102), (4, -91), (-6, -102)]
            + [(-18, -92), (-28, -100)],
            HAIR,
        )


class Fisher(Person):
    """A sou'wester, a moustache, a neckerchief and a jacket."""

    def body(self, c: Cell) -> None:
        torso(c, PALE, 1)
        if c.view == "side":
            c.fold([(10, -34), (11, 0)])
            self.scarf(c)
            return
        c.fold([(0, -30), (0, 0)])
        self.scarf(c)
        if c.view == "front":
            for s in (-1, 1):
                c.fold([(s * 9, -12), (s * 22, -12)])

    def scarf(self, c: Cell) -> None:
        if c.view == "front":
            c.both([(0, -48), (28, -51), (18, -40), (0, -36)], DARK)
            for s in (-1, 1):
                c.blob([(s * 2, -38), (s * 13, -22), (s * 6, -18), (0, -30)], DARK)
            c.oval((0, -38), 5, 5, DARK)
        elif c.view == "back":
            c.both([(0, -52), (30, -53), (20, -42), (0, -34)], DARK)
        else:
            c.blob([(18, -42), (12, -24), (22, -21), (24, -36)], DARK)
            c.blob(
                [(-23, -56), (0, -48), (20, -52), (24, -43), (0, -36), (-23, -46)], DARK
            )

    def sleeve(self, c: Cell, own: str, arm: list[Point]) -> None:
        cuff(c, arm, PALE, 18)

    def head(self, c: Cell) -> None:
        if c.view == "back":
            c.both(
                [
                    (0, -96),
                    (42, -94),
                    (46, -66),
                    (36, -54),
                    (28, -58),
                    (18, -48),
                    (8, -54),
                    (0, -46),
                ],
                HAIR,
            )
        elif c.view == "front":
            c.both([(0, -100), (42, -96), (46, -76), (36, -58), (0, -54)], HAIR)
            face(c, -80, 36, 31)
            eyes(c, -80, 16)
            c.blob(
                [
                    (-37, -72),
                    (-40, -98),
                    (0, -106),
                    (40, -98),
                    (37, -72),
                    (28, -92),
                    (14, -90),
                    (4, -94),
                    (-10, -88),
                    (-24, -94),
                ],
                HAIR,
            )
            c.both(
                [
                    (0, -70),
                    (10, -71),
                    (26, -62),
                    (31, -66),
                    (28, -54),
                    (14, -54),
                    (0, -60),
                ],
                PALE,
            )
        else:
            profile(c, 14, -80, 30, 30)
            c.blob(
                [(-32, -100), (-41, -78), (-30, -58), (-10, -54), (0, -66), (8, -84)]
                + [(20, -92), (32, -88), (43, -86), (42, -104)],
                HAIR,
            )
            c.oval((-4, -76), 6, 8, HEAD)
            if c.lifelike:
                # along the lip and down, not a ball before it
                lip: list[Point] = [(45, -68), (48, -62), (43, -55), (31, -49)]
                c.blob([(22, -50), (29, -62), (37, -69), *lip], PALE)
            else:
                c.blob([(26, -66), (38, -70), (50, -62), (46, -54), (30, -54)], PALE)
        self.hat(c)

    def hat(self, c: Cell) -> None:
        if c.view == "side":
            c.blob(
                [
                    (-60, -78),
                    (-48, -96),
                    (-10, -112),
                    (34, -118),
                    (60, -108),
                    (54, -98),
                    (18, -98),
                    (-20, -86),
                    (-48, -72),
                ],
                CLOTH,
            )
            c.blob(
                [
                    (-36, -100),
                    (-38, -120),
                    (-24, -140),
                    (2, -146),
                    (26, -142),
                    (38, -124),
                    (40, -112),
                    (4, -106),
                ],
                CLOTH,
            )
            c.fold([(2, -146), (4, -126), (3, -108)])
            return
        brim: list[Point]
        if c.view == "back":
            # long there, down over the nape
            brim = [(0, -61), (32, -65), (57, -80), (60, -91), (42, -108), (0, -116)]
        else:
            brim = [(0, -92), (34, -94), (58, -100), (59, -110), (40, -112), (0, -116)]
        c.both(brim, CLOTH)
        c.both(
            [(0, -146), (18, -145), (32, -132), (38, -112), (20, -104), (0, -102)],
            CLOTH,
        )
        c.fold([(0, -146), (0, -104)])


class Traveler(Person):
    """A veil over the shoulders, a white wimple, a cross, a habit to the ankles."""

    gown = True
    cloaked = True

    def under(self, c: Cell) -> None:
        if c.view != "side":
            lining(c, 41, 19)
        if c.view == "front":
            c.both(
                [
                    (0, -146),
                    (26, -144),
                    (44, -126),
                    (52, -96),
                    (64, -56),
                    (50, -48),
                    (40, -38),
                    (0, -40),
                ],
                CLOTH_DARK,
            )

    def body(self, c: Cell) -> None:
        if c.view == "side":
            line = side_hem(c, -31, 30, 19)
            side_skirt(
                c,
                [(20, -50), (22, -30), (20, -14), (26, -2)],
                [(-19, -50), (-22, -30), (-20, -14), (-27, -2)],
                line,
                CLOTH_DARK,
            )
            c.d.stroke([(x, y - 5) for x, y in line], 2, PALE)
            c.band([(-19, -14), (20, -14)], 4, WOOD)
            self.cross(c, 15)
            return
        line = skirt(c, [(27, -50), (26, -30), (24, -14), (33, 2)], 41, 19, CLOTH_DARK)
        c.d.stroke([(x, y - 5) for x, y in line], 2, PALE)
        c.band([(-22, -14), (22, -14)], 4, WOOD)
        if c.view == "front":
            self.cross(c, 0)

    def cross(self, c: Cell, x: float) -> None:
        for wide, ink in ((9, LINE), (4, PALE)):
            c.d.stroke(c.up([(x, -38), (x, -13)]), wide, ink)
            c.d.stroke(c.up([(x - 7, -29), (x + 7, -29)]), wide, ink)

    def sleeve(self, c: Cell, own: str, arm: list[Point]) -> None:
        cuff(c, arm, PALE, 19)

    def mantle(self, c: Cell) -> None:
        if c.view == "front":
            c.both([(0, -56), (26, -54), (30, -42), (14, -34), (0, -32)], PALE)
        elif c.view == "side":
            c.blob([(-20, -56), (22, -56), (25, -44), (4, -34), (-20, -42)], PALE)

    def head(self, c: Cell) -> None:
        if c.view == "back":
            c.both(
                [(0, -146), (26, -144), (44, -126), (53, -96), (63, -50), (44, -40)]
                + [(20, -34), (0, -33)],
                CLOTH_DARK,
            )
            c.fold(
                [
                    (-59, -54),
                    (-42, -46),
                    (-20, -40),
                    (0, -39),
                    (20, -40),
                    (42, -46),
                    (59, -54),
                ],
                2,
                PALE,
            )
            for x in (-20, 0, 20):
                c.fold([(x * 0.8, -110), (x * 1.3, -78), (x * 1.5, -54)])
        elif c.view == "front":
            face(c, -82, 37, 32)
            eyes(c, -78, 16)
            c.blob(
                [
                    (-38, -62),
                    (-42, -92),
                    (-30, -112),
                    (0, -116),
                    (30, -112),
                    (42, -92),
                    (38, -62),
                    (32, -86),
                    (18, -94),
                    (0, -98),
                    (-18, -94),
                    (-32, -86),
                ],
                HAIR,
            )
            c.band(
                [(-40, -106), (-22, -119), (0, -123), (22, -119), (40, -106)], 11, PALE
            )
        else:
            profile(c, 15, -82, 31, 32)
            c.blob(
                [(-14, -100), (8, -120), (34, -116), (48, -86), (38, -95), (24, -92)]
                + [(14, -74), (4, -58), (-8, -62)],
                HAIR,
            )
            c.blob(
                [
                    (42, -124),
                    (24, -145),
                    (-8, -146),
                    (-32, -134),
                    (-46, -106),
                    (-52, -78),
                ]
                + [(-64, -56), (-46, -44), (-28, -36), (-14, -54), (-8, -80), (0, -104)]
                + [(16, -120)],
                CLOTH_DARK,
            )
            c.fold([(-60, -58), (-44, -49), (-28, -42)], 2, PALE)
            c.fold([(-20, -128), (-34, -96), (-42, -62)])
            c.band([(43, -115), (26, -123), (10, -116), (0, -98), (-4, -78)], 9, PALE)


PEOPLE: dict[str, Person] = {
    "elder": Elder(),
    "shop": Shop(),
    "guard": Guard(),
    "hunter": Hunter(),
    "gambler": Gambler(),
    "arena": Arena(),
    "blacksmith": Blacksmith(),
    "peddler": Peddler(),
    "farmer": Farmer(),
    "fisher": Fisher(),
    "traveler": Traveler(),
}

# by their files' names in docs/sprite-prompts/refs/
GUIDES: dict[str, Callable[[], np.ndarray]] = {
    "walk-guide": walk,
    **{f"walk-guide-{who}": partial(walk, one) for who, one in PEOPLE.items()},
}
