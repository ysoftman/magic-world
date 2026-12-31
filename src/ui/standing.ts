import type Phaser from "phaser";

// Who stands in front on a map: whoever's feet are lower on the screen. The
// hero, the companion, the keepers and villagers, the roamers, and the props
// one can walk behind (a signpost, a chest, a stone) join their scene's line
// with `stand` where they are made, in place of a setDepth, and the line is
// put in order after every physics step.
//
// Their depths are 10, 10.0001, 10.0002...: a place in the line, all of them
// under 10.1, so what goes over a person (the guide arrow 10.5, the dug-up
// chest 10.6, a tag 11) and under one (9.9 and less) keeps its own.
//
// A depth is set only where a place changed hands. Phaser sorts the whole
// display list on any setDepth, the same depth again included.

/** The depth the line starts at. */
export const STAND_DEPTH = 10;
/** From one place in the line to the next. */
export const STAND_STEP = 0.0001;
/** The px under its middle a 64px prop or a person stands on. */
export const PROP_FEET = 28;
/** What is drawn on a prop (a lantern on its sign, a glint on a chest): just in front of it, behind whoever stands before it. */
export const ON_PROP = PROP_FEET + 0.1;
/** The hero's, half a px lower than they are: in front of one level with them. */
export const HERO_FEET = 30.5;

interface Stander {
  y: number;
  depth: number;
  // undefined once destroyed
  scene?: unknown;
  setDepth(depth: number): unknown;
}

export interface Standing {
  it: Stander;
  /** px under its y; or where its feet are on the map, for one drawn off them (a hop) */
  feet: number | (() => number);
  /** its feet's y, as last read */
  at: number;
}

/**
 * Puts `line` in the order of its feet, the lowest on the screen last, and
 * gives each its place's depth; what was destroyed leaves it. Two level with
 * each other stay as they were, so they never flicker.
 */
export function settle(line: Standing[]): void {
  let kept = 0;
  for (const s of line) {
    if (!s.it.scene) continue;
    s.at = typeof s.feet === "number" ? s.it.y + s.feet : s.feet();
    // an insertion: a line is all but in order from the frame before
    let i = kept++;
    for (; i > 0 && line[i - 1].at > s.at; i--) line[i] = line[i - 1];
    line[i] = s;
  }
  line.length = kept;
  for (let i = 0; i < kept; i++) {
    const depth = STAND_DEPTH + i * STAND_STEP;
    if (line[i].it.depth !== depth) line[i].it.setDepth(depth);
  }
}

/** The depth of a passing thing on `it`, a spark or a mote: over it, under the next in the line. */
export const over = (it: { depth: number }): number => it.depth + STAND_STEP / 2;

const lines = new WeakMap<Phaser.Scene, Standing[]>();

/** Stands `it` in its scene's line, on `feet` (Standing), until it is destroyed or the scene shuts down. */
export function stand<T extends Stander>(scene: Phaser.Scene, it: T, feet: Standing["feet"] = PROP_FEET): T {
  let line = lines.get(scene);
  if (!line) {
    const made: Standing[] = [];
    line = made;
    lines.set(scene, made);
    // after the physics step has moved them (its own listener is the older)
    const step = (): void => settle(made);
    scene.events.on("postupdate", step);
    scene.events.once("shutdown", () => {
      scene.events.off("postupdate", step);
      lines.delete(scene);
    });
  }
  line.push({ it, feet, at: 0 });
  return it;
}
