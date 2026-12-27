"""The NIGHT WISP's guide: a flame that floats, one flicker a row.

The numbers in POSES are the ones the cards say
(docs/sprite-prompts/cards/gaits/flame.js): change both together. The core and
its face are the same drawing in every frame of a row. The flame reaches as far
to one side of the frame's middle as to the other in all of them, whatever its
tip does: the packer centres a frame on its outline, so a tip that reached out
alone would push the core the other way. All of it is grey, the tongues too:
in the limbs' blue and orange they would be taken for arms.
"""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass, field, replace

import numpy as np

from .base import (
    BODY,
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
)
from .jelly import disc, down, tongue

OUTER: Colour = dim(BODY, 0.86)
INNER: Colour = (214, 212, 212)
HALO: Colour = (232, 231, 231)
CORE: Colour = (246, 246, 246)
TALL = TALLS["wisp"]
# half the width at rest, outline and all, and the core's middle over the
# lowest lick
HALF = 75
CORE_UP = 62
CORE_R = 35


@dataclass(frozen=True)
class Pose:
    """In px from the middle of the frame and its lowest point, up being up,
    seen from the front (from behind it is mirrored). `wide`: times HALF, how
    far the lowest side tongues reach; `tips`: the tips over the core, each the
    line it follows and its half width at the root; `left` and `right`: how high
    the side tongues stand, of the height."""

    wide: float
    tips: list[tuple[list[Point], float]]
    left: float
    right: float
    eyes: float = 1
    look: str = "open"
    mouth: str = "smile"
    # how far the side tongues are swept to the right, px
    swept: float = 0
    # how far the front of the body is pushed out
    front: float = 0
    side: list[tuple[list[Point], float]] = field(default_factory=list)


def mirrored(pose: Pose) -> Pose:
    return replace(
        pose,
        tips=[([(-x, y) for x, y in line], r) for line, r in pose.tips],
        left=pose.right,
        right=pose.left,
    )


REST = Pose(
    1,
    [([(0, 82), (5, 116), (10, 146), (2, 172), (6, 197)], 42)],
    0.5,
    0.5,
    side=[([(6, 82), (16, 114), (26, 142), (22, 168), (36, 197)], 42)],
)
BENT = Pose(
    1.03, [([(0, 82), (5, 118), (24, 147), (52, 165), (74, 157)], 42)], 0.6, 0.4
)
# by a moment's name, the flicker by its beat
POSES: dict[str | int, Pose] = {
    "stand": REST,
    1: Pose(0.9, [([(0, 82), (0, 118), (0, 150), (0, 176), (0, 197)], 34)], 0.46, 0.46),
    2: BENT,
    3: Pose(
        1.15,
        [
            ([(-16, 80), (-24, 108), (-25, 132), (-22, 151)], 34),
            ([(20, 80), (30, 100), (33, 116), (31, 128)], 30),
        ],
        0.5,
        0.5,
    ),
    4: Pose(
        1,
        [
            ([(-14, 80), (-24, 112), (-21, 140), (-8, 160), (6, 173)], 40),
            ([(24, 76), (33, 88), (35, 97)], 28),
        ],
        0.44,
        0.42,
    ),
    5: mirrored(BENT),
    6: Pose(
        0.95,
        [([(0, 82), (1, 116), (-2, 146), (-9, 170), (-23, 190)], 40)],
        0.42,
        0.5,
    ),
    "breath": Pose(
        1.04,
        [([(0, 80), (8, 110), (12, 138), (-1, 161), (6, 185)], 43)],
        0.47,
        0.47,
        side=[([(6, 80), (19, 108), (29, 134), (20, 158), (35, 185)], 43)],
    ),
    "blink": replace(REST, look="shut"),
    "notice": Pose(
        1,
        [([(4, 82), (8, 118), (8, 150), (2, 178), (-16, 192)], 41)],
        0.56,
        0.56,
        eyes=1.25,
    ),
    "alert": Pose(
        1.08,
        [([(4, 82), (5, 118), (5, 152), (4, 178), (4, 197)], 46)],
        0.7,
        0.7,
        eyes=1.5,
        mouth="round",
    ),
    "alert2": Pose(
        1.06,
        [([(8, 78), (24, 104), (45, 125), (66, 137), (76, 154)], 42)],
        0.42,
        0.5,
        look="narrow",
        mouth="flat",
        swept=12,
        front=12,
    ),
}


def lick(
    line: list[Point], at: list[float], radii: list[float], inner: bool
) -> list[Point]:
    """A tongue of the flame, or the lighter fire inside it: as bent, half as
    thick and shorter, so that it never comes out of it."""
    if not inner:
        return tongue(line, at, radii)
    whole = curve([*line], False, 8)
    short: list[Point] = [(x, y) for x, y in whole[: round(0.8 * len(whole))]]
    return tongue(short, at, [0.5 * r for r in radii])


def flame(pose: Pose, view: str, inner: bool) -> list[list[Point]]:
    """Its tongues, each an outline, the body they are joined to first."""
    half = HALF * pose.wide - RIM
    side = view == "side"
    # round the core, which is in front of the middle from the side
    middle = -pose.front / 2 if side else 0.0
    across, high = (58 if side else 56) + pose.front / 2, 54.0
    if inner:
        middle, across, high = middle - (6 if side else 0), 0.76 * across, 40.0
    parts = [disc((middle, 66), across, high)]
    for line, root in pose.side if side and pose.side else pose.tips:
        if inner and line[-1][1] < 110:
            continue  # a stump: nothing of it shows over the fire round the core
        parts.append(
            lick(
                line,
                [0, 0.3, 0.6, 0.85, 1],
                [root, 0.84 * root, 0.52 * root, 0.18 * root, 1],
                inner,
            )
        )
    for way, share in ((-1, pose.left), (1, pose.right)):
        top = share * TALL - RIM - 1
        # what sets how wide the flame is, as far out at both sides
        edge = way * (half - 4)
        if share > 0.52:
            # risen: straight up beside the core, a short lick left under it
            out = way * min(half - 14, 58)
            line = [
                (way * (18 if inner else 34), 60),
                (out, 78),
                (out + 0.4 * pose.swept, 0.6 * top + 30),
            ]
            line.append((out - 3 * way + pose.swept, top))
            parts.append(lick(line, [0, 0.35, 0.7, 1], [24, 14, 7, 1], inner))
            if not inner:
                low: list[Point] = [(way * 34, 48), (edge - 14 * way, 50)]
                low.append((edge + 3 * way, 63))
                parts.append(tongue(low, [0, 0.55, 1], [20, 10, 1]))
            continue
        # low: the flame's flank drawn out to a point, no arm held up
        line = [
            (way * 22, 56),
            (edge - 19 * way, 58),
            (edge - 4 * way, 0.62 * top + 18),
        ]
        line.append((edge - 2 * way + pose.swept, top))
        if not inner:
            parts.append(tongue(line, [0, 0.4, 0.7, 1], [36, 21, 9, 1]))
    if not inner:
        # drawn down to one point: more of them would pass for feet
        ring: list[Point] = [(46, 40), (31, 23), (16, 15), (9, 9), (5, RIM + 0.5)]
        ring += [(0, 10), (-14, 16), (-31, 23), (-46, 40), (0, 60)]
        parts.append([(x, y) for x, y in curve([*ring], True)])
    return parts


def draw(view: str, m: Moment) -> Figure:
    pose = POSES[m.beat or m.name]
    side = view == "side"
    core = (-23.0 if side else 0.0, float(CORE_UP))
    if view == "back":
        pose = mirrored(pose)
    parts, inside = (flame(pose, view, inner) for inner in (False, True))
    f = Figure(view)
    f.air = True

    def eyes(d: Dummy) -> None:
        rx, ry = 6 * pose.eyes, 12 * pose.eyes
        x, y = core[0] - (7 if side else 0), core[1] + 3
        for way in (-1, 1):
            at = x + way * 17
            if pose.look == "shut":
                d.stroke([(at + a, b - y + 2) for a, b in LID], 3.5)
                continue
            if pose.look == "narrow":
                ring = []
                for t in np.linspace(0, 2 * np.pi, 40, endpoint=False):
                    u, v = rx * float(np.cos(t)), ry * float(np.sin(t))
                    ring.append(
                        (at + u, -y - min(v, 0.42 * ry + way * 0.33 * ry * u / rx))
                    )
                d.shape(ring, LINE, 0)
                lid = [
                    (at + u, -y - 0.42 * ry - 0.33 * ry * way * u / rx) for u in (-9, 9)
                ]
                d.stroke(lid, 4)
                continue
            d.oval((at, -y), rx, ry, LINE, 0)
            if pose.eyes > 1:
                d.oval((at - 0.3 * rx, -y - 0.45 * ry), 2.4, 3.2, WHITE, 0)
        low = core[1] - 17
        if pose.mouth == "round":
            d.oval((x, -low), 4.5, 5.5, LINE, 0)
        elif pose.mouth == "flat":
            d.stroke([(x - 5, -low), (x + 5, -low)], 3)
        else:
            d.stroke([(x + 0.8 * a, 0.9 * b - low - 1) for a, b in LID], 3)

    def body(d: Dummy) -> None:
        for part in parts:
            d.shape(down(part), OUTER)
        for part in parts:
            d.shape(down(part), OUTER, 0)
        for part in inside:
            d.shape(down(part), INNER, 0)
        if view != "back":
            d.shape(down(disc(core, CORE_R, CORE_R)), CORE, 0)
            eyes(d)
            return
        # a glow drawn out to two points, no disc with a clear edge
        for by, ink in ((1.0, HALO), (0.66, CORE)):
            d.shape(down(disc((0, 54), 30 * by, 27 * by)), ink, 0)
            for x, top in ((-9, 88 + 12 * by), (8, 88 + 28 * by)):
                line: list[Point] = [(0, 54), (0.5 * x, 70), (x, 86), (x + 3, top)]
                glow = tongue(line, [0, 0.35, 0.7, 1], [30 * by, 25 * by, 10 * by, 1])
                d.shape(down(glow), ink, 0)

    f.paint(0, body)
    return f


GUIDES: dict[str, Callable[[], np.ndarray]] = {"wisp": lambda: foe_guide("wisp", draw)}
