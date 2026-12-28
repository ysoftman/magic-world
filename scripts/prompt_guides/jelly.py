"""The jellies' guides: a hop on the spot, the SLIME's with its pointed tip and
the KING SLIME's with its crown.

The numbers in POSES are the ones the cards say
(docs/sprite-prompts/cards/gaits/jelly.js): change both together. No line marks
the ground: received slimes came with landing marks under a leaping body, and a
generator copies what a guide shows. The stand in column 1 is what the others
are measured by.
"""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass, field, replace

import cv2
import numpy as np

from .base import (
    BODY,
    CLOTH,
    LID,
    LINE,
    RIM,
    TALLS,
    WHITE,
    Colour,
    Dummy,
    Figure,
    Moment,
    Point,
    curve,
    dim,
    foe_guide,
    lit,
)

# Half an outline: how far out (of the body's half width) at each height (of the
# body's), from the middle of the base to the middle of the top. "own" is a
# kind's own (Kind).
SHAPES: dict[str, list[Point]] = {
    # pressed: flat all over, its sides bulging low
    "cushion": [(0, 0), (0.45, 0), (0.78, 0.02), (0.96, 0.14), (1, 0.33)]
    + [(0.95, 0.54), (0.8, 0.76), (0.48, 0.93), (0, 1)],
    # stretched, its foot still down
    "column": [(0, 0), (0.45, 0), (0.78, 0.015), (0.96, 0.09), (1, 0.22)]
    + [(0.96, 0.42), (0.85, 0.66), (0.63, 0.86), (0.34, 0.97), (0, 1)],
    # stretched in the air, its underside drawn together
    "drop": [(0, 0), (0.26, 0.02), (0.52, 0.11), (0.79, 0.27), (0.97, 0.46)]
    + [(1, 0.58), (0.91, 0.74), (0.68, 0.89), (0.36, 0.98), (0, 1)],
    "ball": [(0, 0), (0.38, 0.03), (0.71, 0.14), (0.93, 0.31), (1, 0.49)]
    + [(0.94, 0.67), (0.73, 0.85), (0.4, 0.97), (0, 1)],
    # landed: the jelly run down into the rim, narrow above
    "bell": [(0, 0), (0.5, 0), (0.86, 0.015), (0.98, 0.1), (1, 0.22), (0.95, 0.33)]
    + [(0.8, 0.43), (0.7, 0.53), (0.64, 0.67), (0.53, 0.84), (0.3, 0.96), (0, 1)],
    # swung up again, its sides straight
    "straight": [(0, 0), (0.45, 0), (0.77, 0.015), (0.94, 0.09), (1, 0.22)]
    + [(1, 0.43), (0.93, 0.65), (0.74, 0.84), (0.4, 0.97), (0, 1)],
}


@dataclass(frozen=True)
class Pose:
    """`high` and `wide`: times the stand's, the top piece included in the
    height; `lift`: how far off the ground, of the stand's height. `lean`: how
    far the top is behind the base from the side, of the width (less than 0:
    ahead of it); `bulge`: how much farther the front of the rim is out there.
    `tip`: how far the top piece is tipped back (1 all the way, less than 0
    forward), `ride`: how high it rides (-1 pressed into the body, 1 as high as
    it goes). `eyes`: their size, `eye_up`: their height of the body's."""

    high: float
    wide: float
    shape: str = "own"
    lift: float = 0
    lean: float = 0
    bulge: float = 0
    tip: float = 0
    ride: float = 0
    eyes: float = 1
    eye_up: float = 0.48
    look: str = "open"


STAND = Pose(1, 1)
# by a moment's name, the hop by its beat
POSES: dict[str | int, Pose] = {
    "stand": STAND,
    1: Pose(0.75, 1.15, "cushion", lean=0.13, tip=1, ride=-0.3, eye_up=0.42),
    2: Pose(1.2, 0.85, "column", lean=-0.15, tip=0.8, ride=-1, eye_up=0.58),
    3: Pose(1.12, 0.87, "drop", 1 / 8, lean=-0.13, tip=0.45, ride=-0.3, eye_up=0.58),
    4: Pose(1.05, 0.9, "ball", 1 / 4, ride=0.7, eye_up=0.5),
    5: Pose(0.82, 1.15, "bell", bulge=0.2, ride=1, eye_up=0.42),
    6: Pose(1.07, 0.95, "straight", lean=0.08, tip=-0.55, ride=-0.8, eye_up=0.52),
    "breath": Pose(0.94, 1.04, ride=-0.2, eye_up=0.47),
    "blink": replace(STAND, look="shut"),
    "notice": Pose(1.06, 1, lean=-0.15, ride=0.5, eyes=1.25, eye_up=0.52),
    "alert": Pose(1.2, 0.87, "column", ride=1, eyes=1.5, eye_up=0.56),
    "alert2": Pose(
        0.78,
        1.15,
        "cushion",
        lean=-0.16,
        bulge=0.12,
        tip=0.95,
        eye_up=0.4,
        look="narrow",
    ),
}


@dataclass(frozen=True)
class Kind:
    """A jelly in px of its map sheet: `wide` at rest, outline and all; `own`
    its shape at rest (SHAPES); the eyes' half size, `apart` from the middle
    from the front and their places from the side; `wavy`: how deep its rim's
    waves are, `flare`: how far it stands out past the sides, `band`: how high it
    reaches; `rest_tip`: how far its top piece leans back at rest, seen from
    the side, and `behind`: how far it stands behind the middle there; `piece`:
    draws the top piece on the body's top, or measures it."""

    who: str
    wide: float
    own: list[Point]
    eye: Point
    apart: float
    beside: Point
    wavy: float
    flare: float
    band: float
    rest_tip: float
    behind: float
    piece: Callable[[Point, float, float], list[tuple[list[Point], Colour]]]
    smooth: bool
    # darker patches by view: where in shares of its width and height, and
    # half as wide and as high in px
    patches: dict[str, list[tuple[Point, Point]]] = field(default_factory=dict)


def turned(points: list[Point], about: Point, by: float) -> list[Point]:
    """Up is up here; `by` degrees to the picture's right."""
    c, s = float(np.cos(np.radians(by))), float(np.sin(np.radians(by)))
    return [(about[0] + x * c + y * s, about[1] - x * s + y * c) for x, y in points]


def tongue(line: list[Point], at: list[float], radii: list[float]) -> list[Point]:
    """A tip that bends along `line`, its half width at each share `at` of the
    way: its outline."""
    smooth = curve([*line], False, 8)
    wide = np.interp(np.linspace(0, 1, len(smooth)), at, radii)
    left: list[Point] = []
    right: list[Point] = []
    for i, p in enumerate(smooth):
        a, b = smooth[max(i - 1, 0)], smooth[min(i + 1, len(smooth) - 1)]
        along = np.array([b[0] - a[0], b[1] - a[1]])
        x, y = along / max(float(np.hypot(*along)), 1e-6) * float(wide[i])
        right.append((p[0] + float(y), p[1] - float(x)))
        left.append((p[0] - float(y), p[1] + float(x)))
        if i == len(smooth) - 1:
            right.append((p[0] + float(x), p[1] + float(y)))
    return [*right, *left[::-1]]


def drop_tip(top: Point, tip: float, ride: float) -> list[tuple[list[Point], Colour]]:
    """The SLIME's: the body drawn out to a point that bends over."""
    long = 43 + 5 * max(ride, 0)
    line: list[Point] = [(top[0], top[1] - 13 + 3 * min(ride, 0))]
    for n, share in enumerate((0.3, 0.3, 0.24, 0.16)):
        turn = np.radians(tip * (14, 44, 74, 98)[n])
        x, y = line[-1]
        line.append((x + share * long * np.sin(turn), y + share * long * np.cos(turn)))
    # no spike set on a dome: the body's own slopes run up into it
    return [(tongue(line, [0, 0.3, 0.5, 0.78, 1], [21, 17, 11.5, 6, 3.5]), BODY)]


def crown(top: Point, tip: float, ride: float) -> list[tuple[list[Point], Colour]]:
    """The KING SLIME's: a band and three points, as large in every picture."""
    foot = (top[0], top[1] - 14 + (6 if ride > 0 else 5) * ride)
    rim: list[Point] = [(-22, 3), (-11, 0.5), (0, 0), (11, 0.5), (22, 3)]
    rim += [(30, 31), (24, 32), (15, 18), (7, 22), (4, 33), (-4, 33)]
    rim += [(-7, 22), (-15, 18), (-24, 32), (-30, 31)]
    parts = [
        (rim, CLOTH),
        (disc((0, 36), 5, 5), CLOTH),
        (disc((0, 11), 6, 6), dim(CLOTH)),
    ]
    return [(turned(points, foot, 14 * tip), ink) for points, ink in parts]


SLIME = Kind(
    who="slime",
    wide=151,
    own=[
        (0, 0),
        (0.45, 0),
        (0.76, 0.02),
        (0.95, 0.12),
        (1, 0.28),
        (0.94, 0.46),
        (0.79, 0.65),
        (0.57, 0.82),
        (0.3, 0.95),
        (0, 1),
    ],
    eye=(7, 15),
    apart=21,
    beside=(-44, -9),
    wavy=0,
    flare=0,
    band=0.3,
    rest_tip=0.4,
    behind=0.1,
    piece=drop_tip,
    smooth=True,
)
# the SLIME's rare kinds: a fuller drop, its tip nearer upright, the eyes
# farther to the front and smaller
GOLD = replace(
    SLIME,
    who="goldSlime",
    wide=142,
    own=[
        (0, 0),
        (0.45, 0),
        (0.77, 0.02),
        (0.95, 0.11),
        (1, 0.27),
        (0.95, 0.46),
        (0.82, 0.65),
        (0.6, 0.83),
        (0.31, 0.96),
        (0, 1),
    ],
    eye=(7.5, 14),
    apart=19,
    beside=(-46, -13),
    rest_tip=0.3,
    behind=0.12,
)
MAGMA = replace(
    GOLD,
    who="magmaSlime",
    wide=147,
    beside=(-49, -15),
    patches={
        "front": [((0.88, 0.28), (16, 13)), ((0.24, 0.17), (19, 8))],
        "back": [((0.77, 0.36), (22, 18)), ((0.3, 0.17), (29, 8))],
        "side": [((0.84, 0.34), (17, 16)), ((0.62, 0.18), (18, 9))],
    },
)
KING = Kind(
    who="king",
    wide=150,
    own=[
        (0, 0),
        (0.45, 0),
        (0.77, 0.015),
        (0.95, 0.07),
        (1, 0.17),
        (0.95, 0.3),
        (0.85, 0.42),
        (0.83, 0.56),
        (0.76, 0.7),
        (0.58, 0.86),
        (0.32, 0.97),
        (0, 1),
    ],
    eye=(6.5, 13),
    apart=17,
    beside=(-40, -10),
    wavy=5,
    flare=0.13,
    band=0.27,
    rest_tip=0,
    behind=0,
    piece=crown,
    smooth=False,
)


class Jelly:
    """One pose of a kind seen one way, in px from the ground under its middle,
    up being up: its outline and where things on it are."""

    def __init__(self, kind: Kind, pose: Pose, view: str, rest: bool) -> None:
        self.kind, self.pose, self.view = kind, pose, view
        side = view == "side"
        # back and to its own left: right on the picture, but from behind
        self.way = -1 if view == "back" else 1
        self.lean = pose.lean if side else 0.0
        self.bulge = pose.bulge if side else 0.0
        self.tip = pose.tip + (kind.rest_tip if side and rest else 0)
        self.behind = kind.behind if side and pose.shape == "own" else 0.0
        self.half = kind.wide * pose.wide / 2 - RIM
        # the outline's lowest px on the line, or as far over it as it leaps
        self.base = RIM + pose.lift * TALLS[kind.who]
        # as high a body as leaves the whole as high as asked
        self.high = 100.0
        want = pose.high * TALLS[kind.who] - 2 * RIM
        for _ in range(12):
            reach = max(y for points, _ in self.piece() for _, y in points)
            self.high += want - (max(reach, self.base + self.high) - self.base)

    def top(self) -> Point:
        x = (self.lean + self.behind) * 2 * self.half
        return x, self.base + self.high - (4 if self.behind else 0)

    def piece(self) -> list[tuple[list[Point], Colour]]:
        return self.kind.piece(self.top(), self.way * self.tip, self.pose.ride)

    def outline(self) -> list[Point]:
        """Closed, from the middle of the base round by the picture's right."""
        own = self.pose.shape == "own"
        profile = self.kind.own if own else SHAPES[self.pose.shape]
        ring = [*profile, *[(-x, v) for x, v in profile[-2:0:-1]]]
        placed = []
        for u, v in curve([*ring], True, 10):
            if self.pose.shape not in ("own", "bell"):
                u *= 1 + self.kind.flare * float(np.exp(-(((v - 0.12) / 0.1) ** 2)))
            if u < 0:
                u *= 1 + self.bulge * max(0.0, 1 - 2.2 * v)
            # the rim's waves, which end where its side turns up
            wave = 0.5 - 0.5 * float(np.cos(3.5 * np.pi * (u + 1)))
            v += self.kind.wavy / self.high * wave * max(0.0, 1 - v / 0.12)
            placed.append((u * self.half + self.shift(v), max(v, 0.0)))
        # as wide as asked, whatever it leans
        xs = [x for x, _ in placed]
        fit = 2 * self.half / (max(xs) - min(xs))
        return [(x * fit, self.base + v * self.high) for x, v in placed]

    def shift(self, up: float) -> float:
        """How far its lean carries what is `up` of its height."""
        return self.lean * 2 * self.half * max(up, 0) ** 1.2

    def edges(self, outline: list[Point], up: float) -> tuple[float, float]:
        """The body's left and right edge there."""
        y = self.base + up * self.high
        near = [x for x, v in outline if abs(v - y) < 0.03 * self.high]
        return min(near), max(near)


def disc(p: Point, rx: float, ry: float, turn: float = 0) -> list[Point]:
    """An oval's outline, turned by `turn` degrees to the picture's right."""
    ring = np.linspace(0, 2 * np.pi, 48, endpoint=False)
    points = [(rx * float(np.cos(a)), ry * float(np.sin(a))) for a in ring]
    return turned(points, p, turn)


def crossings(outline: list[Point], y: float) -> tuple[float, float]:
    """Its left and right edge at one height, on the line and not near it."""
    xs = [
        a + (b - a) * (y - v) / (w - v)
        for (a, v), (b, w) in zip(outline, outline[1:] + outline[:1], strict=True)
        if v != w and min(v, w) <= y <= max(v, w)
    ]
    return min(xs), max(xs)


def room_for(outline: list[Point], y: float, rx: float, ry: float) -> Point:
    """How far left and right the middle of an oval at that height may be with
    all of it inside: a patch as high as the landing's rim meets the waist over
    it with its upper end."""
    low, high = -np.inf, np.inf
    for turn in np.radians(np.arange(-80, 81, 10)):
        left, right = crossings(outline, y + ry * float(np.sin(turn)))
        half = rx * float(np.cos(turn)) + 3
        low, high = max(low, left + half), min(high, right - half)
    return low, high


def nearest(a: list[Point], b: list[Point]) -> float:
    """How far one outline is from another, 0 where they cross."""
    whole = np.array(a, np.float32)
    return -min(0.0, max(cv2.pointPolygonTest(whole, p, True) for p in b))


def joined(parts: list[list[Point]], bend: float) -> list[Point]:
    """One outline round them all, no corner between two of them sharper than a
    circle `bend` px in radius: jelly runs from one into the other."""
    fine, room = 8, bend + 4
    low = np.min(np.concatenate(parts), axis=0) - room
    size = np.max(np.concatenate(parts), axis=0) + room - low
    mask = np.zeros((round(size[1] * fine), round(size[0] * fine)), np.uint8)
    for part in parts:
        cv2.fillPoly(mask, [np.rint((np.array(part) - low) * fine).astype(np.int32)], 1)
    across = 2 * round(bend * fine) + 1
    round_ = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (across, across))
    mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, round_)
    lines, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    line = max(lines, key=len)[:, 0].astype(float)
    # the steps of the mask evened out
    line = np.mean([np.roll(line, n, 0) for n in range(-12, 13)], axis=0)
    return [(float(x), float(y)) for x, y in line[::6] / fine + low]


def down(points: list[Point]) -> list[Point]:
    return [(x, -y) for x, y in points]


def band_of(jelly: Jelly, outline: list[Point]) -> list[Point]:
    """The base's darker part: the outline under a line that sags in the middle."""
    at = jelly.base + jelly.kind.band * jelly.high

    def line(x: float) -> float:
        sag = 5 * (1 - (x / jelly.half) ** 2)
        wave = 0.6 * jelly.kind.wavy * float(np.cos(4 * np.pi * x / jelly.half))
        return at - sag + wave

    under = [x for x, y in outline if y <= line(x)]
    # what is over the line goes back along it, no wider than the body is there
    band = [(min(max(x, min(under)), max(under)), y) for x, y in outline]
    return [(x, min(y, line(x))) for x, y in band]


def eyes_of(jelly: Jelly, outline: list[Point]) -> list[Point]:
    """Where its two eyes are, the one farther LEFT first."""
    kind, pose = jelly.kind, jelly.pose
    rx, ry = kind.eye[0] * pose.eyes, kind.eye[1] * pose.eyes
    places = kind.beside if jelly.view == "side" else (-kind.apart, kind.apart)
    # gone along with the lean, both by as much, and clear of the edge
    by = jelly.shift(pose.eye_up)
    by += max(0.0, jelly.edges(outline, pose.eye_up)[0] + rx + 9 - by - places[0])
    # where the body narrows upward (a landing's waist) its upper half too,
    # there no wider than at half its height
    half = pose.eye_up + 0.7 * ry / jelly.high
    by += max(0.0, jelly.edges(outline, half)[0] + 0.7 * rx + 5 - by - places[0])
    up = jelly.base + pose.eye_up * jelly.high
    return [(place + by, up) for place in places]


def patches_of(jelly: Jelly, outline: list[Point]) -> list[list[Point]]:
    """Its darker patches, each an outline."""
    kind, pose, view = jelly.kind, jelly.pose, jelly.view
    found: list[list[Point]] = []
    for (across, up), (rx, ry) in kind.patches.get(view, []):
        first = found[0] if found else []
        left, right = jelly.edges(outline, up)
        # as large when the jelly is flat or drawn up, and inside its rim
        x = min(max(left + across * (right - left), left + rx + 5), right - rx - 5)
        own = jelly.base + max(up * jelly.high, ry + 5)
        # down in the landing's rim where the waist over it would push it in
        spots = []
        for y in (own, jelly.base + ry + 3):
            low, high = room_for(outline, y, rx, ry)
            spots.append((min(max(x, low), high), y))
        x, y = min(spots, key=lambda spot: abs(spot[0] - x))
        # the second gives way to the LEFT, a seam between them
        while first and nearest(first, disc((x, y), rx, ry)) < 3:
            x -= 0.5
        # and is cut short on that side where an eye is in its way
        eye = (kind.eye[0] * pose.eyes, kind.eye[1] * pose.eyes)
        faces = [disc(p, *eye) for p in eyes_of(jelly, outline)]
        faces = [] if view == "back" else faces
        while first and any(nearest(e, disc((x, y), rx, ry)) < 2.7 for e in faces):
            x, rx = x + 0.25, rx - 0.25
        found.append(disc((x, y), rx, ry))
    return found


def draw(kind: Kind, view: str, m: Moment) -> Figure:
    pose = POSES[m.beat or m.name]
    jelly = Jelly(kind, pose, view, m.name in ("stand", "breath", "blink"))
    outline = jelly.outline()
    piece = jelly.piece()
    f = Figure(view)
    f.air = True

    def eyes(d: Dummy) -> None:
        rx, ry = kind.eye[0] * pose.eyes, kind.eye[1] * pose.eyes
        for n, (x, up) in enumerate(eyes_of(jelly, outline)):
            if pose.look == "shut":
                d.stroke([(x + a, b - up + 4) for a, b in LID], 3.5)
            elif pose.look == "narrow":
                # the lids come down over them toward the middle of the face
                lid = [(-rx - 2, 0.75 * ry), (rx + 2, 0.1 * ry)]
                if n:
                    lid = [(-rx - 2, 0.1 * ry), (rx + 2, 0.75 * ry)]
                (a, high), (b, low) = lid
                ring = []
                for t in np.linspace(0, 2 * np.pi, 40, endpoint=False):
                    u, v = rx * float(np.cos(t)), ry * float(np.sin(t))
                    ring.append(
                        (x + u, -up - min(v, high + (low - high) * (u - a) / (b - a)))
                    )
                d.shape(ring, LINE, 0)
                d.stroke([(x + u, -up - v) for u, v in lid], 4)
            else:
                d.oval((x, -up), rx, ry, LINE, 0)
                if pose.eyes > 1:
                    d.oval((x - 0.3 * rx, -up - 0.45 * ry), 2.6, 3.4, WHITE, 0)

    def body(d: Dummy) -> None:
        over = [] if kind.smooth else piece
        whole = [outline, *[points for points, _ in piece]] if kind.smooth else []
        # tipped over it hangs free, upright the body's slopes run up into it
        bend = 28 - 23 * abs(jelly.tip)
        d.shape(down(joined(whole, bend) if whole else outline), BODY)
        d.shape(down(band_of(jelly, outline)), dim(BODY, 0.86), 0)
        for patch in patches_of(jelly, outline):
            d.shape(down(patch), dim(BODY, 0.62), 0)
        left, right = jelly.edges(outline, 0.8)
        at = left + 0.2 * (right - left), jelly.base + 0.78 * jelly.high
        d.shape(down(disc(at, 8.5, 4.8, -30)), lit(BODY), 0)
        if view != "back":
            eyes(d)
        for points, ink in over:
            d.shape(down(points), ink)

    f.paint(0, body)
    return f


GUIDES: dict[str, Callable[[], np.ndarray]] = {
    kind.who: (
        lambda kind=kind: foe_guide(kind.who, lambda view, m: draw(kind, view, m))
    )
    for kind in (SLIME, GOLD, MAGMA, KING)
}
