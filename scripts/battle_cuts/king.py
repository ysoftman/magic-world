"""KING SLIME: a great jelly with a skirt, and a crown that is a beat behind it."""

from __future__ import annotations

import cv2
import numpy as np

from ._jelly import (
    Points,
    Skin,
    bellied,
    bowed,
    drawn,
    height,
    light,
    mixed,
    pressed,
    pulled,
    shut,
    skin,
    spline,
    spread,
    spun,
)
from .drawn import Between, Sheet
from .rig import Pic, area, cut, leant, moved, outlined, over, tidied

# its second frame up came a fifth over its bulk and taller than push is
BETWEEN = Between(
    "king-slime-between.png",
    0.72,
    {
        "dashA": (0, 1, 113, 0.94),
        "attackA": (1, 1, 91, 1.03),
        "attackB": (1, 2, 97, 1),
    },
)
SHEETS = [
    Sheet(
        "king-slime-battle.png",
        0.799,
        "- gather - -  - lunge - recover  - reel - -",
        by={"reel": (-7, 0)},
    ),
    Sheet(
        "king-slime-motion-1.png",
        4 / 5,
        "- ready ready2 -  - draw push -  - flung steady -",
    ),
]

# fmt: off
# where its rim is held, off the --grid pictures: the crown's left end and its
# right, where the skirt starts on the right, that skirt's end, the three drips
# it stands on from the right, the skirt's left end and where it starts there
RIM = {
    "idle": [(252, 364), (388, 364), (452, 475), (475, 505), (420, 547), (330, 549), (235, 549), (164, 508), (190, 470)],
    "idle2": [(255, 372), (392, 372), (457, 478), (483, 505), (410, 543), (328, 548), (235, 545), (157, 502), (178, 472)],
    "charge": [(250, 402), (386, 402), (470, 465), (485, 507), (420, 542), (335, 548), (240, 548), (155, 510), (173, 470)],
    "attack": [(250, 392), (380, 355), (402, 410), (470, 470), (440, 497), (315, 543), (205, 548), (160, 522), (168, 470)],
    "hurt": [(268, 380), (396, 385), (455, 475), (474, 505), (440, 528), (365, 548), (285, 548), (164, 500), (188, 470)],
}
EACH = (5, 8, 2, 5, 5, 5, 5, 2, 8)
EYES = {
    "idle": [[212, 418, 318, 418, 318, 488, 212, 488]],
    "idle2": [[206, 424, 316, 424, 316, 494, 206, 494]],
    "charge": [[208, 452, 338, 452, 338, 512, 208, 512]],
    "attack": [[180, 448, 218, 448, 218, 514, 180, 514]],
    "hurt": [[206, 414, 332, 414, 332, 500, 206, 500]],
}
# the shine, and the middle of the body
WITHIN = {
    "idle": [(260, 393), (330, 460)],
    "idle2": [(256, 405), (330, 465)],
    "charge": [(252, 432), (330, 478)],
    "attack": [(241, 420), (310, 470)],
    "hurt": [(270, 405), (330, 465)],
}
# all of the crown's gold, loosely, and the top of the head under it
GOLD = {
    "idle": [240, 284, 400, 284, 400, 376, 240, 376],
    "idle2": [240, 290, 405, 290, 405, 384, 240, 384],
    "charge": [240, 326, 400, 326, 400, 416, 240, 416],
    "attack": [240, 312, 364, 312, 364, 402, 240, 402],
    "hurt": [270, 298, 412, 298, 412, 390, 270, 390],
    "ready": [172, 290, 314, 290, 314, 388, 172, 388],
}
HEAD = {
    "idle": [248, 364, 270, 354, 296, 347, 320, 345, 345, 347, 368, 353, 392, 364, 392, 384, 248, 384],
    "idle2": [250, 372, 275, 362, 300, 355, 325, 353, 350, 355, 373, 361, 397, 372, 397, 392, 250, 392],
    "charge": [246, 402, 270, 393, 295, 388, 320, 386, 345, 388, 368, 393, 390, 402, 390, 424, 246, 424],
    "attack": [246, 392, 268, 380, 292, 370, 316, 362, 340, 356, 366, 350, 372, 384, 340, 410, 246, 410],
    "hurt": [264, 382, 288, 370, 312, 363, 336, 361, 360, 364, 380, 372, 400, 386, 400, 402, 264, 402],
    "ready": [186, 384, 200, 368, 225, 356, 250, 348, 280, 343, 314, 340, 316, 360, 290, 380, 236, 394, 196, 390],
}
# the received flung's eyes, drawn at its back, and a second shine that came with them
SQUINT = [330, 430, 462, 430, 462, 496, 330, 496]
SPOT = [264, 406, 297, 406, 297, 438, 264, 438]
# what flies off it as it lands (attack)
DROPS = [[428, 314, 482, 314, 482, 368, 428, 368], [440, 374, 496, 374, 496, 424, 440, 424]]
# its shut eyes: middle, row, squares across
LIDS = ((231, 456, 7), (297, 456, 7))
# fmt: on


def parted(pic: Pic, name: str) -> tuple[Pic, Pic]:
    """`pic`'s body, its head whole, and its crown with the outline round it."""
    room = area(GOLD[name])
    gold = (pic[..., 0] > pic[..., 2] + 0.12) & (pic[..., 3] > 0.5) & room
    gold = cv2.morphologyEx(
        gold.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8)
    )
    # its jewels are within its gold
    whole = np.zeros_like(gold)
    found, _ = cv2.findContours(gold, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    for c in found:
        if cv2.contourArea(c) > 100:
            cv2.drawContours(whole, [c], -1, 1, -1)
    near = cv2.dilate(whole, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (23, 23))) > 0
    dark = pic[..., :3].max(axis=2) < 0.3
    on = (whole > 0) | (near & dark & (pic[..., 3] > 0.5))
    crown = pic.copy()
    crown[..., 3] *= on
    skinned = (pic[..., 3] > 0.5) & ~dark & (pic[..., 2] > pic[..., 0]) & ~near
    head = area(HEAD[name]) & ~skinned
    body = pic.copy()
    body[on, 3] = 0
    # not in the shine's white, that would run up from it
    shine = (
        cv2.dilate((light(pic) > 0.7).astype(np.uint8), np.ones((9, 9), np.uint8)) > 0
    )
    body[head] = spread(pic, skinned & ~shine)[head]
    return body, crown


def skins(poses: dict[str, Pic]) -> dict[str, Skin]:
    return {
        n: skin(
            parted(poses[n], n)[0],
            EYES[n],
            RIM[n],
            EACH,
            WITHIN[n],
            dot=6,
            rim=2,
            dim=0.2,
        )
        for n in RIM
    }


def cuts(poses: dict[str, Pic]) -> dict[str, Pic]:
    k = skins(poses)
    crowns = {n: parted(poses[n], n)[1] for n in RIM}
    idle, low, charge, attack, hurt = (
        k[n] for n in ("idle", "idle2", "charge", "attack", "hurt")
    )
    out = {}

    def king(
        name: str,
        of: str,
        p: Points,
        crown: tuple[float, float],
        tilt: float = 0,
        high: float | None = None,
        **how,
    ) -> None:
        """The cut: pose `of` drawn to `p`, its crown where that takes it and
        `crown` px on, turned `tilt`, or with its top `high` px over the ground."""
        s = k[of]
        base = (s.loop[0] + s.loop[5]) / 2
        body, down = drawn(s, p, told=True, **how)
        went = spline(s.points, p, base[None])[0] - base + (0, down)
        by = tuple(round(float(w + c)) for w, c in zip(went, crown, strict=True))
        if high is not None:
            by = (by[0], height(crowns[of]) - round(high))
        out[name] = over(body, moved(crowns[of], tilt, tuple(base), by))

    # a breath: so much of the way down for the body, and less for its crown,
    # that is a beat after it and never back on its way
    tall, short = height(poses["idle"]), height(poses["idle2"])
    for name, of, down, crown in (
        ("idle01", "idle", 0.3, 0.12),
        ("idle1", "idle", 0.5, 0.35),
        ("idle12", "idle2", 0.85, 0.75),
        ("idle23", "idle2", 0.75, 0.95),
        ("idle3", "idle2", 0.5, 0.75),
        ("idle30", "idle", 0.15, 0.35),
    ):
        p = mixed((idle, 1 - down), (low, down))
        king(name, of, p, (0, 0), high=tall + (short - tall) * crown)

    p = bowed(pressed(idle.points, 0.98), -26)
    king("ready", "idle", p, (6, -3), 2)
    p = bowed(pressed(idle.points, 0.86), -30)
    king("ready2", "idle", p, (4, -14), 0, size=(1, 0.95))
    p = bowed(pressed(idle.points, 0.92), -30)
    king("ready3", "idle", p, (5, -9), 1, size=(1, 0.98))

    p = bowed(pressed(idle.points, 0.84), 36)
    king("draw", "idle", p, (-4, -8), 6, size=(1, 0.9))
    p = bowed(mixed((idle, 0.2), (charge, 0.8)), 12)
    king("draw2", "charge", p, (-2, -10), 3)
    p = bowed(pressed(charge.points, 0.92, 1.03), 14)
    king("coil2", "charge", p, (0, -3), 2, size=(1.01, 0.95))
    p = bowed(pressed(charge.points, 0.84, 1.05), 26)
    king("coil", "charge", p, (0, 0), 5, size=(1.02, 0.9))

    # its front off the ground, then all of it
    p = spun(bowed(mixed((idle, 0.75), (attack, 0.25)), -26), 7, (420, 548))
    p = pulled(p, (165, 440), (-26, -6), 210) + (4, 0)
    king("push", "idle", p, (18, 4), 9)
    p = spun(
        pressed(mixed((idle, 0.55), (attack, 0.45)), 0.93, 1), 12, (430, 520), 1.1
    ) + (12, 0)
    king("lunge", "idle", p, (16, -12), 8, turn=6)
    # its crown still on its way back from the lunge's brow
    p = bowed(pressed(spun(attack.points, 6, (440, 500)), 1.08, 0.97), -26)
    king("swing", "attack", p, (4, -14), -3, turn=4)
    p = spun(attack.points, 2, (440, 500))
    king("swing2", "attack", p, (3, -10), 3, turn=2)
    # just off its back
    shed = cut(poses["attack"], *DROPS)
    out["swing2"] = over(moved(shed, by=(-22, 10)), out["swing2"])
    p = pressed(mixed((attack, 0.7), (charge, 0.3)), 0.86, 1.02)
    king("follow", "attack", p, (-10, 6), -5, size=(1, 0.88))
    out["follow"] = over(moved(shed, by=(4, 24)), out["follow"])
    p = pressed(mixed((attack, 0.4), (idle, 0.6)), 0.95, 1)
    king("recover", "idle", p, (-6, -14), -4)
    p = pressed(idle.points, 0.9)
    king("settle", "idle", p, (0, 5), 0, size=(1, 0.94))

    p = pressed(low.points, 0.76, 1.03)
    king("gather", "idle2", p, (0, 4), 0, size=(1.04, 0.8))
    # its back swells and heaves the crown up
    p = pressed(low.points, 0.79, 1.02)
    p = bellied(p, lambda up: 1 + 0.03 * np.exp(-((up - 100) ** 2) / 1800))
    king("gather2", "idle2", p, (0, 4), 0, size=(1.03, 0.84))
    p = pressed(low.points, 0.9, 1)
    king("uncurl", "idle2", p, (0, -10), 0, size=(1, 0.94))
    p = pressed(mixed((low, 0.3), (idle, 0.7)), 0.98)
    king("uncurl2", "idle", p, (0, 3), 0, size=(1, 0.98))

    p = bowed(hurt.points, 58)
    p = pulled(p, (180, 505), (-16, 0), 90)
    king("flung", "hurt", p, (4, -18), 10)
    p = bowed(mixed((hurt, 0.4), (idle, 0.6)), -24)
    king("reel", "idle", p, (8, -8), 4)
    p = bowed(pressed(idle.points, 1.02, 0.98), 10)
    king("steady", "idle", p, (-3, 4), -2)
    p = bowed(pressed(idle.points, 0.99, 1.01), -6)
    king("steady2", "idle", p, (2, -2), 1)
    out["blink"] = shut(poses["idle"], idle, LIDS)
    return out


def faced(pic: Pic, by: float) -> Pic:
    """The received flung with its eyes `by` px on, and one shine."""
    dark = ((pic[..., :3].max(axis=2) < 0.3) & (pic[..., 3] > 0.5)).astype(np.uint8)
    lines, blurred = (cv2.dilate(dark, np.ones((n, n), np.uint8)) > 0 for n in (5, 11))
    eyes = pic.copy()
    eyes[..., 3] *= lines & area(SQUINT)
    bare = (blurred & area(SQUINT)) | area(SPOT)
    skin_of = spread(pic, (pic[..., 3] > 0.5) & ~blurred & ~bare)
    flat = cv2.medianBlur((skin_of[..., :3] * 255).round().astype(np.uint8), 21)
    out = pic.copy()
    out[bare, :3] = flat[bare] / 255
    return over(out, moved(eyes, by=(by, 0)))


def redrawn(new: dict[str, Pic], poses: dict[str, Pic]) -> dict[str, Pic]:
    # half way from the received ready, its crown over its eyes, to its ready2
    body, crown = parted(new["ready"], "ready")
    body = outlined(tidied(body), [160, 325, 340, 325, 340, 400, 160, 400], width=12)
    half = over(
        leant(body, 24, 0.92, 1.02, height=180),
        moved(crown, 3, (242, 380), (23, 14)),
    )
    return {"flung": faced(new["flung"], -83), "ready3": half}
