import type Phaser from "phaser";
import { readableCanvas, texelsOf } from "../pixelart";
import { type Air, between, centre, Motes, Now, type TownLayers } from "./townAir";

// What grows in the town, moving in the wind: the FARM's crops and the
// meadow's flowers. Each picture is baked again leaning, a row of texels at a
// time from the foot up, so nothing is turned or stretched off the grid. A
// ripe crop catches the light now and then, and a ripe moonflower glows at
// night.

/** The leans a plant is baked in: from as far left as it goes to as far right. */
const LEANS = 7;
const UPRIGHT = (LEANS - 1) / 2;
// px the top of a tile-high plant goes over at the furthest
const REACH = 4;
const LEANING = "@lean";

// Which of the texels stand together: a patch of flowers is four plants, each
// swaying from its own foot
function standsOf(px: Uint8ClampedArray, w: number, h: number): Array<{ at: number[]; foot: number; top: number }> {
  const seen = new Uint8Array(w * h);
  const stands: Array<{ at: number[]; foot: number; top: number }> = [];
  for (let start = 0; start < w * h; start++) {
    if (seen[start] || !px[start * 4 + 3]) continue;
    const at = [start];
    seen[start] = 1;
    let [foot, top] = [0, h];
    for (let i = 0; i < at.length; i++) {
      const [x, y] = [at[i] % w, Math.floor(at[i] / w)];
      foot = Math.max(foot, y);
      top = Math.min(top, y);
      // two texels off is still the same plant: a leaf by its stem
      for (let dy = -2; dy <= 2; dy++)
        for (let dx = -2; dx <= 2; dx++) {
          const [nx, ny] = [x + dx, y + dy];
          const n = ny * w + nx;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h || seen[n] || !px[n * 4 + 3]) continue;
          seen[n] = 1;
          at.push(n);
        }
    }
    stands.push({ at, foot, top });
  }
  return stands;
}

/** `key`'s picture leaning, frames 0 to LEANS - 1 of a texture of its own (null if it can't be read). */
export function leaningTexture(scene: Phaser.Scene, key: string): string | null {
  const leaning = key + LEANING;
  if (scene.textures.exists(leaning)) return leaning;
  if (!scene.textures.exists(key)) return null;
  const image = scene.textures.get(key).getSourceImage() as HTMLCanvasElement | HTMLImageElement;
  const { width: w, height: h } = image;
  const px = texelsOf(image, 0, 0, w, h);
  if (!px) return null;
  const canvas = readableCanvas(w * LEANS, h);
  const ctx = canvas.getContext("2d");
  const from = new Uint32Array(px.buffer, px.byteOffset, w * h);
  const stands = standsOf(px, w, h);
  for (let f = 0; f < LEANS; f++) {
    const picture = new ImageData(w, h);
    const to = new Uint32Array(picture.data.buffer);
    for (const { at, foot, top } of stands) {
      const tall = Math.max(12, foot - top);
      // a pumpkin sits; the short sway less than the tall
      const reach = (((f - UPRIGHT) / UPRIGHT) * REACH * Math.min(1, tall / 40 + 0.4)) / (key.includes("pumpkin") ? 2.4 : 1);
      // two rows of texels go together, a cell of the grids'
      const over = (y: number): number => Math.round(reach * Math.max(0, (foot - (y | 1)) / tall) ** 1.3);
      for (const i of at) {
        const x = (i % w) + over(Math.floor(i / w));
        if (x >= 0 && x < w) to[Math.floor(i / w) * w + x] = from[i];
      }
    }
    ctx?.putImageData(picture, f * w, 0);
  }
  const texture = scene.textures.addCanvas(leaning, canvas);
  for (let f = 0; f < LEANS; f++) texture?.add(f, 0, f * w, 0, w, h);
  return leaning;
}

type Plant = Phaser.GameObjects.Image | Phaser.GameObjects.Sprite;
const RIPE = /^crop-(corn|bean|pumpkin|moonflower)$/;

export class TownPlants {
  private readonly scene: Phaser.Scene;
  private readonly plants: ReadonlyArray<{ image: Plant; crop: boolean }>;
  private readonly glints: Motes;
  private readonly glow: Phaser.GameObjects.Bob[];
  private readonly glint = new Now([900, 2200]);
  private inView: Array<{ image: Plant; crop: boolean }> = [];

  constructor(scene: Phaser.Scene, layers: TownLayers, crops: readonly Plant[], flowers: readonly Plant[]) {
    this.scene = scene;
    this.plants = [...crops.map((image) => ({ image, crop: true })), ...flowers.map((image) => ({ image, crop: false }))];
    this.glints = new Motes(layers, "low", 6);
    this.glow = crops.map(() => {
      const bob = layers.bob("glow", "halo-15");
      bob.tint = 0x8ea2ff;
      return bob;
    });
  }

  look(air: Air): void {
    this.inView = this.plants.filter(({ image }) => image.visible && air.sees(image.x, image.y, 32));
  }

  step(air: Air): void {
    for (const bob of this.glow) bob.visible = false;
    let ripe: Plant | null = null;
    let seen = 0;
    for (const [i, { image, crop }] of this.inView.entries()) {
      const { key } = image.texture;
      const leans = key.endsWith(LEANING);
      const plain = leans ? key.slice(0, -LEANING.length) : key;
      const leaning = leans ? key : leaningTexture(this.scene, plain);
      if (!leaning) continue;
      if (crop && RIPE.test(plain)) {
        seen++;
        if (Math.random() < 1 / seen) ripe = image;
        if (plain === "crop-moonflower" && air.dusk > 0) this.shine(this.glow[i % this.glow.length], image, air);
      }
      // a gust runs over them from the left
      const t = air.time / 1000 - image.x / 260;
      const lean = air.still ? 0 : (air.wind / 11) * (0.35 + 0.65 * Math.sin(t * 2.1)) + 0.4 * Math.sin(t * 5.3 + image.y);
      const frame = Math.round(Math.max(0, Math.min(LEANS - 1, UPRIGHT + lean * 1.5 * (image.flipX ? -1 : 1))));
      if (key !== leaning) image.setTexture(leaning, frame);
      else if (image.frame.name !== String(frame)) image.setFrame(frame, false, false);
    }
    if (ripe && !air.still && this.glint.due(air.dt))
      this.glints.add({
        x: ripe.x + between(-14, 14),
        y: ripe.y + between(-22, 10),
        life: 0.7,
        frames: ["glint-0", "glint-1", "glint-2", "glint-3", "glint-1", "glint-0"],
        tints: [0xfff4b0],
        fade: [0, 0.2],
      });
    this.glints.step(air.dt);
  }

  private shine(bob: Phaser.GameObjects.Bob, image: Plant, air: Air): void {
    bob.visible = true;
    bob.alpha = air.dusk * (0.34 + (air.still ? 0 : 0.08 * Math.sin(air.time / 900 + image.x)));
    centre(bob, image.x, image.y - 14);
  }
}
