// A foe's poses in battle: other drawings of the same body that its sprite
// is swapped onto as the fight goes, where every foe was one picture moved
// only by tweens (x, lean, scale and the breathing's y). Pure, no Phaser:
// BattleScene keeps each foe's pose state on its Foe, asks poseNow() which
// pose it wears this frame and puts the texture on the sprite.
//
// The drawings, a pose each (art/*, under these keys):
// - "<key>@hd-<pose>": the battle texture, as "<key>@hd" is (battleHd.ts):
//   the size of the art (96x96 for a boss's 48 cells), a texel a cell, its
//   lowest opaque row and its body's middle across where "<key>@hd" has
//   them; or, off a sheet packed a row's frames to one line (pack-sheets.py
//   `ground`), that row as far over the line as the sheet drew it: the
//   WASP's dart ends 6px up and the WOLF's leap 9, in the air. So
//   setTexture() alone swaps it: the sprite keeps its size, origin, feet,
//   scale, angle and tint, and no tween of it (a lunge, a throb, the
//   breathing, battleIdle's lean) is touched.
// - "<key>@body-<pose>": the pose's own 48-cell grid at ART_PX, what reads
//   the body (footingOf, statusFx.ts's repaints) reads for it (battleHd.ts
//   battleSource). Every posed species has one per pose, whether or not its
//   plain "<key>@hd" needs a "<key>@body" (BATTLE_BODIES): a pose is always
//   another drawing than the field art.
// A pose is worn only where both are baked: without them the foe is drawn
// as it always was, so the art and the battle can land apart.
//
// Two layouts of a battle sheet, told apart by the frames it was packed with
// (sheets.json), never by the species. The first, 4x2, has a picture a pose:
// idle idle2 charge attack hurt rage (side back, a map's). The second, 4x3,
// has movements, and keeps those names among them:
// - idle idle1 idle2 idle3: a breath, in, half way, out, half way (breathOf);
// - charge lunge attack recover: a blow, drawn back, on its way, landed and
//   just after (blowPoses);
// - hurt reel: struck, and swaying back upright;
// - gather rage: drawing itself together (after an action of its own, once
//   its blow is behind it: BattleScene gathers), and the roar.
// MOVE_POSES are what the second adds; a foe is moved by those it has.
//
// A species of the second layout may have a second sheet besides, packed with
// the first into one (pack-sheets.py MOTIONS): the drawings that go between
// (BETWEEN_POSES), each worn for the 40-100ms between two of the first's,
// where one picture held 150-200ms and snapped onto the next:
// - ready ready2: set on the hero, its gauge nearly full (readyCell);
// - draw (charge) coil: the club or the body on its way back, and as far as
//   it goes; a CHG held rocks between the last two (windUpCell);
// - push (lunge) swing (attack): off its rear foot, and the blow half down;
// - follow (recover) settle (gather) uncurl: carried through, pulled back
//   and stood up again;
// - (hurt) flung (reel) steady: thrown furthest, and nearly upright;
// - blink: its plain picture with its eyes shut.
// Each only where it has it: `cellsOf` gives a missing one's time to the next.
//
// What neither sheet draws of the two is put together out of the parts of what
// they do (scripts/battle-cuts.py, sheets.ts bakeCuts) or, without that
// picture, bent (battleBends.ts): a species of the first layout moves in all of
// them too, and a sheet that comes later takes their place cell by cell.
//
// FINE_POSES go half way once more, between two of all those, and come with
// the put-together ones alone. Standing there was where one picture held
// longest (a breath's cell 600-900ms, a wind-up's 700, seven changes a second
// on screen, measured), so most of them are a rest's. A beat takes no longer
// for them: its cells share it (each function below, `has` one or not).
//
// DRAWN_POSES are a generator's, drawn between two of those where turning the
// parts showed most (scripts/battle_cuts/drawn.py): the TROLL KING's club from
// one hand into two, the MOSS GOLEM's fists over its head, a moth's wings
// coming down. A species has the few it was drawn, two a gap, each named for
// the one before it (dashA dashB: from draw straight off, a "dash" blow's).

import type { Texels } from "./sheets";

export type FoePose =
  | "idle"
  | "idle1"
  | "idle2"
  | "idle3"
  | "charge"
  | "lunge"
  | "attack"
  | "recover"
  | "hurt"
  | "reel"
  | "gather"
  | "rage"
  | "ready"
  | "ready2"
  | "draw"
  | "coil"
  | "push"
  | "swing"
  | "follow"
  | "settle"
  | "flung"
  | "steady"
  | "uncurl"
  | "blink"
  | "idle01"
  | "idle12"
  | "idle23"
  | "idle30"
  | "ready3"
  | "draw2"
  | "coil2"
  | "swing2"
  | "gather2"
  | "uncurl2"
  | "steady2"
  | "drawA"
  | "drawB"
  | "dashA"
  | "dashB"
  | "coilA"
  | "coilB"
  | "pushA"
  | "pushB"
  | "lungeA"
  | "lungeB"
  | "swingA"
  | "swingB"
  | "attackA"
  | "attackB"
  | "followA"
  | "followB"
  | "recoverA"
  | "recoverB";

/** The frames only a 4x3 battle sheet has. */
export const MOVE_POSES: readonly FoePose[] = ["idle1", "idle3", "lunge", "recover", "reel", "gather"];

/** The frames only a second battle sheet has, in its reading order (scripts/pack-sheets.py MOTION). */
export const BETWEEN_POSES: readonly FoePose[] = [
  "ready",
  "ready2",
  "draw",
  "coil",
  "push",
  "swing",
  "follow",
  "settle",
  "flung",
  "steady",
  "uncurl",
  "blink",
];

/** The cuts between two of the above, no sheet's own: a breath's quarters, then each named for the one it follows. */
export const FINE_POSES: readonly FoePose[] = [
  "idle01",
  "idle12",
  "idle23",
  "idle30",
  "ready3",
  "draw2",
  "coil2",
  "swing2",
  "gather2",
  "uncurl2",
  "steady2",
];

/** Whether a fighter has some of those, whichever of them its species does without (scripts/battle_cuts/ LEFT_OUT): it goes on moving where one with none is held in a picture. */
export const hasFine = (has: (pose: FoePose) => boolean): boolean => FINE_POSES.some(has);

/** Two drawn between one of the above and the next of a blow, by the first's name (dash: between draw and push): a gap or two a species. */
export const DRAWN_POSES: readonly FoePose[] = [
  "drawA",
  "drawB",
  "dashA",
  "dashB",
  "coilA",
  "coilB",
  "pushA",
  "pushB",
  "lungeA",
  "lungeB",
  "swingA",
  "swingB",
  "attackA",
  "attackB",
  "followA",
  "followB",
  "recoverA",
  "recoverB",
];

/** The frames a battle sheet may have besides its plain "idle": a texture and a body each, where it has them (sheets.ts). */
export const SHEET_POSES: readonly FoePose[] = ["idle2", "charge", "attack", "hurt", "rage", ...MOVE_POSES, ...BETWEEN_POSES];

/**
 * A posed species (its EnemyDef texture): the poses it is drawn in and,
 * `blow`, where a blow's lunge (BattleScene enemyLunge) brings its attack
 * pose on (blowPoses). A new one is a row in POSED_FOES and its two textures
 * a pose (above); a pose left out of `poses`, or not baked, is never asked
 * for and the foe keeps its plain picture then.
 * - idle2: the breathing's other half (BattleScene's idleBob), another
 *   drawing of the body at rest: the plain picture as the body rises, this
 *   as it sinks back. Not drawn wider: the KING SLIME's sits two rows (of
 *   96) lower and drawn in, its middle rows 4-11% narrower; the TROLL
 *   KING's differs from its crown (a row higher) to its chest only. None
 *   under the OS's reduced motion, which stops the breathing.
 * - charge: wound up for a CHG strike (bossTell) until it lunges
 *   (bossStrike), and drawing itself up for a blast (foeRear); a "contact"
 *   blow's draw-back and dash too, and a "leap" blow's draw-back. That last
 *   use is all most ordinary species have for it (none of them blasts, and
 *   only the YETI and the SALAMANDER wind up a CHG: battleRules
 *   BOSS_TELLS), so one drawn in it is given such a blow.
 * - attack: a blow's (enemyLunge, at its `blow`) through its freeze on
 *   contact, a blast's throw (foeRear), each till the body leaves it
 *   (letGoOnMove); the walk home is in the plain picture.
 * - hurt: a moment as its HP drops (FOE_HURT_MS), whatever dealt it.
 * - rage: its enrage's one heartbeat (statusFx "rage", baked off this pose).
 *   A boss's or a giant's alone: nothing else enrages, so an ordinary
 *   species leaves it out though its sheet has the frame.
 * A 4x3 sheet's own (MOVE_POSES) are not listed here: posesDrawn adds those
 * that are baked, and `blow` then says nothing (blowPoses).
 */
export interface PosedFoe {
  readonly poses: readonly FoePose[];
  /**
   * - "dash" (the default): attack from the dash on, the body thrown at the
   *   hero the blow itself (the KING SLIME's pounce, its stretch);
   * - "contact": attack from the contact, the draw-back and the dash in
   *   charge: a weapon raised overhead as it rears and runs in, brought down
   *   as it lands (the TROLL KING's club: down from the dash on, it would
   *   slide in already swung);
   * - "leap": charge for the draw-back alone, attack from the dash on: a body
   *   gathered as it rears and thrown as it goes (the SLIME's squash, then
   *   its stretch).
   */
  readonly blow?: "dash" | "contact" | "leap";
}

export const POSED_FOES: Readonly<Record<string, PosedFoe>> = {
  king: { poses: ["idle2", "charge", "attack", "hurt", "rage"] },
  troll: { poses: ["idle2", "charge", "attack", "hurt", "rage"], blow: "contact" },
  // its fist drawn back as it runs in, thrown as it lands
  mossGolem: { poses: ["idle2", "charge", "attack", "hurt", "rage"], blow: "contact" },
  flameDrake: { poses: ["idle2", "charge", "attack", "hurt", "rage"] },
  // its twin in ice, the same punch: its fist back as it runs in, thrown as it lands
  iceGolem: { poses: ["idle2", "charge", "attack", "hurt", "rage"], blow: "contact" },
  // flat on the ground as it draws back, long and thrown forward as it goes
  slime: { poses: ["idle2", "charge", "attack", "hurt"], blow: "leap" },
  // its club over its head as it runs in, brought down as it lands
  goblin: { poses: ["idle2", "charge", "attack", "hurt"], blow: "contact" },
  // the GOBLIN's jackpot twin: its club over its head as it runs in, swung low in front as it lands
  cursedGoblin: { poses: ["idle2", "charge", "attack", "hurt"], blow: "contact" },
  // its wings thrown up as it draws back, folded behind it as it dives in jaws first
  bat: { poses: ["idle2", "charge", "attack", "hurt"], blow: "leap" },
  // drawn up with its wings high as it draws back, flat and jaws first as it darts in
  wasp: { poses: ["idle2", "charge", "attack", "hurt"], blow: "leap" },
  // the WASP's jackpot twin in steel, its draw-back and its dart
  silverWasp: { poses: ["idle2", "charge", "attack", "hurt"], blow: "leap" },
  // crouched low as it draws back, leaping jaws first as it goes
  wolf: { poses: ["idle2", "charge", "attack", "hurt"], blow: "leap" },
  // its front legs raised as it draws back, pouncing fangs first as it goes
  spider: { poses: ["idle2", "charge", "attack", "hurt"], blow: "leap" },
  // its club over its head as it runs in, swung down in front as it lands
  orc: { poses: ["idle2", "charge", "attack", "hurt"], blow: "contact" },
  // shrunk small and bright as it draws back, a tongue of flame as it darts in
  wisp: { poses: ["idle2", "charge", "attack", "hurt"], blow: "leap" },
  // its wings swept back as it draws back, beating forward as it darts in
  frostMoth: { poses: ["idle2", "charge", "attack", "hurt"], blow: "leap" },
  // the FROST MOTH's jackpot twin, its wings swept back and its dart
  auroraMoth: { poses: ["idle2", "charge", "attack", "hurt"], blow: "leap" },
  // its arms and wings up as it draws back, swooping claws first as it goes
  fireImp: { poses: ["idle2", "charge", "attack", "hurt"], blow: "leap" },
  // the FIRE IMP's jackpot twin: its fists up as it draws back, swooping claws first as it goes
  gildedImp: { poses: ["idle2", "charge", "attack", "hurt"], blow: "leap" },
  // the SLIME's jackpot twin, its squash and its stretch
  goldSlime: { poses: ["idle2", "charge", "attack", "hurt"], blow: "leap" },
  // its twin in lava, the same squash and stretch, its lunge a streak of flame
  magmaSlime: { poses: ["idle2", "charge", "attack", "hurt"], blow: "leap" },
  // both fists over its head as it runs in (and for its MAUL's wind-up), its punch as it lands
  yeti: { poses: ["idle2", "charge", "attack", "hurt"], blow: "contact" },
  // reared up as it draws back (and for its FLAME SPIT's wind-up), lunging jaws first as it goes
  salamander: { poses: ["idle2", "charge", "attack", "hurt"], blow: "leap" },
};

/**
 * The poses `kind` is worn in, of those `baked`: its row's (POSED_FOES) and
 * its 4x3 sheet's own. With all four of a breath's drawn, "idle" is one too,
 * its plain picture: that one is then a cell of its breath like the others
 * (breathOf) and no longer what it wears with nothing on.
 */
export function posesDrawn(kind: string, baked: (pose: FoePose) => boolean): FoePose[] {
  const row = POSED_FOES[kind];
  if (!row) return [];
  const poses = [...row.poses, ...MOVE_POSES, ...BETWEEN_POSES, ...FINE_POSES, ...DRAWN_POSES].filter(baked);
  return (["idle1", "idle2", "idle3"] as const).every((p) => poses.includes(p)) ? ["idle", ...poses] : poses;
}

/**
 * The poses a blow's lunge (BattleScene enemyLunge) holds `kind` in: from
 * its cue (the PARRY's: the draw-back; null, whatever it wears already, its
 * plain picture or a CHG's wind-up), through its dash, from its contact to
 * the end of its freeze, and as it starts home (`home`; null: its plain
 * picture at once). Swapped at the cue, the hint and its sound, a raised club
 * or a gathered body tells no sooner than they do. One drawn on its way
 * (`has`, a 4x3 sheet's lunge) has a frame for each, whatever its `blow`.
 */
export function blowPoses(
  kind: string,
  has: (pose: FoePose) => boolean = () => false,
): { cue: FoePose | null; dash: FoePose; contact: FoePose; home: FoePose | null } {
  if (has("lunge") && has("charge") && has("attack"))
    return { cue: "charge", dash: "lunge", contact: "attack", home: has("recover") ? "recover" : null };
  const blow = POSED_FOES[kind]?.blow;
  if (blow === "contact") return { cue: "charge", dash: "charge", contact: "attack", home: null };
  if (blow === "leap") return { cue: "charge", dash: "attack", contact: "attack", home: null };
  return { cue: null, dash: "attack", contact: "attack", home: null };
}

/** Poses worn one after another: each till its share of a beat (0..1), or of a breath, is gone. */
export type Cells = readonly (readonly [till: number, pose: FoePose])[];

/** The cell of `cells` at `p` of their beat, the last one from its end on. */
export const cellAt = <T>(cells: readonly (readonly [till: number, cell: T])[], p: number): T =>
  (cells.find(([till]) => p < till) ?? cells[cells.length - 1])[1];

/** Those of `cells` that are drawn (`has`), a missing one's time the next one's, the last one's the one before. Never none: `cells` as they are, then. */
export function cellsOf<T>(
  cells: readonly (readonly [till: number, pose: T])[],
  has: (pose: T) => boolean,
): readonly (readonly [till: number, pose: T])[] {
  const drawn = cells.filter(([, pose]) => has(pose));
  if (drawn.length === 0) return cells;
  return drawn.map(([till, pose], i) => [i === drawn.length - 1 ? cells[cells.length - 1][0] : till, pose]);
}

/**
 * How far through its way home the pose a blow starts it in (blowPoses
 * `home`) is let go: with the freeze's last frames 7-8 of it at 1x, 4-5 at
 * BATTLE SPEED 2. With the drawings between, further: three of them share it.
 */
export const RECOVER_SHARE = 0.55;
const SETTLE_SHARE = 0.8;

/** A blow's poses beat by beat: over its cue, its dash and its way home (null as in blowPoses), and on its contact, held. */
export interface BlowCells {
  readonly cue: Cells | null;
  readonly dash: Cells;
  readonly contact: FoePose;
  readonly home: Cells | null;
}

// two frames of the PARRY's cue at least for each of them
const windUp = (has: (pose: FoePose) => boolean): Cells =>
  cellsOf(
    has("drawA")
      ? [
          [0.25, "draw"],
          [0.5, "drawA"],
          [0.75, "drawB"],
          [1, "coil"],
        ]
      : has("draw2")
        ? [
            [0.24, "draw"],
            [0.48, "draw2"],
            [0.74, "charge"],
            [1, "coil"],
          ]
        : [
            [0.4, "draw"],
            [0.75, "charge"],
            [1, "coil"],
          ],
    has,
  );

/** Whether a foe in `pose` is wound up already (a CHG's), not to be drawn back anew. */
export const isWound = (pose: FoePose | null): pose is FoePose => pose === "charge" || pose === "coil" || pose === "coil2";

const WINDING: readonly FoePose[] = ["draw", "drawA", "drawB", "draw2"];

/** `cue` of one already wound up in `at` (a CHG's strike): not drawn back anew. */
export function woundUp(cue: Cells, at: FoePose): Cells {
  const on = cue.filter(([, pose]) => !WINDING.includes(pose));
  return on.length > 0 ? on : [[1, at]];
}

// a dash with some of it drawn: six cells of FOE_DASH_MS at the most. The first
// is on a frame before the dash's clock starts, so it has less of it, and the
// rest their two frames and a little: at two to the ms one in three was seen
// for one (playtest, 2026-12-28).
const DASH_FIRST = 0.125;
const DASH: readonly FoePose[] = [
  "dashA",
  "dashB",
  "coilA",
  "coilB",
  "push",
  "pushA",
  "pushB",
  "lunge",
  "lungeA",
  "lungeB",
  "swing",
  "swingA",
  "swingB",
  "swing2",
];
// a way home with some of it drawn: five cells. The first is on only once the
// body has left (BattleScene POSE_MOVE_PX), so it has more of it.
const HOME_FIRST = 0.21;
const HOME: readonly FoePose[] = ["attackA", "attackB", "follow", "followA", "followB", "recover", "recoverA", "recoverB", "settle"];
/** Those of `beat` it has, the first till `first` and the last till `end`, the rest a like share each; null with none of a generator's. */
function drawnBeat(beat: readonly FoePose[], first: number, end: number, has: (pose: FoePose) => boolean): Cells | null {
  if (!beat.some((pose) => DRAWN_POSES.includes(pose) && has(pose))) return null;
  const cells = beat.filter(has);
  return cells.map((pose, i) => [first + ((end - first) * i) / (cells.length - 1), pose]);
}

/**
 * blowPoses in cells: each beat's pose, with the drawings that go between
 * where the species has them (BETWEEN_POSES). Shares of the beat's time: the
 * dash gathers speed (BattleScene dashEase), so its last quarter, the swing,
 * is a third of its ground.
 */
export function blowCells(kind: string, has: (pose: FoePose) => boolean = () => false): BlowCells {
  const { cue, dash, contact, home } = blowPoses(kind, has);
  if (dash !== "lunge") return { cue: cue && [[1, cue]], dash: [[1, dash]], contact, home: home && [[RECOVER_SHARE, home]] };
  const settles = has("settle");
  return {
    // one whose wind-up is its CHG's word (a "dash" blow) only sets off for
    // it here: at the wind-up itself, every blow would read as a CHG's
    cue: POSED_FOES[kind]?.blow || !has("draw") ? windUp(has) : [[1, "draw"]],
    dash:
      drawnBeat(DASH, DASH_FIRST, 1, has) ??
      cellsOf(
        has("swing2")
          ? [
              [0.3, "push"],
              [0.6, "lunge"],
              [0.81, "swing"],
              [1, "swing2"],
            ]
          : [
              [0.35, "push"],
              [0.75, "lunge"],
              [1, "swing"],
            ],
        has,
      ),
    contact,
    home:
      home &&
      (drawnBeat(HOME, HOME_FIRST, SETTLE_SHARE, has) ??
        cellsOf(
          [
            [settles ? 0.25 : 0.15, "follow"],
            [settles ? 0.52 : RECOVER_SHARE, "recover"],
            [settles ? SETTLE_SHARE : RECOVER_SHARE, "settle"],
          ],
          has,
        )),
  };
}

// a rocking's cells, each as long as the next, round and round
const rocked = (ms: number, round: number, cells: readonly FoePose[]): FoePose =>
  cells[Math.floor((ms / round) * cells.length) % cells.length];

/** A CHG's wind-up `ms` after it began: drawn back once, then rocking on the end of it till it strikes. */
export function windUpCell(ms: number, has: (pose: FoePose) => boolean): FoePose {
  if (ms < 2 * DRAW_MS && has("drawA")) return DRAWING[Math.floor(ms / (DRAW_MS / 2))];
  if (ms < DRAW_MS && has("draw")) return "draw";
  const drawn = DRAW_MS + (has("draw2") ? DRAW_MS : 0);
  if (ms < drawn) return has("draw2") ? "draw2" : "charge";
  if (!has("coil")) return "charge";
  return rocked(ms - drawn, COIL_ROUND_MS, has("coil2") ? ["charge", "coil2", "coil", "coil2"] : ["charge", "coil"]);
}
const DRAW_MS = 90;
const DRAWING: readonly FoePose[] = ["draw", "drawA", "drawB", "draw2"];
const COIL_ROUND_MS = 520;

/** A moment's pose (`flash`) `p` of the way through it: a hurt thrown on as far as it goes, a reel nearly upright. */
export function flashCell(flash: FoePose, p: number, has: (pose: FoePose) => boolean): FoePose {
  if (flash === "hurt" && p >= 0.5 && has("flung")) return "flung";
  if (flash !== "reel" || !has("steady")) return flash;
  if (!has("steady2")) return p >= 0.55 ? "steady" : flash;
  return p >= 0.72 ? "steady2" : p >= 0.42 ? "steady" : flash;
}

/** Whether `pose` is one it comes upright in from a hurt. */
export const isReeling = (pose: FoePose | null): boolean => pose === "reel" || pose === "steady" || pose === "steady2";

/** A foe about to strike (its tell, battleIdle foeTell), `ms` since it got set on the hero for it: bouncing on its toes, down and up again in `round` ms (a flier's, its wings': beatOf). */
export const readyCell = (ms: number, has: (pose: FoePose) => boolean, round = has("ready3") ? READY_FINE_MS : READY_MS): FoePose =>
  has("ready2") ? rocked(ms, round, has("ready3") ? ["ready", "ready3", "ready2", "ready3"] : ["ready", "ready2"]) : "ready";
const READY_MS = 420;
// eight frames a cell: at 420 their 105ms went by in 6 and 7 by turns
const READY_FINE_MS = 533;

/** Whether `pose` is one it is set on the hero in. */
export const isSet = (pose: FoePose | null): boolean => pose === "ready" || pose === "ready2" || pose === "ready3";

/**
 * A foe gathered after a blow of its own, `ms` since it was and `out` of its
 * breath out there gone (0..1): panting, then standing up. It sinks into no
 * new pant from what it has on (`worn`) with that so near: one a frame long
 * read as a twitch.
 */
export function gatherCell(ms: number, out: number, has: (pose: FoePose) => boolean, worn: FoePose | null = null): FoePose {
  if (has("uncurl2") && out >= UNCURL_LAST) return "uncurl2";
  if (has("uncurl") && out >= (has("uncurl2") ? UNCURL_FIRST : UNCURL_FROM)) return "uncurl";
  if (!has("gather2")) return "gather";
  return worn === "gather2" && out >= PANT_LAST ? worn : rocked(ms, PANT_MS, ["gather", "gather2"]);
}
const PANT_MS = 340;
const PANT_LAST = 0.4;
const UNCURL_FROM = 0.72;
const [UNCURL_FIRST, UNCURL_LAST] = [0.6, 0.82];

/** Whether `pose` is one it is gathered in. */
export const isGathered = (pose: FoePose | null): boolean => pose === "gather" || pose === "gather2";

/** ...or standing up out of it. */
export const isUncurling = (pose: FoePose | null): boolean => pose === "uncurl" || pose === "uncurl2";

/** How long a foe's eyes are shut, and how long between, from and to (as the standing NPCs', npcSheets.ts). */
export const FOE_BLINK_MS = 130;
export const FOE_BLINK_GAP_MS: readonly [number, number] = [2500, 6000];

/**
 * A companion's blow in the poses its species strikes in as a foe
 * (blowCells). It draws back in its wind-up whatever its `blow`: a foe such
 * as the KING SLIME keeps that for a CHG, so that it reads as one, and a
 * companion has none.
 */
export function petCells(kind: string, has: (pose: FoePose) => boolean): BlowCells & { readonly cue: Cells } {
  return { ...blowCells(kind, has), cue: windUp(has) };
}

/**
 * A companion's poses' scale over the battle texture's. Every map sheet
 * (scripts/pack-sheets.py MAPS) is packed to stand near half as tall as its
 * battle's: its side, which a companion rests in, within 8% of that for all
 * that stand on legs or a foot. The TROLL KING's battle sheet alone is packed
 * smaller than the rest (TROLL_BATTLE there), so its poses are halved by less.
 */
const PET_HALF = 1 / 2;
const PET_SCALE: Readonly<Record<string, number>> = { troll: 5 / 16 / (20 / 37) };

/** A packed sheet's cell and the empty rows under its feet (sheets.json). */
export interface SheetCell {
  readonly cell: readonly number[];
  readonly foot: number;
}

/** Where a companion's pose is drawn on its own canvas, centred on the map picture's middle and on its foot line. */
export interface PetCell {
  readonly w: number;
  readonly h: number;
  readonly x: number;
  readonly y: number;
  readonly drawnW: number;
  readonly drawnH: number;
}

/** How far under its cell's middle a picture's own is, between the top and the bottom of what is drawn. */
export function middleOf({ data, w, h }: Texels): number {
  const drawn = (y: number): boolean => {
    for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3] >= 128) return true;
    return false;
  };
  let [top, bottom] = [0, h];
  while (top < h && !drawn(top)) top++;
  while (bottom > top && !drawn(bottom - 1)) bottom--;
  return (top + bottom - h) / 2;
}

/**
 * The cell of `kind`'s poses as a companion, off its battle sheet's and its
 * map sheet's: on the map picture's foot line, but for a flier's. The lowest
 * of that is a wing or a leg, not where it stands, and its side hangs higher
 * over it than its battle's pictures do: on the line its eyes fell as its blow
 * began, the AURORA MOTH's 13px, the wasps', the FROST MOTH's and the NIGHT
 * WISP's 4-7. It has `hung` instead, the `middleOf` its map picture and its
 * `charge` (the one picture of a blow that is always there), and those two
 * are drawn one over the other: 2.5px at most, for all six.
 */
export function petCell(kind: string, battle: SheetCell, map: SheetCell, hung?: readonly [map: number, charge: number]): PetCell {
  const k = PET_SCALE[kind] ?? PET_HALF;
  const [drawnW, drawnH] = [battle.cell[0] * k, battle.cell[1] * k];
  // from where the map picture's middle is down to where the pose's is to be
  const drop = hung ? Math.round(hung[0] - hung[1] * k) : map.cell[1] / 2 - map.foot - (battle.cell[1] / 2 - battle.foot) * k;
  // a whole and even side, so its middle is the sprite's origin between two texels
  const w = 2 * Math.ceil(drawnW / 2);
  const h = 2 * Math.ceil(drawnH / 2 + Math.abs(drop));
  return { w, h, x: (w - drawnW) / 2, y: (h - drawnH) / 2 + drop, drawnW, drawnH };
}

/** The poses worn only on the way to the hero and back, never where the foe stands (BattleScene speakerBody). */
export const AWAY_POSES: ReadonlySet<FoePose> = new Set<FoePose>([
  "dashA",
  "dashB",
  "coilA",
  "coilB",
  "push",
  "pushA",
  "pushB",
  "lunge",
  "lungeA",
  "lungeB",
  "swing",
  "swingA",
  "swingB",
  "swing2",
  "attack",
  "attackA",
  "attackB",
  "follow",
  "followA",
  "followB",
  "recover",
  "recoverA",
  "recoverB",
  "settle",
]);

const HD_POSE = "@hd-";
const BODY_POSE = "@body-";

/** The battle texture of `base`'s `pose` (a FoePose, or the sheet hero's frame). */
export const poseTexture = (base: string, pose: string): string => `${base}${HD_POSE}${pose}`;

/** ...and the grid its body is read from. */
export const poseBody = (base: string, pose: string): string => `${base}${BODY_POSE}${pose}`;

/** The body grid of a pose's battle texture ("<base>@hd-<pose>"), or null for any other key. */
export function poseSourceOf(key: string): string | null {
  const at = key.lastIndexOf(HD_POSE);
  if (at <= 0) return null;
  return `${key.slice(0, at)}${BODY_POSE}${key.slice(at + HD_POSE.length)}`;
}

// A moment's pose (BattleScene's flash) cut short by another only if that
// one ranks as high: a hit landing in the enrage's heartbeat (a COUNTER, a
// DOT) would take its roar away
// (and any over a reel, which only ever follows a hurt)
const FLASH_RANK: Readonly<Partial<Record<FoePose, number>>> = { hurt: 1, rage: 2 };

/** Whether a moment's `next` pose takes over from `now`'s, still on. */
export const flashTakes = (next: FoePose, now: FoePose | null): boolean =>
  now === null || (FLASH_RANK[next] ?? 0) >= (FLASH_RANK[now] ?? 0);

/**
 * What a foe is doing that a pose shows: `held`, its action's own (a
 * wind-up, a dash: set and let go by the action); `flash`, a moment's (hurt,
 * rage) while it lasts; `charging`, wound up for a CHG strike (Foe
 * charging); `rest`, what it wears standing there: its breath's fall (idle2,
 * breathShows) or, with four drawn, the cell its breath is at (breathWorn),
 * or itself gathered after an action.
 */
export interface PoseState {
  held: FoePose | null;
  flash: FoePose | null;
  charging: boolean;
  rest: FoePose | null;
}

/** How long before its breath turns to the fall a foe coming off another pose goes to idle2 (breathShows). */
export const BREATH_AHEAD_MS = 100;

/**
 * Whether its breath's idle2 is on (PoseState rest), for one with those two
 * pictures of a breath alone, `worn` the pose it wears (null: its plain
 * picture): through the breath's fall (`out`), put on
 * only as the breath turns to it (`turn`) and kept while worn. Come to
 * mid-fall (a hurt run out, a hold let go, a sheet gone, the breath held
 * through an action and given back), it showed for what was left of the
 * fall: a frame or two at worst, between two other pictures, or the whole
 * walk home. And off another pose (a hurt run out) `toTurn` ms before that
 * turn (null: not rising, or held), within BREATH_AHEAD_MS, it goes on then
 * and is kept to the turn: the plain picture showed for the frame or two
 * between (QA). Only so: a lead the plain picture also took would only
 * move that frame or two to its start. A rising bob so near its top moves
 * under a tenth of a pixel more.
 */
export function breathShows(out: boolean, turn: boolean, worn: FoePose | null, toTurn: number | null): boolean {
  if (out) return turn || worn === "idle2";
  return worn !== null && toTurn !== null && toTurn <= BREATH_AHEAD_MS;
}

/** The poses of a foe just standing there, one of which another may wait for (BattleScene syncPose). */
const REST_POSES: ReadonlySet<FoePose | null> = new Set<FoePose | null>([
  null,
  "idle",
  "idle1",
  "idle2",
  "idle3",
  "idle01",
  "idle12",
  "idle23",
  "idle30",
  "blink",
  "gather",
  "gather2",
  "uncurl",
  "uncurl2",
  "ready",
  "ready2",
  "ready3",
]);
export const atRest = (pose: FoePose | null): boolean => REST_POSES.has(pose);

/**
 * Whether two of those are steps of one movement (a breath and standing up
 * into it, a bounce, its panting): so near that the next one shows for a frame or
 * two before a cue or a hurt without a jump.
 */
export function inStep(a: FoePose | null, b: FoePose | null): boolean {
  const move = (pose: FoePose | null): number => (isSet(pose) ? 1 : isGathered(pose) ? 2 : 0);
  return atRest(a) && atRest(b) && move(a) === move(b);
}

/** A breath in cells, 0 at the bottom of its bob, half at its top. */
export type Breath = Cells;

const QUARTERS: readonly FoePose[] = ["idle01", "idle12", "idle23", "idle30"];
const EIGHTHS: Breath = [
  [0.09, "idle2"],
  [0.2, "idle23"],
  [0.3, "idle3"],
  [0.41, "idle30"],
  [0.59, "idle"],
  [0.7, "idle01"],
  [0.8, "idle1"],
  [0.91, "idle12"],
  [1, "idle2"],
];

/**
 * The four cells of a breath (a 4x3 sheet's) over the bob they are breathed
 * with (BattleScene idleBob): the body drawn tallest while the bob is up and
 * lowest while it is down, a third of the bob each, so the two add up, and
 * the half-way ones as it passes between, a sixth each: the bob's own ease,
 * slow at its turns and quick between them.
 * `tall`, a pose's height: an idle3 drawn as tall as the idle is no half way
 * (the GOBLIN's, 104px both over an idle2 of 94, went up 10px in a frame
 * once a breath), so the rise passes the fall's half way (98) instead and
 * the idle3 opens the top.
 * With the quarters between them drawn (`has`, FINE_POSES), eight, the turns
 * at the top and the bottom kept longest.
 */
export function breathOf(tall: (pose: FoePose) => number, has: (pose: FoePose) => boolean = () => false): Breath {
  if (QUARTERS.every(has)) return EIGHTHS;
  const [third, half] = [1 / 3, 1 / 2];
  const rise: Breath =
    tall("idle3") === tall("idle")
      ? [
          [third, "idle1"],
          [half, "idle3"],
        ]
      : [[third, "idle3"]];
  return [[1 / 6, "idle2"], ...rise, [2 / 3, "idle"], [5 / 6, "idle1"], [1, "idle2"]];
}

/**
 * The four cells of one that beats by itself where it stands, its wings or
 * its flame (battleBends.ts BEATS), a quarter of a beat each, over time and
 * not the bob: up, level, down, level, or a 4x3 sheet's own four in a row
 * (`drawn`). With the two half ways between those three drawn (`has`), eight,
 * the ends of the stroke kept longest: in frames of 60Hz 3 and 2 of a BAT's
 * 300ms round, 2 and 1-2 of a WASP's 200.
 */
export function beatOf(drawn: boolean, has: (pose: FoePose) => boolean = () => false): Breath {
  const quarters = (poses: readonly FoePose[]): Breath => poses.map((pose, i) => [(i + 1) / 4, pose]);
  if (drawn) return quarters(["idle", "idle1", "idle2", "idle3"]);
  if (!has("idle01") || !has("idle30")) return quarters(["idle3", "idle", "idle1", "idle"]);
  const stroke: readonly FoePose[] = ["idle30", "idle", "idle01"];
  return [
    [1 / 6, "idle3"],
    ...stroke.map((pose, i): readonly [number, FoePose] => [1 / 6 + (i + 1) / 9, pose]),
    [2 / 3, "idle1"],
    ...[...stroke].reverse().map((pose, i): readonly [number, FoePose] => [2 / 3 + (i + 1) / 9, pose]),
  ];
}

/** The cell of `breath` at `p` of it (0..1, and round again). */
export const breathAt = <T>(breath: readonly (readonly [till: number, cell: T])[], p: number): T => cellAt(breath, p - Math.floor(p));

/**
 * The cell of its breath a foe wears, `worn` what it wears now, `now` the
 * cell its breath is at and `soon` the one BREATH_AHEAD_MS on: the breath's
 * as it turns to it; and come back to from another pose (a hurt run out, the
 * way home, a sheet gone), the one it is about to turn to at once, kept till
 * the breath is there, so none shows for a frame or two between two others.
 */
export const breathWorn = <T>(worn: T | null, now: T, soon: T): T => (worn !== null && (worn === now || worn === soon) ? worn : soon);

/**
 * The pose a foe wears now, the first of its action's, a moment's, the
 * wind-up's and its rest's that it has (`has`); null for its plain
 * picture. A hit's flinch shows over a wind-up and the wind-up comes back
 * after it, so the CHG still reads for what it is.
 */
export function poseNow(s: PoseState, has: (pose: FoePose) => boolean): FoePose | null {
  for (const pose of [s.held, s.flash, s.charging ? "charge" : null, s.rest] as const) if (pose && has(pose)) return pose;
  return null;
}
