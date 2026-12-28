"""The people's walks asked one way a sheet: IMAGE 2 of those cards
(docs/sprite-prompts/cards/people-ways.js), people.py's dressed dummy on larger
cells, and IMAGE 1 of a villager's, its design seen that way alone.

A card's words and these cells are the same eight (people-ways.js VIEWS and
`goes`, the poses walk.js LEGS), so change them together. The dummy is drawn here
at that size and not enlarged from the 7 x 4 guide, so its lines stay as thin.
It is drawn `lifelike` here alone: the first sheets that came (2026-12-29) took
its looks with its poses, a nose and hands like balls and a body like a box."""

from __future__ import annotations

from collections.abc import Callable
from functools import partial

import cv2
import numpy as np

from .base import FINE, PAPER, Dummy
from .people import PEOPLE, PHASES, Person, from_front, from_side

# a third of the canvas the 7 x 4 cards ask for, and the size the generator draws
WIDE, HIGH = 1248, 832
COLS, ROWS = 4, 2
# the dummy is 200 px tall at 1; the feet lines are that far over the rows' ends
SCALE, UNDER = 1.5, 56
# what the cards allow a picture in its column of 312 px
WIDEST = 270
WAYS = ("front", "back", "side")
# A side is drawn once and the game mirrors it. An NPC's goes to the LEFT, as its
# standing sheet is turned: the game flips a walk by the row it has (npcWalk.ts),
# and an NPC that stopped on a row to the right would stand turned the other way.
# A villager's goes to the RIGHT, as its design's side does.
TO_THE_RIGHT = ("farmer", "fisher", "traveler")


def way_guide(who: str, way: str) -> np.ndarray:
    """Three moments of a step and the stand, and the same with the other foot.
    The foot on the picture's right leads the first row from the front, the one
    on its left from behind, the near one from the side."""
    person: Person = PEOPLE[who]
    canvas = np.full((HIGH * FINE, WIDE * FINE, 3), PAPER, np.uint8)
    right = who in TO_THE_RIGHT
    turn = -1 if way == "side" and not right else 1
    near = "R" if right else "L"
    first = near if way == "side" else "L"
    aside = turn * SCALE * person.aside[WAYS.index(way)]
    for row in range(ROWS):
        lead = first if row == 0 else ("R" if first == "L" else "L")
        for col, phase in enumerate((*PHASES, "stand")):
            x = WIDE / COLS * (col + 0.5) + aside
            ground = HIGH / ROWS * (row + 1) - UNDER
            d = Dummy(canvas, x, ground, turn, SCALE)
            if way == "side":
                from_side(d, near, phase, lead, person, lifelike=True)
            else:
                from_front(d, way == "back", phase, lead, person, lifelike=True)
    out = cv2.resize(canvas, (WIDE, HIGH), interpolation=cv2.INTER_AREA)
    report(out, f"way-{who}-{way}")
    return out


def report(out: np.ndarray, name: str) -> None:
    """Tells of a picture wider than the cards allow or that leaves its cell."""
    ink = np.abs(out.astype(int) - out[2, 2]).sum(axis=2) > 30
    wide, high = WIDE // COLS, HIGH // ROWS
    for row in range(ROWS):
        for col in range(COLS):
            cell = ink[row * high : (row + 1) * high, col * wide : (col + 1) * wide]
            x, y, w, h = cv2.boundingRect(cell.astype(np.uint8))
            if w > WIDEST or min(x, y, wide - x - w, high - y - h) < 12:
                print(
                    f"{name}: row {row + 1} column {col + 1} is {w} x {h} at {x}, {y}"
                )


def way_design(three: np.ndarray, way: str) -> np.ndarray:
    """One of the three figures of a villager's design (sprite-prompt-refs.py
    villager_design: front, back, right side), alone in the middle of a canvas of
    the sheet's proportions, which a generator takes for its own."""
    ink = np.abs(three.astype(int) - three[2, 2]).sum(axis=2) > 60
    cols = np.flatnonzero(ink.any(axis=0))
    parts = np.split(cols, np.flatnonzero(np.diff(cols) > 20) + 1)
    if len(parts) != len(WAYS):
        raise ValueError(f"{len(parts)} figures in a design of {len(WAYS)}")
    part = parts[WAYS.index(way)]
    rows = np.flatnonzero(ink[:, part[0] : part[-1] + 1].any(axis=1))
    figure = three[rows[0] : rows[-1] + 1, part[0] : part[-1] + 1]
    high, wide = figure.shape[:2]
    out = np.empty((HIGH, WIDE, 3), np.uint8)
    out[:] = three[2, 2]
    out[(HIGH - high) // 2 :, (WIDE - wide) // 2 :][:high, :wide] = figure
    return out


# by their files' names in docs/sprite-prompts/refs/
GUIDES: dict[str, Callable[[], np.ndarray]] = {
    f"way-{who}-{way}": partial(way_guide, who, way) for who in PEOPLE for way in WAYS
}
# a villager's, by the way: of its design, all three sides of it in one picture
DESIGNS: dict[str, Callable[[np.ndarray], np.ndarray]] = {
    way: partial(way_design, way=way) for way in WAYS
}
