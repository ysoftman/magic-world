"""The walk sheets of eight foes with no legs to walk on, put together from the
one that was handed over for each.

    ~/.local/share/mise/installs/python/3.14/bin/python3 -I scripts/map-walk-sheets.py [--only key[,key...]] [folder]

reads   art-src/sheets/<name>-walk-1.png  4x3, a hop's, a wing beat's or a
        flicker's four pictures a way: its front, its left side and its back
        art-src/sheets/<name>.png         the first battle sheet, for `alert`
writes  art-src/sheets/<name>-walk.png    4x4: a way a row, its four steps, then
        its stands and `alert` (pack-sheets.py MAP_OF_FOUR)
        with a folder, the sheet twice as large there too

The names and what is put right in each are in KINDS: --only takes its keys. The
fourth step of a way is its stand, as the slime's is. Nothing is resized but two
pictures of the king's (king), so a sheet takes one ratio in the packer.

The generator's star lies on the last cell of every sheet, on the stand from
behind. It is mended from the cell before it, or from the other side of the same
one, where the two are the same drawing.

What flies is placed by its face and not by its lowest px, which is a wing's tip
in one picture and a sting's in the next: the side is as far off the ground line
as leaves the eyes at the height they have from the front, so the face stays
where it is when it turns (`ground`). `alert` is the battle sheet's `charge`,
drawn larger than these, and moved so that its near eye falls on the side's once
both are packed, at the ratios `ratio` and `alert_ratio`.
"""

from __future__ import annotations

import argparse
import sys
from collections.abc import Callable
from dataclasses import dataclass
from pathlib import Path

import cv2
import numpy as np

# run with -I, which leaves this folder out of the path
sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.dont_write_bytecode = True

from battle_cuts.rig import FEET, Pic, cut, moved, over, tidied, without
from walk_cells import SRC, cuts_script, enlarged, from_cell, inked, saved

# the sheets' cells, and the point of one that lies on the canvas' FEET while it
# is put right
W, H = 312, 277
MIDDLE, BASE = 156, 258
WIDE, HIGH, GROUND = 400, 380, 360
# the wisp's outline, by the median
NAVY = (0.0, 0.035, 0.24)

# the three ways, in the order of the sheets that came
type Ways = tuple[list[Pic], list[Pic], list[Pic]]
type Points = list[tuple[int, int]]


def at(points: Points) -> list[int]:
    """A polygon read off a cell, on the canvas."""
    x, y = FEET[0] - MIDDLE, FEET[1] - BASE
    return [v for px, py in points for v in (px + x, py + y)]


# the star, a px or two round it
STAR = at([(191, 124), (199, 148), (222, 157), (199, 166), (191, 188), (183, 166), (162, 157), (183, 148)])  # fmt: skip


def turned(pic: Pic, by: tuple[int, int] = (0, 0)) -> Pic:
    """`pic` left to right in its cell, a column c of it at 311 - c, and moved `by`."""
    # a canvas' column c goes to 639 - c, a cell's FEET[0] - MIDDLE in from there
    whole = 311 + 2 * (FEET[0] - MIDDLE) - 639
    return moved(pic[:, ::-1], by=(whole + by[0], by[1]))


def patched(pic: Pic, by: Pic, *polys: list[int]) -> Pic:
    """`pic` with what `by` has in `polys` in the place of its own."""
    return over(without(pic, *polys), cut(by, *polys))


# ---------------------------------------------------------------------- slimes


def golden(ways: Ways) -> None:
    """From the front and behind it hops 16 px higher than from the side."""
    front, _, back = ways
    back[3] = patched(back[3], moved(back[2], by=(0, 46)), STAR)
    for way in (front, back):
        way[2] = moved(way[2], by=(0, 16))


def magma(ways: Ways) -> None:
    back = ways[2]
    back[3] = patched(back[3], moved(back[2], by=(-1, 32)), STAR)


def crown(pic: Pic) -> tuple[Pic, float, int]:
    """The king's crown cut out by its gold, its outline with it, and the middle
    and the foot of the gold."""
    r, g, b, a = (pic[..., i] for i in range(4))
    gold = ((r > 0.6) & (g > 0.3) & (b < 0.45) & (a > 0.5)).astype(np.uint8)
    gold = cv2.morphologyEx(gold, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    whole = np.zeros_like(gold)
    edge, _ = cv2.findContours(gold, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    cv2.drawContours(whole, edge, -1, 1, -1)
    ring = cv2.dilate(whole, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13)))
    dark = (pic[..., :3].max(axis=2) < 0.35) & (a > 0.3)
    out = pic.copy()
    out[..., 3] *= (whole > 0) | ((ring > 0) & dark)
    ys, xs = np.where(whole > 0)
    return out, (xs.min() + xs.max()) / 2, int(ys.max())


def king(ways: Ways) -> None:
    """One crown for all: the first's, the largest, over the ones a tenth
    smaller and the two without their jewels. The second from the front and from
    behind is the whole king larger, not taller: drawn out here. From both it
    hops 12 px higher than from the side."""
    front, side, back = ways
    back[3] = patched(back[3], moved(back[2], by=(0, 38)), STAR)
    for way in (front, back):
        way[1] = moved(way[1], size=(0.92, 1.06))
    one, x, y = crown(front[0])
    for way, cells in ((front, (1, 2, 3)), (side, (3,)), (back, (0, 1, 2, 3))):
        for c in cells:
            _, to_x, to_y = crown(way[c])
            way[c] = over(way[c], moved(one, by=(round(to_x - x), to_y - y)))
    for way in (front, back):
        way[2] = moved(way[2], by=(0, 12))


# ---------------------------------------------------------------------- wasps


def small_wings(way: list[Pic], left: list[int], right: list[int]) -> None:
    """The stand's small wings behind the body of the other three, which have
    none: they would come and go once in every beat."""
    wings = cut(way[3], left, right)
    way[:3] = [over(wings, pic) for pic in way[:3]]


# a silver head from the front, its left half
CHEEK = [(157, 151), (128, 150), (116, 147), (108, 142), (100, 134), (94, 125), (92, 118), (91, 112), (87, 111), (87, 98), (92, 86), (96, 78), (104, 78), (119, 83), (124, 89)]  # fmt: skip
HEAD = at(CHEEK + [(315 - x, y) for x, y in CHEEK[::-1]])


def silver(ways: Ways) -> None:
    """The stand has silver cheeks beside its eyes, and the other three from the
    front have none: its head on all."""
    front, _, back = ways
    small_wings(
        front,
        at([(80, 125), (96, 125), (116, 146), (116, 152), (80, 152)]),
        at([(236, 125), (220, 125), (198, 146), (198, 152), (236, 152)]),
    )
    head = cut(front[3], HEAD)
    front[:3] = [over(pic, head) for pic in front[:3]]
    left = at([(78, 124), (128, 124), (128, 152), (78, 152)])
    wing = turned(cut(back[3], left), (4, 0))
    back[3] = patched(back[3], over(wing, back[2]), STAR)
    small_wings(back, left, at([(187, 124), (237, 124), (237, 152), (187, 152)]))


def wasp(ways: Ways) -> None:
    front, _, back = ways
    back[3] = patched(back[3], turned(back[3], (5, 0)), STAR)
    # behind the head from the front, and to their roots from behind
    hidden = [(54, 122), (100, 122), (112, 150), (104, 160), (54, 160)]
    whole = [(54, 125), (131, 125), (131, 135), (118, 143), (104, 158), (54, 158)]
    for way, left in ((front, hidden), (back, whole)):
        small_wings(way, at(left), at([(316 - x, y) for x, y in left]))


# ---------------------------------------------------------------- moths, wisp


def frost(ways: Ways) -> None:
    back = ways[2]
    body = at([(150, 120), (182, 120), (182, 192), (150, 192)])
    wing = turned(back[3], (4, -3))
    back[3] = patched(back[3], over(wing, cut(moved(back[2], by=(1, 0)), body)), STAR)


# the aurora's feeler before its far wing, and its back from behind
FEELER = at([(36, 48), (94, 48), (94, 124), (36, 124)])
BACK = at([(142, 98), (170, 98), (184, 112), (185, 128), (178, 138), (180, 160), (186, 190), (184, 225), (156, 262), (128, 225), (126, 190), (133, 160), (134, 138), (127, 128), (128, 112)])  # fmt: skip


def aurora(ways: Ways) -> None:
    """Its stand from the side shows a scrap of the far wing between the feelers,
    and the one from behind is dark on the back, which the other three are not."""
    _, side, back = ways
    side[3] = patched(side[3], moved(side[2], by=(1, 0)), FEELER)
    mended = patched(back[3], turned(back[3], (-1, 0)), STAR)
    back[3] = over(mended, cut(back[2], BACK))


def wisp(ways: Ways) -> None:
    """The third from the front has the stand's own flame: turned over, as it is
    from behind. The face is the same either way."""
    front, _, back = ways
    front[2] = turned(front[2], (-1, 0))
    back[3] = patched(back[3], turned(back[2], (-1, 0)), STAR)


def rimmed(pic: Pic, wide: int) -> Pic:
    """`pic` with `wide` px more of outline round it, in the flame's own navy:
    over its old edge too, whose soft px have the sheet's green in them."""
    solid = (pic[..., 3] > 0.5).astype(np.uint8)
    disc = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * wide + 1,) * 2)
    edge = cv2.erode(solid, np.ones((3, 3), np.uint8)) == 0
    out = pic.copy()
    out[(cv2.dilate(solid, disc) > 0) & edge] = [*NAVY, 1]
    return out


# ----------------------------------------------------------------------- table


@dataclass(frozen=True)
class Kind:
    # its name in art-src/sheets/, as its battle sheet's
    name: str
    mend: Callable[[Ways], None]
    # the row under it in a cell: from the front, from the side and from behind
    ground: tuple[int, int, int]
    # what brings the first three pictures of a way over its stand
    level: tuple[tuple[int, int, int], ...] = ((0, 0, 0),) * 3
    # the ratios of the map's pictures and of `alert`, and the near eye in the
    # side's stand and in the battle's `charge` (on the canvas): for what flies
    ratio: tuple[int, int] = (1, 1)
    alert_ratio: tuple[int, int] = (1, 1)
    eyes: tuple[tuple[int, int], tuple[int, int]] | None = None
    # what is greener than this is the sheet's (walk_cells.py `inked`)
    green: float = 0.1
    # how much outline is drawn round each, px
    rim: int = 0


KINDS = {
    "goldSlime": Kind("golden-slime", golden, (259, 260, 259)),
    "king": Kind("king-slime", king, (260, 261, 260)),
    "magmaSlime": Kind("magma-slime", magma, (260, 260, 259)),
    "wasp": Kind(
        "wasp",
        wasp,
        (257, 282, 257),
        ratio=(2, 9),
        alert_ratio=(1, 6),
        eyes=((128, 151), (280, 402)),
    ),
    "silverWasp": Kind(
        "silver-wasp",
        silver,
        (264, 264, 264),
        ((1, 1, 0), (0, 1, 0), (0, 0, 0)),
        ratio=(3, 14),
        alert_ratio=(3, 17),
        eyes=((98, 117), (270, 430)),
    ),
    "frostMoth": Kind(
        "frost-moth",
        frost,
        (248, 280, 247),
        ((1, 0, 1), (1, -1, 0), (1, 0, 1)),
        ratio=(2, 9),
        alert_ratio=(1, 6),
        eyes=((83, 171), (247, 444)),
    ),
    # the mint of its wings is over 0.1 greener than their blue
    "auroraMoth": Kind(
        "aurora-moth",
        aurora,
        (259, 287, 259),
        ((0, 0, 0), (1, 2, 1), (0, 0, 0)),
        ratio=(2, 9),
        alert_ratio=(1, 6),
        eyes=((101, 155), (263, 465)),
        green=0.35,
    ),
    # its outline came thinner than the battle sheet's: packed, the town's scrub
    # at night took 41% of its outer px where it takes 33 of the map's now
    # (AGENTS.md's measure), and 26 with these two
    "wisp": Kind(
        "wisp",
        wisp,
        (262, 254, 261),
        ((-1, -1, 0), (-6, -5, -6), (0, -1, -1)),
        rim=2,
    ),
}


def cells(kind: Kind, pack: dict) -> Ways:
    """The sheet's, keyed as the packer does and on the canvas."""
    sheet = pack["load"](SRC / f"{kind.name}-walk-1.png", 1)
    rows = []
    for r in range(3):
        y = round(r * len(sheet) / 3)
        row = [sheet[y : y + H, c * W : (c + 1) * W] for c in range(4)]
        pics = [from_cell(cell, (MIDDLE, BASE)) for cell in row]
        rows.append([tidied(inked(pic, green=kind.green)) for pic in pics])
    return rows[0], rows[1], rows[2]


def alert(key: str, kind: Kind, pic: Pic) -> Pic:
    pic = tidied(inked(pic, green=kind.green))
    if kind.eyes is None:
        return pic
    (x, y), was = kind.eyes
    (num, den), (own, per) = kind.ratio, kind.alert_ratio
    size = num / den / (own / per)
    to = FEET[0] + (x - MIDDLE) * size, FEET[1] + (y - kind.ground[1]) * size
    return moved(pic, by=(round(to[0] - was[0]), round(to[1] - was[1])))


def main() -> None:
    parser = argparse.ArgumentParser(description="put the map's walk sheets together")
    parser.add_argument("--only", default=",".join(KINDS), help="keys of KINDS")
    parser.add_argument("folder", nargs="?", type=Path, help="twice as large, to see")
    given = parser.parse_args()
    keys = given.only.split(",")
    if unknown := [key for key in keys if key not in KINDS]:
        sys.exit(f"no such foe here: {', '.join(unknown)}")
    script = cuts_script()
    pack = script.packer()
    for key in keys:
        kind = KINDS[key]
        ways = cells(kind, pack)
        kind.mend(ways)
        placed = []
        for way, ground, level in zip(ways, kind.ground, kind.level, strict=True):
            aside = (*level, 0)
            placed.append(
                [
                    tidied(moved(pic, by=(x, BASE - ground)))
                    for pic, x in zip(way, aside, strict=True)
                ]
            )
        if kind.rim:
            placed = [[rimmed(pic, kind.rim) for pic in way] for way in placed]
        front, side, back = placed
        battle, _ = script.poses_of(key, pack)
        stands = [front[3], back[3], side[3], alert(key, kind, battle["charge"])]
        file = f"{kind.name}-walk.png"
        sheet = saved(file, [front, back, side, stands], WIDE, HIGH, GROUND)
        if given.folder:
            enlarged(sheet, file, given.folder)


if __name__ == "__main__":
    main()
