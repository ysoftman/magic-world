"""What a foe's cuts are put together with: its poses cut into parts, turned
about their joints and laid over one another, at the size of the sheet that was
handed over (2-3 px of it to the game's one, so a turned part comes out as
crisp as a drawn one).

A picture (`Pic`) is a CANVAS x CANVAS float RGBA (0..1, not premultiplied).
Every pose lies on it as it stands in the game: the middle of its cell on
column FEET[0], its ground on row FEET[1]. So a point, a polygon and a part
mean the same place in all of them, and a leg of one goes under another.

A polygon is a flat list, x and y by turns. Degrees turn clockwise on the
screen. A foe faces LEFT: a body leaning into the hero turns under 0.
"""

from __future__ import annotations

from collections.abc import Callable, Sequence

import cv2
import numpy as np

type Pic = np.ndarray
type Point = tuple[float, float]
type Poly = Sequence[float]

CANVAS = 640
FEET = (320, 560)
# finer than a px where an outline is cut, so a turned part's edge has no steps
FINE = 4


def empty() -> Pic:
    return np.zeros((CANVAS, CANVAS, 4), np.float32)


def area(*polys: Poly) -> np.ndarray:
    """The px in any of `polys`, as a mask."""
    mask = np.zeros((CANVAS, CANVAS), np.uint8)
    for p in polys:
        points = np.array(p, np.float64).reshape(-1, 2) * (1 << FINE)
        cv2.fillPoly(mask, [points.round().astype(np.int32)], 1, shift=FINE)
    return mask > 0


def cut(pic: Pic, *polys: Poly) -> Pic:
    """What of `pic` is in `polys`."""
    out = pic.copy()
    out[..., 3] *= area(*polys)
    return out


def without(pic: Pic, *polys: Poly) -> Pic:
    """What of `pic` is in none of `polys`."""
    out = pic.copy()
    out[..., 3] *= ~area(*polys)
    return out


def split(pic: Pic, *polys: Poly) -> tuple[Pic, Pic]:
    """The part in `polys` and the rest."""
    return cut(pic, *polys), without(pic, *polys)


def below(pic: Pic, y: float) -> Pic:
    """The part under row `y` (the legs), as over it the rest."""
    return cut(pic, [0, y, CANVAS, y, CANVAS, CANVAS, 0, CANVAS])


def above(pic: Pic, y: float) -> Pic:
    return cut(pic, [0, 0, CANVAS, 0, CANVAS, y, 0, y])


def over(*pics: Pic) -> Pic:
    """`pics` laid over one another, the first at the back."""
    out = empty()
    for pic in pics:
        a = pic[..., 3:]
        under = out[..., 3:] * (1 - a)
        total = a + under
        out[..., :3] = (pic[..., :3] * a + out[..., :3] * under) / np.maximum(
            total, 1e-4
        )
        out[..., 3:] = total
    return out


def sampled(pic: Pic, u: np.ndarray, v: np.ndarray) -> Pic:
    """The picture whose px at (x, y) is `pic`'s at (u, v)[y, x]."""
    pre = pic.copy()
    pre[..., :3] *= pre[..., 3:]
    out = cv2.remap(pre, u.astype(np.float32), v.astype(np.float32), cv2.INTER_LINEAR)
    out[..., :3] /= np.maximum(out[..., 3:], 1e-4)
    return out


def moved(
    pic: Pic,
    deg: float = 0,
    about: Point = FEET,
    by: Point = (0, 0),
    size: Point = (1, 1),
) -> Pic:
    """`pic` made `size` (across, up) and then turned `deg` about `about`, and moved `by`."""
    if (
        not deg
        and tuple(size) == (1, 1)
        and by[0] == int(by[0])
        and by[1] == int(by[1])
    ):
        # whole px: nothing is resampled
        at = np.float32([[1, 0, by[0]], [0, 1, by[1]]])
        return cv2.warpAffine(pic, at, (CANVAS, CANVAS), flags=cv2.INTER_NEAREST)
    c, s = np.cos(np.radians(deg)), np.sin(np.radians(deg))
    turn = np.array([[c * size[0], -s * size[1]], [s * size[0], c * size[1]]])
    at = np.array(about, float)
    shift = at + np.array(by, float) - turn @ at
    pre = pic.copy()
    pre[..., :3] *= pre[..., 3:]
    out = cv2.warpAffine(
        pre, np.c_[turn, shift], (CANVAS, CANVAS), flags=cv2.INTER_LINEAR
    )
    out[..., :3] /= np.maximum(out[..., 3:], 1e-4)
    return out


def _grid() -> tuple[np.ndarray, np.ndarray]:
    y, x = np.mgrid[0:CANVAS, 0:CANVAS].astype(np.float64)
    return x, y


def curled(pic: Pic, deg: float, root: Point, reach: float, stiff: float = 0) -> Pic:
    """`pic` turned about `root`, the further from it the more: `deg` at
    `reach` px and on, nothing within `stiff`. A tail, a wing, an ear, a tuft
    of hair or a leg: it bends, and stays joined to the body at its root."""
    x, y = _grid()
    dx, dy = x - root[0], y - root[1]
    far = np.hypot(dx, dy)
    share = np.clip((far - stiff) / max(reach - stiff, 1), 0, 1)
    # turned about the root a px keeps its distance, so where it came from is
    # found by turning it back as far
    turn = -np.radians(deg) * share
    c, s = np.cos(turn), np.sin(turn)
    return sampled(pic, root[0] + dx * c - dy * s, root[1] + dx * s + dy * c)


def leant(
    pic: Pic,
    top: float = 0,
    tall: float = 1,
    wide: float | None = None,
    height: float = 280,
    curve: float = 1.4,
    ground: float = FEET[1],
    middle: float = FEET[0],
) -> Pic:
    """The whole of `pic` bent from its feet up: what is `height` over the
    ground goes `top` px to the right, less the lower it is, and all of it is
    `tall` times as high and `wide` as wide (as much wider as it is pressed,
    if not said). For a jelly, a flame, and a last few px on a body."""
    if wide is None:
        wide = tall**-0.5
    x, y = _grid()
    up = (ground - y) / tall
    dx = top * np.clip(up / height, 0, 1.6) ** curve
    return sampled(pic, middle + (x - dx - middle) / wide, ground - up)


def swelled(
    pic: Pic,
    wide: Callable[[np.ndarray], np.ndarray],
    middle: float = FEET[0],
    ground: float = FEET[1],
) -> Pic:
    """`pic` with each row `wide(up)` times as wide about column `middle`, `up` the row's px over the ground: a jelly's belly, a flame's."""
    x, y = _grid()
    k = np.maximum(wide(ground - y), 0.05)
    return sampled(pic, middle + (x - middle) / k, y)


def painted(pic: Pic, poly: Poly, colour: Sequence[float]) -> Pic:
    """`pic` with `poly` filled flat (0..255 RGB): an eyelid, flesh a moved part bares."""
    out = pic.copy()
    out[area(poly)] = [*(c / 255 for c in colour), 1]
    return out


def stamped(pic: Pic, poly: Poly, by: Point, of: Pic | None = None) -> Pic:
    """`pic` with `poly` filled from `of` (itself) as it is `by` away: skin or
    fur where a moved part has left a hole or bared its cut edge."""
    source = moved(pic if of is None else of, by=(-by[0], -by[1]))
    at = area(poly) & (source[..., 3] > 0.5)
    out = pic.copy()
    out[at] = source[at]
    return out


def outlined(
    pic: Pic, *polys: Poly, width: int = 6, colour: Sequence[float] = (3, 3, 8)
) -> Pic:
    """`pic` with its rim drawn over in the outline's colour within `polys` (all of it with none): the open side of a cut part."""
    solid = (pic[..., 3] > 0.5).astype(np.uint8)
    core = cv2.erode(
        solid, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * width + 1,) * 2)
    )
    rim = (solid > 0) & (core == 0)
    if polys:
        rim &= area(*polys)
    out = pic.copy()
    out[rim, :3] = np.array(colour, np.float32) / 255
    return out


def tidied(pic: Pic, least: int = 400) -> Pic:
    """`pic` without its loose pieces of under `least` px: the slivers of outline a polygon's edge left behind."""
    solid = (pic[..., 3] > 0.3).astype(np.uint8)
    n, labels, stats, _ = cv2.connectedComponentsWithStats(solid, connectivity=8)
    crumbs = [i for i in range(1, n) if stats[i, cv2.CC_STAT_AREA] < least]
    near = cv2.dilate(
        np.isin(labels, crumbs).astype(np.uint8), np.ones((3, 3), np.uint8)
    )
    out = pic.copy()
    out[(near > 0) & ~np.isin(labels, [i for i in range(1, n) if i not in crumbs])] = 0
    return out
