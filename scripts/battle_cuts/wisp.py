"""NIGHT WISP: a flame has no joints, so whole drawings are bent. The face holds
nearly still, its tongues swing the further out the more, a beat behind the
body, and the loose embers drift by themselves.
"""

from __future__ import annotations

from dataclasses import dataclass

import cv2
import numpy as np

from battle_cuts._jelly import spread
from battle_cuts._moth import Step, between, crisp, placed, smoothed, stroked, turn
from battle_cuts.drawn import Between, Sheet
from battle_cuts.rig import CANVAS, Pic, Point, Poly, area, moved, over, painted

BETWEEN = Between(
    "wisp-between.png",
    0.70,
    {
        "pushA": (0, 1, 99, 1, 11),
        "pushB": (0, 2, 97, 1, 20),
        "followA": (1, 1, 81, 1, 9),
        "followB": (1, 2, 83, 1, 9),
    },
)
# where the middle of its near eye is in the first sheet's idle
EYE = (287.5, 468)
SHEETS = [
    # its gather is not used: a flame flickers on and does not crouch
    Sheet(
        "wisp-battle.png",
        0.443,
        "- idle1 - idle3  - lunge - recover  - reel - -",
        eye=EYE,
        eyes={
            "idle1": (450, 192, 0, 2),
            "idle3": (1076, 194, 0, -1),
            # as far on as the pushB before it and the swing after
            "lunge": (419.5, 470.5, -23, 1),
            "recover": (1066.5, 461.5, 0, 0),
            "reel": (443, 734.5, 0, 0),
        },
    ),
    Sheet(
        "wisp-motion-1.png",
        0.443,
        "- ready ready2 -  - coil push -  - flung steady -",
        eye=EYE,
        eyes={
            "ready": (434, 200, 1, 5),
            "ready2": (774, 208, 0, 5),
            "coil": (453, 484, 6, 8),
            "push": (746, 473, 1, 5),
            "flung": (506, 737, 4, -4),
            "steady": (766, 745, 2, 0),
        },
    ),
]


@dataclass
class Tongue:
    """Which way a tongue lies from the middle of the face (0 is right, -90 is
    up), how far out it starts to bend and how far out it ends."""

    axis: float
    start: float
    reach: float


@dataclass
class Fire:
    core: Point
    top: Tongue
    side: Tongue


# the middle of each drawing's face, its great tongue and the one at its right
FIRES = {
    "idle": Fire((272, 470), Tongue(-90, 38, 230), Tongue(-15, 70, 180)),
    "charge": Fire((288, 480), Tongue(-90, 42, 212), Tongue(-15, 60, 150)),
    "attack": Fire((218, 468), Tongue(-30, 45, 310), Tongue(-95, 60, 150)),
    "hurt": Fire((288, 465), Tongue(-90, 40, 180), Tongue(-15, 60, 170)),
}
# the marks of a blow in `hurt`
MARKS: Poly = [175, 295, 255, 295, 255, 350, 240, 385, 175, 385]


@dataclass
class Blow:
    """One cut: how far (canvas px) the tip of the great tongue swings (over 0
    is clockwise), how far its middle swings the other way first (`whip`), how
    long it is, and the same swing for the tongue at the side; then all of it
    turned, moved and made `size`; `drift`: how the embers have moved, `spin`
    degrees turned."""

    of: str
    sway: float = 0
    whip: float = 0
    tall: float = 1
    side: float = 0
    long: float = 1
    lean: float = 0
    by: Point = (0, 0)
    size: Point = (1, 1)
    drift: Point = (0, 0)
    spin: float = 0


def blown(
    core: Point, tongue: Tongue, sway: float, whip: float = 0, tall: float = 1
) -> Step:
    """What lies past `start` along the tongue swung across it, its tip by `sway` px, and made `tall` times as long."""
    a = np.radians(tongue.axis)
    c, s = np.cos(a), np.sin(a)
    long = (tongue.reach - tongue.start) * tall

    def back(x: np.ndarray, y: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
        dx, dy = x - core[0], y - core[1]
        out, across = dx * c + dy * s, dy * c - dx * s
        t = np.clip((out - tongue.start) / long, 0, 1.3)
        across = (
            across - sway * t**1.6 - whip * np.sin(2 * np.pi * t) * np.minimum(t * 2, 1)
        )
        past = out - tongue.start
        out = np.where(past > 0, tongue.start + past / tall, out)
        return core[0] + out * c - across * s, core[1] + out * s + across * c

    return back


# how far each loose ember goes of `drift` and `spin`, so no two go alike
SHARES = [1.0, 0.6, 1.25, 0.8, 1.1, 0.5]


def embers(pic: Pic) -> tuple[Pic, list[Pic]]:
    """The flame itself, and what is loose round it."""
    solid = (pic[..., 3] > 0.05).astype(np.uint8)
    n, labels, stats, _ = cv2.connectedComponentsWithStats(solid, connectivity=8)
    order = sorted(range(1, n), key=lambda i: -stats[i, cv2.CC_STAT_AREA])
    parts = []
    for i in order:
        part = pic.copy()
        part[..., 3] *= labels == i
        parts.append(part)
    return parts[0], parts[1:]


def sparks(fires: dict[str, tuple[Pic, list[Pic]]], m: Blow) -> list[Pic]:
    """The loose embers round that cut."""
    out = []
    for ember, share in zip(fires[m.of][1], SHARES * 2, strict=False):
        ys, xs = np.where(ember[..., 3] > 0.5)
        if not len(xs):
            continue
        middle = float(xs.mean()), float(ys.mean())
        by = m.drift[0] * share + m.by[0], m.drift[1] * share + m.by[1]
        out.append(placed(ember, turn(m.spin * share, middle, by)))
    return out


def flame(fires: dict[str, tuple[Pic, list[Pic]]], m: Blow) -> Pic:
    fire = FIRES[m.of]
    body = placed(
        fires[m.of][0],
        blown(fire.core, fire.side, m.side, 0, m.long),
        blown(fire.core, fire.top, m.sway, m.whip, m.tall),
        turn(m.lean, fire.core, m.by, m.size),
    )
    return crisp(over(*sparks(fires, m), body), 0.7)


# fmt: off
CUTS: dict[str, Blow] = {
    "idle1": Blow("idle", -72, 14, 0.95, -28, by=(0, 6), drift=(-8, 14), spin=-16),
    "idle3": Blow("idle", 46, -14, 1.0, 32, by=(0, -4), drift=(16, -6), spin=18),
    "ready": Blow("charge", 40, -10, 0.92, 16, lean=-9, by=(-10, 2), drift=(8, 6), spin=14),
    "ready2": Blow("charge", 8, 14, 1.06, -18, lean=-9, by=(-12, -2), drift=(10, -8), spin=-14),
    "draw": Blow("charge", -46, 12, 0.94, -14, lean=5, by=(8, 0), drift=(-6, 6), spin=-14),
    "coil": Blow("charge", 14, 22, 0.72, 18, 0.9, lean=9, by=(10, 4), size=(1.08, 0.95), drift=(14, 10), spin=20),
    "push": Blow("charge", 98, -10, 1.05, 34, 1.15, lean=-16, by=(-10, 0), size=(1, 0.94), drift=(14, 6), spin=24),
    "lunge": Blow("attack", 62, 12, 1.0, 34, lean=-4, by=(-3, -2), size=(1.05, 0.9), drift=(8, 6), spin=18),
    "swing": Blow("attack", 34, -26, 0.9, -24, lean=7, by=(2, -4), size=(1.08, 1.08), drift=(4, 28), spin=-20),
    "follow": Blow("attack", -84, 14, 0.8, -26, lean=10, by=(8, 2), drift=(-12, -14), spin=-30),
    "recover": Blow("charge", -58, -12, 0.98, -22, lean=-4, by=(-4, 3), drift=(-10, 4), spin=-20),
    "settle": Blow("idle", 30, 14, 0.9, 14, by=(-4, 8), size=(1.04, 0.96), drift=(4, 12), spin=12),
    "flung": Blow("hurt", -58, 10, 1.05, -26, lean=12, by=(12, -4), drift=(-8, 8), spin=-22),
    "reel": Blow("hurt", 48, -12, 0.92, 28, lean=-8, by=(4, 6), size=(1.03, 0.95), drift=(8, 6), spin=20),
    "steady": Blow("idle", -26, -14, 1.04, -12, lean=4, by=(6, 2), drift=(-6, 4), spin=-10),
}
# half way between two of those, or between one and the sheet's own drawing
CUTS |= {
    "idle01": between(Blow("idle"), CUTS["idle1"], 0.5),
    "idle30": Blow("idle", -52, 16, 0.92, 8, 0.96, by=(0, -2), drift=(8, -3), spin=9),
    "ready3": between(CUTS["ready"], CUTS["ready2"], 0.5),
    "draw2": between(Blow("charge"), CUTS["draw"], 0.3),
    "coil2": between(Blow("charge"), CUTS["coil"], 0.5),
    "swing2": between(Blow("attack"), CUTS["swing"], 0.3),
    "steady2": between(Blow("idle"), CUTS["steady"], 0.35, sway=14),
}
# the eyes of `idle`, and the lines they shut in
EYES = [[222, 468, 224, 450, 233, 443, 243, 450, 245, 468, 243, 486, 233, 493, 224, 486], [273, 468, 275, 450, 287, 443, 300, 450, 302, 468, 300, 486, 287, 493, 275, 486]]
LIDS = [[223, 467, 228, 474, 233, 476, 238, 474, 243, 467], [274, 467, 280, 474, 287, 477, 294, 474, 300, 467]]
# fmt: on
FACE = (214, 239, 253)
INK = (8, 10, 96)


def burning(poses: dict[str, Pic]) -> dict[str, tuple[Pic, list[Pic]]]:
    fires = {}
    for name in FIRES:
        pic = poses[name].copy()
        if name == "hurt":
            pic[..., 3] *= ~area(MARKS)
        fires[name] = embers(smoothed(pic, 5))
    return fires


def cuts(poses: dict[str, Pic]) -> dict[str, Pic]:
    fires = burning(poses)
    asleep = poses["idle"]
    for eye, lids in zip(EYES, LIDS, strict=True):
        asleep = stroked(painted(asleep, eye, FACE), lids, 6, INK)
    return {**{name: flame(fires, m) for name, m in CUTS.items()}, "blink": asleep}


# the eyes and the mouth of the charge, and the mouth of the drawn pushB
# fmt: off
GRIN = [[243, 463, 250, 464, 265, 484, 265, 507, 250, 507, 246, 492, 244, 478], [278, 484, 300, 458, 322, 454, 322, 510, 278, 510], [262, 504, 288, 504, 288, 519, 262, 519]]
LIP: Poly = [184, 502, 204, 502, 204, 515, 188, 515, 184, 511]


@dataclass
class Face:
    """The face a received cell gets for its own: where its own eyes and mouth
    are, and how the other's go there."""

    bare: list[Poly]
    by: Point
    lean: float = 0
    size: Point = (1, 1)


# From the cue to the way home it wears one face, the charge's: the first
# sheet's cells and the ones between have it. The received ones scowled, one
# with its eyes half shut, one with its teeth bared, and the recover's were rings:
# in a blow of 0.4 s the mouth went over five times.
FACES = {
    "ready": Face([[220, 456, 256, 456, 256, 509, 224, 509, 220, 480], [262, 452, 320, 452, 320, 509, 262, 509], [244, 503, 284, 503, 284, 527, 244, 527]], (-9, 1)),
    "ready2": Face([[220, 456, 256, 456, 256, 509, 224, 509, 220, 480], [262, 452, 320, 452, 320, 509, 262, 509], [244, 503, 284, 503, 284, 527, 244, 527]], (-9, 1)),
    "coil": Face([[224, 474, 268, 474, 268, 507, 224, 507], [276, 474, 336, 474, 336, 507, 276, 507], [252, 507, 298, 507, 298, 524, 252, 524]], (3, 5), 4, (1.03, 0.94)),
    "push": Face([[222, 458, 258, 458, 258, 506, 222, 506], [260, 456, 320, 456, 320, 505, 260, 505], [244, 505, 294, 505, 294, 530, 244, 530]], (-10, 1), -7),
    "recover": Face([[262, 436, 312, 436, 312, 500, 262, 500], [218, 440, 256, 440, 256, 496, 218, 496], [246, 486, 277, 486, 277, 523, 257, 523, 246, 512]], (-17, -6)),
    # its eyes are the pushB's and the swing's: the frown between them, the mouth
    "lunge": Face([[193, 466, 201, 466, 201, 479, 196, 482, 193, 480], [178, 494, 214, 494, 214, 516, 178, 516]], (1, -7)),
}
# fmt: on
# and how much of the way to white, theirs being the charge's: the cells before
# the blow half of it, or the whole face lit up at once as it began
LIT = {"ready": 0.3, "ready3": 0.36, "ready2": 0.44, "coil": 0.7}
# the received ready2, its tongue to be laid over
READY2 = Fire((272, 482), Tongue(-90, 44, 236), Tongue(-15, 70, 170))


def strewn(pic: Pic, loose: list[Pic]) -> Pic:
    """With those embers round it, each at the nearest place clear of its
    flames: the first sheet's idle, charge, attack and hurt have some, and they
    would be gone in the cells between and back."""
    body = (pic[..., 3] > 0.3).astype(np.uint8)
    near = cv2.dilate(body, np.ones((13, 13), np.uint8)) > 0
    # the edge of its cell
    near[:, :116] = near[:, 524:] = near[:206] = True
    out = [pic]
    for ember in loose:
        for far, deg in [
            (0, 0),
            *((r, a) for r in range(3, 75, 3) for a in range(0, 360, 15)),
        ]:
            a = np.radians(deg)
            there = moved(ember, by=(far * np.cos(a), far * np.sin(a)))
            if not (near & (there[..., 3] > 0.5)).any():
                out.insert(0, there)
                break
    return over(*out)


def inkof(pic: Pic, *polys: Poly) -> Pic:
    """The lines of the face in `polys`, with nothing of the white they are on."""
    # by the green, which the light blue at the flame's edge has nearly all of
    green, there = pic[..., 1], area(*polys) & (pic[..., 3] > 0.5)
    out = spread(pic, there & (green < 0.55))
    out[..., 3] = np.clip((0.84 - green) / 0.32, 0, 1) * there
    return out


def faced(pic: Pic, own: Face, lines: Pic) -> Pic:
    """`pic` with those lines for its own eyes and mouth."""
    solid = pic[..., 3] > 0.5
    # the dark that is shut in by what is light, not the blue of the flame's
    # edge; and the faint ends of a line, shut in by the white
    mine = np.zeros((CANVAS, CANVAS), np.uint8)
    for some in (pic[..., 1] < 0.75, pic[..., 0] < 0.86):
        some = some | ~solid
        _, labels = cv2.connectedComponents(some.astype(np.uint8), connectivity=4)
        mine[some & (labels != labels[0, 0]) & area(*own.bare)] = 1
    bare = cv2.dilate(mine, np.ones((9, 9), np.uint8)) > 0
    bare &= (pic[..., 0] > 0.72) | (cv2.dilate(mine, np.ones((5, 5), np.uint8)) > 0)
    skin = spread(pic, solid & (pic[..., 1] > 0.8) & ~bare)
    flat = cv2.medianBlur((skin[..., :3] * 255).round().astype(np.uint8), 21)
    out = pic.copy()
    out[bare, :3] = flat[bare] / 255
    there = placed(lines, turn(own.lean, (276, 486), own.by, own.size))
    out = over(out, there)
    # as sharp as the cells bent out of the charge (flame)
    near = cv2.dilate((there[..., 3] > 0.1).astype(np.uint8), np.ones((5, 5), np.uint8))
    return np.where(near[..., None] > 0, crisp(out, 0.7), out)


def lit(pic: Pic, much: float) -> Pic:
    """`pic` with the white of its face so much whiter."""
    out = pic.copy()
    light = np.clip((pic[..., :1] - 0.62) / 0.15, 0, 1) * much
    out[..., :3] += (1 - pic[..., :3]) * light
    return out


def redrawn(new: dict[str, Pic], poses: dict[str, Pic]) -> dict[str, Pic]:
    fires = burning(poses)
    # what embers they came with: three of them had one or two
    out = {name: embers(pic)[0] for name, pic in new.items()}
    # thrown the way the hurt and the reel lie, about its near eye
    turned = out["flung"][:, ::-1]
    out["flung"] = moved(turned, by=(2 * (EYE[0] + 12) - (CANVAS - 1), 0))
    grin = inkof(fires["charge"][0], *GRIN)
    lip = inkof(new["pushB"], LIP)
    for name, own in FACES.items():
        out[name] = faced(out[name], own, lip if name == "lunge" else grin)
    laid_over = placed(
        smoothed(out["ready2"], 5),
        blown(READY2.core, READY2.side, 14, 0, 1.05),
        blown(READY2.core, READY2.top, 96, -14, 0.86),
    )
    out["ready3"] = crisp(laid_over, 0.7)
    for name, much in LIT.items():
        out[name] = lit(out[name], much)
    names = "idle1 idle3 ready ready2 ready3 coil push lunge recover flung reel steady"
    return {
        name: strewn(out[name], sparks(fires, CUTS[name])) for name in names.split()
    }
