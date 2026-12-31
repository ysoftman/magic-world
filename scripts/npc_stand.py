"""What npc-stand-sheets.py and npc_stand_side.py share: a keeper by the px of his
sheet (`Keeper`), and his stand with what is done to it (`Stand`).

A point is in px of the canvas of the battle's cuts (battle_cuts/rig.py), where
he stands on FEET as large as his first sheet has him.
"""

from __future__ import annotations

from collections.abc import Callable, Sequence
from dataclasses import dataclass

import cv2
import numpy as np
from battle_cuts.rig import (
    CANVAS,
    FEET,
    Pic,
    Point,
    Poly,
    area,
    cut,
    moved,
    over,
    sampled,
    tidied,
    without,
)
from walk_cells import SRC, inked

type Box = tuple[int, int, int, int]


def laid(under: Pic, of: Pic, *polys: Poly) -> Pic:
    """`under` with `polys` of it as `of` has them, what is empty there too."""
    out, there = under.copy(), area(*polys)
    out[there] = of[there]
    return out


def ring(middle: Point, wide: float, high: float) -> Poly:
    """A round about `middle`, `wide` and `high` px from it."""
    turns = np.linspace(0, 2 * np.pi, 24, endpoint=False)
    points = np.c_[middle[0] + wide * np.cos(turns), middle[1] + high * np.sin(turns)]
    return points.ravel().tolist()


def square(box: Box) -> Poly:
    x0, y0, x1, y1 = box
    return [x0, y0, x1, y0, x1, y1, x0, y1]


def apart(a: Pic, b: Pic, box: Box, by: float = 0.13, grow: int = 9) -> np.ndarray:
    """Where in `box` two pictures of one face differ, with the px round it."""
    x0, y0, x1, y1 = box
    here = np.zeros((CANVAS, CANVAS), np.uint8)
    differ = np.abs(a[..., :3] - b[..., :3]).max(axis=2) > by
    here[y0:y1, x0:x1] = differ[y0:y1, x0:x1]
    here = cv2.morphologyEx(here, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    here = cv2.dilate(here, np.ones((grow, grow), np.uint8))
    here = cv2.morphologyEx(here, cv2.MORPH_CLOSE, np.ones((15, 15), np.uint8))
    out = np.zeros_like(here)
    out[y0:y1, x0:x1] = here[y0:y1, x0:x1]
    return (out > 0) & (a[..., 3] > 0.9) & (b[..., 3] > 0.9)


def largest(mask: np.ndarray, by: int) -> np.ndarray:
    n, labels, stats, _ = cv2.connectedComponentsWithStats(
        mask.astype(np.uint8), connectivity=8
    )
    return (
        labels == 1 + int(np.argmax(stats[1:, by]))
        if n > 1
        else np.zeros_like(mask, bool)
    )


@dataclass(frozen=True)
class Trunk:
    """What sinks as a keeper breathes out, by the rows of the canvas."""

    neck: int
    waist: int
    # from here down nothing does
    low: int
    # what stands on the ground by itself, over and under the hand, and the hand
    rod: Sequence[Poly] = ()
    grip: Poly = ()
    # the row the shaft is as behind the hand, if not the last over it
    shaft: int = 0


@dataclass(frozen=True)
class Keeper:
    size: float
    at: Point
    off: dict[int, Point]
    eyes: tuple[Box, Box]
    mouth: Box
    trunk: Trunk
    # from behind: the point of the walk's cell that he stands on, and his trunk
    feet: tuple[int, int]
    behind: Trunk
    act: Callable[[Stand], dict[str, Pic]]
    blink: tuple[int, int] = (0, 0)
    talk: tuple[int, int] = (0, 0)
    # what the stand has on it that is none of its own
    crumbs: Sequence[Poly] = ()


class Stand:
    """What one keeper's sheet is put together from."""

    def __init__(self, who: str, how: Keeper, pack: dict, came: dict[str, Pic]) -> None:
        self.who, self.how = who, how
        self.clean = (lambda p: p) if who == "hunter" else inked
        self.idle = tidied(without(self.clean(came["idle"]), *how.crumbs))
        self.talk = self.clean(moved(came["talk"], by=how.talk))
        self.shut = self.clean(moved(came["blink"], by=how.blink))
        self.came: dict[int, Pic] = {}
        self.raw: dict[int, Pic] = {}
        ys, _ = np.where(self.idle[..., 3] > 0.5)
        self.top, self.tall = int(ys.min()), int(ys.max()) + 1 - int(ys.min())
        # an art px as it was asked for, 73 to its height
        self.px = self.tall / 73
        file = SRC / f"npc-{who}-motion-1.png"
        if file.exists():
            sheet = pack["load"](file, 1)
            high, wide = sheet.shape[0] // 2, sheet.shape[1] // 4
            for n in range(8):
                y, x = n // 4 * high, n % 4 * wide
                self.raw[n] = sheet[y : y + high, x : x + wide]
                self.came[n] = self.clean(self.place(n))

    def place(self, n: int) -> Pic:
        """The cell `n` that came, as it came, its head on the stand's."""
        (x, y), (dx, dy) = self.how.at, self.how.off.get(n, (0, 0))
        return placed(self.raw[n], self.how.size, (x + dx, y + dy))

    # ---- the face

    def eyed(self, pic: Pic, of: Pic) -> Pic:
        out = pic.copy()
        for box in self.how.eyes:
            k = apart(pic, of, box)
            out[k] = of[k]
        return out

    def mouthed(self, pic: Pic, of: Pic) -> Pic:
        out, k = pic.copy(), apart(pic, of, self.how.mouth)
        out[k] = of[k]
        return out

    def half(self, pic: Pic) -> Pic:
        """The lids half down: the shut eye's lash halfway up the open one, the
        lid's skin over it and the open eye under it."""
        out, shut = pic.copy(), self.shut
        first = self.how.eyes[0]
        up = round((0.05 if first[3] - first[1] > 60 else 0.037) * self.tall)
        for box in self.how.eyes:
            x0, y0, x1, y1 = box
            k = apart(pic, shut, box)
            dark = np.zeros_like(k)
            low = y0 + round((y1 - y0) * 0.42)
            dark[low:y1, x0:x1] = shut[low:y1, x0:x1, :3].max(axis=2) < 0.31
            lash = largest(dark, cv2.CC_STAT_WIDTH)
            if not lash.any():
                continue
            # of the widest dark thing the rows that are wide: the face's outline may hang on it
            wide = lash.sum(axis=1)
            u = v = int(wide.argmax())
            while wide[u - 1] >= 0.35 * wide.max():
                u -= 1
            while wide[v + 1] >= 0.35 * wide.max():
                v += 1
            lash[:u] = lash[v + 1 :] = False
            cols = np.where(lash.any(axis=0))[0]
            for x in range(x0, x1):
                own = np.where(lash[:, cols[np.abs(cols - x).argmin()]])[0]
                rows = np.where(k[:, x])[0]
                rows = rows[rows <= own.min() - up]
                out[rows, x] = shut[rows, x]
            yy, xx = np.where(lash)
            out[yy - up, xx] = shut[yy, xx]
        return out

    def small(self, pic: Pic) -> Pic:
        """The open mouth pressed to half its height, on a face that has it shut."""
        k = apart(self.idle, self.talk, self.how.mouth)
        differ = np.abs(self.talk[..., :3] - self.idle[..., :3]).max(axis=2) > 0.18
        differ = cv2.morphologyEx(
            (differ & k).astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)
        )
        lips = largest(differ, cv2.CC_STAT_AREA)
        yy, xx = np.where(lips)
        box = (xx.min(), yy.min(), xx.max() + 1, yy.max() + 1)
        mouth = self.talk.copy()
        mouth[..., 3] *= lips
        about = ((box[0] + box[2]) / 2, box[1] + (box[3] - box[1]) * 0.33)
        return over(pic, moved(mouth, about=about, size=(1, 0.52)))

    # ---- the body

    def sunk(
        self, pic: Pic, head: float, chest: float, how: Trunk | None = None
    ) -> Pic:
        """`pic` with the head `head` px down and the shoulders `chest`, the feet
        where they are. What stands on the ground by itself stays: behind the
        hand, which slides on it, it runs on."""
        how, foot = how or self.how.trunk, FEET[1]
        old = [self.top, how.neck - 6, how.neck + 10, how.waist, how.low, foot]
        down = [head, head, chest or head * 0.8, chest * 0.92, 0, 0]
        y, x = np.mgrid[0:CANVAS, 0:CANVAS].astype(np.float64)
        rows = np.arange(CANVAS, dtype=np.float64)
        new = [a + b for a, b in zip(old, down, strict=True)]
        source = np.interp(rows, new, old)
        source = np.where(
            rows < new[0], rows - head, np.where(rows > foot, rows, source)
        )

        def go(p: Pic) -> Pic:
            return sampled(p, x, source[y.astype(int)])

        if not how.rod:
            return go(pic)
        rod = cut(pic, *how.rod)
        hand = cut(without(pic, *how.rod), how.grip)
        # behind the hand the shaft runs on, and behind the shaft the hair
        rows_in = np.where(area(how.grip).any(axis=1))[0]
        h0, h1 = int(rows_in.min()), int(rows_in.max())
        rest = under_edge(pic, area(*how.rod))
        # the shaft's own rim beside the hand goes, where no body is behind it
        if (outside := int(min(how.grip[::2]))) < FEET[0]:
            rest[h0 : h1 + 1, :outside] = 0
        behind, plain = rod.copy(), how.shaft or h0 - 3
        top, end = (
            float(np.where(rod[r, :, 3] > 0.5)[0].mean()) for r in (h0 - 3, h1 + 3)
        )
        run = largest(rod[plain : plain + 1, :, 3] > 0.5, cv2.CC_STAT_AREA)[0]
        own = float(np.where(run)[0].mean())
        for r in range(h0 - 2, h1 + 3):
            dx = top - own + (end - top) * (r - h0 + 3) / (h1 - h0 + 6)
            behind[r] = np.roll(rod[plain] * run[:, None], round(dx), axis=0)
        return over(go(rest), behind, rod, go(hand))


def under_edge(pic: Pic, gone: np.ndarray, wide: int = 14) -> Pic:
    """`pic` without what is `gone` of it, and what touches that on its right
    run on `wide` px under it."""
    out = pic.copy()
    out[gone] = 0
    for r in np.where(gone.any(axis=1))[0]:
        last = int(np.where(gone[r])[0].max())
        if pic[r, last, 3] > 0.5 and pic[r, last + 1, 3] > 0.5:
            out[r, last + 1 - wide : last + 1] = pic[r, last + 1]
    return out


def placed(cell: np.ndarray, size: float, at: Point) -> Pic:
    """A cell made `size` as large, its corner at `at`."""
    pre = cell.copy()
    pre[..., :3] *= pre[..., 3:]
    out = cv2.warpAffine(
        pre,
        np.float32([[size, 0, at[0]], [0, size, at[1]]]),
        (CANVAS, CANVAS),
        flags=cv2.INTER_LINEAR,
    )
    out[..., :3] /= np.maximum(out[..., 3:], 1e-4)
    return out
