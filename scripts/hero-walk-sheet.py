"""The hero's walk sheet put together from the three that were handed over.

    ~/.local/share/mise/installs/python/3.14/bin/python3 -I scripts/hero-walk-sheet.py

reads   art-src/sheets/hero-walk-{1,2,3}.png  as they were handed over
writes  art-src/sheets/hero-walk.png          7x4, what pack-sheets.py packs

None of the three walks by itself: their first rows turn their back to the
camera from the fifth frame on (the second's but once), and step with the same
foot in the frames before it. So the sheet takes a frame at a time (PICKS), and
hero_walk_steps.py makes the steps of their parts: as they were drawn the arms
do not swing against the legs, and to a side one foot lands twice as often as
the other.
Pack it after ("--only heroWalk"), then run hero-regions.py.
"""

import importlib.util
import sys
from pathlib import Path

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
from hero_walk_steps import back_steps, front_steps, side_steps

SRC = ROOT / "art-src" / "sheets"
COLS, ROWS = 7, 4
CELL_W, CELL_H = 256, 256
# the green round the figures, the first sheet's
GREEN = (4, 250, 7)
# the px round a figure taken with it: its outline's blend into the green
RIM = 3
# a cell's feet line, from its top
FEET = 246

# Each frame: the sheet, its row and column there (from 1).
#   down   A step is the foot coming down, the weight on it and the other foot
#          leaving the ground; no sheet has the second step whole, so it is
#          the first with the body turned left to right under the head (the
#          head is not: its parting and its light would jump from side to side).
#   up     Both steps drawn, one of the second's frames in the first row.
#   right  The six poses are the same on all three; these are the ones that
#          change least from a frame to the next above the hips (13.9 a
#          texel on average over the loop; 15.0-15.8 on one sheet alone).
#   left   Filled for the layout only: the game mirrors the right.
PICKS: dict[str, list[tuple]] = {
    "down": [(1, 1, 1), (2, 1, 4), (2, 1, 2), (1, 1, 3)],
    "up": [(1, 2, 1), (1, 2, 4), (1, 2, 2), (1, 2, 5), (1, 2, 7), (1, 1, 6), (1, 2, 3)],
    "right": [
        (1, 3, 1),
        (3, 3, 2),
        (3, 3, 3),
        (2, 3, 4),
        (1, 3, 5),
        (3, 3, 6),
        (3, 3, 7),
    ],
    "left": [(1, 4, c) for c in range(1, 8)],
}
# The ways whose frames each stand on their own lowest row. The others keep
# the height they were drawn at over their row: a run leaves the ground.
STANDS = ("down", "up")
# where the body may be cut from the head, from the figure's top: the scarf
NECK = range(100, 126)


def packer():
    spec = importlib.util.spec_from_file_location(
        "pack", ROOT / "scripts" / "pack-sheets.py"
    )
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def turned(cell: np.ndarray) -> np.ndarray:
    """The cell with its body turned left to right under the head, cut at the
    row of the scarf where the turned half meets the head's with the least
    change."""
    top = int(np.where((cell != np.array(GREEN)).any(axis=(1, 2)))[0].min()) + RIM
    flipped = cell[:, ::-1]

    def change(row: int) -> float:
        return float(np.abs(flipped[row].astype(int) - cell[row].astype(int)).sum())

    cut = min((top + row for row in NECK), key=change)
    out = cell.copy()
    out[cut:] = flipped[cut:]
    return out


def main() -> None:
    pack = packer()
    sheets = {}
    for n in (1, 2, 3):
        path = SRC / f"hero-walk-{n}.png"
        image = cv2.imread(str(path))
        if image is None:
            sys.exit(f"cannot read {path}")
        sheets[n] = image, pack.frames_of(pack.load(path, 1), COLS * ROWS, COLS)
    out = np.full((CELL_H * ROWS, CELL_W * COLS, 3), GREEN, np.uint8)
    for r, (way, picks) in enumerate(PICKS.items()):
        cells = []
        for c, (n, row, col) in enumerate(picks):
            image, masks = sheets[n]
            first = (row - 1) * COLS
            mask = masks[first + col - 1]
            ys, xs = np.where(mask)
            line = ys.max()
            if way not in STANDS:
                line = max(
                    int(np.where(m)[0].max()) for m in masks[first : first + COLS]
                )
            # over its head, the upper two fifths of it: the turned body's axis
            head = xs[ys < ys.min() + (ys.max() - ys.min() + 1) * 0.4]
            middle = (int(head.min()) + int(head.max()) + 1) // 2
            near = cv2.dilate(
                mask.astype(np.uint8), np.ones((3, 3), np.uint8), iterations=RIM
            )
            ny, nx = np.where(near > 0)
            cy, cx = ny - line + FEET, nx - middle + CELL_W // 2
            if cy.min() < 0 or cx.min() < 0 or cy.max() >= CELL_H or cx.max() >= CELL_W:
                sys.exit(
                    f"{way}{c}: sheet {n}'s frame {row},{col} does not fit its cell"
                )
            cell = np.full((CELL_H, CELL_W, 3), GREEN, np.uint8)
            cell[cy, cx] = image[ny, nx]
            cells.append(cell)
        if way == "down":
            step = front_steps(cells, GREEN)
            cells = [cells[0], *step, *map(turned, step)]
        elif way == "up":
            cells = [cells[0], *back_steps(cells, GREEN)]
        elif way == "right":
            cells = [cells[0], *side_steps(cells, GREEN)]
        for c, cell in enumerate(cells):
            out[r * CELL_H : (r + 1) * CELL_H, c * CELL_W : (c + 1) * CELL_W] = cell
    cv2.imwrite(str(SRC / "hero-walk.png"), out)
    print(f"hero-walk.png {out.shape[1]}x{out.shape[0]}")


if __name__ == "__main__":
    main()
