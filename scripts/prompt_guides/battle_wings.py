"""The battle guides of the foes on wings: the bat, the wasps and the moths.

The dummies of wings.py in the twelve frames of a battle card (battle.py). The
words for the poses are the cards' own, docs/sprite-prompts/cards/monsters.js
(`battle`), and the beat at rest foe.js's: change them together.

Their map guides are seen square from the side, a battle card's figure is turned
a little toward the viewer. So the bat's and the moths' far wings go out to the
LEFT behind the head where a card says "spread", as on their received sheets,
and to the RIGHT over the back where it says "back"; a wasp's far pair is always
over the back, as the SILVER WASP's card has it. A far wing is drawn longer than
the head hides: the received bat's attack has it cut off beside the face.

Here every part is told by where it is on the picture: px ahead (to the LEFT)
and px up. An angle of a limb is how far it swings ahead of straight down, one
of a feeler how far ahead of straight up.
"""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass, field, replace

import numpy as np

from .base import (
    BODY,
    EAR,
    HAIR,
    HEAD,
    HORN,
    LINE,
    WHITE,
    WOOD,
    Colour,
    Dummy,
    Figure,
    Joint,
    Moment,
    Point,
    dim,
    hung,
)
from .battle import battle_guide, between, motion_guide
from .wings import (
    AURORA_WINGS,
    FUR,
    MOTH_WINGS,
    SILVER,
    WASP,
    Skin,
    Stiff,
    Stinger,
    bands,
    plume,
    ruff,
    skin,
    stiff,
)

# the inside of a mouth
MOUTH: Colour = (96, 88, 86)
# which way a wing goes on the picture
LEFT, RIGHT = -1, 1

Place = Callable[[float, float], Joint]


def part(at: Point, bow: float = 0) -> Place:
    """The joints of a part by how far ahead of its middle and up from it they
    are, the part's front turned down by `bow` degrees."""
    c, s = float(np.cos(np.radians(bow))), float(np.sin(np.radians(bow)))

    def place(ahead: float, up: float) -> Joint:
        return at[0] + ahead * c + up * s, 0.0, at[1] + up * c - ahead * s

    return place


def chain(root: Joint, angles: list[float], longs: list[float]) -> list[Joint]:
    """The joints of a tail or a leg that hangs from `root`, a bone an angle."""
    joints = [root]
    for angle, long in zip(angles, longs, strict=True):
        joints.append(hung(joints[-1], angle, long))
    return joints


def stalk(root: Joint, angles: Point, longs: Point, bow: float) -> list[Joint]:
    """A feeler, its two joints told from straight up on a head bowed so far."""
    return chain(root, [180 - a - bow for a in angles], [*longs])


def eye(
    f: Figure, on: Place, at: Point, size: Point, look: str, over: float = 60
) -> None:
    """`look`: "open", "narrow" (cut off under a slanting brow), "shut" or
    "tight" (squeezed: a corner toward the nose)."""
    (a, b), (rx, ry) = at, size
    turn = np.arange(32) * np.pi / 16
    ring = [(float(np.cos(t)), float(np.sin(t))) for t in turn]
    small = rx < 4

    def line(points: list[Point]) -> list[Point]:
        return [f.flat(on(a + rx * x, b + ry * y)) for x, y in points]

    def draw(d: Dummy) -> None:
        if look == "tight":
            if small:
                d.stroke(line([(0.4, 0.45), (-1.2, 0.0), (0.4, -0.45)]), 3)
            else:
                d.stroke(line([(-1.1, 0.5), (0.5, 0.0), (-1.1, -0.5)]), 4)
        elif look == "shut":
            wide = 1.7 if small else 1.1
            lid = [(-wide, 0.0), (-0.5, -0.3), (0.5, -0.3), (0.5 + 0.5 * wide, 0.0)]
            d.stroke(line(lid), 3.5)
        elif look == "narrow":
            d.shape(line([(x, min(y, 0.34 - 0.3 * x)) for x, y in ring]), LINE, 0)
            d.stroke(line([(1.2 - 0.5 * small, -0.02), (-1.3 + 0.4 * small, 0.73)]), 4)
        else:
            d.shape(line(ring), LINE, 0)

    f.paint(over, draw)


def eyes(
    f: Figure, on: Place, near: tuple[Point, Point], far: tuple[Point, Point], look: str
) -> None:
    """Both, each its place and its size; `look` one for both or "near far"."""
    looks = look.split()
    eye(f, on, *near, looks[0])
    eye(f, on, *far, looks[-1])


# ---- the bat


@dataclass(frozen=True)
class Bat:
    """The head's middle and its bow, the belly's; how far the ears lie back (up
    from there: 0), the jaws open (0 to 1), the wings, the ways they go and how
    far the feet swing ahead."""

    near: Skin
    far: Skin
    ways: tuple[int, int] = (RIGHT, LEFT)
    head: Point = (18, 95)
    nod: float = 0
    belly: Point = (-14, 76)
    bow: float = 0
    ears: float = 0
    jaws: float = 0
    look: str = "open"
    feet: Point = (-28, -30)
    # how long the legs show: drawn up they are short
    legs: float = 1


BAT = {
    "idle": Bat(Skin(36, -16), Skin(34, -14)),
    "idle1": Bat(Skin(-8, -70), Skin(-22, -80)),
    "idle2": Bat(Skin(42, -100, 0.84), Skin(16, -120, 0.9)),
    "idle3": Bat(Skin(66, 56), Skin(66, 56)),
    "charge": Bat(
        Skin(58, 36),
        Skin(74, 56),
        head=(6, 106),
        nod=-6,
        belly=(-16, 78),
        bow=-44,
        look="narrow",
        feet=(40, 34),
        legs=0.7,
    ),
    "lunge": Bat(
        Skin(56, 6, 0.8),
        Skin(74, 24, 0.8),
        (RIGHT, RIGHT),
        head=(26, 74),
        nod=30,
        belly=(-14, 90),
        bow=44,
        ears=70,
        jaws=0.25,
        feet=(-84, -78),
    ),
    "attack": Bat(
        Skin(52, 22),
        Skin(84, 58),
        (RIGHT, RIGHT),
        head=(42, 92),
        nod=-4,
        belly=(-14, 82),
        bow=0,
        ears=24,
        jaws=1,
        look="narrow",
        feet=(46, 40),
    ),
    "recover": Bat(
        Skin(-128, -112, 0.9, hung=True, fan=84),
        Skin(-20, -74),
        head=(2, 104),
        nod=2,
        belly=(0, 74),
        bow=-34,
        ears=22,
        feet=(-8, -14),
    ),
    "hurt": Bat(
        Skin(24, -78, 0.8),
        Skin(20, -84, 0.8),
        head=(-6, 104),
        nod=-26,
        belly=(4, 74),
        bow=-60,
        ears=-72,
        look="tight",
        feet=(84, 76),
    ),
    "reel": Bat(
        Skin(14, -10),
        Skin(40, -92, 0.84),
        head=(-10, 100),
        nod=-20,
        belly=(-6, 72),
        bow=-50,
        ears=-14,
        look="open shut",
        feet=(6, -14),
    ),
    "gather": Bat(
        Skin(50, -102, 1.15, reach=0.4),
        Skin(10, -112, 1.15, reach=0.4),
        head=(8, 92),
        nod=10,
        belly=(-10, 70),
        bow=-20,
        ears=62,
        look="narrow",
        feet=(20, 10),
        legs=0.6,
    ),
    "rage": Bat(
        Skin(22, 2),
        Skin(22, 2),
        head=(26, 98),
        nod=-6,
        ears=-6,
        jaws=1,
        look="narrow",
        feet=(-48, 12),
    ),
}

# The body holds still between the two beats of its stand to strike; the wings
# that change sides (`ways`) pass over the head, which no mix does.
BAT = between(
    BAT,
    {
        "ready": Bat(
            Skin(54, 24),
            Skin(52, 26),
            head=(24, 94),
            nod=6,
            belly=(-12, 78),
            bow=8,
            ears=-8,
            look="narrow",
            feet=(16, 10),
            legs=0.7,
        ),
        "ready2": Bat(
            Skin(12, -44),
            Skin(4, -52),
            head=(24, 94),
            nod=6,
            belly=(-12, 78),
            bow=8,
            ears=-8,
            look="narrow",
            feet=(16, 10),
            legs=0.7,
        ),
        # the wings thrown up as far as they go
        "coil": Bat(
            Skin(70, 56),
            Skin(88, 78),
            head=(0, 107),
            nod=-14,
            belly=(-14, 79),
            bow=-54,
            ears=8,
            look="narrow",
            feet=(64, 56),
            legs=0.6,
        ),
        "push": Bat(
            Skin(60, 26, 0.9),
            Skin(94, 62, 0.9),
            (RIGHT, RIGHT),
            head=(20, 94),
            nod=12,
            belly=(-14, 84),
            bow=2,
            ears=30,
            look="narrow",
            feet=(-24, -30),
        ),
        "swing": Bat(
            Skin(54, 14, 0.9),
            Skin(80, 42, 0.9),
            (RIGHT, RIGHT),
            head=(35, 83),
            nod=13,
            belly=(-14, 86),
            bow=22,
            ears=34,
            jaws=0.62,
            look="narrow",
            feet=(-18, -24),
        ),
        "follow": Bat(
            Skin(14, -34),
            Skin(20, -30),
            head=(26, 96),
            nod=2,
            belly=(-8, 78),
            bow=-14,
            ears=26,
            jaws=0.45,
            look="narrow",
            feet=(20, 14),
        ),
        "settle": Bat(
            Skin(-24, -98, 0.95, reach=0.7),
            Skin(4, -92, 0.9),
            head=(5, 98),
            nod=8,
            belly=(-5, 73),
            bow=-28,
            ears=34,
            look="narrow",
            feet=(6, -2),
            legs=0.8,
        ),
        "flung": Bat(
            Skin(22, -40, 0.9),
            Skin(30, -88, 0.82),
            head=(-14, 102),
            nod=-36,
            belly=(2, 74),
            bow=-72,
            ears=-66,
            look="tight",
            feet=(58, 44),
        ),
        "blink": replace(BAT["idle"], look="shut"),
    },
)


def bat(_view: str, m: Moment) -> Figure:
    f = Figure("side")
    f.air = True
    p = BAT[m.name]
    head, belly = part(p.head, p.nod), part(p.belly, p.bow)

    f.ball(belly(0, 0), (26, 20, 21), BODY, 0, turn=-p.bow)
    if p.head[0] - p.belly[0] > 40:
        # stretched, it has a neck
        f.taper([belly(12, 6), head(-10, -4)], [30, 26], BODY, 1)
    f.ball(head(0, 0), (25, 26, 24), HEAD, 12, turn=-p.nod)

    for own, pose, way in zip("LR", (p.near, p.far), p.ways, strict=True):
        far = own == "R"
        if not far:
            root, heel = belly(4, 11), belly(-12, -19)
        elif way == RIGHT:
            root, heel = belly(11, 21), belly(-12, -14)
        else:
            root, heel = belly(24, 19), belly(6, -15)
        skin(f, own, f.flat(root), f.flat(heel), way, 0, pose)

        # an ear, its hollow toward the front
        base, high = ((13.0, 9.0), 43.0) if far else ((-2.0, 7.0), 36.0)
        # it turns on the crown and not over the eye
        out = abs(p.ears)
        base = (
            base[0] - 0.06 * (out + p.ears),
            base[1] + (0.05 if p.ears > 0 else 0.13) * out,
        )
        lean = float(np.radians(p.ears + (10 if far else 11)))
        tip = (
            base[0] - high * float(np.sin(lean)),
            base[1] + high * float(np.cos(lean)),
        )
        c, s = np.cos(np.radians(p.ears)), np.sin(np.radians(p.ears))
        half = (9.0, 2.5) if far else (13.0, 7.4)
        foot = float(half[0] * c + half[1] * s), float(half[1] * c - half[0] * s)
        ear = [
            (base[0] + foot[0], base[1] + foot[1]),
            tip,
            (base[0] - foot[0], base[1] - foot[1]),
        ]
        over = 4 if far else 16
        f.shape([head(*q) for q in ear], dim(EAR, 0.86) if far else EAR, over)
        if not far:
            mid = np.mean(np.array(ear), axis=0)
            inner = [0.62 * np.array(q) + 0.38 * mid for q in ear]
            hollow = [head(float(q[0]), float(q[1])) for q in inner]
            f.shape(hollow, dim(EAR, 0.7), over + 2, 0)

        # a foot, its three claws
        hip = belly(-4, -13) if far else belly(-17, -17)
        colour = dim(HAIR) if far else HAIR
        swing = p.feet[int(far)]
        sole = hung(hip, swing, 12 * p.legs)
        over = -13 if far else -12
        f.taper([hip, sole], [11, 9], colour, over)
        for n in (-1, 0, 1):
            f.taper([sole, hung(sole, swing + 30 * n, 8)], [5, 3], colour, over + 1)

    eyes(f, head, ((10, 1), (6, 10)), ((21, 3), (2.6, 6.5)), p.look)
    muzzle(f, head, p.jaws, "tight" in p.look)
    return f


def muzzle(f: Figure, on: Place, jaws: float, gritted: bool) -> None:
    """The bat's: the snout, the lower jaw down by `jaws` and the two fangs."""
    if jaws:
        a = float(np.radians(14 + 50 * jaws))
        hinge = (-1.0, -14.0)
        long = 20 + 8 * jaws
        c, s = float(np.cos(a)), float(np.sin(a))
        chin = hinge[0] + long * c, hinge[1] - long * s
        f.taper([on(*hinge), on(*chin)], [12, 9], HEAD, 13)
        # from the upper lip to the jaw's upper edge
        inside = [(25.0, -8.0), (6.0, -7.0), (hinge[0] + 6 * s, hinge[1] + 5 * c)]
        inside.append((chin[0] + 4 * s + 2 * c, chin[1] + 4 * c - 2 * s))
        f.shape([on(*q) for q in inside], MOUTH, 14, 1.8)
        low = [(-2.0, 3.0), (5.0, 1.0), (4.0, 9.0)]
        f.shape([on(chin[0] + x, chin[1] + y) for x, y in low], WHITE, 15, 1.4)
    f.ball(on(23, -6), (6, 5, 4), HEAD, 60)
    if gritted:
        teeth = [on(24, -12), on(8, -13), on(9, -19), on(20, -19)]
        f.shape(teeth, WHITE, 58, 1.6)
        for x in (12.5, 17):
            f.taper([on(x, -13), on(x, -19)], [0.5, 0.5], LINE, 59)
        return
    for x in (14, 22) if jaws else (15,):
        fang = [on(x + 3.5, -11), on(x - 3.5, -11), on(x, -20 - 2 * jaws)]
        f.shape(fang, WHITE, 61, 1.6)


# ---- the wasps

TAIL = [16.6, 18.4, 18.9, 34.9]
HANGING = [(43.0, 14.0), (18.0, 7.0), (-6.0, -15.0)]
FEELERS = ((24.0, 79.0), (9.0, 63.0))


@dataclass(frozen=True)
class Wasp:
    """The chest's middle, the head's and its bow; how far each bone of the
    abdomen and the stinger swing ahead, where the first begins on the chest,
    the three near legs' thighs and shins and the far ones', the two feelers."""

    near: Stiff
    far: Stiff
    chest: Point = (0, 113)
    head: Point = (33, 131)
    nod: float = 0
    tail: tuple[float, float, float, float] = (-57, -49, -32, -27)
    waist: Point = (-14, -13)
    legs: list[Point] = field(default_factory=lambda: HANGING)
    far_legs: list[Point] | None = None
    feelers: tuple[Point, Point] = FEELERS
    mouth: float = 0
    look: str = "open"


WASPS = {
    "idle": Wasp(Stiff(4, -34), Stiff(36, 20)),
    "idle1": Wasp(Stiff(-86, -50, hung=True), Stiff(-116, -74, hung=True)),
    "idle2": Wasp(Stiff(-24, -48, 0.42, 0.96), Stiff(-1, -13, 0.42, 0.96)),
    "idle3": Wasp(Stiff(56, 14), Stiff(92, 64, long=0.83)),
    "charge": Wasp(
        Stiff(36, 4, long=0.94),
        Stiff(64, 44, long=0.8),
        chest=(-6, 118),
        head=(12, 144),
        nod=-6,
        tail=(-14, -4, 0, 2),
        waist=(-6, -6),
        legs=[(76, -46), (56, -62), (34, -70)],
        feelers=((-52, -78), (-66, -92)),
        look="narrow",
    ),
    "lunge": Wasp(
        Stiff(4, -22),
        Stiff(28, 14),
        chest=(4, 114),
        head=(22, 140),
        nod=-10,
        tail=(-6, 24, 40, 46),
        waist=(-4, -14),
        legs=[(-6, -44), (-30, -58), (-52, -70)],
        feelers=((-38, -72), (-54, -88)),
        look="narrow",
    ),
    "attack": Wasp(
        Stiff(34, 0),
        Stiff(66, 46, long=0.86),
        chest=(0, 116),
        head=(4, 145),
        nod=-14,
        tail=(10, 58, 86, 92),
        waist=(2, -12),
        legs=[(112, 62), (-30, -58), (-62, -24)],
        far_legs=[(126, 78), (-14, -44), (-48, -10)],
        feelers=((-34, -56), (-48, -72)),
        look="narrow",
    ),
    "recover": Wasp(
        Stiff(-6, -44),
        Stiff(40, 16),
        chest=(-2, 118),
        head=(32, 131),
        nod=8,
        tail=(-42, -20, 12, 18),
        waist=(-10, -13),
        legs=[(30, 0), (6, -8), (-16, -22)],
        feelers=((48, 96), (34, 80)),
    ),
    "hurt": Wasp(
        Stiff(-14, -50, 0.6, 0.9),
        Stiff(12, -8, 0.6, 0.9),
        chest=(-6, 114),
        head=(6, 142),
        nod=-28,
        tail=(20, 44, 50, 44),
        waist=(0, -12),
        legs=[(84, -30), (66, -40), (44, -50)],
        feelers=((-34, -96), (-52, -116)),
        look="tight",
    ),
    "reel": Wasp(
        Stiff(20, -24),
        Stiff(66, 48, 0.5, 0.86),
        chest=(-6, 112),
        head=(8, 139),
        nod=-22,
        tail=(-34, -48, -54, -46),
        waist=(-8, -13),
        legs=[(64, 26), (14, 34), (-30, -4)],
        far_legs=[(40, 40), (30, -8), (0, -30)],
        feelers=((18, 60), (-40, -104)),
        look="open shut",
    ),
    "gather": Wasp(
        Stiff(4, -10, 0.8),
        Stiff(16, 4, 0.8),
        chest=(-6, 115),
        head=(24, 109),
        nod=26,
        tail=(-44, 4, 58, 34),
        waist=(-14, -8),
        legs=[(64, -58), (44, -66), (24, -74)],
        feelers=((70, 104), (56, 90)),
        look="narrow",
    ),
    "rage": Wasp(
        Stiff(40, 4),
        Stiff(100, 74, long=0.88),
        tail=(-50, -12, 34, 62),
        legs=[(78, 46), (30, -2), (-46, -10)],
        far_legs=[(58, 24), (6, -14), (-24, -36)],
        head=(31, 131),
        nod=-4,
        feelers=((2, 4), (-10, -8)),
        mouth=1,
        look="narrow",
    ),
}

WASPS = between(
    WASPS,
    {
        "ready": Wasp(
            Stiff(34, -4),
            Stiff(54, 36),
            head=(34, 128),
            nod=6,
            tail=(-54, -34, 4, 34),
            legs=[(58, -16), (38, -28), (16, -38)],
            feelers=((40, 72), (26, 58)),
            look="narrow",
        ),
        "ready2": Wasp(
            Stiff(-20, -58),
            Stiff(10, -12),
            head=(34, 128),
            nod=6,
            tail=(-54, -34, 4, 34),
            legs=[(58, -16), (38, -28), (16, -38)],
            feelers=((40, 72), (26, 58)),
            look="narrow",
        ),
        "draw": Wasp(
            Stiff(20, -15, long=0.97),
            Stiff(48, 30, long=0.9),
            chest=(-3, 116),
            head=(22, 138),
            nod=-3,
            tail=(-38, -34, -30, -26),
            waist=(-10, -10),
            legs=[(58, -14), (36, -28), (14, -42)],
            feelers=((-36, -58), (-50, -74)),
            look="narrow",
        ),
        # bent back like a bow, the stinger away from the hero
        "coil": Wasp(
            Stiff(48, 16, long=0.94),
            Stiff(60, 40, long=0.84),
            chest=(-4, 119),
            head=(4, 146),
            nod=-16,
            tail=(-10, -26, -44, -52),
            waist=(-6, -8),
            legs=[(92, -46), (72, -62), (50, -72)],
            feelers=((-32, -56), (-46, -70)),
            look="narrow",
        ),
        "push": Wasp(
            Stiff(20, -10, long=0.97),
            Stiff(46, 29, long=0.9),
            chest=(-1, 116),
            head=(17, 142),
            nod=-8,
            tail=(-10, 12, 28, 36),
            waist=(-5, -10),
            legs=[(36, -44), (12, -60), (-10, -70)],
            feelers=((-46, -76), (-60, -90)),
            look="narrow",
        ),
        "swing": Wasp(
            Stiff(18, -12),
            Stiff(46, 28, long=0.94),
            chest=(2, 113),
            head=(14, 141),
            nod=-12,
            tail=(4, 42, 64, 70),
            waist=(-1, -13),
            legs=[(50, 8), (-30, -58), (-56, -48)],
            far_legs=[(64, 20), (-14, -44), (-44, -36)],
            feelers=((-36, -64), (-50, -80)),
            look="narrow",
        ),
        # the abdomen dropping, the body still going the way of the blow
        "follow": Wasp(
            Stiff(8, -30),
            Stiff(40, 18),
            chest=(2, 113),
            head=(22, 138),
            nod=-2,
            tail=(-14, 20, 50, 58),
            waist=(-4, -13),
            legs=[(70, 26), (-4, -34), (-36, -22)],
            feelers=((40, 74), (28, 60)),
            look="narrow",
        ),
        "flung": Wasp(
            Stiff(2, -36, 0.8, 0.95),
            Stiff(34, 16, 0.56, 0.88),
            chest=(-8, 116),
            head=(-2, 140),
            nod=-40,
            tail=(12, 28, 34, 30),
            waist=(-4, -13),
            legs=[(88, 14), (62, 4), (30, -16)],
            feelers=((-24, -4), (-46, -110)),
            look="tight",
        ),
        "blink": replace(WASPS["idle"], look="shut"),
    },
)


def wasp(_view: str, m: Moment, k: Stinger = WASP) -> Figure:
    f = Figure("side")
    f.air = True
    p = WASPS[m.name]
    chest, head = part(p.chest), part(p.head, p.nod)

    tail = chain(chest(*p.waist), [*p.tail], TAIL)
    f.taper(tail[-2:], [17, 1], HORN, -30)
    f.taper(tail[:4], k.widths, BODY, -28, smooth=True)
    bands(f, tail[:4], k.widths, [0.36, 0.58, 0.8], 7, dim(BODY, 0.66), -27)
    f.trunk([(chest(0, 0), k.chest)], dim(HEAD, 0.92), 8)
    f.ball(head(0, 0), (k.head, k.head, k.head), HEAD, 12)
    r = k.head / 25
    eyes(f, head, ((9 * r, 2), (8, 13)), ((21.5 * r, 3), (2.6, 9)), p.look)
    # the small pointed mouth
    if p.mouth:
        f.shape([head(22, -8), head(6, -12), head(14, -29)], MOUTH, 13)
        f.taper([head(6, -16), head(14, -32)], [8, 2], HORN, 14)
        f.taper([head(20, -10), head(31, -17)], [9, 2], HORN, 15)
    else:
        f.taper([head(18 * r, -15 * r), head(24 * r, -25 * r)], [9, 2], HORN, 15)

    for own, pose in zip("LR", (p.near, p.far), strict=True):
        far = own == "R"
        root = f.flat(chest(1, 14) if far else chest(-6, 7))
        for b, small in zip(reversed(k.wings), (True, False), strict=True):
            # the far small one before its large, or the near pair hides it
            stiff(f, own, root, RIGHT, 0, b, pose, small, 1 if far else -1)

        foot = head(-2, 20) if far else head(4, 20)
        longs = (24.0, 20.0) if far else (19.7, 21.4)
        longs = longs[0] * k.feeler, longs[1] * k.feeler
        feeler = stalk(foot, p.feelers[int(far)], longs, p.nod)
        ink = dim(HAIR) if far else HAIR
        f.taper(feeler, [5, 5, 6.5], ink, -3 if far else 13, smooth=True)

        legs = p.far_legs if far and p.far_legs else p.legs
        hips = ((14, -10), (7, -14), (-3, -14))
        for n, ((a, b), angles) in enumerate(zip(hips, legs, strict=True)):
            hip = chest(a - 5, b + 5) if far else chest(a, b)
            leg = chain(hip, [*angles], [18.5, 25.0])
            ink = dim(WOOD, 0.72) if far else WOOD
            f.taper(leg, [6.5, 6, 4.5], ink, 20 - n - 24 * far)
    return f


# ---- the moths


@dataclass(frozen=True)
class Moth:
    """As Wasp: `chest` is the collar's middle, `tuft` how far its fur stands
    out."""

    near: Stiff
    far: Stiff
    ways: tuple[int, int] = (RIGHT, LEFT)
    chest: Point = (3, 101)
    bow: float = 0
    head: Point = (15, 119)
    nod: float = 0
    tail: tuple[float, float, float] = (-33, -27, -24)
    waist: Point = (-7, -7)
    legs: tuple[float, float] = (33, 18)
    feelers: tuple[Point, Point] = ((10, -27), (38, 0))
    tuft: float = 1
    mouth: float = 0
    look: str = "open"


MOTHS = {
    "idle": Moth(Stiff(14, -38), Stiff(16, -42)),
    "idle1": Moth(Stiff(-32, -104, 0.84, 1.1), Stiff(-44, -82, 0.92, 1.08)),
    "idle2": Moth(Stiff(-10, -38, 0.4, 0.96), Stiff(-8, -38, 0.4, 0.96)),
    "idle3": Moth(Stiff(70, 26), Stiff(74, 30)),
    "charge": Moth(
        Stiff(40, 2),
        Stiff(66, 40),
        (RIGHT, RIGHT),
        head=(20, 108),
        nod=14,
        tail=(-20, 20, 62),
        legs=(96, 84),
        feelers=((-44, -72), (-34, -60)),
        look="narrow",
    ),
    "lunge": Moth(
        Stiff(18, 4, 0.76),
        Stiff(40, 26, 0.76),
        (RIGHT, RIGHT),
        bow=30,
        head=(24, 106),
        nod=8,
        tail=(-54, -76, -94),
        waist=(-12, 0),
        legs=(-46, -62),
        feelers=((-58, -84), (-48, -72)),
        look="narrow",
    ),
    "attack": Moth(
        Stiff(-44, -74),
        Stiff(24, -14),
        (LEFT, LEFT),
        head=(6, 122),
        nod=-10,
        chest=(6, 101),
        bow=-10,
        tail=(-84, -112, -138),
        waist=(-12, 0),
        legs=(70, 40),
        feelers=((56, 84), (76, 104)),
        look="narrow",
    ),
    "recover": Moth(
        Stiff(38, -20, 0.86),
        Stiff(40, -20, 0.86),
        head=(8, 114),
        nod=-4,
        tail=(-4, 2, 6),
        waist=(-4, -8),
        legs=(20, 4),
        feelers=((26, 4), (48, 22)),
    ),
    "hurt": Moth(
        Stiff(28, -40, 0.6, 0.94, crook=-46),
        Stiff(46, -14, 0.6, 0.94, crook=-46),
        head=(-4, 122),
        nod=-26,
        chest=(-2, 102),
        bow=-26,
        tail=(26, 34, 30),
        waist=(0, -8),
        legs=(110, 96),
        feelers=((-40, -86), (-30, -80)),
        tuft=1.16,
        look="tight",
    ),
    "reel": Moth(
        Stiff(26, -30),
        Stiff(58, 14, 0.5, 0.9),
        head=(-6, 120),
        nod=-20,
        chest=(-2, 101),
        bow=-18,
        tail=(10, 26, 36),
        waist=(-2, -8),
        legs=(50, -4),
        feelers=((14, 0), (72, 150)),
        look="open shut",
    ),
    "gather": Moth(
        Stiff(74, 50, 0.9),
        Stiff(86, 64, 0.9),
        (RIGHT, RIGHT),
        head=(16, 108),
        nod=22,
        tail=(-10, 44, 84),
        legs=(84, 74),
        feelers=((-50, -84), (-40, -74)),
        look="narrow",
    ),
    "rage": Moth(
        Stiff(32, -34),
        Stiff(34, -34),
        head=(22, 116),
        nod=4,
        tail=(-20, 14, 50),
        legs=(56, 30),
        feelers=((-14, -26), (44, 34)),
        tuft=1.35,
        mouth=1,
        look="narrow",
    ),
}

# as the bat's, the wings that change sides pass over the head
MOTHS = between(
    MOTHS,
    {
        "ready": Moth(
            Stiff(42, -6),
            Stiff(44, -10),
            head=(22, 116),
            nod=8,
            tail=(-26, -8, 8),
            legs=(62, 48),
            feelers=((30, 4), (56, 32)),
            look="narrow",
        ),
        "ready2": Moth(
            Stiff(-14, -66),
            Stiff(-14, -62),
            head=(22, 116),
            nod=8,
            tail=(-26, -8, 8),
            legs=(62, 48),
            feelers=((30, 4), (56, 32)),
            look="narrow",
        ),
        "draw": Moth(
            Stiff(28, -18),
            Stiff(66, 32),
            head=(17, 114),
            nod=7,
            tail=(-26, -4, 18),
            legs=(64, 50),
            feelers=((-18, -50), (4, -30)),
            look="narrow",
        ),
        # all four open behind it, its tip curled right under
        "coil": Moth(
            Stiff(56, -4),
            Stiff(94, 54),
            (RIGHT, RIGHT),
            head=(14, 108),
            nod=24,
            tail=(-4, 46, 100),
            legs=(108, 98),
            feelers=((-62, -92), (-52, -80)),
            look="narrow",
        ),
        # thrown up over the back to be beaten down
        "swing": Moth(
            Stiff(80, 42),
            Stiff(70, 34),
            chest=(5, 101),
            bow=10,
            head=(18, 116),
            nod=0,
            tail=(-66, -90, -108),
            waist=(-12, 0),
            legs=(20, 2),
            feelers=((-6, -8), (12, 8)),
            look="narrow",
        ),
        # and on down past the body
        "follow": Moth(
            Stiff(-40, -92),
            Stiff(-26, -70),
            chest=(5, 101),
            bow=-4,
            head=(9, 119),
            nod=-4,
            tail=(-68, -80, -88),
            waist=(-8, -5),
            legs=(46, 24),
            feelers=((40, 52), (62, 72)),
            look="narrow",
        ),
        "settle": Moth(
            Stiff(58, 20, 0.88),
            Stiff(74, 42, 0.88),
            head=(12, 111),
            nod=10,
            tail=(-7, 22, 44),
            waist=(-5, -8),
            legs=(52, 38),
            feelers=((-14, -44), (4, -28)),
            look="narrow",
        ),
        "flung": Moth(
            Stiff(26, -34, 0.8, 0.96, crook=-24),
            Stiff(54, 0, 0.56, 0.92, crook=-24),
            head=(-10, 120),
            nod=-38,
            chest=(-3, 102),
            bow=-28,
            tail=(18, 24, 24),
            waist=(0, -8),
            legs=(96, 62),
            feelers=((6, -20), (-24, -76)),
            tuft=1.16,
            look="tight",
        ),
        "uncurl": Moth(
            Stiff(40, -4),
            Stiff(48, 0),
            head=(16, 113),
            nod=11,
            tail=(-21, 8, 28),
            legs=(58, 46),
            feelers=((-20, -54), (0, -36)),
        ),
        "blink": replace(MOTHS["idle"], look="shut"),
    },
)


def moth(_view: str, m: Moment, aurora: bool = False) -> Figure:
    f = Figure("side")
    f.air = True
    p = MOTHS[m.name]
    chest, head = part(p.chest, p.bow), part(p.head, p.nod)
    wings = AURORA_WINGS if aurora else MOTH_WINGS

    tail = chain(chest(*p.waist), [*p.tail], [16.6, 20.1, 21.9])
    widths = [30.0, 35.0, 29.0, 5.0]
    f.taper(tail, widths, BODY, -12, smooth=True)
    bands(f, tail, widths, [0.3, 0.48, 0.66, 0.82], 2.6, dim(BODY, 0.6), -11)

    f.ball(head(0, 0), (19, 21, 18), HEAD, 14)
    eyes(f, head, ((7, 1), (6.4, 10.5)), ((15.5, 2), (2.4, 7)), p.look)
    if p.mouth:
        lips = [head(16, -6), head(6, -8), head(7, -16), head(13, -17)]
        f.shape(lips, MOUTH, 62, 1.8, smooth=True)
    size = (29, 20, 10) if aurora else (27, 17, 9)
    collar = ruff(size[0] * p.tuft, size[1] * p.tuft, size[2])
    f.shape([chest(a, -b) for a, b in collar], FUR, 8)

    for own, pose, way in zip("LR", (p.near, p.far), p.ways, strict=True):
        far = own == "R"
        for b, small in zip(reversed(wings), (True, False), strict=True):
            # the small one from lower on the back: the four make an X
            up = -11 if small else 0
            root = chest(-9, -1 + up)
            if far:
                root = chest(5, 6 + up) if way == LEFT else chest(-2, 9 + up)
            b = replace(b, veins=(0.13, 0.0, -0.18), dots=0.72)
            stiff(f, own, f.flat(root), way, 0, b, pose, small)

        foot = head(9, 14) if far else head(3, 15)
        longs = (17.8, 17.0) if far else (17.3, 20.1)
        feeler = stalk(foot, p.feelers[int(far)], longs, p.nod)
        plume(f, [f.flat(q) for q in feeler], far, -21 if far else 21)

        for n, (x, y) in enumerate(((5, -16), (-5, -22))):
            hip = chest(x + 5, y + 4) if far else chest(x, y)
            leg = [hip, hung(hip, p.legs[n] + 6 * far, 17.5)]
            f.taper(leg, [8, 6], dim(WOOD, 0.72) if far else WOOD, 13 - n - 26 * far)
    return f


# its second sheet's, the frames between (battle.py MOTION)
MOTIONS: dict[str, Callable[[], np.ndarray]] = {
    "bat": lambda: motion_guide("bat", bat),
    "wasp": lambda: motion_guide("wasp", wasp),
    "frostMoth": lambda: motion_guide("frostMoth", moth),
    "silverWasp": lambda: motion_guide("silverWasp", lambda v, m: wasp(v, m, SILVER)),
    "auroraMoth": lambda: motion_guide("auroraMoth", lambda v, m: moth(v, m, True)),
}
GUIDES: dict[str, Callable[[], np.ndarray]] = {
    "bat": lambda: battle_guide("bat", bat),
    "wasp": lambda: battle_guide("wasp", wasp),
    "frostMoth": lambda: battle_guide("frostMoth", moth),
    "silverWasp": lambda: battle_guide("silverWasp", lambda v, m: wasp(v, m, SILVER)),
    "auroraMoth": lambda: battle_guide("auroraMoth", lambda v, m: moth(v, m, True)),
}
