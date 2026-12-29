"""The full sheets of the NPCs who stand (src/npcMotion.ts), put together from
their first four frames and the cells that came to fill them out.

    ~/.local/share/mise/installs/python/3.14/bin/python3 -I scripts/npc-stand-sheets.py [folder] [--only id,...]

reads   art-src/sheets/npc-<id>.png            4x1: idle, idle2, blink, talk
        art-src/sheets/npc-<id>-motion-1.png   4x2: idle and talk as they were
        sent, six new; HUNTER has none
        art-src/sheets/npc-<id>-walk-back.png  4x2, its fourth cell the stand
writes  npc-<id>-motion.png into folder (art-src/sheets), 7x4 as the card asks
        (docs/sprite-prompts/cards/npcs.js), on the background they came on

Every cell of the first three rows is the first sheet's idle at its own size,
the feet and the head where they were, with what moves laid on it: the eyes and
the mouth of its blink and its talk, and an arm of a cell that came. Of the
cells that came nothing else is used, nor the two that were sent.

What came wrong, and what there was none of:

  GUARD       the second gesture came with three arms: it is the first's, its
              forearm turned.
  ARENA       the same gesture came with the other hand: it is that hand turned
              left to right, under the other side of the cloak.
  BLACKSMITH  the hammer over his palm came with the hands changed over: the
              arms are laid as they came, the glove taken off the one that
              holds the hammer and the palm his glove of another cell.
  PEDDLER     the green behind his bottle was in its glass, now the glass's own.
  HUNTER      refused: his arm and his bow are turned out of his own four. None
              has fingers that reach the string, so his act is not the card's:
              he leans the bow over, looks at it, looks up and lets it back.

The five from the side are empty for all: none has come. What stands on the
ground (ELDER's staff, GUARD's spear, HUNTER's bow) stays there as they breathe.
"""

from __future__ import annotations

import sys
from collections.abc import Callable, Sequence
from dataclasses import dataclass
from pathlib import Path

import cv2
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.dont_write_bytecode = True

from battle_cuts.rig import (
    CANVAS,
    FEET,
    Pic,
    Point,
    Poly,
    area,
    curled,
    cut,
    empty,
    moved,
    outlined,
    over,
    sampled,
    tidied,
    without,
)
from walk_cells import GREEN, INK, SRC, cuts_script, inked, saved
from walk_people import cells

type Box = tuple[int, int, int, int]
ROWS = (
    ("idle", "fall", "idle2", "rise", "blinkHalf", "blink", "blink2"),
    ("talkUp", "talk", "talkShut", "talkSmall", "talkBlink", "talk2", "talk2Shut"),
    ("act0", "act1", "act2", "act3", "act4", "act5", "act6"),
    ("side", "side2", "sideBlink", "sideTalk", "sideShut", "back", "back2"),
)
MAGENTA = (255, 0, 255)
# a cell, and in it the ground
WIDE, HIGH, GROUND = 460, 480, 470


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

    def __init__(
        self, who: str, pack: dict, poses: Callable[[str], dict[str, Pic]]
    ) -> None:
        self.who, self.how = who, KEEPERS[who]
        how = self.how
        came = poses(who)
        self.clean = (lambda p: p) if who == "hunter" else inked
        self.idle = tidied(without(self.clean(came["idle"]), *how.crumbs))
        self.talk = self.clean(moved(came["talk"], by=how.talk))
        self.shut = self.clean(moved(came["blink"], by=how.blink))
        self.came: dict[int, Pic] = {}
        self.raw: dict[int, Pic] = {}
        ys, _ = np.where(self.idle[..., 3] > 0.5)
        self.top, self.tall = int(ys.min()), int(ys.max()) + 1 - int(ys.min())
        # an art px of the card's, 73 to its height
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


def behind(s: Stand, pack: dict) -> dict[str, Pic]:
    """The two from behind: the stand of the walk's sheet, as tall as he is
    from the front, and what it is breathed out."""
    clean = purged if s.who == "hunter" else inked
    pic = cells(pack, f"npc-{s.who}-walk-back.png", clean, s.how.feet)[4]
    if s.who == "elder":
        # his staff ends 38 px over the ground, and stands on it from the front
        x, y = FEET[0] - s.how.feet[0], FEET[1] - s.how.feet[1]
        end = square((x + 210, y + 310, x + 240, y + 345))
        shaft = square((x + 210, y + 270, x + 240, y + 312))
        more = moved(cut(pic, shaft), by=(0, 38))
        pic = over(without(pic, end), more, moved(cut(pic, end), by=(0, 38)))
    ys, _ = np.where(pic[..., 3] > 0.5)
    size = s.tall / (int(ys.max()) + 1 - int(ys.min()))
    pic = moved(
        pic,
        about=(FEET[0], int(ys.max()) + 1),
        size=(size, size),
        by=(0, FEET[1] - int(ys.max()) - 1),
    )
    head, chest = 0.027 * s.tall, 0.041 * s.tall
    return {"back": pic, "back2": s.sunk(pic, head, chest, s.how.behind)}


def purged(pic: Pic) -> Pic:
    """`pic` with what its sheet's magenta left inside it in the outline's black."""
    out = pic.copy()
    r, g, b = (pic[..., i] for i in range(3))
    out[(np.minimum(r, b) > g + 0.1) & (pic[..., 3] > 0), :3] = INK
    return out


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


def swung(
    under: Pic,
    of: Pic,
    arm: Poly,
    deg: float,
    root: Point,
    reach: float,
    by: Point = (0, 0),
) -> Pic:
    """`of`'s `arm` over `under`, turned `deg` at `reach` px from its shoulder and less the nearer."""
    return over(under, moved(curled(cut(of, arm), deg, root, reach), by=by))


def breath(s: Stand) -> dict[str, Pic]:
    """The first row: the shoulders 2, 3 and 1 art px down, the head 1, 2 and 1."""
    head, chest = 0.027 * s.tall, 0.041 * s.tall
    blink = s.eyed(s.idle, s.shut)
    return {
        "idle": s.idle,
        "fall": s.sunk(s.idle, head * 0.66, chest * 0.66),
        "idle2": s.sunk(s.idle, head, chest),
        "rise": s.sunk(s.idle, head * 0.36, chest * 0.36),
        "blinkHalf": s.half(s.idle),
        "blink": blink,
        "blink2": s.sunk(blink, head, chest),
    }


def talking(s: Stand, up: Pic, first: Pic, second: Pic) -> dict[str, Pic]:
    """The second row of the three arms on the stand: `up` on its way, the first gesture's and the second's."""
    return {
        "talkUp": up,
        "talk": s.mouthed(first, s.talk),
        "talkShut": first,
        "talkSmall": s.small(first),
        "talkBlink": s.eyed(first, s.shut),
        "talk2": s.mouthed(second, s.talk),
        "talk2Shut": second,
    }


# ---- ELDER

ELDER_ARM: Poly = [
    384, 392, 402, 374, 418, 362, 440, 366, 440, 330, 510, 320, 510, 500, 430, 500,
    422, 482, 372, 482, 372, 400,
]  # fmt: skip


def elder(s: Stand) -> dict[str, Pic]:
    came, idle = s.came, s.idle
    first = laid(idle, s.talk, ELDER_ARM)
    second = laid(idle, came[3], ELDER_ARM)
    up = laid(idle, came[1], ELDER_ARM)

    def beard(n: int, *poly: float) -> Pic:
        return laid(idle, came[n], ELDER_ARM, poly)

    top = beard(4, 312, 356, 420, 356, 420, 482, 312, 482)
    half = beard(5, 326, 382, 420, 376, 420, 482, 326, 482)
    tip = beard(6, 330, 398, 420, 376, 420, 482, 330, 482)
    # the robe without the arm, for the last two on the way down
    bare = laid(
        without(idle, [424, 386, 444, 382, 490, 440, 490, 500, 404, 500, 404, 440, 424, 440]),
        came[3], [404, 455, 510, 455, 510, 500, 404, 500],
    )  # fmt: skip
    root = (426, 388)
    bent: Poly = [
        398, 396, 418, 366, 440, 366, 470, 420, 466, 470, 444, 490, 418, 488, 404, 470, 384, 472,
        372, 450, 376, 426, 398, 418,
    ]  # fmt: skip
    hanging: Poly = [
        398, 396, 418, 366, 446, 366, 476, 440, 472, 470, 462, 498, 414, 498, 416, 466, 406, 462, 404, 430,
    ]  # fmt: skip
    return talking(s, up, first, second) | {
        "act0": up,
        "act1": top,
        "act2": s.sunk(s.half(half), s.px, 0),
        "act3": s.sunk(s.eyed(tip, s.shut), 3 * s.px, 0),
        "act4": first,
        "act5": swung(bare, came[1], bent, -16, root, 70, by=(0, 6)),
        "act6": swung(bare, idle, hanging, 12, root, 90, by=(0, -2)),
    }


# ---- SHOP

SHOP_ARM: Poly = [
    344, 364, 366, 354, 396, 362, 410, 326, 450, 326, 450, 462, 400, 470, 366, 476,
    352, 440, 358, 410, 344, 400,
]  # fmt: skip


def shop(s: Stand) -> dict[str, Pic]:
    came, idle = s.came, s.idle
    waist: Poly = [310, 396, 400, 396, 400, 448, 310, 448]
    up = laid(idle, came[1], SHOP_ARM, waist)
    first = laid(idle, s.talk, SHOP_ARM)
    second = laid(idle, came[3], SHOP_ARM)

    beside: Poly = [372, 324, 452, 324, 452, 400, 372, 400]

    def waves(n: int) -> Pic:
        return s.mouthed(laid(idle, came[n], SHOP_ARM, beside), came[n])

    upright, right, again = waves(4), waves(5), waves(6)
    # none came tipped the other way: the upright one, turned at the wrist
    palm: Poly = [
        378, 342, 390, 341, 396, 350, 399, 334, 405, 327, 418, 325, 431, 332, 435, 344,
        434, 364, 424, 379, 411, 385, 398, 384, 386, 375, 380, 362,
    ]  # fmt: skip
    left = over(
        laid(upright, idle, palm),
        moved(cut(upright, palm), -24, about=(404, 384), by=(0, 1)),
    )
    bare = laid(idle, came[1], [396, 396, 426, 396, 426, 440, 396, 440])
    bare = laid(
        bare,
        came[4],
        [350, 404, 396, 404, 396, 426, 424, 426, 424, 440, 404, 470, 352, 476],
    )
    hanging: Poly = [
        344, 380, 366, 354, 396, 362, 400, 400, 406, 440, 402, 468, 364, 471, 361, 440, 357, 420, 346, 402,
    ]  # fmt: skip
    return talking(s, up, first, second) | {
        "act0": up,
        "act1": upright,
        "act2": right,
        "act3": left,
        "act4": s.eyed(again, s.shut),
        "act5": second,
        "act6": swung(bare, idle, hanging, 14, (372, 386), 76, by=(0, -3)),
    }


# ---- GUARD

GUARD_ARM: Poly = [
    372, 350, 392, 343, 440, 343, 456, 330, 530, 330, 530, 500, 436, 500, 424, 506,
    398, 484, 390, 440, 372, 402,
]  # fmt: skip


def guard(s: Stand) -> dict[str, Pic]:
    came, idle = s.came, s.idle
    up = laid(
        idle, came[1], GUARD_ARM, [356, 404, 410, 404, 410, 470, 380, 474, 356, 462]
    )
    first = laid(idle, s.talk, GUARD_ARM)
    # the second gesture came with a third arm: the first, let down from the elbow
    fore: Poly = [
        400, 410, 410, 396, 420, 388, 427, 384, 430, 372, 437, 358, 444, 344, 462, 344,
        464, 354, 486, 352, 498, 366, 492, 396, 470, 416, 450, 446, 420, 450, 404, 442,
        396, 428,
    ]  # fmt: skip
    elbow: Poly = [412, 380, 520, 330, 520, 442, 412, 442]
    under = laid(idle, without(first, elbow), [372, 412, 520, 412, 520, 500, 372, 500])
    second = over(under, moved(cut(first, fore), 26, about=(408, 425)))
    chest = laid(idle, came[4], GUARD_ARM, [316, 376, 410, 376, 410, 438, 316, 438])
    brow: Poly = [373, 268, 384, 258, 460, 258, 500, 300, 500, 410, 373, 410]
    salute = laid(idle, came[5], GUARD_ARM, brow)
    off = laid(idle, came[6], GUARD_ARM, brow)
    bare = laid(idle, came[5], [392, 398, 480, 398, 480, 500, 424, 506, 398, 484])
    bent: Poly = [
        408, 398, 450, 398, 466, 420, 450, 450, 410, 460, 396, 472, 356, 462, 356, 424, 398, 420,
    ]  # fmt: skip
    hanging: Poly = [
        404,
        404,
        456,
        404,
        462,
        440,
        452,
        496,
        404,
        500,
        392,
        470,
        398,
        440,
    ]
    low = laid(bare, idle, [372, 343, 460, 343, 460, 410, 372, 410])
    return talking(s, up, first, second) | {
        "act0": up,
        "act1": chest,
        "act2": salute,
        "act3": s.sunk(s.half(salute), 2 * s.px, 0),
        "act4": off,
        "act5": swung(low, came[1], bent, -20, (430, 412), 60, by=(2, 8)),
        "act6": swung(low, idle, hanging, 14, (430, 400), 90, by=(0, -4)),
    }


# ---- GAMBLER

GAMBLER_ARM: Poly = [
    314, 408, 350, 404, 374, 410, 386, 398, 432, 398, 432, 470, 426, 482, 442, 502,
    388, 542, 352, 502, 330, 470,
]  # fmt: skip


def gambler(s: Stand) -> dict[str, Pic]:
    came, idle = s.came, s.idle
    up = laid(idle, came[1], GAMBLER_ARM)
    first = laid(idle, s.talk, GAMBLER_ARM, [350, 346, 404, 346, 412, 420, 350, 420])
    second = laid(idle, came[3], GAMBLER_ARM, [376, 384, 446, 384, 446, 444, 376, 444])
    lying = s.eyed(laid(idle, came[4], GAMBLER_ARM), came[4])
    beside: Poly = [370, 344, 424, 344, 424, 408, 370, 408]
    high = laid(idle, came[5], GAMBLER_ARM, beside)
    empty_hand = laid(high, came[4], [372, 344, 424, 344, 424, 400, 372, 400])
    piece = cut(came[5], ring((397, 372), 21, 22))
    wink = s.mouthed(s.eyed(laid(idle, came[6], GAMBLER_ARM), came[6]), came[6])
    fist: Poly = [
        321, 442, 328, 430, 344, 424, 352, 414, 372, 406, 392, 422, 401, 446, 399, 466,
        388, 486, 375, 497, 362, 495, 350, 480, 344, 467, 328, 462,
    ]  # fmt: skip
    return talking(s, up, first, second) | {
        "act0": up,
        "act1": lying,
        "act2": high,
        "act3": over(
            empty_hand, moved(piece, about=(397, 372), size=(0.42, 1), by=(0, -14))
        ),
        "act4": s.eyed(over(empty_hand, moved(piece, by=(-4, 22))), came[4]),
        "act5": wink,
        "act6": swung(
            laid(up, came[4], [314, 408, 352, 420, 362, 500, 330, 480]),
            came[1],
            fist,
            -16,
            (372, 416),
            60,
            by=(0, 6),
        ),
    }


# ---- ARENA

ARENA_ARM: Poly = [
    318, 362, 400, 350, 470, 420, 470, 545, 384, 545, 384, 524, 364, 520, 340, 480,
    318, 474,
]  # fmt: skip


def arena(s: Stand) -> dict[str, Pic]:
    came, idle = s.came, s.idle
    up = laid(idle, came[1], ARENA_ARM)
    first = laid(idle, s.talk, ARENA_ARM)
    # the second came with his other hand: it is that one turned left to right,
    # out from under the cape where the first is
    hand: Poly = [
        168, 432, 180, 420, 186, 402, 198, 400, 208, 410, 226, 414, 244, 416, 252, 428,
        252, 452, 246, 466, 226, 466, 214, 462, 184, 462, 168, 448,
    ]  # fmt: skip
    under = laid(first, idle, [318, 362, 420, 362, 420, 462, 318, 462])
    second = over(
        under, moved(cut(came[3], hand), about=(297, 440), size=(-1, 1), by=(6, 0))
    )
    chest = laid(idle, came[4], ARENA_ARM)
    ear: Poly = [366, 338, 440, 338, 440, 400, 366, 400]
    beside = s.mouthed(laid(idle, came[5], ARENA_ARM, ear), came[5])
    brow: Poly = [384, 316, 450, 316, 450, 400, 384, 400]
    top = s.mouthed(laid(idle, came[6], ARENA_ARM, brow), came[6])
    # the fist of the first on its way back under the cape
    fist = cut(
        came[1], [314, 448, 322, 430, 344, 426, 372, 426, 372, 470, 340, 473, 324, 466]
    )
    cape = cut(idle, [
        326, 416, 470, 416, 470, 545, 400, 545, 391, 510, 375, 480, 353, 455, 341, 440, 327, 425,
    ])  # fmt: skip
    # his own fingertips are not seen in the first
    bare = laid(idle, first, [318, 464, 400, 464, 400, 500, 318, 500])
    return talking(s, up, first, second) | {
        "act0": up,
        "act1": chest,
        "act2": beside,
        "act3": top,
        "act4": s.sunk(laid(idle, came[5], ARENA_ARM, ear), 2 * s.px, 0),
        "act5": over(bare, moved(fist, by=(10, 10)), cape),
        "act6": over(bare, moved(fist, by=(21, 24)), cape),
    }


# ---- BLACKSMITH

SMITH_ARM: Poly = [
    358, 350, 400, 344, 480, 380, 480, 490, 446, 512, 388, 512, 384, 500, 366, 470, 356, 440,
]  # fmt: skip
SMITH_HAMMER: Poly = [
    110, 300, 222, 300, 228, 372, 252, 372, 254, 452, 240, 466, 240, 526, 110, 526,
]  # fmt: skip
SKIN = (
    (0, 0.04, 0.02, 0.03),
    (0.35, 0.72, 0.33, 0.25),
    (0.7, 0.96, 0.62, 0.42),
    (1, 1, 0.8, 0.58),
)


def skinned(pic: Pic, *polys: Poly) -> Pic:
    """`pic` with the brown glove in `polys` made a bare hand, light as light and dark as dark."""
    out = pic.copy()
    light = pic[..., :3].max(axis=2)
    there = area(*polys) & (pic[..., 3] > 0)
    share = np.clip((light - 0.1) / 0.48, 0, 1)
    at = [step[0] for step in SKIN]
    for i in range(3):
        out[there, i] = np.interp(share[there], at, [step[i + 1] for step in SKIN])
    return out


def blacksmith(s: Stand) -> dict[str, Pic]:
    came, idle = s.came, s.idle
    up = laid(idle, came[1], SMITH_ARM, [330, 418, 400, 418, 400, 486, 330, 486])
    first = laid(idle, s.talk, SMITH_ARM, [392, 330, 450, 330, 450, 400, 392, 400])
    second = laid(idle, came[3], SMITH_ARM)
    cupped: Poly = [310, 414, 400, 414, 400, 486, 310, 486]
    ready = laid(idle, came[4], SMITH_ARM, cupped, SMITH_HAMMER)
    # the two with the hammer over the glove came turned left to right, with a
    # glove on both hands: their arm and hammer as they came, over his own body
    tilted, laid_down = (
        s.clean(placed(s.raw[n], 1.213, (111.6, 105.3))) for n in (5, 6)
    )
    body = without(laid(idle, came[4], SMITH_ARM, cupped), SMITH_HAMMER)
    over_it = cut(
        skinned(tilted, [
            221, 430, 230, 421, 264, 420, 272, 428, 280, 444, 278, 458, 262, 465, 242, 477, 230, 474, 221, 460,
        ]),
        [
            176, 400, 186, 376, 205, 354, 226, 344, 246, 348, 264, 374, 264, 408, 278, 418,
            340, 392, 352, 418, 284, 448, 280, 462, 262, 472, 242, 482, 230, 480, 214, 494,
            196, 500, 180, 490, 180, 464, 206, 454, 196, 446, 180, 430,
        ],
        [
            318, 368, 336, 354, 352, 345, 366, 344, 377, 352, 387, 362, 397, 378, 397, 390,
            403, 406, 403, 424, 384, 436, 366, 440, 352, 430, 344, 414, 334, 394, 324, 380,
        ],
    )  # fmt: skip
    in_it = cut(
        skinned(laid_down, [
            226, 446, 236, 437, 264, 435, 274, 440, 284, 458, 284, 470, 274, 478, 258, 480, 240, 490, 230, 484, 226, 470,
        ]),
        [
            174, 414, 184, 386, 204, 358, 226, 344, 246, 348, 264, 374, 264, 432, 276, 438,
            340, 410, 350, 444, 292, 472, 284, 482, 262, 486, 240, 494, 232, 488, 214, 502,
            196, 506, 178, 496, 178, 468, 204, 462, 194, 452, 178, 438,
        ],
        [
            334, 392, 352, 382, 372, 376, 388, 382, 396, 398, 406, 408, 408, 424, 406, 446,
            404, 462, 388, 466, 352, 470, 345, 440, 336, 412,
        ],
    )  # fmt: skip
    # the glove's near side, over what lies in it
    near = outlined(
        cut(body, [
            316, 460, 326, 459, 342, 465, 358, 465, 372, 460, 392, 450, 402, 442, 430, 442, 430, 490, 316, 490,
        ]),
        [330, 456, 410, 430, 410, 470, 330, 474],
        width=3,
    )  # fmt: skip
    resting = over(body, in_it, near)
    hanging: Poly = [
        358, 352, 400, 340, 440, 384, 456, 440, 456, 514, 384, 514, 378, 440, 372, 424, 358, 420,
    ]  # fmt: skip
    bare = laid(
        without(idle, hanging), came[3], [380, 480, 450, 480, 450, 514, 380, 514]
    )
    bare = laid(bare, idle, [350, 340, 404, 340, 404, 428, 350, 428])
    return talking(s, up, first, second) | {
        "act0": ready,
        "act1": s.sunk(over(body, over_it), s.px, 0),
        "act2": s.sunk(resting, s.px, 0),
        "act3": s.sunk(over(body, moved(over_it, 6, about=(200, 400))), s.px, 0),
        "act4": s.sunk(s.half(resting), 2 * s.px, 0),
        "act5": laid(second, came[4], SMITH_HAMMER),
        "act6": swung(bare, idle, hanging, 10, (396, 372), 100, by=(0, -4)),
    }


# ---- PEDDLER

PEDDLER_ARM: Poly = [
    342, 382, 400, 370, 404, 380, 404, 412, 398, 440, 398, 470, 394, 500, 372, 512,
    340, 512, 318, 508, 318, 402, 342, 402,
]  # fmt: skip


def glassed(pic: Pic, poly: Poly) -> Pic:
    """`pic` with the green its bottle let through in `poly` made glass."""
    out = pic.copy()
    r, g, b = (pic[..., i] for i in range(3))
    seen = area(poly) & ((g > np.maximum(r, b) + 0.02) | (pic[..., 3] < 0.98))
    light = np.minimum(r, b)[seen]
    for i, (dark, bright) in enumerate(((0.62, 0.95), (0.68, 0.97), (0.82, 1))):
        out[seen, i] = dark + (bright - dark) * np.clip(light / 0.8, 0, 1)
    out[seen, 3] = 1
    return out


def peddler(s: Stand) -> dict[str, Pic]:
    came, idle = s.came, s.idle
    up = laid(idle, came[1], PEDDLER_ARM)
    first = laid(idle, s.talk, PEDDLER_ARM, [364, 366, 408, 366, 408, 430, 364, 430])
    second = laid(idle, came[3], PEDDLER_ARM, [390, 416, 438, 416, 438, 484, 390, 484])
    side: Poly = [
        140, 284, 206, 284, 208, 300, 214, 316, 222, 340, 232, 352, 238, 384, 262, 392,
        262, 480, 225, 490, 140, 490,
    ]  # fmt: skip
    chin = laid(idle, came[4], side)
    eye = s.eyed(laid(idle, came[5], side), came[5])
    glass: Poly = [
        175,
        341,
        183,
        334,
        191,
        341,
        212,
        341,
        221,
        347,
        226,
        356,
        188,
        358,
        181,
        352,
    ]
    tipped = s.clean(glassed(s.place(6), glass))
    left = s.eyed(laid(idle, tipped, side), came[6])
    # tipped the other way: what stands above the potion turned left to right on
    # the bottle he holds upright, whose own neck goes
    top: Poly = [
        148, 306, 186, 306, 196, 330, 218, 330, 236, 346, 236, 359, 184, 359, 170, 352, 148, 350,
    ]  # fmt: skip
    necked: Poly = [160, 284, 214, 284, 214, 322, 218, 336, 226, 346, 160, 346]
    held = without(laid(idle, came[5], side), necked)
    held = over(
        held,
        cut(
            idle, [186, 278, 262, 278, 262, 384, 238, 384, 220, 340, 200, 304, 186, 304]
        ),
    )
    neck = moved(cut(tipped, top), about=(204, 357), size=(-0.92, 0.92), by=(-9, -12))
    right = s.eyed(tidied(over(held, neck)), came[5])
    # on its way down: the bottle and the fingers under it off the idle, a little up
    bottle: Poly = [
        180, 358, 230, 358, 232, 396, 236, 410, 236, 434, 234, 450, 226, 466, 196, 462, 180, 446,
    ]  # fmt: skip
    gone: Poly = [180, 358, 230, 358, 230, 440, 226, 466, 196, 464, 180, 446]
    lower = over(without(idle, gone), moved(cut(idle, bottle), by=(0, -8)))
    return talking(s, up, first, second) | {
        "act0": chin,
        "act1": eye,
        "act2": left,
        "act3": right,
        "act4": s.mouthed(s.half(laid(idle, came[5], side)), came[6]),
        "act5": s.mouthed(chin, came[6]),
        "act6": lower,
    }


# ---- HUNTER

# the bow in his hand and not on the ground
HUNTER_BARE = Trunk(385, 457, 517)

HUNTER_ARM: Poly = [
    338, 396, 400, 396, 404, 440, 404, 470, 390, 482, 394, 520, 318, 520, 318, 470, 338, 440,
]  # fmt: skip


# his two irises under the lash, and the white that is beside each once it has gone
# to the left; the rest of where it was is skin
HUNTER_EYES: Sequence[tuple[Poly, Poly]] = [
    (
        [267.5, 322, 285, 322, 285, 341, 283.5, 345, 281, 348, 273, 348, 270, 345, 267.5, 341],
        [267.5, 322, 285, 322, 285, 336, 282, 341, 267.5, 341],
    ),
    (
        [328.5, 316, 346, 316, 346, 341, 344.5, 345, 342, 348, 328.5, 348, 326, 345, 323.5, 341, 323.5, 322, 328.5, 322],
        [328.5, 316, 346, 316, 346, 341, 323.5, 341, 323.5, 322, 328.5, 322],
    ),
]  # fmt: skip


def aside(pic: Pic) -> Pic:
    """HUNTER with his eyes on the bow, an art px to the left."""
    out, skin = pic.copy(), pic[352, 300, :3]
    # the light under the right one's edge
    out[341:348, 340:349, :3] = skin
    for iris, white in HUNTER_EYES:
        out[area(iris), :3] = skin
        out[area(white), :3] = 0.95
    for iris, _ in HUNTER_EYES:
        out = over(out, moved(cut(pic, iris), by=(-5, 0)))
    return out


def hunter(s: Stand) -> dict[str, Pic]:
    idle = s.idle
    first = laid(idle, s.talk, HUNTER_ARM)
    fore: Poly = [
        344, 412, 352, 400, 376, 399, 387, 408, 390, 428, 399, 440, 399, 462, 376, 470, 352, 462, 344, 434,
    ]  # fmt: skip
    # the chest the hand is before, and the hip it has left
    bare = laid(first, idle, [334, 390, 410, 390, 410, 476, 334, 476])
    arm = cut(s.talk, fore)
    # the cloak behind it is no part of it
    arm[(arm[..., 1] > arm[..., 0] + 0.02) & (arm[..., 1] > 0.15), 3] = 0
    up = over(bare, moved(arm, by=(-6, 26)))
    second = over(bare, moved(arm, 28, about=(384, 462), by=(4, 8)))
    held: Poly = [
        150, 302, 205, 302, 206, 324, 213, 340, 213, 364, 224, 382, 228, 404, 228, 434, 232, 440, 237, 446,
        237, 480, 240, 482, 242, 510, 243, 528, 250, 532, 250, 560, 150, 560,
    ]  # fmt: skip
    bow = tidied(cut(idle, held))
    edge: Poly = [230, 436, 252, 436, 252, 540, 230, 540]

    def tilted(pic: Pic, deg: float, nod: float = 0) -> Pic:
        body = tidied(outlined(without(pic, held), edge, width=4))
        if nod:
            body = s.sunk(body, nod, 0, HUNTER_BARE)
        return over(body, moved(bow, deg, about=(212, 460), by=(6, 0)))

    # not the card's, his fingers on the string: he leans the bow, looks it over
    # and lets it back
    return talking(s, up, first, second) | {
        "act0": tilted(idle, -10, s.px),
        "act1": tilted(aside(idle), -19, s.px),
        "act2": tilted(aside(up), -28, s.px),
        "act3": tilted(aside(first), -35, s.px),
        "act4": tilted(up, -35),
        "act5": tilted(idle, -17),
        "act6": tilted(idle, -6),
    }


ELDER_STAFF: Sequence[Poly] = [
    [411, 205, 470, 205, 470, 268, 446, 270, 441, 285, 441, 316, 439, 378, 416, 378, 417, 316, 418, 284, 412, 262],
    [416, 429, 440, 429, 440, 562, 416, 562],
]  # fmt: skip
GUARD_SPEAR: Sequence[Poly] = [
    [427, 110, 482, 110, 482, 200, 470, 210, 470, 245, 466, 250, 466, 341, 442, 341, 442, 250,
     436, 242, 436, 208, 427, 192],
    [442, 402, 466, 402, 466, 520, 442, 520],
]  # fmt: skip
HUNTER_BOW: Sequence[Poly] = [
    [158, 302, 204, 302, 208, 350, 209, 424, 204, 434, 203, 441, 158, 441],
    [190, 481, 239, 481, 242, 510, 242, 530, 238, 558, 190, 558],
]  # fmt: skip


KEEPERS = {
    "elder": Keeper(
        1.1485, (154.63, 129.92),
        {1: (0.25, 0), 3: (0.25, 0), 4: (0, -0.25), 5: (0.25, 0), 7: (0, 0.25)},
        ((291, 293, 333, 333), (339, 293, 391, 333)), (311, 341, 361, 367),
        Trunk(377, 427, 519,
            rod=[
                [168, 205, 232, 213, 248, 226, 259, 243, 263, 262, 258, 277, 247, 286, 246, 300,
                 245, 316, 247, 330, 244, 345, 243, 378, 168, 378],
                [195, 430, 249, 430, 250, 466, 256, 480, 259, 500, 262, 520, 263, 562, 195, 562],
            ],
            grip=[205, 379, 262, 379, 262, 430, 205, 430]
        ), (138, 363), Trunk(345, 435, 515, ELDER_STAFF, [402, 379, 450, 379, 450, 428, 402, 428]),
        elder, blink=(-1, 0),
    ),
    "shop": Keeper(
        1.2508, (126.92, 91.22),
        {1: (-0.25, 0), 2: (-0.25, 0), 3: (0, -0.25), 4: (-1.5, -0.25), 5: (-0.5, 0), 6: (-0.5, -0.25)},
        ((251, 263, 299, 325), (313, 263, 373, 325)), (281, 321, 321, 351),
        Trunk(351, 413, 511), (155, 362), Trunk(345, 430, 505),
        shop,
    ),
    "guard": Keeper(
        1.3471, (120.12, 56.45),
        {3: (0, -0.25), 4: (0, -0.5), 5: (0.5, -0.25), 6: (0, -0.25)},
        ((265, 260, 311, 328), (321, 260, 379, 328)), (291, 314, 339, 348),
        Trunk(352, 436, 500,
            rod=[
                [170, 130, 228, 130, 228, 200, 232, 222, 230, 240, 226, 262, 230, 280, 230, 300,
                 226, 316, 228, 358, 170, 358],
                [180, 412, 231, 412, 232, 435, 238, 460, 241, 490, 243, 520, 247, 562, 180, 562],
            ],
            grip=[185, 359, 243, 359, 243, 412, 185, 412]
        ), (145, 362), Trunk(325, 425, 510, GUARD_SPEAR, [430, 342, 482, 342, 482, 401, 430, 401]),
        guard,
        crumbs=[[237, 433, 262, 428, 256, 470, 238, 470]],
    ),
    "gambler": Keeper(
        1.3446, (102.54, 57.7),
        {1: (0, -0.5), 2: (0, -0.5), 3: (0, -0.5), 4: (0, -0.75), 5: (0.25, -1), 6: (0.25, -1)},
        ((242, 299, 290, 353), (298, 299, 352, 353)), (278, 347, 320, 374),
        Trunk(383, 455, 511), (155, 362), Trunk(350, 440, 505),
        gambler, blink=(1, 0),
    ),
    "arena": Keeper(
        1.2146, (133.94, 105.04),
        {1: (-0.25, 0), 2: (-0.5, 0), 3: (0, -0.5), 4: (0, -1), 5: (-0.5, -1), 6: (-0.25, -1)},
        ((247, 291, 293, 343), (301, 291, 363, 343)), (267, 333, 313, 371),
        Trunk(363, 451, 515), (156, 363), Trunk(350, 430, 505),
        arena, blink=(1, 0), talk=(1, 0),
    ),
    "blacksmith": Keeper(
        1.2, (101.45, 110.95),
        {1: (0.25, 0.25), 2: (0.5, -1.25), 3: (3.25, -1.5), 4: (1.75, -3.5), 7: (0, 0.25)},
        ((236, 268, 282, 318), (296, 268, 354, 318)), (236, 312, 344, 366),
        Trunk(348, 422, 514), (139, 362), Trunk(350, 430, 510),
        blacksmith, blink=(0, -8), talk=(0, -1),
    ),
    "peddler": Keeper(
        1.0981, (150.43, 149.75),
        {1: (-1.2, 0), 2: (-2.7, 0.2), 3: (-4, 0.2), 4: (-3.75, -0.5), 5: (-9.5, -0.5), 6: (-9.75, 0)},
        ((245, 301, 289, 365), (299, 301, 355, 351)), (279, 347, 323, 374),
        Trunk(377, 445, 513), (152, 362), Trunk(350, 440, 515),
        peddler, blink=(3, -3), talk=(2, -3),
    ),
    "hunter": Keeper(
        1, (0, 0), {},
        ((256, 299, 300, 357), (312, 299, 366, 357)), (278, 347, 324, 379),
        Trunk(385, 457, 517, HUNTER_BOW, [186, 442, 204, 442, 206, 435, 236, 435, 236, 480, 186, 480], 418),
        (150, 362), Trunk(380, 440, 505),
        hunter, blink=(-1, -3),
    ),
}  # fmt: skip


def rows(
    pack: dict, poses: Callable[[str], dict[str, Pic]], who: str
) -> list[list[Pic]]:
    """The four rows of a keeper's sheet, a cell that is not to be had empty."""
    s = Stand(who, pack, poses)
    all_of_them = breath(s) | s.how.act(s) | behind(s, pack)
    if missing := [n for row in ROWS for n in row if n not in all_of_them]:
        print(f"{who} without {' '.join(missing)}")
    return [[all_of_them.get(name, empty()) for name in row] for row in ROWS]


def main() -> None:
    args = sys.argv[1:]
    only = (
        args.pop(args.index("--only") + 1).split(",")
        if "--only" in args
        else list(KEEPERS)
    )
    folder = Path(args[0]).resolve() if args and args[0] != "--only" else SRC
    cuts = cuts_script()
    pack = cuts.packer()
    # what is drawn on is the sheet the game has, whatever is packed by then
    sheets = {**pack, "PACKED": pack["SHEETS"]}
    for who in only:
        # an absolute path is not under SRC
        file = str(folder / f"npc-{who}-motion.png")
        ground = MAGENTA if who == "hunter" else GREEN
        saved(
            file,
            rows(pack, lambda w: cuts.poses_of(f"{w}Npc", sheets)[0], who),
            WIDE,
            HIGH,
            GROUND,
            on=ground,
        )


if __name__ == "__main__":
    main()
