import type Phaser from "phaser";
import packed from "../assets/faces/faces.json";
import facesUrl from "../assets/faces/faces.webp";
import { GAME_WIDTH } from "../config";
import { breathHold, LID_MS, MOUTH_MS, type MotionFrame, type MotionRows, TALK_TAIL_MS, talkFrame, talkOn } from "../npcMotion";
import { BLINK_MS, breathFrame, breathFrom, nextBlinkGap, reducedMotion } from "../npcSheets";
import { readableCanvas, stepEllipse } from "../pixelart";
import { pictureFrame } from "./panelFrame";

// Who speaks, seen close: the face beside a talk (SpeakerFace, DialogueBox.ts)
// and the keeper who stands in a panel (PanelKeeper). Their pictures are one
// sheet cut from the map's own sprite sheets (scripts/pack-faces.py), drawn a
// texel to a screen px. It is not among what the game loads at its start: the
// first box or panel made asks for it, and till it is here, or if it never
// comes, a talk and a panel are as they were without.

const SHEET = "faces";
// each picture's box on the sheet, and `on`: for a patch, its corner on the
// picture it is laid over; for a keeper's `idle`, where he stands in it
const PICTURES = packed as Readonly<Record<string, { at: number[]; on?: number[] }>>;

let asked: Promise<boolean> | null = null;

/**
 * The sheet as a texture with a frame for each picture. False: it did not
 * load, and is asked for again the next time. By way of a bitmap, which is
 * decoded off the main thread: given to the GPU as an <img> it was decoded
 * once more there and then, 32ms of the frame it came in against 4.
 */
function wantFaces({ textures }: Phaser.Scene): Promise<boolean> {
  if (textures.exists(SHEET)) return Promise.resolve(true);
  asked ??= fetch(facesUrl)
    .then((got) => (got.ok ? got.blob() : Promise.reject(got.status)))
    .then((file) => createImageBitmap(file))
    .then((picture) => {
      const canvas = readableCanvas(picture.width, picture.height);
      canvas.getContext("2d")?.drawImage(picture, 0, 0);
      picture.close();
      const sheet = textures.addCanvas(SHEET, canvas);
      for (const [key, { at }] of Object.entries(PICTURES)) sheet?.add(key, 0, at[0], at[1], at[2], at[3]);
      return sheet !== null;
    })
    .catch(() => {
      asked = null;
      return false;
    });
  return asked;
}

// ---- the head: a mouth that goes while a page types, lids that blink

/** Which patch of the mouth a picture of a talk has: none is shut. */
const MOUTH: Partial<Record<MotionFrame, "open" | "small">> = { talk: "open", talk2: "open", talkSmall: "small" };

/** Where a talk is (npcMotion.ts talkFrame), by whether its page types: the map's own keeper moves by the same (npcSheets.ts NpcLife). */
export class Voice {
  private from = 0;
  private until = 0;
  private typed = false;

  /** The picture of the talk at `now`; null with none on. */
  at(now: number, typing: boolean): MotionFrame | null {
    if (typing) {
      if (now >= this.until) this.from = now;
      else if (!this.typed) this.from = now - talkOn(now - this.from, this.until - now);
      this.until = now + TALK_TAIL_MS;
    }
    this.typed = typing;
    return now < this.until ? talkFrame(now - this.from, this.until - now, null) : null;
  }

  hush(): void {
    this.until = 0;
    this.typed = false;
  }
}

/** A blink from its first lid to its last. */
export const BLINK_ALL_MS = BLINK_MS + 2 * LID_MS;

export class Lids {
  private due = 0;
  private from: number | null = null;

  /** The first blink from `now`: soon, as someone just met looks at you. */
  wake(now: number): void {
    this.from = null;
    this.due = now + nextBlinkGap(0) * (0.3 + 0.5 * Math.random());
  }

  /** The lids at `now`; null with the eyes open. A blink that is due waits for `may`. */
  at(now: number, may = true): "half" | "shut" | null {
    if (this.from === null) {
      if (now < this.due || !may) return null;
      this.from = now;
    }
    const into = now - this.from;
    if (into >= BLINK_ALL_MS) {
      this.from = null;
      this.due = now + nextBlinkGap(Math.random());
      return null;
    }
    return into >= LID_MS && into < LID_MS + BLINK_MS ? "shut" : "half";
  }
}

/** Lay `who`'s patch `part` where it goes on a picture whose corner is at (x, y), or take it off. */
function lay(patch: Phaser.GameObjects.Image, who: string, part: string | null, x: number, y: number): void {
  patch.setVisible(part !== null);
  if (part === null) return;
  const key = `${who}-${part}`;
  const [dx, dy] = PICTURES[key].on ?? [0, 0];
  if (patch.frame.name !== key) patch.setFrame(key);
  patch.setPosition(x + dx, y + dy);
}

// ---- the face beside a talk

/** A face's side: its frame's inside, in px (pack-faces.py FACE). */
export const FACE = 156;
// px of map between the face's border and the box's, and to the screen's edge
const GAP = 8;
// A touch screen's box is as wide as the screen, so the face stands on it, at
// its right: the minimap has the left. Its border stops GAP short of the
// strip the MENU column takes taps in (TouchControls MENU_HIT_LEFT, 1196).
const TOUCH_RIGHT = 1188;
const DEPTH = 203;

/** The talk's box: its inside, and the border round it (DialogueBox dialogueFrame). */
export interface TalkBox {
  right: number;
  top: number;
  bottom: number;
  border: number;
}

// what of the hero is drawn round where he is (sceneCommon setHeroBody)
const HERO = { side: 32, over: 44, under: 32 };

/**
 * The corner of the face's inside: right of the box, their feet on a line; or
 * on top of it, where the screen has no room beside. There it could hide a
 * `hero` (his place on the screen) at the map's right edge, whom it clears by
 * going up over him.
 */
export function facePlace(box: TalkBox, hero?: { x: number; y: number }): { x: number; y: number } {
  const all = FACE + 2 * box.border;
  const beside = box.right + box.border + GAP;
  if (beside + all <= GAME_WIDTH) return { x: beside + box.border, y: box.bottom - FACE };
  const left = TOUCH_RIGHT - all;
  const top = box.top - box.border - GAP - all;
  const hides = hero && hero.x + HERO.side > left && hero.y + HERO.under > top && hero.y - HERO.over < top + all;
  return { x: left + box.border, y: (hides ? Math.min(top, hero.y - HERO.over - GAP - all) : top) + box.border };
}

// What is behind each: a colour none of their clothes have, darker than their
// skin and lighter than the black they are outlined in.
const GROUND_OF: Readonly<Record<string, number>> = {
  elder: 0x5f7a9c,
  guard: 0x8a7458,
  hunter: 0x7a6f9c,
  arena: 0x9c6a62,
  peddler: 0x5c8a86,
  farmer: 0x8a86a8,
  fisher: 0x4f86a8,
  traveler: 0x6f8f7c,
};

/** Whose face a name on the talk's plate has: null for a board, a stone, or someone with none packed. */
export function faceOf(name: string): string | null {
  const who = name.toLowerCase();
  return `${who}-face` in PICTURES ? who : null;
}

const GROUND = "face-ground";
// the ground's cells, two px as the map's art: light behind the head, and four
// steps down to its corners, each edge between two dithered
const CELL = 2;
const STEPS = [1, 0.86, 0.72, 0.6, 0.5];
const DITHER = [0.125, 0.625, 0.875, 0.375];

function bakeGround(scene: Phaser.Scene): void {
  if (scene.textures.exists(GROUND)) return;
  const canvas = readableCanvas(FACE, FACE);
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const texels = ctx.createImageData(FACE, FACE);
  const cells = FACE / CELL;
  for (let i = 0; i < FACE * FACE; i++) {
    const [x, y] = [Math.floor((i % FACE) / CELL), Math.floor(i / FACE / CELL)];
    const far = Math.hypot((x + 0.5) / cells - 0.5, ((y + 0.5) / cells - 0.42) * 0.9) / 0.68;
    const step = Math.floor(far * (STEPS.length - 1) + 0.35 * DITHER[(y % 2) * 2 + (x % 2)]);
    texels.data.fill(Math.round(255 * STEPS[Math.min(STEPS.length - 1, step)]), i * 4, i * 4 + 3);
    texels.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(texels, 0, 0);
  scene.textures.addCanvas(GROUND, canvas);
}

// It slides out from the box's side as it fades in, over the 120ms the hand
// of a talk takes to its first word (HAND_MS): the text never waits for it.
const COME_MS = 120;
const COME_FROM = 12;
// one talk opened from another's end is the same talk: whoever it is stays
const SAME_TALK_MS = 100;
// A breath sinks the whole picture 2px and brings it back, a px at a time;
// the picture has what it needs for that under its frame (pack-faces.py SPARE).
const SINK = [0, 1, 2, 1];
const SINK_MS = [1400, 180, 1300, 180];
const BREATH_MS = SINK_MS.reduce((sum, ms) => sum + ms, 0);

/** How far down a breath is, `into` ms from its top. */
export function sunk(into: number): number {
  let at = ((into % BREATH_MS) + BREATH_MS) % BREATH_MS;
  for (const [i, ms] of SINK_MS.entries()) {
    if (at < ms) return SINK[i];
    at -= ms;
  }
  return 0;
}

interface FaceParts {
  all: Phaser.GameObjects.Container;
  ground: Phaser.GameObjects.Image;
  face: Phaser.GameObjects.Image;
  lids: Phaser.GameObjects.Image;
  mouth: Phaser.GameObjects.Image;
}

export class SpeakerFace {
  private place = { x: 0, y: 0 };
  private parts: FaceParts | null = null;
  // whose is up, or will be once the sheet is here
  private who: string | null = null;
  private since = 0;
  // who was up last, and when they left
  private last = "";
  private leftAt = 0;
  private readonly voice = new Voice();
  private readonly eyes = new Lids();

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly box: TalkBox,
    private readonly typing: () => boolean,
  ) {
    scene.events.once("shutdown", () => this.hide());
    void wantFaces(scene);
  }

  /** The face of the name on the plate, or none. */
  show(name: string): void {
    const who = faceOf(name);
    if (who === null) {
      this.hide();
      return;
    }
    if (who === this.who) return;
    this.hide();
    this.who = who;
    if (this.scene.textures.exists(SHEET)) this.enter(who);
    else
      void wantFaces(this.scene).then((here) => {
        // the talk may be over, or another's, by now
        if (here && this.who === who && !this.parts?.all.visible) this.enter(who);
      });
  }

  hide(): void {
    if (this.who === null) return;
    this.last = this.who;
    this.leftAt = this.scene.time.now;
    this.who = null;
    this.parts?.all.setVisible(false);
    this.scene.events.off("update", this.step);
  }

  destroy(): void {
    this.hide();
    this.parts?.all.destroy();
    this.parts = null;
  }

  private enter(who: string): void {
    this.parts ??= this.build();
    const { all, ground, face } = this.parts;
    this.place = facePlace(this.box, this.heroAt());
    all.setY(this.place.y);
    ground.setTint(GROUND_OF[who] ?? 0x5f7a9c);
    face.setFrame(`${who}-face`);
    const { now } = this.scene.time;
    if (who !== this.last || now - this.leftAt > SAME_TALK_MS) {
      this.since = now;
      this.voice.hush();
      this.eyes.wake(now);
    }
    all.setVisible(true);
    this.scene.events.on("update", this.step);
    this.step();
  }

  // on the screen; the field scenes' hero (none elsewhere)
  private heroAt(): { x: number; y: number } | undefined {
    const { player } = this.scene as Phaser.Scene & { player?: { x: number; y: number } };
    const { scrollX, scrollY } = this.scene.cameras.main;
    return player && { x: player.x - scrollX, y: Math.round((player.y - scrollY) / 2) * 2 };
  }

  private build(): FaceParts {
    const { scene } = this;
    bakeGround(scene);
    const image = (key: string, frame?: string) => scene.add.image(0, 0, key, frame).setOrigin(0);
    const ground = image(GROUND);
    const [face, lids, mouth] = [image(SHEET), image(SHEET), image(SHEET)];
    // over the picture's edges, its trim outside FACE as the talk box's is outside its own
    const rim = pictureFrame(scene.add.rectangle(0, 0, FACE, FACE).setOrigin(0));
    const all = scene.add.container(0, 0, [ground, face, lids, mouth, rim]).setScrollFactor(0).setDepth(DEPTH);
    return { all, ground, face, lids, mouth };
  }

  private readonly step = (): void => {
    const { parts, who, place } = this;
    if (!parts || who === null) return;
    const now = this.scene.time.now;
    const word = this.voice.at(now, this.typing());
    const still = reducedMotion();
    const come = still ? 1 : Math.min(1, (now - this.since) / COME_MS);
    parts.all.setAlpha(come).setX(place.x + 2 * Math.round(((1 - come) ** 2 * COME_FROM) / 2));
    const y = still ? 0 : sunk(now - this.since);
    parts.face.setPosition(0, y);
    lay(parts.lids, who, still ? null : this.eyes.at(now), 0, y);
    const said = still ? (word && this.typing() ? "small" : null) : ((word && MOUTH[word]) ?? null);
    lay(parts.mouth, who, said, 0, y);
  };
}

// ---- a keeper in a panel

// over the panel's ground and under its text and its effects' (151.5 up)
const KEEPER_DEPTH = 151.4;
const KEEPER_ROWS: MotionRows = { breath: true, talk: true, act: false };
const KEEPER_BREATH_MS = 4000;
// a line is said at the pace a page types at, within these
const LETTER_MS = 28;
const [SAY_MIN_MS, SAY_MAX_MS] = [4 * MOUTH_MS, 12 * MOUTH_MS];
// the hand of each picture of a talk
const HAND: Partial<Record<MotionFrame, string>> = {
  talkUp: "raise",
  talk: "up",
  talkSmall: "up",
  talkShut: "up",
  talk2: "out",
  talk2Shut: "out",
};

/** The keeper of a panel's trade, standing in it with his feet at (x, y): he breathes, blinks, and says what the panel's line says. */
export class PanelKeeper {
  private parts: Phaser.GameObjects.GameObject[] | null = null;
  private body!: Phaser.GameObjects.Image;
  private lids!: Phaser.GameObjects.Image;
  private mouth!: Phaser.GameObjects.Image;
  private up = false;
  private phase = 0;
  private sayUntil = 0;
  private readonly who: string;
  private readonly voice = new Voice();
  private readonly eyes = new Lids();

  constructor(
    private readonly scene: Phaser.Scene,
    who: "blacksmith" | "shop",
    private readonly x: number,
    private readonly y: number,
  ) {
    this.who = `${who}-stand`;
    scene.events.once("shutdown", () => this.show(false));
    void wantFaces(scene);
  }

  show(up: boolean): void {
    if (up === this.up) return;
    this.up = up;
    if (!up) {
      this.scene.events.off("update", this.step);
      this.reveal(false);
      return;
    }
    if (this.scene.textures.exists(SHEET)) this.enter();
    else
      void wantFaces(this.scene).then((here) => {
        if (here && this.up) this.enter();
      });
  }

  /** Say a line the panel shows: "" cuts him short. */
  say(text: string): void {
    const ms = text ? Math.min(SAY_MAX_MS, Math.max(SAY_MIN_MS, text.length * LETTER_MS)) : 0;
    this.sayUntil = this.scene.time.now + ms;
  }

  destroy(): void {
    this.show(false);
    for (const part of this.parts ?? []) part.destroy();
    this.parts = null;
  }

  private reveal(shown: boolean): void {
    for (const part of this.parts ?? []) (part as Phaser.GameObjects.Image).setVisible(shown);
  }

  private enter(): void {
    this.parts ??= this.build();
    const now = this.scene.time.now;
    this.voice.hush();
    this.eyes.wake(now);
    this.phase = breathFrom(now, KEEPER_BREATH_MS);
    this.reveal(true);
    this.scene.events.off("update", this.step).on("update", this.step);
    this.step();
  }

  private build(): Phaser.GameObjects.GameObject[] {
    const { scene, who } = this;
    const [sx, sy] = PICTURES[`${who}-idle`].on ?? [0, 0];
    const image = () =>
      scene.add
        .image(this.x - sx, this.y - sy, SHEET, `${who}-idle`)
        .setOrigin(0)
        .setScrollFactor(0)
        .setDepth(KEEPER_DEPTH);
    // the floor he stands on: a pool of a lighter blue on the panel's
    const floor = stepEllipse(scene.add.ellipse(this.x, this.y - 6, PICTURES[`${who}-idle`].at[2] * 0.8, 20, 0x252b5e))
      .setScrollFactor(0)
      .setDepth(KEEPER_DEPTH);
    this.body = image();
    this.lids = image();
    this.mouth = image();
    return [floor, this.body, this.lids, this.mouth];
  }

  private readonly step = (): void => {
    const now = this.scene.time.now;
    const { who, body, lids, mouth } = this;
    const typing = now < this.sayUntil;
    const word = this.voice.at(now, typing);
    if (reducedMotion()) {
      this.wear(typing ? "up" : "idle");
      lay(mouth, who, typing ? "small" : null, body.x, body.y);
      lay(lids, who, null, body.x, body.y);
      return;
    }
    let head = true;
    if (word) {
      this.wear(HAND[word] ?? "up");
      // the talk over, he starts a breath anew from where its pictures leave him
      this.phase = breathFrom(now, KEEPER_BREATH_MS);
    } else {
      const breath = breathFrame(now, KEEPER_BREATH_MS, this.phase, KEEPER_ROWS);
      this.wear(breath);
      // the lids are drawn on the head as it is breathed in: one blink's time of that left
      const into = (now + this.phase) % KEEPER_BREATH_MS;
      head = breath === "idle" && into < breathHold(KEEPER_BREATH_MS / 2, KEEPER_ROWS) - BLINK_ALL_MS;
      if (breath !== "idle") {
        lay(lids, who, null, body.x, body.y);
        lay(mouth, who, null, body.x, body.y);
        return;
      }
    }
    lay(lids, who, this.eyes.at(now, head), body.x, body.y);
    lay(mouth, who, (word && MOUTH[word]) ?? null, body.x, body.y);
  };

  private wear(pose: string): void {
    const key = `${this.who}-${pose}`;
    if (this.body.frame.name !== key) this.body.setFrame(key);
  }
}
