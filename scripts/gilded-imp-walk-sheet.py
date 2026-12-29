"""The gilded imp's walk sheet, put together from the three that were handed over.

    ~/.local/share/mise/installs/python/3.14/bin/python3 -I scripts/gilded-imp-walk-sheet.py [folder]

reads   art-src/sheets/gilded-imp-walk-front.png  4x2, toward the camera
        art-src/sheets/gilded-imp-walk-back.png   4x2, away from it
        art-src/sheets/gilded-imp-walk-side.png   5x2, to the left
        art-src/sheets/gilded-imp.png             the first battle sheet, for
        `alert`
writes  art-src/sheets/gilded-imp-walk.png        8x3: a way a row, its stand,
        its six steps and one more (pack-sheets.py MAP_BY_WAY)
        with a folder, the sheet twice as large there too

  front  As it came.
  back   As it came, but for the bands: over five of the six raised feet came
         the ankle band of the doll the walk was asked for with. What it hid is
         taken from the stand, turned as far as the step's body is (LEAN).
  side   As it came, but for the light on the legs: the near one is the bright
         one, the far one the dark one, in all six (LIGHT).

A round begins with its own left foot from every side: on the right of the
picture from the front, on the left from behind, the near one to the left. A
step is moved so that its head is over the stand's.

Its outline came thinner and browner than the battle sheet's, and on the
volcano's ash it was lost: it is darkened, and some is drawn round it (`rimmed`).

The front and the back are drawn larger than the side, and `alert` (the battle's
`charge`) larger still, so each takes a ratio of its own in the packer: 1/4, the
side's 3/10 (SIDE_RATIO) and ALERT_RATIO. `alert` is moved so that its near eye
is over the side's once both are packed. The eighth of the front and of the back
is the stand again: the cell that came for it has the generator's star on it.
"""

from __future__ import annotations

import sys
from pathlib import Path

import cv2
import numpy as np

# run with -I, which leaves this folder out of the path
sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.dont_write_bytecode = True

from battle_cuts.rig import Pic, area, moved, painted
from walk_cells import cuts_script, write
from walk_side import alerted, at, cells, cleaned

WIDE, HIGH, GROUND = 460, 340, 330
# its outline, by the median, and how wide it is
INK = (0.14, 0.03, 0.06)
RIM = 4
# What its outline keeps of its light, and how many px more of it are drawn round
# the front, the back and the side. Packed, the ash by day took 51, 17 and 11% of
# the stands' outer px as they came (AGENTS.md's measure), where it takes 1, 0
# and 1 of the map's now, and 0, 0 and 1 with these
DARK, WIDER = 0.3, (2, 2, 1)
# a gap of fewer px than this is a slit between two outlines, not a gap
SPECK = 40

# The point of a cell that lies on the canvas' FEET: the front's and the back's
# middle, or the side's between the stand's feet, and the row under the lowest of
# a step's outline
BASE = 359
FRONT, SIDE = (156, BASE + 2), (91, BASE)

type Points = list[tuple[int, int]]


def came_of(pack: dict, way: str, across: int, feet: tuple[int, int]) -> dict[int, Pic]:
    """The cells of a way's sheet, without its blue and the slits in them."""
    return cells(pack, f"gilded-imp-walk-{way}.png", across, feet, (2,), SPECK)


def rimmed(pic: Pic, wide: int) -> Pic:
    """`pic` with its outline darkened and `wide` px more of it drawn round it:
    over its old edge too, whose soft px have the sheet's blue in them."""

    def disc(by: int) -> np.ndarray:
        return cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * by + 1,) * 2)

    solid = (pic[..., 3] > 0.5).astype(np.uint8)
    line = (cv2.erode(solid, disc(6)) == 0) & (pic[..., :3].max(axis=2) < 0.3)
    edge = cv2.erode(solid, np.ones((3, 3), np.uint8)) == 0
    out = pic.copy()
    out[line, :3] *= DARK
    dark = [*(np.array(INK) * DARK), 1]
    out[(cv2.dilate(solid, disc(wide)) > 0) & edge] = dark
    return out


# --------------------------------------------------------------------- front

# its steps, and what brings the head of each over the stand's
AHEAD = {1: 0, 2: -2, 3: -3, 5: 0, 6: 3, 7: 4}


def front_row(pack: dict) -> list[Pic]:
    came = came_of(pack, "front", 4, FRONT)
    return [came[4], *(moved(came[i], by=(x, 0)) for i, x in AHEAD.items()), came[4]]


# ---------------------------------------------------------------------- back

AWAY = {1: -1, 2: 2, 3: 4, 5: 0, 6: -2, 7: -5}
# What is under a step's band is taken from the cell that has it bare with the arm
# beside it in the same place, and how far the step's body is turned from that
# one's about NECK, and moved: read off the two with cv2's findTransformECC over
# all that is above it
NECK = at([(156, 245)], FRONT)
LEAN = {
    2: (1, -1.85, (-2, 4)),
    3: (4, -3.75, (-2, -1)),
    5: (4, 0, (0, 5)),
    6: (5, 1.79, (1, 5)),
    7: (4, 3.68, (2, -1)),
}
# A step's foot under its band, without its outline, and where the band is
FOOT: dict[int, Points] = {
    2: [(161, 330), (164, 306), (169, 302), (190, 302), (195, 306), (199, 330)],
    3: [(166, 314), (169, 292), (174, 287), (192, 287), (196, 292), (199, 314)],
    5: [(112, 338), (113, 325), (118, 321), (143, 321), (149, 326), (151, 338)],
    6: [(108, 330), (111, 306), (116, 303), (137, 303), (142, 307), (146, 330)],
    7: [(107, 312), (110, 290), (115, 286), (132, 286), (137, 291), (140, 312)],
}
BAND: dict[int, Points] = {
    2: [(155, 294), (206, 294), (206, 312), (155, 312)],
    3: [(160, 279), (205, 279), (205, 295), (160, 295)],
    5: [(110, 308), (156, 308), (156, 328), (110, 328)],
    6: [(98, 293), (112, 293), (112, 296), (149, 296), (149, 312), (98, 312)],
    7: [(101, 279), (146, 279), (146, 295), (101, 295)],
}
# The fifth's: the band's end beside the leg, the leg's edge there, and what the
# stand's fist lies over of the leg, in the leg's own shade
END = [(98, 309), (106, 309), (106, 330), (98, 330)]
EDGE = [(106, 300), (110, 300), (110, 328), (106, 328)]
SHANK, SHADE = [(110, 307), (129, 309), (123, 321), (110, 325)], (156, 62, 13)


def unbanded(came: dict[int, Pic], i: int) -> Pic:
    """The step `i` without the band over its raised foot."""
    bare, deg, by = LEAN[i]
    under = moved(came[bare], deg, about=(NECK[0], NECK[1]), by=by)
    foot = area(at(FOOT[i], FRONT))
    disc = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * RIM + 1,) * 2)
    rim = cv2.dilate(foot.astype(np.uint8), disc) > 0
    band = area(at(BAND[i], FRONT)) & ~foot
    out = came[i].copy()
    out[band] = under[band]
    if i == 5:
        out = painted(out, at(SHANK, FRONT), SHADE)
        out[foot] = came[i][foot]
        out[area(at(END, FRONT)) & ~rim, 3] = 0
        out[area(at(EDGE, FRONT)) & ~foot] = [*INK, 1]
    out[band & rim] = [*INK, 1]
    return out


def back_row(pack: dict) -> list[Pic]:
    came = came_of(pack, "back", 4, FRONT)
    stand = came[4]
    steps = []
    for i, x in AWAY.items():
        pic = unbanded(came, i) if i in FOOT else came[i]
        steps.append(moved(pic, by=(x, 0)))
    return [stand, *steps, stand]


# ---------------------------------------------------------------------- side

ASIDE = {1: 0, 2: -1, 3: -2, 6: 0, 7: 2, 8: 3}
# what the far foot's claws keep of their colour
CLAW_SHADE = np.array((0.74, 0.62, 0.54), np.float32)
SIDE_RATIO, ALERT_RATIO = (3, 10), (2, 9)
# the near eye in the side's stand (in px of a cell) and in the battle's `charge`
# (on the canvas)
EYES = (98, 281)
# The legs in the other's light, in px of a cell: the near one to be brighter,
# the far one darker
LIGHT: dict[int, list[tuple[bool, Points]]] = {
    3: [(False, [(46, 344), (46, 332), (60, 322), (50, 306), (50, 292), (66, 280), (72, 292), (78, 306), (84, 318), (86, 334), (66, 342)])],
    4: [(False, [(44, 357), (44, 342), (60, 330), (60, 304), (69, 300), (81, 314), (90, 320), (95, 332), (92, 340), (84, 346), (82, 357)])],
    6: [
        (False, [(54, 300), (67, 297), (74, 306), (88, 315), (90, 320), (82, 332), (78, 358), (15, 358), (15, 330), (45, 328), (52, 316)]),
        (True, [(116, 357), (118, 345), (131, 334), (136, 318), (128, 306), (136, 300), (150, 306), (162, 320), (150, 336), (136, 352)]),
    ],
    7: [
        (False, [(58, 310), (69, 303), (76, 312), (90, 320), (104, 326), (112, 340), (112, 357), (50, 357), (50, 342), (66, 336)]),
        (True, [(128, 330), (134, 306), (142, 300), (172, 296), (186, 306), (178, 322), (166, 352), (152, 352), (150, 332), (140, 330)]),
    ],
    8: [(False, [(68, 357), (62, 352), (86, 341), (100, 336), (112, 328), (112, 312), (120, 324), (126, 336), (126, 357)])],
}  # fmt: skip
# its golds from the darkest up, as (red, green, blue)
GOLDS = [(0.33, 0.11, 0.05), (0.56, 0.20, 0.06), (0.65, 0.27, 0.06), (0.75, 0.34, 0.06), (0.83, 0.43, 0.05), (0.89, 0.51, 0.05), (0.94, 0.59, 0.07), (0.96, 0.67, 0.12), (0.99, 0.75, 0.17), (1.0, 0.84, 0.24), (1.0, 0.90, 0.35)]  # fmt: skip


def lit(pic: Pic, poly: Points, near: bool) -> Pic:
    """`pic` with the leg in `poly` in the light of the near one or of the far,
    in the imp's own golds."""
    red, green, blue = (pic[..., i] for i in range(3))
    here = area(at(poly, SIDE))
    # what is paler is a claw, and what is darker the outline
    skin = here & (green > 0.12) & (blue < red * (0.42 if near else 0.58))
    if near:
        to = np.interp(green, (0.12, 0.28, 0.5, 0.9), (0.12, 0.43, 0.75, 0.9))
    else:
        to = np.interp(green, (0.12, 0.28, 0.55, 0.9), (0.12, 0.2, 0.3, 0.5))
    golds = np.array(GOLDS)
    out = pic.copy()
    if not near:
        out[here & ~skin, :3] *= CLAW_SHADE
    for i in range(3):
        out[skin, i] = np.interp(to[skin], golds[:, 1], golds[:, i])
    return out


def side_row(pack: dict, charge: Pic) -> list[Pic]:
    came = came_of(pack, "side", 5, SIDE)
    for i, legs in LIGHT.items():
        for near, poly in legs:
            came[i] = lit(came[i], poly, near)
    eye, stand = (EYES[1], 0), (at([(EYES[0], 0)], SIDE)[0], 0)
    charge = cleaned(charge, (2,), SPECK)
    alert = alerted(charge, eye, stand, SIDE_RATIO, ALERT_RATIO)
    return [came[4], *(moved(came[i], by=(x, 0)) for i, x in ASIDE.items()), alert]


def main() -> None:
    script = cuts_script()
    pack = script.packer()
    battle, _ = script.poses_of("gildedImp", pack)
    *side, alert = side_row(pack, battle["charge"])
    rows = [
        [rimmed(pic, wide) for pic in row]
        for row, wide in zip(
            (front_row(pack), back_row(pack), side), WIDER, strict=True
        )
    ]
    rows[2].append(alert)
    write("gilded-imp-walk.png", rows, WIDE, HIGH, GROUND, gaps=True)


if __name__ == "__main__":
    main()
