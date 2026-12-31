import type Phaser from "phaser";
import { playBlow } from "./blowLight";
import { shake } from "./fx";
import {
  CLAP,
  CLAP_LEAD,
  CLEAVE_ARC,
  CLEAVE_SLAM,
  HOLE,
  HOLE_POP,
  METEOR_HIT,
  METEOR_ROCK,
  PILLAR,
  QUAKE_HEAVE,
  QUAKE_JOLT,
  SMITE_FALL,
  SMITE_SIGN,
  VOID_BURST,
  VOID_PULL,
} from "./skillBlows";
import type { SkillStage } from "./skillFx";
import { SLASH_DOWN, SLASH_UP, SWEEP, UPPER } from "./techBlows";

// The moves whose sheets are this game's own (skillBlows.ts, techBlows.ts), as
// played (skillFx.ts and techFx.ts call them). A blow falls at the ms it always has, and a
// move is as long as it was: what leads up to it, then what lands, with its
// light and its mark on the ground (SkillStage.light) in place of the flash
// over the whole screen these had.

type Play = (scene: Phaser.Scene, stage: SkillStage, onHit: (i: number) => void) => Promise<void>;

const EMBER_LIGHT = 0xffa04a;
const EMBER_STAIN = 0xff9a3c;
const ROSE_LIGHT = 0xffb0c8;
const VIOLET_LIGHT = 0xe6a8ff;
const VIOLET_STAIN = 0xb060ff;

const after = (scene: Phaser.Scene, ms: number): Promise<void> => new Promise((resolve) => scene.time.delayedCall(ms, resolve));

/** A burning rock out of the sky from the upper left, and the ground thrown up in fire where it strikes. */
export const meteor: Play = async (scene, stage, onHit) => {
  const { anim, foe, groundY } = stage;
  const fall = anim(267);
  const to = { x: foe.x - 12, y: groundY - 26 };
  const rock = playBlow(scene, METEOR_ROCK, to.x - 330, to.y - 330, anim(METEOR_ROCK.ms)).setAngle(45);
  stage.glow(rock, EMBER_LIGHT, EMBER_STAIN);
  scene.tweens.add({ targets: rock, ...to, duration: fall, ease: "Sine.easeIn" });
  await after(scene, fall);
  rock.destroy();
  onHit(0);
  shake(scene.cameras.main, 280, 0.018);
  stage.light(foe, EMBER_LIGHT, 1.5, "scorch", EMBER_STAIN);
  const rest = anim(733);
  playBlow(scene, METEOR_HIT, foe.x, groundY, rest);
  await after(scene, rest);
};

/** The ground jolts under the foes (`spot`: the middle of their row), then heaves up. */
export const quake = async (
  scene: Phaser.Scene,
  stage: SkillStage,
  [x, y]: [number, number],
  onHit: (i: number) => void,
): Promise<void> => {
  const { anim, foe } = stage;
  const cam = scene.cameras.main;
  await after(scene, anim(38));
  shake(cam, 120, 0.004);
  playBlow(scene, QUAKE_JOLT, x, y, anim(QUAKE_JOLT.ms));
  await after(scene, anim(278));
  onHit(0);
  shake(cam, 300, 0.014);
  stage.light(foe, EMBER_LIGHT, 0.9, "crack", EMBER_STAIN);
  playBlow(scene, QUAKE_HEAVE, x, y, anim(QUAKE_HEAVE.ms));
  await after(scene, anim(265));
  shake(cam, 160, 0.006);
  await after(scene, anim(619));
};

/** The ground burns black under the foe, embers in it, then a column of fire comes up through it. */
export const flamePillar: Play = async (scene, stage, onHit) => {
  const { anim, foe, groundY } = stage;
  stage.light(foe, EMBER_LIGHT, 0.45, "scorch", EMBER_STAIN);
  await after(scene, anim(229));
  onHit(0);
  shake(scene.cameras.main, 220, 0.01);
  stage.light(foe, EMBER_LIGHT, 1.3, undefined, EMBER_STAIN);
  playBlow(scene, PILLAR, foe.x, groundY, anim(930));
  await after(scene, anim(971));
};

/** A seal on the floor, a thread of light down onto it, then the shaft. */
export const smite: Play = async (scene, stage, onHit) => {
  const { anim, foe, groundY } = stage;
  playBlow(scene, SMITE_SIGN, foe.x, groundY, anim(SMITE_SIGN.ms));
  await after(scene, anim(300));
  onHit(0);
  shake(scene.cameras.main, 200, 0.012);
  stage.light(foe, 0xffeaa0, 1.4, "crack", 0xffc88c);
  playBlow(scene, SMITE_FALL, foe.x, groundY, anim(SMITE_FALL.ms));
  await after(scene, anim(900));
};

/** Dark drawn in to a point of the foe, torn open into a black sun, crushed and gone; `y`: its middle. */
export const voidStar = async (scene: Phaser.Scene, stage: SkillStage, y: number, onHit: (i: number) => void): Promise<void> => {
  const { anim, foe } = stage;
  playBlow(scene, VOID_PULL, foe.x, y, anim(331));
  await after(scene, anim(331));
  onHit(0);
  shake(scene.cameras.main, 220, 0.012);
  stage.light(foe, VIOLET_LIGHT, 1.4, "crack", VIOLET_STAIN);
  playBlow(scene, VOID_BURST, foe.x, y, anim(VOID_BURST.ms));
  await after(scene, anim(969));
};

/** A thin bolt feels its way down, and the real one follows it. */
export const thunderclap: Play = async (scene, stage, onHit) => {
  const { anim, foe, groundY } = stage;
  playBlow(scene, CLAP_LEAD, foe.x, groundY, anim(CLAP_LEAD.ms));
  await after(scene, anim(130));
  onHit(0);
  shake(scene.cameras.main, 240, 0.012);
  stage.light(foe, 0xd4d0ff, 1.5, "volt", 0x9a8cff);
  playBlow(scene, CLAP, foe.x, groundY, anim(800));
  await after(scene, anim(870));
};

/** A black hole on the foe's middle, its disk turning, then shut and burst. */
export const blackHole: Play = async (scene, stage, onHit) => {
  const { anim, foe } = stage;
  playBlow(scene, HOLE, foe.x, foe.y, anim(HOLE.ms));
  await after(scene, anim(892));
  onHit(0);
  shake(scene.cameras.main, 240, 0.012);
  stage.light(foe, VIOLET_LIGHT, 1.2, "crack", VIOLET_STAIN);
  playBlow(scene, HOLE_POP, foe.x, foe.y, anim(HOLE_POP.ms));
  await after(scene, anim(358));
};

/** The blade over the top in a thick ember arc, and the floor broken where it lands. */
export const heavyCleave: Play = async (scene, stage, onHit) => {
  const { anim, foe, groundY } = stage;
  playBlow(scene, CLEAVE_ARC, foe.x, groundY, anim(CLEAVE_ARC.ms));
  await after(scene, anim(128));
  onHit(0);
  shake(scene.cameras.main, 260, 0.016);
  stage.light(foe, EMBER_LIGHT, 1.3, "crack", EMBER_STAIN);
  playBlow(scene, CLEAVE_SLAM, foe.x, groundY, anim(CLEAVE_SLAM.ms));
  await after(scene, anim(872));
};

/** Two rose cuts that cross on the foe. */
export const doubleSlash: Play = async (scene, stage, onHit) => {
  const { anim, foe } = stage;
  const cam = scene.cameras.main;
  await after(scene, anim(60));
  onHit(0);
  shake(cam, 70, 0.004);
  playBlow(scene, SLASH_DOWN, foe.x, foe.y, anim(SLASH_DOWN.ms));
  stage.light(foe, ROSE_LIGHT, 0.35);
  await after(scene, anim(100));
  onHit(1);
  shake(cam, 140, 0.008);
  playBlow(scene, SLASH_UP, foe.x, foe.y, anim(SLASH_UP.ms));
  stage.light(foe, ROSE_LIGHT, 0.8, undefined, 0xff7aa6);
  await after(scene, anim(440));
};

/** The fist up through the foe's front, a star at its head. */
export const uppercut: Play = async (scene, stage, onHit) => {
  const { anim, foe } = stage;
  playBlow(scene, UPPER, foe.x, foe.y, anim(UPPER.ms));
  await after(scene, anim(90));
  onHit(0);
  shake(scene.cameras.main, 160, 0.01);
  stage.light(foe, EMBER_LIGHT, 0.9, undefined, EMBER_STAIN);
  await after(scene, anim(510));
};

/** The spear low round the hero and through the foe's legs. */
export const spearSweep: Play = async (scene, stage, onHit) => {
  const { anim, hero, foe, groundY } = stage;
  playBlow(scene, SWEEP, hero.x, groundY, anim(SWEEP.ms));
  await after(scene, anim(89));
  onHit(0);
  shake(scene.cameras.main, 140, 0.008);
  stage.light(foe, 0xa8ffdc, 0.7, undefined, 0x6fe8bc);
  await after(scene, anim(711));
};
