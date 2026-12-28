"""The goblin's walk to the side, both of its steps, from the one that was drawn.

    ~/.local/share/mise/installs/python/3.14/bin/python3 -I scripts/goblin_walk_side.py <folder>

writes strips to look at; goblin-walk-sheet.py takes side_row() for its sheet.

The third row of art-src/sheets/goblin-walk-1.png strides with the near leg
ahead in all six frames. But an outline parts its skirt from the legs, so each
leg comes off whole, and the sheet has one in every moment of a step. So a
frame here is a body of that row over two legs put where the step has them
(STEPS), and the far leg of one step is the near leg of the other in the far
one's colours. Nothing is resized, turned or bent: the near arm swings
because the row drew its fist from 134 to 152 px along.
"""

import sys
from pathlib import Path

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
SHEET = ROOT / "art-src" / "sheets" / "goblin-walk-1.png"
BLUE = (255, 0, 0)
CELL = 256
# a cell's feet line, and the column under the middle of its head
FEET, MIDDLE = 246, 128

# What is cut out of the sheet, by its top left corner: the third row's
# columns, with their faces on one another to the px, and as 11 the fourth
# row's shut eyes, for its leg alone, which that corner puts under the skirt.
W, H = 190, 212
CUTS = {
    1: (17, 517),
    2: (236, 515),
    3: (454, 514),
    4: (671, 514),
    6: (1101, 514),
    7: (1321, 514),
    11: (677, 767),
}
# in a cut: the outline's lowest row, the middle of the head, and the row
# over which nothing is a leg
GROUND, HEAD, HIP = 196, 107, 150
# How far an outline reaches: LINE of it are black, it is out by RIM. Under
# the skirt HEM of it are kept though the cut's own leg was drawn over them.
LINE, RIM, HEM = 5, 7, 4
# the px next to the empty that an outline blends into the blue over
BLEND = 3
# the widest slit between the hem and a leg that is their shadow
SLIT = 7

# The bodies' own legs, which come off: a px in each piece of them.
OWN_LEGS = {
    2: [(85, 180), (135, 170), (150, 185)],
    3: [(100, 180), (140, 180)],
    4: [(95, 180), (133, 175)],
    7: [(110, 180), (93, 170), (129, 174)],
}
# The legs a step is made of: the cut, a px in each piece, and whether it was
# drawn as the near one.
LEGS = {
    # stretched ahead, the heel coming down
    "reach": (2, [(85, 180)], True),
    # the knee bent, the foot flat
    "bent": (11, [(108, 180), (91, 160)], True),
    # upright
    "straight": (7, [(110, 180)], True),
    # stretched back, on its toes
    "toes": (2, [(135, 170), (150, 185)], False),
    # just off the ground behind
    "trail": (4, [(133, 175)], False),
}
# Skin from its outline to its light (BGR), as the row's near legs and its far
# ones have it, matched by how much of a leg is darker. By these a leg goes
# from one to the other; dimming it would have greyed its outline. The far
# legs' brown patches, on some frames alone, go to the skin's too.
NEAR = np.array(
    [
        (0, 0, 0),
        (30, 55, 46),
        (34, 80, 64),
        (45, 122, 90),
        (55, 155, 121),
        (70, 195, 160),
        (77, 208, 173),
        (90, 240, 205),
    ],
    np.float32,
)
FAR = np.array(
    [
        (0, 0, 0),
        (28, 44, 40),
        (33, 58, 50),
        (39, 78, 64),
        (43, 95, 80),
        (48, 114, 96),
        (57, 140, 120),
        (66, 165, 142),
    ],
    np.float32,
)

# A step's three moments, the leg that carries it and the other: how far each
# is moved from its cut. The foot on the ground goes back by 19, 19 and 29 px a
# frame (its toes, flat, at 72, 91, 110 and 139 of a cut); in the row as drawn
# the near one's are at 63, 81, 77, 71, 66 and 95, so it slides to and fro.
STEP = [("reach", 0, 0), ("toes", -6, 0)]
WEIGHT = [("bent", 2, 0), ("trail", 4, 0)]
PASSING = [("straight", 15, 0), ("bent", 2, -13)]
# Each frame: its body, how far that sinks (as in the front and back rows), the
# legs, and whether the first of them is the near one. The bodies are in the order of their fists, which go
# against the near leg: 152, 147, 142 px along, then 134, 134, 142.
STEPS = [
    (2, 4, STEP, True),
    (3, 7, WEIGHT, True),
    (4, 0, PASSING, True),
    (7, 4, STEP, False),
    (7, 7, WEIGHT, False),
    (4, 0, PASSING, False),
]


def away(mask: np.ndarray) -> np.ndarray:
    return cv2.distanceTransform((~mask).astype(np.uint8), cv2.DIST_L2, 5)


def figure(sheet: np.ndarray, cut: int) -> np.ndarray:
    """A cut as float BGR (0..255) and alpha (0..1), nothing in it but its
    largest figure. An edge's alpha is what it has no blue over: put back on
    BLUE it is the sheet's px again, on a leg it leaves no navy line."""
    x, y = CUTS[cut]
    bgr = sheet[y : y + H, x : x + W].astype(np.float32)
    alpha = 1 - np.clip(bgr[..., 0] - bgr[..., 1:].max(axis=2), 0, 255) / 255
    alpha[alpha < 0.1] = 0
    alpha[away(alpha == 0) > BLEND] = 1
    a = np.maximum(alpha, 0.1)[..., None]
    out = np.dstack([np.clip((bgr - (1 - a) * BLUE) / a, 0, 255), alpha])
    _, labels, stats, _ = cv2.connectedComponentsWithStats((alpha > 0).astype(np.uint8))
    out[labels != 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))] = 0
    return out


def lit(pic: np.ndarray) -> np.ndarray:
    """What is no outline."""
    top = pic[..., 1:3].max(axis=2)
    return (top > 42) & (pic[..., 0] < top + 15) & (pic[..., 3] > 0.9)


def pieces(pic: np.ndarray, at: list[tuple[int, int]]) -> np.ndarray:
    """The lit pieces under the hip that the px `at` are in."""
    under = lit(pic)
    under[:HIP] = False
    _, labels = cv2.connectedComponents(under.astype(np.uint8), connectivity=4)
    found = [labels[y, x] for x, y in at]
    if 0 in found:
        sys.exit(f"no leg at {at[found.index(0)]}: is it goblin-walk-1.png?")
    return np.isin(labels, found)


def body(sheet: np.ndarray, cut: int) -> tuple[np.ndarray, np.ndarray]:
    """A cut without its legs, and its lit px."""
    pic = figure(sheet, cut)
    legs = pieces(pic, OWN_LEGS[cut])
    own = lit(pic) & ~legs
    near = away(own)
    off = away(legs)
    keep = (near <= LINE) & ~legs | (near < off)
    keep[:HIP] = True
    pic[~keep] = 0
    # the line both shared, with none of the leg's green in it
    pic[(near > 0) & (near <= HEM) & (off <= HEM) & (off <= near + 2)] = (0, 0, 0, 1)
    if cut == 7:
        # the tip of the far ear, which no other column has: it would blink
        pic[14:50, 50:78] = figure(sheet, 6)[14:50, 50:78]
    return pic, own


def leg(sheet: np.ndarray, name: str, near: bool) -> np.ndarray:
    """A leg and its outline, in the colours of the near or the far one."""
    cut, at, was_near = LEGS[name]
    pic = figure(sheet, cut)
    mine = pieces(pic, at)
    others = lit(pic) & ~mine
    line = away(mine)
    pic[(line > RIM) | (line > LINE) & (away(others) <= RIM)] = 0
    pic[others & (line <= LINE)] = (0, 0, 0, 1)
    # and the crumbs that leaves of what the other's line was
    _, labels, stats, _ = cv2.connectedComponentsWithStats(
        (pic[..., 3] > 0.5).astype(np.uint8), connectivity=4
    )
    pic[~np.isin(labels, np.where(stats[:, cv2.CC_STAT_AREA] > 40)[0])] = 0
    pic[(labels == 0) & (away(labels > 0) > 1.5)] = 0
    dark = ~mine
    pic[dark, 0] = np.minimum(pic[dark, 0], pic[dark, 1:3].max(axis=1))
    # as drawn, but for the brown a near leg has at its hip
    paint = mine if not (near and was_near) else mine & (pic[..., 2] > pic[..., 1])
    grey = np.array([0.114, 0.587, 0.299], np.float32)
    have = pic[paint][:, :3] @ grey
    ramp, to = (NEAR if was_near else FAR) @ grey, NEAR if near else FAR
    pic[paint, :3] = np.stack(
        [np.interp(have, ramp, to[:, i]) for i in range(3)], axis=1
    )
    return pic


def over(under: np.ndarray, pic: np.ndarray, dx: int, dy: int) -> np.ndarray:
    """`pic` over the cell `under`, moved from where its cut has it."""
    x, y = MIDDLE - HEAD + dx, FEET - GROUND + dy
    put = np.zeros_like(under)
    rows = min(H, CELL - y)
    put[y : y + rows, x : x + W] = pic[:rows]
    a, below = put[..., 3:], under[..., 3:]
    alpha = a + below * (1 - a)
    colour = put[..., :3] * a + under[..., :3] * below * (1 - a)
    return np.dstack([colour / np.maximum(alpha, 1e-6), alpha])


def cell(pic: np.ndarray) -> np.ndarray:
    a = pic[..., 3:]
    return (pic[..., :3] * a + np.array(BLUE) * (1 - a) + 0.5).astype(np.uint8)


def empty() -> np.ndarray:
    return np.zeros((CELL, CELL, 4), np.float32)


def frame(
    sheet: np.ndarray, cut: int, sinks: int, legs: list, first_near: bool
) -> np.ndarray:
    # the far leg first, whichever carries
    order = legs[::-1] if first_near else legs
    out = empty()
    for (name, dx, dy), near in zip(order, (False, True)):
        out = over(out, leg(sheet, name, near), dx, dy)
    pic, own = body(sheet, cut)
    out = over(out, pic, 0, sinks)
    # the slits between the hem and the legs, which are its shadow
    hem = np.zeros((CELL, CELL), bool)
    x, y = MIDDLE - HEAD, FEET - GROUND + sinks
    hem[y + HIP : y + H, x + 80 : x + 140] = own[HIP:, 80:140][: CELL - y - HIP]
    solid = (out[..., 3] > 0.5).astype(np.uint8)
    round_ = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (SLIT, SLIT))
    shut = cv2.morphologyEx(solid, cv2.MORPH_CLOSE, round_) > 0
    shut &= (away(hem) <= 2 * SLIT) & (out[..., 3] < 1)
    out[shut, :3] *= out[shut, 3:]
    out[shut, 3] = 1
    return cell(out)


def side_row(sheet: np.ndarray) -> list[np.ndarray]:
    """`side side1..side6` of goblin-walk-1.png (BGR), a cell each: 256x256
    BGR on BLUE, the feet on row 246, the head's middle over column 128."""
    stand = cell(over(empty(), figure(sheet, 1), 0, 0))
    return [stand] + [frame(sheet, *step) for step in STEPS]


def main() -> None:
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    folder = Path(sys.argv[1])
    folder.mkdir(parents=True, exist_ok=True)
    sheet = cv2.imread(str(SHEET))
    if sheet is None:
        sys.exit(f"cannot read {SHEET}")
    row = np.hstack(side_row(sheet))
    cv2.imwrite(str(folder / "side.png"), row)
    big = cv2.resize(row, None, fx=3, fy=3, interpolation=cv2.INTER_NEAREST)
    cv2.imwrite(str(folder / "side-3x.png"), big)
    # as tall as on a map, 52px
    size = (round(row.shape[1] * 5 / 18), round(CELL * 5 / 18))
    small = cv2.resize(row, size, interpolation=cv2.INTER_AREA)
    small = cv2.resize(small, None, fx=4, fy=4, interpolation=cv2.INTER_NEAREST)
    cv2.imwrite(str(folder / "side-map-4x.png"), small)


if __name__ == "__main__":
    main()
