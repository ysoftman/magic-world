"""The goblin's walk sheet put together from the one that was handed over.

    ~/.local/share/mise/installs/python/3.14/bin/python3 -I scripts/goblin-walk-sheet.py [folder]

reads   art-src/sheets/goblin-walk-1.png  as it was handed over (7x4, blue)
writes  art-src/sheets/goblin-walk.png    7x4, what pack-sheets.py packs (MAP)
        and into the folder, if one is named, strips of the rows to look at

As it came it does not walk: five of the six steps to the front stand on the
same foot, and five of those to the back, where the club is in the other hand;
no body sinks on its foot; and the fourth row starts with two side views, not
the front and the back, and is drawn larger than the third (its heads by 2-3%,
its stands 11-13 px taller). But the seven bodies of a row are one drawing
within a px or two, and black outlines part the arms and the legs from them.
So a frame here is the row's standing body (its first column) over two legs
from any of them, its free arm where the step has it (PICKS). The legs reach
up behind the skirt, so the body goes down on them with no cut to show.
Nothing is resized. The third row is goblin_walk_side.py's. Of the fourth's as
they came only the last three are kept (notice, alert, alert2).
"""

import importlib.util
import sys
from pathlib import Path

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "art-src" / "sheets"
SIDE = ROOT / "scripts" / "goblin_walk_side.py"
COLS, ROWS, CELL = 7, 4, 256
BLUE = (255, 0, 0)
BLACK = (3, 3, 5)
# a cell's feet line from its top, and the column the head is over
FEET, MIDDLE = 246, 128

# A cut of the sheet: W x H from (x, y), a column's x such that the belts and
# the heads of its row lie on one another. The back's are turned left to right
# whole, which puts the club in the hand that has it in front. Every point
# below is in a cut.
W, H = 220, 212
CUTS = {
    "front": (32, (6, 220, 437, 651, 870, 1085, 1302)),
    "back": (274, (12, 231, 448, 664, 878, 1094, 1310)),
    # the third row's stand alone
    "side": (519, (9,)),
}
# the lowest row of the standing one's feet, and the middle of its head
STAND = {"front": (198, 115), "back": (196, 111), "side": (194, 115)}
# what a skirt hangs about, twice: turned legs turn on it
AXIS = {"front": 235, "back": 219}

# A px is of a fill if it is lighter than this: the outlines and the shade
# under the skirt are not, and they part every fill used here from the next.
DARK = 60
# how far an outline reaches from its fill
RIM = 6
# What is no gap but where the outlines of two pieces miss each other: a crumb
# of so many px (the least drawn, between the club and the fur, is over it),
# and a slit under the hem so wide.
CRUMB, SLIT = 24, 5
# The legs are cut off at this row, under every tooth of the skirt, and go on
# up behind it in the shade the standing one's have there.
HEM = 174
SHADE = (36, 62, 58)
# What begins over this row is the body's: all but the legs.
WAIST = 146

# The free arm. In front its fist hides the skirt's corner, which is the
# sixth's there, the one that holds its fist off it; the fist moves, the arm
# over it stays. Behind, it is one of the seven's, under the fur and the
# body's outline.
ARM = {
    "front": [
        (149, 120), (150, 117), (157, 107), (169, 107), (190, 122), (190, 163),
        (146, 163), (146, 126), (149, 126),
    ],
    "back": [
        (30, 104), (78, 104), (78, 126), (80, 130), (80, 136), (77, 143),
        (72, 153), (68, 161), (30, 161),
    ],
}  # fmt: skip
CORNER = [
    (146, 126), (149, 126), (149, 139), (151, 146), (154, 152), (158, 159),
    (161, 168), (142, 168), (142, 144), (146, 142),
]  # fmt: skip
SHOULDER = [(148, 118), (156, 106), (172, 106), (190, 121), (190, 126), (148, 126)]
# the outline between the two, as long as the fist goes down
WRIST = [(150, 122), (173, 122), (175, 132), (150, 132)]
FIST = [(160, 140), (160, 128)]
# the fourth's lifted knee, over the skirt and as light where they meet
KNEE = [
    (129, 153), (139, 153), (142, 157), (142, 163), (144, 167), (145, 170),
    (145, 176), (142, 179), (141, 183), (131, 183), (129, 179), (125, 175),
    (124, 167), (123, 163), (125, 158),
]  # fmt: skip

# A leg: its column (from 1), a px of it, and how far down it is moved against
# the one it is with. The later of two is over the other.
LEGS = {
    "front": {
        "stand": [(1, (100, 185), 0), (1, (135, 185), 0)],
        # the foot in front comes down, the other still on its toes
        "step": [(5, (133, 178), 3), (5, (108, 185), 0)],
        "step2": [(7, (105, 179), 3), (7, (128, 185), 0)],
        # the other has just left the ground
        "weight": [(5, (133, 178), 0), (6, (108, 185), 0)],
        # its knee comes past, over the skirt
        "pass": [(4, (115, 185), 0)],
    },
    "back": {
        "stand": [(1, (95, 180), 0), (1, (122, 185), 0)],
        # the far foot comes down, the other behind on its toes, sole up
        "step": [(2, (93, 185), 8), (2, (117, 195), 0)],
        "step2": [(6, (124, 183), 8), (6, (100, 195), 0)],
        "weight": [(7, (95, 182), 0), (7, (116, 190), 0)],
        # its sole goes up beside the calf
        "pass": [(7, (95, 182), -5), (7, (116, 190), 0)],
    },
    "side": {"stand": [(1, (100, 176), 0), (1, (120, 185), 0)]},
}
# Each step of the walk: its legs, whether they are turned left to right, how
# far the body is down on them, and the free arm: in front how far the fist is
# from where it hangs (up and out behind the body, down and in before it),
# behind the column it is taken from. The body is a px of the map down on a
# step and two with the weight on it, as in the gait-goblin guide.
TURNED = True
PICKS = {
    "front": [
        ("step2", False, 4, (1, -5)),
        ("weight", TURNED, 7, (1, -3)),
        ("pass", TURNED, 0, (0, 0)),
        ("step", False, 4, (-1, 3)),
        ("weight", False, 7, (0, 2)),
        ("pass", False, 0, (0, 0)),
    ],
    "back": [
        ("step", False, 4, 4),
        ("weight", TURNED, 7, 7),
        ("pass", TURNED, 0, 3),
        ("step2", False, 4, 5),
        ("weight", False, 7, 7),
        ("pass", False, 0, 3),
    ],
}
# The breath let out, a px of the map: idle2, back2 and sideOut.
OUT = {
    "front": ("stand", False, 4, (0, 0)),
    "back": ("stand", False, 4, 1),
    "side": ("stand", False, 4, None),
}
# The side's eyes shut: the fourth row's fourth has them so, on a head that
# lies on the stand's from this corner of the sheet. Skin is all there is
# along the edge, on both.
SHUT = (660, 759)
EYE = [(76, 64), (90, 51), (100, 48), (109, 48), (109, 76), (84, 77), (77, 72)]


def cut(sheet: np.ndarray, way: str, col: int) -> np.ndarray:
    """A figure as float BGRA, 0..255 and 0..1: what its outline has of the
    background is taken out of it, so it can lie over another piece."""
    y, xs = CUTS[way]
    x = xs[col - 1]
    a = sheet[y : y + H, max(x, 0) : x + W].astype(np.float32)
    a = cv2.copyMakeBorder(a, 0, 0, 0, W - a.shape[1], cv2.BORDER_CONSTANT, value=BLUE)
    if way == "back":
        a = a[:, ::-1].copy()
    other = np.maximum(a[..., 1], a[..., 2])
    spill = a[..., 0] - other
    alpha = 1 - np.clip((spill - 14) / 200, 0, 1)
    a[..., 0] = np.where(alpha < 1, np.minimum(a[..., 0], other + 6), a[..., 0])
    return np.dstack([a, alpha])


def inside(points: list) -> np.ndarray:
    mask = np.zeros((H, W), np.uint8)
    cv2.fillPoly(mask, [np.array(points, np.int32)], 1)
    return mask > 0


def fills(a: np.ndarray) -> np.ndarray:
    """The figure's fills, each its own number, 0 the outlines and about it."""
    light = (a[..., :3].max(axis=2) > DARK) & (a[..., 3] == 1)
    return cv2.connectedComponents(light.astype(np.uint8), connectivity=4)[1]


def reach(mask: np.ndarray) -> np.ndarray:
    """How far each px is from the mask."""
    return cv2.distanceTransform((~mask).astype(np.uint8), cv2.DIST_L2, 5)


def piece(a: np.ndarray, fill: np.ndarray, rest: np.ndarray, line: float) -> np.ndarray:
    """A fill of the figure and its outline: the dark px nearer to it than to
    the rest of the fills, and all within `line` of it, drawn black."""
    near = reach(fill)
    own = (near <= RIM) & (near <= reach(rest)) & ~rest
    out = a.copy()
    drawn = (near <= line) & ~fill & ~own
    out[drawn] = (*BLACK, 1)
    out[~(fill | own | drawn), 3] = 0
    return out


def over(top: np.ndarray, under: np.ndarray, dx: int = 0, dy: int = 0) -> np.ndarray:
    """`top`, moved, over `under`."""
    top = cv2.warpAffine(top, np.float32([[1, 0, dx], [0, 1, dy]]), (W, H), flags=0)
    a, b = top[..., 3:], under[..., 3:] * (1 - top[..., 3:])
    rgb = (top[..., :3] * a + under[..., :3] * b) / np.maximum(a + b, 1e-6)
    return np.dstack([rgb, a + b])


def turned(a: np.ndarray, way: str) -> np.ndarray:
    out = np.zeros_like(a)
    x = np.arange(W)
    x = x[(AXIS[way] - x >= 0) & (AXIS[way] - x < W)]
    out[:, x] = a[:, AXIS[way] - x]
    return out


def leg(a: np.ndarray, at: tuple) -> np.ndarray:
    """A leg from the hem down, and on up behind the skirt."""
    numbers = fills(a)
    fill = numbers == numbers[at[1], at[0]]
    out = piece(a, fill, (numbers > 0) & ~fill, 0)
    out[:HEM, :, 3] = 0
    xs = np.where(out[HEM, :, 3] > 0.5)[0]
    left, right = xs.min(), xs.max() + 1
    out[HEM - 24 : HEM, left:right] = (*BLACK, 1)
    out[HEM - 24 : HEM, left + 4 : right - 4] = (*SHADE, 1)
    return out


def body(cuts: list, way: str) -> np.ndarray:
    """The standing one without its legs and its free arm."""
    a = cuts[0].copy()
    if way in ARM:
        a[inside(ARM[way])] = 0
    if way == "front":
        corner = inside(CORNER)
        a[corner] = cuts[5][corner]
    numbers = fills(a)
    upper = np.isin(numbers, np.unique(numbers[:WAIST])) & (numbers > 0)
    out = piece(a, upper, (numbers > 0) & ~upper, 4)
    # over the waist there is nothing to part it from
    out[:WAIST] = a[:WAIST]
    return out


def frame(cuts: list, way: str, pick: tuple, stand: np.ndarray) -> np.ndarray:
    legs, turn, down, arm = pick
    ground = STAND[way][0]
    out = np.zeros((H, W, 4), np.float32)
    for col, at, lower in LEGS[way][legs]:
        out = over(leg(cuts[col - 1], at), out, 0, lower)
    low = int(np.where((out[..., 3] > 0.5).any(axis=1))[0].max())
    knee = None
    if way == "front" and legs == "pass":
        a = cuts[3]
        fill = inside(KNEE)
        knee = piece(a, fill, (fills(a) > 0) & ~fill, 2)
    if turn:
        out = turned(out, way)
        knee = turned(knee, way) if knee is not None else None
    out = over(out, np.zeros_like(out), 0, ground - low)
    if way == "back":
        a = cuts[arm - 1].copy()
        # its outline too, under the body's
        a[~(cv2.dilate(inside(ARM[way]).astype(np.uint8), np.ones((5, 5))) > 0)] = 0
        out = over(a, out, 0, down)
    out = over(stand, out, 0, down)
    if knee is not None:
        out = over(knee, out, 0, ground - low)
    if way == "front":
        a = cuts[0]
        numbers = fills(a)
        fist = np.isin(numbers, [numbers[y, x] for x, y in FIST])
        shoulder = a.copy()
        shoulder[~inside(SHOULDER)] = 0
        wrist = np.zeros_like(a)
        wrist[inside(WRIST)] = (*BLACK, 1)
        shoulder = over(shoulder, wrist)
        out = over(shoulder, out, 0, down)
        out = over(piece(a, fist, (numbers > 0) & ~fist, 3), out, arm[0], down + arm[1])
    # the slits and the crumbs of background left between two pieces' outlines
    solid = (out[..., 3] > 0.5).astype(np.uint8)
    round_ = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (SLIT, SLIT))
    shut = (cv2.morphologyEx(solid, cv2.MORPH_CLOSE, round_) > 0) & (solid == 0)
    shut[: WAIST + down], shut[HEM + down + SLIT :] = False, False
    out[shut] = (*BLACK, 1)
    n, labels, stats, _ = cv2.connectedComponentsWithStats(
        (out[..., 3] < 1).astype(np.uint8), connectivity=4
    )
    for i in range(1, n):
        if stats[i, cv2.CC_STAT_AREA] <= CRUMB:
            at = labels == i
            out[at] = (*BLACK, 1)
    return out


def blink(sheet: np.ndarray, a: np.ndarray) -> np.ndarray:
    """The side's stand with its eyes shut."""
    x, y = SHUT
    out, eye = a.copy(), inside(EYE)
    out[eye, :3] = sheet[y : y + H, x : x + W][eye]
    return out


def on_blue(a: np.ndarray, way: str) -> np.ndarray:
    """The figure in its cell, on its feet line and its head over the middle."""
    ground, head = STAND[way]
    cell = np.full((CELL, CELL, 3), BLUE, np.float32)
    ys, xs = np.where(a[..., 3] > 0)
    alpha = a[ys, xs, 3:]
    cell[ys - ground + FEET, xs - head + MIDDLE] = a[ys, xs, :3] * alpha + np.array(
        BLUE, np.float32
    ) * (1 - alpha)
    return (np.clip(cell, 0, 255) + 0.5).astype(np.uint8)


def as_drawn(sheet: np.ndarray, row: int) -> list[np.ndarray]:
    """A row's figures as they came, each in its cell on its own lowest row,
    its box over the middle."""
    empty = np.sqrt(((sheet.astype(np.float32) - BLUE) ** 2).sum(axis=2)) < 90
    n, labels, stats, _ = cv2.connectedComponentsWithStats((~empty).astype(np.uint8))
    big = sorted(range(1, n), key=lambda i: -stats[i, cv2.CC_STAT_AREA])
    big = sorted(big[: COLS * ROWS], key=lambda i: stats[i, cv2.CC_STAT_TOP])
    row_of = sorted(big[(row - 1) * COLS : row * COLS], key=lambda i: stats[i, 0])
    out = []
    for i in row_of:
        x, _, w, _, _ = stats[i]
        own = (labels == i).astype(np.uint8)
        # with what its outline has blended into the background
        ys, xs = np.where(cv2.dilate(own, np.ones((5, 5), np.uint8)) > 0)
        low = np.where(own.any(axis=1))[0].max()
        cell = np.full((CELL, CELL, 3), BLUE, np.uint8)
        cell[ys - low + FEET, xs - (2 * x + w) // 2 + MIDDLE] = sheet[ys, xs]
        out.append(cell)
    return out


def side(sheet: np.ndarray) -> list[np.ndarray]:
    """The third row: goblin_walk_side.py's, or as it came without that."""
    if not SIDE.exists():
        print(f"no {SIDE.name}: the third row is as it was drawn")
        return as_drawn(sheet, 3)
    spec = importlib.util.spec_from_file_location("goblin_walk_side", SIDE)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module.side_row(sheet)


def main() -> None:
    path = SRC / "goblin-walk-1.png"
    sheet = cv2.imread(str(path))
    if sheet is None:
        sys.exit(f"cannot read {path}")
    rows, rest = [], []
    for way, (_, xs) in CUTS.items():
        cuts = [cut(sheet, way, col) for col in range(1, len(xs) + 1)]
        stand = body(cuts, way)
        rest.append(on_blue(frame(cuts, way, OUT[way], stand), way))
        if way == "side":
            rows.append(side(sheet))
            rest.append(on_blue(blink(sheet, cuts[0]), way))
            continue
        # the standing one as it came
        rows.append(
            [on_blue(cuts[0], way)]
            + [on_blue(frame(cuts, way, pick, stand), way) for pick in PICKS[way]]
        )
    rows.append(rest + as_drawn(sheet, 4)[4:])
    out = np.vstack([np.hstack(row) for row in rows])
    if out.shape != (CELL * ROWS, CELL * COLS, 3):
        sys.exit(f"the rows make {out.shape}")
    cv2.imwrite(str(SRC / "goblin-walk.png"), out)
    print(f"goblin-walk.png {out.shape[1]}x{out.shape[0]}")
    if len(sys.argv) > 1:
        folder = Path(sys.argv[1])
        folder.mkdir(parents=True, exist_ok=True)
        for name, row in zip(("front", "back", "side", "rest"), rows):
            strip = np.hstack([cell[40:252, 24:232] for cell in row])
            for i, part in enumerate((strip[:, : 208 * 4], strip[:, 208 * 4 :])):
                big = cv2.resize(part, None, fx=3, fy=3, interpolation=0)
                cv2.imwrite(str(folder / f"{name}-{i + 1}.png"), big)


if __name__ == "__main__":
    main()
