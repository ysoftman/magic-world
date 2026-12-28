"""The hero's battle guide: people.py's dummy in the twenty-eight poses of the
card "hero-battle" (docs/sprite-prompts/cards/walk.js), its IMAGE 2.

The words are the card's and the poses the received sheet's (art-src/sheets/
hero.png), but where that sheet misses its words: its walk toward the camera has
one foot in front in all four frames, its run the same leg behind in all seven,
its punch two fists out.

Points are people.py's: px of a dummy 200 tall, x to the right, y down from the
feet line. Rows 2 and 3 face right, so the hero's right side (orange) is the
near one; the fallen frames of row 4 face left, as they do in the sheet.
"""

from __future__ import annotations

from collections.abc import Callable
from itertools import combinations, pairwise

import cv2
import numpy as np

from .base import (
    BODY,
    COLS,
    FINE,
    FOOT,
    HEAD,
    HEIGHT,
    LID,
    LIMB,
    LINE,
    PAPER,
    WHITE,
    WIDTH,
    Colour,
    Dummy,
    Ink,
    Point,
    dim,
    lit,
)
from .people import from_front

# How tall the card asks the hero to stand (cards/walk.js HERO_H)
TALL = 225
# its px a px of people.py's dummy, whose outline keeps its width: that one
# stands 197 without it
SCALE = (TALL - 5) / 197
# The rows' feet lines, for 40 px between a row and the next
GROUND = [262, 498, 746, 985]
ROOM = 40

Draw = Callable[[Dummy], None]


# ---- joints


def turned(p: Point, by: float) -> Point:
    """About (0, 0), clockwise by degrees: a body that leans to the right."""
    c, s = float(np.cos(np.radians(by))), float(np.sin(np.radians(by)))
    return p[0] * c - p[1] * s, p[0] * s + p[1] * c


def on(at: Point, p: Point, lean: float = 0) -> Point:
    x, y = turned(p, lean)
    return at[0] + x, at[1] + y


def between(a: Point, b: Point, bone: float, way: int) -> Point:
    """The knee or the elbow of two bones that long. `way` 1 bends a leg that
    stands to the right (a knee, facing right), -1 to the left (an elbow)."""
    line = np.subtract(b, a)
    length = max(float(np.hypot(*line)), 1e-6)
    x, y = line / length
    out = way * float(np.sqrt(max(bone * bone - length * length / 4, 0)))
    return (a[0] + b[0]) / 2 + y * out, (a[1] + b[1]) / 2 - x * out


# ---- parts


# a foot from the side, from its ankle (people.py from_side)
SHOE: list[Point] = [(-10, -7), (10, -7), (12, 2), (26, 4), (26, 12), (-11, 12)]


def foot(d: Dummy, ankle: Point, toe: float, ink: Colour, way: int = 1) -> None:
    """From the side, its toe up by degrees; `way` -1 points it to the left."""
    points = [turned(p, -toe) for p in SHOE]
    d.shape([(ankle[0] + way * x, ankle[1] + y) for x, y in points], ink)


def under(toe: float) -> float:
    """How far under its ankle such a foot ends."""
    return max(turned(p, -toe)[1] for p in SHOE)


def front_foot(d: Dummy, ankle: Point, ink: Colour) -> None:
    """Its toe toward the viewer."""
    x, y = ankle
    d.shape([(x - 12, y - 8), (x + 12, y - 8), (x + 15, y + 12), (x - 15, y + 12)], ink)
    d.oval((x, y + 7), 12.5, 6, lit(ink))


def sole(d: Dummy, at: Point, ink: Colour, turn: float = 0) -> None:
    """A foot that shows its sole."""
    d.oval(at, 12, 16, ink, turn=turn)
    d.oval(at, 6.5, 9.5, dim(ink, 0.55), 0, turn)


def leg(
    d: Dummy, own: str, joints: list[Point], behind: bool = False, wide: float = 17
) -> None:
    d.limb(joints, wide, LIMB[own][behind])


def arm(
    d: Dummy,
    own: str,
    joints: list[Point],
    behind: bool = False,
    fingers: float | None = None,
) -> None:
    """With a fist, or open with its fingers that way (degrees, 0 to the right
    and 90 down)."""
    ink = LIMB[own][behind]
    d.limb(joints, 14, ink)
    hand = joints[-1]
    if fingers is not None:
        # a hand on the ground is flat on it
        wide = 24 if hand[1] > -14 else 45
        for spread in (-wide, -wide / 3, wide / 3, wide):
            way = np.radians(fingers + spread)
            c, s = float(np.cos(way)), float(np.sin(way))
            root = (hand[0] + 5 * c, hand[1] + 5 * s)
            tip = (hand[0] + 16 * c, hand[1] + 16 * s)
            d.taper([root, tip], [6.5, 5.5], ink, 2)
    d.oval(hand, 9.5, 9.5, ink)


def trunk(
    d: Dummy, hip: Point, lean: float, half: float = 24, long: float = 50
) -> None:
    corners = [(-half, -long), (half, -long), (half + 1, 2), (-half - 1, 2)]
    d.shape([on(hip, c, lean) for c in corners], BODY)


def side_head(d: Dummy, at: Point, nod: float = 0) -> None:
    """Facing right, its chin down by `nod` degrees."""
    d.oval(at, 53, 50, HEAD, turn=nod)
    d.oval(on(at, (48, 12), nod), 7, 6, HEAD)
    d.oval(on(at, (30, 4), nod), 5, 10, LINE, 0, nod)


def head(
    d: Dummy,
    at: Point,
    look: str,
    aside: float = 0,
    low: float = 8,
    tilt: float = 0,
    mouth: bool = False,
) -> None:
    """Toward the viewer, turned `aside` (px to the right), its eyes `low` px
    under its middle: the lower, the more it is bowed. `look`: "open", "wide",
    "shut", "squeezed" or "" with no face to see."""
    d.oval(at, 57, 50, HEAD, turn=tilt)
    if not look:
        return
    for x in (-20, 20):
        # the eye on the side it turns to is seen narrower and nearer
        x = 0.8 * x if x * aside > 0 else float(x)
        eye = on(at, (x + aside, low), tilt)
        if look == "shut":
            d.stroke([on(eye, (1.2 * a, 1.2 * b), tilt) for a, b in LID], 3.5)
        elif look == "squeezed":
            tip = -9 if x > 0 else 9
            lids = [(-tip, -8), (tip, 0), (-tip, 8)]
            d.stroke([on(eye, (float(a), float(b)), tilt) for a, b in lids], 4)
        elif look == "wide":
            d.oval(eye, 9, 12, WHITE)
            d.oval(eye, 4, 5.5, LINE, 0)
        else:
            d.oval(eye, 6, 10, LINE, 0, tilt)
    if mouth:
        d.oval(on(at, (1.1 * aside, low + 23), tilt), 9, 8, LINE, 0, tilt)


# ---- row 2: a run to the right

# One leg's way through a stride: when (0 to 1), its ankle from under the hips
# and its toe. It lands ahead, takes the body, pushes off behind, folds up under
# the seat and drives its knee forward. The other leg is half a stride on.
STRIDE = [
    (0.0, 25.0, -14.0, 16.0),
    (0.14, 6.0, -12.0, 0.0),
    (0.28, -20.0, -17.0, -28.0),
    (0.42, -36.0, -31.0, -66.0),
    (0.57, -33.0, -37.0, -80.0),
    (0.71, -10.0, -28.0, -40.0),
    (0.85, 18.0, -28.0, -6.0),
    (1.0, 25.0, -14.0, 16.0),
]


def run(nth: int) -> Draw:
    """The nth of seven: the far foot lands in the first, the near one half way
    between the fourth and the fifth."""

    def draw(d: Dummy) -> None:
        def step(at: float) -> tuple[float, float, float]:
            when, *ways = zip(*STRIDE, strict=True)
            x, y, toe = (float(np.interp(at % 1, when, way)) for way in ways)
            return x, y, toe

        at = {"L": nth / COLS, "R": nth / COLS + 0.5}
        steps = {own: step(when) for own, when in at.items()}

        # the lower foot is on the line
        down = -max(y + under(toe) for _, y, toe in steps.values())
        hip = (-14.0, -38.0 - 2 * float(np.cos(4 * np.pi * (at["L"] - 0.42))))
        lean = 22

        def limb(own: str) -> None:
            behind = own == "L"
            x, y, toe = steps[own]
            root = (hip[0] + (3 if behind else -3), hip[1] + 1)
            ankle = (hip[0] + x, y + down)
            leg(d, own, [root, between(root, ankle, 19.5, 1), ankle], behind)
            foot(d, ankle, toe, FOOT[own][behind])

        def swung(own: str) -> None:
            # an arm goes with the other leg, bent all the way
            behind = own == "L"
            swing = float(np.cos(2 * np.pi * at["R" if behind else "L"]))
            root = on(hip, (4 if behind else -4, -40), lean)
            elbow = on(root, (0, 18), -52 * swing + 14)
            hand = on(elbow, (0, 18), -52 * swing - 66)
            arm(d, own, [root, elbow, hand], behind)

        swung("L")
        limb("L")
        trunk(d, hip, lean, 22)
        limb("R")
        side_head(d, on(hip, (4, -86), lean), 4)
        swung("R")

    return draw


# ---- row 3: fighting, to the right


def fighter(
    d: Dummy,
    hip: Point,
    lean: float,
    feet: dict[str, tuple[Point, float]],
    hands: dict[str, Point],
    *,
    neck: float = 92,
    nod: float = 0,
    open_hand: float | None = None,
    shoulders: tuple[float, float] = (12, -10),
    reach: dict[str, float] | None = None,
    raised: bool = False,
    before_face: bool = False,
) -> None:
    """`feet`: an ankle and how far its toe is up, `hands`: where they are; L is
    the far side, R the near one. `open_hand`: the far hand's fingers.
    `reach`: an arm's bone, longer in a thrust. `raised`: the far knee is up
    before the body; `before_face`: the far fist before the chin."""
    bones = {"L": 19.0, "R": 19.0} | (reach or {})

    def limb(own: str) -> None:
        behind = own == "L" and not raised
        ankle, toe = feet[own]
        root = (hip[0] + (6 if own == "L" else -6), hip[1] + 1)
        bone = 22 if own == "L" and raised else 19.5
        leg(d, own, [root, between(root, ankle, bone, 1), ankle], behind)
        foot(d, ankle, toe, FOOT[own][behind])

    def hand(own: str) -> None:
        behind = own == "L"
        root = on(hip, (shoulders[0] if behind else shoulders[1], -42), lean)
        joints = [root, between(root, hands[own], bones[own], -1), hands[own]]
        arm(d, own, joints, behind, open_hand if behind else None)

    if not before_face:
        hand("L")
    if not raised:
        limb("L")
    trunk(d, hip, lean)
    limb("R")
    if raised:
        limb("L")
    side_head(d, on(hip, (2, -neck), lean), nod)
    if before_face:
        hand("L")
    hand("R")


def ready(d: Dummy) -> None:
    fighter(
        d,
        (0, -38),
        3,
        {"L": ((31, -12), 0), "R": ((-33, -12), 0)},
        {"L": (43, -70), "R": (-40, -76)},
    )


def crouch(d: Dummy) -> None:
    fighter(
        d,
        (-22, -25),
        32,
        {"L": ((21, -12), 0), "R": ((-34, -12), 0)},
        {"L": (52, -42), "R": (14, -22)},
        neck=86,
        nod=8,
    )


def cast(d: Dummy) -> None:
    fighter(
        d,
        (-4, -38),
        0,
        {"L": ((29, -12), 0), "R": ((-36, -12), 0)},
        {"L": (60, -78), "R": (2, -48)},
        open_hand=-20,
        shoulders=(16, -12),
        reach={"L": 23},
    )


def punch(d: Dummy) -> None:
    fighter(
        d,
        (0, -35),
        8,
        {"L": ((37, -12), 0), "R": ((-37, -20), -22)},
        {"L": (35, -54), "R": (74, -74)},
        neck=90,
        shoulders=(6, 12),
        reach={"R": 26},
    )


def kick(d: Dummy) -> None:
    fighter(
        d,
        (0, -50),
        4,
        {"L": ((42, -52), 8), "R": ((-30, -42), -46)},
        {"L": (46, -86), "R": (-38, -76)},
        neck=82,
        raised=True,
    )


def step_back(d: Dummy) -> None:
    fighter(
        d,
        (0, -39),
        10,
        {"L": ((28, -12), 0), "R": ((-32, -26), -44)},
        {"L": (46, -66), "R": (18, -56)},
    )


def guard(d: Dummy) -> None:
    fighter(
        d,
        (0, -39),
        0,
        {"L": ((24, -12), 0), "R": ((-25, -12), 0)},
        {"L": (52, -90), "R": (24, -88)},
        before_face=True,
    )


# ---- row 4: struck, down and lying. Its right side is on the picture's left


def struck(d: Dummy) -> None:
    hip, lean = (6.0, -37.0), -14.0
    leg(d, "R", [(-6, -36), (-22, -28), (-24, -13)])
    leg(d, "L", [(18, -36), (34, -30), (32, -17)])
    front_foot(d, (-24, -12), FOOT["R"][0])
    foot(d, (32, -17), 18, FOOT["L"][0])
    trunk(d, hip, lean, 27)
    head(d, on(hip, (0, -88), lean), "squeezed", 13, tilt=lean, mouth=True)
    arm(d, "R", [on(hip, (-27, -42), lean), (-45, -66), (-50, -50)], fingers=125)
    arm(d, "L", [on(hip, (27, -39), lean), (40, -62), (48, -78)], fingers=-50)


def seated(d: Dummy) -> None:
    hip, lean = (14.0, -12.0), 4.0
    trunk(d, hip, lean, 27)
    # the legs lie toward the viewer and to the left, the soles in sight
    leg(d, "R", [(2, -20), (-26, -28), (-44, -20)])
    sole(d, (-48, -20), FOOT["R"][0], -16)
    leg(d, "L", [(18, -10), (2, -18), (-10, -15)])
    sole(d, (-16, -17), FOOT["L"][0], -10)
    head(d, on(hip, (0, -90), lean), "open", -11, low=10)
    arm(d, "R", [on(hip, (-27, -42), lean), (-26, -50), (-30, -39)])
    arm(d, "L", [on(hip, (27, -42), lean), (54, -30), (52, -11)], fingers=0)


def falling(d: Dummy) -> None:
    hip, lean = (-4.0, -28.0), 23.0
    trunk(d, hip, lean, 27)
    # its feet go up as its back goes down: the right one kicked high
    leg(d, "R", [(-16, -32), (-30, -50), (-41, -42)])
    foot(d, (-41, -42), 76, FOOT["R"][0], -1)
    leg(d, "L", [(8, -22), (-6, -30), (-16, -18)])
    foot(d, (-16, -18), 24, FOOT["L"][0], -1)
    head(d, on(hip, (0, -88), lean), "wide", -12, tilt=lean, mouth=True)
    arm(d, "R", [on(hip, (-27, -42), lean), (-27, -80), (-36, -98)], fingers=-110)
    arm(d, "L", [on(hip, (27, -42), lean), (54, -40), (60, -22)], fingers=60)


def rising(d: Dummy) -> None:
    hip, lean = (16.0, -27.0), -22.0
    # down on its right knee, that foot behind it, the left one set
    foot(d, (12, -14), 0, FOOT["R"][1])
    leg(d, "R", [(6, -28), (-6, -13)], wide=20)
    trunk(d, hip, lean, 27)
    d.oval((-6, -11), 11, 11, LIMB["R"][0])
    leg(d, "L", [(28, -26), (42, -32), (42, -13)])
    front_foot(d, (42, -12), FOOT["L"][0])
    d.oval((42, -32), 11, 11, LIMB["L"][0])
    arm(d, "R", [on(hip, (-27, -42), lean), (-42, -32), (-38, -11)], fingers=180)
    head(d, on(hip, (0, -84), lean), "open", -13, low=20)
    arm(d, "L", [on(hip, (27, -42), lean), (52, -58), (38, -46)])


def lying(
    d: Dummy, seat: float, look: str, right: Point, left: list[Point], toe: float
) -> None:
    """Face down, its head to the left and toward the viewer, its body away from
    there to the right. `seat`: how high its hips are, `left`: the left arm's
    joints, `toe`: how its feet lie (-90: on their toes)."""
    arm(d, "R", [(-14, -40), (-46, -20), right], True, 180)
    # the far leg shows over the near one
    ankle = -under(toe)
    leg(d, "R", [(44, -seat + 8), (68, ankle - 9)], True, 14)
    foot(d, (70, ankle - 9), toe, FOOT["R"][1], -1)
    d.shape([(0, -64), (24, -62), (48, -seat - 6), (54, -4), (8, -2)], BODY)
    leg(d, "L", [(44, -14), (60, ankle + 3)], wide=16)
    foot(d, (62, ankle), toe, FOOT["L"][0], -1)
    head(d, (-24, -50), look, -14, 27)
    arm(d, "L", left, fingers=180 if left[-1][0] < left[-2][0] else 0)


def face_down(d: Dummy) -> None:
    lying(d, 46, "", (-64, -11), [(12, -40), (34, -28), (18, -11)], -90)


def slumped(d: Dummy) -> None:
    lying(d, 38, "shut", (-62, -11), [(14, -27), (30, -12), (8, -11)], -80)


def still(d: Dummy) -> None:
    lying(d, 32, "", (-65, -11), [(4, -30), (16, -17), (32, -11)], -70)


# ---- the sheet


def walks(back: bool, lead: str) -> Draw:
    """Standing, or a step with the side `lead` in front."""
    phase = "step" if lead else "stand"
    return lambda d: from_front(d, back, phase, lead or "L")


# From the front its right foot is on the picture's left, from behind its left.
CELLS: list[list[Draw]] = [
    [walks(False, lead) for lead in ("", "R", "", "L")]
    + [walks(True, lead) for lead in ("", "L", "R")],
    [run(nth) for nth in range(COLS)],
    [ready, crouch, cast, punch, kick, step_back, guard],
    [struck, seated, falling, rising, face_down, slumped, still],
]
# a figure's own canvas: px to each side of its middle, over its line and under
AROUND, ABOVE, BELOW = 200, 260, 40


def inked(draw: Draw) -> Ink:
    size = ((ABOVE + BELOW) * FINE, 2 * AROUND * FINE, 3)
    canvas = np.full(size, PAPER, np.uint8)
    draw(Dummy(canvas, AROUND, ABOVE, 1, SCALE))
    drawn = (canvas != np.array(PAPER, np.uint8)).any(axis=2).astype(np.uint8)
    x, y, wide, high = cv2.boundingRect(drawn)
    cut = canvas[y : y + high, x : x + wide]
    return Ink(cut, x - AROUND * FINE, y - ABOVE * FINE)


def lefts(row: list[Ink]) -> list[float]:
    """Where each picture of a row begins: in the middle of its column, or moved
    aside where the next would be nearer than ROOM (the lying ones are wide)."""
    wides = [ink.px.shape[1] / FINE for ink in row]
    at = [WIDTH / COLS * (c + 0.5) - wide / 2 for c, wide in enumerate(wides)]
    for _ in range(200):
        for c, (a, b) in enumerate(pairwise(wides)):
            short = at[c] + a + ROOM - at[c + 1]
            if short > 0:
                at[c] -= short / 2
                at[c + 1] += short / 2
        at[0] = max(at[0], ROOM)
        at[-1] = min(at[-1], WIDTH - ROOM - wides[-1])
    return at


def hero_battle() -> np.ndarray:
    canvas = np.full((HEIGHT * FINE, WIDTH * FINE, 3), PAPER, np.uint8)
    boxes: dict[str, tuple[float, float, float, float]] = {}
    for r, cells in enumerate(CELLS):
        row = [inked(draw) for draw in cells]
        for c, (ink, left) in enumerate(zip(row, lefts(row), strict=True)):
            high, wide = ink.px.shape[:2]
            x, y = round(left * FINE), GROUND[r] * FINE + ink.y
            canvas[y : y + high, x : x + wide] = ink.px
            box = (x / FINE, y / FINE, (x + wide) / FINE, (y + high) / FINE)
            boxes[f"row {r + 1} column {c + 1}"] = box
    report(boxes)
    return cv2.resize(canvas, (WIDTH, HEIGHT), interpolation=cv2.INTER_AREA)


def report(boxes: dict[str, tuple[float, float, float, float]]) -> None:
    """The pictures nearer each other than the card asks."""
    for (one, a), (other, b) in combinations(boxes.items(), 2):
        gap = max(b[0] - a[2], a[0] - b[2], b[1] - a[3], a[1] - b[3])
        if gap < ROOM - 0.5:
            print(f"  {one} and {other}: {gap:.0f} px, {ROOM} asked")


GUIDES: dict[str, Callable[[], np.ndarray]] = {"hero-battle-guide": hero_battle}
