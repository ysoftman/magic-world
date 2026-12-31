#!/usr/bin/env python3
"""Packs the drawn item icons into the textures the panels list them by.

    python3 scripts/pack-icons.py [--src DIR] [--debug DIR]

art-src/scenery/icons-<n>.png   the sheets as they were handed over (SHEETS), never edited
src/assets/scenery/icons.png    every icon of them, 64px as the grids' are
src/assets/scenery/icons.json   where each is on it

What src/sceneryIcons.ts puts in the place of the grids of src/art/icons.ts:
an icon keyed out of its sheet (pack-sheets.py `load`), resized once to the
32px it is shown at with its outline as dark as it was drawn (`outlined`), and
each of those texels made 2x2, since the panels draw an icon at half its size.
A cell of the sheet is laid out as the icon's box is, so each keeps to the
middle of it where its grid did.

--src    reads the sheets from DIR instead (a new one tried before it is kept)
--debug  icons.png in DIR, all of them at four times the size they are shown
         at, on the panels' ground and on the row picked

A panel lists icons of both sheets side by side, so with either not there an
empty icons.png and .json are written and the game keeps the grids.

Needs numpy and opencv-python.
"""

from __future__ import annotations

import sys
from pathlib import Path

import cv2
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from scenery_cut import SRC, keyed, option, script, shrunk, write_sheet

# The generator's star, in the last cell of both.
STAR = (1096, 680, 1160, 744)

# `keys` in reading order, `cols` across; the cells after the last are empty.
SHEETS: dict[str, dict] = {
    "icons-1.png": {
        "cols": 7,
        "keys": [
            *("potion", "mPotion", "hiPotion", "ether", "elixir", "bomb", "candy"),
            *("swiftTonic", "luckTonic", "vitalTonic", "amulet"),
            *("antidoteCharm", "lifeCharm", "talisman"),
            *("sword", "ironSword", "mythrilSword", "drakeBlade"),
            *("emberRing", "swiftRing", "vitalRing"),
            *("shield", "ironShield", "mythrilShield", "glacierMail", "luckyCharm"),
        ],
    },
    "icons-2.png": {
        "cols": 6,
        "keys": [
            *("slimeGel", "batWing", "wolfFang", "spiderSilk", "yetiFur"),
            *("frostScale", "magmaCore", "drakeScale"),
            *("corn", "bean", "pumpkin", "moonflower"),
            *("fish", "rareFish", "grilledFish", "koiFeast"),
            *("beanSoup", "fishStew", "pumpkinPie", "moonTea", "map"),
        ],
    },
}
SPEC = {"despill": 1, "erase": [STAR]}

# px of the sheets: their size, a row of cells, and the box in a cell's middle
# that is an icon's 32 texels, SHOWN
SIZE = (1248, 832)
ROW = 208
BOX = 128
SHOWN = 32

# The rows from the top that are steam, white with no outline to bring back.
STEAM = {"beanSoup": 9, "fishStew": 9, "moonTea": 9}

# The panels' ground at its lightest, and the row picked (src/ui/panelFrame.ts).
GROUNDS = [(0x12, 0x12, 0x3A), (0x0A, 0x0A, 0x54)]


def icon_of(rgba: np.ndarray, cx: int, cy: int, steam: int) -> np.ndarray:
    """The icon in the middle of the cell about (cx, cy), at the size it is shown at."""
    half = BOX // 2
    cut = rgba[cy - half : cy + half, cx - half : cx + half]
    small = shrunk(cut, SHOWN, SHOWN)
    out = script("pack-sheets").outlined(small, cut, 1)
    out[:steam] = small[:steam]
    # nothing under a sixteenth: the resize's faintest fringe
    out[out[..., 3] < 1 / 16] = 0
    return out


def shown_on(pic: np.ndarray, ground: tuple[int, int, int]) -> np.ndarray:
    """An icon on a flat ground with a gap round it, four times its size, RGB 0..1."""
    flat = np.array(ground) / 255
    alpha = pic[..., 3:4]
    over = np.pad(pic[..., :3] * alpha + flat * (1 - alpha), ((2, 2), (2, 2), (0, 0)))
    return over.repeat(4, 0).repeat(4, 1)


def main() -> None:
    src = option("--src") or SRC
    debug = option("--debug")
    icons: dict[str, np.ndarray] = {}
    lacking = [name for name in SHEETS if not (src / name).exists()]
    for name, sheet in ({} if lacking else SHEETS).items():
        rgba = keyed(src / name, SPEC)
        if rgba.shape[1::-1] != SIZE:
            sys.exit(f"{name} is {rgba.shape[1]}x{rgba.shape[0]}, not {SIZE}")
        for n, key in enumerate(sheet["keys"]):
            row, col = divmod(n, sheet["cols"])
            cx = round((col + 0.5) * SIZE[0] / sheet["cols"])
            cy = row * ROW + ROW // 2
            icons[f"icon-{key}"] = icon_of(rgba, cx, cy, STEAM.get(key, 0))
    if lacking:
        print(f"no {', '.join(lacking)}: the grids stay")
    textures = {k: pic.repeat(2, 0).repeat(2, 1) for k, pic in icons.items()}
    write_sheet("icons", textures, {})
    if debug and icons:
        debug.mkdir(parents=True, exist_ok=True)
        pics = list(icons.values())
        pics += [np.zeros_like(pics[0])] * (-len(pics) % 12)
        rows = [
            np.hstack([shown_on(p, ground) for p in pics[at : at + 12]])
            for at in range(0, len(pics), 12)
            for ground in GROUNDS
        ]
        sheet = np.vstack(rows).astype(np.float32)
        big = (np.clip(sheet, 0, 1) * 255 + 0.5).astype(np.uint8)
        cv2.imwrite(str(debug / "icons.png"), big[..., ::-1])


if __name__ == "__main__":
    main()
