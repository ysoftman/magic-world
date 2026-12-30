"""GOBLIN: the cuts its 4x3 battle sheet has not drawn.

The club is on the far arm, on the screen's left. A pose comes apart into the
head, that arm with the fist and the club, the two legs and the rest (`body`,
which keeps the near arm): the legs stay on the ground, the rest leans over
the hips, and the head and the arm turn on it by more.
"""

from __future__ import annotations

from collections.abc import Mapping

import cv2
import numpy as np

from battle_cuts.drawn import Between, Sheet
from battle_cuts.pins import joints, mixed, pinned
from battle_cuts.pins import turned as swung
from battle_cuts.puppet import lifted, part
from battle_cuts.rig import (
    Pic,
    Point,
    Poly,
    area,
    curled,
    cut,
    empty,
    moved,
    outlined,
    over,
    painted,
    tidied,
    without,
)

BETWEEN = Between(
    "goblin-between.png",
    0.90,
    {
        "lungeA": (0, 1, 149, 0.97, 7),
        "lungeB": (0, 2, 99, 0.98),
        "followA": (1, 1, 95, 1),
        "followB": (1, 2, 85, 0.98),
    },
)
SHEETS = [
    Sheet(
        "goblin-motion-1.png",
        0.510,
        "- ready ready2 -  - draw push -  - flung steady -",
    ),
]

# Each pose's parts, read off --grid. An outline two parts share goes to the
# one in front: the head over the arm, the arm over the body, the body over
# the legs.
# fmt: off
IDLE = {
    "head": [272,458, 292,457, 308,452, 322,444, 332,435, 338,430, 368,429, 382,420, 412,365, 412,345, 345,350, 345,325, 290,325, 255,345, 212,355, 212,372, 232,404, 241,420, 242,432, 250,444, 258,452],
    "arm": [170,385, 226,385, 234,408, 244,450, 250,462, 262,458, 271,460, 277,466, 286,470, 289,482, 284,493, 275,498, 271,505, 270,514, 258,518, 215,516, 205,480, 170,450],
    "front": [262,514, 286,513, 293,519, 300,528, 304,534, 304,552, 236,552, 236,530, 260,526],
    "hind": [345,523, 350,516, 362,513, 372,516, 384,518, 392,535, 404,538, 404,562, 342,562, 342,540, 350,538],
}
IDLE2 = {
    "head": [252,463, 262,472, 282,472, 297,471, 311,465, 322,458, 332,450, 352,447, 364,440, 396,385, 396,370, 340,380, 330,355, 290,355, 245,365, 208,378, 208,392, 226,420, 240,438, 240,450],
    "arm": [165,412, 215,412, 222,420, 229,430, 235,440, 239,450, 244,470, 248,482, 262,478, 274,476, 280,480, 286,492, 284,504, 276,510, 270,517, 268,524, 256,528, 215,532, 215,500, 168,475],
    "front": [266,524, 268,516, 276,514, 290,516, 298,522, 305,538, 305,556, 241,556, 241,534, 262,530],
    "hind": [338,524, 344,515, 354,512, 366,513, 376,520, 386,537, 398,539, 398,562, 340,562, 338,538],
}
CHARGE = {
    "head": [250,450, 262,452, 282,451, 300,444, 312,435, 320,429, 332,430, 343,427, 352,415, 372,395, 390,370, 386,360, 352,364, 345,372, 330,373, 326,374, 318,365, 300,358, 284,355, 284,328, 262,328, 244,345, 244,358, 220,360, 220,386, 232,392, 236,402, 236,420, 237,434, 245,446],
    "arm": [190,385, 218,385, 232,392, 236,402, 236,420, 237,434, 245,447, 256,452, 264,454, 267,462, 270,476, 250,478, 225,465, 220,445, 190,455],
    "club": [285,290, 380,290, 380,350, 345,372, 327,375, 318,365, 300,358, 284,355, 284,340],
    "front": [249,508, 254,503, 264,504, 274,508, 283,518, 288,524, 298,535, 298,556, 234,556, 234,532, 252,530],
    "hind": [335,527, 340,515, 350,511, 364,513, 376,520, 392,533, 406,538, 406,562, 346,562, 346,543, 336,534],
}
ATTACK = {
    "head": [240,454, 253,464, 270,464, 284,459, 298,443, 303,428, 308,421, 320,421, 332,412, 342,398, 365,350, 365,335, 330,340, 290,325, 240,330, 195,355, 195,375, 206,395, 210,410, 207,425, 212,440, 230,446],
    "arm": [100,485, 195,485, 205,472, 222,460, 236,450, 244,459, 254,465, 262,467, 264,477, 257,487, 257,498, 248,512, 242,522, 205,535, 190,565, 100,565],
    "back": [332,426, 338,421, 350,416, 357,411, 385,425, 414,440, 414,470, 395,481, 373,479, 357,464, 352,452, 345,447, 336,444],
    "front": [252,512, 258,503, 268,505, 282,508, 292,520, 298,536, 300,556, 232,556, 232,538, 250,532, 256,526],
    "hind": [336,512, 342,505, 352,500, 366,500, 374,508, 390,530, 408,536, 408,562, 350,562, 350,540, 340,528],
}
HURT = {
    "head": [254,432, 264,440, 276,443, 296,443, 312,437, 327,425, 340,411, 347,404, 360,403, 372,393, 392,345, 392,326, 335,326, 300,322, 230,355, 230,375, 244,402, 244,420],
    "arm": [175,385, 230,385, 246,440, 250,452, 262,452, 282,453, 287,460, 288,478, 282,487, 274,492, 272,505, 262,508, 225,500, 220,480, 175,455],
    "front": [270,504, 276,500, 290,502, 298,506, 304,515, 312,530, 310,545, 301,555, 252,555, 252,534, 274,530],
    "hind": [333,506, 340,500, 352,497, 365,503, 375,520, 390,535, 390,562, 325,562, 325,540, 336,532],
}
# the near arm of `idle` and `idle2`, which breathes on its own
IDLE_BACK = [354,480, 354,462, 360,452, 376,448, 390,456, 402,468, 412,480, 412,514, 398,520, 374,518, 364,506, 364,490]
IDLE2_BACK = [358,484, 360,468, 372,460, 388,464, 402,476, 420,490, 420,520, 400,526, 374,524, 362,512]
# the club low in front, held out
GATHER_ARM = [165,425, 215,425, 235,455, 246,478, 255,474, 264,472, 272,466, 280,468, 283,480, 288,490, 284,503, 276,508, 276,520, 262,525, 230,520, 225,505, 165,490]
# `gather` leans on its legs as one: only the head and the club's arm are off it
GATHER = {
    "head": [228,440, 262,450, 278,446, 290,436, 300,428, 312,420, 322,412, 338,402, 384,366, 384,348, 330,352, 310,334, 270,334, 208,350, 208,366, 222,392, 222,424],
    "arm": GATHER_ARM,
}
# `idle`'s eyes shut: the lid over each, and the line it closes on
LIDS = (
    ([284,419, 292,417, 299,411, 304,407, 318,404, 318,419, 313,424, 308,428, 292,428, 284,425], [284,419, 293,422.5, 305,422, 317,415, 318,419, 306,427, 292,427, 284,423]),
    ([256.5,411, 261,411, 265,420, 266,428, 258,428], [257,421, 265,423, 266,428, 258,427]),
)
# fmt: on

HIP = (318, 508)
OUTLINE = (3, 3, 8)


def bled(pic: Pic, *polys: Poly) -> Pic:
    """`pic` with what is open in `polys` filled in the nearest colour of it:
    what lay under a part that has moved off."""
    solid = pic[..., 3] > 0.9
    _, near = cv2.distanceTransformWithLabels(
        (~solid).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL
    )
    colours = np.zeros((near.max() + 1, 4), np.float32)
    colours[near[solid]] = pic[solid]
    hole = area(*polys) & ~solid
    out = pic.copy()
    out[hole] = colours[near[hole]]
    return out


def apart(pic: Pic, polys: Mapping[str, Poly]) -> dict[str, Pic]:
    """`pic`'s parts by name, and as `body` what is in none of them, without
    the slivers of outline their edges left on it."""
    parts = {name: cut(pic, poly) for name, poly in polys.items()}
    body = without(pic, *polys.values())
    solid = (body[..., 3] > 0.5).astype(np.uint8)
    round_ = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))
    kept = cv2.dilate(cv2.morphologyEx(solid, cv2.MORPH_OPEN, round_), round_)
    body[..., 3] *= kept
    return {**parts, "body": tidied(body)}


def sealed(pic: Pic, wide: int = 5) -> Pic:
    """`pic` with its cracks of up to `wide` px closed in the outline's colour,
    and without the faint px that lie off it."""
    solid = (pic[..., 3] > 0.5).astype(np.uint8)
    round_ = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (wide + 2, wide + 2))
    shut = cv2.morphologyEx(solid, cv2.MORPH_CLOSE, round_)
    crack = (shut > 0) & (solid == 0)
    # half-open px along a seam show what is behind the foe as a hairline
    crack |= (cv2.erode(shut, np.ones((3, 3), np.uint8)) > 0) & (pic[..., 3] < 1)
    a = pic[crack][:, 3:]
    out = pic.copy()
    out[crack, :3] = out[crack, :3] * a + np.float32(OUTLINE) / 255 * (1 - a)
    out[crack, 3] = 1
    out[cv2.dilate(shut, np.ones((3, 3), np.uint8)) == 0] = 0
    return out


def plugged(pic: Pic, least: int = 170) -> Pic:
    """`pic` with its holes of under `least` px filled in the outline's colour:
    what shows between a club and a cheek all but touching, or over a knee."""
    hole = (pic[..., 3] <= 0.5).astype(np.uint8)
    n, labels, stats, _ = cv2.connectedComponentsWithStats(hole, connectivity=4)
    small = [i for i in range(1, n) if stats[i, cv2.CC_STAT_AREA] < least]
    near = cv2.dilate(np.isin(labels, small).astype(np.uint8), np.ones((3, 3)))
    out = pic.copy()
    # the half-open px of its edge too
    shut = (near > 0) & (out[..., 3] < 1)
    a = out[shut][:, 3:]
    out[shut, :3] = out[shut, :3] * a + np.float32(OUTLINE) / 255 * (1 - a)
    out[shut, 3] = 1
    return out


# half way between two others (battle-cuts.py ORDER)
FINE = ("idle01", "idle12", "idle23", "idle30", "ready3", "draw2", "coil2", "swing2", "gather2", "uncurl2", "steady2")  # fmt: skip


def finished(made: Mapping[str, Pic]) -> dict[str, Pic]:
    """The cuts without their cracks, crumbs and pinholes."""
    out = {name: tidied(sealed(pic)) for name, pic in made.items()}
    return {n: plugged(pic) if n in FINE else pic for n, pic in out.items()}


# The motion sheet's joints
AT_READY = joints("""
    tuft 308 343  tip 388 362  lobe 342 418  horn 222 368  root 252 385
    skull 280 370  brow 250 400  eye 295 412  jaw 315 435  chin 268 445
    neck 335 430  chest 310 460  belt 312 490  skirt 325 520
    shoulder 365 445  elbow 390 455  fist 397 485
    far 265 465  wrist 240 475  grip 222 485  club 195 430  top 185 385  butt 238 507
    side1 168 410  side2 215 395
    knee 275 515  shin 285 535  knee2 358 520  shin2 378 535
    s1 245 550  s2 270 550  s3 300 550  s4 355 555  s5 375 555  s6 395 555
""")
AT_READY2 = joints("""
    tuft 298 368  tip 378 386  lobe 332 440  horn 216 392  root 244 408
    skull 270 393  brow 241 422  eye 289 434  jaw 308 457  chin 262 467
    neck 325 450  chest 300 475  belt 309 502  skirt 322 530
    shoulder 358 455  elbow 385 467  fist 392 495
    far 258 485  wrist 233 495  grip 218 505  club 188 465  top 178 422  butt 243 523
    side1 162 450  side2 208 435
    knee 272 520  shin 282 538  knee2 357 525  shin2 376 537
    s1 245 552  s2 270 552  s3 298 552  s4 352 555  s5 372 555  s6 392 555
""")
AT_STEADY = joints("""
    tuft 315 345  tip 396 365  lobe 350 420  horn 228 370  root 262 388
    skull 290 370  brow 260 402  eye 303 414  jaw 322 437  chin 276 447
    neck 345 432  chest 318 462  belt 315 492  skirt 322 520
    shoulder 370 455  elbow 390 470  fist 392 500
    far 275 468  wrist 250 478  grip 236 490  club 210 445  top 195 408
    knee 278 520  shin 288 538  knee2 355 525  shin2 375 537
    s1 248 552  s2 272 552  s3 302 552  s4 348 555  s5 370 555  s6 392 555
""")
AT_IDLE = joints("""
    tuft 315 347  tip 395 367  lobe 350 422  horn 228 372  root 262 390
    skull 290 372  brow 259 406  eye 302 417  jaw 320 440  chin 275 450
    neck 345 436  chest 315 465  belt 313 494  skirt 325 522
    shoulder 370 462  elbow 384 477  fist 385 505
    far 275 475  wrist 252 485  grip 240 495  club 218 448  top 208 405
    knee 275 522  shin 285 538  knee2 360 527  shin2 380 538
    s1 247 550  s2 270 550  s3 298 550  s4 352 555  s5 375 555  s6 396 555
""")
AT_DRAW = joints("""
    tuft 305 348  top 350 345  tip 430 362  lobe 390 420  horn 280 365
    brow 288 400  eye 335 405  jaw 352 430  chin 305 432
    neck 385 435  chest 330 460  belt 323 482  skirt 335 515
    shoulder 380 450  back 415 465  fist 415 495
    far 302 445  elbow 272 445  wrist 252 425
    knee 285 502  heel 272 538  toe 240 512
    knee2 355 520  s4 345 555  s5 365 555  s6 385 555
""")
HEAD = "tuft top tip lobe horn brow eye jaw chin"
TRUNK = "neck chest belt shoulder back fist far"
# fmt: off
DRAW_CLUB = [222,290, 300,290, 300,335, 291,344, 285,353, 277,360, 271,380, 266,398, 264,410, 262,424, 252,430, 241,434, 238,464, 205,464, 205,390, 225,385, 222,315]
# fmt: on
AT_PUSH = joints("""
    tuft 298 368  tip 370 378  lobe 330 425  root 250 390  skull 275 385
    brow 247 420  eye 290 425  jaw 310 445  chin 255 455
    neck 340 430  chest 315 465  belt 310 495  skirt 325 520
    shoulder 360 440  elbow 385 450  fist 405 465
    far 250 465  bend 220 435  wrist 230 405  grip 215 395  butt 195 420
    club 285 345  top 320 312  side1 285 320  side2 335 350
    knee 278 510  shin 272 535  toe 235 530  heel 270 552
    thigh 370 515  knee2 385 510  ankle 393 530  ball 380 542  toe2 405 542
""")


type Turn = tuple[float, Point]


def posed(
    parts: Mapping[str, Pic],
    *behind: Pic,
    lean: float = 0,
    by: Point = (0, 0),
    head: Turn = (0, (0, 0)),
    arm: Turn = (0, (0, 0)),
    hip: Point = HIP,
    neck: Point = (305, 452),
    shoulder: Point = (282, 476),
) -> Pic:
    """The body on what is `behind` it (its legs), leaning `lean` over the hips
    and moved `by`, with the arm and the head turned on it."""

    def on(pic: Pic) -> Pic:
        return moved(pic, lean, hip, by)

    return over(
        on(parts["under"]),
        *behind,
        on(parts["body"]),
        on(moved(parts["arm"], arm[0], shoulder, arm[1])),
        on(moved(parts["head"], head[0], neck, head[1])),
    )


def redrawn(new: dict[str, Pic], poses: dict[str, Pic]) -> dict[str, Pic]:
    """The half ways of the new ready and steady, and the push taken back off the lunge it was drawn all but as."""
    out = dict(new)
    out["ready3"] = pinned(new["ready"], AT_READY, mixed(AT_READY, AT_READY2, 0.5))
    out["steady2"] = pinned(new["steady"], AT_STEADY, mixed(AT_STEADY, AT_IDLE, 0.5))
    # the lifted foot's heel put down, the weight coming over it, the club
    # half way back
    at = swung(AT_DRAW, f"{HEAD} {TRUNK}", -5, (365, 555), (-12, 0))
    at = swung(at, "skirt knee", by=(-8, 2))
    at = swung(at, "heel toe", by=(-6, 11))
    at = swung(at, "knee2", by=(-4, 0))
    at = swung(at, "elbow wrist", by=(-14, -3))
    club, rest = part(new["draw"], DRAW_CLUB), lifted(new["draw"], DRAW_CLUB)[1]
    club = moved(club, 18, (245, 415), (-14, -3))
    out["draw2"] = over(pinned(rest, AT_DRAW, at), club)
    # off the hind foot, which is on the ground yet, the near arm on its way back
    at = swung(AT_PUSH, "ankle ball toe2", by=(4, 11))
    at = swung(at, "knee2 thigh", by=(1, 5))
    at = swung(at, "elbow fist", 24, "shoulder")
    out["push"] = pinned(new["push"], AT_PUSH, at)
    made = {n: out[n] for n in ("ready3", "steady2", "draw2", "push")}
    return {**out, **finished(made)}


def cuts(poses: dict[str, Pic]) -> dict[str, Pic]:
    idle, idle2, charge, attack, hurt, gather = (
        apart(poses[name], polys)
        for name, polys in (
            ("idle", IDLE),
            ("idle2", IDLE2),
            ("charge", CHARGE),
            ("attack", ATTACK),
            ("hurt", HURT),
            ("gather", GATHER),
        )
    )
    gather_arm = cut(poses["gather"], GATHER_ARM)

    # bodies with what the head, the arm and the legs hid of them
    # fmt: off
    for parts, seams, skirt in (
        (idle, ([266,470, 268,446, 300,436, 336,424, 368,424, 366,440, 300,470], [274,462, 292,466, 292,505, 278,500]), [334,508, 388,508, 386,528, 346,536, 336,534]),
        (idle2, ([262,484, 264,460, 300,452, 332,440, 358,434, 362,450, 300,486], [270,478, 290,480, 290,516, 276,512]), [330,508, 378,508, 380,528, 342,536, 330,534]),
        (charge, ([266,458, 266,442, 290,430, 326,418, 348,424, 340,440, 290,460],), [328,508, 380,508, 384,530, 340,536, 330,530]),
        (attack, ([266,474, 262,462, 280,440, 304,415, 336,402, 340,414, 300,460],), [330,498, 372,498, 382,520, 344,532, 334,528]),
        (hurt, ([282,456, 280,440, 296,425, 340,400, 364,398, 360,410, 300,455], [276,452, 292,456, 292,492, 278,488]), [326,496, 366,496, 372,520, 340,530, 328,526]),
    ):
        parts["body"] = bled(parts["body"], *seams)
        parts["under"] = bled(parts["body"], skirt)
    gather["body"] = bled(gather["body"], [262,446, 262,432, 300,420, 330,404, 340,414, 300,446], [268,470, 288,470, 288,508, 270,508])
    # fmt: on
    gather["under"] = empty()

    def legs(parts, front=0.0, hind=0.0):
        return (
            moved(parts["hind"], hind, (372, 560)),
            moved(parts["front"], front, (280, 552)),
        )

    def elbowed(parts, poly, deg, by):
        """`parts` with the near arm out by `deg` and moved `by` on the body."""
        body = parts["body"]
        arm = curled(cut(body, poly), deg, (368, 460), 50)
        bare = bled(without(body, poly), poly)
        # of what was under it only the torso's side is ever bared, an open edge
        side = cut(bare, [340, 440, 372, 440, 372, 516, 340, 516])
        kept = over(side, without(body, poly))
        kept = outlined(kept, [350, 484, 384, 484, 384, 520, 350, 520], width=5)
        return {
            **parts,
            "body": over(kept, moved(arm, by=by)),
            "under": without(parts["under"], poly),
        }

    out = {}
    # A breath: the chest goes first, the head after it, the club last. The
    # sheet's own idle1 has the near elbow up, so it is on its way there.
    out["idle01"] = posed(
        elbowed(idle, IDLE_BACK, -7, (3, -8)),
        *legs(idle),
        by=(0, 5),
        head=(0, (0, -1)),
        arm=(0, (0, -4)),
    )
    out["idle12"] = posed(
        elbowed(idle2, IDLE2_BACK, -4, (1, -7)),
        *legs(idle2),
        by=(1, -2),
        head=(0, (1, -2)),
        arm=(0, (0, -6)),
    )
    out["idle23"] = posed(
        idle2, *legs(idle2), by=(0, -7), head=(0, (0, 0)), arm=(-3, (-1, 5))
    )
    trailing = {**idle, "head": curled(idle["head"], 5, (338, 400), 60, 10)}
    out["idle30"] = posed(trailing, *legs(idle), head=(0, (0, 4)), arm=(-2, (0, 1)))
    # the club is behind the head, so it is laid under all the rest
    grip, over_head = (216, 414), {"neck": (295, 445), "shoulder": (268, 466)}
    wound = moved(moved(charge["club"], 18, grip, (4, -2)), 4, HIP, (4, 8))
    coil = posed(
        charge,
        *legs(charge),
        lean=4,
        by=(4, 8),
        head=(3, (0, 2)),
        arm=(9, (0, 0)),
        **over_head,
    )
    out["coil"] = over(wound, coil)
    halfway = moved(moved(charge["club"], 9, grip, (2, -1)), 2, HIP, (2, 4))
    coil2 = posed(
        charge,
        *legs(charge),
        lean=2,
        by=(2, 4),
        head=(1.5, (0, 1)),
        arm=(4.5, (0, 0)),
        **over_head,
    )
    out["coil2"] = over(halfway, coil2)
    raised = {
        **attack,
        "body": over(attack["body"], curled(attack["back"], -14, (338, 434), 60)),
    }
    out["swing"] = posed(
        raised,
        attack["hind"],
        moved(attack["front"], 8, (285, 552), (0, -2)),
        lean=4,
        by=(-4, -3),
        head=(3, (0, 0)),
        arm=(58, (0, -4)),
        neck=(285, 455),
        shoulder=(258, 466),
    )
    lowered = {
        **attack,
        "body": over(attack["body"], curled(attack["back"], -4, (338, 434), 60)),
    }
    # the arm is drawn in a little: straight out at this height it would leave the cell
    out["swing2"] = posed(
        lowered,
        attack["hind"],
        moved(attack["front"], 2, (285, 552)),
        lean=1,
        by=(-1, -1),
        head=(1, (0, 0)),
        arm=(20, (9, -1)),
        neck=(285, 455),
        shoulder=(258, 466),
    )
    flung_back = {
        **attack,
        "body": over(attack["body"], curled(attack["back"], -30, (338, 434), 60)),
    }
    out["follow"] = posed(
        flung_back,
        attack["hind"],
        attack["front"],
        lean=-6,
        by=(-2, 10),
        head=(-5, (-2, 4)),
        arm=(16, (13, 1)),
        neck=(285, 455),
        shoulder=(258, 466),
    )
    out["settle"] = posed(
        {**idle2, "arm": gather_arm},
        *legs(idle2),
        lean=-5,
        by=(-6, 2),
        head=(-3, (-2, 2)),
        arm=(6, (-6, 6)),
        shoulder=(280, 485),
    )
    # a deep breath: the back and the shoulders up off the same feet
    heaving = {**gather, "body": moved(gather["body"], size=(1.02, 1.035))}
    out["gather2"] = posed(heaving, head=(2, (1, -6)), arm=(3, (0, -3)))
    out["uncurl"] = posed(
        {**idle, "arm": gather_arm},
        *legs(idle),
        lean=-4,
        by=(-5, 6),
        head=(-4, (-3, 3)),
        arm=(8, (-4, -4)),
        shoulder=(280, 485),
    )
    out["uncurl2"] = posed(
        idle,
        *legs(idle),
        lean=-1.5,
        by=(-2, 2),
        head=(-1.5, (-1, 1)),
        arm=(-7, (-1, 1)),
    )
    shut = poses["idle"]
    for lid, lash in LIDS:
        shut = painted(painted(shut, lid, (157, 211, 61)), lash, OUTLINE)
    out["blink"] = shut
    return finished(out)
