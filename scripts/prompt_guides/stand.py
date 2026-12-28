"""The pose guides of the standing NPCs' cards (docs/sprite-prompts/cards/npcs.js):
the dummy of their walk guides (people.py), dressed as they are, in the 28 frames
of the standing sheet (7 columns x 4 rows).

Row 1 (the breath and the blink), row 2 (the talk) and row 4 (the side and the
back) are drawn here for all eight, from KEEPERS. A person's own file,
stand_<id>.py, has row 3 alone, the seven steps of its act in the card's order:

    from .stand import Arm, Pose

    ACT = [
        # the fist before the belt, the elbow at his side
        Pose(free=Arm((22, -14), (38, -18), "fist")),
        # beside his ear, over his hair; a grin, the chin up 1 art pixel
        Pose(free=Arm((44, -84), (52, -48), "fist"), mouth="smile", bent=-1),
        # held there in a nod, the eyelids half down
        Pose(free=Arm((44, -78), (52, -46), "fist"), eyes="half", bent=2),
        ...
    ]

That file is all it takes: GUIDES has everyone whose file is there. Look at one
while it is drawn, as large as wanted, with

    python3 -I scripts/sprite-prompt-refs.py --only stand-guide-<id>

Joints. (x, y) in px on the picture, from the middle of the hips: x to the
picture's RIGHT, y down. The figure is 200 tall and an art pixel of the cards is
3 px (ART), so: the soles 51, the belt -8, the chest -30, the shoulders -40, the
mouth about -62, the eyes about -80, the top of the head -146. At rest the free
hand hangs at (39, -5) with its elbow at (38, -22), the other holds its thing at
`KEEPERS[id].grip`, to the LEFT (x less than 0). An elbow may stretch the arm a
little: a two-head-tall body's own would not reach its face.

A `Pose` is what differs from the stand at rest. `free` and `hold` are the two
arms, None as they rest; `free` is the blue one, on the RIGHT. A raised arm is
drawn over the body, the head and the hair, its shoulder under a cloak or a
plate; `Arm.last` puts it over the thing held too. `sink`, `head` and `bent` are
in art pixels, as the cards count. `HANDS` has the shapes of a hand.

What the dummy lacks. A thing that turns in the hand is `tilt`. A thing of the
act alone (a coin) is `extra`, a function that draws on a Cell after all else.
What else an act does to the clothes or the thing (a bowstring drawn, a cape's
edge lifted) is a class in the person's own file, of the person in people.py,
with that one method drawn anew; the file names it as WHO, and it dresses all
four rows. In it `c.pose` is the pose (stand_elder.py has such a sleeve).

The turn. The card asks for a figure turned a little to the LEFT, and the
clothes are drawn straight from the front: `turned` moves what is in the middle
of a layer to the left and leaves its edges. An arm is where its joints say.

The place. Rows 1 to 3 stand on one spot, so that all their pictures together
are in the middle of their columns, and the feet are the same px in all 21.
`stand_guide` prints what comes too near, what is higher than the stand and
which columns of the act are one picture.
"""

from __future__ import annotations

import importlib
from collections.abc import Callable
from dataclasses import dataclass, field, replace
from functools import partial
from pathlib import Path

import cv2
import numpy as np

from .base import (
    COLS,
    FINE,
    FOOT,
    GROUND,
    HEIGHT,
    LIMB,
    PAPER,
    RIM,
    ROOM,
    ROOM_ASIDE,
    TALL,
    WIDTH,
    WOOD,
    Colour,
    Dummy,
    Ink,
    Point,
    lit,
)
from .people import HIP, PEOPLE, Cell, Person

# px an art pixel: about 64 of them are the 200 a figure stands tall
ART = 3
HIPS = HIP["stand"]


@dataclass(frozen=True)
class Arm:
    """A hand and its elbow, on the picture from the hips. `shape`: HANDS;
    `turn`: where its fingers point, degrees clockwise from up (90 the RIGHT,
    -90 the LEFT). `last`: over the thing that is held too."""

    hand: Point
    elbow: Point
    shape: str = "loose"
    turn: float = 0
    last: bool = False


@dataclass(frozen=True)
class Pose:
    """How a figure differs from its stand at rest."""

    # the arms, None at rest; `hold` the one with the thing in its hand
    free: Arm | None = None
    hold: Arm | None = None
    # the thing turned about that hand, degrees clockwise
    tilt: float = 0
    # "open", "half", "shut" or "smile" (shut, arched), one for both or
    # (LEFT, RIGHT); `gaze` moves open ones, by a px or two
    eyes: str | tuple[str, str] = "open"
    gaze: Point = (0, 0)
    # "shut", "smile", "small" (half open) or "open"
    mouth: str = "shut"
    # In art pixels: how much lower the shoulders, the chest and the arms are,
    # and the head; the head bent forward (less than 0: the chin up); how far
    # the ends that trail (`Keeper.trails`) are behind
    sink: float = 0
    head: float = 0
    bent: float = 0
    lag: float = 0
    extra: Callable[[Cell], None] | None = None


@dataclass(frozen=True)
class Stance(Cell):
    """A cell of the standing sheet, for what is drawn by its pose."""

    pose: Pose = field(default_factory=Pose)


@dataclass(frozen=True)
class Keeper:
    """What rows 1, 2 and 4 want to know of a person."""

    # the hand that holds, where IMAGE 1 has it; None: empty hands
    grip: Point | None = None
    # its thing stays when the breath lowers the hand on it, and it stands on
    # the ground
    still: bool = False
    planted: bool = False
    # the mouth from the front and from the side
    mouth: Point = (0, -62)
    mouth_side: Point = (24, -63)
    # What trails (the cards' `sway`), by the layer it is drawn in: where it
    # begins to and where it does whole, y from the hips. "sleeve" is one.
    trails: dict[str, Point] = field(default_factory=dict)
    # the hand of row 2: on its way up, up, and the second gesture
    talk: tuple[Arm, Arm, Arm] = (
        Arm((30, -13), (40, -19), "half", 300),
        Arm((43, -32), (42, -16), "open", 12),
        Arm((48, -21), (39, -12), "palm", 90),
    )


# Under a cape the elbow stays in and the hand comes out at its opening
DRAPED = (
    Arm((24, -12), (36, -18), "half", 300),
    Arm((28, -28), (38, -17), "open", 6),
    Arm((36, -19), (36, -13), "palm", 90),
)
HEM = (-5, 25)
KEEPERS: dict[str, Keeper] = {
    "elder": Keeper(
        (-57, -30),
        True,
        True,
        mouth_side=(35, -60),
        trails={"head": (-52, -20), "sleeve": (0, 0)},
    ),
    "shop": Keeper(trails={"under": (-60, 0), "body": HEM}),
    "guard": Keeper((-58, -30), True, True, trails={"head": (-125, -146)}),
    # low, or the bow's upper tip is over its place in IMAGE 1
    "hunter": Keeper((-58, -11), True, trails={"under": HEM, "back": HEM}, talk=DRAPED),
    "gambler": Keeper(
        (-50, -8),
        mouth=(0, -56),
        mouth_side=(24, -60),
        trails={"under": HEM, "body": HEM},
    ),
    "arena": Keeper(trails={"under": HEM, "mantle": HEM}, talk=DRAPED),
    "blacksmith": Keeper(
        (-58, -12),
        mouth=(0, -60),
        mouth_side=(37, -60),
        trails={"head": (-50, -30), "body": HEM},
    ),
    "peddler": Keeper((-54, -16), trails={}),
}

REST = Pose()
OUT = Pose(sink=3, head=2)


def rows(k: Keeper, act: list[Pose]) -> list[list[tuple[str, Pose]]]:
    up, first, second = (Pose(free=arm) for arm in k.talk)
    # from the side the near hand, x the way it faces
    aside = Pose(free=Arm((31, -26), (11, -13), "open", 20))
    return [
        [
            ("front", REST),
            ("front", Pose(sink=2, head=1)),
            ("front", OUT),
            ("front", Pose(sink=1, head=1, lag=1)),
            ("front", Pose(eyes="half")),
            ("front", Pose(eyes="shut")),
            ("front", replace(OUT, eyes="shut")),
        ],
        [
            ("front", up),
            ("front", replace(first, mouth="open")),
            ("front", first),
            ("front", replace(first, mouth="small")),
            ("front", replace(first, eyes="shut")),
            ("front", replace(second, mouth="open")),
            ("front", second),
        ],
        [("front", pose) for pose in act],
        [
            ("side", REST),
            ("side", OUT),
            ("side", Pose(eyes="shut")),
            ("side", replace(aside, mouth="open")),
            ("side", aside),
            ("back", REST),
            ("back", OUT),
        ],
    ]


# ---- how a layer of a figure is moved


class Moved(Dummy):
    """A dummy whose points are moved before they are drawn: the clothes of
    people.py turned, breathed out and bent."""

    def __init__(self, d: Dummy, move: Callable[[float, float], Point]) -> None:
        super().__init__(d.canvas, d.x, d.ground, d.way, d.scale)
        self.move = move

    def at(self, p: Point | np.ndarray) -> tuple[int, int]:
        return super().at(self.move(float(p[0]), float(p[1])))

    def oval(
        self,
        p: Point,
        rx: float,
        ry: float,
        colour: Colour,
        rim: float = RIM,
        turn: float = 0,
    ) -> None:
        # by its edge, which is moved as all else on its layer is
        c, s = np.cos(np.radians(turn)), np.sin(np.radians(turn))
        ring: list[Point] = []
        for t in np.arange(40) * (2 * np.pi / 40):
            x, y = rx * np.cos(t), ry * np.sin(t)
            ring.append((float(p[0] + x * c - y * s), float(p[1] + x * s + y * c)))
        self.shape(ring, colour, rim)


def share(y: float, start: float, end: float) -> float:
    """0 before `start`, 1 past `end`, and evenly between."""
    return min(max((y - start) / (end - start), 0.0), 1.0)


def turned(x: float, half: float, by: float) -> float:
    """The middle of something `half` px wide to a side brought `by` px to the
    left, its edges where they are: a round thing turned a little."""
    return x - by * max(1 - (x / half) ** 2, 0)


def mover(
    k: Keeper, view: str, pose: Pose, layer: str
) -> Callable[[float, float], Point]:
    """Where a point of a layer goes: "under", "legs", "body", "head", "back",
    "mantle", "arms" or "sleeve"."""
    front = view == "front"
    sink, bent = ART * pose.sink, ART * pose.bent
    head = ART * pose.head + max(bent, 0)
    start, end = k.trails.get(layer, (0, 0))

    def move(x: float, y: float) -> Point:
        up = y - HIPS
        low = 0.0
        if layer in ("arms", "sleeve"):
            low = sink
        elif layer == "head":
            # Bent forward, the face comes down more than the crown and the end
            # of a beard less than the chin
            low = head - 0.5 * max(bent, 0) * share(up, -50, -18)
            low += (1.2 if bent > 0 else 1) * bent * max(1 - ((up + 94) / 44) ** 2, 0)
            x = turned(x, 57, 12) if front else x
        elif layer != "legs":
            # the chest sinks onto the hips, which stay with the legs; hair that
            # falls behind goes with the head
            low = sink * share(-up, 8, 45)
            low += (head - sink) * share(-up, 50, 64)
            if front:
                x = x + 5 if layer == "under" else turned(x, 38, 8)
        if pose.lag and layer in k.trails:
            low += ART * pose.lag * (share(up, start, end) if start != end else 1)
        return x, y + low

    return move


# ---- hands

# a shape's fingers: how many, how far they spread and reach, and whether the
# palm is seen
HANDS = {
    # hanging, loosely closed: a ball
    "loose": (0, 0.0, 0.0, False),
    # half closed, its fingers short
    "half": (3, 13.0, 13.0, False),
    # open, the palm to the camera
    "open": (4, 17.0, 18.0, True),
    # open, the back of it to the camera
    "back": (4, 8.0, 17.0, False),
    # the fingers straight and together, as in a salute or a wave
    "flat": (1, 0.0, 19.0, False),
    # and those not made of fingers alone (`draw_hand`): the palm up, its
    # fingers to the side of `turn`; a fist, the knuckles to the camera; round a
    # thing, the thumb on the near side of it
    "palm": (0, 0.0, 0.0, True),
    "fist": (0, 0.0, 0.0, False),
    "grip": (0, 0.0, 0.0, False),
}


def draw_hand(d: Dummy, arm: Arm, ink: Colour, r: float = 9.5) -> None:
    """A hand at `arm.hand`, from the feet line. The thumb is on the side of the
    body: up for a hand that lies across it or out from it."""
    (x, y), turn = arm.hand, np.radians(arm.turn)
    count, spread, reach, palm = HANDS[arm.shape]
    s = 1 if np.sin(turn) >= 0 else -1

    def on(degrees: float, far: float) -> Point:
        t = turn + np.radians(degrees)
        return float(x + far * np.sin(t)), float(y - far * np.cos(t))

    def finger(a: Point, b: Point, wide: float = 6) -> None:
        d.taper([a, b], [wide, wide * 0.85], ink, 1.8)

    if arm.shape == "palm":
        for up in (-7.0, -3.0, 1.0):
            finger((x + s * 6, y + 0.3 * up), (x + s * 19, y + up), 5.5)
        finger((x - s * 1, y - 2), (x + s * 5, y - 13), 5.5)
        d.oval((x, y), 11, 6.5, ink)
        d.oval((x + s * 1.5, y - 1.5), 7, 3, lit(ink), 0)
        return
    if arm.shape == "grip":
        finger((x - s * 5, y - 3), (x - s * 9, y - 15), 6)
        d.oval((x, y), 9, 9.5, ink)
        for up in (-7.5, -2.5, 2.5, 7.5):
            finger((x + s * 1, y + up), (x + s * 17, y + up * 0.9), 5.5)
        return
    thumb = -58 if arm.turn < 0 or arm.turn > 180 else 58
    if count:
        thumb = 62 * (1 if s < 0 else -1)
        finger(on(0, 2), on(thumb, 14))
    if arm.shape == "flat":
        d.taper([on(0, 0), on(0, reach)], [15, 10], ink, 2)
        for by in (-9, 0, 9):
            d.stroke([on(by * 1.6, 10), on(by, reach)], 1.4)
    for n in range(count if arm.shape != "flat" else 0):
        by = (n - (count - 1) / 2) * spread
        finger(on(by, 4), on(by, reach - (abs(by) > 1.2 * spread) * 2))
    d.oval((x, y), r - bool(count), r - bool(count), ink)
    if palm:
        d.oval((x, y), 4.5, 4.5, lit(ink), 0)
    if arm.shape == "fist":
        for by in (-4.0, 0.0, 4.0):
            d.stroke([(x + by, y - 7), (x + by, y - 1)], 1.6)
        d.stroke([(x - 6, y + 1), (x + 6, y + 1)], 1.6)


def draw_mouth(c: Cell, p: Point, look: str) -> None:
    x, y = p
    if look in ("shut", "smile"):
        by, wide = (3.5, 8) if look == "smile" else (0, 5)
        c.fold([(x - wide, y - by), (x, y), (x + wide, y - by)], 2.5)
        return
    rx, ry = (5, 3.5) if look == "small" else (7.5, 7.5)
    if c.view == "side":
        # half of it is seen, and the whole has no room between the eye and the jaw
        rx, ry = 4.4, 4.9
    c.d.oval(c.up([p])[0], rx, ry, (92, 84, 80), 2)


# ---- a figure


def feet(d: Dummy) -> None:
    """Legs and feet turned a little to the left, flat on the line: the same in
    rows 1 to 3 whatever is over them."""
    for own, s in (("R", -1), ("L", 1)):
        x = s * 18.0
        d.limb([(s * 14, HIPS + 2), (s * 16, -30), (x, -12)], 18, LIMB[own][0])
        ink = FOOT[own][0]
        d.shape(
            [(x - 10, -20), (x + 11, -20), (x + 13, 0), (x - 16, 0), (x - 15, -9)], ink
        )
        d.oval((x - 5, -6), 12, 6, lit(ink))


def draw(d: Dummy, k: Keeper, who: Person, view: str, pose: Pose) -> None:
    """A figure in one pose: its layers in the order the walk guides draw them,
    a raised arm over the rest."""
    look = (pose.eyes, pose.eyes) if isinstance(pose.eyes, str) else pose.eyes
    front, back, side = (view == v for v in ("front", "back", "side"))
    plain = Stance(d, view, "stand", 0, look, pose.gaze, pose)

    def on(layer: str) -> Stance:
        return replace(plain, d=Moved(d, mover(k, view, pose, layer)))

    # -- the arms. `x` is the picture's, from the side the way it faces
    way = -1 if back else 1
    shoulders = {"L": (way * 29.0, -40.0), "R": (way * -29.0, -40.0)}
    hang = Arm((way * 39, -5), (way * 38, -22))
    grip = k.grip
    if side:
        shoulders = {"L": (-4.0, -40.0), "R": (6.0, -40.0)}
        hang = Arm((0.5, -2.5), (-4, -20))
        grip = who.grip_side if grip else None
    elif back and who.past[0]:
        hang = replace(hang, hand=(-who.past[0], -5))
    elif who.draped:
        hang = Arm((27, -5), (36, -22))
    if grip and back:
        grip = -grip[0], grip[1]
    free, hold = pose.free or hang, pose.hold
    if grip and not hold:
        bend = ((shoulders["R"][0] + grip[0]) / 2, -24) if side else (way * -43, -24)
        hold = Arm(grip, bend)
    elif not hold:
        hold = Arm((-hang.hand[0], hang.hand[1]), (-hang.elbow[0], hang.elbow[1]))
    dark = {"L": 0, "R": int(side or back and bool(grip))}
    arms, sleeves = on("arms"), on("sleeve")
    gloved = type(who).glove is not Person.glove

    def limb(own: str, arm: Arm, fore: bool = False) -> list[Point]:
        joints = arms.up([shoulders[own], arm.elbow, arm.hand])
        arms.d.limb(joints[fore:], 14, LIMB[own][dark[own]])
        who.sleeve(sleeves, own, joints)
        return joints

    def hand(own: str, arm: Arm, joints: list[Point]) -> None:
        ink = LIMB[own][dark[own]]
        if gloved and own == "L":
            who.glove(arms, own, joints, 9.5)
            ink = WOOD
            if arm.shape == "loose":
                return
        draw_hand(arms.d, replace(arm, hand=joints[2]), ink)

    def whole(own: str, arm: Arm) -> None:
        hand(own, arm, limb(own, arm))

    def both(left_alone: bool) -> None:
        whole("L", free)
        if not left_alone:
            whole("R", hold)

    def held() -> None:
        """The hand that holds, over its thing if it has one."""
        joints = arms.up([shoulders["R"], hold.elbow, hold.hand])
        if not grip:
            hand("R", hold, joints)
            return
        x, y = hold.hand
        c, turn = plain, np.radians(pose.tilt)
        sink = 0 if k.still else ART * pose.sink
        # how far under the hand a thing that is planted ends in people.py, and
        # the line
        ends, line = 53.0, -HIPS - y - 3

        def move(a: float, b: float) -> Point:
            a, b = a - x, b - HIPS - y
            if k.planted and b > 0:
                b *= line / ends
            a, b = (
                a * np.cos(turn) - b * np.sin(turn),
                a * np.sin(turn) + b * np.cos(turn),
            )
            return x + a, HIPS + y + b + sink

        who.thing(replace(c, d=Moved(d, move)), x, y)
        hand("R", hold, joints)

    def head() -> None:
        c = on("head")
        who.head(c)
        if not back:
            draw_mouth(c, k.mouth_side if side else k.mouth, pose.mouth)

    # -- the layers. The hand that holds is before the body, so from behind it is
    # the farthest of all; from the side it is the far one
    away = side or (back and bool(grip))
    if away:
        limb("R", hold)
        held()
    who.under(on("under"))
    covered = back and bool(who.past[0])
    if covered:
        both(away)
    if front:
        feet(d)
    else:
        legs(d, side)
    who.body(on("body"))
    if not who.cloaked:
        head()
    raised = front and pose.free is not None
    if front:
        # what of an arm is under a mantle: its shoulder, or all that hangs
        limb("R", hold) if grip else whole("R", hold)
        limb("L", free) if raised else whole("L", free)
    elif back and not covered:
        both(away)
    if not front:
        who.back(on("back"))
    if side:
        whole("L", free)
    who.mantle(on("mantle"))
    if who.cloaked:
        head()
    if not front:
        return
    # and over it all an arm that is raised, from the elbow on where the mantle
    # hides its shoulder
    fore = type(who).mantle is not Person.mantle
    if grip and pose.hold:
        limb("R", hold, fore)
    if raised and not free.last:
        hand("L", free, limb("L", free, fore))
    if grip:
        held()
    if raised and free.last:
        hand("L", free, limb("L", free, fore))
    if pose.extra:
        pose.extra(plain)


def legs(d: Dummy, side: bool) -> None:
    """The legs from the side and from behind, as the walk guides' stand."""
    for own, s in (("R", 1), ("L", -1)):
        if not side:
            x = s * 16.0
            d.limb([(s * 14, HIPS + 2), (s * 15, -30), (x, -12)], 18, LIMB[own][0])
            edge = [(x - 12, -20.0), (x + 12, -20.0), (x + 15, 0.0), (x - 15, 0.0)]
            d.shape(edge, FOOT[own][0])
            continue
        far = int(own == "R")
        x = 9.0 if far else -7.0
        d.limb([(s * 2, HIPS + 2), (s * 2 + 3, -31), (x, -12)], 17, LIMB[own][far])
        sole = [(-10, -7), (10, -7), (12, 2), (26, 4), (26, 12), (-11, 12)]
        d.shape([(x + a, b - 12) for a, b in sole], FOOT[own][far])


# ---- the sheet

# a figure's own canvas (px round its ground point: to a side, above, below)
AROUND, ABOVE, BELOW = 150, 240, 20


def inked(k: Keeper, who: Person, view: str, pose: Pose) -> Ink:
    size = ((ABOVE + BELOW) * FINE, 2 * AROUND * FINE, 3)
    canvas = np.full(size, PAPER, np.uint8)
    draw(Dummy(canvas, AROUND, ABOVE, -1 if view == "side" else 1), k, who, view, pose)
    drawn = (canvas != np.array(PAPER, np.uint8)).any(axis=2).astype(np.uint8)
    x, y, wide, high = cv2.boundingRect(drawn)
    return Ink(canvas[y : y + high, x : x + wide], x - AROUND * FINE, y - ABOVE * FINE)


def stand_guide(who: str, person: Person, act: list[Pose]) -> np.ndarray:
    """A person's guide, its `act` in the third row."""
    k = KEEPERS[who]
    cells = rows(k, act)
    drawn = [[inked(k, person, *cell) for cell in row] for row in cells]
    # one place for each way it is seen
    reach: dict[str, tuple[float, float]] = {}
    for row, inks in zip(cells, drawn, strict=True):
        for (view, _), ink in zip(row, inks, strict=True):
            left, _, right, _ = ink.box()
            a, b = reach.get(view, (left, right))
            reach[view] = min(a, left), max(b, right)

    canvas = np.full((HEIGHT * FINE, WIDTH * FINE, 3), PAPER, np.uint8)
    boxes: list[list[tuple[float, float]]] = []
    for r, (row, inks) in enumerate(zip(cells, drawn, strict=True)):
        boxes.append([])
        for c, ((view, _), ink) in enumerate(zip(row, inks, strict=True)):
            middle = sum(reach[view]) / 2
            x = round((WIDTH / COLS * (c + 0.5) - middle) * FINE) + ink.x
            y = GROUND[r] * FINE + ink.y
            high, wide = ink.px.shape[:2]
            under = canvas[y : y + high, x : x + wide]
            np.copyto(under, ink.px, where=(ink.px != np.array(PAPER, np.uint8)))
            boxes[-1].append((x / FINE, (x + wide) / FINE))
    report(who, drawn, boxes)
    return cv2.resize(canvas, (WIDTH, HEIGHT), interpolation=cv2.INTER_AREA)


def report(
    who: str, drawn: list[list[Ink]], boxes: list[list[tuple[float, float]]]
) -> None:
    """What the card does not allow, by row and column from 1."""
    wide = max(b - a for row in boxes for a, b in row)
    print(f"stand-guide-{who}: the widest {wide:.0f} px")
    top = drawn[0][0].box()[1]
    for r, (row, inks) in enumerate(zip(boxes, drawn, strict=True)):
        for c, ((left, right), ink) in enumerate(zip(row, inks, strict=True)):
            at = f"  row {r + 1} column {c + 1}:"
            aside = min(left, WIDTH - right)
            if aside < ROOM_ASIDE:
                print(f"{at} {aside:.0f} px to the edge, {ROOM_ASIDE} asked")
            if c and left - row[c - 1][1] < ROOM:
                print(f"{at} {left - row[c - 1][1]:.0f} px to the last, {ROOM} asked")
            if ink.box()[1] < top - 1:
                print(f"{at} {top - ink.box()[1]:.0f} px higher than the stand")
            if ink.box()[3] > 1.5 * RIM:
                print(f"{at} {ink.box()[3]:.0f} px under the feet line")
    if abs(top + TALL) > 4:
        print(f"  stands {-top:.0f} px tall, {TALL} asked")
    for a, one in enumerate(drawn[2]):
        for b, two in enumerate(drawn[2][:a]):
            if one.px.shape == two.px.shape and (one.px == two.px).all():
                print(f"  row 3: columns {b + 1} and {a + 1} are one picture")


def guide(who: str) -> np.ndarray:
    own = importlib.import_module(f"{__package__}.stand_{who}")
    return stand_guide(who, getattr(own, "WHO", PEOPLE[who]), own.ACT)


# everyone whose act is written, by the cards' ids; read when it is drawn, so
# that one that does not load stops nobody else's
GUIDES: dict[str, Callable[[], np.ndarray]] = {
    who: partial(guide, who)
    for who in KEEPERS
    if Path(__file__).with_name(f"stand_{who}.py").exists()
}
