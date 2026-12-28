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
// What neither sheet draws of the two (but the blink) is bent out of what they
// do, over the battle's first second (battleBends.ts, sheets.ts bakeCuts): a
// species of the first layout moves in all of them too, and a sheet that
// comes later takes their place cell by cell.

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
  | "blink";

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
  const poses = [...row.poses, ...MOVE_POSES, ...BETWEEN_POSES].filter(baked);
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

const WIND_UP: Cells = [
  [0.4, "draw"],
  [0.75, "charge"],
  [1, "coil"],
];

/** `cue` of one already wound up in `at` (a CHG's strike): not drawn back anew. */
export function woundUp(cue: Cells, at: FoePose): Cells {
  const on = cue.filter(([, pose]) => pose !== "draw");
  return on.length > 0 ? on : [[1, at]];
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
    cue: POSED_FOES[kind]?.blow || !has("draw") ? cellsOf(WIND_UP, has) : [[1, "draw"]],
    dash: cellsOf(
      [
        [0.35, "push"],
        [0.75, "lunge"],
        [1, "swing"],
      ],
      has,
    ),
    contact,
    home:
      home &&
      cellsOf(
        [
          [settles ? 0.25 : 0.15, "follow"],
          [settles ? 0.52 : RECOVER_SHARE, "recover"],
          [settles ? SETTLE_SHARE : RECOVER_SHARE, "settle"],
        ],
        has,
      ),
  };
}

/** A CHG's wind-up `ms` after it began: drawn back once, then rocking on the end of it till it strikes. */
export function windUpCell(ms: number, has: (pose: FoePose) => boolean): FoePose {
  if (ms < DRAW_MS && has("draw")) return "draw";
  return has("coil") && Math.floor((ms - DRAW_MS) / COIL_MS) % 2 === 1 ? "coil" : "charge";
}
const DRAW_MS = 90;
const COIL_MS = 260;

/** A moment's pose (`flash`) `p` of the way through it: a hurt thrown on as far as it goes, a reel nearly upright. */
export function flashCell(flash: FoePose, p: number, has: (pose: FoePose) => boolean): FoePose {
  if (flash === "hurt" && p >= 0.5 && has("flung")) return "flung";
  if (flash === "reel" && p >= 0.55 && has("steady")) return "steady";
  return flash;
}

/** A foe about to strike (its tell, battleIdle foeTell), `ms` since it got set on the hero for it: bouncing on its toes, `each` ms a cell (a flier's, its wings': beatOf). */
export const readyCell = (ms: number, has: (pose: FoePose) => boolean, each = READY_MS): FoePose =>
  has("ready2") && Math.floor(ms / each) % 2 === 1 ? "ready2" : "ready";
const READY_MS = 210;

/** How far through its breath out after a blow a foe gathered (gather) starts to stand up. */
export const UNCURL_FROM = 0.72;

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
  return { ...blowCells(kind, has), cue: cellsOf(WIND_UP, has) };
}

/**
 * The map picture's scale over the battle texture's. The map's sheet is the
 * battle's packed again at half the size (sheetMonsters.ts), so for most of
 * the 23 species the plain battle picture at half size is the map picture:
 * as many texels, within a texel in height and in where its middle is,
 * measured. A species with a map sheet of its own (scripts/pack-sheets.py MAPS)
 * is packed near the height of that half. The TROLL KING's battle sheet alone
 * is packed smaller (TROLL_BATTLE there, 20/37 where its map's is 5/16), so its
 * poses are halved by less.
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

/** The cell of `kind`'s poses as a companion, off its battle sheet's and its map sheet's. */
export function petCell(kind: string, battle: SheetCell, map: SheetCell): PetCell {
  const k = PET_SCALE[kind] ?? PET_HALF;
  const [drawnW, drawnH] = [battle.cell[0] * k, battle.cell[1] * k];
  // from the middle down to the line it stands on, as drawn and as it is to be
  const drop = map.cell[1] / 2 - map.foot - (battle.cell[1] / 2 - battle.foot) * k;
  // a whole and even side, so its middle is the sprite's origin between two texels
  const w = 2 * Math.ceil(drawnW / 2);
  const h = 2 * Math.ceil(drawnH / 2 + Math.abs(drop));
  return { w, h, x: (w - drawnW) / 2, y: (h - drawnH) / 2 + drop, drawnW, drawnH };
}

/** The poses worn only on the way to the hero and back, never where the foe stands (BattleScene speakerBody). */
export const AWAY_POSES: ReadonlySet<FoePose> = new Set<FoePose>(["push", "lunge", "swing", "attack", "follow", "recover", "settle"]);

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
  "blink",
  "gather",
  "uncurl",
  "ready",
  "ready2",
]);
export const atRest = (pose: FoePose | null): boolean => REST_POSES.has(pose);

/** A breath in cells, 0 at the bottom of its bob, half at its top. */
export type Breath = Cells;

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
 */
export function breathOf(tall: (pose: FoePose) => number): Breath {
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
 * (`drawn`).
 */
export const beatOf = (drawn: boolean): Breath =>
  (drawn ? (["idle", "idle1", "idle2", "idle3"] as const) : (["idle3", "idle", "idle1", "idle"] as const)).map((pose, i) => [
    (i + 1) / 4,
    pose,
  ]);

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
