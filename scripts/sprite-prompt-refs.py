#!/usr/bin/env python3
"""Makes the pictures the cards of the sprite prompt pack attach
(docs/sprite-prompts/refs/). A card has two: IMAGE 1, the design, and IMAGE 2, a
dummy that shows the poses. A foe's battle card has one, its own poses.

They are kept while their card is one to draw and no longer: any other card has
the command that makes its own again (cards.js there). The fill-<id>.png are
kept until the battle sheets are in the game, as they cover the star on those
(received.md).

    ~/.local/share/mise/installs/python/3.14/bin/python3 -I scripts/sprite-prompt-refs.py
    ... scripts/sprite-prompt-refs.py --only gait-goblin,foe-goblin

The designs, cut here from the received sheets (art-src/sheets, read only), large
and on the card's own background, each px of the sheet a whole number of times
its size so that nothing is blurred:

hero-design.png  the hero from the front, from behind and from the side, from
    its battle sheet. That sheet attached whole would lend the walk its steps,
    the same foot in front in all four, and the walk sheet its second step
    toward the camera, the first with the body turned (hero-walk-sheet.py).
<who>-design.png  a villager's three stands, from its walk sheet; the side is
    the row the game packs (pack-sheets.py `only`: the other came in profile or
    at another height)
npc-<id>-design.png  an NPC's stand alone, from its row of four. The row has no
    side and no back view, and attached whole it would lend the walk its raised
    hand.
foe-<id>.png  a foe's `idle` (it stands seen from the side) and its `back`. Its
    `side` is one frozen step and would be a model for every step, so it is
    left out.

A foe's battle sheets to be filled in:

fill-<id>.png  the six poses the game has, each in its cell of the 4x3, and six
    empty cells (prompt_guides/fill.py). The GOBLIN has none: its sheet is in
    the game. Twelve battle sheets asked with a dummy came like the dummy, plain
    in the face and thin in the outline.
motion-<id>.png  three movements between poses it has by then, those that came
    on that sheet among them, the two frames between each pair empty
    (prompt_guides/motion.py)

The pose guides, drawn by scripts/prompt_guides/ (base.py: how), a grey dummy on
the sheets' own layout, its left limbs blue and its right limbs orange, as tall
as the card asks its figure to be:

walk-guide.png, walk-guide-<id>.png  the people's walks (people.py)
way-<id>-<way>.png  one way of that movement alone, on larger cells: a foe's
    (WAYS), with foe-<id>-<way>.png, the design seen that way, and a person's
    (people_ways.py), with a villager's way-<who>-<way>-design.png
gait-<id>.png  a foe's movement on its map sheet, a dummy of the foe's own build
    (biped.py, quadruped.py, spider.py, jelly.py, wings.py, flame.py: by body)
battle-goblin.png  the twelve frames of the GOBLIN's battle sheet, the same dummy
    (battle.py: how; battle_biped.py). The other foes' cards attach fill-<id>.png.
stand-guide-<id>.png  a standing NPC's sheet (stand.py)
hero-battle-guide.png  the hero's battle sheet (hero_battle.py)

Why pictures and not words alone. The first four walk sheets were asked in words
which foot leads in which column, and none of their eight rows seen from the
front or the back came as a step with one foot and then the same with the
other: one foot led both steps, and the first came near the stand again. A
generator follows an attached sheet's layout closely, so the guide shows the
steps on that layout. It takes the dummy's build with them (the first GOBLIN's
map sheet came as slim as the one dummy all foes on two legs had), so each foe
has its own. For the same reason a received sheet is not attached whole: its
wrong steps would be a model too. The design comes from IMAGE 1 alone, the size
and the place of every row from the guide.

A picture that is kept is out of date when a walk, foe or NPC sheet is received
again (the designs are cut from it), a card's background (FOES, NPCS, WALKERS) or
height (prompt_guides/base.py TALLS) changes, or a pose does. The guides' poses
and the cards' words for them go together: walk.js WALK_ROWS,
cards/gaits/<body>.js, the GOBLIN's battle columns in monsters.js. A battle sheet that is received again
changes its fill-<id>.png, and the words for it (`fill` in monsters.js, bosses.js
and variants.js) and its MENDS (prompt_guides/fill.py) are read off that picture,
and its motion-<id>.png, with the words of cards/betweens/.

Needs numpy and opencv-python.
"""

from __future__ import annotations

import argparse
import functools
import importlib
import importlib.util
import sys
from collections.abc import Callable
from pathlib import Path
from types import ModuleType
from typing import Any

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
# run with -I, which leaves this folder out of the path, and no __pycache__ in it
sys.path.insert(0, str(ROOT / "scripts"))
sys.dont_write_bytecode = True

from prompt_guides.base import HEIGHT, WIDTH

OUT = ROOT / "docs" / "sprite-prompts" / "refs"

GREEN, BLUE, MAGENTA = "#00FF00", "#0000FF", "#FF00FF"
# the villagers, by the backgrounds of their cards (cards/walk.js `bg`), whose
# walk sheets are pack-sheets.py `<who>Walk`
WALKERS = {"farmer": MAGENTA, "fisher": GREEN, "traveler": GREEN}
# the NPCs who walk (pack-sheets.py `<id>Npc`), by the background their cards ask
# for (cards/npcs.js `bg`), which is not always the one their sheets came on
NPCS = {
    "elder": GREEN,
    "shop": GREEN,
    "guard": GREEN,
    "hunter": MAGENTA,
    "gambler": GREEN,
    "arena": GREEN,
    "blacksmith": GREEN,
    "peddler": GREEN,
}
# What the backgrounds left in the people's stands (x, y, width and height in
# sheet px), which drawn large would pass for the design: a dark blob between the
# GUARD's spear and his belt and one behind the FISHER's trousers, taken out, and
# pink slivers in the GAMBLER's and the PEDDLER's hair, painted over with the
# hair round them.
BLOB = {"guardNpc": (133, 537, 18, 32), "fisherWalk": (81, 684, 6, 15)}
SLIVERS = {
    "gambler": [(123, 430, 12, 38), (94, 516, 8, 11), (371, 522, 13, 34)],
    "peddler": [(123, 369, 8, 11)],
}

# ---- the designs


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
    """pack-sheets.py: its table of the sheets, how it keys a sheet's background
    away and finds its frames."""
    return script("pack-sheets")


def sheet_of(pack: ModuleType, key: str) -> dict[str, Any]:
    """A sheet's entry in the packer's table; a villager's or an NPC's with the
    sheet it was first handed over on, which its design is of: the game packs one
    put together from the walks and stands drawn after it."""
    spec: dict[str, Any] = pack.SHEETS[key]
    who = key.removesuffix("Walk").removesuffix("Npc")
    if who in WALKERS:
        return {**spec, "file": f"{who}-walk.png", "names": pack.WALK}
    if who in NPCS:
        names = ["idle", "idle2", "blink", "talk"]
        return {**spec, "file": f"npc-{who}.png", "cols": 4, "names": names}
    return spec


def opened(pack: ModuleType, key: str) -> np.ndarray:
    """A sheet as the packer reads it, RGBA 0..1 with its background (and what
    is left of it: BLOB) clear."""
    spec = sheet_of(pack, key)
    rgba = pack.load(
        pack.SRC / spec["file"],
        spec.get("despill", 0),
        KEY_HUE.get(key, spec.get("key_hue", 0)),
        spec.get("refill", 0),
    )
    if key in BLOB:
        x, y, wide, high = BLOB[key]
        rgba[y : y + high, x : x + wide, 3] = 0
    return rgba


def figures(
    pack: ModuleType, key: str, frames: list[str], stuck: tuple[int, int] | None
) -> list[np.ndarray]:
    """Those frames of a sheet, each cut to its figure (`alone`)."""
    spec = sheet_of(pack, key)
    names: list[str] = spec["names"]
    rgba = opened(pack, key)
    masks = pack.frames_of(rgba, len(names), spec["cols"])
    return [alone(rgba, masks[names.index(name)], stuck) for name in frames]


def shown(cuts: list[np.ndarray], colour: str) -> np.ndarray:
    """A design: the figures side by side on one line in the middle of the
    canvas, as far from each other as from its edges, at twice their size, or
    at their own where that leaves less than 24 px (the BAT's wings leave 30)."""
    wide, high = sum(cut.shape[1] for cut in cuts), max(cut.shape[0] for cut in cuts)
    gaps = len(cuts) + 1
    fits = 2 * wide + gaps * 24 <= WIDTH and 2 * high + 2 * 24 <= HEIGHT
    times = 2 if fits else 1
    gap, line = (WIDTH - times * wide) / gaps, (HEIGHT + times * high) // 2
    out, x = plain(colour), gap
    for cut in cuts:
        figure = cut.repeat(times, axis=0).repeat(times, axis=1)
        lay(out, figure, round(x), line - figure.shape[0])
        x += figure.shape[1] + gap
    return picture(out)


def villager_design(pack: ModuleType, who: str) -> np.ndarray:
    """A villager standing, from the front, from behind and from its right side:
    the FARMER's from the left one mirrored, as its right one came squat."""
    key = f"{who}Walk"
    side = "left0" if who == "farmer" else "right0"
    front, back, aside = figures(pack, key, ["down0", "up0", side], None)
    if side == "left0":
        aside = aside[:, ::-1]
    return shown([front, back, aside], WALKERS[who])


def hero_design(pack: ModuleType) -> np.ndarray:
    """The hero's battle sheet's frame toward the camera, the one away from
    it and its guard to the right, side by side at twice their size."""
    spec = pack.SHEETS["hero"]
    sheet = cv2.imread(str(pack.SRC / spec["file"]))
    if sheet is None:
        sys.exit(f"cannot read {spec['file']}")
    names: list[str] = spec["names"]
    rgba = pack.load(pack.SRC / spec["file"], spec.get("despill", 0))
    masks = pack.frames_of(rgba, len(names), spec["cols"])
    out = np.empty((HEIGHT, WIDTH, 3), np.uint8)
    out[:] = (0, 255, 0)
    for i, name in enumerate(("down0", "up0", "atk6")):
        ys, xs = np.where(masks[names.index(name)])
        cut = np.s_[ys.min() : ys.max() + 1, xs.min() : xs.max() + 1]
        figure = sheet[cut].repeat(2, axis=0).repeat(2, axis=1)
        solid = masks[names.index(name)][cut].repeat(2, axis=0).repeat(2, axis=1)
        h, w = solid.shape
        x, y = WIDTH * (2 * i + 1) // 6 - w // 2, 740 - h
        out[y : y + h, x : x + w][solid] = figure[solid]
    return out


def npc_design(pack: ModuleType, who: str) -> np.ndarray:
    """An NPC's `idle` alone at twice its size, in the middle of its walk
    card's background. The canvas is the walk sheet's: a generator takes an
    attached picture's proportions for its own."""
    key = f"{who}Npc"
    spec = sheet_of(pack, key)
    names: list[str] = spec["names"]
    rgba = opened(pack, key)
    for x, y, wide, high in SLIVERS.get(who, []):
        # bluer than green, as no brown is, and no outline
        part = rgba[y : y + high, x : x + wide]
        pink = (part[..., 2] > part[..., 1] + 0.02) & (part[..., 0] > 0.4)
        spot = cv2.dilate(pink.astype(np.uint8), np.ones((3, 3), np.uint8))
        flat = np.round(part[..., :3] * 255).astype(np.uint8)
        part[..., :3] = cv2.inpaint(flat, spot, 3, cv2.INPAINT_TELEA) / 255.0
    masks = pack.frames_of(rgba, len(names), spec["cols"])
    figure = alone(rgba, masks[names.index("idle")], None)
    figure = figure.repeat(2, axis=0).repeat(2, axis=1)
    high, wide = figure.shape[:2]
    out = plain(NPCS[who])
    lay(out, figure, (WIDTH - wide) // 2, (HEIGHT - high) // 2)
    return picture(out)


def plain(colour: str) -> np.ndarray:
    """The canvas in one colour ("#RRGGBB"), RGB 0..1."""
    out = np.empty((HEIGHT, WIDTH, 3), np.float32)
    out[:] = np.array([int(colour[i : i + 2], 16) for i in (1, 3, 5)], np.float32) / 255
    return out


def lay(out: np.ndarray, figure: np.ndarray, x: int, y: int) -> None:
    """A premultiplied figure over the canvas, its top left at (x, y)."""
    high, wide = figure.shape[:2]
    under = out[y : y + high, x : x + wide]
    under[:] = figure[..., :3] + under * (1 - figure[..., 3:])


def picture(out: np.ndarray) -> np.ndarray:
    return np.round(out[..., ::-1] * 255).clip(0, 255).astype(np.uint8)


# ---- the foes, by their keys in pack-sheets.py, which are the cards' ids, and
# the backgrounds of their cards (`bg` in docs/sprite-prompts/cards/)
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
# pack-sheets.py `key_hue`, for a sheet the game packs without it: FLAME DRAKE's
# `back` has the background's green, darkened, between the head and the wings,
# and the ELDER's hair a few dull green px between its strands
KEY_HUE = {"flameDrake": 0.1, "elderNpc": 0.1}


# The WOLF's `back` has its left foreleg out beside the rump, and its map sheet
# came with a wolf upright on two legs in all of row 2, that leg an arm. What is
# left of this line goes, (y, x) of the cut in sheet px down the edge of the
# hind leg, the other forefoot beside its shin with it (the card has them
# between the hind feet), and of a tuft under the mane (its rows, and how far it
# reaches).
FORELEG = [
    *[(0, 0), (118, 0), (132, 30), (150, 36), (168, 38), (190, 41)],
    *[(205, 46), (222, 49), (229, 57), (234, 65), (238, 67), (247, 67)],
    *[(251, 65), (254, 63), (255, 45), (283, 45)],
]
TUFT = (126, 150, 20)


def no_foreleg(back: np.ndarray) -> np.ndarray:
    """The WOLF's back without it, the hind leg outlined where it was cut."""
    ys, xs = np.mgrid[: back.shape[0], : back.shape[1]]
    edge = np.array(FORELEG, float)
    top, foot, reach = TUFT
    kept = xs >= np.interp(ys, edge[:, 0], edge[:, 1])
    kept &= ~((ys >= top) & (ys < foot) & (xs < reach))
    out = np.where(kept[..., None], back, 0)
    # as thick as its own outline, along the cut alone
    lit = kept & (back[..., :3].max(axis=2) > 0.2) & (back[..., 3] > 0.9)
    away = cv2.distanceTransform((~lit).astype(np.uint8), cv2.DIST_L2, 5)
    line = (away <= 5) & (out[..., 3] < 0.5) & (ys >= top) & (xs >= reach) & (xs < 75)
    out[line] = (0, 0, 0, 1)
    return out


def foe(pack: ModuleType, key: str) -> np.ndarray:
    """A foe standing seen from the side, and from behind."""
    side, back = figures(pack, key, ["idle", "back"], STUCK.get(key))
    if key == "wolf":
        back = no_foreleg(back)
    return shown([side, back], FOES[key])


# ---- a walk asked one way a sheet (cards/ways.js `P.WAYS`, LAYS: the same cells)

# the foes with such cards
ONE_WAY = [
    *["orc", "yeti", "troll", "mossGolem", "iceGolem"],
    *["fireImp", "gildedImp", "cursedGoblin", "salamander", "spider"],
]
# a way's row on the map guide (7x4) and its cells there, two rows of them: a
# number is a step's column; the last row has what stands still
WAYS = {
    "front": (0, [[1, 2, 3, "stand"], [4, 5, 6, "breath"]]),
    "back": (1, [[1, 2, 3, "stand"], [4, 5, 6, "breath"]]),
    "side": (2, [[1, 2, 3, "stand", "alert"], [4, 5, 6, "blink", "stand"]]),
}
WAY_WIDE, WAY_HIGH = 1248, 832


def drawn(picture: np.ndarray, far: int) -> np.ndarray:
    """Where a picture is not its top left px's colour."""
    return np.abs(picture.astype(int) - picture[2, 2]).sum(axis=2) > far


def way_design(both: np.ndarray, way: str) -> np.ndarray:
    """One of the two figures of a foe's design (`foe`: its side, its back), in
    the middle of a square."""
    cols = np.flatnonzero(drawn(both, 60).any(axis=0))
    gap = int(np.argmax(np.diff(cols)))
    left, right = (0, gap) if way == "side" else (gap + 1, len(cols) - 1)
    figure = both[:, cols[left] : cols[right] + 1]
    high, wide = figure.shape[:2]
    out = np.full((high, high, 3), both[2, 2], np.uint8)
    out[:, (high - wide) // 2 :][:, :wide] = figure
    return out


def way_guide(guide: np.ndarray, way: str) -> np.ndarray:
    """One way's poses out of a foe's map guide, larger, in that sheet's layout:
    every row's feet on one line, a lifted one as far over it as it was."""
    row, lay = WAYS[way]
    wide, high = WIDTH / 7, HEIGHT // 4
    ink = drawn(guide, 30)

    def cell(name: int | str) -> tuple[np.ndarray, int, int]:
        """Its figure, the row it is from and its lowest px there."""
        still = {"stand": (row, 0), "breath": (3, row), "blink": (3, 3)}
        r, c = still.get(name, (3, 5)) if isinstance(name, str) else (row, name)
        box = np.s_[r * high : (r + 1) * high, round(c * wide) : round((c + 1) * wide)]
        x, y, w, h = cv2.boundingRect(ink[box].astype(np.uint8))
        return guide[box][y : y + h, x : x + w], r, y + h

    cells = {name: cell(name) for line in lay for name in line}
    room = WAY_WIDE / len(lay[0])
    widest = max(figure.shape[1] for figure, _, _ in cells.values())
    tallest = max(figure.shape[0] for figure, _, _ in cells.values())
    times = min((room - 36) / widest, 300 / tallest)
    out = np.full((WAY_HIGH, WAY_WIDE, 3), guide[2, 2], np.uint8)
    for i, line in enumerate(lay):
        for j, name in enumerate(line):
            figure, r, foot = cells[name]
            large = cv2.resize(
                figure, None, fx=times, fy=times, interpolation=cv2.INTER_CUBIC
            )
            ground = max(low for _, of, low in cells.values() if of == r)
            base = (i + 1) * WAY_HIGH // 2 - 56 - round((ground - foot) * times)
            h, w = large.shape[:2]
            x = round((j + 0.5) * room - w / 2)
            out[base - h : base, x : x + w] = large
    return out


def largest(mask: np.ndarray) -> np.ndarray:
    """The largest piece of a mask, 1 where it is."""
    _, pieces, stats, _ = cv2.connectedComponentsWithStats(
        mask.astype(np.uint8), connectivity=8
    )
    piece = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    return (pieces == piece).astype(np.uint8)


def unmarked(
    rgba: np.ndarray, solid: np.ndarray, stuck: tuple[int, int] | None
) -> tuple[np.ndarray, np.ndarray]:
    """A frame's figure, its largest piece, without the marks, drops and embers
    beside it or `stuck` to it: its solid px, and the picture with its soft
    edge."""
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
    return own, np.where((soft & ~(solid & (own == 0)))[..., None], rgba, 0)


def alone(
    rgba: np.ndarray, mask: np.ndarray, stuck: tuple[int, int] | None
) -> np.ndarray:
    """The figure of a frame (`unmarked`) cut to its solid px, premultiplied."""
    own, figure = unmarked(rgba, mask & (rgba[..., 3] >= 0.5), stuck)
    figure = figure.astype(np.float32)
    figure[..., :3] *= figure[..., 3:]
    x, y, wide, high = cv2.boundingRect(own)
    return figure[y : y + high, x : x + wide]


# ---- a battle sheet of a foe's own poses, the rest of its cells left empty

# The WASP's sheet was drawn over a picture where its struck pose stood in the
# middle of itself and its marks together.
ASIDE = {"wasp": {"hurt": 5}}


def filled(key: str, rows: list[list[str]] | None = None) -> np.ndarray:
    """`key`'s present poses in their cells (prompt_guides/fill.py), or in those
    of `rows`."""
    cuts, fill = script("battle-cuts"), importlib.import_module("prompt_guides.fill")
    poses, _ = cuts.poses_of(key, vars(packer()))
    return picture(
        fill.sheet(
            fill.mended(key, poses),
            cuts.FEET[1],
            plain(FOES[key])[0, 0],
            lambda pic: unmarked(pic, pic[..., 3] >= 0.5, STUCK.get(key))[1],
            ASIDE.get(key, {}),
            rows or fill.ROWS,
        )
    )


def moved(key: str) -> np.ndarray:
    """`key`'s movements between two poses (prompt_guides/motion.py)."""
    pack, motion = packer(), importlib.import_module("prompt_guides.motion")
    if key in pack.BATTLES:
        # its sheet is in the game, and all of its twelve with the rest
        return filled(key, motion.rows(key))
    path = pack.SRC / pack.SHEETS[key]["file"].replace(".png", "-battle.png")
    came = cv2.imread(str(path))
    if came is None:
        sys.exit(f"cannot read {path}")
    return motion.sheet(key, filled(key), came)


# ---- what there is to make

# the kinds of bodies, a module each, whose GUIDES are by the foes' ids
BODIES = ["biped", "quadruped", "spider", "jelly", "wings", "flame"]

Make = Callable[[], np.ndarray]


def guides(module: str) -> dict[str, Make]:
    """A module's GUIDES. One that is missing or does not load is told of and
    left out, so that it stops nobody who makes another's pictures."""
    try:
        return importlib.import_module(f"prompt_guides.{module}").GUIDES
    except (ImportError, SyntaxError, AttributeError, NameError, TypeError) as error:
        print(f"prompt_guides/{module}.py left out: {error}")
        return {}


def makers() -> dict[str, Make]:
    """How to make every picture, by its file's name. The sheets are read by
    those that need them alone."""
    make: dict[str, Make] = {
        "hero-design": lambda: hero_design(packer()),
    }
    for who in WALKERS:
        make[f"{who}-design"] = lambda who=who: villager_design(packer(), who)
    for who in NPCS:
        make[f"npc-{who}-design"] = lambda who=who: npc_design(packer(), who)
    make |= guides("people")
    make |= guides("people_ways")
    for who in WALKERS:
        for way in WAYS:
            make[f"way-{who}-{way}-design"] = lambda who=who, way=way: (
                importlib.import_module("prompt_guides.people_ways").DESIGNS[way](
                    villager_design(packer(), who)
                )
            )
    for body in BODIES:
        make |= {f"gait-{who}": draw for who, draw in guides(body).items()}
    make |= {f"battle-{who}": draw for who, draw in guides("battle_biped").items()}
    make |= {f"stand-guide-{who}": draw for who, draw in guides("stand").items()}
    make |= guides("hero_battle")
    for key in FOES:
        make[f"foe-{key}"] = lambda key=key: foe(packer(), key)
        # the GOBLIN's battle sheet of that layout is in the game
        if key != "goblin":
            make[f"fill-{key}"] = lambda key=key: filled(key)
        make[f"motion-{key}"] = lambda key=key: moved(key)
    for key in ONE_WAY:
        for way in WAYS:
            make[f"way-{key}-{way}"] = lambda key=key, way=way: way_guide(
                make[f"gait-{key}"](), way
            )
        # the front has no picture of its own: its card attaches foe-<id>.png
        for way in ("back", "side"):
            make[f"foe-{key}-{way}"] = lambda key=key, way=way: way_design(
                foe(packer(), key), way
            )
    return make


def main() -> None:
    parser = argparse.ArgumentParser(description="Makes docs/sprite-prompts/refs/.")
    parser.add_argument(
        "--only", metavar="NAME[,NAME]", help="these pictures alone (gait-goblin,...)"
    )
    only = parser.parse_args().only
    make = makers()
    names = only.split(",") if only else list(make)
    unknown = [name for name in names if name not in make]
    if unknown:
        sys.exit(f"no such picture: {', '.join(unknown)} (of {', '.join(make)})")
    OUT.mkdir(parents=True, exist_ok=True)
    for name in names:
        path = OUT / f"{name}.png"
        if not cv2.imwrite(str(path), make[name](), [cv2.IMWRITE_PNG_COMPRESSION, 9]):
            sys.exit(f"cannot write {path}")
        print(f"{path.relative_to(ROOT)}: {path.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
