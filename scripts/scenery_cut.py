"""What the packers of the drawn scenery share (pack-landmarks.py, pack-props.py).

Reading the grids a drawing takes the place of, keying a drawing out of its
sheet, resizing it once, laying the pictures on one sheet, and the pictures to
check them by. The keying itself is pack-sheets.py's, the characters'.
"""

from __future__ import annotations

import importlib.util
import re
import sys
from functools import cache
from pathlib import Path
from types import ModuleType

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "art-src" / "scenery"
OUT = ROOT / "src" / "assets" / "scenery"

LUMA = np.array([0.299, 0.587, 0.114], np.float32)
GRASS = (33, 84, 64)

Box = tuple[int, int, int, int]


@cache
def script(name: str) -> ModuleType:
    """Another of scripts/, whose name is not one a module is imported by."""
    spec = importlib.util.spec_from_file_location(
        name.replace("-", "_"), ROOT / "scripts" / f"{name}.py"
    )
    if spec is None or spec.loader is None:
        sys.exit(f"cannot load scripts/{name}.py")
    module = importlib.util.module_from_spec(spec)
    # a dataclass looks its own module up while it is made
    sys.modules[spec.name] = module
    spec.loader.exec_module(module)
    return module


def option(name: str) -> Path | None:
    """The path given after `name` on the command line."""
    at = sys.argv.index(name) + 1 if name in sys.argv else 0
    if at == len(sys.argv):
        sys.exit(f"{name} needs a path")
    return Path(sys.argv[at]).resolve() if at else None


# ---- the grids ----


def grids_of(source: Path) -> dict[str, np.ndarray]:
    """The textures a file of src/ bakes at ART_PX from the grids written in it, RGBA 0..1, by key."""
    text = source.read_text()
    rows = {
        m[1]: re.findall(r'"([^"]*)"', m[2])
        for m in re.finditer(r"const (\w+) = \[\n(.*?)\n\];", text, re.DOTALL)
    }
    palettes: dict[str, dict[str, int]] = {}
    for m in re.finditer(r"const (\w*PALETTE) = \{(.*?)\};", text, re.DOTALL):
        base = re.search(r"\.\.\.(\w+)", m[2])
        own = {k: int(v, 16) for k, v in re.findall(r"(\w): 0x([0-9a-f]{6})", m[2])}
        palettes[m[1]] = {**(palettes[base[1]] if base else {}), **own}
    names = dict(re.findall(r'const (\w+_KEY) = "([^"]+)";', text))
    out = {}
    for literal, name, grid, palette in re.findall(
        r'makeTexture\(\w+, (?:"([^"]+)"|(\w+)), (\w+), (\w+), ART_PX\)', text
    ):
        if grid not in rows or palette not in palettes:
            continue
        cells = np.zeros((len(rows[grid]), len(rows[grid][0]), 4), np.float32)
        for y, row in enumerate(rows[grid]):
            for x, c in enumerate(row):
                if c != ".":
                    v = palettes[palette][c]
                    cells[y, x] = [v >> 16, v >> 8 & 255, v & 255, 255]
        out[literal or names[name]] = cells.repeat(2, axis=0).repeat(2, axis=1) / 255
    return out


# ---- cutting ----


def bounds(solid: np.ndarray) -> Box:
    """The box of what is set: left, top, right, bottom."""
    ys, xs = np.where(solid)
    return int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1


def keyed(path: Path, spec: dict, own: dict | None = None) -> np.ndarray:
    """
    A sheet with its background keyed out (pack-sheets.py load), by the
    options in `spec` or a drawing's `own`, and without what `erase` boxes in:
    the generator's mark, (x0, y0, x1, y1) each.
    """
    how = {
        k: (own or {}).get(k, spec.get(k, 0)) for k in ("despill", "key_hue", "refill")
    }
    rgba = _loaded(path, *how.values()).copy()
    for x0, y0, x1, y1 in spec.get("erase", []):
        rgba[y0:y1, x0:x1, 3] = 0
    return rgba


@cache
def _loaded(path: Path, despill: float, key_hue: float, refill: float) -> np.ndarray:
    return script("pack-sheets").load(path, despill, key_hue, refill)


def background_of(path: Path) -> np.ndarray:
    """The flat colour a sheet is drawn on, RGB 0..1."""
    raw = cv2.imread(str(path), cv2.IMREAD_COLOR)
    if raw is None:
        sys.exit(f"cannot read {path}")
    corner = raw[:16, :16].astype(np.float64).reshape(-1, 3)
    return np.median(corner, axis=0)[::-1] / 255


def shrunk(cut: np.ndarray, wide: int, tall: int) -> np.ndarray:
    """`cut` resized once with an area filter, its colours weighted by their alpha, so an edge takes none from the empty beside it."""
    pre = cut.copy()
    pre[..., :3] *= pre[..., 3:4]
    small = cv2.resize(pre, (wide, tall), interpolation=cv2.INTER_AREA)
    a = small[..., 3:4]
    small[..., :3] = np.where(a > 1e-4, small[..., :3] / np.maximum(a, 1e-4), 0)
    return small


def set_down(
    small: np.ndarray, left: int, bottom: int, size: tuple[int, int]
) -> np.ndarray:
    """`small` in an empty texture of `size` (w, h) from `left`, its foot on the row over `bottom`; what is past the sides is cut."""
    w, h = size
    tall, wide = small.shape[:2]
    out = np.zeros((h, w, 4), np.float32)
    x0, x1 = max(left, 0), min(left + wide, w)
    out[bottom - tall : bottom, x0:x1] = small[:, x0 - left : x1 - left]
    # nothing under a sixteenth: the resize's faintest fringe
    out[out[..., 3] < 1 / 16] = 0
    return out


# ---- the sheet the game loads ----


def shelved(sizes: dict[str, tuple[int, int]], across: int = 1024) -> dict[str, Box]:
    """A place for each picture on the sheet, in rows, the tallest first: x, y, width, height."""
    places: dict[str, Box] = {}
    x, y, tall = 0, 0, 0
    for key, (w, h) in sorted(sizes.items(), key=lambda s: -s[1][1]):
        if x + w > across:
            x, y, tall = 0, y + tall, 0
        places[key] = (x, y, w, h)
        x, tall = x + w, max(tall, h)
    return places


def write_sheet(
    name: str, textures: dict[str, np.ndarray], marks: dict[str, dict]
) -> None:
    """src/assets/scenery/<name>.png and .json: every picture, where it is (`at`) and what else there is to say of it. With none, a sheet of one empty pixel and {}."""
    places = shelved({k: (p.shape[1], p.shape[0]) for k, p in textures.items()})
    w = max((x + pw for x, _, pw, _ in places.values()), default=1)
    h = max((y + ph for _, y, _, ph in places.values()), default=1)
    sheet = np.zeros((h, w, 4), np.float32)
    for key, (x, y, pw, ph) in places.items():
        sheet[y : y + ph, x : x + pw] = textures[key]
    out = (np.clip(sheet, 0, 1) * 255 + 0.5).astype(np.uint8)
    OUT.mkdir(parents=True, exist_ok=True)
    png = OUT / f"{name}.png"
    cv2.imwrite(str(png), out[..., [2, 1, 0, 3]], [cv2.IMWRITE_PNG_COMPRESSION, 9])
    meta = {key: {"at": list(places[key]), **marks.get(key, {})} for key in textures}
    script("pack-sheets").write_meta(OUT / f"{name}.json", meta)
    print(f"{len(textures)} pictures, {w}x{h}, {png.stat().st_size // 1024} KB")


# ---- the pictures to check it by ----


def over_ground(
    pic: np.ndarray, zoom: int, ground: tuple[int, int, int] = GRASS
) -> np.ndarray:
    """A picture on a flat ground (the town's grass), 0..255 RGB."""
    a = pic[..., 3:4]
    flat = pic[..., :3] * a + np.array(ground, np.float32) / 255 * (1 - a)
    return (flat.repeat(zoom, 0).repeat(zoom, 1) * 255).astype(np.uint8).copy()


def ruled(rgba: np.ndarray, box: Box) -> np.ndarray:
    """A drawing on its sheet, twice its size, with a ruler in sheet px."""
    x0, y0 = max(0, box[0] // 20 * 20 - 20), max(0, box[1] // 20 * 20 - 20)
    pic = rgba[y0 : box[3] + 20, x0 : box[2] + 20]
    out = over_ground(pic, 2)
    for x in range(x0, x0 + pic.shape[1], 20):
        at = (x - x0) * 2
        cv2.line(out, (at, 0), (at, 12 if x % 100 else out.shape[0]), (255,) * 3, 1)
        if x % 40 == 0:
            cv2.putText(out, str(x), (at + 2, 24), 0, 0.4, (255, 255, 0), 1)
    for y in range(y0, y0 + pic.shape[0], 20):
        at = (y - y0) * 2
        cv2.line(out, (0, at), (12 if y % 100 else out.shape[1], at), (255,) * 3, 1)
        if y % 40 == 0:
            cv2.putText(out, str(y), (14, at + 4), 0, 0.4, (255, 255, 0), 1)
    return out


def rim_of(pic: np.ndarray, least: float = 0) -> np.ndarray:
    """The texels at a picture's edge: over `least` opaque, one that is not among the eight about them."""
    solid = pic[..., 3] > least
    inner = cv2.erode(np.pad(solid, 1).astype(np.uint8), np.ones((3, 3), np.uint8))
    return solid & (inner[1:-1, 1:-1] == 0)


def keyed_rim(pic: np.ndarray, background: np.ndarray) -> tuple[int, int]:
    """How many texels are at the picture's edge, and how many of those keep the background's hue."""
    rim = rim_of(pic)
    key = background > (background.max() + background.min()) / 2
    if not key.any() or key.all():
        return int(rim.sum()), 0
    rgb = pic[..., :3]
    spill = rgb[..., key].min(axis=2) - rgb[..., ~key].max(axis=2)
    return int(rim.sum()), int((rim & (spill > 0.1)).sum())
