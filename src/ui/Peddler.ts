import Phaser from "phaser";
import { Sfx } from "../audio";
import { econDay, GameState } from "../gameState";
import { NPC_FEET, NpcLife, npcLook, npcWalk, PEDDLER_BREATH, turnTo } from "../npcSheets";
import { NpcStrolls } from "../npcWalk";
import { buyFromPeddler, type PeddlerOffer, type PeddlerRegion, peddlerFits, peddlerRegion, peddlerSold, peddlerStock } from "../peddler";
import { addGroundShadow, FIELD_TOAST_Y, retroStyle, showToast } from "../pixelart";
import { justBackFromFight } from "../sceneCommon";
import { pacing } from "../strollGround";
import type { DialogueBox } from "./DialogueBox";
import { peddlerFx } from "./peddlerFx";
import { addReachCue } from "./reachCue";
import { stand } from "./standing";

// how close (px, centre to centre) the hero has to stand for Z to reach him:
// any of the eight cells round his (ui/Shrine.ts's PRAY_RADIUS)
const TALK_RADIUS = 96;
// the tag over his head, in the map tags' look and at their depth (11):
// "PEDDLER" at retroStyle(5) is 140x20
const TAG_RISE = 40;
// what the hero bumps into: his feet, 40x28 from 2px under where he stands
// (the grid's 64px square's rows 34..62), whichever picture he stands in
const BODY_W = 40;
const BODY_H = 28;
const BODY_TOP = 2;

/**
 * The PEDDLER in the field that is his today (peddler.ts), and nothing on any
 * other day: `at` returns null then. He stands under his "PEDDLER" tag, solid
 * to the hero, and Z beside him asks which of the day's two offers — PIECES
 * or the DEAL — then YES or NO to its price; each sells once a day.
 *
 * He stands in his sheet's frames as the town's keepers do (npcSheets.ts):
 * he breathes, blinks, and wears `talk` while his talk types, his feet
 * NPC_FEET under `at` on their shadow; on his grid (npc-peddler), still,
 * where his sheet did not load whole. As they do, he turns to the hero who
 * talks to him, and stays so turned; and now and then he paces a tile from
 * his spot and back (npcWalk.ts), his tag, his Z and his body with him.
 *
 * The day is the one the field was built on: a midnight passed in the field
 * leaves him standing with that day's goods until the hero leaves.
 *
 * `dialogue`, `ownKey`, `blocked` and tryTalk() are as ui/Shrine.ts's:
 * the scene's own box; his own Z listener where the scene's Z does nothing
 * else, tryTalk() from the scene's Z where it does. `bought` runs after a
 * sale, for the scene to hold off its fights while the toast is read.
 */
export class Peddler {
  private scene: Phaser.Scene;
  private hero: { x: number; y: number };
  private dialogue: DialogueBox;
  private day: number;
  private stock: [PeddlerOffer, PeddlerOffer];
  private bought?: () => void;
  private zQueued = false;
  private npc: Phaser.Physics.Arcade.Sprite;
  // whether he is drawn from his sheet, turned to the left unflipped (the
  // pack on his back at the right), or on his grid, turned to the right
  private onSheet: boolean;
  private fx: { sold: () => void };

  /** Whether he stands in `region` today. */
  static here(region: PeddlerRegion): boolean {
    return peddlerRegion(econDay(), GameState) === region;
  }

  constructor(
    scene: Phaser.Scene,
    at: { x: number; y: number },
    hero: Phaser.Physics.Arcade.Sprite,
    dialogue: DialogueBox,
    opts: { ownKey?: boolean; blocked?: () => boolean; bought?: () => void } = {},
  ) {
    this.scene = scene;
    this.hero = hero;
    this.dialogue = dialogue;
    this.bought = opts.bought;
    this.day = econDay();
    this.stock = peddlerStock(this.day, GameState.quest);
    // an NPC as the town's are: at the hero's depth, his feet the body
    const look = npcLook("peddler");
    this.onSheet = !!look;
    const npc = stand(scene, scene.physics.add.staticSprite(at.x, at.y, look ? look.frames.idle : "npc-peddler"), NPC_FEET);
    this.npc = npc;
    // the sheet's cell stood on its feet line, the body moved there with it
    if (look) npc.setOrigin(0.5, look.originY).refreshBody();
    // the body off the picture's top left: under `at` whatever its cell and origin
    const body = npc.body as Phaser.Physics.Arcade.StaticBody;
    const standBody = (): Phaser.Physics.Arcade.StaticBody =>
      body.setOffset(npc.displayOriginX - BODY_W / 2, npc.displayOriginY + BODY_TOP);
    body.setSize(BODY_W, BODY_H, false);
    standBody();
    scene.physics.add.collider(hero, npc);
    this.fx = peddlerFx(npc, hero, {
      faces: look ? 1 : -1,
      left: () => !peddlerSold(GameState, this.day, 0) || !peddlerSold(GameState, this.day, 1),
    });
    // his shadow where his feet stand, as the town's keepers' (TownScene addNpc)
    const shadow = addGroundShadow(scene, at, { yOffset: NPC_FEET });
    const tag = scene.add
      .pixelText(at.x, at.y - TAG_RISE, "PEDDLER", retroStyle(5, "#4fd1c0"))
      .setOrigin(0.5, 1)
      .setStroke("#1a1028", 4)
      .setDepth(11);
    // alive on the scene's update, `talk` while the box names him, and pacing
    // but for a panel or a way out (gone with the scene)
    if (look) {
      const life = new NpcLife(scene, () => ({ name: dialogue.speaker(), typing: dialogue.isTyping() }));
      life.add(npc, "PEDDLER", look, PEDDLER_BREATH);
      const walk = npcWalk("peddler");
      const region = peddlerRegion(this.day, GameState);
      if (walk && region) {
        new NpcStrolls(
          scene,
          life,
          () => hero,
          () => dialogue.isActive() || !!opts.blocked?.(),
        ).add(npc, {
          walk,
          talk: TALK_RADIUS,
          carried: [shadow, tag],
          routes: (home) => pacing(region, home),
          moved: () => standBody().reset(npc.x, npc.y),
        });
      }
    }
    if (opts.ownKey) {
      // queued at the keydown unless a panel is up (the Z that closes a talk),
      // opened after the frame's update (ui/Shrine.ts)
      scene.input.keyboard
        ?.addKey(Phaser.Input.Keyboard.KeyCodes.Z)
        .on(Phaser.Input.Keyboard.Events.DOWN, (_k: unknown, e: KeyboardEvent) => {
          if (!e.repeat && !opts.blocked?.()) this.zQueued = true;
        });
      const onUpdate = (): void => {
        const z = this.zQueued;
        this.zQueued = false;
        if (z && !opts.blocked?.()) this.tryTalk();
      };
      scene.events.on(Phaser.Scenes.Events.POST_UPDATE, onUpdate);
      scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.events.off(Phaser.Scenes.Events.POST_UPDATE, onUpdate));
    }
    // "Z" over the tag while Z beside him would talk (sold out, he says so)
    addReachCue(scene, tag, npc, hero, TALK_RADIUS, opts.blocked);
  }

  /** Starts his talk if the hero stands by him; false when not. */
  tryTalk(): boolean {
    if (justBackFromFight(this.scene)) return false;
    if (Math.hypot(this.npc.x - this.hero.x, this.npc.y - this.hero.y) > TALK_RADIUS) return false;
    // turned to the hero as a keeper in town is (TownScene tryTalk), and left
    // so; the flip alone: his body, tag and Z stay
    turnTo(this.npc, this.hero.x, this.onSheet);
    const [pieces, deal] = this.stock;
    const sold = [peddlerSold(GameState, this.day, 0), peddlerSold(GameState, this.day, 1)];
    if (sold[0] && sold[1]) {
      this.dialogue.start(["That's all I carried today.", "Look for me again tomorrow."], "PEDDLER");
      return true;
    }
    Sfx.buy();
    const line = (o: PeddlerOffer, i: number): string => (sold[i] ? `${o.label}: sold.` : `${o.label} for ${o.price} G.`);
    // The longest ("2 SPIDER SILK for 435 G." and "2 FROST SCALE for 840
    // G.", 24 glyphs, and "3 HI-POTION for 60 G.", 21) pack into two rows of
    // the touch box's 42. ESC (pick 2, past both) walks away.
    this.dialogue.ask(
      ["Goods you won't find in town, today only.", line(pieces, 0), line(deal, 1), "Which?"],
      "PEDDLER",
      ["PIECES", "DEAL"],
      (i) => {
        if (i === 0 || i === 1) this.offer(i);
      },
      2,
    );
    return true;
  }

  private offer(which: 0 | 1): void {
    const o = this.stock[which];
    if (peddlerSold(GameState, this.day, which)) {
      this.dialogue.start(["Sold that one already. Tomorrow, maybe."], "PEDDLER");
      return;
    }
    if (GameState.gold < o.price) {
      Sfx.error();
      this.dialogue.start([`${o.price} G for those. You have ${GameState.gold}.`], "PEDDLER");
      return;
    }
    // a bag at the item's cap (itemCaps.ts): refused before the question, 32 glyphs
    if (!peddlerFits(GameState, o)) {
      Sfx.error();
      this.dialogue.start(["Your bag holds no more of those."], "PEDDLER");
      return;
    }
    // "2 FROST SCALE for 840 G?" is 24 glyphs: the last page's one touch row
    this.dialogue.ask([`${o.label} for ${o.price} G?`], "PEDDLER", ["YES", "NO"], (i) => {
      if (i !== 0 || !buyFromPeddler(GameState, o, this.day, which)) return;
      Sfx.buy();
      this.fx.sold();
      // news (the "!"); before the save, so its "SAVED" queues behind
      showToast(this.scene, `BOUGHT ${o.label}!`, FIELD_TOAST_Y);
      GameState.save();
      this.bought?.();
    });
  }
}
