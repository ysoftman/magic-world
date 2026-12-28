"""What the pose guides are drawn with: the canvas, the colours, a flat dummy
(`Dummy`), a dummy in the round (`Figure`) and a foe's sheet of 7 x 4 poses
(`foe_guide`).

A foe's guide is one function that draws it in one moment, seen from one way.
It returns a `Figure`, and `foe_guide` calls it for the 28 cells:

    from .base import BODY, HEAD, OUTWARD, WOOD, Figure, Moment, bent, foe_guide

    def goblin(view: str, m: Moment) -> Figure:
        f = Figure(view)
        hip = {"step": 44, "weight": 40}.get(m.phase, 47)
        for own in "LR":
            out, leads = OUTWARD[own], own == m.lead
            ankle, toe = (f.aside(own, 12), out * 14.0, 11.0), 0.0
            if m.phase == "step":
                ankle = (28.0, out * 12.0, 13.0) if leads else (-26.0, out * 12.0, 22.0)
                toe = 16.0 if leads else -42.0
            ...
            root = (0.0, out * 12.0, float(hip))
            dark = f.member(own, [root, bent(root, ankle, 21, 1), ankle], [17, 15, 12])
            f.foot(ankle, own, toe, 22, dark=dark, toes=3)
        f.trunk([((0, 0, hip + 14), (19, 24, 20)), ((2, 0, hip + 34), (17, 22, 18))])
        head = (6.0, 0.0, hip + 78.0)
        f.ball(head, (36, 42, 34), HEAD, 12)
        f.face(head, 38, "shut" if m.name == "blink" else "open")
        f.taper([hand, (hand[0] + 30, hand[1], hand[2] + 40)], [9, 24], WOOD, 6)
        return f

    GUIDES = {"goblin": lambda: foe_guide("goblin", goblin)}

Units. A joint is (forward, out to its own LEFT, up from the ground), in px of a
dummy about as large as the hero's (200 tall); `foe_guide` brings the whole
sheet to one scale, at which the side view that stands is as tall as the cards
ask (TALLS), so the units need not be exact. Outlines keep their width.

Views. "front" and "back" show the same joints from the two ends, "side" shows
it facing LEFT, its own left side (blue) toward the viewer. A figure is written
once and its rows cannot come apart; `f.view` tells where one needs a hand.

Moments. `m.name` is "stand", "go" (the six columns of the cycle), "breath",
"blink", "notice", "alert" or "alert2". In the cycle `m.beat` is 1 to 6, and for
a body on legs `m.phase` "step", "weight" or "passing" and `m.lead` the side
whose foot leads ("L" in columns 2 to 4). Out of it `m.phase` is the name.

What is drawn over what goes by how near it is; `over` brings a part that much
nearer. Its lowest `foot` stands on the row's line. A figure without feet, or
with `f.air` set, is not brought down: up 0 is the line, and how far it hovers
or leaps over it is seen.

Colours. Its own left limbs are blue and its right ones orange, those behind the
body a shade darker (`member`, `foot` and `hand` see to it). All else is grey or
grey brown: BODY, HEAD, EAR, HORN, WING, WOOD, CLOTH, HAIR, `dim` for the far
one of two.

`foe_guide` prints every pair of pictures that stands nearer than the cards
allow. Draw the pose less wide then, not the dummy smaller: its height is the
scale of the sheet.
"""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass
from itertools import pairwise

import cv2
import numpy as np

# ---- the canvas. Its rows and columns are the first walk sheets' own (the
# first hero's feet lines were 233, 470, 711 and 957 px down), the hero's dummy
# as tall standing as the hero was there, which is what the cards ask for
# (cards/common.js WALK_H).
WIDTH, HEIGHT = 1536, 1024
COLS, ROWS = 7, 4
GROUND = [232, 471, 712, 957]
TALL = 200
# drawn this many times larger and brought down once
FINE = 4

# How tall a foe stands on its map sheet, which is its guide's dummy too
# (`size.map` in docs/sprite-prompts/cards/, a variant's its kind's): a column
# has room for 179 px, so the widest pose of each sets it.
TALLS = {
    "king": 125,
    "troll": 165,
    "mossGolem": 150,
    "iceGolem": 160,
    "flameDrake": 135,
    "slime": 140,
    "goblin": 160,
    "bat": 105,
    "wolf": 130,
    "wasp": 150,
    "spider": 112,
    "orc": 170,
    "wisp": 200,
    "frostMoth": 145,
    "yeti": 170,
    "fireImp": 150,
    "salamander": 112,
    "goldSlime": 140,
    "magmaSlime": 140,
    "cursedGoblin": 160,
    "silverWasp": 150,
    "auroraMoth": 145,
    "gildedImp": 150,
}
# What the cards ask for between two pictures, so half of it on each side of a
# column (a picture of 179 px has 20 to the canvas edge), and what is left over
# the tallest (200 px on rows 239 apart, as the hero's guide)
ROOM, ROOM_ASIDE, ROOM_ABOVE = 40, 20, 30

Point = tuple[float, float]
Colour = tuple[int, int, int]
# forward, out to its own left, up from the ground
Joint = tuple[float, float, float]
OUTWARD = {"L": 1, "R": -1}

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
# What the hero has none of, plain greys and grey browns so that no design's
# colour is read off a guide
EAR: Colour = (188, 192, 200)
HORN: Colour = (188, 204, 212)
WING: Colour = (184, 178, 172)
HAIR: Colour = (158, 152, 150)
CLOTH: Colour = (152, 162, 172)
WOOD: Colour = (112, 130, 148)
WHITE: Colour = (250, 250, 250)
RIM = 2.5

# What is nearer the viewer is lower on the canvas and larger, by px of depth.
TILT, NEARER = 0.2, 0.0028


def dim(colour: Colour, by: float = 0.78) -> Colour:
    """A shade darker: the far one of two, the inside of an ear."""
    return int(colour[0] * by), int(colour[1] * by), int(colour[2] * by)


def lit(colour: Colour) -> Colour:
    """Lighter, as a toe that points at the viewer."""
    return (
        min(255, int(colour[0] * 1.35) + 18),
        min(255, int(colour[1] * 1.35) + 18),
        min(255, int(colour[2] * 1.35) + 18),
    )


# ---- joints


def knee_of(hip: np.ndarray, ankle: np.ndarray, bone: float) -> np.ndarray:
    """Where a leg of two bones that long bends, forward of the line from hip to ankle."""
    line = ankle - hip
    length = min(float(np.hypot(*line)), 2 * bone - 0.5)
    along = line / np.hypot(*line)
    out = np.array([along[1], -along[0]])
    bend = np.sqrt(max(bone * bone - length * length / 4, 0))
    return hip + along * length / 2 + (out if out[0] > 0 else -out) * bend


def bent(root: Joint, ankle: Joint, bone: float, way: int) -> Joint:
    """The knee between them, bent forward (`way` 1) or back (-1: an elbow, a hock)."""
    x, up = knee_of(
        np.array([way * root[0], -root[2]]), np.array([way * ankle[0], -ankle[2]]), bone
    )
    return way * float(x), (root[1] + ankle[1]) / 2, -float(up)


def hung(root: Joint, swing: float, bone: float, out: float = 0) -> Joint:
    """The end of a bone that hangs from `root`, swung forward by `swing`
    degrees (90 straight ahead, over that up) and `out` px to its left."""
    turn = np.radians(swing)
    x, z = root[0] + bone * np.sin(turn), root[2] - bone * np.cos(turn)
    return float(x), root[1] + out, float(z)


def leant(p: Joint, about: Joint, bow: float = 0, left: float = 0) -> Joint:
    """A joint of a body bowed forward by `bow` degrees and leaning to its own
    left by `left`, about a joint that stays (its hips)."""
    x, y, z = (a - b for a, b in zip(p, about, strict=True))
    c, s = np.cos(np.radians(bow)), np.sin(np.radians(bow))
    x, z = x * c + z * s, z * c - x * s
    c, s = np.cos(np.radians(left)), np.sin(np.radians(left))
    y, z = y * c + z * s, z * c - y * s
    return float(about[0] + x), float(about[1] + y), float(about[2] + z)


def curve(
    points: list[tuple[float, ...]], closed: bool, steps: int = 8
) -> list[tuple[float, ...]]:
    """A smooth line through the points (Catmull-Rom), flat or in the round."""
    p = np.array(points, float)
    n = len(p)
    if n < 3:
        return points
    out: list[tuple[float, ...]] = []
    for i in range(n if closed else n - 1):
        if closed:
            a, b, c, d = p[i - 1], p[i], p[(i + 1) % n], p[(i + 2) % n]
        else:
            a, b, c, d = p[max(i - 1, 0)], p[i], p[i + 1], p[min(i + 2, n - 1)]
        for t in np.arange(steps) / steps:
            q = 2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t
            q = (q + (3 * b - a - 3 * c + d) * t**3) / 2
            out.append(tuple(map(float, q)))
    if not closed:
        out.append(tuple(map(float, p[-1])))
    return out


class Dummy:
    """The dummy of one frame, its middle at `x` and its feet line at `ground`;
    `way` -1 mirrors it. Points are px from there, y down. `scale` is the
    figure's, its outlines keep their width."""

    def __init__(
        self, canvas: np.ndarray, x: float, ground: float, way: int, scale: float = 1
    ) -> None:
        self.canvas, self.x, self.ground, self.way = canvas, x, ground, way
        self.scale = scale

    def at(self, p: Point | np.ndarray) -> tuple[int, int]:
        x = self.x + self.way * self.scale * float(p[0])
        y = self.ground + self.scale * float(p[1])
        return round(x * FINE), round(y * FINE)

    def limb(self, points: list[Point], wide: float, colour: Colour) -> None:
        """A limb through the points, outlined whole before it is filled."""
        px = [self.at(p) for p in points]
        wide *= self.scale
        for width, ink in ((wide + 5, LINE), (wide, colour)):
            for a, b in pairwise(px):
                cv2.line(self.canvas, a, b, ink, round(width * FINE), cv2.LINE_AA)

    def taper(
        self,
        points: list[Point],
        widths: list[float],
        colour: Colour,
        rim: float = RIM,
    ) -> None:
        """A limb as wide at each point as `widths` says, outlined whole."""
        px = [self.at(p) for p in points]
        round_ = np.arange(24) * (2 * np.pi / 24)
        ring = np.stack([np.cos(round_), np.sin(round_)], axis=1)
        for more, ink in ((rim, LINE), (0.0, colour)):
            radii = [(w * self.scale / 2 + more) * FINE for w in widths]
            for (a, b), (r, q) in zip(pairwise(px), pairwise(radii), strict=True):
                ends = np.concatenate([ring * r + a, ring * q + b])
                hull = cv2.convexHull(np.round(ends).astype(np.int32))
                cv2.fillPoly(self.canvas, [hull], ink)

    def oval(
        self,
        p: Point,
        rx: float,
        ry: float,
        colour: Colour,
        rim: float = RIM,
        turn: float = 0,
    ) -> None:
        """`turn`: degrees clockwise."""
        rx, ry = rx * self.scale, ry * self.scale
        for more, ink in ((rim, LINE), (0.0, colour)):
            axes = (round((rx + more) * FINE), round((ry + more) * FINE))
            angle = self.way * turn
            cv2.ellipse(
                self.canvas, self.at(p), axes, angle, 0, 360, ink, -1, cv2.LINE_AA
            )

    def union(
        self, ovals: list[tuple[Point, float, float]], colour: Colour, joined: bool
    ) -> None:
        """Ovals (a middle, rx, ry) in one outline; `joined`: with what is
        between each and the next, as a body has no waist between two balls.
        Without soft edges, which would show as seams where they meet."""
        turn = np.arange(48) * (2 * np.pi / 48)
        ring = np.stack([np.cos(turn), np.sin(turn)], axis=1)
        for more, ink in ((RIM, LINE), (0.0, colour)):
            rings = [
                ring
                * [(rx * self.scale + more) * FINE, (ry * self.scale + more) * FINE]
                + self.at(p)
                for p, rx, ry in ovals
            ]
            whole = (
                [[a, b] for a, b in pairwise(rings)] if joined else [[a] for a in rings]
            )
            for part in whole or [rings]:
                hull = cv2.convexHull(np.round(np.concatenate(part)).astype(np.int32))
                cv2.fillPoly(self.canvas, [hull], ink)

    def shape(self, points: list[Point], colour: Colour, rim: float = RIM) -> None:
        px = np.array([self.at(p) for p in points], np.int32)
        if rim:
            wide = round(2 * rim * FINE)
            cv2.polylines(self.canvas, [px], True, LINE, wide, cv2.LINE_AA)
        cv2.fillPoly(self.canvas, [px], colour, cv2.LINE_AA)

    def blob(self, points: list[Point], colour: Colour, rim: float = RIM) -> None:
        """A shape with a smooth edge through the points."""
        self.shape([(p[0], p[1]) for p in curve([*points], True)], colour, rim)

    def stroke(
        self, points: list[Point], wide: float = 2.5, colour: Colour = LINE
    ) -> None:
        """A plain line, as a fold, a hem or a shut eye; `wide` in canvas px."""
        px = np.array([self.at(p) for p in points], np.int32)
        cv2.polylines(self.canvas, [px], False, colour, round(wide * FINE), cv2.LINE_AA)


@dataclass(frozen=True)
class Moment:
    """One picture of a guide: "stand", "go" (the cycle, its `beat` 1 to 6),
    "breath", "blink", "notice", "alert", "alert2"."""

    name: str
    beat: int = 0

    @property
    def phase(self) -> str:
        """What the legs do: the leading foot out in front ("step"), taking the
        body, which is at its lowest ("weight"), the other foot going by it,
        the body at its highest ("passing"). Out of the cycle, the name."""
        phases = ("step", "weight", "passing")
        return phases[(self.beat - 1) % 3] if self.beat else self.name

    @property
    def lead(self) -> str:
        """The side whose foot leads, "" out of the cycle."""
        return ("L" if self.beat <= 3 else "R") if self.beat else ""


class Figure:
    """A dummy in the round, seen from the `view` "front", "back" or "side"
    (facing left, its own left side toward the viewer)."""

    def __init__(self, view: str) -> None:
        self.view = view
        self.parts: list[tuple[float, Callable[[Dummy], None]]] = []
        # the lowest foot on the picture, none yet
        self.low: float | None = None
        # off the ground, its feet too: `up` 0 is the line
        self.air = False

    # -- where a joint is on the picture

    def depth(self, p: Joint) -> float:
        """How near the viewer."""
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

    def behind(self, own: str, end: Joint) -> bool:
        """Whether a limb of that side is behind the body: the far one from the
        side, else one whose end is farther than the body's middle."""
        return own == "R" if self.view == "side" else self.depth(end) < -15

    # -- parts

    def paint(self, depth: float, draw: Callable[[Dummy], None]) -> None:
        """Anything flat, drawn in its turn: `draw` has the Dummy, whose (0, 0)
        is the ground under the body's middle, y down."""
        self.parts.append((depth, draw))

    def limb(
        self, joints: list[Joint], wide: float, colour: Colour, over: float = 0
    ) -> None:
        """One width all along."""
        self.taper(joints, [wide] * len(joints), colour, over)

    def taper(
        self,
        joints: list[Joint],
        widths: list[float],
        colour: Colour,
        over: float = 0,
        smooth: bool = False,
    ) -> None:
        """A width a joint: a thigh and a shin, a horn, a tail, a club. `smooth`
        bends it in a curve through the joints."""
        if smooth:
            n = len(joints)
            joints = [(p[0], p[1], p[2]) for p in curve([*joints], False)]
            along = np.linspace(0, n - 1, len(joints))
            widths = [float(w) for w in np.interp(along, np.arange(n), widths)]
        points = [self.flat(j) for j in joints]
        sized = [w * self.size(j) for w, j in zip(widths, joints, strict=True)]
        depth = sum(map(self.depth, joints)) / len(joints)
        self.paint(depth + over, lambda d: d.taper(points, sized, colour))

    def member(
        self,
        own: str,
        joints: list[Joint],
        widths: list[float],
        over: float = 0,
        dark: bool | None = None,
    ) -> bool:
        """An arm or a leg in its side's colour; whether it is behind the body,
        for the hand or the foot on it."""
        if dark is None:
            dark = self.behind(own, joints[-1])
        self.taper(joints, widths, LIMB[own][int(dark)], over)
        return dark

    def ball(
        self,
        p: Joint,
        radii: Joint,
        colour: Colour,
        over: float = 0,
        rim: float = RIM,
        turn: float = 0,
    ) -> None:
        """`radii`: along the body, across it, up. `turn`: degrees clockwise on
        the picture."""
        size, at = self.size(p), self.flat(p)
        rx = size * (radii[0] if self.view == "side" else radii[1])
        ry = size * radii[2]
        self.paint(
            self.depth(p) + over, lambda d: d.oval(at, rx, ry, colour, rim, turn)
        )

    def trunk(
        self,
        balls: list[tuple[Joint, Joint]],
        colour: Colour = BODY,
        over: float = 0,
        joined: bool = False,
    ) -> None:
        """Balls (a middle, its radii) in one outline: any body or head.
        `joined` fills it out between each and the next. It is drawn at the
        depth of the body's middle, 0, and `over`; limbs that come out from
        under it want an `over` less than that."""
        ovals = []
        for p, radii in balls:
            size = self.size(p)
            rx = size * (radii[0] if self.view == "side" else radii[1])
            ovals.append((self.flat(p), rx, size * radii[2]))
        self.paint(over, lambda d: d.union(ovals, colour, joined))

    def shape(
        self,
        joints: list[Joint],
        colour: Colour,
        over: float = 0,
        rim: float = RIM,
        smooth: bool = False,
    ) -> None:
        """A flat piece with its corners in the round: an ear, a wing, a skirt."""
        points = [self.flat(j) for j in joints]
        depth = sum(map(self.depth, joints)) / len(joints)

        def draw(d: Dummy) -> None:
            (d.blob if smooth else d.shape)(points, colour, rim)

        self.paint(depth + over, draw)

    def plate(
        self,
        p: Joint,
        points: list[Point],
        colour: Colour,
        over: float = 0,
        rim: float = RIM,
        smooth: bool = False,
    ) -> None:
        """A piece that faces the viewer: its corners in px from `p` on the
        picture (x right, y down)."""
        (x, y), size = self.flat(p), self.size(p)
        placed = [(x + size * a, y + size * b) for a, b in points]

        def draw(d: Dummy) -> None:
            (d.blob if smooth else d.shape)(placed, colour, rim)

        self.paint(self.depth(p) + over, draw)

    def wing(
        self,
        root: Joint,
        wrist: Joint,
        tips: list[Joint],
        heel: Joint,
        colour: Colour = WING,
        over: float = 0,
        bone: float = 6,
    ) -> None:
        """A skin wing: an arm from the back to the wrist, fingers from there to
        the `tips` (the outermost first), the skin between them and down to
        `heel` on the body, hollow along its edge."""
        edge = [self.flat(t) for t in [*tips, heel]]
        at, top = self.flat(root), self.flat(wrist)
        skin = [at, top, edge[0]]
        for a, b in pairwise(edge):
            # drawn in toward the wrist between two fingers
            hollow = (
                (a[0] + b[0]) / 2 * 0.76 + top[0] * 0.24,
                (a[1] + b[1]) / 2 * 0.76 + top[1] * 0.24,
            )
            arc = curve([a, hollow, b], False, 6)
            skin += [(p[0], p[1]) for p in arc[1:]]
        depth = sum(map(self.depth, [root, wrist, *tips, heel])) / (len(tips) + 3)

        def draw(d: Dummy) -> None:
            d.shape(skin, colour)
            for tip in edge[1:-1]:
                d.taper([top, tip], [bone * 0.7, 1], dim(colour, 0.86), 1.2)
            d.taper([top, edge[0]], [bone, 1.5], dim(colour, 0.86), 1.8)
            d.taper([at, top], [bone * 1.5, bone * 1.2], dim(colour, 0.86), 1.8)

        self.paint(depth + over, draw)

    def face(
        self,
        p: Joint,
        r: float,
        look: str = "open",
        apart: float = 0.4,
        ahead: float = 0.55,
        up: float = 0.1,
        size: float = 1,
        over: float = 50,
    ) -> None:
        """The eyes on a head at `p` of radius `r`, one from the side, none
        from behind: `apart` from its middle from the front, `ahead` of it from
        the side and `up`, all in `r`. `look`: "open", "wide" (larger, as
        dark: white round a small pupil was copied with the pose, and the WOLF
        came with a round white eye for its yellow one), "shut" (a line)."""
        if self.view == "back":
            return
        x, y = self.flat(p)
        places = [x - ahead * r] if self.view == "side" else [x - apart * r]
        if self.view == "front":
            places.append(x + apart * r)
        y -= up * r

        def draw(d: Dummy) -> None:
            for at in places:
                if look == "shut":
                    lid = [(at + a * size, y + b * size) for a, b in LID]
                    d.stroke(lid, 3)
                    continue
                if look == "wide":
                    d.oval((at, y), 8 * size, 13 * size, LINE, 0)
                    continue
                d.oval((at, y), 6 * size, 10 * size, LINE, 0)

        self.paint(self.depth(p) + over, draw)

    def foot(
        self,
        ankle: Joint,
        own: str,
        toe: float = 0,
        long: float = 20,
        *,
        wide: float | None = None,
        heel: float | None = None,
        high: float = 11,
        dark: bool | None = None,
        toes: int = 0,
        claws: bool = False,
        fan: bool = False,
        over: float = 3,
    ) -> None:
        """A foot whose toe is up by `toe` degrees (less than 0: its heel is,
        on tiptoe or in the air). `long` from the ankle to the toe's tip,
        `heel` behind the ankle, `high` from the sole to the ankle, `wide`
        across. A shoe with a toe cap, or bare with that many `toes`, `claws`
        on them; from the side the first of them alone, or all with `fan`.
        From the front the instep and the toe show, from behind the
        heel, and the sole of a foot whose heel is up."""
        if dark is None:
            dark = self.behind(own, ankle)
        ink = FOOT[own][int(dark)]
        across = wide if wide is not None else 0.95 * long
        back = heel if heel is not None else 0.45 * long
        thick = 0.62 * high
        c, s = np.cos(np.radians(toe)), np.sin(np.radians(toe))

        def on(u: float, n: float) -> Joint:
            # along the foot from the ankle, up from it
            x, z = ankle[0] + u * c - n * s, ankle[2] + u * s + n * c
            return float(x), ankle[1], float(z)

        rear, tip = on(-back, -high), on(long, -high)
        low = max(self.flat(rear)[1], self.flat(tip)[1])
        self.low = low if self.low is None else max(self.low, low)
        depth = self.depth(ankle) + over
        if self.view == "side":
            sizes = (long, back, high, thick, across)
            self._foot_side(depth, on, sizes, ink, toes, claws, fan)
            return

        x = self.flat(ankle)[0]
        top = self.flat(on(0, 0.45 * high))[1]
        toe_top, toe_low = self.flat(on(long, thick - high))[1], self.flat(tip)[1]
        heel_low = self.flat(rear)[1]
        neck = 0.36 * across * self.size(ankle)
        ball = 0.5 * across * self.size(tip)
        rest = 0.43 * across * self.size(rear)

        def from_front(d: Dummy) -> None:
            if heel_low > toe_low + 1:
                # its toe up: the sole under it
                sole = [(x - rest, heel_low), (x + rest, heel_low)]
                sole += [(x + ball, toe_low), (x - ball, toe_low)]
                d.shape(sole, dim(ink, 0.55))
            upper = [(x - neck, top), (x + neck, top), (x + ball, toe_top)]
            upper += [(x + ball, toe_low), (x - ball, toe_low), (x - ball, toe_top)]
            d.shape(upper, ink)
            high_ = max((toe_low - toe_top) / 2, 4.0)
            if not toes:
                d.oval((x, toe_low - high_), 0.84 * ball, high_, lit(ink))
                return
            r = ball / toes
            for n in range(toes):
                at = x - ball + r * (2 * n + 1)
                d.oval((at, toe_low - 0.8 * high_), r, high_, lit(ink), 1.8)
                if claws:
                    y = toe_low - 6
                    nail = [(at - 0.6 * r, y), (at + 0.6 * r, y), (at, y + 7)]
                    d.shape(nail, HORN, 1.2)

        def from_behind(d: Dummy) -> None:
            if heel_low > toe_low - 3:
                heel_ = [(x - neck, top), (x + neck, top)]
                heel_ += [(x + rest, heel_low), (x - rest, heel_low)]
                d.shape(heel_, ink)
                return
            # its heel up: the sole faces the viewer, narrow at the heel
            d.shape(
                [
                    (x - neck, min(top, heel_low - 4)),
                    (x + neck, min(top, heel_low - 4)),
                    (x + rest, heel_low),
                    (x - rest, heel_low),
                ],
                ink,
            )
            for by, colour, rim in ((1.0, ink, RIM), (0.58, dim(ink, 0.55), 0.0)):
                mid, half = (heel_low + toe_low) / 2, (toe_low - heel_low) / 2 * by
                half = max(half, 5 * by)
                print_ = [(-0.62 * rest, -half), (0.62 * rest, -half)]
                print_ += [(0.8 * rest, 0.0), (ball, 0.55 * half), (0.5 * ball, half)]
                print_ += [(-0.5 * ball, half), (-ball, 0.55 * half), (-0.8 * rest, 0)]
                d.blob([(x + a * by, mid + b) for a, b in print_], colour, rim)
            for n in range(toes):
                r = ball / toes
                at = (x - ball + r * (2 * n + 1), toe_low - 3)
                d.oval(at, 0.9 * r, 3.5, ink, 1.8)

        self.paint(depth, from_front if self.view == "front" else from_behind)

    def _foot_side(
        self,
        depth: float,
        on: Callable[[float, float], Joint],
        sizes: tuple[float, float, float, float, float],
        ink: Colour,
        toes: int,
        claws: bool,
        fan: bool,
    ) -> None:
        long, back, high, thick, across = sizes
        neck = min(0.36 * across, 0.9 * back)
        profile = [
            (-back, -high),
            (-back, -0.3 * high),
            (-neck, 0.45 * high),
            (neck, 0.45 * high),
            (0.6 * long, 1.05 * thick - high),
            (0.92 * long, 0.8 * thick - high),
            (long, 0.35 * thick - high),
            (long, -high),
        ]
        points = [self.flat(on(u, n)) for u, n in profile]
        tips = [
            self.flat(on(long - (0.45 + 0.85 * n) * thick, 0.42 * thick - high))
            for n in range(max(toes, 1) if fan else 1)
        ]
        nail = [
            self.flat(on(long + u * thick, n * thick - high))
            for u, n in ((-0.1, 0.75), (0.75, 0), (-0.1, 0.1))
        ]
        gap = [self.flat(on(0.72 * long, n)) for n in (0.7 * thick - high, 0.1 - high)]

        def draw(d: Dummy) -> None:
            if claws:
                d.shape(nail, HORN, 1.6)
            d.shape(points, ink)
            if toes:
                for tip in tips:
                    d.oval(tip, 0.52 * thick, 0.42 * thick, lit(ink), 1.8)
            else:
                d.stroke(gap, 1.8)

        self.paint(depth, draw)

    def hand(
        self,
        p: Joint,
        own: str,
        r: float = 10,
        *,
        reach: Joint | None = None,
        fingers: int = 0,
        claws: bool = False,
        dark: bool | None = None,
        over: float = 4,
    ) -> None:
        """A fist with its thumb forward, or open: that many `fingers` spread
        toward `reach` (a direction: forward, to its left, up)."""
        if dark is None:
            dark = self.behind(own, p)
        ink = LIMB[own][int(dark)]
        (x, y), r = self.flat(p), r * self.size(p)
        thumb = self.flat((p[0] + 0.7 * r, p[1], p[2] + 0.4 * r))
        way = self.flat(reach) if reach else (0.0, 1.0)
        length = max(float(np.hypot(*way)), 1e-6)
        # one that points at the viewer is short
        long = r * (0.6 + 0.8 * min(1.0, length / _length(reach)))
        turn = float(np.arctan2(way[1], way[0]))

        def draw(d: Dummy) -> None:
            for n in range(fingers):
                spread = (n / (fingers - 1) - 0.5) * 1.7 if fingers > 1 else 0.0
                c, s = float(np.cos(turn + spread)), float(np.sin(turn + spread))
                root = (x + 0.6 * r * c, y + 0.6 * r * s)
                end = (x + (0.6 * r + long) * c, y + (0.6 * r + long) * s)
                if claws:
                    nail = (end[0] + 0.7 * r * c, end[1] + 0.7 * r * s)
                    d.taper([end, nail], [0.5 * r, 1], HORN, 1.6)
                d.taper([root, end], [0.72 * r, 0.6 * r], ink, 2)
            d.oval((x, y), r, r, ink)
            if not fingers and self.view != "back":
                d.oval(thumb, 0.42 * r, 0.42 * r, ink, 1.8)

        self.paint(self.depth(p) + over, draw)

    # -- on a canvas

    def draw(
        self, canvas: np.ndarray, x: float, ground: float, scale: float = 1
    ) -> None:
        """Its lowest foot on the line, the parts from the farthest on."""
        low = 0.0 if self.air or self.low is None else self.low
        d = Dummy(canvas, x, ground - low * scale, 1, scale)
        for _, part in sorted(self.parts, key=lambda p: p[0]):
            part(d)


LID = [(-7, -1), (-3.5, 2.5), (0, 3.5), (3.5, 2.5), (7, -1)]


def _length(way: Joint | None) -> float:
    return max(float(np.linalg.norm(way)), 1e-6) if way else 1.0


# ---- a foe's sheet

Pose = Callable[[str, Moment], Figure]

# Every cell, by row: from the front, from behind and from the side a stand and
# the cycle; then the stands breathed out and what the side view does standing.
CYCLE = [Moment("stand"), *(Moment("go", beat) for beat in range(1, 7))]
CELLS: list[list[tuple[str, Moment]]] = [
    *([(view, moment) for moment in CYCLE] for view in ("front", "back", "side")),
    [
        *((view, Moment("breath")) for view in ("front", "back", "side")),
        *(("side", Moment(name)) for name in ("blink", "notice", "alert", "alert2")),
    ],
]
# a figure's own canvas (px round its ground point: left and right, above, below)
AROUND, ABOVE, BELOW = 260, 330, 80


@dataclass
class Ink:
    """A figure drawn, cut to its px (FINE a canvas px), and where its left top
    is from its ground point."""

    px: np.ndarray
    x: int
    y: int

    def box(self) -> tuple[float, float, float, float]:
        high, wide = self.px.shape[:2]
        left, top = self.x / FINE, self.y / FINE
        return left, top, left + wide / FINE, top + high / FINE


def inked(
    figure: Figure,
    scale: float,
    around: int = AROUND,
    above: int = ABOVE,
    below: int = BELOW,
) -> Ink:
    size = ((above + below) * FINE, 2 * around * FINE, 3)
    canvas = np.full(size, PAPER, np.uint8)
    figure.draw(canvas, around, above, scale)
    drawn = (canvas != np.array(PAPER, np.uint8)).any(axis=2).astype(np.uint8)
    x, y, wide, high = cv2.boundingRect(drawn)
    cut = canvas[y : y + high, x : x + wide]
    return Ink(cut, x - around * FINE, y - above * FINE)


def foe_guide(who: str, pose: Pose, tall: float | None = None) -> np.ndarray:
    """A foe's guide on the walk sheets' canvas: `pose` in every cell of CELLS
    at the one scale that stands it `tall` (TALLS) from the side. A row's
    stand is in the middle of its column, and all of that view by the same."""
    tall = TALLS[who] if tall is None else tall
    scale = 1.0
    for _ in range(4):
        # not at once: the outlines do not grow with it
        _, top, _, low = inked(pose("side", CYCLE[0]), scale).box()
        scale *= tall / (low - top)
    drawn = [[inked(pose(*cell), scale) for cell in row] for row in CELLS]
    middles: dict[str, int] = {}
    for row, inks in zip(CELLS[:3], drawn, strict=False):
        middles[row[0][0]] = inks[0].x + inks[0].px.shape[1] // 2

    canvas = np.full((HEIGHT * FINE, WIDTH * FINE, 3), PAPER, np.uint8)
    boxes: dict[tuple[int, int], tuple[int, int, int, int]] = {}
    for r, (row, inks) in enumerate(zip(CELLS, drawn, strict=True)):
        for c, ((view, _), ink) in enumerate(zip(row, inks, strict=True)):
            high, wide = ink.px.shape[:2]
            x = round(WIDTH / COLS * (c + 0.5) * FINE) - middles[view] + ink.x
            y = GROUND[r] * FINE + ink.y
            boxes[r, c] = x, y, x + wide, y + high
            part = ink.px[max(-y, 0) :, max(-x, 0) :]
            under = canvas[max(y, 0) : y + high, max(x, 0) : x + wide]
            part = part[: under.shape[0], : under.shape[1]]
            np.copyto(under, part, where=(part != np.array(PAPER, np.uint8)))
    report(who, scale, boxes)
    return cv2.resize(canvas, (WIDTH, HEIGHT), interpolation=cv2.INTER_AREA)


def report(
    who: str, scale: float, boxes: dict[tuple[int, int], tuple[int, int, int, int]]
) -> None:
    """The widest picture, and all that are nearer each other or the edges than
    the cards ask (cells by row and column from 1)."""

    def name(cell: tuple[int, int]) -> str:
        return f"row {cell[0] + 1} column {cell[1] + 1}"

    at = {cell: [n / FINE for n in box] for cell, box in boxes.items()}
    widest = max(at, key=lambda cell: at[cell][2] - at[cell][0])
    wide = at[widest][2] - at[widest][0]
    print(f"gait-{who}: drawn at {scale:.3f}, the widest {name(widest)}, {wide:.0f} px")
    for cell, (left, top, right, low) in at.items():
        room = min(left, WIDTH - right)
        if room < ROOM_ASIDE:
            print(f"  {name(cell)}: {room:.0f} px to the side, {ROOM_ASIDE} asked")
        room = min(top, HEIGHT - low)
        if room < ROOM_ABOVE:
            print(f"  {name(cell)}: {room:.0f} px to the edge, {ROOM_ABOVE} asked")
        for step in ((0, 1), (1, -1), (1, 0), (1, 1)):
            other = at.get((cell[0] + step[0], cell[1] + step[1]))
            if other is None:
                continue
            aside = max(other[0] - right, left - other[2])
            below = other[1] - low
            if aside < ROOM and below < ROOM_ABOVE:
                gap = below if step[0] else aside
                asked = ROOM_ABOVE if step[0] else ROOM
                next_ = name((cell[0] + step[0], cell[1] + step[1]))
                print(f"  {name(cell)} and {next_}: {gap:.0f} px, {asked} asked")
