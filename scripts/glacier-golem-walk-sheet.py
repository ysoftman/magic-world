"""The glacier golem's walk sheet, put together from the three that were handed over.

    ~/.local/share/mise/installs/python/3.14/bin/python3 -I scripts/glacier-golem-walk-sheet.py [folder]

reads   art-src/sheets/glacier-golem-walk-front.png  4x2, toward the camera
        art-src/sheets/glacier-golem-walk-back.png   4x2, away from it
        art-src/sheets/glacier-golem-walk-side.png   5x2, to the left
writes  art-src/sheets/glacier-golem-walk.png        8x3: a way a row, its stand,
        its six steps and one more (pack-sheets.py MAP_BY_WAY)
        with a folder, the sheet twice as large there too

The steps' feet came in the right order from every side, but with parts of the
doll the walk was asked for with: its fists, its bare soles, and hands with no
ice. Those are taken from the stand of the same way, which came whole.

  front  The arm that swings ahead is the stand's lower arm, turned at the elbow
         (SWUNG), and the raised foot the stand's (RAISED). The three knuckles
         on the fists that hang are painted out (KNUCKLES).
  back   The raised foot, a bell with its mouth to the camera, is the stand's
         (BELL), and so is the arm that is ahead of the body, darker (AWAY).
  side   The hips and the legs as they came, under the stand's head and chest
         and its two arms, swung against the legs (LEANT). The near leg is the
         bright one and the far leg the dark one, in all six (LIT), and the leg
         that a fist was over is put together from two steps (HIND). `alert` is
         the fifth, its head up and its eyes wide, with the stand's two arms
         swung to where its fists were (NOTICED).

Every cell is cut clean from the background at the end (crisp).

A round begins with its own left foot from every side: on the right of the
picture from the front, on the left from behind, the near one to the left. A
step is moved so that its head is over the stand's.

The front and the back are packed at 5/13, the side and `alert` at 1/2. The
eighth of the front and of the back is the stand again: the cell that came for it
has the generator's star on it.
"""

from __future__ import annotations

import sys
from pathlib import Path

import cv2
import numpy as np

# run with -I, which leaves this folder out of the path
sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.dont_write_bytecode = True

from battle_cuts.rig import FEET, Pic, area, cut, empty, moved, over, painted, without
from walk_cells import cuts_script, filled, rimmed, write
from walk_side import at, cells

WIDE, HIGH, GROUND = 320, 300, 290
FRONT = (156, 360)

type Points = list[tuple[int, int]]
type Light = tuple[float, float, float]
# where each line begins from the left, and their top and bottom rows
type Lines = tuple[tuple[int, int, int], int, int]

# its outline, and its stones in the shade and in the light
DARK, SHADE, BRIGHT = (12, 14, 52), (52, 58, 136), (176, 222, 248)
MIDDLING = (94, 150, 214)
# the outline, blacker than it came: on the abyss's floor at night DARK is lost
OUTER = (4, 3, 24)


def mirrored(points: Points, across: int) -> Points:
    """A polygon on the other side of the body: a px and its like on that side
    are `across` px together."""
    return [(across - x, y) for x, y in points]


def came_of(pack: dict, way: str, across: int, feet: tuple[int, int]) -> dict[int, Pic]:
    """The cells of a way's sheet."""
    return cells(pack, f"glacier-golem-walk-{way}.png", across, feet, (0, 2), 0, 0.2)


def crisp(pic: Pic) -> Pic:
    """`pic` with every px whole or not there: a turned part's rim is in part,
    and on the sheet that is a pale band round it and dots in its seams. Its
    spurs of a px or two go, and what is under the ground, and its narrow gaps
    are filled. In the outline's colour are a rim that a cut has bared, a gap
    that was filled, which is blacker, and what is dark and greenish or red,
    that a background left. Then the outline is made OUTER."""
    solid = cv2.morphologyEx(
        (pic[..., 3] > 0.5).astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)
    )
    solid[FEET[1] :] = 0
    out = pic.copy()
    out[..., 3] = solid
    out = filled(out, gaps=True)
    solid = out[..., 3].astype(np.uint8)
    disc = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
    rim = (solid > 0) & (cv2.erode(solid, disc) == 0)
    light = out[..., :3].max(axis=2)
    r, g, b = (out[..., i] for i in range(3))
    left = (light < 0.35) & ((g > b) | (r > g + 0.05))
    # and a speck of it in the outline
    _, labels, stats, _ = cv2.connectedComponentsWithStats(
        ((light > 0.25) & ~left).astype(np.uint8), connectivity=4
    )
    left |= (labels > 0) & (stats[labels, cv2.CC_STAT_AREA] < 6)
    out[rim & (light > 0.35) | (light < 0.1) | left, :3] = np.array(DARK) / 255
    return rimmed(out, 0, np.array(OUTER) / 255, band=6)


def unlined(pic: Pic, lines: Lines) -> Pic:
    """`pic` without the knuckles of the doll's fist: each half of a line between
    them takes, row by row, the colour of the stone on its side, and then the
    stone they are on is its own two colours, the shade along its round foot."""
    lefts, top, bottom = lines
    out = pic.copy()
    for left in lefts:
        ends = at([(left, top), (left + LINE, bottom)], FRONT)
        x0, y0, x1, y1 = (round(v) for v in ends)
        half = (x0 + x1) // 2
        out[y0:y1, x0:half] = pic[y0:y1, x0 - 2 : x0 - 1]
        out[y0:y1, half:x1] = pic[y0:y1, x1 + 1 : x1 + 2]
    ends = at([(lefts[0], top - 1), (lefts[2] + LINE, bottom)], FRONT)
    x0, y0, x1, y1 = (round(v) for v in ends)
    beside = [pic[y0 + 3 : y0 + 7, x - 2 : x + 2, :3] for x in (x0 - 2, x1 + 2)]
    stone = np.median(np.concatenate(beside).reshape(-1, 3), axis=0)
    green = out[y0:y1, x0:x1, 1]
    dim = (green > 0.5 * stone[1]) & (green < 0.9 * stone[1])
    shade = np.median(out[y0:y1, x0:x1, :3][dim], axis=0)
    # the whole stone they are on, as far as its outline, over the lines' ends
    part = out[y0 : y1 + 8, x0 - 20 : x1 + 20]
    inside = (part[..., 1] > 0.5 * stone[1]) & (part[..., 3] > 0.5)
    _, labels = cv2.connectedComponents(inside.astype(np.uint8), connectivity=4)
    here = labels == labels[(y1 - y0) // 2, 20 + (x1 - x0) // 2]
    disc = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))
    here = cv2.morphologyEx(here.astype(np.uint8), cv2.MORPH_CLOSE, disc) > 0
    rows = np.arange(len(here))[:, None]
    foot = np.where(here, rows, -1).max(axis=0)
    part[here, :3] = stone
    part[here & (rows > foot - SHADED), :3] = shade
    return out


def over_head(steps: list[Pic], by: tuple[int, ...]) -> list[Pic]:
    """The steps, each moved so far to the right."""
    return [moved(pic, by=(x, 0)) for pic, x in zip(steps, by, strict=True)]


# --------------------------------------------------------------------- front

# the stand's: what a point on its left and one on its right are together, its
# lower arm on the left, its foot there, its trunk without arms and legs
SAME = 311
ARM: Points = [(18, 192), (38, 192), (50, 212), (64, 210), (70, 218), (86, 226), (94, 240), (94, 262), (91, 272), (87, 280), (81, 288), (73, 295), (60, 302), (34, 296), (18, 272)]  # fmt: skip
ELBOW = (64, 214)
FOOT: Points = [(64, 362), (64, 346), (74, 334), (82, 331), (95, 329), (118, 329), (132, 332), (142, 338), (148, 348), (148, 362)]  # fmt: skip
SOLE = (106, 360)
TRUNK: Points = [(60, 150), (250, 150), (250, 215), (212, 225), (205, 262), (190, 285), (120, 285), (105, 262), (98, 225), (60, 215)]  # fmt: skip
# the lines between the knuckles of the fists, LINE px wide with their blur
LINE = 6
# and how thick the shade under them is
SHADED = 5
KNUCKLES: dict[int, list[Lines]] = {
    2: [((239, 251, 261), 285, 300)],
    3: [((41, 53, 64), 269, 283), ((241, 253, 264), 283, 297)],
    4: [((41, 53, 64), 277, 291), ((243, 255, 266), 277, 291)],
    6: [((42, 54, 65), 286, 300)],
    7: [((42, 53, 65), 283, 297), ((241, 253, 264), 269, 282)],
}
# how the trunk of a step is turned and moved from the stand's about its middle
MIDDLE = (156, 215)
LEAN = {1: (0.1, (-4, 5)), 2: (1.9, (-4, 11)), 3: (4.4, (-2, -1)), 5: (0, (2, 5)), 6: (-1.9, (1, 11)), 7: (-4.4, (2, -1))}  # fmt: skip
# what brings the head of each step over the stand's
AHEAD = (5, 4, 2, -2, -2, -2)
# The arm that swings ahead, on the left: what of it goes, where its elbow is, how
# far the stand's arm is turned there and how much larger it is, and what is
# under it: the dark between two stones, and a stone of the far leg
SWUNG: dict[int, tuple[Points, tuple[int, int], float, float]] = {
    1: ([(10, 190), (30, 190), (30, 203), (46, 204), (56, 204), (66, 207), (72, 210), (80, 213), (82, 218), (88, 222), (95, 229), (100, 229), (108, 222), (122, 226), (134, 240), (137, 250), (133, 285), (122, 296), (100, 300), (80, 300), (62, 290), (10, 250)], (78, 212), -14, 1.1),
    2: ([(10, 190), (33, 190), (33, 208), (42, 211), (54, 211), (66, 214), (74, 214), (78, 222), (84, 229), (96, 236), (112, 250), (116, 270), (114, 286), (106, 298), (96, 304), (75, 306), (50, 300), (10, 250)], (68, 222), -7, 1.06),
}  # fmt: skip
UNDER: dict[int, list[tuple[Points, tuple[int, int, int]]]] = {
    1: [([(38, 200), (86, 212), (96, 232), (50, 232)], DARK), ([(50, 202), (82, 206), (82, 224), (56, 216)], BRIGHT), ([(36, 202), (56, 202), (58, 218), (40, 212)], MIDDLING), ([(98, 270), (118, 268), (136, 272), (137, 286), (130, 298), (98, 304)], SHADE)],
    2: [([(42, 208), (80, 222), (92, 222), (104, 256), (96, 262), (46, 240)], DARK), ([(50, 209), (76, 209), (75, 218), (70, 223), (50, 224)], BRIGHT), ([(40, 206), (54, 209), (52, 214), (50, 224), (42, 218)], MIDDLING), ([(98, 270), (118, 276), (118, 300), (92, 306)], SHADE)],
}  # fmt: skip
# the foot that is raised: from where down it goes, and where the stand's is set
RAISED: Points = [(58, 304), (74, 304), (84, 298), (98, 294), (118, 295), (128, 299), (138, 304), (147, 316), (147, 340), (58, 340)]  # fmt: skip
# and what of the leg it stands on was behind it
BESIDE: Points = [(144, 310), (149, 306), (149, 343), (134, 343), (134, 326)]
# the shin, where the two of them meet
SHIN: Points = [(90, 292), (122, 292), (122, 298), (90, 298)]
SET, LARGER = (104, 338), (1.04, 1.4)
# what a point of a step and its like in the step of the other foot are together
PAIRED = {1: 310, 2: 308, 3: 309}


def swung(stand: Pic, pic: Pic, trunk: Pic, like: int, left: bool) -> Pic:
    """`pic` with the stand's arm for the one that swings ahead: that came with
    its ice behind the fist, like a horn."""
    gone, elbow, turn, size = SWUNG[like]
    under = UNDER[like]
    arm, joint = ARM, ELBOW
    if not left:
        across = PAIRED[like]
        gone, arm = mirrored(gone, across), mirrored(arm, SAME)
        under = [(mirrored(poly, across), colour) for poly, colour in under]
        (elbow,), (joint,) = mirrored([elbow], across), mirrored([joint], SAME)
        turn = -turn
    for poly, colour in under:
        trunk = painted(trunk, at(poly, FRONT), colour)
    x, y = at([joint], FRONT)
    by = elbow[0] - joint[0], elbow[1] - joint[1]
    lower = moved(cut(stand, at(arm, FRONT)), turn, (x, y), by, (size, size))
    return over(trunk, without(pic, at(gone, FRONT)), lower)


def raised(stand: Pic, pic: Pic, left: bool) -> Pic:
    """`pic` with the stand's foot for the raised one, that came with no sole."""
    gone, foot, sole, to = RAISED, FOOT, SOLE, SET
    beside, shin = BESIDE, SHIN
    if not left:
        gone, foot = mirrored(gone, PAIRED[3]), mirrored(foot, SAME)
        beside, shin = mirrored(beside, PAIRED[3]), mirrored(shin, PAIRED[3])
        (sole,), (to,) = mirrored([sole], SAME), mirrored([to], PAIRED[3])
    x, y = at([sole], FRONT)
    by = to[0] - sole[0], to[1] - sole[1]
    set_down = moved(cut(stand, at(foot, FRONT)), 0, (x, y), by, LARGER)
    behind = painted(empty(), at(beside, FRONT), SHADE)
    behind = painted(behind, at(shin, FRONT), BRIGHT)
    return over(behind, without(pic, at(gone, FRONT)), set_down)


def front_row(pack: dict) -> list[Pic]:
    came = came_of(pack, "front", 4, FRONT)
    for i, fists in KNUCKLES.items():
        for lines in fists:
            came[i] = unlined(came[i], lines)
    stand = came[4]
    steps = []
    for i, (deg, by) in LEAN.items():
        left = i < 4
        like = i if left else i - 4
        if like in SWUNG:
            x, y = at([MIDDLE], FRONT)
            trunk = moved(cut(stand, at(TRUNK, FRONT)), deg, (x, y), by)
            steps.append(swung(stand, came[i], trunk, like, left))
        else:
            steps.append(raised(stand, came[i], left))
    return [stand, *over_head(steps, AHEAD), stand]


# ---------------------------------------------------------------------- back

# as in the front, but on the right, and all across the same
ACROSS = 312
HANGS: Points = [(212, 168), (262, 168), (268, 195), (284, 200), (296, 230), (292, 260), (286, 285), (262, 302), (235, 300), (219, 280), (218, 258), (226, 240), (222, 226), (212, 212), (206, 196)]  # fmt: skip
SHOULDER = (240, 190)
BEHIND = (-5, -5, -4, 3, 4, 4)
HEEL: Points = [(172, 362), (172, 345), (176, 330), (179, 316), (188, 308), (205, 305), (220, 307), (231, 315), (236, 340), (238, 362)]  # fmt: skip
HEEL_AT = (205, 358)
# the arm that swings ahead, away: what of it goes, how the stand's is turned
# there, moved and made smaller, and what it keeps of its light
AWAY: dict[int, tuple[Points, float, tuple[int, int], tuple[float, float], Light]] = {
    1: ([(237, 184), (262, 176), (300, 196), (300, 240), (245, 282), (228, 284), (227, 266), (218, 250), (221, 238), (229, 218), (236, 200)], 10, (3, 5), (0.94, 0.86), (0.66, 0.78, 0.92)),
    2: ([(236, 187), (262, 180), (298, 210), (298, 240), (268, 298), (232, 304), (229, 296), (228, 276), (219, 262), (219, 252), (225, 236), (232, 214)], 3, (4, 11), (0.97, 0.94), (0.78, 0.86, 0.95)),
}  # fmt: skip
# the raised foot, that came as the mouth of a bell: what of it goes, and where
# the stand's is set and how much larger
BELL: dict[int, tuple[Points, tuple[int, int], tuple[float, float]]] = {
    1: ([(150, 330), (160, 318), (165, 303), (175, 294), (192, 291), (210, 294), (221, 303), (232, 300), (232, 322), (238, 335), (238, 362), (150, 362)], (191, 358), (1.19, 1.27)),
    2: ([(163, 330), (172, 318), (174, 303), (182, 289), (198, 284), (214, 286), (224, 295), (227, 316), (240, 330), (240, 352), (163, 352)], (200, 349), (1.13, 1.23)),
    3: ([(170, 312), (180, 297), (183, 280), (190, 270), (204, 266), (218, 269), (227, 278), (229, 294), (242, 308), (240, 332), (170, 332)], (205, 325), (1.03, 1.12)),
}  # fmt: skip


def back_row(pack: dict) -> list[Pic]:
    came = came_of(pack, "back", 4, FRONT)
    stand = came[4]
    steps = []
    for i in LEAN:
        pic = came[i]
        right = i < 4
        like = i if right else i - 4

        def here(points: Points, right: bool = right) -> list[float]:
            return at(points if right else mirrored(points, ACROSS), FRONT)

        gone, to, size = BELL[like]
        foot, (x, y), (tx, ty) = here(HEEL), here([HEEL_AT]), here([to])
        pic = without(pic, here(gone))
        pic = over(pic, moved(cut(stand, foot), 0, (x, y), (tx - x, ty - y), size))
        if like in AWAY:
            gone, deg, (dx, dy), size, light = AWAY[like]
            x, y = here([SHOULDER])
            turn, by = (deg, (dx, dy)) if right else (-deg, (-dx, dy))
            arm = moved(cut(stand, here(HANGS)), turn, (x, y), by, size)
            arm[..., :3] *= light
            pic = over(arm, without(pic, here(gone)))
        steps.append(pic)
    return [stand, *over_head(steps, BEHIND), stand]


# ---------------------------------------------------------------------- side

SIDE = (124, 360)
# The stand's parts: its head, chest and shoulders, its near arm from the elbow
# down, its far arm, and what the arms turn about
BODY: Points = [(46, 196), (70, 150), (170, 150), (204, 205), (202, 238), (199, 246), (198, 254), (196, 261), (184, 260), (173, 265), (166, 276), (160, 270), (157, 274), (150, 280), (138, 282), (128, 288), (112, 290), (100, 290), (88, 284), (78, 274), (70, 262), (66, 251), (52, 248), (46, 236)]  # fmt: skip
NEAR: Points = [(206, 239), (200, 252), (196, 261), (184, 258), (173, 263), (166, 274), (163, 288), (154, 293), (152, 306), (158, 314), (166, 322), (176, 329), (190, 333), (203, 332), (213, 321), (221, 314), (226, 300), (226, 276), (220, 262), (219, 248), (212, 240)]  # fmt: skip
FAR: Points = [(48, 244), (66, 246), (76, 262), (82, 276), (78, 296), (74, 306), (65, 315), (59, 322), (54, 330), (34, 330), (18, 300), (22, 270), (34, 254)]  # fmt: skip
NEAR_AT, FAR_AT = (184, 264), (66, 256)
NECK = (98, 225)
# how a step's body is turned and moved from the stand's about NECK, how far its
# near arm and its far one are swung, and what of its cell is its hips and legs
LEANT: dict[int, tuple[float, tuple[int, int], float, float]] = {
    1: (3, (7, 7), -16, 10),
    2: (3, (6, 13), -12, 5),
    3: (2, (-1, 4), 4, -5),
    6: (3, (7, 7), 48, -28),
    7: (2, (-5, 12), 42, -24),
    8: (1, (0, -1), 10, -10),
}
# what brings its head over the stand's
ASIDE = {1: -7, 2: -6, 3: 1, 6: -7, 7: 5, 8: 0}
LEGS: dict[int, Points] = {
    1: [(94, 288), (158, 288), (156, 300), (140, 306), (134, 322), (133, 330), (100, 362), (38, 346), (38, 330), (60, 322), (72, 308), (92, 298)],
    2: [(96, 296), (138, 296), (140, 308), (138, 318), (132, 326), (134, 362), (72, 362), (72, 345), (90, 330), (92, 312)],
    3: [(58, 288), (66, 283), (85, 286), (96, 288), (150, 280), (158, 285), (156, 300), (148, 312), (136, 330), (138, 362), (76, 362), (76, 350), (94, 340), (60, 348), (50, 342), (56, 325), (62, 318), (56, 305)],
    6: [(40, 332), (60, 328), (70, 312), (80, 303), (92, 296), (130, 292), (134, 305), (128, 318), (118, 318), (105, 335), (98, 362), (38, 346)],
    7: [(64, 362), (64, 346), (80, 340), (74, 330), (74, 318), (84, 306), (96, 300), (125, 302), (140, 304), (140, 318), (118, 318), (122, 330), (126, 345), (126, 362)],
    8: [(72, 292), (80, 284), (95, 282), (110, 290), (140, 275), (157, 276), (157, 298), (146, 312), (148, 330), (149, 362), (86, 362), (86, 346), (80, 346), (78, 334), (88, 328), (74, 318), (70, 305)],
}  # fmt: skip
# The leg behind of the first step and of the fourth, each with a fist over some
# of it: the two are one drawing. In the second and the fifth it is turned KICK
# about its hip, that is where HIP_BY says
HIND: dict[int, Points] = {
    1: [(134, 304), (140, 300), (156, 302), (168, 306), (168, 320), (160, 364), (148, 362), (146, 345), (133, 330)],
    6: [(124, 316), (134, 306), (160, 308), (176, 312), (186, 312), (198, 322), (158, 362), (149, 358), (150, 342), (132, 336)],
}  # fmt: skip
HIP = (142, 310)
# what is between the hips and that leg in the second, and the end of the hip's
# stone there, that the leg was cut off at
GROIN: Points = [(134, 290), (152, 292), (164, 302), (150, 312), (134, 312)]
ROUND: Points = [(137, 297), (140, 299), (142, 305), (141, 311), (138, 317), (135, 320), (134, 318), (137, 311), (138, 304)]  # fmt: skip
KICKED = {1: (0, (0, 0)), 2: (-30, (3, 6)), 6: (0, (0, 0)), 7: (-30, (-8, 6))}
# its stones' colours from the darkest up, and what the green of a leg becomes, by
# which they are told apart, that is to be in the near one's light or the far one's
STONE = [(12, 12, 52), (38, 40, 110), (52, 62, 145), (66, 98, 180), (92, 150, 216), (140, 196, 240), (176, 222, 248), (214, 240, 252)]  # fmt: skip
NEARER = (
    (0.05, 0.16, 0.24, 0.38, 0.59, 0.77, 1),
    (0.05, 0.2, 0.42, 0.6, 0.8, 0.88, 0.95),
)
FARTHER = (
    (0.05, 0.16, 0.24, 0.38, 0.59, 0.77, 1),
    (0.05, 0.16, 0.22, 0.31, 0.42, 0.52, 0.65),
)
LIT: dict[int, list[tuple[bool, Points]]] = {
    2: [(True, [(92, 312), (118, 318), (134, 326), (134, 362), (72, 362), (72, 345), (90, 330)])],
    6: [(False, [(38, 330), (60, 326), (70, 312), (80, 303), (92, 296), (106, 304), (124, 316), (105, 335), (98, 362), (38, 346)])],
    7: [(False, [(64, 362), (64, 346), (80, 340), (74, 330), (74, 318), (84, 306), (98, 306), (120, 318), (126, 345), (126, 362)])],
}  # fmt: skip
# the whole canvas
ALL = [0, 0, 640, 0, 640, 640, 0, 640]
# what the far arm keeps of its light, as one that swings ahead from behind does
FAR_LIGHT = (0.66, 0.78, 0.92)
# `alert`: the fists that came, with their ice, how far the near arm and the far
# one are swung there and moved, and what is between the near one and its shoulder
BALLS: list[Points] = [
    [(150, 287), (149, 276), (153, 266), (163, 259), (176, 257), (190, 260), (208, 252), (226, 250), (226, 300), (206, 300), (196, 310), (178, 317), (160, 312), (152, 300)],
    [(20, 222), (56, 226), (61, 236), (66, 241), (69, 246), (71, 256), (74, 266), (78, 272), (76, 284), (56, 294), (24, 290)],
]  # fmt: skip
NOTICED = (26, (4, -9)), (40, (17, -9))
ARMPIT: Points = [(148, 250), (184, 250), (180, 268), (152, 274), (148, 268)]


def lit(pic: Pic, poly: list[float], nearer: bool) -> Pic:
    """`pic` with the leg in `poly` in the light of the near one or of the far,
    in the golem's own colours; its outline stays."""
    stone = np.array(STONE, np.float32) / 255
    here = area(poly) & (pic[..., 3] > 0) & (pic[..., 2] > 0.28)
    to = np.interp(pic[..., 1][here], *(NEARER if nearer else FARTHER))
    out = pic.copy()
    for i in range(3):
        out[here, i] = np.interp(to, stone[:, 1], stone[:, i])
    return out


def side_row(pack: dict) -> list[Pic]:
    came = came_of(pack, "side", 5, SIDE)
    stand = came[4]
    hind = over(*(cut(came[i], at(HIND[i], SIDE)) for i in (6, 1)))
    for i, legs in LIT.items():
        for nearer, poly in legs:
            came[i] = lit(came[i], at(poly, SIDE), nearer)

    def turned(
        pic: Pic, deg: float, joint: tuple[int, int], by: tuple[int, int] = (0, 0)
    ) -> Pic:
        x, y = at([joint], SIDE)
        return moved(pic, deg, (x, y), by)

    steps = []
    for i, (deg, by, near, far) in LEANT.items():
        far_arm = turned(cut(stand, at(FAR, SIDE)), far, FAR_AT)
        far_arm[..., :3] *= FAR_LIGHT
        near_arm = turned(cut(stand, at(NEAR, SIDE)), near, NEAR_AT)
        body = cut(stand, at(BODY, SIDE))
        behind, body, near_arm = (
            turned(v, deg, NECK, by) for v in (far_arm, body, near_arm)
        )
        legs = cut(came[i], at(LEGS[i], SIDE))
        if i in KICKED:
            kick, there = KICKED[i]
            back = turned(hind, kick, HIP, there)
            if i == 2:
                back = over(painted(empty(), at(GROIN, SIDE), STONE[1]), back)
            # the near leg's in the fourth step and the fifth
            legs = over(legs, lit(back, ALL, True)) if i > 5 else over(back, legs)
            if i == 2:
                legs = painted(legs, at(ROUND, SIDE), DARK)
        steps.append(moved(over(behind, legs, body, near_arm), by=(ASIDE[i], 0)))
    alert = came[5]
    for ball in BALLS:
        alert = without(alert, at(ball, SIDE))
    (near, near_by), (far, far_by) = NOTICED
    far_arm = turned(cut(stand, at(FAR, SIDE)), far, FAR_AT, far_by)
    far_arm[..., :3] *= FAR_LIGHT
    near_arm = turned(cut(stand, at(NEAR, SIDE)), near, NEAR_AT, near_by)
    behind = painted(far_arm, at(ARMPIT, SIDE), DARK)
    return [stand, *steps, over(behind, alert, near_arm)]


def main() -> None:
    pack = cuts_script().packer()
    came = front_row(pack), back_row(pack), side_row(pack)
    rows = [[crisp(pic) for pic in row] for row in came]
    write("glacier-golem-walk.png", rows, WIDE, HIGH, GROUND, gaps=True)


if __name__ == "__main__":
    main()
