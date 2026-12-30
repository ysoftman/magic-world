"""What the jellies' cuts are made with (slime, goldSlime, magmaSlime, king).

A jelly has no joint to turn, so its skin is bent: the rim of a pose is read as
a loop of points between a few named ones (its tip, the notch behind it, its
far ends, where it leaves the ground), the same places in every pose. A cut is
one pose's skin drawn to a loop of its own, mixed out of the poses' and pushed
about by hand: squashed, stretched, its tip late. The face (its eyes) is taken
off first and set back as it was drawn, so it never swims with the skin.

The outline is taken off too and drawn again round the bent skin, all of it in
squares of the sheet's own pixel (`Skin.dot`), or a stretched jelly has a
stretched outline and steps of every size.
"""

from __future__ import annotations

from collections.abc import Callable, Sequence
from dataclasses import dataclass, replace

import cv2
import numpy as np

from .rig import CANVAS, FEET, Pic, Poly, area, cut, empty, moved, over, tidied

type Points = np.ndarray

GROUND = FEET[1]
# how far a bent rim is smoothed, in squares: more, and a tip is blunt
SMOOTH = 0.7


@dataclass
class Skin:
    """A pose as a jelly: its colours with no eye and no outline, its rim, its eyes."""

    # its colours, carried on past its rim, and where it is
    fill: Pic
    solid: np.ndarray
    # the rim, and after it the points within (the eyes, the shine)
    loop: Points
    within: Points
    eyes: Pic
    eyes_at: np.ndarray
    dot: int
    rim: int
    ink: tuple[float, float, float]
    # whether squares a bent edge of colour leaves on their own are taken in
    calm: bool = False
    # how much of the ink is in the square within each corner of the outline
    corner: float = 0

    @property
    def points(self) -> Points:
        return np.vstack([self.loop, self.within])


def spread(pic: Pic, known: np.ndarray) -> Pic:
    """`pic` with every px that is not `known` in the colour of the nearest that is."""
    _, near = cv2.distanceTransformWithLabels(
        (~known).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL
    )
    ys, xs = np.where(known)
    colour = np.zeros((near.max() + 1, 3), np.float32)
    colour[near[ys, xs]] = pic[ys, xs, :3]
    out = pic.copy()
    out[..., :3] = colour[near]
    out[..., 3] = 1
    return out


def largest(mask: np.ndarray) -> np.ndarray:
    n, labels, stats, _ = cv2.connectedComponentsWithStats(
        mask.astype(np.uint8), connectivity=4
    )
    if n < 2:
        return mask
    return labels == 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))


def light(pic: Pic) -> np.ndarray:
    return pic[..., :3] @ np.array([0.3, 0.59, 0.11], np.float32)


def loop_of(
    solid: np.ndarray, anchors: Sequence[tuple[float, float]], each: Sequence[int]
) -> Points:
    """The rim of `solid` as points: `each[i]` of them from anchor i (put on the rim) to the next, evenly along it."""
    found, _ = cv2.findContours(
        solid.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE
    )
    rim = max(found, key=len)[:, 0].astype(np.float64)
    # clockwise on the screen
    x, y = rim.T
    if np.sum(x * np.roll(y, -1) - np.roll(x, -1) * y) < 0:
        rim = rim[::-1]
    at = [int(np.argmin(np.hypot(*(rim - np.array(a)).T))) for a in anchors]
    out = []
    for i, n in enumerate(each):
        a, b = at[i], at[(i + 1) % len(at)]
        b += len(rim) if b <= a else 0
        run = rim[np.arange(a, b + 1) % len(rim)]
        # its steps smoothed out, its ends kept
        if len(run) > 9:
            kernel = np.ones(7) / 7
            wide = np.vstack([np.repeat(run[:1], 3, 0), run, np.repeat(run[-1:], 3, 0)])
            run = np.stack(
                [np.convolve(wide[:, k], kernel, "valid") for k in (0, 1)], 1
            )
            run[0], run[-1] = rim[a % len(rim)], rim[b % len(rim)]
        far = np.r_[0, np.cumsum(np.hypot(*np.diff(run, axis=0).T))]
        want = np.linspace(0, far[-1], n, endpoint=False)
        out.append(np.stack([np.interp(want, far, run[:, k]) for k in (0, 1)], 1))
    return np.vstack(out)


def skin(
    pic: Pic,
    eyes: Sequence[Poly],
    anchors: Sequence[tuple[float, float]],
    each: Sequence[int],
    within: Sequence[tuple[float, float]],
    dot: int,
    rim: int,
    dim: float = 0.38,
) -> Skin:
    """`pic` taken apart. `eyes` are loose polygons round them: what is under
    `dim` in those (an eye's brown, no skin's), and all it holds, is an eye."""
    room = area(*eyes)
    body = largest(pic[..., 3] > 0.5)
    ink = (pic[..., :3].max(axis=2) < 0.3) & body
    seed = ((light(pic) < dim) & body & room).astype(np.uint8)
    seed = cv2.morphologyEx(seed, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8)) & room
    # what an eye holds (its shine, its brown) is within its own ink
    held = np.zeros_like(seed)
    found, _ = cv2.findContours(seed, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    for c in found:
        if cv2.contourArea(c) > 60:
            cv2.drawContours(held, [c], -1, 1, -1)
    eye = held > 0
    # the blurred edge of an eye goes with it
    wide = cv2.dilate(held, np.ones((7, 7), np.uint8)) > 0
    look = empty()
    look[eye] = pic[eye]
    look[eye, 3] = 1
    bare = largest(body & ~ink & ~wide)
    bare |= wide & room & body
    # nothing of the outline's blur
    bare = largest(
        cv2.morphologyEx(
            bare.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8)
        )
        > 0
    )
    known = cv2.erode(bare.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0
    fill = spread(pic, known & ~wide)
    # flat where an eye was, not streaks of all that is round it
    flat = cv2.medianBlur((fill[..., :3] * 255).astype(np.uint8), 31)
    under = cv2.dilate(held, np.ones((9, 9), np.uint8)) > 0
    fill[under, :3] = flat[under] / 255
    tones = pic[body & ink & ~room][:, :3]
    ys, xs = np.where(eye) if eye.any() else (np.array([460]), np.array([260]))
    return Skin(
        fill=fill,
        solid=bare,
        loop=loop_of(bare, anchors, each),
        within=np.array(within, float),
        eyes=look,
        eyes_at=np.array([(xs.min() + xs.max()) / 2, (ys.min() + ys.max()) / 2]),
        dot=dot,
        rim=rim,
        ink=tuple(np.median(tones, axis=0)),
        # an outline of one square is drawn with its steps softened
        corner=0.6 if rim == 1 else 0,
    )


def spline(at: Points, to: Points, want: Points, loose: float = 40) -> Points:
    """Where `want` go when `at` go to `to`, all between bent as little as can be (a thin plate; `loose` lets it miss a point by a px or so rather than kink)."""

    def u(d2: np.ndarray) -> np.ndarray:
        return np.where(d2 > 0, d2 * np.log(np.maximum(d2, 1e-9)), 0)

    n = len(at)
    k = 1 / 100
    a, w = at * k, want * k
    d2 = ((a[:, None] - a[None]) ** 2).sum(2)
    system = np.zeros((n + 3, n + 3))
    system[:n, :n] = u(d2) + np.eye(n) * loose * 1e-3
    system[:n, n], system[:n, n + 1 :] = 1, a
    system[n, :n], system[n + 1 :, :n] = 1, a.T
    right = np.zeros((n + 3, 2))
    right[:n] = to
    solved = np.linalg.solve(system, right)
    far = u(((w[:, None] - a[None]) ** 2).sum(2))
    return far @ solved[:n] + solved[n] + w @ solved[n + 1 :]


def evened(solid: np.ndarray) -> np.ndarray:
    """`solid` with no square sticking out of its rim alone, and none missing."""
    pad = np.pad(solid, 1)
    left, right = pad[1:-1, :-2], pad[1:-1, 2:]
    up, down = pad[:-2, 1:-1], pad[2:, 1:-1]
    alone = (~left & ~right & ~(up & down)) | (~up & ~down & ~(left & right))
    return (solid & ~alone) | (left & right) | (up & down)


def calmed(cell: Pic, solid: np.ndarray) -> Pic:
    """`cell` (a px a square) with every square that is alone, or the end of a
    line of one, in the middle colour of those round it: an edge of two
    colours bent to near level comes out as a comb."""
    tone = np.where(solid[..., None], cell[..., :3], np.nan)
    near = np.stack(
        [np.roll(tone, by, (0, 1)) for by in ((1, 0), (-1, 0), (0, 1), (0, -1))]
    )
    like = (np.abs(near - tone).max(axis=3) < 0.1).sum(axis=0)
    # its rim's own shade is a line of one all along
    inner = cv2.erode(solid.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0
    mid = cv2.medianBlur((np.nan_to_num(tone) * 255).astype(np.uint8), 3) / 255
    out = cell.copy()
    out[inner & (like < 2), :3] = mid[inner & (like < 2)]
    return out


def drawn(
    s: Skin,
    to: Points,
    eyes: Skin | None = None,
    face: tuple[float, float] = (0, 0),
    size: tuple[float, float] = (1, 1),
    turn: float = 0,
    grounded: bool = True,
    told: bool = False,
) -> Pic | tuple[Pic, int]:
    """`s` drawn to the points `to` (its loop and those within), with its own
    eyes or another pose's, where the skin under them went and `face` px on.
    `told` how many px it was let down onto the ground, too."""
    g = s.dot
    # squares that end on the ground
    x0, y0 = FEET[0] % g - g, GROUND % g - g
    nx, ny = (CANVAS - x0) // g + 1, (CANVAS - y0) // g + 1
    fine = 3
    step = (np.arange(fine) + 0.5) / fine * g
    xs = (x0 + np.arange(nx)[:, None] * g + step).ravel()
    ys = (y0 + np.arange(ny)[:, None] * g + step).ravel()
    want = np.stack(np.meshgrid(xs, ys), 2).reshape(-1, 2)
    back = spline(to, s.points, want).round().astype(int)
    inside = ((back >= 0) & (back < CANVAS)).all(axis=1)
    u, v = np.clip(back, 0, CANVAS - 1).T
    hit = (s.solid[v, u] & inside).reshape(ny * fine, nx * fine)
    # the steps it was drawn with, bent, are bumps: only its shape is kept
    hit = cv2.GaussianBlur(hit.astype(np.float32), (0, 0), fine * SMOOTH)
    tone = s.fill[v, u, :3].reshape(ny * fine, nx * fine, 3)
    solid = hit.reshape(ny, fine, nx, fine).mean((1, 3)) > 0.48
    solid = largest(evened(solid))
    if grounded:
        # what it stands on is no single square
        while solid[np.where(solid.any(axis=1))[0].max()].sum() < 5:
            solid[np.where(solid.any(axis=1))[0].max()] = False
    cell = np.zeros((ny, nx, 4), np.float32)
    cell[..., :3] = tone[fine // 2 :: fine, fine // 2 :: fine]
    cell[..., 3] = solid
    if s.calm:
        cell = calmed(cell, solid)
    if grounded:
        low = int(np.where(solid.any(axis=1))[0].max()) + 1 + s.rim
        down = (GROUND - y0) // g - low
        cell = np.roll(cell, down, axis=0)
        solid = np.roll(solid, down, axis=0)
    else:
        down = 0
    r = s.rim
    shape = np.ones((2 * r + 1,) * 2, np.uint8)
    shape[0 :: 2 * r, 0 :: 2 * r] = 0
    wide = cv2.dilate(solid.astype(np.uint8), shape) > 0
    edge = wide & ~solid
    if s.corner:
        side = cv2.filter2D(
            edge.astype(np.uint8), -1, np.uint8([[0, 1, 0], [1, 0, 1], [0, 1, 0]])
        )
        corner = solid & (side > 1)
        cell[corner, :3] = (
            cell[corner, :3] * (1 - s.corner) + np.array(s.ink) * s.corner
        )
    cell[edge] = (*s.ink, 1)
    big = np.repeat(np.repeat(cell, g, 0), g, 1)
    out = empty()
    out[:] = big[-y0 : CANVAS - y0, -x0 : CANVAS - x0]
    # where the skin under its own eyes went
    at = spline(s.points, to, s.eyes_at[None])[0] + np.array(face) + (0, down * g)
    out = worn(out, eyes or s, at, size, turn)
    return (out, down * g) if told else out


def worn(
    pic: Pic,
    e: Skin,
    at: Sequence[float],
    size: tuple[float, float] = (1, 1),
    turn: float = 0,
) -> Pic:
    """`pic` with the eyes of `e` with their middle `at`."""
    y, x = np.mgrid[0:CANVAS, 0:CANVAS].astype(np.float64)
    dx, dy = x - round(at[0]), y - round(at[1])
    c, s = np.cos(np.radians(turn)), np.sin(np.radians(turn))
    u = ((dx * c + dy * s) / size[0] + e.eyes_at[0]).round().astype(int)
    v = ((dy * c - dx * s) / size[1] + e.eyes_at[1]).round().astype(int)
    ok = (u >= 0) & (u < CANVAS) & (v >= 0) & (v < CANVAS)
    look = e.eyes[np.clip(v, 0, CANVAS - 1), np.clip(u, 0, CANVAS - 1)]
    on = ok & (look[..., 3] > 0.5) & (pic[..., 3] > 0.5)
    out = pic.copy()
    out[on] = look[on]
    return out


# ---- a loop pushed about


def mixed(*parts: tuple[Skin, float]) -> Points:
    """The poses' points, so much of each."""
    whole = sum(w for _, w in parts)
    return sum(s.points * w for s, w in parts) / whole


def pressed(
    p: Points, tall: float, wide: float | None = None, middle: float = FEET[0]
) -> Points:
    """`p` so many times as high over the ground, and as much wider as it is lower."""
    if wide is None:
        wide = tall**-0.5
    return np.stack(
        [middle + (p[:, 0] - middle) * wide, GROUND + (p[:, 1] - GROUND) * tall], 1
    )


def bellied(
    p: Points, wide: Callable[[np.ndarray], np.ndarray], middle: float = FEET[0]
) -> Points:
    """`p` with what is `up` px over the ground `wide(up)` times as wide."""
    return np.stack([middle + (p[:, 0] - middle) * wide(GROUND - p[:, 1]), p[:, 1]], 1)


def bowed(p: Points, top: float, height: float = 200, curve: float = 1.4) -> Points:
    """`p` with what is `height` over the ground `top` px to the right, less the lower it is."""
    up = np.clip((GROUND - p[:, 1]) / height, 0, 1.6)
    return p + np.stack([top * up**curve, np.zeros(len(p))], 1)


def pulled(
    p: Points, at: tuple[float, float], by: tuple[float, float], reach: float
) -> Points:
    """`p` with the skin at `at` drawn `by` px, less the further it is, none of it `reach` px off."""
    far = np.hypot(p[:, 0] - at[0], p[:, 1] - at[1]) / reach
    share = np.where(far < 1, (1 - far**2) ** 2, 0)
    return p + share[:, None] * np.array(by, float)


def spun(p: Points, deg: float, about: tuple[float, float], long: float = 1) -> Points:
    """`p` turned `deg` about `about`, `long` times as far from it across."""
    d = p - np.array(about, float)
    d[:, 0] *= long
    a = np.radians(deg)
    return np.array(about, float) + np.stack(
        [
            d[:, 0] * np.cos(a) - d[:, 1] * np.sin(a),
            d[:, 0] * np.sin(a) + d[:, 1] * np.cos(a),
        ],
        1,
    )


def shut(pic: Pic, s: Skin, lids: Sequence[tuple[float, float, int]]) -> Pic:
    """`pic`, the pose `s` was taken from, with its eyes shut: skin over them and
    under it a lash as thick as its outline, (middle x, y, squares across) an
    eye, its ends turned up."""
    out = pic.copy()
    held = (
        cv2.dilate((s.eyes[..., 3] > 0).astype(np.uint8), np.ones((9, 9), np.uint8)) > 0
    )
    held &= s.solid
    out[held, :3] = s.fill[held, :3]
    out[held, 3] = 1
    g = s.dot
    for x, y, n in lids:
        left, top = round(x - n * g / 2), round(y)
        for i in range(n):
            up = 1 if i in (0, n - 1) else 0
            out[
                top - up * g : top + (s.rim - up) * g, left + i * g : left + i * g + g
            ] = (*s.ink, 1)
    return out


# ---- the drops: a body with a tip (slime, goldSlime, magmaSlime)

# the points of a drop's rim from each of its places to the next: tip, notch
# behind it, right end, off the ground right and left, left end
DROP = (4, 8, 4, 7, 4, 14)
# how much of the tip each point of that rim is, those within it none
TIP = {
    0: 1,
    1: 0.9,
    2: 0.7,
    3: 0.45,
    4: 0.2,
    40: 0.95,
    39: 0.7,
    38: 0.45,
    37: 0.22,
    36: 0.08,
}


# ...and of the tail an attack trails
TAIL = {9: 0.25, 10: 0.55, 11: 0.85, 12: 1, 13: 1, 14: 0.8, 15: 0.45, 16: 0.15}


def bent(
    p: Points, some: dict[int, float], root: Points, deg: float, long: float = 1
) -> Points:
    """`p` with the points of `some` turned `deg` about `root` and `long` times as far from it, each by its share."""
    share = np.zeros(len(p))
    share[list(some)] = list(some.values())
    d = p - root
    a = np.radians(deg) * share
    k = 1 + (long - 1) * share
    out = np.stack(
        [
            d[:, 0] * np.cos(a) - d[:, 1] * np.sin(a),
            d[:, 0] * np.sin(a) + d[:, 1] * np.cos(a),
        ],
        1,
    )
    return root + out * k[:, None]


def tipped(p: Points, deg: float, long: float = 1) -> Points:
    """A drop's points with its tip curled `deg` to the right (under 0 to the
    hero) and `long` times as long."""
    return bent(p, TIP, (p[4] + p[37]) / 2, deg, long)


def topped(p: Points, deg: float, high: float) -> Points:
    """`tipped`, and as long as puts its top `high` px over the ground."""
    some = [tipped(p, deg, long) for long in np.arange(0.7, 1.4, 0.005)]
    return min(some, key=lambda q: abs(GROUND - q[:, 1].min() - high))


def height(pic: Pic) -> int:
    return GROUND - int(np.where((pic[..., 3] > 0.5).any(axis=1))[0].min())


def stood(
    s: Skin, p: Points, deg: float, high: float, least: float, most: float, **how
) -> Pic:
    """`s` drawn to `p` with its tip curled `deg`, its top as near `high` px
    over the ground as its squares let it, from `least` to `most`: a tip loses
    some of its length to its smoothing, so it is drawn again a little longer
    or shorter till it is."""
    best, miss = None, float("inf")
    for by in sorted(range(-2 * s.dot, 2 * s.dot), key=abs):
        pic = drawn(s, topped(p, deg, high - s.dot + by), **how)
        top = height(pic)
        off = abs(top - high) + (0 if least <= top <= most else CANVAS)
        if off < miss:
            best, miss = pic, off
        if miss <= s.dot / 2:
            break
    return best


def tailed(p: Points, deg: float, long: float = 1) -> Points:
    """A drop's points with its tail turned `deg` (under 0 up)."""
    return bent(p, TAIL, (p[8] + p[17]) / 2, deg, long)


def planted(p: Points, left: float, off: float, near: float = 60) -> Points:
    """`p` with its underside (what is within `near` px of the ground) from
    column `left` on let down onto it, `off` px over it (its outline), over 60
    px there: the front of it is off the ground. Its far end stays round."""
    share = np.clip((p[:, 0] - left) / 60, 0, 1) * (p[:, 0] < p[:, 0].max() - 22)
    share *= p[:, 1] > GROUND - near
    return p + np.stack([np.zeros(len(p)), (GROUND - off - p[:, 1]) * share], 1)


def landed(p: Points, off: float) -> Points:
    """A drop's points come down flat: the middle of its underside, and all that is as low, `off` px over the ground."""
    out = p + (0, GROUND - off - np.median(p[16:23, 1]))
    low = out[:, 1] > GROUND - off - 16
    out[low, 1] = GROUND - off
    # its chin stays round
    out[[25, 26], 1] = np.minimum(out[[25, 26], 1], GROUND - off - 10)
    return out


# ...and of how high its tip is rooted: the crown before it climbs to it in one line
ROOT = {33: 0.12, 34: 0.27, 35: 0.43, 36: 0.6, 37: 0.76, 38: 0.9, 39: 1, 40: 1, 0: 1, 1: 1, 2: 1, 3: 1, 4: 0.95, 5: 0.6, 6: 0.25}  # fmt: skip


def reared(p: Points, up: float) -> Points:
    """A drop's points with its tip rooted `up` px higher."""
    out = p.copy()
    out[list(ROOT), 1] -= up * np.array(list(ROOT.values()))
    return out


def soled(s: Skin) -> Skin:
    """`s` without the lines drawn along its underside, that a sole pulled flat would tear to bits."""
    far = np.ones((CANVAS, CANVAS), np.uint8)
    cv2.polylines(far, [s.loop[14:25].round().astype(np.int32)], False, 0)
    near = cv2.distanceTransform(far, cv2.DIST_L2, 5) < 2.5 * s.dot
    return replace(s, fill=spread(s.fill, s.solid & ~near))


def drops(
    k: dict[str, Skin],
    poses: dict[str, Pic],
    lids: Sequence[tuple[float, float, int]],
    beads: Sequence[Poly] = (),
    level: bool = True,
    firm: float = 0.8,
) -> dict[str, Pic]:
    """A drop's cuts. Its weight goes first and its tip comes after: up while
    the body sinks, back while it leaps, over the front once it has landed.
    With `beads` (what it sheds as it strikes) its attack is a leap still in
    the air, and it comes down after it. `level`: the crown of its attack is,
    so its leap is less turned and its tip rooted higher, or both lie flat
    along the top of the cell."""
    idle, low, charge, attack, hurt = (
        k[n] for n in ("idle", "idle2", "charge", "attack", "hurt")
    )
    off = idle.dot * idle.rim
    out = {}

    # a breath: the body goes and the tip leans after it, its top never back
    # on its way. A pose's outline is as thick as this and no less, or it
    # would thin and thicken all along
    tall, short = height(poses["idle"]), height(poses["idle2"])
    for name, of, body, wide, deg, top in (
        ("idle01", idle, 0.3, 0.02, -8, 0.15),
        ("idle1", idle, 0.5, 0.03, -13, 0.5),
        ("idle12", low, 0.85, 0.015, -8, 0.85),
        ("idle23", low, 0.75, -0.015, 9, 0.9),
        ("idle3", low, 0.5, -0.025, 15, 0.6),
        ("idle30", idle, 0.15, -0.015, 7, 0.2),
    ):
        p = mixed((idle, 1 - body), (low, body))
        if wide > 0:
            # let down onto its foot
            p = bellied(p, lambda up, wide=wide: 1 + wide * np.exp(-up / 60))
        else:
            p = bellied(
                p,
                lambda up, wide=wide: 1 + wide * np.exp(-((up - 60) ** 2) / 2500),
            )
        out[name] = stood(
            replace(of, corner=firm), p, deg, tall + (short - tall) * top, short, tall
        )

    p = bowed(pressed(idle.points, 0.98), -34)
    out["ready"] = drawn(idle, tipped(p, 16))
    p = bowed(pressed(idle.points, 0.84), -40)
    out["ready2"] = drawn(idle, tipped(p, -12), size=(1, 0.95))
    p = bowed(pressed(idle.points, 0.91), -38)
    out["ready3"] = drawn(idle, tipped(p, 4), size=(1, 0.98))

    p = bowed(mixed((idle, 0.45), (charge, 0.55)), 20)
    out["draw"] = drawn(idle, tipped(p, -24, 1.05))
    p = bowed(mixed((idle, 0.15), (charge, 0.85)), 10)
    out["draw2"] = drawn(charge, tipped(p, -14, 1.04))
    p = bowed(pressed(charge.points, 0.91, 1.03), 15)
    out["coil2"] = drawn(charge, tipped(p, -5), size=(1.02, 0.93))
    p = bowed(pressed(charge.points, 0.82, 1.06), 28)
    out["coil"] = drawn(charge, tipped(p, 6), size=(1.04, 0.86))

    p = mixed((charge, 0.55), (attack, 0.45))
    if level:
        # its brow forward and its chin off the ground
        p = pulled(pulled(p, (185, 430), (-17, -10), 190), (215, 520), (-10, -26), 130)
        p = tipped(reared(planted(p, 270, off), 16), -4, 1.1)
        # its shade's edge (where a kind tells it) one slope up to its back
        shade = len(attack.loop) + 2
        p[shade : shade + 2] += np.array([(0, 10), (0, -12)])[: len(p) - shade]
    else:
        p = tipped(planted(pulled(p, (185, 430), (-24, -34), 230), 270, off), 14, 1.15)
    out["push"] = drawn(charge, p)
    up = tipped(
        reared(spun(attack.points, 4, (430, 545), 1.04), 20) + (0, 3), -10, 1.05
    )
    if level:
        out["lunge"] = drawn(attack, up, turn=4, grounded=False)
    else:
        p = tipped(spun(attack.points, 10, (430, 545)), -2, 0.95)
        out["lunge"] = drawn(attack, p, turn=10, grounded=False)
    if beads:
        shed = tidied(cut(poses["attack"], *beads), 200)
        p = spun(attack.points, -4, (430, 545), 1.1) + (28, -10)
        out["swing"] = drawn(
            attack, tipped(p, 6 if level else 16, 1.12), turn=-4, grounded=False
        )
        # its beads just off its tail
        p = spun(attack.points, -1, (430, 545), 1.03) + (8, -3)
        out["swing2"] = over(
            moved(shed, by=(-14, 4)),
            drawn(attack, tipped(p, 3 if level else 6, 1.04), turn=-1, grounded=False),
        )
        p = tailed(spun(attack.points, -13, (430, 545)), -22, 0.95)
        p = pressed(p, 0.88, 1.03, 330) + (19, 0)
        p = landed(p, off)
        out["follow"] = over(
            moved(shed, by=(5, -20)),
            drawn(
                soled(attack) if level else attack,
                tipped(p, -30, 1.1),
                turn=-6,
                size=(1, 0.95),
                face=(0, -5),
            ),
        )
    else:
        p = spun(attack.points, -11, (235, 548), 1.02)
        out["swing"] = drawn(attack, tipped(p, 14), turn=-11)
        p = spun(attack.points, -3, (235, 548))
        out["swing2"] = drawn(attack, tipped(p, 6), turn=-3)
        p = pressed(attack.points, 0.8, 1.04, 300)
        out["follow"] = drawn(attack, tipped(p, -36, 1.15), size=(1, 0.85))
    p = pressed(mixed((attack, 0.42), (idle, 0.58)), 0.94, 1)
    # its foot is down again
    p[12:27, 1] = pressed(idle.points, 0.94)[12:27, 1]
    out["recover"] = drawn(idle, tipped(p, -30))
    p = pressed(idle.points, 0.88)
    out["settle"] = drawn(idle, tipped(p, 20), size=(1, 0.94))

    p = pressed(low.points, 0.7, 1.12)
    out["gather"] = drawn(low, tipped(p, 10, 0.95), size=(1.04, 0.78))
    # its back swells before its tip is up
    p = pressed(low.points, 0.73, 1.09)
    p = bellied(p, lambda up: 1 + 0.03 * np.exp(-((up - 90) ** 2) / 1800))
    squat = height(out["gather"])
    out["gather2"] = stood(
        low, p, -4, squat + low.dot, squat + 2, squat + 9, size=(1.03, 0.83)
    )
    p = pressed(low.points, 0.87, 1.04)
    out["uncurl"] = drawn(low, tipped(p, -16, 1.05), size=(1, 0.92))
    p = pressed(mixed((low, 0.3), (idle, 0.7)), 0.97, 1.01)
    out["uncurl2"] = stood(idle, p, 10, tall * 0.95, 0, tall, size=(1, 0.98))

    p = bowed(hurt.points, 66)
    p = pulled(p, (215, 530), (-30, 4), 100)
    out["flung"] = drawn(hurt, tipped(p, -30, 1.08), face=(8, 0))
    p = bowed(mixed((hurt, 0.5), (idle, 0.5)), -30)
    out["reel"] = drawn(idle, tipped(p, 30))
    p = bowed(pressed(idle.points, 1.03, 0.97), 14)
    out["steady"] = drawn(idle, tipped(p, -16))
    p = bowed(pressed(idle.points, 0.985, 1.01), -8)
    out["steady2"] = stood(idle, p, 9, tall - 2, 0, tall)
    out["blink"] = shut(poses["idle"], idle, lids)
    return out


def rested(k: dict[str, Skin], low: float, tip: float = -8) -> dict[str, Pic]:
    """The half ways of a drop's received frames (`k`: ready, ready2 and
    gather): between the two it is set on the hero in, and its panting, `low`
    times as high as the gather with its tip `tip` degrees on."""
    up, down, squat = (k[n] for n in ("ready", "ready2", "gather"))
    p = pressed(squat.points, low, 1.03)
    return {
        "ready3": drawn(down, mixed((up, 0.5), (down, 0.5))),
        "gather2": drawn(squat, tipped(p, tip), size=(1.02, low)),
    }
