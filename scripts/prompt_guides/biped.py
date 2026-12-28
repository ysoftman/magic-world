"""The guides of the foes on two legs: goblin, orc, yeti, fireImp, troll,
mossGolem, iceGolem.

One walk for all seven (`Walker`: the legs, the arms that swing, how the body
sinks and leans over the foot it stands on), a body of its own for each: the
first GOBLIN sheet came as slim and long-legged as the one dummy they shared.
A `Build` and the numbers in a foe's function are px of its design at 200 px
tall (its `idle` and `back`, docs/sprite-prompts/refs/foe-<id>.png).

From the side the body is turned half to the viewer, as the designs are
(`Turned`), and the legs are not: a step in profile is the one that tells.

The poses are the lines of docs/sprite-prompts/cards/gaits/biped.js: change
them together.
"""

from __future__ import annotations

from dataclasses import dataclass, replace

import numpy as np

from .base import (
    BODY,
    CLOTH,
    EAR,
    HAIR,
    HEAD,
    HORN,
    LIMB,
    OUTWARD,
    RIM,
    TILT,
    WING,
    WOOD,
    Colour,
    Dummy,
    Figure,
    Joint,
    Moment,
    Point,
    bent,
    dim,
    foe_guide,
    hung,
    leant,
)

# How far a side view turns to the viewer. In profile, 0, these broad bodies
# were two thirds as wide as their designs and hid the far arm.
TURN = np.radians(45)


class Turned(Figure):
    """A figure whose side view is a 3/4 one, turned by `turn`; 0 is a profile
    again."""

    def __init__(self, view: str, turn: float = TURN) -> None:
        super().__init__(view)
        self.turn = float(turn) if view == "side" else 0.0

    def depth(self, p: Joint) -> float:
        if self.view != "side":
            return super().depth(p)
        return float(p[0] * np.sin(self.turn) + p[1] * np.cos(self.turn))

    def flat(self, p: Joint) -> Point:
        if self.view != "side":
            return super().flat(p)
        x = p[1] * np.sin(self.turn) - p[0] * np.cos(self.turn)
        return float(x), TILT * self.depth(p) - p[2]

    def profile(self, p: Joint) -> Joint:
        """The joint of a figure in profile that is where `p` is on this one."""
        return -self.flat(p)[0], self.depth(p), p[2]

    def girth(self, along: float, across: float) -> float:
        """Half the width on the picture of a ball with these radii."""
        if self.view != "side":
            return across
        return float(np.hypot(along * np.cos(self.turn), across * np.sin(self.turn)))

    def ball(
        self,
        p: Joint,
        radii: Joint,
        colour: Colour,
        over: float = 0,
        rim: float = RIM,
        turn: float = 0,
    ) -> None:
        wide = self.girth(radii[0], radii[1])
        super().ball(p, (wide, wide, radii[2]), colour, over, rim, turn)

    def trunk(
        self,
        balls: list[tuple[Joint, Joint]],
        colour: Colour = BODY,
        over: float = 0,
        joined: bool = False,
    ) -> None:
        wide = [(p, self.girth(r[0], r[1]), r[2]) for p, r in balls]
        super().trunk([(p, (w, w, high)) for p, w, high in wide], colour, over, joined)


@dataclass(frozen=True)
class Build:
    """A body's measures. Out is from the middle to either side."""

    hip: float  # up, standing
    hips: float  # out, where the legs come from
    stance: float  # out, a foot standing
    track: float  # out, a foot walking
    leg: tuple[float, float]  # how wide a thigh and an ankle are
    foot: tuple[float, float, float]  # long, wide, high
    toes: int
    reach: float  # how far ahead a step goes, seen from the side
    sink: float  # how far the body comes down in the weight
    lean: float  # degrees over the foot it stands on in the passing
    shoulder: Joint
    arm: tuple[float, float]  # the bones
    wide: tuple[float, float, float]  # the shoulder, the elbow and the wrist
    fist: float
    swing: float  # degrees
    flare: float = 8  # how far out an elbow stands from its shoulder
    crook: float = 14  # how much more an arm bends that comes forward
    rest: float = 10  # how far back it hangs at rest, from the side
    claws: bool = False
    # how far behind the lifted foot of the weight is from the side, in
    # `reach`: more where the big near fist would hide the far one
    trail: float = 0.95
    # how far its body turns to the viewer from the side, where TURN leaves it
    # narrower than its design (the legs keep to TURN: their steps are read)
    turn: float = float(TURN)
    # From the side the near arm of the weight is half way from the step's to
    # the passing's, whatever foot its fist covers, and every toe shows. Five
    # came with neither (ORC, YETI, TROLL KING, the golems): that one arm jumped
    # ahead of both, and a foot stretched back was a thin plate with no toes.
    even: bool = False
    # the far fist from the side, for a design that hangs both alike: how far
    # out and how much lower and larger than the slope and the distance of the
    # picture leave it
    far: tuple[float, float, float] = (0, 0, 1)


# How far down the body is (by `sink`), how far over the leading foot (by
# `lean`), bowed forward (degrees) and the head up and ahead of its place
STANCE: dict[str, tuple[float, float, float, float, float]] = {
    "stand": (0, 0, 0, 0, 0),
    "step": (0.5, 0, 0, 0, 0),
    "weight": (1, 0.5, 0, 0, 0),
    "passing": (-0.1, 1, 0, 0, 0),
    "breath": (0.35, 0, 0, 0, 0),
    "blink": (0, 0, 0, 0, 0),
    "notice": (0, 0, 2, 5, 9),
    "alert": (-0.15, 0, -7, 5, 0),
    "alert2": (1.5, 0, 20, -2, 6),
}


@dataclass(frozen=True)
class Step:
    """A foot: where its ankle is (ahead, out), its lowest point over the
    ground, its toe up by so many degrees, how large it is drawn."""

    ahead: float
    out: float
    sole: float = 0
    toe: float = 0
    size: float = 1

    def ankle(self, long: float, high: float) -> Joint:
        turn = np.radians(self.toe)
        # base.py's foot reaches 0.45 of its length behind the ankle
        low = min(u * np.sin(turn) for u in (-0.45 * long, long)) - high * np.cos(turn)
        return self.ahead, self.out, float(self.sole - self.size * low)


class Walker:
    """A figure on its legs in one moment; its body, its head and what it
    holds are put on it by the foe's own function, through `at` and `head`."""

    def __init__(self, view: str, m: Moment, b: Build) -> None:
        self.f, self.view, self.m, self.b = Turned(view, b.turn), view, m, b
        down, over, self.bow, self.up, self.ahead = STANCE[m.phase]
        self.over = over * OUTWARD.get(m.lead, 0)
        self.hips: Joint = (0.0, 0.03 * b.hip * self.over, b.hip - down * b.sink)
        steps = {own: self._step(own) for own in "LR"}
        # A foot in front is lower on the picture and would, set on the row's
        # line, lift the body off it: the feet come up instead, so that the
        # body is as high as STANCE says.
        up = 0.0
        if view != "side" and m.beat:
            stand = Step(0, 0)
            up = max(map(self._low, steps.values())) - self._low(stand)
        for own, step in steps.items():
            self._leg(own, step, up)

    # -- where the body is

    def at(self, x: float, y: float, z: float) -> Joint:
        """A point of the body by its place in the standing figure."""
        # breathing out, the chest comes down on the hips
        chest = min(max((z - self.b.hip) / 60, 0), 1)
        z -= 0.4 * self.b.sink * chest * (self.m.name == "breath")
        p = x, y + self.hips[1], z + self.hips[2] - self.b.hip
        return leant(p, self.hips, self.bow, self.b.lean * self.over)

    def head(self, x: float, y: float, z: float) -> Joint:
        x, y, z = self.at(x, y, z)
        return x + self.ahead, y, z + self.up

    def order(self, p: Joint, over: float) -> float:
        """The `over` that sets a part at `p` at that depth, however the body
        leans: what is on the head stays on it."""
        return over - self.f.depth(p)

    @property
    def look(self) -> str:
        return {"blink": "shut", "alert": "wide", "notice": "wide"}.get(
            self.m.name, "open"
        )

    # -- the legs

    def _step(self, own: str) -> Step:
        """Where a foot is. What is nearer the viewer is drawn lower and
        larger; `size` helps it where a leg is too short to go far."""
        b, phase = self.b, self.m.phase
        out, leads = OUTWARD[own], own == self.m.lead
        long = b.foot[0]
        side, back = self.view == "side", self.view == "back"
        stance, track = out * b.stance, out * b.track
        # the turned body's feet stand one ahead of the other
        apart = -out * 0.7 * b.stance
        far = b.reach if side else 0.95 * b.reach
        if phase == "step":
            if leads:
                size = 1.0 if side else 0.86 if back else 1.1
                return Step(far, track, toe=17.0 * side, size=size)
            size = 1.0 if side else 1.08 if back else 0.84
            back_by = 0.95 if side or back else 0.72
            return Step(-back_by * far, 1.1 * track, toe=-42, size=size)
        if phase == "weight":
            if leads:
                return Step(0.3 * far, track, size=1.0 if side or back else 1.06)
            # from behind clear of the other ankle, from the front under the hem
            sole = (0.24 if side else 0.4 if back else 0.2) * long
            size = 1.0 if side else 0.96 if back else 0.8
            # the near leg is seen whole, so it is not drawn out as far
            trail = (b.trail if own == "R" else min(b.trail, 1.5)) if side else 0.95
            return Step(-trail * far, 1.25 * track, sole, -58, size)
        if phase == "passing":
            if leads:
                return Step(-0.05 * far, 0.75 * track)
            if back:
                return Step(-0.6 * far, 1.35 * track, 0.75 * long, -62, 0.9)
            if side:
                # a little ahead of its hip, so that the bones reach it with
                # the knee bent and still under the hip
                ahead = self._swung(own) + 0.08 * far
                return Step(ahead, 1.4 * track, 0.42 * long, -16)
            return Step(0.42 * far, 1.4 * track, 0.5 * long, -16)
        if phase == "alert":
            return Step(1.35 * apart, stance)
        if phase == "alert2":
            if own == "L":
                return Step(0.5 * b.reach, stance)
            return Step(-min(1.3 * b.reach, 54), stance, toe=-42)
        return Step(apart * side, stance)

    def _swung(self, own: str) -> float:
        """How far ahead, from the side, the hip of the leg is that goes by the
        other: the near one comes round with it, or its knee would be behind."""
        return float(np.sin(TURN)) * self.b.hips * (1.0 if own == "R" else 0.5)

    def _low(self, step: Step) -> float:
        """How low on the picture a foot comes."""
        probe = Figure(self.view)
        long, _, high = self.b.foot
        ankle, size = step.ankle(long, high), step.size
        probe.foot(ankle, "L", step.toe, size * long, high=size * high)
        return probe.low or 0.0

    def _leg(self, own: str, step: Step, up: float) -> None:
        f, b, phase = self.f, self.b, self.m.phase
        out, leads = OUTWARD[own], own == self.m.lead
        side, back = self.view == "side", self.view == "back"
        x, y, z = step.ankle(b.foot[0], b.foot[2])
        # from the side both feet stand on one line, the far one too
        ankle = (x, y, z + (TILT * y if side else up))
        dark = own == "R"
        if not side:
            # behind the body: the one ahead from behind, the other from the front
            dark = (phase == "step" and leads == back) or (
                not leads and phase == ("passing" if back else "weight")
            )
        # A lifted knee is over the body from the front. From the side it goes
        # up under the belly and the skirt as every thigh there does, and from
        # behind its foot is over the body, the leg under the body's edge.
        passes = phase == "passing" and not leads
        knee_up = passes and self.view == "front"
        over = 40.0 if knee_up else -90.0
        sole = 60.0 if back and not leads and phase in ("weight", "passing") else over

        root = (0.0, self.hips[1] + out * b.hips, self.hips[2])
        if side:
            # in profile from here on, the hips where the turned body has them
            f.turn = float(TURN)
            root = f.profile(root)
            f.turn = 0.0
            if passes:
                root = (self._swung(own), root[1], root[2])
        knee = bent(root, ankle, (b.hip - b.foot[2]) / 2 + 2, 1)
        if not side and phase == "weight" and leads:
            # bent, which from here is outward
            knee = (knee[0], knee[1] + out * 0.2 * b.hip, knee[2])
        if knee_up:
            knee = (b.reach, ankle[1] + self.hips[1], ankle[2] + 0.4 * b.hip)
        thigh, shin = (w * step.size for w in b.leg)
        long, wide, high = (n * step.size for n in b.foot)
        # a leg as thick as its foot is long ends in the foot, not under it
        line = np.subtract(knee, ankle)
        short = max(shin / 2 - 0.55 * high, 0) / max(float(np.linalg.norm(line)), 1)
        end = np.add(ankle, min(short, 0.7) * line)
        end = float(end[0]), float(end[1]), float(end[2])
        widths = [thigh, (thigh + shin) / 2, shin]
        f.member(own, [root, knee, end], widths, over, dark)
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
            fan=b.even,
            over=sole + 25,
        )
        f.turn = b.turn if side else 0.0

    # -- the arms

    def arm(self, own: str) -> tuple[Joint, Joint, bool]:
        """An arm that hangs and swings against the leg of its side; its elbow,
        its wrist and whether it is behind the body."""
        b, m = self.b, self.m
        out, side = OUTWARD[own], self.view == "side"
        by = {"step": 1.0, "weight": 0.5}.get(m.phase, 0.0)
        by *= -1 if own == m.lead else 1
        # from the side the near hand at rest is behind the hips, where it does
        # not hide the knee that goes by
        swing = by * b.swing - (b.rest if side and own == "L" and not by else 0)
        bend, flare = 16.0 + b.crook * max(by, 0), b.flare
        if side and own == "L" and by and b.trail > 1:
            # the big fist off the foot that is behind it: over the far one,
            # and well ahead of its own
            if by > 0:
                bend = 55
            elif m.phase == "weight":
                swing, bend = 0, 55
        if side and own == "L" and b.even and m.phase == "weight":
            swing = (np.sign(by) * b.swing - b.rest) / 2
            bend = (16 + (55 if by > 0 else 16)) / 2
        if m.name == "notice":
            swing, bend, flare = 4, 38, 1.5 * b.flare
        elif m.name == "alert":
            swing, bend, flare = 0, 78, 2 * b.flare
        elif m.name == "alert2":
            # the near one drawn back, the far one up
            swing, bend = (-52, 62) if own == "L" else (38, 70)
        x, y, z = b.shoulder
        shoulder = self.at(x, out * y, z)
        elbow = hung(shoulder, swing, b.arm[0], out * flare)
        # a hand that comes forward comes in before the body
        inward = 0 if side else 1.5 * max(by, 0) * b.fist
        wrist = hung(elbow, swing + bend, b.arm[1], -out * inward)
        dark = own == "R" if side else by < 0 if self.view == "front" else by > 0
        size = 1.0
        if side and own == "R":
            wide, low, size = b.far
            if m.phase.startswith("alert"):
                # raised, and ahead of the body as it is: no farther for its size
                wide, low = -2 * (size - 1) * b.fist, 0
            elbow = (elbow[0], elbow[1] - wide / 2, elbow[2] - low / 2)
            wrist = (wrist[0], wrist[1] - wide, wrist[2] - low)
        self._arm(own, (shoulder, elbow, wrist), dark, size)
        return elbow, wrist, dark

    def _arm(
        self,
        own: str,
        joints: tuple[Joint, Joint, Joint],
        dark: bool,
        size: float = 1,
    ) -> None:
        # over the body, or behind it and its legs
        over = -130.0 if dark else 45.0
        hand = over + 8
        if self.f.turn > TURN:
            # over what hangs from the head too, and the fist over its arm
            # though so far out it is deeper in the picture
            over += 25 * (not dark)
            deep = self.f.depth(joints[1]) - self.f.depth(joints[2])
            hand = over + 8 + max(deep, 0)
        self.f.member(own, [*joints], [size * w for w in self.b.wide], over, dark)
        self._fist(joints[2], own, dark, hand, size)

    def _fist(self, p: Joint, own: str, dark: bool, over: float, size: float) -> None:
        """A fist: the thumb toward the body from the front and forward from the
        side, the knuckles below; its back alone from behind."""
        f = self.f
        ink = LIMB[own][int(dark)]
        (x, y), r = f.flat(p), size * self.b.fist * f.size(p)
        # which way on the picture the thumb is
        way = -OUTWARD[own] if self.view == "front" else -1

        def draw(d: Dummy) -> None:
            d.oval((x, y), r, r, ink)
            if self.view == "back":
                return
            for n in (-0.3, 0.1, 0.5):
                at = x - way * n * r
                d.stroke([(at, y + 0.45 * r), (at, y + 0.82 * r)], 1.6)
            d.oval((x + 0.62 * way * r, y - 0.05 * r), 0.36 * r, 0.42 * r, ink, 1.8)

        f.paint(f.depth(p) + over, draw)

    def club(self, hand: Joint, tip: Joint, thin: float, thick: float) -> None:
        """The right arm with a club in its hand, both by their places on the
        standing body, which they keep in every column."""
        x, y, z = self.b.shoulder
        shoulder, wrist = self.at(x, -y, z), self.at(*hand)
        half = float(np.linalg.norm(np.subtract(shoulder, wrist))) / 2
        elbow = bent(shoulder, wrist, max(self.b.arm[0], half + 1), -1)
        elbow = (elbow[0], elbow[1] - self.b.flare, elbow[2])
        end = self.at(*tip)

        def along(k: float) -> Joint:
            x, y, z = (w + k * (e - w) for w, e in zip(wrist, end, strict=True))
            return x, y, z

        # behind the body from the side and from behind, else under the fist
        dark = self.view == "side"
        over = {"back": -150.0, "side": -128.0, "front": 40.0}[self.view]
        self.f.taper(
            # its butt shows on the other side of the fist
            [along(-0.3), along(0.5), end],
            [thin, 0.62 * thick, thick],
            dim(WOOD) if dark else WOOD,
            over,
        )
        self._arm("R", (shoulder, elbow, wrist), dark)

    # -- pieces of a body

    def trunk(self, balls: list[tuple[Joint, Joint]]) -> None:
        self.f.trunk(balls, joined=True)

    def plate(
        self,
        p: Joint,
        points: list[Point],
        colour: Colour,
        over: float,
        rim: float = RIM,
    ) -> None:
        """A flat piece on the head: hair, a crown, a tusk."""
        self.f.plate(p, points, colour, over, rim)

    def cloth(self, z: float, wide: float, deep: float, low: float) -> None:
        """A ragged skirt that hangs from the waist at `z` to `low`."""
        half = self.f.girth(deep, wide)
        top, drop = self.at(0, 0, z), z - low
        rags: list[Point] = [(-0.86 * half, 0), (0.86 * half, 0)]
        for n in range(7):
            x = half * (1 - n / 3)
            rags.append((x, drop * (0.72 if n % 2 else 1)))
        # over the belly, which leans away from the viewer on the far foot
        self.f.plate(top, rags, CLOTH, 3)

    def knot(self, hair: list[Point]) -> list[Point]:
        """The topknot, as it stands."""
        return hair

    def ear(self, own: str, corners: list[Joint]) -> list[Joint]:
        """One ear, its tip between the ends of its root: as it is here."""
        return corners

    def ears(
        self,
        root: Joint,
        tall: float,
        tip: Joint,
        ahead: float,
        over: float,
        hidden: bool = False,
    ) -> None:
        """Two pointed ears, `root` and `tip` the left one's by their places
        on the standing head, `ahead` how far the shell is open; `hidden`: from
        the side the far one is behind the head."""
        for own in "LR":
            if hidden and self.view == "side" and own == "R":
                continue
            out = OUTWARD[own]
            x, y, z = root
            corners = self.ear(
                own,
                [
                    self.head(x + ahead, out * y, z + tall / 2),
                    self.head(tip[0], out * tip[1], tip[2]),
                    self.head(x - ahead, out * y, z - tall / 2),
                ],
            )
            far = self.view == "side" and own == "R"
            ink = dim(EAR) if far else EAR
            self.f.shape(corners, ink, -160 if far else over)
            if self.view == "back" or far:
                continue
            mid = np.mean(corners, axis=0)
            inner = [tuple(mid + 0.52 * (np.array(c) - mid)) for c in corners]
            self.f.shape([(c[0], c[1], c[2]) for c in inner], dim(EAR), over + 1, rim=0)

    def far_ear(self, corners: list[Joint]) -> None:
        """From the side the far ear by corners of its own (`placed`), for one
        that stands out past the face (`ears`, `hidden`)."""
        if self.view == "side":
            far = self.ear("R", [self.head(*p) for p in corners])
            self.f.shape(far, dim(EAR), -160)

    def eyes(
        self, x: float, z: float, r: float, apart: float, ahead: float, size: float
    ) -> None:
        """`apart` from the middle of the face, which from the side is `ahead`
        of the head's, all in `r`."""
        at = self.head(x, 0, z)
        over = self.order(at, 96)
        if self.view != "side":
            self.f.face(at, r, self.look, apart, 0, 0, size, over)
            return
        # the far one at the edge of the face
        for by, small in ((-0.6 * apart, 1.0), (0.7 * apart, 0.8)):
            self.f.face(at, r, self.look, 0, ahead + by, 0, small * size, over)

    def nose(self, x: float, z: float, long: float, high: float) -> None:
        """What tells from the side which way it faces."""
        if self.view == "side":
            at = self.head(x, 0, z)
            self.f.ball(at, (long, long, high), HEAD, self.order(at, 84))

    def tusks(self, x: float, y: float, z: float, size: float, over: float) -> None:
        if self.view == "back":
            return
        x *= 0.75 if self.view == "side" else 1
        for own in "LR":
            at = self.head(x, OUTWARD[own] * y, z)
            horn: list[Point] = [
                (-0.45 * size, 0.0),
                (0.45 * size, 0.0),
                (0.0, -1.3 * size),
            ]
            self.plate(at, horn, HORN, self.order(at, over), 1.8)


def placed(right: float, up: float, ahead: float = 0) -> Joint:
    """A place on the standing figure by where the side view, turned by TURN,
    has it: to the right of the body's middle, and up."""
    sin, cos = float(np.sin(TURN)), float(np.cos(TURN))
    out = (right + ahead * cos) / sin
    return ahead, out, up + TILT * (ahead * sin + out * cos)


# ---- the seven


def goblin(view: str, m: Moment, cursed: bool = False) -> Figure:
    return goblin_on(Walker(view, m, CURSED if cursed else GOBLIN), cursed)


def goblin_on(w: Walker, cursed: bool = False) -> Figure:
    """A head half of its height between ears wider than its shoulders, a
    small body, short legs; the club up beside the head. `cursed`: the rare
    one, thinner in the limbs and the club, a folded hood round its neck, its
    hair one tuft swept back. Its first side sheet had the dummy's head: the
    far ear a thin horn on the crown, the tuft a crown of three points."""
    f = w.f
    w.trunk([(w.at(-2, 0, 72), (26, 36, 22)), (w.at(-2, 0, 100), (28, 43, 22))])
    w.cloth(72, 40, 31, 43)
    w.club((38, -62, 66), (58, -96, 126), 12 if cursed else 13, 34 if cursed else 44)
    if cursed:
        # behind the neck from the side, between the shoulders from behind
        hood = w.at(-16, 0, 112), (22, 37, 15)
        f.trunk([hood], CLOTH, 40 if w.view == "back" else 6, False)
    w.arm("L")
    w.ears((-6, 34, 154), 46, (-20, 80, 188), 9, 62, cursed)
    skull, jaw = w.head(4, 0, 150), w.head(16, 0, 130)
    tuft: list[Point] = [(-9, -34), (-12, -50), (-1, -44), (6, -53), (10, -34)]
    face = [(skull, (43.0, 43.0, 39.0)), (jaw, (36.0, 38.0, 26.0))]
    if cursed:
        w.far_ear([placed(-28, 180), placed(-74, 186), placed(-44, 156)])
        tuft = CURSED_TUFT[w.view]
        if w.view == "side":
            face.append((w.head(*placed(-43, 131, 30)), (7, 7, 6)))
    else:
        w.nose(54, 131, 9, 7)
    w.plate(skull, tuft, HAIR, 60)
    f.trunk(face, HEAD, 80, True)
    w.eyes(8, 143, 42, 0.42, 0.42, 0.95)
    return f


GOBLIN = Build(
    hip=58,
    hips=17,
    stance=25,
    track=16,
    leg=(28, 22),
    foot=(32, 36, 13),
    toes=3,
    reach=42,
    sink=9,
    lean=4,
    shoulder=(-2, 40, 104),
    arm=(22, 22),
    wide=(26, 24, 22),
    fist=16,
    swing=44,
)


CURSED = replace(
    GOBLIN, leg=(24, 19), arm=(18, 18), wide=(21, 19, 18), fist=14, even=True
)
# swept to the back of the head, a stray lock before it
CURSED_TUFT: dict[str, list[Point]] = {
    "front": [(-16, -30), (-8, -45), (9, -54), (12, -43), (27, -43), (20, -28)],
    "back": [(16, -30), (8, -45), (-9, -54), (-12, -43), (-27, -43), (-20, -28)],
    "side": [
        *[(-26, -24), (-17, -36), (-12, -46), (-7, -41), (20, -54), (46, -49)],
        *[(37, -40), (49, -31), (38, -26), (30, -10)],
    ],
}


def orc(view: str, m: Moment) -> Figure:
    return orc_on(Walker(view, m, ORC))


def orc_on(w: Walker) -> Figure:
    """Broad: thick arms and shoulders twice as wide as the head, which sits
    low between them; a topknot, tusks, the strap from its left shoulder."""
    f = w.f
    w.trunk([(w.at(-2, 0, 70), (29, 38, 24)), (w.at(-4, 0, 106), (34, 52, 28))])
    w.cloth(70, 44, 33, 40)
    # the strap, on the breast or on the back
    face = {"front": 26, "back": -30, "side": 26}[w.view]
    strap = [w.at(face, 40, 126), w.at(face, 4, 92), w.at(face, -34, 72)]
    f.taper(strap, [10, 10, 10], CLOTH, 6 - f.depth(strap[1]))
    w.club((36, -66, 58), (50, -94, 112), 13, 42)
    w.arm("L")
    w.ears((-6, 33, 138), 28, (-16, 62, 156), 7, 62, True)
    skull, jaw = w.head(10, 0, 140), w.head(20, 0, 118)
    knot = [(-9, -30), (-20, -52), (-6, -48), (-2, -66), (7, -50), (22, -56)]
    knot += [(13, -42), (10, -30)]
    w.plate(w.head(0, 0, 136), w.knot([*knot]), HAIR, 60)
    f.trunk([(skull, (36, 35, 34)), (jaw, (33, 35, 25))], HEAD, 80, True)
    w.tusks(44, 18, 104, 11, 88)
    w.eyes(10, 141, 36, 0.42, 0.36, 0.85)
    return f


ORC = Build(
    hip=58,
    hips=20,
    stance=31,
    track=19,
    leg=(37, 29),
    foot=(34, 44, 14),
    toes=3,
    reach=42,
    sink=8,
    lean=5,
    shoulder=(-4, 57, 112),
    arm=(28, 26),
    wide=(40, 36, 29),
    fist=19,
    swing=33,
    crook=6,
    rest=16,
    trail=1.4,
)


# half of the YETI's mane from the front, from the crown down
MANE: list[Point] = [
    (8, -54),
    (13, -44),
    (28, -49),
    (29, -38),
    (46, -37),
    (42, -26),
    (58, -19),
    (50, -9),
    (65, 3),
    (55, 11),
    (66, 26),
    (51, 27),
    (49, 41),
    (36, 32),
    (30, 47),
    (19, 36),
    (10, 50),
]


def yeti(view: str, m: Moment) -> Figure:
    return yeti_on(Walker(view, m, YETI))


def yeti_on(w: Walker) -> Figure:
    """A ball of fur, head and body in one, on stubs of legs."""
    f, view = w.f, w.view
    f.trunk(
        [(w.at(-2, 0, 68), (44, 48, 31)), (w.at(-2, 0, 108), (48, 54, 38))],
        joined=True,
    )
    for own in "LR":
        w.arm(own)
    mane = w.head(0, 0, 140)
    fur = [*MANE]
    fur += [(-x, y) for x, y in reversed(fur)]
    w.plate(mane, fur, HEAD, 80 - f.depth(mane))
    if view != "back":
        face = w.head(46 if view == "side" else 30, 0, 124)
        f.ball(face, (14, 34, 24), EAR, 88 - f.depth(face))
        w.eyes(46 if view == "side" else 30, 130, 38, 0.38, 0.1, 0.85)
    return f


YETI = Build(
    hip=52,
    hips=25,
    stance=28,
    track=21,
    leg=(44, 38),
    foot=(32, 44, 14),
    toes=3,
    reach=40,
    sink=8,
    lean=6,
    shoulder=(-2, 56, 112),
    arm=(28, 26),
    wide=(41, 40, 34),
    fist=19,
    swing=26,
    flare=13,
    crook=6,
    rest=30,
    trail=1.7,
    turn=float(np.radians(55)),
    far=(16, 12, 1.12),
)


def fire_imp(view: str, m: Moment, gilded: bool = False) -> Figure:
    w = Walker(view, m, FIRE_IMP)
    imp_wings(w)
    imp_tail(w)
    return fire_imp_on(w, gilded)


def imp_wings(w: Walker) -> None:
    """Half open and held."""
    f, view = w.f, w.view
    for own in "LR":
        out = OUTWARD[own]
        far = view == "side" and own == "R"
        # the far one's edge shows beyond the head
        back = 0.0 if far else 1.0
        f.wing(
            w.at(-20 * back, out * 12, 90),
            w.at(-40 * back, out * 68, 152),
            [
                w.at(-52 * back, out * 104, 72),
                w.at(-46 * back, out * 76, 64),
                w.at(-36 * back, out * 46, 64),
            ],
            w.at(-20 * back, out * 12, 70),
            dim(WING) if far else WING,
            30 if view == "back" else -150,
            7,
        )


def imp_tail(w: Walker) -> None:
    """To the RIGHT of the picture from every side: its own left from the front
    and from the side, its right from behind; over the feet."""
    f, view = w.f, w.view
    out, deep = (-1 if view == "back" else 1), -24
    tail = [
        w.at(-18, 0, 52),
        w.at(deep, out * 28, 38),
        w.at(1.5 * deep, out * 62, 36),
        w.at(1.9 * deep, out * 90, 56),
    ]
    over = -4 if view == "back" else -140
    f.taper(tail, [13, 11, 9, 7], BODY, over, True)
    barb: list[Point] = [(-10, 4), (8, -22), (16, 9), (3, 3)]
    f.plate(tail[-1], barb, BODY, over + 4)


def fire_imp_on(w: Walker, gilded: bool = False) -> Figure:
    """Chubby, the head half of its height, horned; without its wings and tail.
    `gilded`: the rare one, its horns stouter, a small spike between them."""
    f, view = w.f, w.view
    f.trunk(
        [(w.at(0, 0, 60), (29, 32, 22)), (w.at(-2, 0, 80), (22, 27, 18))],
        joined=True,
    )
    for own in "LR":
        w.arm(own)
    w.ears((-8, 35, 112), 24, (-20, 60, 122), 7, 62)
    skull, jaw = w.head(6, 0, 118), w.head(16, 0, 98)
    face = [(skull, (40.0, 40.0, 36.0)), (jaw, (32.0, 34.0, 22.0))]
    if view == "side":
        # the nose a low point of the face's outline, no ball
        face.append((w.head(*placed(-40, 104, 28)), (6, 6, 5)))
    for own in "LR":
        out = OUTWARD[own]
        far = view == "side" and own == "R"
        horn = [(-2, out * 25, 138), (-6, out * 42, 156), (0, out * 34, 178)]
        if view == "side":
            # each from its own side of the crown, out and in again
            horn = [placed(*p) for p in IMP_HORNS[own]]
        horn = [w.head(*p) for p in horn]
        ink = dim(HORN) if far else HORN
        f.taper(horn, [30, 23, 4] if gilded else [25, 18, 3], ink, 86, True)
    if gilded:
        spike: list[Point] = [(-9, -34), (-3, -53), (9, -34)]
        f.plate(skull, spike, HEAD, 78)
    f.trunk(face, HEAD, 80, True)
    w.eyes(8, 113, 40, 0.42, 0.42, 0.9)
    return f


IMP_HORNS: dict[str, list[Point]] = {
    "L": [(26, 138), (40, 156), (32, 180)],
    "R": [(-25, 138), (-38, 156), (-21, 180)],
}
FIRE_IMP = Build(
    hip=52,
    hips=18,
    stance=25,
    track=16,
    leg=(29, 20),
    foot=(29, 34, 12),
    toes=3,
    reach=36,
    sink=8,
    lean=4,
    shoulder=(-2, 26, 84),
    arm=(20, 20),
    wide=(19, 17, 15),
    fist=13,
    swing=44,
    flare=11,
    claws=True,
    trail=1.7,
    even=True,
)


def troll(view: str, m: Moment) -> Figure:
    return troll_on(Walker(view, m, TROLL))


def troll_on(w: Walker) -> Figure:
    """Hunched: the back higher than the head, which hangs before the chest,
    the arms down to the knees, the club low and pointing ahead."""
    f, view = w.f, w.view
    w.trunk(
        [
            (w.at(-4, 0, 84), (28, 36, 22)),
            (w.at(-8, 0, 112), (34, 44, 30)),
            (w.at(-8, 0, 138), (38, 54, 31)),
        ]
    )
    w.cloth(86, 39, 30, 50)
    w.club((16, -64, 46), (58, -84, 76), 15, 46)
    w.arm("L")
    # from behind the back hides the head and leaves the crown
    over = -150 if view == "back" else 80
    if view != "back":
        w.ears((20, 32, 142), 24, (12, 58, 156), 7, over - 14, True)
    skull, jaw = w.head(36, 0, 144), w.head(44, 0, 120)
    f.trunk([(skull, (32, 33, 26)), (jaw, (31, 34, 18))], HEAD, over, True)
    crown: list[Point] = [
        (-23, 0),
        (-27, -26),
        (-13, -14),
        (0, -32),
        (13, -14),
        (27, -26),
        (23, 0),
    ]
    w.plate(w.head(34, 0, 164), crown, HORN, over + 6 - (0 if view != "back" else 20))
    w.tusks(68, 19, 107, 12, 88)
    w.eyes(34, 146, 33, 0.42, 0.38, 0.75)
    return f


TROLL = Build(
    hip=78,
    hips=20,
    stance=30,
    track=18,
    leg=(37, 30),
    foot=(36, 42, 15),
    toes=3,
    reach=48,
    sink=9,
    lean=5,
    shoulder=(-6, 56, 136),
    arm=(42, 38),
    wide=(38, 34, 28),
    fist=19,
    swing=24,
    crook=2,
    rest=12,
    trail=1.3,
)


def seams(f: Figure, lines: list[list[Joint]]) -> None:
    """Where two boulders meet."""
    for line in lines:
        points = [f.flat(p) for p in line]
        f.paint(8, lambda d, points=points: d.stroke(points, 2, dim(BODY, 0.6)))


def moss_golem(view: str, m: Moment) -> Figure:
    return moss_golem_on(Walker(view, m, MOSS_GOLEM))


def moss_golem_on(w: Walker) -> Figure:
    """Boulders: shoulders and fists wider than all else, the head sunk before
    them, short thick legs."""
    f, view = w.f, w.view
    f.trunk(
        [
            (w.at(0, 0, 66), (38, 44, 25)),
            (w.at(-4, 0, 98), (46, 56, 33)),
            (w.at(-8, 0, 138), (50, 66, 38)),
        ],
        joined=True,
    )
    f.trunk([(w.at(-14, 0, 168), (36, 38, 28))], over=-2)
    x = -40 if view == "back" else 40
    if view != "side":
        seams(
            f,
            [
                [w.at(x, -48, 78), w.at(x, 0, 70), w.at(x, 48, 78)],
                [w.at(x, -8, 70), w.at(x, 0, 104), w.at(x, -10, 130)],
            ],
        )
    for own in "LR":
        w.arm(own)
    over = -150 if view == "back" else 80
    skull, jaw = w.head(30, 0, 142), w.head(36, 0, 118)
    f.trunk([(skull, (38, 40, 34)), (jaw, (34, 36, 22))], HEAD, over, True)
    w.eyes(34, 136, 38, 0.42, 0.42, 0.9)
    return f


MOSS_GOLEM = Build(
    hip=60,
    hips=27,
    stance=32,
    track=24,
    leg=(48, 42),
    foot=(37, 50, 15),
    toes=0,
    reach=42,
    sink=8,
    lean=5,
    shoulder=(-6, 70, 130),
    arm=(34, 30),
    wide=(48, 43, 38),
    fist=26,
    swing=30,
    flare=9,
    crook=-4,
    rest=24,
    trail=2.0,
    turn=float(np.radians(54)),
    far=(10, 16, 1.2),
)


def crystal(
    w: Walker, foot: Joint, tip: Joint, wide: float, over: float, colour: Colour = HORN
) -> None:
    """A rigid spike from `foot` to `tip`, with the edge down its middle."""
    f = w.f
    a, b = np.array(f.flat(foot)), np.array(f.flat(tip))
    along = b - a
    across = np.array([-along[1], along[0]]) / max(float(np.hypot(*along)), 1e-6)
    waist = a + 0.45 * along
    corners = [a - across * wide * 0.3, waist - across * wide / 2, b]
    corners += [waist + across * wide / 2, a + across * wide * 0.3]
    points: list[Point] = [(float(p[0]), float(p[1])) for p in corners]
    ridge: list[Point] = [(float(p[0]), float(p[1])) for p in (a, waist, b)]

    def draw(d: Dummy) -> None:
        d.shape(points, colour)
        d.stroke(ridge, 1.5, dim(colour, 0.7))

    f.paint(over, draw)


def ice_golem(view: str, m: Moment) -> Figure:
    w = Walker(view, m, ICE_GOLEM)
    ice_arms(w)
    return ice_golem_on(w)


def ice_arms(w: Walker) -> None:
    """Both arms and the spikes on the forearms."""
    view = w.view
    for own in "LR":
        out = OUTWARD[own]
        far = view == "side" and own == "R"
        elbow, wrist, dark = w.arm(own)
        ink = dim(HORN) if dark else HORN
        # On the outside of the forearm, up from the wrist: the back shows one
        # long one, the other sides a second below it. From the side the near
        # two are on the arm's rear edge, and the far arm hides its own but for
        # the tips.
        x, y, z = wrist
        tip = (elbow[0] - 8, elbow[1] + out * 23, elbow[2] + 16)
        edge = -190 if far else -125 if dark else 60
        if view == "back":
            crystal(w, (x - 4, y + out * 18, z + 10), tip, 17, edge, ink)
        elif view == "side" and not far:
            # rigid on the arm, however it bends
            up = np.subtract(elbow, wrist) / ICE_GOLEM.arm[1]
            for ahead, high, long, lie, wide in (
                (-11, 9, 32, (-0.35, 0, 0.25), 18),
                (-13, -7, 27, (-0.6, 0, 0.1), 16),
            ):
                foot = (x + ahead, y + 12, z + high)
                end = np.add(foot, long * (up + lie))
                crystal(w, foot, (end[0], end[1], end[2]), wide, 130 - high / 9, ink)
        else:
            y_far = 9 * far
            tip = (tip[0], tip[1] + out * y_far, tip[2])
            crystal(w, (x - 6, y + out * 14, z + 18), tip, 18, edge, ink)
            low = (x - 8, y + out * (25 + y_far), z + 20 + y_far)
            crystal(w, (x - 8, y + out * 15, z - 8), low, 15, edge + 1, ink)


def ice_golem_on(w: Walker) -> Figure:
    """Ice boulders, slimmer in the waist and wider in the stride than the
    other golem; spikes on the head, the shoulders and the back; without its
    arms."""
    f, view = w.f, w.view
    f.trunk(
        [
            (w.at(0, 0, 68), (28, 32, 20)),
            (w.at(-4, 0, 104), (40, 46, 34)),
            (w.at(-6, 0, 126), (42, 56, 28)),
        ],
        joined=True,
    )
    for own in "LR":
        out = OUTWARD[own]
        far = view == "side" and own == "R"
        for x, y, z, wide in ((-10, 76, 172, 22), (-10, 54, 184, 22)):
            crystal(
                w,
                w.at(x, out * (y - 14), 136),
                w.at(x, out * y, z),
                wide,
                -60 if far else 58,
                dim(HORN) if far else HORN,
            )
    over = -150 if view == "back" else 80
    skull, jaw = w.head(28, 0, 112), w.head(34, 0, 94)
    f.trunk([(skull, (36, 37, 30)), (jaw, (32, 35, 20))], HEAD, over, True)
    crest = ((22, 0, 198, 30), (20, 26, 178, 20), (20, -26, 178, 20))
    for x, y, z, wide in crest:
        crystal(w, w.head(x, 0.7 * y, 132), w.head(x - 4, y, z), wide, over + 4)
    if view == "back":
        for y, low, high, wide in (
            (22, 96, 168, 34),
            (-22, 96, 166, 34),
            (0, 66, 126, 38),
        ):
            crystal(w, w.at(-40, y, low), w.at(-44, 1.1 * y, high), wide, 30 - low / 10)
    elif view == "side":
        for z, up in ((116, 166), (92, 132)):
            crystal(w, w.at(-40, 0, z), w.at(-66, 0, up), 24, -30)
    w.eyes(30, 112, 36, 0.42, 0.42, 0.85)
    return f


ICE_GOLEM = Build(
    hip=62,
    hips=24,
    stance=37,
    track=22,
    leg=(43, 38),
    foot=(36, 48, 15),
    toes=0,
    reach=46,
    sink=8,
    lean=5,
    shoulder=(-4, 60, 124),
    arm=(32, 31),
    wide=(37, 35, 33),
    fist=22,
    swing=30,
    flare=14,
    crook=-4,
    rest=22,
    trail=1.6,
    turn=float(np.radians(49)),
    far=(8, 14, 1.2),
)


GUIDES = {
    "goblin": lambda: foe_guide("goblin", goblin),
    "cursedGoblin": lambda: foe_guide("cursedGoblin", lambda v, m: goblin(v, m, True)),
    "gildedImp": lambda: foe_guide("gildedImp", lambda v, m: fire_imp(v, m, True)),
    "orc": lambda: foe_guide("orc", orc),
    "yeti": lambda: foe_guide("yeti", yeti),
    "fireImp": lambda: foe_guide("fireImp", fire_imp),
    "troll": lambda: foe_guide("troll", troll),
    "mossGolem": lambda: foe_guide("mossGolem", moss_golem),
    "iceGolem": lambda: foe_guide("iceGolem", ice_golem),
}
