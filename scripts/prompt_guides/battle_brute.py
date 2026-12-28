"""The battle guides of the foes on two legs that fight with their bare hands:
yeti, fireImp, gildedImp, mossGolem, iceGolem.

The bodies are biped.py's, on another `Walker`: `Fighter` stands as a `Stance`
says and not as a step of the walk does; the imps' wings and tail and the ice
golem's forearms, which go another way in every frame, are drawn here. A
`Stance` is one frame, its lines on the card
(docs/sprite-prompts/cards/monsters.js, bosses.js): change them together.

The far foot is the front one in every frame, as it is at rest, so that no leg
changes place from one frame to the next; the far arm is the one that strikes.
Where a hand, a wing or the tail is, is said on the picture: px ahead of the
hips (to the LEFT) and up from the row's line. An arm swung ahead in the turned
body would point at the viewer and be drawn half as long.
"""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass, replace

import numpy as np

from .base import (
    BODY,
    HORN,
    OUTWARD,
    RIM,
    TILT,
    WHITE,
    WING,
    Colour,
    Figure,
    Joint,
    Moment,
    Point,
    bent,
    dim,
    hung,
    leant,
)
from .battle import battle_guide
from .biped import (
    FIRE_IMP,
    ICE_GOLEM,
    MOSS_GOLEM,
    YETI,
    Build,
    Step,
    Turned,
    Walker,
    crystal,
    fire_imp_on,
    ice_golem_on,
    moss_golem_on,
    yeti_on,
)

# the inside of a mouth
DARK: Colour = (74, 66, 70)
# How near the viewer an arm is drawn: behind the body, which is at 0, before
# it and under the head, which is at 80, and over both. The near arm at rest is
# where biped.py has it.
BEHIND, BEFORE, OVER = -120.0, 55.0, 130.0


@dataclass(frozen=True)
class Arm:
    """Where a wrist is on the picture (ahead of the hips, up), which way its
    elbow bends (1 to the LEFT, -1 to the RIGHT) and how near it is drawn. With
    `open`, the way the fingers point (ahead, up), the hand is open. `give`: how
    much longer than its reach the arm is, where that is more than its bones."""

    at: Point
    elbow: int = -1
    level: float = OVER
    open: Point | None = None
    give: float = 1.01


@dataclass(frozen=True)
class Stance:
    """One frame of a body on two legs. A foot is `Step(ahead, 0, ...)`."""

    front: Step | None = None  # the far foot; None: as it stands at rest
    rear: Step | None = None  # the near foot
    near: Arm | None = None  # None hangs, as at rest
    far: Arm | None = None
    down: float = 0  # the hips, px
    settle: float = 0  # how much more the chest and all on it is down
    shoulders: float = 0  # those alone, up
    full: float = 1  # how wide the body is
    bow: float = 0  # the body forward, degrees
    turn: float | None = None  # how far the body is turned to the viewer, degrees
    nod: float = 0  # the head forward on its neck, degrees
    head: Point = (0, 0)  # the head ahead and up of its place
    eyes: tuple[str, str] = ("open", "open")  # the near and the far one
    mouth: float = 0  # how far open
    bared: bool = False  # the teeth, in a shut mouth
    tips: float = 0  # how far down what trails a breath is: wings, tail, fur
    # where the points of the yeti's mane go, px to the RIGHT and down on the
    # picture, and how much longer they are
    fur: tuple[float, float, float] = (0, 0, 1)
    air: float = 0  # how high the hips are over their place, both feet up


# The breath at rest in art px: how far down the hips, the chest over them, the
# shoulders on it and the trailing tips are, and how full the chest is. The head
# comes down 3 in all. The shoulders sink first and rise last, which tells the
# second frame from the fourth where nothing trails.
BREATH = {
    "idle": (0.0, 0.0, 0.0, 0.0, 1.0),
    "idle1": (0.0, 1.5, 0.8, 0.0, 1.0),
    "idle2": (1.2, 1.8, 0.6, 1.6, 0.95),
    "idle3": (1.0, 0.5, 1.8, 1.6, 0.98),
}


def breaths(art: float) -> dict[str, Stance]:
    """The frames of rest of a dummy that is 200 px or `art` art px tall."""
    px = 200 / art
    return {
        name: Stance(
            down=hips * px,
            settle=chest * px,
            shoulders=-arms * px,
            tips=tips * px,
            full=full,
        )
        for name, (hips, chest, arms, tips, full) in BREATH.items()
    }


class Body(Turned):
    """The figure of a frame, its grey body `full` times as wide."""

    def __init__(self, turn: float, full: float) -> None:
        super().__init__("side", turn)
        self.full = full

    def trunk(
        self,
        balls: list[tuple[Joint, Joint]],
        colour: Colour = BODY,
        over: float = 0,
        joined: bool = False,
    ) -> None:
        by = self.full if colour == BODY else 1
        balls = [(p, (by * r[0], by * r[1], r[2])) for p, r in balls]
        super().trunk(balls, colour, over, joined)


class Fighter(Walker):
    """A body of biped.py in one frame of its battle sheet. `neck` is where the
    head nods, `face` where the mouth is on the standing head and its half
    width and height, wide open."""

    def __init__(
        self,
        m: Moment,
        b: Build,
        s: Stance,
        neck: float,
        face: tuple[Joint, Point] | None = None,
    ) -> None:
        if s.turn is not None:
            b = replace(b, turn=float(np.radians(s.turn)))
        x, y, z = b.shoulder
        b = replace(b, shoulder=(x, y, z + s.shoulders))
        self.f, self.view, self.m, self.b = Body(b.turn, s.full), "side", m, b
        self.s, self.neck, self.mouth = s, neck, face
        self.over, self.bow, (self.ahead, self.up) = 0.0, s.bow, s.head
        self.f.air = s.air > 0
        self.hips: Joint = (0.0, 0.0, b.hip - s.down + s.air)
        apart = 0.7 * b.stance
        self._leg("L", s.rear or Step(-apart, b.stance), 0)
        self._leg("R", s.front or Step(apart, -b.stance), 0)

    def at(self, x: float, y: float, z: float) -> Joint:
        # breathing out, the chest comes down on the hips
        z -= self.s.settle * min(max((z - self.b.hip) / 50, 0), 1)
        return leant((x, y, z + self.hips[2] - self.b.hip), self.hips, self.bow)

    def head(self, x: float, y: float, z: float) -> Joint:
        x, y, z = self.at(*leant((x, y, z), (0, 0, self.neck), self.s.nod))
        return x + self.ahead, y, z + self.up

    def arm(self, own: str) -> tuple[Joint, Joint, bool]:
        """The arm of that side as the frame has it; its elbow and its wrist in
        profile, where `f.turn` is 0."""
        arm = self.s.near if own == "L" else self.s.far
        f, b, dark = self.f, self.b, own == "R"
        if arm is None:
            elbow, wrist, _ = super().arm(own)
            return f.profile(elbow), f.profile(wrist), dark
        x, y, z = b.shoulder
        root = f.profile(self.at(x, OUTWARD[own] * y, z))
        size = b.far[2] if dark else 1.0
        wrist = arm.at[0], root[1], arm.at[1] + TILT * root[1]
        far = float(np.linalg.norm(np.subtract(wrist, root)))
        bone = max(sum(b.arm), arm.give * far) / 2
        elbow = bent(root, wrist, bone, arm.elbow)
        f.turn, turn = 0.0, f.turn
        joints = [root, elbow, wrist]
        deep = sum(map(f.depth, joints)) / 3
        widths = [size * w for w in b.wide]
        f.member(own, joints, widths, arm.level - deep, dark)
        level = arm.level + 8 - f.depth(wrist)
        if arm.open is None:
            self._fist(wrist, own, dark, level, size)
        else:
            f.hand(
                wrist,
                own,
                0.85 * size * b.fist,
                reach=(arm.open[0], 0, arm.open[1]),
                fingers=3 if b.claws else 4,
                claws=b.claws,
                dark=dark,
                over=level,
            )
        f.turn = turn
        return elbow, wrist, dark

    def eyes(
        self, x: float, z: float, r: float, apart: float, ahead: float, size: float
    ) -> None:
        at = self.head(x, 0, z)
        over = self.order(at, 96)
        near, far = self.s.eyes
        for by, small, look in ((-0.6 * apart, 1.0, near), (0.7 * apart, 0.8, far)):
            self.f.face(at, r, look, 0, ahead + by, 0, small * size, over)
        self._mouth()

    def _mouth(self) -> None:
        s = self.s
        if self.mouth is None or not (s.mouth or s.bared):
            return
        (x, y, z), (wide, high) = self.mouth
        at = self.head(x, y, z)
        if s.mouth:
            wide, high = wide * (0.6 + 0.4 * s.mouth), high * s.mouth
            self.f.ball(at, (wide, wide, high), DARK, self.order(at, 94))
            return
        teeth: list[Point] = [
            (-wide, -5),
            (wide, -5),
            (0.8 * wide, 5),
            (-0.8 * wide, 5),
        ]
        self.f.plate(at, teeth, WHITE, self.order(at, 94), 2)
        x_, y_ = self.f.flat(at)
        line: list[Point] = [(x_ - wide, y_), (x_ + wide, y_)]
        self.f.paint(95, lambda d: d.stroke(line, 1.8))


# ---- the yeti

YETI_STANCES = breaths(52) | {
    "charge": Stance(
        front=Step(34, 0),
        rear=Step(-14, 0),
        near=Arm((-76, 158)),
        far=Arm((78, 158), 1, BEHIND),
        down=-3,
        bow=-7,
        shoulders=14,
    ),
    "lunge": Stance(
        front=Step(48, 0, 9, 17),
        rear=Step(-46, 0, 0, -42),
        near=Arm((-54, 158)),
        far=Arm((98, 152), 1, BEHIND),
        bow=20,
        turn=40,
        shoulders=12,
        bared=True,
        fur=(15, -2, 1),
    ),
    "attack": Stance(
        front=Step(32, 0),
        rear=Step(-48, 0),
        near=Arm((72, 22), 1, BEFORE),
        far=Arm((112, 19), 1, BEFORE - 10),
        down=6,
        bow=56,
        turn=26,
        nod=-34,
        mouth=1,
        fur=(-6, -15, 1),
    ),
    "recover": Stance(
        front=Step(30, 0),
        rear=Step(-40, 0),
        near=Arm((68, 22), -1, BEFORE, give=1.12),
        far=Arm((108, 19), 1, BEFORE - 10, give=1.12),
        down=4,
        bow=42,
        turn=30,
        nod=-34,
        mouth=0.4,
        fur=(-3, -5, 1),
    ),
    "hurt": Stance(
        front=Step(46, 0, 0, 26),
        rear=Step(-10, 0),
        near=Arm((-96, 148), -1, OVER, (-0.5, 1)),
        far=Arm((52, 142), 1, BEHIND, (0.5, 1)),
        down=3,
        bow=-26,
        eyes=("shut", "shut"),
        mouth=0.55,
        fur=(-15, 3, 1),
    ),
    "reel": Stance(
        front=Step(32, 0),
        rear=Step(-24, 0),
        far=Arm((104, 96), 1, BEHIND, (1, 0.2)),
        down=4,
        bow=17,
        turn=42,
        eyes=("open", "shut"),
        fur=(-5, 6, 1),
    ),
    "gather": Stance(
        front=Step(42, 0),
        rear=Step(-15, 0),
        near=Arm((4, 40), -1, BEFORE),
        far=Arm((43, 40), 1, BEFORE - 10),
        down=17,
        full=1.16,
        bow=8,
        head=(0, -4),
        fur=(0, 4, 1.1),
    ),
    "rage": Stance(
        front=Step(42, 0),
        rear=Step(-42, 0),
        near=Arm((-88, 56), -1),
        far=Arm((100, 62), 1, BEHIND),
        down=5,
        bow=15,
        turn=45,
        mouth=1,
        fur=(0, 0, 1.16),
    ),
}


class Yeti(Fighter):
    def plate(
        self,
        p: Joint,
        points: list[Point],
        colour: Colour,
        over: float,
        rim: float = RIM,
    ) -> None:
        """The mane, its points (every other corner) blown, thrown or on end."""
        aside, below, long = self.s.fur
        blown = []
        for n, (x, y) in enumerate(points):
            if n % 2 == (n >= len(points) / 2):
                # breathing, the fringe alone
                x, y = x * long + aside, y * long + below + self.s.tips * (y > 0)
            blown.append((x, y))
        super().plate(p, blown, colour, over, rim)


def yeti(view: str, m: Moment) -> Figure:
    s = YETI_STANCES[m.name]
    return yeti_on(Yeti(m, YETI, s, 100, ((48, 0, 110), (17, 8))))


# ---- the two imps

# A wing on the picture from its root: the wrist and the three finger tips,
# each as degrees from straight up, outward, and px
WINGS: dict[str, list[Point]] = {
    "half": [(41, 82), (102, 90), (112, 69), (126, 44)],
    "raised": [(12, 86), (58, 108), (76, 88), (100, 54)],
    "shut": [(30, 66), (128, 70), (143, 60), (160, 40)],
    "in": [(22, 54), (150, 72), (162, 62), (174, 42)],
    "open": [(38, 88), (82, 104), (98, 82), (116, 52)],
    "wide": [(42, 92), (78, 118), (95, 94), (114, 58)],
}


@dataclass(frozen=True)
class Trail:
    """The wings (the near and the far one, by WINGS) and the tail, its points
    on the picture, px to the RIGHT of the hips and up from the line."""

    near: str
    far: str
    tail: list[Point]
    # how much smaller the far wing is seen
    small: float = 0.78


IMP_TAIL: list[Point] = [(13, 52), (37, 38), (69, 36), (96, 56)]
IMP_STANCES = breaths(52) | {
    "charge": Stance(
        front=Step(30, 0),
        rear=Step(-16, 0),
        near=Arm((-62, 104), -1, OVER, (-0.4, 1)),
        far=Arm((60, 108), 1, BEHIND, (0.6, 1)),
        down=15,
        bow=-6,
        shoulders=8,
        bared=True,
    ),
    "lunge": Stance(
        front=Step(-52, 0, 34, -62),
        rear=Step(-66, 0, 24, -70),
        near=Arm((-14, 104), -1, OVER, (-0.8, 0.3)),
        far=Arm((106, 66), 1, BEHIND, (1, -0.1)),
        bow=66,
        turn=25,
        nod=-66,
        mouth=0.55,
        air=14,
    ),
    "attack": Stance(
        front=Step(30, 0),
        rear=Step(-48, 0, 5, -38),
        near=Arm((-44, 74), -1),
        far=Arm((82, 38), 1, BEFORE, (0.7, -0.7)),
        down=9,
        bow=24,
        turn=56,
        nod=-12,
        mouth=0.8,
    ),
    "recover": Stance(
        front=Step(20, 0),
        rear=Step(-38, 0),
        near=Arm((-68, 56), -1, OVER, (-1, 0.1)),
        far=Arm((-4, 42), 1, BEFORE, (-1, -0.4)),
        down=15,
        bow=20,
        nod=-6,
    ),
    "hurt": Stance(
        front=Step(36, 0),
        rear=Step(-6, 0, 0, 16),
        near=Arm((8, 68), -1),
        far=Arm((42, 74), 1, BEFORE),
        down=5,
        bow=-24,
        nod=-6,
        eyes=("shut", "shut"),
        bared=True,
    ),
    "reel": Stance(
        front=Step(30, 0, 13, 10),
        rear=Step(-8, 0),
        near=Arm((-62, 84), -1, OVER, (-1, 0.3)),
        far=Arm((62, 82), 1, BEHIND, (1, 0.3)),
        down=3,
        bow=-9,
        eyes=("open", "shut"),
    ),
    "gather": Stance(
        front=Step(26, 0),
        rear=Step(-26, 0),
        near=Arm((-4, 38), -1, BEFORE, (1, -0.2)),
        far=Arm((50, 38), 1, BEFORE, (-1, -0.2)),
        down=15,
        bow=6,
        nod=38,
        head=(0, 4),
    ),
    "rage": Stance(
        front=Step(36, 0),
        rear=Step(-36, 0),
        near=Arm((-60, 62), -1, OVER, (-0.9, 0.4)),
        far=Arm((72, 66), 1, BEHIND, (1, 0.3)),
        down=7,
        bow=16,
        nod=-6,
        mouth=1,
    ),
}
TRAILS = {
    "charge": Trail("raised", "raised", [(12, 40), (48, 24), (84, 32), (90, 62)]),
    "lunge": Trail("raised", "raised", [(16, 62), (52, 58), (86, 66), (116, 58)], 1),
    "attack": Trail("raised", "raised", [(12, 42), (54, 32), (88, 50), (96, 88)]),
    "recover": Trail("half", "half", [(12, 38), (42, 18), (74, 14), (104, 22)]),
    "hurt": Trail("shut", "shut", [(12, 46), (54, 42), (34, 17), (68, 20)]),
    "reel": Trail("open", "shut", [(12, 46), (40, 18), (72, 14), (98, 26)]),
    "gather": Trail("in", "in", [(12, 32), (44, 14), (68, 26), (54, 48)]),
    "rage": Trail("wide", "wide", [(12, 42), (48, 26), (82, 36), (104, 58)], 1),
}


class Imp(Fighter):
    def ear(self, own: str, corners: list[Joint]) -> list[Joint]:
        if self.m.name == "rage":
            # laid back
            corners[1] = self.head(-46, OUTWARD[own] * 44, 104)
        return corners

    def wings(self) -> None:
        t = TRAILS.get(self.m.name, Trail("half", "half", IMP_TAIL))
        f = self.f
        for own, shape in (("L", t.near), ("R", t.far)):
            out, far = OUTWARD[own], own == "R"
            # the far one's edge shows beyond the head
            back = 0.0 if far else -20.0
            root = f.profile(self.at(back, out * 12, 90))
            heel = f.profile(self.at(back, out * 12, 70))
            points = []
            for n, (turn, long) in enumerate(WINGS[shape]):
                long *= t.small if far else 1
                p = hung(root, 180 + out * turn, long)
                points.append((p[0], p[1], p[2] - self.s.tips * (n > 0)))
            f.turn, body = 0.0, f.turn
            over = -150.0 - f.depth(root)
            f.wing(
                root, points[0], points[1:], heel, dim(WING) if far else WING, over, 7
            )
            f.turn = body

    def tail(self) -> None:
        t = TRAILS.get(self.m.name)
        # with the hips, its tip half a beat later
        points = [
            (x, z - (self.s.down if n < 2 else self.s.tips) * (t is None))
            for n, (x, z) in enumerate(t.tail if t else IMP_TAIL)
        ]
        joints: list[Joint] = [(-x, 0.0, z) for x, z in points]
        f = self.f
        f.turn, body = 0.0, f.turn
        f.taper(joints, [13, 11, 9, 7], BODY, -140, self.m.name != "hurt")
        (a, b), (c, d) = points[-2:]
        # the barb lies along the tail's end, as biped.py's does on its own
        way = np.arctan2(d - b, c - a) - np.arctan2(20, 27)
        cos, sin = float(np.cos(way)), float(np.sin(way))
        barb = [
            (x * cos + y * sin, y * cos - x * sin)
            for x, y in ((-10, 4), (8, -22), (16, 9), (3, 3))
        ]
        f.plate(joints[-1], barb, BODY, -136)
        f.turn = body


def imp(m: Moment, gilded: bool = False) -> Figure:
    w = Imp(m, FIRE_IMP, IMP_STANCES[m.name], 92, ((28, 0, 89), (14, 10)))
    w.wings()
    w.tail()
    return fire_imp_on(w, gilded)


# ---- the two golems

GOLEM_STANCES = {
    "attack": Stance(
        front=Step(34, 0),
        rear=Step(-56, 0),
        near=Arm((-62, 72), -1),
        far=Arm((138, 134), 1, BEHIND),
        down=7,
        bow=13,
        turn=66,
    ),
    "recover": Stance(
        front=Step(28, 0),
        rear=Step(-26, 0, 0, -20),
        near=Arm((-26, 80), -1),
        far=Arm((104, 104), 1, BEHIND),
        down=9,
        bow=15,
        head=(0, -8),
    ),
    "hurt": Stance(
        front=Step(42, 0, 0, 24),
        rear=Step(-12, 0),
        near=Arm((-96, 86), -1),
        far=Arm((62, 128), 1, BEHIND),
        down=5,
        bow=-19,
        eyes=("shut", "shut"),
        mouth=0.3,
    ),
    "reel": Stance(
        front=Step(24, 0),
        rear=Step(-26, 0),
        near=Arm((-84, 60), -1),
        far=Arm((78, 58), 1, BEHIND),
        down=4,
        bow=-6,
        nod=-20,
        eyes=("open", "shut"),
    ),
    "gather": Stance(
        front=Step(24, 0),
        rear=Step(-15, 0),
        near=Arm((62, 29), -1, BEFORE),
        far=Arm((112, 27), 1, BEFORE - 10),
        down=17,
        bow=25,
        head=(-8, -4),
    ),
    "rage": Stance(
        front=Step(44, 0),
        rear=Step(-44, 0),
        near=Arm((-72, 74), -1),
        far=Arm((94, 140), 1, BEHIND),
        down=5,
        bow=8,
        shoulders=10,
        head=(12, 8),
        mouth=1,
    ),
}
MOSS_STANCES = (
    breaths(64)
    | GOLEM_STANCES
    | {
        "charge": Stance(
            front=Step(46, 0),
            rear=Step(-14, 0),
            near=Arm((8, 88), -1),
            far=Arm((-60, 184), -1, BEHIND),
            down=9,
            bow=-9,
            turn=20,
            nod=12,
        ),
        "lunge": Stance(
            front=Step(52, 0, 8, 17),
            rear=Step(-50, 0, 0, -42),
            near=Arm((-84, 88), -1),
            far=Arm((-24, 188), -1, BEHIND),
            down=3,
            bow=17,
            turn=26,
        ),
    }
)
ICE_STANCES = (
    breaths(64)
    | GOLEM_STANCES
    | {
        "attack": replace(
            GOLEM_STANCES["attack"],
            near=Arm((-54, 72), -1),
            far=Arm((130, 132), 1, BEHIND),
            eyes=("wide", "wide"),
        ),
        "rage": replace(GOLEM_STANCES["rage"], eyes=("wide", "wide")),
        "charge": Stance(
            front=Step(14, 0),
            rear=Step(-66, 0),
            near=Arm((-12, 52), -1, BEFORE),
            far=Arm((-58, 180), -1, BEHIND),
            down=12,
            bow=-6,
            turn=16,
            nod=18,
        ),
        "lunge": Stance(
            front=Step(52, 0, 8, 17),
            rear=Step(-50, 0, 0, -42),
            near=Arm((-84, 84), -1),
            far=Arm((-32, 182), -1, BEHIND),
            down=3,
            bow=17,
            turn=24,
        ),
    }
)


def moss_golem(view: str, m: Moment) -> Figure:
    s = MOSS_STANCES[m.name]
    return moss_golem_on(Fighter(m, MOSS_GOLEM, s, 120, ((46, 0, 111), (18, 11))))


def ice_golem(view: str, m: Moment) -> Figure:
    # no mouth to open
    w = Fighter(m, ICE_GOLEM, ICE_STANCES[m.name], 95)
    f = w.f
    for own in "LR":
        ink = dim(HORN) if own == "R" else HORN
        elbow, wrist, far = w.arm(own)
        # Rigid on the forearm: up it from the wrist and out from its rear edge,
        # of the far one from the front one, where at rest the tips show.
        up = np.array([elbow[0] - wrist[0], 0, elbow[2] - wrist[2]])
        up /= max(float(np.linalg.norm(up)), 1)
        out = np.array([up[2], 0, -up[0]]) * (1 if far else -1)
        if not far and out[0] > 0:
            # raised on guard: still on the RIGHT, not over the face
            out = -out
        arm = w.s.far if far else w.s.near
        level = arm.level + 12 if arm else -190.0 if far else 145.0
        f.turn, body = 0.0, f.turn
        for along, aside, long, lie, wide in (
            (20, 14, 34, 0.45, 18),
            (4, 17, 28, 0.7, 16),
        ):
            foot = np.array(wrist) + along * up + aside * out
            tip = foot + long * (up + lie * out)
            crystal(
                w,
                (foot[0], foot[1], foot[2]),
                (tip[0], tip[1], tip[2]),
                wide,
                level - along / 9,
                ink,
            )
        f.turn = body
    return ice_golem_on(w)


def _guide(who: str, draw: Callable[[str, Moment], Figure]) -> Callable[[], np.ndarray]:
    return lambda: battle_guide(who, draw)


GUIDES = {
    "yeti": _guide("yeti", yeti),
    "fireImp": _guide("fireImp", lambda _, m: imp(m)),
    "gildedImp": _guide("gildedImp", lambda _, m: imp(m, True)),
    "mossGolem": _guide("mossGolem", moss_golem),
    "iceGolem": _guide("iceGolem", ice_golem),
}
