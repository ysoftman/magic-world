import Phaser from "phaser";
import { Sfx } from "../audio";
import { MAX_GOLD } from "../config";
import { fieldOpen } from "../fieldGates";
import { GameState } from "../gameState";
import { ART_PX, FIELD_TOAST_Y, makeTexture, retroStyle, showToast } from "../pixelart";
import type { PixelText } from "../pixelText";
import { justBackFromFight } from "../sceneCommon";
import { ALL_SEALS_MP, cellCentre, fellKeeper, SEAL_MP, SEALS, type SealRegion, stepPlate } from "../seals";
import type { DialogueBox } from "./DialogueBox";
import type { NightOverlay } from "./NightOverlay";
import { addReachCue } from "./reachCue";
import { SealFx } from "./sealFx";

// the stone is the shrine's (art/props.ts), in its place on its tile the
// same way (ui/Shrine.ts): 14px up, its tag 70 over the tile's middle, its
// body the steps and lower third, in front of a hero behind it
const STONE_RISE = 14;
const TAG_RISE = 70;
const DEPTH_BEHIND_HERO = 9;
const DEPTH_OVER_HERO = 10.4;
const TALK_RADIUS = 96;
const TAG_SHUT = "#f87171";
const TAG_DONE = "#808096";

const PLATE_KEY = "seal-plate";
const PLATE_LIT_KEY = "seal-plate-lit";
// a rune plate set in the floor: a worn slab, 48px on 2px cells (ART_PX), a
// ring and a forked rune cut in it — a dark groove asleep, red-gold awake
// biome-ignore format: one row per line so the art reads as a grid
const PLATE = [
  "..kkkkkkkkkkkkkkkkkkkk..",
  ".kssssssssssssssssssssk.",
  "kssmmmmmmmmmmmmmmmmmmddk",
  "ksmmmmmmrrrrrrrrmmmmmmdk",
  "ksmmmmrrmmmmmmmmrrmmmmdk",
  "ksmmmrmmmmmmmmmmmmrmmmdk",
  "ksmmrmmmmrmmmmrmmmmrmmdk",
  "ksmmrmmmmrmmmmrmmmmrmmdk",
  "ksmrmmmmmmrmmrmmmmmmrmdk",
  "ksmrmmmmmmrmmrmmmmmmrmdk",
  "ksmrmmmmmmmrrmmmmmmmrmdk",
  "ksmrmmmmmmmrrmmmmmmmrmdk",
  "ksmrmmmmmmmrrmmmmmmmrmdk",
  "ksmrmmmmmmmrrmmmmmmmrmdk",
  "ksmrmmmmmmmrrmmmmmmmrmdk",
  "ksmrmmmmmmmrrmmmmmmmrmdk",
  "ksmmrmmmmmmrrmmmmmmrmmdk",
  "ksmmrmmmmmmrrmmmmmmrmmdk",
  "ksmmmrmmmmmmmmmmmmrmmmdk",
  "ksmmmmrrmmmmmmmmrrmmmmdk",
  "ksmmmmmmrrrrrrrrmmmmmmdk",
  "ksddddddddddddddddddddk.",
  ".kddddddddddddddddddddk.",
  "..kkkkkkkkkkkkkkkkkkkk..",
];
const PLATE_PALETTE = { k: 0x1a1028, s: 0x9a9fb3, m: 0x6f7489, d: 0x4a4e63, r: 0x33364a };
const PLATE_LIT_PALETTE = { k: 0x1a1028, s: 0x9a9fb3, m: 0x6f7489, d: 0x4a4e63, r: 0xfb923c };
// on the floor, over the terrain and under the star shards' and the maps'
// glints (4.5), footprints and everything that stands
const PLATE_DEPTH = 3.6;
// stepped on within this of its middle (the hero's feet on the slab), and
// not again until the hero has left it
const STEP_RADIUS = 30;
const REFUSE_MS = 280;

// The keeper's fight under way: which seal, and the wins and catches as it
// began. The field is built again when the fight returns, and reads it back
// (as the ABYSS reads its guardians': a win is GameState.battles grown, a
// CANDY catch `caught`). Not saved: a reload mid-fight leaves the seal open.
let fight: { region: SealRegion; battles: number; caught: number } | null = null;

// The plates lit so far, kept through a fight: the field is built again when
// it returns, and a walk between two plates (7-10s) met a fight in a third or
// more of the tries, which put every rune out with nothing said. Any other
// way into the field starts them dark, as a wrong step does. Not saved.
let litKept: { region: SealRegion; lit: number } | null = null;

// What the purse still takes, in the BOUNTY BOARD's words (TownScene
// purseAsk): "YOUR PURSE TAKES ONLY 9998G." 28 glyphs, "YOUR PURSE TAKES
// NO MORE GOLD." 30, inside the touch row's 42.
function purseRoom(): string {
  const room = Math.max(0, MAX_GOLD - GameState.gold);
  return room > 0 ? `YOUR PURSE TAKES ONLY ${room}G.` : "YOUR PURSE TAKES NO MORE GOLD.";
}

/**
 * A field's seal (seals.ts): the red stone under its "SEAL" tag, solid to
 * the hero, and its three rune plates on the floor. Walking the plates in
 * the stone's order breaks the seal; Z by the stone is its riddle while it
 * is shut, the keeper's challenge (YES/NO, then `fight()`, the scene's own
 * battle start) once it is broken, and nothing much when the keeper is gone.
 * Until the seals wake (fieldGates.ts, the MOSS GOLEM felled) a shut one's
 * plates take no step and its stone says only to wait, as a nest does; one
 * a save broke before that gate is its keeper's still.
 *
 * `back`: the field is being built on a fight's return, which is when a
 * felled keeper pays out. `dialogue`, `ownKey` and `blocked` are as
 * ui/Shrine.ts's. `found` runs after the seal breaks or pays, for the scene
 * to hold off its fights while the toast is read. `night` lights the stone
 * after dark (sealFx.ts, all it does besides).
 */
export class Seal {
  private scene: Phaser.Scene;
  private region: SealRegion;
  private hero: { x: number; y: number };
  private dialogue: DialogueBox;
  private at: { x: number; y: number };
  private stone: Phaser.Physics.Arcade.Image;
  private tag: PixelText;
  private plates: Array<{ x: number; y: number; image: Phaser.GameObjects.Image; on: boolean }>;
  private lit = 0;
  private startFight: () => void;
  private found?: () => void;
  private zQueued = false;
  private fx: SealFx;
  // broken, and its stone not yet burst: the third plate's light is on its way
  private bursting = false;

  constructor(
    scene: Phaser.Scene,
    region: SealRegion,
    hero: Phaser.Physics.Arcade.Sprite,
    dialogue: DialogueBox,
    opts: { back: boolean; fight: () => void; blocked: () => boolean; found?: () => void; night?: NightOverlay },
  ) {
    this.scene = scene;
    this.region = region;
    this.hero = hero;
    this.dialogue = dialogue;
    this.startFight = opts.fight;
    this.found = opts.found;
    const def = SEALS[region];
    this.at = cellCentre(def.at);
    if (!scene.textures.exists(PLATE_KEY)) {
      makeTexture(scene, PLATE_KEY, PLATE, PLATE_PALETTE, ART_PX);
      makeTexture(scene, PLATE_LIT_KEY, PLATE, PLATE_LIT_PALETTE, ART_PX);
    }
    this.plates = def.plates.map((cell) => {
      const p = cellCentre(cell);
      return { ...p, image: scene.add.image(p.x, p.y, PLATE_KEY).setDepth(PLATE_DEPTH), on: false };
    });
    this.stone = scene.physics.add.staticImage(this.at.x, this.at.y - STONE_RISE, "seal").setDepth(DEPTH_BEHIND_HERO);
    (this.stone.body as Phaser.Physics.Arcade.StaticBody).setSize(56, 38, false).setOffset(20, 52);
    scene.physics.add.collider(hero, this.stone);
    this.tag = scene.add
      .pixelText(this.at.x, this.at.y - TAG_RISE, "SEAL", retroStyle(5, TAG_SHUT))
      .setOrigin(0.5, 1)
      .setStroke("#1a1028", 4)
      .setDepth(11);

    this.fx = new SealFx(
      this.stone,
      this.plates.map((p) => p.image),
      hero,
      { region, plate: [PLATE_LIT_KEY, PLATE_KEY], night: opts.night },
    );

    // (kept still, for the fight after this one)
    if (opts.back && litKept?.region === region && this.stage() === "shut") this.lit = litKept.lit;
    else litKept = null;
    // the keeper's fight just ended: felled or caught, it pays
    const fought = opts.back && fight?.region === region ? fight : null;
    fight = null;
    if (fought && (GameState.battles > fought.battles || GameState.caught.length > fought.caught)) {
      const paid = fellKeeper(GameState, region);
      if (paid) {
        Sfx.levelup();
        this.fx.freed();
        // "GRUK THE HEXED FALLS! MAX MP +3, +150 G" is 39 glyphs, 780px
        // (the longest, MOLG THE GILDED's, 40); the fourth's MP is in the next.
        // The gold is what landed under MAX_GOLD (the call warned of it, see
        // tryTalk), and none at all reads PURSE FULL rather than "+0 G": 44
        // glyphs, 880px, x 200..1080, inside the toast's wrap (GAME_WIDTH - 80)
        const gold = paid.gold > 0 ? `+${paid.gold} G` : "PURSE FULL";
        showToast(scene, `${def.bout.name} FALLS! MAX MP +${SEAL_MP}, ${gold}`, FIELD_TOAST_Y);
        if (paid.all) showToast(scene, `ALL FOUR SEALS BROKEN! MAX MP +${ALL_SEALS_MP}`, FIELD_TOAST_Y);
        GameState.save();
        this.found?.();
      }
    }
    this.show();

    scene.input.keyboard
      ?.addKey(Phaser.Input.Keyboard.KeyCodes.Z)
      .on(Phaser.Input.Keyboard.Events.DOWN, (_k: unknown, e: KeyboardEvent) => {
        // not the Z that closes a talk (ui/Shrine.ts)
        if (!e.repeat && !opts.blocked()) this.zQueued = true;
      });
    const onUpdate = (): void => {
      this.stone.setDepth(hero.y < this.at.y ? DEPTH_OVER_HERO : DEPTH_BEHIND_HERO);
      if (!opts.blocked()) this.walkPlates();
      const z = this.zQueued;
      this.zQueued = false;
      if (z && !opts.blocked()) this.tryTalk();
    };
    scene.events.on(Phaser.Scenes.Events.POST_UPDATE, onUpdate);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.events.off(Phaser.Scenes.Events.POST_UPDATE, onUpdate));
    // "Z" over the tag while Z by the stone would talk: the riddle, the
    // keeper's call, a cold stone's line and a sleeping one's "Not yet" alike
    addReachCue(scene, this.tag, this.at, hero, TALK_RADIUS, opts.blocked);
  }

  private stage(): "shut" | "open" | "done" {
    return GameState.seals[this.region] ?? "shut";
  }

  // the stone, its tag and the plates as the seal stands
  private show(): void {
    const stage = this.stage();
    this.stone.setTexture(stage === "shut" || this.bursting ? "seal" : "shrine-spent");
    this.tag.setColor(stage === "done" ? TAG_DONE : TAG_SHUT).setText(stage === "open" && !this.bursting ? "BROKEN SEAL" : "SEAL");
    this.fx.stand(this.bursting || (stage === "shut" && fieldOpen("seal")) ? "shut" : stage === "shut" ? "asleep" : stage, this.lit);
    const order = SEALS[this.region].order;
    this.plates.forEach((p, i) => {
      p.image.setTexture(stage !== "shut" || order.indexOf(i) < this.lit ? PLATE_LIT_KEY : PLATE_KEY);
    });
  }

  // a plate newly stepped on while the seal is shut
  private walkPlates(): void {
    if (this.stage() !== "shut" || !fieldOpen("seal")) return;
    this.plates.forEach((p, i) => {
      const on = Math.hypot(p.x - this.hero.x, p.y + 16 - this.hero.y) <= STEP_RADIUS;
      const stepped = on && !p.on;
      p.on = on;
      if (!stepped) return;
      const before = this.lit;
      const wasLit = SEALS[this.region].order.indexOf(i) < before;
      this.lit = stepPlate(SEALS[this.region], this.lit, i);
      // a plate already lit says nothing; a wrong one says so even as the
      // first, when there is nothing lit to go dark (it used to be silent,
      // and read as a plate that did nothing)
      if (wasLit) return;
      litKept = this.lit > 0 && this.lit < this.plates.length ? { region: this.region, lit: this.lit } : null;
      if (this.lit === 0) {
        Sfx.error();
        this.refuse(p.image);
        this.fx.refused(i);
      } else if (this.lit < this.plates.length) {
        Sfx.pickup();
        this.fx.woke(i);
      } else {
        GameState.seals[this.region] = "open";
        Sfx.ward();
        showToast(this.scene, "THE SEAL BREAKS! SOMETHING STIRS IN THE STONE", FIELD_TOAST_Y);
        GameState.save();
        this.found?.();
        this.bursting = true;
        this.fx.woke(i);
        this.fx.broke(() => {
          this.bursting = false;
          this.show();
        });
      }
      this.show();
    });
  }

  // the wrong plate, red for a moment as it is stepped on
  private refuse(plate: Phaser.GameObjects.Image): void {
    plate.setTint(0xff5a5a);
    this.scene.time.delayedCall(REFUSE_MS, () => plate.clearTint());
  }

  /** Starts the stone's talk if the hero stands by it; false when not. */
  tryTalk(): boolean {
    if (justBackFromFight(this.scene)) return false;
    if (Math.hypot(this.at.x - this.hero.x, this.at.y - this.hero.y) > TALK_RADIUS) return false;
    const def = SEALS[this.region];
    const stage = this.stage();
    if (stage === "done") {
      this.dialogue.start(["The stone is cold. Whatever it held is gone."], "SEAL");
    } else if (stage === "shut" && !fieldOpen("seal")) {
      this.dialogue.start(["The runes lie dark and cold.", "Not yet: fell the MOSS GOLEM first."], "SEAL");
    } else if (stage === "shut") {
      Sfx.buy();
      this.dialogue.start([...def.riddle, "A wrong step puts them all to sleep again."], "SEAL");
    } else {
      Sfx.buy();
      // the question, 28 glyphs at most ("Call GRUK THE HEXED out?" 24),
      // has the last page's one touch row. Ahead of it, what the purse still
      // takes when the keeper's gold won't all fit (purseRoom): it is paid
      // once and what MAX_GOLD cuts off is gone for good. The fight's own
      // payout lands first and can fill the purse further, so the toast after
      // says what landed.
      const purse = GameState.gold + def.gold > MAX_GOLD ? [purseRoom()] : [];
      this.dialogue.ask(
        ["The seal is broken. Something waits inside.", ...purse, `Call ${def.bout.name} out?`],
        "SEAL",
        ["YES", "NO"],
        (i) => {
          if (i !== 0) return;
          fight = { region: this.region, battles: GameState.battles, caught: GameState.caught.length };
          this.startFight();
        },
      );
    }
    return true;
  }
}
