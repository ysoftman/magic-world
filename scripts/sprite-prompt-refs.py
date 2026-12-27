#!/usr/bin/env python3
"""Makes the pictures the walk and map cards of the sprite prompt pack attach.

    ~/.local/share/mise/installs/python/3.14/bin/python3 -I scripts/sprite-prompt-refs.py

docs/sprite-prompts/refs/walk-guide.png  the pose guide (IMAGE 2 of every walk
    card, docs/sprite-prompts/cards/walk.js): a grey dummy on the walk sheets'
    own layout, its left limbs blue and its right limbs orange
docs/sprite-prompts/refs/hero-design.png  the hero as it is now, from the front,
    from behind and from the side, cut from its battle sheet at twice its size
    (IMAGE 1 of the hero's walk card). The battle sheet attached whole would
    lend the walk its steps, the same foot in front in all four, and the walk
    sheet its second step toward the camera, the first with the body turned
    (hero-walk-sheet.py).
docs/sprite-prompts/refs/hero-walk-scale.png  the hero's walk sheet drawn as
    tall as the guide's dummy, on the guide's canvas and rows (IMAGE 2 of the
    standing NPCs' cards, npcs.js: the layout and the scale). The sheet itself
    is wider and its hero taller, its rows nearer each other than the 40 px a
    card asks for.
docs/sprite-prompts/refs/npc-<id>-design.png  an NPC's stand alone, cut from its
    received row of four (art-src/sheets/npc-<id>.png) at twice its size, on its
    walk card's background (IMAGE 1 of that card). The row has no side and no
    back view, and attached whole it would lend the walk its raised hand.
docs/sprite-prompts/refs/<who>-walk-stands.png  a villager's received walk sheet
    (art-src/sheets, read only) with its first column alone, the character
    standing seen from its four sides (IMAGE 1 of its card). Of its two side
    rows the one the game does not pack (pack-sheets.py `only`: it came in
    profile or at another height) is the other one's stand mirrored.

Why pictures and not words alone. The first four walk sheets were asked in words
which foot leads in which column, and none of their eight rows seen from the
front or the back came as a step with one foot and then the same with the
other: one foot led both steps, and the first came near the stand again. A
generator follows an attached sheet's layout closely, so the guide shows the
steps on that layout. For the same reason a received sheet is not attached
whole: its wrong steps would be a model too. Its stands give the design, the
size and the place of every row.

The foes' map cards (docs/sprite-prompts/cards/foe.js) attach the same two
kinds, on the layout they ask for: 4 columns x 4 rows, four moments of the
movement a row (from the front, from behind, facing left), then the stands.

docs/sprite-prompts/refs/gait-<body>.png  the pose guide for a kind of body
    that goes on legs (IMAGE 2): biped, quadruped, spider
docs/sprite-prompts/refs/foe-<id>.png  a received foe sheet's `back` and
    `idle` (it stands seen from the side) in the second and third cells of the
    last row, the rest empty (IMAGE 1). Its `side` is one frozen step and
    would be a model for every step, so it is left out. A generator also takes
    an attached figure's size, so these are drawn at the height the card asks.

Run it again when a walk, foe or NPC sheet is received again (the stands are
cut from it), a card's height or background changes (FOES, NPCS), or a pose here
does.
The guides' poses and the cards' words for them go together: walk.js
WALK_ROWS, foe.js GAITS.

Needs numpy and opencv-python.
"""

from __future__ import annotations

import importlib.util
import sys
from collections.abc import Callable
from itertools import pairwise
from pathlib import Path
from types import ModuleType

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "docs" / "sprite-prompts" / "refs"

# the walk sheets (pack-sheets.py SHEETS) and their files' names here
WALKERS = {
    "farmerWalk": "farmer",
    "fisherWalk": "fisher",
    "travelerWalk": "traveler",
}

GREEN, BLUE, MAGENTA = "#00FF00", "#0000FF", "#FF00FF"
# the NPCs who walk (pack-sheets.py `<id>Npc`), by the background their cards ask
# for (cards/npcs.js `bg`), which is not always the one their sheets came on
NPCS = {
    "elder": GREEN,
    "shop": GREEN,
    "guard": GREEN,
    "hunter": MAGENTA,
    "gambler": GREEN,
    "arena": GREEN,
    "blacksmith": GREEN,
    "peddler": GREEN,
}
# What the backgrounds left in those stands (x, y, width and height in sheet
# px), which drawn large would pass for the design: a dark blob between the
# GUARD's spear and his belt, taken out, and pink slivers in the GAMBLER's and
# the PEDDLER's hair, painted over with the hair round them.
BLOB = {"guard": (133, 537, 18, 32)}
SLIVERS = {
    "gambler": [(123, 430, 12, 38), (94, 516, 8, 11), (371, 522, 13, 34)],
    "peddler": [(123, 369, 8, 11)],
}

# ---- the guide. Its canvas, rows and columns are the first walk sheets' own
# (the first hero's feet lines were 233, 470, 711 and 957 px down), its dummy
# as tall standing as the hero was there, which is what the cards ask for
# (cards/common.js WALK_H).
WIDTH, HEIGHT = 1536, 1024
COLS, ROWS = 7, 4
GROUND = [232, 471, 712, 957]
TALL = 200
# drawn this many times larger and brought down once
FINE = 4

Point = tuple[float, float]
Colour = tuple[int, int, int]

# BGR. A limb in front of the body and one behind it (a shade darker), by the
# dummy's own side: L its left, R its right.
PAPER: Colour = (226, 226, 226)
LINE: Colour = (40, 34, 30)
BODY: Colour = (198, 196, 196)
HEAD: Colour = (216, 214, 214)
LIMB: dict[str, tuple[Colour, Colour]] = {
    "L": ((222, 132, 52), (160, 88, 30)),
    "R": ((40, 140, 240), (24, 92, 172)),
}
FOOT: dict[str, tuple[Colour, Colour]] = {
    "L": ((150, 70, 16), (108, 48, 10)),
    "R": ((16, 78, 168), (10, 52, 118)),
}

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


def knee_of(hip: np.ndarray, ankle: np.ndarray, bone: float) -> np.ndarray:
    """Where a leg of two bones that long bends, forward of the line from hip to ankle."""
    line = ankle - hip
    length = min(float(np.hypot(*line)), 2 * bone - 0.5)
    along = line / np.hypot(*line)
    out = np.array([along[1], -along[0]])
    bend = np.sqrt(max(bone * bone - length * length / 4, 0))
    return hip + along * length / 2 + (out if out[0] > 0 else -out) * bend


class Dummy:
    """The dummy of one frame, its middle at `x` and its feet line at `ground`; `way` -1 mirrors it."""

    def __init__(self, canvas: np.ndarray, x: float, ground: float, way: int) -> None:
        self.canvas, self.x, self.ground, self.way = canvas, x, ground, way

    def at(self, p: Point | np.ndarray) -> tuple[int, int]:
        x, y = self.x + self.way * float(p[0]), self.ground + float(p[1])
        return round(x * FINE), round(y * FINE)

    def limb(self, points: list[Point], wide: float, colour: Colour) -> None:
        """A limb through the points, outlined whole before it is filled."""
        px = [self.at(p) for p in points]
        for width, ink in ((wide + 5, LINE), (wide, colour)):
            for a, b in pairwise(px):
                cv2.line(self.canvas, a, b, ink, round(width * FINE), cv2.LINE_AA)

    def oval(self, p: Point, rx: float, ry: float, colour: Colour, rim: float) -> None:
        for more, ink in ((rim, LINE), (0.0, colour)):
            axes = (round((rx + more) * FINE), round((ry + more) * FINE))
            cv2.ellipse(self.canvas, self.at(p), axes, 0, 0, 360, ink, -1, cv2.LINE_AA)

    def shape(self, points: list[Point], colour: Colour) -> None:
        px = np.array([self.at(p) for p in points], np.int32)
        cv2.polylines(self.canvas, [px], True, LINE, 5 * FINE, cv2.LINE_AA)
        cv2.fillPoly(self.canvas, [px], colour, cv2.LINE_AA)


def from_side(d: Dummy, near: str, phase: str, lead: str) -> None:
    """Seen from the side, walking to the right (the dummy's `way` mirrors
    it): `near` the side of its own toward the viewer, `lead` the leading."""
    hip = HIP[phase]
    far = "L" if near == "R" else "R"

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
        d.limb([shoulder, elbow, hand], 14, LIMB[own][behind])
        d.oval(hand, 9.5, 9.5, LIMB[own][behind], 2.5)

    arm(far)
    leg(far)
    leg(near)
    d.shape([(-22, hip - 50), (22, hip - 50), (23, hip + 2), (-23, hip + 2)], BODY)
    d.oval((4, hip - 96), 53, 50, HEAD, 2.5)
    d.oval((52, hip - 84), 7, 6, HEAD, 2.5)
    d.oval((34, hip - 92), 5, 10, LINE, 0)
    arm(near)


def from_front(d: Dummy, back: bool, phase: str, lead: str) -> None:
    """Seen from the front (its left limbs on the picture's right) or, with
    `back`, from behind (its left limbs on the picture's left)."""
    hip = HIP[phase]
    trail = "L" if lead == "R" else "R"
    side = {"L": -1 if back else 1, "R": 1 if back else -1}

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
            dark = (int(ink[0] * 0.55), int(ink[1] * 0.55), int(ink[2] * 0.55))
            d.oval((ankle[0], ay + 3), 6.5 * size, 9 * size, dark, 0)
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
            lit = (
                min(255, int(ink[0] * 1.35) + 18),
                min(255, int(ink[1] * 1.35) + 18),
                min(255, int(ink[2] * 1.35) + 18),
            )
            d.oval((ankle[0], ay + 7 * size), 12.5 * size, 6 * size, lit, 2.5)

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
                (s * (38 - 16 * m), hip - 20.0),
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
        d.limb([shoulder, elbow, hand], 14, LIMB[own][int(away)])
        d.oval(hand, r, r, LIMB[own][int(away)], 2.5)

    swings = {lead: -SWING[phase], trail: SWING[phase]}
    behind = [own for own in "LR" if swings[own] and (swings[own] > 0) == back]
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
    d.shape([(-29, hip - 50), (29, hip - 50), (27, hip + 3), (-27, hip + 3)], BODY)
    if phase == "passing" and not back:
        d.oval((side[trail] * 16, hip + 8), 11, 11, LIMB[trail][0], 2.5)
    d.oval((0, hip - 96), 57, 50, HEAD, 2.5)
    if not back:
        for x in (-20, 20):
            d.oval((x, hip - 88), 6, 10, LINE, 0)
    for own in "LR":
        if own not in behind:
            arm(own, swings[own])


def guide() -> np.ndarray:
    """The dummy's walk on the walk sheets' layout: a row a way (toward the
    camera, away from it, to the right, to the left), each a stand and six.
    Its left foot leads the first step, but in the last row, which is the
    third mirrored, as the game mirrors a side: the far leg leads in both."""
    canvas = np.full((HEIGHT * FINE, WIDTH * FINE, 3), PAPER, np.uint8)
    for row in range(ROWS):
        for col in range(COLS):
            phase = "stand" if col == 0 else PHASES[(col - 1) % 3]
            first = "R" if row == 3 else "L"
            lead = first if col <= 3 else ("L" if first == "R" else "R")
            x = WIDTH / COLS * (col + 0.5)
            d = Dummy(canvas, x, GROUND[row], -1 if row == 3 else 1)
            if row < 2:
                from_front(d, row == 1, phase, lead)
            else:
                from_side(d, "R" if row == 2 else "L", phase, lead)
    return cv2.resize(canvas, (WIDTH, HEIGHT), interpolation=cv2.INTER_AREA)


# ---- the foes' gait guides. One pose of a body is written once, in the round,
# and drawn from the front, from behind and from the side, so the three rows
# show one moment in a column without being kept in step by hand.

MAP_COLS, MAP_ROWS = 4, 4
# Feet lines that leave the tallest foes (200 px) as much room between the
# rows as at the canvas edges, 45 px: the cards ask for 40 or more.
MAP_GROUND = [245, 490, 734, 979]
# What is nearer the viewer is lower on the canvas and larger, by px of depth.
TILT, NEARER = 0.2, 0.0028

# forward, out to its own left, up from the ground
Joint = tuple[float, float, float]
# (what the legs do, the side whose leg leads)
Moment = tuple[str, str]
OUTWARD = {"L": 1, "R": -1}


def bent(root: Joint, ankle: Joint, bone: float, way: int) -> Joint:
    """The knee between them, bent forward (`way` 1) or back (-1)."""
    x, up = knee_of(
        np.array([way * root[0], -root[2]]), np.array([way * ankle[0], -ankle[2]]), bone
    )
    return way * float(x), (root[1] + ankle[1]) / 2, -float(up)


class Figure:
    """A dummy in the round, seen from the `view` "front", "back" or "side"
    (facing left, its own left side toward the viewer)."""

    def __init__(self, view: str) -> None:
        self.view = view
        self.parts: list[tuple[float, Callable[[Dummy], None]]] = []
        self.low = -1000.0

    def depth(self, p: Joint) -> float:
        return {"front": p[0], "back": -p[0], "side": p[1]}[self.view]

    def size(self, p: Joint) -> float:
        return 1 + NEARER * self.depth(p)

    def flat(self, p: Joint) -> Point:
        x = {"front": p[1], "back": -p[1], "side": -p[0]}[self.view]
        return x, TILT * self.depth(p) - p[2]

    def aside(self, own: str, by: float) -> float:
        """How far forward a leg stands from the side, so that the far one
        shows beside the near one."""
        return by if self.view == "side" and own == "R" else 0.0

    def limb(
        self, joints: list[Joint], wide: float, colour: Colour, over: float = 0
    ) -> None:
        """`over`: this much nearer than it is, to be drawn over its neighbour."""
        depth = sum(map(self.depth, joints)) / len(joints)
        width = wide * (1 + NEARER * depth)
        points = [self.flat(j) for j in joints]
        self.parts.append((depth + over, lambda d: d.limb(points, width, colour)))

    def ball(
        self,
        p: Joint,
        radii: Joint,
        colour: Colour,
        over: float = 0,
        rim: float = 2.5,
    ) -> None:
        """`radii`: along the body, across it, up."""
        size, at = self.size(p), self.flat(p)
        rx = size * (radii[0] if self.view == "side" else radii[1])
        ry = size * radii[2]
        self.parts.append(
            (self.depth(p) + over, lambda d: d.oval(at, rx, ry, colour, rim))
        )

    def trunk(self, balls: list[tuple[Joint, Joint]]) -> None:
        """Balls (a middle, its radii) in one outline."""
        for rim, ink in ((2.5, LINE), (0.0, BODY)):
            for middle, radii in balls:
                # at the trunk's own depth, all the outlines first
                self.ball(middle, radii, ink, -self.depth(middle), rim)

    def face(self, p: Joint, r: float, wide: bool) -> None:
        """The eyes on a head at `p`, the one toward the viewer from the side."""
        if self.view == "back":
            return
        side = self.view == "side"
        for own in "L" if side else "LR":
            eye = (
                p[0] + r * (0.55 if side else 0.9),
                p[1] + OUTWARD[own] * r * (0.9 if side else 0.4),
                p[2] + r * (0.12 if side else 0.3),
            )
            if wide:
                self.ball(eye, (9, 9, 12), (250, 250, 250), 50)
            self.ball(eye, (4.5, 4.5, 6 if wide else 8), LINE, 51, 0)

    def foot(self, ankle: Joint, own: str, toe: float, long: float, dark: bool) -> None:
        """A foot `long` from its ankle to its toe, which is up by `toe`
        degrees; from behind, a raised heel shows the sole."""
        c, s = np.cos(np.radians(toe)), np.sin(np.radians(toe))
        heel, tip = (
            (
                float(ankle[0] + x * c + 5 * s),
                ankle[1],
                float(ankle[2] + x * s - 5 * c),
            )
            for x in (-0.4 * long, long)
        )
        r = 7.5
        ink = FOOT[own][int(dark)]
        wide = 2 * r + (0 if self.view == "side" else 9)
        self.limb([heel, tip], wide, ink, 3)
        drawn = wide / 2 * (self.size(heel) + self.size(tip)) / 2 + 2.5
        for end in (heel, tip):
            self.low = max(self.low, self.flat(end)[1] + drawn)
        if self.view == "back" and toe < -20:
            sole = ((heel[0] + tip[0]) / 2, ankle[1], (heel[2] + tip[2]) / 2)
            shade = (int(ink[0] * 0.55), int(ink[1] * 0.55), int(ink[2] * 0.55))
            self.ball(sole, (6, 6, 9), shade, 40, 0)

    def draw(self, canvas: np.ndarray, x: float, ground: float) -> None:
        """Its lowest foot on the line, the parts from the farthest on."""
        d = Dummy(canvas, x, ground - self.low, 1)
        for _, part in sorted(self.parts, key=lambda p: p[0]):
            part(d)


def biped(f: Figure, moment: Moment) -> None:
    """ "open": the leading foot down in front, the other on its toes behind;
    "over": all the weight on the leading leg, the other knee lifted. Small in
    the head and broad in the body, as the golems, the ORC and the YETI are."""
    phase, lead = moment
    hip = {"open": 62, "over": 79}.get(phase, 76)
    lean = OUTWARD[lead] if phase == "over" else 0

    def leaning(x: float, y: float, z: float) -> Joint:
        return x, y + lean * (4 + 0.13 * (z - hip)), z

    for own in "LR":
        out, leads = OUTWARD[own], own == lead
        ankle, toe = (f.aside(own, 14), out * 17.0, 12.0), 0.0
        if phase == "open":
            ankle = (42.0, out * 15.0, 14.0) if leads else (-40.0, out * 15.0, 24.0)
            toe = 15.0 if leads else -45.0
        elif phase == "over":
            ankle = (0.0, out * 11.0, 12.0) if leads else (20.0, out * 20.0, 48.0)
            toe = 0.0 if leads else -24.0
        root = leaning(0, out * 16, hip)
        dark = f.depth(ankle) < (0 if f.view == "side" else -10)
        knee = bent(root, ankle, 33, 1)
        f.limb([root, knee, ankle], 20, LIMB[own][int(dark)], 1)
        f.foot(ankle, own, toe, 20, dark)

        # an arm goes with the other side's leg
        swing = {"open": 42.0, "over": 18.0}.get(phase, 0.0) * (-1 if leads else 1)
        turn = np.radians(swing)
        root = leaning(0, out * 45, hip + 56)
        spread = 14 if phase == "alert" else 7
        elbow = (
            float(root[0] + 25 * np.sin(turn)),
            root[1] + out * spread,
            float(root[2] - 25 * np.cos(turn)),
        )
        turn += np.radians(70 if phase == "alert" else 26)
        hand = (
            float(elbow[0] + 23 * np.sin(turn)),
            elbow[1],
            float(elbow[2] - 23 * np.cos(turn)),
        )
        if f.view != "side":
            dark = phase == "open" and f.depth(hand) < -10
        f.limb([root, elbow, hand], 18, LIMB[own][int(dark)], 2)
        f.ball(hand, (12, 12, 12), LIMB[own][int(dark)], 3)
    f.ball(leaning(0, 0, hip + 32), (31, 46, 42), BODY)
    head = leaning(8, 0, hip + (89 if phase == "alert" else 84))
    f.ball(head, (30, 30, 28), HEAD, 5)
    if f.view == "side":
        f.ball((head[0] + 29, head[1], head[2] - 5), (7, 7, 6), HEAD, 6)
    f.face(head, 27, phase == "alert")


def quadruped(f: Figure, moment: Moment) -> None:
    """A trot, its legs in diagonal pairs, the leading foreleg's with the hind
    leg across. "open": that pair reached forward, the other left behind;
    "over": it carries the body, the other pair folded."""
    phase, lead = moment
    top = {"open": 64, "over": 82}.get(phase, 79)
    for own in "LR":
        out = OUTWARD[own]
        for girdle, way, wide in ((54.0, 1, 18.0), (-54.0, -1, 23.0)):
            leads = (own == lead) == (way == 1)
            root = (girdle, out * wide, top + 2.0)
            ankle, toe = (girdle, out * wide, 12.0), 0.0
            if phase in ("stand", "alert"):
                aside = f.aside(own, 20)
                root = (girdle + aside / 2, root[1], root[2])
                ankle = (girdle + aside, ankle[1], ankle[2])
            if phase == "open":
                reach = 38.0 if leads else -38.0
                ankle = (girdle + reach, out * wide, 13.0 if leads else 21.0)
                toe = 12.0 if leads else -45.0
            elif phase == "over" and not leads:
                ankle, toe = (girdle + 4, out * wide, 46.0), -48.0
            # from the front and behind, all but the pair of legs toward the
            # viewer is behind the body, and of that pair the one left there
            dark = f.depth(ankle) < (0 if f.view == "side" else 28)
            knee = bent(root, ankle, 35, way)
            f.limb([root, knee, ankle], 18, LIMB[own][int(dark)], 2)
            f.foot(ankle, own, toe, 14, dark)
    f.trunk(
        [
            ((-54, 0, top + 14), (28, 31, 27)),
            ((0, 0, top + 17), (66, 30, 25)),
            ((52, 0, top + 16), (31, 32, 32)),
        ]
    )
    if f.view != "front":
        # from behind to its right, clear of the hind legs
        tail = [(-76.0, 0.0, top + 22.0), (-104.0, 0.0, top + 26.0)]
        tail.append((-128.0, 0.0, top + 44.0))
        if f.view == "back":
            tail = [(-80.0, 0.0, top + 20.0), (-88.0, -42.0, top + 22.0)]
            tail.append((-92.0, -66.0, top + 46.0))
        f.limb(tail, 13, BODY, 2)
    rise = 24 if phase == "alert" else 0
    head = (92.0 - rise / 3, 0.0, top + 54.0 + rise)
    f.limb([(60.0, 0.0, top + 24.0), head], 28, HEAD, -20)
    f.ball(head, (29, 28, 25), HEAD, 3)
    f.ball((head[0] + 28, 0, head[2] - 9), (14, 13, 10), HEAD, 4)
    f.face(head, 25, phase == "alert")


# A spider's legs from the head back: where a foot stands round the body, in
# degrees from straight ahead.
ROUND = [33, 68, 108, 145]


def spider(f: Figure, moment: Moment) -> None:
    """Its legs go in two sets of four, the leading side's first and third
    with the other's second and fourth. "lift": that set in the air, reaching
    forward; "down": set down far forward, the other set stretched back."""
    phase, lead = moment
    up = {"down": 46, "alert": 76}.get(phase, 66)
    for own in "LR":
        out = OUTWARD[own]
        for nth, turn in enumerate(ROUND):
            x, y = float(np.cos(np.radians(turn))), float(np.sin(np.radians(turn)))
            leads = (own == lead) == (nth % 2 == 0)
            move, raised = 0.0, 0.0
            if phase == "lift" and leads:
                move, raised = 14.0, 46.0
            elif phase == "down":
                move = 30.0 if leads else -30.0
            elif phase == "alert" and nth == 0:
                move, raised = 16.0, 54.0
            root = (14 + 22 * x, out * 24 * y, float(up))
            tip = (6 + 132 * x + move, out * 132 * y, 6 + raised)
            knee = (10 + 80 * x + move / 2, out * 80 * y, up + 40 + raised * 0.7)
            dark = f.depth(root) < (0 if f.view == "side" else f.depth((14, 0, 0)))
            # from the front and behind they come out from under the body
            under = 0 if f.view == "side" else -300
            f.limb([root, knee, tip], 11, LIMB[own][int(dark)], under)
            f.ball(tip, (7, 7, 7), FOOT[own][int(dark)], under + 60)
            f.low = max(f.low, f.flat(tip)[1] + 7 * f.size(tip) + 2.5)
    f.ball((-46, 0, up + 20), (54, 46, 42), BODY)
    f.ball((14, 0, up), (30, 27, 21), BODY)
    head = (50.0, 0.0, up + 1.0)
    f.ball(head, (24, 27, 23), HEAD, 1)
    f.face(head, 24, phase == "alert")


# a body's dummy and what its legs do in the two moments of a step
BODIES: dict[str, tuple[Callable[[Figure, Moment], None], tuple[str, str]]] = {
    "biped": (biped, ("open", "over")),
    "quadruped": (quadruped, ("open", "over")),
    "spider": (spider, ("lift", "down")),
}


def gait(body: str) -> np.ndarray:
    """A body's movement on the map sheets' layout: a row a way (toward the
    viewer, away from it, to the left), each its left side's step and its
    right's; then the stands, and the side view the moment it notices someone."""
    pose, step = BODIES[body]
    cycle = [(phase, lead) for lead in "LR" for phase in step]
    rows = [[(view, moment) for moment in cycle] for view in ("front", "back", "side")]
    rows.append([(view, ("stand", "L")) for view in ("front", "back", "side")])
    rows[-1].append(("side", ("alert", "L")))
    canvas = np.full((HEIGHT * FINE, WIDTH * FINE, 3), PAPER, np.uint8)
    for ground, row in zip(MAP_GROUND, rows, strict=True):
        for col, (view, moment) in enumerate(row):
            figure = Figure(view)
            pose(figure, moment)
            figure.draw(canvas, WIDTH / MAP_COLS * (col + 0.5), ground)
    return cv2.resize(canvas, (WIDTH, HEIGHT), interpolation=cv2.INTER_AREA)


# ---- the stands


def packer() -> ModuleType:
    """pack-sheets.py as a module: its table of the sheets, how it keys a
    sheet's background away and finds its frames."""
    spec = importlib.util.spec_from_file_location(
        "pack_sheets", ROOT / "scripts" / "pack-sheets.py"
    )
    if spec is None or spec.loader is None:
        sys.exit("cannot load scripts/pack-sheets.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def stands(pack: ModuleType, key: str) -> np.ndarray:
    """A walk sheet's first column on its own background, the canvas, the
    stands' size and places kept, a side the game does not pack drawn as the
    other side's stand mirrored."""
    spec = pack.SHEETS[key]
    path = pack.SRC / spec["file"]
    sheet = cv2.imread(str(path), cv2.IMREAD_UNCHANGED)
    if sheet is None:
        sys.exit(f"cannot read {path}")
    if sheet.shape[2] == 4 and sheet[..., 3].min() == 255:
        sheet = sheet[..., :3]
    names: list[str] = spec["names"]
    masks = pack.frames_of(
        pack.load(path, spec.get("despill", 0)), len(names), spec["cols"]
    )
    # the background as the packer reads it, the middle of the top-left corner
    corner = sheet[:16, :16].reshape(-1, sheet.shape[2]).astype(np.float64)
    out = np.empty_like(sheet)
    out[:] = np.round(np.median(corner, axis=0))
    packed = spec.get("only", names)
    for way in ("down", "up", "right", "left"):
        ys, xs = np.where(masks[names.index(f"{way}0")])
        if f"{way}0" in packed:
            out[ys, xs] = sheet[ys, xs]
            continue
        # stood on this row's own feet line, its head over this row's head
        other = {"right": "left0", "left": "right0"}[way]
        oy, ox = np.where(masks[names.index(other)])
        x = head(ys, xs) + head(oy, ox) - ox
        out[oy + ys.max() - oy.max(), x] = sheet[oy, ox]
    return out


def hero_design(pack: ModuleType) -> np.ndarray:
    """The hero's battle sheet's frame toward the camera, the one away from
    it and its guard to the right, side by side at twice their size."""
    spec = pack.SHEETS["hero"]
    sheet = cv2.imread(str(pack.SRC / spec["file"]))
    if sheet is None:
        sys.exit(f"cannot read {spec['file']}")
    names: list[str] = spec["names"]
    rgba = pack.load(pack.SRC / spec["file"], spec.get("despill", 0))
    masks = pack.frames_of(rgba, len(names), spec["cols"])
    out = np.empty((HEIGHT, WIDTH, 3), np.uint8)
    out[:] = (0, 255, 0)
    for i, name in enumerate(("down0", "up0", "atk6")):
        ys, xs = np.where(masks[names.index(name)])
        cut = np.s_[ys.min() : ys.max() + 1, xs.min() : xs.max() + 1]
        figure = sheet[cut].repeat(2, axis=0).repeat(2, axis=1)
        solid = masks[names.index(name)][cut].repeat(2, axis=0).repeat(2, axis=1)
        h, w = solid.shape
        x, y = WIDTH * (2 * i + 1) // 6 - w // 2, 740 - h
        out[y : y + h, x : x + w][solid] = figure[solid]
    return out


def hero_scale(pack: ModuleType) -> np.ndarray:
    """The hero's walk sheet with its stand toward the camera TALL px high, every
    frame at that one scale, on the guide's canvas, rows and columns; the row
    to the left is the right's mirrored, as in the game (its own is taller)."""
    spec = pack.SHEETS["heroWalk"]
    names: list[str] = spec["names"]
    rgba = pack.load(
        pack.SRC / spec["file"],
        spec.get("despill", 0),
        spec.get("key_hue", 0),
        spec.get("refill", 0),
    )
    masks = pack.frames_of(rgba, len(names), spec["cols"])
    boxes = [cv2.boundingRect(largest(m & (rgba[..., 3] >= 0.5))) for m in masks]
    scale = TALL / boxes[names.index("down0")][3]
    cell = rgba.shape[1] / COLS
    out = plain("#00FF00")
    for ground, way in zip(GROUND, ("down", "up", "right", "left"), strict=True):
        drawn = "right" if way == "left" else way
        frames = [names.index(f"{drawn}{col}") for col in range(COLS)]
        line = max(boxes[i][1] + boxes[i][3] for i in frames)
        for col, i in enumerate(frames):
            x, y, wide, high = boxes[i]
            size = round(wide * scale), round(high * scale)
            figure = cv2.resize(
                alone(rgba, masks[i], None), size, interpolation=cv2.INTER_AREA
            )
            aside = x + wide / 2 - cell * (col + 0.5)
            if way == "left":
                figure, aside = figure[:, ::-1], -aside
            middle = WIDTH / COLS * (col + 0.5) + aside * scale
            over = round((line - y - high) * scale)
            lay(out, figure, round(middle - size[0] / 2), ground - over - size[1])
    return picture(out)


def npc_design(pack: ModuleType, who: str) -> np.ndarray:
    """An NPC's `idle` alone at twice its size, in the middle of its walk
    card's background. The canvas is the walk sheet's: a generator takes an
    attached picture's proportions for its own."""
    key = f"{who}Npc"
    spec = pack.SHEETS[key]
    names: list[str] = spec["names"]
    rgba = pack.load(
        pack.SRC / spec["file"],
        spec.get("despill", 0),
        KEY_HUE.get(key, spec.get("key_hue", 0)),
        spec.get("refill", 0),
    )
    if who in BLOB:
        x, y, wide, high = BLOB[who]
        rgba[y : y + high, x : x + wide, 3] = 0
    for x, y, wide, high in SLIVERS.get(who, []):
        # bluer than green, as no brown is, and no outline
        part = rgba[y : y + high, x : x + wide]
        pink = (part[..., 2] > part[..., 1] + 0.02) & (part[..., 0] > 0.4)
        spot = cv2.dilate(pink.astype(np.uint8), np.ones((3, 3), np.uint8))
        flat = np.round(part[..., :3] * 255).astype(np.uint8)
        part[..., :3] = cv2.inpaint(flat, spot, 3, cv2.INPAINT_TELEA) / 255.0
    masks = pack.frames_of(rgba, len(names), spec["cols"])
    figure = alone(rgba, masks[names.index("idle")], None)
    figure = figure.repeat(2, axis=0).repeat(2, axis=1)
    high, wide = figure.shape[:2]
    out = plain(NPCS[who])
    lay(out, figure, (WIDTH - wide) // 2, (HEIGHT - high) // 2)
    return picture(out)


def head(ys: np.ndarray, xs: np.ndarray) -> int:
    """The middle column of a figure's head, the top 40% of its px's height."""
    top = ys < ys.min() + (ys.max() - ys.min()) * 0.4
    return round(float(xs[top].mean()))


def plain(colour: str) -> np.ndarray:
    """The canvas in one colour ("#RRGGBB"), RGB 0..1."""
    out = np.empty((HEIGHT, WIDTH, 3), np.float32)
    out[:] = np.array([int(colour[i : i + 2], 16) for i in (1, 3, 5)], np.float32) / 255
    return out


def lay(out: np.ndarray, figure: np.ndarray, x: int, y: int) -> None:
    """A premultiplied figure over the canvas, its top left at (x, y)."""
    high, wide = figure.shape[:2]
    under = out[y : y + high, x : x + wide]
    under[:] = figure[..., :3] + under * (1 - figure[..., 3:])


def picture(out: np.ndarray) -> np.ndarray:
    return np.round(out[..., ::-1] * 255).clip(0, 255).astype(np.uint8)


# ---- the foes' stands. By their keys in pack-sheets.py, which are the cards'
# ids: how tall the card asks the foe to stand (`size.map`) and its sheet's
# background (`bg`, RGB), in docs/sprite-prompts/cards/ (a variant stands as
# tall as its kind).
FOES: dict[str, tuple[int, str]] = {
    "king": (160, GREEN),
    "troll": (200, BLUE),
    "mossGolem": (200, BLUE),
    "iceGolem": (200, MAGENTA),
    "flameDrake": (190, GREEN),
    "slime": (170, MAGENTA),
    "goblin": (200, BLUE),
    "bat": (170, GREEN),
    "wolf": (200, GREEN),
    "wasp": (190, GREEN),
    "spider": (200, GREEN),
    "orc": (200, BLUE),
    "wisp": (200, GREEN),
    "frostMoth": (200, GREEN),
    "yeti": (200, GREEN),
    "fireImp": (180, GREEN),
    "salamander": (200, GREEN),
    "goldSlime": (170, BLUE),
    "magmaSlime": (170, BLUE),
    "cursedGoblin": (200, GREEN),
    "silverWasp": (190, GREEN),
    "auroraMoth": (200, GREEN),
    "gildedImp": (180, BLUE),
}
# Marks whose outline touches the figure's own, by sheet: how thick such a
# join is and how large the least of them (sheet px). NIGHT WISP's embers, the
# specks by GLACIER GOLEM's arms, the dot over FIRE IMP's horn. Thinner bits of
# a figure than its mark (the tip of a flame, a claw) stay.
STUCK = {"wisp": (9, 500), "iceGolem": (7, 50), "fireImp": (3, 30)}
# pack-sheets.py `key_hue`, for a sheet the game packs without it: FLAME DRAKE's
# `back` has the background's green, darkened, between the head and the wings,
# and the ELDER's hair a few dull green px between its strands
KEY_HUE = {"flameDrake": 0.1, "elderNpc": 0.1}


def foe(pack: ModuleType, key: str) -> np.ndarray:
    """A foe's `back` and `idle` in their cells of the map sheet's last row, at
    one scale and on one line, all else its card's background."""
    tall, colour = FOES[key]
    spec = pack.SHEETS[key]
    names: list[str] = spec["names"]
    rgba = pack.load(
        pack.SRC / spec["file"],
        spec.get("despill", 0),
        KEY_HUE.get(key, spec.get("key_hue", 0)),
        spec.get("refill", 0),
    )
    masks = pack.frames_of(rgba, len(names), spec["cols"])
    stuck = STUCK.get(key)
    figures = {
        name: alone(rgba, masks[names.index(name)], stuck) for name in ("back", "idle")
    }
    scale = tall / figures["idle"].shape[0]
    out = plain(colour)
    for name, col in (("back", 1), ("idle", 2)):
        figure = figures[name]
        high, wide = (max(1, round(n * scale)) for n in figure.shape[:2])
        # premultiplied, so that no colour of a clear px comes into an edge
        small = cv2.resize(figure, (wide, high), interpolation=cv2.INTER_AREA)
        x = round(WIDTH / MAP_COLS * (col + 0.5) - wide / 2)
        lay(out, small, x, MAP_GROUND[-1] - high)
    return picture(out)


def largest(mask: np.ndarray) -> np.ndarray:
    """The largest piece of a mask, 1 where it is."""
    _, pieces, stats, _ = cv2.connectedComponentsWithStats(
        mask.astype(np.uint8), connectivity=8
    )
    piece = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    return (pieces == piece).astype(np.uint8)


def alone(
    rgba: np.ndarray, mask: np.ndarray, stuck: tuple[int, int] | None
) -> np.ndarray:
    """The figure of a frame cut to its solid px, premultiplied: its largest
    piece, without the marks, drops and embers beside it or `stuck` to it."""
    solid = mask & (rgba[..., 3] >= 0.5)
    own = largest(solid)
    if stuck:
        join, least = stuck
        brush = np.ones((join, join), np.uint8)
        body = cv2.dilate(largest(cv2.erode(own, brush)), brush)
        _, pieces, stats, _ = cv2.connectedComponentsWithStats(
            own & (1 - body), connectivity=8
        )
        marks = np.flatnonzero(stats[:, cv2.CC_STAT_AREA] >= least)
        own[np.isin(pieces, marks[marks > 0])] = 0
        # and what hung on the figure by a mark alone
        own = largest(own)
    # its soft edge with it, and nothing of what was left out
    soft = cv2.dilate(own, np.ones((5, 5), np.uint8)) > 0
    figure = np.where((soft & ~(solid & (own == 0)))[..., None], rgba, 0)
    figure = figure.astype(np.float32)
    figure[..., :3] *= figure[..., 3:]
    x, y, wide, high = cv2.boundingRect(own)
    return figure[y : y + high, x : x + wide]


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    pack = packer()
    pictures = {f"{who}-walk-stands": stands(pack, key) for key, who in WALKERS.items()}
    pictures["hero-design"] = hero_design(pack)
    pictures["hero-walk-scale"] = hero_scale(pack)
    pictures |= {f"npc-{who}-design": npc_design(pack, who) for who in NPCS}
    pictures["walk-guide"] = guide()
    pictures |= {f"gait-{body}": gait(body) for body in BODIES}
    pictures |= {f"foe-{key}": foe(pack, key) for key in FOES}
    for name, picture in pictures.items():
        path = OUT / f"{name}.png"
        if not cv2.imwrite(str(path), picture, [cv2.IMWRITE_PNG_COMPRESSION, 9]):
            sys.exit(f"cannot write {path}")
        print(f"{path.relative_to(ROOT)}: {path.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
