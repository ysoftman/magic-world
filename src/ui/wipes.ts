import Phaser from "phaser";
import { ART_PX, readableCanvas } from "../pixelart";
import { drawWipe, inOrder, WIPE_H, WIPE_W, type WipeKind } from "../wipeMaps";
import { skyOverlay } from "./NightOverlay";
import { wipeInNext } from "./sceneWipe";

// The cover a fight begins behind: the region's own shape (wipeMaps.ts)
// closes over the field in encounterOut's 300ms and, the battle up under it,
// draws back off. A field come back to from a fight opens out of the black in
// the same shape, and a hero woken at home opens its eyes. A map left on foot
// is sceneWipe.ts's.
//
// Drawn by a scene of its own over all the others: what it covers ends while
// it is still up, and the field's camera goes to black and mosaic (fx.ts
// encounterOut), which would take a sprite of the field with it. That scene is
// kept paused: it is drawn, but takes no input and is not among the active
// scenes. Nothing waits for it: no input is held and no start is put off.

interface Look {
  /** the leading edge, brightest first */
  edge: readonly number[];
  /** what it covers with, wipeMaps' TONES, darkest first */
  tones: readonly number[];
  /** it draws back the way it came, the middle first, rather than on across */
  back?: boolean;
  /** gives its own light: the rest is under the field's sky, or a night's leaves blazed */
  glows?: boolean;
}
const LOOKS: Record<WipeKind, Look> = {
  rock: { edge: [0x9aa3c7, 0x5f678c, 0x3b4163], tones: [0x0a0b14, 0x161827, 0x20243a, 0x2f3552], back: true },
  leaf: { edge: [0xd9f27a, 0x7fc94f, 0x2f7d3e], tones: [0x07140e, 0x0f2b1c, 0x17402a, 0x276040] },
  frost: { edge: [0xf2fbff, 0xa9dcf7, 0x5a9fd6], tones: [0x0f1d3a, 0x152749, 0x2b4d80, 0x5b8fc4], back: true },
  flame: { edge: [0xfff1a8, 0xffb13d, 0xf2571d, 0x9c1f14], tones: [0x120608, 0x22090b, 0x3a0f0f, 0x5c1a12], glows: true },
  void: { edge: [0xe6c8ff, 0xa45cff, 0x5a26b0], tones: [0x07040f, 0x120a24, 0x20103d, 0x3d1f73], back: true, glows: true },
  slash: { edge: [0xffe9a8, 0xd9a441, 0x6b4a2a], tones: [0x0b0b1e, 0x14152f, 0x1f2145, 0x3a3d73] },
};

const REGIONS: Record<string, WipeKind> = {
  Dungeon: "rock",
  Forest: "leaf",
  Snow: "frost",
  Volcano: "flame",
  Abyss: "void",
  Town: "slash",
};

const KEY = "Wipe"; // the scene and its texture
const EDGE = 44; // how wide the leading edge is, of the sweep's 256
const OPEN_MS = 240;
const ENTER_MS = 320;
// off a battle whose first blow is the foe's (FIRST STRIKE): with the frames
// it settles in, gone before that blow's cue can come (PARRY_HOLD_MS, 150)
const HURRIED_MS = 90;
const WAKE_MS = 1000;
// the frames a new scene gets to draw itself behind the cover: its first has its create() in it
const SETTLE_FRAMES = 2;
// a cover nothing came to open is taken off
const STUCK_MS = 4000;

interface Drawn {
  tone: Uint8Array;
  order: Uint32Array;
  from: Uint32Array;
}
// the region's and the town's: 1.4MB each, so the one left goes
const drawn = new Map<WipeKind, Drawn>();

const kindOf = (scene: Phaser.Scene): WipeKind | undefined => REGIONS[scene.sys.settings.key];

/** Work for the warm queue: draws the shape of `scene`'s region, or null if it is there. */
export function wipeWork(scene: Phaser.Scene): Iterator<void> | null {
  coverOf(scene.game);
  const kind = kindOf(scene);
  if (!kind || drawn.has(kind)) return null;
  return (function* () {
    const map = yield* drawWipe(kind);
    for (const k of drawn.keys()) if (k !== "slash") drawn.delete(k);
    drawn.set(kind, { tone: map.tone, ...inOrder(map.when) });
  })();
}

const abgr = (c: number): number => (0xff000000 | ((c & 0xff) << 16) | (c & 0xff00) | (c >> 16)) >>> 0;

// `colours` as they look under the sky over `scene`
function underSky(colours: readonly number[], look: Look, scene: Phaser.Scene): number[] {
  const sky = look.glows ? 0xffffff : skyOverlay(scene.sys.settings.key);
  const of = (c: number, shift: number): number => Math.round((((c >> shift) & 255) * ((sky >> shift) & 255)) / 255) << shift;
  return colours.map((c) => abgr(of(c, 16) | of(c, 8) | of(c, 0)));
}

type Mode = "off" | "close" | "held" | "settle" | "open" | "wake";

const BLACK = 0xff000000;
// what an opening eye sees through, dark to clear: each a little inside the last
const LIDS: ReadonlyArray<readonly [number, number]> = [
  [1, 0xd0000000],
  [0.93, 0x90000000],
  [0.86, 0x48000000],
  [0.79, 0],
];

class Cover {
  private readonly texture: Phaser.Textures.CanvasTexture;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly image: ImageData;
  private readonly cells: Uint32Array;
  private readonly scene: Phaser.Scene;
  private mode: Mode = "off";
  private map!: Drawn;
  private edge: number[] = [];
  private tones: number[] = [];
  private readonly paint = [0, 0, 0, 0];
  private back = false;
  private ms = 0;
  private openMs = 0;
  // how it opens, and the scene whose hero wakes
  private way: "open" | "wake" = "open";
  private onto: Phaser.Scene | null = null;
  private clock = 0;
  private done = 0; // the sweep as last drawn, 0..256 + EDGE

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    const canvas = readableCanvas(WIPE_W, WIPE_H);
    this.ctx = canvas.getContext("2d") as CanvasRenderingContext2D;
    this.image = this.ctx.createImageData(WIPE_W, WIPE_H);
    this.cells = new Uint32Array(this.image.data.buffer);
    this.texture = scene.textures.addCanvas(KEY, canvas) as Phaser.Textures.CanvasTexture;
    scene.add.image(0, 0, KEY).setOrigin(0).setScale(ART_PX);
    scene.game.events.on(Phaser.Core.Events.POST_STEP, (_time: number, delta: number) => this.step(delta));
  }

  close(kind: WipeKind, map: Drawn, scene: Phaser.Scene, ms: number): void {
    this.dress(kind, map, scene, false);
    this.cells.fill(0);
    // shut a frame before the field is gone
    this.openMs = OPEN_MS;
    this.start("close", ms - 20);
  }

  /** The scene behind has been asked for: off it once it has drawn. */
  release(): void {
    // a stalled frame can end the fade before this is shut
    if (this.mode === "close") this.fill();
    else if (this.mode !== "held") return;
    this.start("settle", 0);
  }

  /** Off the scene now starting as its hero's eyes open. */
  wake(scene: Phaser.Scene): void {
    this.cells.fill(BLACK);
    this.show();
    this.start("settle", 0);
    this.onto = scene;
    this.way = "wake";
  }

  /** Off the scene now starting, from black. */
  enter(kind: WipeKind, map: Drawn, scene: Phaser.Scene): void {
    this.dress(kind, map, scene, true);
    this.fill();
    this.openMs = ENTER_MS;
    this.start("settle", 0);
  }

  private dress(kind: WipeKind, map: Drawn, scene: Phaser.Scene, black: boolean): void {
    const look = LOOKS[kind];
    this.map = map;
    this.edge = underSky(look.edge, look, scene);
    this.tones = black ? look.tones.map(() => BLACK) : underSky(look.tones, look, scene);
    this.back = !!look.back;
    this.way = "open";
  }

  private start(mode: Mode, ms: number): void {
    this.mode = mode;
    this.clock = 0;
    this.done = 0;
    this.ms = ms;
    this.scene.sys.setVisible(mode !== "off");
  }

  private fill(): void {
    const { tone } = this.map;
    for (let i = 0; i < tone.length; i++) this.cells[i] = this.tones[tone[i]];
    this.show();
  }

  private show(): void {
    this.ctx.putImageData(this.image, 0, 0);
    this.texture.refresh();
  }

  private step(delta: number): void {
    if (this.mode === "off") return;
    const { mode } = this;
    // a frame that stalled is not made up for by a jump (nor, on a slow
    // machine, left to keep the view covered), but closing keeps the fade's time
    const closing = mode === "close";
    this.clock += closing ? delta : Math.min(delta, 50);
    const t = this.ms ? Math.min(1, this.clock / this.ms) : 1;
    if (closing) {
      this.sweep(t, true);
      if (t >= 1) this.start("held", 0);
    } else if (mode === "held") {
      if (this.clock > STUCK_MS) this.start("settle", 0);
    } else if (mode === "settle") {
      if (++this.done <= SETTLE_FRAMES) return;
      if (this.way === "open") this.start("open", this.struck() ? HURRIED_MS : this.openMs);
      else this.start("wake", WAKE_MS);
    } else {
      if (mode === "wake") this.lids(t);
      else this.sweep(t, false);
      if (t < 1) return;
      this.start("off", 0);
      this.onto = null;
    }
  }

  // the battle under it opens with the foe's blow
  private struck(): boolean {
    const { sys } = this.scene.scene.get("Battle") ?? {};
    return !!sys?.isActive() && (sys.settings.data as { opening?: string }).opening === "foe";
  }

  // the hero's row of cells on the screen, wherever it has walked to
  private heroRow(): number {
    const camera = this.onto?.cameras?.main;
    const hero = (this.onto as { player?: { y: number } } | null)?.player;
    return hero && camera ? (hero.y - camera.scrollY) / ART_PX : WIPE_H / 2;
  }

  // two lids of black, level with the hero: they part, fall half to again, and open
  private lids(t: number): void {
    const cy = this.heroRow();
    const cx = WIPE_W / 2;
    const peek = 0.16;
    const open =
      t < 0.3
        ? peek * Math.sin((t / 0.3) * (Math.PI / 2))
        : t < 0.46
          ? peek * (1 - 0.75 * Math.sin(((t - 0.3) / 0.16) * (Math.PI / 2)))
          : 0.04 + 1.5 * ((t - 0.46) / 0.54) ** 2.2;
    const { cells } = this;
    cells.fill(BLACK);
    for (let y = 0; y < WIPE_H; y++) {
      // an eye's outline, its corners past the screen's sides
      for (const [lid, colour] of LIDS) {
        const h = open * WIPE_H * lid;
        const k = Math.abs(y - cy) / h;
        if (!(k < 1)) continue;
        const reach = Math.sqrt(1 - k) * WIPE_W * (0.62 + open);
        const [a, b] = [Math.max(0, Math.round(cx - reach)), Math.min(WIPE_W, Math.round(cx + reach))];
        if (b > a) cells.fill(colour, y * WIPE_W + a, y * WIPE_W + b);
      }
    }
    this.show();
  }

  // Only the cells the edge is crossing are drawn over: about a quarter of
  // the screen a frame. Closing, a cell goes clear, edge, tone; opening,
  // tone, edge (its dark end first), clear.
  private sweep(t: number, closing: boolean): void {
    const { tone, order, from } = this.map;
    const { edge, tones, cells, paint } = this;
    const to = t * (256 + EDGE);
    const flip = !closing && this.back;
    for (let w = Math.max(0, Math.floor(this.done - EDGE)); w <= Math.min(255, Math.floor(to)); w++) {
      const d = (to - w) / EDGE;
      const at = flip ? 255 - w : w;
      // the brightest is the thinnest
      const n = edge.length - 1;
      const k = Math.min(n, Math.floor(Math.max(0, d) ** 0.6 * (n + 1)));
      const bright = closing ? k : n - k;
      // the edge keeps the shape's own light and shade, a step down for each
      for (let s = 0; s < 4; s++) paint[s] = d >= 1 ? (closing ? tones[s] : 0) : edge[Math.min(n, bright + (s > 1 ? 0 : 2 - s))];
      for (let i = from[at]; i < from[at + 1]; i++) {
        const cell = order[i];
        cells[cell] = paint[tone[cell]];
      }
    }
    this.done = to;
    this.show();
  }
}

let cover: { game: Phaser.Game; it: Cover | null } | null = null;

// the cover of `game`, made ahead of its first use: a scene added while the
// others run is only there from the next frame
function coverOf(game: Phaser.Game): Cover | null {
  if (cover?.game === game) return cover.it;
  const mine: { game: Phaser.Game; it: Cover | null } = { game, it: null };
  cover = mine;
  game.scene.add(
    KEY,
    {
      create(this: Phaser.Scene) {
        mine.it = new Cover(this);
        this.sys.setVisible(false);
        this.scene.pause();
      },
    },
    true,
  );
  return null;
}

/** The region's shape closes over `scene` in `ms`; the returned call, made as the next scene is asked for, lets it open again. */
export function closeOver(scene: Phaser.Scene, ms: number): () => void {
  const it = coverOf(scene.game);
  const kind = kindOf(scene);
  const map = kind && drawn.get(kind);
  if (!it || !kind || !map) return () => {};
  it.close(kind, map, scene, ms);
  return () => it.release();
}

/** `scene`, starting, comes out of the black: in its region's shape, or as its hero's eyes open. */
export function openInto(scene: Phaser.Scene, how: "shape" | "wake"): void {
  const it = coverOf(scene.game);
  const kind = kindOf(scene);
  const map = kind && drawn.get(kind);
  if (!it || !kind) return;
  if (how === "wake") it.wake(scene);
  else if (map) it.enter(kind, map, scene);
  // left for its fight before the shape was drawn: as a map walked into opens
  else wipeInNext(scene);
}
