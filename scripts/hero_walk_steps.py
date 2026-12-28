"""The steps of the hero's walk, made of the drawn frames' own parts.

hero-walk-sheet.py hands over the frames its sheets have, each in a cell of
256x256 with its feet on FEET; here they are put together so that a loop is
two steps, one a foot, and the arms swing against the legs.

- To a side the sheets draw a landing in the first, the third and the fifth
  frame of the six, and no frame at all with the far leg down and the near one
  passing it: the hero limped. The far fist is out in front in all six.
- Down, the arms are furthest out two frames after the foot has landed, and
  the body never sinks.
- Up, each frame has a head of its own, 0 to 3 px of the map higher or lower.
"""

import cv2
import numpy as np

CELL = 256
OUTLINE = (15, 11, 13)
Cell = np.ndarray


def solid(cell: Cell, green: tuple) -> np.ndarray:
    return np.abs(cell.astype(int) - np.array(green)).sum(axis=2) > 90


def area(points: list) -> np.ndarray:
    mask = np.zeros((CELL, CELL), np.uint8)
    cv2.fillPoly(mask, [np.array(points, np.int32)], 1)
    return mask > 0


def put(out: Cell, cell: Cell, mask: np.ndarray, dx: int = 0, dy: int = 0) -> None:
    ys, xs = np.where(mask)
    y, x = ys + dy, xs + dx
    inside = (y >= 0) & (y < CELL) & (x >= 0) & (x < CELL)
    out[y[inside], x[inside]] = cell[ys[inside], xs[inside]]


def shift_to(cell: Cell, like: Cell, zone: np.ndarray, reach: int = 16) -> tuple:
    """How far (dx, dy) what `like` has in the zone is from there in the cell."""
    ys, xs = np.where(zone)
    ys, xs = ys[::3], xs[::3]
    want = like[ys, xs].astype(int)

    def off(move: tuple) -> int:
        y = np.clip(ys + move[1], 0, CELL - 1)
        x = np.clip(xs + move[0], 0, CELL - 1)
        return int(np.abs(cell[y, x].astype(int) - want).sum())

    span = range(-reach, reach + 1)
    return min(((dx, dy) for dy in span for dx in span), key=off)


def with_head(cell: Cell, like: Cell, head: np.ndarray, green: tuple, at=None) -> Cell:
    """The cell with the head of another, `head` its place there: where its own
    was, or that far (dx, dy) from there."""
    dx, dy = at or shift_to(cell, like, head & solid(like, green))
    out = cell.copy()
    moved = np.zeros((CELL, CELL, 3), np.uint8)
    put(moved, np.ones((CELL, CELL, 3), np.uint8), head, dx, dy)
    # its own hair may stand out over the other's place, up to the cell's top
    own = np.logical_or.accumulate(moved[::-1, :, 0] > 0, axis=0)[::-1]
    out[own] = green
    put(out, like, head & solid(like, green), dx, dy)
    return out


def sunk(cell: Cell, row: int, rows: int, green: tuple) -> Cell:
    """The cell with what is above a row that many px lower: the legs bend."""
    out = cell.copy()
    out[rows:row] = cell[: row - rows]
    out[:rows] = green
    return out


# ---- to a side: a run. Frames of the row, from 1.
# The head, down to the scarf, in the first frame.
SIDE_HEAD = area(
    [(0, 0), (255, 0), (255, 150), (166, 150), (158, 156), (148, 158), (138, 157)]
    + [(128, 153), (119, 147), (110, 140), (100, 137), (88, 138), (78, 140), (0, 140)]
)
# the legs, under the skirt's hem
SIDE_LEGS = {
    1: [(63, 209), (76, 208), (92, 209), (100, 214), (107, 213), (112, 205)]
    + [(116, 198), (120, 205), (127, 210), (135, 209), (140, 200), (138, 189)]
    + [(154, 194), (175, 225), (175, 255), (50, 255), (50, 218), (63, 217)],
    2: [(66, 214), (76, 206), (90, 209), (100, 213), (110, 213), (116, 205)]
    + [(119, 200), (124, 207), (131, 210), (139, 207), (143, 202), (141, 190)]
    + [(152, 196), (160, 225), (160, 255), (55, 255), (55, 216)],
    4: [(60, 214), (79, 199), (93, 204), (108, 204), (114, 196), (121, 182)]
    + [(124, 181), (139, 178), (141, 172), (170, 180), (170, 225), (140, 255)]
    + [(60, 255)],
    5: [(55, 212), (80, 205), (92, 208), (104, 212), (111, 210), (116, 200)]
    + [(140, 202), (147, 196), (165, 215), (165, 255), (50, 255)],
    6: [(72, 215), (82, 203), (95, 206), (107, 208), (114, 204), (118, 199)]
    + [(124, 205), (131, 207), (139, 204), (143, 198), (142, 190), (150, 196)]
    + [(155, 225), (155, 255), (65, 255)],
}
# the far arm, from where it leaves the chest
SIDE_FAR = {
    1: [(139, 166), (149, 164), (180, 160), (180, 200), (145, 198), (137, 190)]
    + [(137, 178)],
    2: [(139, 173), (148, 171), (152, 160), (155, 155), (185, 155), (185, 192)]
    + [(141, 190), (139, 180)],
    4: [(146, 158), (149, 151), (152, 143), (172, 143), (172, 176), (146, 175)],
    5: [(147, 169), (152, 164), (170, 170), (170, 203), (139, 203), (139, 180)]
    + [(143, 176)],
}
# what a far arm taken away leaves open of the chest and the hip behind it
SIDE_BARE = {
    5: [(139, 174), (146, 169), (146, 182), (147, 196), (146, 206), (137, 206)]
}
CLOTH = (44, 38, 40)
# The far fist: the first frame's came darker than the others', so it gets the
# second's, this far off. The sleeve it comes out of is shaded: its gold trim
# touches the fist, and hero-regions.py takes a brown at a gold for leather (the
# fist was purple in one of the looks).
SIDE_FIST = {
    1: area([(146, 164), (174, 164), (174, 198), (146, 198)]),
    2: area([(152, 157), (180, 157), (180, 190), (152, 190)]),
}
FIST_MOVE = (-6, 8)
SLEEVE_SHADE = 0.55
# between the rear leg and the front one
SIDE_SPLIT = 112
# A far leg's shade; both of a frame's are drawn as bright as a near one.
FAR_SHADE = 0.68
# Each step: the frame its body is of and the one its legs are of, how far the
# body stands off where its own legs had it, the far arm (how far it is drawn
# in; None: behind the body), the far leg where it is not drawn as one, and how
# far back the legs are moved: the foot on the ground goes back by what the hero
# goes on in a frame (20 px of the map; 22 and 18 here).
# Landing, pushing off, in the air; then on the other leg. In the air the body
# is 8 px higher (3 on a map).
SIDE_STEPS = [
    (1, 1, (0, 0), (0, 0), None, 0),
    (2, 2, (0, 0), (-13, 7), None, 0),
    (4, 4, (0, 3), None, "front", 0),
    (5, 5, (0, 4), None, "front", 0),
    (2, 6, (0, -1), (-13, 7), "rear", -7),
    (1, 4, (3, -10), (0, 0), "rear", 0),
]


def side_steps(row: list, green: tuple) -> list:
    """The six steps to a side of the row's frames (0: stood still)."""
    columns = np.arange(CELL)[None, :].repeat(CELL, axis=0)

    first = row[1].copy()
    sleeve = area(SIDE_FAR[1]) & solid(first, green)
    first[sleeve] = (first[sleeve] * SLEEVE_SHADE).astype(np.uint8)
    first[SIDE_FIST[1]] = green
    put(first, row[2], SIDE_FIST[2] & solid(row[2], green), *FIST_MOVE)
    row = [row[0], first, *row[2:]]

    def step(body: int, legs: int, move: tuple, far_arm, far_leg, back: int) -> Cell:
        if (body, move, far_arm) == (1, (0, 0), (0, 0)):
            return row[1]
        out = np.full((CELL, CELL, 3), green, np.uint8)
        whole = with_head(row[body], row[1], SIDE_HEAD, green) if body != 1 else row[1]
        shape = solid(whole, green)
        far = area(SIDE_FAR[body]) & shape
        upper = shape & ~far & ~area(SIDE_LEGS[body])
        whole = whole.copy()
        if far_arm != (0, 0):
            # the edge the arm leaves gets an outline of its own
            if body in SIDE_BARE and far_arm is None:
                bare = area(SIDE_BARE[body]) & ~(upper & ~far)
                whole[bare] = CLOTH
                upper |= bare
            near = cv2.dilate(far.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
            rim = cv2.erode(upper.astype(np.uint8), np.ones((3, 3), np.uint8)) == 0
            whole[upper & near & rim] = OUTLINE
        below = row[legs].copy()
        under = area(SIDE_LEGS[legs]) & solid(below, green)
        if far_leg:
            leg = under & (columns < SIDE_SPLIT) == (far_leg == "rear")
            leg &= under
            below[leg] = (below[leg] * FAR_SHADE).astype(np.uint8)
        below = np.roll(below, back, axis=1)
        under = np.roll(under, back, axis=1)
        # the thighs go on up under the hem
        for x in range(72, 146):
            ys = np.where(under[:, x])[0]
            if len(ys) and ys[0] < 222:
                top = ys[0]
                out[top - 18 : top, x] = below[min(top + 6, CELL - 1), x]
        put(out, below, under)
        # the body, its far arm behind it, over them; no green between
        layer = np.full((CELL, CELL, 3), green, np.uint8)
        if far_arm is not None:
            put(layer, whole, far, *far_arm)
        put(layer, whole, upper)
        put(out, layer, solid(layer, green), *move)
        shape = solid(out, green)
        filled = cv2.morphologyEx(
            shape.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((7, 1), np.uint8)
        )
        hem = np.zeros((CELL, CELL), bool)
        hem[184:222, 82:148] = True
        out[(filled > 0) & ~shape & hem] = OUTLINE
        # nor specks of it the seams shut in
        open_, label, stats, _ = cv2.connectedComponentsWithStats(
            (~solid(out, green)).astype(np.uint8), connectivity=4
        )
        for i in range(1, open_):
            if stats[i, cv2.CC_STAT_AREA] < 40:
                out[label == i] = OUTLINE
        # and an outline along what was cut
        shape = solid(out, green)
        rim = cv2.erode(shape.astype(np.uint8), np.ones((3, 3), np.uint8)) == 0
        hem[160:222, 60:150] = True
        out[shape & rim & hem] = OUTLINE
        return out

    return [step(*s) for s in SIDE_STEPS]


# ---- toward the camera and away from it: a walk
# the skirt and the legs, between the hands
FRONT_LOWER = area(
    [(97, 184), (161, 184), (163, 200), (172, 214), (172, 255), (85, 255), (85, 214)]
    + [(95, 200)]
)
BELT = area([(100, 172), (156, 172), (156, 184), (100, 184)])
# What a step sinks by from the foot's landing on (sheet px, 3.1 to one on the
# map), and the row over the knees where it does.
FRONT_SINK = ((3, 206), (6, 206), (0, 206))


def front_steps(row: list, green: tuple) -> list:
    """The first step toward the camera: the foot lands with the other arm at
    its furthest, the weight comes on it, the other foot passes it."""
    arms = (3, 2, 1)
    out = []
    for step, arm in enumerate(arms, 1):
        dx, dy = shift_to(row[arm], row[step], BELT, 6)
        cell = row[arm].copy()
        zone = np.zeros((CELL, CELL, 3), np.uint8)
        put(zone, np.ones((CELL, CELL, 3), np.uint8), FRONT_LOWER, dx, dy)
        cell[zone[:, :, 0] > 0] = green
        put(cell, row[step], FRONT_LOWER, dx, dy)
        # its feet where they were
        if dy > 0:
            cell = np.vstack([cell[dy:], np.full((dy, CELL, 3), green, np.uint8)])
        elif dy < 0:
            cell = sunk(cell, CELL, -dy, green)
        rows, at = FRONT_SINK[step - 1]
        out.append(sunk(cell, at, rows, green) if rows else cell)
    return out


BACK_HEAD = area([(0, 0), (255, 0), (255, 139), (0, 139)])
# the scarf's and the shoulders' rows, by which a frame's height is known
BACK_NECK = area([(100, 142), (156, 142), (156, 160), (100, 160)])
# passing, landing, the weight on it
BACK_SINK = (0, 5, 3)
BACK_KNEE = 212


def back_steps(row: list, green: tuple) -> list:
    """The six steps away from the camera, with one head and one rise and fall."""
    out = []
    for i, cell in enumerate(row[1:]):
        neck = shift_to(cell, row[1], BACK_NECK)
        cell = with_head(cell, row[1], BACK_HEAD, green, neck)
        rows = BACK_SINK[i % 3] - neck[1]
        out.append(sunk(cell, BACK_KNEE, rows, green) if rows > 0 else cell)
    return out
