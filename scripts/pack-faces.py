"""The faces beside a talk and the keepers in their panels (src/ui/speakerFace.ts).

    ~/.local/share/mise/installs/python/3.14/bin/python3 -I scripts/pack-faces.py [--debug folder]

reads   art-src/sheets/npc-<id>-motion.png     7x4, a cell 460x480 (npc-stand-sheets.py)
        art-src/sheets/<who>-walk-ways.png     7x3, a cell 252x324: its first is the stand
writes  src/assets/faces/faces.webp and faces.json

A face is a square of the stand's cell, resized once (scenery_cut.py shrunk) to
FACE px across. What moves on it is laid over it: a small patch each for
the lids half down (`half`) and shut (`shut`) and for the mouth open (`open`)
and half open (`small`), the px in which that cell differs from the stand. The
townsfolk have a stand alone, so their lids and mouths are painted here (PAINT).

A keeper for a panel is the whole figure: its breath in four pictures and its
hand's three, all in one box, and the same four patches for its head.

SHOP, GAMBLER and BLACKSMITH open a panel and never a talk: no face is packed
for them till one does (a line in FACES).
"""

from __future__ import annotations

import sys
from dataclasses import dataclass
from pathlib import Path

import cv2
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.dont_write_bytecode = True

from scenery_cut import ROOT, bounds, keyed, option, script, shelved, shrunk

SRC = ROOT / "art-src" / "sheets"
OUT = ROOT / "src" / "assets" / "faces"

# A face as wide as its frame's inside (speakerFace.ts), and taller by what it
# sinks under the frame's foot as it breathes.
FACE = 156
SPARE = 4
# As a PNG the sheet is 844 KB, without loss as WebP 641; at 92 it is a quarter,
# 3 levels off on average and no different to look at twice its size.
QUALITY = 92

Pic = np.ndarray
Box = tuple[int, int, int, int]

# The square of the cell each face is: left, top and how wide, in sheet px. The
# eyes at about the same height in all of them, 5/9 down, the head a little
# right of the middle where a staff or a bow stands at its left.
FACES: dict[str, tuple[int, int, int]] = {
    "elder": (92, 76, 270),
    "guard": (100, 6, 290),
    "hunter": (76, 84, 270),
    "arena": (80, 50, 270),
    "peddler": (84, 98, 270),
    "farmer": (22, 4, 208),
    "fisher": (58, 100, 136),
    "traveler": (18, 4, 214),
}
# The keepers who stand in a panel, and how large: the smith 218px tall and 181
# wide, right of his list's longest rows; the shop's 172, under the three rows
# of its second page's first column.
STANDS: dict[str, float] = {"blacksmith": 0.53, "shop": 0.4}
# their pictures by the sheet's rows and columns: a breath, and the hand on its
# way, up and out, the mouth shut (npcMotion.ts BREATH_ROW, TALK_ROW)
BODIES = {
    "idle": (0, 0),
    "fall": (0, 1),
    "idle2": (0, 2),
    "rise": (0, 3),
    "raise": (1, 0),
    "up": (1, 2),
    "out": (1, 6),
}
LIDS = {"half": (0, 4), "shut": (0, 5)}
MOUTHS = {"open": (1, 1), "small": (1, 3)}


@dataclass(frozen=True)
class Paint:
    """A townsman's shut eyes and open mouth, in px of the stand's cell."""

    # each eye: what of it goes under the lid (its brow stays), and the lash's
    # ends, how far it sags between them, and how thick it is
    eyes: tuple[tuple[list[int], tuple[int, int, int], float, float], ...]
    # where the lids are half down, the row of the lash
    half: int
    # skin to paint the lids with, sampled at
    skin: tuple[int, int]
    # the open mouth: its middle and how wide and high
    mouth: tuple[float, float, float, float]


PAINT: dict[str, Paint] = {
    "farmer": Paint(
        eyes=(
            ([83, 133, 87, 131, 92, 128, 101, 131, 111, 137, 113, 142, 113, 157, 92, 158, 84, 152], (86, 111, 146), 4, 4.6),
            ([134, 137, 146, 131, 156, 128, 162, 132, 163, 150, 156, 158, 137, 157, 134, 145], (137, 161, 146), 4, 4.6),
        ),
        half=139,
        skin=(117, 152),
        mouth=(124.5, 170.5, 15, 11),
    ),
    "fisher": Paint(
        eyes=(
            ([101, 180, 105, 178, 112, 180, 117, 183, 117, 196, 109, 196, 101, 191], (101, 117, 189), 2.5, 3.2),
            ([134, 183, 140, 180, 146, 178, 150, 181, 150, 191, 142, 196, 134, 195], (135, 151, 189), 2.5, 3.2),
        ),
        half=185,
        skin=(121, 190),
        mouth=(126.5, 211.5, 12, 6),
    ),
    "traveler": Paint(
        eyes=(
            ([88, 107, 93, 104, 107, 104, 114, 110, 114, 134, 107, 136, 96, 136, 87, 131, 86, 120], (86, 112, 126), 4, 4.4),
            ([134, 110, 143, 104, 155, 104, 160, 108, 163, 120, 162, 131, 153, 136, 141, 136, 134, 132], (137, 163, 126), 4, 4.4),
        ),
        half=115,
        skin=(124, 126),
        mouth=(125.5, 148.5, 15, 10),
    ),
}  # fmt: skip

INK = np.array([0.02, 0.01, 0.02])
LIP = np.array([0.24, 0.08, 0.06])
THROAT = np.array([0.45, 0.12, 0.12])
TONGUE = np.array([0.84, 0.4, 0.38])


# ---- painting on a stand

# drawn this many times as large and brought back down, for edges as soft as the sheet's
FINE = 4


def covered(size: tuple[int, int], points: np.ndarray) -> np.ndarray:
    """How much of each px a polygon covers."""
    h, w = size
    mask = np.zeros((h * FINE, w * FINE), np.uint8)
    cv2.fillPoly(mask, [np.round(points * FINE).astype(np.int32)], 1)
    return cv2.resize(mask.astype(np.float32), (w, h), interpolation=cv2.INTER_AREA)


def lay(pic: Pic, share: np.ndarray, color: np.ndarray) -> None:
    pic[..., :3] += (color - pic[..., :3]) * share[..., None]


def lash(size: tuple[int, int], x0: float, x1: float, y: float, sag: float, thick: float) -> np.ndarray:
    """A shut eye: a line that sags in its middle, thin at its ends."""
    t = np.linspace(0, 1, 24)
    x = x0 + (x1 - x0) * t
    middle = y + sag * np.sin(np.pi * t)
    half = thick / 2 * (0.45 + 0.55 * np.sin(np.pi * t))
    under = np.c_[x, middle + half]
    return covered(size, np.r_[np.c_[x, middle - half], under[::-1]])


def lidded(stand: Pic, how: Paint, shut: bool) -> Pic:
    """The stand with its lids down, or half down over the open eyes."""
    out = stand.copy()
    size = stand.shape[:2]
    skin = stand[how.skin[1], how.skin[0], :3]
    rows = np.arange(size[0])[:, None]
    for poly, (x0, x1, y), sag, thick in how.eyes:
        lid = covered(size, np.array(poly, np.float32).reshape(-1, 2))
        if not shut:
            lid = lid * (rows < how.half)
        lay(out, lid, skin)
        at = (y, sag) if shut else (how.half, 0.6)
        lay(out, lash(size, x0, x1, *at, thick), INK)
    return out


def mouthed(stand: Pic, how: Paint, share: float) -> Pic:
    """The stand with its mouth open, `share` of its height."""
    out = stand.copy()
    size = stand.shape[:2]
    x, y, w, h = how.mouth
    tall = h * share
    # the shut lips go
    lay(out, covered(size, oval(x, y, w + 3, h)), stand[int(y) - 5, int(x) - 9, :3])
    # flat over the top and round under, a lip of dark round it
    for grow, color in ((1.6, LIP), (0, THROAT)):
        lay(out, covered(size, oval(x, y, w + grow, tall + grow, flat=0.55)), color)
    lay(out, covered(size, oval(x, y + tall * 0.22, w * 0.62, tall * 0.5)), TONGUE)
    return out


def oval(x: float, y: float, w: float, h: float, flat: float = 1) -> np.ndarray:
    """A round `w` by `h` about (x, y), its upper half `flat` as high."""
    turn = np.linspace(0, 2 * np.pi, 32, endpoint=False)
    dy = np.sin(turn) * h / 2
    return np.c_[x + np.cos(turn) * w / 2, y + np.where(dy < 0, dy * flat, dy)]


# ---- packing


def cell_of(sheet: Pic, at: tuple[int, int], size: tuple[int, int]) -> Pic:
    (row, col), (w, h) = at, size
    return sheet[row * h : (row + 1) * h, col * w : (col + 1) * w]


def square(cell: Pic, window: tuple[int, int, int]) -> Pic:
    """The window of a cell at the face's size, empty where it is past the cell."""
    x, y, wide = window
    high = round(wide * (FACE + SPARE) / FACE)
    pad = wide
    room = np.pad(cell, ((pad, pad), (pad, pad), (0, 0)))
    part = room[pad + y : pad + y + high, pad + x : pad + x + wide]
    if wide < FACE:
        # drawn smaller than it is shown: its px kept square
        part = part.repeat(5, axis=0).repeat(5, axis=1)
    return shrunk(part, FACE, FACE + SPARE)


def patch(who: str, name: str, plain: Pic, moved: Pic, within: Box) -> tuple[Pic, tuple[int, int]]:
    """What of a picture differs, in `within`, from the plain one it is laid over, and its corner."""
    x0, y0, x1, y1 = within
    differ = np.zeros(plain.shape[:2], bool)
    differ[y0:y1, x0:x1] = np.abs(moved - plain)[y0:y1, x0:x1].max(axis=2) > 2 / 255
    if not differ.any():
        sys.exit(f"{who}: nothing of `{name}` in {within}")
    # laid over it, a texel that is not opaque is a blend of the two
    if (thin := (moved[differ][:, 3] < 0.9).mean()) > 0.02:
        sys.exit(f"{who}: {thin:.0%} of `{name}` is not opaque")
    left, top, right, bottom = bounds(differ)
    # what is the same is kept, empty: a black there would run into its edge as the sheet is written
    out = moved.copy()
    out[..., 3] *= differ
    return out[top:bottom, left:right], (left, top)


def faces_of(who: str) -> dict[str, tuple[Pic, tuple[int, int] | None]]:
    """A face and its patches, each with its corner on it."""
    window = FACES[who]
    scale = FACE / window[2]
    if who in PAINT:
        how = PAINT[who]
        sheet = keyed(SRC / f"{who}-walk-ways.png", {"despill": True})
        stand = cell_of(sheet, (0, 0), (252, 324))
        moved = {
            "half": lidded(stand, how, shut=False),
            "shut": lidded(stand, how, shut=True),
            "open": mouthed(stand, how, 1),
            "small": mouthed(stand, how, 0.5),
        }
        near = {name: (0, 0, FACE, FACE) for name in moved}
    else:
        sheet = keeper_sheet(who)
        stand = cell_of(sheet, (0, 0), CELL)
        moved = {name: cell_of(sheet, at, CELL) for name, at in {**LIDS, **MOUTHS}.items()}
        eyes, mouth = head_of(who)
        near = {name: boxed(eyes if name in LIDS else mouth, window[:2], scale, (FACE, FACE)) for name in moved}
    plain = square(stand, window)
    out: dict[str, tuple[Pic, tuple[int, int] | None]] = {"face": (plain, None)}
    for name, cell in moved.items():
        out[name] = patch(who, name, plain, square(cell, window), near[name])
    return out


# a keeper's cell, and in it where the canvas its face's boxes are on begins
# (npc-stand-sheets.py: his feet at (320, 560) there, in the cell at (230, 470))
CELL = (460, 480)
CANVAS = 90
FEET = (230, 470)


def keeper_sheet(who: str) -> Pic:
    return keyed(SRC / f"npc-{who}-motion.png", {"despill": True})


def head_of(who: str) -> tuple[Box, Box]:
    """The boxes his eyes and his mouth move in, in his cell."""
    how = script("npc-stand-sheets").KEEPERS[who]
    left, right = how.eyes
    eyes = (min(left[0], right[0]), min(left[1], right[1]), max(left[2], right[2]), max(left[3], right[3]))
    shift = lambda box: tuple(v - CANVAS for v in box)  # noqa: E731
    return shift(eyes), shift(how.mouth)


def boxed(box: Box, origin: tuple[int, int], scale: float, size: tuple[int, int]) -> Box:
    """A box of the cell on a picture from `origin`, with the 6 sheet px its edge may run past it."""
    x0, y0, x1, y1 = (v - origin[i % 2] for i, v in enumerate(box))
    return (
        max(0, int((x0 - 6) * scale)),
        max(0, int((y0 - 6) * scale)),
        min(size[0], int(np.ceil((x1 + 6) * scale))),
        min(size[1], int(np.ceil((y1 + 6) * scale))),
    )


def stand_of(who: str, scale: float) -> dict[str, tuple[Pic, tuple[int, int] | None]]:
    """A keeper's pictures for his panel, all of one box, and his head's patches. `idle` has where in it he stands."""
    sheet = keeper_sheet(who)
    cells = {name: cell_of(sheet, at, CELL) for name, at in {**BODIES, **LIDS, **MOUTHS}.items()}
    every = np.maximum.reduce([c[..., 3] for c in cells.values()]) > 0.5
    x0, y0, x1, y1 = bounds(every)
    # a px of empty round it, so no edge is cut
    x0, y0, x1, y1 = x0 - 2, y0 - 2, x1 + 2, y1 + 2
    size = (round((x1 - x0) * scale), round((y1 - y0) * scale))
    small = {name: shrunk(c[y0:y1, x0:x1], *size) for name, c in cells.items()}
    eyes, mouth = head_of(who)
    out: dict[str, tuple[Pic, tuple[int, int] | None]] = {name: (small[name], None) for name in BODIES}
    out["idle"] = (small["idle"], (round((FEET[0] - x0) * scale), round((FEET[1] - y0) * scale)))
    for name in (*LIDS, *MOUTHS):
        box = boxed(eyes if name in LIDS else mouth, (x0, y0), scale, size)
        # a mouth against the same hand with it shut
        plain = small["idle" if name in LIDS else "up"]
        out[name] = patch(who, name, plain, small[name], box)
    return out


def main() -> None:
    debug = option("--debug")
    pictures: dict[str, Pic] = {}
    corners: dict[str, tuple[int, int]] = {}
    for who, parts in [
        *((who, faces_of(who)) for who in FACES),
        *((f"{who}-stand", stand_of(who, scale)) for who, scale in STANDS.items()),
    ]:
        for name, (pic, on) in parts.items():
            pictures[f"{who}-{name}"] = pic
            if on:
                corners[f"{who}-{name}"] = on

    places = shelved({key: (p.shape[1], p.shape[0]) for key, p in pictures.items()})
    wide = max(x + w for x, _, w, _ in places.values())
    high = max(y + h for _, y, _, h in places.values())
    sheet = np.zeros((high, wide, 4), np.float32)
    for key, (x, y, w, h) in places.items():
        sheet[y : y + h, x : x + w] = pictures[key]
    # nothing under a sixteenth: the resize's faintest fringe
    sheet[sheet[..., 3] < 1 / 16, 3] = 0
    out = (np.clip(sheet, 0, 1) * 255 + 0.5).astype(np.uint8)
    OUT.mkdir(parents=True, exist_ok=True)
    file = OUT / "faces.webp"
    cv2.imwrite(str(file), out[..., [2, 1, 0, 3]], [cv2.IMWRITE_WEBP_QUALITY, QUALITY])
    meta = {key: {"at": list(places[key]), **({"on": list(corners[key])} if key in corners else {})} for key in pictures}
    script("pack-sheets").write_meta(OUT / "faces.json", meta)
    print(f"{len(pictures)} pictures, {wide}x{high}, {file.stat().st_size // 1024} KB")
    if debug:
        shown(debug, pictures, corners)


def shown(folder: Path, pictures: dict[str, Pic], corners: dict[str, tuple[int, int]]) -> None:
    """Each face with its patches laid on it, twice the size, on the frame's ground."""
    folder.mkdir(parents=True, exist_ok=True)
    for who in [*FACES, *(f"{who}-stand" for who in STANDS)]:
        plain = pictures[f"{who}-face"] if who in FACES else pictures[f"{who}-idle"]
        row = [pictures[f"{who}-{n}"] for n in BODIES] if who not in FACES else [plain]
        for name in ("half", "shut", "small", "open"):
            pic, piece = plain.copy(), pictures[f"{who}-{name}"]
            x, y = corners[f"{who}-{name}"]
            under = pic[y : y + piece.shape[0], x : x + piece.shape[1]]
            under += (piece - under) * piece[..., 3:]
            row.append(pic)
        line = np.hstack(row)
        a = line[..., 3:]
        flat = line[..., :3] * a + np.array([0.13, 0.14, 0.34]) * (1 - a)
        big = (np.clip(flat, 0, 1) * 255).astype(np.uint8).repeat(2, 0).repeat(2, 1)
        cv2.imwrite(str(folder / f"face-{who}.png"), big[..., ::-1])


if __name__ == "__main__":
    main()
