"""The battle guides of the foes on two legs with a club: goblin, cursedGoblin,
orc, troll.

The bodies are biped.py's own (`goblin_on`, `orc_on`, `troll_on`), put on a
`Fighter`, a `Walker` that stands as a `Pose` says and not as a step of the walk
does: the dummy of the map guide and the one here cannot come apart.

The poses are the columns of the cards (`blow` and the rest in
docs/sprite-prompts/cards/monsters.js and bosses.js, the breath in foe.js):
change them together.
The FAR foot, on the side of the club, is the front one in every frame, as in
the stand of the designs, so that no leg changes places between two frames.
"""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass, replace

import numpy as np

from .base import (
    HAIR,
    HEAD,
    OUTWARD,
    RIM,
    TILT,
    WHITE,
    WOOD,
    Colour,
    Dummy,
    Figure,
    Joint,
    Moment,
    Point,
    bent,
    dim,
    leant,
)
from .battle import battle_guide, between, motion_guide
from .biped import (
    CLOTH,
    CURSED,
    GOBLIN,
    ORC,
    TROLL,
    TURN,
    Build,
    Step,
    Turned,
    Walker,
    goblin_on,
    orc_on,
    troll_on,
)

MOUTH: Colour = (62, 52, 58)


@dataclass(frozen=True)
class Arm:
    """Where a fist is on the picture, in px LEFT of the body's ground point and
    up from the line, and which way the elbow points from the line between the
    shoulder and it. `over`: how much nearer the viewer than at rest."""

    # None: on its knee
    fist: Point | None = None
    elbow: Point = (0, -1)
    over: float = 0
    # its bones, in those of the build: a raised arm is seen at its full length
    long: float = 1
    # open, its fingers spread that way (LEFT, up), and no fist
    open: Point | None = None


@dataclass(frozen=True)
class Club:
    """The club by its grip, as an `Arm`'s fist, and where it points: degrees up
    from the LEFT (90 up, 180 to the RIGHT)."""

    grip: Point
    aim: float
    elbow: Point = (0, -1)
    over: float = 0
    long: float = 1
    # the near fist is on it too, on the side of its head, so that the arms do
    # not cross with the club over the head
    both: bool = False


# the feet at rest, wider apart than on the map, as the designs stand
FRONT, REAR = Step(30, 0), Step(-28, 0)


@dataclass(frozen=True)
class Pose:
    """A dummy in one frame. All that is left out is as in its stand."""

    # how far LEFT and up of their standing place the hips are
    hip: Point = (0, 0)
    # degrees the trunk is bowed forward, less than 0 thrown back
    bow: float = 0
    # how far the chest comes down on the hips, the shoulders on it, and how
    # full it is
    chest: float = 0
    shrug: float = 0
    full: float = 1
    # degrees the shoulders are brought forward, for arms that reach
    fore: float = 0
    # the head LEFT and up of its place on the trunk, the chin down by degrees
    head: Point = (0, 0)
    nod: float = 0
    # the far foot and the near one; how far out they are is the build's
    front: Step = FRONT
    rear: Step = REAR
    club: Club | None = None
    near: Arm | None = None
    # the far eye and the near one: "open", "shut", "tight"
    eyes: tuple[str, str] = ("open", "open")
    # "" shut, "grit" the teeth, "twist", "ajar", "yell"
    mouth: str = ""
    # how far up of its place the tip of an ear or a topknot is, and degrees the
    # far ear, the near one and a topknot are swung: over 0 to the LEFT by way
    # of straight up
    tips: float = 0
    ears: tuple[float, float] = (0, 0)
    knot: float = 0
    # how much longer it is, on end
    end: float = 1
    # how far LEFT and up of their place the rags of the skirt are, those on the
    # side they swing to
    rags: Point = (0, 0)


class Fighter(Walker):
    """A `Walker` in a `Pose`, from the side."""

    def __init__(
        self,
        m: Moment,
        b: Build,
        pose: Pose,
        lags: str,
        neck: float = 0,
        club: float | None = None,
    ) -> None:
        """`lags`: what of the head is behind the body in the breath, "ears",
        "knot" or "". `neck`: how far ahead it is of the trunk's middle. `club`:
        how long, from its grip to the middle of its head, where not as on the
        map."""
        self.f, self.view, self.m, self.b = Turned("side", b.turn), "side", m, b
        self.pose, self.bow = pose, pose.bow
        self.lags, self.neck, self.long = lags, neck, club
        self.knees: dict[str, Point] = {}
        ahead, up = pose.hip
        self.hips: Joint = (ahead / float(np.cos(TURN)), 0.0, b.hip + up)
        for own, step in (("R", pose.front), ("L", pose.rear)):
            self._stand(own, replace(step, out=OUTWARD[own] * b.stance))

    # -- where things are

    def seen(self, p: Point, deep: float) -> Joint:
        """The joint that is `p` (LEFT, up) on the picture, at that depth."""
        c, s = float(np.cos(self.f.turn)), float(np.sin(self.f.turn))
        left, up = p
        return deep * s + left * c, deep * c - left * s, up + TILT * deep

    def spot(self, p: Joint) -> Point:
        """Where a joint is on the picture: LEFT and up."""
        x, y = self.f.flat(p)
        return -x, -y

    def at(self, x: float, y: float, z: float) -> Joint:
        b, pose = self.b, self.pose
        # breathing out, the chest comes down on the hips
        z -= pose.chest * min(max((z - b.hip) / 60, 0), 1)
        p = x + self.hips[0], y, z + self.hips[2] - b.hip
        return leant(p, self.hips, pose.bow)

    def head(self, x: float, y: float, z: float) -> Joint:
        """On the head, which keeps its face up as the trunk bows and nods
        about the neck."""
        pose, up = self.pose, self.b.shoulder[2] + 14
        base = self.at(self.neck, 0, up)
        turned = leant((x - self.neck, y, z - up), (0, 0, 0), pose.nod)
        ahead, up = pose.head
        ahead /= float(np.cos(TURN))
        return base[0] + turned[0] + ahead, turned[1], base[2] + turned[2] + up

    # -- the legs

    def _stand(self, own: str, step: Step) -> None:
        """A leg in profile, as `Walker._leg` draws one from the side."""
        f, b = self.f, self.b
        x, y, z = step.ankle(b.foot[0], b.foot[2])
        ankle = (x, y, z + TILT * y)
        root = f.profile((self.hips[0], OUTWARD[own] * b.hips, self.hips[2]))
        f.turn = 0.0
        knee = bent(root, ankle, (b.hip - b.foot[2]) / 2 + 2, 1)
        self.knees[own] = self.spot(knee)
        thigh, shin = b.leg
        long, wide, high = b.foot
        line = np.subtract(knee, ankle)
        short = max(shin / 2 - 0.55 * high, 0) / max(float(np.linalg.norm(line)), 1)
        end = np.add(ankle, min(short, 0.7) * line)
        dark = own == "R"
        f.member(
            own,
            [root, knee, (float(end[0]), float(end[1]), float(end[2]))],
            [thigh, (thigh + shin) / 2, shin],
            -90,
            dark,
        )
        f.foot(
            ankle,
            own,
            step.toe,
            long,
            wide=wide,
            high=high,
            dark=dark,
            toes=b.toes,
            claws=b.claws,
            over=-65,
        )
        f.turn = b.turn

    # -- the arms

    def shoulder(self, own: str) -> Joint:
        x, y, z = self.b.shoulder
        turn = np.radians(self.pose.fore)
        ahead, out = x + y * float(np.sin(turn)), y * float(np.cos(turn))
        return self.at(ahead, OUTWARD[own] * out, z + self.pose.shrug)

    def reach(
        self, root: Joint, fist: Point, bone: float, way: Point
    ) -> tuple[Joint, Joint]:
        """The elbow and the wrist of an arm that comes from `root` to `fist`
        on the picture, its elbow on the side of `way`."""
        deep = self.f.depth(root)
        a, b = np.array(self.spot(root)), np.array(fist, float)
        line = b - a
        far = max(float(np.hypot(*line)), 1e-6)
        aside = np.array([-line[1], line[0]]) / far
        if float(aside @ np.array(way, float)) < 0:
            aside = -aside
        bend = float(np.sqrt(max(bone * bone - far * far / 4, 0)))
        x, y = (a + b) / 2 + aside * bend
        return self.seen((float(x), float(y)), deep), self.seen(fist, deep)

    def arm(self, own: str) -> tuple[Joint, Joint, bool]:
        """The near arm: the far one comes with the club."""
        b, near, club = self.b, self.pose.near, self.pose.club
        root = self.shoulder(own)
        if club and club.both:
            near = replace(near or Arm(), fist=self.on_club(club, 22))
        if near is None:
            # as it hangs in the stand
            rest = -np.radians(b.rest)
            elbow = (
                root[0] + b.arm[0] * float(np.sin(rest)),
                root[1] + b.flare,
                root[2] - b.arm[0] * float(np.cos(rest)),
            )
            crook = np.radians(16 - b.rest)
            wrist = (
                elbow[0] + b.arm[1] * float(np.sin(crook)),
                elbow[1],
                elbow[2] - b.arm[1] * float(np.cos(crook)),
            )
            self._arm(own, (root, elbow, wrist), False)
            return elbow, wrist, False
        bone = near.long * sum(b.arm) / 2
        x, up = self.knees[own]
        fist = near.fist or (x, up + 0.3 * b.leg[0])
        elbow, wrist = self.reach(root, fist, bone, near.elbow)
        over = 45 + near.over
        self.f.member(own, [root, elbow, wrist], [*b.wide], over, False)
        if near.open:
            reach = self.seen(near.open, 0)
            self.f.hand(
                wrist,
                own,
                0.8 * b.fist,
                reach=reach,
                fingers=4,
                dark=False,
                over=over + 8,
            )
        else:
            self._fist(wrist, own, False, over + 8, 1)
        return elbow, wrist, False

    def on_club(self, club: Club, by: float) -> Point:
        """A place on the club, `by` px from its grip toward its head."""
        turn = np.radians(club.aim)
        x, up = club.grip
        return x + by * float(np.cos(turn)), up + by * float(np.sin(turn))

    def club(self, hand: Joint, tip: Joint, thin: float, thick: float) -> None:
        """The far arm with the club. `hand` and `tip`, its places in the stand,
        give the club its length, which every frame keeps."""
        x, y, z = self.b.shoulder
        rest, end = np.array(self.spot(hand)), np.array(self.spot(tip))
        long = self.long or float(np.hypot(*(end - rest)))
        # and the arm the length it has there
        arm = float(np.hypot(*(rest - self.spot((x, -y, z)))))
        bone = max(self.b.arm[0], arm / 2 + 1)
        club = self.pose.club
        if club is None:
            grip, end = self.spot(self.at(*hand)), self.spot(self.at(*tip))
            way = np.degrees(np.arctan2(end[1] - grip[1], end[0] - grip[0]))
            club = Club(grip, float(way))
        root = self.shoulder("R")
        fist = self.on_club(club, -4 if club.both else 0)
        elbow, wrist = self.reach(root, fist, club.long * bone, club.elbow)
        deep = self.f.depth(root)
        over = club.over - 130
        self.f.taper(
            # its butt shows on the other side of the fist
            [self.seen(self.on_club(club, k * long), deep) for k in (-0.3, 0.5, 1)],
            [thin, 0.62 * thick, thick],
            dim(WOOD),
            over + 2,
        )
        self.f.member("R", [root, elbow, wrist], [*self.b.wide], over, True)
        self._fist(wrist, "R", True, over + 8, 1)

    # -- pieces of a body

    def trunk(self, balls: list[tuple[Joint, Joint]]) -> None:
        full = self.pose.full
        super().trunk([(p, (full * r[0], full * r[1], r[2])) for p, r in balls])

    def cloth(self, z: float, wide: float, deep: float, low: float) -> None:
        """The skirt, its rags swung aside and up."""
        half = self.f.girth(deep, wide)
        top, drop = self.at(0, 0, z), z - low
        left, up = self.pose.rags
        # the belt goes with the trunk, the rags hang
        tilt = 0.86 * half * float(np.tan(np.radians(0.45 * self.pose.bow)))
        belt: list[Point] = [(-0.86 * half, tilt), (0.86 * half, -tilt)]
        rags = [*belt]
        for n in range(7):
            x = half * (1 - n / 3)
            most = 1.0 if not left else (1 - np.sign(left) * x / half) / 2
            down = drop * (0.72 if n % 2 else 1) - up * float(most)
            rags.append((x - left * down / drop, down - 0.7 * tilt * x / half))
        # what is under them, which they show where they fly up
        seat = [(0.8 * half, 0.4 * drop), (0.4 * half, 0.68 * drop)]
        seat += [(-0.4 * half, 0.68 * drop), (-0.8 * half, 0.4 * drop)]
        self.f.plate(top, belt + seat, dim(CLOTH), self.order(top, 2.5))
        self.f.plate(top, rags, CLOTH, self.order(top, 3))

    def plate(
        self,
        p: Joint,
        points: list[Point],
        colour: Colour,
        over: float,
        rim: float = RIM,
    ) -> None:
        """It nods with the head; its hair is behind the crown, or over it where
        it falls to a side."""
        if colour == HAIR:
            over = self.order(p, 84 if abs(self.pose.knot) > 40 else 62)
        super().plate(p, [self.nodded(q) for q in points], colour, over, rim)

    def nodded(self, p: Point) -> Point:
        """A place on the head in px from another, x right and y down, turned
        as far as the head is."""
        turn = np.radians(self.pose.nod)
        c, s = float(np.cos(turn)), float(np.sin(turn))
        return p[0] * c + p[1] * s, p[1] * c - p[0] * s

    def ears(
        self,
        root: Joint,
        tall: float,
        tip: Joint,
        ahead: float,
        over: float,
        hidden: bool = False,
    ) -> None:
        # before the head however far back it is thrown
        super().ears(root, tall, tip, ahead, over + 24, hidden)

    def ear(self, own: str, corners: list[Joint]) -> list[Joint]:
        """Swung about the middle of its root."""
        deep = self.f.depth(corners[1])
        a, tip, b = (np.array(self.spot(c)) for c in corners)
        root = (a + b) / 2
        turn = np.radians(self.pose.ears[own == "L"])
        c, s = float(np.cos(turn)), float(np.sin(turn))
        up = self.pose.tips * (self.lags == "ears")
        out: list[Joint] = []
        for p in (a, tip + (0, up), b):
            x, up = p - root
            x, up = x * c + up * s, up * c - x * s
            out.append(self.seen((float(root[0] + x), float(root[1] + up)), deep))
        return out

    def knot(self, hair: list[Point]) -> list[Point]:
        """Swung about its root, the first point's height."""
        root = hair[0][1]
        turn = np.radians(self.pose.knot)
        c, s = float(np.cos(turn)), float(np.sin(turn))
        out: list[Point] = []
        for x, y in hair:
            high = (y - root) * self.pose.end
            # the ends lag, the root does not
            high -= self.pose.tips * min((root - y) / 30, 1)
            out.append((x * c + high * s, root + high * c - x * s))
        return out

    def eyes(
        self, x: float, z: float, r: float, apart: float, ahead: float, size: float
    ) -> None:
        at = self.head(x, 0, z)
        over = self.order(at, 96)
        (left, up), deep = self.spot(at), self.f.depth(at)
        places = ((0.7 * apart, 0.8), (-0.6 * apart, 1.0))
        for look, (by, small) in zip(self.pose.eyes, places, strict=True):
            a, b = self.nodded((-(ahead + by) * r, 0))
            eye = self.seen((left - a, up - b), deep)
            if look == "tight":
                self.squeezed(eye, small * size, 1 if by > 0 else -1, over)
            else:
                self.f.face(eye, r, look, 0, 0, 0, small * size, over)

    def squeezed(self, p: Joint, size: float, way: int, over: float) -> None:
        """An eye squeezed shut: > on the LEFT, < on the RIGHT."""
        x, y = self.f.flat(p)
        lid = [(-way * 7.0, -7.0), (way * 6.0, 0.0), (-way * 7.0, 7.0)]
        line = [(x + size * a, y + size * b) for a, b in lid]
        self.f.paint(self.f.depth(p) + over, lambda d: d.stroke(line, 3.5))

    def mouth(self, x: float, z: float, size: float) -> None:
        """Over the jaw, under the nose."""
        kind = self.pose.mouth
        if not kind:
            return
        at = self.head(x, 0, z)
        x0, y0 = self.f.flat(at)
        if kind == "twist":
            line = [self.nodded(p) for p in ((-11, 3), (-4, -3), (4, 3), (11, -3))]
            bite = [(x0 + size * a, y0 + size * b) for a, b in line]
            self.f.paint(83, lambda d: d.stroke(bite, 3.5))
            return
        rx, ry = {"grit": (13, 5.5), "ajar": (8, 5), "yell": (15, 13)}[kind]
        rx, ry, turn = rx * size, ry * size, -self.pose.nod

        def draw(d: Dummy) -> None:
            if kind != "grit":
                d.oval((x0, y0), rx, ry, MOUTH, turn=turn)
                return
            box = [(-rx, -ry), (rx, -ry), (rx, ry), (-rx, ry)]
            placed = [self.nodded(p) for p in box]
            d.shape([(x0 + a, y0 + b) for a, b in placed], WHITE, 2)
            for a, b in (
                ((-rx, 0), (rx, 0)),
                *(((k * rx, -ry), (k * rx, ry)) for k in (-0.5, 0, 0.5)),
            ):
                ends = [self.nodded(p) for p in (a, b)]
                d.stroke([(x0 + p, y0 + q) for p, q in ends], 1.6)

        self.f.paint(83, draw)
        if kind == "yell":
            # the jaw comes down round it
            chin = self.head(x - 6, 0, z - 3)
            self.f.ball(
                chin, (22 * size, 22 * size, 17 * size), HEAD, self.order(chin, 79)
            )


# ---- the poses


def rest(art: float, knot: float = 0) -> dict[str, Pose]:
    """The breath, three art px deep, by how large one of them is: the ears (a
    topknot) and the rags half a beat behind the body, up and then down."""
    return {
        "idle": Pose(knot=knot),
        "idle1": Pose(
            hip=(0, -0.2 * art),
            chest=1.3 * art,
            shrug=-0.6 * art,
            tips=1.4 * art,
            rags=(0, 1.2 * art),
            knot=knot,
        ),
        "idle2": Pose(
            hip=(0, -1.1 * art),
            chest=1.9 * art,
            shrug=-0.6 * art,
            full=0.94,
            knot=knot,
        ),
        "idle3": Pose(
            hip=(0, -0.4 * art),
            chest=1.1 * art,
            shrug=-1.2 * art,
            tips=-1.4 * art,
            rags=(0, -1.2 * art),
            knot=knot,
        ),
    }


GOBLIN_POSES = rest(4.6) | {
    "charge": Pose(
        hip=(-8, -9),
        bow=-19,
        nod=6,
        front=Step(42, 0),
        rear=Step(-30, 0),
        club=Club((54, 154), 139, elbow=(1, -0.3)),
        near=Arm((-60, 56), (-1, 0)),
        mouth="grit",
        ears=(-30, 0),
    ),
    "lunge": Pose(
        hip=(8, -2),
        bow=26,
        front=Step(54, 0, sole=5, toe=18),
        rear=Step(-56, 0, toe=-48),
        club=Club((92, 150), 146, elbow=(1, -0.3)),
        near=Arm((-54, 84), (-0.3, 1)),
        ears=(-60, -28),
        rags=(-14, 6),
    ),
    "attack": Pose(
        hip=(14, -14),
        bow=34,
        nod=-6,
        front=Step(50, 0),
        rear=Step(-52, 0),
        club=Club((106, 50), -23),
        near=Arm((-50, 104), (-0.3, 1)),
        mouth="yell",
        ears=(-10, 12),
        rags=(-12, 12),
    ),
    "recover": Pose(
        hip=(20, -21),
        bow=48,
        nod=-4,
        front=Step(42, 0),
        rear=Step(-44, 0),
        club=Club((80, 40), -6, over=150),
        near=Arm((-32, 54), (-1, 0.3)),
        mouth="ajar",
        rags=(10, 2),
    ),
    "hurt": Pose(
        hip=(-8, -5),
        bow=-28,
        nod=-14,
        front=Step(34, 0),
        rear=Step(-31, 0, toe=12),
        club=Club((58, 60), 4),
        near=Arm((-8, 86), (-1, -0.6)),
        eyes=("tight", "tight"),
        mouth="grit",
        ears=(40, 88),
        rags=(12, 5),
    ),
    "reel": Pose(
        hip=(-10, -6),
        bow=-16,
        nod=-4,
        front=Step(38, 0, sole=13, toe=16),
        rear=Step(-20, 0),
        club=Club((60, 64), 34),
        near=Arm((-76, 92), (0, -1), open=(-1, 0.4)),
        eyes=("open", "tight"),
        mouth="grit",
        rags=(5, 0),
    ),
    "gather": Pose(
        hip=(-10, -20),
        bow=24,
        shrug=8,
        head=(2, -14),
        nod=6,
        front=Step(32, 0),
        rear=Step(-30, 0),
        club=Club((40, 40), 14, over=150),
        near=Arm((-38, 52), (-1, 0)),
        ears=(-130, -42),
    ),
    "rage": Pose(
        hip=(10, -5),
        bow=22,
        nod=-8,
        front=Step(42, 0),
        rear=Step(-42, 0),
        club=Club((84, 94), 84),
        near=Arm((-50, 58), (-1, 0)),
        mouth="yell",
        ears=(-8, 24),
        tips=6,
        rags=(-4, 2),
    ),
}

# Its second sheet's (battle.py MOTION; docs/sprite-prompts/cards/monsters.js
# `between`), but for those a mix of the first's makes as they should be
GOBLIN_POSES = between(
    GOBLIN_POSES,
    {
        "idle": Pose(club=Club((71, 69), 58), near=Arm((-36, 54), (-1, 0))),
        # on its toes, set on the hero, and a bounce lower
        "ready": Pose(
            hip=(8, -7),
            bow=14,
            nod=-4,
            front=Step(38, 0),
            rear=Step(-34, 0, toe=-20),
            club=Club((78, 72), 74),
            near=Arm((-44, 62), (-1, 0)),
            ears=(-10, 10),
        ),
        "ready2": Pose(
            hip=(12, -14),
            bow=20,
            nod=-6,
            front=Step(38, 0),
            rear=Step(-34, 0, toe=-28),
            club=Club((82, 62), 66),
            near=Arm((-46, 56), (-1, 0)),
            ears=(-14, -6),
            tips=-4,
            rags=(0, 5),
        ),
        # the club on its way up past the face
        "draw": Pose(
            hip=(-2, -4),
            bow=-6,
            nod=2,
            front=Step(38, 0, toe=10),
            rear=Step(-30, 0),
            club=Club((70, 118), 104, elbow=(1, -0.3)),
            near=Arm((-50, 56), (-1, 0)),
            ears=(-10, 14),
            rags=(6, 0),
        ),
        # wound up as far as it goes, over the rear foot
        "coil": Pose(
            hip=(-14, -17),
            bow=-24,
            nod=10,
            front=Step(40, 0, toe=14),
            rear=Step(-32, 0),
            club=Club((44, 146), 156, elbow=(1, -0.3)),
            near=Arm((-62, 48), (-1, 0)),
            mouth="grit",
            ears=(-60, -24),
            rags=(-4, 0),
        ),
        # crouching back in, the club dragged across (a mix of the two crouches
        # puts the near knee through the ground)
        "settle": Pose(
            hip=(5, -17),
            bow=36,
            shrug=4,
            head=(1, -7),
            nod=1,
            front=Step(37, 0),
            rear=Step(-37, 0),
            club=Club((60, 40), 4, over=150),
            near=Arm((-35, 53), (-1, 0.15)),
            ears=(-65, -21),
            rags=(5, 1),
        ),
        # rocked back on its heels, further than the blow threw it
        "flung": Pose(
            hip=(-12, -6),
            bow=-32,
            nod=-14,
            front=Step(38, 0, toe=16),
            rear=Step(-34, 0),
            club=Club((62, 62), 8),
            near=Arm((-8, 88), (-1, -0.6)),
            eyes=("tight", "tight"),
            mouth="grit",
            ears=(46, 92),
            rags=(12, 5),
        ),
        "blink": replace(GOBLIN_POSES["idle"], eyes=("shut", "shut")),
    },
)


def goblin(m: Moment, cursed: bool = False) -> Figure:
    w = Fighter(m, CURSED if cursed else GOBLIN, GOBLIN_POSES[m.name], "ears")
    f = goblin_on(w, cursed)
    w.mouth(26, 113, 0.9)
    return f


ORC_POSES = rest(4, -16) | {
    "charge": Pose(
        hip=(-8, -10),
        bow=-19,
        head=(0, -5),
        nod=4,
        front=Step(42, 0),
        rear=Step(-32, 0),
        shrug=18,
        club=Club((8, 164), 152, elbow=(1, 0), long=1.2, both=True),
        near=Arm(elbow=(-1, 0), long=1.7, over=-10),
        mouth="grit",
        knot=-62,
        end=1.5,
    ),
    "lunge": Pose(
        hip=(10, -3),
        bow=24,
        front=Step(54, 0, sole=5, toe=18),
        rear=Step(-56, 0, toe=-48),
        shrug=18,
        club=Club((40, 168), 150, elbow=(1, 0), long=1.2, both=True),
        near=Arm(elbow=(-1, 0), long=1.7, over=-40),
        rags=(-14, 6),
        knot=-76,
        end=2,
    ),
    "attack": Pose(
        hip=(14, -16),
        bow=33,
        fore=42,
        head=(-8, 0),
        nod=8,
        front=Step(50, 0),
        rear=Step(-52, 0),
        club=Club((88, 62), -40, both=True, over=60),
        near=Arm(over=-60, long=1.2),
        mouth="grit",
        rags=(-12, 12),
        knot=4,
    ),
    "recover": Pose(
        hip=(18, -18),
        bow=46,
        fore=16,
        nod=-6,
        front=Step(42, 0),
        rear=Step(-44, 0),
        club=Club((80, 34), -12),
        near=Arm((32, 42), (0, 1), open=(1, 0.1), over=-120),
        rags=(10, 2),
        knot=92,
        end=1.25,
    ),
    "hurt": Pose(
        hip=(-8, -5),
        bow=-26,
        nod=-14,
        front=Step(34, 0),
        rear=Step(-32, 0, toe=12),
        club=Club((68, 58), -6),
        near=Arm((-24, 80), (-1, -0.6)),
        eyes=("tight", "tight"),
        mouth="grit",
        rags=(12, 5),
        knot=80,
        end=1.25,
    ),
    "reel": Pose(
        hip=(2, -7),
        bow=8,
        nod=-4,
        front=Step(46, 0),
        rear=Step(-44, 0),
        club=Club((78, 64), -40),
        near=Arm((-82, 100), (0, -1), open=(-1, 0.4)),
        eyes=("open", "tight"),
        mouth="twist",
        rags=(5, 0),
        knot=18,
    ),
    "gather": Pose(
        hip=(-14, -16),
        bow=18,
        shrug=12,
        head=(2, -14),
        nod=6,
        front=Step(40, 0),
        rear=Step(-36, 0),
        club=Club((34, 32), 10, over=150),
        near=Arm(None, (-1, 0)),
        knot=-24,
    ),
    "rage": Pose(
        hip=(10, -5),
        bow=20,
        full=1.06,
        shrug=4,
        nod=-8,
        front=Step(44, 0),
        rear=Step(-44, 0),
        club=Club((86, 92), 82),
        near=Arm((-62, 54), (-1, 0)),
        mouth="yell",
        rags=(-4, 2),
        end=1.25,
    ),
}

# As the goblin's are, but that the near hand comes to the club for the blow and
# goes from it after
ORC_POSES = between(
    ORC_POSES,
    {
        "idle": Pose(club=Club((72, 62), 62), near=Arm((-54, 52), (-1, 0)), knot=-16),
        "ready": Pose(
            hip=(8, -6),
            bow=14,
            shrug=5,
            nod=-3,
            front=Step(40, 0),
            rear=Step(-38, 0, toe=-18),
            club=Club((82, 74), 82),
            near=Arm((-62, 62), (-1, 0)),
            knot=-10,
        ),
        "ready2": Pose(
            hip=(12, -11),
            bow=20,
            shrug=5,
            nod=-5,
            front=Step(40, 0),
            rear=Step(-40, 0, toe=-27),
            club=Club((87, 65), 72),
            near=Arm((-64, 56), (-1, 0)),
            tips=-4,
            rags=(0, 5),
            knot=-4,
        ),
        # the club on its way up past the face, the near hand coming to it
        "draw": Pose(
            hip=(-2, -4),
            bow=-6,
            shrug=6,
            nod=2,
            front=Step(38, 0, toe=10),
            rear=Step(-30, 0),
            club=Club((64, 112), 106, elbow=(1, -0.3)),
            near=Arm((26, 70), (0, -1), open=(1, 0.3), long=1.4),
            rags=(6, 0),
            knot=4,
        ),
        # wound up as far as it goes, over the rear foot, the club's head out
        # past the near arm
        "coil": Pose(
            hip=(-16, -19),
            bow=-24,
            head=(0, -6),
            nod=8,
            front=Step(42, 0, toe=14),
            rear=Step(-34, 0),
            shrug=18,
            club=Club((-24, 154), 176, elbow=(1, 0), long=1.2, both=True),
            near=Arm(elbow=(-1, 0), long=1.4, over=-10),
            mouth="grit",
            rags=(-4, 0),
            knot=-70,
            end=1.5,
        ),
        # the arms out ahead (mixed, a fist is over the face)
        "swing": Pose(
            hip=(12, -9),
            bow=29,
            fore=30,
            shrug=9,
            head=(-4, 0),
            nod=4,
            front=Step(52, 0, toe=9),
            rear=Step(-54, 0, toe=-24),
            club=Club((92, 114), 66, elbow=(0, 1), long=1.1, both=True),
            near=Arm(over=-60, long=1.2),
            mouth="grit",
            rags=(-13, 9),
            knot=-40,
            end=1.5,
        ),
        # both hands still on the club
        "follow": Pose(
            hip=(17, -20),
            bow=43,
            fore=34,
            head=(-5, 0),
            front=Step(46, 0),
            rear=Step(-48, 0),
            club=Club((78, 42), -18, elbow=(0, 1), both=True, over=60),
            near=Arm(over=-60, long=1.2),
            rags=(0, 7),
            knot=46,
            end=1.15,
        ),
        # crouching back in (mixed, the near knee is through the ground)
        "settle": Pose(
            hip=(3, -12),
            bow=32,
            shrug=6,
            head=(1, -7),
            front=Step(41, 0),
            rear=Step(-39, 0),
            club=Club((58, 38), 2, over=150),
            near=Arm((4, 42), (-1, 0.3), over=20),
            rags=(5, 1),
            knot=34,
            end=1.1,
        ),
        # rocked back on its heels, the near arm flying out
        "flung": Pose(
            hip=(-12, -6),
            bow=-31,
            nod=-14,
            front=Step(38, 0, toe=16),
            rear=Step(-34, 0),
            club=Club((70, 62), -18),
            near=Arm((-112, 106), (0, -1), open=(-1, 0.6)),
            eyes=("tight", "tight"),
            mouth="grit",
            rags=(10, 3),
            knot=54,
            end=1.15,
        ),
        "blink": replace(ORC_POSES["idle"], eyes=("shut", "shut")),
    },
)


def orc(m: Moment) -> Figure:
    w = Fighter(m, ORC, ORC_POSES[m.name], "knot")
    f = orc_on(w)
    w.mouth(31, 106, 0.95)
    return f


TROLL_POSES = rest(3.1) | {
    "charge": Pose(
        hip=(-8, -11),
        bow=-18,
        head=(0, -4),
        nod=4,
        front=Step(44, 0),
        rear=Step(-34, 0),
        shrug=8,
        club=Club((22, 188), 160, elbow=(1, 0), both=True),
        near=Arm(elbow=(-1, 0), long=1.3, over=-10),
        mouth="grit",
    ),
    "lunge": Pose(
        hip=(10, -4),
        bow=20,
        front=Step(58, 0, sole=5, toe=18),
        rear=Step(-60, 0, toe=-48),
        shrug=8,
        club=Club((54, 186), 156, elbow=(1, 0), both=True),
        near=Arm(elbow=(-1, 0), long=1.3, over=-10),
        mouth="ajar",
        rags=(-14, 6),
    ),
    "attack": Pose(
        hip=(14, -22),
        bow=38,
        fore=42,
        head=(-6, 0),
        nod=8,
        front=Step(54, 0),
        rear=Step(-54, 0),
        club=Club((104, 55), -31, both=True, over=60),
        near=Arm(over=-60),
        mouth="grit",
        rags=(14, 8),
    ),
    "recover": Pose(
        hip=(8, -12),
        bow=34,
        head=(-6, 4),
        nod=-8,
        front=Step(46, 0),
        rear=Step(-40, 0),
        club=Club((62, 34), -10, (-1, -0.5)),
        near=Arm(None, (-1, 0)),
    ),
    "hurt": Pose(
        hip=(-8, -6),
        bow=-24,
        nod=-14,
        front=Step(36, 0, toe=18),
        rear=Step(-30, 0),
        club=Club((74, 56), -24),
        near=Arm((-78, 178), (-1, 0)),
        eyes=("tight", "tight"),
        mouth="yell",
        rags=(12, 5),
    ),
    "reel": Pose(
        hip=(2, -6),
        bow=-10,
        nod=-4,
        front=Step(34, 0),
        rear=Step(-32, 0),
        club=Club((66, 58), -36),
        near=Arm((-80, 72), (-1, 0.5)),
        eyes=("open", "tight"),
        mouth="ajar",
        rags=(5, 0),
    ),
    "gather": Pose(
        hip=(-18, -30),
        bow=22,
        shrug=12,
        head=(-4, -12),
        nod=6,
        front=Step(38, 0),
        rear=Step(-34, 0),
        club=Club((60, 38), 4),
        near=Arm((-58, 21), (-1, 0)),
    ),
    "rage": Pose(
        hip=(10, -8),
        bow=20,
        head=(8, 2),
        nod=-10,
        front=Step(48, 0),
        rear=Step(-48, 0),
        # spread as wide as still leaves the gap to the next frame
        club=Club((114, 106), 54),
        near=Arm((-74, 98), (0, -1)),
        mouth="yell",
        rags=(-12, 10),
    ),
}

TROLL_POSES = between(
    TROLL_POSES,
    {
        "idle": Pose(club=Club((57, 53), 32), near=Arm((-54, 50), (-1, 0))),
        "ready": Pose(
            hip=(10, -7),
            bow=12,
            nod=-4,
            front=Step(42, 0),
            rear=Step(-42, 0, toe=-18),
            club=Club((98, 78), 70),
            near=Arm((-66, 66), (-1, 0)),
        ),
        "ready2": Pose(
            hip=(14, -14),
            bow=17,
            nod=-6,
            front=Step(42, 0),
            rear=Step(-44, 0, toe=-27),
            club=Club((103, 68), 60),
            near=Arm((-68, 58), (-1, 0)),
            rags=(0, 5),
        ),
        "draw": Pose(
            hip=(-2, -5),
            bow=-6,
            shrug=3,
            nod=2,
            front=Step(38, 0, toe=10),
            rear=Step(-31, 0),
            club=Club((74, 112), 102, elbow=(1, -0.3)),
            near=Arm((28, 66), (0, -1), open=(1, 0.3), long=1.3),
            rags=(6, 0),
        ),
        "coil": Pose(
            hip=(-16, -21),
            bow=-23,
            head=(0, -5),
            nod=8,
            front=Step(44, 0, toe=14),
            rear=Step(-36, 0),
            shrug=8,
            club=Club((-14, 178), 178, elbow=(1, 0), both=True),
            near=Arm(elbow=(-1, 0), over=-10),
            mouth="grit",
            rags=(-4, 0),
        ),
        "swing": Pose(
            hip=(12, -13),
            bow=29,
            fore=30,
            shrug=4,
            head=(-3, 0),
            nod=4,
            front=Step(56, 0, toe=9),
            rear=Step(-57, 0, toe=-24),
            club=Club((106, 120), 68, both=True),
            near=Arm(over=-60),
            mouth="ajar",
            rags=(-4, 8),
        ),
        # the near hand off the club, on its way to the knee
        "follow": Pose(
            hip=(11, -17),
            bow=36,
            fore=18,
            head=(-6, 2),
            front=Step(50, 0),
            rear=Step(-47, 0),
            club=Club((84, 44), -20),
            near=Arm((38, 32), (0, -1), over=-50),
            mouth="grit",
            rags=(7, 4),
        ),
        # thrown back the furthest, the near arm out behind
        "flung": Pose(
            hip=(-12, -7),
            bow=-29,
            nod=-14,
            front=Step(40, 0, toe=22),
            rear=Step(-32, 0),
            club=Club((74, 60), -32),
            near=Arm((-104, 140), (0, -1)),
            eyes=("tight", "tight"),
            mouth="yell",
            rags=(9, 3),
        ),
        "blink": replace(TROLL_POSES["idle"], eyes=("shut", "shut")),
    },
)


def troll(m: Moment) -> Figure:
    w = Fighter(m, TROLL, TROLL_POSES[m.name], "", neck=30, club=60)
    f = troll_on(w)
    w.mouth(50, 108, 0.85)
    return f


# the guides of second sheets, of the foes whose first is in
MOTIONS: dict[str, Callable[[], np.ndarray]] = {
    "goblin": lambda: motion_guide("goblin", lambda _, m: goblin(m)),
    "cursedGoblin": lambda: motion_guide("cursedGoblin", lambda _, m: goblin(m, True)),
    "orc": lambda: motion_guide("orc", lambda _, m: orc(m)),
    "troll": lambda: motion_guide("troll", lambda _, m: troll(m)),
}
GUIDES: dict[str, Callable[[], np.ndarray]] = {
    "goblin": lambda: battle_guide("goblin", lambda _, m: goblin(m)),
    "cursedGoblin": lambda: battle_guide("cursedGoblin", lambda _, m: goblin(m, True)),
    "orc": lambda: battle_guide("orc", lambda _, m: orc(m)),
    "troll": lambda: battle_guide("troll", lambda _, m: troll(m)),
}
