"""The spider's walk sheet, put together from its first battle sheet.

    ~/.local/share/mise/installs/python/3.14/bin/python3 -I scripts/spider-walk-sheet.py [folder]

reads   art-src/sheets/spider.png       as battle-cuts.py does
        scripts/battle_cuts/spider.py   where its legs are
writes  art-src/sheets/spider-walk.png  8x3: a way a row, its stand, its six
        steps and one more (pack-sheets.py MAP_BY_WAY)
        with a folder, the sheet twice as large there too

Nothing is resized: it is at the size of spider.png, so its texels are the
battle's at half (5/24). The walks that were asked for came with five to eight
legs and none in turn (not kept), where the first sheet has all eight apart. So
each leg is cut out of a stand and bent at its joints, two sets of them in turn:
one is on the ground, going back under it, while the other is lifted and set
down ahead.

The side is `idle`, the plainer of its two drawings from there. From behind it
is `back`, whose legs are the same on either side. No drawing has it from the
front, and the game never mirrors a sheet's front (monsterWalk.ts), so that is
`back` again with the face of `idle` on it, its near half and that half turned
over. The smallest two legs from there, behind the body, stay as they are.

On the map a foot goes back 12.5px in half a round of the side (2 * STRIDE at
5/24), so with 25px a round it keeps its place on the ground (PACES,
monsterWalk.ts). Strides of 34 are as good for the legs' length (1.17 times the
drawn at most, 1.14 here), but the near two run into one at the map's size with
a set of feet furthest ahead.
"""

from __future__ import annotations

import sys
from pathlib import Path

import cv2
import numpy as np

# run with -I, which leaves this folder out of the path
sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.dont_write_bytecode = True

from battle_cuts import spider as cuts
from battle_cuts._limbs import braced, limb, sealed
from battle_cuts.rig import (
    FEET,
    Pic,
    area,
    cut,
    empty,
    moved,
    over,
    painted,
    stamped,
    tidied,
    without,
)
from walk_cells import cuts_script, inked, write

STEPS = 6
WIDE, HIGH, GROUND = 440, 300, 285
# loose pieces and slits: what a polygon's edge leaves of the leg it cut
CRUMB, SLIT = 200, 9

# --- from the side: `idle`, its legs by the names battle_cuts/spider.py has
# for the first three (F: far, N: near; 1 the foremost)
SIDE = {
    "F1": cuts.F1_I,
    "F2": cuts.F2_I,
    "N1": cuts.N1_I,
    "N2": [360,430, 372,428, 384,436, 396,450, 404,472, 420,496, 428,500, 428,538, 414,563, 400,563, 400,536, 398,514, 388,502, 374,484, 366,470, 361,452],
    "N3": [424,366, 442,366, 454,380, 478,408, 486,430, 489,440, 489,468, 476,468, 470,444, 455,428, 440,406, 434,400, 428,402, 422,388],
    "N4": [430,428, 446,430, 458,444, 478,478, 487,488, 487,534, 468,534, 466,508, 452,492, 438,468, 430,464],
}  # fmt: skip
SIDE_JOINTS = {
    "F1": cuts.F1_I_J,
    "F2": cuts.F2_I_J,
    "N1": cuts.N1_I_J,
    "N2": [(367, 438), (408, 502), (409, 556)],
    "N3": [(434, 378), (472, 425), (481, 462)],
    "N4": [(436, 444), (471, 488), (476, 528)],
}
# the knee of a leg that is cut off under it: the thigh keeps it, and the leg
# has it too, a little over its edge, so the two never part
KNEES = {
    "N2": [355,424, 384,424, 384,446, 355,446],
    "N3": [418,362, 440,362, 440,392, 418,404],
    "N4": [424,424, 442,424, 442,456, 424,468],
}  # fmt: skip
# the dark under the body that the near legs hid
BELLY = [350,440, 366,428, 384,428, 402,446, 412,478, 402,494, 372,506, 350,508]  # fmt: skip
# on the ground together; the rest are half a round on
SIDE_FIRST = ("F1", "N1", "N4")
# how far a foot goes to either side of where it stands, and how high over it
STRIDE, SIDE_LIFT = 30, 28

# --- from behind: `back`, its three legs at the left from the outermost in;
# those at the right are at the same places turned over, about column 319.5
TURN = 639
BACK = [
    [200,398, 212,392, 222,392, 230,402, 237,408, 246,424, 254,434, 254,454, 240,446, 226,441, 219,432, 212,448, 200,464, 187,482, 185,509, 165,509, 165,468, 176,438, 196,412],
    [226,446, 236,440, 246,442, 256,452, 270,474, 274,488, 262,494, 244,482, 240,476, 232,492, 224,512, 222,544, 210,546, 199,520, 199,486, 210,466, 220,452],
    [272,474, 280,466, 292,466, 300,474, 312,492, 312,508, 292,508, 288,506, 285,530, 284,562, 270,562, 259,534, 259,500, 266,484],
]  # fmt: skip
BACK_JOINTS = [
    [(250, 442), (218, 404), (182, 459), (177, 503)],
    [(268, 482), (237, 451), (212, 493), (213, 540)],
    [(302, 496), (284, 474), (270, 514), (276, 556)],
]
# the foot of the abdomen, which the innermost two hid: the line round it and
# its shade
RUMP = [256,440, 383,440, 372,478, 352,503, 287,503, 267,478]  # fmt: skip
SHADE = [262,440, 377,440, 366,475, 347,497, 292,497, 273,475]  # fmt: skip
SHADE_RGB = (33, 27, 68)
# how much further off a leg is set down than it stands, the outermost first
# (they are the furthest from who looks), how much nearer it is lifted, how high
REACH, NEARER, BACK_LIFT = (30, 34, 36), 4, 30

# --- the face of `idle`: its near half, right of the column between its eyes,
# and by how much it goes over the middle of `back`
FACE = [259,410, 276,408, 296,412, 306,402, 312,416, 320,438, 316,462, 304,482, 292,498, 284,522, 266,522, 266,504, 259,502]  # fmt: skip
BETWEEN_EYES, FACE_BY = 259, (61, -8)

# How much of its foot's way each joint of a leg goes, across and up or down,
# from the root by the number of them.
ACROSS = {5: (0, 0.12, 0.18, 0.6, 1), 4: (0, 0.15, 0.6, 1), 3: (0, 0.5, 1)}
ALONG = {5: (0, 0.5, 0.5, 0.8, 1), 4: (0, 0.5, 0.8, 1), 3: (0, 0.55, 1)}
# how far the body sinks on the feet as they pass under it, and with a breath out
SINK, BREATH = 5, 5

type Joints = list[tuple[float, float]]


def bent(leg: Pic, was: Joints, foot: tuple[float, float], sink: float) -> Pic:
    """`leg` with its foot `foot` away and its root `sink` lower."""
    last = len(was) - 1
    across, along = ACROSS[len(was)], ALONG[len(was)]
    now = [
        (x + foot[0] * across[i], y + foot[1] * along[i] + sink * (1 - i / last))
        for i, (x, y) in enumerate(was)
    ]
    return limb(leg, was, now)


def sunk(t: float) -> float:
    """The body's height at `t` of a round: lowest with a set of feet furthest
    ahead and the other behind."""
    return SINK * (abs(np.cos(2 * np.pi * t)) - 0.4)


def closed(pic: Pic, slit: int) -> Pic:
    """`pic` without its slits and crumbs."""
    return tidied(sealed(pic, slit), CRUMB)


def grown(poly: list[float], by: int) -> np.ndarray:
    disc = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * by + 1,) * 2)
    return cv2.dilate(area(poly).astype(np.uint8), disc) > 0


# ---------------------------------------------------------------------- side


def side_parts(idle: Pic) -> tuple[dict[str, Pic], Pic, Pic]:
    """`idle`'s legs, its body without them and its head."""
    legs = {name: cut(idle, poly) for name, poly in SIDE.items()}
    bare = idle.copy()
    for name, knee in KNEES.items():
        legs[name] = idle.copy()
        legs[name][..., 3] *= grown(SIDE[name], 4)
        bare[..., 3] *= ~(grown(SIDE[name], 5) & ~area(knee))
    under = painted(painted(empty(), cuts.UNDER_I, cuts.DARK), BELLY, cuts.DARK)
    rest = without(bare, cuts.HEAD_I, *(SIDE[n] for n in ("F1", "F2", "N1")), cuts.SLIVER_I)  # fmt: skip
    body = over(under, rest)
    for (poly,), by in (cuts.STUB_I, cuts.BALL_I):
        body = stamped(body, poly, by, idle)
    return legs, tidied(body, 300), cut(idle, cuts.HEAD_I)


def side_foot(t: float) -> tuple[float, float]:
    """Where a foot is at `t` of its round, from where it stands: back along the
    ground through the first half, and through the air ahead."""
    t %= 1
    if t <= 0.5:
        return -STRIDE + 4 * STRIDE * t, 0
    return 3 * STRIDE - 4 * STRIDE * t, -SIDE_LIFT * np.sin(np.pi * (2 * t - 1))


def side_steps(idle: Pic) -> list[Pic]:
    legs, body, head = side_parts(idle)
    out = []
    for i in range(STEPS):
        t = i / STEPS
        sink = sunk(t)
        at = {
            name: bent(
                leg,
                SIDE_JOINTS[name],
                side_foot(t if name in SIDE_FIRST else t + 0.5),
                sink,
            )
            for name, leg in legs.items()
        }
        pic = over(
            *(at[name] for name in ("F1", "F2", "N3", "N4")),
            moved(body, by=(0, sink)),
            moved(head, by=(0, sink * 0.8)),
            at["N2"],
            at["N1"],
        )
        out.append(closed(sealed(pic, SLIT, cuts.NECK), SLIT))
    return out


def reared(idle: Pic, charge: Pic) -> Pic:
    """`charge` on its way up, under the head of `idle`: how it starts at the
    sight of the hero."""
    legs = (cuts.F1_C, cuts.F2_C, cuts.F3_C, cuts.A_C)
    bare = without(charge, cuts.HEAD_C, *legs)
    body = over(painted(empty(), cuts.UNDER_C, cuts.DARK), bare)
    (ball,), by = cuts.BALL_C
    body = tidied(stamped(body, ball, by, charge), 300)
    body = painted(body, cuts.CHEST_C, cuts.CHEST)
    first = cut(charge, cuts.F1_C)
    # the third far leg is the first the other way round, as in the battle: what
    # is drawn of it has no root
    third = moved(first, size=(-1, 1))
    third_joints = [(2 * FEET[0] - x, y) for x, y in cuts.F1_C_J]
    pic = over(
        limb(first, cuts.F1_C_J, [(246, 424), (216, 384), (182, 416), (168, 470)]),
        limb(third, third_joints, [(254, 424), (234, 384), (242, 354), (266, 342)]),
        limb(
            cut(charge, cuts.F2_C),
            cuts.F2_C_J,
            [(246, 470), (214, 456), (204, 496), (214, 540)],
        ),
        braced(body, (-8, 14), 0, pins=cuts.PINS_C),
        moved(cut(idle, cuts.HEAD_I), 2, (300, 450), (4, -22)),
        limb(cut(charge, cuts.A_C), cuts.A_C_J, [(322, 446), (306, 492), (308, 534)]),
    )
    return tidied(sealed(pic, SLIT, cuts.NECK), CRUMB)


# ------------------------------------------------------------ behind and front


def back_parts(back: Pic) -> tuple[list[tuple[Pic, Joints, bool, int]], Pic]:
    """`back`'s legs, each with its joints, whether it is one at the right and
    which from the outermost in, and its body without them."""
    legs, gone = [], []
    for i, (poly, joints) in enumerate(zip(BACK, BACK_JOINTS, strict=True)):
        over_there = [TURN - v if k % 2 == 0 else v for k, v in enumerate(poly)]
        legs.append((cut(back, poly), joints, False, i))
        legs.append(
            (cut(back, over_there), [(TURN - x, y) for x, y in joints], True, i)
        )
        gone += [poly, over_there]
    bare = without(back, *gone)
    for poly in gone[-2:]:
        bare[..., 3] *= ~grown(poly, 4)
    rump = painted(painted(empty(), RUMP, cuts.DARK), SHADE, SHADE_RGB)
    return legs, tidied(over(rump, bare), 300)


def face_of(idle: Pic) -> Pic:
    half = cut(idle, FACE)
    half[..., 3] = half[..., 3] >= 0.5
    half[:, :BETWEEN_EYES] = 0
    # a column c goes to 2 * BETWEEN_EYES - 1 - c
    turned = moved(half[:, ::-1], by=(2 * BETWEEN_EYES - half.shape[1], 0))
    return moved(over(turned, half), by=FACE_BY)


def back_foot(t: float, reach: float) -> tuple[float, float]:
    """As side_foot, for one that walks away: it goes nearer along the ground,
    down the screen, and is set down further off."""
    t %= 1
    if t <= 0.5:
        return 0, -reach + (reach + NEARER) * 2 * t
    k = 2 * t - 1
    up = np.sin(np.pi * k)
    return -5 * up, NEARER - (reach + NEARER) * k - BACK_LIFT * up


def back_row(back: Pic, face: Pic | None) -> list[Pic]:
    """Its stand, its six steps and its breath out, from behind, or from the
    front with a `face`: then the same round the other way about."""
    legs, body = back_parts(back)

    def put(sink: float, t: float | None) -> Pic:
        at = []
        for leg, joints, right, i in legs:
            foot = (0.0, 0.0)
            if t is not None:
                # the middle one of a side goes with the outer two of the other
                first = (i == 1) == right
                x, y = back_foot(t if first else t + 0.5, REACH[i])
                foot = (-x if right else x, y)
            at.append(bent(leg, joints, foot, sink))
        parts = [*at[:4], moved(body, by=(0, sink)), *at[4:]]
        # the head is nearer than any leg: they come out from under it
        if face is not None:
            parts.append(moved(face, by=(0, sink * 1.3)))
        return closed(over(*parts), 7)

    way = 1 if face is None else -1
    steps = [put(sunk(i / STEPS), way * i / STEPS) for i in range(STEPS)]
    stand = tidied(back, CRUMB) if face is None else put(0, None)
    return [stand, *steps, put(BREATH, None)]


def main() -> None:
    script = cuts_script()
    poses, _ = script.poses_of("spider", script.packer())
    poses = {name: inked(pic) for name, pic in poses.items()}
    idle, back = poses["idle"], poses["back"]
    rows = [
        back_row(back, face_of(idle)),
        back_row(back, None),
        [tidied(idle, CRUMB), *side_steps(idle), reared(idle, poses["charge"])],
    ]
    write("spider-walk.png", rows, WIDE, HIGH, GROUND)


if __name__ == "__main__":
    main()
