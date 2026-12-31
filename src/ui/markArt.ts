import type Phaser from "phaser";
import { drawMark, type Emblem, type Enamel, layMarks, MARKS, ringStep } from "../art/marks";
import { readableCanvas } from "../pixelart";

// The panels' marks (art/marks.ts) on one texture, and what shows which. All
// of them are drawn at the first one asked for: some 10ms, once a game, at the
// title (its SETTINGS panel has the switches).

const KEY = "panel-marks";
const SHEET_W = 512;

function bake(scene: Phaser.Scene): void {
  if (scene.textures.exists(KEY)) return;
  const { height, at } = layMarks(SHEET_W);
  const canvas = readableCanvas(SHEET_W, height);
  const ctx = canvas.getContext("2d");
  for (const [name, [x, y]] of Object.entries(at)) {
    const pad = drawMark(name);
    ctx?.putImageData(new ImageData(pad.data, pad.w, pad.h), x, y);
  }
  const texture = scene.textures.addCanvas(KEY, canvas);
  for (const [name, [x, y]] of Object.entries(at)) texture?.add(name, 0, x, y, MARKS[name].w, MARKS[name].h);
}

/** The mark `name`, a cell a screen pixel, its middle on (x, y); hidden till its panel opens. */
export function addMark(scene: Phaser.Scene, x: number, y: number, name: string, depth = 152): Phaser.GameObjects.Image {
  bake(scene);
  return scene.add.image(x, y, KEY, name).setScrollFactor(0).setDepth(depth).setVisible(false);
}

/** Puts the mark `name` on `image`, whatever it showed. */
export function setMark(image: Phaser.GameObjects.Image | Phaser.GameObjects.Sprite, name: string): void {
  image.setTexture(KEY, name);
}

// What each achievement's medal shows, and its enamel: red for fighting, blue
// for the pond, green for the farm, amber for gold and treasure, violet for
// the bosses, teal for the town and HOME, night blue for the ABYSS and what
// comes out after dark, pink for the companions.
export const MEDALS: Readonly<Record<string, readonly [Emblem, Enamel]>> = {
  "first-blood": ["sword", "red"],
  veteran: ["swords", "red"],
  "hot-streak": ["flame", "red"],
  unstoppable: ["flame", "violet"],
  angler: ["hook", "blue"],
  fishmaster: ["fish", "blue"],
  "night-angler": ["moon", "night"],
  "master-angler": ["book", "blue"],
  farmer: ["sprout", "green"],
  harvester: ["wheat", "green"],
  "golden-harvest": ["wheat", "amber"],
  goldbag: ["bag", "amber"],
  "treasure-hunter": ["chest", "amber"],
  tamed: ["paw", "pink"],
  collector: ["book", "pink"],
  "boss-slayer": ["crown", "violet"],
  "golden-hunter": ["slime", "amber"],
  "ghost-hunter": ["ghost", "night"],
  "combo-master": ["bolt", "red"],
  "golem-breaker": ["skull", "green"],
  legend: ["star", "red"],
  "ice-breaker": ["flake", "blue"],
  "drake-slayer": ["skull", "red"],
  "lava-looter": ["chest", "red"],
  "master-smith": ["anvil", "teal"],
  champion: ["cup", "red"],
  "abyss-diver": ["stairs", "night"],
  ascendant: ["star", "amber"],
  tycoon: ["coins", "amber"],
  encore: ["crown", "red"],
  "good-neighbor": ["heart", "teal"],
  "x-marks-the-spot": ["cross", "amber"],
  chef: ["pot", "teal"],
  homebuilder: ["house", "teal"],
  "bounty-hunter": ["target", "red"],
  courier: ["letter", "teal"],
  jackpot: ["clover", "amber"],
  "best-friends": ["heart", "pink"],
  "parry-10": ["shield", "blue"],
  "parry-100": ["shield", "violet"],
  finisher: ["bolt", "violet"],
  "elite-hunter": ["skull", "violet"],
  pilgrim: ["candle", "night"],
  "relic-hoarder": ["gem", "night"],
  "curse-breaker": ["chest", "night"],
  "well-rounded": ["arrows", "teal"],
  stargazer: ["star", "night"],
  sealbreaker: ["seal", "violet"],
};
// one with no line above yet
const PLAIN_MEDAL: readonly [Emblem, Enamel] = ["star", "amber"];
// from a medal's middle up to its disc's, over the ribbon's tails (art/marks.ts DISC_Y)
const FIGURE_DY = -4;

/** An achievement's medal, its middle on (x, y): worn on a ribbon once earned, till then a ring with its dim shape. */
export class Medal {
  private readonly plate: Phaser.GameObjects.Image;
  private readonly figure: Phaser.GameObjects.Image;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    this.plate = addMark(scene, x, y, "socket");
    this.figure = addMark(scene, x, y + FIGURE_DY, "dim-star");
  }

  /** `count`: how far along one not earned yet is, where it counts up. */
  show(id: string, earned: boolean, count?: { have: number; need: number }): void {
    const [figure, enamel] = MEDALS[id] ?? PLAIN_MEDAL;
    this.plate.setFrame(earned ? `medal-${enamel}` : count ? `socket-${ringStep(count.have, count.need)}` : "socket");
    this.figure.setFrame(`${earned ? "lit" : "dim"}-${figure}`);
    this.setVisible(true);
  }

  setVisible(shown: boolean): void {
    this.plate.setVisible(shown);
    this.figure.setVisible(shown);
  }

  destroy(): void {
    this.plate.destroy();
    this.figure.destroy();
  }
}
