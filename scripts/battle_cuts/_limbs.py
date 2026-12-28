"""Legs, tails and bodies that bend at their joints, for the foes that stand on many legs or hang in the air (spider.py, _wasp.py)."""

from __future__ import annotations

from collections.abc import Sequence

import cv2
import numpy as np

from .rig import CANVAS, Pic, Point, Poly, area, sampled


def _apart(
    x: np.ndarray, y: np.ndarray, a: Point, b: Point
) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """How far along `a`-`b` a px is (0..1 between them), how far to its side in px, and how far from it."""
    dx, dy = b[0] - a[0], b[1] - a[1]
    long = max(float(np.hypot(dx, dy)), 1e-3)
    along = ((x - a[0]) * dx + (y - a[1]) * dy) / long**2
    aside = ((y - a[1]) * dx - (x - a[0]) * dy) / long
    t = np.clip(along, 0, 1)
    return along, aside, np.hypot(x - a[0] - t * dx, y - a[1] - t * dy)


def limb(
    pic: Pic,
    was: Sequence[Point],
    now: Sequence[Point],
    wide: float = 26,
    sharp: float = 3,
) -> Pic:
    """`pic`, a part cut out along the joints `was`, with them at `now`. Each
    length turns and stretches as its two joints do and keeps its thickness;
    where two meet they run into each other, so the joint has no seam. Nothing
    further than `wide` px from the new line is drawn."""
    y, x = np.mgrid[0:CANVAS, 0:CANVAS].astype(np.float64)
    u, v, total = (np.zeros_like(x) for _ in range(3))
    near = np.full_like(x, np.inf)
    for i in range(len(was) - 1):
        along, aside, far = _apart(x, y, now[i], now[i + 1])
        a, b = np.array(was[i], float), np.array(was[i + 1], float)
        long = max(float(np.hypot(*(b - a))), 1e-3)
        new = max(
            float(np.hypot(now[i + 1][0] - now[i][0], now[i + 1][1] - now[i][1])), 1e-3
        )
        # past its ends a length is not stretched: a claw's tip keeps its shape
        past = np.where(along < 0, along * new, 0) + np.where(
            along > 1, (along - 1) * new, 0
        )
        run = np.clip(along, 0, 1) * long + past
        ux, uy = (b - a) / long
        w = 1 / (far + 1) ** sharp
        u += w * (a[0] + run * ux - aside * uy)
        v += w * (a[1] + run * uy + aside * ux)
        total += w
        near = np.minimum(near, far)
    out = sampled(pic, u / total, v / total)
    out[..., 3] *= near < wide
    # the sheet's rim goes in steps of 3-4 px, which turned are a row of teeth
    rim = cv2.GaussianBlur(out[..., 3], (0, 0), 1.6)
    out[..., 3] = np.clip((rim - 0.5) * 2.5 + 0.5, 0, 1)
    return out


def braced(
    pic: Pic,
    by: Point = (0, 0),
    deg: float = 0,
    about: Point = (350, 440),
    pins: Sequence[Sequence[float]] = (),
    reach: float = 80,
    hold: float = 10,
) -> Pic:
    """`pic` turned and moved as `moved` does, but for its `pins` (feet on the
    ground), which stay: what is within `hold` px of one does not move at all,
    and from `reach` px on all of it does. The legs between take it up. A pin
    of four numbers is a foot that steps: where it is, and how far it goes."""
    y, x = np.mgrid[0:CANVAS, 0:CANVAS].astype(np.float64)
    c, s = np.cos(np.radians(deg)), np.sin(np.radians(deg))
    dx, dy = x - about[0] - by[0], y - about[1] - by[1]
    u, v = about[0] + c * dx + s * dy, about[1] - s * dx + c * dy
    share = np.ones_like(x)
    step = [np.zeros_like(x), np.zeros_like(x)]
    for px, py, *to in pins:
        ax, ay = to or (0, 0)
        far = np.hypot(x - px - ax, y - py - ay)
        t = np.clip((far - hold) / (reach - hold), 0, 1)
        t = t * t * (3 - 2 * t)
        share *= t
        step[0] += ax * (1 - t)
        step[1] += ay * (1 - t)
    return sampled(pic, x + (u - x) * share - step[0], y + (v - y) * share - step[1])


def sealed(
    pic: Pic, gap: int, *polys: Poly, colour: Sequence[float] = (3, 3, 8)
) -> Pic:
    """`pic` with its slits of up to `gap` px across, and its holes no larger
    than that squared, filled in the outline's colour within `polys` (all of
    it with none): where a head has gone a few px from the neck it was drawn on."""
    solid = (pic[..., 3] > 0.5).astype(np.uint8)
    disc = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (gap | 1,) * 2)
    full = cv2.morphologyEx(solid, cv2.MORPH_CLOSE, disc)
    _, labels, stats, _ = cv2.connectedComponentsWithStats(1 - full, connectivity=4)
    small = np.where(stats[:, cv2.CC_STAT_AREA] < gap * gap)[0]
    fill = ((full > 0) | np.isin(labels, small)) & (solid == 0)
    if polys:
        fill &= area(*polys)
    ink = np.array(colour, np.float32) / 255
    out = pic.copy()
    out[fill] = [*ink, 1]
    # and the soft rims it now lies between, or they show as a hairline
    by = cv2.dilate(fill.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
    a = out[by, 3:]
    out[by, :3] = np.where(a > 0.05, out[by, :3] * a + ink * (1 - a), out[by, :3])
    out[by, 3:] = np.where(a > 0.05, 1, a)
    return out
