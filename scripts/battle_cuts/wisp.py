"""NIGHT WISP: a flame has no joints, so whole drawings are bent. The face holds
nearly still, its tongues swing the further out the more, a beat behind the
body, and the loose embers drift by themselves.
"""

from __future__ import annotations

from dataclasses import dataclass

import cv2
import numpy as np

from battle_cuts._moth import Step, between, crisp, placed, smoothed, stroked, turn
from battle_cuts.drawn import Between
from battle_cuts.rig import Pic, Point, Poly, area, over, painted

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


def flame(fires: dict[str, tuple[Pic, list[Pic]]], m: Blow) -> Pic:
    body, loose = fires[m.of]
    fire = FIRES[m.of]
    layers = []
    for ember, share in zip(loose, SHARES * 2, strict=False):
        ys, xs = np.where(ember[..., 3] > 0.5)
        if not len(xs):
            continue
        middle = float(xs.mean()), float(ys.mean())
        by = m.drift[0] * share + m.by[0], m.drift[1] * share + m.by[1]
        layers.append(placed(ember, turn(m.spin * share, middle, by)))
    layers.append(
        placed(
            body,
            blown(fire.core, fire.side, m.side, 0, m.long),
            blown(fire.core, fire.top, m.sway, m.whip, m.tall),
            turn(m.lean, fire.core, m.by, m.size),
        )
    )
    return crisp(over(*layers), 0.7)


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
    "idle30": between(Blow("idle"), CUTS["idle3"], 0.5),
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


def cuts(poses: dict[str, Pic]) -> dict[str, Pic]:
    fires = {}
    for name in FIRES:
        pic = poses[name].copy()
        if name == "hurt":
            pic[..., 3] *= ~area(MARKS)
        fires[name] = embers(smoothed(pic, 5))
    asleep = poses["idle"]
    for eye, lids in zip(EYES, LIDS, strict=True):
        asleep = stroked(painted(asleep, eye, FACE), lids, 6, INK)
    return {**{name: flame(fires, m) for name, m in CUTS.items()}, "blink": asleep}
