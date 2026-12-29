"""The walk sheets of the foes on two legs, put together from the three that were
handed over for each.

    ~/.local/share/mise/installs/python/3.14/bin/python3 -I scripts/two-legs-walk-sheets.py [--only key[,key...]] [folder]

reads   art-src/sheets/<name>-walk-front.png  4x2, toward the camera
        art-src/sheets/<name>-walk-back.png   4x2, away from it
        art-src/sheets/<name>-walk-side.png   5x2, to the left
        art-src/sheets/<name>.png             the first battle sheet, for `charge`
writes  art-src/sheets/<name>-walk.png        8x3: a way a row, its stand, its
        six steps and one more (pack-sheets.py MAP_BY_WAY)
        with a folder, the sheet twice as large there too

The names and what is put right in each are in FOES: --only takes its keys. The
cells came in the order of a round, which begins with the foe's own left foot
from every side: on the right of the picture from the front, on the left from
behind, the near one to the left. A step is moved so that its lowest px is on the
ground line and its head over the stand's.

Some outlines came thinner or paler than the battle sheet's, and on the floors
the foe walks they were lost: those are blackened, and some is drawn round them
(`Foe.rim`).

The ways are drawn at sizes of their own, so each takes its own ratio in the
packer. `alert` is the battle's `charge`, moved so that its near eye is over the
side's once both are packed, or the startled cell of the side's sheet. The eighth
of the front and of the back is the stand again: the cell that came for it has the
generator's star on it.
"""

from __future__ import annotations

import argparse
import sys
from collections.abc import Callable, Sequence
from dataclasses import dataclass, field
from pathlib import Path

import cv2
import numpy as np

# run with -I, which leaves this folder out of the path
sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.dont_write_bytecode = True

from walk_cells import BLUE, GREEN, cuts_script, enlarged, rimmed, saved
from walk_side import (
    FEET,
    Pic,
    alerted,
    at,
    cells,
    cleaned,
    cut,
    moved,
    over,
    painted,
    relit,
    shorn,
    tidied,
    without,
)

# a way's sheet: its cells to a row, the one that stands, its steps in the order
# of a round
WAYS = {
    "front": (4, 4, (1, 2, 3, 5, 6, 7)),
    "back": (4, 4, (1, 2, 3, 5, 6, 7)),
    "side": (5, 4, (1, 2, 3, 6, 7, 8)),
}
# a gap of fewer px than this is a speck, not a gap
SPECK = 40
# as dark as the outlines of the map's now, and how wide one is in a sheet
OUTLINE, BAND = (0.01, 0.01, 0.015), 7

# a way's cells by their number, on the canvas
type Cells = dict[int, Pic]
type Points = list[tuple[float, float]]


@dataclass(frozen=True)
class Foe:
    name: str
    # the point of a way's cell that lies on the canvas' FEET: the middle of the
    # stand, and the row under its soles
    feet: dict[str, tuple[int, int]]
    # the output's cell and its ground line
    cell: tuple[int, int, int]
    # how far a way's steps go to have their heads over the stand's
    level: dict[str, tuple[int, ...]]
    # `alert`, either the battle's `charge`: the packer's ratios for the side and
    # for it, and the near eye's column in the side's stand (px of its cell) and
    # in it (the canvas); or a cell of the side's sheet, and how far it goes
    charge: tuple[tuple[int, int], tuple[int, int], int, int] | None = None
    alert: tuple[int, int] = (5, 0)
    # the ways whose outline is put in `ink`, and how many px more of it are
    # drawn round them
    rim: dict[str, int] = field(default_factory=dict)
    ink: tuple[float, float, float] = OUTLINE
    # a way whose outline came lighter: how dark is outline there (`rimmed`)
    dark: dict[str, float] = field(default_factory=dict)
    # what is put right in the cells that came, in place
    mend: Callable[[dict[str, Cells]], None] = lambda ways: None
    # how far over the others the background's colour is in what it left inside
    spill: float = 0.25
    # the background that came, and the output's
    green: bool = True
    # gaps that are narrower than 5 px somewhere and still gaps
    gaps: bool = field(default=False)

    @property
    def key(self) -> Sequence[int]:
        return (1,) if self.green else (2,)


# ------------------------------------------------------------------------ orc

ORC_SIDE = (136, 361)
# its skin and its leathers, the darkest first
ORC_SKIN = [(28, 36, 28), (43, 54, 37), (56, 73, 42), (70, 98, 42), (88, 124, 43), (112, 143, 52), (138, 174, 60), (160, 200, 72)]  # fmt: skip
ORC_HIDE = [(40, 26, 20), (62, 40, 30), (98, 62, 36), (130, 84, 46), (168, 112, 60)]
# a leg's light brought down to the far one's, and its shade let up to the near's
ORC_FAR = [(0.17, 0.17), (0.35, 0.25), (0.70, 0.41), (0.80, 0.55)]
ORC_NEAR = [(0.17, 0.17), (0.21, 0.27), (0.29, 0.42), (0.42, 0.60), (0.54, 0.74), (0.65, 0.80)]  # fmt: skip


def orc(ways: dict[str, Cells]) -> None:
    """The legs of the far foot's step in the other's light, and the second step
    with the third's body: its own has the fist ahead, where the ones beside it
    have it at the hip. The far foot the fist hid is the last step's."""
    side = ways["side"]

    def lit(i: int, far: Points, near: Points) -> Pic:
        dark = relit(side[i], at(far, ORC_SIDE), [ORC_SKIN], ORC_FAR, [ORC_HIDE])
        return relit(dark, at(near, ORC_SIDE), [ORC_SKIN], ORC_NEAR, [ORC_HIDE])

    side[6] = lit(
        6,
        [(66, 330), (92, 322), (100, 308), (108, 303), (130, 312), (132, 322), (130, 362), (66, 362)],
        [(140, 318), (160, 322), (196, 318), (222, 305), (222, 362), (160, 362), (172, 340), (140, 335)],
    )  # fmt: skip
    behind = [(152, 322), (180, 322), (200, 303), (212, 294), (232, 294), (232, 354), (190, 354), (192, 334), (152, 338)]  # fmt: skip
    foot = cut(side[7], at(behind, ORC_SIDE))
    side[7] = lit(
        7,
        [(95, 320), (104, 310), (122, 320), (142, 324), (150, 330), (155, 362), (95, 362)],
        behind,
    )  # fmt: skip
    # the leg it stands on, without the skirt over it
    leg = at([(92, 312), (150, 312), (156, 362), (92, 362)], ORC_SIDE)
    leg = shorn(cut(side[2], leg), leg, [ORC_HIDE], [ORC_SKIN])
    # nor the outline of its tip
    tip = [(117, 312), (134, 312), (131, 332), (121, 332)]
    leg = painted(leg, at(tip, ORC_SIDE), ORC_SKIN[5])
    # the body down to the skirt's hem, and none of the near thigh in it
    hem = at([(0, 140), (240, 140), (240, 345), (182, 345), (178, 326), (120, 326), (112, 318), (104, 308), (94, 299), (80, 322), (0, 336)], ORC_SIDE)  # fmt: skip
    thigh = at([(108, 300), (179, 300), (179, 330), (108, 330)], ORC_SIDE)
    body = shorn(cut(side[3], hem), thigh, [ORC_SKIN], [ORC_HIDE])
    side[2] = over(
        moved(foot, by=(-6, 4)), moved(leg, by=(-4, 0)), moved(body, by=(-3, 9))
    )


# ---------------------------------------------------------------------- troll

TROLL_SIDE = (132, 360)
TROLL_SKIN = [(30, 38, 30), (48, 64, 42), (66, 78, 46), (85, 92, 45), (97, 103, 44), (121, 126, 50), (150, 156, 54), (185, 190, 70)]  # fmt: skip
TROLL_HIDE = [(40, 22, 20), (62, 36, 30), (95, 48, 34), (130, 70, 44)]
TROLL_FAR = [(0.17, 0.17), (0.30, 0.23), (0.40, 0.30), (0.50, 0.35), (0.63, 0.41), (0.75, 0.50)]  # fmt: skip
TROLL_NEAR = [(0.17, 0.17), (0.26, 0.30), (0.33, 0.40), (0.37, 0.46), (0.43, 0.60), (0.60, 0.68)]  # fmt: skip


def troll(ways: dict[str, Cells]) -> None:
    """As the orc's. The second step keeps its own arm with the club."""
    side = ways["side"]

    def lit(pic: Pic, poly: Points, near: bool) -> Pic:
        light = TROLL_NEAR if near else TROLL_FAR
        return relit(pic, at(poly, TROLL_SIDE), [TROLL_SKIN], light, [TROLL_HIDE])

    ahead = [(58, 330), (92, 322), (92, 300), (104, 278), (119, 284), (120, 306), (144, 308), (144, 320), (124, 362), (58, 362)]  # fmt: skip
    behind = [(142, 308), (180, 304), (222, 312), (222, 362), (160, 362), (180, 338), (142, 340)]  # fmt: skip
    side[6] = lit(lit(side[6], ahead, near=False), behind, near=True)
    # the far foot behind the second step is the last one's as it came, darker
    rear = [(150, 316), (180, 314), (190, 300), (206, 288), (236, 294), (236, 340), (200, 360), (182, 350), (182, 342), (150, 334)]  # fmt: skip
    foot = cut(lit(side[7], rear, near=False), at(rear, TROLL_SIDE))
    ahead = [(88, 340), (108, 334), (100, 300), (108, 296), (118, 310), (140, 312), (152, 330), (154, 362), (88, 362)]  # fmt: skip
    behind = [(150, 318), (180, 312), (196, 300), (200, 290), (236, 294), (236, 340), (200, 360), (180, 350), (180, 336), (150, 336)]  # fmt: skip
    side[7] = lit(lit(side[7], ahead, near=False), behind, near=True)
    club = [(0, 250), (72, 250), (74, 266), (82, 273), (113, 273), (113, 312), (107, 330), (0, 335)]  # fmt: skip
    leg = [(108, 308), (152, 308), (152, 362), (86, 362), (86, 340), (108, 332)]
    body = [
        (60, 150), (240, 150), (240, 340), (183, 340),
        # the skirt's hem
        (182, 311), (176, 307), (168, 309), (159, 319), (148, 310), (138, 321), (126, 308), (112, 314),
        (112, 264), (80, 264), (60, 262),
    ]  # fmt: skip
    hips = at([(112, 296), (182, 296), (182, 322), (112, 322)], TROLL_SIDE)
    came = shorn(cut(side[3], at(body, TROLL_SIDE)), hips, [TROLL_SKIN], [TROLL_HIDE])
    came = tidied(came)
    side[2] = over(
        moved(foot, by=(-14, 4)),
        moved(cut(side[2], at(leg, TROLL_SIDE), at(club, TROLL_SIDE)), by=(2, 0)),
        moved(came, by=(-1, 10)),
    )


# -------------------------------------------------------------- cursed goblin

CURSED_SIDE = (142, 360)
CURSED_SKIN = [(29, 20, 50), (53, 37, 80), (79, 52, 119), (99, 60, 143), (118, 73, 157), (141, 85, 176), (155, 100, 189), (176, 116, 205), (189, 136, 212)]  # fmt: skip
CURSED_HIDE = [(42, 32, 49), (66, 48, 69), (88, 69, 75), (107, 86, 83), (125, 105, 85)]
CURSED_FAR = [(0.17, 0.17), (0.31, 0.25), (0.56, 0.45), (0.70, 0.55), (0.80, 0.62)]


def cursed_goblin(ways: dict[str, Cells]) -> None:
    """The far leg darker in the steps it leads. The last one came with the far
    foot lifted again: that goes, the leg it stands on is the far one, and the
    third's near leg passes in front of it."""
    side = ways["side"]

    def dark(i: int, poly: Points) -> Pic:
        return relit(
            side[i], at(poly, CURSED_SIDE), [CURSED_SKIN], CURSED_FAR, [CURSED_HIDE]
        )

    side[6] = dark(6, [(66, 334), (98, 322), (104, 306), (118, 300), (134, 312), (130, 362), (66, 356)])  # fmt: skip
    side[7] = dark(7, [(106, 308), (124, 304), (150, 312), (156, 326), (162, 362), (102, 362)])  # fmt: skip
    came = dark(8, [(112, 306), (172, 306), (184, 334), (184, 362), (122, 362), (112, 348)])  # fmt: skip
    lifted = [(110, 290), (119, 290), (119, 312), (138, 312), (138, 326), (145, 336), (143, 343), (133, 346), (126, 350), (110, 350)]  # fmt: skip
    body = [
        (0, 120), (240, 120), (240, 330), (180, 330), (180, 309),
        # the skirt's hem
        (172, 313), (165, 313), (159, 305), (156, 305), (147, 314), (143, 314), (135, 305), (132, 305), (123, 313),
        (119, 313), (119, 290), (110, 290), (110, 330), (0, 330),
    ]  # fmt: skip
    leg = [
        (131, 314), (138, 314), (146, 309), (150, 309), (158, 314), (164, 316), (159, 324), (161, 332), (168, 334),
        (168, 362), (110, 362), (110, 350), (118, 345), (128, 342), (133, 334), (131, 324),
    ]  # fmt: skip
    near = cut(side[3], at(leg, CURSED_SIDE))
    x, y = at([(145, 300)], CURSED_SIDE)
    side[8] = over(
        without(came, at(lifted, CURSED_SIDE)),
        moved(near, 8, (x, y), (-6, -13)),
        cut(came, at(body, CURSED_SIDE)),
    )


# ---------------------------------------------------------------------- yeti

YETI_SIDE = (116, 360)
YETI_FUR = [(14, 26, 67), (27, 44, 98), (40, 60, 125), (66, 89, 155), (89, 112, 177), (105, 128, 190), (125, 148, 207), (154, 172, 220), (188, 198, 232), (226, 230, 246), (245, 246, 252)]  # fmt: skip
# the edge of a white lock, as bright and bluer
YETI_EDGE = [*YETI_FUR[:-2], (206, 215, 254)]
YETI_FAR = [(0.17, 0.17), (0.30, 0.27), (0.55, 0.50), (0.75, 0.66), (0.88, 0.76), (0.97, 0.83)]  # fmt: skip
YETI_NEAR = [(0.17, 0.17), (0.33, 0.39), (0.49, 0.62), (0.60, 0.70), (0.70, 0.74), (0.85, 0.85), (0.97, 0.97)]  # fmt: skip
# the ring round each thumb: where its middle is in the cell and how wide it is
YETI_THUMBS = {
    1: ((192.4, 300, 9), (29.4, 293, 9)),
    2: ((165.2, 305.4, 10), (34.6, 300, 9)),
    3: ((185.8, 299.4, 9.5), (36, 290.6, 9)),
    4: ((186.8, 292.4, 9.5),),
    6: ((149.2, 285.4, 10.5), (52.2, 292.4, 8.5)),
    7: ((152.6, 294, 10.5), (42.8, 304.6, 9)),
    8: ((185.8, 284.6, 9.5), (35.4, 300.8, 9)),
}


def unringed(pic: Pic, middle: tuple[float, float], wide: float) -> Pic:
    """`pic` without the ring round a thumb, but where it is the fist's own
    outline and the fold over the fingers: each px takes the nearest skin."""
    bright = pic[..., :3].max(axis=2)
    rows, cols = np.indices(bright.shape)
    x, y = cols - middle[0], rows - middle[1]
    off = np.hypot(x, y)
    turn = np.degrees(np.arctan2(y, x))
    ring = (abs(off - wide) < 4) & (turn > -115) & (turn < 35) & (bright < 0.4)
    skin = (off < wide * 2) & (bright > 0.44) & (bright < 0.75) & (pic[..., 3] > 0.9)
    _, near = cv2.distanceTransformWithLabels(
        (~skin).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL
    )
    colours = np.zeros((near.max() + 1, 3), np.float32)
    colours[near[skin]] = pic[skin][:, :3]
    out = pic.copy()
    out[ring, :3] = colours[near[ring]]
    return out


def yeti(ways: dict[str, Cells]) -> None:
    """No rings round the thumbs, which the map's picture has not. The far leg
    darker and the near foot brighter in the steps the far one leads. The second
    step is the third a little lower, on its near foot, with the last foot behind."""
    side = ways["side"]
    for i, thumbs in YETI_THUMBS.items():
        for x, y, wide in thumbs:
            middle = at([(x, y)], YETI_SIDE)
            side[i] = unringed(side[i], (middle[0], middle[1]), wide)

    def lit(pic: Pic, poly: Points, near: bool) -> Pic:
        light = YETI_NEAR if near else YETI_FAR
        return relit(pic, at(poly, YETI_SIDE), [YETI_FUR, YETI_EDGE], light)

    ahead = [(40, 330), (66, 330), (70, 306), (84, 312), (100, 320), (117, 323), (98, 362), (40, 350)]  # fmt: skip
    foot = [(146, 346), (156, 334), (178, 312), (194, 320), (164, 362), (142, 362)]
    side[6] = lit(lit(side[6], ahead, near=False), foot, near=True)
    behind = [(130, 324), (184, 322), (198, 300), (218, 298), (222, 312), (196, 354), (178, 352), (178, 339), (130, 344)]  # fmt: skip
    rear = cut(lit(side[7], behind, near=False), at(behind, YETI_SIDE))
    ahead = [(78, 310), (92, 318), (110, 326), (128, 331), (136, 362), (76, 362)]
    foot = [(178, 338), (184, 322), (198, 300), (218, 298), (222, 312), (196, 354), (178, 352)]  # fmt: skip
    side[7] = lit(lit(side[7], ahead, near=False), foot, near=True)
    # the last step's near knee is up; the far one's, which stands, is not
    knee = [(66, 302), (71, 291), (79, 298), (89, 305), (98, 311), (99, 326), (91, 330), (80, 332), (68, 318)]  # fmt: skip
    stood = [(96, 344), (112, 340), (142, 332), (144, 316), (156, 320), (156, 362), (94, 362)]  # fmt: skip
    side[8] = lit(without(side[8], at(knee, YETI_SIDE)), stood, near=False)
    body = [
        (0, 130), (240, 130), (240, 330), (164, 330), (148, 347), (100, 347), (97, 343), (97, 315), (91, 311),
        (83, 304.5), (75, 297), (69, 288), (62, 284), (60, 291), (60, 306), (57, 313), (50, 318), (0, 318),
    ]  # fmt: skip
    sole = [(82, 346), (92, 342), (99, 341), (146, 340), (146, 362), (82, 362)]
    side[2] = over(
        moved(rear, by=(5, 0)),
        moved(cut(side[3], at(sole, YETI_SIDE)), by=(-4, 0)),
        moved(cut(side[3], at(body, YETI_SIDE)), by=(0, 6)),
    )


# ---------------------------------------------------------------- moss golem

MOSS_FRONT = (155, 360)
MOSS_SIDE = (131, 361)
MOSS_STONE = [(20, 20, 42), (39, 37, 48), (57, 54, 61), (82, 72, 73), (106, 94, 80), (122, 105, 86), (142, 125, 91), (167, 150, 99), (190, 171, 106), (208, 184, 122)]  # fmt: skip
MOSS_GREEN = [(30, 45, 45), (54, 73, 49), (73, 99, 46), (90, 122, 41), (112, 150, 35), (130, 165, 45), (160, 180, 70)]  # fmt: skip
MOSS_FAR = [(0.17, 0.17), (0.28, 0.23), (0.42, 0.33), (0.55, 0.42), (0.73, 0.55)]
MOSS_NEAR = [(0.17, 0.17), (0.24, 0.29), (0.32, 0.42), (0.47, 0.61), (0.55, 0.70), (0.73, 0.80)]  # fmt: skip


def moss_golem(ways: dict[str, Cells]) -> None:
    """From the front the lifted sole came with the background showing through
    it: the stand's foot of that side goes there. From the side the eyes of the
    stand, which has no white in them, and the legs as the yeti's."""
    front, side = ways["front"], ways["side"]
    soles = {
        3: (
            [(58, 311), (72, 311), (72, 315), (138, 315), (138, 338), (58, 338)],
            [(70, 340), (80, 334), (150, 334), (150, 362), (70, 362)],
            (-9, -20),
        ),
        7: (
            [(172, 315), (240, 315), (240, 311), (254, 311), (254, 338), (172, 338)],
            [(160, 334), (232, 334), (242, 340), (242, 362), (160, 362)],
            (8, -20),
        ),
    }
    for i, (gone, foot, by) in soles.items():
        came = moved(cut(front[4], at(foot, MOSS_FRONT)), by=by)
        front[i] = over(without(front[i], at(gone, MOSS_FRONT)), came)

    eyes = cut(
        side[4],
        at([(92, 243), (100, 238), (108, 234), (120, 233), (120, 252), (118, 257), (98, 257), (92, 250)], MOSS_SIDE),
        at([(66, 240), (84, 240), (84, 256), (66, 258)], MOSS_SIDE),
    )  # fmt: skip
    for i, by in ((1, (2, 7)), (3, (-1, 1)), (6, (0, 6)), (7, (2, 10))):
        side[i] = over(side[i], moved(eyes, by=by))

    def lit(pic: Pic, poly: Points, near: bool) -> Pic:
        light = MOSS_NEAR if near else MOSS_FAR
        return relit(pic, at(poly, MOSS_SIDE), [MOSS_STONE, MOSS_GREEN], light)

    ahead = [(40, 360), (40, 334), (66, 328), (68, 306), (78, 300), (92, 299), (104, 308), (110, 318), (104, 334), (100, 362)]  # fmt: skip
    behind = [(124, 326), (138, 318), (172, 316), (184, 324), (180, 336), (152, 362), (132, 362), (132, 345), (124, 338)]  # fmt: skip
    side[6] = lit(lit(side[6], ahead, near=False), behind, near=True)
    behind = [(156, 326), (172, 326), (188, 318), (200, 300), (214, 300), (218, 310), (188, 358), (166, 356), (166, 338), (156, 334)]  # fmt: skip
    ahead = [(80, 312), (92, 304), (106, 306), (122, 318), (130, 330), (134, 362), (74, 362), (74, 346), (92, 338)]  # fmt: skip
    side[7] = lit(lit(side[7], ahead, near=False), behind, near=True)
    body = [
        (0, 160), (240, 160), (240, 338), (132, 338), (132, 346), (113, 346), (113, 337), (95, 337), (95, 306),
        (98, 300), (98, 285), (74, 280), (64, 268), (56, 250), (0, 250),
    ]  # fmt: skip
    # the third's far leg is up before these, so they are the second's own
    arm = [
        (0, 250), (50, 250), (62, 264), (72, 279), (84, 284), (124, 285), (124, 301), (104, 304), (97, 304),
        (88, 308), (84, 336), (0, 340),
    ]  # fmt: skip
    foot = [(80, 362), (80, 346), (96, 341), (96, 330), (139, 330), (139, 362)]
    rear = [(138, 338), (146, 326), (156, 310), (170, 308), (188, 320), (190, 330), (162, 362), (138, 362)]  # fmt: skip
    side[2] = over(
        moved(cut(side[1], at(rear, MOSS_SIDE)), by=(5, -9)),
        moved(cut(side[3], at(foot, MOSS_SIDE)), by=(-4, 0)),
        moved(cut(side[3], at(body, MOSS_SIDE)), by=(0, 7)),
        moved(cut(side[2], at(arm, MOSS_SIDE)), by=(-3, -3)),
    )


FOES = {
    "salamander": Foe(
        name="salamander",
        feet={"front": (156, 360), "back": (157, 359), "side": (125, 357)},
        cell=(340, 320, 310),
        rim={"front": 2, "back": 2, "side": 1},
        level={
            "front": (-5, -5, 0, 1, 1, -5),
            "back": (0, 0, 0, -5, -5, 0),
            "side": (0, 1, 0, 0, 1, 0),
        },
    ),
    "orc": Foe(
        name="orc",
        feet={"front": (177, 359), "back": (135, 359), "side": ORC_SIDE},
        cell=(340, 320, 310),
        level={"side": (0, 0, -3, -6, 0, -3)},
        alert=(5, 4),
        rim={"front": 1, "side": 0},
        mend=orc,
        green=False,
        gaps=True,
    ),
    "troll": Foe(
        name="troll-king",
        feet={"front": (174, 359), "back": (140, 358), "side": TROLL_SIDE},
        cell=(340, 320, 310),
        level={"side": (4, 0, -1, -4, 7, 1)},
        rim={"front": 0},
        mend=troll,
        green=False,
        gaps=True,
    ),
    "cursedGoblin": Foe(
        name="cursed-goblin",
        feet={"front": (178, 360), "back": (134, 358), "side": CURSED_SIDE},
        cell=(340, 340, 330),
        charge=((5, 21), (1, 5), 146, 297),
        level={"side": (-1, 0, 0, -1, 0, -2)},
        rim={"front": 1, "back": 1, "side": 1},
        mend=cursed_goblin,
        gaps=True,
    ),
    "yeti": Foe(
        name="yeti",
        feet={"front": (156, 360), "back": (156, 359), "side": YETI_SIDE},
        cell=(340, 320, 310),
        charge=((5, 18), (5, 23), 109, 282),
        level={"side": (-4, 0, 0, 2, 2, 2)},
        rim={"front": 0, "back": 0, "side": 0},
        # the navy of its battle sheet's, darker: that is the ABYSS's floor at night
        ink=(0, 0.012, 0.063),
        dark={"back": 0.55},
        mend=yeti,
        gaps=True,
    ),
    "mossGolem": Foe(
        name="moss-golem",
        feet={"front": MOSS_FRONT, "back": (155, 359), "side": MOSS_SIDE},
        cell=(340, 320, 310),
        level={"back": (-5, -5, 0, 5, 5, 0), "side": (-2, 1, 1, 0, -2, 1)},
        rim={"front": 0, "back": 0},
        mend=moss_golem,
        green=False,
        gaps=True,
    ),
}


def grounded(pic: Pic, by: int = 0) -> Pic:
    """`pic` with its lowest px on the ground line, moved `by` px to the right."""
    low = int(np.where(pic[..., 3] > 0.5)[0].max())
    return moved(pic, by=(by, FEET[1] - 1 - low))


def rows_of(key: str, foe: Foe, script, pack: dict) -> list[list[Pic]]:
    ways = {
        way: cells(
            pack,
            f"{foe.name}-walk-{way}.png",
            across,
            foe.feet[way],
            foe.key,
            SPECK,
            foe.spill,
        )
        for way, (across, _, _) in WAYS.items()
    }
    foe.mend(ways)
    for way, wide in foe.rim.items():
        dark = foe.dark.get(way, 0.36)
        for i, pic in ways[way].items():
            ways[way][i] = rimmed(pic, wide, foe.ink, BAND, dark)
    rows = []
    for way, (_, stand, steps) in WAYS.items():
        still = grounded(ways[way][stand])
        moving = [
            grounded(ways[way][i], by)
            for i, by in zip(steps, foe.level.get(way, (0,) * 6), strict=True)
        ]
        rows.append([still, *moving, still])
    cell, by = foe.alert
    rows[-1][-1] = grounded(ways["side"][cell], by)
    if foe.charge:
        ratio, its, stands, eye = foe.charge
        # the first battle sheet's, whichever the packer takes by now
        battle, _ = script.poses_of(key, {**pack, "PACKED": pack["SHEETS"]})
        charge = cleaned(battle["charge"], foe.key, SPECK, foe.spill)
        x, _ = at([(stands, 0)], foe.feet["side"])
        rows[-1][-1] = alerted(charge, (eye, 0), (x, 0), ratio, its)
    return [[tidied(pic) for pic in row] for row in rows]


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--only", default=",".join(FOES))
    parser.add_argument("folder", nargs="?", type=Path)
    args = parser.parse_args()
    script = cuts_script()
    pack = script.packer()
    for key in args.only.split(","):
        if key not in FOES:
            sys.exit(f"{key}: one of {', '.join(FOES)}")
        foe = FOES[key]
        file = f"{foe.name}-walk.png"
        rows = rows_of(key, foe, script, pack)
        on = GREEN if foe.green else BLUE
        sheet = saved(file, rows, *foe.cell, gaps=foe.gaps, on=on)
        if args.folder:
            enlarged(sheet, file, args.folder)


if __name__ == "__main__":
    main()
