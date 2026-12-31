import Phaser from "phaser";
import { GAME_HEIGHT, GAME_WIDTH } from "../config";
import { dice } from "../fxPad";
import { TILE } from "../levels";
import { ART_PX, texelsOf } from "../pixelart";
import { seasonLook } from "../season";
import type { Region } from "../weather";
import { calm } from "./fxKit";
import { regionOf } from "./sun";

// What stands nearest the viewer: at a field's west, east and south borders
// its own trees and rocks again, twice the size, out of the light, and passing
// a little faster than the map as the camera moves. They are the border tiles'
// own pictures, so each region and season brings its own. They reach in over
// the border's tiles only, which no one walks and nothing stands on; the north
// has the ways out and the HUD, and the town no border at all.

const SCALE = 2;
// how much faster than the map
const NEARER = 1.35;
// px in from the edge of the screen, less than the border tile's 64
const REACH_MIN = 26;
const REACH_MAX = 54;
const APART = 118;
// over the hero and the light's bands, under the names and the night (NightOverlay)
const FORE_DEPTH = 10.86;
// Dark enough to stand off the border behind it. The snow's stays blue and
// lighter: greyed, a snowy crown was a boulder.
const SHADE: Record<Exclude<Region, "town">, number> = { forest: 0x66757c, snow: 0x8798c0, volcano: 0x66606c, dungeon: 0x5c5a66 };
const SWAY_MS = 5600;

interface Piece {
  image: Phaser.GameObjects.Image;
  x: number;
  phase: number;
}

// the texels a tile's picture stands within
function extent(source: HTMLCanvasElement, index: number): { left: number; right: number; top: number } | null {
  const texels = texelsOf(source, index * TILE, 0, TILE, TILE);
  if (!texels) return null;
  let [left, right, top] = [TILE, 0, TILE];
  for (let y = 0; y < TILE; y++)
    for (let x = 0; x < TILE; x++)
      if (texels[(y * TILE + x) * 4 + 3] >= 128) {
        left = Math.min(left, x);
        right = Math.max(right, x + 1);
        top = Math.min(top, y);
      }
  return right ? { left, right, top } : null;
}

/** The near side of the borders of the map `scene` is making; it goes with the scene. */
export function addForeground(scene: Phaser.Scene): void {
  const region = regionOf(scene.sys.settings.key);
  if (region === "town") return;
  scene.events.once(Phaser.Scenes.Events.CREATE, () => {
    const layer = scene.children.list.find((o) => o instanceof Phaser.Tilemaps.TilemapLayer && o.layer.name === "objects") as
      | Phaser.Tilemaps.TilemapLayer
      | undefined;
    const texture = layer?.tileset[0]?.image;
    if (!layer || !texture) return;
    const source = texture.getSourceImage() as HTMLCanvasElement;
    const cam = scene.cameras.main;
    const bounds = cam.getBounds();
    const [endX, endY] = [Math.max(0, bounds.right - GAME_WIDTH), Math.max(0, bounds.bottom - GAME_HEIGHT)];
    const leafy = region === "forest" || region === "snow";
    const shade = SHADE[seasonLook(region) === "winter" ? "snow" : region];
    const pieces: Piece[] = [];
    const extents = new Map<number, ReturnType<typeof extent>>();

    // `at` is where on the screen the picture's middle top comes when the camera is at that border
    const stand = (
      seed: number,
      col: number,
      row: number,
      place: (e: { left: number; right: number; top: number }, reach: number) => [number, number],
    ): void => {
      const { width, height } = layer.layer;
      const tile = layer.getTileAt(Phaser.Math.Clamp(col, 0, width - 1), Phaser.Math.Clamp(row, 0, height - 1));
      if (!tile) return;
      if (!extents.has(tile.index)) extents.set(tile.index, extent(source, tile.index));
      const e = extents.get(tile.index);
      if (!e) return;
      const name = `${texture.key}#${tile.index}`;
      if (!texture.has(name)) texture.add(name, 0, tile.index * TILE, 0, TILE, TILE);
      const [x, y] = place(e, REACH_MIN + (REACH_MAX - REACH_MIN) * dice(seed, 1));
      const image = scene.add
        .image(Math.round(x / ART_PX) * ART_PX, Math.round(y / ART_PX) * ART_PX, texture.key, name)
        .setOrigin(0)
        .setScale(SCALE)
        .setScrollFactor(NEARER)
        .setTint(shade)
        // the lower on the screen, the nearer
        .setDepth(FORE_DEPTH + (y / 4000) * 0.01);
      pieces.push({ image, x: image.x, phase: dice(seed, 2) * Math.PI * 2 });
    };

    const wide = GAME_WIDTH + endX * NEARER;
    // where the map ends on the screen with the camera at its foot: on touch the
    // caves' go on past it (sceneCommon's TOUCH_CAMERA_FOOT), and nothing stands there
    const foot = Math.min(GAME_HEIGHT, layer.layer.height * TILE - endY);
    for (let i = 0, u = -30; foot === GAME_HEIGHT && u < wide; i++, u += APART * (0.75 + 0.6 * dice(i, 3)))
      stand(i, Math.floor((u / wide) * layer.layer.width), layer.layer.height - 1, (e, reach) => [
        u,
        GAME_HEIGHT + endY * NEARER - reach - e.top * SCALE,
      ]);
    // from under the HUD to the foot
    const top = -NEARER * -bounds.y;
    const tall = foot + endY * NEARER - (foot < GAME_HEIGHT ? TILE * SCALE : 0);
    for (const east of [false, true])
      for (let i = 0, v = top + 40; v < tall; i++, v += APART * (0.75 + 0.6 * dice(i + 50, 3)))
        stand(
          i + (east ? 200 : 100),
          east ? layer.layer.width - 1 : 0,
          Math.floor(((v - top) / (tall - top)) * layer.layer.height),
          (e, reach) => [east ? GAME_WIDTH + endX * NEARER - reach - e.left * SCALE : reach - e.right * SCALE, v],
        );

    const still = !leafy || calm();
    const step = (time: number): void => {
      for (const { image, x, phase } of pieces) {
        const [sx, sy] = [x - cam.scrollX * NEARER, image.y - cam.scrollY * NEARER];
        const seen = sx > -TILE * SCALE - 40 && sx < GAME_WIDTH + 40 && sy > -TILE * SCALE - 40 && sy < GAME_HEIGHT + 40;
        image.setVisible(seen);
        if (seen && !still) image.x = x + ART_PX * Math.round(Math.sin((time / SWAY_MS) * Math.PI * 2 + phase));
      }
    };
    scene.events.on(Phaser.Scenes.Events.UPDATE, step);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.events.off(Phaser.Scenes.Events.UPDATE, step));
  });
}
