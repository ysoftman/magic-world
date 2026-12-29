"""The five from the side of npc-stand-sheets.py, which runs this: he stands to
the left, breathes out, shuts his eye, and talks.

reads   art-src/sheets/npc-<id>-walk-side.png  4x2, and the stand that
        npc_walk_side.py makes of it

It is the walk's stand, as tall as the first sheet's idle. The lash and the open
mouth are the front's, narrower, and the raised arm is the walk's nearer one,
turned at its elbow. GAMBLER's hangs in every cell of it: hers is the front's.

HUNTER's side was refused, and no sheet has his face from there. He stands
turned to the left from the front already: his five are cells of the first two
rows, in the place of a side (`TURNED`).
"""

from __future__ import annotations

from collections.abc import Callable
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
    curled,
    cut,
    moved,
    outlined,
    over,
    painted,
    without,
)
from npc_stand import Box, Stand, Trunk, apart, laid, largest, square
from npc_walk_side import from_the_side
from walk_cells import inked
from walk_people import cells

# HUNTER: what stands in for each of the five
TURNED = {
    "side": "idle",
    "side2": "idle2",
    "sideBlink": "blink",
    "sideTalk": "talk",
    "sideShut": "talkShut",
}


@dataclass(frozen=True)
class Side:
    """What the five from the side are made of, on the walk's stand as tall as
    he is from the front."""

    # what the open eye covers, its box, and plain skin under it
    eye: Poly
    lid: Box
    cheek: Point
    # the middle of the open mouth, and how much of the front's is seen from there
    mouth: Point
    lips: float
    trunk: Trunk
    # the cells of the walk that the arm and what is behind it are of, by how
    # far their face is from the stand's
    off: dict[int, Point]
    arm: Callable[[Beside], Pic]
    # of the front's open mouth no more than this
    gape: Box | None = None


class Beside:
    """What one keeper's five from the side are put together from."""

    def __init__(self, s: Stand, pack: dict) -> None:
        self.s, self.how = s, SIDES[s.who]
        pic = from_the_side(pack, s.who)[0]
        ys, _ = np.where(pic[..., 3] > 0.5)
        end = int(ys.max()) + 1
        size = s.tall / (end - int(ys.min()))
        self.stand = moved(
            pic, about=(FEET[0], end), size=(size, size), by=(0, FEET[1] - end)
        )
        came = cells(pack, f"npc-{s.who}-walk-side.png", inked)
        self.walk = {
            n: moved(moved(came[n], about=FEET, size=(size, size)), by=by)
            for n, by in self.how.off.items()
        }

    def tone(self, x: int, y: int) -> list[float]:
        """The stand's colour about a point, for `painted`."""
        about = self.stand[y - 2 : y + 3, x - 2 : x + 3, :3].reshape(-1, 3)
        return (np.median(about, axis=0) * 255).tolist()

    def blinked(self) -> Pic:
        """The eye shut: skin, and on it the lash of the front's nearer one."""
        s, how = self.s, self.how
        skin = painted(self.stand, how.eye, self.tone(*how.cheek))
        x0, y0, x1, y1 = s.how.eyes[1]
        dark = np.zeros((CANVAS, CANVAS), bool)
        low = y0 + round((y1 - y0) * 0.42)
        dark[low:y1, x0:x1] = s.shut[low:y1, x0:x1, :3].max(axis=2) < 0.31
        lash = largest(dark, cv2.CC_STAT_WIDTH)
        yy, xx = np.where(lash)
        middle = (xx.min() + xx.max() + 1) / 2, (yy.min() + yy.max() + 1) / 2
        of = s.shut.copy()
        of[..., 3] *= cv2.dilate(lash.astype(np.uint8), np.ones((3, 3), np.uint8))
        u0, v0, u1, v1 = how.lid
        by = (u0 + u1) / 2 - middle[0], v0 + 0.8 * (v1 - v0) - middle[1]
        size = ((u1 - u0) / (xx.max() + 1 - xx.min()), 1)
        return over(skin, moved(of, about=middle, by=by, size=size))

    def spoken(self, pic: Pic) -> Pic:
        """`pic` with the front's open mouth, narrower."""
        s, how = self.s, self.how
        differ = np.abs(s.talk[..., :3] - s.idle[..., :3]).max(axis=2) > 0.18
        differ &= apart(s.idle, s.talk, s.how.mouth)
        opened = cv2.morphologyEx(
            differ.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)
        )
        lips = largest(opened, cv2.CC_STAT_AREA)
        if how.gape:
            lips &= area(square(how.gape))
        # the shut one's line is as dark in both: no hole
        lips = cv2.morphologyEx(
            lips.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8)
        )
        yy, xx = np.where(lips)
        middle = (xx.min() + xx.max() + 1) / 2, (yy.min() + yy.max() + 1) / 2
        of = s.talk.copy()
        of[..., 3] *= lips
        by = how.mouth[0] - middle[0], how.mouth[1] - middle[1]
        return over(pic, moved(of, about=middle, by=by, size=(how.lips, 0.92)))


def aside_of(s: Stand, pack: dict) -> dict[str, Pic]:
    """The five from the side: the stand, breathed out, its eye shut, and with
    the nearer hand up before the chest, the mouth open and shut."""
    b = Beside(s, pack)
    shut = b.how.arm(b)
    head, chest = 0.027 * s.tall, 0.041 * s.tall
    return {
        "side": b.stand,
        "side2": s.sunk(b.stand, head, chest, b.how.trunk),
        "sideBlink": b.blinked(),
        "sideTalk": b.spoken(shut),
        "sideShut": shut,
    }


def elder_aside(b: Beside) -> Pic:
    two, robe = b.walk[2], b.stand
    # the robe behind the arm that hung: the walk's, where its arm is behind
    robe = laid(robe, b.walk[5], [356, 384, 400, 384, 404, 480, 366, 480])
    robe = without(robe, [396, 380, 460, 380, 460, 482, 390, 482])
    back = [394, 390, 404, 390, 406, 399, 460, 399, 460, 484, 388, 484]
    robe = over(robe, cut(moved(two, by=(-7, 22)), back))
    arm = cut(two, [
        356, 372, 366, 350, 396, 342, 412, 362, 410, 400, 403, 440, 400, 463, 382, 462,
        377, 474, 362, 477, 346, 475, 335, 462, 335, 444, 344, 438, 344, 424, 356, 400,
    ])  # fmt: skip
    arm = outlined(arm, [330, 436, 345, 436, 345, 480, 330, 480], width=3)
    return over(robe, curled(arm, 45, (384, 372), 70))


def shop_aside(b: Beside) -> Pic:
    stand = b.stand
    apron = [312, 410, 340, 408, 345, 462, 322, 464, 302, 455, 300, 430]
    skirt = painted(stand, apron, b.tone(276, 440))
    hip = [322, 394, 372, 392, 374, 436, 358, 458, 350, 476, 322, 476]
    skirt = laid(skirt, b.walk[1], hip)
    arm = cut(b.walk[5], [
        256, 384, 280, 378, 300, 374, 318, 376, 340, 376, 354, 390, 350, 402,
        336, 409, 314, 417, 297, 427, 284, 435, 256, 436, 240, 412,
    ])  # fmt: skip
    puff = cut(stand, [
        345, 339, 331, 350, 323, 368, 323, 383, 331, 393, 342, 396, 358, 396,
        374, 392, 378, 372, 372, 344,
    ])  # fmt: skip
    return over(skirt, moved(arm, 12, (334, 394), by=(6, -2)), puff)


def guard_aside(b: Beside) -> Pic:
    stand = b.stand
    body = without(stand, [362, 386, 440, 386, 440, 490, 362, 490])
    hip = [322, 398, 392, 398, 396, 430, 406, 440, 406, 470, 384, 479, 322, 479]
    body = over(body, cut(moved(b.walk[1], by=(-6, 0)), hip))
    # the elbow, where the plates of the arm and the shoulder now part
    elbow = [362, 388, 412, 388, 412, 400, 405, 412, 398, 420, 370, 420]
    body = outlined(painted(body, elbow, (24, 32, 62)), elbow, width=3)
    arm = cut(b.walk[6], [
        352, 398, 420, 398, 420, 430, 400, 446, 394, 464, 384, 472, 372, 476,
        352, 474, 345, 463, 341, 449, 346, 438, 356, 434, 352, 420,
    ])  # fmt: skip
    shoulder = cut(stand, [
        340, 330, 440, 330, 440, 384, 414, 394, 406, 399, 372, 400, 362, 392, 340, 384,
    ])  # fmt: skip
    return over(body, moved(arm, 52, (384, 402), by=(4, -2)), shoulder)


def gambler_aside(b: Beside) -> Pic:
    stand = b.stand
    # her walk has the arm down in every cell: it is the front's on its way up
    up = b.s.how.act(b.s)["talkUp"]
    hair = [366, 362, 392, 374, 410, 404, 400, 414, 380, 402]
    bare = painted(stand, hair, b.tone(400, 372))
    back = [
        344, 378, 362, 370, 376, 374, 392, 398, 405, 425, 397, 444, 380, 452,
        364, 446, 350, 436,
    ]  # fmt: skip
    dim = [376, 380, 392, 398, 405, 425, 398, 446, 388, 440]
    cloak = painted(stand, back, b.tone(372, 456))
    cloak = cut(painted(cloak, dim, b.tone(402, 442)), back)
    rim = [368, 356, 420, 356, 420, 428, 398, 428]
    arm = cut(up, [
        326, 424, 344, 418, 352, 411, 372, 409, 400, 424, 402, 452, 394, 476,
        378, 486, 362, 482, 344, 462, 328, 456,
    ])  # fmt: skip
    collar = cut(stand, [300, 330, 372, 330, 374, 361, 345, 364, 310, 354])
    return over(
        bare,
        outlined(cloak, rim, width=4),
        moved(arm, about=(370, 410), size=(0.9, 0.9), by=(-8, -43)),
        collar,
    )


def arena_aside(b: Beside) -> Pic:
    stand, seven = b.stand, b.walk[7]
    lining = [
        356, 412, 383, 409, 388, 416, 397, 432, 398, 472, 390, 484, 362, 482, 354, 480,
    ]  # fmt: skip
    body = painted(stand, lining, b.tone(404, 448))
    coat = [354, 432, 367, 434, 388, 454, 387, 466, 370, 476, 354, 482]
    body = laid(body, seven, coat)
    arm = cut(seven, [
        244, 410, 300, 404, 330, 404, 346, 414, 336, 432, 302, 444, 284, 456, 244, 456,
    ])  # fmt: skip
    cape = cut(stand, [
        300, 340, 420, 340, 420, 402, 404, 406, 384, 412, 372, 416, 350, 417,
        330, 414, 310, 404, 300, 396,
    ])  # fmt: skip
    return over(body, moved(arm, 8, (330, 414), by=(5, 0)), cape)


def blacksmith_aside(b: Beside) -> Pic:
    stand = b.stand
    body = without(stand, [336, 412, 430, 400, 430, 492, 356, 492, 356, 486, 336, 486])
    hip = [334, 410, 376, 410, 384, 440, 380, 462, 356, 468, 352, 486, 334, 486]
    body = over(body, cut(moved(b.walk[1], by=(-12, 0)), hip))
    arm = cut(b.walk[2], [
        362, 406, 380, 403, 398, 408, 404, 416, 400, 430, 394, 446, 384, 462, 374, 474,
        356, 477, 340, 472, 328, 460, 325, 446, 332, 436, 344, 430, 356, 418,
    ])  # fmt: skip
    sleeve = cut(stand, [
        330, 340, 412, 340, 412, 412, 400, 412, 392, 405, 380, 404, 366, 407,
        358, 416, 350, 418, 336, 412,
    ])  # fmt: skip
    return over(body, moved(arm, 38, (384, 406), by=(-4, 0)), sleeve)


def peddler_aside(b: Beside) -> Pic:
    arm = [
        298, 398, 318, 374, 340, 366, 372, 370, 384, 400, 386, 440, 384, 480,
        362, 486, 340, 489, 298, 489,
    ]  # fmt: skip
    return laid(b.stand, b.walk[6], arm)


SIDES = {
    "elder": Side(
        [297, 288, 302, 286, 310, 283, 318, 283, 326, 287, 332, 293, 330, 298, 325, 303, 318, 310, 303, 310, 299, 303],
        (299, 284, 331, 310), (318, 316), (292, 345), 0.68,
        Trunk(362, 428, 519,
            rod=[[176, 200, 250, 208, 263, 232, 264, 262, 258, 290, 254, 316, 252, 345, 250, 377, 216, 377, 212, 340, 204, 300, 176, 280], [204, 428, 262, 428, 254, 440, 258, 480, 262, 520, 263, 548, 258, 556, 236, 556, 234, 480]],
            grip=[214, 376, 264, 376, 264, 424, 252, 428, 214, 428],
        ),
        {2: (11, -24), 5: (13, -16)}, elder_aside,
    ),
    "shop": Side(
        [274, 264, 280, 257, 290, 253, 303, 254, 313, 261, 319, 268, 318, 277, 311, 289, 302, 297, 290, 300, 279, 299, 275, 284],
        (276, 255, 318, 298), (296, 308), (279, 318), 0.68,
        Trunk(340, 404, 500),
        {1: (17, -21), 5: (17, -23)}, shop_aside,
    ),
    "guard": Side(
        [285, 275, 288, 270, 297, 265, 307, 266, 316, 272, 325, 282, 324, 293, 320, 303, 302, 309, 288, 308, 284, 290],
        (287, 265, 327, 307), (306, 318), (283, 324), 0.68,
        Trunk(345, 428, 490,
            rod=[[158, 130, 224, 130, 224, 232, 221, 262, 222, 300, 220, 340, 222, 362, 186, 362, 182, 320, 172, 300, 170, 270, 158, 230], [196, 414, 232, 414, 240, 470, 250, 520, 250, 546, 204, 546]],
            grip=[184, 361, 238, 361, 238, 413, 184, 413],
        ),
        {1: (9, -21), 6: (11, -19)}, guard_aside,
    ),
    "gambler": Side(
        [279, 268, 284, 261, 304, 261, 315, 269, 317, 280, 311, 290, 300, 298, 288, 299, 281, 294],
        (281, 263, 315, 298), (300, 306), (286, 315), 0.68,
        Trunk(335, 408, 470),
        {}, gambler_aside,
    ),
    "arena": Side(
        [276, 300, 282, 290, 305, 289, 316, 298, 318, 306, 312, 317, 304, 327, 288, 331, 280, 325, 278, 310],
        (279, 291, 316, 328), (300, 338), (280, 345), 0.68,
        Trunk(362, 442, 495),
        {7: (14, -17)}, arena_aside,
    ),
    "blacksmith": Side(
        [273, 280, 276, 272, 284, 268, 303, 268, 309, 274, 311, 284, 306, 297, 290, 302, 276, 301],
        (275, 270, 309, 300), (300, 306), (274, 342), 0.66,
        Trunk(362, 434, 500),
        {1: (-9, -17), 2: (-9, -25)}, blacksmith_aside,
        gape=(283, 324, 316, 349),
    ),
    "peddler": Side(
        [270, 316, 274, 307, 284, 303, 298, 304, 305, 311, 306, 323, 302, 333, 287, 339, 275, 338],
        (273, 305, 305, 337), (292, 346), (278, 354), 0.68,
        Trunk(374, 440, 498),
        {6: (7, -17)}, peddler_aside,
    ),
}  # fmt: skip
