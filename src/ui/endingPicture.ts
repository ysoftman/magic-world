import Phaser from "phaser";
import { battleBgKey } from "../art/tilesets";
import { GAME_HEIGHT, GAME_WIDTH } from "../config";
import { ART_PX } from "../pixelart";
import { hasPicture, whenPicture } from "../sceneryBackdrops";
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
  /** px it is set down by, to leave the words more sky; `above` fills the gap */
  drop: number;
  above: number;
  /** the picture's row where the land begins */
  land: number;
  /** the picture's skyline, [x, y] from left to right; none where no sky shows */
  skyline?: ReadonlyArray<readonly [number, number]>;
  light: readonly Light[];
  /** the share of that light its sky, the sky's foot with the hills, and its land take: less for a brighter picture */
  dim: readonly [number, number, number];
}

// which of a place's three dims each of a light's five tones takes
const DIMMED_BY = [0, 0, 1, 2, 2];

// The story's end, once its picture is packed: its line in sceneryBackdrops.ts
// PICTURES is all it takes to be used, and the numbers here are then its own.
export const EPILOGUE_KEY = "epilogue-bg";

// Every tone below is held to 4.5:1 or better under each line of words, over
// all four seasons' pictures: a brighter one is to be measured again.
const EVENING: readonly Light[] = [
  // the drake's fire, going out
  { at: 0, tone: [0x260a16, 0x4a1418, 0x7a2616, 0x3c1410, 0x1a0a0c] },
  { at: 1500, tone: [0x241c44, 0x4c2444, 0x9a4430, 0x503030, 0x20202c] },
  // the sun's last, over a land at peace
  { at: 4200, tone: [0x2c2c6c, 0x5c3c74, 0xe47a4c, 0x6c5844, 0x30383a] },
  // and, long after the last line, the night
  { at: 60000, tone: [0x141a44, 0x22285c, 0x40406c, 0x2a3454, 0x181e30] },
];
// The same for a picture that is an evening already: its own colours, dimmed
const DUSK: readonly Light[] = [
  { at: 0, tone: [0x401418, 0x54181a, 0x7a2a1c, 0x4a1c18, 0x201010] },
  { at: 1500, tone: [0x584858, 0x684e58, 0x8a6058, 0x685050, 0x383440] },
  { at: 4200, tone: [0x84848c, 0x88848c, 0xa09488, 0x8c8880, 0x686870] },
  { at: 60000, tone: [0x4c5880, 0x505a84, 0x586088, 0x505c80, 0x3c4460] },
];

function placeOf(epilogue: boolean): Place {
  const season = seasonToday();
  if (!epilogue)
    return {
      key: battleBgKey("Forest"),
      drop: 0,
      above: 0,
      land: 440,
      dim: season === "winter" ? [0.88, 0.88, 0.8] : [1, 1, 1],
      light: [
        { at: 0, tone: [0x10181a, 0x182422, 0x1c2a28, 0x1c2a20, 0x101410] },
        { at: 1200, tone: [0x343e3a, 0x40504a, 0x4a5a54, 0x4a5a44, 0x2c3028] },
        // the light is back under the trees
        { at: 3200, tone: [0xa4a680, 0x9c9e80, 0xb2b490, 0xc0c08c, 0x9c9c80] },
        // and with the wind from the pass it turns a shade colder
        { at: 5600, tone: [0x8a9ca4, 0x8c9c9c, 0xa0b0b0, 0xa8b8ac, 0x8890a0] },
      ],
    };
  if (hasPicture(EPILOGUE_KEY))
    return {
      key: EPILOGUE_KEY,
      drop: 0,
      above: 0,
      land: 440,
      dim: [1, 1, 1],
      // to be read off the picture, as the town's below was
      skyline: [
        [0, 360],
        [1280, 360],
      ],
      light: DUSK,
    };
  return {
    key: battleBgKey("Town"),
    drop: 120,
    // the mean of each picture's top rows
    above: { spring: 0x5986a2, summer: 0x5986a2, autumn: 0x80a6b9, winter: 0x78a5c3 }[season],
    land: 440,
    dim: ({ spring: [1, 0.94, 1], summer: [1, 0.94, 1], autumn: [1, 0.74, 1], winter: [0.8, 0.71, 0.7] } as const)[season],
    // the hills, and the bushes at both ends
    skyline: [
      [0, 282],
      [40, 300],
      [190, 270],
      [330, 304],
      [415, 290],
      [550, 322],
      [660, 320],
      [800, 288],
      [930, 312],
      [1045, 284],
      [1180, 308],
      [1240, 304],
      [1280, 296],
    ],
    light: EVENING,
  };
}

export interface EndingPicture {
  /** the screen's y where the land begins at `x`: the bottom while there is no picture, or none with a sky */
  skyAt(x: number): number;
  /** whether the picture is up */
  here(): boolean;
  tick(ms: number): void;
}

const STARS = 90;

/** Lays the ending's picture and its stars under all the scene has yet to add. `came` is told once the picture is up. */
export function layEndingPicture(scene: Phaser.Scene, epilogue: boolean, came: () => void): EndingPicture {
  bakeShapes(scene);
  const still = holdsStill();
  const place = placeOf(epilogue);
  const { drop, land, light, skyline } = place;
  // Under reduced motion the light is as it will be when the words are all up
  const settled = light[light.length - (epilogue ? 2 : 1)].at;
  let parts: Array<{ image: Phaser.GameObjects.Image; tone: (now: readonly number[]) => [number, number] }> = [];
  let clock = 0;
  let shown = 0;

  const skyAt = (x: number): number => {
    if (!parts.length) return GAME_HEIGHT;
    if (!skyline) return 0;
    const i = Math.max(
      1,
      skyline.findIndex(([sx]) => sx >= x),
    );
    const [[x0, y0], [x1, y1]] = [skyline[i - 1], skyline[i]];
    return drop + y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  };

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
    // how far down the way from the sky's top to its middle the picture starts
    const start = drop / (drop + mid);
    const lay = (y: number, frame: string): Phaser.GameObjects.Image =>
      scene.add
        .image(0, y, place.key, frame)
        .setOrigin(0)
        .setDepth(-20)
        .setCrop(0, 0, GAME_WIDTH, GAME_HEIGHT - y);
    parts = [
      { image: lay(drop, "sky"), tone: (n) => [mix(n[0], n[1], start), n[1]] },
      { image: lay(drop + mid, "low"), tone: (n) => [n[1], n[2]] },
      { image: lay(drop + land, "land"), tone: (n) => [n[3], n[4]] },
    ];
    if (drop) {
      const gap = scene.add.image(0, 0, SHAPES, "px").setOrigin(0).setDepth(-20).setScale(GAME_WIDTH, drop);
      const over = (c: number): number =>
        [16, 8, 0].reduce((out, s) => out | (Math.round((((c >> s) & 255) * ((place.above >> s) & 255)) / 255) << s), 0);
      parts.push({ image: gap, tone: (n) => [over(n[0]), over(mix(n[0], n[1], start))] });
    }
    paint();
    came();
  });

  return {
    skyAt,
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
