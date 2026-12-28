"""An imp taken apart and put together again: what fireImp.py and gildedImp.py share."""

from __future__ import annotations

from collections.abc import Mapping, Sequence
from dataclasses import dataclass

import cv2
import numpy as np

from battle_cuts.rig import (
    FEET,
    Pic,
    Point,
    area,
    curled,
    cut,
    leant,
    moved,
    outlined,
    over,
    painted,
    without,
)

# a px darker than this is of the outline
INK = 0.3


def xy(text: str) -> list[float]:
    """A polygon out of "x,y x,y ...", the way it is read off the grid."""
    return [float(n) for pair in text.split() for n in pair.split(",")]


def healed(
    pic: Pic, poly: Sequence[float], tone: Sequence[float] | None = None, width: int = 6
) -> Pic:
    """`pic` made whole within `poly`, where another part lay on it: each px
    that is bare, or a leftover of the outline, takes `tone` (0..255 RGB), or
    the colour of the nearest lit one, and what is open is outlined."""
    lit = (pic[..., 3] > 0.9) & (pic[..., :3].max(axis=-1) > INK)
    _, near = cv2.distanceTransformWithLabels(
        (~lit).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL
    )
    where = np.zeros((near.max() + 1, 2), int)
    ys, xs = np.where(lit)
    where[near[ys, xs]] = np.c_[ys, xs]
    hole = area(poly) & ~lit
    out = pic.copy()
    at = where[near[hole]]
    out[hole, :3] = (
        pic[at[:, 0], at[:, 1], :3] if tone is None else np.array(tone) / 255
    )
    out[hole, 3] = 1
    return outlined(out, poly, width=width)


def lidded(
    pic: Pic, lids: Sequence[str], lashes: Sequence[str], skin: Sequence[float]
) -> Pic:
    """`pic` with its eyes shut: each of `lids` in the skin's colour, and a dark line along each of `lashes`."""
    for lid in lids:
        pic = painted(pic, xy(lid), skin)
    line = np.zeros(pic.shape[:2], np.uint8)
    for lash in lashes:
        cv2.polylines(line, [np.array(xy(lash), np.int32).reshape(-1, 2)], False, 1, 6)
    pic[line > 0] = [0.03, 0.02, 0.05, 1]
    return pic


def inked(pic: Pic, share: float) -> Pic:
    """`pic` with its dark lines a px wider at `share` of their strength:
    what a bent and turned part's outline has lost to being resampled, so a
    breath's lines keep the weight the sheet's own drawings have."""
    ink = (pic[..., 3] > 0.5) & (pic[..., :3].max(axis=-1) < INK)
    near = cv2.dilate(ink.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0
    out = pic.copy()
    rim = near & ~ink & (pic[..., 3] > 0.5)
    out[rim, :3] = out[rim, :3] * (1 - share) + np.array((3, 3, 8)) / 255 * share
    return out


@dataclass(frozen=True)
class Lean:
    """A body bent from its feet up: `top` px to the right at its shoulders, `tall` times as high."""

    top: float = 0
    tall: float = 1
    by: Point = (0, 0)
    height: float = 130
    curve: float = 1.2

    def __call__(self, pic: Pic) -> Pic:
        if self.top or self.tall != 1:
            pic = leant(pic, self.top, self.tall, 1, self.height, self.curve)
        return moved(pic, by=self.by) if any(self.by) else pic

    def at(self, p: Point) -> Point:
        """Where it takes `p`."""
        up = FEET[1] - p[1]
        dx = self.top * float(np.clip(up / self.height, 0, 1.6)) ** self.curve
        return p[0] + dx + self.by[0], FEET[1] - up * self.tall + self.by[1]


@dataclass(frozen=True)
class Turn:
    """A body turned as one about `about`: a leap."""

    deg: float = 0
    about: Point = FEET
    by: Point = (0, 0)

    def __call__(self, pic: Pic) -> Pic:
        return moved(pic, self.deg, self.about, self.by)

    def at(self, p: Point) -> Point:
        c, s = np.cos(np.radians(self.deg)), np.sin(np.radians(self.deg))
        dx, dy = p[0] - self.about[0], p[1] - self.about[1]
        return (
            float(self.about[0] + dx * c - dy * s + self.by[0]),
            float(self.about[1] + dx * s + dy * c + self.by[1]),
        )


@dataclass(frozen=True)
class Part:
    """How a part hangs in a cut: out of which doll, turned `deg` (as the
    screen has it, however the body stands), its joint `by` from the body's
    (or on `at`), `size` as `moved`, and bent `curl` degrees more at `reach` px."""

    of: Doll
    deg: float = 0
    by: Point = (0, 0)
    size: Point = (1, 1)
    curl: float = 0
    reach: float = 110
    at: Point | None = None


@dataclass
class Doll:
    """A pose in parts. `joints` is where each hangs on the body, and what it turns about."""

    parts: dict[str, Pic]
    joints: dict[str, Point]

    def but(self, **parts: Pic) -> Doll:
        """This doll with other pictures for some of its parts."""
        return Doll({**self.parts, **parts}, self.joints)

    def cut(self, stance: Lean | Turn, order: str, **hung: Part) -> Pic:
        """This doll's body in `stance` with `hung` on it, laid from the back in `order`."""
        layers = []
        for name in order.split():
            if name in hung:
                layers.append(self._hang(name, stance, hung[name]))
            elif name in self.parts and (name == "body" or name.endswith("leg")):
                layers.append(stance(self.parts[name]))
        return over(*layers)

    def _hang(self, name: str, stance: Lean | Turn, p: Part) -> Pic:
        at = p.at or stance.at(self.joints[name])
        its = p.of.joints[name]
        pic = p.of.parts[name]
        if p.curl:
            pic = curled(pic, p.curl, its, p.reach)
        go = (at[0] - its[0] + p.by[0], at[1] - its[1] + p.by[1])
        return moved(pic, p.deg, its, go, p.size)


def _pieces(pic: Pic) -> list[np.ndarray]:
    """The loose pieces of `pic`, the biggest first."""
    solid = (pic[..., 3] > 0.02).astype(np.uint8)
    n, labels, stats, _ = cv2.connectedComponentsWithStats(solid, connectivity=4)
    sizes = stats[:, cv2.CC_STAT_AREA]
    return [labels == i for i in sorted(range(1, n), key=lambda i: -sizes[i])]


def taken_apart(
    pic: Pic,
    polys: Mapping[str, str],
    joints: Mapping[str, Point],
    heal: Mapping[str, str | tuple[str, Sequence[float]]] | None = None,
    drop: Sequence[str] = (),
) -> Doll:
    """`pic` as a doll. A part takes what is in its polygon and in none before
    it, "body" the rest, and slivers of outline a polygon's edge left go to the
    part they touch the most. `heal` is where a part is made whole (healed),
    with what colour if it is said ("|" between polygons), `drop` what is thrown away."""
    rest = without(pic, *(xy(d) for d in drop)) if drop else pic
    parts = {}
    for name, text in polys.items():
        parts[name] = cut(rest, xy(text))
        rest = without(rest, xy(text))
    whole = {}
    crumbs = []
    for name, part in {**parts, "body": rest}.items():
        first, *others = _pieces(part)
        whole[name] = first
        crumbs += others
    for crumb in crumbs:
        round_it = cv2.dilate(crumb.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0
        touch = {n: int((round_it & mask).sum()) for n, mask in whole.items()}
        name = max(touch, key=lambda n: touch[n])
        if touch[name]:
            whole[name] = whole[name] | crumb
    source = without(pic, *(xy(d) for d in drop)) if drop else pic
    parts = {}
    for name, mask in whole.items():
        parts[name] = source.copy()
        parts[name][..., 3] *= mask
    for name, how in (heal or {}).items():
        text, tone = (how, None) if isinstance(how, str) else how
        for poly in text.split("|"):
            parts[name] = healed(parts[name], xy(poly), tone)
    return Doll(parts, dict(joints))
