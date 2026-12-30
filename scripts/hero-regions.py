#!/usr/bin/env python3
"""Maps the parts of the hero's sheets that a look recolours (src/sheetLooks.ts).

    python3 scripts/hero-regions.py [--debug DIR] [--check]

src/assets/sheets/{hero,heroField,heroWalk}.png  the packed sheets (pack-sheets.py), read only
art-src/sheets/hero-walk.png  the walk sheet (hero-walk-sheet.py), read only
src/assets/cuts/{hero.png,cuts.json}  the cuts between his battle poses
    (battle-cuts.py hero), read only
src/assets/heroRegions/<key>.png  (the cuts' is heroCuts) a texel for each of the sheet's: red the part
    (its number in REGIONS x STEP, 0 where no look changes it), green how much
    of the texel is that part (0..255), blue 0, alpha 255 (nothing for a
    browser to premultiply)
src/assets/heroRegions/regions.json  the parts, each part's colour in the
    battle sheet (OKLab: the middle of its lightness, chroma and hue, its
    darkest and lightest, which keep a look's shades in range), and each
    sheet's size, hash and each frame's alpha summed (the game leaves a frame
    of another packing of the sheet as it is); for the walk sheet, the
    colours its hair is drawn in (MATCHED), which the game brings to the
    battle sheet's

A sheet frame is a painting cut to a cell and resized once, every colour
kept, so a part has no colours of its own to swap: its texels are the part's
shades and, round its edge, blends of it with the outline, the skin, the gold
or another part. Each texel of the battle sheet is sorted by its colour
(OKLab) into the hair's pink brown, the cape's red, the armour's blue, the
leather's orange brown, or the colours no look changes (the outline, the
skin, the gold, the white glints), then by where it is: a blue blot in the
face is an eye, red in the face a mouth, blue behind the body next to the
cape the cape's lining (the armour's deepest shade, as the grid hero has
it), the body's blue past the belt the trousers, brown at the gold of the
belt and the boots leather. A texel beside a kept colour, or sorted into
nothing, is a blend: the part's by as much as its colour lies from the kept
colour beside it toward the part's own a little way in. The look moves it
that share of the way.

The map sheet is the battle sheet at half its size (pack-sheets.py), so each
of its frames takes its parts from the battle frame of its name, halved.

The walk sheet (the map hero's walks, a row a way) is a sheet of its own,
packed only at the maps' size: no battle frame has its poses. Its frames
are sorted where they were drawn, on the supplied sheet at its full size
(keyed and cut as pack-sheets.py does, by the same rules), and their parts
brought down to the packed frames' texels as the packer's resize weighs
the sheet px under each (at 10/31, 31 px a side to 10 texels).

The cuts are the battle sheet's own drawings with their parts turned
(battle_cuts/hero.py), so they are not sorted anew, which could call one
sleeve the armour in a pose and the trousers in the cut after it: what each
texel of the poses was sorted into is cut and turned the same way, and how
much of a texel is the part is read off the cut's own colours by the rule of
the sheet's frames.

After writing, format regions.json with biome (bunx biome check --write);
--check compares its values, not its text.

--check  exits 1 if the maps written would differ from those in the tree
--debug DIR  each frame, its parts in flat colours and the share, side by side

Needs numpy and opencv-python.
"""

from __future__ import annotations

import hashlib
import importlib
import importlib.util
import json
import sys
from concurrent.futures import ThreadPoolExecutor
from functools import cache
from pathlib import Path

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
SHEETS = ROOT / "src" / "assets" / "sheets"
OUT = ROOT / "src" / "assets" / "heroRegions"
CUT_SHEETS = ROOT / "src" / "assets" / "cuts"
# the cuts' key here and in the game, which their files do without
CUTS = "heroCuts"

# the parts (sheetLooks.ts REGIONS: the same order), and the red of a part's texels
REGIONS = ["hair", "armour", "leather", "trousers", "cape"]
STEP = 40
HAIR, ARMOUR, LEATHER, TROUSERS, CAPE = range(1, 6)
PARTS_BUT_HAIR = (ARMOUR, LEATHER, TROUSERS, CAPE)

# Frames of the hero lying down (pack-sheets.py `flat`): what shows of the
# body is the sleeves, the legs under the cape, so all its blue is armour (a
# KO that split it at the belt turned the legs one colour, then the other).
LYING = {"ko0", "ko1", "ko2"}

# what no look changes
OUTLINE, SKIN, WHITE, GOLD, KEPT = range(10, 15)

# The parts whose colours a sheet drawn apart from the battle sheet is
# brought to it by (sheetLooks.ts): the walk sheet's hair is a yellower
# brown than the battle sheet's (OKLab L 0.46, C 0.067, hue 46 for 0.48,
# 0.075, 24; 0.035 apart), which showed as the map's hero went into a battle
# and in a look's colours beside the battle's hero. It is one stuff over a
# large area, so its middle colour is a like for like measure of two sheets.
# Its cape is the battle sheet's already (L 0.50, C 0.164, hue 24 for 0.51,
# 0.167, 21; 0.013 apart), left as drawn. The armour's, the trousers' and
# the leather's go by what of them a frame shows (the cape's lining, which
# this sheet shows far more of, so its armour's middle is L 0.29 for 0.36;
# the chest's silver, a boot's sole), and are no like for like measure.
MATCHED = ["hair"]


def srgb_to_linear(c: np.ndarray) -> np.ndarray:
    c = c / 255.0
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def oklab(rgb: np.ndarray) -> np.ndarray:
    r, g, b = (srgb_to_linear(rgb[..., i].astype(np.float64)) for i in range(3))
    lms = [
        np.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b),
        np.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b),
        np.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b),
    ]
    l, m, s = lms
    return np.stack(
        [
            0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
            1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
            0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s,
        ],
        -1,
    )


def components(mask: np.ndarray) -> tuple[int, np.ndarray]:
    n, labels = cv2.connectedComponents(mask.astype(np.uint8), connectivity=8)
    return n, labels


def ring(comp: np.ndarray, width: int) -> np.ndarray:
    k = np.ones((3, 3), np.uint8)
    return cv2.dilate(comp.astype(np.uint8), k, iterations=width).astype(bool) & ~comp


def share(ring_px: np.ndarray, cls: np.ndarray, *wanted: int) -> float:
    """the share of the ring's texels (outline and empty left out) in `wanted`"""
    near = cls[ring_px]
    near = near[(near != OUTLINE) & (near != 0)]
    return float(np.isin(near, wanted).mean()) if near.size else 0.0


def classify(
    cell: np.ndarray, s: float, lying: bool = False, apart: bool = False
) -> tuple[np.ndarray, np.ndarray]:
    """a cell's parts (0, a REGION or a kept class a texel, LYING: no trousers,
    `apart`: a sheet drawn apart from the battle sheet, drawn()) and its
    OKLab lightness"""
    rgb = cell[..., 2::-1]
    alpha = cell[..., 3]
    lab = oklab(rgb)
    L = lab[..., 0]
    C = np.hypot(lab[..., 1], lab[..., 2])
    H = np.degrees(np.arctan2(lab[..., 2], lab[..., 1])) % 360
    ratio = C / np.maximum(L, 0.05)
    # the body's texels are 200..254 opaque; under 200 is the rim into the
    # empty round the outline, what the packer keyed away tinting it: kept
    op = alpha >= 200
    area = s * s
    # how far round a blot its neighbours are read: two texels of the battle
    # sheet (an outline there is three thick)
    wide = max(2, round(2 * s))
    cls = np.zeros(L.shape, np.uint8)
    cls[(alpha > 0) & ~op] = OUTLINE

    # by colour alone first
    outline = op & (L < 0.13)
    cls[outline] = OUTLINE
    free = op & ~outline
    white = free & (C < 0.03) & (L > 0.80)
    skin = free & (L >= 0.70) & (H >= 22) & (H <= 72) & (C >= 0.03) & (C <= 0.16)
    gold = free & (H > 60) & (H < 110) & (C >= 0.07) & (L >= 0.48)
    cls[white] = WHITE
    cls[skin & ~white] = SKIN
    cls[gold & (cls == 0)] = GOLD
    free = op & (cls == 0)
    red = free & ((H < 38) | (H > 330)) & (ratio > 0.24) & (L >= 0.2)
    blue = free & (H >= 235) & (H <= 330) & (C >= 0.022) & (L >= 0.14)
    # (the hair's lightest is under 0.6; past it a brown is the skin's shade
    # or a blend of it, sorted by what lies round it in shares())
    brown = (
        free
        & ~red
        & ~blue
        & (L >= 0.16)
        & (L < 0.60)
        & ((H < 75) | (H > 330))
        & (C >= 0.018)
    )

    # red: the cape and the scarf, but a small blot inside the face is a
    # mouth (a scrap of the scarf under the chin touches the armour's blue)
    n, lab_r = components(red)
    for i in range(1, n):
        comp = lab_r == i
        around = ring(comp, wide)
        mouth = (
            comp.sum() <= 90 * area
            and share(around, cls, SKIN, WHITE) >= 0.5
            and not (around & blue).any()
        )
        cls[comp] = KEPT if mouth else CAPE

    # brown: the hair (the biggest blot and what lies on it), the leather at
    # the gold of the belt and the boots and apart from the hair, and the
    # skin's shading into the outline (beside the face, the hands)
    n, lab_b = components(brown)
    sizes = [(lab_b == i).sum() for i in range(n)]
    main = int(np.argmax(sizes[1:])) + 1 if n > 1 else 0
    hair = lab_b == main if main and sizes[main] >= 600 * area else np.zeros_like(brown)
    near_hair = (
        cv2.distanceTransform((~hair).astype(np.uint8), cv2.DIST_L2, 3)
        if hair.any()
        else np.full(L.shape, 1e9)
    )
    hairish = (H < 34) | (H > 330)
    for i in range(1, n):
        comp = lab_b == i
        if i == main and hair.any():
            cls[comp] = HAIR
            continue
        around = ring(comp, wide)
        golden = (cls[around] == GOLD).sum() >= 2 * area
        size = comp.sum()
        if golden and size < 1500 * area:
            cls[comp] = LEATHER
        elif near_hair[comp].min() <= 4 * s + 1:
            cls[comp] = (
                HAIR
                if hairish[comp].mean() >= 0.4 and share(around, cls, SKIN) < 0.5
                else KEPT
            )
        elif share(around, cls, SKIN) >= 0.4:
            cls[comp] = KEPT
        else:
            cls[comp] = LEATHER

    # In a sheet whose hair is drawn apart from the battle sheet's (the walk
    # sheet's, warmer), inside the hair, all that lies round it hair: its
    # glints, a brown lighter than the browns above (the middle of one, too
    # far in for shares(), stayed brown in a white-haired look), the specks
    # of its warmest shade that sorted as the cape's red, and its lightest,
    # an orange as light as the skin or as yellow as the gold: 1 to 9
    # texels (L 0.49 to 0.76, hue 48 to 68) in every frame of the walk
    # sheet, which stayed orange in a white-haired look. A blot of skin with
    # hair all round it and more than 20 * area texels is the skin itself,
    # the neck or an ear seen through the hair (46 to 94 texels). Not in the
    # battle sheet, where a speck moved the hair's middle and with it a
    # texel of one frame between the armour and the trousers: its glints, and
    # the larger ones of this sheet, are told by their colour in glints().
    if apart:
        light = op & (cls == 0) & (L >= 0.60) & ((H < 75) | (H > 330)) & (C >= 0.018)
        lit = (cls == SKIN) | (cls == GOLD)
        for blots, most in (
            (light, hair.sum()),
            (cls == CAPE, 90 * area),
            (lit, 20 * area),
        ):
            n, lab_g = components(blots)
            for i in range(1, n):
                comp = lab_g == i
                if comp.sum() <= most and share(ring(comp, wide), cls, HAIR) >= 0.95:
                    cls[comp] = HAIR

    # (apart: the face, the largest blot of skin where one is face-sized, as
    # a box. The walk sheet's eyes sit in it with 0.76 to 0.96 of skin
    # round them, the rest the bangs, and 1 to 8 texels of blue speck its
    # rims; by the share alone one eye in four frames and the specks took
    # the armour's colour in a look. No other blue of it lies in that box:
    # the eyes, 31 to 88 texels, are the largest there. A back view's skin,
    # an ear or the neck, is under 40 texels, no face.)
    face = None
    if apart:
        n, lab_s = components(cls == SKIN)
        sizes = [(lab_s == i).sum() for i in range(1, n)]
        if sizes and max(sizes) >= 150 * area:
            fy, fx = np.nonzero(lab_s == int(np.argmax(sizes)) + 1)
            face = (fy.min(), fy.max(), fx.min(), fx.max())

    def in_face(comp: np.ndarray) -> bool:
        if face is None:
            return False
        cy, cx = np.argwhere(comp).mean(0)
        return face[0] <= cy <= face[1] and face[2] <= cx <= face[3]

    # blue: an eye in the face, the cape's lining behind the body, the rest
    # the body: armour, and past the belt the trousers
    n, lab_u = components(blue)
    body = np.zeros_like(blue)
    for i in range(1, n):
        comp = lab_u == i
        around = ring(comp, wide)
        size = comp.sum()
        # (apart: a sleeve between a shoulder drawn white and the hand is
        # no eye. The first walk sheet's eyes had the face all round them,
        # 0.97 and more; its sleeves, cut from the body by an outline, 0.63
        # at most. What else passes it now is a speck of blue shading in
        # the chest's silver, 8 texels at most, kept as the silver is. The
        # battle sheet's eyes sit under the hair in some frames, so its
        # share stays where its maps were made with it.)
        if size <= 220 * area and (
            in_face(comp) or share(around, cls, SKIN, WHITE) >= (0.8 if apart else 0.45)
        ):
            cls[comp] = KEPT
        # (apart: a speck of blue in the hair, hair all round it, is the
        # hair's: 1 or 2 texels in four of the walk sheet's frames.)
        elif apart and size <= 20 * area and share(around, cls, HAIR) >= 0.95:
            cls[comp] = HAIR
        elif share(around, cls, CAPE) >= 0.35 and np.median(L[comp]) < 0.33:
            cls[comp] = ARMOUR
        else:
            body |= comp
    cls[body] = ARMOUR
    if not lying:
        split_trousers(cls, body, s)
    # the lining where it runs into the body's blue: the dark of it that
    # touches the cape is the armour's deepest shade, never the trousers
    cape = cv2.dilate(
        (cls == CAPE).astype(np.uint8),
        np.ones((3, 3), np.uint8),
        iterations=int(2 * s) + 1,
    ).astype(bool)
    n, lab_d = components(body & (L < 0.30))
    for i in range(1, n):
        comp = lab_d == i
        if (comp & cape).any():
            cls[comp] = ARMOUR
    # last, so that it moves nothing the trousers were split by
    glints(cls, op, L, C, H, wide)
    shadows(cls, s, wide)
    return cls, L


def glints(
    cls: np.ndarray,
    op: np.ndarray,
    L: np.ndarray,
    C: np.ndarray,
    H: np.ndarray,
    wide: int,
) -> None:
    """The hair's glints as hair: an orange as light as the skin or as yellow
    as the gold, sorted as those or as nothing, which stayed orange in every
    look (white, black and fair hair). What tells one from the forehead seen
    between the bangs, or an ear, with hair round it too, is that it is the
    stronger colour: over a blot's texels a chroma of 0.146 to 0.18 of the
    lightness at a hue of 45 to 63, where the skin's is 0.141 at most, or its
    shading redder than 45. A speck of 8 texels or fewer with nothing but
    hair round it is one whatever its colour: no skin seen through the hair is
    both."""
    lit = op & np.isin(cls, (0, SKIN, GOLD)) & (L >= 0.45) & (C >= 0.03) & (H < 110)
    n, labels = components(lit)
    for i in range(1, n):
        comp = labels == i
        beside = share(ring(comp, wide), cls, HAIR)
        strong = np.median(C[comp] / L[comp]) >= 0.145 and np.median(H[comp]) >= 45
        speck = comp.sum() <= 8 * (wide / 2) ** 2 and beside >= 0.98
        if speck or (strong and beside >= 0.9):
            cls[comp] = HAIR


def shadows(cls: np.ndarray, s: float, wide: int) -> None:
    """What was sorted as hair but is the shading beside it, kept as painted:
    the browns of the brows, the ear's hollow and the jaw's edge, and the dark
    line between the scarf and the shoulder, all joined to the hair by a line
    a texel or two wide (white hair drew them white). They are its thin parts
    (what a square of four texels does not fit in, past two of what it does)
    with as much of something else round them as of hair; a lock's tip has the
    outline round it."""
    hair = (cls == HAIR).astype(np.uint8)
    side = round(4 * s)
    core = cv2.morphologyEx(hair, cv2.MORPH_OPEN, np.ones((side, side), np.uint8))
    core = cv2.dilate(core, np.ones((3, 3), np.uint8), iterations=wide)
    n, labels = components((hair > 0) & (core == 0))
    for i in range(1, n):
        comp = labels == i
        if (
            share(ring(comp, wide), cls, SKIN, WHITE, KEPT, GOLD, *PARTS_BUT_HAIR)
            >= 0.4
        ):
            cls[comp] = KEPT


def split_trousers(cls: np.ndarray, body: np.ndarray, s: float) -> None:
    """The body's blue past the belt as the trousers. The belt (leather that
    is not the boots, which are the leather farthest from the hair) cuts the
    body's blue in pieces: one (nearly) all past the belt, from the hair
    toward the boots, is the legs, one (nearly) all short of it the torso or
    an arm. A piece that spans the belt (where an arm hides it) is cut at a
    line through the belt across that way."""
    hair = np.argwhere(cls == HAIR)
    leather = cls == LEATHER
    if not len(hair) or not leather.any() or not body.any():
        return
    head = hair.mean(0)
    n, lab_l = components(leather)
    # the specks of brown at a gold trim are leather too but steer nothing
    parts = [p for p in (lab_l == i for i in range(1, n)) if p.sum() >= 20 * s * s]
    if not parts:
        return
    reach = [np.linalg.norm(np.argwhere(p).mean(0) - head) for p in parts]
    far = max(reach)
    boots = np.any([p for p, r in zip(parts, reach) if r >= 0.82 * far], axis=0)
    # the belt: the biggest piece of the rest at the waist, with the half
    # across the buckle from it (not a speck of leather at a gold trim)
    waist = sorted(
        (p for p, r in zip(parts, reach) if 0.4 * far <= r < 0.82 * far),
        key=lambda p: -p.sum(),
    )
    belt = np.zeros_like(body)
    if waist:
        near = cv2.distanceTransform((~waist[0]).astype(np.uint8), cv2.DIST_L2, 3)
        belt = np.any(
            [
                p
                for p in waist
                if p is waist[0]
                or p.sum() >= 0.4 * waist[0].sum()
                and near[p].min() <= 12 * s
            ],
            axis=0,
        )
    axis = np.argwhere(boots).mean(0) - head
    axis /= np.linalg.norm(axis)

    def along(pts: np.ndarray) -> np.ndarray:
        return (pts - head) @ axis

    toe = along(np.argwhere(boots)).mean()
    line = along(np.argwhere(belt)).mean() + 1.5 * s if belt.any() else 0.72 * toe
    cut = cv2.dilate(
        belt.astype(np.uint8), np.ones((3, 3), np.uint8), iterations=max(1, round(s))
    ).astype(bool)
    n, lab_p = components(body & ~cut)
    for i in range(1, n):
        pts = np.argwhere(lab_p == i)
        past = along(pts) > line
        if past.mean() >= 0.8:
            cls[pts[:, 0], pts[:, 1]] = TROUSERS
        elif past.mean() > 0.2:
            cls[pts[past, 0], pts[past, 1]] = TROUSERS
    # the body under the cut goes with the piece beside it
    near_by = max(2, round(2 * s))
    ys, xs = np.nonzero(body & cut)
    for y, x in zip(ys, xs):
        y0, y1, x0, x1 = (
            max(y - near_by, 0),
            y + near_by + 1,
            max(x - near_by, 0),
            x + near_by + 1,
        )
        near = cls[y0:y1, x0:x1]
        if (near == TROUSERS).sum() > (near == ARMOUR).sum() - 1:
            cls[y, x] = TROUSERS


def nearest(mask: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    """each texel's distance to `mask` and the nearest texel of it"""
    dist, labels = cv2.distanceTransformWithLabels(
        (~mask).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL
    )
    # a texel's label is its nearest texel of `mask`'s, those numbered in scan order
    pts = np.argwhere(mask)
    order = np.zeros(labels.max() + 1, np.int64)
    order[labels[pts[:, 0], pts[:, 1]]] = np.arange(len(pts))
    return dist, pts[order[labels]]


def shares(
    cls: np.ndarray, lab: np.ndarray, op: np.ndarray, s: float
) -> tuple[np.ndarray, np.ndarray]:
    """Each texel's part and how much of it the part is (0..1). A part's texel
    with nothing kept beside it is all the part. One beside the outline, the
    skin or the gold, or one sorted into nothing, is a blend: its share is how
    far its colour lies from the kept colour beside it (the one it is most
    nearly a mix with) toward the part's own colour a little way in."""
    part = np.where(cls <= CAPE, cls, 0).astype(np.uint8)
    kept = op & (cls >= OUTLINE)
    edge = cv2.dilate(kept.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool)
    whole = (part > 0) & ~edge
    m = whole.astype(np.float64)
    loose = op & ((cls == 0) | (part > 0) & edge)
    if not whole.any():
        return part * 0, m
    reach = 3 * s + 1
    inner = {
        i: nearest(whole & (part == i))
        for i in range(1, len(REGIONS) + 1)
        if (whole & (part == i)).any()
    }
    _, any_inner = nearest(whole)
    h, w = cls.shape
    ys, xs = np.nonzero(loose)
    for y, x in zip(ys, xs):
        own = int(part[y, x]) or int(part[tuple(any_inner[y, x])])
        if own not in inner:
            part[y, x] = 0
            continue
        dist, pos = inner[own]
        if dist[y, x] > reach:
            part[y, x] = 0
            continue
        R = lab[tuple(pos[y, x])]
        P = lab[y, x]
        y0, y1, x0, x1 = max(y - 2, 0), min(y + 3, h), max(x - 2, 0), min(x + 3, w)
        F = lab[y0:y1, x0:x1][kept[y0:y1, x0:x1]]
        if not len(F):
            t = 1.0
        else:
            d = R - F
            t = np.clip(((P - F) * d).sum(1) / np.maximum((d * d).sum(1), 1e-6), 0, 1)
            # the kept colour the texel is most nearly a mix of with the part's
            miss = np.linalg.norm(F + t[:, None] * d - P, axis=1)
            t = float(t[np.argmin(miss)])
        part[y, x] = own
        m[y, x] = t
    part[m <= 0] = 0
    return part, m


def stats(lab: np.ndarray, part: np.ndarray, m: np.ndarray) -> dict:
    """each part's colours where it is whole: its middle and its range, OKLab LCh"""
    out = {}
    for i, name in enumerate(REGIONS, 1):
        px = lab[(part == i) & (m >= 0.99)]
        if not len(px):
            continue
        L = px[:, 0]
        C = np.hypot(px[:, 1], px[:, 2])
        h = np.degrees(np.arctan2(np.median(px[:, 2]), np.median(px[:, 1]))) % 360
        out[name] = {
            "L": round(float(np.median(L)), 4),
            "C": round(float(np.median(C)), 4),
            "h": round(float(h), 2),
            "lo": round(float(np.percentile(L, 3)), 4),
            "hi": round(float(np.percentile(L, 97)), 4),
        }
    return out


FLAT = {
    0: (0, 70, 0),
    HAIR: (230, 60, 210),
    ARMOUR: (60, 120, 255),
    LEATHER: (255, 150, 0),
    TROUSERS: (40, 230, 230),
    CAPE: (255, 30, 30),
}


def picture(
    cell: np.ndarray, part: np.ndarray, m: np.ndarray, cls: np.ndarray | None
) -> np.ndarray:
    """the frame beside its parts in flat colours, dimmed where a part has less of a texel"""
    alpha = cell[..., 3:4] / 255.0
    base = (cell[..., :3] * alpha + np.array([40, 90, 40]) * (1 - alpha)).astype(
        np.uint8
    )
    flat = np.zeros_like(base)
    for i, c in FLAT.items():
        flat[part == i] = c[::-1]
    if cls is not None:
        flat[(part == 0) & (cls >= OUTLINE)] = (90, 90, 90)
    shade = (m[..., None] * flat + (1 - m[..., None]) * base * 0.35).astype(np.uint8)
    k = max(1, min(6, round(600 / cell.shape[0])))
    big = lambda im: cv2.resize(im, None, fx=k, fy=k, interpolation=cv2.INTER_NEAREST)
    return np.hstack([big(base), big(shade)])


def colours_of(frames: dict) -> dict:
    """stats() over a sheet's frames (name: its cell, parts and shares)"""
    labs = [oklab(cell[..., 2::-1]).reshape(-1, 3) for cell, _, _ in frames.values()]
    parts = [part.ravel() for _, part, _ in frames.values()]
    ms = [m.ravel() for _, _, m in frames.values()]
    return stats(np.concatenate(labs), np.concatenate(parts), np.concatenate(ms))


def cells(key: str) -> tuple[np.ndarray, list[tuple[str, int, int, int, int]]]:
    packed = json.loads((SHEETS / "sheets.json").read_text())
    if key == CUTS:
        # in cells of the battle sheet's
        cw, ch = packed["hero"]["cell"]
        cols = script("battle-cuts").ACROSS
        names = json.loads((CUT_SHEETS / "cuts.json").read_text())["hero"].split()
        path = CUT_SHEETS / "hero.png"
    else:
        cw, ch = packed[key]["cell"]
        cols, names = packed[key]["cols"], packed[key]["frames"]
        path = SHEETS / f"{key}.png"
    sheet = cv2.imread(str(path), cv2.IMREAD_UNCHANGED)
    at = [
        (name, (i % cols) * cw, (i // cols) * ch, cw, ch)
        for i, name in enumerate(names)
    ]
    return sheet, at


def battle(debug: Path | None) -> tuple[np.ndarray, dict, dict, dict]:
    """the battle sheet's map, its parts' colours, each frame's parts and
    shares, and what each frame's texels were sorted into"""
    sheet, at = cells("hero")
    out = np.zeros(sheet.shape[:2] + (4,), np.uint8)
    out[..., 3] = 255
    labs, parts, ms, frames, kinds = [], [], [], {}, {}
    for name, x, y, cw, ch in at:
        cell = sheet[y : y + ch, x : x + cw]
        cls, _ = classify(cell, 1.0, name in LYING)
        lab = oklab(cell[..., 2::-1])
        part, m = shares(cls, lab, cell[..., 3] > 0, 1.0)
        out[y : y + ch, x : x + cw, 2] = part * STEP
        out[y : y + ch, x : x + cw, 1] = np.round(m * 255).astype(np.uint8)
        labs.append(lab.reshape(-1, 3))
        parts.append(part.ravel())
        ms.append(m.ravel())
        frames[name] = (cell, part, m)
        kinds[name] = cls
        if debug:
            cv2.imwrite(str(debug / f"hero-{name}.png"), picture(cell, part, m, cls))
    colours = stats(np.concatenate(labs), np.concatenate(parts), np.concatenate(ms))
    return out, colours, frames, kinds


def cuts(frames: dict, kinds: dict, debug: Path | None) -> np.ndarray:
    """The map of the cuts between the battle poses. battle_cuts/hero.py makes
    them out of the poses as they were drawn, reading nothing of them but
    their alpha: given the same poses painted with where one kind of texel is
    (`kinds`), it cuts and turns that as it does the picture."""
    maker = script("battle-cuts")
    poses, ratio = maker.poses_of("hero", maker.packer())
    make = importlib.import_module("battle_cuts.hero").cuts
    meta = json.loads((SHEETS / "sheets.json").read_text())["hero"]
    sheet, at = cells(CUTS)
    made = make(poses)
    none = [name for name, *_ in at if name not in made]
    if none:
        sys.exit(
            f"battle_cuts/hero.py no longer makes {', '.join(none)}: run battle-cuts.py hero"
        )
    for name, x, y, cw, ch in at:
        cell = maker.cell_of(made[name], ratio, meta, f"hero {name}")
        if not np.array_equal(cell[..., [2, 1, 0, 3]], sheet[y : y + ch, x : x + cw]):
            sys.exit(
                f"cuts/hero.png is of other cuts ({name}): run battle-cuts.py hero"
            )

    # where a cell lies on the canvas the cuts are made on (cell_of)
    (num, den), (cw, ch) = ratio, meta["cell"]
    w, h = cw * den // num, ch * den // num
    left = maker.FEET[0] - w // 2
    top = maker.FEET[1] + meta["foot"] * den // num - h
    window = (slice(top, top + h), slice(left, left + w))
    # every kind, sorted into nothing too, three to a picture
    every = [0, *range(1, len(REGIONS) + 1), OUTLINE, SKIN, WHITE, GOLD, KEPT]
    votes: dict[str, list] = {name: [] for name, *_ in at}
    for i in range(0, len(every), 3):
        told = {}
        for name, pose in poses.items():
            there = frames[name][0][..., 3] > 0
            where = np.zeros((ch, cw, 3), np.uint8)
            for j, kind in enumerate(every[i : i + 3]):
                where[..., j] = (kinds[name] == kind) & there
            told[name] = pose.copy()
            told[name][..., :3] = 0
            told[name][window][..., :3] = cv2.resize(
                where, (w, h), interpolation=cv2.INTER_NEAREST_EXACT
            )
        for name, pic in make(told).items():
            seen = (pic[..., :3] * pic[..., 3:])[window]
            # at each texel's middle, not over all it covers: at 5/8 a texel
            # that has not moved would lose to its neighbours in every fifth
            # row and column, here it is always most of its own
            votes[name].append(
                cv2.resize(seen, (cw, ch), interpolation=cv2.INTER_LINEAR)
            )

    out = np.zeros(sheet.shape[:2] + (4,), np.uint8)
    out[..., 3] = 255
    for name, x, y, cw, ch in at:
        cell = sheet[y : y + ch, x : x + cw]
        lab = oklab(cell[..., 2::-1])
        alpha = cell[..., 3]
        vote = np.concatenate(votes[name], -1)[..., : len(every)]
        cls = np.array(every, np.uint8)[vote.argmax(-1)]
        # the rim and the outline by the cut's own texels (classify()), with
        # the outline a cut drew over the side it opened
        cls[(alpha < 200) | (lab[..., 0] < 0.13) | (vote.max(-1) < 0.1)] = OUTLINE
        cls[alpha == 0] = 0
        part, m = shares(cls, lab, alpha > 0, 1.0)
        out[y : y + ch, x : x + cw, 2] = part * STEP
        out[y : y + ch, x : x + cw, 1] = np.round(m * 255).astype(np.uint8)
        if debug:
            cv2.imwrite(str(debug / f"{CUTS}-{name}.png"), picture(cell, part, m, cls))
    return out


def phased(
    a: np.ndarray, ratio: tuple[int, int], oy: int, ox: int
) -> tuple[np.ndarray, tuple[int, int]]:
    """`a` from px (oy, ox), cut to whole texels at `ratio` (num/den), and the
    size it has there (width, height)"""
    num, den = ratio
    h, w = (a.shape[0] - oy) // den * num, (a.shape[1] - ox) // den * num
    return a[oy : oy + h * den // num, ox : ox + w * den // num], (w, h)


def shrunk(a: np.ndarray, ratio: tuple[int, int], oy: int, ox: int) -> np.ndarray:
    """`a` at `ratio` its size from px (oy, ox), as the packer resizes"""
    cut, size = phased(a, ratio, oy, ox)
    return cv2.resize(cut.astype(np.float32), size, interpolation=cv2.INTER_AREA)


def reduced(
    cell: np.ndarray,
    part: np.ndarray,
    m: np.ndarray,
    ratio: tuple[int, int],
    oy: int,
    ox: int,
) -> tuple[np.ndarray, np.ndarray]:
    """a frame's parts at `ratio` (num/den) its size from px (oy, ox): a texel
    each, the part with the most of what it covers and how much of it that
    is. At 1/k a texel is a k x k block; at another ratio (the walk sheet's
    10/31) den px a side make num texels, each covering parts of px as the
    packer's area resize weighs them (its cv2.INTER_AREA)."""
    num, k = ratio
    if num == 1:
        blocks = lambda a, w, h: (
            a.reshape(h, k, w, k).transpose(0, 2, 1, 3).reshape(h, w, k * k)
        )
        (pb, size), (mb, _) = phased(part, ratio, oy, ox), phased(m, ratio, oy, ox)
        pb, mb = blocks(pb, *size), blocks(mb, *size)
        sums = np.stack([(mb * (pb == i)).sum(-1) for i in range(len(REGIONS) + 1)], -1)
        sums[..., 0] = 0
        return sums.argmax(-1).astype(np.uint8), sums.max(-1) / (k * k)
    shares_ = np.stack(
        [shrunk(m * (part == i), ratio, oy, ox) for i in range(len(REGIONS) + 1)], -1
    ).astype(np.float64)
    shares_[..., 0] = 0
    return shares_.argmax(-1).astype(np.uint8), np.clip(shares_.max(-1), 0, 1)


@cache
def script(name: str):
    """another script here as a module: pack-sheets for its table of the
    sheets, how it keys a sheet's background away and finds its frames,
    battle-cuts for how it makes a cut a cell"""
    spec = importlib.util.spec_from_file_location(
        name.replace("-", "_"), ROOT / "scripts" / f"{name}.py"
    )
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def drawn(key: str, debug: Path | None) -> tuple[dict, tuple[int, int]]:
    """A sheet's frames as they were drawn (those it packs), each with its
    parts and shares, and its ratio (texels to sheet px, num/den). For a
    sheet packed only at the maps' size: sorted at the supplied sheet's own
    size, where a belt is rows high, by the battle's rules at the size the
    sheet's hero is to the battle's (the map's hero is half the battle's, so
    a sheet den/num times its map size is den/num/2 the battle's)."""
    pack = script("pack-sheets")
    spec = pack.SHEETS[key]
    num, den = spec["scale"]
    s = den / num / 2
    rgba = pack.load(
        pack.SRC / spec["file"],
        *(spec.get(option, 0) for option in ("despill", "key_hue", "refill")),
    )
    masks = pack.frames_of(rgba, len(spec["names"]), spec["cols"])
    packed = set(spec.get("only", spec["names"]))
    frames = {}
    for name, mask in zip(spec["names"], masks):
        if name not in packed:
            continue
        ys, xs = np.where(mask)
        y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        cut = rgba[y0:y1, x0:x1].copy()
        cut[..., 3] *= mask[y0:y1, x0:x1]
        # no colour where it is empty, as a packed cell has none
        cut[cut[..., 3] == 0] = 0
        # with a margin of den px (a packed texel at 1/k), as a cell has
        # round its frame, and room for every phase reduced() is tried at
        cell = np.zeros((cut.shape[0] + 2 * den, cut.shape[1] + 2 * den, 4), np.uint8)
        cell[den:-den, den:-den] = (
            np.clip(cut[..., [2, 1, 0, 3]], 0, 1) * 255 + 0.5
        ).astype(np.uint8)
        # the two px next to the keyed-out ground are its blend into the
        # outline, opaque where the key took them for the figure's, in the
        # ground's colour: the rim, no part's (as classify() keeps what is
        # under 200)
        empty = (cell[..., 3] < 128).astype(np.uint8)
        rim = cv2.dilate(empty, np.ones((3, 3), np.uint8), iterations=2).astype(bool)
        cell[..., 3][rim] = np.minimum(cell[..., 3][rim], 199)
        cls, _ = classify(cell, s, apart=True)
        lab = oklab(cell[..., 2::-1])
        part, m = shares(cls, lab, cell[..., 3] > 0, s)
        frames[name] = (cell, part, m)
        if debug:
            cv2.imwrite(
                str(debug / f"{key}-drawn-{name}.png"), picture(cell, part, m, cls)
            )
    return frames, (num, den)


def field(
    key: str, frames: dict, ratio: tuple[int, int], debug: Path | None
) -> np.ndarray:
    """A map sheet's map: art drawn den/num times its size (`ratio`, the
    map's to the art's), so each frame takes its parts from the larger frame
    of its name (the battle's at twice the size, or the frame as it was
    drawn, drawn()), laid over it where the two pictures agree best (the
    cells set them on their feet each in its own way), at every phase of
    the art's px to the map's texels (den a side). Its texels are too few
    for the battle's rules (a belt a texel high)."""
    sheet, at = cells(key)
    out = np.zeros(sheet.shape[:2] + (4,), np.uint8)
    out[..., 3] = 255

    def laid(place: tuple) -> tuple:
        """how badly a frame's best phase and place matches, and those"""
        name, x, y, cw, ch = place
        cell = sheet[y : y + ch, x : x + cw].astype(np.float32)
        best = None
        for oy in range(ratio[1]):
            for ox in range(ratio[1]):
                small = shrunk(frames[name][0], ratio, oy, ox)
                sh, sw = small.shape[:2]
                pad = np.zeros((ch + 2 * sh, cw + 2 * sw, 4), np.float32)
                pad[sh : sh + ch, sw : sw + cw] = cell
                # where the half-size frame sits in the cell: the least difference
                score = cv2.matchTemplate(pad, small, cv2.TM_SQDIFF)
                _, _, (bx, by), _ = cv2.minMaxLoc(score)
                err = score[by, bx] / (sh * sw)
                if best is None or err < best[0]:
                    best = (err, bx - sw, by - sh, oy, ox)
        return best

    # a thread a frame (numpy and opencv let go of the lock): at 10/31 there
    # are 961 phases to a frame, at 1/2 four
    with ThreadPoolExecutor() as pool:
        places = list(pool.map(laid, at))
    for (name, x, y, cw, ch), (err, dx, dy, oy, ox) in zip(at, places):
        cell = sheet[y : y + ch, x : x + cw].astype(np.float32)
        part, m = reduced(*frames[name], ratio, oy, ox)
        sh, sw = part.shape
        P = np.zeros((ch, cw), np.uint8)
        M = np.zeros((ch, cw))
        ys, xs = (
            slice(max(dy, 0), min(dy + sh, ch)),
            slice(max(dx, 0), min(dx + sw, cw)),
        )
        src = (slice(ys.start - dy, ys.stop - dy), slice(xs.start - dx, xs.stop - dx))
        P[ys, xs] = part[src]
        M[ys, xs] = m[src]
        # nothing where the map's frame is empty or its rim
        rim = cell[..., 3] < 200
        P[rim] = 0
        M[rim] = 0
        P[M <= 0] = 0
        out[y : y + ch, x : x + cw, 2] = P * STEP
        out[y : y + ch, x : x + cw, 1] = np.round(M * 255).astype(np.uint8)
        if err > 600:
            print(
                f"{key} {name}: the larger frame matches badly ({err:.0f})",
                file=sys.stderr,
            )
        if debug:
            cv2.imwrite(
                str(debug / f"{key}-{name}.png"),
                picture(cell.astype(np.uint8), P, M, None),
            )
    return out


def main() -> None:
    debug = (
        Path(sys.argv[sys.argv.index("--debug") + 1]) if "--debug" in sys.argv else None
    )
    check = "--check" in sys.argv
    if debug:
        debug.mkdir(parents=True, exist_ok=True)
    hero, colours, frames, kinds = battle(debug)
    walk, ratio = drawn("heroWalk", debug)
    maps = {
        "hero": hero,
        "heroField": field("heroField", frames, (1, 2), debug),
        "heroWalk": field("heroWalk", walk, ratio, debug),
        CUTS: cuts(frames, kinds, debug),
    }
    meta: dict = {"parts": REGIONS, "step": STEP, "colours": colours}
    for key in maps:
        sheet, at = cells(key)
        meta[key] = {
            "size": [sheet.shape[1], sheet.shape[0]],
            "sheet": hashlib.sha1(sheet.tobytes()).hexdigest()[:12],
            # each frame's alpha summed: the game paints a frame only where
            # its own sums the same (a sheet packed again without its map)
            "ink": {
                name: int(sheet[y : y + ch, x : x + cw, 3].sum(dtype=np.int64))
                for name, x, y, cw, ch in at
            },
        }
    own = colours_of(walk)
    meta["heroWalk"]["colours"] = {part: own[part] for part in MATCHED}
    text = json.dumps(meta, indent=2) + "\n"
    if check:
        stale = []
        for key, image in maps.items():
            old = cv2.imread(str(OUT / f"{key}.png"), cv2.IMREAD_UNCHANGED)
            if (
                old is None
                or old.shape != image.shape
                or not np.array_equal(old, image)
            ):
                stale.append(f"{key}.png")
        meta_path = OUT / "regions.json"
        # read back, so a formatter's line breaks are no change
        if not meta_path.exists() or json.loads(meta_path.read_text()) != json.loads(
            text
        ):
            stale.append("regions.json")
        if stale:
            print("stale:", ", ".join(stale), "(run scripts/hero-regions.py)")
            sys.exit(1)
        print("hero regions up to date")
        return
    OUT.mkdir(parents=True, exist_ok=True)
    for key, image in maps.items():
        cv2.imwrite(str(OUT / f"{key}.png"), image)
    (OUT / "regions.json").write_text(text)
    print(text, end="")


if __name__ == "__main__":
    main()
