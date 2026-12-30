"""The cuts between a foe's battle poses, put together from its own battle sheet.

    ~/.local/share/mise/installs/python/3.14/bin/python3 -I scripts/battle-cuts.py [KEY ...] [--debug FOLDER] [--grid FOLDER]
    ... scripts/battle-cuts.py KEY --gaps PNG --rows "draw - - draw2/swing - - swing2"

reads   art-src/sheets/<foe>.png          as pack-sheets.py does (SHEETS)
        scripts/battle_cuts/<KEY>.py      its cuts: `cuts(poses) -> {name: picture}`
        art-src/sheets/<foe>-between.png, -battle.png, -motion-<n>.png
                                          frames a generator drew, which take the
                                          place of those cuts (battle_cuts/drawn.py,
                                          and how a species' are put in)
writes  src/assets/cuts/<KEY>.png         the cuts, in cells of the foe's own (sheets.json)
        src/assets/cuts/cuts.json         which are in which cell

The first battle sheets have one drawing a pose, so a blow jumped from the club
overhead to the club on the ground. Here the arm, the weapon, the head and the
legs of those drawings are parts, turned about their joints (battle_cuts/rig.py)
into what comes between. The game loads a foe's for the battle it is in
(src/sheets.ts), so they weigh nothing till then.

With KEYs only those are made, and the json keeps the rest: several may run at
once, each with its own. --debug writes <KEY>-play<n>.png, the cuts among the
poses in the order they are seen, 3 times the game's size: white names are the
sheet's own poses, green ones a generator's frames, yellow ones put together.
--grid writes the sheet's own poses and the later sheets' frames with the
canvas' columns and rows on them, to read polygons off. --gaps writes the
picture a generator is given: the poses named in --rows, a cell each, and empty
cells (-) for it to fill.
"""

from __future__ import annotations

import argparse
import fcntl
import importlib
import json
import os
import runpy
import sys
import tempfile
from pathlib import Path

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
# run with -I, which leaves this folder out of the path, and no __pycache__ in it
sys.path.insert(0, str(ROOT / "scripts"))
sys.dont_write_bytecode = True

from battle_cuts import drawn
from battle_cuts.rig import CANVAS, FEET, Pic, empty

OUT = ROOT / "src" / "assets" / "cuts"
PARTS = ROOT / "scripts" / "battle_cuts"
# the cells of a row of a cuts' sheet
ACROSS = 6
# The cuts the game plays (foePoses.ts BETWEEN_POSES and MOVE_POSES, then
# FINE_POSES, half way between two of those), and what a blow, a hurt, a breath
# and a crouch are seen as, with the sheet's own.
ORDER = [
    "idle1",
    "idle3",
    "ready",
    "ready2",
    "draw",
    "coil",
    "push",
    "lunge",
    "swing",
    "follow",
    "recover",
    "settle",
    "gather",
    "uncurl",
    "flung",
    "reel",
    "steady",
    "blink",
    "idle01",
    "idle12",
    "idle23",
    "idle30",
    "ready3",
    "draw2",
    "coil2",
    "swing2",
    "gather2",
    "uncurl2",
    "steady2",
    # a generator's, for the species that have them (battle_cuts/drawn.py)
    "drawA",
    "drawB",
    "dashA",
    "dashB",
    "coilA",
    "coilB",
    "pushA",
    "pushB",
    "lungeA",
    "lungeB",
    "swingA",
    "swingB",
    "attackA",
    "attackB",
    "followA",
    "followB",
    "recoverA",
    "recoverB",
]
PLAYS = {
    "breath": "idle idle01 idle1 idle12 idle2 idle23 idle3 idle30 idle blink idle ready ready3 ready2 ready3",
    "blow": "idle draw drawA drawB draw2 charge coil2 coil dashA dashB coilA coilB push pushA pushB lunge lungeA lungeB swing swingA swingB swing2 attack attackA attackB follow followA followB recover recoverA recoverB settle idle",
    "hurt": "idle hurt flung reel steady steady2 idle gather gather2 gather uncurl uncurl2 idle",
}
# one that beats its wings where it hangs: up, level, down, level
BEATS = ("bat", "wasp", "silverWasp", "frostMoth", "auroraMoth", "wisp")
# ...which does not crouch, one received included (it would hang still in it), and whose strokes have no idle2
NOT_BEATING = {"gather", "uncurl", "gather2", "uncurl2", "idle12", "idle23"}
BEAT = "idle3 idle30 idle idle01 idle1 idle01 idle idle30 idle3 blink idle ready ready3 ready2 ready3"
# The hero's, who faces RIGHT, are others (battleBends.ts HERO_CUTS, BattleScene
# HERO_WIND_UP and HERO_HOME).
HERO_ORDER = [
    "breath",
    "breath2",
    "dip",
    "coil",
    "swing",
    "follow",
    "follow2",
    "settle",
    "flung",
    "steady",
    "breath01",
    "breath12",
    "dip2",
    "coil2",
    "swing2",
    "reach",
    "recoil",
    "steady2",
]
HERO_PLAYS = {
    "breath": "atk0 breath01 breath breath12 breath2 breath12 breath breath01 atk0",
    "punch": "atk0 dip dip2 atk1 coil2 coil run0 run1 swing swing2 atk3 follow atk5 settle atk0",
    "kick": "atk0 dip dip2 atk1 coil run0 swing swing2 atk4 follow2 atk6 settle atk0",
    "cast": "atk0 dip dip2 atk1 reach atk2 recoil atk5 atk6 settle atk0",
    "hurt": "atk0 hurt0 flung hurt3 steady steady2 atk0",
}


def order_of(key: str) -> list[str]:
    if key == "hero":
        return HERO_ORDER
    return [n for n in ORDER if key not in BEATS or n not in NOT_BEATING]


def plays_of(key: str) -> list[str]:
    if key == "hero":
        return list(HERO_PLAYS.values())
    return list(({**PLAYS, "breath": BEAT} if key in BEATS else PLAYS).values())


def packer() -> dict:
    return runpy.run_path(str(ROOT / "scripts" / "pack-sheets.py"), run_name="cuts")


def poses_of(key: str, pack: dict) -> tuple[dict[str, Pic], tuple[int, int]]:
    """The sheet's poses on the canvas (rig.py), and its ratio."""
    spec = pack["PACKED"][key]
    ratio = spec["scale"] if "scale" in spec else (pack["NUM"], pack["DEN"])
    frames = pack["cut_out"](spec, ratio)
    for more in spec.get("more", []):
        frames += pack["cut_out"](more, ratio)
    out = {}
    for p in frames:
        if p["k"] != 1:
            # of a later sheet, at another ratio: brought to the first's size
            pic, k = p["rgba"].copy(), p["k"]
            pic[..., 3] *= p["mask"]
            x = FEET[0] - (p["ax"] - 0.5) * k - 0.5
            y = FEET[1] - (p["ground"] - 0.5) * k - 0.5
            at = np.array([[k, 0, x], [0, k, y]], np.float32)
            out[p["name"]] = drawn.laid(pic, at)
            continue
        ys, xs = np.where(p["mask"])
        x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
        part = p["rgba"][y0:y1, x0:x1].copy()
        part[..., 3] *= p["mask"][y0:y1, x0:x1]
        x, y = FEET[0] + x0 - p["ax"], FEET[1] + y0 - p["ground"]
        pic = empty()
        pic[y : y + y1 - y0, x : x + x1 - x0] = part
        out[p["name"]] = pic
    return out, ratio


def cell_of(pic: Pic, ratio: tuple[int, int], meta: dict, what: str) -> np.ndarray:
    """`pic` as a cell of the foe's sheet: the packer's one resize."""
    n, d = ratio
    cw, ch = meta["cell"]
    w, h = cw * d // n, ch * d // n
    left, top = FEET[0] - w // 2, FEET[1] + meta["foot"] * d // n - h
    solid = pic[..., 3] > 0.5
    ys, xs = np.where(solid)
    if not len(ys):
        sys.exit(f"{what}: nothing drawn")
    out = (
        max(left - xs.min(), 0),
        max(top - ys.min(), 0),
        max(xs.max() + 1 - left - w, 0),
        max(ys.max() + 1 - top - h, 0),
    )
    if any(out):
        print(
            f"  {what}: out of its cell by {out[0]} left, {out[1]} up, {out[2]} right, {out[3]} down (canvas px)"
        )
    full = np.zeros((h, w, 4), np.float32)
    x0, y0, x1, y1 = (
        max(left, 0),
        max(top, 0),
        min(left + w, CANVAS),
        min(top + h, CANVAS),
    )
    full[y0 - top : y1 - top, x0 - left : x1 - left] = pic[y0:y1, x0:x1]
    full[..., :3] *= full[..., 3:]
    small = cv2.resize(full, (cw, ch), interpolation=cv2.INTER_AREA)
    a = small[..., 3:]
    small[..., :3] = np.where(a > 1e-4, small[..., :3] / np.maximum(a, 1e-4), 0)
    cell = (np.clip(small, 0, 1) * 255 + 0.5).astype(np.uint8)
    cell[cell[..., 3] < 16] = 0
    return cell


def on_grey(cell: np.ndarray, k: int) -> np.ndarray:
    a = cell[..., 3:].astype(np.float32) / 255
    flat = (cell[..., 2::-1] * a + 122 * (1 - a)).astype(np.uint8)
    return cv2.resize(flat, None, fx=k, fy=k, interpolation=cv2.INTER_NEAREST)


# the names in a play, BGR: the sheet's own poses, a generator's frames, cuts put together
OWN, NEW, CUT = (255, 255, 255), (110, 255, 90), (60, 230, 255)


def labelled(cell: np.ndarray, name: str, tone: tuple, k: int) -> np.ndarray:
    pic = on_grey(cell, k).copy()
    pic[:, 0] = 90
    cv2.putText(pic, name, (6, 16), 0, 0.5, tone, 1)
    return pic


def debug(
    key: str, own: dict, made: dict, new: set[str], folder: Path, foot: int
) -> None:
    """The plays, a line of so many cells, the names in OWN, NEW and CUT."""
    folder.mkdir(parents=True, exist_ok=True)
    cells = {
        **{k: (v, OWN) for k, v in own.items()},
        **{k: (v, NEW if k in new else CUT) for k, v in made.items()},
    }
    ch, cw = next(iter(own.values())).shape[:2]
    k = 3 if cw <= 200 else 2
    line = 5
    rows = []
    for play in plays_of(key):
        names = [n for n in play.split() if n in cells]
        for i in range(0, len(names), line):
            row = [
                labelled(*(cells[n][0], n), cells[n][1], k) for n in names[i : i + line]
            ]
            row += [np.full((ch * k, cw * k, 3), 60, np.uint8)] * (line - len(row))
            strip = np.hstack(row)
            strip[(ch - foot) * k] = (200, 200, 90)
            rows.append(strip)
    for n in range(0, len(rows), 3):
        cv2.imwrite(
            str(folder / f"{key}-play{n // 3 + 1}.png"), np.vstack(rows[n : n + 3])
        )


def cuts_of(
    key: str, pack: dict, own: dict[str, Pic], ratio: tuple[int, int]
) -> tuple[dict[str, Pic], set[str]]:
    """All of `key`'s cuts on the canvas, and the names of those a generator drew."""
    species = importlib.import_module(f"battle_cuts.{key}")
    made = species.cuts(own)
    new = drawn.cuts(species, pack["load"])
    new |= drawn.cells(species, pack["cut_out"], ratio)
    made |= new
    if hasattr(species, "redrawn"):
        made |= species.redrawn(new, own)
    left_out = getattr(species, "LEFT_OUT", "").split()
    none = [n for n in left_out if n not in made]
    if none:
        sys.exit(f"{key}: LEFT_OUT, but no cut of it: {', '.join(none)}")
    made = {n: pic for n, pic in made.items() if n not in left_out}
    unknown = [n for n in made if n not in order_of(key) or n in own]
    if unknown:
        sys.exit(f"{key}: the sheet's own, or none it has: {', '.join(unknown)}")
    # those with an A or a B are as many as were drawn
    there = {*own, *made, *left_out}
    missing = [n for n in order_of(key) if n not in there and n[-1] not in "AB"]
    if missing:
        sys.exit(f"{key}: not made, nor in its LEFT_OUT: {', '.join(missing)}")
    return made, set(new)


def swapped(path: Path, data: bytes) -> None:
    """`path` written whole: the dev server may read it at any time."""
    part = path.with_name(f".{path.name}.{os.getpid()}")
    part.write_bytes(data)
    part.replace(path)


def make(key: str, pack: dict, sheets: dict, folder: Path | None) -> list[str]:
    own, ratio = poses_of(key, pack)
    meta = sheets[key]
    made, new = cuts_of(key, pack, own, ratio)
    names = [n for n in order_of(key) if n in made]
    cells = {n: cell_of(made[n], ratio, meta, f"{key} {n}") for n in names}
    poses = {n: cell_of(p, ratio, meta, f"{key} {n}") for n, p in own.items()}
    cw, ch = meta["cell"]
    ground = ch - meta["foot"]

    def span(cell: np.ndarray) -> tuple[int, int]:
        rows = np.where((cell[..., 3] >= 128).any(axis=1))[0]
        return ground - int(rows.min()), int(rows.max()) + 1 - ground

    tops = {n: span(c) for n, c in {**poses, **cells}.items()}
    for n in names:
        if tops[n][1]:
            print(
                f"  {key} {n}: its lowest row is {tops[n][1]:+d}px from the ground line"
            )
    if "coil" in tops and "charge" in tops and tops["coil"][0] > tops["charge"][0]:
        print(
            f"  {key} coil: {tops['coil'][0]}px tall, over charge's {tops['charge'][0]}"
        )
    sheet = np.zeros((-(-len(names) // ACROSS) * ch, ACROSS * cw, 4), np.uint8)
    for i, n in enumerate(names):
        r, c = divmod(i, ACROSS)
        sheet[r * ch : (r + 1) * ch, c * cw : (c + 1) * cw] = cells[n]
    OUT.mkdir(parents=True, exist_ok=True)
    path = OUT / f"{key}.png"
    png = cv2.imencode(
        ".png", sheet[..., [2, 1, 0, 3]], [cv2.IMWRITE_PNG_COMPRESSION, 9]
    )[1]
    swapped(path, png.tobytes())
    print(f"{key}: {len(names)} cuts of {cw}x{ch}, {len(png) // 1024} KB")
    if folder:
        debug(key, poses, cells, new, folder, meta["foot"])
    return names


def grid(key: str, pack: dict, folder: Path) -> None:
    """Each pose twice its size, a line every 20 px of the canvas and a yellow one every 100."""
    folder.mkdir(parents=True, exist_ok=True)
    own, ratio = poses_of(key, pack)
    species = importlib.import_module(f"battle_cuts.{key}")
    own |= drawn.cells(species, pack["cut_out"], ratio)
    some = np.max([p[..., 3] for p in own.values()], axis=0) > 0.5
    ys, xs = np.where(some)
    x0, x1 = xs.min() // 20 * 20, (xs.max() // 20 + 1) * 20
    y0, y1 = ys.min() // 20 * 20, (ys.max() // 20 + 1) * 20
    k = 2
    for name, pic in own.items():
        part = (pic[y0:y1, x0:x1] * 255).astype(np.uint8)
        shot = on_grey(part, k).copy()
        for at, end, axis in ((x0, x1, 1), (y0, y1, 0)):
            for p in range(at, end, 20):
                tone = (0, 255, 255) if p % 100 == 0 else (185, 185, 185)
                a = (p - at) * k
                ends = (
                    ((a, 0), (a, shot.shape[0]))
                    if axis
                    else ((0, a), (shot.shape[1], a))
                )
                cv2.line(shot, *ends, tone, 1)
                where = (a + 1, 11) if axis else (1, a + 11)
                cv2.putText(shot, str(p), where, 0, 0.36, (255, 255, 255), 1)
        cv2.imwrite(str(folder / f"{key}-{name}.png"), shot)


def gaps(key: str, pack: dict, out: Path, rows: str, zoom: float, back: str) -> None:
    """A sheet of `key`'s with cells left empty, for a generator to fill (battle_cuts/drawn.py)."""
    own, ratio = poses_of(key, pack)
    made, _ = cuts_of(key, pack, own, ratio)
    there = {**own, **made}
    asked = [r.split() for r in rows.split("/")]
    none = [n for row in asked for n in row if n != "-" and n not in there]
    if none:
        sys.exit(f"{key}: no pose or cut of it: {', '.join(none)}")
    cv2.imwrite(str(out), drawn.gaps(there, asked, zoom, back))


def main() -> None:
    ask = argparse.ArgumentParser()
    ask.add_argument("keys", nargs="*")
    ask.add_argument("--debug", type=Path)
    ask.add_argument("--grid", type=Path)
    # one key: "draw - - draw2/swing - - swing2" into the picture --gaps, at --zoom
    ask.add_argument("--gaps", type=Path)
    ask.add_argument("--rows", default="draw - - draw2/swing - - swing2")
    ask.add_argument("--zoom", type=float, default=0.68)
    ask.add_argument("--back", choices=drawn.BACKS, default="blue")
    args = ask.parse_args()
    pack = packer()
    if args.gaps:
        gaps(args.keys[0], pack, args.gaps, args.rows, args.zoom, args.back)
        return
    if args.grid:
        for key in args.keys:
            grid(key, pack, args.grid)
        return
    there = sorted(p.stem for p in PARTS.glob("*.py") if p.stem in pack["PACKED"])
    unknown = [k for k in args.keys if k not in there]
    if unknown:
        sys.exit(f"no battle_cuts/{', '.join(unknown)}.py")
    sheets = json.loads((ROOT / "src/assets/sheets/sheets.json").read_text())
    fresh = {k: make(k, pack, sheets, args.debug) for k in args.keys or there}
    # one run at a time reads, merges and writes the json: others keep their keys
    path = OUT / "cuts.json"
    lock = Path(tempfile.gettempdir()) / "magic-world-battle-cuts.lock"
    with lock.open("a") as held:
        fcntl.flock(held, fcntl.LOCK_EX)
        old = json.loads(path.read_text()) if path.exists() else {}
        kept = {k: fresh.get(k, old.get(k)) for k in there if k in fresh or k in old}
        lines = [
            f"  {json.dumps(k)}: {json.dumps(' '.join(v) if isinstance(v, list) else v)}"
            for k, v in kept.items()
        ]
        swapped(path, ("{\n" + ",\n".join(lines) + "\n}\n").encode())


if __name__ == "__main__":
    main()
