import Phaser from "phaser";
import { warmWork } from "../fx";
import { dice, type Pad, rampAt } from "../fxPad";
import { ART_PX, readableCanvas, retroStyle, texelsOf } from "../pixelart";
import type { PixelText } from "../pixelText";
import { bitsOf, cloud, drawStar } from "./bits";
import { calm, type OwnFx, playOwn, soft, warmOwn } from "./fxKit";
import { ON_PROP, over, stand } from "./standing";
import { openInto, wipeWork } from "./wipes";

// What the field does as something happens in it: a chest found and opened, a
// foe overrun, a level gained, a roamer's "!". Each is one call from where it
// happens; none of them holds the hero, a scene's change or its input, and all
// of them end with their scene. Chests and overruns come many times an hour,
// so theirs are over within a second and stay beside what they are about.

type Spot = { readonly x: number; readonly y: number };

const OUTLINE = "#1a1028";
// words said over the hero: over the night's shade (90), which dimmed them, under the area's title (95)
const WORDS_DEPTH = 94;
const GOLD = 0xffd95c;
const VIOLET = 0xa77bff;

// v (0..1) in quarters, the cells between two of them dithered: a light that
// thins out in the map's own cells instead of a smooth wash
const BAYER = [0, 0.5, 0.75, 0.25];
const stepped = (v: number, x: number, y: number): number => Math.floor(v * 4 + BAYER[(x & 1) + (y & 1) * 2]) / 4;

const easeOut = (t: number): number => 1 - (1 - t) ** 3;

// light fanning up out of an open chest, its beams drifting apart
const rays =
  (ramp: readonly number[]) =>
  (p: Pad, t: number): void => {
    const open = easeOut(Math.min(1, t / 0.25));
    const out = t < 0.35 ? 1 : 1 - (t - 0.35) / 0.65;
    const high = Math.round(40 * open);
    for (let y = 0; y < high; y++) {
      const half = Math.round(8 + y * 0.42 * open);
      for (let x = -half; x <= half; x++) {
        const a = x / half;
        let beam = 0;
        for (let i = 0; i < 6; i++) {
          const mid = -0.9 + (i + dice(i)) * 0.3 + (dice(i, 1) - 0.5) * 0.4 * t;
          beam = Math.max(beam, 1 - Math.abs(a - mid) / (0.06 + dice(i, 2) * 0.12));
        }
        const v = stepped((0.3 + 0.9 * beam) * out * (1 - (y / high) ** 1.6), x, y);
        if (v > 0) p.px(x, -y, rampAt(ramp, y / high), Math.min(1, v) * 0.85);
      }
    }
  };
const RAYS: OwnFx = {
  key: "moment-rays",
  w: 57,
  h: 42,
  ox: 28,
  oy: 40,
  frames: 14,
  ms: 700,
  draw: rays([0xfffbe0, 0xfff0a8, 0xffd95c, 0xffb938]),
};

// a blow landing: a white core, then spikes flying out of it. A tier's is
// wider and hotter, for an overrun that follows another
const IMPACT_RAMPS = [
  [0xffffff, 0xfff6c9, 0xffd95c],
  [0xffffff, 0xffe08a, 0xffa53d],
  [0xffffff, 0xffc078, 0xff6b3d],
  [0xffffff, 0xffc2ea, 0xff5ac8],
] as const;
const IMPACT_CSS = ["#ffffff", "#ffd95c", "#ff9f43", "#ff7ad1"];
const IMPACTS: OwnFx[] = IMPACT_RAMPS.map((ramp, tier) => {
  const reach = 15 + tier * 3;
  return {
    key: `moment-impact-${tier}`,
    w: reach * 2 + 3,
    h: reach * 2 + 3,
    ox: reach + 1,
    oy: reach + 1,
    frames: 8,
    ms: 240,
    draw: (p: Pad, t: number) => {
      const spikes = 8 + tier * 2;
      const far = easeOut(Math.min(1, t * 1.3 + 0.2));
      const near = Math.max(0, t * 1.25 - 0.1);
      for (let i = 0; i < spikes; i++) {
        const a = ((i + dice(i, tier) * 0.6) / spikes) * Math.PI * 2;
        const long = reach * (0.62 + 0.38 * dice(i, 7));
        const [c, s] = [Math.cos(a), Math.sin(a)];
        if (near >= far) continue;
        p.line(c * long * near, s * long * near, c * long * far, s * long * far, rampAt(ramp, t));
        // thick at its root while it is young
        if (t < 0.45) p.line(c * long * near - s, s * long * near + c, c * long * far * 0.6, s * long * far * 0.6, rampAt(ramp, t + 0.3));
      }
      if (t < 0.4) {
        const r = (5 + tier) * (1 - t / 0.4) + 1;
        p.disc(0, 0, r + 1, ramp[2]);
        p.disc(0, 0, r, 0xffffff);
      }
    },
  };
});

// short strokes thrown off a "!" as it comes up
const notice = (color: number) => (p: Pad, t: number) => {
  const r = 6 + easeOut(t) * 5;
  const long = 3.5 * (1 - t * 0.7);
  for (const deg of [-165, -128, -52, -15]) {
    const a = (deg * Math.PI) / 180;
    p.line(Math.cos(a) * r, Math.sin(a) * r, Math.cos(a) * (r + long), Math.sin(a) * (r + long), color, t < 0.6 ? 1 : 0.6);
  }
};
const NOTICES: Record<"bold" | "shy", OwnFx> = {
  bold: { key: "moment-notice-bold", w: 33, h: 21, ox: 16, oy: 16, frames: 7, ms: 260, draw: notice(0xff8f8f) },
  shy: { key: "moment-notice-shy", w: 33, h: 21, ox: 16, oy: 16, frames: 7, ms: 260, draw: notice(0xfff0a0) },
};

// light standing up round the hero, and the ring it leaves on the ground
const LEVEL_RAMP = [0xffffff, 0xfff6c9, 0xffd95c, 0xffa53d];
const LEVEL: OwnFx = {
  key: "moment-level",
  w: 61,
  h: 72,
  ox: 30,
  oy: 60,
  frames: 18,
  ms: 900,
  draw: (p, t) => {
    const ring = easeOut(Math.min(1, t * 1.4));
    if (t < 0.7) p.ring(0, 0, 8 + ring * 21, rampAt(LEVEL_RAMP, t), 1 - t, t < 0.3 ? 2 : 1, (8 + ring * 21) * 0.36);
    const up = easeOut(Math.min(1, t / 0.3));
    const thin = t < 0.45 ? 1 : 1 - (t - 0.45) / 0.55;
    const half = Math.round(15 * thin);
    for (let x = -half; x <= half; x++) {
      const edge = 1 - Math.abs(x) / (half + 1);
      const high = (34 + dice(x + 40) * 24) * up;
      for (let y = 0; y < high; y++) {
        // streaks climbing the column
        const streak = dice(x + 40, Math.floor((y - t * 90) / 7) + 60);
        const v = stepped((0.45 + 0.75 * streak) * Math.min(1, edge * 1.8) * thin * (1 - (y / high) ** 3), x, y);
        if (v > 0) p.px(x, -y, rampAt(LEVEL_RAMP, y / high), Math.min(1, v) * 0.85);
      }
    }
  },
};

/** A ring opening on the ground, in white: a caller tints it. */
export const RING: OwnFx = {
  key: "moment-ring",
  w: 63,
  h: 27,
  ox: 31,
  oy: 13,
  frames: 10,
  ms: 420,
  draw: (p, t) => {
    const r = 6 + easeOut(t) * 24;
    p.ring(0, 0, r, 0xffffff, stepped(1 - t * 0.8, 0, 0), t < 0.35 ? 2 : 1, r * 0.4);
  },
};

// a chest's bits and an overrun's
function* stock(scene: Phaser.Scene): Generator<void> {
  yield* bitsOf(scene).stock(22);
}

/** What a field's moments may show at once, drawn over its first frames instead of in the middle of one. */
export function warmMoments(scene: Phaser.Scene): void {
  warmOwn(scene, RAYS, ...IMPACTS, NOTICES.bold, NOTICES.shy, LEVEL, RING);
  warmWork(scene, stock(scene), () => {});
  const wipe = wipeWork(scene);
  if (wipe) warmWork(scene, wipe, () => {});
  arrive(scene);
}

// `sprite` kept on `who`, `dx`, `dy` off it, for as long as it stands: the hero walks on under it
function carried<T extends Phaser.GameObjects.GameObject & { setPosition(x: number, y: number): unknown }>(
  scene: Phaser.Scene,
  sprite: T,
  who: Spot,
  dx: number,
  dy: number,
): T {
  const follow = (): void => {
    sprite.setPosition(who.x + dx, who.y + dy);
  };
  follow();
  scene.events.on(Phaser.Scenes.Events.POST_UPDATE, follow);
  sprite.once(Phaser.GameObjects.Events.DESTROY, () => scene.events.off(Phaser.Scenes.Events.POST_UPDATE, follow));
  return sprite;
}

// ---- coming in ----

/**
 * `scene`, starting, opens where a fight was left: in its region's shape, a
 * ring going out from under the hero. Nothing with FLASHES off or reduced
 * motion, as the fade into a fight.
 */
export function comeBack(scene: Phaser.Scene): void {
  if (soft()) return;
  openInto(scene, "shape");
  scene.time.delayedCall(180, () => {
    const hero = (scene as { player?: Spot }).player;
    if (hero) playOwn(scene, RING, hero.x, hero.y + 30, { depth: 3.7 }).setTint(0xdfe8ff);
  });
}

// Stars about a head that took a blow, three on a ring seen from above its
// front; those behind it are the darker.
const DAZED: OwnFx = {
  key: "moment-dazed",
  w: 45,
  h: 21,
  ox: 22,
  oy: 10,
  frames: 18,
  ms: 420,
  loop: true,
  draw: (p, t) => {
    const at = [0, 1, 2].map((i) => ((t + i) / 3) * Math.PI * 2).sort((a, b) => Math.sin(a) - Math.sin(b));
    for (const a of at) drawStar(p, Math.cos(a) * 16, Math.sin(a) * 5, Math.sin(a) < -0.1);
  },
};
const DAZED_MS = 2100;

// the frame of the game's loop in which a battle last ended, by game: a town
// starting in that one with nothing told of where from is a defeat's
// (BattleScene defeat; a win, a RUN and the arena say `fromBattle`)
const fights = new WeakMap<Phaser.Game, { left: number }>();
function fightsOf(game: Phaser.Game): { left: number } {
  let it = fights.get(game);
  if (!it) {
    const made = { left: Number.NEGATIVE_INFINITY };
    it = made;
    fights.set(game, made);
    game.scene.getScene("Battle")?.events.on(Phaser.Scenes.Events.SHUTDOWN, () => {
      made.left = game.loop.frame;
    });
  }
  return it;
}

// The arrivals no scene speaks of itself: a town's or an ABYSS floor's fight
// left (the fields' is takeFightSpot's), and a hero that fell waking in the
// town, its eyes opening, stars about its head. It can walk from the first
// frame, as ever.
function arrive(scene: Phaser.Scene): void {
  const { left } = fightsOf(scene.game);
  const { key, data } = scene.sys.settings;
  if ((key !== "Town" && key !== "Abyss") || soft()) return;
  if ((data as { fromBattle?: boolean }).fromBattle) comeBack(scene);
  if (key !== "Town" || Object.keys(data).length || scene.game.loop.frame - left > 1) return;
  openInto(scene, "wake");
  const hero = (scene as { player?: Spot }).player;
  if (!hero) return;
  const stars = carried(scene, playOwn(scene, DAZED, hero.x, hero.y, { depth: 10.7 }), hero, 0, -42);
  scene.tweens.add({ targets: stars, alpha: 0, delay: DAZED_MS, duration: 300, onComplete: () => stars.destroy() });
}

// ---- chests ----

const SHEEN = "moment-chest-sheen";
const SHEEN_FRAMES = 9;
const CHEST_NEAR = 170;

// A bar of light crossing the chest, cut from the chest's own picture so it
// never leaves the wood.
function bakeSheen(scene: Phaser.Scene): boolean {
  if (scene.textures.exists(SHEEN)) return true;
  const frame = scene.textures.getFrame("chest");
  const src = frame?.source.image;
  if (!frame || !(src instanceof HTMLCanvasElement || src instanceof HTMLImageElement)) return false;
  const [w, h] = [frame.cutWidth, frame.cutHeight];
  const body = texelsOf(src, frame.cutX, frame.cutY, w, h);
  if (!body) return false;
  const canvas = readableCanvas(SHEEN_FRAMES * w, h);
  const ctx = canvas.getContext("2d");
  if (!ctx) return false;
  for (let f = 0; f < SHEEN_FRAMES; f++) {
    const img = ctx.createImageData(w, h);
    const bar = ((w + h) / ART_PX) * ((f + 0.5) / SHEEN_FRAMES);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        if (body[i + 3] < 200) continue;
        const off = Math.floor(x / ART_PX) + Math.floor(y / ART_PX) - bar;
        const a = off > -3 && off <= 0 ? 0.7 : off > -6 && off <= -5 ? 0.45 : 0;
        if (a === 0) continue;
        img.data.set([255, 250, 225, a * 255], i);
      }
    ctx.putImageData(img, f * w, 0);
  }
  const tex = scene.textures.addCanvas(SHEEN, canvas);
  for (let f = 0; f < SHEEN_FRAMES; f++) tex?.add(f, 0, f * w, 0, w, h);
  return true;
}

/**
 * A shut chest's glint: a bar of light over it now and then and a twinkle at
 * its corner, oftener and with gold motes off its lid once the hero is near.
 * `cursed`: violet, and smoke creeping out from under the lid. It ends as the
 * chest's picture turns to the open one. Nothing with reduced motion.
 */
export function watchChest(scene: Phaser.Scene, chest: Phaser.GameObjects.Image, hero: Spot, cursed = false): void {
  if (calm() || !bakeSheen(scene)) return;
  if (!scene.anims.exists(SHEEN))
    scene.anims.create({ key: SHEEN, frames: Array.from({ length: SHEEN_FRAMES }, (_, frame) => ({ key: SHEEN, frame })), duration: 360 });
  const sheen = stand(scene, scene.add.sprite(chest.x, chest.y, SHEEN).setVisible(false), ON_PROP);
  sheen.on(Phaser.Animations.Events.ANIMATION_COMPLETE, () => sheen.setVisible(false));
  const bits = bitsOf(scene);
  const tint = cursed ? VIOLET : 0xffffff;
  let glint = 500 + Math.random() * 1500;
  let mote = 0;
  const tick = (_time: number, delta: number): void => {
    if (!chest.active || chest.texture.key !== "chest") {
      scene.events.off(Phaser.Scenes.Events.UPDATE, tick);
      sheen.destroy();
      return;
    }
    if (!scene.cameras.main.worldView.contains(chest.x, chest.y)) return;
    const near = Math.hypot(hero.x - chest.x, hero.y - chest.y) < CHEST_NEAR;
    glint -= delta;
    mote -= delta;
    if (glint <= 0) {
      glint = near ? 900 : 2400 + Math.random() * 1400;
      sheen.setTint(tint).setVisible(true).play(SHEEN);
      const side = Math.random() < 0.5 ? -1 : 1;
      bits.add({
        art: "twinkle",
        x: chest.x + side * 20,
        y: chest.y - 14,
        ms: 420,
        wait: side < 0 ? 40 : 260,
        tint,
        depth: over(chest),
        fade: 0,
      });
    }
    if (mote > 0) return;
    if (cursed) {
      mote = 210;
      bits.add({
        art: "dust",
        x: chest.x + (Math.random() - 0.5) * 38,
        y: chest.y - 2,
        vx: (Math.random() - 0.5) * 14,
        vz: 20 + Math.random() * 16,
        ms: 1300,
        tint: Math.random() < 0.5 ? 0x7b4fd6 : 0x4b2c8f,
        alpha: 0.6,
        fade: 0.6,
        depth: over(chest),
      });
    } else if (near) {
      mote = 150;
      bits.add({
        art: "mote",
        x: chest.x + (Math.random() - 0.5) * 36,
        y: chest.y - 5,
        vz: 26 + Math.random() * 22,
        ms: 620,
        tint: Math.random() < 0.4 ? 0xfff6c9 : GOLD,
        depth: over(chest),
      });
    }
  };
  scene.events.on(Phaser.Scenes.Events.UPDATE, tick);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.events.off(Phaser.Scenes.Events.UPDATE, tick));
}

// what a chest's loot is written as, to its picture (art/icons.ts)
const LOOT_ICONS: Record<string, string> = {
  POTION: "icon-potion",
  "HI-POTION": "icon-hiPotion",
  ETHER: "icon-ether",
  CANDY: "icon-candy",
};

/** `n` coins thrown up at (x, y), `from` px off the ground, that lie a moment and then go to the hero. */
function coins(scene: Phaser.Scene, x: number, y: number, from: number, n: number, hero: Spot, restMs: number): void {
  const bits = bitsOf(scene);
  for (let i = 0; i < n; i++) {
    const side = n === 1 ? 0 : (i / (n - 1)) * 2 - 1;
    bits.add({
      art: "coin",
      x: x + side * 8,
      y,
      z: from,
      vx: side * 78 + (Math.random() - 0.5) * 34,
      vy: 6 + Math.random() * 46,
      vz: 210 + Math.random() * 110,
      g: 950,
      bounce: 0.42,
      ms: restMs + i * 42,
      spin: 48,
      fade: 0,
      home: hero,
      homeMs: 230,
      // each its own sparkle as it goes in
      done: () =>
        bits.add({
          art: "twinkle",
          x: (Math.random() - 0.5) * 18,
          y: (Math.random() - 0.5) * 20,
          on: hero,
          ms: 220,
          tint: 0xfff0a8,
          fade: 0,
        }),
    });
  }
}

const NOTE_UP_MS = 170;
const NOTE_HOLD_MS = 1000;
const NOTE_OUT_MS = 260;

// A find's words: up out of the chest, held long enough to read (they used to
// start fading as they came), then gone. Kept on the screen, whatever wall it stands by.
function note(scene: Phaser.Scene, x: number, y: number, words: string): void {
  const text = scene.add
    .pixelText(x, y + 26, words, retroStyle(6, "#ffd166"))
    .setOrigin(0.5)
    .setStroke(OUTLINE, 4)
    .setDepth(120)
    .setAlpha(0);
  const view = scene.cameras.main.worldView;
  const half = text.width / 2 + 20;
  text.setX(Phaser.Math.Clamp(x, view.x + half, Math.max(view.x + half, view.right - half)));
  scene.tweens.chain({
    targets: text,
    tweens: [
      { y, alpha: 1, duration: NOTE_UP_MS, ease: "Back.easeOut" },
      { y: y - 8, alpha: 0, delay: NOTE_HOLD_MS, duration: NOTE_OUT_MS },
    ],
    onComplete: () => text.destroy(),
  });
}

/**
 * A chest opened (its picture already the open one): it jumps, light fans out
 * of it, its gold leaps out, lies a moment and goes to the hero, and what else
 * it held rises over it and follows. `loot` is as the scene says it: " POTION!" or "".
 */
export function chestLoot(scene: Phaser.Scene, chest: Phaser.GameObjects.Image, hero: Spot, gold: number, loot: string): void {
  const icon = LOOT_ICONS[loot.trim().replace("!", "")];
  const { x, y } = chest;
  note(scene, x, y - (icon ? 88 : 58), `+${gold} GOLD${loot}`);
  scene.tweens.add({ targets: chest, y: y - 6, duration: 80, ease: "Quad.easeOut", yoyo: true, onComplete: () => chest.setY(y) });
  stand(scene, playOwn(scene, RAYS, x, y - 6), 6 + ON_PROP).setAlpha(soft() ? 0.5 : 1);
  const bits = bitsOf(scene);
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI * (0.08 + (i / 6) * 0.84);
    bits.add({
      art: "twinkle",
      x,
      y: y - 8,
      vx: Math.cos(a) * 190,
      vz: -Math.sin(a) * 190,
      drag: 4,
      g: 260,
      ms: 380 + (i % 3) * 90,
      tint: i % 2 ? 0xffffff : 0xffe98a,
      fade: 0,
    });
  }
  // a frame later: this one has the sound, the words and the save in it
  scene.time.delayedCall(1, () => {
    coins(scene, x, y + 8, 14, Phaser.Math.Clamp(Math.round(4 + gold / 6), 6, 12), hero, 620);
    if (icon && scene.textures.exists(icon)) riseTo(scene, icon, x, y, hero);
  });
}

const ITEM_UP_MS = 240;
const ITEM_HOLD_MS = 420;
const ITEM_HOME_MS = 220;

// the item out of the chest, shown over it, then into the hero wherever it has got to
function riseTo(scene: Phaser.Scene, icon: string, x: number, y: number, hero: Spot): void {
  const item = scene.add
    .image(x, y - 8, icon)
    .setScale(0.5)
    .setDepth(10.7);
  const top = y - 54;
  bitsOf(scene).add({ art: "twinkle", x: x + 14, y: top - 12, ms: 380, wait: ITEM_UP_MS, fade: 0, depth: 10.75 });
  bitsOf(scene).add({ art: "twinkle", x: x - 13, y: top + 8, ms: 380, wait: ITEM_UP_MS + 160, fade: 0, depth: 10.75 });
  scene.tweens.add({ targets: item, y: top, duration: ITEM_UP_MS, ease: "Back.easeOut" });
  scene.tweens.addCounter({
    from: 0,
    to: 1,
    delay: ITEM_UP_MS + ITEM_HOLD_MS,
    duration: ITEM_HOME_MS,
    ease: "Quad.easeIn",
    onUpdate: (tw) => {
      const k = tw.getValue() ?? 0;
      item.setPosition(x + (hero.x - x) * k, top + (hero.y - top) * k).setAlpha(k > 0.85 ? 0.6 : 1);
    },
    onComplete: () => {
      item.destroy();
      bitsOf(scene).add({ art: "twinkle", x: 0, y: -6, on: hero, ms: 320, fade: 0 });
    },
  });
}

/** A cursed chest whose foe has fallen: the curse leaves it as smoke, and its light comes up. */
export function curseLifts(scene: Phaser.Scene, at: Spot): void {
  const bits = bitsOf(scene);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    bits.add({
      art: "dust",
      x: at.x + Math.cos(a) * 10,
      y: at.y + Math.sin(a) * 5,
      vx: Math.cos(a) * (60 + Math.random() * 50),
      vy: Math.sin(a) * 34,
      vz: 26 + Math.random() * 50,
      drag: 2.4,
      ms: 800 + Math.random() * 300,
      wait: 260,
      tint: i % 3 ? 0x6c44c4 : 0x3d2478,
      alpha: 0.85,
      fade: 0.6,
      depth: 9.3,
    });
  }
  scene.time.delayedCall(420, () => {
    stand(scene, playOwn(scene, RAYS, at.x, at.y - 6), 6 + ON_PROP).setAlpha(soft() ? 0.5 : 1);
    for (let i = 0; i < 6; i++)
      bits.add({
        art: "twinkle",
        x: at.x + (dice(i) - 0.5) * 60,
        y: at.y - 10 - dice(i, 1) * 34,
        ms: 420,
        wait: i * 70,
        tint: 0xffe98a,
        fade: 0,
      });
  });
}

// ---- overruns ----

const KNOCK_MS = 360;
/** the tier an overrun is shown at, `count` in a row */
const tierOf = (count: number): number => (count >= 7 ? 3 : count >= 4 ? 2 : count >= 2 ? 1 : 0);

/**
 * A foe struck out of the field at a touch: the blow bursts between it and the
 * hero, and `foe` is thrown over in an arc, down in a puff, and destroyed.
 * `feet`: its feet under its middle; `count`: how many in a row, each step
 * farther and hotter, with the number over the hero from the second on.
 */
export function overrunHit(scene: Phaser.Scene, foe: Phaser.GameObjects.Image, hero: Spot, feet: number, count: number): void {
  const tier = tierOf(count);
  const [x, y] = [foe.x, foe.y];
  const d = Math.hypot(x - hero.x, y - hero.y) || 1;
  const [ux, uy] = [(x - hero.x) / d, (y - hero.y) / d];
  // clear of a hero who walks 85px on meanwhile
  const far = 118 + tier * 16;
  const high = 34 + tier * 9;
  // over at least once by the way it goes; straight up or down, to the right
  const turn = (soft() ? 0 : 1) * (ux < -0.2 ? -1 : 1) * (300 + tier * 120);
  playOwn(scene, IMPACTS[tier], (x + hero.x) / 2, (y + hero.y) / 2 - 4, { depth: 10.65 }).setAlpha(soft() ? 0.6 : 1);
  const bits = bitsOf(scene);
  const ground = y + feet;
  // kicked up where it stood
  for (let i = 0; i < 4; i++)
    bits.add({
      art: "dust",
      x: x + (i - 1.5) * 8 + (dice(i, count) - 0.5) * 6,
      y: ground - 2 - dice(i, count + 3) * 6,
      vx: -ux * 40 + (i - 1.5) * 26,
      vy: -uy * 24,
      vz: 10 + dice(i, count + 5) * 26,
      drag: 4,
      ms: 280 + dice(i, count + 7) * 140,
      tint: 0xd9cdb8,
      alpha: 0.8,
      depth: 9.9,
    });
  scene.tweens.addCounter({
    from: 0,
    to: 1,
    duration: KNOCK_MS,
    onUpdate: (tw) => {
      const t = tw.getValue() ?? 0;
      const k = 1 - (1 - t) ** 2;
      foe.setPosition(x + ux * far * k, y + uy * far * k - Math.sin(Math.PI * t) * high).setAngle(turn * t);
      foe.setAlpha(t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3);
    },
    onComplete: () => {
      const [ex, ey] = [x + ux * far, ground + uy * far - 6];
      cloud(bits, 5, 105, { x: ex, y: ey, z: 6, vz: 16, ms: 420, tint: 0xe8dfd0, depth: 9.9 });
      for (let i = 0; i < 2 + tier; i++)
        bits.add({
          art: "star",
          x: ex,
          y: ey,
          z: 10,
          vx: (i - (1 + tier) / 2) * 64 + (dice(i, count + 9) - 0.5) * 40,
          vz: 130 + dice(i, count) * 130,
          g: 620,
          ms: 420,
          depth: 10.6,
          fade: 0.25,
        });
      foe.destroy();
    },
  });
  // what it pays, one coin more a step
  coins(scene, x, ground - 4, feet, 2 + tier, hero, 480);
  if (count > 1) tally(scene, hero, count, tier);
}

const tallies = new WeakMap<Phaser.Scene, PixelText>();

// "x4" over the hero's head: one number that jumps as it grows, never a pile of them
function tally(scene: Phaser.Scene, hero: Spot, count: number, tier: number): void {
  dropTally(scene);
  const text = carried(scene, scene.add.pixelText(0, 0, `x${count}`, retroStyle(6, IMPACT_CSS[tier])), hero, 0, -44)
    .setOrigin(0.5, 1)
    .setStroke(OUTLINE, 4)
    .setDepth(WORDS_DEPTH);
  scene.tweens.add({ targets: text, scale: { from: 1.7, to: 1 }, duration: 160, ease: "Quad.easeOut" });
  scene.tweens.add({ targets: text, alpha: 0, delay: 1300, duration: 260, onComplete: () => text.destroy() });
  tallies.set(scene, text);
}

function dropTally(scene: Phaser.Scene): void {
  const text = tallies.get(scene);
  if (!text) return;
  scene.tweens.killTweensOf(text);
  text.destroy();
  tallies.delete(scene);
}

// ---- a level gained in the field ----

const LEVEL_WORDS = "LEVEL UP!";
const LEVEL_HOLD_MS = 1300;

/** The hero gains a level where it stands: light round it, its words coming up a letter at a time. It walks on through all of it. */
export function fieldLevelUp(scene: Phaser.Scene, hero: Spot): void {
  dropTally(scene);
  const faint = soft();
  const light = carried(scene, playOwn(scene, LEVEL, hero.x, hero.y, { depth: 9.95 }), hero, 0, 30);
  if (faint) light.setAlpha(0.5);
  const bits = bitsOf(scene);
  for (let i = 0; i < 18; i++)
    bits.add({
      art: i % 3 ? "mote" : "twinkle",
      x: (dice(i) - 0.5) * 62,
      y: 28 - dice(i, 1) * 10,
      vz: 80 + dice(i, 2) * 90,
      drag: 0,
      ms: 520 + dice(i, 3) * 260,
      wait: i * 38,
      tint: i % 2 ? 0xffffff : GOLD,
      on: hero,
      depth: i % 2 ? 10.6 : 9.96,
    });
  // over its head, or under its feet where that would lie on the toast line
  const above = hero.y - scene.cameras.main.scrollY > 280;
  const base = above ? -58 : 58;
  [...LEVEL_WORDS].forEach((ch, i) => {
    if (ch === " ") return;
    const letter = scene.add
      .pixelText(0, 0, ch, retroStyle(6, "#ffe066"))
      .setOrigin(0.5)
      .setStroke(OUTLINE, 4)
      .setDepth(WORDS_DEPTH)
      .setAlpha(0);
    const lift = { y: 16 };
    const follow = (): void => {
      letter.setPosition(hero.x + (i - (LEVEL_WORDS.length - 1) / 2) * 24, hero.y + base + lift.y);
    };
    follow();
    scene.events.on(Phaser.Scenes.Events.POST_UPDATE, follow);
    letter.once(Phaser.GameObjects.Events.DESTROY, () => scene.events.off(Phaser.Scenes.Events.POST_UPDATE, follow));
    scene.tweens.add({ targets: lift, y: 0, delay: 120 + i * 40, duration: 220, ease: "Back.easeOut" });
    scene.tweens.add({ targets: letter, alpha: 1, delay: 120 + i * 40, duration: 60 });
    scene.tweens.add({ targets: letter, alpha: 0, delay: 120 + LEVEL_HOLD_MS, duration: 260, onComplete: () => letter.destroy() });
  });
}

/** A blow's burst alone, for one met some other way than by an overrun. */
export function burst(scene: Phaser.Scene, x: number, y: number, tier: number): void {
  playOwn(scene, IMPACTS[tier], x, y, { depth: 10.65 }).setAlpha(soft() ? 0.6 : 1);
}

// ---- roamers ----

/** A roamer's "!" (or a runner's) coming up over it: it stretches up out of its head with strokes thrown off it. */
export function markUp(scene: Phaser.Scene, mark: PixelText, way: "bold" | "shy"): void {
  playOwn(scene, NOTICES[way], mark.x, mark.y - 12, { depth: 11 });
  if (!calm()) scene.tweens.add({ targets: mark, scaleY: { from: 0.4, to: 1 }, duration: 170, ease: "Back.easeOut", easeParams: [3] });
}

/** Off it goes along (ux, uy), after the hero or away from it: dust kicked out behind, and off a shy one drops of sweat. */
export function setOff(scene: Phaser.Scene, x: number, y: number, ux: number, uy: number, way: "bold" | "shy", flies: boolean): void {
  const bits = bitsOf(scene);
  if (!flies)
    for (let i = 0; i < 5; i++) {
      const spread = (i - 2) * 0.35;
      const speed = 60 + dice(i, 4) * 50;
      bits.add({
        art: "dust",
        x: x - ux * 8,
        y: y - uy * 4,
        vx: (-ux * Math.cos(spread) + uy * Math.sin(spread)) * speed,
        vy: (-uy * Math.cos(spread) - ux * Math.sin(spread)) * speed * 0.7,
        vz: 12 + dice(i, 5) * 18,
        drag: 4,
        ms: 380 + i * 20,
        tint: 0xd9cdb8,
        alpha: 0.85,
        depth: 9.9,
      });
    }
  if (way === "shy")
    for (let i = 0; i < 3; i++)
      bits.add({
        art: "drop",
        x: x + (i - 1) * 8,
        y,
        z: 44,
        vx: (i - 1) * 46 - ux * 30,
        vz: 90 + i * 18,
        g: 420,
        ms: 420,
        wait: i * 60,
        depth: 10.6,
      });
}
