"""What the fliers' cuts and the flame's share: a part's bends told one after
another and drawn with one resampling, however many joints it hangs from.

A `Step` is told an output px and says where it came from. `placed(pic, *steps)`
does the steps in the order they are written: a wing curls about its root, then
goes with the body it is on.
"""

from __future__ import annotations

from collections.abc import Callable, Sequence
from dataclasses import dataclass, fields, is_dataclass, replace
from typing import Any

import cv2
import numpy as np

from battle_cuts.rig import CANVAS, Pic, Point, Poly, area, over, sampled, tidied

type Step = Callable[[np.ndarray, np.ndarray], tuple[np.ndarray, np.ndarray]]


def between[T](a: T, b: T, t: float, **own: Any) -> T:
    """The cut `t` (0..1) of the way from `a` to `b`, two of the same drawings;
    `own`: what of it goes its own way, a head or a feeler that comes later."""

    def mixed(x: Any, y: Any) -> Any:
        if is_dataclass(x) and not isinstance(x, type):
            both = {f.name: (getattr(x, f.name), getattr(y, f.name)) for f in fields(x)}
            return replace(x, **{k: mixed(*v) for k, v in both.items()})
        if isinstance(x, tuple):
            return tuple(mixed(*v) for v in zip(x, y, strict=True))
        if isinstance(x, (int, float)):
            return x + (y - x) * t
        if x != y:
            raise ValueError(f"nothing between {x} and {y}")
        return x

    return replace(mixed(a, b), **own)


def eased(t: np.ndarray) -> np.ndarray:
    t = np.clip(t, 0, 1)
    return t * t * (3 - 2 * t)


def turn(
    deg: float = 0,
    about: Point = (320, 480),
    by: Point = (0, 0),
    size: Point = (1, 1),
) -> Step:
    """All of it made `size` and turned `deg` about `about`, then moved `by`."""
    c, s = np.cos(np.radians(deg)), np.sin(np.radians(deg))

    def back(x: np.ndarray, y: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
        dx, dy = x - about[0] - by[0], y - about[1] - by[1]
        return (
            about[0] + (dx * c + dy * s) / size[0],
            about[1] + (dy * c - dx * s) / size[1],
        )

    return back


def curl(
    deg: float,
    root: Point,
    reach: float = 150,
    stiff: float = 0,
    fold: float = 1,
    axis: float = 0,
    whole: float = 0,
) -> Step:
    """A part turned about `root`, `whole` of `deg` (0..1) from the root on and
    the rest the further out the more, to `reach`; its spread about the line
    `axis` degrees off the root (0 is right, 90 is down) made `fold` times as
    wide, as a wing shuts."""

    def back(x: np.ndarray, y: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
        dx, dy = x - root[0], y - root[1]
        far = np.hypot(dx, dy)
        share = np.clip((far - stiff) / max(reach - stiff, 1), 0, 1.25)
        share = whole + (1 - whole) * share
        at = np.arctan2(dy, dx) - np.radians(deg) * share - np.radians(axis)
        at = (at + np.pi) % (2 * np.pi) - np.pi
        k = 1 + (fold - 1) * np.clip((far - stiff) / 40, 0, 1)
        at = at / k + np.radians(axis)
        return root[0] + far * np.cos(at), root[1] + far * np.sin(at)

    return back


def hinge(deg: float, about: Point, toward: float, soft: float = 50) -> Step:
    """What lies `toward` degrees off `about` (0 is right, 90 is down) turned
    `deg`, what lies the other way left, and `soft` px between them bent: a
    head on its neck, a jaw, a tail."""
    way = np.radians(toward + deg / 2)
    nx, ny = np.cos(way), np.sin(way)

    def back(x: np.ndarray, y: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
        dx, dy = x - about[0], y - about[1]
        a = np.radians(deg) * eased((dx * nx + dy * ny) / soft + 0.5)
        c, s = np.cos(a), np.sin(a)
        return about[0] + dx * c + dy * s, about[1] + dy * c - dx * s

    return back


def placed(pic: Pic, *steps: Step) -> Pic:
    """`pic` with `steps` done to it, the first first."""
    if not steps:
        return pic
    y, x = np.mgrid[0:CANVAS, 0:CANVAS].astype(np.float64)
    for step in reversed(steps):
        x, y = step(x, y)
    return sampled(pic, x, y)


def grown(
    part: Pic, under: Pic | np.ndarray, reach: float = 30, core: int = 0, rim: int = 0
) -> Pic:
    """`part` going on for `reach` px behind what covers it (`under`), in the
    colours it ends in there: what shows when one of the two moves. `core` px
    of its rim are not gone on from, being its outline, and what is new ends in
    `rim` px of one."""
    solid = (part[..., 3] > 0.5).astype(np.uint8)
    seed = cv2.erode(solid, np.ones((2 * core + 1,) * 2, np.uint8)) if core else solid
    if not seed.any():
        return part
    far, label = cv2.distanceTransformWithLabels(
        1 - seed, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL
    )
    ys, xs = np.where(seed > 0)
    where = np.zeros((label.max() + 1, 2), np.int32)
    where[label[ys, xs]] = np.c_[ys, xs]
    cover = under if under.ndim == 2 else under[..., 3] > 0.5
    at = cover & (solid == 0) & (far <= reach + core)
    out = part.copy()
    from_ = where[label[at]]
    out[at, :3] = part[from_[:, 0], from_[:, 1], :3]
    out[at, 3] = 1
    if rim:
        whole = cv2.erode((out[..., 3] > 0.5).astype(np.uint8), round_(rim))
        out[at & (whole == 0), :3] = np.array((3, 3, 8), np.float32) / 255
    return out


def round_(r: int) -> np.ndarray:
    return cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1,) * 2)


def smoothed(pic: Pic, step: int = 7) -> Pic:
    """`pic` with the stairs of its blocks (3 px of the canvas or so) worn off
    its lines: turned with them on, an outline comes out as a row of teeth."""
    flat = pic.copy()
    # the colour of the rim goes on outside it, so none of the empty comes in
    solid = pic[..., 3] > 0.5
    out = grown(flat, ~solid, step) if solid.any() else flat
    out8 = (np.clip(out[..., :3], 0, 1) * 255 + 0.5).astype(np.uint8)
    alpha = (pic[..., 3] * 255 + 0.5).astype(np.uint8)
    done = pic.copy()
    done[..., :3] = cv2.medianBlur(out8, step).astype(np.float32) / 255
    done[..., 3] = cv2.medianBlur(alpha, step).astype(np.float32) / 255
    return done


def crisp(pic: Pic, amount: float = 0.9, sigma: float = 2.2) -> Pic:
    """`pic` sharpened for what a turn and the packer's resize take off its
    lines, so it does not go soft beside the sheet's own drawings."""
    pre = pic.copy()
    pre[..., :3] *= pre[..., 3:]
    out = pre + amount * (pre - cv2.GaussianBlur(pre, (0, 0), sigma))
    a = np.clip(out[..., 3:], 0, 1)
    out[..., :3] = np.clip(out[..., :3] / np.maximum(a, 1e-4), 0, 1) * (a > 0.02)
    out[..., 3:] = a
    return out


def stroked(
    pic: Pic, line: Poly, width: float = 7, colour: Sequence[float] = (5, 3, 14)
) -> Pic:
    """`pic` with a line drawn through the points of `line`: a shut eye's lids."""
    mask = np.zeros((CANVAS, CANVAS), np.uint8)
    points = (np.array(line, np.float64).reshape(-1, 1, 2) * 16).round()
    cv2.polylines(
        mask, [points.astype(np.int32)], False, 255, round(width), cv2.LINE_AA, 4
    )
    k = mask[..., None].astype(np.float32) / 255 * (pic[..., 3:] > 0.5)
    out = pic.copy()
    out[..., :3] += k * (np.array(colour, np.float32) / 255 - out[..., :3])
    return out


def parted(pic: Pic, **polys: Poly | Sequence[Poly]) -> dict[str, Pic]:
    """`pic` as its parts: each polygon's px, an earlier one's not in a later's, and the `rest`."""
    out: dict[str, Pic] = {}
    left = pic[..., 3].copy()
    for name, poly in polys.items():
        many = [poly] if isinstance(poly[0], (int, float)) else list(poly)
        inside = area(*many)
        part = pic.copy()
        part[..., 3] = left * inside
        left = left * ~inside
        out[name] = part
    rest = pic.copy()
    rest[..., 3] = left
    out["rest"] = rest
    return out


# ---- a moth

# from the back to the front; those from `head` on go with it
LAYERS = ["hind2", "fore2", "hind", "fore", "leg", "leg2", "rest", "arm"]
HORNS = ["horn2", "horn"]
WINGS = ("fore", "hind", "fore2", "hind2")
# how far a wing goes on behind the body, and how far from its root
UNDER = 20
ROOT = 38


@dataclass
class Joints:
    """Where the parts of a drawing hang from: `at` their roots, the neck and
    the waist, and which way the head and the tail lie from those."""

    at: dict[str, Point]
    neck: Point
    up: float
    waist: Point
    down: float


@dataclass
class Wing:
    """`of`: whose drawing. The rest as `curl` has it, its axis down its middle."""

    of: str
    deg: float = 0
    fold: float = 1
    size: float = 1
    whole: float = 0.7
    by: Point = (0, 0)


@dataclass
class Moth:
    of: str
    fore: Wing
    hind: Wing
    fore2: Wing | None = None
    hind2: Wing | None = None
    lean: float = 0
    by: Point = (0, 0)
    nod: float = 0
    tail: float = 0
    # the near feeler and the far one
    horns: Point = (0, 0)
    legs: Point = (0, 0)
    arm: float = 0
    about: Point = (300, 470)


type Dolls = dict[str, dict[str, Pic]]


def fitted(pic: Pic, points: Sequence[Point], to: Sequence[Point]) -> Pic:
    """`pic` with three of its points brought onto three others."""
    pre = pic.copy()
    pre[..., :3] *= pre[..., 3:]
    at = cv2.getAffineTransform(np.float32(points), np.float32(to))
    out = cv2.warpAffine(pre, at, (CANVAS, CANVAS), flags=cv2.INTER_LINEAR)
    out[..., :3] /= np.maximum(out[..., 3:], 1e-4)
    return out


def ringed(root: Point, reach: float) -> np.ndarray:
    y, x = np.mgrid[0:CANVAS, 0:CANVAS]
    return np.hypot(x - root[0], y - root[1]) < reach


def filled(
    wing: Pic,
    crossed: np.ndarray,
    limbs: np.ndarray,
    root: Point,
    ring: float,
    shape: Poly | None,
) -> Pic:
    """A wing going on, in its own colours, behind a feeler over it (`crossed`)
    and the body `ring` px round its `root`; `shape`: its whole outline, where
    the feelers leave too little of it to tell."""
    if shape:
        return grown(wing, area(shape) & (crossed | limbs), 60, 5, 5)
    solid = (wing[..., 3] > 0.5).astype(np.uint8)
    # what of a feeler the wing goes round, not where it stands off its edge
    inside = cv2.morphologyEx(solid, cv2.MORPH_CLOSE, round_(20)) > 0
    wing = grown(wing, crossed & inside, 40, 5, 5)
    return grown(wing, limbs & ringed(root, ring), UNDER, 4)


def moths(
    poses: dict[str, Pic],
    polys: dict[str, dict[str, Poly | Sequence[Poly]]],
    joints: dict[str, Joints],
    whole: dict[tuple[str, str], Pic] | None = None,
    shapes: dict[tuple[str, str], Poly] | None = None,
    ring: float = ROOT,
) -> Dolls:
    """The parts of each drawing. `whole`: wings (of what drawing, which) out of
    another where nothing is before them, taken for its own; `shapes` and `ring`
    as `filled` has them."""
    out = {}
    for name, own in polys.items():
        parts = parted(poses[name], **own)
        _handed(parts, poses[name])
        solid = {k: p[..., 3] > 0.05 for k, p in parts.items()}
        none = np.zeros((CANVAS, CANVAS), bool)
        limbs = solid["rest"].copy()
        for part in ("arm", "leg", "leg2", "horn"):
            limbs |= solid.get(part, none)
        # what a feeler crosses is a far wing
        horns = solid.get("horn", none) | solid.get("horn2", none)
        for part in own:
            if part in WINGS:
                crossed, root = (
                    horns if part == "fore2" else none,
                    joints[name].at[part],
                )
                shape = (shapes or {}).get((name, part))
                parts[part] = filled(parts[part], crossed, limbs, root, ring, shape)
                if whole and (name, part) in whole:
                    parts[part] = whole[name, part]
            elif part in ("leg", "leg2"):
                parts[part] = grown(parts[part], parts["rest"], 8, 3)
            parts[part] = smoothed(parts[part], 5)
        out[name] = parts
    return out


def _handed(parts: dict[str, Pic], whole: Pic) -> None:
    """What the polygons left loose of the rest, slivers of outline, given to the part each lies along."""
    rest = parts["rest"]
    n, labels, stats, _ = cv2.connectedComponentsWithStats(
        (rest[..., 3] > 0.05).astype(np.uint8), connectivity=4
    )
    if n < 3:
        return
    main = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    for i in range(1, n):
        if i == main:
            continue
        at = labels == i
        near = cv2.dilate(at.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
        others = [k for k in parts if k not in ("rest", "junk", "marks")]
        beside = {k: int((parts[k][..., 3][near] > 0.5).sum()) for k in others}
        rest[at, 3] = 0
        to = max(beside, key=lambda k: beside[k])
        if beside[to]:
            parts[to][at] = whole[at]


def middle_of(part: Pic, root: Point) -> float:
    """Which way `part` lies from `root`, in degrees."""
    ys, xs = np.where(part[..., 3] > 0.5)
    return float(np.degrees(np.arctan2(ys.mean() - root[1], xs.mean() - root[0])))


def moth(dolls: Dolls, joints: dict[str, Joints], m: Moth, edge: float = 0.7) -> Pic:
    """`m` put together; `edge`: how far it is sharpened (`crisp`)."""
    parts, at = dolls[m.of], joints[m.of]
    body = turn(m.lean, m.about, m.by)
    head = turn(m.nod, at.neck)
    layers: list[Pic] = []

    def wing(name: str, w: Wing) -> Pic | None:
        if name not in dolls[w.of]:
            return None
        part, root = dolls[w.of][name], joints[w.of].at[name]
        to = at.at.get(name, at.at[name[:4]])
        axis = middle_of(part, root)
        move = (to[0] - root[0] + w.by[0], to[1] - root[1] + w.by[1])
        return placed(
            part,
            curl(w.deg, root, 170, 0, w.fold, axis, w.whole),
            turn(0, root, move, (w.size, w.size)),
            body,
        )

    for name in LAYERS:
        if name in WINGS:
            w = getattr(m, name)
            pic = wing(name, w) if w else None
        elif name == "rest":
            pic = placed(
                parts["rest"],
                hinge(m.tail, at.waist, at.down, 40),
                hinge(m.nod, at.neck, at.up, 40),
                body,
            )
        elif name in parts:
            deg = m.arm if name == "arm" else m.legs[name == "leg2"]
            pic = placed(parts[name], curl(deg, at.at[name], 40, 0, whole=0.5), body)
        else:
            pic = None
        if pic is not None:
            layers.append(pic)
    for name, deg in zip(HORNS, reversed(m.horns), strict=True):
        if name in parts:
            layers.append(
                placed(parts[name], curl(deg, at.at[name], 110, 6), head, body)
            )
    return crisp(tidied(over(*layers)), edge)
