#!/usr/bin/env python3
"""Makes the sheets a generator is given to fill in: a foe's battle poses, those
the game has, each in its cell of a 4x3, and empty cells for the ones to draw.

    ~/.local/share/mise/installs/python/3.14/bin/python3 -I scripts/sprite-prompt-refs.py FOLDER
    ... scripts/sprite-prompt-refs.py FOLDER --only fill-troll,motion-bat

They are written to FOLDER, which is not to be in the repository: a sheet is
made anew, from the poses of the day, whenever one is to be sent.

fill-<id>.png  the six poses of the foe's first sheet and six empty cells
    (prompt_guides/fill.py). The GOBLIN has none: its sheet of twelve is packed.
motion-<id>.png  three movements between poses it has by then, those that came
    on that sheet among them, the two frames between each pair empty
    (prompt_guides/motion.py)

One of 4x2, of any poses and cuts by their names, is `battle-cuts.py --gaps`.
How a sheet is asked for and put in is docs/sprite-prompts/between.md.

There is no dummy to show a pose. Twelve battle sheets asked with one came like
the dummy, plain in the face and thin in the outline, and the walks took its
nose, its hands and its build; between two drawings of the character itself a
generator goes on drawing that one.

Needs numpy and opencv-python.
"""

from __future__ import annotations

import argparse
import functools
import importlib.util
import sys
from collections.abc import Callable
from pathlib import Path
from types import ModuleType

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
# run with -I, which leaves this folder out of the path, and no __pycache__ in it
sys.path.insert(0, str(ROOT / "scripts"))
sys.dont_write_bytecode = True

from prompt_guides import fill, motion

GREEN, BLUE, MAGENTA = "#00FF00", "#0000FF", "#FF00FF"
# the foes, by their keys in pack-sheets.py, and the background each is asked
# on: one it has nothing of
FOES = {
    "king": GREEN,
    "troll": BLUE,
    "mossGolem": BLUE,
    "iceGolem": MAGENTA,
    "flameDrake": GREEN,
    "slime": MAGENTA,
    "goblin": BLUE,
    "bat": GREEN,
    "wolf": GREEN,
    "wasp": GREEN,
    "spider": GREEN,
    "orc": BLUE,
    "wisp": GREEN,
    "frostMoth": GREEN,
    "yeti": GREEN,
    "fireImp": GREEN,
    "salamander": GREEN,
    "goldSlime": BLUE,
    "magmaSlime": BLUE,
    "cursedGoblin": GREEN,
    "silverWasp": GREEN,
    "auroraMoth": GREEN,
    "gildedImp": BLUE,
}
# Marks whose outline touches the figure's own, by sheet: how thick such a
# join is and how large the least of them (sheet px). NIGHT WISP's embers, the
# specks by GLACIER GOLEM's arms, the dot over FIRE IMP's horn. Thinner bits of
# a figure than its mark (the tip of a flame, a claw) stay.
STUCK = {"wisp": (9, 500), "iceGolem": (7, 50), "fireImp": (3, 30)}


@functools.cache
def script(name: str) -> ModuleType:
    """A script beside this one as a module."""
    spec = importlib.util.spec_from_file_location(
        name.replace("-", "_"), ROOT / "scripts" / f"{name}.py"
    )
    if spec is None or spec.loader is None:
        sys.exit(f"cannot load scripts/{name}.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def packer() -> ModuleType:
    """pack-sheets.py: its table of the sheets, and how it cuts one's frames out."""
    return script("pack-sheets")


def ground(key: str) -> np.ndarray:
    """The background `key` is asked on, RGB 0..1."""
    colour = FOES[key]
    return np.array([int(colour[i : i + 2], 16) for i in (1, 3, 5)], np.float32) / 255


def picture(out: np.ndarray) -> np.ndarray:
    """RGB 0..1 as a file has it, BGR."""
    return np.round(out[..., ::-1] * 255).clip(0, 255).astype(np.uint8)


def largest(mask: np.ndarray) -> np.ndarray:
    """The largest piece of a mask, 1 where it is."""
    _, pieces, stats, _ = cv2.connectedComponentsWithStats(
        mask.astype(np.uint8), connectivity=8
    )
    piece = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    return (pieces == piece).astype(np.uint8)


def unmarked(rgba: np.ndarray, stuck: tuple[int, int] | None) -> np.ndarray:
    """A pose's figure, its largest piece with its soft edge, without the marks,
    drops and embers beside it or `stuck` to it."""
    solid = rgba[..., 3] >= 0.5
    own = largest(solid)
    if stuck:
        join, least = stuck
        brush = np.ones((join, join), np.uint8)
        body = cv2.dilate(largest(cv2.erode(own, brush)), brush)
        _, pieces, stats, _ = cv2.connectedComponentsWithStats(
            own & (1 - body), connectivity=8
        )
        marks = np.flatnonzero(stats[:, cv2.CC_STAT_AREA] >= least)
        own[np.isin(pieces, marks[marks > 0])] = 0
        # and what hung on the figure by a mark alone
        own = largest(own)
    # its soft edge with it, and nothing of what was left out
    soft = cv2.dilate(own, np.ones((5, 5), np.uint8)) > 0
    return np.where((soft & ~(solid & (own == 0)))[..., None], rgba, 0)


# The WASP's sheet was drawn over a picture where its struck pose stood in the
# middle of itself and its marks together.
ASIDE = {"wasp": {"hurt": 5}}


def filled(key: str, rows: list[list[str]] | None = None) -> np.ndarray:
    """`key`'s present poses in their cells (prompt_guides/fill.py), or in those
    of `rows`."""
    cuts = script("battle-cuts")
    poses, _ = cuts.poses_of(key, vars(packer()))
    return picture(
        fill.sheet(
            fill.mended(key, poses),
            cuts.FEET[1],
            ground(key),
            lambda pic: unmarked(pic, STUCK.get(key)),
            ASIDE.get(key, {}),
            rows or fill.ROWS,
        )
    )


def moved(key: str) -> np.ndarray:
    """`key`'s movements between two poses (prompt_guides/motion.py)."""
    pack = packer()
    if key in pack.BATTLES:
        # its sheet is in the game, and all of its twelve with the rest
        return filled(key, motion.rows(key))
    path = pack.SRC / pack.SHEETS[key]["file"].replace(".png", "-battle.png")
    came = cv2.imread(str(path))
    if came is None:
        sys.exit(f"cannot read {path}")
    return motion.sheet(key, filled(key), came)


def makers() -> dict[str, Callable[[], np.ndarray]]:
    """How to make every sheet, by its file's name."""
    make: dict[str, Callable[[], np.ndarray]] = {}
    for key in FOES:
        # the GOBLIN's battle sheet of that layout is in the game
        if key != "goblin":
            make[f"fill-{key}"] = lambda key=key: filled(key)
        make[f"motion-{key}"] = lambda key=key: moved(key)
    return make


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Makes the sheets a generator is given to fill in."
    )
    parser.add_argument(
        "folder", type=Path, help="where they go, outside the repository"
    )
    parser.add_argument(
        "--only", metavar="NAME[,NAME]", help="these sheets alone (fill-troll,...)"
    )
    args = parser.parse_args()
    make = makers()
    names = args.only.split(",") if args.only else list(make)
    unknown = [name for name in names if name not in make]
    if unknown:
        sys.exit(f"no such sheet: {', '.join(unknown)} (of {', '.join(make)})")
    folder: Path = args.folder
    folder.mkdir(parents=True, exist_ok=True)
    for name in names:
        path = folder / f"{name}.png"
        if not cv2.imwrite(str(path), make[name](), [cv2.IMWRITE_PNG_COMPRESSION, 9]):
            sys.exit(f"cannot write {path}")
        print(f"{path}: {path.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
