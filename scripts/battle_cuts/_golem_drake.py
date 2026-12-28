"""Two more ways to take a drawing apart and bend it, for the ice golem's
stones and the drake's neck, wing and tail.

`part` cuts along the drawing's own outlines, so a rough polygon is enough and
a part keeps a whole outline: both sides get the one they shared.
`bent` moves a drawing by pins, as a puppet of cloth: what is among pins that
go together stays stiff, and between them the drawing bends without a seam.
"""

from __future__ import annotations

from collections.abc import Sequence

import cv2
import numpy as np

from battle_cuts.rig import (
    CANVAS,
    FEET,
    Pic,
    Point,
    Poly,
    area,
    empty,
    over,
    painted,
    sampled,
)

type Pins = Sequence[tuple[Point, Point]]

# a px of an outline is darker than this (0..1)
DARK = 0.115
# a patch of fewer px is a tinted bit of an outline, no side's colour
SPECK = 40
# `bent` finds where every so many px come from, and what lies between by line
STEP = 4
BALL = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))


def dark(pic: Pic, under: float = DARK) -> np.ndarray:
    luma = pic[..., :3] @ np.array([0.299, 0.587, 0.114], np.float32)
    return (luma < under) & (pic[..., 3] > 0.3)


def _far(mask: np.ndarray) -> np.ndarray:
    """How far each px is from the nearest one of `mask`."""
    return cv2.distanceTransform((~mask).astype(np.uint8), cv2.DIST_L2, 5)


def _patches(solid: np.ndarray, gap: int) -> tuple[int, np.ndarray]:
    """The patches of `solid`, numbered from 1."""
    if not gap:
        return cv2.connectedComponents(solid.astype(np.uint8), connectivity=4)
    ball = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (gap, gap))
    core = cv2.erode(solid.astype(np.uint8), ball)
    n, labels = cv2.connectedComponents(core, connectivity=4)
    # what the erosion took goes to the patch it is nearest to
    _, near = cv2.distanceTransformWithLabels(
        1 - core, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL
    )
    of = np.zeros(near.max() + 1, np.int32)
    of[near[core > 0]] = labels[core > 0]
    return n, np.where(solid, of[near], 0)


def part(
    pic: Pic,
    *polys: Poly,
    rim: float = 12,
    under: float = DARK,
    shared: float = 7,
    gap: int = 0,
) -> tuple[Pic, Pic]:
    """What `polys` cover and the rest, cut along the outlines: a patch of
    colour goes whole to the side most of it is on, and is cut by the polygon
    only if much of it is on both. Each side takes the outline round it, `rim`
    px of it, and both what is about as near to either (within `shared`). With
    `gap`, patches joined by less than so many px are apart: lines with holes."""
    inside = area(*polys)
    lines = dark(pic, under)
    solid = (pic[..., 3] > 0.3) & ~lines
    n, labels = _patches(solid, gap)
    size = np.bincount(labels.ravel(), minlength=n)
    solid &= size[labels] >= SPECK
    share = np.bincount(labels.ravel(), inside.ravel(), n) / np.maximum(size, 1)
    share = share[labels]
    fill = solid & ((share > 0.8) | (inside & (share > 0.2)))
    rest = solid & ~fill
    # the faint px round an outline are neither dark nor filled
    edge = (pic[..., 3] > 0) & ~solid
    near, off = _far(fill), _far(rest)
    out = []
    for f, a, b in ((fill, near, off), (rest, off, near)):
        p = pic.copy()
        # ink wider than an outline (a mouth) is the nearer side's
        mine = f | (edge & ((a <= b) | ((a <= rim) & (a <= b + shared))))
        # without the whiskers: ends of lines that ran on along the other side
        kept = cv2.morphologyEx(mine.astype(np.uint8), cv2.MORPH_OPEN, BALL) > 0
        p[..., 3] *= f | kept
        out.append(p)
    return out[0], out[1]


def backed(pic: Pic, ink: tuple[int, int, int], *holes: Point, half: float = 10) -> Pic:
    """`pic` with a square of ink behind each of `holes`, where two parts let
    the ground through."""
    under = empty()
    for x, y in holes:
        a, b, c, d = x - half, y - half, x + half, y + half
        under = painted(under, [a, b, c, b, c, d, a, d], ink)
    return over(under, pic)


def grounded(pic: Pic) -> Pic:
    """`pic` less what bending pushed under the ground line."""
    out = pic.copy()
    out[FEET[1] :, :, 3] = 0
    return out


def turned(
    points: Sequence[Point], deg: float = 0, about: Point = (0, 0), by: Point = (0, 0)
) -> list[tuple[Point, Point]]:
    """Pins that turn `points` together about `about` and move them `by`."""
    c, s = np.cos(np.radians(deg)), np.sin(np.radians(deg))
    out = []
    for x, y in points:
        dx, dy = x - about[0], y - about[1]
        to = (about[0] + dx * c - dy * s + by[0], about[1] + dx * s + dy * c + by[1])
        out.append(((x, y), to))
    return out


def _fit(v: np.ndarray, p: np.ndarray, q: np.ndarray, near: float) -> np.ndarray:
    """Where the points `v` go as `p` go to `q`: moving least squares, rigid."""
    w = 1 / (((v[..., None, :] - p) ** 2).sum(-1) + 1e-3) ** near
    w /= w.sum(-1, keepdims=True)
    pc, qc = w @ p, w @ q
    ph, qh = p - pc[..., None, :], q - qc[..., None, :]
    dot = (w * (ph * qh).sum(-1)).sum(-1)
    cross = (w * (ph[..., 0] * qh[..., 1] - ph[..., 1] * qh[..., 0])).sum(-1)
    turn = np.arctan2(cross, dot)
    c, s = np.cos(turn), np.sin(turn)
    d = v - pc
    x = qc[..., 0] + d[..., 0] * c - d[..., 1] * s
    y = qc[..., 1] + d[..., 0] * s + d[..., 1] * c
    return np.stack([x, y], -1)


def _ends(pins: Pins) -> tuple[np.ndarray, np.ndarray]:
    a, b = zip(*pins, strict=True)
    return np.array(a, np.float64), np.array(b, np.float64)


def carried(point: Point, pins: Pins, near: float = 2.0) -> Point:
    """Where `bent` with these pins takes `point`: the joint of a part laid on."""
    x, y = _fit(np.array(point, np.float64), *_ends(pins), near)
    return float(x), float(y)


def bent(pic: Pic, pins: Pins, near: float = 2.0) -> Pic:
    """`pic` with each pin's first point taken to its second, and the rest as
    stiffly as that lets it. The higher `near` is, the less a pin moves what is
    far from it."""
    a, b = _ends(pins)
    g = np.arange(0, CANVAS + STEP, STEP, dtype=np.float64)
    came = _fit(np.stack(np.meshgrid(g, g), -1), b, a, near).astype(np.float32)
    at = np.arange(CANVAS, dtype=np.float32) / STEP
    mx, my = np.meshgrid(at, at)
    full = cv2.remap(came, mx, my, cv2.INTER_LINEAR)
    return sampled(pic, full[..., 0], full[..., 1])
