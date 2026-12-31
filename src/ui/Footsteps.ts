import Phaser from "phaser";
import type { Region } from "../weather";
import { StepFx } from "./stepFx";

// the feet: where the scenes hang the hero's shadow
const FEET_DY = 28;

/**
 * What the ground of `level` (the scene's logical grid) does under everyone
 * who walks on it (stepFx.ts), and the hero's own steps, read off its walk:
 * a foot comes down on the first picture of a round and on the one half way
 * through it (the walk sheet's six, or the run's seven), on the first and the
 * third of the grids' four. It counted the first and third whatever the walk
 * before, and since the walk had six every print and puff came off one foot.
 */
export function addFootsteps(
  scene: Phaser.Scene,
  hero: Phaser.Physics.Arcade.Sprite,
  level: readonly (readonly number[])[],
  region: Region,
): void {
  const fx = new StepFx(scene, hero, level, region);
  let shown: Phaser.Animations.AnimationFrame | null = null;
  const heroSteps = (_time: number, delta: number): void => {
    const body = hero.body as Phaser.Physics.Arcade.Body | null;
    const { currentAnim, currentFrame, isPlaying } = hero.anims;
    let down = false;
    if (isPlaying && currentAnim && currentFrame !== shown) {
      const at = (currentFrame?.index ?? 1) - 1;
      down = at === 0 || at === Math.floor(currentAnim.frames.length / 2);
    }
    shown = isPlaying ? currentFrame : null;
    fx.hero(hero.x, hero.y + FEET_DY, body?.velocity.x ?? 0, body?.velocity.y ?? 0, down, delta);
  };
  scene.events.on(Phaser.Scenes.Events.UPDATE, heroSteps);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.events.off(Phaser.Scenes.Events.UPDATE, heroSteps));
}
