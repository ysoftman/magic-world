// Monte Carlo boss-fight sim: `bun run sim:battle` (see --help). The
// numbers in the abyss/cooking/treasure/home comments ("balance sim ...")
// come from a sim like this; this one lives in the repo so a
// retune can be checked again. It imports the game's own rules
// (battleRules.ts, monsters.ts, companionSkills.ts, gameState.ts, atb.ts)
// and replays only what BattleScene keeps to itself — who acts when and the
// level-up gains — each marked with where it comes from, so a change there
// has to be mirrored here.
//
// Who acts when: the ATB clock (atb.ts), as BattleScene runs it. The hero,
// the WOLF and the foe act as their gauges fill. In the game the clock runs
// on while an action plays, its gauge spent as it starts, and one action
// plays at a time (a gauge filling meanwhile waits for it); here an action
// takes no clock time, which keeps each gauge's time between its actions and
// so the exchange of blows, but not that wait (a pack's foes and the WOLF
// may each act a beat later in the game). A full hero gauge opens the menu
// and the clock runs on while the player picks: --think MS is that pick, so
// the WOLF or the foe may act before the hero's move lands; the hero picks
// once it is up. Its default, 300 ms give or take 300 (--think-spread), is a
// pick queued while the gauge fills (BattleScene choose: it goes the moment
// the gauge is full) or made right after; it was 1000, before picks queued,
// and atb.ts's fill times are set for 300 (its note).
// Gauges filling together act hero, WOLF, foe. The hero's poison ticks at
// each of its READYs; WARD, the foe's burn or poison and a wind-up count the
// foe's actions; a SWIFT elite's AGAIN! follows its action at once. A hero
// frozen as its gauge fills, or with its menu open, loses that READY at
// once: it thaws, makes no move, and its gauge starts again (BattleScene).
// No ambush or first strike.
// A DEFEND holds until the hero's next move. Ended at its next READY, it
// lasted HERO_FILL_MS after the move, and a wind-up's strike landing later
// went unbraced: before WARD (Lv18) the GLACIER GOLEM at Lv14 beside the WOLF
// fell from 91% won to 16% at a 1s pick (on the 3s clock). Ended by the foe's
// next action, a quick player could DEFEND and FIGHT again before the blow
// came, both.
// --turns plays the turn-based order from before ATB instead
// (poison tick, hero, WOLF, foe, WARD tick a round), to set the two side by
// side; "rounds" in the tables are the hero's turns either way.
//
// The hero's attributes (attributes.ts): the level's (levelAttrs) and the
// gear's (EQUIP_ATTRS), no tonic, as GameState.attrs() adds them up. SPD fills
// its ATB gauge faster (atb.ts heroFillMs), CRIT is FIGHT's and a one-hit
// tech's crit odds (KEEN's twice it; heroCrit), REGEN heals at each READY
// after the poison's tick (regenHeal; not subtracted from the damage taken).
// --attrs spd=N,crit=N,regen=N sets those (the rest as the level has them);
// --attrs spd=0,crit=10,regen=0 is the hero from before them. --wear KEY puts
// an accessory on (amulet, swiftRing...), set against none or the AMULET.
//
// The model, kept simple: day, HARD 0, no meal, not rested, no accessory, no
// bestiary bonus. The hero FIGHTs; at 35% HP or less drinks a POTION (while
// any are left) or casts HEAL; answers a boss wind-up with WARD once learned,
// with DEFEND before that or without the MP for it; casts the foe's weakness
// spell whenever MP allows. The companion is a WOLF (DOUBLE BITE) or none;
// its bond bonus is min(5, floor(level / 4)) unless --bond says otherwise,
// roughly the rounds a hero of that level has fought beside it.
//
// (--elixirs N carries ELIXIRs too: the bag's caps, itemCaps.ts, were sized
// with --potions 9 --hipotions 5 --elixirs 2.)
// The late-game options (--refine, --forged, --ng, --abyss, --hipotions,
// --talisman, --meal; see --help) dress that hero for HARD MODE and the
// ABYSS's GUARDIANs, as the BLACKSMITH's REFINE was sized with (drops.ts).
// Left out, the run is the one above.
//
// (A species' second move, monsters.ts move2, is rolled as the game does;
// the hero answers none of them: it FIGHTs into an EVADE, and a GOBLIN that
// FLEEs with the gold is a fight lost.)
// --foe KEY fights any ENEMIES entry instead of the bosses (in --gear
// weapon,armor, SWORD and SHIELD if not given; the GEAR columns), and
// --elite fierce|sturdy|swift makes the foe that elite (elite.ts): how its
// numbers were checked against each region's foes at the level a hero walks
// in with, e.g. `--foe orc --elite fierce --level 9 --gear sword,ironShield`.
//
// --limit N starts each fight with the LIMIT gauge (limit.ts) at N of 100
// and lets the hero spend it the turn it is full (not while healing or
// bracing); each cell then also prints `L+nn`, the gauge a fight fills on
// average (uncapped, what the blow itself dealt left out, no PARRY: that is
// the player's timing). Without it the hero has no LIMIT, as before.
//
// --parry P and --perfect P are the share (0..1) of the foe's blows the
// player PARRIES and of FIGHTs timed PERFECT (BattleScene enemyLunge,
// playerAttack; battleRules parriedDamage, perfectDamage): a parried blow
// brings no poison or freeze either, and fills LIMIT_PARRY of the gauge;
// a PERFECT gives back perfectMp of the hero's MP.
// 0.4 is a player who tries, 0.8 one who has it down; left out, none.
//
// --perks a,b,... gives the hero those perks (perks.ts keys, whatever its
// level): MIGHT, WALL, VIGOR and FOCUS through GameState as the game applies
// them, FLOW, SURGE, BREAK and PACK where the battle reads them. The rest
// (gold, EXP, the heal and MP after a win, RUN, and TAMER's bond, which
// grows round by round across fights where the sim holds it fixed: --bond)
// change nothing a single fight's table shows.
//
// --skills lets the hero use the SKILL list too, greedily: each turn it has
// nothing to heal or brace for, the attack spell or skill with the most
// expected damage this turn that it can pay for, poison or burn it would
// leave counted in, if that beats a FIGHT; a skill that can't reach the foe
// (QUAKE on a flier) is left out. MP runs dry fast that way, which makes it
// the most a skill-casting hero gets out of the list, not a typical one.
// --greedy is the same hero without the list, which is the run to set it
// against: the default hero casts its weakness spell even where a FIGHT
// would hit harder (FIRE's 18 on the GLACIER GOLEM against a Lv18 FIGHT's
// ~25), so beside it the list would also be credited with the better pick.
// (At Lv30 xFIGHT is the cast over a FIGHT: the spells and magic moves grow
// past Lv24, battleRules grownPower, and are held to 1.15 or more there.)
// --skill-table prints what each attack spell and skill deals a cast instead
// of fighting (battleRules.ts sized the skills off it).
//
// Reactions (battleRules REACTIONS: MELT, SHATTER, DETONATE, a crit on a
// stuck foe) happen whenever a cast meets the status, in every run; only the
// --skills / --greedy hero counts one's damage when it picks its move.
//
// An ALL move (battleRules aoe: MISSILES, SPEAR SWEEP, SPIN SLASH, QUAKE,
// FROST NOVA, STAR FALL, NOVA) strikes a pack's other foes still up as
// BattleScene splashHit does: a roll of its own on each, at --aoe-splash of
// it (default AOE_SPLASH; 0 makes each a single move, the run to set a share
// against), its EVADE taking the first hit, the side effect rolled for each,
// no reaction or drain, QUAKE past a flier. The greedy hero counts the rest's
// mean share, each at most the HP it has left. A lone foe has no rest, so
// nothing a boss table shows changes. --aoe-table prints what an ALL move is
// worth a MP in a field pack beside the best single move then (AOE_SPLASH's
// note in battleRules.ts).
//
// --pack N (or a list, 1,2,3,4,5,mix) fights N foes at once, a field meeting's
// pack (pack.ts): N of --foe's kind, the first N of --pack-foes a,b,c, or a
// --region's table (pack.ts FIELD_FOES) rolled a foe each fight, its leader
// too, no rare variant or elite; `mix` draws N by PACK_SIZE_WEIGHTS each
// fight (packSize). Each foe has its own ATB gauge (atb.ts foeActor), its
// fill time x PACK_FILL_MULT[N], slot i first full PACK_FIRST_MS + i x
// PACK_GAP_MS[N] in (packGauges; a lone foe from FOE_START).
// The hero and the WOLF hit the first foe still up, the next once it falls.
// As BattleScene: the hero falling is judged before the foes; a foe felled
// or fled leaves the clock (dropAtb) and the line of full gauges; the fight
// is won once none is left and one was felled (all fled: lost, as a lone
// GOBLIN's FLEE). A foe's statuses, intent and wind-up are its own; the
// hero's poison, freeze, WARD, DEFEND and combo are the fight's, so every
// foe's action counts WARD and the freeze's grace down, and any foe's
// wind-up is braced for. A COUNTER strikes the foe that struck; LIMIT fills
// on the pack's HP all told (BattleScene packHp). No CANDY, as anywhere in
// the sim. --pack-fill, --pack-first, --pack-gap, --pack-hp and
// --pack-weights override the knobs to search them. A pack prints its own
// table (the GEAR columns, a row a size: KO% beside win%, the HP lost a
// fight and a foe, the foe's share against the lone fight's, the clock's
// seconds); --pack 1 alone is the run above.

import {
  type AtbActor,
  advanceAtb,
  announceAtb,
  BOSS_FILL_MULT,
  COMPANION_FILL_MS,
  createAtb,
  dropAtb,
  FOE_ACTORS,
  FOE_FILL_MS,
  FOE_JITTER,
  FOE_START,
  foeActor,
  HERO_FILL_MS,
  HERO_JITTER,
  heroFillMs,
  MAX_STEP_MS,
  spendAtb,
} from "../src/atb";
import type { AttrKey, Attrs } from "../src/attributes";
import type { BossTell, Edge, Skill, SkillEffect, Spell } from "../src/battleRules";
import type { EquipmentKey } from "../src/gameState";
import type { PackRegion } from "../src/pack";

// gameState.ts reads localStorage inside its save/load helpers; nothing here
// saves, but the module must import — so the game modules are imported after
// this polyfill, not hoisted above it
const store = new Map<string, string>();
(globalThis as unknown as { localStorage: unknown }).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, String(v)),
  removeItem: (k: string) => void store.delete(k),
  clear: () => store.clear(),
  key: (i: number) => [...store.keys()][i] ?? null,
  get length() {
    return store.size;
  },
};

const {
  AOE_SPLASH,
  BOSS_TELLS,
  BOSS_TELL_CHANCE,
  BOSS_TELL_COOLDOWN,
  BURN_PROOF,
  CHILL_PROOF,
  ENRAGE_ATK_MULT,
  ENRAGE_HP_SHARE,
  FREEZE_GRACE_TURNS,
  POISON_TURNS,
  SKILLS,
  SPELLS,
  SPELL_EFFECT_WEAK_MULT,
  WARD_TURNS,
  WEAKNESS_MULT,
  bossBlastDamage,
  bossStrikeDamage,
  flurryCap,
  grownCost,
  grownPower,
  comboBonus,
  companionAtk,
  defendedDamage,
  reactionDamage,
  reactionOf,
  CRIT_CHANCE,
  CRIT_MULT,
  edgedDef,
  edgeOf,
  guardedDamage,
  parriedDamage,
  perfectDamage,
  perfectMp,
  poisonTickDamage,
  hardenDef,
  MOVE_FLURRY_MULT,
  MOVE_HOWL_ATK,
  MOVE_SNATCH_MULT,
  moveDamage,
  nextMove,
  sapMp,
  regenAmount,
  rollDamage,
  scaleEnemy,
  skillCost,
  skillHit,
  spellRoll,
  splashDamage,
  splashes,
} = await import("../src/battleRules");
const { COMPANION_CHILL_MULT, COMPANION_DOT_PCT, COMPANION_DOT_TURNS, COMPANION_DOUBLE_MULT, COMPANION_SKILLS, companionSkillChance } =
  await import("../src/companionSkills");
const { MAX_HP, MAX_LEVEL, MAX_MP } = await import("../src/config");
const { GameState } = await import("../src/gameState");
const { ATTR_KEYS, attrsFor, heroCrit, regenHeal } = await import("../src/attributes");
const { HI_POTION_HP, POTION_HP } = await import("../src/itemInfo");
const { ENEMIES } = await import("../src/monsters");
const { abyssGuardian } = await import("../src/abyss");
const { actsAgain, ELITES } = await import("../src/elite");
const { PERKS } = await import("../src/perks");
const { LIMIT_MAX, LIMIT_PARRY, limitDamage, limitDealt, limitTaken } = await import("../src/limit");
const { FIELD_FOES, fieldFoe, PACK_FILL_MULT, PACK_FIRST_MS, PACK_GAP_MS, PACK_MAX, PACK_SIZE_WEIGHTS, packGauges, packSize } =
  await import("../src/pack");

type Foe = ReturnType<typeof scaleEnemy>;
type FoeKey = keyof typeof ENEMIES;
type Elem = Spell["element"];

// (Everything below was measured in the turn-based order, --turns now.)
// the bosses, their intended level and gear (battleRules.ts BOSS_TELLS note:
// "KING Lv6 + SHIELD, TROLL Lv8 + IRON SHIELD, MOSS Lv12 + IRON, GLACIER
// Lv18 + MYTHRIL, DRAKE Lv24 + MYTHRIL"), and the first levels at a 90% win
// this sim measured with the telegraphed strikes (BOSS_TELLS) on and the hero
// DEFENDing them (`todo`, first noted in TODO.md; the summary prints them as
// "noted"). DEFEND took them 0-2 lower (from WOLF 4/4/8/16/18, solo
// 5/6/11/19/21, at 20000 fights a cell); KING alone at Lv4 and TROLL at Lv3
// and MOSS at Lv7 beside the WOLF sit at 90-92%, so a run may print a level
// either way. They still sit above the numbers from before the strikes (WOLF
// 1/2/4/8/11, solo 3/4/8/10/17): a strike that takes up to 70% of max HP is
// deadly at a low level. The fights at the intended levels still come out as
// the monsters.ts and battleRules.ts comments say: 4.8-8.3 rounds beside the
// WOLF, 32-37% of max HP taken (heals not subtracted). Then each boss got a
// second pattern (monsters.ts EnemyMove `at`: SPLASH, FRENZY, SPORES, ARMOR,
// SWEEP), on top of its turn, and DEFEND its heavy share and COUNTER
// (battleRules DEFEND_HEAVY_MULT) against the hits that are announced and
// can't be parried. The levels above are with both (before them WOLF
// 4/3/7/14/16, solo 4/6/10/18/20); at the intended levels it is 4.5-9.7
// rounds and 42-51% beside the WOLF. Alone in the intended gear, 8000 fights
// (win, max HP lost): wind-ups and blasts unanswered (--nobrace) 94/89/83/68/
// 66% and 102/108/115/123/129%; wind-ups braced (the default) 98/98/100/100/
// 95% and 85/90/88/96/90%; blasts braced too (--brace) 100/98/100/100/99%
// and 70/91/82/96/78%. With --parry 0.4 --perfect 0.4 --limit 50 and the
// level's perks, 48/41/44/52/54% (48/38/38/42/31% with no second pattern;
// GLACIER and DRAKE 44/50% while the sim still parried their breaths). A
// parried wind-up's strike then cost the foe its next turn (staggered):
// with might, might+vigor at KING/TROLL/MOSS, alone, 43/39/43% became
// 41/37/39% at --parry 0.4 and 39/35/40% became 35/32/34% at 0.8.
// The announced blows were then raised so that answering them decides the
// fight (battleRules BOSS_TELLS note has the table: --nobrace 70/69/47/57/43%
// beside the WOLF, the default 98/99/80/100/84%, the answering hero 100%),
// which is the target a retune is held to now, not the 95% alone above.
// A boss falling before
// its intended level is seen, not tuned: those comments aim at a threat, not
// a win rate, and HARD MODE is the challenge. An unarmed Lv8 hero beats the
// MOSS GOLEM ~91% of the time with the WOLF, ~30% alone (a point or two
// either way a run). The lost progression sim (a WOLF player who takes each
// boss on as soon as it reaches 90%: 95-100% against the KING at Lv5, MOSS
// Lv8, GLACIER Lv13, DRAKE Lv16.5) predates the strikes and wasn't redone;
// this sim gives GLACIER Lv13 ~87%, DRAKE Lv16 ~91%.
interface BossCase {
  tag: string;
  key: keyof typeof ENEMIES;
  level: number;
  gear: { weapon: EquipmentKey; armor: EquipmentKey };
  todo: { wolf: number; solo: number };
}
const BOSSES: BossCase[] = [
  { tag: "KING", key: "king", level: 6, gear: { weapon: "sword", armor: "shield" }, todo: { wolf: 5, solo: 6 } },
  { tag: "TROLL", key: "troll", level: 8, gear: { weapon: "sword", armor: "ironShield" }, todo: { wolf: 6, solo: 8 } },
  { tag: "MOSS", key: "mossGolem", level: 12, gear: { weapon: "ironSword", armor: "ironShield" }, todo: { wolf: 7, solo: 8 } },
  { tag: "GLACIER", key: "iceGolem", level: 18, gear: { weapon: "mythrilSword", armor: "mythrilShield" }, todo: { wolf: 12, solo: 15 } },
  { tag: "DRAKE", key: "flameDrake", level: 24, gear: { weapon: "mythrilSword", armor: "mythrilShield" }, todo: { wolf: 18, solo: 23 } },
];
const WOLF = ENEMIES.wolf;
const HP_LOW_SHARE = 0.35;
// the pack sizes a knob is set for (pack.ts PACK_FILL_MULT, PACK_GAP_MS)
const PACK_SIZES_OVER_1 = Array.from({ length: PACK_MAX - 1 }, (_, i) => i + 2);
// every gauge: an absent companion, an unused pack slot and a dropped foe
// never fill (their ms Infinity)
const ATB_ACTORS: AtbActor[] = ["hero", "companion", ...FOE_ACTORS];
// the hero's menu this close to closing (ms) closes: float noise from summing
// the clock's waits, as atb.ts's own fill tolerance
const ATB_TIE_MS = 1e-6;
// --jitter's default (below), not atb.ts's 0.5: the sim has no stage, so
// nothing holds a gauge back behind another's action and its order drifts
// as the game's can't. At the game's 0.5 it had a foe act twice between two
// hero moves in 13-15% of a lone fight's rounds, where the game (a one-off
// model of runBattle: ~0.83s turns, a fifth of the foe's turns announced,
// announceAtb) has 6% alone and 3% beside the WOLF. At 0.15 the sim has 5%
// both, the least off of 0, 0.1, 0.15, 0.2 and 0.25 (4/4, 5/5, 5/5, 6/6,
// 7/7%, alone/beside the WOLF). Even so its announced blows land before the
// hero can answer 4-5% of the time where the game's never do, so its boss
// tables run a little harder than the game (2026-11-28).
const SIM_JITTER = 0.15;

// --- options -----------------------------------------------------------------

const args = process.argv.slice(2);
if (args.includes("--help") || args.includes("-h")) {
  console.log(`bun run sim:battle [--boss KING|TROLL|MOSS|GLACIER|DRAKE] [--level 8 | --level 6,12,18] [--n 2000] [--potions 3] [--bond N]
                    [--foe KEY [--gear W,A]] [--elite fierce|sturdy|swift] [--limit N] [--perks a,b] [--parry P] [--perfect P]
                    [--skills | --greedy] [--refine N] [--forged] [--ng N] [--abyss FLOOR] [--hipotions N] [--talisman] [--meal atk|def]
                    [--think MS [--think-spread MS] | --turns] [--attrs spd=N,crit=N,regen=N] [--wear ACCESSORY]
                    [--fill-scale X] [--hero-fill MS] [--companion-fill MS] [--foe-fill MS] [--boss-fill X] [--jitter J] [--jitter-hero J]
                    [--pack N|1,2,3,mix [--foe KEY | --pack-foes a,b,c | --region R] [--pack-fill X[,Y..]] [--pack-first MS]
                     [--pack-gap MS[,MS..]] [--pack-hp H] [--pack-weights 2:W,3:W..]] [--aoe-splash S]
       bun run sim:battle --skill-table
       bun run sim:battle --aoe-table [--aoe-splash S]
  --think      ms the player takes to pick a move once the hero's ATB gauge is full; the clock runs on meanwhile (default 300)
  --think-spread  each pick --think plus or minus up to this many ms, evenly drawn (default --think's, at most 300; 0: every pick --think)
  --turns      the turn-based order from before ATB (hero, WOLF, foe a round) instead of the ATB clock
  --fill-scale  every ATB fill time (hero, WOLF, foe) and a pack's first-blow gaps (pack.ts PACK_GAP_MS) x X: the clock X as long (default 1)
  --hero-fill  the hero's fill time at SPD 0 in ms, in place of atb.ts HERO_FILL_MS (x --fill-scale if not given)
  --companion-fill  the WOLF's fill time in ms, in place of COMPANION_FILL_MS (the same)
  --foe-fill   a foe's fill time in ms, in place of FOE_FILL_MS (the same); a pack's first blow follows it as pack.ts PACK_FIRST_MS does
  --boss-fill  a boss's or giant's fill time multiplier, in place of BOSS_FILL_MULT (default ${BOSS_FILL_MULT})
  --jitter     the foes' and the WOLF's per-action fill jitter J, each fill its mean x (1 +- up to J) (default ${SIM_JITTER}: the game's ${FOE_JITTER} on a stage, see SIM_JITTER)
  --jitter-hero  the hero's (default ${HERO_JITTER})
  --attrs      the hero's SPD, CRIT and REGEN set (attributes.ts; the rest the level's and gear's), spd=0,crit=10,regen=0 the hero before them
  --wear       an accessory worn in every column (EQUIPMENT key: amulet, swiftRing...; --talisman's TALISMAN otherwise)
  --boss       one boss instead of all five
  --foe        any ENEMIES key instead (slime, orc, yeti...), its row's intended level the first --level
  --gear       that fight's GEAR columns, EQUIPMENT keys "weapon,armor" (default sword,shield)
  --parry      share of the foe's blows parried, 0..1 (default 0)
  --perfect    share of FIGHTs timed PERFECT, 0..1 (default 0)
  --perks      perks taken, a comma list of perks.ts keys (might,vigor,flow...)
  --limit      the LIMIT gauge each fight starts with, 0..100, spent when full; cells add the gauge a fight fills
  --elite      the foe as that elite (elite.ts); with no --foe, the bosses as if they could be
  --level      one level or a comma list instead of 1..${MAX_LEVEL}
  --n          fights per cell (default 2000)
  --potions    POTIONs the hero carries in (default 3)
  --bond       the WOLF's bond bonus 0..5 (default min(5, floor(level / 4)))
  --skills     the hero casts SKILLs too, greedily (the header comment)
  --greedy     that greedy pick from the spells alone, to set --skills against
  --skill-table  each attack spell's and skill's damage a cast, and per MP, then exits
  --aoe-table  each ALL move's gain a MP in a field pack against the best single move's then, then exits
  --aoe-splash  the share of its roll an ALL move's rest takes (default AOE_SPLASH ${AOE_SPLASH}); 0: each a single move
  --nobrace    the hero answers no wind-up (no WARD or DEFEND for a CHG)
  --brace      the hero braces a boss's announced blast too (SPLASH, SPORES, SWEEP), not only its wind-up
  --noward     the braces are DEFENDs, WARD never cast
  --tell-mult  TAG=X,..: those bosses' wind-up strike multiplier (BOSS_TELLS mult) set, to search a retune
  --blast-mult TAG=X,..: those bosses' blast multiplier (monsters.ts move mult) set, the same
  late-game kits (none changes the default run):
  --refine     the GEAR columns' weapon and armor at BLACKSMITH REFINE +N
  --forged     the GEAR columns in DRAKE BLADE + GLACIER MAIL, not the intended gear
  --ng         HARD MODE cycle N (GameState.enemyScale)
  --abyss      the GUARDIAN of ABYSS floor FLOOR (a multiple of 5) instead, in the forged kit
  --hipotions  HI-POTIONs carried too, drunk before POTIONs
  --elixirs    ELIXIRs carried too (full HP and MP), drunk before either
  --talisman   the TALISMAN worn: no poison, no freeze
  --meal       GRILLED FISH (atk, ATK +10%) or BEAN SOUP (def, DEF +15%)
  packs (a field's meeting, pack.ts; its own table, the GEAR columns; --pack 1 alone changes nothing):
  --pack       N foes at once, 1..${PACK_MAX}, a comma list, mix (N drawn by the size weights a fight); default 1..${PACK_MAX} with the two below
  --pack-foes  the pack's kinds in slot order, the leader first, e.g. orc,wasp,spider (N takes the first N)
  --region     dungeon|forest|snow|volcano: each foe rolled from that field's table (FIELD_FOES)
  --pack-fill  each pack foe's ATB fill multiplier, for 2..${PACK_MAX} foes in order (fewer values: the last for the rest; default ${PACK_SIZES_OVER_1.map((n) => PACK_FILL_MULT[n]).join(",")})
  --pack-first  ms of the clock to the leader's first full gauge, over 0 (default ${PACK_FIRST_MS}, a lone foe's)
  --pack-gap   ms from each foe's first full gauge to the next one's, for 2..${PACK_MAX} foes as --pack-fill (default ${PACK_SIZES_OVER_1.map((n) => PACK_GAP_MS[n]).join(",")})
  --pack-hp    each pack foe's HP multiplier (default 1)
  --pack-weights  mix's size weights, 2:W,3:W,.. (default ${Object.entries(PACK_SIZE_WEIGHTS)
    .map(([n, w]) => `${n}:${w}`)
    .join(",")})`);
  process.exit(0);
}
const opt = (name: string): string | undefined => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const N = Number(opt("n") ?? 2000);
const POTIONS = Number(opt("potions") ?? 3);
const BOND = opt("bond") === undefined ? undefined : Number(opt("bond"));
const REFINE = Number(opt("refine") ?? 0);
const NG = Number(opt("ng") ?? 0);
const ABYSS = opt("abyss") === undefined ? null : Number(opt("abyss"));
const HIPOTIONS = Number(opt("hipotions") ?? 0);
const ELIXIRS = Number(opt("elixirs") ?? 0);
const TALISMAN = args.includes("--talisman");
const MEAL = opt("meal");
const MEAL_ATK = MEAL === "atk" ? 0.1 : 0;
const MEAL_DEF = MEAL === "def" ? 0.15 : 0;
const THINK = Number(opt("think") ?? 300);
// NaN would hold the hero's menu open for good
if (!(THINK >= 0)) {
  console.error(`--think takes ms, 0 or more: ${opt("think")}`);
  process.exit(1);
}
// --think-spread MS: each pick takes THINK plus or minus up to MS, evenly
// drawn (left out, THINK's own, at most 300: 0-600 ms at the default). A
// fixed pick locks the hero's gauge to the foe's (on the 3s clock 2s + 1s
// against 3s: one move before each blow, every time), so a change to either
// fill time moves the phase and a table swings 20 points either way with it
// (attributes.ts: SPD); a spread pick, as a player's, averages that out.
const THINK_SPREAD = Number(opt("think-spread") ?? Math.min(THINK, 300));
if (!(THINK_SPREAD >= 0 && THINK_SPREAD <= THINK)) {
  console.error(`--think-spread takes ms, 0 up to --think: ${opt("think-spread")}`);
  process.exit(1);
}
const TURNS = args.includes("--turns");
// --fill-scale X, --hero-fill MS, --companion-fill MS, --foe-fill MS and
// --boss-fill X: the ATB fill times in place of atb.ts's, to search a retempo
// before writing it in. A gauge's start share stays atb.ts's (HERO_START...),
// so its first action comes at that share of the new time; a pack's leader
// first full at --foe-fill x (1 - FOE_START) as pack.ts PACK_FIRST_MS says,
// the rest PACK_GAP_MS x --fill-scale apart (the whole clock scaled).
// Left out, every one is atb.ts's and the run is the one above. With no
// stage time only the ratios count: --fill-scale 0.5 with --think and
// --think-spread halved replays a run fight for fight (a seeded Math.random,
// 2026-11-28), its clock's seconds halved, so a faster clock is a slower
// pick here.
const FILL_SCALE = Number(opt("fill-scale") ?? 1);
const HERO_FILL = Number(opt("hero-fill") ?? HERO_FILL_MS * FILL_SCALE);
const COMPANION_FILL = Number(opt("companion-fill") ?? COMPANION_FILL_MS * FILL_SCALE);
const FOE_FILL = Number(opt("foe-fill") ?? FOE_FILL_MS * FILL_SCALE);
const BOSS_FILL = Number(opt("boss-fill") ?? BOSS_FILL_MULT);
if (![FILL_SCALE, HERO_FILL, COMPANION_FILL, FOE_FILL, BOSS_FILL].every((x) => Number.isFinite(x) && x > 0)) {
  console.error("--fill-scale, --hero-fill, --companion-fill, --foe-fill and --boss-fill take over 0");
  process.exit(1);
}
// --jitter J and --jitter-hero J: the per-action fill jitter (atb.ts
// FOE_JITTER: as a gauge is spent its next fill takes its mean x (1 + u), u
// even in -J..+J), the foes' and the WOLF's and the hero's. An announced
// blow's fill (a wind-up's strike, a >MOVE) is the base's, no jitter, as
// BattleScene's bossTell and rollIntent make it (atb.ts announceAtb).
const JITTER = Number(opt("jitter") ?? SIM_JITTER);
const JITTER_WOLF = Number(opt("jitter") ?? SIM_JITTER);
const JITTER_HERO = Number(opt("jitter-hero") ?? HERO_JITTER);
if (![JITTER, JITTER_WOLF, JITTER_HERO].every((x) => x >= 0 && x < 1)) {
  console.error("--jitter and --jitter-hero take 0 up to under 1");
  process.exit(1);
}
// --attrs spd=N,crit=N,regen=N: those attributes set, whatever the level and gear say
const ATTRS_SET: Partial<Attrs> = Object.fromEntries(
  (opt("attrs") ?? "")
    .split(",")
    .filter(Boolean)
    .map((kv) => {
      const [k, v] = kv.split("=");
      if (!ATTR_KEYS.includes(k as AttrKey) || !(Number(v) >= 0)) {
        console.error(`--attrs takes ${ATTR_KEYS.map((a) => `${a}=N`).join(",")} (N 0 or more): ${kv}`);
        process.exit(1);
      }
      return [k, Number(v)];
    }),
);
const WEAR = opt("wear") as EquipmentKey | undefined;
const SKILLS_ON = args.includes("--skills");
const GREEDY = SKILLS_ON || args.includes("--greedy");
// what an ALL move's rest takes of its roll (battleRules splashDamage); 0 makes
// each ALL move a single one, the run to set a share against
const AOE = Number(opt("aoe-splash") ?? AOE_SPLASH);
if (!(AOE >= 0 && AOE <= 1)) {
  console.error(`--aoe-splash takes 0..1: ${opt("aoe-splash")}`);
  process.exit(1);
}
const FORGED: BossCase["gear"] = { weapon: "drakeBlade", armor: "glacierMail" };
GameState.reset();
GameState.ngPlus = NG;
const NG_SCALE = GameState.enemyScale();
// --tell-mult TAG=X,..: a boss's wind-up strike (BOSS_TELLS mult) and
// --blast-mult TAG=X,..: its blast (monsters.ts move mult) set, to search a
// retune before writing it in (the tables in memory only)
for (const [flag, set] of [
  [
    "tell-mult",
    (key: FoeKey, x: number) => {
      BOSS_TELLS[ENEMIES[key].name].mult = x;
    },
  ],
  [
    "blast-mult",
    (key: FoeKey, x: number) => {
      (ENEMIES[key].move as { mult?: number }).mult = x;
    },
  ],
] as const) {
  for (const kv of opt(flag)?.split(",") ?? []) {
    const [tag, x] = kv.split("=");
    const boss = BOSSES.find((b) => b.tag === tag.toUpperCase());
    if (!boss || !(Number(x) > 0)) {
      console.error(`--${flag} takes ${BOSSES.map((b) => b.tag).join("|")}=X, X over 0: ${kv}`);
      process.exit(1);
    }
    set(boss.key, Number(x));
  }
}
const bossArg = opt("boss")?.toUpperCase();
let bosses = bossArg ? BOSSES.filter((b) => b.tag === bossArg) : BOSSES;
if (args.includes("--forged")) bosses = bosses.map((b) => ({ ...b, gear: FORGED }));
if (ABYSS !== null) {
  const key = abyssGuardian(ABYSS);
  if (!key) {
    console.error(`B${ABYSS} has no GUARDIAN; one every 5 floors`);
    process.exit(1);
  }
  bosses = [{ tag: `B${ABYSS}`, key: key as keyof typeof ENEMIES, level: MAX_LEVEL, gear: FORGED, todo: { wolf: 0, solo: 0 } }];
}
if (bosses.length === 0) {
  console.error(`unknown boss ${bossArg}; one of ${BOSSES.map((b) => b.tag).join(", ")}`);
  process.exit(1);
}
const levelArg = opt("level");
const levels = levelArg ? levelArg.split(",").map(Number) : Array.from({ length: MAX_LEVEL }, (_, i) => i + 1);
const PARRY = Number(opt("parry") ?? 0);
// --brace: the hero answers a boss's announced blast as it does a wind-up
// (WARD, else DEFEND and its COUNTER). Off by default, so the default hero is
// the one the older comments measured, wind-ups braced and nothing else.
const BRACE = args.includes("--brace");
// --nobrace: nor a wind-up (no WARD or DEFEND for it): what bracing is worth
const NOBRACE = args.includes("--nobrace");
// the strikes BattleScene breathes (its BREATHS), not lunges
const BREATHERS = new Set([ENEMIES.flameDrake.name, ENEMIES.salamander.name, ENEMIES.iceGolem.name]);
// --noward: the braces are DEFENDs, WARD never cast
const NOWARD = args.includes("--noward");
const PERFECT = Number(opt("perfect") ?? 0);
const PERK_LIST = (opt("perks") ?? "").split(",").filter(Boolean);
const perk = (key: string): number => (PERK_LIST.includes(key) ? PERKS[key as keyof typeof PERKS].value : 0);
const LIMIT = opt("limit") === undefined ? null : Number(opt("limit"));
const ELITE = opt("elite");
if (ELITE !== undefined && !Object.keys(ELITES).includes(ELITE)) {
  console.error(`unknown elite ${ELITE}; one of ${Object.keys(ELITES).join(", ")}`);
  process.exit(1);
}
const eliteKind = (ELITE ?? null) as keyof typeof ELITES | null;
const FOE = opt("foe");
if (FOE !== undefined) {
  if (!Object.keys(ENEMIES).includes(FOE)) {
    console.error(`unknown foe ${FOE}; one of ${Object.keys(ENEMIES).join(", ")}`);
    process.exit(1);
  }
  const [weapon, armor] = (opt("gear") ?? "sword,shield").split(",") as [EquipmentKey, EquipmentKey];
  bosses = [
    {
      tag: FOE.toUpperCase().slice(0, 8),
      key: FOE as BossCase["key"],
      level: levels[0],
      gear: { weapon, armor },
      todo: { wolf: 0, solo: 0 },
    },
  ];
}

// --- the pack (pack.ts) ------------------------------------------------------

const fail = (message: string): never => {
  console.error(message);
  process.exit(1);
};
// a row's pack size, or mix: drawn by SIZE_WEIGHTS each fight
type PackSize = number | "mix";
const packArg = opt("pack");
const PACK_FOES = opt("pack-foes")?.split(",") as FoeKey[] | undefined;
for (const key of PACK_FOES ?? []) if (!(key in ENEMIES)) fail(`unknown foe ${key}; one of ${Object.keys(ENEMIES).join(", ")}`);
const regionArg = opt("region");
if (regionArg !== undefined && !(regionArg in FIELD_FOES))
  fail(`unknown region ${regionArg}; one of ${Object.keys(FIELD_FOES).join(", ")}`);
const REGION = regionArg as PackRegion | undefined;
const PACK_SIZES: PackSize[] =
  packArg?.split(",").map((s) => (s === "mix" ? "mix" : Number(s))) ??
  (PACK_FOES || REGION ? Array.from({ length: PACK_FOES?.length ?? PACK_MAX }, (_, i) => i + 1) : [1]);
for (const size of PACK_SIZES)
  if (size !== "mix" && !(Number.isInteger(size) && size >= 1 && size <= Math.min(PACK_MAX, PACK_FOES?.length ?? PACK_MAX)))
    fail(`--pack takes 1..${PACK_FOES?.length ?? PACK_MAX} or mix: ${packArg}`);
// a pack's table: any size but 1, or the pack's kinds asked for; --pack 1 is the run above
const PACK_MODE = PACK_FOES !== undefined || REGION !== undefined || PACK_SIZES.some((s) => s !== 1);
// a knob by pack size, 2..PACK_MAX: pack.ts's, or a comma list in size
// order, its last value for the sizes past it (one value: every size)
const perSize = (arg: string | undefined, base: Readonly<Record<number, number>>): Record<number, number> => {
  const values = arg?.split(",").map(Number);
  if (!values) return { ...base };
  return Object.fromEntries(PACK_SIZES_OVER_1.map((n, i) => [n, values[Math.min(i, values.length - 1)]]));
};
const FILL_MULT = perSize(opt("pack-fill"), PACK_FILL_MULT);
// PACK_FIRST_MS is FOE_FILL_MS x (1 - FOE_START): --foe-fill moves it the same
const FIRST_MS = Number(opt("pack-first") ?? (FOE_FILL === FOE_FILL_MS ? PACK_FIRST_MS : FOE_FILL * (1 - FOE_START)));
const GAP_MS = perSize(
  opt("pack-gap"),
  Object.fromEntries(PACK_SIZES_OVER_1.map((n) => [n, FILL_SCALE === 1 ? PACK_GAP_MS[n] : PACK_GAP_MS[n] * FILL_SCALE])),
);
const PACK_HP = Number(opt("pack-hp") ?? 1);
const SIZE_WEIGHTS: Record<number, number> = opt("pack-weights")
  ? Object.fromEntries((opt("pack-weights") ?? "").split(",").map((w) => w.split(":").map(Number)))
  : { ...PACK_SIZE_WEIGHTS };
if (PACK_MODE) {
  if ([FOE, PACK_FOES, REGION].filter((x) => x !== undefined).length !== 1)
    fail("a pack is a field's ordinary foes: one of --foe, --pack-foes or --region");
  if (ELITE !== undefined || ABYSS !== null) fail("a pack has no elite and no ABYSS: the field's ordinary fights only");
  if (PACK_SIZES.includes("mix") && (PACK_FOES?.length ?? PACK_MAX) < PACK_MAX) fail(`mix needs ${PACK_MAX} --pack-foes`);
  if (
    ![...PACK_SIZES_OVER_1.map((n) => FILL_MULT[n]), PACK_HP, FIRST_MS].every((x) => x > 0) ||
    !PACK_SIZES_OVER_1.every((n) => GAP_MS[n] >= 0)
  )
    fail("--pack-fill, --pack-hp and --pack-first take over 0, --pack-gap 0 or more");
}
// one fight's foes in slot order, the leader first
const packOf = (size: PackSize): FoeKey[] => {
  const n = size === "mix" ? packSize(Math.random, SIZE_WEIGHTS) : size;
  if (REGION) return Array.from({ length: n }, () => fieldFoe(REGION, Math.random()) as FoeKey);
  if (PACK_FOES) return PACK_FOES.slice(0, n);
  return Array.from({ length: n }, () => FOE as FoeKey);
};

// --- the hero ----------------------------------------------------------------

interface Hero {
  level: number;
  maxHp: number;
  maxMp: number;
  atk: number;
  def: number;
  spells: Spell[];
  skills: Skill[]; // only with --skills
  resists: { poison: boolean; freeze: boolean };
  attrs: Attrs; // SPD, CRIT, REGEN (attributes.ts)
  edge: Edge; // the worn sword's nature (battleRules WEAPON_NATURE), its crit the hero's CRIT
}

// A hero of `level`: reset()'s Lv1 stats with every level-up applied —
// payout.ts settleLevels(): maxHp +5, maxMp +2, atk +1, def +1 a level —
// then the gear's bonus through the game's own effAtk/effDef/effMaxHp, and
// the attributes as GameState.attrs() adds them (no tonic), --attrs over them.
function makeHero(level: number, gear: BossCase["gear"] | null): Hero {
  GameState.reset();
  for (let l = 1; l < level; l++) {
    GameState.player.level += 1;
    GameState.player.maxHp = Math.min(MAX_HP, GameState.player.maxHp + 5);
    GameState.player.maxMp = Math.min(MAX_MP, GameState.player.maxMp + 2);
    GameState.player.atk += 1;
    GameState.player.def += 1;
  }
  for (const key of PERK_LIST) GameState.takePerk(key as keyof typeof PERKS);
  GameState.equipped.weapon = gear?.weapon ?? null;
  GameState.equipped.armor = gear?.armor ?? null;
  GameState.equipped.accessory = TALISMAN ? "talisman" : (WEAR ?? null);
  if (gear && REFINE > 0) GameState.refine = { [gear.weapon]: REFINE, [gear.armor]: REFINE };
  const worn = [GameState.equipped.weapon, GameState.equipped.armor, GameState.equipped.accessory].filter(
    (k): k is EquipmentKey => k !== null,
  );
  const attrs = { ...attrsFor(level, worn, { spd: 0, crit: 0, regen: 0 }), ...ATTRS_SET };
  // a meal multiplies the worn total, as BattleScene's playerAtk()/playerDef()
  return {
    level,
    maxHp: GameState.effMaxHp(),
    maxMp: GameState.player.maxMp,
    atk: Math.round(GameState.effAtk() * (1 + MEAL_ATK)),
    def: Math.round(GameState.effDef() * (1 + MEAL_DEF)),
    spells: SPELLS.filter((s) => level >= s.learnLevel),
    skills: SKILLS_ON ? SKILLS.filter((s) => level >= s.learnLevel) : [],
    resists: { poison: GameState.resists("poison"), freeze: GameState.resists("freeze") },
    attrs,
    edge: edgeOf(GameState.equipped.weapon, attrs.crit),
  };
}

// --- what a cast deals, on average (the --skills hero's pick, --skill-table) --

// an attack spell's damage (spellRoll), every roll of its spread
function spellMean(spell: Spell, weak: boolean, level: number): number {
  const power = grownPower(spell, level);
  const spread = Math.ceil(power / 2);
  let sum = 0;
  for (let r = 0; r < spread; r++) sum += Math.floor((power + r) * (weak ? WEAKNESS_MULT : 1));
  return sum / spread;
}

// a move's damage over all its hits (skillHit), crits counted, sampled once
// a move, ATK, DEF, weakness and flier; `weak` gives the foe the move's
// element as its weakness
const skillMeans = new Map<string, number>();
function skillMean(
  skill: Skill,
  level: number,
  atk: number,
  def: number,
  weak: boolean,
  flying = false,
  edge: Edge = edgeOf(null),
): number {
  const key = `${skill.name}:${level}:${atk}:${def}:${weak}:${flying}:${edge.defShare}:${edge.crit}`;
  let mean = skillMeans.get(key);
  if (mean === undefined) {
    const target = { atk, def, level, weakness: weak ? skill.element : undefined, flying, edge };
    let sum = 0;
    for (let i = 0; i < 20000; i++) for (let h = 0; h < skill.hits; h++) sum += skillHit(skill, target).dmg;
    mean = sum / 20000;
    skillMeans.set(key, mean);
  }
  return mean;
}

// a FIGHT's damage, crits counted, before the combo (rollDamage), sampled
// once an ATK and DEF
const fightMeans = new Map<string, number>();
function fightMean(atk: number, def: number, crit = CRIT_CHANCE): number {
  const key = `${atk}:${def}:${crit}`;
  let mean = fightMeans.get(key);
  if (mean === undefined) {
    let sum = 0;
    for (let i = 0; i < 20000; i++) sum += rollDamage(atk, def, Math.random, crit).dmg;
    mean = sum / 20000;
    fightMeans.set(key, mean);
  }
  return mean;
}

// --- one fight ---------------------------------------------------------------

interface Outcome {
  won: boolean;
  rounds: number;
  taken: number; // damage the hero took, poison ticks included
  gauge: number; // LIMIT the fight filled (limit.ts), uncapped
  ko: boolean; // the hero fell (a fight lost to a FLEE is not one)
  foes: number; // how many it was fought against
  ms: number; // the ATB clock's run, the actions' own time left out (0 --turns)
  mp: number; // MP the hero spent on spells and skills
}

type Action =
  | { kind: "fight" }
  | { kind: "potion" }
  | { kind: "hiPotion" }
  | { kind: "elixir" }
  | { kind: "defend" }
  | { kind: "limit" }
  | { kind: "magic"; spell: Spell }
  | { kind: "skill"; skill: Skill };

// one foe and BattleScene's per-battle state on it (init()): a pack's foes
// have each their own, the hero's side is the fight's
interface FoeState {
  foe: Foe;
  actor: AtbActor; // its ATB gauge (atb.ts foeActor)
  tell: BossTell | undefined;
  // BattleScene BREATHS: a breath streams out where a blow lunges in, so it
  // can't be PARRIED (the guard as ever)
  breath: boolean;
  enraged: boolean;
  charging: boolean;
  tellCooldown: number;
  enemyDot: number | null; // turns left (burn: FIRE's effect)
  dotKind: "PSN" | "BRN" | null;
  chillLost: number;
  chilled: boolean;
  stuck: boolean;
  // BattleScene staggered: a parried wind-up strike costs the foe its next turn
  staggered: boolean;
  // the foe's move (BattleScene rollIntent(), enemyMove()): no gold in the
  // sim, so SNATCH is its half blow and is only kept from repeating
  intent: boolean;
  moved: boolean;
  buffed: boolean;
  snatched: boolean;
  movesUsed: number;
  armor: { def: number; turns: number } | null;
  // the one announced (battleRules nextMove: a species' first or second)
  intentMove: ReturnType<typeof nextMove>;
  // EVADE up (BattleScene foeBuff "EVADE", dodged()): the hero's next hit misses
  evading: boolean;
  // FLEE: the foe ran with the gold, out of the fight unfelled
  fled: boolean;
  // the LIMIT blow's own damage on it, which fills nothing
  limitDmg: number;
  // off the ATB clock, felled or fled (atb.ts dropAtb)
  dropped: boolean;
}

function fight(hero: Hero, keys: FoeKey[], wolf: boolean, bond: number): Outcome {
  const n = keys.length;
  const foes: FoeState[] = keys.map((key, slot): FoeState => {
    const foe: Foe = scaleEnemy(ENEMIES[key], {
      night: false,
      arena: false,
      abyss: ABYSS === null ? null : { floor: ABYSS, guardian: true },
      ng: NG_SCALE,
      elite: eliteKind,
    });
    // --pack-hp: each foe of a pack that much sturdier
    if (n > 1 && PACK_HP !== 1) foe.hp = foe.curHp = Math.max(1, Math.round(foe.hp * PACK_HP));
    return {
      foe,
      actor: foeActor(slot),
      tell: BOSS_TELLS[foe.name],
      breath: BREATHERS.has(foe.name),
      enraged: false,
      charging: false,
      tellCooldown: 0,
      enemyDot: null,
      dotKind: null,
      chillLost: 0,
      chilled: false,
      stuck: false,
      staggered: false,
      intent: false,
      moved: false,
      buffed: false,
      snatched: false,
      movesUsed: 0,
      armor: null,
      intentMove: null,
      evading: false,
      fled: false,
      limitDmg: 0,
      dropped: false,
    };
  });
  let hp = hero.maxHp;
  let mp = hero.maxMp;
  let potions = POTIONS;
  let hiPotions = HIPOTIONS;
  let elixirs = ELIXIRS;
  // BattleScene's per-battle state (init()), the hero's side
  let combo = 0;
  let opened = false;
  let poisonTurns = 0;
  let frozen = false;
  let freezeGrace = 0;
  let wardTurns = 0;
  let defending = false;
  // still in the fight: neither felled nor fled
  const live = (f: FoeState): boolean => !f.fled && f.foe.curHp > 0;
  // the hero's and the WOLF's mark: the first foe still up, the next once it
  // falls (with none left the fight is over before anyone asks). BattleScene
  // hands a fallen mark to the nearest foe left by x (FOE_XS), the same one
  // here since the sim's hero never picks a mark of its own: from the leader
  // on, the nearest standing is the lowest slot standing.
  const target = (): FoeState => foes.find(live) ?? foes[0];
  // BattleScene react(): the status spent, the cast's multiplier and what it adds
  const react = (f: FoeState, element: Elem): { mult: number; extra: number } => {
    const kind = reactionOf(element, { dot: f.enemyDot === null ? null : f.dotKind, chilled: f.chilled });
    if (!kind) return { mult: 1, extra: 0 };
    const out = reactionDamage(kind, Math.max(1, Math.round(f.foe.hp * COMPANION_DOT_PCT)), f.enemyDot ?? 0);
    if (kind === "shatter") {
      f.chilled = false;
      f.foe.atk += f.chillLost;
      f.chillLost = 0;
    } else {
      f.enemyDot = null;
      f.dotKind = null;
    }
    return out;
  };
  const chill = (f: FoeState): void => {
    const before = f.foe.atk;
    f.chilled = true;
    f.foe.atk = Math.max(1, Math.round(before * COMPANION_CHILL_MULT));
    f.chillLost = before - f.foe.atk;
  };
  const dodged = (f: FoeState): boolean => {
    if (!f.evading) return false;
    f.evading = false;
    f.buffed = false;
    return true;
  };
  const rollIntent = (f: FoeState): void => {
    const immune = (status?: "poison" | "freeze"): boolean => (status === "poison" ? poisonTurns > 0 : frozen || freezeGrace > 0);
    const state = { moved: f.moved, buffed: f.buffed, snatched: f.snatched, gold: 1, immune, mp, field: ABYSS === null };
    f.moved = false;
    f.intentMove = f.charging ? null : nextMove(f.foe, state, { used: f.movesUsed, curHp: f.foe.curHp, hp: f.foe.hp });
    f.intent = f.intentMove !== null;
    if (f.intentMove?.at) f.movesUsed += 1;
  };
  for (const f of foes) rollIntent(f);
  let rounds = 0;
  let taken = 0;
  let parries = 0;
  let limitSpent = false;
  let mpSpent = 0;
  // the ATB clock's run so far (ms)
  let clockMs = 0;
  // what the fight has filled so far: the foes' HP gone over their HP all
  // told (BattleScene packHp: a pack felled fills it as one foe does;
  // regrowth not counted twice here, as its syncLimit would) and the hero's
  const packHp = foes.reduce((sum, f) => sum + f.foe.hp, 0);
  const gauge = (): number => {
    let dealt = 0;
    for (const f of foes) dealt += f.foe.hp - Math.max(0, f.foe.curHp) - f.limitDmg;
    return (limitDealt(dealt, packHp) + limitTaken(taken, hero.maxHp) + parries * LIMIT_PARRY) * (1 + perk("surge"));
  };
  const done = (won: boolean): Outcome => ({ won, rounds, taken, gauge: gauge(), ko: hp <= 0, foes: n, ms: clockMs, mp: mpSpent });

  const hurt = (dmg: number): void => {
    hp = Math.max(0, hp - dmg);
    taken += dmg;
  };
  // BattleScene guardHit(): WARD halves a hit (no ORC here, so no BULWARK),
  // else DEFEND takes its share
  // (PARRY x0.7 and FIGHT's PERFECT x1.25 are the player's timing, left out: these are the numbers with neither)
  // (a heavy hit by DEFEND's heavy share, and COUNTERed: a FIGHT once the
  // hit is in, BattleScene counter(), `riposte` here, at the foe that struck)
  let counter = false;
  const guard = (raw: number, heavy = false): number => {
    if (wardTurns > 0) return guardedDamage(raw, true);
    if (!defending) return raw;
    if (heavy) counter = true;
    return defendedDamage(raw, heavy);
  };
  const riposte = (f: FoeState, frozenNow = false): void => {
    if (counter && hp > 0 && !frozenNow) playerAttack(f);
    counter = false;
  };
  // BattleScene enemyLunge(): the blow parried or not, on top of the guard
  const blow = (raw: number, heavy = false): boolean => {
    const parried = Math.random() < PARRY;
    if (parried) parries += 1;
    const dmg = guard(raw, heavy);
    hurt(parried ? parriedDamage(dmg) : dmg);
    return parried;
  };

  const choose = (t: FoeState): Action => {
    if (hp <= hero.maxHp * HP_LOW_SHARE) {
      if (elixirs > 0) return { kind: "elixir" };
      if (hiPotions > 0) return { kind: "hiPotion" };
      if (potions > 0) return { kind: "potion" };
      const heal = hero.spells.find((s) => s.kind === "heal");
      if (heal && mp >= grownCost(heal, hero.level)) return { kind: "magic", spell: heal };
    }
    const ward = hero.spells.find((s) => s.kind === "ward");
    // a boss's announced blast or flurry is braced for as its wind-up is; in
    // a pack any foe's, the CHG line naming whoever's it is
    const brace = !NOBRACE && foes.some((f) => live(f) && (f.charging || (BRACE && f.intent && f.intentMove?.kind === "blast")));
    if (brace && ward && !NOWARD && mp >= ward.cost && wardTurns === 0) return { kind: "magic", spell: ward };
    if (brace && wardTurns === 0) return { kind: "defend" };
    if (LIMIT !== null && !limitSpent && LIMIT + gauge() >= LIMIT_MAX) return { kind: "limit" };
    if (GREEDY) return greedy(t);
    const weak = hero.spells.find((s) => s.kind === "attack" && s.element !== undefined && s.element === t.foe.weakness);
    if (weak && mp >= grownCost(weak, hero.level)) return { kind: "magic", spell: weak };
    return { kind: "fight" };
  };

  // --skills: the most damage this turn (a poison or burn it would leave
  // counted whole, at its odds), else FIGHT
  const dotValue = (f: FoeState, effect: Skill["effect"] | Spell["effect"], weak: boolean): number => {
    if (!effect || f.enemyDot !== null || (effect.kind !== "burn" && effect.kind !== "poison")) return 0;
    if (effect.kind === "burn" && BURN_PROOF.includes(f.foe.name)) return 0;
    const odds = Math.min(1, effect.chance * (weak ? SPELL_EFFECT_WEAK_MULT : 1));
    return odds * COMPANION_DOT_TURNS * Math.max(1, Math.round(f.foe.hp * COMPANION_DOT_PCT));
  };
  // a cast's damage with the reaction it would set off now (battleRules
  // REACTIONS), less what the status it spends had left to tick: the greedy
  // hero takes a reaction when it is the most damage, as a player reading the
  // skill list's INFO line would, and never plays a set-up for one (a hero
  // that did, THORNS then FIRE and the like, lost as much as one that never
  // used the list: MOSS 86% of max HP against 58%)
  const reacted = (f: FoeState, mean: number, element: Elem): number => {
    const kind = reactionOf(element, { dot: f.enemyDot === null ? null : f.dotKind, chilled: f.chilled });
    if (!kind) return mean;
    const tick = Math.max(1, Math.round(f.foe.hp * COMPANION_DOT_PCT));
    const { mult, extra } = reactionDamage(kind, tick, f.enemyDot ?? 0);
    return mean * mult + extra - (kind === "shatter" ? 0 : tick * (f.enemyDot ?? 0));
  };
  // whether a move's element is `f`'s weakness
  const weakOn = (move: Skill | Spell, f: FoeState): boolean => move.element !== undefined && move.element === f.foe.weakness;
  // An ALL move's rest (battleRules splashes, BattleScene splashFoes): the
  // other foes still up, QUAKE's no flier; none at --aoe-splash 0
  const restOf = (move: Skill | Spell, t: FoeState): FoeState[] =>
    AOE > 0 ? foes.filter((f) => f !== t && live(f) && splashes(move, f.foe)) : [];
  // ...what the greedy hero counts it for: each one's mean share of its own
  // roll, at most the HP it has left
  const restValue = (move: Skill | Spell, t: FoeState): number =>
    restOf(move, t).reduce((sum, f) => {
      const weak = weakOn(move, f);
      const mean =
        "style" in move
          ? skillMean(move, hero.level, hero.atk, f.foe.def, weak, !!f.foe.flying, hero.edge)
          : spellMean(move, weak, hero.level);
      return sum + Math.min(f.foe.curHp, mean * AOE);
    }, 0);
  const greedy = (t: FoeState): Action => {
    const foe = t.foe;
    let best: Action = { kind: "fight" };
    let most = fightMean(hero.atk, edgedDef(foe.def, hero.edge), hero.edge.crit) * (1 + comboBonus(combo + 1) * (1 + perk("flow")));
    for (const spell of hero.spells) {
      if (spell.kind !== "attack" || mp < grownCost(spell, hero.level)) continue;
      const weak = weakOn(spell, t);
      const value = reacted(t, spellMean(spell, weak, hero.level), spell.element) + dotValue(t, spell.effect, weak) + restValue(spell, t);
      if (value > most) [best, most] = [{ kind: "magic", spell }, value];
    }
    for (const skill of hero.skills) {
      if (mp < skillCost(skill, hero.maxMp, hero.level) || (skill.grounded && foe.flying)) continue;
      const weak = weakOn(skill, t);
      const value =
        reacted(t, skillMean(skill, hero.level, hero.atk, foe.def, weak, !!foe.flying, hero.edge), skill.element) +
        dotValue(t, skill.effect, weak) +
        restValue(skill, t);
      if (value > most) [best, most] = [{ kind: "skill", skill }, value];
    }
    return best;
  };

  // BattleScene spellEffectCanLand(): whether a cast's effect could take on `f`
  const canLand = (f: FoeState, kind: SkillEffect): boolean =>
    kind === "burn"
      ? f.enemyDot === null && !BURN_PROOF.includes(f.foe.name)
      : kind === "poison"
        ? f.enemyDot === null
        : kind === "chill"
          ? !f.chilled && !CHILL_PROOF.includes(f.foe.name)
          : !f.stuck && !f.foe.boss && !f.foe.giant;
  // BattleScene rollEffect(): rolled up front, at its odds, x2 on a weakness
  const rollEffect = (f: FoeState, fx: Skill["effect"], weak: boolean): SkillEffect | null =>
    fx && canLand(f, fx.kind) && Math.random() < fx.chance * (weak ? SPELL_EFFECT_WEAK_MULT : 1) ? fx.kind : null;
  // BattleScene landSpellEffect() / landSkillEffect()
  const landEffect = (f: FoeState, effect: SkillEffect): void => {
    if (effect === "burn" || effect === "poison") {
      f.enemyDot = COMPANION_DOT_TURNS;
      f.dotKind = effect === "burn" ? "BRN" : "PSN";
    } else if (effect === "chill") {
      chill(f);
    } else f.stuck = true;
  };

  // BattleScene playerAttack(): the blow counts in the combo once it lands,
  // and an EVADE's miss breaks it, as a dodged spell's does
  const playerAttack = (t: FoeState): void => {
    const foe = t.foe;
    // a stuck foe takes it as a crit
    const roll = rollDamage(hero.atk, edgedDef(foe.def, hero.edge), Math.random, hero.edge.crit);
    const dmg = roll.crit || !t.stuck ? roll.dmg : roll.dmg * CRIT_MULT;
    // QUICK's first FIGHT, SEAR's burn (battleRules WEAPON_NATURE)
    const opener = opened ? 1 : hero.edge.opener;
    opened = true;
    if (dodged(t)) {
      combo = 0;
      return;
    }
    combo += 1;
    const total = Math.max(1, Math.floor(dmg * (1 + comboBonus(combo) * (1 + perk("flow"))) * opener));
    const perfect = Math.random() < PERFECT;
    foe.curHp = Math.max(0, foe.curHp - (perfect ? perfectDamage(total) : total));
    if (perfect) mp = Math.min(hero.maxMp, mp + perfectMp(hero.maxMp));
    if (foe.curHp > 0 && t.enemyDot === null && !BURN_PROOF.includes(foe.name) && Math.random() < hero.edge.burn) {
      t.enemyDot = COMPANION_DOT_TURNS;
      t.dotKind = "BRN";
    }
  };

  // BattleScene castSpell() + spellEffectCanLand() + landSpellEffect(); an
  // ALL spell's rest struck as its blow lands (splashHit, settleSplash), the
  // target's EVADE or not
  const cast = (spell: Spell, t: FoeState): void => {
    const foe = t.foe;
    const cost = grownCost(spell, hero.level);
    mp -= cost;
    mpSpent += cost;
    for (const f of restOf(spell, t)) {
      const effect = rollEffect(f, spell.effect, weakOn(spell, f));
      if (dodged(f)) continue;
      f.foe.curHp = Math.max(0, f.foe.curHp - splashDamage(spellRoll(spell, f.foe.weakness, hero.level).dmg, AOE));
      if (effect && f.foe.curHp > 0) landEffect(f, effect);
    }
    if (spell.kind === "heal") {
      combo = 0;
      hp += Math.min(hero.maxHp - hp, spell.power);
      poisonTurns = 0;
      return;
    }
    if (spell.kind === "ward") {
      combo = 0;
      wardTurns = WARD_TURNS;
      return;
    }
    if (dodged(t)) {
      combo = 0;
      return;
    }
    const { dmg, weak } = spellRoll(spell, foe.weakness, hero.level);
    // CHAIN: a weakness hit is one more in the combo, any other cast resets it
    combo = weak ? combo + 1 : 0;
    const effect = rollEffect(t, spell.effect, weak);
    const reaction = react(t, spell.element);
    foe.curHp = Math.max(0, foe.curHp - (Math.round(dmg * reaction.mult) + reaction.extra));
    if (!effect || foe.curHp <= 0) return;
    landEffect(t, effect);
  };

  // BattleScene castSkill() + spellEffectCanLand() + landSkillEffect(): the
  // effect rolled before the hits, landed if the foe outlives them; a hit
  // the foe is already down for isn't thrown. An ALL move's rest are struck
  // at each of its beats, the target down or not (splashHit), each its own
  // effect after (settleSplash).
  const useSkill = (skill: Skill, t: FoeState): void => {
    const foe = t.foe;
    const cost = skillCost(skill, hero.maxMp, hero.level);
    mp -= cost;
    mpSpent += cost;
    const weak = weakOn(skill, t);
    const effect = rollEffect(t, skill.effect, weak);
    const rest = restOf(skill, t).map((f) => ({ f, effect: rollEffect(f, skill.effect, weakOn(skill, f)), landed: 0 }));
    const target = (f: FoeState) => ({
      atk: hero.atk,
      def: f.foe.def,
      level: hero.level,
      weakness: f.foe.weakness,
      flying: f.foe.flying,
      edge: hero.edge,
    });
    let total = 0;
    let landed = 0;
    let reaction: { mult: number; extra: number } | undefined;
    for (let i = 0; i < skill.hits; i++) {
      // BattleScene castSkill(): an EVADE takes the first hit
      if (foe.curHp > 0 && !(i === 0 && dodged(t))) {
        landed += 1;
        const rolled = skillHit(skill, target(t)).dmg;
        reaction ??= react(t, skill.element);
        const dmg = Math.round(rolled * reaction.mult) + (i === 0 ? reaction.extra : 0);
        foe.curHp = Math.max(0, foe.curHp - dmg);
        total += dmg;
      }
      for (const r of rest) {
        if (r.f.foe.curHp <= 0 || (i === 0 && dodged(r.f))) continue;
        r.landed += 1;
        r.f.foe.curHp = Math.max(0, r.f.foe.curHp - splashDamage(skillHit(skill, target(r.f)).dmg, AOE));
      }
    }
    for (const r of rest) if (r.effect && r.landed > 0 && r.f.foe.curHp > 0) landEffect(r.f, r.effect);
    // the EVADE took it whole (a one-hit move): a miss, no combo or effect
    if (landed === 0) {
      combo = 0;
      return;
    }
    // CHAIN, as an attack spell; a weapon tech one more hit, as a FIGHT
    combo = weak || skill.style === "weapon" ? combo + 1 : 0;
    if (skill.drain) hp += Math.min(hero.maxHp - hp, Math.ceil(total * skill.drain));
    if (!effect || foe.curHp <= 0) return;
    landEffect(t, effect);
  };

  // BattleScene companionAttack() + companionSkill("double"): a WOLF only
  const companion = (t: FoeState): void => {
    const foe = t.foe;
    const atk = Math.round(companionAtk(WOLF, hero.level, bond) * (1 + perk("pack")));
    if (COMPANION_SKILLS[WOLF.name].kind !== "double") throw new Error("the sim only knows the WOLF's DOUBLE BITE");
    if (Math.random() < companionSkillChance(bond)) {
      for (let bite = 0; bite < 2 && foe.curHp > 0; bite++) {
        const { dmg } = rollDamage(atk, foe.def);
        foe.curHp = Math.max(0, foe.curHp - Math.max(1, Math.floor(dmg * COMPANION_DOUBLE_MULT)));
      }
      return;
    }
    foe.curHp = Math.max(0, foe.curHp - rollDamage(atk, foe.def).dmg);
  };

  // BattleScene rollSpecial()
  const rollSpecial = (f: FoeState): string | undefined => {
    const special = f.foe.special;
    if (!special || Math.random() >= special.chance) return undefined;
    if (special.kind === "poison" && poisonTurns > 0) return undefined;
    if (special.kind === "freeze" && (frozen || freezeGrace > 0)) return undefined;
    if (special.kind === "regen" && f.foe.curHp >= f.foe.hp) return undefined;
    return special.kind;
  };

  // BattleScene enemyTurn(), with enemyDotTick(), enrage(), bossTell(),
  // bossStrike() and regenerate() inlined in the order it calls them
  const enemyTurn = (f: FoeState): void => {
    const foe = f.foe;
    const tell = f.tell;
    if (f.enemyDot !== null) {
      f.enemyDot -= 1;
      const dot = Math.min(Math.max(1, Math.round(foe.hp * COMPANION_DOT_PCT)), foe.curHp - 1);
      if (dot > 0) foe.curHp -= dot;
      if (f.enemyDot === 0) f.enemyDot = null;
    }
    if ((foe.boss || foe.giant) && !f.enraged && foe.curHp <= foe.hp * ENRAGE_HP_SHARE) {
      f.enraged = true;
      foe.atk = Math.round(foe.atk * ENRAGE_ATK_MULT);
    }
    if (f.stuck) {
      f.stuck = false;
      return;
    }
    if (f.staggered) {
      f.staggered = false;
      return;
    }
    const move = f.intentMove;
    if (f.intent && move) {
      f.intent = false;
      f.intentMove = null;
      f.moved = true;
      if (freezeGrace > 0) freezeGrace -= 1;
      const kind = move.kind;
      if (kind === "howl") {
        foe.atk = Math.round(foe.atk * MOVE_HOWL_ATK);
        f.buffed = true;
        blow(rollDamage(foe.atk, hero.def).dmg);
      } else if (kind === "harden" || kind === "armor") {
        const def = hardenDef(foe.atk);
        foe.def += def;
        f.buffed = true;
        if (kind === "armor") f.armor = { def, turns: move.turns ?? 2 };
      } else if (kind === "flurry") {
        // a boss's blows stop at their share of the move's cap
        const hits = move.hits ?? 2;
        const cap = move.at ? flurryCap(hero.maxHp, hits) : Number.POSITIVE_INFINITY;
        for (let i = 0; i < hits && hp > 0; i++)
          blow(Math.min(cap, moveDamage(rollDamage(foe.atk, hero.def).dmg, move.mult ?? MOVE_FLURRY_MULT)));
      } else if (kind === "afflict") {
        if (!blow(rollDamage(foe.atk, hero.def).dmg) && hp > 0) {
          if (move.status === "poison" && !hero.resists.poison) poisonTurns = POISON_TURNS;
          else if (move.status === "freeze" && !hero.resists.freeze) frozen = true;
        }
      } else if (kind === "blast") {
        // BattleScene enemyBlast(): no PARRY, the guard as ever
        hurt(guard(bossBlastDamage(foe.atk, (move.mult ?? 1) * foe.heavy, hero.def, hero.maxHp), true));
        if (move.poison && hp > 0 && poisonTurns === 0 && !hero.resists.poison) poisonTurns = POISON_TURNS;
        riposte(f);
        if (foe.curHp <= 0) return;
      } else if (kind === "flee") {
        // BattleScene enemyFlee(): gone, out of the fight (a lone foe's
        // takes the fight with it)
        f.fled = true;
        return;
      } else if (kind === "evade") {
        f.evading = true;
        f.buffed = true;
      } else if (kind === "sap") {
        if (!blow(rollDamage(foe.atk, hero.def).dmg)) mp -= sapMp(mp, hero.maxMp);
      } else if (kind === "snatch") {
        if (!blow(moveDamage(rollDamage(foe.atk, hero.def).dmg, MOVE_SNATCH_MULT))) f.snatched = true;
      } else {
        const before = hp;
        if (!blow(rollDamage(foe.atk, hero.def).dmg) && hp > 0) foe.curHp += Math.min(before - hp, foe.hp - foe.curHp);
      }
      // a boss's is on top of its turn
      if (!move.at || hp <= 0) return;
    }
    if (tell && f.charging) {
      const canFreeze = !!tell.freezes && !frozen && freezeGrace === 0;
      if (freezeGrace > 0) freezeGrace -= 1;
      f.charging = false;
      f.tellCooldown = BOSS_TELL_COOLDOWN;
      const raw = bossStrikeDamage(foe.atk, tell.mult * foe.heavy, hero.def, hero.maxHp);
      let parried = false;
      if (f.breath) hurt(guard(raw, true));
      else parried = blow(raw, true);
      if (parried && hp > 0) f.staggered = true;
      if (hp > 0 && canFreeze && !parried && !hero.resists.freeze) frozen = true;
      riposte(f, frozen);
      return;
    }
    if (tell && f.tellCooldown > 0) f.tellCooldown -= 1;
    else if (tell && !frozen && Math.random() < (tell.chance ?? BOSS_TELL_CHANCE)) {
      if (freezeGrace > 0) freezeGrace -= 1;
      f.charging = true;
      return;
    }
    const special = rollSpecial(f);
    if (freezeGrace > 0) freezeGrace -= 1;
    if (special === "regen") {
      foe.curHp += regenAmount(foe.hp, foe.curHp);
      return;
    }
    if (blow(rollDamage(foe.atk, hero.def).dmg) || hp <= 0) return;
    // BattleScene enemyTurn(): a resist accessory takes the hit, not the status
    if (special === "poison" && !hero.resists.poison) poisonTurns = POISON_TURNS;
    else if (special === "freeze" && !hero.resists.freeze) frozen = true;
  };

  // BattleScene enemyTurn(): the act, ARMOR's count, the next intent
  const foeTurn = (f: FoeState): void => {
    const armored = f.armor;
    enemyTurn(f);
    if (armored && f.armor === armored && --armored.turns <= 0) {
      f.foe.def -= armored.def;
      f.armor = null;
      f.buffed = false;
    }
    if (!f.intent && hp > 0 && f.foe.curHp > 0) rollIntent(f);
  };

  // the hero's gauge full (the turn's start --turns): its poison ticks (never
  // to 0 HP, poisonTickDamage), then REGEN heals (BattleScene regenTick)
  const heroReady = (): void => {
    if (poisonTurns > 0) {
      hurt(poisonTickDamage(hero.maxHp, hp));
      poisonTurns -= 1;
    }
    hp += regenHeal(hero.maxHp, hp, hero.attrs.regen);
  };

  // the hero's move, which ends its last DEFEND (thawing too): a frozen
  // hero's turn spent thawing
  const heroAct = (): void => {
    rounds += 1;
    defending = false;
    if (frozen) {
      frozen = false;
      freezeGrace = FREEZE_GRACE_TURNS;
    } else {
      const t = target();
      const action = choose(t);
      if (action.kind === "fight") playerAttack(t);
      else if (action.kind === "magic") cast(action.spell, t);
      else if (action.kind === "skill") useSkill(action.skill, t);
      else if (action.kind === "limit") {
        // BattleScene limitBreak(): the combo is left as it is
        limitSpent = true;
        const dmg = Math.min(t.foe.curHp, Math.round(limitDamage(hero.atk, t.foe.def) * (1 + perk("break"))));
        t.limitDmg += dmg;
        t.foe.curHp -= dmg;
      } else if (action.kind === "defend") {
        // BattleScene defend(): the combo holds
        defending = true;
      } else if (action.kind === "elixir") {
        combo = 0;
        elixirs -= 1;
        hp = hero.maxHp;
        mp = hero.maxMp;
        poisonTurns = 0;
      } else if (action.kind === "hiPotion") {
        combo = 0;
        hiPotions -= 1;
        hp += Math.min(hero.maxHp - hp, HI_POTION_HP);
        poisonTurns = 0;
      } else {
        combo = 0;
        potions -= 1;
        hp += Math.min(hero.maxHp - hp, POTION_HP);
        poisonTurns = 0;
      }
    }
  };

  // the foe's action: a SWIFT elite may act again at once, then WARD counts
  // it if both are still standing (BattleScene foeTurn(), tickWard(): in a
  // pack every foe's action counts)
  const foeAct = (f: FoeState): void => {
    const again = !f.stuck && !f.staggered && actsAgain(eliteKind);
    foeTurn(f);
    if (!f.fled && again && !f.charging && !f.staggered && hp > 0 && f.foe.curHp > 0) foeTurn(f);
    if (wardTurns > 0 && hp > 0 && live(f)) wardTurns -= 1;
  };

  // the fight's end once it has come: the hero fell, lost, judged first as
  // BattleScene does; else none left, won if one was felled (a COUNTER's
  // blow too) and lost if all ran (FLEE, with the gold)
  const over = (): Outcome | null => {
    if (hp <= 0) return done(false);
    if (foes.some(live)) return null;
    return done(foes.some((f) => !f.fled));
  };

  if (TURNS) {
    // the turn-based order from before ATB: poison tick, hero, companion, the
    // foes in their slots' order, WARD ticking at each
    for (;;) {
      heroReady();
      heroAct();
      let end = over();
      if (!end && wolf) {
        companion(target());
        end = over();
      }
      for (const f of foes) {
        if (end) break;
        if (!live(f)) continue;
        foeAct(f);
        end = over();
      }
      if (end) return end;
    }
  }

  // BattleScene's ATB loop: the clock runs to the next gauge to fill or to
  // the close of the hero's menu, whichever comes first, an action taking no
  // clock time (see the header). The fills come in advanceAtb's order (hero,
  // companion, foe, foe1 .. foe4 on a tie). A pack's foes fill slower, the
  // leader first full when a lone foe is and the rest seconds apart after it
  // (pack.ts packGauges).
  // (--foe-fill and --boss-fill go in as foeMult over atb.ts's FOE_FILL_MS,
  // boss left false; --hero-fill and --companion-fill are set on the clock)
  const foeScale = FOE_FILL / FOE_FILL_MS;
  const bossMult = foes.some((f) => !!(f.foe.boss || f.foe.giant)) ? BOSS_FILL : 1;
  const clock = createAtb({
    companion: wolf,
    spd: hero.attrs.spd,
    ...(n > 1
      ? {
          foes: n,
          foeMult: foeScale * bossMult * FILL_MULT[n],
          ...packGauges(n, { fill: foeScale * FILL_MULT[n], firstMs: FIRST_MS, gapMs: GAP_MS[n] }),
        }
      : { foeMult: foeScale * bossMult }),
    jitter: { hero: JITTER_HERO, companion: JITTER_WOLF, foe: JITTER },
  });
  if (HERO_FILL !== HERO_FILL_MS) clock.base.hero = clock.ms.hero = heroFillMs(hero.attrs.spd) * (HERO_FILL / HERO_FILL_MS);
  if (wolf && COMPANION_FILL !== COMPANION_FILL_MS) clock.base.companion = clock.ms.companion = COMPANION_FILL;
  const queue: AtbActor[] = [];
  // ms the hero's open menu has left (--think); null while its gauge fills
  let menu: number | null = null;
  for (;;) {
    const end = over();
    if (end) return end;
    // a foe felled or fled leaves the clock and the line of full gauges
    for (const f of foes) {
      if (f.dropped || live(f)) continue;
      f.dropped = true;
      dropAtb(clock, f.actor);
      const waiting = queue.indexOf(f.actor);
      if (waiting >= 0) queue.splice(waiting, 1);
    }
    // the menu closing as a gauge fills is a tie, the hero's move first; a
    // hero frozen with its menu open, or frozen when its gauge fills, loses
    // the READY then and there (heroAct thaws it, no move)
    if (menu !== null && (menu <= ATB_TIE_MS || frozen)) {
      menu = null;
      heroAct();
      spendAtb(clock, "hero");
      continue;
    }
    const actor = queue.shift();
    if (actor === "hero") {
      heroReady();
      menu = THINK + (THINK_SPREAD > 0 ? (Math.random() * 2 - 1) * THINK_SPREAD : 0);
    } else if (actor === "companion") {
      companion(target());
      spendAtb(clock, actor);
    } else if (actor) {
      const f = foes.find((x) => x.actor === actor) ?? foes[0];
      foeAct(f);
      spendAtb(clock, actor);
      // BattleScene bossTell, rollIntent: an announced blow leaves the hero a
      // turn to answer it (atb.ts announceAtb; no action takes clock time
      // here, so its fill is the base's)
      if (f.charging || f.intent) announceAtb(clock, actor);
    } else {
      let dt = menu ?? Infinity;
      for (const a of ATB_ACTORS) if (clock.fill[a] < 1) dt = Math.min(dt, (1 - clock.fill[a]) * clock.ms[a]);
      if (menu !== null) menu -= dt;
      clockMs += dt;
      // advanceAtb moves at most MAX_STEP_MS a call: the wait in steps
      let left = dt;
      do {
        const step = Math.min(left, MAX_STEP_MS);
        queue.push(...advanceAtb(clock, step));
        left -= step;
      } while (left > 0);
    }
  }
}

// --- the tables --------------------------------------------------------------

interface Cell {
  win: number; // 0..1
  rounds: number; // mean, all fights
  lost: number; // mean damage taken / max HP, all fights
  gauge: number; // mean LIMIT filled, all fights
}

function cell(boss: BossCase, level: number, gear: boolean, wolf: boolean): Cell {
  const hero = makeHero(level, gear ? boss.gear : null);
  const bond = BOND ?? Math.min(5, Math.floor(level / 4));
  let wins = 0;
  let rounds = 0;
  let lost = 0;
  let gauge = 0;
  for (let i = 0; i < N; i++) {
    const o = fight(hero, [boss.key], wolf, bond);
    if (o.won) wins += 1;
    rounds += o.rounds;
    lost += o.taken / hero.maxHp;
    gauge += o.gauge;
  }
  return { win: wins / N, rounds: rounds / N, lost: lost / N, gauge: gauge / N };
}

interface PackCell extends Cell {
  ko: number; // 0..1, the hero fell
  perFoe: number; // mean damage taken / max HP / the foes fought, all fights
  secs: number; // mean ATB clock a fight, s (the actions' own time left out)
  mp: number; // mean MP spent a fight (--skills / --greedy)
}

// a pack's cell: N fights against packOf(size), the hero in `gear` or none
function packCell(size: PackSize, level: number, gear: BossCase["gear"] | null, wolf: boolean): PackCell {
  const hero = makeHero(level, gear);
  const bond = BOND ?? Math.min(5, Math.floor(level / 4));
  const sum = { win: 0, ko: 0, rounds: 0, lost: 0, perFoe: 0, gauge: 0, ms: 0, mp: 0 };
  for (let i = 0; i < N; i++) {
    const o = fight(hero, packOf(size), wolf, bond);
    if (o.won) sum.win += 1;
    if (o.ko) sum.ko += 1;
    sum.rounds += o.rounds;
    sum.lost += o.taken / hero.maxHp;
    sum.perFoe += o.taken / hero.maxHp / o.foes;
    sum.gauge += o.gauge;
    sum.ms += o.ms;
    sum.mp += o.mp;
  }
  return {
    win: sum.win / N,
    ko: sum.ko / N,
    rounds: sum.rounds / N,
    lost: sum.lost / N,
    perFoe: sum.perFoe / N,
    gauge: sum.gauge / N,
    secs: sum.ms / N / 1000,
    mp: sum.mp / N,
  };
}

const COLS = [
  { label: "WOLF+GEAR", gear: true, wolf: true },
  { label: "WOLF+NONE", gear: false, wolf: true },
  { label: "SOLO+GEAR", gear: true, wolf: false },
  { label: "SOLO+NONE", gear: false, wolf: false },
];
const pct = (x: number): string => `${Math.round(x * 100)}%`.padStart(4);
const fmt = (c: Cell): string =>
  `${pct(c.win)} ${c.rounds.toFixed(1).padStart(5)} ${pct(c.lost)}${LIMIT === null ? "" : ` L+${Math.round(c.gauge)}`.padEnd(6)}`;

// --pack's table: under each level a row a pack size, the GEAR columns. `xN`
// is a foe's share of the HP lost against the lone fight's (the size-1 row),
// which pack.ts aims at 1.3 or under with the win as sure as a lone fight's.
const share = (x: number): string => `${(x * 100).toFixed(1)}%`.padStart(6);
const packFmt = (c: PackCell, lone: PackCell | undefined): string =>
  `${pct(c.win)} ${pct(c.ko)} ${c.rounds.toFixed(1).padStart(5)} ${share(c.lost)} ${share(c.perFoe)} ` +
  `${lone && lone.perFoe > 0 ? `x${(c.perFoe / lone.perFoe).toFixed(2)}` : "    -"} ` +
  `${TURNS ? "     -" : `${c.secs.toFixed(1).padStart(5)}s`}${LIMIT === null ? "" : ` L+${Math.round(c.gauge)}`}` +
  `${GREEDY ? ` MP${c.mp.toFixed(1).padStart(5)}` : ""}`;
function packTables(): void {
  const [weapon, armor] = (opt("gear") ?? "sword,shield").split(",") as [EquipmentKey, EquipmentKey];
  const cols = COLS.filter((c) => c.gear);
  const field = REGION && (FIELD_FOES[REGION] as readonly (readonly [string, number])[]);
  const foe = ENEMIES[FOE ?? ""];
  const what = field
    ? `${REGION?.toUpperCase()}: ${field.map(([key, upTo], i) => `${ENEMIES[key].name} ${Math.round((upTo - (field[i - 1]?.[1] ?? 0)) * 100)}%`).join(", ")}, each foe rolled`
    : PACK_FOES
      ? `${PACK_FOES.map((key) => ENEMIES[key].name).join(", ")} (the first N)`
      : `${foe.name} x N  HP ${foe.hp} ATK ${foe.atk} DEF ${foe.def} weak ${foe.weakness ?? "-"}`;
  const weights = Object.entries(SIZE_WEIGHTS)
    .map(([n, w]) => `${n}:${w}`)
    .join(" ");
  console.log(
    `PACK  fill ${PACK_SIZES_OVER_1.map((n) => `x${FILL_MULT[n]}`).join(" ")} (2..${PACK_MAX} foes), first ${FIRST_MS}ms, ` +
      `gap ${PACK_SIZES_OVER_1.map((n) => GAP_MS[n]).join(" ")}ms, HP x${PACK_HP}, mix ${weights}` +
      `${GREEDY ? `, ALL moves' rest x${AOE}` : ""}`,
  );
  console.log(
    "each cell: win%  KO% (the hero fell)  mean rounds  HP lost a fight, and a foe (% of max HP)  a foe's against the lone fight's  ATB clock a fight" +
      (GREEDY ? "  MP spent a fight" : ""),
  );
  console.log(`\n== ${what}  ${weapon}+${armor} ==`);
  console.log(`LV  N    ${cols.map((c) => c.label.padEnd(42)).join("  ")}`);
  for (const level of levels) {
    const rows = PACK_SIZES.map((size) => ({
      size,
      cells: cols.map((c) => packCell(size, level, c.gear ? { weapon, armor } : null, c.wolf)),
    }));
    const lone = rows.find((r) => r.size === 1)?.cells;
    for (const { size, cells } of rows)
      console.log(`${String(level).padStart(2)}  ${String(size).padEnd(3)}  ${cells.map((c, i) => packFmt(c, lone?.[i])).join("  ")}`);
  }
}

// --skill-table: what each attack spell and SKILL-list move deals a cast
// (all its hits), against what a FIGHT (no combo) would: at the level it is
// learned, the hero there in the gear of the boss before it against the DEF
// of the region it is learned in (DEF 1 to Lv7, 2 to Lv12, 3 to Lv18, then
// 4), and at Lv30 (LATE), its CRIT the level's (FIGHT's and a one-hit
// weapon tech's, no sword nature). GAIN is the cast's damage over the FIGHT's, a MP:
// what the MP buys. WEAK is the cast on a foe weak to its element. What it
// leaves (poison, burn, chill, stun, HP) isn't in the damage.
const LATE = { level: 30, atk: 47, def: 5 }; // MYTHRIL's 41, the bestiary's +5, a PARTNER's +1
const regionDef = (lv: number): number => (lv < 8 ? 1 : lv < 13 ? 2 : lv < 19 ? 3 : 4);
if (args.includes("--skill-table")) {
  type Row = {
    name: string;
    lv: number;
    mp: (maxMp: number, level: number) => number;
    hits: number;
    at: (level: number, atk: number, def: number, weak: boolean, crit: number) => number;
    note: string;
  };
  const effectNote = (e: Skill["effect"]): string => (e ? `${e.kind} ${Math.round(e.chance * 100)}%` : "");
  const rows: Row[] = [
    ...SPELLS.filter((s) => s.kind === "attack").map(
      (s): Row => ({
        name: s.name,
        lv: s.learnLevel,
        mp: (_maxMp, level) => grownCost(s, level),
        hits: 1,
        at: (level, _atk, _def, weak, _crit) => spellMean(s, weak && s.element !== undefined, level),
        note: `SPELL ${[s.element, effectNote(s.effect)].filter(Boolean).join(", ")}`,
      }),
    ),
    ...SKILLS.map(
      (s): Row => ({
        name: s.name,
        lv: s.learnLevel,
        mp: (maxMp, level) => skillCost(s, maxMp, level),
        hits: s.hits,
        at: (level, atk, def, weak, crit) => skillMean(s, level, atk, def, weak && s.element !== undefined, false, edgeOf(null, crit)),
        note: [
          s.style === "weapon" ? `weapon x${s.mult}${s.hits > 1 ? " each" : ""}` : s.style,
          s.element,
          effectNote(s.effect),
          s.style === "blow" && s.pierce && "ignores DEF",
          s.style === "weapon" && s.defShare && `meets DEF x${s.defShare}`,
          s.style === "weapon" && s.crit && `crit ${s.crit * 100}%`,
          s.style === "weapon" && s.flierMult && `flier x${s.flierMult}`,
          s.drain && `drain ${s.drain * 100}%`,
          s.grounded && "misses fliers",
        ]
          .filter(Boolean)
          .join(", "),
      }),
    ),
  ].sort((a, b) => a.lv - b.lv);
  const f = (x: number, w = 6): string => x.toFixed(1).padStart(w);
  const late = makeHero(LATE.level, null);
  console.log("ATTACK SPELLS AND SKILL-LIST MOVES: mean damage a cast (all hits), and its gain over a FIGHT a MP");
  console.log(`${"".padEnd(13)}    | at its level                         | at Lv${LATE.level}, ATK ${LATE.atk} DEF ${LATE.def}`);
  console.log(`${"NAME".padEnd(13)} LV | ATK DEF MP    DMG  FIGHT  GAIN   WEAK | MP    DMG  GAIN xFIGHT | NOTE`);
  for (const r of rows) {
    const gear = [...BOSSES].reverse().find((b) => b.level <= r.lv)?.gear ?? BOSSES[0].gear;
    const hero = makeHero(r.lv, gear);
    const def = regionDef(r.lv);
    const mp = r.mp(hero.maxMp, r.lv);
    const dmg = r.at(r.lv, hero.atk, def, false, hero.attrs.crit);
    const fight = fightMean(hero.atk, def, heroCrit(hero.attrs.crit));
    const lateMp = r.mp(late.maxMp, LATE.level);
    const lateDmg = r.at(LATE.level, LATE.atk, LATE.def, false, late.attrs.crit);
    const lateFight = fightMean(LATE.atk, LATE.def, heroCrit(late.attrs.crit));
    console.log(
      `${r.name.padEnd(13)} ${String(r.lv).padStart(2)} | ${String(hero.atk).padStart(3)} ${String(def).padStart(3)} ${String(mp).padStart(2)} ` +
        `${f(dmg)} ${f(fight)} ${f((dmg - fight) / mp, 5)} ${f(r.at(r.lv, hero.atk, def, true, hero.attrs.crit))} | ${String(lateMp).padStart(2)} ` +
        `${f(lateDmg)} ${f((lateDmg - lateFight) / lateMp, 5)} ${f(lateDmg / lateFight, 5)}  | ${r.note}`,
    );
  }
  process.exit(0);
}

// --aoe-table: what each ALL move is worth a MP in a field pack, beside the
// best single move the hero has then (battleRules AOE_SPLASH's note). At its
// level and at Lv30, the hero as --skill-table has it (the gear of the boss
// before it), its packs off the field it is learned in (pack.ts FIELD_FOES;
// the volcano's from Lv19), led by the first foe it can reach (QUAKE's no
// flier), the target: GAIN is the cast's mean on the target and its rest's
// --aoe-splash share of their own rolls (each at most that foe's HP), less a
// FIGHT's on the target, over its MP, as --skill-table's; /BEST, that over the
// best GAIN of a move that isn't ALL on the same targets. N2..N5 a pack that
// many, MIX by PACK_SIZE_WEIGHTS, N1 the lone foe's. Reactions, effects and
// the combo left out.
const fieldAt = (lv: number): PackRegion => (lv < 8 ? "dungeon" : lv < 14 ? "forest" : lv < 19 ? "snow" : "volcano");
if (args.includes("--aoe-table")) {
  type Kind = (typeof ENEMIES)[string];
  const SAMPLES = 600;
  const sizes = [1, 2, 3, 4, 5];
  const attacks: (Skill | Spell)[] = [...SPELLS.filter((s) => s.kind === "attack"), ...SKILLS];
  const reaches = (m: Skill | Spell, f: Kind): boolean => !("grounded" in m && m.grounded && f.flying);
  const f2 = (x: number): string => x.toFixed(2).padStart(5);
  console.log(`ALL MOVES IN A FIELD PACK: GAIN a MP (rest x${AOE}), and that over the best single move's (/BEST)`);
  console.log(
    `${"NAME".padEnd(12)} LV FIELD   MP | ${sizes.map((n) => `N${n}`.padStart(5)).join(" ")}   MIX | /BEST ${sizes.map((n) => `N${n}`.padStart(4)).join(" ")}   MIX | BEST SINGLE`,
  );
  for (const m of attacks.filter((a) => a.aoe)) {
    for (const lv of [m.learnLevel, LATE.level]) {
      const gear = [...BOSSES].reverse().find((b) => b.level <= lv)?.gear ?? BOSSES[0].gear;
      const hero = makeHero(lv, gear);
      const field = fieldAt(lv);
      const cost = (k: Skill | Spell): number => ("style" in k ? skillCost(k, hero.maxMp, hero.level) : grownCost(k, hero.level));
      const mean = (k: Skill | Spell, f: Kind): number => {
        const weak = k.element !== undefined && k.element === f.weakness;
        return "style" in k ? skillMean(k, lv, hero.atk, f.def, weak, !!f.flying, hero.edge) : spellMean(k, weak, lv);
      };
      // packs of each size, the target first
      const packs = sizes.map((n) =>
        Array.from({ length: SAMPLES }, () => Array.from({ length: n }, () => ENEMIES[fieldFoe(field, Math.random())]))
          .map((p) => {
            const at = p.findIndex((f) => reaches(m, f));
            return at < 0 ? null : [p[at], ...p.filter((_, i) => i !== at)];
          })
          .filter((p): p is Kind[] => p !== null),
      );
      const avg = (ps: Kind[][], v: (p: Kind[]) => number): number => ps.reduce((s, p) => s + v(p), 0) / ps.length;
      const fight = (ps: Kind[][]): number => avg(ps, (p) => fightMean(hero.atk, edgedDef(p[0].def, hero.edge), hero.edge.crit));
      const gains = packs.map(
        (ps) =>
          (avg(ps, (p) => mean(m, p[0]) + p.slice(1).reduce((s, f) => s + (splashes(m, f) ? Math.min(f.hp, mean(m, f) * AOE) : 0), 0)) -
            fight(ps)) /
          cost(m),
      );
      // the best single move on the lone targets (the leaders are drawn alike at every size)
      const lone = packs[0];
      let best = { name: "-", gain: -Infinity };
      for (const k of attacks) {
        if (k.aoe || k.learnLevel > lv || !lone.every((p) => reaches(k, p[0]))) continue;
        const gain = (avg(lone, (p) => mean(k, p[0])) - fight(lone)) / cost(k);
        if (gain > best.gain) best = { name: k.name, gain };
      }
      const total = Object.values(PACK_SIZE_WEIGHTS).reduce((s, w) => s + w, 0);
      const mix = Object.entries(PACK_SIZE_WEIGHTS).reduce((s, [n, w]) => s + gains[Number(n) - 1] * w, 0) / total;
      console.log(
        `${m.name.padEnd(12)} ${String(lv).padStart(2)} ${field.padEnd(7)} ${String(cost(m)).padStart(2)} | ${gains.map(f2).join(" ")} ${f2(mix)} | ` +
          `      ${gains.map((g) => (g / best.gain).toFixed(1).padStart(4)).join(" ")} ${(mix / best.gain).toFixed(2).padStart(5)} | ${best.name} ${best.gain.toFixed(2)}`,
      );
    }
  }
  process.exit(0);
}

const started = Date.now();
const kit = [
  REFINE > 0 && `REFINE +${REFINE}`,
  args.includes("--forged") && "forged kit",
  ABYSS !== null && `ABYSS B${ABYSS} (x${(ABYSS === null ? 1 : 1 + 0.06 * (ABYSS - 1)).toFixed(2)})`,
  HIPOTIONS > 0 && `${HIPOTIONS} HI-POTION(s)`,
  ELIXIRS > 0 && `${ELIXIRS} ELIXIR(s)`,
  TALISMAN && "TALISMAN",
  MEAL && `meal ${MEAL}`,
  GREEDY && (SKILLS_ON ? "greedy, SKILLs" : "greedy, spells only"),
].filter(Boolean);
// the fill times when any is set off atb.ts's, and the jitter
const fillsOff =
  HERO_FILL !== HERO_FILL_MS || COMPANION_FILL !== COMPANION_FILL_MS || FOE_FILL !== FOE_FILL_MS || BOSS_FILL !== BOSS_FILL_MULT;
const fillNote = `${fillsOff ? `, fills hero ${HERO_FILL}ms WOLF ${COMPANION_FILL}ms foe ${FOE_FILL}ms boss x${BOSS_FILL}` : ""}, jitter foe ${JITTER} WOLF ${JITTER_WOLF}${JITTER_HERO > 0 ? ` hero ${JITTER_HERO}` : ""}`;
console.log(
  `BATTLE SIM  ${TURNS ? "turn-based" : `ATB, ${THINK}${THINK_SPREAD > 0 ? `±${THINK_SPREAD}` : ""}ms to pick${fillNote}`}, ${N} fights a cell, day, HARD ${NG}, ` +
    `${MEAL ? "" : "no meal, "}not rested, ${TALISMAN ? "" : "no accessory, "}no bestiary bonus, ` +
    `${POTIONS} POTION(s), WOLF bond ${BOND ?? "min(5, floor(level/4))"}${kit.length > 0 ? ` | ${kit.join(", ")}` : ""}`,
);
console.log(
  `attributes: ${
    Object.keys(ATTRS_SET).length > 0
      ? `set ${Object.entries(ATTRS_SET)
          .map(([k, v]) => `${k}=${v}`)
          .join(",")}, `
      : ""
  }` + `the level's and gear's otherwise (attributes.ts)${WEAR ? `, wearing ${WEAR}` : ""}`,
);
if (PACK_MODE) {
  packTables();
  console.log(`\n${((Date.now() - started) / 1000).toFixed(1)}s`);
  process.exit(0);
}
console.log("each cell: win%  mean rounds (the hero's turns)  damage taken as % of max HP (heals not subtracted)");
const gearName = (g: BossCase["gear"]): string => `${g.weapon}+${g.armor}`;
const summary: string[] = [];
for (const boss of bosses) {
  const def = ENEMIES[boss.key];
  console.log(
    `\n== ${def.name}  HP ${def.hp} ATK ${def.atk} DEF ${def.def} weak ${def.weakness ?? "-"}  intended Lv${boss.level} ${gearName(boss.gear)} ==`,
  );
  console.log(`LV  ${COLS.map((c) => c.label.padEnd(15)).join("  ")}`);
  const first: Record<string, number | null> = {};
  let atIntended: Cell | null = null;
  for (const level of levels) {
    const cells = COLS.map((c) => cell(boss, level, c.gear, c.wolf));
    console.log(`${String(level).padStart(2)}  ${cells.map(fmt).join("  ")}`);
    cells.forEach((c, i) => {
      if (c.win >= 0.9 && first[COLS[i].label] === undefined) first[COLS[i].label] = level;
    });
    if (level === boss.level) atIntended = cells[0];
  }
  const lv = (label: string): string => String(first[label] ?? "-").padStart(2);
  summary.push(
    `${boss.tag.padEnd(8)} ${lv("WOLF+GEAR")} / ${String(boss.todo.wolf).padStart(2)}      ${lv("SOLO+GEAR")} / ${String(boss.todo.solo).padStart(2)}      ` +
      (atIntended ? `Lv${boss.level}: ${fmt(atIntended)}` : "-"),
  );
}
console.log("\n== first level at 90% wins, intended gear: sim / noted ==");
console.log("BOSS     WOLF          SOLO          WOLF+GEAR at the intended level (win rounds dmg)");
for (const line of summary) console.log(line);
console.log(`\n${((Date.now() - started) / 1000).toFixed(1)}s`);
