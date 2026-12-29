"""The pose guides of the foes' battle sheets (4 columns x 3 rows,
docs/sprite-prompts/cards/foe.js), a grey dummy, the same as in the foe's map
guide: the twelve frames of the first sheet for the GOBLIN, whose card alone
attaches them (the others' have their own poses, fill.py), and for every foe the
twelve of the second that go between those.

A foe's guide is one function, as base.py describes them, that draws it in one
of NAMES. `battle_guide` calls it for the twelve cells:

    from .base import Figure, Moment
    from .battle import battle_guide

    # how far the hip is down, the trunk bowed and the body thrown forward
    POSES = {
        "idle": Pose(),
        "idle1": Pose(down=2, head=-3),
        ...
        "lunge": Pose(down=10, bow=35, ahead=40, air=18),
    }

    def goblin(view: str, m: Moment) -> Figure:
        f = Figure(view)
        p = POSES[m.name]
        f.air = p.air > 0
        hip = (p.ahead, 0.0, 47.0 - p.down + p.air)
        ...
        f.face(head, 38, "shut" if m.name == "hurt" else "open")
        return f

    GUIDES = {"goblin": lambda: battle_guide("goblin", goblin)}

Moments. `view` is always "side": it faces LEFT, toward the hero, its own left
limbs (blue) near the viewer and its right ones (orange) far. `m.name` and
`m.phase` are both the frame's name, `m.beat` is its place on the sheet, 1 to
12, and `m.lead` None. So a pose function of a map guide, which takes any `beat`
for a step of its cycle, is not handed these moments: hand it a
`Moment("stand")` for the stand, or share its parts.

The scale. One for the sheet, at which `idle` is as tall as the card asks
(TALLS). Units are as free as in base.py. Outlines keep their width.

The place. Up 0 is the row's line and the lowest `foot` is brought down to it. A
figure without feet, or with `f.air` set (a lunge off the ground, one that
flies), stays as high as it is drawn. Forward 0 has no meaning across the cells:
a picture is in the middle of its column by its own width, moved aside only as
far as its neighbours need it, so a body thrown forward is seen by how it leans
and reaches and not by where it is. The four frames of rest alone are placed by
`idle`, so that feet that stay on their spots do on the guide. The rows share
out what height their tallest pictures leave.

`battle_guide` prints how large the pictures came and every pair that stands
nearer than the 40 px the cards ask. Then draw the pose less wide or less tall,
not the dummy smaller.

The frames between. A foe's second battle sheet has the drawings that go between
those of the first (MOTION, foe.js MOTION_FRAMES). `motion_guide` draws its
guide, at the first one's scale, from the same function: `between` mixes its
poses out of the first's, field by field, and a foe gives by hand those a mix
does not make (a club that hangs at rest has no place to mix from). So of the
first sheet's poses a foe's table has `idle`, which sets the scale, and those its
mixes are made from.
"""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass, fields, is_dataclass, replace
from itertools import pairwise
from typing import Any

import cv2
import numpy as np

from .base import FINE, HEIGHT, PAPER, WIDTH, Figure, Ink, Moment, inked

COLS, ROWS = 4, 3
# in reading order: at rest, one blow, struck and gathering itself
NAMES = [
    "idle", "idle1", "idle2", "idle3",
    "charge", "lunge", "attack", "recover",
    "hurt", "reel", "gather", "rage",
]  # fmt: skip
# The second sheet's: into the blow, through it and out, and between the rest.
# Each with the two of NAMES it is mixed from and how far it is on its way.
MOTION = {
    "ready": ("idle", "recover", 0.35),
    "ready2": ("idle", "recover", 0.5),
    "draw": ("idle", "charge", 0.5),
    "coil": ("lunge", "charge", 1.2),
    "push": ("charge", "lunge", 0.5),
    "swing": ("lunge", "attack", 0.5),
    "follow": ("attack", "recover", 0.5),
    "settle": ("recover", "gather", 0.5),
    "flung": ("hurt", "reel", 0.4),
    "steady": ("reel", "idle", 0.5),
    "uncurl": ("gather", "idle", 0.5),
    "blink": ("idle", "idle", 0),
}

# How tall a foe at rest is on its battle sheet (`size.battle` in
# docs/sprite-prompts/cards/, a variant's its kind's)
TALLS = {
    "king": 225,
    "troll": 250,
    "mossGolem": 270,
    "iceGolem": 280,
    "flameDrake": 260,
    "slime": 220,
    "goblin": 240,
    "bat": 200,
    "wolf": 270,
    "wasp": 270,
    "spider": 220,
    "orc": 250,
    "wisp": 300,
    "frostMoth": 260,
    "yeti": 265,
    "fireImp": 245,
    "salamander": 220,
    "goldSlime": 220,
    "magmaSlime": 220,
    "cursedGoblin": 240,
    "silverWasp": 270,
    "auroraMoth": 260,
    "gildedImp": 245,
}
# what the cards ask for between two pictures and from the canvas edge
ROOM = 40
# a figure's own canvas (px round its ground point: left and right, above, below)
AROUND, ABOVE, BELOW = 440, 460, 160

Pose = Callable[[str, Moment], Figure]
# from a picture's own ground point: where it begins and ends, one way
Span = tuple[float, float]


@dataclass(frozen=True)
class Frame(Moment):
    """One cell of a battle sheet, `beat` its place in reading order from 1."""

    @property
    def phase(self) -> str:
        return self.name

    @property
    def lead(self) -> None:  # ty: ignore[incompatible-property-override]
        """No side leads."""
        return None


def frames(names: list[str]) -> list[Frame]:
    return [Frame(name, n + 1) for n, name in enumerate(names)]


FRAMES = frames(NAMES)


def mixed(a: Any, b: Any, t: float) -> Any:
    """`t` of the way from `a` to `b`, number by number; what is no number, or
    is not in both, is the nearer one's."""
    near = a if t < 0.5 else b
    if isinstance(a, bool | str) or isinstance(b, bool | str):
        return near
    if isinstance(a, int | float) and isinstance(b, int | float):
        return a + (b - a) * t
    if isinstance(a, tuple | list) and isinstance(b, tuple | list):
        if len(a) != len(b):
            return near
        return type(a)(mixed(p, q, t) for p, q in zip(a, b, strict=True))
    if is_dataclass(a) and type(a) is type(b):
        each = {
            f.name: mixed(getattr(a, f.name), getattr(b, f.name), t) for f in fields(a)
        }
        return replace(a, **each)
    return near


def between[P](poses: dict[str, P], own: dict[str, P]) -> dict[str, P]:
    """A foe's poses with MOTION's: its `own`, and the rest mixed. An `idle`
    among its own is what the mixes start from, the stand with all of its
    places written out."""
    of = poses | own
    made = {
        name: mixed(of[a], of[b], t)
        for name, (a, b, t) in MOTION.items()
        if name not in own
    }
    return poses | made | {k: v for k, v in own.items() if k != "idle"}


def spaced(spans: list[Span], wanted: list[float], length: float) -> list[float]:
    """Where the ground points go along `length`: at `wanted`, moved as far as
    ROOM between them and at both ends needs. Without that much room for all,
    the gaps are all as large as they can be."""
    left = length - sum(b - a for a, b in spans)
    room = min(ROOM, left / (len(spans) + 1))
    at = list(wanted)
    low = room
    for i, (a, b) in enumerate(spans):
        at[i] = max(at[i], low - a)
        low = at[i] + b + room
    high = length - room
    for i, (a, b) in reversed(list(enumerate(spans))):
        at[i] = min(at[i], high - b)
        high = at[i] + a - room
    return at


def battle_guide(who: str, draw: Pose, tall: float | None = None) -> np.ndarray:
    """A foe's battle guide, 1536x1024: `draw("side", m)` for every one of
    FRAMES, at the one scale that makes `idle` `tall` (TALLS)."""
    return _guide(f"battle-{who}", draw, FRAMES, TALLS[who] if tall is None else tall)


def motion_guide(who: str, draw: Pose) -> np.ndarray:
    """The guide of its second sheet, the frames of MOTION at the same scale."""
    return _guide(f"motion-{who}", draw, frames(list(MOTION)), TALLS[who])


def _guide(title: str, draw: Pose, cells: list[Frame], tall: float) -> np.ndarray:
    names = [m.name for m in cells]

    def ink(m: Moment, scale: float) -> Ink:
        return inked(draw("side", m), scale, AROUND, ABOVE, BELOW)

    scale = 1.0
    for _ in range(4):
        # not at once: the outlines do not grow with it
        _, top, _, low = ink(FRAMES[0], scale).box()
        scale *= tall / (low - top)
    inks = [ink(m, scale) for m in cells]
    boxes = [i.box() for i in inks]
    # the breath is placed by its first frame, so that its feet stay put
    at_rest = names[:COLS] == NAMES[:COLS]
    for m, (left, top, right, low) in zip(cells, boxes, strict=True):
        if max(-left, right) >= AROUND or -top >= ABOVE or low >= BELOW:
            print(f"  {m.name}: cut off, it is drawn too far from its ground point")

    rows = [range(r * COLS, (r + 1) * COLS) for r in range(ROWS)]
    xs: list[float] = []
    for r, row in enumerate(rows):
        wanted = []
        for c, n in enumerate(row):
            left, _, right, _ = boxes[0 if at_rest and r == 0 else n]
            wanted.append(WIDTH / COLS * (c + 0.5) - (left + right) / 2)
        xs += spaced([(boxes[n][0], boxes[n][2]) for n in row], wanted, WIDTH)
    # the rows' lines, the same gap over, between and under them, where a
    # picture that hangs low is over one that stands low too
    drops = [-min(boxes[n][1] for n in rows[0])]
    for upper, lower in pairwise(rows):
        drops.append(
            max(
                boxes[n][3] - boxes[k][1]
                for n in upper
                for k in lower
                if xs[k] + boxes[k][0] - xs[n] - boxes[n][2] < ROOM
                and xs[n] + boxes[n][0] - xs[k] - boxes[k][2] < ROOM
            )
        )
    foot = max(boxes[n][3] for n in rows[-1])
    gap = (HEIGHT - sum(drops) - foot) / (ROWS + 1)
    lines = [float(y) + gap * (r + 1) for r, y in enumerate(np.cumsum(drops))]

    canvas = np.full((HEIGHT * FINE, WIDTH * FINE, 3), PAPER, np.uint8)
    placed: list[tuple[float, float, float, float]] = []
    for n, ink_ in enumerate(inks):
        x = round(xs[n]) * FINE + ink_.x
        y = round(lines[n // COLS]) * FINE + ink_.y
        part = ink_.px[max(-y, 0) :, max(-x, 0) :]
        high, wide = ink_.px.shape[:2]
        under = canvas[max(y, 0) : y + high, max(x, 0) : x + wide]
        part = part[: under.shape[0], : under.shape[1]]
        np.copyto(under, part, where=(part != np.array(PAPER, np.uint8)))
        placed.append((x / FINE, y / FINE, (x + wide) / FINE, (y + high) / FINE))
    report(title, names, scale, placed, gap)
    return cv2.resize(canvas, (WIDTH, HEIGHT), interpolation=cv2.INTER_AREA)


def report(
    title: str,
    names: list[str],
    scale: float,
    boxes: list[tuple[float, float, float, float]],
    gap: float,
) -> None:
    """How large the pictures are, and all that are nearer each other or the
    edges than the cards ask."""
    print(f"{title}: drawn at {scale:.3f}")
    for r in range(ROWS):
        row = range(r * COLS, (r + 1) * COLS)
        sizes = [
            f"{names[n]} {boxes[n][2] - boxes[n][0]:.0f}x{boxes[n][3] - boxes[n][1]:.0f}"
            for n in row
        ]
        wide = sum(boxes[n][2] - boxes[n][0] for n in row)
        over = wide - (WIDTH - (COLS + 1) * ROOM)
        print(f"  {', '.join(sizes)}" + (f": {over:.0f} px too wide" * (over > 0.5)))
    if gap < ROOM - 0.5:
        print(f"  the three rows: {(ROOM - gap) * (ROWS + 1):.0f} px too high")
    for n, (left, top, right, low) in enumerate(boxes):
        edge = min(left, WIDTH - right, top, HEIGHT - low)
        if edge < ROOM - 1:
            print(f"  {names[n]}: {edge:.0f} px to the edge, {ROOM} asked")
        for k in range(n + 1, len(boxes)):
            other = boxes[k]
            aside = max(other[0] - right, left - other[2])
            below = max(other[1] - low, top - other[3])
            if max(aside, below) < ROOM - 1:
                near = max(aside, below)
                print(f"  {names[n]} and {names[k]}: {near:.0f} px, {ROOM} asked")
