"""Row 3 of ARENA's standing guide (stand.py): he cheers the fighters on with a
fist that comes out from under his cape, up beside his brow and back."""

from __future__ import annotations

from dataclasses import dataclass

from .base import LIMB, LINE, RIM, Dummy, Point, curve
from .people import CLOTH_DARK, PALE, Arena, Cell
from .stand import HIPS, Arm, Pose

# The cape's half on the RIGHT at rest, as people.py has it and `stand.turned`
# leaves it: its outer side from the shoulder down, its edge from the clasp down.
# Both end at the hem's corners. Points on the picture, from the hips.
OUT: tuple[Point, ...] = ((28, -52), (44, -30), (52, -6))
EDGE: tuple[Point, ...] = ((0, -46), (15, -24), (27, -2))
OUTER, INNER = (60.0, 26.0), (39.0, 31.0)


@dataclass(frozen=True)
class Cheer(Pose):
    """A step of the act, and what its arm does to that half of the cape."""

    out: tuple[Point, ...] = OUT
    edge: tuple[Point, ...] = EDGE
    # Where the cape lies over the elbow: what it covers there, on from the end of
    # the line that crosses the forearm; and that line, if it is not of `edge` but
    # of `out` (the arm is raised, and comes out over the cape's top)
    covers: tuple[Point, ...] = ()
    across: tuple[Point, ...] = ()
    # the fingertips of a hand that is under the cape, past its edge
    tips: tuple[Point, ...] = ()


def on_canvas(c: Cell) -> Dummy:
    """Where a point is drawn as it is, on a layer that moves its points."""
    return Dummy(c.d.canvas, c.d.x, c.d.ground, c.d.way, c.d.scale)


def line(points: tuple[Point, ...], *ends: Point) -> list[Point]:
    """A smooth line through points from the hips, from the feet line."""
    if not points:
        return []
    return [(p[0], p[1] + HIPS) for p in curve([*points, *ends], False)]


class Standing(Arena):
    """His cape goes with the arm that comes out from under it."""

    def mantle(self, c: Cell) -> None:
        pose = getattr(c, "pose", None)
        if not isinstance(pose, Cheer):
            super().mantle(c)
            return
        d = on_canvas(c)
        for x, y in pose.tips:
            d.taper(
                [(x + 10, y + HIPS - 1), (x, y + HIPS)], [6.5, 5.5], LIMB["L"][0], 1.8
            )
        d.shape([*line(pose.out, OUTER), *reversed(line(pose.edge, INNER))], CLOTH_DARK)
        d.stroke([(57, -31), (37, -27)], 2)
        # the other half, the short layer and the clasp stay as people.py's
        out = curve([*c.up([(30, -52), (44, -30), (52, -6)]), (60, -25)], False)
        edge = curve([(39, -20), *c.up([(30, -2), (21, -24), (8, -46)])], False)
        c.d.shape([(-p[0], p[1]) for p in [*out, *edge]], CLOTH_DARK)
        c.d.stroke([(-57, -31), (-37, -27)], 2)
        c.both(
            [(0, -58), (26, -56), (42, -42), (45, -32), (22, -30), (0, -34)], CLOTH_DARK
        )
        c.fold([(-41, -35), (-22, -34), (0, -38), (22, -34), (41, -35)], 1.6)
        c.oval((0, -39), 7, 7, PALE)

    def sleeve(self, c: Cell, own: str, arm: list[Point]) -> None:
        pose = getattr(c, "pose", None)
        if own != "L" or not isinstance(pose, Cheer) or not pose.covers:
            return
        edge = line(pose.across)
        if not edge:
            # from the short layer to below the forearm
            edge = [p for p in line(pose.edge, INNER) if -27 < p[1] - HIPS < 12]
        # half of the line is the cape's to cover, its ends too
        c.d.stroke(edge[2 * bool(pose.across) : -2], 2 * RIM, LINE)
        c.d.shape([*edge, *c.up(list(pose.covers))], CLOTH_DARK, 0)


# the elbow at his side, under the cape
BESIDE = ((50, 10), (49, -12), (45, -27))
# the edge on the wrist of a hand before the belt
LOW = ((0, -46), (16, -30), (27, -19), (30, -4), (34, 14))
ACT: list[Pose] = [
    # out from under the cape, the fist before the belt
    Cheer(
        free=Arm((16, -12), (34, -15), "fist"),
        edge=LOW,
        covers=BESIDE,
    ),
    # before the chest, clear of the clasp, the elbow at his side
    Cheer(
        free=Arm((13, -28), (38, -11), "fist"),
        edge=((0, -46), (22, -32), (33, -19), (35, -4), (36, 14)),
        covers=BESIDE,
    ),
    # beside his ear, the forearm upright; a grin
    Cheer(
        free=Arm((60, -80), (59, -28), "fist"),
        mouth="smile",
        out=((28, -52), (49, -46), (71, -37), (72, -20), (64, 2)),
        edge=((0, -46), (18, -30), (32, -10), (37, 12)),
        across=((50, -45.7), (60, -42.5), (69, -38.5)),
        covers=((70, -36), (69.5, -16), (49.5, -16), (49.5, -45)),
    ),
    # level with his brow, the elbow out at the height of the shoulder
    Cheer(
        free=Arm((62, -97), (66, -43), "fist"),
        mouth="open",
        bent=-1,
        out=((28, -54), (50, -56), (77, -54), (78, -38), (68, -10)),
        edge=((0, -46), (18, -32), (34, -12), (38, 10)),
        across=((55, -56.2), (66, -56), (76, -54.5)),
        covers=((76.5, -50), (76.5, -33), (55.5, -32), (54.5, -55)),
    ),
    # down to the shoulder, the elbow at his side, the cape's edge behind it: a nod
    Cheer(
        free=Arm((42, -43), (38, -14), "fist"),
        bent=2,
        out=((28, -52), (46, -34), (55, -14), (57, 4)),
        edge=((0, -46), (30, -34), (43, -20), (42, -2), (40, 14)),
    ),
    # before the belt again, opening, the palm to the body
    Cheer(
        free=Arm((19, -12), (35, -15), "half", 255),
        edge=LOW,
        covers=BESIDE,
    ),
    # under the cape but for the fingertips
    Cheer(
        edge=((0, -46), (13, -28), (15, -6), (24, 12)),
        tips=((8, -11), (7, -5), (8.5, 1)),
    ),
]
WHO = Standing()
