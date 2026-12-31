import Phaser from "phaser";
import { type OwnFx, soft } from "./fxKit";
import { BLOWS, CLASP, GLINT, RING, SMITHING, STRIKE } from "./panelArt";
import { type PanelStage, STAGE_DEPTH } from "./panelStage";

// The BLACKSMITH's anvil in his panel, at his feet (speakerFace.ts stands him
// at x 924..1108): on it the picked piece at its art's full size (the rows'
// icons are half that), embers going up, and the work itself: materials fly
// in, three blows of the hammer, the piece rises off the anvil and goes to its
// row. It stands where no line comes (x 847..911, y 272..372 under the panel's
// top): right of the fee (820), under the effect line (272) and over the
// message (379).

const ANVIL_X = 879;
// the anvil's middle, down from the panel's top
const ANVIL_DY = 340;
// up from its middle: the face the hammer falls on, and the piece over it
const FACE = 18;
const PIECE = 37;
// materials in, then the hammer
const WORK_AT = 260;
const DONE_AT = WORK_AT + BLOWS[2] + 170;

const HOT = 0xff8a2a;
const COLD = 0x4a5490;

/** The sheets the smithy plays, for a warm-up (fxKit.ts warmOwn). */
export const SMITHY_FX: readonly OwnFx[] = [SMITHING, STRIKE, RING, CLASP, GLINT];

/** How the picked piece stands over the anvil: to be made, made, or its shape alone for want of materials. */
export type PieceLook = "ready" | "owned" | "short";

export class Smithy {
  private readonly scene: Phaser.Scene;
  private readonly stage: PanelStage;
  private readonly y: number;
  private anvil?: Phaser.GameObjects.Image;
  private glow?: Phaser.GameObjects.Image;
  private billet?: Phaser.GameObjects.Image;
  private piece?: Phaser.GameObjects.Image;
  private working = false;
  private jolt = 0;
  private heat = 0;
  private ms = 0;

  constructor(scene: Phaser.Scene, stage: PanelStage) {
    this.scene = scene;
    this.stage = stage;
    this.y = stage.box.t + ANVIL_DY;
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.events.off(Phaser.Scenes.Events.POST_UPDATE, this.tick, this));
  }

  /** After the stage's own open(). */
  open(): void {
    const { scene, stage, y } = this;
    const put = (o: Phaser.GameObjects.Image, depth: number): Phaser.GameObjects.Image => stage.keep(o.setScrollFactor(0).setDepth(depth));
    this.glow = put(scene.add.image(ANVIL_X, y - FACE, "panel-glow"), STAGE_DEPTH.row)
      .setScale(4.4, 3.2)
      .setTint(HOT)
      .setBlendMode(Phaser.BlendModes.ADD);
    this.anvil = put(scene.add.image(ANVIL_X, y, "anvil"), STAGE_DEPTH.piece - 0.1);
    this.billet = put(scene.add.image(ANVIL_X - 2, y - FACE - 1, "panel-bar"), STAGE_DEPTH.piece - 0.05)
      .setScale(0.6, 6)
      .setVisible(false);
    this.piece = put(scene.add.image(ANVIL_X, y - PIECE, "__DEFAULT"), STAGE_DEPTH.piece - 0.05).setVisible(false);
    stage.drift(
      { x: ANVIL_X - 52, y: y + 10, w: 104, h: 20 },
      { n: 9, tints: [0xffb347, 0xf26a12, 0xffd35c], ms: 2300, rise: 92, sway: 6, alpha: 0.75 },
    );
    this.working = false;
    this.heat = 0;
    this.jolt = 0;
    this.ms = 0;
    scene.events.off(Phaser.Scenes.Events.POST_UPDATE, this.tick, this);
    scene.events.on(Phaser.Scenes.Events.POST_UPDATE, this.tick, this);
  }

  close(): void {
    this.scene.events.off(Phaser.Scenes.Events.POST_UPDATE, this.tick, this);
  }

  /** The picked row's piece, by its icon's texture; null for an empty slot. */
  show(texture: string | null, look: PieceLook): void {
    const { piece } = this;
    if (!piece || this.working) return;
    if (!texture) {
      piece.setVisible(false);
      return;
    }
    piece.setTexture(texture).setVisible(true).setScale(1).clearTint().setTintMode(Phaser.TintModes.MULTIPLY).setAlpha(1);
    // its shape alone, so what is wanted is still seen
    if (look === "short") piece.setTint(COLD).setTintMode(Phaser.TintModes.FILL).setAlpha(0.6);
  }

  /** Makes the piece: `from` the needs' icons, home to the row's own. */
  work(texture: string, from: ReadonlyArray<readonly [number, number]>, tints: readonly number[], home: Phaser.GameObjects.Image): void {
    const { stage, y, piece, billet } = this;
    if (!piece || !billet) return;
    const face: [number, number] = [ANVIL_X - 2, y - FACE];
    const done = (): void => {
      this.working = false;
      this.heat = 1;
      billet.setVisible(false);
      this.show(texture, "owned");
      stage.play(RING, ANVIL_X, y - PIECE, { scale: 1 }).setTint(0xffe28a);
      stage.flow([ANVIL_X, y - PIECE], [home.x, home.y], {
        n: 10,
        tints: [0xffd166, 0xfff4bc],
        ms: 460,
        landed: () => {
          stage.play(CLASP, home.x, home.y).setTint(0xffd166);
          stage.pop(home);
          stage.pick();
        },
      });
      [
        [-22, -20],
        [20, -8],
        [-6, 22],
      ].forEach(([dx, dy], i) => {
        stage.after(90 + i * 150, () => stage.play(GLINT, ANVIL_X + dx, y - PIECE + dy, { add: true }).setTint(0xfff0b0));
      });
    };
    if (stage.resting) {
      done();
      return;
    }
    this.working = true;
    piece.setVisible(false);
    from.forEach((at, i) => {
      stage.flow(at, face, { n: 7, tints: [tints[i % tints.length], 0xffffff], ms: 340 });
    });
    stage.after(WORK_AT - 40, () => billet.setVisible(true).setTint(HOT).setAlpha(1));
    stage.after(WORK_AT, () => stage.play(SMITHING, ...face, { depth: STAGE_DEPTH.piece + 0.05 }));
    BLOWS.forEach((at, i) => {
      stage.after(WORK_AT + at, () => {
        this.jolt = 1;
        this.heat = 1;
        // beaten out longer and thinner each time
        billet.setScale(0.6 + (i + 1) * 0.14, 6 - i).setTint(i === 2 ? 0xfff1b8 : HOT);
        stage.play(STRIKE, ...face).setAlpha(soft() ? 0.55 : 1);
      });
    });
    stage.after(DONE_AT, done);
  }

  /** The work is cut short: another row, another mode. */
  stop(): void {
    this.working = false;
    this.billet?.setVisible(false);
  }

  private tick(_time: number, delta: number): void {
    const { anvil, piece, glow, y } = this;
    if (!anvil?.active || !piece || !glow) return;
    this.ms += delta;
    this.jolt = Math.max(0, this.jolt - delta / 110);
    this.heat = Math.max(0, this.heat - delta / 700);
    anvil.setY(y + Math.round(2 * this.jolt));
    const s = this.stage.resting ? 0 : this.ms;
    piece.setY(y - PIECE + Math.round(Math.sin(s / 620) * 2));
    glow.setAlpha(0.2 + 0.035 * Math.sin(s / 170) + 0.025 * Math.sin(s / 67) + 0.22 * this.heat);
  }
}
