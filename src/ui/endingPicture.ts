import Phaser from "phaser";
import { battleBgKey } from "../art/tilesets";
import { GAME_HEIGHT, GAME_WIDTH } from "../config";
import { ART_PX } from "../pixelart";
import { whenPicture } from "../sceneryBackdrops";
import { seasonToday } from "../season";
import { bakeShapes, holdsStill, mix, SHAPES } from "./cells";

// What the endings stand before: the picture of the land the boss held, dark
// enough for the words on it and lit as they come. A night sky of stars is
// what there is until it is here, and all there is if it never comes.

/** The colours the picture is multiplied by, from `at` ms on: the sky's top, middle and foot, the land's far edge and near. */
interface Light {
  at: number;
  tone: readonly [number, number, number, number, number];
}

interface Place {
  key: string;
  /** the picture's row where the land begins */
  land: number;
  /** its skyline, [x, y] from left to right; none where no sky shows */
  skyline?: ReadonlyArray<readonly [number, number]>;
  light: readonly Light[];
  /** the share of that light its sky, the sky's foot with the hills, and its land take: less for a brighter picture */
  dim: readonly [number, number, number];
}

// which of a place's three dims each of a light's five tones takes
const DIMMED_BY = [0, 0, 1, 2, 2];

// Every tone below is held to 4.5:1 or better under each line of words, the
// woods' over all their seasons: a brighter one is to be measured again.
const WOODS: readonly Light[] = [
  { at: 0, tone: [0x10181a, 0x182422, 0x1c2a28, 0x1c2a20, 0x101410] },
  { at: 1200, tone: [0x343e3a, 0x40504a, 0x4a5a54, 0x4a5a44, 0x2c3028] },
  // the light is back under the trees
  { at: 3200, tone: [0xa4a680, 0x9c9e80, 0xb2b490, 0xc0c08c, 0x9c9c80] },
  // and with the wind from the pass it turns a shade colder
  { at: 5600, tone: [0x8a9ca4, 0x8c9c9c, 0xa0b0b0, 0xa8b8ac, 0x8890a0] },
];
const DUSK: readonly Light[] = [
  // by the drake's fire, going out (eveningFx.ts)
  { at: 0, tone: [0x4a1c24, 0x6a2424, 0xa03a28, 0x54241e, 0x241214] },
  { at: 1500, tone: [0x6c5068, 0x845668, 0xb8705e, 0x745656, 0x443c44] },
  // the evening as it was painted
  { at: 4200, tone: [0xe4e4f4, 0xf4ecf8, 0xffffff, 0xf4f4ec, 0xdcdce0] },
  // and, long after the last line, the night
  { at: 60000, tone: [0x7c88b8, 0x8490c0, 0x8c9ccc, 0x8898c4, 0x6c7ca4] },
];

// The peaks, the far hills and the volcano of bg-epilogue.webp, within 3px:
// read off the picture, and to be read again with another
const FAR_HILLS = [
  0, 314, 63, 227, 69, 229, 78, 245, 98, 263, 99, 276, 114, 286, 128, 315, 133, 304, 144, 297, 158, 277, 166, 278, 182, 261, 190, 261, 213,
  290, 214, 301, 231, 316, 238, 340, 254, 357, 260, 372, 279, 390, 294, 426, 302, 431, 319, 461, 346, 490, 351, 501, 437, 456, 512, 466,
  578, 482, 721, 437, 775, 450, 816, 469, 857, 480, 881, 480, 946, 467, 969, 467, 1002, 436, 1043, 380, 1054, 362, 1086, 301, 1101, 296,
  1125, 304, 1136, 295, 1157, 295, 1168, 300, 1184, 336, 1206, 372, 1226, 392, 1243, 419, 1280, 452,
];

const placeOf = (epilogue: boolean): Place =>
  epilogue
    ? {
        key: "epilogue-bg",
        land: 530,
        skyline: FAR_HILLS.flatMap((x, i) => (i % 2 ? [] : [[x, FAR_HILLS[i + 1]] as const])),
        light: DUSK,
        dim: [1, 1, 1],
      }
    : {
        key: battleBgKey("Forest"),
        land: 440,
        light: WOODS,
        dim: seasonToday() === "winter" ? [0.88, 0.88, 0.8] : [1, 1, 1],
      };

export interface EndingPicture {
  /** the screen's y where the sky ends at `x`: the bottom while there is no picture, the top if it shows none */
  skyAt(x: number): number;
  /** the row the near land begins on: the bottom while there is no picture */
  landY(): number;
  /** whether the picture is up */
  here(): boolean;
  tick(ms: number): void;
}

const STARS = 90;

/** Lays the ending's picture and its stars under all the scene has yet to add. `came` is told its key once it is up. */
export function layEndingPicture(scene: Phaser.Scene, epilogue: boolean, came: (key: string) => void): EndingPicture {
  bakeShapes(scene);
  const still = holdsStill();
  const place = placeOf(epilogue);
  const { land, light, skyline } = place;
  // Under reduced motion the light is as it will be when the words are all up
  const settled = light[light.length - (epilogue ? 2 : 1)].at;
  let parts: Array<{ image: Phaser.GameObjects.Image; tone: (now: readonly number[]) => [number, number] }> = [];
  let clock = 0;
  let shown = 0;

  // a row for every px: the shells ask for each cell they light
  const line = new Int16Array(GAME_WIDTH + 1);
  skyline?.slice(1).forEach(([x1, y1], i) => {
    const [x0, y0] = skyline[i];
    for (let x = x0; x <= x1; x++) line[x] = y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  });
  const skyAt = (x: number): number => (parts.length ? line[Phaser.Math.Clamp(Math.round(x), 0, GAME_WIDTH)] : GAME_HEIGHT);

  // scattered over the whole screen; with a picture up, over its sky alone
  const stars = Array.from({ length: STARS }, () => {
    const x = Phaser.Math.Between(4, GAME_WIDTH / ART_PX - 4) * ART_PX;
    const y = Phaser.Math.Between(4, GAME_HEIGHT / ART_PX - 4) * ART_PX;
    return {
      image: scene.add.image(x, y, SHAPES, "px").setScale(ART_PX).setOrigin(0).setDepth(-15).setAlpha(0),
      x,
      y,
      most: Phaser.Math.FloatBetween(0.4, 1),
      from: Phaser.Math.Between(0, 1200),
      turn: Phaser.Math.FloatBetween(0, Math.PI * 2),
      pace: Phaser.Math.Between(1800, 4200),
    };
  });

  const paint = (): void => {
    const t = still ? settled : clock;
    const i = Math.max(1, light.findIndex((l) => l.at > t) < 0 ? light.length - 1 : light.findIndex((l) => l.at > t));
    const [a, b] = [light[i - 1], light[i]];
    const u = Phaser.Math.Clamp((t - a.at) / (b.at - a.at), 0, 1);
    // out of the dark it was left in
    const k = Math.min(1, shown / 700);
    const now = a.tone.map((c, n) => mix(0, mix(c, b.tone[n], u), k * place.dim[DIMMED_BY[n]]));
    for (const p of parts) {
      const [top, foot] = p.tone(now);
      p.image.setTint(top, top, foot, foot);
    }
  };

  whenPicture(scene, place.key, () => {
    const texture = scene.textures.get(place.key);
    const mid = Math.round(land / 4) * 2;
    if (!texture.has("land")) {
      texture.add("sky", 0, 0, 0, GAME_WIDTH, mid);
      texture.add("low", 0, 0, mid, GAME_WIDTH, land - mid);
      texture.add("land", 0, 0, land, GAME_WIDTH, GAME_HEIGHT - land);
    }
    const lay = (y: number, frame: string): Phaser.GameObjects.Image => scene.add.image(0, y, place.key, frame).setOrigin(0).setDepth(-20);
    parts = [
      { image: lay(0, "sky"), tone: (n) => [n[0], n[1]] },
      { image: lay(mid, "low"), tone: (n) => [n[1], n[2]] },
      { image: lay(land, "land"), tone: (n) => [n[3], n[4]] },
    ];
    paint();
    came(place.key);
  });

  return {
    skyAt,
    landY: () => (parts.length ? land : GAME_HEIGHT),
    here: () => parts.length > 0,
    tick(ms) {
      clock += ms;
      if (parts.length) {
        shown += ms;
        if (!still || shown < 1000) paint();
      }
      for (const s of stars) {
        const there = Math.min(1, Math.max(0, clock - s.from) / 1200);
        // no star before a hill or a tree, and few while there is light yet
        const seen = s.y < skyAt(s.x) - 8 ? (parts.length ? 0.35 + 0.65 * Math.min(1, clock / 60000) : 1) : 1 - Math.min(1, shown / 500);
        const a = still ? 1 : 0.75 + 0.25 * Math.sin((clock / s.pace) * Math.PI * 2 + s.turn);
        s.image.setAlpha(s.most * there * seen * a);
      }
    },
  };
}
