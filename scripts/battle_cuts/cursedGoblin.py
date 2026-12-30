# ruff: noqa: N999 (a module is named by its foe's key)
"""CURSED GOBLIN: its cuts, from its first sheet of eight poses and the later ones.

It is drawn on its own proportions, not GOBLIN's, so only the way of putting a
cut together is GOBLIN's (goblin.py): the legs on the ground, the body leaning
over the hips, the head, the club's arm and the near arm turned on it.
"""

from __future__ import annotations

from battle_cuts.drawn import Between, Sheet
from battle_cuts.goblin import OUTLINE, apart, bled, finished, posed
from battle_cuts.pins import joints, mixed, pinned
from battle_cuts.pins import turned as swung
from battle_cuts.puppet import lifted, part, turned
from battle_cuts.rig import (
    Pic,
    curled,
    cut,
    empty,
    moved,
    outlined,
    over,
    painted,
    stamped,
    without,
)

BETWEEN = Between(
    "cursed-goblin-between.png",
    0.80,
    {
        "lungeB": (0, 2, 74, 1),
        "recover": (1, 2, 64, 1),
    },
)
# Its "recover", the club let down on the ground by the far hand alone, is
# what comes after `follow`, and the between sheet's fourth, that club half up
# again, the `recover`. The between sheet's other two are not used: a third
# hand on the club over the head (`lungeA`), and the club up off the ground
# again before it is let down (`followA`).
SHEETS = [
    Sheet(
        "cursed-goblin-battle.png",
        0.510,
        "- idle1 - -  - lunge - followB  - reel gather -",
        stand={"followB": (1066, 1191)},
    ),
    Sheet(
        "cursed-goblin-motion-1.png",
        0.510,
        "- ready ready2 -  - draw - -  - flung steady -",
        at={"flung": 453},
    ),
]

# Each pose's parts, read off --grid (goblin.py's rule: a shared outline goes
# to the part in front). `arm` is the club's, on the screen's left, `back` the
# near one that hangs by the hip.
# fmt: off
IDLE = {
    "head": [240,414, 250,424, 262,430, 270,433, 289,432, 307,429, 320,421, 332,409, 340,400, 348,397, 364,398, 378,388, 396,382, 432,325, 432,312, 350,325, 356,295, 290,290, 200,322, 200,336, 232,365, 238,385, 238,405],
    "arm": [155,385, 215,385, 246,455, 256,452, 266,450, 274,450, 285,458, 287,472, 280,480, 273,490, 268,503, 225,505, 215,480, 155,452],
    "back": [357,446, 360,436, 370,433, 384,433, 396,440, 409,448, 409,505, 396,513, 374,511, 361,500, 360,476],
    "front": [260,506, 266,501, 278,502, 288,510, 296,518, 300,530, 307,538, 307,560, 232,560, 232,534, 252,526, 261,520],
    "hind": [341,520, 346,510, 354,508, 366,508, 380,511, 390,526, 398,534, 406,542, 406,562, 348,562, 348,540, 356,532, 343,526],
}
IDLE2 = {
    "head": [240,424, 250,436, 261,447, 273,448, 292,445, 316,437, 329,425, 340,411, 350,409, 364,406, 372,400, 392,370, 426,340, 426,325, 350,340, 356,308, 292,305, 205,330, 205,344, 232,380, 238,395, 238,412],
    "arm": [152,400, 215,400, 246,472, 258,466, 268,464, 280,466, 288,472, 288,488, 280,494, 272,500, 268,512, 262,521, 225,521, 215,495, 152,468],
    "front": [262,514, 268,509, 280,510, 290,516, 296,522, 300,534, 310,538, 310,560, 232,560, 232,536, 256,530, 264,524],
    "hind": [342,522, 346,514, 356,511, 372,512, 384,516, 392,530, 400,540, 409,546, 409,562, 351,562, 351,542, 358,534, 346,528],
}
ATTACK = {
    "head": [184,402, 190,442, 202,455, 216,460, 220,474, 226,480, 240,480, 246,470, 252,463, 264,457, 278,449, 288,440, 294,428, 300,418, 312,414, 322,409, 330,400, 384,345, 384,332, 300,338, 290,335, 288,318, 240,316, 140,350, 140,362, 170,385],
    "arm": [66,405, 110,405, 200,462, 214,470, 220,476, 226,481, 240,481, 246,471, 253,464, 265,457, 280,449, 292,449, 303,455, 306,464, 300,474, 288,484, 274,490, 264,498, 264,520, 250,528, 200,528, 190,520, 120,522, 66,480],
    "front": [264,504, 272,500, 290,502, 298,514, 306,526, 304,540, 290,556, 285,562, 262,558, 243,552, 243,538, 262,530, 264,522],
    "hind": [350,504, 362,500, 378,502, 392,510, 404,516, 414,530, 424,548, 424,562, 378,562, 378,540, 366,536, 350,526],
}
# `idle`'s eyes shut: the lid over each, and the line it closes on
SKIN = (173, 112, 203)
LIDS = (
    ([280,388, 291,381, 298,375, 304,371, 312,368, 318,372, 318,386, 308,399, 294,401, 283,397], [280,386, 293,392, 305,389, 317,377, 319,382, 306,395, 293,398, 280,392]),
    ([249,382, 256,382, 260,388, 260,399, 253,399, 250,392], [250,388, 259,392, 259.5,397, 250,394]),
)
# fmt: on

# The later frames' joints. Their far arm is up behind the head in the
# wind-up and the lunge, so it is a part of its own there.
AT_READY = joints("""
    tuft 330 308  tip 410 325  lobe 345 380  horn 203 340  root 243 355
    skull 290 330  brow 240 372  eye 290 390  jaw 320 420  chin 265 428
    neck 335 415  chest 305 450  belt 310 477  skirt 315 515
    shoulder 362 430  elbow 395 435  fist 408 475
    far 258 462  wrist 235 468  grip 215 465  club 175 395  top 160 342  butt 221 503
    side1 145 372  side2 196 362
    knee 275 505  shin 282 535  knee2 362 518  shin2 390 530
    s1 242 555  s2 270 555  s3 300 555  s4 370 555  s5 388 555  s6 404 555
""")
AT_READY2 = joints("""
    tuft 315 318  tip 400 335  lobe 328 393  horn 188 351  root 230 365
    skull 275 342  brow 226 383  eye 280 402  jaw 306 430  chin 250 440
    neck 325 420  chest 300 460  belt 308 483  skirt 320 520
    shoulder 355 435  elbow 390 440  fist 408 475
    far 255 475  wrist 240 483  grip 222 485  club 165 435  top 138 393  butt 238 513
    side1 132 424  side2 173 398
    knee 275 512  shin 285 535  knee2 362 520  shin2 385 532
    s1 242 555  s2 270 555  s3 300 555  s4 360 555  s5 380 555  s6 397 555
""")
AT_STEADY = joints("""
    tuft 350 300  tip 430 320  lobe 360 377  horn 220 330  root 255 345
    skull 305 325  brow 255 360  eye 307 385  jaw 330 412  chin 280 418
    neck 345 410  chest 312 440  belt 312 470  skirt 312 510
    shoulder 370 430  elbow 393 445  fist 395 485
    far 265 460  wrist 250 467  grip 230 468  club 190 410  top 170 365
    knee 278 510  shin 285 535  knee2 360 515  shin2 378 530
    s1 245 555  s2 270 555  s3 300 555  s4 358 555  s5 378 555  s6 398 555
""")
AT_IDLE = joints("""
    tuft 345 303  tip 422 320  lobe 352 383  horn 210 333  root 245 348
    skull 300 330  brow 247 363  eye 300 392  jaw 325 415  chin 272 423
    neck 340 415  chest 308 450  belt 310 475  skirt 312 513
    shoulder 362 440  elbow 378 458  fist 382 488
    far 270 462  wrist 262 470  grip 243 478  club 198 432  top 180 398
    knee 275 512  shin 285 535  knee2 357 515  shin2 378 530
    s1 245 555  s2 270 555  s3 298 555  s4 358 555  s5 378 555  s6 398 555
""")
AT_GATHER = joints("""
    tuft 318 335  tip 396 355  lobe 325 395  horn 205 358  root 235 372
    skull 275 355  brow 228 390  eye 280 415  jaw 305 435  chin 250 445
    neck 330 425  chest 300 465  belt 310 487  skirt 315 520
    shoulder 365 435  elbow 398 460  fist 382 485
    far 258 478  wrist 245 490  grip 225 498  club 180 455  top 150 425  butt 245 515
    knee 270 512  shin 275 535  knee2 365 515  shin2 390 530
    s1 232 555  s2 260 555  s3 290 555  s4 370 555  s5 390 555  s6 410 555
""")
AT_CHARGE = joints("""
    tuft 380 315  tip 452 350  lobe 380 395  skull 330 330  brow 285 360
    eye 330 385  jaw 350 415  chin 295 418
    neck 355 415  chest 330 450  side 297 445  belt 320 475  skirt 315 515
    shoulder 390 435  elbow 420 450  fist 422 480
    knee 273 505  shin 280 530  knee2 368 515  shin2 388 530
    s1 235 555  s2 265 555  s3 295 555  s4 368 555  s5 390 555  s6 410 555
""")
HEAD = "tuft tip lobe horn root skull brow eye jaw chin"
TRUNK = "neck chest side belt"
NEAR = "shoulder elbow fist"
# fmt: off
ARM_CHARGE = [185,380, 195,350, 215,330, 240,310, 262,310, 300,262, 315,245, 345,238, 372,250, 378,290, 365,302, 350,309, 335,314, 318,321, 305,328, 296,335, 288,343, 280,353, 275,362, 273,375, 274,385, 275,395, 277,405, 281,414, 287,422, 290,440, 289,447, 262,436, 240,415, 225,395, 215,382, 200,395, 185,392]
ARM_LUNGE = [145,370, 160,355, 165,330, 190,315, 205,315, 235,260, 255,238, 285,232, 312,250, 316,290, 300,305, 262,328, 240,340, 226,352, 222,366, 222,378, 222,390, 226,402, 228,415, 232,430, 238,440, 225,432, 205,420, 192,400, 186,384, 170,402, 145,400]
# the far ear, which the raised arm hides: `draw`'s and `followB`'s
EAR_DRAW = [265,295, 305,320, 303,335, 298,345, 280,345, 278,325, 262,305]
EAR_FOLLOW = [160,370, 200,370, 210,384, 206,400, 198,408, 190,405, 160,392]
BUTT = [234,497, 243,491, 250,484, 258,482, 270,512, 234,512]
# fmt: on


def redrawn(new: dict[str, Pic], poses: dict[str, Pic]) -> dict[str, Pic]:
    """The wind-up and the push made of `charge`, and the half ways between the new frames."""
    new = {name: ungreened(pic) for name, pic in new.items()}
    # drawn again too, one hand on the club as in all of them (pack-sheets.py REDRAWN)
    charge = ungreened(poses["charge"])
    raised, rest = part(charge, ARM_CHARGE), lifted(charge, ARM_CHARGE)[1]
    hip, joint = (320, 490), (290, 432)

    def wound(arm, lean=0.0, by=(0, 0), nod=0.0, feet=(0, (0, 0)), sink=0.0, ear=None):
        """`charge` with its arm turned `arm` about the shoulder, the rest bent over the feet, the front one turned."""
        at = swung(AT_CHARGE, HEAD, nod, "neck")
        at = swung(at, f"{HEAD} {TRUNK} {NEAR}", lean, hip, by)
        at = swung(at, "skirt", by=(by[0] * 0.8, by[1] * 0.8))
        at = swung(at, "knee knee2", by=(by[0] * 0.5 - sink, by[1] * 0.4))
        at = swung(at, "s1 s2 s3 shin", feet[0], "s3", feet[1])
        club = turned(raised, (arm, joint, (0, 0)), (lean, hip, by))
        return over(
            club, *([ear] if ear is not None else []), pinned(rest, AT_CHARGE, at)
        )

    out = dict(new)
    out["draw2"] = wound(
        -22, by=(5, -4), nod=1, ear=moved(cut(new["draw"], EAR_DRAW), by=(-6, 11))
    )
    out["coil2"] = wound(6, 2, (2, 4), 1)
    out["coil"] = wound(12, 4, (4, 8), 2)
    out["push"] = wound(4, -7, (-10, 6), 0, (8, (-10, 0)))
    arm, body = part(new["lunge"], ARM_LUNGE), lifted(new["lunge"], ARM_LUNGE)[1]
    ear = moved(cut(new["followB"], EAR_FOLLOW), by=(25, -32))
    out["lungeA"] = over(turned(arm, (-36, (240, 432), (0, 0))), ear, body)
    out["ready3"] = pinned(new["ready"], AT_READY, mixed(AT_READY, AT_READY2, 0.5))
    # the club's butt, which the idle's fist and skirt hide
    held = without(new["steady"], BUTT)
    held = outlined(held, [228, 480, 262, 480, 262, 500, 228, 500])
    out["steady2"] = pinned(held, AT_STEADY, mixed(AT_STEADY, AT_IDLE, 0.55))
    risen = swung(AT_GATHER, HEAD, by=(1, -9))
    risen = swung(risen, TRUNK, by=(0, -5))
    risen = swung(risen, NEAR, by=(1, -5))
    risen = swung(risen, "grip club top butt", 3, "wrist")
    out["gather2"] = pinned(new["gather"], AT_GATHER, risen)
    made = {n: pic for n, pic in out.items() if new.get(n) is not pic}
    return {**new, **finished(made)}


def ungreened(pic: Pic) -> Pic:
    """`pic` with the green flecks the sheet has between its limbs made outline:
    it has no green of its own, and a filled seam would spread them."""
    r, g, b = pic[..., 0], pic[..., 1], pic[..., 2]
    out = pic.copy()
    out[(g > r + 0.03) & (g > b - 0.02), :3] = [c / 255 for c in OUTLINE]
    return out


def cuts(poses: dict[str, Pic]) -> dict[str, Pic]:
    idle, idle2, attack = (
        apart(ungreened(poses[name]), polys)
        for name, polys in (
            ("idle", IDLE),
            ("idle2", IDLE2),
            ("attack", ATTACK),
        )
    )
    # bodies with what the head, the arms and the legs hid of them
    # fmt: off
    for parts, seams, skirt in (
        (idle, ([272,446, 272,428, 300,418, 336,396, 372,392, 366,410, 300,440], [270,448, 290,452, 290,486, 276,484], [354,440, 372,436, 372,478, 356,490]), [334,502, 378,502, 382,520, 346,528, 334,524]),
        (idle2, ([272,462, 272,444, 300,434, 336,402, 376,398, 368,418, 300,452], [272,462, 292,466, 292,498, 278,496]), [336,506, 380,506, 384,524, 348,532, 336,526]),
        (attack, ([282,452, 300,416, 332,404, 336,412, 304,452],), [346,498, 380,498, 392,518, 356,530, 346,524]),
    ):
        parts["body"] = bled(parts["body"], *seams)
        parts["under"] = bled(parts["body"], skirt)
    # fmt: on

    # what `attack`'s arm lies over, bare once it is up: the smock in shadow
    chest = [264, 494, 270, 474, 288, 448, 316, 448, 312, 494]
    shade = painted(empty(), chest, (62, 40, 56))
    shade = stamped(shade, chest, (38, -2), attack["body"])
    attack["body"] = over(
        outlined(shade, [250, 440, 280, 440, 280, 500, 250, 500]), attack["body"]
    )
    attack["arm"] = outlined(attack["arm"], [286, 440, 312, 440, 312, 490, 286, 490])

    def legs(parts, front=0.0, hind=0.0):
        return (
            moved(parts["hind"], hind, (378, 560)),
            moved(parts["front"], front, (285, 556)),
        )

    def backed(parts, deg):
        """The near arm on the body again, swung `deg` from the shoulder."""
        arm = curled(parts["back"], deg, (366, 438), 50)
        return {**parts, "body": over(parts["body"], arm)}

    hip, neck, shoulder = (318, 500), (300, 424), (280, 464)
    at = {"hip": hip, "neck": neck, "shoulder": shoulder}
    low = {"hip": hip, "neck": (300, 440), "shoulder": (280, 476)}
    out = {}
    hung = backed(idle, 0)
    out["idle3"] = posed(
        idle2, *legs(idle2), by=(0, -5), head=(1.5, (1, -4)), arm=(-4, (0, 3)), **low
    )
    # between those: the chest first, then the head, the club last
    out["idle01"] = posed(
        hung, *legs(idle), by=(0, 4), head=(-0.5, (0, 0)), arm=(1, (0, -3)), **at
    )
    out["idle12"] = posed(
        idle2, *legs(idle2), by=(0, -2), head=(0, (0, -1)), arm=(1, (0, -5)), **low
    )
    out["idle23"] = posed(
        idle2, *legs(idle2), by=(0, -5), head=(0.5, (0, 1)), arm=(-1.5, (0, 4)), **low
    )
    trailing = {**hung, "head": curled(idle["head"], 5, (346, 370), 60, 10)}
    out["idle30"] = posed(
        trailing, *legs(idle), by=(0, 2), head=(0.5, (0, 0)), arm=(-3, (0, 4)), **at
    )
    hit = {"hip": (320, 500), "neck": (285, 450), "shoulder": (292, 460)}
    out["swing"] = posed(
        attack,
        *legs(attack, front=8),
        lean=4,
        by=(6, -4),
        head=(3, (4, 0)),
        arm=(19, (-13, 1)),
        **hit,
    )
    # a scrap of the buckle, under the arm till it lifts
    clean = painted(attack["body"], [268, 477, 285, 477, 285, 490, 268, 490], OUTLINE)
    out["swing2"] = posed(
        {**attack, "body": clean},
        *legs(attack, front=2),
        lean=1,
        by=(2, -1),
        head=(1, (1, 0)),
        arm=(8, (-4, 0)),
        **hit,
    )
    out["follow"] = posed(
        attack,
        *legs(attack),
        lean=-5,
        by=(-4, 8),
        head=(-5, (-2, 4)),
        arm=(-9, (4, -7)),
        **hit,
    )
    out["settle"] = posed(
        idle2,
        *legs(idle2),
        lean=-4,
        by=(-5, -7),
        head=(-2, (-3, 1)),
        arm=(-10, (0, 2)),
        **low,
    )
    out["uncurl"] = posed(
        idle2,
        *legs(idle2),
        lean=-4,
        by=(-4, 3),
        head=(-3, (-3, 2)),
        arm=(-9, (0, 0)),
        **low,
    )
    out["uncurl2"] = posed(
        hung,
        *legs(idle),
        lean=-2,
        by=(-2, 2),
        head=(-1.5, (-1, 1)),
        arm=(-6, (0, 2)),
        **at,
    )
    shut = poses["idle"]
    for lid, lash in LIDS:
        shut = painted(painted(shut, lid, SKIN), lash, OUTLINE)
    out["blink"] = shut
    return finished(out)
