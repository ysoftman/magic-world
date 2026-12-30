# ruff: noqa: N999
"""MOSS GOLEM: the far fist comes from behind its back, past the head and out in front, the near one pulled back against it."""

from __future__ import annotations

import cv2
import numpy as np

from .drawn import Between
from .rig import (
    Pic,
    Point,
    Poly,
    cut,
    empty,
    moved,
    outlined,
    over,
    painted,
    tidied,
    without,
)

# both rows came 8-20% over its bulk, and 12-16px over charge's height
BETWEEN = Between(
    "moss-golem-between.png",
    0.68,
    {
        "drawA": (0, 1, 83, 0.94),
        "drawB": (0, 2, 89, 0.925),
        "pushA": (1, 1, 66, 0.92),
        "pushB": (1, 2, 54, 0.93),
    },
)

# Each boulder has its own outline, and between two of them it is one: both
# polygons take it in, so a boulder that is moved has its rim and so has the
# one it leaves. By the pose (I idle, C charge, A attack, H hurt) it is cut from.
# fmt: off
PARTS: dict[str, dict[str, Poly]] = {
    "I": {
        "head": [206,284, 208,270, 220,266, 231,257, 253,257, 253,248, 263,248, 263,240, 291,240, 291,231, 334,231, 334,240, 344,240, 344,248, 354,250, 354,334, 345,334, 345,352, 336,374, 325,384, 316,394, 300,405, 230,405, 212,396, 195,392, 195,300, 206,300],
        "far": [178,320, 206,320, 206,352, 204,378, 214,392, 236,398, 236,420, 230,426, 230,455, 226,465, 226,482, 216,492, 206,492, 206,503, 158,503, 158,492, 144,492, 144,482, 134,482, 134,474, 124,474, 124,432, 134,428, 134,412, 138,402, 154,400, 154,370, 164,360, 174,356, 184,352, 178,350],
        "boulder": [345,256, 386,256, 386,266, 395,266, 395,272, 428,272, 428,280, 437,280, 437,300, 446,310, 446,340, 410,345, 406,362, 396,376, 360,380, 345,374, 334,362, 334,332, 345,322],
        "near": [396,352, 408,338, 446,334, 456,334, 465,344, 465,358, 476,358, 476,400, 486,400, 486,452, 476,452, 476,474, 466,474, 466,484, 456,484, 456,492, 446,492, 446,503, 395,503, 386,494, 365,494, 353,482, 353,434, 363,424, 378,421, 388,412, 388,392, 398,386],
        "torso": [214,396, 230,400, 300,404, 318,396, 328,386, 338,376, 348,364, 398,372, 398,390, 386,392, 386,412, 375,412, 375,421, 364,421, 364,431, 354,434, 354,502, 344,502, 334,512, 318,512, 312,500, 303,490, 293,480, 285,455, 262,444, 250,424, 236,424, 226,412],
        "farLeg": [194,530, 206,520, 214,508, 216,500, 216,480, 226,470, 226,450, 236,444, 262,438, 282,446, 292,450, 304,470, 304,520, 314,522, 314,552, 274,552, 274,561, 194,561],
        "nearLeg": [348,500, 352,480, 366,482, 372,494, 392,502, 438,503, 438,518, 447,530, 447,561, 348,561, 348,530, 352,515],
    },
    "C": {
        "head": [153,310, 162,308, 162,280, 172,278, 172,258, 181,250, 191,248, 191,238, 255,236, 256,248, 266,256, 274,264, 274,280, 262,296, 262,330, 262,372, 252,384, 240,394, 206,394, 192,392, 180,384, 172,372, 172,352, 164,350, 153,342],
        "far": [236,228, 244,220, 254,210, 264,208, 264,199, 302,199, 302,208, 313,210, 313,219, 344,219, 344,228, 352,232, 354,250, 352,262, 338,272, 330,290, 312,292, 290,285, 275,270, 255,250, 236,240],
        "boulder": [352,248, 398,248, 398,257, 410,257, 420,268, 430,277, 430,292, 438,300, 438,332, 430,342, 420,350, 410,362, 398,374, 370,372, 342,372, 342,342, 332,342, 332,332, 322,332, 322,322, 312,322, 312,300, 322,290, 334,270, 344,262],
        "near": [263,332, 274,332, 274,322, 284,322, 284,313, 320,313, 320,323, 330,323, 330,333, 340,333, 340,343, 351,343, 351,382, 343,382, 343,393, 323,393, 323,403, 283,403, 283,393, 273,393, 273,382, 262,382, 262,372, 253,372, 253,342, 263,342],
        "torso": [205,390, 252,384, 252,262, 290,268, 312,280, 312,330, 340,335, 352,366, 392,370, 382,384, 380,396, 392,402, 400,414, 410,428, 360,432, 345,455, 345,492, 332,502, 324,512, 306,512, 300,502, 285,492, 280,478, 268,462, 250,440, 236,430, 232,412, 222,412, 218,402],
        "farLeg": [182,530, 200,512, 202,505, 192,490, 192,472, 202,452, 212,442, 222,432, 246,432, 254,448, 270,462, 282,470, 292,490, 292,520, 300,520, 300,552, 263,552, 263,561, 182,561],
        "nearLeg": [344,450, 353,430, 372,424, 400,424, 410,432, 420,442, 430,452, 430,472, 438,474, 438,490, 448,492, 448,510, 458,512, 458,552, 438,552, 438,561, 362,561, 362,520, 372,518, 372,512, 362,512, 352,500, 344,490],
    },
    "A": {
        "head": [185,300, 194,292, 196,280, 204,268, 214,258, 237,256, 237,248, 255,248, 255,240, 291,240, 291,248, 301,248, 301,258, 311,262, 311,268, 318,276, 316,300, 306,345, 298,360, 286,372, 282,382, 256,384, 256,394, 222,396, 204,392, 204,372, 194,370, 194,330, 185,322],
        "far": [80,368, 90,362, 90,342, 100,330, 120,330, 120,321, 157,321, 157,330, 162,330, 172,320, 185,320, 196,328, 204,345, 204,392, 206,412, 184,424, 184,433, 164,433, 164,443, 110,443, 110,433, 90,433, 90,424, 80,422],
        "boulder": [308,285, 313,268, 321,258, 354,258, 354,267, 364,268, 374,276, 374,285, 402,283, 402,291, 416,292, 417,312, 424,322, 424,340, 428,352, 424,364, 402,368, 392,378, 370,384, 325,384, 316,372, 316,345, 325,330, 325,310, 308,305],
        "near": [394,372, 404,360, 428,350, 438,354, 448,368, 448,400, 457,402, 457,444, 448,446, 448,464, 438,474, 428,474, 428,484, 420,494, 372,494, 362,482, 352,482, 344,474, 334,470, 325,450, 325,432, 344,420, 354,408, 374,400, 374,388],
        "torso": [212,385, 224,380, 282,370, 300,350, 326,372, 370,374, 376,396, 356,410, 345,424, 336,440, 336,466, 346,480, 346,492, 336,512, 326,522, 308,522, 300,512, 284,500, 282,480, 268,462, 252,452, 255,444, 246,440, 234,430, 234,422, 224,412, 212,412],
        "farLeg": [194,530, 206,518, 213,512, 205,508, 205,482, 214,470, 222,460, 234,452, 258,450, 272,458, 283,474, 292,500, 292,520, 305,522, 305,552, 270,552, 270,561, 194,561],
        "nearLeg": [342,488, 352,482, 372,490, 424,488, 428,500, 438,502, 438,522, 448,532, 448,561, 353,561, 353,540, 358,532, 343,530],
    },
    "H": {
        "head": [206,296, 217,296, 217,277, 225,268, 234,262, 253,262, 253,256, 278,248, 278,245, 316,245, 316,257, 334,257, 334,275, 343,300, 334,330, 325,345, 316,360, 312,372, 302,382, 284,388, 236,390, 232,384, 225,378, 214,365, 206,365, 196,354, 196,327, 206,327],
        "far": [134,386, 146,384, 146,374, 155,364, 164,355, 196,355, 205,362, 214,372, 224,384, 224,392, 245,398, 256,412, 262,430, 262,460, 244,470, 184,470, 184,460, 164,460, 164,450, 152,450, 144,440, 144,430, 134,428],
        "boulder": [342,267, 374,267, 374,277, 386,278, 386,287, 398,288, 398,297, 428,297, 428,307, 438,308, 447,322, 456,337, 456,362, 440,366, 430,378, 408,384, 380,388, 362,380, 354,370, 354,345, 340,344, 330,330, 334,300, 343,290],
        "near": [430,374, 440,362, 468,362, 468,374, 478,376, 487,386, 497,405, 497,450, 487,452, 486,468, 476,480, 460,492, 448,498, 400,498, 385,492, 374,480, 374,460, 362,452, 350,440, 350,415, 362,403, 382,395, 396,384],
        "torso": [234,384, 284,384, 312,360, 330,342, 354,344, 362,376, 396,386, 382,398, 362,404, 352,416, 352,440, 364,456, 364,500, 344,508, 334,520, 312,520, 300,508, 284,490, 270,470, 262,462, 262,430, 250,408, 234,400],
        "farLeg": [194,530, 204,520, 214,510, 214,480, 224,470, 246,466, 272,464, 284,474, 304,490, 304,508, 292,520, 292,528, 303,530, 303,561, 194,561],
        "nearLeg": [350,488, 364,480, 384,490, 436,494, 437,518, 447,530, 447,561, 351,561, 351,540, 360,530, 350,518],
    },
}
# the dark between and behind the boulders: a moved one bares this, not the sky
CORE: dict[str, Poly] = {
    "I": [244,300, 340,280, 400,372, 396,430, 364,446, 370,470, 376,498, 350,500, 312,495, 290,470, 262,445, 236,425, 226,404],
    "C": [225,300, 250,256, 270,246, 338,246, 380,360, 372,400, 392,425, 345,455, 340,490, 300,496, 270,460, 236,430, 212,395],
    "A": [205,300, 320,290, 400,372, 380,424, 348,444, 356,470, 366,496, 340,500, 304,505, 280,480, 252,446, 236,430, 205,408],
    "H": [226,300, 340,290, 420,380, 370,420, 364,500, 300,508, 270,466, 256,440, 230,395],
}
# moss off the back of the head, left on the shoulders when the head goes forward
NAPE: dict[str, Poly] = {
    "I": [290,262, 354,258, 354,334, 345,350, 316,345, 290,300],
    "C": [262,300, 300,300, 300,330, 262,330],
    "A": [276,262, 311,262, 320,280, 318,345, 296,360, 276,300],
    "H": [300,262, 334,262, 343,300, 334,345, 306,352],
}
# the eyes shut: the lids over the sockets, and the line under each
LIDS: tuple[Poly, ...] = (
    [205,350, 214,350, 214,342, 224,342, 224,351, 235,351, 235,372, 205,372],
    [253,351, 262,351, 262,342, 292,342, 292,332, 303,332, 303,372, 253,372],
)
LASHES: tuple[Poly, ...] = ([205,354, 220,354, 220,362, 237,362, 237,371, 220,371, 220,363, 205,363], [253,362, 276,362, 276,354, 304,354, 304,363, 276,363, 276,371, 253,371])
# the chest behind the raised near fist, inside its outline: the outline stays, as
# the shade round the fist that moves
FIST_C: Poly = [274,332, 284,332, 284,322, 322,322, 322,332, 332,332, 332,342, 342,342, 342,382, 332,382, 332,392, 284,392, 284,382, 274,382, 274,372, 263,372, 263,342, 274,342]
# the dark round the hole between the hanging fist and the leg, and over the
# near foot
GAP: Poly = [214,396, 262,396, 262,452, 222,452]
ANKLE: Poly = [364,484, 438,484, 438,508, 364,508]
HOLE: Poly = [240,424, 252,424, 252,436, 240,440]
LID = (164, 140, 98)
# where each pose has its joints: the neck, the far shoulder, the near elbow's
# root under its boulder, the boulder itself, and the hips
JOINTS: dict[str, dict[str, Point]] = {
    "I": {"head": (290, 385), "far": (220, 370), "near": (425, 354), "boulder": (392, 325), "hip": (320, 480)},
    "C": {"head": (240, 380), "far": (250, 350), "near": (350, 350), "boulder": (376, 312), "hip": (310, 470)},
    "A": {"head": (265, 375), "far": (236, 386), "near": (415, 368), "boulder": (374, 335), "hip": (315, 485)},
    "H": {"head": (280, 380), "far": (252, 412), "near": (438, 378), "boulder": (398, 340), "hip": (325, 485)},
}
# fmt: on
# the dark between the boulders, and what is behind one that has moved
RIM = (2, 2, 28)

# which pose a part is of, its turn, and how far it is off its joint
type Set = tuple[str, float, Point]


def parts(p: dict[str, Pic]) -> dict[str, Pic]:
    out = {}
    for pose, whole in (("I", "idle"), ("C", "charge"), ("A", "attack"), ("H", "hurt")):
        pic = inked(p[whole])
        for name, poly in PARTS[pose].items():
            out[name + pose] = tidied(cut(pic, poly), 60)
        out["nape" + pose] = outlined(
            cut(pic, NAPE[pose]), [0, 0, 640, 0, 640, 296, 0, 296], width=7, colour=RIM
        )
    # the fist is before the chest there: under it, the dark
    chest = painted(empty(), FIST_C, RIM)
    out["torsoA"] = outlined(
        out["torsoA"], [205, 375, 226, 375, 226, 424, 205, 424], colour=RIM
    )
    # the fist's rim where it lay on the hip
    out["nearH"] = outlined(
        out["nearH"], [340, 425, 396, 425, 396, 505, 340, 505], colour=RIM
    )
    out["torsoC"] = over(chest, without(out["torsoC"], FIST_C))
    return out


def inked(pic: Pic) -> Pic:
    """`pic` with the blue of the sheet's background, left on its rim, in the outline's dark."""
    r, g, b = pic[..., 0], pic[..., 1], pic[..., 2]
    out = pic.copy()
    out[(pic[..., 3] > 0) & (b > 0.25) & (r < 0.2) & (g < 0.2), :3] = [
        c / 255 for c in RIM
    ]
    return out


def closed(pic: Pic) -> Pic:
    """`pic` with the holes between the near arm and the body dark: the sky showed
    through them. The one beside the hanging far fist is the sheet's own."""
    clear = (pic[..., 3] < 0.6).astype(np.uint8)
    _, label, _, middle = cv2.connectedComponentsWithStats(clear, connectivity=4)
    hole = (label != label[0, 0]) & (clear > 0) & (middle[label][..., 0] > 330)
    dark = empty()
    dark[hole] = [*(c / 255 for c in RIM), 1]
    return over(dark, pic)


def blinking(pic: Pic) -> Pic:
    for lid in LIDS:
        pic = painted(pic, lid, LID)
    for lash in LASHES:
        pic = painted(pic, lash, RIM)
    return pic


def cuts(p: dict[str, Pic]) -> dict[str, Pic]:
    d = parts(p)

    def golem(
        base: str,
        lean: float = 0,
        by: Point = (0, 0),
        head: Set | None = None,
        far: Set | None = None,
        near: Set | None = None,
        boulder: Set | None = None,
        legs: tuple[Pic, Pic] | None = None,
        nape: str | None = None,
        tucked: bool = False,
    ) -> Pic:
        """The body of `base` on its legs, each boulder turned on its joint and
        then all of them leant over the hips. `nape` is the pose whose moss is
        between head and shoulder, where no far arm covers the dark; `tucked`,
        the near arm comes from under its shoulder's boulder."""

        def part(name: str, how: Set | None) -> Pic:
            pose, deg, off = how or (base, 0, (0, 0))
            at, to = JOINTS[pose][name], JOINTS[base][name]
            shift = (to[0] - at[0] + off[0], to[1] - at[1] + off[1])
            return moved(
                moved(d[name + pose], deg, at, shift), lean, JOINTS[base]["hip"], by
            )

        fl, nl = legs or (d["farLeg" + base], d["nearLeg" + base])
        core = painted(empty(), CORE[base], RIM)
        if nape:
            core = without(core, [0, 0, 640, 0, 640, 275, 0, 275])
        arm = (part("boulder", boulder), part("near", near))
        whole = over(
            moved(core, lean, JOINTS[base]["hip"], by),
            part("far", far),
            moved(d["nape" + (nape or base)], lean, JOINTS[base]["hip"], by),
            fl,
            moved(d["torso" + base], lean, JOINTS[base]["hip"], by),
            nl,
            part("head", head),
            *(arm[::-1] if tucked else arm),
        )
        return closed(whole)

    # a breath moves no arm far enough to open the dark beside the leg
    gap = painted(without(painted(empty(), GAP, RIM), HOLE), ANKLE, RIM)
    # the fist hides the near leg above its shin in all but `charge`: that one is
    # drawn up to the hip, for a fist that lifts off it
    stand = (d["farLegI"], moved(d["nearLegC"], by=(-12, 0)))
    heel = (d["farLegI"], moved(d["nearLegC"], -4, (366, 558), (-12, 0)))
    step = (
        moved(d["farLegC"], 7, (270, 480), (-12, -8)),
        moved(d["nearLegC"], -8, (366, 558)),
    )
    toes = (moved(d["farLegC"], 7, (290, 556)), d["nearLegC"])
    tensed = (moved(d["farLegC"], 3.5, (290, 556)), d["nearLegC"])
    hoist = (moved(d["farLegC"], by=(4, 0)), moved(d["nearLegC"], by=(-3, 0)))
    dash = (d["farLegA"], moved(d["nearLegC"], -5, (366, 558), (-9, 0)))
    return {
        "idle1": over(
            gap,
            golem(
                "I",
                0,
                (0, 5),
                ("I", 0, (4, 5)),
                ("I", 1, (0, 0)),
                None,
                ("I", 0, (0, 3)),
            ),
        ),
        "idle3": over(
            gap,
            golem(
                "I",
                0,
                (0, 3),
                ("I", 0, (4, 10)),
                ("I", 2, (0, -4)),
                ("I", -1, (2, -2)),
                ("I", 0, (1, 0)),
            ),
        ),
        "ready": golem(
            "I",
            -4,
            (-6, 8),
            ("I", -3, (-8, 6)),
            ("I", 26, (0, -4)),
            ("I", 14, (2, -6)),
            None,
            heel,
        ),
        "ready2": golem(
            "I",
            -6,
            (-8, 21),
            ("I", -5, (-12, 12)),
            ("I", 14, (0, 0)),
            ("I", 22, (0, -2)),
            None,
            heel,
        ),
        "draw": golem(
            "I",
            -2,
            (-6, 2),
            ("A", 0, (-6, 6)),
            ("I", 108, (12, -16)),
            ("I", 26, (-2, 0)),
            ("I", 0, (-4, -4)),
            stand,
        ),
        "coil": golem(
            "C",
            3,
            (6, 6),
            ("C", 3, (-2, 2)),
            ("C", 6, (8, 7)),
            ("C", -4, (-2, 4)),
            ("C", 1, (1, 1)),
            toes,
        ),
        "push": golem(
            "C",
            -6,
            (-14, 6),
            ("C", -2, (-2, 2)),
            ("C", -5, (-8, 5)),
            ("C", 5, (1, 4)),
            ("C", 0, (0, 0)),
            step,
        ),
        "lunge": golem(
            "A",
            -4,
            (-8, 4),
            ("A", -4, (-6, 2)),
            ("A", 55, (-4, -12)),
            ("A", 26, (-4, 0)),
            None,
            dash,
        ),
        "swing": golem(
            "A",
            -2,
            (-4, 2),
            ("A", -2, (-2, 0)),
            ("A", 24, (6, -4)),
            ("A", 10, (0, 0)),
            None,
            dash,
        ),
        "follow": golem(
            "A",
            -5,
            (-6, 8),
            ("A", -4, (-6, 6)),
            ("A", -20, (0, 6)),
            ("A", -7, (0, -3)),
            None,
            dash,
        ),
        "recover": golem(
            "I",
            -5,
            (-10, 10),
            ("I", -2, (-8, 6)),
            ("I", 28, (0, 2)),
            ("I", -4, (0, 0)),
            None,
            stand,
        ),
        "settle": golem(
            "I",
            -2,
            (-4, 8),
            ("I", -1, (-2, 8)),
            ("I", 10, (0, 0)),
            ("I", 14, (0, 2)),
            None,
            stand,
        ),
        "gather": golem(
            "I",
            -4,
            (-4, 22),
            ("I", -5, (-8, 22)),
            ("I", -4, (4, 16)),
            ("I", 16, (-4, 14)),
            ("I", 0, (0, 6)),
            stand,
        ),
        "uncurl": golem(
            "I",
            -2,
            (-2, 12),
            ("I", -2, (-2, 12)),
            ("I", 0, (2, 8)),
            ("I", 8, (-2, 6)),
            ("I", 0, (0, 4)),
            stand,
        ),
        "flung": golem(
            "H",
            6,
            (8, 2),
            ("H", 6, (8, 0)),
            ("H", 26, (-4, -10)),
            ("H", -14, (6, -8)),
            ("H", 3, (4, -2)),
            (
                moved(d["farLegH"], 12, (290, 500), (-2, -4)),
                moved(d["nearLegC"], by=(-12, 0)),
            ),
        ),
        "reel": golem(
            "I",
            4,
            (10, 4),
            ("H", 4, (0, 4)),
            ("H", -14, (20, 34)),
            ("I", -12, (0, -4)),
            None,
            stand,
        ),
        "steady": golem(
            "I",
            2,
            (6, 4),
            ("I", 2, (4, 4)),
            ("I", 8, (0, 0)),
            ("I", -8, (0, 0)),
            None,
            stand,
        ),
        "blink": blinking(p["idle"]),
        # half way between two of those: the chest goes first, the head and the fists after it
        "idle01": over(
            gap,
            golem(
                "I",
                0,
                (0, 3),
                ("I", 0, (1, 1)),
                ("I", 0, (0, -2)),
                ("I", 0, (0, -1)),
                ("I", 0, (0, 1)),
            ),
        ),
        "idle12": over(
            gap,
            golem(
                "I",
                0,
                (-3, 6),
                ("I", 0, (3, 6)),
                ("I", 0, (1, 1)),
                ("I", 0, (3, 2)),
                ("I", 0, (-1, 5)),
            ),
        ),
        "idle23": over(
            gap,
            golem(
                "I",
                0,
                (-3, 4),
                ("I", 0, (3, 10)),
                ("I", 1, (3, 0)),
                ("I", 0, (4, 1)),
                ("I", 0, (-1, 4)),
            ),
        ),
        "idle30": over(
            gap,
            golem(
                "I",
                0,
                (0, 1),
                ("I", 0, (2, 5)),
                ("I", 1, (2, -2)),
                ("I", 0, (1, -1)),
                ("I", 0, (0, 0)),
            ),
        ),
        "ready3": golem(
            "I",
            -5,
            (-7, 14),
            ("I", -4, (-10, 9)),
            ("I", 20, (0, -2)),
            ("I", 18, (1, -4)),
            None,
            heel,
        ),
        "draw2": golem(
            "C",
            -1,
            (4, 3),
            ("C", 0, (4, 2)),
            ("C", -14, (-28, 6)),
            ("I", 58, (51, -12)),
            ("C", 0, (-8, 3)),
            hoist,
            nape="I",
            tucked=True,
        ),
        "coil2": golem(
            "C",
            1.5,
            (3, 3),
            ("C", 1.5, (-1, 1)),
            ("C", 3, (4, 4)),
            ("C", -2, (-1, 2)),
            ("C", 0.5, (1, 1)),
            tensed,
        ),
        "swing2": golem(
            "A",
            -0.5,
            (-1, 1),
            ("A", -0.5, (-1, 0)),
            ("A", 5, (1, -1)),
            ("A", 2, (0, 0)),
            None,
        ),
        "gather2": golem(
            "I",
            -3.5,
            (-4, 19),
            ("I", -4, (-7, 20)),
            ("I", -3, (4, 13)),
            ("I", 15, (-4, 8)),
            ("I", 0, (0, 4)),
            stand,
        ),
        "uncurl2": golem(
            "I",
            -1,
            (-1, 5),
            ("I", -1, (0, 5)),
            ("I", 0, (1, 4)),
            ("I", 4, (-1, 3)),
            ("I", 0, (0, 2)),
            stand,
        ),
        "steady2": golem(
            "I",
            0.7,
            (2, 1),
            ("I", 1.5, (3, 2)),
            ("I", 5, (0, 0)),
            ("I", -4, (0, 0)),
            None,
            stand,
        ),
    }
