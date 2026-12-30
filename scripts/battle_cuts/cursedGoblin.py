# ruff: noqa: N999 (a module is named by its foe's key)
"""CURSED GOBLIN: all its cuts, from its first sheet of eight poses.

It is drawn on its own proportions, not GOBLIN's, so only the way of putting a
cut together is GOBLIN's (goblin.py): the legs on the ground, the body leaning
over the hips, the head, the club's arm and the near arm turned on it.
"""

from __future__ import annotations

from battle_cuts.drawn import Between
from battle_cuts.goblin import OUTLINE, apart, bled, finished, posed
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
)

BETWEEN = Between(
    "cursed-goblin-between.png",
    0.80,
    {
        "lungeA": (0, 1, 59, 1),
        "lungeB": (0, 2, 74, 1),
        "followA": (1, 1, 63, 0.97),
        "followB": (1, 2, 51, 1),
    },
)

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
CHARGE = {
    "head": [238,383, 246,372, 252,356, 263,341, 277,331, 290,324, 305,320, 325,318, 326,332, 345,340, 380,322, 396,322, 396,350, 378,385, 362,402, 345,406, 337,410, 334,425, 319,437, 299,445, 274,447, 262,443, 250,436, 247,420, 238,402],
    "arm": [178,340, 200,310, 225,278, 262,278, 290,260, 310,232, 370,232, 386,262, 386,285, 340,316, 326,317, 305,319, 290,323, 277,330, 263,340, 252,355, 246,371, 238,382, 238,402, 247,420, 249,430, 236,420, 205,392, 206,376, 178,376],
    "back": [354,446, 356,436, 364,432, 378,434, 388,440, 394,448, 402,458, 402,470, 400,494, 380,500, 362,492, 356,478, 358,460],
    "front": [250,510, 256,503, 270,503, 282,508, 292,520, 298,532, 299,558, 226,558, 226,536, 248,530, 258,524],
    "hind": [344,512, 350,506, 362,505, 380,505, 392,514, 398,526, 408,534, 414,546, 414,562, 357,562, 357,536, 366,530, 348,522],
}
ATTACK = {
    "head": [184,402, 190,442, 202,455, 216,460, 220,474, 226,480, 240,480, 246,470, 252,463, 264,457, 278,449, 288,440, 294,428, 300,418, 312,414, 322,409, 330,400, 384,345, 384,332, 300,338, 290,335, 288,318, 240,316, 140,350, 140,362, 170,385],
    "arm": [66,405, 110,405, 200,462, 214,470, 220,476, 226,481, 240,481, 246,471, 253,464, 265,457, 280,449, 292,449, 303,455, 306,464, 300,474, 288,484, 274,490, 264,498, 264,520, 250,528, 200,528, 190,520, 120,522, 66,480],
    "front": [264,504, 272,500, 290,502, 298,514, 306,526, 304,540, 290,556, 285,562, 262,558, 243,552, 243,538, 262,530, 264,522],
    "hind": [350,504, 362,500, 378,502, 392,510, 404,516, 414,530, 424,548, 424,562, 378,562, 378,540, 366,536, 350,526],
}
HURT = {
    "head": [204,368, 236,360, 246,330, 285,290, 345,290, 345,318, 424,305, 424,322, 385,370, 372,384, 356,388, 344,391, 336,402, 326,413, 310,421, 280,428, 262,426, 247,414, 240,398, 204,384],
    "arm": [160,400, 225,400, 256,460, 268,458, 278,455, 290,458, 293,470, 290,482, 280,492, 272,502, 262,510, 240,508, 225,490, 160,455],
    "front": [262,508, 270,503, 284,504, 294,510, 300,520, 304,532, 309,538, 309,560, 233,560, 233,534, 256,526, 264,520],
    "hind": [344,516, 350,508, 362,506, 376,510, 388,520, 396,534, 405,540, 405,562, 349,562, 349,540, 358,532, 346,526],
    # the stars of the blow, which no cut keeps
    "stars": [150,280, 235,280, 235,345, 214,362, 150,362],
}
SIDE = {
    "head": [214,392, 220,405, 236,422, 259,427, 281,421, 295,410, 304,398, 309,386, 320,382, 332,374, 345,366, 392,315, 392,302, 320,308, 312,285, 255,282, 190,333, 190,342, 208,365],
    "arm": [145,390, 210,390, 238,455, 256,452, 266,448, 276,446, 288,452, 292,464, 290,476, 284,484, 276,490, 278,500, 276,512, 262,514, 225,505, 210,480, 145,455],
    "front": [244,522, 262,522, 270,530, 278,528, 276,506, 286,500, 300,497, 322,497, 328,506, 322,516, 312,524, 310,545, 304,562, 280,560, 262,548, 244,543],
    "hind": [336,500, 350,502, 366,504, 385,506, 396,522, 396,545, 385,554, 336,554, 336,544, 360,532, 360,524, 346,516, 338,510],
}
# `idle`'s fist and club without the forearm, and `charge`'s forearm without a fist
IDLE_HAND = [155,385, 215,385, 246,455, 256,452, 268,458, 270,487, 268,503, 225,505, 215,480, 155,452]
CHARGE_FORE = [206,354, 250,346, 252,356, 246,371, 238,382, 238,402, 247,420, 249,430, 236,420, 205,392]
# `charge`'s fists and club, turned in the grip
CHARGE_HAND = [178,340, 200,310, 225,278, 262,278, 290,260, 310,232, 370,232, 386,262, 386,285, 340,316, 326,317, 305,319, 290,323, 277,330, 263,340, 252,354, 214,364, 206,376, 178,376]
# `idle`'s eyes shut: the lid over each, and the line it closes on
SKIN = (173, 112, 203)
LIDS = (
    ([280,388, 291,381, 298,375, 304,371, 312,368, 318,372, 318,386, 308,399, 294,401, 283,397], [280,386, 293,392, 305,389, 317,377, 319,382, 306,395, 293,398, 280,392]),
    ([249,382, 256,382, 260,388, 260,399, 253,399, 250,392], [250,388, 259,392, 259.5,397, 250,394]),
)
# fmt: on


def ungreened(pic: Pic) -> Pic:
    """`pic` with the green flecks the sheet has between its limbs made outline:
    it has no green of its own, and a filled seam would spread them."""
    r, g, b = pic[..., 0], pic[..., 1], pic[..., 2]
    out = pic.copy()
    out[(g > r + 0.03) & (g > b - 0.02), :3] = [c / 255 for c in OUTLINE]
    return out


def cuts(poses: dict[str, Pic]) -> dict[str, Pic]:
    idle, idle2, charge, attack, hurt, side = (
        apart(ungreened(poses[name]), polys)
        for name, polys in (
            ("idle", IDLE),
            ("idle2", IDLE2),
            ("charge", CHARGE),
            ("attack", ATTACK),
            ("hurt", HURT),
            ("side", SIDE),
        )
    )
    hand = cut(poses["idle"], IDLE_HAND)
    # the head hides the inner half of `charge`'s forearm: it is drawn twice,
    # side by side, to be as thick as the arms of the other poses
    fore = cut(poses["charge"], CHARGE_FORE)
    fore = outlined(
        over(moved(fore, by=(13, 2)), fore), [246, 356, 290, 356, 290, 450, 244, 450]
    )
    grip = cut(poses["charge"], CHARGE_HAND)

    # bodies with what the head, the arms and the legs hid of them
    # fmt: off
    for parts, seams, skirt in (
        (idle, ([272,446, 272,428, 300,418, 336,396, 372,392, 366,410, 300,440], [270,448, 290,452, 290,486, 276,484], [354,440, 372,436, 372,478, 356,490]), [334,502, 378,502, 382,520, 346,528, 334,524]),
        (idle2, ([272,462, 272,444, 300,434, 336,402, 376,398, 368,418, 300,452], [272,462, 292,466, 292,498, 278,496]), [336,506, 380,506, 384,524, 348,532, 336,526]),
        (charge, ([276,456, 276,438, 320,424, 340,400, 368,394, 352,416, 300,452], [352,440, 372,436, 372,478, 354,490]), [338,500, 380,500, 390,520, 352,526, 338,522]),
        (attack, ([282,452, 300,416, 332,404, 336,412, 304,452],), [346,498, 380,498, 392,518, 356,530, 346,524]),
        (hurt, ([278,446, 276,428, 306,418, 340,390, 380,384, 374,396, 306,440], [276,454, 296,458, 296,490, 282,490]), [336,502, 372,502, 380,518, 350,530, 336,524]),
        (side, ([276,440, 280,416, 306,392, 340,368, 350,372, 312,424], [274,444, 294,450, 294,484, 282,484]), [330,496, 384,498, 388,516, 350,520, 332,510]),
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
    out["idle1"] = posed(
        hung, *legs(idle), by=(0, 5), head=(-1.5, (-1, 4)), arm=(3, (0, -2)), **at
    )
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
    out["ready"] = posed(
        backed(idle, -6),
        *legs(idle),
        lean=-6,
        by=(-6, 4),
        head=(-3, (-4, 3)),
        arm=(18, (-4, -2)),
        **at,
    )
    out["ready2"] = posed(
        idle2,
        *legs(idle2),
        lean=-9,
        by=(-10, 6),
        head=(-4, (-6, 4)),
        arm=(14, (-4, 2)),
        **low,
    )
    out["ready3"] = posed(
        idle2,
        *legs(idle2),
        lean=-7.5,
        by=(-8, 0),
        head=(-3.5, (-5, 2)),
        arm=(16, (-4, -3)),
        **low,
    )
    # `idle`'s fist and club, upright, on `charge`'s forearm
    up = over(
        moved(fore, -25, (228, 356), (-6, 56)), moved(hand, 50, (248, 478), (-32, -78))
    )
    out["draw"] = posed(
        {**hung, "arm": up}, *legs(idle), lean=2, by=(-2, 0), head=(3, (-3, 1)), **at
    )
    over_head = {"hip": hip, "neck": (300, 438), "shoulder": (262, 440)}
    rising = over(moved(fore, by=(0, 6)), moved(grip, -10, (228, 340), (0, 10)))
    out["draw2"] = posed(
        {**backed(charge, 4), "arm": rising},
        *legs(charge),
        lean=2,
        by=(3, -2),
        head=(1, (1, -1)),
        **over_head,
    )
    wound = over(moved(fore, 4, (240, 420)), moved(grip, 18, (228, 340), (-2, 0)))
    out["coil"] = posed(
        {**backed(charge, 12), "arm": wound},
        *legs(charge),
        lean=4,
        by=(4, 8),
        head=(3, (0, 2)),
        **over_head,
    )
    winding = over(moved(fore, 2, (240, 420)), moved(grip, 9, (228, 340), (-1, 0)))
    out["coil2"] = posed(
        {**backed(charge, 6), "arm": winding},
        *legs(charge),
        lean=2,
        by=(2, 4),
        head=(1.5, (0, 1)),
        **over_head,
    )
    dragged = over(fore, moved(grip, 10, (228, 340)))
    out["push"] = posed(
        {**backed(charge, -24), "arm": dragged},
        charge["hind"],
        moved(charge["front"], 11, (285, 556), (-8, 0)),
        lean=-7,
        by=(-10, 8),
        head=(1, (0, 0)),
        **over_head,
    )
    thrown = over(fore, moved(grip, 12, (228, 340)))
    # `charge`'s head has no far ear (the arm hides it), and here the arm is off it
    leap = {
        **backed(charge, -50),
        "arm": thrown,
        "head": moved(idle["head"], by=(0, 14)),
        "under": empty(),
    }
    # the thigh comes up in front of the skirt
    stride = moved(side["front"], 6, (290, 556), (-16, -2))
    leap = posed(
        leap,
        side["hind"],
        lean=-10,
        by=(-20, 9),
        head=(2, (0, 0)),
        arm=(-38, (12, 2)),
        **over_head,
    )
    out["lunge"] = over(
        outlined(leap, [300, 488, 345, 496, 345, 535, 300, 535], width=5), stride
    )
    hit = {"hip": (320, 500), "neck": (285, 450), "shoulder": (292, 460)}
    out["swing"] = posed(
        attack,
        *legs(attack, front=8),
        lean=4,
        by=(6, -4),
        head=(3, (4, 0)),
        arm=(33, (-22, 2)),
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
        arm=(11, (-6, 0)),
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
    # the club of `attack` is a quarter larger than the others': it shrinks on the way back
    nearer = moved(side["arm"], about=(282, 466), size=(1.12, 1.12))
    out["recover"] = posed(
        {**side, "arm": nearer},
        *legs(idle),
        lean=-4,
        by=(-6, 14),
        head=(-3, (-4, 4)),
        arm=(-20, (-2, 4)),
        hip=hip,
        neck=(290, 418),
        shoulder=(282, 466),
    )
    out["settle"] = posed(
        idle2,
        *legs(idle2),
        lean=-4,
        by=(-6, 0),
        head=(-2, (-4, 2)),
        arm=(-10, (0, 2)),
        **low,
    )
    out["gather"] = posed(
        idle2,
        *legs(idle2),
        lean=-8,
        by=(-6, 12),
        head=(-7, (-6, 6)),
        arm=(-20, (0, -4)),
        **low,
    )
    # a deep breath: the back and the shoulders up over the same knees
    swollen = {"about": (318, 520), "size": (1.03, 1.06)}
    heaving = {**idle2, "body": moved(idle2["body"], **swollen)}
    out["gather2"] = posed(
        heaving,
        *legs(idle2),
        lean=-7,
        by=(-6, 9),
        head=(-6, (-6, 1)),
        arm=(-18, (0, -5)),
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
    struck = {"hip": hip, "neck": (302, 422), "shoulder": (284, 466)}
    out["flung"] = posed(
        hurt,
        hurt["hind"],
        moved(hurt["front"], 16, (290, 556), (-4, -2)),
        lean=11,
        by=(6, 2),
        head=(8, (4, 0)),
        arm=(-34, (-6, -2)),
        **struck,
    )
    dazed = {**backed(idle, -30), "head": moved(hurt["head"], by=(2, 4))}
    out["reel"] = posed(
        dazed,
        idle["hind"],
        moved(idle["front"], 10, (290, 556), (-4, -1)),
        lean=7,
        by=(6, 2),
        head=(-6, (0, 0)),
        arm=(8, (-2, 0)),
        **at,
    )
    out["steady"] = posed(
        hung, *legs(idle), lean=3, by=(1, 6), head=(-3, (0, 3)), arm=(-9, (0, 2)), **at
    )
    out["steady2"] = posed(
        hung, *legs(idle), lean=1, by=(0, 2), head=(-2, (0, 2)), arm=(-6, (0, 2)), **at
    )
    shut = poses["idle"]
    for lid, lash in LIDS:
        shut = painted(painted(shut, lid, SKIN), lash, OUTLINE)
    out["blink"] = shut
    return finished(out)
