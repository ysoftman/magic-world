#!/usr/bin/env python3
"""Makes the pictures the walk cards of the sprite prompt pack attach.

    ~/.local/share/mise/installs/python/3.14/bin/python3 -I scripts/sprite-prompt-refs.py

docs/sprite-prompts/refs/walk-guide.png  the pose guide (IMAGE 2 of every walk
    card, docs/sprite-prompts/cards/walk.js): a grey dummy on the walk sheets'
    own layout, its left limbs blue and its right limbs orange
docs/sprite-prompts/refs/<who>-walk-stands.png  a received walk sheet
    (art-src/sheets, read only) with its first column alone, the character
    standing seen from its four sides (IMAGE 1 of its card). Of its two side
    rows the one the game does not pack (pack-sheets.py `only`: it came in
    profile or at another height) is the other one's stand mirrored.

Why pictures and not words alone. The four walk sheets were asked in words
which foot leads in which column, and none of their eight rows seen from the
front or the back came as a step with one foot and then the same with the
other: one foot led both steps, and the first came near the stand again. A
generator follows an attached sheet's layout closely, so the guide shows the
steps on that layout. For the same reason a received sheet is not attached
whole: its wrong steps would be a model too. Its stands give the design, the
size and the place of every row.

Run it again when a walk sheet is received again (its stands are cut from
it) or a pose here changes; the guide's poses and the card's words for them
(walk.js WALK_ROWS) go together.

Needs numpy and opencv-python.
"""

from __future__ import annotations

import importlib.util
import sys
from itertools import pairwise
from pathlib import Path
from types import ModuleType

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "docs" / "sprite-prompts" / "refs"

# the walk sheets (pack-sheets.py SHEETS) and their files' names here
WALKERS = {
    "heroWalk": "hero",
    "farmerWalk": "farmer",
    "fisherWalk": "fisher",
    "travelerWalk": "traveler",
}

# ---- the guide. Its canvas, rows and columns are the received sheets' own
# (the hero's feet lines are 233, 470, 711 and 957 px down), its dummy 200 px
# tall standing, as the hero's walk sheet is (cards/common.js LIKE.walk).
WIDTH, HEIGHT = 1536, 1024
COLS, ROWS = 7, 4
GROUND = [232, 471, 712, 957]
# drawn this many times larger and brought down once
FINE = 4

Point = tuple[float, float]
Colour = tuple[int, int, int]

# BGR. A limb in front of the body and one behind it (a shade darker), by the
# dummy's own side: L its left, R its right.
PAPER: Colour = (226, 226, 226)
LINE: Colour = (40, 34, 30)
BODY: Colour = (198, 196, 196)
HEAD: Colour = (216, 214, 214)
LIMB: dict[str, tuple[Colour, Colour]] = {
    "L": ((222, 132, 52), (160, 88, 30)),
    "R": ((40, 140, 240), (24, 92, 172)),
}
FOOT: dict[str, tuple[Colour, Colour]] = {
    "L": ((150, 70, 16), (108, 48, 10)),
    "R": ((16, 78, 168), (10, 52, 118)),
}

# The three pictures of a step: "step" (the leading foot out in front),
# "weight" (it takes the body, which is at its lowest) and "passing" (the
# other foot goes by it, the body at its highest). A cycle is the three with
# the left foot leading and the three with the right. y is down, 0 the feet
# line; the hips' height carries the body and the head.
PHASES = ["step", "weight", "passing"]
HIP = {"stand": -51, "step": -48, "weight": -45, "passing": -51}
# From the side, x forward: the leading ankle, how far its toe is up (degrees,
# down where less than 0), the other ankle and its toe; the arms' swing.
SIDE: dict[str, tuple[Point, float, Point, float, float]] = {
    "step": ((30, -14), 18, (-28, -26), -42, 44),
    "weight": ((13, -12), 0, (-34, -36), -62, 24),
    "passing": ((-4, -12), 0, (0, -30), -24, 4),
}
# From the front and the back, x out from the middle on the leg's own side of
# the picture: an ankle, the foot's size and the knee; the leading leg, then
# the other. What is nearer the viewer is lower and larger.
FRONT: dict[str, tuple[tuple[Point, float, Point], tuple[Point, float, Point]]] = {
    "step": (((10, -15), 1.2, (14, -32)), ((15, -27), 0.8, (14, -36))),
    "weight": (((8, -13), 1.1, (18, -28)), ((14, -35), 0.7, (14, -39))),
    "passing": (((4, -12), 1.0, (9, -31)), ((16, -29), 0.95, (18, -46))),
}
BACK: dict[str, tuple[tuple[Point, float, Point], tuple[Point, float, Point]]] = {
    "step": (((12, -24), 0.85, (13, -35)), ((13, -18), 1.1, (14, -34))),
    "weight": (((8, -13), 0.95, (17, -28)), ((16, -31), 1.0, (15, -40))),
    "passing": (((4, -12), 1.0, (9, -31)), ((16, -33), 0.85, (15, -42))),
}
SWING = {"stand": 0.0, "step": 1.0, "weight": 0.55, "passing": 0.0}


def knee_of(hip: np.ndarray, ankle: np.ndarray, bone: float) -> np.ndarray:
    """Where a leg of two bones that long bends, forward of the line from hip to ankle."""
    line = ankle - hip
    length = min(float(np.hypot(*line)), 2 * bone - 0.5)
    along = line / np.hypot(*line)
    out = np.array([along[1], -along[0]])
    bend = np.sqrt(max(bone * bone - length * length / 4, 0))
    return hip + along * length / 2 + (out if out[0] > 0 else -out) * bend


class Dummy:
    """The dummy of one frame, its middle at `x` and its feet line at `ground`; `way` -1 mirrors it."""

    def __init__(self, canvas: np.ndarray, x: float, ground: float, way: int) -> None:
        self.canvas, self.x, self.ground, self.way = canvas, x, ground, way

    def at(self, p: Point | np.ndarray) -> tuple[int, int]:
        x, y = self.x + self.way * float(p[0]), self.ground + float(p[1])
        return round(x * FINE), round(y * FINE)

    def limb(self, points: list[Point], wide: float, colour: Colour) -> None:
        """A limb through the points, outlined whole before it is filled."""
        px = [self.at(p) for p in points]
        for width, ink in ((wide + 5, LINE), (wide, colour)):
            for a, b in pairwise(px):
                cv2.line(self.canvas, a, b, ink, round(width * FINE), cv2.LINE_AA)

    def oval(self, p: Point, rx: float, ry: float, colour: Colour, rim: float) -> None:
        for more, ink in ((rim, LINE), (0.0, colour)):
            axes = (round((rx + more) * FINE), round((ry + more) * FINE))
            cv2.ellipse(self.canvas, self.at(p), axes, 0, 0, 360, ink, -1, cv2.LINE_AA)

    def shape(self, points: list[Point], colour: Colour) -> None:
        px = np.array([self.at(p) for p in points], np.int32)
        cv2.polylines(self.canvas, [px], True, LINE, 5 * FINE, cv2.LINE_AA)
        cv2.fillPoly(self.canvas, [px], colour, cv2.LINE_AA)


def from_side(d: Dummy, near: str, phase: str, lead: str) -> None:
    """Seen from the side, walking to the right (the dummy's `way` mirrors
    it): `near` the side of its own toward the viewer, `lead` the leading."""
    hip = HIP[phase]
    far = "L" if near == "R" else "R"

    def leg(own: str) -> None:
        behind = int(own == far)
        ankle, toe = ((9.0 if behind else -7.0), -12.0), 0.0
        if phase != "stand":
            first, up, second, down, _ = SIDE[phase]
            ankle, toe = (first, up) if own == lead else (second, down)
        top = np.array([2.0 if behind else -2.0, hip + 2.0])
        knee = knee_of(top, np.array(ankle), 19)
        d.limb([(top[0], top[1]), (knee[0], knee[1]), ankle], 17, LIMB[own][behind])
        c, s = np.cos(np.radians(toe)), np.sin(np.radians(toe))
        sole = [(-10, -7), (10, -7), (12, 2), (26, 4), (26, 12), (-11, 12)]
        d.shape(
            [(ankle[0] + x * c + y * s, ankle[1] - x * s + y * c) for x, y in sole],
            FOOT[own][behind],
        )

    def arm(own: str) -> None:
        # an arm goes with the other side's leg
        behind = int(own == far)
        swing = 0.0 if phase == "stand" else SIDE[phase][4]
        turn = np.radians(-swing if own == lead else swing)
        shoulder = (6.0 if behind else -4.0, hip - 40.0)
        elbow = (shoulder[0] + 20 * np.sin(turn), shoulder[1] + 20 * np.cos(turn))
        turn += np.radians(28 if turn > 0 else 14)
        hand = (elbow[0] + 18 * np.sin(turn), elbow[1] + 18 * np.cos(turn))
        d.limb([shoulder, elbow, hand], 14, LIMB[own][behind])
        d.oval(hand, 9.5, 9.5, LIMB[own][behind], 2.5)

    arm(far)
    leg(far)
    leg(near)
    d.shape([(-22, hip - 50), (22, hip - 50), (23, hip + 2), (-23, hip + 2)], BODY)
    d.oval((4, hip - 96), 53, 50, HEAD, 2.5)
    d.oval((52, hip - 84), 7, 6, HEAD, 2.5)
    d.oval((34, hip - 92), 5, 10, LINE, 0)
    arm(near)


def from_front(d: Dummy, back: bool, phase: str, lead: str) -> None:
    """Seen from the front (its left limbs on the picture's right) or, with
    `back`, from behind (its left limbs on the picture's left)."""
    hip = HIP[phase]
    trail = "L" if lead == "R" else "R"
    side = {"L": -1 if back else 1, "R": 1 if back else -1}

    def leg(
        own: str, pose: tuple[Point, float, Point], behind: int, sole: bool
    ) -> None:
        (ax, ay), size, (kx, ky) = pose
        s = side[own]
        ankle = (s * ax, ay)
        d.limb([(s * 14, hip + 2), (s * kx, ky), ankle], 18 * size, LIMB[own][behind])
        ink = FOOT[own][behind]
        if sole:
            # its heel up: the sole faces the viewer
            d.oval((ankle[0], ay + 3), 12 * size, 15 * size, ink, 2.5)
            dark = (int(ink[0] * 0.55), int(ink[1] * 0.55), int(ink[2] * 0.55))
            d.oval((ankle[0], ay + 3), 6.5 * size, 9 * size, dark, 0)
            return
        top, low = ay - 8 * size, ay + 12 * size
        d.shape(
            [
                (ankle[0] - 12 * size, top),
                (ankle[0] + 12 * size, top),
                (ankle[0] + 15 * size, low),
                (ankle[0] - 15 * size, low),
            ],
            ink,
        )
        if not back and not behind:
            # its toe toward the viewer
            lit = (
                min(255, int(ink[0] * 1.35) + 18),
                min(255, int(ink[1] * 1.35) + 18),
                min(255, int(ink[2] * 1.35) + 18),
            )
            d.oval((ankle[0], ay + 7 * size), 12.5 * size, 6 * size, lit, 2.5)

    def arm(own: str, swing: float) -> None:
        # `swing`: forward, the way it walks, over 0. Forward is toward the
        # viewer from the front and away from it from behind.
        s, m = side[own], abs(swing)
        near = swing != 0 and (swing > 0) != back
        away = swing != 0 and not near
        shoulder = (s * 29.0, hip - 40.0)
        if near:
            elbow, hand = (
                (s * (38 - 2 * m), hip - 22.0),
                (s * (38 - 16 * m), hip - 20.0),
            )
            r = 10 + 2.5 * m
        elif away:
            elbow, hand = (
                (s * (39 + 2 * m), hip - 24.0),
                (s * (40 + m), hip - 9 - 5 * m),
            )
            r = 9 - m
        else:
            elbow, hand, r = (s * 38.0, hip - 22.0), (s * 39.0, hip - 5.0), 9.5
        d.limb([shoulder, elbow, hand], 14, LIMB[own][int(away)])
        d.oval(hand, r, r, LIMB[own][int(away)], 2.5)

    swings = {lead: -SWING[phase], trail: SWING[phase]}
    behind = [own for own in "LR" if swings[own] and (swings[own] > 0) == back]
    for own in behind:
        arm(own, swings[own])
    if phase == "stand":
        for own in "LR":
            leg(own, ((16, -12), 1, (15, -30)), 0, False)
    elif back:
        first, second = BACK[phase]
        # the foot in front is the farther one; the other shows its sole
        leg(lead, first, int(phase == "step"), False)
        leg(trail, second, int(phase == "passing"), True)
    elif phase == "passing":
        # the lifted knee is in front of the leg it goes by
        first, second = FRONT[phase]
        leg(lead, first, 0, False)
        leg(trail, second, 0, False)
    else:
        first, second = FRONT[phase]
        leg(trail, second, 1, False)
        leg(lead, first, 0, False)
    d.shape([(-29, hip - 50), (29, hip - 50), (27, hip + 3), (-27, hip + 3)], BODY)
    if phase == "passing" and not back:
        d.oval((side[trail] * 16, hip + 8), 11, 11, LIMB[trail][0], 2.5)
    d.oval((0, hip - 96), 57, 50, HEAD, 2.5)
    if not back:
        for x in (-20, 20):
            d.oval((x, hip - 88), 6, 10, LINE, 0)
    for own in "LR":
        if own not in behind:
            arm(own, swings[own])


def guide() -> np.ndarray:
    """The dummy's walk on the walk sheets' layout: a row a way (toward the
    camera, away from it, to the right, to the left), each a stand and six.
    Its left foot leads the first step, but in the last row, which is the
    third mirrored, as the game mirrors a side: the far leg leads in both."""
    canvas = np.full((HEIGHT * FINE, WIDTH * FINE, 3), PAPER, np.uint8)
    for row in range(ROWS):
        for col in range(COLS):
            phase = "stand" if col == 0 else PHASES[(col - 1) % 3]
            first = "R" if row == 3 else "L"
            lead = first if col <= 3 else ("L" if first == "R" else "R")
            x = WIDTH / COLS * (col + 0.5)
            d = Dummy(canvas, x, GROUND[row], -1 if row == 3 else 1)
            if row < 2:
                from_front(d, row == 1, phase, lead)
            else:
                from_side(d, "R" if row == 2 else "L", phase, lead)
    return cv2.resize(canvas, (WIDTH, HEIGHT), interpolation=cv2.INTER_AREA)


# ---- the stands


def packer() -> ModuleType:
    """pack-sheets.py as a module: its table of the sheets, how it keys a
    sheet's background away and finds its frames."""
    spec = importlib.util.spec_from_file_location(
        "pack_sheets", ROOT / "scripts" / "pack-sheets.py"
    )
    if spec is None or spec.loader is None:
        sys.exit("cannot load scripts/pack-sheets.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def stands(pack: ModuleType, key: str) -> np.ndarray:
    """A walk sheet's first column on its own background, the canvas, the
    stands' size and places kept, a side the game does not pack drawn as the
    other side's stand mirrored."""
    spec = pack.SHEETS[key]
    path = pack.SRC / spec["file"]
    sheet = cv2.imread(str(path), cv2.IMREAD_UNCHANGED)
    if sheet is None:
        sys.exit(f"cannot read {path}")
    if sheet.shape[2] == 4 and sheet[..., 3].min() == 255:
        sheet = sheet[..., :3]
    names: list[str] = spec["names"]
    masks = pack.frames_of(
        pack.load(path, spec.get("despill", 0)), len(names), spec["cols"]
    )
    # the background as the packer reads it, the middle of the top-left corner
    corner = sheet[:16, :16].reshape(-1, sheet.shape[2]).astype(np.float64)
    out = np.empty_like(sheet)
    out[:] = np.round(np.median(corner, axis=0))
    packed = spec.get("only", names)
    for way in ("down", "up", "right", "left"):
        ys, xs = np.where(masks[names.index(f"{way}0")])
        if f"{way}0" in packed:
            out[ys, xs] = sheet[ys, xs]
            continue
        # stood on this row's own feet line, its head over this row's head
        other = {"right": "left0", "left": "right0"}[way]
        oy, ox = np.where(masks[names.index(other)])
        x = head(ys, xs) + head(oy, ox) - ox
        out[oy + ys.max() - oy.max(), x] = sheet[oy, ox]
    return out


def head(ys: np.ndarray, xs: np.ndarray) -> int:
    """The middle column of a figure's head, the top 40% of its px's height."""
    top = ys < ys.min() + (ys.max() - ys.min()) * 0.4
    return round(float(xs[top].mean()))


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    pack = packer()
    pictures = {f"{who}-walk-stands": stands(pack, key) for key, who in WALKERS.items()}
    pictures["walk-guide"] = guide()
    for name, picture in pictures.items():
        path = OUT / f"{name}.png"
        if not cv2.imwrite(str(path), picture, [cv2.IMWRITE_PNG_COMPRESSION, 9]):
            sys.exit(f"cannot write {path}")
        print(f"{path.relative_to(ROOT)}: {path.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
