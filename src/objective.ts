import { abyssOpen } from "./abyss";
import { type BoardState, boardJobs, boardRankDue, nextBoardRank } from "./boardRank";
import { FIRE_BEASTS, fireBeastsCaughtIn, GameState, type QuestState } from "./gameState";
import {
  ABYSS_STAIRS_POS,
  BOUNTY_BOARD_POS,
  CAVE_POS,
  DUNGEON_ENTRY,
  DUNGEON_ZONES,
  FOREST_ENTRY,
  FOREST_POS,
  FOREST_ZONES,
  HUNTER_POS,
  MONSTER_ZONES,
  type MonsterZone,
  NPC_POS,
  SNOW_ENTRY,
  SNOW_POS,
  SNOW_ZONES,
  VOLCANO_ENTRY,
  VOLCANO_POS,
  VOLCANO_ZONES,
} from "./levels";
import type { Region } from "./weather";

type FieldRegion = Exclude<Region, "town">;

/** Where the current step sends the hero. */
export type ObjectiveSpot =
  | { kind: "npc"; who: "ELDER" | "HUNTER" }
  | { kind: "slimes" }
  // the BOUNTY BOARD: `due` with a rank to hand over (boardRank.ts), else
  // only named as where the jobs count, with nothing to point at
  | { kind: "board"; due: boolean }
  | { kind: "boss"; region: FieldRegion }
  // somewhere in a region with no one spot to name (a HUNTER job's hunting ground)
  | { kind: "region"; region: FieldRegion };

export interface Objective {
  /** the HUD's quest slot (StatusHud.questLabel); at most 10 characters */
  label: string;
  /** null when there's nowhere to point: a CATCH job, or the quest done */
  spot: ObjectiveSpot | null;
}

const ELDER: ObjectiveSpot = { kind: "npc", who: "ELDER" };
const HUNTER: ObjectiveSpot = { kind: "npc", who: "HUNTER" };
const boss = (region: FieldRegion): ObjectiveSpot => ({ kind: "boss", region });
const area = (region: FieldRegion): ObjectiveSpot => ({ kind: "region", region });

export type QuestStepId = "slimes" | "king" | "moss" | "glacier" | "drake" | "bats" | "catch" | "silk" | "yetis" | "fire";

/**
 * What the quest journal lists a step as: `hidden` until its gate opens (a
 * boss behind a locked region, a HUNTER job not yet offered), `offered` for a
 * HUNTER job waiting to be taken, then `open`, `ready` (goal met, reward still
 * with the giver) and `done` (paid).
 */
export type QuestStepState = "hidden" | "offered" | "open" | "ready" | "done";

export interface QuestStep {
  id: QuestStepId;
  giver: "ELDER" | "HUNTER";
  /** the goal is met: the boss felled, the count reached */
  met: boolean;
  /** the reward is handed over */
  paid: boolean;
  /** a HUNTER job taken on; the ELDER's chain is always accepted */
  accepted: boolean;
  /** a counter goal's progress (unclamped, clamp when shown) and target; 0/0 for a boss */
  have: number;
  need: number;
  state: QuestStepState;
}

/**
 * Every step of the ELDER's chain and the HUNTER's jobs, in order, judged
 * once: the HUD slot and minimap marker (currentObjective) and the quest
 * journal (QuestLog) all read these, so a new step or a changed condition is
 * one edit here. Each condition mirrors the branch TownScene's ELDER / HUNTER
 * dialogue actually takes, so nothing ever sends the player to an NPC that
 * has nothing for them yet: a later boss is listed once the gate the previous
 * one opens is open (the GUARD's forest, the snow pass, the crater), and each
 * HUNTER job is offered on the talk after the previous one pays out (the SILK
 * job waits for the KING SLIME, the YETI job for the snow pass, the FIRE job
 * for the volcano). The SILK job came later than the rest: a save that had
 * taken the YETI job already is offered it whenever no other job is running
 * or due (TownScene's silkJob), and once taken it is the one the HUNTER talks
 * about until it is handed in, so only one job is ever open.
 */
export function questSteps(q: QuestState, caught: readonly string[] = GameState.caught): QuestStep[] {
  const elder = (id: QuestStepId, met: boolean, paid: boolean, listed: boolean, have = 0, need = 0): QuestStep => ({
    id,
    giver: "ELDER",
    met,
    paid,
    accepted: true,
    have,
    need,
    state: !listed ? "hidden" : paid ? "done" : met ? "ready" : "open",
  });
  const hunter = (id: QuestStepId, accepted: boolean, offered: boolean, have: number, need: number, paid: boolean): QuestStep => ({
    id,
    giver: "HUNTER",
    met: have >= need,
    paid,
    accepted,
    have,
    need,
    state: accepted ? (paid ? "done" : have >= need ? "ready" : "open") : offered ? "offered" : "hidden",
  });
  // only catches past the snapshot taken on accepting count; the fire job
  // counts distinct species, so a second SALAMANDER doesn't fill the set
  const fresh = caught.length - q.caughtAtAccept;
  const fire = fireBeastsCaughtIn(caught, q.fireCaughtAtAccept).length;
  // a YETI job taken before the SILK job existed, still running or with the
  // FIRE job still to come after it
  const laterJobDue = q.hunterYetiAccepted && (!q.hunterYetiReward || (q.snowBoss && !q.hunterFireReward));
  const silkOpen = q.hunterSilkAccepted && !q.hunterSilkReward;
  return [
    elder("slimes", q.slimes >= 5, q.slimeReward, true, q.slimes, 5),
    elder("king", q.bossDefeated, q.finalReward, true),
    elder("moss", q.forestBoss, q.forestReward, q.bossDefeated),
    elder("glacier", q.snowBoss, q.snowReward, q.forestBoss),
    elder("drake", q.volcanoBoss, q.volcanoReward, q.snowBoss),
    hunter("bats", q.hunterBatsAccepted, true, q.batsSlain, 4, q.hunterBatsReward),
    hunter("catch", q.hunterCatchAccepted, q.hunterBatsReward, fresh, 3, q.hunterCatchReward),
    // held, not counted: what's in the bag now, as the HUNTER takes it
    hunter(
      "silk",
      q.hunterSilkAccepted,
      q.hunterCatchReward && q.bossDefeated && !laterJobDue,
      GameState.inventory.spiderSilk,
      3,
      q.hunterSilkReward,
    ),
    hunter(
      "yetis",
      q.hunterYetiAccepted,
      q.hunterCatchReward && q.forestBoss && (q.hunterSilkReward || q.hunterYetiAccepted),
      q.yetisSlain,
      3,
      q.hunterYetiReward,
    ),
    hunter("fire", q.hunterFireAccepted, q.hunterYetiReward && q.snowBoss && !silkOpen, fire, FIRE_BEASTS.length, q.hunterFireReward),
  ];
}

// the HUD's word for a boss still to fell, and where it lairs. The GLACIER
// GOLEM (13 glyphs) goes by its first word: "FIND GLACIER" is 12, past the
// slot's 10, and "ICE GOLEM" named a monster the game doesn't have.
const BOSS_GOAL: Array<[QuestStepId, string, FieldRegion]> = [
  ["moss", "FIND GOLEM", "forest"],
  ["glacier", "GLACIER", "snow"],
  ["drake", "FIND DRAKE", "volcano"],
];
/**
 * The level each ELDER boss is tuned to be fought at, shown beside its step
 * in the quest journal (QuestLog) on a first run. The pair of
 * scripts/sim-battle.ts's BOSSES table (KING 6, MOSS 12, GLACIER 18, DRAKE
 * 24): a retune moves both. Each region opens, and the HUD and the guide
 * arrow point at its lair, as soon as the last boss falls, some levels
 * earlier (the snow pass at Lv11-12 against a Lv18 golem), and a loss costs
 * half the gold (battleRules.ts).
 */
export const BOSS_LEVEL: Partial<Record<QuestStepId, number>> = { king: 6, moss: 12, glacier: 18, drake: 24 };
// a HUNTER job's slot word and its hunting ground; a catch can happen
// anywhere, so CATCH has nowhere to point until it's done
const JOB_GOAL: Partial<Record<QuestStepId, [string, FieldRegion | null]>> = {
  bats: ["BATS", "dungeon"],
  catch: ["CATCH", null],
  silk: ["SILK", "forest"],
  yetis: ["YETIS", "snow"],
  fire: ["FIRE", "volcano"],
};

/**
 * The quest chain's current step: its HUD label and where it points, picked
 * from questSteps() so the HUD's slot (and the title screen's save card), the
 * minimap's marker and the journal can never disagree. The main chain comes
 * first, each boss reported to the ELDER; once it's done the slot tracks the
 * HUNTER's side jobs. A finished goal waiting on its reward points at whoever
 * pays it (the ELDER's / HUNTER's own checks, in TownScene).
 *
 * The slime hunt is the slot's first step only until the KING SLIME falls:
 * once it has, the KING's report comes first even with the slimes unreported.
 * Once the slimes are reported the slot names the KING SLIME itself: it used
 * to keep reading SLIMES 5/5 while it pointed at the cave, a goal that looked
 * finished with nothing said about the next one.
 *
 * Every label is capped at 10 chars: the HUD's slot (StatusHud) starts at
 * x=744 on row 2 at 16px a glyph, so 10 end at 904, 88px short of a
 * blessing's tag beside a meal's (from x=992) -- counters are clamped for the
 * same reason (an unclamped "SLIMES 12/5" once ran past the slot).
 *
 * With both chains paid the slot turns to the BOUNTY BOARD's rank
 * (boardRank.ts): the jobs toward the next one ("JOBS 12/20", 10 chars at its
 * widest), or SEE BOUNTY while one waits to be handed over. It read QUEST
 * DONE from the last HUNTER job on, over a journal of dailies. The slot says
 * JOBS and BOUNTY, not RANK and BOARD: the town's RANK BOARD is the sign with
 * the heroes' levels. `board` is the
 * live game's standing; the title's save cards pass null (a card knows only
 * its save's quest and catches) and keep QUEST DONE, as LEGEND does.
 */
export function currentObjective(
  q: QuestState,
  caught: readonly string[] = GameState.caught,
  board: BoardState | null = GameState,
): Objective {
  const steps = questSteps(q, caught);
  const step = (id: QuestStepId): QuestStep => steps.find((s) => s.id === id) as QuestStep;
  const count = (s: QuestStep): string => `${Math.min(s.have, s.need)}/${s.need}`;
  const slimes = step("slimes");
  if (!step("king").met) {
    if (slimes.paid) return { label: "KING SLIME", spot: boss("dungeon") };
    return { label: `SLIMES ${count(slimes)}`, spot: slimes.met ? ELDER : { kind: "slimes" } };
  }
  // the KING's reward, like every later boss's, is the ELDER's to hand over
  if (!step("king").paid) return { label: "SEE ELDER", spot: ELDER };
  for (const [id, label, region] of BOSS_GOAL) {
    const s = step(id);
    if (!s.met) return { label, spot: boss(region) };
    if (!s.paid) return { label: "SEE ELDER", spot: ELDER };
  }
  const job = steps.find((s) => s.giver === "HUNTER" && s.accepted && !s.paid);
  const goal = job && JOB_GOAL[job.id];
  if (job && goal) {
    const [word, region] = goal;
    return { label: `${word} ${count(job)}`, spot: job.met ? HUNTER : region ? area(region) : null };
  }
  const rank = board && nextBoardRank(board);
  if (board && rank) {
    if (boardRankDue(board)) return { label: "SEE BOUNTY", spot: { kind: "board", due: true } };
    return { label: `JOBS ${boardJobs(board)}/${rank.jobs}`, spot: { kind: "board", due: false } };
  }
  return { label: "QUEST DONE", spot: null };
}

// where a step's region is, for the help popup's goal line
const REGION_NAME: Record<FieldRegion, string> = {
  dungeon: "THE CAVE",
  forest: "THE FOREST",
  snow: "THE SNOW PASS",
  volcano: "THE VOLCANO",
};

// a CATCH job has no spot (any battle will do), so its line says how instead,
// in the journal's words (QuestLog's STEP_TEXT.catch hint)
const CATCH_HOW = "THROW CANDY IN BATTLE";

/**
 * The help popup's goal line: the HUD slot's label and, after a dash, where
 * it points (a map, the tall grass, or the NPC who pays), unless the label
 * already says (SEE ELDER); an open CATCH job says how to catch. At most 39
 * glyphs ("GOAL: CATCH 2/3 - THROW CANDY IN BATTLE"): 780px at the popup's
 * retroStyle(5), x 250..1030 inside its 860px (190..1090 less 20px a side).
 * The Town's popup, the cave's once the KING falls, and the forest's, snow
 * pass's and volcano's once their boss falls all show it.
 */
export function objectiveLine(q: QuestState, caught: readonly string[] = GameState.caught): string {
  const { label, spot } = currentObjective(q, caught);
  const where =
    spot?.kind === "npc"
      ? label.startsWith("SEE")
        ? ""
        : `SEE THE ${spot.who}`
      : spot?.kind === "slimes"
        ? "IN THE TALL GRASS"
        : spot?.kind === "board"
          ? spot.due
            ? "A RANK AWAITS"
            : "BOUNTY BOARD"
          : spot
            ? `IN ${REGION_NAME[spot.region]}`
            : label.startsWith("CATCH ")
              ? CATCH_HOW
              : "";
  return where ? `GOAL: ${label} - ${where}` : `GOAL: ${label}`;
}

// each region's doorway on the town map, and the way back out of it
const ENTRANCE: Record<FieldRegion, { x: number; y: number }> = {
  dungeon: CAVE_POS,
  forest: FOREST_POS,
  snow: SNOW_POS,
  volcano: VOLCANO_POS,
};
const EXIT: Record<FieldRegion, { x: number; y: number }> = {
  dungeon: DUNGEON_ENTRY,
  forest: FOREST_ENTRY,
  snow: SNOW_ENTRY,
  volcano: VOLCANO_ENTRY,
};
const ZONES: Record<FieldRegion, readonly MonsterZone[]> = {
  dungeon: DUNGEON_ZONES,
  forest: FOREST_ZONES,
  snow: SNOW_ZONES,
  volcano: VOLCANO_ZONES,
};

/**
 * Where on `region`'s own map the step points, in world px. A goal in another
 * region points at this map's way there: the town's doorway to it, or a
 * field's exit back to the town every region hangs off. The NPCs and the town
 * doorways are the map editor's live positions, read at call time.
 */
export function objectivePoints(spot: ObjectiveSpot | null, region: Region): Array<{ x: number; y: number }> {
  if (!spot) return [];
  if (spot.kind === "board" && !spot.due) return [];
  if (region !== "town") {
    if (spot.kind === "boss" && spot.region === region) {
      // a boss zone is the one zone with a single occupant
      const lair = ZONES[region].find((z) => z.count === 1);
      return lair ? [{ x: lair.cx, y: lair.cy }] : [];
    }
    // already in the hunting ground: the whole map is the goal
    if (spot.kind === "region" && spot.region === region) return [];
    return [EXIT[region]];
  }
  if (spot.kind === "npc") return [spot.who === "ELDER" ? NPC_POS : HUNTER_POS];
  if (spot.kind === "board") return [BOUNTY_BOARD_POS];
  // the slime meadows: the town's zones without a named kind
  if (spot.kind === "slimes") return MONSTER_ZONES.filter((z) => !z.kind).map((z) => ({ x: z.cx, y: z.cy }));
  return [ENTRANCE[spot.region]];
}

/**
 * What the guide arrow and the minimap's ring point at on `region`'s map:
 * objectivePoints for the quest's current step, except in the cave while the
 * ABYSS is open (abyss.ts) and the hero has never been down (abyssBest 0).
 * There the stair takes the place of the cave's exit: a goal outside the
 * cave only pointed the way back out, which told someone looking for the
 * stair it wasn't here (a player took it for gone), and with no goal at all
 * (CATCH, QUEST DONE) nothing pointed anywhere. A goal inside the cave is
 * kept: the KING's lair in a HARD MODE cycle, and the BATS job, whose whole
 * map is the goal and points nowhere. From the first dive on the guide is
 * the quest's alone; the minimap's violet dot and the cave's help line still
 * say where the stair is.
 */
export function guidePoints(region: Region): Array<{ x: number; y: number }> {
  const spot = currentObjective(GameState.quest).spot;
  const inCave = (spot?.kind === "boss" || spot?.kind === "region") && spot.region === "dungeon";
  if (region === "dungeon" && !inCave && GameState.abyssBest === 0 && abyssOpen(GameState.quest, GameState.ngPlus)) {
    return [ABYSS_STAIRS_POS];
  }
  return objectivePoints(spot, region);
}
