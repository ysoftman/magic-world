import type Phaser from "phaser";
import type { Skill } from "./battleRules";
import { warmFx } from "./fx";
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
import { SKILL_SHEET_KEYS, type SkillName } from "./skillFx";
import { SLASH_DOWN, SLASH_UP, SWEEP, UPPER } from "./techBlows";
import { TECH_SHEET_KEYS, type TechName } from "./techFx";
import { type OwnFx, warmOwn } from "./ui/fxKit";

// Which sheets a move plays, baked ahead of it: pixelfx's by key (fx.ts) and
// this game's own. Apart from ownMoves.ts, which skillFx.ts and techFx.ts import.

/** This game's own sheets, by the move. */
const OWN: Partial<Record<SkillName | TechName, OwnFx[]>> = {
  METEOR: [METEOR_ROCK, METEOR_HIT],
  QUAKE: [QUAKE_JOLT, QUAKE_HEAVE],
  "FLAME PILLAR": [PILLAR],
  SMITE: [SMITE_SIGN, SMITE_FALL],
  VOID: [VOID_PULL, VOID_BURST],
  THUNDERCLAP: [CLAP_LEAD, CLAP],
  "BLACK HOLE": [HOLE, HOLE_POP],
  "HEAVY CLEAVE": [CLEAVE_ARC, CLEAVE_SLAM],
  "DOUBLE SLASH": [SLASH_DOWN, SLASH_UP],
  UPPERCUT: [UPPER],
  "SPEAR SWEEP": [SWEEP],
};

/** Warms the sheets of `skills`, in that order. */
export function warmMoveSheets(scene: Phaser.Scene, skills: readonly Skill[]): void {
  for (const s of skills) {
    const keys = s.style === "blow" ? SKILL_SHEET_KEYS[s.name] : TECH_SHEET_KEYS[s.name];
    if (keys.length) warmFx(scene, keys);
    warmOwn(scene, ...(OWN[s.name] ?? []));
  }
}
