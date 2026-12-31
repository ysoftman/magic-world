import type Phaser from "phaser";

// Where whoever goes about a map tells of its steps: the monsters
// (monsterWalk.ts), the townsfolk (ui/Villagers.ts) and the keepers
// (npcWalk.ts), each frame, whatever they show. What the ground makes of it
// is ui/stepFx.ts's, which listens; nothing here needs Phaser to run, as
// nothing in those walks does.

/**
 * A walker as it is this frame: `s` shows picture `step` of the `count` of
 * its round, or stands (-1). `who` is a monster (its texture) or "folk".
 */
export type StepWatcher = (s: Phaser.GameObjects.Sprite, step: number, count: number, who: string) => void;

let watcher: StepWatcher | null = null;
export function watchSteps(next: StepWatcher | null): void {
  watcher = next;
}

export const stepped: StepWatcher = (s, step, count, who) => watcher?.(s, step, count, who);
