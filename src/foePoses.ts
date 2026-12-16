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

export type FoePose = "idle2" | "charge" | "attack" | "hurt" | "rage";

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
 * The poses a blow's lunge (BattleScene enemyLunge) holds `kind` in: from
 * its cue (the PARRY's: the draw-back; null, whatever it wears already, its
 * plain picture or a CHG's wind-up), through its dash, and from its contact
 * to the end of its freeze. Swapped at the cue, the hint and its sound, a
 * raised club or a gathered body tells no sooner than they do.
 */
export function blowPoses(kind: string): { cue: FoePose | null; dash: FoePose; contact: FoePose } {
  const blow = POSED_FOES[kind]?.blow;
  if (blow === "contact") return { cue: "charge", dash: "charge", contact: "attack" };
  if (blow === "leap") return { cue: "charge", dash: "attack", contact: "attack" };
  return { cue: null, dash: "attack", contact: "attack" };
}

const HD_POSE = "@hd-";
const BODY_POSE = "@body-";

/** The battle texture of `base`'s `pose`. */
export const poseTexture = (base: string, pose: FoePose): string => `${base}${HD_POSE}${pose}`;

/** ...and the grid its body is read from. */
export const poseBody = (base: string, pose: FoePose): string => `${base}${BODY_POSE}${pose}`;

/** The body grid of a pose's battle texture ("<base>@hd-<pose>"), or null for any other key. */
export function poseSourceOf(key: string): string | null {
  const at = key.lastIndexOf(HD_POSE);
  if (at <= 0) return null;
  return `${key.slice(0, at)}${BODY_POSE}${key.slice(at + HD_POSE.length)}`;
}

// A moment's pose (BattleScene's flash) cut short by another only if that
// one ranks as high: a hit landing in the enrage's heartbeat (a COUNTER, a
// DOT) would take its roar away
const FLASH_RANK: Readonly<Partial<Record<FoePose, number>>> = { hurt: 1, rage: 2 };

/** Whether a moment's `next` pose takes over from `now`'s, still on. */
export const flashTakes = (next: FoePose, now: FoePose | null): boolean =>
  now === null || (FLASH_RANK[next] ?? 0) >= (FLASH_RANK[now] ?? 0);

/**
 * What a foe is doing that a pose shows: `held`, its action's own (a
 * wind-up, a dash: set and let go by the action); `flash`, a moment's (hurt,
 * rage) while it lasts; `charging`, wound up for a CHG strike (Foe
 * charging); `breathOut`, the breathing's fall (idle2).
 */
export interface PoseState {
  held: FoePose | null;
  flash: FoePose | null;
  charging: boolean;
  breathOut: boolean;
}

/** How long before its breath turns to the fall a foe coming off another pose goes to idle2 (breathShows). */
export const BREATH_AHEAD_MS = 100;

/**
 * Whether its breath's idle2 is on (PoseState breathOut), `worn` the pose it
 * wears (null: its plain picture): through the breath's fall (`out`), put on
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

/**
 * The pose a foe wears now, the first of its action's, a moment's, the
 * wind-up's and the breath's that it has (`has`); null for its plain
 * picture. A hit's flinch shows over a wind-up and the wind-up comes back
 * after it, so the CHG still reads for what it is.
 */
export function poseNow(s: PoseState, has: (pose: FoePose) => boolean): FoePose | null {
  for (const pose of [s.held, s.flash, s.charging ? "charge" : null, s.breathOut ? "idle2" : null] as const)
    if (pose && has(pose)) return pose;
  return null;
}
