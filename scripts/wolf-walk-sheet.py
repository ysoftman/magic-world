"""The wolf's walk sheet, put together from the three that were handed over.

    ~/.local/share/mise/installs/python/3.14/bin/python3 -I scripts/wolf-walk-sheet.py [folder]

reads   art-src/sheets/wolf-walk-1.png     7x4, the whole card's
        art-src/sheets/wolf-walk-back.png  4x2, from behind alone
        art-src/sheets/wolf-walk-side.png  4x2, from the side alone
writes  art-src/sheets/wolf-walk.png       8x3: a way a row, its stand, its six
        steps and one more (pack-sheets.py MAPS)
        with a folder, its rows twice as large there too

All as they were handed over, on blue; nothing is resized.

The front is the first sheet's. Only the foreleg on the left reaches out or is
lifted in it, but each moment of a step is there: the reach (the fifth frame),
the weight on it (the third) and that leg swung past the other (the fourth). The
head is one drawing in the three and a black outline parts it and the tail from
the body, so the other step has the body turned left to right between the two
(FRONT). The stand, whose own head lacks a tuft of the mane and has its ears
wider apart, takes that head too.

That sheet's other rows have no walk in them: it goes on two legs in the second,
the near foreleg is ahead or under the shoulder in all of the third. Asked for
one way alone, on larger cells, both came right, a body that is one drawing over
legs that change (BACK, SIDE). Three places are mended with the same part of
another cell of their own sheet (MENDS): the round white eye it was startled
with, copied from the pose guide (prompt_guides/base.py `face`), and the
generator's star, over a haunch and beside a paw.
"""

import importlib.util
import sys
from pathlib import Path

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "art-src" / "sheets"
COLS, ROWS = 8, 3
WIDE, HIGH = 320, 300
BLUE = (255, 0, 0)
# a cell's feet line from its top, and the column its body is over
FEET, MIDDLE = 290, 160

# The two sheets of one way: their cells, the feet line in one, the column that
# goes over the middle (the head's from behind, the whole body's from the side)
# and theirs by the column in the layout (row and column, from 1).
W2, H2 = 312, 416
STEPS = [(1, 1), (1, 2), (1, 3), (1, 4), (2, 2), (2, 3), (2, 4), (2, 1)]
WAYS = {2: ("wolf-walk-back.png", 370, 121), 3: ("wolf-walk-side.png", 360, 156)}
# A part of a cell from another of its sheet: where to, from, whether that one
# is turned left to right, how far it moves, and its outline where it goes.
MENDS = {
    3: [
        # the eye and the brow of the stand
        (
            (2, 1),
            (1, 1),
            False,
            (7, -22),
            [(66, 196), (80, 182), (100, 176), (114, 184), (112, 206), (100, 214),
             (76, 216), (64, 208)],
        ),
        # the haunch the stand has over the same leg
        (
            (2, 4),
            (1, 1),
            False,
            (1, 0),
            [(195, 263), (204, 284), (226, 296), (204, 309), (199, 315), (190, 315),
             (183, 309), (163, 297), (180, 287)],
        ),
        # and the star's foot under it, on the ground's blue
        ((2, 4), (1, 1), False, (0, 90), [(190, 316), (194, 316), (194, 322), (190, 322)]),
    ],
    2: [
        # the paw of the other step
        (
            (2, 4),
            (1, 4),
            True,
            (-71, 0),
            [(192, 269), (199, 285), (219, 296), (199, 308), (192, 323), (185, 308),
             (165, 296), (185, 285)],
        ),
    ],
}  # fmt: skip

# The first row's cuts by their column on the sheet: W x H from (x, y), the
# corners set so that the muzzles lie on one another. Points below are in them.
W, H = 215, 206
CUTS = {1: (15, 26), 3: (465, 24), 4: (670, 24), 5: (886, 24)}
# the column the head and the chest are even about
AXIS = 98.5
# the frame whose head all of them have: each drawing of it is a px or two off
HEAD = 4
# the reaching foot's lowest row (the fifth's): the head is as high over it
REACH = 199
# The head's lower edge by the px from the axis: along the outline under the
# mane's tufts, the lower ones and the jaw.
JAW = [
    (-75, 127), (-42, 127), (-38, 133), (-34, 133), (-18, 126), (-15, 137),
    (15, 137), (18, 126), (34, 133), (38, 133), (42, 124), (75, 124),
]  # fmt: skip
# The body's edge toward the tail, along the outline they share, down to the
# tail's lowest row: its column by the row.
RUMP = {
    1: [(120, 150), (146, 150), (154, 142), (165, 140)],
    3: [(120, 149), (144, 149), (150, 140), (161, 139)],
    4: [(120, 152), (146, 150), (154, 141), (165, 139)],
    5: [(120, 151), (146, 149), (152, 143), (166, 141)],
}
# from where the tail is out from behind the mane: a column and a row
TAIL = (156, 111)
# how thick an outline is
LINE = 5

TURNED = True
# The frames put together, by their cell in the layout: the body's column on
# the sheet, whether it is turned, and how much lower than in the reach the
# head is carried.
FRONT = {
    (1, 1): (1, not TURNED, 0),  # idle
    (1, 2): (5, TURNED, 0),  # down1..6: the reach, the weight, the other past
    (1, 3): (3, TURNED, 3),
    (1, 4): (4, not TURNED, 0),
    (1, 5): (5, not TURNED, 0),
    (1, 6): (3, not TURNED, 3),
    (1, 7): (4, TURNED, 0),
    (1, 8): (1, not TURNED, 3),  # idle2: the breath let out
}


def packer():
    spec = importlib.util.spec_from_file_location(
        "pack", ROOT / "scripts" / "pack-sheets.py"
    )
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def one_way(row: int) -> list[np.ndarray]:
    """The cells of a way that came on a sheet of its own, mended."""
    file, feet, middle = WAYS[row]
    image = cv2.imread(str(SRC / file))
    if image is None:
        sys.exit(f"cannot read {SRC / file}")

    def cell(at: tuple[int, int], turn: bool = False) -> np.ndarray:
        r, c = at
        part = image[(r - 1) * H2 : r * H2, (c - 1) * W2 : c * W2]
        return part[:, ::-1] if turn else part

    for to, own, turn, (dx, dy), outline in MENDS[row]:
        mask = np.zeros((H2, W2), np.uint8)
        cv2.fillPoly(mask, [np.array(outline, np.int32)], 1)
        ys, xs = np.where(mask > 0)
        cell(to)[ys, xs] = cell(own, turn)[ys - dy, xs - dx]
    out = []
    for at in STEPS:
        whole = np.full((HIGH, WIDE, 3), BLUE, np.uint8)
        x, y = MIDDLE - middle, FEET - feet
        whole[:, max(x, 0) : x + W2] = cell(at)[-y : HIGH - y, max(-x, 0) : WIDE - x]
        out.append(whole)
    return out


def layers(
    rgba: np.ndarray, mask: np.ndarray, col: int, turn: bool
) -> dict[str, np.ndarray]:
    """The tail, the body (turned, or as it was drawn) and the head of a frame
    of the first row, as RGBA."""
    x, y = CUTS[col]
    pic = np.where(mask[..., None], rgba, 0)[y : y + H, x : x + W]
    rows, cols = np.mgrid[:H, :W]
    jaw = np.interp(cols - AXIS, *zip(*JAW, strict=True))
    rump = np.interp(rows, *zip(*RUMP[col], strict=True))
    behind = (cols > TAIL[0]) & (rows >= TAIL[1])
    head = (rows <= jaw) & ~behind
    tail = (behind | (rows > jaw) & (cols > rump)) & (rows <= RUMP[col][-1][0])
    # The two go on under the head, which may be carried higher over them:
    # their fur from right under it.
    first = np.minimum(np.floor(jaw).astype(int) + 1, H - 1)
    hid = head & (rows > jaw - 2 * LINE)
    long = np.where(hid[..., None], pic[first, cols], pic)
    body = long * (hid & (cols <= rump) | ~head & ~tail)[..., None]
    if turn:
        # both keep the outline they shared
        tail |= (cols > rump - LINE) & (rows > jaw) & (rows <= RUMP[col][-1][0])
    tail = long * (hid & (cols > rump) | tail)[..., None]
    if turn:
        # which is whole again along the body
        lit = (body[..., :3].max(axis=2) > 0.2) & (body[..., 3] > 0.9)
        away = cv2.distanceTransform((~lit).astype(np.uint8), cv2.DIST_L2, 5)
        edge = (cols > rump - LINE) & (rows <= RUMP[col][-1][0])
        line = np.clip(LINE + 0.5 - away, 0, 1) * edge
        body = over(np.dstack([np.zeros((H, W, 3)), line]), body)
        # about the axis: a column c goes to 2 * AXIS - c
        body = moved(body[:, ::-1], round(2 * AXIS) - W + 1)
    # the mane's outline over the tail, a little lower for the same reason
    hem = (rows > jaw) & (rows <= jaw + 2) & (abs(cols - AXIS - 50) <= 8)
    under = np.dstack([np.zeros((H, W, 3)), hem])
    return {
        "tail": tail,
        "body": body,
        "head": over(under, pic * head[..., None]),
    }


def over(under: np.ndarray, pic: np.ndarray) -> np.ndarray:
    a, below = pic[..., 3:], under[..., 3:]
    alpha = a + below * (1 - a)
    colour = pic[..., :3] * a + under[..., :3] * below * (1 - a)
    return np.dstack([colour / np.maximum(alpha, 1e-6), alpha])


def moved(pic: np.ndarray, dx: int) -> np.ndarray:
    out = np.zeros_like(pic)
    rows, cols = np.where(pic[..., 3] > 0)
    out[rows, cols + dx] = pic[rows, cols]
    return out


def step(parts: dict[str, np.ndarray], head: np.ndarray, sink: int) -> np.ndarray:
    """A cell with a frame of the first row, its lowest foot on the line."""
    lowest = int(np.where(parts["body"][..., 3] > 0)[0].max())
    cell = np.zeros((HIGH, WIDE, 4))
    x = MIDDLE - round(AXIS)
    down = FEET - lowest
    for pic, y in (
        (parts["tail"], down),
        (parts["body"], down),
        (head, FEET - REACH + sink),
    ):
        put = np.zeros_like(cell)
        put[y : y + H, x : x + W] = pic[: HIGH - y, : WIDE - x]
        cell = over(cell, put)
    # as pack-sheets.py keys it back: out at 0.24 of the way to the blue, in
    # at 0.5
    alpha = cell[..., 3:]
    share = np.where(alpha >= 1, 1, np.where(alpha > 0, 0.24 + 0.26 * alpha, 0))
    bgr = cell[..., 2::-1] * 255 * share + np.array(BLUE) * (1 - share)
    return bgr.round().astype(np.uint8)


def main() -> None:
    pack = packer()
    path = SRC / "wolf-walk-1.png"
    rgba = pack.load(path, 1)
    masks = pack.frames_of(rgba, 28, 7)
    out = np.full((HIGH * ROWS, WIDE * COLS, 3), BLUE, np.uint8)

    def put(row: int, col: int, cell: np.ndarray) -> None:
        out[(row - 1) * HIGH : row * HIGH, (col - 1) * WIDE : col * WIDE] = cell

    head = layers(rgba, masks[HEAD - 1], HEAD, False)["head"]
    for at, (col, turn, sink) in FRONT.items():
        put(*at, step(layers(rgba, masks[col - 1], col, turn), head, sink))
    for row in WAYS:
        for col, cell in enumerate(one_way(row), 1):
            put(row, col, cell)
    cv2.imwrite(str(SRC / "wolf-walk.png"), out)
    print(f"wolf-walk.png {out.shape[1]}x{out.shape[0]}")
    if len(sys.argv) > 1:
        big = cv2.resize(out, None, fx=2, fy=2, interpolation=cv2.INTER_NEAREST)
        cv2.imwrite(str(Path(sys.argv[1]) / "wolf-walk-2x.png"), big)


if __name__ == "__main__":
    main()
