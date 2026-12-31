"""What a generator drew of a species, laid among its cuts: whole drawings,
where turning the parts can only leave an arm changing hands or a neck coming
down out. The sheets are kept as they came (art-src/sheets/, never edited), and
which of their cells are used, how large and where is written in the species'
own file, <KEY>.py, so that several can be worked on at once:

    BETWEEN  two frames between two of its cuts, asked for with the cells about
             them filled (docs/sprite-prompts/between.md)
    SHEETS   the cells of its later sheets, <name>-battle.png and
             <name>-motion-<n>.png, under the names of the cuts they stand for
    redrawn  what is mended of those, and the cuts made anew out of them
    LEFT_OUT cuts that do not go with them, and are not made

HOW TO PUT A SPECIES' LATER SHEETS IN (all are done so; one drawn again is, too)

Only <KEY>.py is written, and only that species' picture comes of it: no table
of several, no test to change. Several can be at it at once.

1. docs/sprite-prompts/received.md has ("전투") which cells are to be drawn again
   and why the ones left out are. Of a sheet that came, look which cells to use
   and what to mend, and read the numbers off it: `scale`, `at`, `stand` and
   `flat` are in the px of the sheet itself. Its six first poses stay the first
   sheet's: "-" for them, as for a cell not used (one of those drawn better
   since goes in by the packer, not here). A cell drawn again is a line of its
   own, its file with that one name in it. A cell goes by the name of the cut it
   stands for in the game's order (PLAYS in battle-cuts.py), not by the one it
   was asked as: the ORC's "recover", its club on the ground, is the game's
   `follow`.
2. scripts/battle-cuts.py KEY --debug FOLDER, never without the KEY: the
   others' would be made anew. It writes the KEY's picture and its line of
   cuts.json. First see to what it says is out of its cell and cut off there:
   the foe's cell is the first sheet's, and most new ones reach out of it.
   Move the frame (`at`, `by`), make it smaller (`size`), or turn the club.
3. In the plays the new frames have green names, the put-together ones yellow.
   Each new one between its neighbours: does the head go up and down again (a
   breath from idle to idle2 only down), do the feet change, is the outline as
   thick. A cut out of the old drawings between two new ones is made anew
   (`redrawn`), a `ready3` and a `gather2` nearly always.
   What may be left out (LEFT_OUT) are the half ways (foePoses.ts FINE_POSES)
   and the frames with an A or a B: their time is the next one's. Of the
   breath's, idle01 idle12 idle23 idle30, all or none: the game breathes in
   eight cells or in four. Any other left out would be bent instead
   (battleBends.ts), so none of those is.
4. A mend is done on the canvas (rig.py), on which every frame lies as the
   first sheet's poses do, with the tools of rig.py, puppet.py and pins.py:
   `redrawn(new, poses)` is given the new frames and the sheet's own poses and
   returns those it changes or adds. `--grid FOLDER` writes them all with the
   canvas' columns and rows, to read polygons off.
5. One that beats its wings or its flame (BEATS in battle-cuts.py) is laid by
   its eyes (`eyes`): in the air its lowest row is a wing's tip. It has no
   gather, received or not: it would hang still in it. Its wings may go a few
   px behind its plate in a pack, no more: let the body sink as they go up.
6. bun test tests/unit/battleCuts, then a fight: nothing over y 202 (the foe's
   window), no frame that shows for one tick between two others.

The specks of the background's colour a generator leaves in the black lines are
taken off by themselves (`inked`); `key_hue` is for blots of it elsewhere.
"""

from __future__ import annotations

from collections.abc import Callable, Mapping
from dataclasses import dataclass, field
from pathlib import Path
from types import ModuleType

import cv2
import numpy as np

from .rig import CANVAS, FEET, Pic, Point

FOLDER = Path(__file__).resolve().parents[2] / "art-src" / "sheets"
# --gaps: a sheet of 4 x 2 cells, their ground line so far over a cell's foot
SIZE = (1248, 832)
ACROSS, DOWN = 4, 2
LIFT = 24
# a flat ground none of the species' own colours is near, as its sheet's is
BACKS = {"blue": (0.0, 0.0, 1.0), "green": (0.0, 1.0, 0.0), "magenta": (1.0, 0.0, 1.0)}

# a frame's cell (row, column), x, size and, off the ground, how high (canvas
# px; under 0 for a flier's wing that sweeps below its feet)
Frame = tuple[int, int, int, float] | tuple[int, int, int, float, int]


@dataclass(frozen=True)
class Between:
    """The frames of a <name>-between.png by their names. One comes in the
    middle of its cell, not where its feet were, and now and then a little
    large: each has the x its cell's left edge goes to on the canvas (the one
    it lies best over its two neighbours at, or the next that keeps it in the
    packed cell) and its size over theirs. Its lowest row is put on the ground,
    or as far over it as a leap was drawn over its cell's ground line. A flier
    is laid by its eyes, on the way from one neighbour's to the other's: by the
    whole of it the wings pull the body about."""

    file: str
    # the size the sheet was given at (its px over the received sheet's)
    zoom: float
    frames: Mapping[str, Frame]


@dataclass(frozen=True)
class Sheet:
    """Cells of a later sheet, by the names of the cuts they are. Where one
    stands is the packer's (pack-sheets.py cut_out): on the middle of its feet
    and its lowest row, or by the options, which name the cell; columns and
    rows are the sheet's own px, from its top left."""

    file: str
    # the game's px to one of the sheet's (its idle as tall as the first's)
    scale: float
    # its cells in reading order, "-" one that is not used
    cells: str
    cols: int = 4
    # stood on the middle of its span, not of its feet
    flat: str = ""
    # the columns its feet are looked for in, where a club or a hand is among them
    stand: Mapping[str, tuple[int, int]] = field(default_factory=dict)
    # stood on this column, and on this row of the sheet and not its lowest
    at: Mapping[str, float | Point] = field(default_factory=dict)
    # laid by its eye: where that is (column, row) and how far from the idle's
    # (`eye`, on the canvas) it goes, in the game's px, right and down
    eyes: Mapping[str, tuple[float, float, float, float]] = field(default_factory=dict)
    eye: Point = FEET
    # moved besides, in the game's px, right and down
    by: Mapping[str, Point] = field(default_factory=dict)
    # its size over the rest's, across and up
    size: Mapping[str, Point] = field(default_factory=dict)
    # without the loose specks about it
    bare: str = ""
    # what is left of the background inside the figures, and what the key took
    # of their own colours (pack-sheets.py smudges, refilled): the shares
    key_hue: float = 0
    refill: float = 0


def laid(pic: Pic, at: np.ndarray) -> Pic:
    """`pic` (its colours not yet weighted by its alpha) on the canvas by `at`."""
    pre = pic.copy()
    pre[..., :3] *= pre[..., 3:]
    out = np.clip(
        cv2.warpAffine(pre, at, (CANVAS, CANVAS), flags=cv2.INTER_CUBIC), 0, 1
    )
    a = out[..., 3:]
    out[..., :3] = np.where(a > 1e-3, out[..., :3] / np.maximum(a, 1e-3), 0)
    return np.clip(out, 0, 1).astype(np.float32)


def cuts(species: ModuleType, load: Callable) -> dict[str, Pic]:
    """The frames of its BETWEEN on the canvas, their ground keyed out as the packer does (`load`)."""
    spec: Between | None = getattr(species, "BETWEEN", None)
    if not spec:
        return {}
    sheet = load(FOLDER / spec.file, True, 0, 0).astype(np.float32)
    w, h = SIZE[0] // ACROSS, SIZE[1] // DOWN
    out = {}
    for name, (row, col, x, size, *up) in spec.frames.items():
        cell = sheet[row * h : (row + 1) * h, col * w : (col + 1) * w]
        k = size / spec.zoom
        low = np.where((cell[..., 3] > 0.5).any(axis=1))[0].max() + 1
        at = np.array([[k, 0, x], [0, k, FEET[1] - sum(up) - low * k]], np.float32)
        out[name] = laid(cell, at)
    return out


def inked(rgba: np.ndarray, file: str) -> None:
    """The lines of a sheet's figures as black as they are drawn: a generator
    leaves bits of the background in them, deeper in than the packer's despill
    goes, and they showed as blue specks."""
    corner = cv2.imread(str(FOLDER / file))[:16, :16, ::-1].reshape(-1, 3)
    ground = np.median(corner, axis=0)
    key = ground > (ground.max() + ground.min()) / 2
    rgb = rgba[..., :3]
    others = rgb[..., ~key].max(axis=2)
    spill = np.maximum(rgb[..., key].min(axis=2) - others, 0) * (others < DARK)
    rgb[..., key] -= spill[..., None]


# the highest its other channels are where a px is a line's
DARK = 0.15


def cells(
    species: ModuleType, cut_out: Callable, ratio: tuple[int, int]
) -> dict[str, Pic]:
    """The cells of its SHEETS on the canvas, cut out as the packer does
    (`cut_out`), at the size of the first sheet's poses, packed at `ratio`."""
    out = {}
    px = ratio[1] / ratio[0]
    for sheet in getattr(species, "SHEETS", ()):
        names = sheet.cells.split()
        spec = {
            "file": sheet.file,
            "cols": sheet.cols,
            "names": names,
            "despill": True,
            "flat": sheet.flat.split(),
            "stand": sheet.stand,
            "bare": sheet.bare.split(),
            "key_hue": sheet.key_hue,
            "refill": sheet.refill,
        }
        frames = cut_out(spec, ratio)
        inked(frames[0]["rgba"], sheet.file)
        for frame in frames:
            name = frame["name"]
            if name == "-":
                continue
            wide, tall = (sheet.scale * px * s for s in sheet.size.get(name, (1, 1)))
            # the spot of the sheet it is held by, and where on the canvas that goes
            spot, to = (frame["ax"], frame["ground"]), FEET
            if name in sheet.at:
                at = sheet.at[name]
                spot = at if isinstance(at, tuple) else (at, frame["ground"])
            if name in sheet.eyes:
                x, y, right, down = sheet.eyes[name]
                spot, to = (x, y), (sheet.eye[0] + right * px, sheet.eye[1] + down * px)
            right, down = sheet.by.get(name, (0, 0))
            pic = frame["rgba"].copy()
            pic[..., 3] *= frame["mask"]
            # a px of it is centred half a px into it
            x = to[0] + right * px - (spot[0] - 0.5) * wide - 0.5
            y = to[1] + down * px - (spot[1] - 0.5) * tall - 0.5
            out[name] = laid(pic, np.array([[wide, 0, x], [0, tall, y]], np.float32))
    return out


def gaps(
    poses: dict[str, Pic], rows: list[list[str]], zoom: float, back: str = "blue"
) -> np.ndarray:
    """The sheet to be filled in (BGR): `rows` of poses' names, "-" an empty cell."""
    w, h = SIZE[0] // ACROSS, SIZE[1] // DOWN
    sheet = np.empty((SIZE[1], SIZE[0], 3), np.float32)
    sheet[:] = BACKS[back]
    for row, names in enumerate(rows):
        for col, name in enumerate(names):
            if name == "-":
                continue
            pic = poses[name].copy()
            pic[..., :3] *= pic[..., 3:]
            xs = np.where(pic[..., 3] > 0.5)[1]
            x = (col + 0.5) * w - (xs.min() + xs.max()) / 2 * zoom
            y = (row + 1) * h - LIFT - FEET[1] * zoom
            side = round(CANVAS * zoom)
            small = cv2.resize(pic, (side, side), interpolation=cv2.INTER_AREA)
            at = np.array([[1, 0, round(x)], [0, 1, round(y)]], np.float32)
            laid = cv2.warpAffine(small, at, SIZE, flags=cv2.INTER_NEAREST)
            sheet = sheet * (1 - laid[..., 3:]) + laid[..., :3]
    return (np.clip(sheet[..., ::-1], 0, 1) * 255).round().astype(np.uint8)
