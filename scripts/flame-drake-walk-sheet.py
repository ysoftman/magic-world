"""The flame drake's walk sheet, put together from the one that was handed over.

    ~/.local/share/mise/installs/python/3.14/bin/python3 -I scripts/flame-drake-walk-sheet.py [folder]

reads   art-src/sheets/flame-drake-walk-1.png  4x3, four steps a way: its front,
        its left side and its back
        art-src/sheets/flame-drake.png         the first battle sheet, for `alert`
writes  art-src/sheets/flame-drake-walk.png    4x4: a way a row, its four steps,
        then its stands and `alert` (pack-sheets.py MAP_OF_FOUR)
        with a folder, the sheet twice as large there too

Four steps a way and not six: a leg lifted, then set down, on one side and on
the other, is what the sheet has a drawing for. Two more would be bent out of
these, and the slime's layout, which the packer and the game read as it is,
holds four. A round of them covers the ground of a round of six (monsterWalk.ts).

The sheet has the same leg forward in most of a row. So the other step is made
of its own parts: from the front the body turned left to right under a head and
wings that stay (FRONT), from the side the two forelegs changed over, the near
one light and before the chest, the far one dark and behind it, and both hind
legs set anew from the one it draws whole (SIDE), and from behind a foot lifted
off the one body (BACK). The stands are the sheet's own
last cells, which have all feet down: the back's with the generator's star
mended from the cell two before it. Of the front's, whose shoulders are another
animal's, it is the step with one paw flat, that half of the body on both sides.

Nothing is resized. `alert` is the battle sheet's `charge`, its head up and its
wing spread, and as large as that sheet is drawn: about 1.4 times these, so it
takes 4/13 where the rest take 4/9 (its cell is not whole sheet px at the 5/16 of
the map's pictures so far).

On the map a forefoot goes back 34px in half a round of the side, from where it
is set down (71 of a cell's columns) to where it is lifted (148), so with the 68px
a round of PACES (monsterWalk.ts) it keeps its place on the ground. The hind feet
are set by that: down for three steps of the four, 17px on the map (38 of the
sheet's) further back in each, and lifted in the one, the near one a step before
the near forefoot. One foot of the four is in the air at a time.
"""

from __future__ import annotations

import sys
from pathlib import Path

import cv2
import numpy as np

# run with -I, which leaves this folder out of the path
sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.dont_write_bytecode = True

from battle_cuts.rig import Pic, area, cut, moved, over, painted, tidied, without
from walk_cells import SRC, cuts_script, from_cell, inked, write

# the sheet's cells, and in one the ground and the column its body is over
W, H = 312, 277
FEET = (156, 258)
WIDE, HIGH, GROUND = 380, 380, 370
# the gaps of under so many px between its horns, spikes and wings are specks of
# the green: the others are 178 and over
SPECK = 40

INK, ORANGE, SHADE = (8, 4, 8), (232, 74, 44), (176, 40, 40)
THIGH = (166, 32, 40)
# The colours of the scales on a near leg and on a far one, dark to light, and
# what a claw of the one is multiplied by to be the other's
NEAR = [(0, 0, 0), (150, 36, 38), (215, 60, 42), (234, 78, 48), (250, 110, 70)]
FAR = [(0, 0, 0), (72, 22, 36), (96, 28, 42), (132, 32, 38), (150, 36, 40)]
CLAW_FAR, CLAW_NEAR = (0.86, 0.7, 0.62), (1.08, 1.25, 1.5)

type Points = list[tuple[int, int]]


def at(*points: int) -> list[int]:
    """A polygon read off a cell, on the canvas."""
    x, y = 320 - FEET[0], 560 - FEET[1]
    return [v + (x if i % 2 == 0 else y) for i, v in enumerate(points)]


def box(x0: int, y0: int, x1: int, y1: int) -> list[int]:
    return at(x0, y0, x1, y0, x1, y1, x0, y1)


def line(pic: Pic, points: Points, thick: int = 4, colour=INK) -> Pic:
    """`pic` with an outline drawn along `points` (of a cell)."""
    mask = np.zeros(pic.shape[:2], np.uint8)
    way = np.array(at(*(v for p in points for v in p)), np.int32).reshape(-1, 2)
    cv2.polylines(mask, [way], False, 1, thick)
    out = pic.copy()
    out[mask > 0] = (*(c / 255 for c in colour), 1)
    return out


def recoloured(pic: Pic, where: np.ndarray, was, now, claw) -> Pic:
    """The scales in `where` from one ramp to the same step of the other, by
    their red; the outline stays."""
    rgb = pic[..., :3] * 255
    claws = (rgb[..., 2] > 75) & (rgb[..., 1] > 105)
    scales = np.stack(
        [np.interp(rgb[..., 0], [c[0] for c in was], [c[i] for c in now]) for i in range(3)],
        axis=2,
    )  # fmt: skip
    new = np.where(claws[..., None], np.minimum(rgb * np.array(claw), 255), scales)
    out = pic.copy()
    put = where & (rgb.max(axis=2) >= 45)
    out[put, :3] = new[put] / 255
    return out


def far(pic: Pic, *polys: list[int]) -> Pic:
    """`pic` with its near leg in `polys` as dark as a far one."""
    return recoloured(pic, area(*polys), NEAR, FAR, CLAW_FAR)


def near(pic: Pic, where: np.ndarray) -> Pic:
    return recoloured(pic, where, FAR, NEAR, CLAW_NEAR)


def upper_arm(pic: Pic, top: Points, bottom: Points) -> Pic:
    """`pic` with a near upper arm over its body, between two edges."""
    ends = [v for p in (*top, *bottom[::-1]) for v in p]
    arm = painted(pic, at(*ends), ORANGE)
    shade = line(arm, [(x, y - 3) for x, y in bottom], 5, SHADE)
    inside = area(at(*ends))
    arm[inside] = shade[inside]
    return line(line(arm, top, 3), bottom)


def cells() -> list[list[Pic]]:
    """The sheet's, keyed as the packer does and on the canvas."""
    pack = cuts_script().packer()
    sheet = pack["load"](SRC / "flame-drake-walk-1.png", 1)
    rows = len(sheet) / 3
    out = []
    for r in range(3):
        y = round(r * rows)
        row = [from_cell(sheet[y : y + H, c * W : (c + 1) * W], FEET) for c in range(4)]
        for pic in row:
            # beside the neck the sheet's green is in the yellow of a cheek;
            # none of its own dark yellows has so much
            red, green, blue = (pic[..., i] for i in range(3))
            tinted = (red > 0.2) & (red < 0.7) & (blue < 0.7 * red)
            tinted &= green > 0.85 * red
            green[tinted] = 0.75 * red[tinted]
        out.append([tidied(inked(pic, SPECK)) for pic in row])
    return out


# ---------------------------------------------------------------------- front

# the tail beside the lifted paw of the first, and the third's, on the wrong side
TAIL = at(224,208, 232,209, 238,206, 236,196, 238,170, 262,170, 268,214, 258,233, 212,234, 210,224, 214,214)  # fmt: skip
WRONG_TAIL = at(40,160, 74,160, 74,190, 84,204, 88,210, 94,218, 98,224, 101,234, 40,236)  # fmt: skip
WRONG_EDGE = [(88, 206), (91, 212), (97, 219), (101, 226), (103, 231)]
# a cell's column c turned over goes to TURN - c, and the head and the wings end
# over this row
TURN, WINGS = 311, 150
# the half of the second's body with its paw flat, from under the jaw out
HALF = at(156,168, 146,164, 134,158, 122,153, 112,152, 102,157, 94,168, 88,186, 78,198, 78,262, 156,262)  # fmt: skip
OTHER_HALF = at(155,168, 165,164, 177,158, 189,153, 199,152, 209,157, 217,168, 223,186, 240,186, 240,262, 155,262)  # fmt: skip

SHOULDER = at(196, 149, 206, 150, 216, 160, 224, 176, 230, 188, 215, 190, 196, 170)


def turned(pic: Pic) -> Pic:
    """`pic` left to right about the middle of its cell."""
    # a canvas' column c goes to 639 - c, a cell's 320 - FEET[0] in from there
    return moved(pic[:, ::-1], by=(TURN + 2 * (320 - FEET[0]) - 639, 0))


def front(row: list[Pic]) -> tuple[list[Pic], Pic]:
    lifted, down, other, _ = row
    tail = cut(lifted, TAIL)
    low = moved(tail, by=(2, 5))
    head = box(0, 0, W, WINGS)
    steps = [
        lifted,
        over(low, down),
        over(tail, line(without(other, WRONG_TAIL), WRONG_EDGE)),
        over(low, without(turned(down), head), cut(down, head)),
    ]
    # the outline of the paw's side that lies past the other's goes with it
    rest = tidied(without(down, OTHER_HALF, SHOULDER))
    stand = over(low, rest, turned(cut(down, HALF)))
    return [tidied(pic) for pic in steps], tidied(stand)


# ----------------------------------------------------------------------- side

# in the first, its lifted far paw; in the third, the same, and the near leg it
# stands on, which goes to the far side
PAW = at(80,188, 95,192, 96,212, 112,226, 112,238, 100,247, 78,247, 62,226, 62,204)  # fmt: skip
FAR_PAW = at(40, 186, 88, 186, 100, 204, 112, 214, 122, 214, 96, 246, 40, 246)
STANDING = at(121,212, 163,212, 166,228, 154,246, 146,262, 84,262, 84,246, 118,226)  # fmt: skip
# in the second, the far leg set down ahead and the near one under the body
AHEAD = at(30, 236, 64, 236, 84, 204, 112, 218, 112, 224, 92, 258, 30, 258)
UNDER = at(146, 213, 180, 213, 180, 262, 122, 262, 122, 240, 148, 228)

# The hind legs of the third and of the second, off their bodies: the far one
# with what is behind the near foreleg, the near one from under its thigh; then
# the back of the thigh that bares, and where the thigh and the tail end
THIRD_HIND = (
    at(171,214, 166,222, 157,234, 149,243, 145,262, 195,262, 198,240, 190,222, 184,214),
    at(196,229, 218,228, 219,212, 226,207, 236,212, 246,218, 246,262, 196,262),
)  # fmt: skip
THIRD_THIGH = at(219, 208, 229, 206, 226, 219, 216, 227, 217, 218)
THIRD_EDGE = [(216, 227), (225, 220), (228, 209), (238, 212), (248, 220)]
SECOND_HIND = at(181,212, 200,226, 226,228, 224,214, 232,209, 242,214, 256,224, 256,262, 180,262, 180,240)  # fmt: skip
SECOND_THIGH = at(225, 209, 233, 206, 231, 218, 222, 227, 223, 218)
SECOND_EDGE = [(222, 226), (230, 219), (232, 209), (243, 214), (256, 223)]
# the third's near one, which is both of them in every step: its shin up to
# where the thigh hides it, its foot, and the points it is set by
LEG = at(211,237, 211,231, 217,228, 217,205, 223,205, 230,207, 237,210, 240,216, 243,224, 245,232, 245,262, 196,262, 196,240)  # fmt: skip
SHIN, FOOT = at(210, 200, 260, 200, 260, 241, 212, 241), box(190, 234, 260, 270)
KNEE, ANKLE, TOE = (226, 212), (229, 238), (204, 254)


def hind(
    leg: Pic, toe: int, knee: tuple[int, int], heel: float = 0, up: int = 0
) -> Pic:
    """`leg` with its toes in a cell's column `toe`, `up` px over the ground, its
    foot turned about them until the heel is `heel` degrees up, and its shin
    from there to `knee`."""
    by = np.array([toe - TOE[0], -up])
    turn = np.radians(-heel)
    x, y = np.subtract(ANKLE, TOE)
    ankle = (
        TOE
        + by
        + (x * np.cos(turn) - y * np.sin(turn), x * np.sin(turn) + y * np.cos(turn))
    )
    was, now = np.subtract(KNEE, ANKLE), knee - ankle
    deg = np.degrees(np.arctan2(now[1], now[0]) - np.arctan2(was[1], was[0]))
    tall = np.hypot(*now) / np.hypot(*was)
    foot = moved(cut(leg, FOOT), -heel, at(*TOE), by)
    return over(foot, moved(cut(leg, SHIN), deg, at(*ANKLE), ankle - ANKLE, (1, tall)))


def side(row: list[Pic]) -> tuple[list[Pic], Pic]:
    first, down, lifted, stand = row
    light = cut(lifted, LEG)
    dark = recoloured(light, area(LEG), NEAR, FAR, CLAW_FAR)
    lifted = painted(without(lifted, *THIRD_HIND), THIRD_THIGH, THIGH)
    lifted = line(lifted, THIRD_EDGE)
    down = painted(without(down, SECOND_HIND), SECOND_THIGH, THIGH)
    down = line(down, SECOND_EDGE)

    paw = cut(first, PAW)
    paw = near(paw, paw[..., 0] < 150 / 255)
    other = far(without(lifted, FAR_PAW), STANDING)
    other = line(other, [(108, 207), (122, 214), (140, 214), (163, 213)])
    other = upper_arm(
        other,
        [(100, 196), (112, 191), (124, 185)],
        [(100, 214), (116, 215), (136, 212), (143, 208)],
    )
    ahead = near(far(down, UNDER), area(AHEAD))
    ahead = line(ahead, [(118, 222), (144, 222), (152, 214), (180, 212)])
    ahead = upper_arm(
        ahead,
        [(84, 205), (104, 193), (122, 188)],
        [(104, 226), (124, 217), (142, 213), (150, 208)],
    )
    # a leg that is under the body or behind it goes on in the thigh; one that
    # is before it, or lifted, comes from behind that
    steps = [
        over(
            hind(dark, 148, (180, 214)), lifted, hind(light, 243, (229, 210), heel=26)
        ),
        over(
            hind(dark, 186, (205, 212)),
            hind(light, 214, (219, 210), heel=24, up=11),
            down,
        ),
        over(
            hind(dark, 223, (212, 208), heel=26),
            hind(light, 168, (202, 214)),
            other,
            moved(paw, by=(9, 1)),
        ),
        over(
            hind(dark, 184, (196, 208), heel=20, up=11),
            ahead,
            hind(light, 206, (229, 213)),
        ),
    ]
    return [tidied(pic) for pic in steps], stand


# ----------------------------------------------------------------------- back

# the lifted left foot of the first with its leg, and the right one behind the
# tail as it is in the second and in the third
LEFT_LEG = at(84, 200, 140, 200, 146, 214, 146, 264, 84, 264)
RIGHT_FOOT = at(166, 236, 178, 240, 196, 243, 214, 242, 214, 258, 166, 258)
RIGHT_DOWN = box(150, 232, 220, 264)
LIFTED_FOOT = box(166, 234, 216, 258)
UNDER_TAIL = at(168, 236, 214, 241, 214, 258, 166, 258)
LEGS = box(0, 150, W, H)
# the generator's star on the last, and how the second lies over it there
STAR, STAR_BY = box(165, 132, 220, 184), (-3, -3)


def back(row: list[Pic]) -> tuple[list[Pic], Pic]:
    first, down, third, stand = row
    left = over(
        cut(first, RIGHT_DOWN),
        without(moved(down, by=(0, -4)), LEFT_LEG, RIGHT_FOOT),
        cut(first, LEFT_LEG),
    )
    right = over(
        moved(cut(third, LIFTED_FOOT), by=(0, -3)),
        without(moved(down, by=(0, -1)), LEGS),
        without(cut(third, LEGS), box(166, 242, 216, 258), UNDER_TAIL),
    )
    steps = [left, down, right, down]
    mended = over(without(stand, STAR), cut(moved(down, by=STAR_BY), STAR))
    return [tidied(pic) for pic in steps], tidied(mended)


def main() -> None:
    ahead, beside, behind = cells()
    # in the order of MAP_OF_FOUR
    ways = [front(ahead), back(behind), side(beside)]
    script = cuts_script()
    battle, _ = script.poses_of("flameDrake", script.packer())
    alert = tidied(inked(battle["charge"], SPECK))
    rows = [steps for steps, _ in ways]
    rows.append([*(stand for _, stand in ways), alert])
    write("flame-drake-walk.png", rows, WIDE, HIGH, GROUND)


if __name__ == "__main__":
    main()
