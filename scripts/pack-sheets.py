#!/usr/bin/env python3
"""Packs the supplied sprite sheets into the textures the game loads.

    python3 scripts/pack-sheets.py [--debug DIR]

art-src/sheets/<name>.png  the sheets as they were handed over, never edited
src/assets/sheets/<key>.png  every frame of one, in cells of one size
src/assets/sheets/sheets.json  the cells and the frames' names (src/sheets.ts)

Nothing of a picture is redrawn: no grid, no palette, no frame left out. A
frame is cut out, its background keyed away, set on its feet in a cell and
resized once (SCALE, an area filter), every colour kept.

Needs numpy and opencv-python.
"""

from __future__ import annotations

import json
import shutil
import subprocess
import sys
from math import gcd, lcm
from pathlib import Path

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "art-src" / "sheets"
OUT = ROOT / "src" / "assets" / "sheets"

# Screen pixels to a sheet pixel, one ratio for every sheet so the fighters
# keep the sizes the sheets give them beside each other, but the TROLL
# KING's in battle (TROLL_BATTLE). 5/8: the others' tallest poses, as their
# breathing (4px), a CHG's throb (x1.08), an enrage's (x1.15) and a blow's
# PARRY cue (drawn up x1.1, leant back: TROLL_BATTLE) lift them, stay under
# the battle's stat windows (to y 202 with their rims) from the ground line
# (y 456), the closest the FLAME DRAKE's rage (206 at the cue, 212 at its
# throb), but for the MOSS GOLEM's raised fists at its cue: 200.9, a pixel
# into the rim.
NUM, DEN = 5, 8
# The TROLL KING's battle frames, 14% smaller than the others' ratio: at 5/8
# its raised club (charge, 430 sheet px over its feet) went 38px over y 202
# at its blow's PARRY cue (BattleScene enemyLunge: drawn up x1.1 about its
# feet and leant 14 degrees back), 30 at a CHG's throb, 20 at an enrage's
# (rage), and 10 in the dash, there under the ATB window. The largest ratio
# under 5/8 whose cells keep CELL_STEP that has it clear of y 202 in every
# one, its breath at its highest: the cue's 203.4 the closest (a CHG's 210,
# an enrage's 218, the dash's 228), where 5/9 left the cue at 196.
TROLL_BATTLE = (20, 37)
# The SLIME's and the GOBLIN's battle frames, a ratio each: the two sheets are
# not drawn to one size (the SLIME stands 220 sheet px tall, the GOBLIN 269)
# and the 32-cell grids they stand in for were both 88px tall in battle. Each
# to 1.18-1.19 times that, as the five sheets before them came out at
# 1.15-1.2 times theirs: the SLIME 105px tall and 115 wide (its grid 88 and
# 112), the GOBLIN 104 and 110 with its club (88 and 84), beside the hero's
# 140 and the KING SLIME's 176. A ratio is 20/n here: a cell's sides are
# CELL_STEP's and whole sheet px (42 and 52 a step). The steps either side:
# the SLIME at 1/2 is 110px and 119 wide, the biggest thing in a pack and
# 11px into each neighbour in a pack of five (FOE_XS, 108px apart; 7 at this,
# the grid's 4), and at 5/11 100px, under the GOBLIN; the GOBLIN at 2/5 is
# 108px (1.23) and at 10/27 100. Their outlines come out 6.7 and 4.6px
# (14 and 12 sheet px), between the hero's 4.4 and the KING SLIME's 9.4.
# The tallest either gets is the GOBLIN's raised club in its blow's cue
# (BattleScene FOE_REAR_SHAPE): 339 sheet px, 130px, 143 as it rears, its top
# at y 309, under the foe window (to y 202) and the tail of a two-row speech
# bubble over its head (to y 296; on touch, y 322, it brushes it for the
# cue). In a pack the club crosses its own plate (y 318..342) for that cue.
# Both sheets `despill`: of the texels within two of the empty, 2522 of the
# SLIME's 7600 kept its magenta by over 0.1 (a purple rim about its black
# outline on every backdrop, plainest in the cave) and 5411 of the GOBLIN's
# 10946 its blue (a blue rim in the cave, where it is met); 2 and 447 with
# it. The GOBLIN's 447 are its own outline, drawn a navy next to black
# (1, 1, 20): the outer two sheet px of it go to black, and nothing else of
# it changes (no opaque texel of its body's colours by over 4 levels of 255,
# none of the fill of its hurt's pale blue ticks at all).
SLIME_BATTLE = (10, 21)
GOBLIN_BATTLE = (5, 13)
# a cell's sides in screen px: whole sheet px at NUM/DEN (5), and the halves
# and quarters the battle reads (sheets.ts: 4)
CELL_STEP = 20
# sheet px of empty margin round the tallest and widest frame
PAD = 6

BOSS = ["idle", "idle2", "charge", "attack", "hurt", "rage", "side", "back"]
HERO = (
    [f"down{i}" for i in range(4)]
    + [f"up{i}" for i in range(3)]
    + [f"run{i}" for i in range(7)]
    + [f"atk{i}" for i in range(7)]
    + [f"hurt{i}" for i in range(4)]
    + [f"ko{i}" for i in range(3)]
)

# The hero on a map: a field sprite is drawn a texel a screen pixel, and at
# 5/16 the hero stands as tall as the townsfolk. Its feet 30px under the
# cell's middle, where the maps' hero has them (its shadow, its body).
FIELD = (
    [f"down{i}" for i in range(4)]
    + [f"up{i}" for i in range(3)]
    + [f"run{i}" for i in range(7)]
    + ["atk0"]
)
# The map hero's walks toward the camera and away from it (sheets.ts
# FIELD_WALKS), a sheet of their own: a row each, a stand and four steps
# (hero.png's barely move the legs). Its hero is drawn 1.56 times the size of
# hero.png's (the stands 356 and 354 sheet px tall where that one's are 228
# and 232, the outline 8-9 px thick for 5-6; laid over each other the stands'
# outlines agree best at 0.65), so it packs at 1/5 where "heroField" is at
# 5/16: the stands 71px tall on a map in both, the outline 1.7px. Every frame
# centred on its whole body (`flat`): the feet of a walk seen from the front
# step to either side of it, and set on them the head went 8px from side to
# side on a map, where on the body's box it keeps within 1px. A row's frames
# on one ground line: a foot lifted toward the camera hangs under it.
WALK = [f"down{i}" for i in range(5)] + [f"up{i}" for i in range(5)]

# key: the file, its frames across and down, their names in reading order.
# `ground: "row"`: the frames of a row of the sheet share a ground line (a
# leap leaves it, a run's passing frame too); without it every frame stands
# on its own lowest row. `own`: frames on their own lowest row all the same
# (lying down). `flat`: frames centred on their whole body, not their feet.
# `scale` and `step`: screen px to a sheet px and what a cell's sides are
# multiples of, where not NUM/DEN and CELL_STEP. `only`: the frames packed.
# `feet`: the feet line this many px under the cell's middle.
# `despill`: the background's colour taken out of the figures' rim too
# (load()): True, or a share of it (0..1).
SHEETS: dict[str, dict] = {
    "hero": {
        "file": "hero.png",
        "cols": 7,
        "rows": 4,
        "names": HERO,
        "ground": "row",
        "own": ["ko0", "ko1", "ko2"],
        "flat": ["ko0", "ko1", "ko2"],
    },
    "heroField": {
        "file": "hero.png",
        "cols": 7,
        "rows": 4,
        "names": HERO,
        "ground": "row",
        "own": ["ko0", "ko1", "ko2"],
        "flat": ["ko0", "ko1", "ko2"],
        "scale": (5, 16),
        "step": 10,
        "only": FIELD,
        "feet": 30,
    },
    "heroWalk": {
        "file": "hero-walk.png",
        "cols": 5,
        "rows": 2,
        "names": WALK,
        "ground": "row",
        "flat": WALK,
        "scale": (1, 5),
        "step": 10,
        "feet": 30,
        "despill": True,
    },
    "king": {
        "file": "king-slime.png",
        "cols": 4,
        "rows": 2,
        "names": BOSS,
        "flat": BOSS,
    },
    "troll": {
        "file": "troll-king.png",
        "cols": 4,
        "rows": 2,
        "names": BOSS,
        "scale": TROLL_BATTLE,
    },
    "mossGolem": {"file": "moss-golem.png", "cols": 4, "rows": 2, "names": BOSS},
    "flameDrake": {"file": "flame-drake.png", "cols": 4, "rows": 2, "names": BOSS},
    "slime": {
        "file": "slime.png",
        "cols": 4,
        "rows": 2,
        "names": BOSS,
        "scale": SLIME_BATTLE,
        "despill": True,
    },
    "goblin": {
        "file": "goblin.png",
        "cols": 4,
        "rows": 2,
        "names": BOSS,
        "scale": GOBLIN_BATTLE,
        "despill": True,
    },
}

# A boss roaming a map (src/sheetMonsters.ts): its front, side and back at the
# map hero's 5/16, so the two stand as the sheets draw them beside each other
# (as the battle has them at 5/8): 88-112px tall, where the 48-cell grids it
# stands in for were 82-86. Its feet 50px under the cell's middle, where the
# grids' (96px, their feet on the bottom row) were within 2px: the hit box
# (sceneCommon addRoamer) is set about that middle. A multiple of 5, as a
# cell's every side at 5/16 must be whole sheet px.
BOSS_FIELD = ["idle", "side", "back"]
# Its bestiary icon (ui/BestiaryUI.ts): the idle at 1/8, centred on its body,
# 38-48px a side: no more than the grids' 96px at the panel's half (48px).
BOSS_ICON = ["idle"]
for _boss in ("king", "troll", "mossGolem", "flameDrake"):
    SHEETS[f"{_boss}Field"] = {
        **SHEETS[_boss],
        "scale": (5, 16),
        "step": 10,
        "only": BOSS_FIELD,
        "feet": 50,
    }
    SHEETS[f"{_boss}Icon"] = {
        **SHEETS[_boss],
        "flat": BOSS,
        "scale": (1, 8),
        "step": 2,
        "only": BOSS_ICON,
    }

# An ordinary monster roaming a map and in the bestiary (src/sheetMonsters.ts),
# from the sheet the battle packs above. On a map at half its battle ratio,
# whatever that is set to (as the hero and the bosses are 5/8 in battle and
# 5/16 on a map), so the maps keep the sizes the battle gives them beside
# each other. Its feet about this many px under the cell's middle, where the
# 32-cell grid it stands in for (64px) had its own: the hit box (sceneCommon
# addRoamer) is set about that middle, and the "!" of one that has seen the
# hero stands 40px over it. The SLIME's as its grid's, on the bottom row;
# the GOBLIN's 4px under its grid's (24), which keeps the sheet's taller back
# as far under the "!" as the grid's head was.
MONSTER_FEET = {"slime": 32, "goblin": 28}


def off_battle(monster: str, feet: int) -> dict[str, dict]:
    """The map and bestiary sheets of an ordinary monster, by its battle sheet's ratio."""
    num, den = SHEETS[monster].get("scale", (NUM, DEN))
    g = gcd(num, den * 2)
    num, den = num // g, den * 2 // g
    return {
        f"{monster}Field": {
            **SHEETS[monster],
            "scale": (num, den),
            # a cell's sides even, and whole sheet px at the ratio
            "step": lcm(2, num),
            "only": BOSS_FIELD,
            # the nearest that leaves the feet line on a whole sheet px too
            "feet": round(feet / num) * num,
        },
        # Its bestiary icon, centred on its body: its map picture's half, as
        # the grids' icons are (BestiaryUI ICON_SCALE), to the nearest 1/n,
        # which packs a cell tight about it whatever the battle's ratio (at
        # 5/42 a cell's sides were multiples of 10 and the icon sat 3px over
        # its middle)
        f"{monster}Icon": {
            **SHEETS[monster],
            "flat": BOSS,
            "scale": (1, round(den * 2 / num)),
            "step": 2,
            "only": BOSS_ICON,
        },
    }


for _monster, _feet in MONSTER_FEET.items():
    SHEETS.update(off_battle(_monster, _feet))


def load(path: Path, despill: float = 0) -> np.ndarray:
    """The sheet as float RGBA (0..1), its flat background keyed out where it
    has no alpha of its own, and with `despill` (a sheet's option: all of it
    at 1, or a share) the background's colour taken out of the rim it left."""
    bgra = cv2.imread(str(path), cv2.IMREAD_UNCHANGED)
    if bgra is None:
        sys.exit(f"cannot read {path}")
    if bgra.shape[2] == 3:
        bgra = np.dstack([bgra, np.full(bgra.shape[:2], 255, np.uint8)])
    rgba = bgra[..., [2, 1, 0, 3]].astype(np.float32) / 255
    if rgba[..., 3].min() < 1:
        return rgba
    rgb = rgba[..., :3]
    bg = np.median(rgb[:16, :16].reshape(-1, 3), axis=0)
    dist = np.sqrt(((rgb - bg) ** 2).sum(axis=2))
    # out under LO, in over HI (0..1 RGB distance): the generators' flat
    # colour wanders by a few levels, a figure's edge blends into it
    lo, hi = 0.24, 0.5
    alpha = np.clip((dist - lo) / (hi - lo), 0, 1)
    # the background's share taken back out of a blended edge
    a = np.maximum(alpha, 1e-3)[..., None]
    rgb = np.clip((rgb - (1 - a) * bg) / a, 0, 1)
    # The px of an outline that blended with the background keep some of its
    # colour: the key takes a px for whole at HI, well before it is. On the
    # walk sheet's green 8249 opaque px had green over red and blue by more
    # than 0.1, every one within two px of the empty, and 711 texels of the
    # packed sheet (3%) kept a green rim, which showed on snow. So within
    # two px of the empty the background's high channels (green; red and
    # blue of a magenta) come down by what the lower of them has over the
    # highest of the others, which is no colour an outline has of its own.
    # Asked for a sheet (`despill`): the rim of a figure that is the
    # background's hue itself (a navy outline on blue) would grey with it.
    key = bg > (bg.max() + bg.min()) / 2
    if despill and key.any() and not key.all():
        empty = (alpha < 0.5).astype(np.uint8)
        rim = cv2.dilate(empty, np.ones((3, 3), np.uint8), iterations=2) > 0
        spill = rgb[..., key].min(axis=2) - rgb[..., ~key].max(axis=2)
        rgb[..., key] -= (float(despill) * np.maximum(spill, 0) * rim)[..., None]
    return np.dstack([rgb, alpha])


def frames_of(rgba: np.ndarray, count: int, cols: int) -> list[np.ndarray]:
    """A mask a frame, in reading order: the `count` largest bodies, each with the specks next to it (a hurt's ticks, a splash)."""
    solid = (rgba[..., 3] >= 0.5).astype(np.uint8)
    joined = cv2.dilate(solid, np.ones((7, 7), np.uint8))
    n, labels, stats, centroids = cv2.connectedComponentsWithStats(
        joined, connectivity=8
    )
    order = sorted(range(1, n), key=lambda i: -stats[i, cv2.CC_STAT_AREA])
    mains, specks = order[:count], order[count:]
    if len(mains) < count:
        sys.exit(f"found {len(mains)} figures, expected {count}: two of them touch")

    def box(i: int) -> tuple[int, int, int, int]:
        x, y, w, h = (
            int(stats[i, k])
            for k in (
                cv2.CC_STAT_LEFT,
                cv2.CC_STAT_TOP,
                cv2.CC_STAT_WIDTH,
                cv2.CC_STAT_HEIGHT,
            )
        )
        return x, y, x + w, y + h

    def gap(a: tuple[int, int, int, int], b: tuple[int, int, int, int]) -> float:
        dx = max(a[0] - b[2], b[0] - a[2], 0)
        dy = max(a[1] - b[3], b[1] - a[3], 0)
        return float(np.hypot(dx, dy))

    owner = {i: [i] for i in mains}
    for s in specks:
        if stats[s, cv2.CC_STAT_AREA] < 40:
            continue
        near = min(mains, key=lambda m: gap(box(s), box(m)))
        if gap(box(s), box(near)) <= 48:
            owner[near].append(s)
    # rows by height on the sheet, then left to right
    by_y = sorted(mains, key=lambda i: centroids[i][1])
    ordered: list[int] = []
    for r in range(0, count, cols):
        ordered += sorted(by_y[r : r + cols], key=lambda i: centroids[i][0])
    return [np.isin(labels, owner[i]) & (rgba[..., 3] > 0) for i in ordered]


def pack(key: str, spec: dict, debug: Path | None) -> dict:
    rgba = load(SRC / spec["file"], spec.get("despill", 0))
    names: list[str] = spec["names"]
    cols: int = spec["cols"]
    masks = frames_of(rgba, len(names), cols)
    solid = rgba[..., 3] >= 0.5

    boxes = []
    for m in masks:
        ys, xs = np.where(m & solid)
        boxes.append(
            (int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1)
        )
    height = float(np.median([b[3] - b[1] for b in boxes]))

    placed = []
    for i, (name, m, b) in enumerate(zip(names, masks, boxes)):
        row = range(i - i % cols, min(len(names), i - i % cols + cols))
        shared = spec.get("ground") == "row" and name not in spec.get("own", [])
        ground = (
            int(
                np.median(
                    [boxes[k][3] for k in row if names[k] not in spec.get("own", [])]
                )
            )
            if shared
            else b[3]
        )
        body = m & solid
        if name in spec.get("flat", []):
            ax = (b[0] + b[2]) / 2
        else:
            # the feet: what stands in the lowest eighth of a figure's height
            band = body[
                max(b[1], min(ground, b[3]) - int(height * 0.125)) : min(ground, b[3])
            ]
            xs = np.where(band)[1]
            ax = float(xs.min() + xs.max() + 1) / 2 if len(xs) else (b[0] + b[2]) / 2
        placed.append(
            {"name": name, "mask": m, "box": b, "ground": ground, "ax": round(ax)}
        )

    if "only" in spec:
        placed = [p for p in placed if p["name"] in spec["only"]]
    num, den = spec.get("scale", (NUM, DEN))
    step = spec.get("step", CELL_STEP)
    half = max(max(p["ax"] - p["box"][0], p["box"][2] - p["ax"]) for p in placed) + PAD
    up = max(p["ground"] - p["box"][1] for p in placed) + PAD
    down = max(max(p["box"][3] - p["ground"], 0) for p in placed) + PAD

    def cell(px: float) -> int:
        return int(np.ceil(px * num / den / step) * step)

    cw = cell(2 * half)
    if "feet" in spec:
        # the feet line that far under the middle: the taller half twice
        feet = spec["feet"]
        ch = 2 * max(cell(up) - feet, feet + cell(down))
        ch = int(np.ceil(ch / step) * step)
        foot = ch // 2 - feet
    else:
        # the empty rows under the feet, whole body cells of the battle's
        foot = cell(down)
        ch = cell(up) + foot
    # the cell in sheet px, the feet's middle on its centre column
    sw, sh = cw * den // num, ch * den // num
    ground_src = sh - foot * den // num
    if sw * num != cw * den or sh * num != ch * den or (foot * den) % num:
        sys.exit(f"{key}: a {cw}x{ch} cell is not whole sheet px at {num}/{den}")

    per_row = 8
    rows = -(-len(placed) // per_row)
    sheet = np.zeros((rows * ch, per_row * cw, 4), np.float32)
    for i, p in enumerate(placed):
        src = np.zeros((sh, sw, 4), np.float32)
        x0, y0, x1, y1 = p["box"]
        # every texel of the frame that is its own (soft edges included)
        ys, xs = np.where(p["mask"])
        x0, x1, y0, y1 = (
            int(xs.min()),
            int(xs.max()) + 1,
            int(ys.min()),
            int(ys.max()) + 1,
        )
        cut = rgba[y0:y1, x0:x1].copy()
        cut[..., 3] *= p["mask"][y0:y1, x0:x1]
        dx, dy = sw // 2 - (p["ax"] - x0), ground_src - (p["ground"] - y0)
        if dx < 0 or dy < 0 or dx + cut.shape[1] > sw or dy + cut.shape[0] > sh:
            sys.exit(f"{key} {p['name']} does not fit its cell")
        src[dy : dy + cut.shape[0], dx : dx + cut.shape[1]] = cut
        # resized with its colours weighted by their alpha, so an edge takes
        # no colour from the empty texels beside it
        pre = src.copy()
        pre[..., :3] *= pre[..., 3:4]
        small = cv2.resize(pre, (cw, ch), interpolation=cv2.INTER_AREA)
        a = small[..., 3:4]
        small[..., :3] = np.where(a > 1e-4, small[..., :3] / np.maximum(a, 1e-4), 0)
        r, c = divmod(i, per_row)
        sheet[r * ch : (r + 1) * ch, c * cw : (c + 1) * cw] = small

    out = (np.clip(sheet, 0, 1) * 255 + 0.5).astype(np.uint8)
    # nothing under a sixteenth: the resize's faintest fringe would count as body
    out[out[..., 3] < 16] = 0
    OUT.mkdir(parents=True, exist_ok=True)
    cv2.imwrite(
        str(OUT / f"{key}.png"),
        out[..., [2, 1, 0, 3]],
        [cv2.IMWRITE_PNG_COMPRESSION, 9],
    )
    if debug:
        debug.mkdir(parents=True, exist_ok=True)
        # the frames one over another, to see what moves and what should not
        onion = np.zeros((ch, cw, 4), np.float32)
        for i in range(len(placed)):
            r, c = divmod(i, per_row)
            onion += out[r * ch : (r + 1) * ch, c * cw : (c + 1) * cw].astype(
                np.float32
            ) / len(placed)
        back = np.full((ch, cw, 3), 90, np.float32)
        a = onion[..., 3:4] / 255 * min(len(placed), 3)
        a = np.clip(a, 0, 1)
        img = (
            back * (1 - a)
            + onion[..., :3]
            * len(placed)
            / np.maximum(onion[..., 3:4] / 255 * len(placed), 1)
            * a
        )
        img[ch - foot] = (255, 255, 0)
        img[:, cw // 2] = (0, 255, 255)
        cv2.imwrite(str(debug / f"{key}-onion.png"), img[..., ::-1].astype(np.uint8))
        flat = out.astype(np.float32)
        a = flat[..., 3:4] / 255
        over = np.array([97, 168, 122], np.float32) * (1 - a) + flat[..., :3] * a
        cv2.imwrite(str(debug / f"{key}-over.png"), over[..., ::-1].astype(np.uint8))
    print(
        f"{key}: {len(placed)} frames, cell {cw}x{ch}, feet {foot}px over the cell's bottom, {(OUT / (key + '.png')).stat().st_size // 1024} KB"
    )
    return {
        "cell": [cw, ch],
        "foot": foot,
        "cols": per_row,
        "frames": [p["name"] for p in placed],
    }


def main() -> None:
    debug = (
        Path(sys.argv[sys.argv.index("--debug") + 1]) if "--debug" in sys.argv else None
    )
    meta = {key: pack(key, spec, debug) for key, spec in SHEETS.items()}
    path = OUT / "sheets.json"
    path.write_text(json.dumps(meta, indent=2) + "\n")
    # as the repository's formatter lays JSON out (biome checks src/)
    if shutil.which("bunx"):
        subprocess.run(
            ["bunx", "biome", "format", "--write", str(path)],
            cwd=ROOT,
            check=False,
            capture_output=True,
        )


if __name__ == "__main__":
    main()
