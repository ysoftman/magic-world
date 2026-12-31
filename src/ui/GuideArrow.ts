import Phaser from "phaser";
import { GameState } from "../gameState";
import { guidePoints } from "../objective";
import { ART_PX, readableCanvas } from "../pixelart";
import type { Region } from "../weather";
import { calm } from "./fxKit";
import { STATUS_HUD_HEIGHT } from "./StatusHud";

const KEY = "guide-arrow";
// A dart folded along its middle, lit from above and a little from the left
// as the map's art is: one side bright with a pale rim, the other in shade.
// Its body is the minimap's goal ring magenta (0xff4fd8 lies between the two
// sides), outlined in the toasts' and captions' dark stroke so it still
// reads on the snow field's pale ground.
const EDGE = 0x1a1028;
const RIM = 0xffd3f5;
const LIT = 0xff74e2;
const SHADE = 0xc92fae;
// the gleam on either side
const GLEAM_LIT = 0xffffff;
const GLEAM_SHADE = 0xff9aea;
// toward the light: never square to a side of any of the eight, or the fold
// of that one would be gone
const LIGHT_X = -0.35;
const LIGHT_Y = -0.94;
// In 2px cells (ART_PX): the frame's side, and the dart along its bearing
// from the frame's middle, its tip, its two tails and the notch between them.
// Each bearing is sampled on the cells, not turned, so none is off the grid
// and the light stays put as it swings round the hero.
const SIDE = 20;
const TIP = 9;
const TAIL = -7;
const WING = 5.6;
const NOTCH = -4;
const BEARINGS = 8;
// the gleam's steps from the notch to the tip; column 0 is without it
const GLEAMS = 6;
// from the hero's centre: the east frame's inner edge sits 14px clear of the
// 64px hero sprite
const RADIUS = 56;
// The goal counts as found once it's this far inside the view (below the
// HUD while that's up): an NPC or exit label right at the edge is already
// in sight, and the arrow would only point at what's on screen.
const IN_VIEW_INSET = 64;
// over the hero and the NPCs (10), under the map's labels (11): orbiting at
// RADIUS it crosses the label of whatever the hero walks past, and at 91 it
// sat on the letters (a magenta blot over the A of CAVE). Under the labels it
// is also under the night shade (90), so it dims with the map after dark,
// as the labels do.
const DEPTH = 10.5;
// breathing, like the minimap's ring (900ms each way), and with each breath a
// small push the way it points, the gleam going along it
const ALPHA_LOW = 0.6;
const ALPHA_HIGH = 0.95;
const PULSE_MS = 1800;
const PUSH_PX = 6;
const PUSH_SHARE = 0.22;
const GLEAM_SHARE = 0.3;
const FADE_MS = 200;

// the dart along `turn` x 45 degrees clockwise from east (atan2's angle), its
// gleam `gleam` steps on its way (0: none), a colour a cell
function dart(turn: number, gleam: number): (number | null)[] {
  const angle = (turn * Math.PI * 2) / BEARINGS;
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  const at = (x: number, y: number): [number, number] => {
    const [dx, dy] = [x - (SIDE - 1) / 2, y - (SIDE - 1) / 2];
    return [dx * c + dy * s, dy * c - dx * s];
  };
  // how far inside the front edge, or null outside the dart
  const inside = (x: number, y: number): number | null => {
    const [u, v] = at(x, y);
    const front = (WING * (TIP - u)) / (TIP - TAIL) - Math.abs(v);
    return front >= 0 && u >= NOTCH + ((TAIL - NOTCH) * Math.abs(v)) / WING ? front : null;
  };
  const cells: (number | null)[] = [];
  for (let y = 0; y < SIDE; y++)
    for (let x = 0; x < SIDE; x++) {
      const depth = inside(x, y);
      if (depth === null) {
        const edge = [inside(x - 1, y), inside(x + 1, y), inside(x, y - 1), inside(x, y + 1)].some((d) => d !== null);
        cells.push(edge ? EDGE : null);
        continue;
      }
      const [u, v] = at(x, y);
      const side = Math.sign(v) || 1;
      const lit = side * (-s * LIGHT_X + c * LIGHT_Y) > 0;
      const from = NOTCH - 3 + (gleam - 1) * ((TIP - NOTCH + 3) / GLEAMS);
      if (gleam > 0 && u >= from && u < from + 2.2) cells.push(lit ? GLEAM_LIT : GLEAM_SHADE);
      else cells.push(!lit ? SHADE : depth < 1 ? RIM : LIT);
    }
  return cells;
}

// one texture, a row a bearing, a column a step of the gleam
function bake(scene: Phaser.Scene): void {
  if (scene.textures.exists(KEY)) return;
  const px = SIDE * ART_PX;
  const canvas = readableCanvas(px * (GLEAMS + 1), px * BEARINGS);
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  for (let turn = 0; turn < BEARINGS; turn++)
    for (let gleam = 0; gleam <= GLEAMS; gleam++)
      dart(turn, gleam).forEach((color, i) => {
        if (color === null) return;
        ctx.fillStyle = `#${color.toString(16).padStart(6, "0")}`;
        ctx.fillRect(gleam * px + (i % SIDE) * ART_PX, turn * px + Math.floor(i / SIDE) * ART_PX, ART_PX, ART_PX);
      });
  const texture = scene.textures.addCanvas(KEY, canvas);
  for (let turn = 0; turn < BEARINGS; turn++)
    for (let gleam = 0; gleam <= GLEAMS; gleam++) texture?.add(turn * (GLEAMS + 1) + gleam, 0, gleam * px, turn * px, px, px);
}

/**
 * A small arrow orbiting the hero towards the quest's current goal (the
 * nearest of guidePoints, the spots the minimap rings; in the cave before the
 * first dive, the ABYSS stair in place of the way out), so the way is
 * there without opening the map. It shows only while the goal is out of
 * sight, and fades out once it comes into view; `hidden` is the scene's own
 * "a panel, dialogue or prompt is up" check, and the GUIDE ARROW setting
 * turns it off. Eight baked bearings, one per 45 degrees, rather than rotating
 * one sprite: the position follows the exact bearing, the art only snaps.
 * Still, and steadily lit, under the OS's reduced motion.
 */
export function addGuideArrow(scene: Phaser.Scene, hero: Phaser.GameObjects.Sprite, region: Region, hidden: () => boolean): void {
  bake(scene);
  const arrow = scene.add.image(hero.x, hero.y, KEY, 0).setDepth(DEPTH).setAlpha(0);
  const cam = scene.cameras.main;
  let shown = 0;
  let angle = 0;
  const still = calm();
  // after the physics step has moved the hero for this frame
  const onUpdate = (time: number, delta: number): void => {
    let goal: { x: number; y: number } | null = null;
    if (GameState.guideArrow && !hidden()) {
      let best = Number.POSITIVE_INFINITY;
      for (const p of guidePoints(region)) {
        const d = Phaser.Math.Distance.Squared(hero.x, hero.y, p.x, p.y);
        if (d < best) {
          best = d;
          goal = p;
        }
      }
    }
    const v = cam.worldView;
    const top = v.y + (GameState.hudVisible ? STATUS_HUD_HEIGHT : 0) + IN_VIEW_INSET;
    // A town exit is a road's last tile, on the map's very edge, where the
    // camera can never bring it inside the inset: judge such a goal from just
    // within the camera's bounds, or the arrow would keep pointing at an exit
    // the hero is standing beside.
    const b = cam.getBounds();
    const gx = goal ? Phaser.Math.Clamp(goal.x, b.x + IN_VIEW_INSET + 1, b.right - IN_VIEW_INSET - 1) : 0;
    const gy = goal ? Phaser.Math.Clamp(goal.y, b.y + top - v.y + 1, b.bottom - IN_VIEW_INSET - 1) : 0;
    const inView = goal !== null && gx > v.x + IN_VIEW_INSET && gx < v.right - IN_VIEW_INSET && gy > top && gy < v.bottom - IN_VIEW_INSET;
    if (goal) angle = Math.atan2(goal.y - hero.y, goal.x - hero.x);
    shown = Phaser.Math.Clamp(shown + ((goal && !inView ? 1 : -1) * delta) / FADE_MS, 0, 1);
    if (shown === 0) {
      arrow.setVisible(false);
      return;
    }
    const turn = (Math.round((angle / (Math.PI * 2)) * BEARINGS) + BEARINGS) % BEARINGS;
    const t = (time / PULSE_MS) % 1;
    // brightest as it is out, its gleam at the tip
    const pulse = still ? 1 : 0.5 + 0.5 * Math.cos((t - PUSH_SHARE) * Math.PI * 2);
    // out quickly, back slowly
    const push = still
      ? 0
      : t < PUSH_SHARE
        ? Math.sin((t / PUSH_SHARE) * (Math.PI / 2))
        : 0.5 + 0.5 * Math.cos(((t - PUSH_SHARE) / (1 - PUSH_SHARE)) * Math.PI);
    const gleam = !still && t < GLEAM_SHARE ? 1 + Math.floor((t / GLEAM_SHARE) * GLEAMS) : 0;
    const out = RADIUS + PUSH_PX * push;
    arrow
      .setVisible(true)
      .setFrame(turn * (GLEAMS + 1) + gleam)
      .setPosition(Math.round(hero.x + Math.cos(angle) * out), Math.round(hero.y + Math.sin(angle) * out))
      .setAlpha(shown * (ALPHA_LOW + (ALPHA_HIGH - ALPHA_LOW) * pulse));
  };
  scene.events.on(Phaser.Scenes.Events.POST_UPDATE, onUpdate);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.events.off(Phaser.Scenes.Events.POST_UPDATE, onUpdate));
}
