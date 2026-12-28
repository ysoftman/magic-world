"""A picture held at its joints, for the beasts on four legs: move the joints
and the drawing between them follows, each spot of it turned but never
stretched more than it must be, so fur and scales bend at the neck, the knee
and the tail with no seam to hide. What passes in front of the rest (a lifted
paw, a jaw) is still cut off first (rig.py) and held by joints of its own.

The warp is Schaefer's "Image deformation using moving least squares" (2006),
the rigid one.
"""

from __future__ import annotations

from collections.abc import Sequence
from dataclasses import dataclass

import cv2
import numpy as np

from .rig import (
    CANVAS,
    Pic,
    Point,
    Poly,
    cut,
    empty,
    outlined,
    over,
    sampled,
    tidied,
    without,
)

type Joints = dict[str, Point]

# px between the spots the warp is worked out at; between them it is even
STEP = 4


def joints(table: str) -> Joints:
    """`name x y` by turns."""
    words = table.split()
    return {
        n: (float(x), float(y))
        for n, x, y in zip(words[::3], words[1::3], words[2::3], strict=True)
    }


def turned(
    at: Joints,
    names: str,
    deg: float = 0,
    about: str | Point = (0, 0),
    by: Point = (0, 0),
) -> Joints:
    """`at` with those of `names` it has turned `deg` about a joint or a spot, and moved `by`."""
    ox, oy = at[about] if isinstance(about, str) else about
    c, s = np.cos(np.radians(deg)), np.sin(np.radians(deg))
    out = dict(at)
    for n in set(names.split()) & set(at):
        dx, dy = at[n][0] - ox, at[n][1] - oy
        out[n] = (ox + dx * c - dy * s + by[0], oy + dx * s + dy * c + by[1])
    return out


def mixed(a: Joints, b: Joints, t: float, *own: tuple[str, float]) -> Joints:
    """The joints of `a`, `t` of the way to where `b` has them; those named in
    `own` go their own part of it. One that `b` has not goes along with the
    nearest that it has."""
    both = [n for n in a if n in b]
    parts = {n: part for names, part in own for n in names.split()}

    def way(n: str) -> Point:
        x, y = a[n]
        like = min(both, key=lambda m: (a[m][0] - x) ** 2 + (a[m][1] - y) ** 2)
        part = parts.get(n, t)
        dx, dy = b[like][0] - a[like][0], b[like][1] - a[like][1]
        return x + dx * part, y + dy * part

    return {n: way(n) for n in a}


def pinned(
    pic: Pic, was: Joints, now: Joints, names: str = "", grip: float = 1.3
) -> Pic:
    """`pic` with its joints `was` put where they are `now` (only `names`, if
    said). The higher `grip`, the more a spot heeds its nearest joint alone."""
    used = [n for n in names.split() if n in was] or list(was)
    # looked up backwards: from where a px lands to where it was
    p = np.array([now[n] for n in used], np.float64)
    q = np.array([was[n] for n in used], np.float64)
    if np.allclose(p, q):
        return pic.copy()
    ys, xs = np.mgrid[0 : CANVAS + STEP : STEP, 0 : CANVAS + STEP : STEP]
    v = np.stack([xs, ys], -1).astype(np.float64)[..., None, :]
    w = 1 / np.maximum(((v - p) ** 2).sum(-1), 1e-3) ** grip
    w /= w.sum(-1, keepdims=True)
    mid_p, mid_q = w @ p, w @ q
    dp, dq = p - mid_p[..., None, :], q - mid_q[..., None, :]
    cos = (w * (dp * dq).sum(-1)).sum(-1)
    sin = (w * (dp[..., 0] * dq[..., 1] - dp[..., 1] * dq[..., 0])).sum(-1)
    size = np.maximum(np.hypot(cos, sin), 1e-9)
    cos, sin = cos / size, sin / size
    d = v[..., 0, :] - mid_p
    u = mid_q[..., 0] + d[..., 0] * cos - d[..., 1] * sin
    t = mid_q[..., 1] + d[..., 0] * sin + d[..., 1] * cos
    y, x = np.mgrid[0:CANVAS, 0:CANVAS].astype(np.float32) / STEP
    u, t = (cv2.remap(m.astype(np.float32), x, y, cv2.INTER_LINEAR) for m in (u, t))
    return sampled(pic, u, t)


def mended(pic: Pic, wide: int = 7) -> Pic:
    """`pic` with the hairlines between its parts closed (under `wide` px), in the colours beside them."""
    solid = (pic[..., 3] > 0.9).astype(np.uint8)
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (wide, wide))
    gap = (cv2.morphologyEx(solid, cv2.MORPH_CLOSE, kernel) > 0) & (solid == 0)
    pre = pic[..., :3] * pic[..., 3:]
    near = cv2.blur(
        np.dstack([pre * solid[..., None], solid.astype(np.float32)]), (wide, wide)
    )
    out = pic.copy()
    out[gap, :3] = near[gap, :3] / np.maximum(near[gap, 3:], 1e-4)
    out[gap, 3] = 1
    return out


@dataclass(frozen=True)
class Part:
    """A piece of a drawing: what is in `poly`, held by `joints`. `hole` is
    what the body loses for it (`poly`, if not said): less than the piece
    where the two overlap, so that no gap opens when it turns."""

    poly: Poly
    joints: str
    hole: Poly | None = None


@dataclass(frozen=True)
class Doll:
    """A drawing taken apart: its joints, its parts from the back to the front
    and the body between them (what is in no part), held by all the joints
    that are not in `loose`. `rims` is where the body's cut edge is lined."""

    at: Joints
    back: dict[str, Part]
    front: dict[str, Part]
    loose: str = ""
    rims: Sequence[Poly] = ()

    def put(self, pic: Pic, at: Joints, **instead: Pic | None) -> Pic:
        """`pic` with its joints at `at`; a part named in `instead` is that picture (None: left out)."""

        def layer(name: str, part: Part) -> Pic:
            if name in instead:
                other = instead[name]
                return empty() if other is None else other
            return pinned(cut(pic, part.poly), self.at, at, part.joints)

        parts = {**self.back, **self.front}
        body = without(pic, *(p.hole or p.poly for p in parts.values()))
        if self.rims:
            body = outlined(body, *self.rims, width=4)
        held = " ".join(n for n in self.at if n not in self.loose.split())
        return tidied(
            mended(
                over(
                    *(layer(n, p) for n, p in self.back.items()),
                    pinned(body, self.at, at, held),
                    *(layer(n, p) for n, p in self.front.items()),
                )
            )
        )
