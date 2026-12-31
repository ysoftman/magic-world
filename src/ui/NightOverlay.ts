import Phaser from "phaser";
import { GAME_HEIGHT, GAME_WIDTH, PIXEL } from "../config";
import { GameState, nightFactor } from "../gameState";
import { TILE } from "../levels";
import { seasonLook } from "../season";
import { addGroundShade } from "./shadeFx";
import { addSkyShade } from "./skyShade";

// One night look shared by every scene. Before this, the overworld faded a
// 0x1a1a4a wash in and out with the clock while the cave and the forest sat
// under a fixed 0x0a0a2a that ignored the time of day entirely.
//
// The night is one MULTIPLY-blended rectangle: each channel of what's under it
// scaled by the rectangle's colour. It used to be that navy laid on at 0.45
// (NORMAL blend), which also lifted every dark pixel toward the navy, so an
// outline, an eye or a name tag's stroke greyed out and the hero went flat on
// the grass (skin 2.88:1 against it, the tunic 1.41). A multiply darkens
// without the haze, so what was darker stays darker: at the same grass
// brightness skin is 3.58:1, the tunic 1.73 (1.75 by day), a name tag
// 1.4-1.5x its old contrast with its stroke.
const WHITE = 0xffffff;

// Full night on open ground: the cast at a gloom of NIGHT_RANGE, chosen so
// the grass ends up as bright as under the old navy. Blue over green over
// red, as moonlight, but no more blue than 1.3x the green: past that the
// red and blue left in a face outweigh its green and skin turns mauve (the
// first try, 0x9ea8ff, did). Here skin is a warm grey (hue 16, 12 at the
// darkest) and white a pale steel blue. A step more green than the 0xa1b5eb
// it was picked as: that left the darkest skin's green two or three levels
// over its blue, so a rounding at the edge of the night took a face under
// hue 8 (7.5 in the winter town at 05:06).
const NIGHT_CAST = 0xa1b6eb;

// How dark full night gets on open ground, as `gloom`. Enclosed scenes pass a
// smaller range and carry a constant `ambient` instead, so their own gloom
// stays but dusk and dawn still read the same way everywhere. Up to it the
// cast comes up linearly from white; past it (the forest's 0.55, the cave's
// 0.6, the snow field's 0.75 with SNOW_EXTRA_GLOOM) the cast only dims,
// keeping its hue, by DEEP_DIM per unit of gloom: about as dark as the old
// navy, a shade lighter at the deepest, where every extra step of darkness
// costs the fighters more contrast (the cave's skin is 3.2:1 to the old 2.19).
export const NIGHT_RANGE = 0.45;
const DEEP_DIM = 0.7;

// Light ground and open sky keep more of their brightness under a multiply
// than they did under the old navy, which pulled the brightest pixels down
// the most: matched on the grass, snow (the snow field, the town in winter)
// and the town's battle sky came out 1.2-1.5x as bright as before at night,
// nearer a blue evening than night. They take this much more gloom at full
// night, which brings them back to about their old brightness, as grey: the
// night's colour comes up with the clock there too (nightBlue).
const SNOW_EXTRA_GLOOM = 0.2;
const SKY_EXTRA_GLOOM = 0.15;
const snowy = (sceneKey: string): boolean => sceneKey === "Snow" || seasonLook(sceneKey.toLowerCase()) === "winter";

// Encounters get riskier after dark by the same factor in every scene.
export const NIGHT_ENCOUNTER_MULT = 1.8;

// The sky through the day, multiplied in with the night's cast: [hour,
// factor], interpolated in between, white (nothing) outside 05:00..20:00 (the
// night alone) or across 07:00..18:00 (clear daylight). Dusk goes gold,
// orange, rose, purple and hands over to the night's cast as the dark comes
// up at 19:30..20:00; dawn comes up pink under the last of the night and
// leaves gold. Every factor keeps green over blue or red over green, so a
// face stays warm (hue 8..31) at every hour, and each takes off a little more
// than the one before it toward the night: a mid-grey keeps 90% at 18:15,
// 72% at 19:00, 60% at 19:30, 49% under the night's cast, never darker than
// the night it hands over to. The old NORMAL wash's pinks and purples, made
// into factors, took so much green off that 19:15 came out nearly as dark as
// the night, and the dawn's purple under the night's cast turned faces mauve.
// Two stops sit a few levels off the colour they were picked as, where a face
// at the edge of the range fell out of it: 06:30's gold over day skin, itself
// hue 30.6 (0xfff0d4, 31.3 by a rounding), and 19:30's purple over the snow
// field's standing blue (0xdcc0e6, 7.6).
type SkyStop = readonly [hour: number, factor: number];
const OPEN_SKY: readonly SkyStop[] = [
  [5.0, WHITE],
  [5.5, 0xfff2ee],
  [6.0, 0xffd8dc],
  [6.5, 0xfff0d8],
  [7.0, WHITE],
  [18.0, WHITE],
  [18.5, 0xffe4c4],
  [19.0, 0xffcfcf],
  [19.5, 0xdcc3e6],
  [20.0, WHITE],
];
// The crater's sky through its ash: the same hours pulled red, so sunset
// reads as the smog catching fire rather than a pastel sky over lava.
const EMBER_SKY: readonly SkyStop[] = [
  [5.0, WHITE],
  [5.5, 0xfff0e8],
  [6.0, 0xffd0bc],
  [6.5, 0xffe0bc],
  [7.0, WHITE],
  [18.0, WHITE],
  [18.5, 0xffd4b8],
  [19.0, 0xf8bcb0],
  [19.5, 0xd8b4c4],
  [20.0, WHITE],
];
// Which scenes see the sky, and how much of it. The cave has none and keeps
// the plain night; the forest sees it through the canopy, a little fainter.
const SKY_BY_SCENE: Record<string, { stops: readonly SkyStop[]; strength: number }> = {
  Town: { stops: OPEN_SKY, strength: 1 },
  Snow: { stops: OPEN_SKY, strength: 1 },
  Forest: { stops: OPEN_SKY, strength: 0.8 },
  Volcano: { stops: EMBER_SKY, strength: 1 },
};

// nightFactor()'s ramps (05:30..06:00 and 19:30..20:00) on the unrounded
// clock: nightFactor() reads whole minutes, which at TIME SPEED 20 steps the
// dark every third frame
function darkness(h: number): number {
  if (h >= 6 && h < 19.5) return 0;
  if (h >= 20 || h < 5.5) return 1;
  return h < 6 ? (6 - h) / 0.5 : (h - 19.5) / 0.5;
}

function mix(a: number, b: number, t: number): number {
  const ch = (shift: number): number => Math.round(((a >> shift) & 0xff) * (1 - t) + ((b >> shift) & 0xff) * t) << shift;
  return ch(16) | ch(8) | ch(0);
}

function multiply(a: number, b: number): number {
  const ch = (shift: number): number => Math.round((((a >> shift) & 0xff) * ((b >> shift) & 0xff)) / 255) << shift;
  return ch(16) | ch(8) | ch(0);
}

function skyAt(stops: readonly SkyStop[], h: number): number {
  for (let i = 0; i + 1 < stops.length; i++) {
    const [h0, c0] = stops[i];
    const [h1, c1] = stops[i + 1];
    if (h >= h0 && h < h1) return mix(c0, c1, (h - h0) / (h1 - h0));
  }
  return WHITE;
}

// The night's multiply factor at `gloom` (see NIGHT_RANGE), its colour come
// up no further than `blue`: whatever gloom is left over only dims, by
// DEEP_DIM per unit, as past NIGHT_RANGE.
function nightCast(gloom: number, blue = gloom): number {
  const cast = Math.min(gloom, blue, NIGHT_RANGE);
  return multiply(mix(WHITE, NIGHT_CAST, cast / NIGHT_RANGE), mix(0, WHITE, 1 - DEEP_DIM * (gloom - cast)));
}

// How far the night's colour has come up at `h`: with the clock, as on open
// ground, or as far as the scene's own `ambient` keeps it all day. The sky's
// dusk and dawn colours fade across the same half hour, 19:30..20:00 and
// 05:30..06:00, so a scene whose gloom brought the colour up faster than that
// (the forest's ambient, the snow's extra) put the whole cast under the last
// of the purple and the pink: faces went mauve (hue 345 in the winter forest
// at 19:45, 0 in the forest at 19:52, 6 at 05:45 in the winter forest). Past
// this the dark is grey, so each scene still gets as dark as before at each
// minute (luma within 0.014) and full night and day are the same factor.
const nightBlue = (h: number, ambient: number): number => Math.max(ambient, darkness(h) * NIGHT_RANGE);

const clockHour = (): number => (GameState.minutes / 60) % 24;

// The sky's tint times the night's cast: two multiplies are one, so a single
// rectangle carries both.
function overlayAt(sceneKey: string, h: number, gloom: number, ambient = 0): number {
  const sky = SKY_BY_SCENE[sceneKey];
  return multiply(sky ? mix(WHITE, skyAt(sky.stops, h), sky.strength) : WHITE, nightCast(gloom, nightBlue(h, ambient)));
}

/**
 * The open-ground MULTIPLY factor over `sceneKey`'s sky right now: white (no
 * change) by day, NIGHT_CAST by night, the scene's dawn or dusk in between.
 * For the battle screen's backdrop, so a fight picks up the sky of the field
 * it started in.
 */
export function skyOverlay(sceneKey: string): number {
  const h = clockHour();
  const extra = snowy(sceneKey) ? SNOW_EXTRA_GLOOM : sceneKey === "Town" ? SKY_EXTRA_GLOOM : 0;
  return overlayAt(sceneKey, h, darkness(h) * (NIGHT_RANGE + extra));
}

// A lamp someone lights (NightLight.lamp) comes up across late dusk,
// 19:00..20:00, ahead of the dark's own 19:30..20:00, and goes out with it
// at dawn.
function lampLevel(h: number, dark: number): number {
  return h >= 19 && h < 20 ? Math.max(dark, h - 19) : dark;
}

// Lamps (addLights) light what's under them through a lightmap: a
// screen-sized texture filled with the overlay's factor, each lamp's glow
// added into it, the lot multiplied over the scene in the rectangle's place.
// Inside a lamp the factor climbs back toward white, so the art comes back to
// its own colours and its dark pixels stay dark. Added straight over the
// multiply (ADD), a glow lifted everything under it by the same amount
// instead: halfway out of the forge's light its black doorway came out
// orange-brown (L* 4 by day, 16 under the glow; 5 now), and a face at the
// hearth lost contrast it had in the plain dark (skin to eye 12.0:1 by day,
// 6.1 at night, 5.5 in the glow; 8.5 now, with the halo below). The lightmap
// is shown with the first lamp, so a scene without any keeps the single
// rectangle.
//
// Its texture is one for the game (LIGHTMAP_KEY, 3.7MB, made by the first
// scene with a lamp): each scene with lamps used to make its own
// RenderTexture, whose framebuffer Phaser checks as it makes it
// (checkFramebufferStatus), a wait on whatever the GPU had in flight: 0.4-13ms
// of every create of the town, the volcano and the cave. Each scene records
// its own fill and lamps into it, and lets go of them at its SHUTDOWN.
//
// The lightmap only gives the art back, though: a lantern's art comes back
// as it is by day, unlit, and the forge's doorway is black. So each lamp also
// keeps a halo at its source, HALO_RADIUS of its radius, ADD over the
// overlay; what stands in the rest of its light is lit without the wash. An
// air glow (NightLight.air) is all halo, at its full radius: light in the air
// rather than on things, for ground the lightmap couldn't show it on (the
// cave's and the ABYSS's floor are near black by day too). Both draw just
// over the overlay and under Ambient's fireflies and embers (90.5) and the
// area title (95).
const LIGHT_DEPTH = 90.4;
const HALO_RADIUS = 0.5;
// The swell of a pulsing light: slow and shallow, a glow breathing rather
// than anything that reads as a flicker or a flash.
const PULSE_SWING = 0.12;

/** A soft glow in world space that comes up as the scene gets dark. */
export interface NightLight {
  x: number;
  y: number;
  /** glow radius in px; snapped to the PIXEL grid */
  radius: number;
  color: number;
  /** alpha at full darkness */
  strength: number;
  /** ms for one slow swell; leave out for a steady light */
  pulseMs?: number;
  /** lit by someone (a window), so on before full dark; see lampLevel */
  lamp?: boolean;
  /** a glow in the air, added over the dark, instead of light on what's under it (see LIGHT_DEPTH) */
  air?: boolean;
}

/**
 * One light per `block` x `block` patch of tiles holding any of `ids`, at the
 * centroid of those tiles, instead of one per tile: a lava field is dozens of
 * tiles, and overlapping ADD glows would also stack into a white-hot blob.
 */
export function lightsOverTiles(
  level: readonly (readonly number[])[],
  ids: ReadonlySet<number>,
  light: Omit<NightLight, "x" | "y">,
  block = 3,
): NightLight[] {
  const lights: NightLight[] = [];
  for (let by = 0; by < level.length; by += block) {
    for (let bx = 0; bx < (level[0]?.length ?? 0); bx += block) {
      let n = 0;
      let sx = 0;
      let sy = 0;
      for (let y = by; y < by + block; y++)
        for (let x = bx; x < bx + block; x++)
          if (ids.has(level[y]?.[x] ?? -1)) {
            n++;
            sx += x;
            sy += y;
          }
      if (n > 0) lights.push({ ...light, x: (sx / n + 0.5) * TILE, y: (sy / n + 0.5) * TILE });
    }
  }
  return lights;
}

// the lightmap's texture, the game's (see above)
const LIGHTMAP_KEY = "night-lightmap";
// the overlay whose fill and lamps the texture holds now
let lightmapOwner: NightOverlay | null = null;

function lightmapTexture(scene: Phaser.Scene): Phaser.Textures.DynamicTexture | null {
  const made = scene.textures.exists(LIGHTMAP_KEY) ? scene.textures.get(LIGHTMAP_KEY) : null;
  if (made instanceof Phaser.Textures.DynamicTexture) return made;
  return made ? null : scene.textures.addDynamicTexture(LIGHTMAP_KEY, GAME_WIDTH, GAME_HEIGHT);
}

type RenderWebGL = (
  renderer: Phaser.Renderer.WebGL.WebGLRenderer,
  src: Phaser.GameObjects.GameObject,
  drawingContext: Phaser.Renderer.WebGL.DrawingContext,
  parentMatrix?: Phaser.GameObjects.Components.TransformMatrix,
) => void;
const imageRender = (Phaser.GameObjects.Image.prototype as unknown as { renderWebGL: RenderWebGL }).renderWebGL;

// The lightmap as a scene shows it: an Image of the shared texture that
// replays the texture's recording each time it is drawn, then draws it, as a
// RenderTexture in render mode "all" does (Phaser 4.2.1's
// RenderTextureWebGLRenderer). Drawn there, inside the frame's render, the
// recording's callback reads the main camera after it has scrolled for the
// frame (followCamera). A render step, called without `this`: `src` is the image.
class LightmapImage extends Phaser.GameObjects.Image {
  renderWebGL(
    renderer: Phaser.Renderer.WebGL.WebGLRenderer,
    src: Phaser.GameObjects.GameObject,
    drawingContext: Phaser.Renderer.WebGL.DrawingContext,
    parentMatrix?: Phaser.GameObjects.Components.TransformMatrix,
  ): void {
    ((src as LightmapImage).texture as Phaser.Textures.DynamicTexture).render();
    imageRender(renderer, src, drawingContext, parentMatrix);
  }
}

// what each scene's overlay multiplies its map by now
const fills = new WeakMap<Phaser.Scene, number>();
/** What the dark multiplies `scene`'s map by now, away from any lamp: white by day. */
export const nightOver = (scene: Phaser.Scene): number => fills.get(scene) ?? WHITE;

export class NightOverlay {
  // the overlay on its own, or the lightmap's fill once there's a lamp
  private rect: Phaser.GameObjects.Rectangle;
  private lightmap?: LightmapImage;
  // the lightmap's glows, off the display list
  private lamps: Phaser.GameObjects.Image[] = [];
  private ambient: number;
  private range: number;
  private scene: Phaser.Scene;
  private lights: Array<{ img: Phaser.GameObjects.Image; strength: number; pulseMs?: number; lamp?: boolean; phase: number }> = [];

  constructor(scene: Phaser.Scene, ambient = 0, range = NIGHT_RANGE) {
    this.scene = scene;
    this.ambient = ambient;
    this.range = range + (snowy(scene.sys.settings.key) ? SNOW_EXTRA_GLOOM : 0);
    this.rect = scene.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, nightCast(ambient))
      .setBlendMode(Phaser.BlendModes.MULTIPLY)
      .setScrollFactor(0)
      .setDepth(90);
    // and the light of the day over the same map: what it leaves on the ground
    addGroundShade(scene);
    addSkyShade(scene);
    // the shared texture must not keep this scene's objects (and the scene) once it's gone
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.releaseLightmap());
  }

  // Call every frame; the dark ramps across dusk and dawn and the sky's colour
  // is interpolated, so this is a fade rather than a switch. Returns
  // nightFactor() for the callers that time their own night things by it.
  update(): number {
    const h = clockHour();
    const gloom = this.ambient + darkness(h) * this.range;
    const color = overlayAt(this.scene.sys.settings.key, h, gloom, this.ambient);
    // under a white factor a lamp has nothing to give back either
    this.rect.setFillStyle(color);
    fills.set(this.scene, color);
    (this.lightmap ?? this.rect).setVisible(color !== WHITE);
    // Lights follow this overlay's own darkness, not the clock alone, and not
    // the sky: outdoors that's the night's ramp, while the always-dim cave
    // and crater keep a standing glow that grows after dark. Lamps come on a
    // little ahead of it.
    const dark = gloom / (this.ambient + this.range);
    const now = this.scene.time.now;
    for (const l of this.lights) {
      const swell = l.pulseMs ? 1 + PULSE_SWING * Math.sin((now / l.pulseMs) * Math.PI * 2 + l.phase) : 1;
      l.img.setAlpha(l.strength * (l.lamp ? lampLevel(h, dark) : dark) * swell);
    }
    return nightFactor();
  }

  /**
   * Adds glows that come up with the dark: lamps in the lightmap, so a lit
   * window or a lava pool gives back the colours around it at night, or air
   * glows over the overlay (see LIGHT_DEPTH). Returns the images, in world
   * space either way, so a caller can move them with what they belong to (the
   * map editor's house).
   */
  addLights(lights: readonly NightLight[]): Phaser.GameObjects.Image[] {
    const images: Phaser.GameObjects.Image[] = [];
    for (const l of lights) {
      // out of step with each other, so a whole field never breathes as one;
      // a lamp and its halo in step
      const phase = Math.random() * Math.PI * 2;
      const glow = (img: Phaser.GameObjects.Image): Phaser.GameObjects.Image => {
        img.setTint(l.color).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0);
        this.lights.push({ img, strength: l.strength, pulseMs: l.pulseMs, lamp: l.lamp, phase });
        images.push(img);
        return img;
      };
      const halo = l.air ? l.radius : l.radius * HALO_RADIUS;
      glow(this.scene.add.image(l.x, l.y, glowTexture(this.scene, halo)).setDepth(LIGHT_DEPTH));
      // the lamp's light itself, off the display list, drawn into the lightmap
      if (!l.air) this.lamps.push(glow(new Phaser.GameObjects.Image(this.scene, l.x, l.y, glowTexture(this.scene, l.radius))));
    }
    if (lights.some((l) => !l.air)) this.recordLightmap();
    return images;
  }

  // What the lightmap draws, recorded once and replayed each frame it shows
  // (LightmapImage redraws it as it's drawn), again when lamps are added.
  // What changes from frame to frame, the fill's colour and each lamp's alpha,
  // lives on the objects it draws, so update() never touches the recording.
  private recordLightmap(): void {
    const texture = lightmapTexture(this.scene);
    if (!texture) return;
    if (!this.lightmap) {
      this.lightmap = this.scene.add
        .existing(new LightmapImage(this.scene, 0, 0, texture))
        .setOrigin(0)
        .setScrollFactor(0)
        .setDepth(90)
        .setBlendMode(Phaser.BlendModes.MULTIPLY)
        .setVisible(this.rect.visible);
      // the overlay's rectangle becomes the lightmap's fill
      this.rect.removeFromDisplayList();
      this.rect.setBlendMode(Phaser.BlendModes.NORMAL).setVisible(true);
    }
    lightmapOwner = this;
    texture.commandBuffer.length = 0;
    texture
      .preserve(true)
      .callback(() => this.followCamera())
      .draw([this.rect, ...this.lamps]);
  }

  // Run by the lightmap as it's drawn, inside the frame's render: the camera
  // has scrolled for this frame by then (startFollow moves it in its own
  // preRender, after update()), so lamps placed from update() would trail the
  // map by a frame while it pans.
  private followCamera(): void {
    const own = (this.lightmap?.texture as Phaser.Textures.DynamicTexture | undefined)?.camera;
    if (!own) return;
    const main = this.scene.cameras.main;
    own.roundPixels = main.roundPixels;
    own.setScroll(main.scrollX, main.scrollY).preRender();
  }

  // The shared texture's recording drops this scene's fill, lamps and camera
  // callback, unless another scene's overlay has recorded since.
  private releaseLightmap(): void {
    if (lightmapOwner !== this) return;
    lightmapOwner = null;
    const texture = this.lightmap?.texture as Phaser.Textures.DynamicTexture | undefined;
    if (texture?.commandBuffer) texture.commandBuffer.length = 0;
  }

  destroy(): void {
    this.releaseLightmap();
    this.rect.destroy();
    // the image only: the texture is the game's
    this.lightmap?.destroy();
    for (const l of this.lights) l.img.destroy();
    this.lights = [];
    this.lamps = [];
  }
}

// A white radial glow `radius` px in radius to the nearest art pixel, baked
// once per size: falloff in sixteenths, one half-PIXEL (2px) square at a time, so
// it stays stepped pixel art rather than a smooth gradient, but rounder than
// the 4px world it lights. Steep and rounded down at the rim, so the outermost
// step is faint enough not to read as the edge of a disc. Tinted per light.
const GLOW_STEPS = 16;
const GLOW_PX = PIXEL / 2;
function glowTexture(scene: Phaser.Scene, radius: number): string {
  const cells = Math.max(1, Math.round(radius / PIXEL));
  const key = `night-glow-${cells}`;
  if (scene.textures.exists(key)) return key;
  const g = scene.add.graphics();
  const n = (cells * PIXEL) / GLOW_PX;
  for (let y = 0; y < n * 2; y++) {
    for (let x = 0; x < n * 2; x++) {
      const d = Math.hypot(x + 0.5 - n, y + 0.5 - n) / n;
      if (d >= 1) continue;
      const a = Math.round((1 - d) ** 2.2 * GLOW_STEPS) / GLOW_STEPS;
      if (a <= 0) continue;
      g.fillStyle(0xffffff, a);
      g.fillRect(x * GLOW_PX, y * GLOW_PX, GLOW_PX, GLOW_PX);
    }
  }
  g.generateTexture(key, cells * 2 * PIXEL, cells * 2 * PIXEL);
  g.destroy();
  return key;
}
