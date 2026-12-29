"""The fire imp's walk sheet, put together from the three that were handed over.

    ~/.local/share/mise/installs/python/3.14/bin/python3 -I scripts/fire-imp-walk-sheet.py [folder]

reads   art-src/sheets/fire-imp-walk-front-2.png  4x2, toward the camera
        art-src/sheets/fire-imp-walk-back-2.png   4x2, away from it
        art-src/sheets/fire-imp-walk-side.png     5x2, to the left
        art-src/sheets/fire-imp.png               the first battle sheet, for
        `alert`
writes  art-src/sheets/fire-imp-walk.png          8x3: a way a row, its stand,
        its six steps and one more (pack-sheets.py MAP_BY_WAY)
        with a folder, the sheet twice as large there too

  front  The wings and the head are the stand's size in every step, but what is
         under the neck came 1.3 times as wide and 1.6 times as tall: it would
         grow by a quarter as it set off. The arms, the trunk and the legs are
         brought down to the stand's, and lie over its wings and its tail and
         under its head. The rows came in each other's place.
  back   As much taller, in the legs alone: what is under the wings is brought
         down, the arms let down with the wings. The fifth has the first's legs
         again, and gets them turned over.
  side   As it came, but for the light on the legs: the near one is the bright
         one, the far one the dark one, in all six (LIGHT). A step's head is
         moved over the stand's, as it wanders by up to 7 px.

A round begins with its own left foot from every side: on the right of the
picture from the front, on the left from behind, the near one to the left.

The front and the back are drawn larger than the side, and `alert` (the battle's
`charge`) larger still, so each takes a ratio of its own in the packer: 1/4, the
side's 5/16 (SIDE_RATIO) and ALERT_RATIO. `alert` is moved so that its near eye is over
the side's once both are packed. The eighth of the front and of the back is the
stand again: the cell that came for it has the generator's star on it.
"""

from __future__ import annotations

import sys
from pathlib import Path

import cv2
import numpy as np

# run with -I, which leaves this folder out of the path
sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.dont_write_bytecode = True

from battle_cuts.rig import FEET, Pic, area, empty, moved, over, painted, tidied
from walk_cells import INK, SRC, cuts_script, from_cell, inked, write

WIDE, HIGH, GROUND = 460, 340, 330
# a gap of fewer px than this is a speck, not a gap
SPECK = 40
# how wide the outline is drawn round what was brought down in size
RIM = 5
# what is as dark is outline: a part is what lies within one
LINE = 0.17

# The cells of the front and the back, and the point of one that lies on the
# canvas' FEET: its middle, and the row under the lowest of a step's outline
W, H = 312, 416
MIDDLE, BASE = 156, 397
# the row its soles are at, the outline left out
SOLE = 391

type Points = list[tuple[int, int]]


def at(points: Points) -> list[tuple[int, int]]:
    """Points read off a cell of the front or the back, on the canvas."""
    x, y = FEET[0] - MIDDLE, FEET[1] - BASE
    return [(px + x, py + y) for px, py in points]


def flat(points: Points) -> list[int]:
    return [v for point in points for v in point]


def grown(mask: np.ndarray, by: int) -> np.ndarray:
    disc = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * by + 1,) * 2)
    return cv2.dilate(mask.astype(np.uint8), disc) > 0


def shrunk(mask: np.ndarray, by: int) -> np.ndarray:
    return ~grown(~mask, by)


def lobes(pic: Pic, apart: np.ndarray | None = None) -> tuple[np.ndarray, np.ndarray]:
    """The parts of `pic` that its outline keeps apart, by number, and what
    cv2 has on each; `apart`: where it is cut as well."""
    lit = (pic[..., 3] > 0.5) & (pic[..., :3].max(axis=2) > LINE)
    if apart is not None:
        lit &= ~apart
    _, labels, stats, _ = cv2.connectedComponentsWithStats(
        lit.astype(np.uint8), connectivity=4
    )
    return labels, stats


def whole(pic: Pic, mask: np.ndarray) -> np.ndarray:
    """`mask` with the lines within it, and not the one round it."""
    full = grown(mask, 4) & (pic[..., 3] > 0.5)
    _, labels, stats, _ = cv2.connectedComponentsWithStats(
        (~full).astype(np.uint8), connectivity=4
    )
    full |= stats[labels, cv2.CC_STAT_AREA] < SPECK
    return shrunk(full, 4) | mask


def part(pic: Pic, labels: np.ndarray, seeds: Points) -> np.ndarray:
    """The parts of `pic` that `seeds`, on the canvas, are in."""
    found = [labels[y, x] for x, y in seeds]
    if not all(found):
        sys.exit(f"a seed of {seeds} is on an outline or beside the imp: {found}")
    return whole(pic, np.isin(labels, found))


def rimmed(pic: Pic, mask: np.ndarray) -> Pic:
    """What `pic` has in `mask`, an outline drawn round it."""
    out = empty()
    out[grown(mask, RIM)] = [*INK, 1]
    out[mask, :3] = pic[mask, :3]
    return out


def brought_down(
    pic: Pic, mask: np.ndarray, size: tuple[float, float], sole: int
) -> Pic:
    """What `pic` has in `mask` made `size`, its lowest row put on `sole`."""
    piece = pic.copy()
    piece[..., 3] = mask
    x = FEET[0] - 0.5
    small = moved(piece, about=(x, sole), by=(0, SOLE + FEET[1] - BASE - sole), size=size)  # fmt: skip
    return rimmed(small, small[..., 3] > 0.5)


def rows_of(mask: np.ndarray) -> tuple[int, int]:
    ys = np.where(mask)[0]
    return int(ys.min()), int(ys.max())


# --------------------------------------------------------------------- front

# its steps in the order of a round
FRONT = (4, 5, 6, 0, 1, 2)
# how far the head, the wings and the tail go down with each, from the stand:
# as the feet land, as they take the weight, as one passes the other
BOB = (1, 6, -4)
# in the stand: a point of each wing; of the face and of either ear; the tail's
# head; where a trunk's top is
WINGS = at([(70, 257), (239, 257)])
FACE = at([(153, 210), (128, 225), (181, 225)])
ARROW = at([(259, 335)])
NECK = 272 + FEET[1] - BASE
# the middle of the tail from behind the leg to a little way into what is seen
# of it in the stand, and how thick it is
ROOT, THICK = at([(168, 344), (190, 359), (205, 364), (221, 364)]), 8
# a point of each step's trunk, and how much of its width it keeps
TRUNKS = at([(156, 250), (156, 262), (156, 240)])
SLIM = 0.76
# what the stand's arms hide of its wings, in their darkest
BEHIND = [
    at([(118, 268), (108, 285), (96, 292), (88, 300), (100, 300), (125, 285)]),
    at([(193, 268), (203, 285), (215, 292), (223, 300), (211, 300), (186, 285)]),
]
WING_SHADE = (107, 23, 31)


def tail_of(stand: Pic, labels: np.ndarray) -> Pic:
    """The stand's tail, drawn on to its root as it is where it comes into sight."""
    seen = part(stand, labels, ARROW)
    drawn = np.zeros(seen.shape, np.uint8)
    cv2.polylines(drawn, [np.array(ROOT, np.int32)], False, 1, THICK)
    ys, xs = np.where(drawn > 0)
    last_x, last_y = ROOT[-1]
    middle = np.interp(xs, *zip(*ROOT, strict=True))
    # from the middle no further than its red goes there
    off = np.clip(np.round(ys - middle), 2 - THICK // 2, THICK // 2 - 2).astype(int)
    out = stand.copy()
    out[ys, xs] = stand[last_y + off, last_x + 2]
    return rimmed(out, seen | (drawn > 0))


def front_row(cells: list[Pic]) -> list[Pic]:
    stand = cells[3]
    labels, _ = lobes(stand)
    wings = rimmed(stand, part(stand, labels, WINGS))
    under = painted(empty(), flat(BEHIND[0]), WING_SHADE)
    wings = over(painted(under, flat(BEHIND[1]), WING_SHADE), wings)
    head = rimmed(stand, part(stand, labels, FACE))
    tail = tail_of(stand, labels)
    steps = []
    for i in FRONT:
        pic, down = cells[i], BOB[i % 4]
        trunk = part(pic, lobes(pic)[0], [TRUNKS[i % 4]])
        top, sole = rows_of(trunk)
        tall = (SOLE + FEET[1] - BASE - NECK - down) / (sole - top)
        steps.append(
            over(
                moved(over(tail, wings), by=(0, down)),
                brought_down(pic, trunk, (SLIM, tall), sole),
                moved(head, by=(0, down)),
            )
        )
    return [stand, *steps, stand]


# ---------------------------------------------------------------------- back

BACK = (0, 1, 2, 4, 5, 6)
# the row a step's back comes out from under the wings at, and the stand's
WAIST = {0: 240, 1: 246, 2: 229, 4: 240, 5: 246, 6: 229}
STAND_WAIST = 282
# the first's legs, turned over about AXIS, are the fifth's from LEGS down
AXIS, LEGS = 159 + FEET[0] - MIDDLE, 340 + FEET[1] - BASE


def back_step(pic: Pic, waist: int, to: int) -> Pic:
    """`pic` with what is under the row `waist` brought down to `to`, and the
    rest of it let down as far."""
    x0, x1 = FEET[0] - MIDDLE + 135, FEET[0] - MIDDLE + 182
    apart = np.zeros(pic.shape[:2], bool)
    apart[waist - 1 : waist + 1, x0:x1] = True
    labels, stats = lobes(pic, apart)
    hips = labels[waist + 12, FEET[0] - 6]
    if not hips:
        sys.exit(f"no back under row {waist}")
    low = labels == hips
    high = np.zeros_like(low)
    for i in range(1, len(stats)):
        x, y, wide, tall, size = stats[i]
        if i == hips or size < 60:
            continue
        # a foot its own outline keeps off the leg
        foot = y > waist + 50 and y + tall > FEET[1] - 37
        foot &= abs(x + wide / 2 - FEET[0]) < 55
        if foot:
            low |= labels == i
        else:
            high |= labels == i
    low, high = whole(pic, low), whole(pic, high)
    sole = rows_of(low)[1]
    tall = (SOLE + FEET[1] - BASE - to) / (sole - waist)
    out = over(
        moved(rimmed(pic, high), by=(0, to - waist)),
        brought_down(pic, low, (1, tall), sole),
    )
    # the back runs on from between the wings: no line across it
    came = moved(pic, by=(0, to - waist))
    spine = np.zeros(pic.shape[:2], bool)
    spine[to - 8 : to + 8, FEET[0] - 9 : FEET[0] + 10] = True
    spine &= came[..., :3].max(axis=2) > LINE
    out[spine] = came[spine]
    return out


def back_row(cells: list[Pic]) -> list[Pic]:
    turned = moved(cells[0], about=(AXIS, 0), size=(-1, 1))
    cells[4][LEGS:] = turned[LEGS:]
    down = FEET[1] - BASE
    steps = [
        back_step(cells[i], WAIST[i] + down, STAND_WAIST + down + BOB[i % 4])
        for i in BACK
    ]
    return [cells[3], *steps, cells[3]]


# ---------------------------------------------------------------------- side

# a cell of it, and the middle of the stand's feet
SIDE_W = 249
SIDE_FEET = (99, 357)
SIDE = (0, 1, 2, 5, 6, 7)
# what brings a step's head over the stand's
LEVEL = {0: 3, 1: 1, 2: -2, 5: 3, 6: 4, 7: 5}
# The legs in the other's light, in px of a cell: the near one to be brighter,
# the far one darker
LIGHT: dict[int, list[tuple[bool, Points]]] = {
    1: [(True, [(48, 322), (66, 317), (84, 325), (106, 327), (106, 360), (48, 360)])],
    2: [(False, [(48, 288), (62, 284), (72, 300), (86, 314), (86, 336), (70, 338), (48, 350)])],
    5: [
        (False, [(18, 326), (48, 322), (52, 304), (60, 298), (68, 300), (76, 312), (84, 318), (78, 336), (78, 360), (18, 360)]),
        (True, [(86, 322), (96, 312), (110, 308), (116, 298), (152, 312), (152, 360), (112, 360), (112, 342), (96, 338)]),
    ],
    6: [
        (False, [(48, 334), (54, 306), (64, 304), (76, 314), (94, 324), (108, 328), (108, 360), (48, 360)]),
        (True, [(110, 326), (126, 308), (136, 296), (180, 290), (180, 354), (150, 354), (140, 334), (110, 334)]),
    ],
}  # fmt: skip
# its reds from the darkest up, as (red, green, blue)
REDS = [(0.24, 0.07, 0.11), (0.33, 0.11, 0.15), (0.40, 0.13, 0.17), (0.48, 0.14, 0.18), (0.64, 0.16, 0.18), (0.81, 0.18, 0.20), (0.93, 0.21, 0.22)]  # fmt: skip
SIDE_RATIO, ALERT_RATIO = (5, 16), (2, 9)
# the near eye in the side's stand and in the battle's `charge` (on the canvas)
EYES = (102, 274)


def lit(pic: Pic, poly: Points, near: bool) -> Pic:
    """`pic` with the leg in `poly` in the light of the near one or of the far,
    in the imp's own reds: the near one's shade is let up, and the far one's
    light brought down to it."""
    x, y = FEET[0] - SIDE_FEET[0], FEET[1] - SIDE_FEET[1]
    out = pic.copy()
    red, green = pic[..., 0], pic[..., 1]
    here = area(flat([(px + x, py + y) for px, py in poly]))
    # what is paler is a claw or the belly
    skin = here & (red > 0.3) & (green < 0.3)
    if near:
        to = np.interp(red, (0.3, 0.42, 0.65, 0.93), (0.3, 0.64, 0.82, 0.93))
    else:
        to = np.interp(red, (0.3, 0.93), (0.3, 0.58))
        out[here & (green >= 0.3), :3] *= 0.8
    reds = np.array(REDS)
    for i in range(3):
        out[skin, i] = np.interp(to[skin], reds[:, 0], reds[:, i])
    return out


def side_row(pack: dict, charge: Pic) -> list[Pic]:
    sheet = pack["load"](SRC / "fire-imp-walk-side.png", 1)

    def cell(i: int) -> Pic:
        r, c = divmod(i, 5)
        pic = sheet[r * H : (r + 1) * H, c * SIDE_W : (c + 1) * SIDE_W]
        return cleaned(from_cell(pic, SIDE_FEET))

    steps = []
    for i in SIDE:
        pic = cell(i)
        for near, poly in LIGHT.get(i, []):
            pic = lit(pic, poly, near)
        steps.append(moved(pic, by=(LEVEL[i], 0)))
    larger = SIDE_RATIO[0] / SIDE_RATIO[1] / (ALERT_RATIO[0] / ALERT_RATIO[1])
    eye = FEET[0] + (EYES[0] - SIDE_FEET[0]) * larger
    return [cell(3), *steps, moved(cleaned(charge), by=(round(eye - EYES[1]), 0))]


def cleaned(pic: Pic) -> Pic:
    """`pic` without the sheet's green and the ground's specks and slits inside
    it, and without the soft edge round any."""
    out = inked(pic, SPECK)
    # a slit round an island of the outline is long, but nowhere 5 px wide
    clear = (out[..., 3] < 0.5).astype(np.uint8)
    _, labels = cv2.connectedComponents(clear, connectivity=4)
    core = cv2.erode(clear, np.ones((5, 5), np.uint8)) > 0
    out[(clear > 0) & ~np.isin(labels, np.unique(labels[core]))] = [*INK, 1]
    new = (out[..., :3] != pic[..., :3]).any(axis=2) | (out[..., 3] > pic[..., 3])
    out[grown(new, 2) & (out[..., 3] > 0.3) & (out[..., 3] < 1)] = [*INK, 1]
    return tidied(out)


def cells_of(pack: dict, file: str) -> list[Pic]:
    """The first seven cells of a sheet of the front or the back."""
    sheet = pack["load"](SRC / file, 1)
    out = []
    for i in range(7):
        r, c = divmod(i, 4)
        cell = sheet[r * H : (r + 1) * H, c * W : (c + 1) * W]
        out.append(cleaned(from_cell(cell, (MIDDLE, BASE))))
    return out


def main() -> None:
    script = cuts_script()
    pack = script.packer()
    battle, _ = script.poses_of("fireImp", pack)
    rows = [
        front_row(cells_of(pack, "fire-imp-walk-front-2.png")),
        back_row(cells_of(pack, "fire-imp-walk-back-2.png")),
        side_row(pack, battle["charge"]),
    ]
    rows = [[tidied(pic) for pic in row] for row in rows]
    # the side's raised foot comes within 5 px of the tail
    write("fire-imp-walk.png", rows, WIDE, HIGH, GROUND, gaps=True)


if __name__ == "__main__":
    main()
