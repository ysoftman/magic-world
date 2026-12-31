import Phaser from "phaser";
import { warmWork } from "../fx";
import { T_LAVA_A, T_LAVA_B, T_ROCK, T_WATER_A, T_WATER_B, TILE } from "../levels";
import { ART_PX, readableCanvas } from "../pixelart";
import { calm } from "./fxKit";

// The light and the mist on the floor of the cave, the volcano and the abyss:
// one shader over the map, under everything that stands on it. As sprites it
// would be hundreds of them; as a shader it is one draw a frame, worked out
// for the screen's own pixels only. It is drawn on the map's ART_PX cells, in
// steps of colour and at twelve frames a second, so it sits with the art.
//
// What it knows of the map is a small texture (maskOf): red the pools, green
// how near a pool is, blue the rock. The pools' own art and flow are not
// touched: this only lies over them.

/** Over the ground and the rock (sceneCommon's 2 and 2.2), under the stairs (3) and all else. */
export const GLOW_DEPTH = 2.6;

// texels of the mask to a tile
const MASK = 8;
// how far a pool's light reaches: at this many tiles it is down to 1/e
const REACH = 0.85;
const NOISE = 64;
const NOISE_KEY = "deep-noise";
const FPS = 12;
const FADE_IN_MS = 350;
// from its height back to nothing
const SURGE_MS = 1400;

export type GlowKind = "cave" | "volcano" | "abyss";

export interface Glow {
  /** 0..1: the light swells, and sinks back by itself */
  surge(by: number): void;
}

const HEAD = `
precision highp float;
uniform sampler2D uMask;
uniform sampler2D uNoise;
uniform vec2 uSize;
uniform float uTime;
uniform float uSurge;
uniform float uFade;
uniform vec4 uSpots[2];
uniform vec3 uHue;
uniform vec3 uDeep;
varying vec2 outTexCoord;
float noise(vec2 p) { return texture2D(uNoise, p / ${NOISE}.0).r; }
float grain(vec2 c) {
  vec2 b = mod(c, 2.0);
  return b.x < 1.0 ? (b.y < 1.0 ? 0.125 : 0.875) : (b.y < 1.0 ? 0.625 : 0.375);
}
float steps(float v, float n, vec2 c) { return floor(clamp(v, 0.0, 1.0) * n + 0.35 + 0.3 * grain(c)) / n; }
`;

// where the cell is, and what the mask says of it
const START = `
void main () {
  vec2 c = floor(vec2(outTexCoord.x, 1.0 - outTexCoord.y) * uSize);
  vec2 at = (c + 0.5) / uSize;
  vec3 m = texture2D(uMask, vec2(at.x, 1.0 - at.y)).rgb;
  float t = uTime;
`;

const BODY: Record<GlowKind, string> = {
  // The lava lights what is round it, deep red far off and orange at the
  // shore, and the light rolls as the lava does. Over the pools, brighter
  // veins that crawl; over them and their banks, the air's tremble.
  volcano: `
  float n = noise(c * 0.055 + vec2(t * 0.9, -t * 0.5));
  float n2 = noise(c * 0.09 + vec2(-t * 0.7, t * 0.8) + 21.0);
  float g = texture2D(uMask, vec2(at.x, 1.0 - at.y) + (vec2(n, n2) - 0.5) * 20.0 / uSize).g;
  float near = g * (0.45 + 0.8 * n) * (1.0 + 0.35 * m.b) + uSurge * g * 0.5;
  float bank = steps(near, 9.0, c) * (1.0 - m.r);
  vec3 rgb = mix(vec3(0.55, 0.07, 0.03), vec3(1.0, 0.42, 0.10), bank) * bank * 0.6;
  float vein = 1.0 - smoothstep(0.0, 0.09, abs(n - n2));
  rgb += vec3(1.0, 0.72, 0.25) * steps(vein, 3.0, c) * m.r * (0.22 + 0.3 * uSurge);
  float above = texture2D(uMask, vec2(at.x, 1.0 - min(1.0, at.y + 26.0 / uSize.y))).g;
  float air = noise(vec2((c.x + sin(c.y * 0.2 + t * 3.0) * 1.6) * 0.9, c.y * 0.05 + t * 2.4));
  rgb += vec3(1.0, 0.5, 0.2) * smoothstep(0.55, 0.75, air) * above * (0.13 - 0.05 * m.r);
  gl_FragColor = vec4(rgb, 0.0) * uFade;
}`,
  // The pools' light wanders in a net over the water and, fainter, up the
  // banks; the torches' light breathes on the floor; a mist lies in the south.
  cave: `
  vec2 w = c * 0.085;
  float n = noise(w + vec2(t * 0.45, t * 0.25));
  float n2 = noise(w * 1.3 + vec2(-t * 0.4, t * 0.3) + 17.0);
  float net = 1.0 - smoothstep(0.0, 0.11, abs(n - n2));
  float g = texture2D(uMask, vec2(at.x, 1.0 - at.y) + (vec2(n, n2) - 0.5) * 26.0 / uSize).g;
  float lit = m.r * net * 0.55 + (1.0 - m.r) * g * (0.16 + 0.6 * net * g * g);
  vec3 rgb = vec3(0.30, 0.78, 0.86) * steps(lit, 5.0, c) * 0.6;
  for (int i = 0; i < 2; i++) {
    vec2 d = (c - uSpots[i].xy) * vec2(1.0, 1.35);
    float k = uSpots[i].z * (0.82 + 0.36 * (noise(vec2(t * 5.0, float(i) * 9.0 + 3.0)) - 0.5) * 2.0);
    float fire = k * exp(-dot(d, d) / (uSpots[i].w * uSpots[i].w));
    rgb += vec3(1.0, 0.52, 0.16) * steps(fire, 8.0, c) * 0.5;
  }
  float deep = smoothstep(0.42, 0.95, at.y);
  float mist = noise(c * vec2(0.035, 0.07) + vec2(t * 0.35, 0.0)) * 0.6 + noise(c * vec2(0.06, 0.12) + vec2(-t * 0.22, t * 0.06) + 9.0) * 0.4;
  float a = steps(smoothstep(0.42, 0.78, mist) * deep, 5.0, c) * 0.34;
  gl_FragColor = vec4(rgb + vec3(0.42, 0.52, 0.60) * a, a) * uFade;
}`,
  // The floor's own mist, its colour the depth's (uHue, uDeep), wound in
  // towards the stair down (uSpots[0]).
  abyss: `
  vec2 d = (c - uSpots[0].xy) * vec2(1.0, 1.25);
  float r = length(d) + 1.0;
  float turn = atan(d.y, d.x) / 6.2831853;
  float pull = exp(-r / uSpots[0].w);
  vec2 wound = vec2(turn * ${NOISE}.0 + log(r) * 12.0 + t * 0.6, log(r) * 9.0 + t * 1.5);
  float in_ = noise(wound);
  float drift = noise(c * vec2(0.03, 0.055) + vec2(t * 0.25, -t * 0.12)) * 0.6 + noise(c * vec2(0.06, 0.1) + vec2(-t * 0.2, t * 0.1) + 31.0) * 0.4;
  float a = steps(smoothstep(0.38, 0.72, drift), 6.0, c) * 0.42;
  float arm = steps(smoothstep(0.42, 0.74, in_) * pull * uSpots[0].z * (1.0 + uSurge), 6.0, c);
  float n = noise(c * 0.08 + t * 0.35);
  float n2 = noise(c * 0.1 - t * 0.3 + 17.0);
  float net = 1.0 - smoothstep(0.0, 0.1, abs(n - n2));
  float g = texture2D(uMask, vec2(at.x, 1.0 - at.y) + (vec2(n, n2) - 0.5) * 26.0 / uSize).g;
  float pool = steps(m.r * net * 0.6 + (1.0 - m.r) * g * g * 0.34, 5.0, c);
  vec3 rgb = uHue * (arm * 0.5 + pool * 0.55 + uSurge * 0.12 * m.b);
  gl_FragColor = vec4(rgb + mix(uDeep, uHue, 0.42) * a, a) * uFade;
}`,
};

type Work = Generator<void, void>;

// Fractal noise that wraps, 0..1 spread over the whole range: three layers of
// a lattice, each twice as fine and half as strong. The same at every boot.
function* bakeNoise(scene: Phaser.Scene): Work {
  if (scene.textures.exists(NOISE_KEY)) return;
  const v = new Float32Array(NOISE * NOISE);
  let seed = 7;
  const roll = (): number => {
    seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };
  const ease = (f: number): number => f * f * (3 - 2 * f);
  for (const [n, k] of [
    [8, 1],
    [16, 0.5],
    [32, 0.25],
  ]) {
    const g = Float32Array.from({ length: n * n }, roll);
    const s = NOISE / n;
    for (let i = 0; i < v.length; i++) {
      const [x, y] = [(i % NOISE) / s, Math.floor(i / NOISE) / s];
      const [x0, y0] = [Math.floor(x), Math.floor(y)];
      const [fx, fy] = [ease(x - x0), ease(y - y0)];
      const [x1, y1] = [(x0 + 1) % n, (y0 + 1) % n];
      const top = g[y0 * n + x0] * (1 - fx) + g[y0 * n + x1] * fx;
      const foot = g[y1 * n + x0] * (1 - fx) + g[y1 * n + x1] * fx;
      v[i] += k * (top * (1 - fy) + foot * fy);
    }
    yield;
  }
  const [low, high] = [Math.min(...v), Math.max(...v)];
  putTexture(scene, NOISE_KEY, NOISE, (i, d) => d.fill(((v[i] - low) / (high - low)) * 255, i * 4, i * 4 + 3), v.length).setWrap(
    Phaser.Textures.WrapMode.REPEAT,
  );
}

// `at` puts texel `i`'s colour in, `w` across and `size` in all
function putTexture(
  scene: Phaser.Scene,
  key: string,
  w: number,
  at: (i: number, d: Uint8ClampedArray) => void,
  size: number,
): Phaser.Textures.Texture {
  const canvas = readableCanvas(w, size / w);
  const img = new ImageData(w, size / w);
  for (let i = 0; i < size; i++) {
    at(i, img.data);
    img.data[i * 4 + 3] = 255;
  }
  canvas.getContext("2d")?.putImageData(img, 0, 0);
  const tex = scene.textures.addCanvas(key, canvas);
  if (!tex) throw new Error(`${key}: no texture`);
  tex.setFilter(Phaser.Textures.FilterMode.LINEAR);
  return tex;
}

const POOLS = new Set([T_LAVA_A, T_LAVA_B, T_WATER_A, T_WATER_B]);

// How far every texel is from the nearest one that `from` marks 1: a
// chamfer's two sweeps, down and back up.
function* farFrom(w: number, from: Uint8Array): Generator<void, Float32Array> {
  const size = from.length;
  const far = new Float32Array(size);
  for (let i = 0; i < size; i++) far[i] = from[i] ? 0 : 1e6;
  for (const way of [1, -1]) {
    for (let k = 0; k < size; k++) {
      const i = way > 0 ? k : size - 1 - k;
      const x = i % w;
      const back = i - way;
      const up = i - w * way;
      let d = far[i];
      if (way > 0 ? x > 0 : x < w - 1) d = Math.min(d, far[back] + 1);
      if (up >= 0 && up < size) {
        d = Math.min(d, far[up] + 1);
        if (x > 0) d = Math.min(d, far[up - 1] + 1.4);
        if (x < w - 1) d = Math.min(d, far[up + 1] + 1.4);
      }
      far[i] = d;
    }
    yield;
  }
  return far;
}

// The map for the shader, made anew for every floor of the abyss under the
// one key. The pools' art stands back from its tiles' edge and ragged, so a
// pool's own part begins there and is whole a third of a tile in.
function* bakeMask(scene: Phaser.Scene, key: string, level: readonly (readonly number[])[]): Work {
  const [w, h] = [level[0].length * MASK, level.length * MASK];
  const tiles = level.flat();
  const tile = (i: number): number => tiles[Math.floor(i / w / MASK) * level[0].length + Math.floor((i % w) / MASK)];
  const pool = Uint8Array.from({ length: w * h }, (_, i) => (POOLS.has(tile(i)) ? 1 : 0));
  yield;
  const out = yield* farFrom(w, pool);
  const within = yield* farFrom(
    w,
    pool.map((p) => 1 - p),
  );
  if (scene.textures.exists(key)) scene.textures.remove(key);
  putTexture(
    scene,
    key,
    w,
    (i, d) => {
      d[i * 4] = 255 * Math.min(1, Math.max(0, within[i] / MASK - 0.1) * 4);
      d[i * 4 + 1] = 255 * Math.exp(-out[i] / MASK / REACH);
      d[i * 4 + 2] = tile(i) === T_ROCK ? 255 : 0;
    },
    w * h,
  );
}

// What is used of Phaser 4.2.1's own shader classes.
interface Program {
  compiling?: boolean;
  _completeProgram?(): void;
}
interface Node {
  vertexBufferLayout: { buffer: unknown };
  programManager: { currentConfig: { base: unknown; additions: unknown; features: unknown }; getCurrentProgramSuite(): unknown };
}
interface Renderer {
  deleteBuffer?(buffer: unknown): void;
  parallelShaderCompileExtension?: unknown;
  shaderProgramFactory: { getShaderProgram(base: unknown, additions: unknown, features: unknown): Program };
  game: { config: { skipUnreadyShaders: boolean } };
}

// Each Shader makes a node of its own, with a vertex buffer Phaser never
// frees (Shader.js preDestroy only lets go of it): one more a visit, for good.
// So the first one's node serves every later shader of its kind, and theirs
// give their buffer back at once. On a Phaser upgrade: go in and out of the
// volcano and see that renderer.glBufferWrappers does not grow.
const nodes = new Map<GlowKind, { renderer: Renderer; node: Phaser.GameObjects.Shader["renderNode"]; since: number }>();
function shareNode(kind: GlowKind, shader: Phaser.GameObjects.Shader): void {
  const renderer = shader.scene.sys.renderer as unknown as Renderer;
  const kept = nodes.get(kind);
  if (kept?.renderer === renderer) {
    renderer.deleteBuffer?.((shader.renderNode as unknown as Node).vertexBufferLayout.buffer);
    shader.renderNode = kept.node;
  } else nodes.set(kind, { renderer, node: shader.renderNode, since: performance.now() });
}

// Where the browser cannot say when a program is compiled, it is given this
// long before it is asked, and so waited for.
const COMPILE_MS = 800;
/**
 * Is the program there? It is compiled beside the game: waited for, a first
 * visit stood still for 100ms and more. Phaser can leave it so (its
 * skipUnreadyShaders, read as a program is made, and put back at once here),
 * but only asks after it where KHR_parallel_shader_compile is.
 */
function compiled(kind: GlowKind): boolean {
  const kept = nodes.get(kind);
  if (!kept) return false;
  const { renderer, since } = kept;
  const programs = (kept.node as unknown as Node).programManager;
  const { config } = renderer.game;
  const was = config.skipUnreadyShaders;
  config.skipUnreadyShaders = true;
  const there = programs.getCurrentProgramSuite();
  config.skipUnreadyShaders = was;
  if (there) return true;
  if (!renderer.parallelShaderCompileExtension && performance.now() - since > COMPILE_MS) {
    const { base, additions, features } = programs.currentConfig;
    const program = renderer.shaderProgramFactory.getShaderProgram(base, additions, features);
    if (program.compiling) program._completeProgram?.();
  }
  return false;
}

export interface GlowSpot {
  x: number;
  y: number;
  /** its strength, and its reach in px */
  k: number;
  r: number;
}

/**
 * Lays the region's light over `level`. `spots` are the torches of the cave
 * and the stair of the abyss, `hue` and `deep` the abyss' colours (0xRRGGBB).
 * With less motion asked for it lies still. What the shader reads is made
 * over the scene's first frames, ahead of its other sheets, and the light
 * comes up then: in create it held the first visit up by 33ms.
 */
export function addGlow(
  scene: Phaser.Scene,
  kind: GlowKind,
  level: readonly (readonly number[])[],
  { spots = [], hue = 0, deep = 0 }: { spots?: readonly GlowSpot[]; hue?: number; deep?: number } = {},
): Glow {
  const key = `deep-mask-${kind}`;
  const rgb = (c: number): number[] => [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255];
  const at = [0, 1].flatMap((i) => {
    const s = spots[i];
    return s ? [s.x / ART_PX, s.y / ART_PX, s.k, s.r / ART_PX] : [0, 0, 0, 1];
  });
  const [w, h] = [level[0].length * TILE, level.length * TILE];
  const [size, light, dark] = [[w / ART_PX, h / ART_PX], rgb(hue), rgb(deep)];
  const still = calm();
  let surge = 0;
  let fade = 0;
  let now = 40;
  const lay = (): void => {
    const setupUniforms = (set: (name: string, value: unknown) => void): void => {
      set("uMask", 0);
      set("uNoise", 1);
      set("uSize", size);
      set("uTime", Math.floor(now * FPS) / FPS);
      set("uSurge", surge);
      set("uFade", fade);
      // an array goes by its first one's name
      set("uSpots[0]", at);
      set("uHue", light);
      set("uDeep", dark);
    };
    const config = {
      name: `deep-${kind}`,
      shaderName: `DEEP_${kind.toUpperCase()}`,
      fragmentSource: HEAD + START + BODY[kind],
      setupUniforms,
    };
    const shader = scene.add
      .shader(config as unknown as Phaser.Types.GameObjects.Shader.ShaderQuadConfig, 0, 0, w, h, [key, NOISE_KEY])
      .setOrigin(0)
      .setDepth(GLOW_DEPTH)
      .setVisible(false);
    shareNode(kind, shader);
    const tick = (_t: number, delta: number): void => {
      if (!still) now += delta / 1000;
      if (!shader.visible) shader.setVisible(compiled(kind));
      else fade = Math.min(1, fade + delta / FADE_IN_MS);
      surge = Math.max(0, surge - delta / SURGE_MS);
    };
    scene.events.on(Phaser.Scenes.Events.UPDATE, tick);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.events.off(Phaser.Scenes.Events.UPDATE, tick));
  };
  if (scene.sys.renderer.type === Phaser.WEBGL) {
    const known = kind !== "abyss" && scene.textures.exists(key);
    const work = function* (): Work {
      yield* bakeNoise(scene);
      yield* bakeMask(scene, key, level);
    };
    if (known) lay();
    else warmWork(scene, work(), lay, true);
  }
  return {
    surge: (by) => {
      if (!still) surge = Math.min(1, surge + by);
    },
  };
}
