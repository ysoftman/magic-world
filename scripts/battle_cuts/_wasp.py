"""What the WASP and the SILVER WASP share: a wasp in its parts (`Shape`, one a
pose), and `held`, which puts them together again at other angles.

A wasp hangs in the air, so nothing is pinned: its wings beat about their
roots, its tail bends along its length, its feelers and legs trail a beat
behind. Angles are on top of the pose's own, clockwise: a tail turned over 0
swings its sting forward under the body, a leg under 0 trails behind it.
"""

from __future__ import annotations

from collections.abc import Sequence
from dataclasses import dataclass, field

import numpy as np

from ._limbs import limb, sealed
from .rig import (
    Pic,
    Point,
    Poly,
    cut,
    empty,
    moved,
    outlined,
    over,
    painted,
    tidied,
    without,
)


@dataclass
class Part:
    """A polygon of a pose, and its joints from the root out."""

    poly: Poly
    joints: Sequence[Point]
    # its edges that lie on another part in the sheet, and have no outline of their own
    bare: Sequence[Poly] = ()


@dataclass
class Shape:
    head: Part
    far: Part | None
    big: Part
    hind: Part
    tail: Part
    feelers: Sequence[Part]
    legs: Sequence[Part]
    # the shade that fills what the head, the tail and the wings bare of the chest
    under: Sequence[Poly]
    # what is dropped: marks of a hit, slivers
    gone: Sequence[Poly] = ()
    # the far wing of another pose and where its joints are at rest in this
    # one, whose own is all but hidden by the near one (`far` is then what
    # shows of it, dropped)
    far_from: tuple[str, Sequence[Point]] | None = None
    # the colour of `under`
    shade: tuple[int, int, int] = (17, 12, 20)


@dataclass
class Move:
    """How a cut holds the parts of the pose `of`."""

    of: str
    by: Point = (0, 0)
    turn: float = 0
    head: tuple[float, float, float] = (0, 0, 0)
    far: float = 0
    big: float = 0
    hind: float = 0
    tail: Sequence[float] = (0, 0, 0, 0)
    feelers: Sequence[float] = (0, 0)
    legs: Sequence[float] = field(default_factory=tuple)
    # how much more a wing's tip turns than its root, a feeler's than its
    flex: float = 0.25
    # another pose's head, put where this one's is
    face: str | None = None
    # another pose's tail and where its root goes, for a turn that would bare
    # what this pose's legs hide of its own
    rear: tuple[str, Point] | None = None
    # the far wing is hidden as it is in the drawing: only what shows of it
    # there is drawn, not the borrowed one
    tucked: bool = False


def turned(joints: Sequence[Point], by: Sequence[float]) -> list[Point]:
    """`joints` with the first length turned `by[0]`, the next `by[1]` more, and so on."""
    out = [tuple(joints[0])]
    deg = 0.0
    for i in range(len(joints) - 1):
        deg += by[i] if i < len(by) else 0
        c, s = np.cos(np.radians(deg)), np.sin(np.radians(deg))
        dx, dy = joints[i + 1][0] - joints[i][0], joints[i + 1][1] - joints[i][1]
        x, y = out[-1]
        out.append((x + dx * c - dy * s, y + dx * s + dy * c))
    return out


def held(poses: dict[str, Pic], shapes: dict[str, Shape], move: Move) -> Pic:
    pic, shape = poses[move.of], shapes[move.of]

    def part(p: Part, by: Sequence[float], wide: float, sharp: float = 3) -> Pic:
        piece = cut(pic, p.poly)
        if p.bare:
            piece = outlined(piece, *p.bare)
        if not any(by):
            return piece
        return limb(piece, p.joints, turned(p.joints, by), wide, sharp)

    def beat(p: Part, deg: float) -> list[float]:
        return [deg, *[deg * move.flex / (len(p.joints) - 2)] * (len(p.joints) - 2)]

    def wing(p: Part, deg: float) -> Pic:
        return part(p, beat(p, deg), 90, 2)

    def far() -> list[Pic]:
        if move.tucked:
            assert shape.far
            piece = cut(pic, shape.far.poly)
            return [moved(piece, move.far, shape.far.joints[0])]
        if shape.far_from:
            of, at = shape.far_from
            p = shapes[of].far
            assert p
            piece = outlined(cut(poses[of], p.poly), *p.bare)
            return [limb(piece, p.joints, turned(at, beat(p, move.far)), 90, 2)]
        return [wing(shape.far, move.far)] if shape.far else []

    def tail() -> Pic:
        if move.rear:
            of, (x, y) = move.rear
            p = shapes[of].tail
            by = (x - p.joints[0][0], y - p.joints[0][1])
            at = [(a + by[0], b + by[1]) for a, b in p.joints]
            return limb(cut(poses[of], p.poly), p.joints, turned(at, move.tail), 75, 2)
        return part(shape.tail, move.tail, 75, 2)

    taken = [
        shape.head, shape.big, shape.hind, shape.tail, *shape.feelers, *shape.legs
    ]  # fmt: skip
    if shape.far:
        taken.append(shape.far)
    chest = without(pic, *(p.poly for p in taken), *shape.gone)
    under = empty()
    for poly in shape.under:
        under = painted(under, poly, shape.shade)
    chest = tidied(over(under, chest), 300)

    face = shapes[move.face] if move.face else shape
    source = poses[move.face] if move.face else pic
    root = shape.head.joints[0]
    shift = (
        root[0] - face.head.joints[0][0] + move.head[1],
        root[1] - face.head.joints[0][1] + move.head[2],
    )
    head = cut(source, face.head.poly)
    for i, f in enumerate(face.feelers):
        deg = move.feelers[i]
        piece = cut(source, f.poly)
        if deg:
            by = [deg * 0.6, deg * 0.4, deg * 0.3]
            piece = limb(piece, f.joints, turned(f.joints, by), 22)
        head = over(head, piece)
    head = moved(head, move.head[0], face.head.joints[0], shift)

    legs = [
        part(p, [deg * 0.7, deg * 0.5, deg * 0.3], 20)
        for p, deg in zip(
            shape.legs, [*move.legs, *[0] * len(shape.legs)], strict=False
        )
    ]
    out = over(
        *far(),
        tail(),
        chest,
        *legs,
        head,
        wing(shape.hind, move.hind),
        wing(shape.big, move.big),
    )
    if move.turn or any(move.by):
        out = moved(out, move.turn, (330, 440), move.by)
    return out


@dataclass
class Beat:
    """Wings of a frame of the later sheets, on another body (`on`): how far
    the near ones and the far one are turned, how large they are, and moved."""

    of: str
    on: str = "idle"
    near: float = 0
    far: float = 0
    size: float = 1
    by: Point = (0, 0)


# by frame where the wings hang from, the far one's outline and the near ones'
type Wings = dict[str, tuple[Point, list[Poly]]]


def beaten(
    b: Beat,
    new: dict[str, Pic],
    wings: Wings,
    bodies: dict[str, tuple[Pic, Pic]],
    foot: tuple[Poly, Sequence[float]] | None = None,
) -> Pic:
    """`b`, its near wings between the body and the head of `bodies`. `foot`:
    what its far wing is to go on in, and its colour, where a head was before it."""
    root, polys = wings[b.of]
    far, *near = [
        moved(cut(new[b.of], poly), deg, root, b.by, (b.size, b.size))
        for poly, deg in zip(polys, [b.far, *[b.near] * 2], strict=False)
    ]
    if foot:
        far = over(painted(far, *foot), far)
    body, head = bodies[b.on]
    return tidied(over(far, body, *near, head), 200)


def ungreened(pic: Pic) -> Pic:
    """`pic` without what the green ground left on its lines: a wasp has no green."""
    out = pic.copy()
    other = np.maximum(out[..., 0], out[..., 2])
    at = out[..., 1] > other + 0.06
    at &= other < 0.55
    out[at, 1] = other[at]
    return out


def cuts_of(
    poses: dict[str, Pic], shapes: dict[str, Shape], moves: dict[str, Move], neck: Poly
) -> dict[str, Pic]:
    return {
        name: tidied(sealed(held(poses, shapes, move), 7, neck), 200)
        for name, move in moves.items()
    }
