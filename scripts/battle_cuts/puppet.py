"""What the club wielders' cuts share: parts that keep an outline of their own
where they were cut, joints put through several turns in one resample, legs
that stay on the ground under hips that move."""

from __future__ import annotations

from collections.abc import Sequence

import cv2
import numpy as np

from .rig import (
    CANVAS,
    Pic,
    Point,
    Poly,
    area,
    cut,
    empty,
    outlined,
    over,
    painted,
    sampled,
    tidied,
)

# the outline's colour in these sheets
INK = (3, 3, 14)

type Step = tuple[float, Point, Point]


def behind(pic: Pic, poly: Poly, colour: Sequence[float]) -> Pic:
    """`pic` over `poly` filled flat with an outline: the body where a part of it was cut away."""
    return over(outlined(painted(empty(), poly, colour), width=5, colour=INK), pic)


def turned(pic: Pic, *steps: Step) -> Pic:
    """`pic` put through `steps` in turn, each (degrees, about, by), in one resample."""
    at = np.eye(3)
    for deg, about, by in steps:
        c, s = np.cos(np.radians(deg)), np.sin(np.radians(deg))
        x, y = about
        at = (
            np.array(
                [
                    [c, -s, x + by[0] - c * x + s * y],
                    [s, c, y + by[1] - s * x - c * y],
                    [0, 0, 1],
                ]
            )
            @ at
        )
    pre = pic.copy()
    pre[..., :3] *= pre[..., 3:]
    out = cv2.warpAffine(pre, at[:2], (CANVAS, CANVAS), flags=cv2.INTER_LINEAR)
    out[..., :3] /= np.maximum(out[..., 3:], 1e-4)
    return out


def bent(
    pic: Pic,
    by: Point,
    foot: Point = (0, 0),
    knee: float = 0,
    top: float = 480,
    sole: float = 525,
) -> Pic:
    """A leg whose hip (row `top`) goes `by` and whose foot (under row `sole`) goes `foot`, what is between a share of each; the knee goes `knee` px to the right besides."""
    rows = np.arange(CANVAS, dtype=np.float64)

    def share(y: np.ndarray) -> np.ndarray:
        return np.clip((sole - y) / (sole - top), 0, 1.4)

    from_row = np.interp(rows, rows + foot[1] + (by[1] - foot[1]) * share(rows), rows)
    at = share(from_row)
    dx = foot[0] + (by[0] - foot[0]) * at + knee * np.sin(np.pi * np.clip(at, 0, 1))
    x = np.arange(CANVAS, dtype=np.float64)[None, :]
    return sampled(
        pic,
        np.repeat(x, CANVAS, 0) - dx[:, None],
        np.repeat(from_row[:, None], CANVAS, 1),
    )


def sealed(pic: Pic, reach: int = 3, hole: int = 150) -> Pic:
    """`pic` with the slits between its parts, under twice `reach` wide, inked shut, and what they leave of a gap if it is under `hole` px."""
    solid = (pic[..., 3] > 0.5).astype(np.uint8)
    disc = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * reach + 1,) * 2)
    shut = cv2.morphologyEx(solid, cv2.MORPH_CLOSE, disc) > 0
    n, labels, stats, _ = cv2.connectedComponentsWithStats(
        (~shut).astype(np.uint8), connectivity=4
    )
    shut |= np.isin(
        labels, [i for i in range(1, n) if stats[i, cv2.CC_STAT_AREA] < hole]
    )
    ink = empty()
    ink[shut] = [*(c / 255 for c in INK), 1]
    return over(ink, pic)


def cleared(pic: Pic, *polys: Poly, by: int = 3) -> Pic:
    """`pic` without what is in `polys` or `by` px from them: no line of a part's rim stays behind on what it was cut from."""
    disc = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * by + 1,) * 2)
    out = pic.copy()
    out[..., 3] *= cv2.dilate(area(*polys).astype(np.uint8), disc) == 0
    return out


def lifted(pic: Pic, poly: Poly, line: int = 12) -> tuple[Pic, Pic]:
    """What of `pic` is in `poly`, with the drawn line beside it (under `line` px), and the rest, which keeps that line too: neither needs a new one."""
    wide, close, thin = (
        cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (d, d))
        for d in (2 * line + 1, 5, 9)
    )
    inside = area(poly)
    beside = cv2.dilate(inside.astype(np.uint8), wide) > 0
    dark = pic[..., :3] @ np.float32([0.299, 0.587, 0.114]) < 28 / 255
    solid = pic[..., 3] > 0.5
    own = (inside | (beside & dark & solid)).astype(np.uint8)
    out = []
    for at in (cv2.morphologyEx(own, cv2.MORPH_CLOSE, close), ~inside & solid):
        # the ends of lines that go on along the other one are left out
        whole = cv2.morphologyEx(at.astype(np.uint8), cv2.MORPH_OPEN, thin)
        ends = (at > 0) & (whole == 0) & beside & ~inside
        piece = pic.copy()
        piece[..., 3] *= (at > 0) & ~ends
        out.append(tidied(piece, 300))
    return out[0], out[1]


def rimmed(pic: Pic, poly: Poly, width: int = 10) -> Pic:
    """`pic` with a line drawn round the outside of it within `poly`, where what it stood in was cut away."""
    solid = (pic[..., 3] > 0.5).astype(np.uint8)
    disc = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * width + 1,) * 2)
    ink = empty()
    ink[(cv2.dilate(solid, disc) > 0) & area(poly)] = [*(c / 255 for c in INK), 1]
    return over(ink, pic)


def part(pic: Pic, *polys: Poly, least: int = 300) -> Pic:
    return outlined(tidied(cut(pic, *polys), least), width=4, colour=INK)
