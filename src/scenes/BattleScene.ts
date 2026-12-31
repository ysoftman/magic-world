import Phaser from "phaser";
import type { AbyssBout } from "../abyss";
import { ARENA_BOSSES, ARENA_CLEAR_BONUS, ARENA_GOLD_SHARE, ARENA_RECOVER_PCT, type ArenaRun } from "../arena";
import {
  type AtbActor,
  type AtbClock,
  advanceAtb,
  announceAtb,
  atbShare,
  createAtb,
  dropAtb,
  FOE_ACTORS,
  foeActor,
  spendAtb,
} from "../atb";
import { type Attrs, attrGains, BASE_ATTRS, regenHeal } from "../attributes";
import { BATTLE_THEME, BOSS_THEME, FOREST_BATTLE_THEME, Sfx, SNOW_BATTLE_THEME, VOLCANO_BATTLE_THEME } from "../audio";
import { beatsOf } from "../battleBends";
import { battleSource, battleTexture, type PetCells, type PetPictures, petPoses } from "../battleHd";
import {
  EXHALE_MS,
  EXHALE_WAIT_MS,
  easePose,
  exhaled,
  foeTell,
  type HeroNext,
  heroKeeps,
  heroStance,
  IDLE_EASE_MS,
  type IdlePose,
  idleReach,
  petCrouch,
  REST_POSE,
  samePose,
  TELL_FROM,
} from "../battleIdle";
import {
  AOE_TAG,
  BOSS_TELL_CHANCE,
  BOSS_TELL_COOLDOWN,
  BOSS_TELLS,
  type BossTell,
  BURN_PROOF,
  bossBlastDamage,
  bossStrikeDamage,
  CHILL_PROOF,
  COMBO_CAP,
  CRIT_MULT,
  captureChance,
  comboBonus,
  companionAtk,
  DEATH_GOLD_LOSS,
  defendedDamage,
  ENRAGE_ATK_MULT,
  ENRAGE_HP_SHARE,
  edgedDef,
  edgeOf,
  FREEZE_GRACE_TURNS,
  flurryCap,
  grownCost,
  guardedDamage,
  hardenDef,
  MOVE_FLURRY_MULT,
  MOVE_HOWL_ATK,
  MOVE_SNATCH_MULT,
  moveDamage,
  moveNote,
  nextMove,
  POISON_TURNS,
  parriedDamage,
  perfectDamage,
  perfectMp,
  poisonTickDamage,
  REACTIONS,
  reactionDamage,
  reactionOf,
  regenAmount,
  rollDamage,
  SKILLS,
  type Skill,
  type SkillEffect,
  type SkillTarget,
  SPELL_EFFECT_WEAK_MULT,
  SPELLS,
  type Spell,
  type SpellEffect,
  STEAL_CHANCE,
  STEAL_GOLD_PCT,
  STREAK_MIN,
  sapMp,
  scaleEnemy,
  skillCost,
  skillHit,
  snatchGold,
  spellRoll,
  splashDamage,
  splashes,
  WARD_COLOR,
  WARD_TURNS,
  WEAKNESS_MULT,
} from "../battleRules";
import { BLOW_CELL, BLOWS, CRIT, CUT, DUST, GOLD_CUT, HIT, PARRY } from "../blowFx";
import { blowLight, type Mark, moteTexture, warmBlowLight } from "../blowLight";
import {
  COMPANION_CHILL_MULT,
  COMPANION_DOT_PCT,
  COMPANION_DOT_TURNS,
  COMPANION_DOUBLE_MULT,
  COMPANION_HEAL_PCT,
  COMPANION_PILFER_PCT,
  COMPANION_SKILLS,
  type CompanionSkill,
  companionSkillChance,
} from "../companionSkills";
import { GAME_HEIGHT, GAME_WIDTH, PIXEL } from "../config";
import { type MealDef, takeMealCharge } from "../cooking";
import { actsAgain, ELITES, type EliteKind, rollElite } from "../elite";
import {
  AWAY_POSES,
  atRest,
  type BlowCells,
  BREATH_AHEAD_MS,
  type Breath,
  beatOf,
  blowCells,
  breathAt,
  breathOf,
  breathShows,
  breathWorn,
  type Cells,
  cellAt,
  cellsOf,
  FOE_BLINK_GAP_MS,
  FOE_BLINK_MS,
  type FoePose,
  flashCell,
  flashTakes,
  gatherCell,
  hasFine,
  inStep,
  isGathered,
  isReeling,
  isSet,
  isUncurling,
  isWound,
  POSED_FOES,
  poseBody,
  poseNow,
  posesDrawn,
  poseTexture,
  readyCell,
  windUpCell,
  woundUp,
} from "../foePoses";
import { bakeBattleFx, flash, loopFx, playFx, shake, warmFx, warmWork } from "../fx";
import { GameState, isNight, onSaved } from "../gameState";
import { RESTED_WARD_TURNS } from "../home";
import { BOMB_DAMAGE, ETHER_MP, HI_POTION_HP, ITEM_INFO, MPOTION_MP, POTION_HP } from "../itemInfo";
import { chargeLimit, LIMIT_MAX, LIMIT_PARRY, limitDamage, limitDealt, limitFull, limitTaken } from "../limit";
import { ENEMIES, type EnemyDef, type EnemyMove, type EnemySpecial } from "../monsters";
import { PACES, walkArt } from "../monsterWalk";
import { nestFightOn } from "../nest";
import { PACK_FILL_MULT, PACK_MAX, packGauges } from "../pack";
import { settleLevels, settleWin } from "../payout";
import { perkOpened } from "../perks";
import { ART_PX, BODY_GLYPH_W, bodyStyle, DIM_TEXT, retroStyle, showToast, texelsOf } from "../pixelart";
import type { PixelText } from "../pixelText";
import { endPracticeRun, type PracticeRun, practiceEnemy, practiceHp, randomStep } from "../practice";
import { openRelicBout, relicAtk, relicDef } from "../relics";
import { battleBackdrop } from "../sceneryBackdrops";
import { type KeeperBout, keeperDef } from "../seals";
import { bakeCuts, dropCuts, heroFrame, heroSheetOn, SHEET_HERO, sheetDraws, wantCuts } from "../sheets";
import { type BlessingDef, takeBlessingCharge } from "../shrine";
import { playSkill, SKILL_HITS, SKILL_SHEET_KEYS, type SkillStage } from "../skillFx";
import { playSkillSfx, skillSfxHits } from "../skillSfx";
import { playSoul, warmSoul } from "../soulFx";
import { breakOf, StatusFx, type StatusKind } from "../statusFx";
import { type BossStory, bossStory } from "../story";
import { playTech, TECH_HITS, TECH_MELEE, TECH_SHEET_KEYS } from "../techFx";
import { rollTreasureMap } from "../treasure";
import { AtbGauges } from "../ui/AtbGauges";
import { BattleHelp } from "../ui/BattleHelp";
import { addBattleWeather } from "../ui/BattleWeather";
import { Bar, type BarLook, FOE_HP_LOOK, HP_LOOK, LIMIT_FULL_LOOK, LIMIT_LOOK, MP_LOOK } from "../ui/barArt";
import { FoePlates } from "../ui/FoePlates";
import { type OwnFx, playOwn, soft, warmOwn } from "../ui/fxKit";
import { bindKeyHint, keyHint, onInputChange } from "../ui/Gamepad";
import { GEAR_LAYOUT } from "../ui/HeroGear";
import { skyOverlay } from "../ui/NightOverlay";
import { plateFrame } from "../ui/panelFrame";
import { type MarkSpan, PickMark, QUEUED_RIM, REFUSED_RIM } from "../ui/pickMark";
import { isTouchDevice } from "../ui/TouchControls";
import { TypedText } from "../ui/TypedText";
import type { EndingData } from "./EndingScene";

// A strike in its beats, each in ms at BATTLE SPEED 1 and its floor at any
// speed (anim): the wind-up (the hero draws back and raises the weapon), the
// dash, the freeze on contact (both still, the struck one flashed white for
// HIT_FLASH_MS of it), the knock-back (out quick, back slow) and the walk
// home; the hit's sheet (HIT_FX_MS) runs from the contact, and the next
// action takes the stage as the freeze ends (LINE_BEAT_MS), the knock-back,
// the walk home and the sheet playing on under it (tail). At 100/90/50/90/110ms the dash
// crossed ~580px in 5 frames at 60fps (3 at speed 2, 108px a frame) and read
// as a jump cut, the freeze was 3 frames, the knock-back 10px, and the next
// action started over the last one's sheet (user, 2026-11-27). Now 11 frames
// of wind-up, 13 of dash (dashEase: 57px a frame at its quickest), 6 of
// freeze and 14 home at speed 1; 7/7/4/9 at the least. A farther dash takes
// longer (dashMs: a pack's far foe), up to DASH_MAX_MS. The wind-up and the
// dash at speed 1 are 400-480ms, under PERFECT_RUN_MS's least (480), so FIGHT
// always holds its raised blade a beat. A FIGHT holds the stage ~0.75s from
// the pick to the next action's start at speed 1, ~0.67s at 2 (the run-up is
// real ms), a foe's blow 0.68-0.98s (its beat, cue and dash are real ms):
// 1.16s and 1.19s when the next action waited out the walk home and the
// sheet (playtest, lone ORC, 2026-11-28).
const WINDUP_MS = 180;
const WINDUP_MIN_MS = 120;
const LUNGE_OUT_MS = 220;
const LUNGE_OUT_MIN_MS = 120;
const LUNGE_BACK_MS = 240;
const LUNGE_BACK_MIN_MS = 150;
const WINDUP_PX = 22;
// A dash's pace (dashEase): gathering speed into the blow, up to three tenths
// of the way covered as a quadratic would and the rest steadily, so its
// quickest frame is at most 1.3x its average and no more than DASH_STEP_PX
// where it can help it (a foe's dash is the PARRY's, 200ms whatever its
// length: a pack's far foe's 776px go nearly steady). Quad.easeIn (2x) put
// the hero's 582px over 13 frames at 90px in its last one, past the eye's ~70.
const DASH_ACCEL = 0.3;
const DASH_STEP_PX = 64;
// LUNGE_OUT_MS is a dash of DASH_REF_PX (the hero from its wind-up to a lone
// foe, x 298 to 880); a longer one is slower in step, to DASH_MAX_MS, so its
// quickest frame stays near 60px: the hero's 774px to a pack of five's far
// foe was 76px a frame at 220ms, the companion's 896px 88.
const DASH_REF_PX = 582;
const DASH_MAX_MS = 300;
// ...and a walk home, eased in and out, as long as keeps it near 65px a
// frame at its quickest (homeMs)
const HOME_MS_PER_PX = 0.4;
// the body's pose: leaning back / forward (degrees, + is forward as the hero
// faces right), and a crouch before and a stretch through the dash, kept
// small as the feet stand off the ground by half the lost height
const HERO_SCALE = 2;
const LEAN_BACK = -9;
const LEAN_FWD = 8;
const CROUCH: [number, number] = [1.05, 0.93];
const STRETCH: [number, number] = [1.14, 0.95];
// the weapon's raised, down-stroke and per-hit swing angles
const WEAPON_UP = -80;
const WEAPON_DOWN = 100;
// The freeze on contact (a crit's longer); the struck one's white or its
// colour (a spell's, a hit on the hero's red) for the first HIT_FLASH_MS of
// it, then its own (an enraged boss's red, a back row's shade, a frozen
// hero's ice: restoreEnemyTint, restoreHeroTint), so the flash reads as a
// flash: held to the line's beat a hit was a white silhouette 15 frames
// long. And the knock-back after it, held till the freeze is over: pushed
// out quick (RECOIL_OUT_MS) and eased back (RECOIL_BACK_MS), a crit's
// farther; 10px (18) out and back in 90ms each was a twitch.
const HIT_STOP_MS = 100;
const HIT_STOP_MIN_MS = 70;
const CRIT_STOP_MS = 150;
const CRIT_STOP_MIN_MS = 100;
// A "contact" blow's freeze on contact (foePoses blowPoses: the TROLL KING's
// club, its attack pose only from the contact on), where a body blow's is
// HIT_STOP_MS, and a CHG strike's (`heavy`, bossStrike) the longer for its
// burst (CRIT) over the first frames. The club shows down about
// 2 frames longer than the freeze, ~180ms (~200), where at HIT_STOP_MS it
// was 133ms, its first 3-4 frames under the hit's flash on the hero and a
// CLUB SMASH's under its burst all but the last few (QA). Only the
// foe's freeze: the hero's flinch and knock-back keep HIT_STOP_MS, the stage
// moves on at the line's beat (say) as ever and the rest is the walk home's
// tail; FRENZY's next blow waits out a parried one's reel, longer still.
// The floors keep 8-9 frames of it at 2x BATTLE SPEED: a "dash" blow's pose
// shows from its dash on, this one only from the contact.
const CONTACT_STOP_MS = 140;
const CONTACT_STOP_MIN_MS = 100;
const CONTACT_STOP_HEAVY_MS = 160;
const CONTACT_STOP_HEAVY_MIN_MS = 120;
// A held pose let go mid-walk (riseFrom) onto a picture this much taller or
// more is squashed down to the one it leaves and let rise: under it, the
// swap alone is left (an idle2 a row off)
const RISE_MIN_SHARE = 0.02;
// The blow that ends a fight (finishBlow): FIGHT's and LIMIT BREAK's freeze,
// the shake's multiple, and a slow beat as the last foe goes down (KILL_SLOW
// of the pace for KILL_SLOW_MS of real time): with it the freeze is ~300ms
// of real time
const KILL_STOP_MS = 150;
const KILL_STOP_MIN_MS = 100;
const KILL_SHAKE = 1.5;
const KILL_SLOW = 0.35;
const KILL_SLOW_MS = 250;
const HIT_FLASH_MS = 70;
const HIT_FLASH_MIN_MS = 50;
const RECOIL_PX = 24;
const CRIT_RECOIL_PX = 40;
const RECOIL_OUT_MS = 90;
const RECOIL_OUT_MIN_MS = 60;
const RECOIL_BACK_MS = 200;
const RECOIL_BACK_MIN_MS = 120;
// The hero's flinch under a blow (heroFlinch): leaning back (degrees, - is
// back as the hero faces right) and squashed (x, y of its scale), a crit's
// or a heavy hit's (a wound-up strike, a blast) the more; braced (DEFEND,
// GUARD) leaning into it; and how quick it goes in
// The sheet hero (sheets.ts): its run's frames and how long each shows in a
// dash, its fall's frames and their pace, and no lean or squash under a blow
const HERO_RUN_FRAMES = 7;
const HERO_RUN_FRAME_MS = 45;
const HERO_FALL: readonly string[] = ["hurt1", "hurt2", "ko0", "ko1", "ko2"];
const HERO_FALL_FRAME_MS = 140;
// its frames by what they show: the crouch before a blow (and braced under
// one), the thrust of a cast, the punch a blow lands with and the kick a crit
// or a PERFECT does (a tech's blows take them in turn), the step back home;
// struck, knocked down by a heavy blow and getting up from it
const HERO_CROUCH = "atk1";
const HERO_THRUST = "atk2";
const HERO_BLOW = "atk3";
const HERO_BLOW_HARD = "atk4";
const HERO_RECOVER = "atk5";
const HERO_HURT = "hurt0";
const HERO_DOWN = "hurt1";
const HERO_RISE = "hurt3";
// ...and each of its beats in cells (foePoses.ts cellAt), with the drawings
// between bent out of those (battleBends.ts HERO_CUTS): into the crouch, home
// from a blow (its follow-through first) or a cast, and standing there
type HeroCells = readonly (readonly [till: number, frame: string])[];
const HERO_WIND_UP: HeroCells = [
  [0.25, "dip"],
  [0.5, "dip2"],
  [1, HERO_CROUCH],
];
const HERO_COIL: HeroCells = [
  [0.5, "coil2"],
  [1, "coil"],
];
const HERO_CAST: HeroCells = [
  [0.25, "reach"],
  [1, HERO_THRUST],
];
const HERO_HOME: HeroCells = [
  [0.45, HERO_RECOVER],
  [0.75, "atk6"],
  [1, "settle"],
];
const HERO_BREATH: HeroCells = [
  [0.09, "breath2"],
  [0.2, "breath12"],
  [0.3, "breath"],
  [0.41, "breath01"],
  [0.59, "atk0"],
  [0.7, "breath01"],
  [0.8, "breath"],
  [0.91, "breath12"],
  [1, "breath2"],
];
// the end of the dash its blow is already on its way in (in two drawings, further),
// and a hold worth sinking lower for, that long a way
const HERO_SWING_SHARE = 0.22;
const HERO_SWING_MIN_MS = 45;
const HERO_SWINGS_SHARE = 0.3;
const HERO_SWINGS_MIN_MS = 66;
const HERO_COIL_MS = 90;
const HERO_COIL_MIN_MS = 80;
const HERO_RUN_LAST_MS = 30;
const HERO_FOLLOW_MIN_MS = 40;
const REST_SHAPE: readonly [number, readonly [number, number]] = [0, [1, 1]];
const HERO_FLINCH: readonly [number, readonly [number, number]] = [-12, [1.06, 0.94]];
const HERO_FLINCH_HEAVY: readonly [number, readonly [number, number]] = [-18, [1.1, 0.9]];
const HERO_BRACE: readonly [number, readonly [number, number]] = [8, [1.06, 0.94]];
const FLINCH_IN_MS = 60;
const FLINCH_IN_MIN_MS = 40;
// A dash's or a knock-back's dust (dust): its play time, its tint by the
// backdrop's key (snow, ash or stone where the ground is that, else earth),
// and how far behind a dashing fighter's middle it rises
const DUST_MS = 420;
const DUST_MIN_MS = 300;
const DUST_TINTS: readonly [RegExp, number][] = [
  [/snow|winter/, 0xf2f7ff],
  [/volcano/, 0x8c7c7c],
  [/dungeon|abyss/, 0xa49c98],
  [/./, 0xc4b496],
];
const DUST_KICK_PX = 24;
// a struck one's screen shake: a plain hit's and a crit's (fx.ts shake keeps
// to SCREEN SHAKE and the OS's reduced motion)
const SHAKE_HIT: [number, number] = [90, 0.006];
const SHAKE_CRIT: [number, number] = [160, 0.014];
// A PARRY's clash (parryClash): its shake, short and light, its sparks'
// sheet (blowFx.ts PARRY, at its own 0.6s) and where they burst, at the hero's
// front edge where the foe's blow met the blade
const SHAKE_PARRY: [number, number] = [60, 0.004];
const PARRY_FX_MS = 600;
const PARRY_FX_MIN_MS = 400;
const PARRY_CLASH_DX = 56;
// The foe's body in its blow (enemyLunge) and its rear-up before a breath or
// a blast (foeRear), as the hero's (CROUCH, STRETCH): leaning back and in
// (degrees, + clockwise: the foe faces left, so + is back), and its dash in
// real ms, as its draw-back is (PARRY_BACK_MS: both are the PARRY's cue to
// the blow). At LUNGE_OUT_MS's 90ms (45 at speed 2) a foe crossed the field
// in 5 frames (3), too quick to see what struck; at 200 it is 12 frames,
// 63px at its quickest (dashEase).
const FOE_LEAN_FWD = -8;
// Its rear-up at the PARRY's cue and before a breath or a blast: leaning
// back and drawn up tall and narrow, a threat gathering. A crouch (the
// hero's CROUCH) and 8 degrees read as standing still in a frame strip;
// 14 degrees and 10% taller do not.
const FOE_REAR_LEAN = 14;
const FOE_REAR_SHAPE: [number, number] = [0.9, 1.1];
const FOE_DASH_MS = 200;
// a parried foe thrown back off the blade (enemyLunge) and each sway of its
// reel before it walks home
const PARRY_THROW_PX = 40;
const REEL_MS = 70;
const REEL_MIN_MS = 50;
// how far the foe's dash ends into the hero's side: its front 48px past the
// hero's (x + 80 for a 128px foe, as ever; a boss's 192px body 32px further
// back, where hero x + 80 had it over half the hero)
const FOE_REACH = 48;
// a breath's or a blast's rear-up: no dash follows and nothing is parried,
// so it is anim'd as a wind-up is
const FOE_REAR_MS = 220;
const FOE_REAR_MIN_MS = 140;
// PARRY: a key or tap as the foe's blow lands. The foe stands still for a
// random beat (so no rhythm can be learnt), draws back (the cue, in real ms
// whatever the BATTLE SPEED, so the cue-to-blow time never drops under a
// reaction), then lunges. Only the first press counts and it must fall in the
// last PARRY_WINDOW_MS before contact: mashing is always early. A parried
// blow does battleRules PARRY_MULT of its damage (after WARD/GUARD/DEFEND)
// and carries no poison or freeze. The hero can't from its thaw to its next
// READY (thawing).
// The cue comes 350ms before the blow (the draw-back 150, the dash
// FOE_DASH_MS 200, both real ms, so at any BATTLE SPEED: it was 260 and an
// anim'd 90, 305ms at speed 2; ~400 at 60fps as each tween ends on a frame)
// and the window opens 150ms after it: a press on seeing the foe draw back
// (a 200-330ms reaction) lands inside, one 150ms after it is early, as before
// the dash was slowed (frame-stepped, 2026-11-27). At 180ms of draw-back and
// a 90ms dash the blow came 270ms after the cue, sooner than most reactions. The beat is 150ms at least, so a press 150ms after the one
// that advanced the last line (mashing) is still 100ms early. A press up to
// PARRY_LATE_MS after the blow is told so.
// The hint (ANY KEY:PARRY) comes up with the cue, not with the beat: up at the
// beat's start, a press 150-350ms after seeing it was early 18 times in 26
// (PARRY 6, LATE 2), the hint itself read as the signal. With the cue, a bot
// pressing 150-350ms after it parried 84 times in 102 (EARLY 18, every one
// under 180ms). Presses still count from the beat's start, so mashing is early.
const PARRY_HOLD_MS: [number, number] = [150, 450];
const PARRY_BACK_MS = 150;
const PARRY_BACK_PX = 40;
const PARRY_WINDOW_MS = 200;
const PARRY_LATE_MS = 250;
// PERFECT: FIGHT's blow timed the same way, for battleRules PERFECT_MULT of
// its damage; a miss costs nothing. A reticle closes on the foe over the
// run-up (PERFECT_RUN_MS, real ms at any BATTLE SPEED, a different length
// each time so the eyes time it, not a learnt rhythm) and is shut
// PERFECT_GRACE_MS before the blade lands, on the dash's own clock
// (strikeIn): the first press since FIGHT was picked counts if it fell in
// the last PERFECT_WINDOW_MS before contact, the reticle shutting in its
// middle, 67-83ms before the blade at 60fps, so a press 60ms either side of
// it counts. Shut off the run-up's sum at 40ms before, it was 79-95ms before
// the blade with the beats' frames piled up behind it, and 100-116 at BATTLE
// SPEED 2 (the dash's floor besides), where a press 40ms before it was
// EARLY 4 times in 5 (critic, 2026-11-27). The hero holds the wind-up
// pose for what the run-up has over the wind-up and the dash's own 400ms
// (240ms at speed 2, their floors; 480 and 270 to a pack of five's far foe,
// dashMs), 150ms (310ms) a FIGHT on average: raised with the slower dash from
// 340-480, which left the blade no beat held up. The window opens 330ms in at
// the earliest, so a second press 120ms after the one that picked FIGHT
// (mashing) is early.
const PERFECT_RUN_MS: [number, number] = [480, 620];
const PERFECT_WINDOW_MS = 150;
const PERFECT_GRACE_MS = 75;
// a PERFECT's cut (the slash sheet's tint, the blade's sweep): the reticle's
// and the full LIMIT gauge's gold
const PERFECT_GOLD = 0xfde047;
// a tween's lag behind the ms it is given: it starts on the next frame and
// ends on the first frame past its time (strikeIn's FIGHT dash allows for it)
const TWEEN_LAG_MS = 1000 / 60;
// the reticle: four corner brackets (2 cells thick, 8 long) closing from
// CUE_FROM to CUE_HALF about the foe's middle, on the 2px grid
const CUE_FROM = 120;
const CUE_HALF = 56;
// FIRST STRIKE's word (openingBlow), centred between the fighters a row (60px)
// over the timed notes (timedNote, y 306). Over the one caught, as it was, it
// lay across the blow's own damage number (from 80px over its middle, 40px
// right: an AMBUSH! hit for 7 read "AMBU7H!"). In size 8, OFF GUARD! (320px)
// at x 640 (480..800) clears the hero's numbers (to 472), and AMBUSH!
// (224px) at OPENING_AMBUSH_X (448..672) the foe's: a pack's leader stands
// from x 768 (FOE_XS), its crit's "516!" from x 696 (at 640 AMBUSH! ran to
// 752); the stat windows too (to y 200: it rises to 232, its top at
// POPUP_TOP). PERFECT! or PARRY! under it pops as the blow lands, 0.44s on
// at the soonest (PERFECT_RUN_MS; 0.34s when this was worked out), and rises
// as fast: its top reaches this one's bottom 0.63s later (0.42s at BATTLE
// SPEED 2), when this has been gone 0.17s (0.26s).
const OPENING_WORD_Y = 246;
const OPENING_AMBUSH_X = 560;
// breathing (idleBob): how far a fighter rises and falls, two of its 2px cells
const IDLE_BOB_PX = 4;
// a flier's breathing is a hover: higher and quicker, wings at work
const FLY_BOB_PX = 8;
const FLY_BOB_MS = 1100;
// Where the fighters stand (stand()): each one's lowest opaque row on a
// ground line just under the backdrop's lit lip (the horizon is y 440, the
// lip to 452), a shadow under it. Placed by their centres (the foe at 280, a
// boss at 312, the hero at 368), every foe and the hero hung over the far
// hills or the cave wall, the foes up to 96px off the ground. The companion
// stands a step nearer, in front of the hero. The item list's first row
// starts at y 474: the shadows end by 466 and 472.
const GROUND_Y = 456;
const COMPANION_GROUND_Y = 464;
// a flier's lowest pixel this far over its shadow, about the hero's chin
const FLY_LIFT = 64;
// A shadow's strength, a flier's paler and narrower (a share of its body's
// width) for its height, and how far a fighter rises off its rest (a breath,
// a win's hop) for its shadow to fade out. At 0.25 and half the body a
// flier's shadow was a smudge on the cave's and the snow field's dark ground.
const SHADOW_ALPHA = 0.4;
const FLY_SHADOW_ALPHA = 0.35;
const FLY_SHADOW_W = 0.6;
const SHADOW_FADE_LIFT = 64;
// where the hero stands at rest: what a foe's dash aims at and the hero's
// walk home ends on, wherever a knock-back or the walk still has it (homeX)
const HERO_X = 320;
// where the companion stands, and where a caught monster flies to (catchFx)
const COMPANION_X = 180;
// The companion is its field art (32 cells at ART_PX) at 1x, a cell 2px as
// every battler's is (battleHd.ts) and half the hero's 128px: a pet, not a
// second hero (ui/CompanionSprite.ts). At 1.5x of the art drawn at twice the
// cells its texels were 1.5px, 1px and 2px columns by turns; at 2x, the size
// of the hero and the foes, it read as a second hero, and the TROLL KING
// (192px, x 84..276) reached the hero's shield (from x 260).
const COMPANION_SCALE = 1;
// where its dash (companionLunge) ends, short of the foe's middle: a 64px
// SLIME's front then meets a WOLF's (90, right for its 96px at 1.5x, left
// 16px between them)
const COMPANION_DASH_GAP = 76;
// its step back before the dash, its wind-up: 12px, three of its 4px cells
const COMPANION_WINDUP_PX = 12;
// the CANDY icon's light pink (art/icons.ts ICON_CANDY_PALETTE): a catch's glow
const CANDY_PINK = 0xf9a8d4;
// A catch takes the companion's place only from one with less bond than
// this (GameState.companionBondBonus: BOND+1 is ten rounds fought together).
// Its bond is in its attack, so a catch that swapped it unasked sent the
// hero into the next fight with a BOND+0 newcomer; one kept waits in the
// bestiary (B), where it can be picked as ever.
const KEEP_COMPANION_BOND = 1;
// the OS's reduced-motion setting, as fx.ts reads it: no breathing, no hops
const reducedMotion = (): boolean => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
// BATTLE SPEED (GameState.battleSpeed: 1 / 1.5 / 2) divides every animation
// in a battle through anim(): lunges, projectiles, NOVA, the boss wind-up,
// damage pop-ups, the typewriter, a plain line's beat (LINE_BEAT_MS) and the
// closing fades. What it leaves alone: the input waits (a line once the
// fight is decided still needs Z), a news bubble's reading (bubble), the
// ATB gauges (atb.ts: the pace of play is the same at any speed), the game logic and its rolls, the fx wrappers' SCREEN SHAKE /
// FLASHES settings, and the slow fade into the ending or epilogue (a story
// beat, not battle chrome). The floors keep FASTER readable: a damage or heal
// number holds still at least POPUP_HOLD_MIN_MS, a status pop STATUS_POP_MIN_MS, a
// typed glyph TYPE_MIN_MS, each beat of a strike its own *_MIN_MS (WINDUP_MS
// and on), a hit's sheet HIT_FX_MIN_MS and the rest between two actions
// ACTION_REST_MIN_MS.
// A damage or heal number (popNumber): it pops out at POPUP_POP times its
// size (a crit's POPUP_CRIT_POP) and settles to it in POPUP_POP_MS, holds
// still and whole for POPUP_HOLD_MS, then rises and fades out in
// POPUP_FADE_MS. Fading from the moment it showed (800ms, 500 at the least)
// it was readable 25 frames (16 at BATTLE SPEED 2); now ~38 (~27).
const POPUP_POP = 1.5;
const POPUP_CRIT_POP = 1.8;
const POPUP_POP_MS = 80;
const POPUP_POP_MIN_MS = 60;
const POPUP_HOLD_MS = 400;
const POPUP_HOLD_MIN_MS = 300;
const POPUP_FADE_MS = 500;
const POPUP_FADE_MIN_MS = 300;
// one pushed up by the next number popping over it (risePopup): the gap
// left between them
const POPUP_STACK_GAP = 4;
// a damage/heal number's highest top edge (popNumber), 16px under the stat
// windows' bottom (200), and the least it rises from where it starts
const POPUP_TOP = 216;
const POPUP_MIN_RISE = 48;
// the lowest a status pop moved under a number goes (flashStatus): its foot
// over the backdrop's floor, where the lists and the menu rows start (y 474)
const POPUP_FOOT_MAX = 472;
// REGEN's number (regenTick): from the hero's middle + this, its feet, up
// POPUP_MIN_RISE to its waist (popNumber starts a rise that short where it
// is given), at size 8 and a smaller pop than a heal's 10 and POPUP_POP
const REGEN_POP_DROP = 64;
const REGEN_POP_SIZE = 8;
const REGEN_POP = 1.25;
const STATUS_POP_MIN_MS = 600;
// The COMBO row in the foe window (updateCombo): its middle y (the glyphs at
// 168..192), its colour by tier, the count's pop as it grows (addCombo) and
// the blink at the cap. Each on the window's #0b0b2b: #fbbf24 10.9:1,
// #fb923c 8.4:1, #ff5555 6.2:1, and blinking to 0.85 the red blends to
// 4.7:1, over 4.5. "COMBO x99  +80%" ends at x 1176 (15 glyphs from 816),
// and the count at 1.4x ("x99", 72px to 101 about its middle, x 946..1046;
// y 163..197) keeps inside the window (to x 1248, y 200), under the tags'
// last row (y 138..158).
const COMBO_Y = 180;
const COMBO_TIERS: readonly (readonly [number, string])[] = [
  [7, "#ff5555"],
  [4, "#fb923c"],
  [2, "#fbbf24"],
];
const COMBO_POP = 1.4;
const COMBO_POP_MS = 120;
const COMBO_POP_MIN_MS = 80;
const COMBO_BLINK_ALPHA = 0.85;
const COMBO_BLINK_MS = 250;
// The stat windows and everything in them draw over the effect sheets (depth
// 0) and the damage numbers (1): a spell's sparks over a high flier, or any
// effect over a boss, reached up into the foe's window across its HP and WEAK
// lines. Under the hint (30); STREAK/COMBO and the NIGHT/ARENA/ABYSS note in
// the gap are at 120 already.
const STAT_DEPTH = 10;
// a spell's burst over the foe draws over a status sheet started with it (a
// BURN, CHILL or STUN that repaints the body hid the burst), under the damage
// numbers (1)
const SPELL_BURST_DEPTH = 0.5;
// how far right of the hero a spell's shot sets off: NOVA's orb further, so
// its 34-cell core clears the hero (from 40 it hid half the hero at launch)
const SHOT_START_X = 40;
const ORB_START_X = 104;
// a line's typewriter: ms a glyph at BATTLE SPEED 1 and its floor. At 14 the
// typing alone was 0.75-1.1s of a round's 1.9-2.2s (a 54-glyph row 0.76s).
const TYPE_MS = 10;
const TYPE_MIN_MS = 6;
// the least a line stays before a press moves on, however fast it was shown
// (say), and what a rushed line of news stays on top of that
const LINE_MIN_MS = 200;
const NEWS_HOLD_MS = 350;
// A plain line (say without news) holds up nothing: the action that said it
// goes on as it types. say() gives the action only this beat after the line,
// a blow's freeze (HIT_STOP_MS, and its floor): a blow's line is said as it
// lands, so the action hands the stage on as the freeze on its last blow
// ends, and the scheduler (runBattle, settleStage) starts the next one
// ACTION_REST_MS later. What the action left playing (its hit's sheet, the
// knock-back, the striker's walk home: holdStage, tail) plays on under the
// next one's start, its wind-up or its still beat before a blow. When the
// next waited it out, a 250ms beat and a 150ms rest on top, a FIGHT held the
// stage 1.16s and a foe's blow 1.19s, one fighter out, striking and home
// before the other moved, turn by turn (user, 2026-11-28: it still felt
// turn-based); overlapped, 0.75s and 0.75-0.83s, and a pack of three's blows
// came 2.5s apart where they had 3.1s (playtest, a FIGHT bot, 2026-11-28).
// No blow lands over the last one's sheet: each has its run-up first (a
// FIGHT's PERFECT_RUN_MS, a foe's PARRY_HOLD_MS and cue, a spell's cast and
// shot, the companion's wind-up and dash), two blows 0.75s apart at the
// nearest (1.08s waited out). With a 90ms dash, a 250ms beat alone brought
// the next blow 250ms after a hit whose sheet ran 300 (user, 2026-11-27).
// The line itself stays in the box (say: the last two, the older on
// top) until lines after it push it out. When each plain line held the
// action for its typing and 700ms more, a lone ORC's wait between its blows
// was 5.9s with the clock running 3.0s of it, and a pack of three's first
// blow from its third foe came 21.5s in (QA, 2026-11-27). News in a fight (a
// tip, a boss's warning) is a speech bubble that holds up nothing either
// (bubble); only the lines once the fight is decided (the payout, a level)
// wait for a press.
const LINE_BEAT_MS = 100;
const LINE_BEAT_MIN_MS = 70;
// the beat between one action handing the stage on and the next taking it,
// so the knock-back reads before the next fighter moves: 5 frames (3 at the
// least)
const ACTION_REST_MS = 80;
const ACTION_REST_MIN_MS = 50;
// A fighter's leftovers (tail: its walk home, a knock-back, a flinch, a
// reel) still playing as its own next move starts are hurried to end within
// this, so the move starts from its rest pose: the hero's FIGHT picked while
// a foe's blow still knocks it back. 5 frames (3 at the least). A tail with
// no tween to hurry (a weapon tech's sheet on the foe) is waited out up to
// TAIL_WAIT_MAX_MS.
const TAIL_HURRY_MS = 80;
const TAIL_HURRY_MIN_MS = 50;
const TAIL_WAIT_MAX_MS = 600;
// A line of news in a fight (bubble): its rows' width in glyphs (a 54-glyph
// tip in two), how long it stays (a reading: 3.6s for 54 glyphs) before it
// fades out, its white rim's width, and its top (the rim's), under the stat
// windows and the ATB gauges (to y 202), whoever says it (popBubble). Up
// while the fight goes on: when each held the clock for a press, a fight's
// first READY stopped it twice (the gauges' tip and a pack's target), and a
// boss's every wind-up once (user, 2026-11-27).
const BUBBLE_GLYPHS = 30;
const BUBBLE_READ_MS = 1200;
const BUBBLE_GLYPH_MS = 45;
const BUBBLE_FADE_MS = 600;
const BUBBLE_RIM = 4;
const BUBBLE_TOP = 208;
// The tail's reach under the box (four 4px rows) and the room it and the box
// leave over the speaker's head (popBubble, speakerBody).
const BUBBLE_TAIL = 16;
const BUBBLE_HEAD_ROOM = 4;
// A lone foe whose head is up in the band (a sheet boss's: from y 224 for the
// TROLL KING's raised club to 262 for the FLAME DRAKE at rest, where the box
// and tail over it reach 270..322) says its news beside its head, on the
// hero's side, its tail out of the box's right side: its right rim
// BUBBLE_SIDE_GAP left of the body (the tail's 16px) in any of its poses but
// the lunge's as it throbs at its largest (pulseEnemy's enrage, BUBBLE_GROW
// about its middle), the fewest glyphs a row from BUBBLE_SIDE_GLYPHS that
// keep it to two rows (16-18 for the warnings). Two, its rim's foot at 284
// (touch 310): three on the keyboard (310) lay on the hero's hair as it
// struck the MOSS GOLEM under it (from 308, breathing). Its left rim is from
// x 540 (the MOSS GOLEM's 18 glyphs; the TROLL KING's 16 from 590), and the
// hero's bubble ends at 538 (the longest tip; 542 at 29 glyphs a row, touch
// 664), so where the two meet the foe's takes three rows of 16 or goes over
// its head as it did (bubbleMeets).
const BUBBLE_SIDE_GAP = 16;
const BUBBLE_SIDE_GLYPHS = 16;
const BUBBLE_GROW = 1.15;
const FREEZE_TINT = 0x67e8f9;
// a poison tick's purple, filled on the foe and multiplied on the hero, which
// warmStatuses bakes their poison sheets in ahead
const PSN_TINT = 0xc084fc;
const ENRAGE_TINT = 0xff7070;
// the enrage's one heartbeat (statusFx "rage"), about its throb's 720ms
const ENRAGE_BEAT_MS = 750;
// A posed foe's hurt (foePoses.ts) as its HP drops: through the hit's freeze
// and the knock-back out (HIT_STOP_MS + RECOIL_OUT_MS, 190ms at 1x) and into
// the way back, a flinch and not a face it wears, at BATTLE SPEED as the
// knock-back is; the floor keeps it a few frames at 2x
const FOE_HURT_MS = 300;
const FOE_HURT_MIN_MS = 160;
// ...and one drawn swaying back up too (a 4x3 sheet's reel): struck through
// the freeze and the knock-back out, reeling through the way back
// (RECOIL_BACK_MS) and a beat over
const FOE_STRUCK_MS = 200;
const FOE_STRUCK_MIN_MS = 110;
const FOE_REEL_MS = 240;
const FOE_REEL_MIN_MS = 140;
// ...and a moment's pose (hurt, rage) run out kept for its own action's pose
// (flashKept): while it waits for the stage, up to FOE_FLASH_WAIT_MS past its
// time, and the first FOE_FLASH_GRACE_MS of its action. The stage freed by a
// hit about as its hurt ran out (the freeze, the beat, the rest, its own
// knock-back's tail hurried), a CHG's charge or a rage taking over 1-7
// frames later showed the plain picture between (QA). Counted from the
// action's start, not the hurt's end: those come at once with it, and a
// blow's cue only after its still beat (PARRY_HOLD_MS, 9 frames at least).
const FOE_FLASH_GRACE_MS = 100;
const FOE_FLASH_WAIT_MS = 200;
// A pose held for a freeze (a blow's on contact, a blast's throw) let go as
// the body leaves it, once the tween that moves it on has moved it this far
// (letGoOnMove): let go as that tween started, and with the turn's end
// (othersTurn, its line's beat as long as the freeze), the body still sat
// squashed and leaning in its plain face for 2-4 frames, the walk home's
// ease starting slow (QA, 2026-12-04)
const POSE_MOVE_PX = 8;
const POSE_MOVE_DEG = 1;
const POSE_MOVE_SHAPE = 0.02;
// WARD's bubble round the hero (wardRing): its radius, half the 128px hero, as it ever was
const WARD_R = 64;
// each attack spell's projectile and the burst where it lands (fx.ts sheets)
const SPELL_FX: Record<string, readonly [string, string]> = {
  FIRE: ["fx-fireball", "fx-fire"],
  ICE: ["fx-iceshard", "fx-ice"],
  BOLT: ["fx-spark", "fx-bolt"],
  NOVA: ["fx-orb", "fx-nova"],
};
// A blow's sheet (blowFx.ts): the shape whole at the contact, out of the
// body's way within the freeze, its sparks out by the end. Never under 300
// (BATTLE SPEED 2): gone before the eye had it.
const HIT_FX_MS = 450;
const HIT_FX_MIN_MS = 300;
// its light on the backdrop (lightOn), out before the sheet is, and the light's
// colour: a blade's cold, a crit's or a blunt hit's hot (blowFx.ts's own)
const BLOW_LIGHT_MS = 360;
const BLOW_LIGHT_MIN_MS = 220;
const STEEL_LIGHT = 0xa8d8ff;
const HEAT_LIGHT = 0xffd27a;
// a plain blow's: more of it and a snow slope behind goes as white as the cut
const PLAIN_LIGHT = 0.3;
// a spell's shot (castProjectile): its flight to the foe (8 frames of 30ms a
// loop, fx.ts SHOT_SPAN) and the burst where it lands. At 240 and 280 the
// shot crossed ~600px in 14 frames (7 at speed 2) and the burst was a flash.
const SHOT_MS = 300;
const SHOT_MIN_MS = 200;
const SPELL_BURST_MS = 420;
const SPELL_BURST_MIN_MS = 280;
// a status sheet as long as its label's pop (flashStatus), floor and all
const STATUS_FX_MS = 900;
// the MOSS GOLEM's regrowth (regenerate): its 2.4s turn of leaves at 1.6x
const REGROW_FX_MS = 1500;
// a BOMB's toss (lobBomb): its flight and how high it arcs over the line, and
// its blast's 1.07s sheet a little faster
const BOMB_LOB_MS = 380;
const BOMB_HOP = 140;
const BOMB_FX_MS = 900;
// a restore's ring (ringOn): its 1.75s sheet at 1.5x, about the bag's 1.2s
const RESTORE_FX_MS = 1200;
// A boss's breath (breathOn, fx.ts fx-breath-*): the sheet's ms at 1x, and
// how long after it starts the blow lands, as the cone reaches the hero (it
// is a loop, a full stream from its first frame, faded in over its first
// fifth: at 300ms the fire had been on the hero 14 frames before the hit,
// critic 2026-11-27). The tilt turns it about the foe's mouth down toward
// the hero's chest; the crops in fx.ts are cut for it.
const BREATH_FX_MS = 900;
const BREATH_LAND_MS = 150;
const BREATHS: Record<string, { key: string; tilt: number }> = {
  [ENEMIES.flameDrake.name]: { key: "fx-breath-fire", tilt: 0 },
  [ENEMIES.salamander.name]: { key: "fx-spit-fire", tilt: 0 },
  [ENEMIES.iceGolem.name]: { key: "fx-breath-frost", tilt: -0.06 },
};
// A boss's move as it is shown (bossSheets.ts), by the move's name: the sheet,
// its length, how far in the hit lands (the wave breaks, the cloud bursts),
// whose feet it stands at, and its sound in place of the wind-up's. The
// sheets are cut 58 cells over the floor (y 224) and 8 under (y 488).
const MOVE_FX: Record<string, { key: string; ms: number; hit: number; sfx: string; on?: "foe" }> = {
  SPLASH: { key: "fx-bs-splash", ms: 1300, hit: 530, sfx: "move:splash" },
  SPORES: { key: "fx-bs-spores", ms: 1500, hit: 440, sfx: "move:spores" },
  SWEEP: { key: "fx-bs-sweep", ms: 700, hit: 130, sfx: "move:sweep" },
  ARMOR: { key: "fx-bs-armor", ms: 1200, hit: 0, sfx: "move:armor", on: "foe" },
};
// NOVA's last blast's camera wash: how long and how strong (fx.ts flash),
// short and half so the hit's number reads through
const STRIKE_FLASH_MS = 100;
const STRIKE_FLASH_MIN_MS = 70;
const STRIKE_FLASH = 0.5;
// FRENZY's blows land in this in place of the plain hit's sparks
const CLUB_FX = "fx-bs-club";
// a HOWL's throb and red flush before the bite it leads into
const HOWL_MS = 480;
// the beats that stand in for a line: DEFEND's pop, a frozen turn's
const DEFEND_MS = 350;
const THAW_MS = 450;

// A companion skill's own sheet (fx.ts COMPANION_SHEETS) as its blow lands
// (skillFxOn), in place of the plain strike's HIT: its ms at 1x, on the
// foe's feet or, `ground`, on the ground under it (a flier's too); `back`, its
// back half, under the foe; `fade`, the share of its ms it fades out over,
// for one whose span ends with something still up; `drops`, more than one
// (x off the foe's, delay ms at 1x); `jolt`, a camera shake (ms, intensity).
// FIREBALL is FIRE's own shot and burst (companionCast), PILFER coins
// (pilferCoins).
interface SkillFx {
  key: string;
  ms: number;
  ground?: boolean;
  back?: string;
  fade?: number;
  drops?: [number, number][];
  jolt?: [number, number];
}
const SKILL_FX: Record<string, SkillFx> = {
  // a bite's claw sheet at about HIT_FX_MIN_MS, its 0.57s at 1.6x
  "DOUBLE BITE": { key: "fx-claw", ms: 360 },
  // its orbs streaking off toward the hero fade as they go
  "BLOOD SIP": { key: "fx-sip", ms: 850, ground: true, fade: 0.35 },
  // its dust still rolling at 1s
  SMASH: { key: "fx-smash", ms: 800, ground: true, fade: 0.3, jolt: [160, 0.01] },
  // three icicles a beat apart, either side of the foe and on it last
  AVALANCHE: {
    key: "fx-icicle",
    ms: 650,
    ground: true,
    drops: [
      [-44, 0],
      [40, 90],
      [0, 180],
    ],
    jolt: [260, 0.006],
  },
  BLAZE: { key: "fx-blaze", ms: 1300, ground: true, back: "fx-blaze-back" },
  "VENOM STING": { key: "fx-sting", ms: 360 },
  // its pit still smoking at 1.5s
  MELT: { key: "fx-melt", ms: 1000, ground: true, fade: 0.2 },
  // still holding the foe at 1.6s; the stars (showStun) stay on after it
  "WEB SNARE": { key: "fx-web", ms: 1200, back: "fx-web-back", fade: 0.25 },
};
// FIREBALL's shot (companionCast): where it sets off, right of and over the
// FIRE IMP's middle (its right wing, at COMPANION_SCALE), and its flight to
// the foe, 780px at 1x
const COMPANION_SHOT_X = 22;
const COMPANION_SHOT_MS = 300;
// PILFER's coins (pilferCoins): their flight to the goblin's place, the hop
// of the first (each next one higher) and the beat between them
const PILFER_COIN_MS = 520;
const PILFER_HOP = 120;
const PILFER_GAP_MS = 90;
// a death of the foe's own (deathOf): its sheet's 2.4-2.45s squeezed in, the
// break-up some 1s in, the debris settled as the victory line has typed
const DEATH_FX_MS = 1800;
// the deaths' kinds: the snow field's and the volcano's rosters
const SHATTER_KIN = [ENEMIES.frostMoth, ENEMIES.auroraMoth, ENEMIES.yeti, ENEMIES.iceGolem].map((e) => e.name);
const BURNAWAY_KIN = [ENEMIES.magmaSlime, ENEMIES.fireImp, ENEMIES.gildedImp, ENEMIES.salamander, ENEMIES.flameDrake].map((e) => e.name);
// stone and the troll that turns to it: the forest's boss and golem
const PETRIFY_KIN = [ENEMIES.troll, ENEMIES.mossGolem].map((e) => e.name);

// a hero at this share of its max HP or less has its fall (soulFx.ts) baked
// before the move sheets, as the next blow or two may be its last
const SOUL_WARM_HP = 0.4;

// status labels sit right-aligned on the HP rows, 20px inside each window
const PLAYER_STATUS_RIGHT = 476;
const ENEMY_STATUS_RIGHT = GAME_WIDTH - 48;
// Player tags are size 5, 3 glyphs = 60px with 20px between. "HP 999/999"
// (MAX_HP) ends at x=304, so a row holds two (336..476); a third (WRD with
// PSN and FRZ up) wraps to a second row beside the HP bar (which ends at
// x=304 too, 20px short of the tags). DEF makes four at most (FRZ, PSN, WRD
// and DEF are all up when a WARDed, poisoned hero DEFENDs and is frozen
// before its READY), the second row full, 6px over the meal tag's. The two
// rows go with the HP figures (HeroRows), the foe's three are its own.
const PLAYER_STATUS_MIN_X = 324;
const STATUS_ROWS = [90, 114, 138];
// Each window's rows: the figures, and their bar 2px under them in a groove
// (barArt.ts) as wide as the figures at their widest (10 glyphs x 24). The
// next row starts 8px or more under the groove, so a bar reads as the row's
// over it: with the LIMIT gauge a bare bar over "HP", the empty gauge read as
// HP's bar and the green HP bar as MP's (which had none).
const STAT_BAR_W = 240;
const STAT_BAR_H = 8;
const FOE_HP_ROW_Y = 88;
// The hero's rows, by the tops of their glyphs: the name (24px of ink), the
// LIMIT gauge (14), the HP and the MP figures (21, their bars' grooves to 36)
// and, on a streak or under a blessing, their row at the foot (14). Spread
// evenly over the window's 176px either way: 8px between any two and 10 over
// and under them with the foot row, 12 and 14..16 without. The name, LIMIT
// and HP were 4-6px apart, and with no STREAK 38px stood empty at the foot.
interface HeroRows {
  name: number;
  limit: number;
  hp: number;
  mp: number;
}
const HERO_ROWS: HeroRows = { name: 38, limit: 74, hp: 100, mp: 148 };
const HERO_ROWS_FOOT: HeroRows = { name: 34, limit: 66, hp: 88, mp: 132 };
const HERO_FOOT_Y = 176;
// LIMIT BREAK's show (limitBreak, limitCharge): the gathering's length, its
// flicker's step, how dark the backdrop goes and how fast, how long the word
// holds and in what (the full gauge's gold), and the beat between its cuts.
// 360ms of gathering is a breath the eye reads as "something big", short of
// a wait; the cuts 90ms apart land as a flurry and each still shows.
const LIMIT_CHARGE_MS = 360;
const LIMIT_CHARGE_MIN_MS = 240;
const LIMIT_FLICKER_MS = 60;
// its rim (limitCharge): how far out of the hero each of its four copies
// sits (two of the battlers' 2px cells), its gold and its strength
const LIMIT_RIM_PX = 4;
const LIMIT_RIM_COLOR = 0xfde047;
const LIMIT_RIM_ALPHA = 0.9;
const LIMIT_DIM = 0.5;
const LIMIT_DIM_MS = 120;
const LIMIT_DIM_MIN_MS = 80;
const LIMIT_WORD_COLOR = "#fde047";
const LIMIT_WORD_MS = 700;
const LIMIT_WORD_MIN_MS = 450;
const LIMIT_CUT_GAP_MS = 90;
const LIMIT_CUT_GAP_MIN_MS = 60;
// The LIMIT gauge's bar (x 152..278, right of its own label), cut into
// quarters of 15 cells; where the figure right of it starts; and the tap box
// round the row (x 64..448 at its widest, touch's "TAP:BREAK!") padded 12px,
// from LIMIT_TAP_UP over the row's top.
const LIMIT_BAR_X = 152;
const LIMIT_BAR_W = 126;
const LIMIT_NOTE_X = 288;
const LIMIT_TAP_UP = 12;
const LIMIT_TAP = { x: 52, w: 408, h: 40 };
// how dim the full gauge blinks: its gold stays readable on the window
// (4.86:1, as AtbGauges' READY)
const LIMIT_BLINK_ALPHA = 0.55;
// The enemy side works the same way: "HP 700/700" (an HARD 3 FLAME DRAKE, the
// most HP in the game) and the HP bar end at x=1056, and the tags keep to x
// 1072..1232 on all three rows (y 90, 114, 138, the third beside "WEAK:FIRE",
// which ends at x=996; the COMBO line is under them at y=168). The 160px
// hold two short tags (CHG or PSN/BRN/CHL, 60px, with RAGE or ATK+/DEF+, 80)
// or one long one, and layoutTags puts each in the first row with room, so
// the most a fight can raise fits the three:
// - a boss or giant (never an elite, elite.ts): CHG or its move's tag (the
//   two are never up together, rollIntent), RAGE, PSN/BRN, CHL, and the
//   GLACIER GOLEM alone a DEF+ besides: CHG DEF+ / RAGE PSN / CHL, or
//   >ARMOR / DEF+ PSN / RAGE CHL;
// - any other foe: CHG (ORC, YETI, SALAMANDER, which have no move) or its
//   move's tag or the buff that leaves (one use), PSN/BRN, CHL, and an
//   elite's tag (to 120px): >SNATCH / PSN CHL / STURDY. The MAGMA SLIME
//   alone has both, its CRUST's DEF+ staying while it announces ERUPT
//   (battleRules nextMove): >ERUPT / DEF+ PSN / CHL, and an elite's tag
//   left of CHL at x 1032..1152, clear of "WEAK:ICE" (to x 976).
// At 152px (x 1076..1228) and filled a row at a time, the GLACIER GOLEM's
// five ran on leftwards along the third row, over "WEAK:FIRE". An elite's
// tag with RAGE cannot happen; forced, the third row runs over WEAK.
// The player never has more than three tags.
const ENEMY_STATUS_MIN_X = 1072;
// ...which is why a foe's HP stays three digits (battleRules ENEMY_HP_MAX): a
// fourth would run "HP" into the first tag. Nothing outside the deep ABYSS
// comes near it.
const DOT_COLOR = { PSN: "#c084fc", BRN: "#fb923c" } as const;
// the action menu splits into two rows, rather than shrinking its font, once
// one row at size 5 would leave less than MENU_MIN_GAP between buttons (see
// layoutMenu()); one row sits on MENU_Y, two MENU_ROW_GAP apart on MENU_ROWS_Y
const MENU_MARGIN = 48;
const MENU_MIN_GAP = 20;
const MENU_ROW_GAP = 40;
const MENU_Y = GAME_HEIGHT - 184;
const MENU_ROWS_Y = [GAME_HEIGHT - 208, GAME_HEIGHT - 172];

type MenuAction =
  | "fight"
  | "magic"
  | "skill"
  | "defend"
  | "limit"
  | "run"
  | "steal"
  | "foe"
  | "potion"
  | "mPotion"
  | "candy"
  | "hiPotion"
  | "ether"
  | "elixir"
  | "bomb";
// What the ATB scheduler (runBattle) acts on next: a gauge full (the hero's
// READY, the companion's or the foe's action) or "act", the hero's pick off
// its menu (resolveAction)
type AtbEvent = AtbActor | "act";
// one flat action row, spells included at the same level as everything else;
// a spell button carries its Spell and resolves as a "magic" action; "item"
// and "skills" open their lists
interface MenuButton {
  label: string;
  action: MenuAction | "item" | "skills";
  spell?: Spell;
  enabled?: () => boolean;
}
// a pick queued for the hero's next READY (BattleScene reserve): the action,
// and the spell or the move it is
interface Reserve {
  action: MenuAction;
  spell?: Spell;
  skill?: Skill;
}

// A key that is the battle's: not a browser shortcut (CMD+TAB would skip a
// line unread), nor M (the field's map; CTRL+M mutes): it advanced the line
// under it and was taken as the PARRY's press
const plainKey = (e: KeyboardEvent): boolean => !(e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) && e.code !== "KeyM";

interface ItemSlot {
  label: string;
  key: keyof typeof GameState.inventory;
  action: MenuAction;
}

const ITEM_SLOTS: ItemSlot[] = [
  { label: "POTION", key: "potion", action: "potion" },
  { label: "MPOTION", key: "mPotion", action: "mPotion" },
  { label: "CANDY", key: "candy", action: "candy" },
  { label: "HI-POTION", key: "hiPotion", action: "hiPotion" },
  { label: "ETHER", key: "ether", action: "ether" },
  { label: "ELIXIR", key: "elixir", action: "elixir" },
  { label: "BOMB", key: "bomb", action: "bomb" },
];

const ITEMS_PER_ROW = 4;
const ITEM_TEXT_OFFSET = 32;
// Each column as wide as its longest entry at two digits, 24px glyphs plus
// the 4px outline, with the cursor's ITEM_TEXT_OFFSET in front: POTION x99
// 32 + 244, MPOTION x99 32 + 268, CANDY x99 32 + 220, HI-POTION x99 32 + 316
// = 1176px, spread over x 24..1256 with ~19px between columns. At a flat
// 280px a column, MPOTION x10 already ran 16px into the next one's cursor.
const ITEM_COL_X = [24, 319, 637, 908];
// the item list's line on a touch screen, where H/J/K/L, Z and ESC aren't
// there: a tap picks an item, a second tap on it uses it (onPointerDown),
// and a tap off the list goes back. 43 glyphs at 16px = 688px, x 296..984.
const TOUCH_ITEM_HINT = "TAP:SELECT  TAP AGAIN:USE  TAP OUTSIDE:BACK";
// The hint line's words under the menu and the lists' key lines in the
// message box, all in HINT_COLOR: written by renderMenu, renderItems and
// renderSkills, and put back by endRefusal.
const HINT_COLOR = "#9f9fd0";
const helpHint = (): string => keyHint("?:HELP", "HELP", { table: "battle", pad: "" });
// a modifier held on its own: SHIFT is the first half of the "?" that shuts
// the help, so it would shut it for the "?" to open it again (menuKey)
const MODIFIER_KEYS: ReadonlySet<string> = new Set(["Shift", "Control", "Alt", "Meta"]);
// A pick made while the hero's gauge fills is queued for its READY
// (reserve): its button, the hint line and the HERO gauge's bar
// (AtbGauges setReserved) in the READY's gold, the hint line naming it and
// how to drop it. The longest name is DAGGER FLURRY's 13: "DAGGER FLURRY
// QUEUED  ESC:CANCEL" is 32 glyphs, 516px with the outline (x 382..898),
// the touch line's "TAP HERE:CANCEL" 37, 596px (x 342..938), its own tap
// box round it (menuTap). Not "NEXT FIGHT": it read as the next battle.
const RESERVE_COLOR = "#fde047";
const reserveHint = (name: string): string =>
  keyHint(`${name} QUEUED  ESC:CANCEL`, `${name} QUEUED  TAP HERE:CANCEL`, { table: "battle", pad: "" });
const itemKeysHint = (): string => keyHint("HJKL:MOVE  Z:OK  ESC:BACK", TOUCH_ITEM_HINT, { table: "battle" });
const skillKeysHint = (): string => keyHint("HJKL:MOVE  Z/X:OK  ESC:BACK", TOUCH_ITEM_HINT, { table: "battle" });
// A press that can do nothing now (refuse): its reason in REFUSE_COLOR (the
// title's refusals' red) for REFUSE_MS in place of the line under what was
// pressed, and the button shaken REFUSE_SHAKE (an ART_PX step each
// REFUSE_STEP_MS; held still under the OS's reduced motion). The beep alone
// said nothing: an L with the gauge short of full changed nothing on screen.
// The line is the hint line under the menu (y 566..586, retroStyle(4)) or,
// in a list, its key line in the message box (SKILL_HINT_Y): the SKILL
// list's fourth row lies on the hint line. The longest reason, "CAN'T STEAL
// FROM A BOSS", is 23 x 16 + 4 = 372px, x 454..826 on the hint line; in the
// SKILL list "CAN'T HIT A FLYING FOE", 22 glyphs, x 462..818, clear of the
// page chip (keyboard from x 940).
const REFUSE_COLOR = "#ff5555";
const REFUSE_MS = 1200;
const REFUSE_SHAKE = [ART_PX, -ART_PX, ART_PX, -ART_PX, 0];
const REFUSE_STEP_MS = 50;

// The SKILL list (X) works as the item list does, on the backdrop under the
// fighters, the 26 moves in the order they are learned, in pages of three
// columns by four rows: rows 32px apart from y 488, so y 474..598. Its info
// line and key hint go into the message box (y 604..716), as the item list's
// do, over the battle's last line, hidden till it closes. Four columns of 24px glyphs don't fit the longest names (DAGGER
// FLURRY 13, FLAME PILLAR / FIRE TORNADO / HEAVY CLEAVE / DOUBLE SLASH 12
// each in a column of their own: 49 glyphs and four cursors, 1320px), and four
// rows are all there is room for, so 12 a page (3 pages at Lv29). Columns a
// third of x 24..1256 apart, each name after the cursor's ITEM_TEXT_OFFSET:
// the longest, DAGGER FLURRY, 316px from x 466 to 782, FLAME PILLAR from 876
// to 1168.
const SKILLS_PER_ROW = 3;
const SKILL_ROWS = 4;
const SKILLS_PER_PAGE = SKILLS_PER_ROW * SKILL_ROWS;
const SKILL_COL_X = [24, 434, 844];
const SKILL_ROW_Y = [488, 520, 552, 584];
// In the message box, for either list: the cursor's skill or item on the
// battle line's own row ("DOUBLE SLASH  14 MP  Two quick cuts of your
// weapon." in the message's own size, 54 glyphs at most: battleRules
// MoveBase.info; an item's "NAME: INFO" 40 at most), the key hint under it,
// 16px glyphs at y 682..698, and with more than one page "< 1/3 >" right of
// it (tapped on a half to turn back or on; where, see msgLayout). The touch hint,
// TOUCH_ITEM_HINT, is 688px, x 296..984.
const SKILL_INFO_Y = GAME_HEIGHT - 104;
const SKILL_HINT_Y = GAME_HEIGHT - 30;
// The message box's text by input, as the dialogue box's: 22px and 60 glyphs
// in a box that wide on a keyboard, 33px and 54 across the screen on touch.
// The SKILL list's info row is set the same, and its page chip ends 32px
// inside the box's right edge (keyboard x 940..1052, clear of the hint's 432px
// to 856; touch x 1104..1216 as before).
const msgLayout = (): { size: 22 | 33; x: number; wrapWidth: number; lineSpacing: number; boxW: number } =>
  isTouchDevice()
    ? { size: 33, x: 64, wrapWidth: GAME_WIDTH - 128, lineSpacing: 5, boxW: GAME_WIDTH - 64 }
    : { size: 22, x: (GAME_WIDTH - 60 * 14) / 2, wrapWidth: 60 * 14, lineSpacing: 8, boxW: 60 * 14 + 48 };
// the move the list was last left on, kept for the next battle's cursor (not
// saved: a reload starts at the top)
let lastSkill: string | undefined;
// how long a skill's effects may run before its hits land regardless
// (playSkill not settling would hold the battle there for good)
const SKILL_FX_TIMEOUT_MS = 8000;
// a weapon tech's beat at the foe after its last blow before the walk home
// (castSkill): its freeze and a breath more, the sheet's tail left to play
const TECH_TAIL_MS = 180;
const TECH_TAIL_MIN_MS = 120;
// An ALL move's tag (battleRules AOE_TAG) after its name, in the SKILL list
// and on the menu's spell button (NOVA): retroStyle(4), 48px and its outline
// 4, AOE_TAG_GAP past the name's outline, on the name's middle row; in a teal
// no other battle text uses, dim with the name. In the SKILL list the
// longest name with one, SPEAR SWEEP (11 x 24 + 4 = 268px from x 466), ends
// its tag at 794, 50px short of the next column's cursor (844); STAR FALL's
// in the third column ends at 1156 of 1280, FROST NOVA's in the first at
// 360 of 434. On the menu it is part of the button (layoutMenu, menuHitBox).
const AOE_TAG_COLOR = "#5eead4";
const AOE_TAG_GAP = 8;
// A foe beside the target struck by an ALL move (splashHit): its numbers
// smaller than the target's (8, a crit's 10, against 10 and 14), each over
// its own middle (a multi-hit move's one running total there, tallyDamage),
// since a pack of five stands 108px apart and a row of a number a hit 40px
// apart over the target ran into the next foe's
const SPLASH_POP_SIZE = 8;
// the beat between two of the foes an ALL move strikes beside its target
// (splashWave): 2-3 frames, a wave four of them long in 0.15s
const SPLASH_WAVE_MS = 40;
const SPLASH_WAVE_MIN_MS = 33;

// skillFx.ts and techFx.ts play as many blows as they list, the rules deal
// as many as battleRules lists, skillSfx.ts has a sound for as many, and a
// weapon tech is one techFx.ts plays up close. They must agree (castSkill
// would land the rest at the end of the effects, or leave a blow without
// damage, or dash in for a spell; playSkillSfx would repeat the last blow's
// sound).
const fxHits = (s: Skill): number => (s.style === "blow" ? SKILL_HITS[s.name] : TECH_HITS[s.name]);
if (process.env.NODE_ENV !== "production") {
  for (const s of SKILLS) {
    if (fxHits(s) !== s.hits) console.error(`${s.name}: ${s.hits} hits in battleRules.ts, ${fxHits(s)} in its effects`);
    if (skillSfxHits(s.name) !== fxHits(s))
      console.error(`${s.name}: ${skillSfxHits(s.name)} blow sounds in skillSfx.ts, ${fxHits(s)} in its effects`);
    if (s.style !== "blow" && TECH_MELEE[s.name] !== (s.style === "weapon")) console.error(`${s.name}: weapon or spell?`);
  }
}

// A fighter's feet on its texture, read off the pixels once per texture: how
// far under the centre its lowest opaque row ends (and how far over it its
// highest starts, where a pack's plate goes), and the middle and width
// of its bottom FOOT_ROWS rows (its feet) and of its whole body, in texture
// pixels from the centre. The grids leave different margins under the feet
// (the SLIME none, the GOBLIN 8px, the BAT 26px), so a centre puts no two on
// the same ground.
interface Footing {
  feet: number;
  head: number;
  footX: number;
  footW: number;
  bodyX: number;
  bodyW: number;
}
const FOOT_ROWS = 8;
const footings = new Map<string, Footing>();

function footingOf(scene: Phaser.Scene, key: string): Footing {
  const known = footings.get(key);
  if (known) return known;
  const src = scene.textures.get(key).getSourceImage();
  const { width: w, height: h } = src;
  let footing: Footing = { feet: h / 2, head: -h / 2, footX: 0, footW: w, bodyX: 0, bodyW: w };
  // off the art's own canvas (texelsOf): copied into a new canvas first, the
  // read waited on the GPU for both, up to 17ms of the first battle's create
  const data = src instanceof HTMLCanvasElement || src instanceof HTMLImageElement ? texelsOf(src, 0, 0, w, h) : null;
  if (data) {
    const span = (y0: number, y1: number): [number, number] => {
      let l = w;
      let r = -1;
      for (let y = y0; y <= y1; y++)
        for (let x = 0; x < w; x++)
          if (data[(y * w + x) * 4 + 3] > 0) {
            l = Math.min(l, x);
            r = Math.max(r, x);
          }
      return [l, r + 1];
    };
    let bottom = h - 1;
    while (bottom >= 0 && span(bottom, bottom)[1] === 0) bottom--;
    if (bottom >= 0) {
      let top = 0;
      while (span(top, top)[1] === 0) top++;
      const [fl, fr] = span(Math.max(0, bottom - FOOT_ROWS + 1), bottom);
      const [bl, br] = span(0, bottom);
      footing = {
        feet: bottom + 1 - h / 2,
        head: top - h / 2,
        footX: (fl + fr - w) / 2,
        footW: fr - fl,
        bodyX: (bl + br - w) / 2,
        bodyW: br - bl,
      };
    }
  }
  footings.set(key, footing);
  return footing;
}

// Each row of a body grid (as footingOf reads it): its opaque texels' span
// across, [left, right) in texture px, or null for an empty row. What a
// news bubble keeps off a speaker's body reads it (speakerBody). Kept by the
// grid's image, not its key: a key baked again (a look's recolour) is read anew.
const rowSpans = new WeakMap<object, readonly ([number, number] | null)[]>();
function rowSpansOf(scene: Phaser.Scene, key: string): readonly ([number, number] | null)[] {
  const src = scene.textures.get(key).getSourceImage();
  const known = rowSpans.get(src);
  if (known) return known;
  const { width: w, height: h } = src;
  const data = src instanceof HTMLCanvasElement || src instanceof HTMLImageElement ? texelsOf(src, 0, 0, w, h) : null;
  const rows: ([number, number] | null)[] = [];
  for (let y = 0; y < h; y++) {
    let l = w;
    let r = -1;
    if (data)
      for (let x = 0; x < w; x++)
        if (data[(y * w + x) * 4 + 3] > 0) {
          l = Math.min(l, x);
          r = x;
        }
    rows.push(r < 0 ? null : [l, r + 1]);
  }
  rowSpans.set(src, rows);
  return rows;
}

// a fighter on the ground (stand()), and what its shadow follows (syncShadow)
interface Stance {
  sprite: Phaser.GameObjects.Sprite;
  shadow: Phaser.GameObjects.Graphics;
  // the sprite's y and scale at rest, its shadow's strength there, and the
  // shadow's middle off the sprite's centre in texture pixels
  restY: number;
  scale: number;
  alpha: number;
  offX: number;
  // tweened to 0 to take the shadow off a foe that stays on screen (catchFx)
  fade: number;
}

// a region's ordinary fights play its own take on the battle riff (see
// audio.ts); the Town and the Dungeon keep the original
const REGION_BATTLE_THEMES: Record<string, typeof BATTLE_THEME> = {
  Forest: FOREST_BATTLE_THEME,
  Snow: SNOW_BATTLE_THEME,
  Volcano: VOLCANO_BATTLE_THEME,
};

// Where a fight's foes stand, by how many: one at x 960 as it always has, a
// pack's (pack.ts) from x 720 to 1152 at the most, the leader nearest the
// hero. A pack has no boss or giant, so its art is 128px at 2x, its body
// 100..124px of it (the ORC's, the FIRE IMP's and the SALAMANDER's to the
// BAT's). Its size stays 2x at any count: the battlers' art is drawn at whole
// multiples of its 2px cells, and the next size down, 1x, is half the hero
// (the companion's, a pet). What changes with the count is the room: a pair
// 240px apart (textures x 766..1134, 112px between), three 190px (696..1204,
// 62px between), four 140px and five 108px, every other one of those
// (FOE_BACK_ROW) a step back, BACK_ROW_LIFT up the ground and drawn behind:
// the front row's two or three 280 and 216px apart, the back row's between
// them, shown whole at four and behind the front row's bodies by 0..8px a
// side at five (the SLIMEs' to the BATs'). Crammed into x 808..1272 for
// their plates (90px apart at five, 34px of a body over the next) with x
// 400..780 empty, the packs read as one heap at the screen's edge (user,
// 2026-11-27); at 768..1152 still as the right 40% (critic). The leftmost
// texture is from x 656 (five's): its plate goes over it (FoePlates
// PLATE_LEFT_MIN, from x 682), the FIRST STRIKE word's (to x 800) hidden
// meanwhile (runBattle); PERFECT! ends at x 608 (timedNote, 240px left of
// the target), clear of it; PARRY! (to x 676, 0.6s as a blow lands) lies
// over a flier leader's wing tip by 18px at the most, under the gap between
// the stat windows (to y 202), which no body reaches. The hero's dash to it
// ends at x 640 (meleeX), 320px out of its 320, the companion's (x 180) at
// 644. A tap picks a foe by its body, not its texture (foeAt, FOE_TAP_PAD).
// The far one's damage number (popNumber, 40px right) is centred at 1192 at
// five, and a five-glyph crit's 280px with its outline would end past the
// screen's edge: popNumber keeps it in.
const FOE_XS: Record<number, readonly number[]> = {
  1: [GAME_WIDTH - 320],
  2: [830, 1070],
  3: [760, 950, 1140],
  4: [730, 870, 1010, 1150],
  5: [720, 828, 936, 1044, 1152],
};
// The pack slots that stand in the back row, by pack size; the leader
// (slot 0) is always in front.
const FOE_BACK_ROW: Record<number, readonly number[]> = { 4: [1, 3], 5: [1, 3] };
// The two rows' ground, 24px apart: the front row's FRONT_ROW_DROP down the
// ground, its shadow (12px for the widest feet in a pack, stand()) at
// 458..470, clear of the item list's first row (474); the back row's feet
// BACK_ROW_LIFT up it at y 440, on the backdrop's lit lip (440..452), its
// shadow at 434..446, over the horizon by 6px under a fainter shadow
// (BACK_ROW_SHADOW). At 12px between the rows (feet at 444 and 456) the back
// row read as the front row's stragglers, not a second rank; 24 with the
// shade (BACK_ROW_SHADE) reads as depth (critic, 2026-11-27). Its heads rise
// as far, and the plates over them (FoePlates) have room: the highest head on
// the ground in a pack is the FIRE IMP's at y 344, 328 in the back row, its
// plate's stack from 230, under the stat windows. A flier stays as high in
// either row (its head at 296 has no room for the plate's stack any higher,
// FoePlates STACK_TOP_MIN), FLY_LIFT less this over its shadow.
const FRONT_ROW_DROP = 8;
const BACK_ROW_LIFT = 16;
// the back row's shade (a multiply, as the night is, restoreEnemyTint keeping
// it under a hit's flash) and its shadow's strength against the front row's
const BACK_ROW_SHADE = 0xc8c8d8;
const BACK_ROW_SHADOW = 0.6;
// how far a pack's foe's tap box (foeAt) reaches past its body across and up,
// for a finger: three foes' textures are 62px apart and four's 12, and a
// BAT's or a FIRE IMP's body is its whole texture's width, so 6px a side
// keeps the boxes apart; at five they overlap, and the nearest body's middle
// takes the tap
const FOE_TAP_PAD = 6;

// A pack's payout finds (victory) when they run past the one row its page
// has for them, up to five foes' loot and materials: "Found a POTION & ..."
// broken between its items ("& a YETI FUR!" goes on the next row), then the
// meal's heal and a NO ROOM, each row a message row's 54 glyphs at most.
const packRows = (found: string[], meal: string, lost: string | null): string[] => {
  const parts = found.map((f, i) => (i === 0 ? `Found ${f}` : ` & ${f}`) + (i === found.length - 1 ? "!" : ""));
  if (meal) parts.push(`  ${meal}`);
  if (lost) parts.push(`  NO ROOM: ${lost}`);
  const rows: string[] = [];
  for (const part of parts) {
    const last = rows.length - 1;
    if (last >= 0 && rows[last].length + part.length <= 54) rows[last] += part;
    else rows.push(part.trimStart());
  }
  return rows;
};

// A foe on the battlefield: a lone fight's one, or each of a pack's. All that
// was the foe's while a battle had one is here, and the scene reads and writes
// the one in focus (`foe`, `enemy`, `enemySprite`): the target (`target`)
// while the hero or the companion acts or nothing does, and a foe whose gauge
// filled while it acts (othersTurn). The hero's side and the fight's own
// (the combo, the hero's statuses, WARD, DEFEND, LIMIT, the meal) stay on the
// scene. Made in init, its sprite and stance in create.
class Foe {
  sprite!: Phaser.GameObjects.Sprite;
  // its footing and shadow (stand()), its breathing (idleBob, stopped when it
  // falls) and the throb running now, if any (pulseEnemy)
  stance!: Stance;
  idle?: Phaser.Tweens.Tween;
  pulse?: Phaser.Tweens.Tween;
  // Its move (monsters.ts EnemyMove): `intent`, it comes next turn, its tag
  // (">HOWL") pulsing in the foe's window from the moment it is rolled
  // (rollIntent: before the first turn and after each of the foe's);
  // `moved`, it was last turn's, so not this one's; `buff`, what a HOWL or
  // HARDEN left ("ATK+" / "DEF+"); `snatched`, the gold a SNATCH holds until
  // the foe falls.
  intent = false;
  moved = false;
  // a boss's move: how many of its HP marks (EnemyMove.at) it has announced,
  // and what an ARMOR has left: the DEF it put on and the foe's turns to go
  movesUsed = 0;
  armor: { def: number; turns: number } | null = null;
  buff: "ATK+" | "DEF+" | "EVADE" | null = null;
  // the move `intent` announces (the species' first or second: battleRules nextMove)
  intentMove: EnemyMove | null = null;
  snatched = 0;
  // out of the fight, caught or fled (a felled one's HP says so): its window
  // keeps its name, HP and elite tag, not its next move or state
  gone = false;
  // ...fled (enemyFlee): out with the gold it snatched, and nothing paid for it
  fled = false;
  // its fall played out mid-fight (foeFalls): a pack's but the last, whose
  // fall is victory()'s
  down = false;
  // companion skill state on it (see companionSkills.ts), which the elemental
  // spells' side effects share: a poison or burn ticking down, a web or a
  // BOLT's shock costing its next turn
  dot: { label: "PSN" | "BRN"; turns: number } | null = null;
  stuck: "web" | "shock" | null = null;
  // a wind-up's strike PARRIED (bossStrike): the foe, boss or not, reels and
  // loses its next turn as a stuck one does, the stars round its head the
  // while. The CHG blow was the one answer to it, DEFEND's x0.5 and COUNTER;
  // timing it now pays as well (sim: what a boss fight takes off the hero
  // falls 1-5 points of max HP at --parry 0.4, 2-7 at 0.8)
  staggered = false;
  // the stars round a stuck foe's head (statusFx's stun loop): what fades them out
  stunStars?: () => void;
  chilled = false;
  // the ATK a chill took, given back when a SHATTER spends it
  chillLost = 0;
  enraged = false;
  // a boss, giant or big foe mid wind-up (its strike lands on its next
  // turn), and the turns left before it may wind up again (see BOSS_TELLS)
  charging = false;
  tellCooldown = 0;
  // one successful steal per foe; failed attempts don't count against it
  stolen = false;
  // the companion's PILFER spent on it
  pilfered = false;
  // the killing blow was a weakness spell's (WEAK FINISH, drops.ts), or a
  // LIMIT BREAK's (the FINISHER trophy, feats.ts)
  weakFinish = false;
  limitKill = false;
  // its HP as the LIMIT gauge last brought itself up to date with (syncLimit)
  seenHp: number;
  // Where it stands (create): its shadow's ground line (a pack's back row
  // BACK_ROW_LIFT up, its front row FRONT_ROW_DROP down), and its lowest
  // pixel at rest, there on the ground or a flier's FLY_LIFT over GROUND_Y
  // in either row. What lands
  // at its feet (a BOMB, a poof, its coins, a ground sheet) goes to these.
  groundY = GROUND_Y;
  feetY = GROUND_Y;
  // in a pack's back row (FOE_BACK_ROW): shaded (BACK_ROW_SHADE)
  backRow = false;
  // its fall under way (fell): the scene time its body is gone by
  goneAt: number | null = null;
  // Its poses (foePoses.ts, BattleScene syncPose): its plain battle texture
  // and each pose's that is baked, null for a foe with none (create); the
  // pose its action holds it in (a wind-up, a dash) and how many holds there
  // have been (holdPose: a hold's let-go is its own, not a later one's); a
  // moment's pose (hurt, rage) till its scene time, and the ms of reel after
  // it; its breath's four cells where they are drawn (a 4x3 sheet's), else
  // the breathing's fall (idle2) and its turn to it, not yet looked at
  // (syncPose); and its HP as last seen, a drop in it a hurt.
  plain = "";
  poses: ReadonlyMap<FoePose, string> | null = null;
  poseHeld: FoePose | null = null;
  holds = 0;
  poseFlash: PoseFlash | null = null;
  breath: Breath | null = null;
  // ...and, of one that beats by itself where it stands (its wings, its
  // flame), the ms of each: it goes by time, not by the bob (0: a breath)
  beatMs = 0;
  breathOut = false;
  breathTurn = false;
  poseHp: number;
  // the scene time its last action started (othersTurn: flashKept), its CHG's
  // wind-up began (bossTell: foePoses windUpCell), it got set for a blow
  // (getsSet) and its eyes next shut (blinks), and the hero's blow on its
  // way to it (strikeIn's dash: syncPose)
  actAt = Number.NEGATIVE_INFINITY;
  chargeAt = 0;
  setAt = 0;
  gatherAt = 0;
  blinkAt = 0;
  incoming = false;

  /**
   * `slot`: its place in the pack, 0 the leader (its ATB gauge, atb.ts
   * foeActor, its x and its plate); `enemy`: it as scaled for this fight;
   * `weakKnown`: the bestiary had its species before the fight (see init).
   */
  constructor(
    readonly slot: number,
    readonly enemy: EnemyDef & { curHp: number; heavy: number },
    readonly weakKnown: boolean,
  ) {
    this.seenHp = enemy.curHp;
    this.poseHp = enemy.curHp;
  }
}

// A damage or heal number or a hero's status label held where it popped
// (holdPopup), or any other status pop rising from the start (flashStatus):
// its text, the top it rises to, its pop-and-hold (none for the latter), and
// its rise and fade once the hold is over (risePopup)
interface HeldPopup {
  t: PixelText;
  endY: number;
  chain?: Phaser.Tweens.TweenChain;
  rise?: Phaser.Tweens.Tween;
}

// A foe's moment's pose (BattleScene flashPose): on from `from` till `until`,
// drawn over `ms` (foePoses flashCell; `until` may be put off: flashToCue),
// and the ms of reel after it
interface PoseFlash {
  pose: FoePose;
  from: number;
  ms: number;
  until: number;
  reel: number;
}

// A fighter's leftover still playing (BattleScene tail): the scene time it is
// due to end by, its tween (none for an effect whose end isn't known: a
// weapon tech's sheet) and what settles as it ends or is stopped
interface Tail {
  until: number;
  tween?: Phaser.Tweens.BaseTween;
  done: Promise<void>;
}

// A fighter as its idle motion sees it (BattleScene poseIdle): its body, its
// size as made and its place at rest, the hero's weapon, whether its breath
// out after an action is a drawing (gathers) and no squash, and the pose it
// wants now (battleIdle.ts), null to hold it as it is
interface IdleFighter {
  sprite: Phaser.GameObjects.Sprite;
  base: number;
  home: number;
  tool?: Phaser.GameObjects.Sprite;
  gathers?: boolean;
  want: IdlePose | null;
}

// ...and what it keeps between frames: when its last action ended (a breath
// out due, battleIdle EXHALE_WAIT_MS), when that breath began, and when the
// hero's READY began (its re-grips' clock)
interface IdleBook {
  exhaleDue?: number;
  exhaleFrom?: number;
  readyAt?: number;
}

// still in the fight: not felled, caught or fled
const standing = (f: Foe): boolean => f.enemy.curHp > 0 && !f.gone;

// One of a pack's foes beside the target that an ALL move strikes
// (splashFoes): its side effect rolled up front as the target's is, whether
// the move's element is its weakness, and what the cast dealt it in how many
// hits
interface Splash {
  f: Foe;
  weak: boolean;
  effect: SkillEffect | null;
  dealt: number;
  landed: number;
}
// The ALL moves whose own sheet lands round the foes beside the target too
// (skillFx/techFx SkillStage.splash): splashHit puts no hit sheet over it.
// The rest's is a hit's, a weapon tech's FIGHT's slash.
const SPREADS: readonly string[] = ["QUAKE", "STAR FALL", "FROST NOVA"];

export class BattleScene extends Phaser.Scene {
  // The fight's foes by slot (Foe), the one in focus, and the hero's target:
  // what FIGHT, a spell or skill aimed at the foe, STEAL, a BOMB, a LIMIT
  // BREAK and the companion's blows go to, and what the foe window and the
  // ATB window's FOE row show. The leader at first; T, SHIFT+T or a tap on a
  // foe while the menu is up picks another (retarget), and one that falls or
  // flees hands it to the nearest left standing (settleFoes). A lone fight's
  // foe is all three.
  private foes: Foe[] = [];
  private foe!: Foe;
  private target = 0;
  // a pack's plates over each foe's head (ui/FoePlates.ts), none for one foe
  private plates: FoePlates | null = null;
  // the pack's foe felled last mid-fight (foeFalls): the window's at the
  // payout when the rest fled (settleFoes)
  private lastDown: Foe | null = null;
  // the pack's HP all told, the LIMIT gauge's measure of a fight's dealing
  // (syncLimit): felling a pack fills it as felling one foe does
  private packHp = 1;
  // the foe sprite made first (create: a pack's back row before its front),
  // the shadows' ceiling (stand): under it, they are under every fighter
  private shadowFloor!: Phaser.GameObjects.Sprite;
  private get enemy(): Foe["enemy"] {
    return this.foe.enemy;
  }
  private get enemySprite(): Phaser.GameObjects.Sprite {
    return this.foe.sprite;
  }
  private playerSprite!: Phaser.GameObjects.Sprite;
  private weaponOverlay!: Phaser.GameObjects.Sprite;
  private readonly nudging = new Map<Phaser.GameObjects.Sprite, { home: number; tween: Phaser.Tweens.TweenChain }>();
  private shieldOverlay!: Phaser.GameObjects.Sprite;
  private msgText!: TypedText;
  // the line typing out now (type()), cut off by the next one
  private typing?: Phaser.Time.TimerEvent;

  private menuButtons: MenuButton[] = [];
  private menuTexts: PixelText[] = [];
  // an ALL spell's button's tag (AOE_TAG_COLOR), by button; null for the rest
  private menuTags: (PixelText | null)[] = [];
  // vertical tap padding around each menu button: 14px for the single row
  // (short of the hint line at y=568), 8px once there are two rows
  private menuHitPadY = 14;

  private inItems = false;
  private itemIndex = 0;
  private itemTexts: PixelText[] = [];
  private itemCursor!: PixelText;
  private itemInfoText!: PixelText;
  private itemHintText!: PixelText;

  // the SKILL list (X), one text per skill known this battle
  private inSkills = false;
  private skillIndex = 0;
  private skillTexts: PixelText[] = [];
  // ...and an ALL move's tag after its name, by move; null for the rest
  private skillTags: (PixelText | null)[] = [];
  private skillCursor!: PixelText;
  private skillInfoText!: PixelText;
  private skillHintText!: PixelText;
  // "< 1/3 >" beside the hint while there is more than one page
  private skillPageText!: PixelText;
  private pendingSkill!: Skill;

  private pendingSpell!: Spell;
  private companionSprite?: Phaser.GameObjects.Sprite;
  // the pictures its blow is drawn in (battleHd.ts petPoses), null: its one map picture
  private companionPoses: PetPictures | null = null;
  // the breathing tweens (idleBob), stopped when their fighter falls and
  // paused while the hero is frozen or the companion dashes
  private heroIdle?: Phaser.Tweens.Tween;
  // a foe's size as made (2, a boss's or giant's too: their 48-cell art is
  // the size), which every throb grows from and returns to
  private enemyBaseScale = 2;
  // the hero drawn from its sprite sheet (create)
  private sheetHero = false;
  private companionIdle?: Phaser.Tweens.Tween;
  // each fighter's footing and shadow (stand())
  private heroStance!: Stance;
  // the sheet hero's beat under way (heroPlay), whether it just stands there
  // (syncHero breathes it) and since when, till it does (heroKeeps),
  // and the blow it landed last (meleeHit, poseRest)
  private heroRun: { cells: HeroCells; from: number; ms: number } | null = null;
  private heroRests = true;
  private heroRestAt: number | null = null;
  private heroBlow: string | null = null;
  private companionStance?: Stance;
  private hintText!: PixelText;
  private help!: BattleHelp;
  // the press refused last (refuse) while its reason is up: the line it took
  // over and the words to put back there, what it says, and its timer; and
  // the objects it shakes with their places
  private refusal: { line: PixelText; back: () => string; why: string; timer: Phaser.Time.TimerEvent } | null = null;
  private refuseShake: { tween: Phaser.Tweens.Tween; homes: [PixelText, number][] } | null = null;
  // while a foe's blow (PARRY) or FIGHT's (PERFECT) is on its way: null
  // until the first press, then when it came (performance.now); undefined
  // outside a blow
  private timedPress: number | null | undefined;
  // until when (performance.now) a press is a late one, after a blow no
  // press met, whose blow it was and where its LATE goes (timedNote: the
  // fighters it was between may have moved on to the next action by then)
  private timedLate = 0;
  private timedStrike = false;
  private timedLateX = 0;
  // from a frozen hero's thaw to its next READY: no PARRY against the foe's
  // blows meanwhile (the thaw's round had none, turn-based). To the READY,
  // not the next action: held to the action, the longer a hand looked at
  // the menu after a thaw the longer it went without PARRY, the slow one
  // punished the more.
  private thawing = false;

  private heroRows = HERO_ROWS;
  private playerHpBar!: Bar;
  private playerMpBar!: Bar;
  private enemyHpBar!: Bar;
  // the foe whose HP the window's bar last showed: another's is no loss
  private hpBarFoe: Foe | null = null;
  private playerHpText!: PixelText;
  private playerMpText!: PixelText;
  private enemyHpText!: PixelText;
  // the foe window's name and WEAK line, the target's (showTarget)
  private enemyNameText!: PixelText;
  private weakText!: PixelText;

  private running = false;
  private night = false;
  // ATB (atb.ts): each fighter acts as its gauge fills. The clock runs on
  // through every action and its lines (news a bubble over it), and stands
  // still only while something is to be read or the fight can't go on: the
  // help, the opening blow and the intro before the first wait, and the
  // fight decided (`clockHolds`, holdClock). One stage:
  // one action at a time is `busy` (its run-up and blow, to the freeze's end;
  // the PARRY's and the PERFECT's press are one blow's; what it leaves
  // playing goes on under the next: tail), and the gauges that fill meanwhile and
  // the hero's pick wait in `atbQueue` (the pick at its head) to take it the
  // moment it is free; `atbWake` hands the next to the scheduler waiting for
  // one (nextAtbEvent). All set in create: the scene outlives a battle (init).
  private atb!: AtbClock;
  private gauges!: AtbGauges;
  private busy = true;
  private clockHolds = new Set<object>();
  private atbQueue: AtbEvent[] = [];
  private atbWake: (() => void) | null = null;
  // the scene clock's time (time.now) everything the actions left playing is
  // done by (holdStage: a hit's sheet, a knock-back, a walk home): waited out
  // only before the clock first runs (settleTails, the opening blow), the
  // next action starting over it (settleStage)
  private stageUntil = 0;
  // each fighter's leftovers still playing after the action that set them off
  // has handed the stage on (tail): what its own next move hurries to an end
  // first (clearTail), so no two tweens drive one sprite
  private tails = new Map<Phaser.GameObjects.Sprite, Tail[]>();
  // a cast's thrust forward (castPose), stopped where it is by the walk home
  // after it (poseRest)
  private thrust: Phaser.Tweens.Tween[] = [];
  // The idle motion (poseIdle, battleIdle.ts): each fighter's book, and the
  // fighter whose action has the stage (runBattle). That one holds its pose
  // for its action's tweens to take it from: a foe's tell held still through
  // its still beat to the draw-back, never let go backward (the PARRY's cue)
  // before it.
  private idleBooks = new Map<Phaser.GameObjects.Sprite, IdleBook>();
  private staged?: Phaser.GameObjects.Sprite;
  // the blow on the stage ended the fight (finishBlow): FIGHT's freeze is
  // the kill's (lunge)
  private finisher = false;
  // FIGHT's blow on the stage was a PERFECT (playerAttack): a crit's freeze
  // and a gold cut (lunge, strikeIn)
  private perfectHit = false;
  // the foes felled by the action on the stage (struck) and its word (downWord)
  private downs = 0;
  private downText?: PixelText;
  // the backdrop's shade for a LIMIT BREAK (limitBreak)
  private dimmer!: Phaser.GameObjects.Rectangle;
  // its ground's dust (DUST_TINTS)
  private dustTint = 0xffffff;
  // the hero's flinch under a blow playing (heroFlinch), and where it stood
  private flinch?: { y: number; tween: Phaser.Tweens.TweenChain };
  // the damage and heal numbers still held where they popped (popNumber),
  // and those rising and fading out after (risePopup) with the status pops
  // off the hero's stack (flashStatus)
  private heldNumbers = new Set<HeldPopup>();
  private risingNumbers = new Set<HeldPopup>();
  // a multi-hit move's running numbers, a foe's each (tallyDamage), while it
  // is cast (castSkill); null between
  private tallies: Map<Foe, { held: HeldPopup; total: number; crit: boolean }> | null = null;
  // the hero's own action has the stage (its pick, played out and settled,
  // or a COUNTER in a foe's): no READY opens the menu over it (tickAtb)
  private heroStaged = false;
  // the hero's menu is up, from its READY until a pick (`picked`), and stays
  // up, keys shown, through the actions meanwhile, taking presses but a
  // blow's (timedInput: the PARRY's, a COUNTER's PERFECT); put away
  // (`menuAway`, hidden) only by a freeze, whose READY is lost (reopenMenu)
  private menuOpen = false;
  private menuAway = false;
  // A pick made off the menu or a list while the gauge fills, acted on the
  // moment it is full (openReady) instead of at a press after it: the READY
  // was a beat of its own to wait for, and the fight still read as turns
  // (user, 2026-11-28). One at a time: another pick replaces it, ESC (or a
  // tap on its line) drops it, and it goes with the action it starts (no
  // repeat) or with a READY a freeze takes (freezeHero, loseTurn).
  private reserve: Reserve | null = null;
  // the news bubble up over each speaker (bubble), one at a time, and when
  // the last one said by it will have been read, the next one's to wait
  private bubbles = new Map<Phaser.GameObjects.Sprite, Phaser.GameObjects.Container>();
  private bubbleReadAt = new Map<Phaser.GameObjects.Sprite, number>();
  // the last line said (say), shown in full on the box's top row above the
  // next while the two fit its two rows
  private boxLine = "";
  // the fight is decided (won, lost, fled, left, caught: endAtb): a line from
  // then on has the box to itself and waits for a key (say)
  private decided = false;
  private picked: MenuAction = "fight";
  private origin: "Town" | "Dungeon" | "Forest" | "Snow" | "Volcano" | "Abyss" = "Town";
  // set for an ARENA bout (see arena.ts); null for every ordinary battle
  private arena: ArenaRun | null = null;
  // the ARENA's first ESC:QUIT asked, the next one leaves
  private leaveArmed = false;
  // set for a TRAINING YARD bout (see practice.ts); null for every other battle
  private practice: PracticeRun | null = null;
  // set for a fight down in the ABYSS (see abyss.ts): its floor, and whether
  // the foe is that floor's GUARDIAN
  private abyss: AbyssBout | null = null;
  // a field boss or the TROLL KING fought again after its first kill (see
  // init)
  private rematch = false;
  // The LIMIT gauge (limit.ts) as this battle has it, GameState's but in the
  // yard, and the two HP figures it was last brought up to date with
  // (syncLimit); its bar and label under the hero's name
  private limit = 0;
  private limitSeenHero = 0;
  private limitBar!: Bar;
  // under the menu's and the lists' words: the queued button's or the cursor's
  private pickMark!: PickMark;
  private limitText!: PixelText;
  private limitLabel!: PixelText;
  // the foe is an elite of its kind (elite.ts), rolled in init
  private elite: EliteKind | null = null;
  // a seal's keeper (seals.ts): the name the opening line gives it
  private keeperName: string | null = null;
  // the boss's story lines (story.ts) for its opening and its fall: only in
  // its own lair and until it first falls (a rematch, an ARENA round, an
  // ABYSS GUARDIAN, a seal's keeper and the yard keep the plain lines)
  private story: BossStory | null = null;
  // who strikes before the first turn (init's `opening`), if either
  private opening: "hero" | "foe" | null = null;
  // a first-time tip said in this fight (tip()): PERFECT's waits for a fight
  // without one
  private tipped = false;
  private combo = 0;
  private comboText!: PixelText;
  private comboCount!: PixelText;
  private comboBonusText!: PixelText;
  private poisonTurns = 0;
  // the hero's SPD, CRIT and REGEN (attributes.ts), read as the fight starts:
  // nothing in it changes them (no tonic in the ITEM list, a level only after it)
  private attrs: Attrs = { ...BASE_ATTRS };
  private frozen = false;
  private freezeGrace = 0;
  private chargeText!: PixelText;
  private intentText!: PixelText;
  private eliteText!: PixelText;
  private buffText!: PixelText;
  private wardTurns = 0;
  // a reaction went off this cast: the first one a save sees gets its tip
  private reacted = false;
  // a FIGHT has been struck this battle (QUICK's is the first)
  private opened = false;
  // the poison's cure has been said this battle (afflict)
  private poisonTold = false;
  // ORC's BULWARK: halves the next enemy hit, then it's gone
  private guarded = false;
  // DEFEND, for every foe action until the hero next acts, the wait on the
  // menu at its next READY included (battleRules DEFEND_MULT; heroAct and
  // loseTurn end it, heroAct says why)
  private defending = false;
  private dotText!: PixelText;
  private chillText!: PixelText;
  private poisonText!: PixelText;
  private frozenText!: PixelText;
  private wardText!: PixelText;
  private defendText!: PixelText;
  // the meal from HOME this battle is fought on (cooking.ts)
  private meal: { def: MealDef; left: number } | null = null;
  // ...and the field shrine's blessing beside it (shrine.ts)
  private blessing: { def: BlessingDef; left: number } | null = null;
  // WELL RESTED from the HOME's FEATHER BEDS (home.ts): WARD up at the start
  private rested = false;
  private rageText!: PixelText;
  // a pale bubble around the hero for as long as WARD holds
  private wardRing!: Phaser.GameObjects.Graphics;

  // the status and recovery effects, baked for this battle's fighters (statusFx.ts)
  private statusFx!: StatusFx;
  private hitBurst!: Phaser.GameObjects.Particles.ParticleEmitter;
  private glowBurst!: Phaser.GameObjects.Particles.ParticleEmitter;
  private coinBurst!: Phaser.GameObjects.Particles.ParticleEmitter;
  private catchBurst!: Phaser.GameObjects.Particles.ParticleEmitter;

  constructor() {
    super("Battle");
  }

  // The menu takes a press: up, not put away by a freeze, and the clock not
  // held (the intro, the opening blow). Through another's action it does:
  // the pick waits for the stage (resolveAction), and a blow's press is
  // taken first (onKey, timedInput). The playtest harness reads it too
  // (wait_menu).
  private get waitingAction(): boolean {
    return this.menuOpen && !this.menuAway && this.clockHolds.size === 0;
  }

  // The menu and its lists take a press: at a READY (waitingAction) to act
  // on, and while the gauge fills, from the intro on, to queue for the next
  // one (reserve). Not frozen (that READY is lost: freezeHero), nor once the
  // fight is decided, whose lines take the keys (say). A blow's press is
  // taken before it all the same (onKey, timedInput).
  private get takesPress(): boolean {
    return !this.decided && !this.menuAway && !this.frozen;
  }

  // the foe in focus is the hero's target: its window is the foe window
  private get onTarget(): boolean {
    return this.foe === this.foes[this.target];
  }

  // `act` with `f` in focus, then the focus back as it was
  private withFoe<T>(f: Foe, act: () => T): T {
    const was = this.foe;
    this.foe = f;
    try {
      return act();
    } finally {
      this.foe = was;
    }
  }

  // A pack foe's action (othersTurn) with it in focus, then the focus back on
  // the target: everything a foe does to itself (its tags, its moves, a DOT
  // ticking, a COUNTER struck back at it) is that foe's, and its window is
  // left as the target's (onTarget)
  private async asFoe(f: Foe, act: () => Promise<void>): Promise<void> {
    this.foe = f;
    try {
      await act();
    } finally {
      this.foe = this.foes[this.target];
    }
  }

  // The foe window's WEAK line for `f`: its weakness worded and coloured as
  // the bestiary has it once an earlier fight has put the species there
  private weakOf(f: Foe): { text: string; color: string } {
    const weak = f.enemy.weakness;
    return {
      text: !f.weakKnown ? "WEAK:?" : weak ? `WEAK:${weak.toUpperCase()}` : "WEAK:-",
      color: f.weakKnown && weak ? "#fdba74" : DIM_TEXT,
    };
  }

  // The target into the foe window (its name, WEAK line, HP and tags; the
  // ATB window's FOE row follows it in tickAtb) and the gold mark over its
  // plate. A pack has no elite, so the name keeps the one red.
  private showTarget(): void {
    this.withFoe(this.foes[this.target], () => {
      const weak = this.weakOf(this.foe);
      this.enemyNameText.setText(this.enemy.name);
      this.weakText.setText(weak.text).setColor(weak.color);
      this.updateEnemyHp();
      this.updateEnemyStatus();
    });
    this.plates?.target(this.target);
  }

  // the target, and the focus with it (between actions the two are one).
  // Picked while the companion's action is on the stage, the focus stays on
  // the foe it is striking until that is done (nextAtbEvent takes it over):
  // moved at once, the bite in flight landed on the new one.
  private retarget(slot: number, focus = true): void {
    // a refusal was the old target's (a STEAL spent on it, a flier)
    this.endRefusal();
    this.target = slot;
    if (focus) this.foe = this.foes[slot];
    this.showTarget();
  }

  // T or SHIFT+T while the menu takes a press (a list open over it or not):
  // the next standing foe to the right, or to the left, round the row's end.
  // Nothing with one foe standing, a lone fight's always.
  private cycleTarget(by: 1 | -1): void {
    const up = this.foes.filter(standing);
    if (up.length < 2) return;
    const at = up.indexOf(this.foes[this.target]);
    this.pickTarget(up[(at + by + up.length) % up.length]);
  }

  // `f` the target, picked off the menu (T, a tap on it): the menu or the
  // list open redrawn for it, as what can be done is the target's (STEAL
  // spent on it, a QUAKE on a flier, a reaction its status sets off)
  private pickTarget(f: Foe): void {
    if (f.slot === this.target) return;
    Sfx.move();
    this.retarget(f.slot, !this.busy);
    // what the menu and the lists grey is the target's
    this.withFoe(f, () => this.unstowMenu());
  }

  // The standing foe of a pack whose body is at (x, y), if any: its opaque
  // pixels' box (Footing), FOE_TAP_PAD wider each side and taller, never
  // under its feet. Its texture's frame was the box at first, and ran 20px
  // under the SALAMANDER's feet (to y 478) onto the ITEM and SKILL lists'
  // first row (from y 466): a tap meant for an item picked the foe (QA).
  // Where two boxes meet (four or five, a back row foe between its front
  // neighbours: FOE_XS), the foe whose body's middle is nearest across takes
  // it, so each has a band as wide as the row's step (108px at five) and a
  // back row one is not lost under the front row's padding; the front row's
  // outer 8px at the most (a BAT's) over a back one's side go to the back one.
  // A lone foe is never picked: it is the target already.
  private foeAt(x: number, y: number): Foe | undefined {
    if (this.foes.length < 2) return undefined;
    let best: Foe | undefined;
    let bestOff = Infinity;
    for (const f of this.foes) {
      if (!standing(f)) continue;
      const { sprite } = f;
      const body = footingOf(this, battleSource(sprite.texture.key));
      const k = sprite.scaleX;
      const mid = sprite.x + body.bodyX * k;
      const left = mid - (body.bodyW / 2) * k - FOE_TAP_PAD;
      const right = mid + (body.bodyW / 2) * k + FOE_TAP_PAD;
      const top = sprite.y + body.head * k - FOE_TAP_PAD;
      const bottom = sprite.y + body.feet * k;
      if (x < left || x > right || y < top || y > bottom) continue;
      if (Math.abs(x - mid) < bestOff) {
        best = f;
        bestOff = Math.abs(x - mid);
      }
    }
    return best;
  }

  // A pack's opening line: the one met, or the nearest left if FIRST STRIKE
  // felled it, and how many more. A pack's longest name is MAGMA SLIME (pack.ts
  // FIELD_FOES; a rare one, CURSED GOBLIN's 13, never leads or joins one):
  // "MAGMA SLIME and 2 more block your way!" is 38 glyphs of a row's 54. Null
  // for a lone foe.
  private packIntro(): string | null {
    if (this.foes.length < 2) return null;
    const up = this.foes.filter(standing);
    return up.length > 1 ? `${up[0].enemy.name} and ${up.length - 1} more block your way!` : `${up[0].enemy.name} blocks your way!`;
  }

  // After every event (runBattle, the opening blow): a foe of a pack the
  // event felled falls (foeFalls), while another still stands; the target
  // moves off a foe out of the fight to the nearest one standing; and a
  // menu put away for the event (othersTurn) comes back for the new target.
  // True when none stands, the fight won: the last one's fall is victory()'s,
  // in focus for it. A lone foe goes straight to that, as it always did.
  private async settleFoes(): Promise<boolean> {
    let changed = false;
    for (;;) {
      const f = this.foes.find((o) => o.enemy.curHp <= 0 && !o.down);
      if (!f) break;
      if (!this.foes.some((o) => o !== f && standing(o))) {
        this.foe = f;
        return true;
      }
      await this.foeFalls(f);
      if (!this.running) return false;
      changed = true;
    }
    // all out with some felled: the rest fled (enemyFlee), and the felled
    // pay, the window on the last one felled, not on one that ran with full
    // HP over the payout (QA)
    if (!this.foes.some(standing)) {
      if (this.lastDown) this.foe = this.lastDown;
      return true;
    }
    if (!standing(this.foes[this.target])) {
      const xs = FOE_XS[this.foes.length];
      const from = xs[this.target];
      const near = this.foes.filter(standing).sort((a, b) => Math.abs(xs[a.slot] - from) - Math.abs(xs[b.slot] - from) || a.slot - b.slot);
      this.retarget(near[0].slot);
      changed = true;
    }
    if (changed && this.menuOpen) await this.reopenMenu();
    // ...and, the gauge filling, the menu or list up for a pick to queue,
    // its greys the new target's
    else if (changed && this.takesPress) this.unstowMenu();
    return false;
  }

  // One of a pack felled while another stands: its fall as a lone foe's
  // (fell(), its coins on the ground), out of the clock and its plate gone
  // (dropFoe), and a plain line of its own ("MAGMA SLIME falls!", 18 glyphs
  // at a pack's longest name). Its gold, EXP and loot are victory()'s, with
  // the rest, so a RUN after it pays nothing, as a RUN always has. The gold
  // its SNATCH took comes back here, as a lone one's does as it falls: held
  // for victory() it was lost to a RUN or a fall after.
  private async foeFalls(f: Foe): Promise<void> {
    f.down = true;
    this.lastDown = f;
    if (f.snatched > 0) {
      this.snatchBack(f.snatched);
      f.snatched = 0;
    }
    this.withFoe(f, () => {
      f.idle?.stop();
      this.hideStun();
      this.updateEnemyStatus();
      this.dropFoe(f);
      this.time.delayedCall(this.fell(), () => playFx(this, "fx-coins", f.sprite.x, f.groundY, this.anim(2800), this.enemyBaseScale));
    });
    await this.say(`${f.enemy.name} falls!`);
  }

  // SNATCH's gold given back (victory, foeFalls), popped where the "-9G" went
  // (enemyMove), with no line of its own: the payout's page is next and a key
  // here was one more in every such fight. "BACK": a bare "+23G" read as the
  // payout's own "+23G" on the line under it. "+9999G BACK" is 11 x 24 =
  // 264px at size 6, x 18..282.
  private snatchBack(gold: number): void {
    const back = GameState.gainGold(gold);
    if (back > 0) this.flashStatus(`+${back}G BACK`, "#fbbf24", this.playerSprite.x - 170, this.playerSprite.y - 80, 6);
  }

  // A pack's foe out of the fight (felled, fled): its gauge stops for good,
  // a turn it had waiting in the queue goes, and its plate with it
  private dropFoe(f: Foe): void {
    const actor = foeActor(f.slot);
    dropAtb(this.atb, actor);
    this.atbQueue = this.atbQueue.filter((e) => e !== actor);
    this.plates?.remove(f.slot);
  }

  // The menu, up through a foe's action (othersTurn) or a retarget
  // (settleFoes), redrawn as it was, its greys redone; or, the hero frozen
  // meanwhile (put away then, freezeHero), the READY it was up for lost
  private async reopenMenu(): Promise<void> {
    this.menuAway = false;
    if (!this.frozen) return this.unstowMenu();
    this.menuOpen = false;
    this.inItems = false;
    this.inSkills = false;
    await this.loseTurn();
  }

  init(data: {
    enemy: string;
    from?: "Town" | "Dungeon" | "Forest" | "Snow" | "Volcano" | "Abyss";
    arena?: ArenaRun;
    abyss?: AbyssBout;
    practice?: PracticeRun;
    // a field seal's keeper (seals.ts): the elite it is fought as, not
    // rolled, and its own HP and ATK on top
    keeper?: KeeperBout;
    // the elite roll the field already made for this meeting (overrun.ts
    // meet, which fights an elite and may overrun the rest): not rolled again
    elite?: EliteKind | null;
    // FIRST STRIKE (sceneCommon firstStrike): who gets a blow in before the
    // first turn, by how the hero and a roamer met in the field
    opening?: "hero" | "foe";
    // a pack's rest (pack.ts rollPack): species keys fought beside `enemy`,
    // none or absent for a lone fight
    pack?: string[];
  }): void {
    // Phaser reuses the scene instance across scene.start(), so per-battle
    // counters must reset here rather than in the field initializer
    this.arena = data?.arena ?? null;
    this.abyss = data?.abyss ?? null;
    this.practice = data?.practice ?? null;
    // a meal lasts so many battles: this one takes its charge now, won, lost
    // or fled, each ARENA bout included, and keeps the meal to its end
    this.meal = this.practice ? null : takeMealCharge(GameState);
    // a shrine's blessing is counted the same way
    this.blessing = this.practice ? null : takeBlessingCharge(GameState);
    this.combo = 0;
    this.poisonTurns = 0;
    this.attrs = GameState.attrs();
    this.frozen = false;
    this.thawing = false;
    this.timedPress = undefined;
    this.freezeGrace = 0;
    this.tipped = false;
    this.wardTurns = 0;
    // spent by this battle, whatever it is
    this.rested = !this.practice && GameState.rested;
    if (!this.practice) GameState.rested = false;
    if (this.rested) this.wardTurns = RESTED_WARD_TURNS;
    this.reacted = false;
    this.opened = false;
    this.poisonTold = false;
    this.guarded = false;
    this.defending = false;
    const def = keeperDef(ENEMIES[data?.enemy ?? ""] ?? ENEMIES.slime, data?.keeper);
    // Night is the risk/reward shift: tougher enemies, richer payout. Applied
    // to the copy, so ENEMIES stays the daytime baseline. Two exceptions, from
    // the balance audit:
    // - a boss keeps its daytime HP/ATK, though not its daytime payout. A boss
    //   is a gate the story sends you through, and night x1.25 on HARD MODE's
    //   x2.5 left an HARD 3 night FLAME DRAKE unwinnable. The TROLL KING, a
    //   giant, keeps the whole shift: it roams the town fields like any wild
    //   foe, so meeting it at night is a choice, and it's Lv8 content that HARD
    //   outgrows.
    // - the ARENA takes no night shift at all. Its bouts are the bosses (stats
    //   already exempt) and that TROLL KING, and its prize is a share of their
    //   gold, so night would only pay x1.5 for the same risk. HARD MODE scaling
    //   still applies there: that risk is real.
    // - the ABYSS has no night either: no sky underground, and its depth
    //   scaling below is its whole risk/reward curve (abyss.ts).
    // HARD MODE: each cycle hardens every foe on top of the night shift
    // (GameState.enemyScale; 1 and 1 on a first playthrough), and in the ABYSS
    // the floor's depth on top of that (abyss.ts abyssScale, capped). HP stops
    // at ENEMY_HP_MAX, which only the deep ABYSS ever reaches. A GUARDIAN pays
    // a cut of its gold, as an ARENA bout does: its first kill already paid
    // in full (abyss.ts). So does a field boss met again once its quest flag
    // is set (the ARENA's own lineup check, read before this fight's victory
    // sets it, and cleared by HARD MODE so a cycle's first kill pays in
    // full). Its field raises it on every visit and the hero comes back from
    // the fight beside it, so a full purse a kill was a farm: the FLAME
    // DRAKE's 1,260 G by day on an 8+ streak, 1,890 by night, one kill every
    // ~30s (a Lv30 hero in MYTHRIL with the WOLF fells it in five rounds,
    // ~14s clicked through as fast as the text allows). It pays what its
    // ARENA bout does instead, no night bonus, win-streak bonus or PUMPKIN
    // PIE, and no sure HI-POTION; its EXP and materials stay. That is 175 G,
    // ~21k G an hour, near the ARENA's 18-20k (arena.ts). The TROLL KING, a
    // giant and in that lineup too, is the same farm by chance: every Town
    // build (each fight there ends in one) rolls it into a meadow 35% of the
    // time, so a ~5s slime fight rerolls it, and that hero fells it in two
    // or three rounds (~7.5s) for 360 G by day on the streak, 540 by night.
    // A kill every ~20s knowing its meadow, ~35s going by what the screen
    // shows: 38-64k G an hour by day. Its rematch pays 50 G. The arithmetic
    // is battleRules.scaleEnemy's.
    this.night = isNight() && !this.abyss;
    this.rematch = !this.arena && !this.abyss && !!ARENA_BOSSES.find((b) => b.key === data?.enemy)?.beaten();
    const fought = { arena: !!this.arena, practice: !!this.practice, abyss: !!this.abyss };
    this.elite = data?.keeper?.elite ?? (data && "elite" in data ? (data.elite ?? null) : rollElite(def, fought));
    this.keeperName = data?.keeper?.name ?? null;
    const plain = !!this.arena || !!this.abyss || !!this.practice || !!data?.keeper || !!this.elite || this.rematch;
    this.story = plain ? null : bossStory(data?.enemy ?? "");
    this.opening = data?.opening ?? null;
    const scaling = {
      night: this.night,
      arena: !!this.arena,
      abyss: this.abyss,
      ng: GameState.enemyScale(),
      rematch: this.rematch,
      elite: this.elite,
    };
    const enemy = scaleEnemy(def, scaling);
    if (this.practice) {
      enemy.hp = practiceHp(enemy.hp, GameState.effAtk());
      enemy.curHp = enemy.hp;
    }
    // the dive's relics (relics.ts), nothing outside the ABYSS
    this.wardTurns = Math.max(this.wardTurns, openRelicBout(this.abyss, enemy, GameState.player));
    const from = data?.from;
    this.origin = from === "Dungeon" || from === "Forest" || from === "Snow" || from === "Volcano" || from === "Abyss" ? from : "Town";
    // A pack's rest (pack.ts), scaled as the one met is (night, HARD MODE),
    // at most PACK_MAX all told. Never beside a boss, a giant, an elite or a
    // keeper, nor in the ARENA, the ABYSS or the yard, whatever the data
    // says: each of those is tuned as one foe.
    const alone = !!this.arena || !!this.abyss || !!this.practice || !!data?.keeper || !!this.elite || !!def.boss || !!def.giant;
    const rest = alone
      ? []
      : (data?.pack ?? [])
          .map((key) => ENEMIES[key])
          .filter((d): d is EnemyDef => !!d)
          .slice(0, PACK_MAX - 1);
    // Each one's weakness is known if the bestiary had its species before
    // this fight puts it there, below: the enemy window shows a weakness only
    // once an earlier fight has. The yard's foes aren't met for the bestiary,
    // a weakness shown from the start.
    const seen = (d: EnemyDef): boolean => this.practice !== null || GameState.seenMonsters.includes(d.name);
    this.foes = [new Foe(0, enemy, seen(def)), ...rest.map((d, i) => new Foe(i + 1, scaleEnemy(d, scaling), seen(d)))];
    this.foe = this.foes[0];
    this.target = 0;
    this.lastDown = null;
    this.packHp = this.foes.reduce((n, f) => n + f.enemy.hp, 0);
    const met = [def, ...rest].filter((d, i, all) => !seen(d) && all.findIndex((o) => o.name === d.name) === i);
    if (met.length > 0) {
      GameState.seenMonsters.push(...met.map((d) => d.name));
      // persist immediately: a battle ended by RUN never reaches the
      // victory-path save, which would lose the bestiary entry on reload
      GameState.save();
    }
  }

  create(): void {
    Sfx.playBgm(this.enemy.boss || this.enemy.giant ? BOSS_THEME : (REGION_BATTLE_THEMES[this.origin] ?? BATTLE_THEME));
    this.menuTexts = [];
    this.menuTags = [];
    this.itemTexts = [];
    this.inItems = false;
    this.itemIndex = 0;
    this.skillTexts = [];
    this.skillTags = [];
    this.inSkills = false;
    this.skillIndex = 0;
    // busy and the clock held until runBattle's opening (FIRST STRIKE, the
    // intro) is done: the clock starts with the scheduler's first wait
    this.busy = true;
    this.clockHolds = new Set();
    this.menuOpen = false;
    this.menuAway = false;
    this.reserve = null;
    this.bubbles = new Map();
    this.bubbleReadAt = new Map();
    this.boxLine = "";
    this.atbQueue = [];
    this.atbWake = null;
    this.stageUntil = 0;
    this.tails = new Map();
    this.thrust = [];
    this.idleBooks = new Map();
    this.staged = undefined;
    this.flinch = undefined;
    this.downs = 0;
    this.downText = undefined;
    this.heroStaged = false;
    this.finisher = false;
    // a fight's last blow slowed the scene (finishBlow): the next one starts
    // at its own pace, whatever was cut off
    this.timeScale(1);
    this.heldNumbers = new Set();
    this.risingNumbers = new Set();
    this.decided = false;
    this.typing = undefined;

    const unsubSaved = onSaved(() => showToast(this, "SAVED"));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, unsubSaved);

    // the town's and the forest's in the season's look, as their maps are; the
    // ABYSS has its own (src/backdrops.ts) and the cave's lack of weather
    const field = this.origin === "Abyss" ? "Dungeon" : this.origin;
    const place = battleBackdrop(this, this.origin);
    this.dustTint = DUST_TINTS.find(([ground]) => ground.test(place))?.[1] ?? 0xffffff;
    this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, place);
    addBattleWeather(this, field);
    // The night shade covers just the backdrop and its weather: everything
    // added after it (fighters, windows, menus, numbers) draws on top at full
    // brightness. Over the whole screen it dimmed every line of UI text. It's
    // the open-ground sky of the field the fight started in (the ARENA's is
    // the Town's), dawn and dusk colours included, so it carries straight on
    // from the field; static, since the clock doesn't advance during a battle.
    // MULTIPLY, as on the field (NightOverlay). The ABYSS has no sky and no
    // night (see init).
    const sky = skyOverlay(this.origin);
    if (sky !== 0xffffff && !this.abyss) {
      this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, sky).setBlendMode(Phaser.BlendModes.MULTIPLY);
    }
    // the backdrop dimmed under the fighters for a LIMIT BREAK (limitBreak):
    // made here, over the backdrop and its sky and under everything after
    this.dimmer = this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x000000).setAlpha(0);

    // STREAK/COMBO live on the free line inside each stat window (below the
    // MP/HP rows) — at (16,24)/(GAME_WIDTH-16,24) they sat on top of the
    // window borders and the player/enemy names. STREAK in the LIMIT row's
    // size, the blessing's beside it (HERO_FOOT_Y).
    if (GameState.streak >= STREAK_MIN) {
      this.add.pixelText(64, HERO_FOOT_Y, `STREAK ${GameState.streak}`, retroStyle(4, "#fbbf24")).setDepth(120);
    }
    this.heroRows = GameState.streak >= STREAK_MIN || this.blessing ? HERO_ROWS_FOOT : HERO_ROWS;

    // live combo counter, filled in by updateCombo() on every fight/heal
    // turn: "COMBO", its count (popped as it grows, addCombo) and its bonus,
    // on the window's free row (y 168..192)
    this.comboText = this.add
      .pixelText(GAME_WIDTH - 464, COMBO_Y, "", retroStyle(6, "#fbbf24"))
      .setOrigin(0, 0.5)
      .setDepth(120);
    this.comboCount = this.add.pixelText(0, COMBO_Y, "", retroStyle(6, "#fbbf24")).setOrigin(0.5).setDepth(120);
    this.comboBonusText = this.add.pixelText(0, COMBO_Y, "", retroStyle(6, "#fbbf24")).setOrigin(0, 0.5).setDepth(120);

    // Stacked in the gap between the two stat windows (x 496..784): as one
    // 840px line across the top it ran over both windows and the foe's name.
    // "TOUGHER FOES" is 12 x 20 + 4 (the outline) = 244px, x 518..762, 22px
    // clear of each window. It says only what the night changes here (see
    // init): the payout for a boss, nothing in the ARENA, whose label takes
    // the gap. This note and the three labels under it are on the backdrop's
    // sky, not a window, so they are outlined as the menu is (AGENTS.md): bare,
    // the night note was 1.37:1 at its worst on the snow's night sky and
    // "ARENA 1/2" is 1.43:1 on the town's autumn day (sceneryBackdrops.ts).
    // On their outline they are 9.6:1 and 11.5:1, and it is 3.3:1 to 8:1 on
    // those skies, so no window goes behind them. The outline makes a line
    // 24px tall, so 4px between lines keeps the glyphs' 28px pitch and the
    // note in y 36..116, over the ATB window (ui/AtbGauges.ts, its outline
    // from y 122).
    if (this.night && !this.arena && !this.practice) {
      this.add
        .pixelText(
          GAME_WIDTH / 2,
          36,
          this.enemy.boss ? "NIGHT\nRICHER LOOT" : "NIGHT\nTOUGHER FOES\nRICHER LOOT",
          retroStyle(5, "#a5b4fc"),
        )
        .setStroke("#0b0b2b", 4)
        .setOrigin(0.5, 0)
        .setAlign("center")
        .setLineSpacing(4)
        .setDepth(120);
    }

    // in the gap between the two stat windows (x 496..784), where the night
    // note goes outside the ARENA: "ARENA 5/5" is 9 x 24 + 4 = 220px, x 530..750
    if (this.arena) {
      this.add
        .pixelText(GAME_WIDTH / 2, 64, `ARENA ${this.arena.round + 1}/${this.arena.lineup.length}`, retroStyle(6, "#fbbf24"))
        .setStroke("#0b0b2b", 4)
        .setOrigin(0.5, 0)
        .setDepth(120);
    }
    // ...and the yard's, "PRACTICE" being 8 x 24 + 4 = 196px
    if (this.practice) {
      this.add
        .pixelText(GAME_WIDTH / 2, 64, "PRACTICE", retroStyle(6, "#4ade80"))
        .setStroke("#0b0b2b", 4)
        .setOrigin(0.5, 0)
        .setDepth(120);
    }
    // ...and the ABYSS floor in the same spot (no night note down there):
    // "ABYSS B999" is 10 x 24 + 4 = 244px, x 518..762
    if (this.abyss) {
      this.add
        .pixelText(GAME_WIDTH / 2, 64, `ABYSS B${this.abyss.floor}`, retroStyle(6, "#c084fc"))
        .setStroke("#0b0b2b", 4)
        .setOrigin(0.5, 0)
        .setDepth(120);
    }

    // Bosses and giants draw at 2x as every battler does, a grid one's 48-cell
    // art (96px) making it 192px, its top at y 284 (GLACIER GOLEM), the
    // highest about 272 through the 1.15x pulse. A sheet boss's frame is a
    // texel a screen px (sheets.ts), its tops at rest from 224 (the TROLL
    // KING's raised club) to 308, and through its breath, a CHG's throb, an
    // enrage's and its blow's PARRY cue (drawn up x1.1, leant back) the
    // highest are the TROLL KING's club at 203 (pack-sheets.py TROLL_BATTLE)
    // and the MOSS GOLEM's fists at 201: clear of the enemy window (to y 202
    // with its rim) but for a pixel of the golem's. A boss centred at 280 ran
    // under it. The fliers' tops are at 256 at most.
    this.enemyBaseScale = 2;
    // each foe in its place (FOE_XS), made before the hero, whose lunge then
    // passes over a pack's near ones to reach a far one; a back row's
    // (FOE_BACK_ROW) first, so the front row draws over it, up the ground by
    // BACK_ROW_LIFT, a flier's body as high as the front row's
    dropCuts(this, [SHEET_HERO, ...this.foes.map((f) => f.enemy.texture)]);
    const xs = FOE_XS[this.foes.length];
    const back = FOE_BACK_ROW[this.foes.length] ?? [];
    const made = [...this.foes].sort((a, b) => Number(back.includes(b.slot)) - Number(back.includes(a.slot)));
    for (const f of made) {
      f.sprite = this.add.sprite(xs[f.slot], 0, battleTexture(this, f.enemy.texture)).setScale(this.enemyBaseScale);
      f.plain = f.sprite.texture.key;
      this.readPoses(f);
      f.backRow = back.includes(f.slot);
      f.groundY = f.backRow ? GROUND_Y - BACK_ROW_LIFT : back.length > 0 ? GROUND_Y + FRONT_ROW_DROP : GROUND_Y;
      f.feetY = f.enemy.flying ? GROUND_Y - FLY_LIFT : f.groundY;
      if (f.backRow) f.sprite.setTint(BACK_ROW_SHADE);
    }
    this.shadowFloor = made[0].sprite;
    // from its sprite sheet where it has one (sheets.ts): drawn facing the
    // foe, its poses its own frames (heroPose) and no gear laid over it
    this.sheetHero = heroSheetOn(this);
    this.heroRun = null;
    this.heroRests = true;
    this.heroRestAt = null;
    this.heroBlow = null;
    this.playerSprite = this.add.sprite(HERO_X, 0, battleTexture(this, this.sheetHero ? SHEET_HERO : "hero-down-0")).setScale(2);
    this.playerSprite.setFlipX(!this.sheetHero);
    // every shadow goes under the first foe made (stand), so under every fighter
    for (const f of made)
      f.stance = this.stand(f.sprite, f.groundY, !!f.enemy.flying, undefined, f.groundY - f.feetY, f.backRow ? BACK_ROW_SHADOW : 1);
    this.heroStance = this.stand(this.playerSprite, GROUND_Y);
    // the gear in the hero's hands as on the field facing the camera (ui/HeroGear.ts), at the battle's 2x
    this.weaponOverlay = this.add.sprite(0, 0, battleTexture(this, GameState.weaponTexture())).setScale(2);
    this.shieldOverlay = this.add.sprite(0, 0, battleTexture(this, GameState.armorTexture())).setScale(2);
    this.weaponOverlay.setVisible(this.armed);
    this.shieldOverlay.setVisible(!this.sheetHero && !!GameState.equipped.armor);
    this.syncGear();

    const companionDef = Object.values(ENEMIES).find((e) => e.name === GameState.companion);
    // assigned either way: the scene instance outlives a battle (see init),
    // and a companion dismissed since the last one would leave its sprite here
    // mirrored to face the foes as the hero is: every monster's art faces
    // left, toward the hero, or the camera (art/monsters.ts)
    this.companionSprite = companionDef
      ? this.add.sprite(COMPANION_X, 0, this.petPicture(companionDef.texture)).setScale(COMPANION_SCALE).setFlipX(true)
      : undefined;
    this.companionPoses =
      companionDef && this.companionSprite ? petPoses(this, companionDef.texture, this.companionSprite.texture.key) : null;
    this.companionStance = this.companionSprite && this.stand(this.companionSprite, COMPANION_GROUND_Y, !!companionDef?.flying);
    // the ATB clock (the hero's gauge at its SPD, a boss's or giant's foe
    // gauge at BOSS_FILL_MULT), a companion's gauge only with one along, and a gauge a foe: a pack's
    // slower each (PACK_FILL_MULT), started so its leader first strikes as a
    // lone foe would and the rest some seconds apart after it (packGauges),
    // so its blows come one by one and fewer than its count in one foe's time
    const n = this.foes.length;
    this.atb = createAtb({
      companion: !!this.companionSprite,
      spd: this.attrs.spd,
      boss: !!(this.enemy.boss || this.enemy.giant),
      foes: n,
      foeMult: PACK_FILL_MULT[n] ?? 1,
      ...packGauges(n),
    });
    this.gauges = new AtbGauges(this, !!this.companionSprite);
    // A pack's plates, over each foe's head, made after the fighters to draw
    // over them (ui/FoePlates.ts), the target's marked; none for one foe,
    // whose window says it all
    this.plates = null;
    if (n > 1) {
      const plates = new FoePlates(this);
      for (const f of this.foes) {
        const head = f.stance.restY + footingOf(this, battleSource(f.sprite.texture.key)).head * f.sprite.scaleY;
        plates.add(f.slot, f.sprite.x, f.feetY, head);
      }
      plates.target(this.target);
      this.plates = plates;
    }

    this.heroIdle = this.idleBob(this.playerSprite, 1400, 0);
    // each foe at a pace and offset of its own, so a pack breathes out of step
    for (const f of this.foes) {
      f.idle = this.idleBob(f.sprite, 1700 + f.slot * 230, 500 + f.slot * 410, f.enemy.flying);
      this.breathPoses(f);
    }
    this.companionIdle = this.companionSprite && this.idleBob(this.companionSprite, 1200, 900, companionDef?.flying);

    this.window(32, 24, 464, 176);
    this.window(GAME_WIDTH - 496, 24, 464, 176);

    const rows = this.heroRows;
    this.add.pixelText(64, rows.name, GameState.player.name, retroStyle(7, "#ffd166")).setOrigin(0, 0).setDepth(STAT_DEPTH);
    this.playerHpText = this.add
      .pixelText(64, rows.hp, "HP " + GameState.player.hp + "/" + GameState.effMaxHp(), retroStyle(6, "#ffffff"))
      .setOrigin(0, 0)
      .setDepth(STAT_DEPTH);
    this.playerMpText = this.add
      .pixelText(64, rows.mp, "MP " + GameState.player.mp + "/" + GameState.player.maxMp, retroStyle(6, "#8ecbff"))
      .setOrigin(0, 0)
      .setDepth(STAT_DEPTH);

    // at what the hero brings in, as updatePlayerStats() keeps them after
    // every change: a fight entered hurt used to open on a full bar over its
    // true "HP 21/30" until the first blow redrew it
    this.playerHpBar = this.statBar(64, rows.hp, HP_LOOK);
    this.playerHpBar.set(GameState.player.hp, GameState.effMaxHp());
    this.playerMpBar = this.statBar(64, rows.mp, MP_LOOK);
    this.playerMpBar.set(GameState.player.mp, GameState.player.maxMp);
    this.addLimitGauge();

    this.enemyNameText = this.add
      .pixelText(GAME_WIDTH - 464, rows.name, this.enemy.name, retroStyle(7, this.elite ? ELITES[this.elite].color : "#ff5555"))
      .setOrigin(0, 0)
      .setDepth(STAT_DEPTH);
    // An elite's tag (elite.ts), in its colour as its name is: the last of
    // the status tags (updateEnemyStatus), so it sits on the HP row alone and
    // moves down a row for each row of tags over it. Fixed on the WEAK row
    // (then y 140) it lay under a third row of tags (y 138). "STURDY" is 6 x 20 =
    // 120px; an elite has three rows at most (its move's tag or buff, or a
    // wind-up's CHG; PSN/BRN with CHL; this), and on the third it is clear of
    // "WEAK:FIRE" (to x=996).
    this.eliteText = this.add
      .pixelText(
        ENEMY_STATUS_RIGHT,
        90,
        this.elite ? ELITES[this.elite].tag : "",
        retroStyle(5, this.elite ? ELITES[this.elite].color : DIM_TEXT),
      )
      .setOrigin(1, 0)
      .setDepth(STAT_DEPTH)
      .setVisible(false);
    this.enemyHpText = this.add
      .pixelText(GAME_WIDTH - 464, 88, "HP " + this.enemy.curHp + "/" + this.enemy.hp, retroStyle(6, "#ffffff"))
      .setOrigin(0, 0)
      .setDepth(STAT_DEPTH);
    this.enemyHpBar = this.statBar(GAME_WIDTH - 464, FOE_HP_ROW_Y, FOE_HP_LOOK);
    this.enemyHpBar.set(this.enemy.curHp, this.enemy.hp);
    this.hpBarFoe = this.foe;
    // The foe's weakness worded and coloured as the bestiary has it
    // (BestiaryUI's "WEAK:FIRE"), once an earlier fight has put the species
    // there; "WEAK:?" the first time, the book having nothing either, and
    // "WEAK:-" for one with none. Between the HP bar (to y=122) and the COMBO
    // line (from 168), y 138..158, level with the status tags' third row;
    // "WEAK:FIRE" is 9 x 20 = 180px from x=816, clear of that row (from
    // x=1072, ENEMY_STATUS_MIN_X). The target's (weakOf).
    const weak = this.weakOf(this.foe);
    this.weakText = this.add
      .pixelText(GAME_WIDTH - 464, 138, weak.text, retroStyle(5, weak.color))
      .setOrigin(0, 0)
      .setDepth(STAT_DEPTH);

    // one size smaller than the HP rows so "HP 999/999" (ends x=304) keeps a
    // gap to "PSN FRZ" (x=336..476) when both statuses are up
    this.poisonText = this.add.pixelText(0, 90, "PSN", retroStyle(5, "#c084fc")).setOrigin(1, 0).setDepth(STAT_DEPTH);
    this.frozenText = this.add.pixelText(0, 90, "FRZ", retroStyle(5, "#67e8f9")).setOrigin(1, 0).setDepth(STAT_DEPTH);
    this.wardText = this.add.pixelText(0, 90, "WRD", retroStyle(5, "#93c5fd")).setOrigin(1, 0).setDepth(STAT_DEPTH);
    // DEFEND held (heroAct): it spans the foe's actions to the hero's next,
    // the pop at the pick its only other sign. In the pop's own #e2e8f0, a
    // grey where WRD is blue: 15.5:1 on the window, 14.4:1 with the
    // window's 4% over pure white (DIM_TEXT's 4.96 and 4.59 by the same sums)
    this.defendText = this.add.pixelText(0, 90, "DEF", retroStyle(5, "#e2e8f0")).setOrigin(1, 0).setDepth(STAT_DEPTH);
    // the meal's tag and battles left, this one counted, on the MP row
    // right-aligned in the window: "MP 999/999" and its bar end at x=304.
    // Size 4, as the LIMIT row is: a stacked meal's longest, "FEAST 14" or
    // "GRILL 14" (cooking.ts MEAL_LEFT_MAX), is 8 x 16 = 128px, x 348..476,
    // 44px clear; at size 5 it was 160px from x 316, 12px from the figures
    // where the status tags keep 20 (PLAYER_STATUS_MIN_X). Its foot level
    // with the MP figures', 6px or more under the status tags' second row
    // and over the blessing's
    if (this.meal)
      this.add
        .pixelText(476, rows.mp + 8, `${this.meal.def.tag} ${this.meal.left}`, retroStyle(4, "#fdba74"))
        .setOrigin(1, 0)
        .setDepth(STAT_DEPTH);
    // the blessing's the same on the STREAK row under it (HERO_FOOT_Y): "STREAK
    // 999" ends at x=224, the longest, "GREED 6" (a name of 5 at most,
    // BLESSING_BATTLES left), is 7 x 16 = 112px, x 364..476
    if (this.blessing)
      this.add
        .pixelText(476, HERO_FOOT_Y, `${this.blessing.def.name} ${this.blessing.left}`, retroStyle(4, "#c4b5fd"))
        .setOrigin(1, 0)
        .setDepth(STAT_DEPTH);
    // WARD's bubble round the hero in the battle's 2px cells: a faint disc
    // and its rim a cell thick, in rows (a circle and a 3px stroke, swelling
    // 1.06x, were 1px edges on a 2px picture); it breathes in its alpha
    const even = (v: number): number => Math.round(v / ART_PX) * ART_PX;
    this.wardRing = this.add.graphics({ x: even(this.playerSprite.x), y: even(this.playerSprite.y) }).setVisible(false);
    const span = (r: number, top: number): number => {
      const mid = (top + ART_PX / 2) / r;
      return Math.abs(mid) >= 1 ? 0 : Math.round((r * Math.sqrt(1 - mid * mid)) / ART_PX) * ART_PX;
    };
    for (let top = -WARD_R; top < WARD_R; top += ART_PX) {
      const [outer, inner] = [span(WARD_R, top), span(WARD_R - ART_PX, top)];
      this.wardRing
        .fillStyle(WARD_COLOR, 0.8)
        .fillRect(-outer, top, outer - inner, ART_PX)
        .fillRect(inner, top, outer - inner, ART_PX);
      if (inner > 0) this.wardRing.fillStyle(WARD_COLOR, 0.12).fillRect(-inner, top, inner * 2, ART_PX);
    }
    this.tweens.add({ targets: this.wardRing, alpha: 0.7, duration: 700, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    this.rageText = this.add
      .pixelText(ENEMY_STATUS_RIGHT, 90, "RAGE", retroStyle(5, "#ff5555"))
      .setOrigin(1, 0)
      .setDepth(STAT_DEPTH)
      .setVisible(false);
    this.dotText = this.add
      .pixelText(ENEMY_STATUS_RIGHT, 90, "PSN", retroStyle(5, DOT_COLOR.PSN))
      .setOrigin(1, 0)
      .setDepth(STAT_DEPTH)
      .setVisible(false);
    this.chillText = this.add
      .pixelText(ENEMY_STATUS_RIGHT, 90, "CHL", retroStyle(5, "#67e8f9"))
      .setOrigin(1, 0)
      .setDepth(STAT_DEPTH)
      .setVisible(false);
    // pulses while a boss winds up, so the warning outlives its message
    this.chargeText = this.add
      .pixelText(ENEMY_STATUS_RIGHT, 90, "CHG", retroStyle(5, "#f97316"))
      .setOrigin(1, 0)
      .setDepth(STAT_DEPTH)
      .setVisible(false);
    this.tweens.add({ targets: this.chargeText, alpha: 0.35, duration: 320, yoyo: true, repeat: -1 });
    // The move it will use next turn, pulsing as CHG does. ">SNATCH" is 7 x
    // 20 = 140px of the row's 160 (x 1072..1232), so it holds row 1 alone and
    // PSN/BRN with CHL take row 2: never the third, where an elite's tag is.
    // The buff a move leaves takes its place (a buffing move is used once),
    // so the two are up together only on the MAGMA SLIME, whose DEF+ stays
    // while it announces ERUPT (see ENEMY_STATUS_MIN_X).
    this.intentText = this.add
      .pixelText(ENEMY_STATUS_RIGHT, 90, `>${this.enemy.move?.name ?? ""}`, retroStyle(5, "#fde047"))
      .setOrigin(1, 0)
      .setDepth(STAT_DEPTH)
      .setVisible(false);
    this.tweens.add({ targets: this.intentText, alpha: 0.35, duration: 320, yoyo: true, repeat: -1 });
    this.buffText = this.add
      .pixelText(ENEMY_STATUS_RIGHT, 90, "ATK+", retroStyle(5, "#fca5a5"))
      .setOrigin(1, 0)
      .setDepth(STAT_DEPTH)
      .setVisible(false);
    this.updateEnemyStatus();
    this.updateStatus();

    // The message box (y 604..716), laid out as the dialogue box is
    // (ui/DialogueBox.ts). Keyboard: bodyStyle(22) at a 34px pitch, 60 glyphs
    // a row (840px from x 220), in a box as wide as that and 24px a side
    // (x 196..1084): in bodyStyle(33) across the screen a two-row payout
    // filled it edge to edge. Touch keeps 33 with a 5px leading, 54 glyphs a
    // row across the screen, a second row's descenders ending at y=697. The
    // lines are written for 54 glyphs, so on a keyboard none wraps sooner.
    const msg = msgLayout();
    plateFrame(this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT - 60, msg.boxW, 112, 0x0b0b2b, 0.92));
    this.msgText = new TypedText(this, msg.x, GAME_HEIGHT - 104, bodyStyle(msg.size, "#f5f5f5"), {
      wrapWidth: msg.wrapWidth,
      lineSpacing: msg.lineSpacing,
    });

    this.menuButtons = [
      { label: "A:FIGHT", action: "fight" },
      ...this.knownSpells().map(
        (s): MenuButton => ({ label: `${s.name[0]}:${s.name}`, action: "magic", spell: s, enabled: () => this.canCast(s) }),
      ),
      // once the first move is learned (Lv2); greyed out, as ITEM is, when
      // nothing on the list can be used now (MP, a QUAKE on a flier)
      ...(this.knownSkills().length > 0
        ? [{ label: "X:SKILL", action: "skills", enabled: () => this.canUseAnySkill() } satisfies MenuButton]
        : []),
      // greyed out with nothing in the bag, as a spent STEAL is: an empty list
      // has nothing to pick
      { label: "E:ITEM", action: "item", enabled: () => this.hasItems() },
      { label: "D:DEFEND", action: "defend" },
      // the yard has nothing to steal; its C changes the foe (practice.ts)
      this.practice ? { label: "C:FOE", action: "foe" } : { label: "S:STEAL", action: "steal", enabled: () => this.stealAvailable() },
      { label: this.practice ? "ESC:EXIT" : this.arena ? "ESC:QUIT" : "ESC:RUN", action: "run" },
    ];
    // Always size 5 (20px a glyph), within 48px margins (1184px of room), and
    // outlined, as text straight on the backdrop is (AGENTS.md): a greyed-out
    // DIM_TEXT button was 1.7:1 on the town's daytime field bare. The outline
    // adds 4px to each button.
    this.pickMark = new PickMark(this);
    this.menuTexts = this.menuButtons.map(() =>
      this.add.pixelText(0, MENU_Y, "", retroStyle(5, "#ffffff")).setStroke("#0b0b2b", 4).setOrigin(0, 0.5),
    );
    this.menuTags = this.menuButtons.map((b) => (b.spell?.aoe ? this.aoeTag(MENU_Y) : null));
    this.layoutMenu();
    // a pad press or a key renames the buttons, and their widths change
    const offInput = onInputChange(() => this.layoutMenu());
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, offInput);
    this.hideMenu();

    // outlined like the map's name tags: it sits on the backdrop's field,
    // not a panel (#9f9fd0 on that green is 1.4:1 bare)
    this.hintText = this.add
      .pixelText(GAME_WIDTH / 2, GAME_HEIGHT - 144, "", retroStyle(4, HINT_COLOR))
      .setStroke("#0b0b2b", 4)
      .setOrigin(0.5)
      .setDepth(30);
    this.help = new BattleHelp(this);
    // the keys up, dim, from the intro on (renderMenu)
    this.renderMenu();
    // a refusal's timer and shake end with the battle (the scene outlives it)
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.endRefusal());

    // outlined as the menu is: an empty slot's DIM_TEXT sits on the field too
    const itemY = GAME_HEIGHT - 232;
    for (let i = 0; i < ITEM_SLOTS.length; i++) {
      const slot = ITEM_SLOTS[i];
      const t = this.add
        .pixelText(
          ITEM_COL_X[i % ITEMS_PER_ROW] + ITEM_TEXT_OFFSET,
          itemY + Math.floor(i / ITEMS_PER_ROW) * 40,
          `${slot.label} x${GameState.inventory[slot.key]}`,
          retroStyle(6, "#ffffff"),
        )
        .setStroke("#0b0b2b", 4)
        .setOrigin(0, 0.5)
        .setVisible(false);
      this.itemTexts.push(t);
    }
    this.itemCursor = this.add
      .pixelText(0, itemY, ">", retroStyle(6, "#ffd166"))
      .setStroke("#0b0b2b", 4)
      .setOrigin(0, 0.5)
      .setVisible(false);
    // What the cursor's item does, as the shop and the bag word it
    // (itemInfo.ts), and the list's key hint: in the message box as the SKILL
    // list's are (SKILL_INFO_Y), the battle's line hidden behind them. They
    // were on the backdrop under the list, the info in size 4 (16px, the
    // smallest glyphs in the battle) at y 544..564, while the box below
    // still showed the last line ("ORC blocks your way!"). The longest,
    // "CANDY: THROW TO CATCH A WEAKENED MONSTER", is 40 glyphs: 560px of the
    // keyboard's 840 (60 glyphs), 840px of the touch row's 1152 (54).
    this.itemInfoText = this.add.pixelText(msg.x, SKILL_INFO_Y, "", bodyStyle(msg.size, "#ffd166")).setVisible(false);
    this.itemHintText = this.add
      .pixelText(GAME_WIDTH / 2, SKILL_HINT_Y, "", retroStyle(4, HINT_COLOR))
      .setOrigin(0.5)
      .setVisible(false);

    // the SKILL list, outlined as the item list is (see SKILL_COL_X), each
    // move at its place on its page; the cursor where the last battle left it
    const known = this.knownSkills();
    this.skillIndex = Math.max(
      0,
      known.findIndex((k) => k.name === lastSkill),
    );
    known.forEach((skill, i) => {
      const cell = i % SKILLS_PER_PAGE;
      const t = this.add
        .pixelText(
          SKILL_COL_X[cell % SKILLS_PER_ROW] + ITEM_TEXT_OFFSET,
          SKILL_ROW_Y[Math.floor(cell / SKILLS_PER_ROW)],
          skill.name,
          retroStyle(6, "#ffffff"),
        )
        .setStroke("#0b0b2b", 4)
        .setOrigin(0, 0.5)
        .setVisible(false);
      this.skillTexts.push(t);
      this.skillTags.push(skill.aoe ? this.aoeTag(t.y).setX(t.x + t.width + AOE_TAG_GAP) : null);
    });
    this.skillCursor = this.add
      .pixelText(0, SKILL_ROW_Y[0], ">", retroStyle(6, "#ffd166"))
      .setStroke("#0b0b2b", 4)
      .setOrigin(0, 0.5)
      .setVisible(false);
    // in the message box, a panel: no outline needed
    this.skillInfoText = this.add.pixelText(msg.x, SKILL_INFO_Y, "", bodyStyle(msg.size, "#ffd166")).setVisible(false);
    this.skillHintText = this.add
      .pixelText(GAME_WIDTH / 2, SKILL_HINT_Y, "", retroStyle(4, HINT_COLOR))
      .setOrigin(0.5)
      .setVisible(false);
    this.skillPageText = this.add
      .pixelText(GAME_WIDTH / 2 + msg.boxW / 2 - 32, SKILL_HINT_Y, "", retroStyle(4, "#ffd166"))
      .setOrigin(1, 0.5)
      .setVisible(false);

    // drawn once, by the first battle; later ones reuse the textures
    warmOwn(this, ...BLOWS);
    warmBlowLight(this);
    bakeBattleFx(this);
    this.statusFx = new StatusFx(this);
    // a flier's death lands its debris on its ground, FLY_LIFT under it (a
    // pack's back row's less, create)
    for (const f of this.foes)
      if (f.enemy.flying) this.statusFx.hover(f.sprite, Math.round((f.groundY - f.feetY) / (ART_PX * this.enemyBaseScale)));
    this.warmStatuses();
    this.hitBurst = this.add.particles(0, 0, "spark", {
      speed: { min: 40, max: 120 },
      lifespan: 300,
      scale: { start: 1, end: 0 },
      alpha: { start: 1, end: 0 },
      emitting: false,
    });
    this.glowBurst = this.add.particles(0, 0, moteTexture(this), {
      speed: { min: 60, max: 160 },
      lifespan: 400,
      scale: { start: 1, end: 0 },
      alpha: { start: 1, end: 0 },
      emitting: false,
    });
    this.coinBurst = this.add.particles(0, 0, "coin", {
      speed: { min: 60, max: 140 },
      lifespan: 600,
      scale: { start: 1, end: 0 },
      alpha: { start: 1, end: 0 },
      emitting: false,
    });
    // a caught monster's trail and its landing (catchFx); smaller than the
    // other bursts, or the trail's glows run together into one pink rope
    this.catchBurst = this.add.particles(0, 0, moteTexture(this), {
      speed: { min: 30, max: 110 },
      lifespan: 450,
      scale: { start: 0.6, end: 0 },
      alpha: { start: 1, end: 0 },
      tint: CANDY_PINK,
      emitting: false,
    });

    this.input.keyboard!.on("keydown", this.onKey, this);
    this.input.keyboard!.on("keydown-M", (e: KeyboardEvent) => {
      if (!e.ctrlKey) return;
      const muted = Sfx.toggleMuted();
      showToast(this, muted ? "SOUND: OFF" : "SOUND: ON");
    });
    this.input.on("pointerdown", this.onPointerDown, this);

    this.running = true;
    this.runBattle(this.holdClock());
  }

  // keydown events, not JustDown polling: Key.onUp resets _justDown, so a
  // press whose down/up land in the same frame queue is silently dropped
  private onKey(e: KeyboardEvent): void {
    if (e.repeat) return;
    // a blow's press (a PARRY's, a PERFECT's, a late one) is that and nothing
    // else: the menu, back up as the blow's action ends, took a late PARRY
    // as a pick
    if (plainKey(e) && this.timedInput()) return;
    // the menu's while it takes a press, to act on or to queue (takesPress)
    if (this.running && this.takesPress) this.targetFocused(() => this.menuKey(e));
  }

  // `act` with the target in focus, as the menu's greys and refusals are its
  // (onKey, onPointerDown): a pack's other foe acting has the focus (asFoe)
  // and gets it back after. Not swapped when the target has it, so a pick of
  // another target with the stage free moves the focus for good (retarget).
  private targetFocused(act: () => void): void {
    if (this.onTarget) act();
    else this.withFoe(this.foes[this.target], act);
  }

  // a press on the menu or the list open over it (onKey)
  private menuKey(e: KeyboardEvent): void {
    // the help over the menu (the menu's ends would show past its sides, so
    // the menu goes while it is up): any key but a lone modifier shuts it and
    // is not the menu's; "?" (SHIFT+/, a bare / is nothing) opens it from the
    // menu itself, not a list
    if (this.help.open) {
      if (MODIFIER_KEYS.has(e.key)) return;
      this.help.hide();
      this.renderMenu();
      return;
    }
    if (e.key === "?" && !this.inSkills && !this.inItems) {
      this.hideMenu();
      this.help.show();
      return;
    }
    // a pack's next target (SHIFT: the one before), from the menu or a list
    // alike: no key of either is T (the lists' HJKL, Z, X and ESC, the
    // menu's A D L C E X S, the spells' F H I B W N, ESC)
    if (e.code === "KeyT") {
      this.cycleTarget(e.shiftKey ? -1 : 1);
      return;
    }

    if (this.inSkills) {
      const next = this.skillMove(e.code);
      if (next !== null) {
        if (next !== this.skillIndex) Sfx.move();
        this.skillIndex = next;
        this.renderSkills();
        return;
      }
      if (e.code === "Escape") {
        this.closeSkills();
        return;
      }
      // X again casts the cursor's move, which opens on the last one used: a
      // repeat is X X
      if (e.code === "KeyZ" || e.code === "KeyX") this.pickSkill();
      return;
    }

    if (this.inItems) {
      if (e.code === "ArrowLeft" || e.code === "KeyH") {
        this.itemIndex = (this.itemIndex + ITEM_SLOTS.length - 1) % ITEM_SLOTS.length;
        Sfx.move();
        this.renderItems();
        return;
      }
      if (e.code === "ArrowRight" || e.code === "KeyL") {
        this.itemIndex = (this.itemIndex + 1) % ITEM_SLOTS.length;
        Sfx.move();
        this.renderItems();
        return;
      }
      if (e.code === "ArrowUp" || e.code === "KeyK") {
        this.itemIndex = (this.itemIndex + ITEM_SLOTS.length - ITEMS_PER_ROW) % ITEM_SLOTS.length;
        Sfx.move();
        this.renderItems();
        return;
      }
      if (e.code === "ArrowDown" || e.code === "KeyJ") {
        this.itemIndex = (this.itemIndex + ITEMS_PER_ROW) % ITEM_SLOTS.length;
        Sfx.move();
        this.renderItems();
        return;
      }
      if (e.code === "Escape") {
        this.closeItems();
        return;
      }
      if (e.code === "KeyZ") {
        const slot = ITEM_SLOTS[this.itemIndex];
        if (!this.itemUsable(slot)) {
          this.refuseItem();
          return;
        }
        this.inItems = false;
        this.hideItems();
        this.choose(slot.action);
      }
      return;
    }

    // ESC drops a queued pick before it is RUN (or the ARENA's QUIT, the
    // yard's EXIT): a list open is shut first (above), and a list never
    // stands beside a queued pick (openItems, openSkills), so each ESC
    // undoes the last thing done
    if (e.code === "Escape") {
      if (this.reserve) this.cancelReserve();
      else this.choose("run");
      return;
    }
    if (e.code === "KeyA") {
      this.choose("fight");
      return;
    }
    if (e.code === "KeyD") {
      this.choose("defend");
      return;
    }
    if (e.code === "KeyL") {
      if (limitFull(this.limit)) this.choose("limit");
      else this.refuseLimit();
      return;
    }
    if (e.code === "KeyC" && this.practice) {
      this.choose("foe");
      return;
    }
    if (e.code === "KeyE") {
      if (!this.hasItems()) {
        this.refuse("NO ITEMS", this.menuButton("item"));
        return;
      }
      this.openItems();
      return;
    }
    if (e.code === "KeyX") {
      if (!this.canUseAnySkill()) {
        this.refuse(this.skillsRefusal(), this.menuButton("skills"));
        return;
      }
      this.openSkills();
      return;
    }
    // direct spell hotkeys — the first letter of each spell (F/H/I/B/W/N are
    // all distinct, see Spell); unlearned or unaffordable is refused
    if (e.code.startsWith("Key") && SPELLS.some((s) => s.name[0] === e.code[3])) {
      const spell = this.knownSpells().find((s) => s.name.startsWith(e.code[3]));
      if (!spell) {
        this.refuse("NOT LEARNED");
        return;
      }
      if (!this.canCast(spell)) {
        this.refuse(this.spellRefusal(spell), this.menuButton("magic", spell));
        return;
      }
      this.choose("magic", spell);
      return;
    }
    if (e.code === "KeyS") {
      // reject at input time instead of burning the turn on an action that
      // was never going to do anything — same guard shape as the uncastable
      // spell (line ~406) and empty-item (line ~363) checks above
      if (!this.stealAvailable()) {
        this.refuse(this.stealRefusal(), this.menuButton("steal"));
        return;
      }
      this.choose("steal");
    }
  }

  private stealAvailable(): boolean {
    return !this.enemy.boss && !this.foe.stolen && !this.arena && !this.practice;
  }

  // why STEAL is out (stealAvailable false), worded as attemptSteal's lines
  private stealRefusal(): string {
    if (this.foe.stolen) return "NOTHING LEFT TO STEAL";
    if (this.arena || this.practice) return "CAN'T STEAL HERE";
    return "CAN'T STEAL FROM A BOSS";
  }

  // why a spell can't be cast now (canCast false): its MP, or HEAL at full HP
  private spellRefusal(spell: Spell): string {
    const cost = grownCost(spell, GameState.player.level);
    return GameState.player.mp < cost ? `NEED ${cost} MP` : "HP FULL";
  }

  // why a move can't be used now (canUseSkill false): a flier out of its
  // reach first, as more MP would not help
  private skillRefusal(skill: Skill): string {
    return skill.grounded && this.enemy.flying ? "CAN'T HIT A FLYING FOE" : `NEED ${this.skillCost(skill)} MP`;
  }

  // why X opens nothing (canUseAnySkill false): the MP of the cheapest move
  // that reaches the foe, or that none does
  private skillsRefusal(): string {
    const reach = this.knownSkills().filter((s) => !(s.grounded && this.enemy.flying));
    return reach.length === 0 ? "CAN'T HIT A FLYING FOE" : `NEED ${Math.min(...reach.map((s) => this.skillCost(s)))} MP`;
  }

  // why an item would do nothing (itemUsable false), as the list dims it:
  // none left, a cure for what is already full, or a CANDY that can't catch
  private itemRefusal(slot: ItemSlot): string {
    if (GameState.inventory[slot.key] <= 0) return "NONE LEFT";
    if (slot.key === "candy") {
      if (this.arena || this.practice) return "CAN'T CATCH HERE";
      // a pack's last one may be caught, never one of two or more: "TOO
      // MANY FOES TO CATCH" is 22 glyphs, under the longest reason's 23
      // (see REFUSE_COLOR)
      return this.foes.filter(standing).length > 1 ? "TOO MANY FOES TO CATCH" : "CAN'T CATCH THIS FOE";
    }
    if (slot.key === "mPotion" || slot.key === "ether") return "MP FULL";
    return slot.key === "elixir" ? "HP AND MP FULL" : "HP FULL";
  }

  // Z, or a second tap, on an item that would do nothing: the item and the
  // cursor shake
  private refuseItem(): void {
    this.refuse(this.itemRefusal(ITEM_SLOTS[this.itemIndex]), this.itemTexts[this.itemIndex], this.itemCursor);
  }

  // L, or a tap on the gauge, before it is full: how full it is, the gauge's
  // own figure ("45%") beside what it takes
  private refuseLimit(): void {
    this.refuse(`LIMIT ${this.limitText.text}  NEED 100%`, this.limitLabel, this.limitText);
  }

  // why a greyed-out menu button (a spell, SKILL, ITEM or STEAL) is refused,
  // as its key is
  private buttonRefusal(btn: MenuButton): string {
    if (btn.spell) return this.spellRefusal(btn.spell);
    if (btn.action === "skills") return this.skillsRefusal();
    return btn.action === "item" ? "NO ITEMS" : this.stealRefusal();
  }

  // the menu's button for `action` (and `spell`) while it is on screen
  private menuButton(action: MenuButton["action"], spell?: Spell): PixelText | undefined {
    const t = this.menuTexts[this.menuButtons.findIndex((b) => b.action === action && (!spell || b.spell === spell))];
    return t?.visible && t.text ? t : undefined;
  }

  // An ALL move's tag (AOE_TAG_COLOR), made hidden at the middle row `y`:
  // outlined as the name it follows is, on the backdrop
  private aoeTag(y: number): PixelText {
    return this.add.pixelText(0, y, AOE_TAG, retroStyle(4, AOE_TAG_COLOR)).setStroke("#0b0b2b", 4).setOrigin(0, 0.5).setVisible(false);
  }

  // the ALL tag after a menu button or a SKILL list name, if it has one
  private tagOf(t: PixelText): PixelText | null {
    const m = this.menuTexts.indexOf(t);
    if (m >= 0) return this.menuTags[m] ?? null;
    const s = this.skillTexts.indexOf(t);
    return s >= 0 ? (this.skillTags[s] ?? null) : null;
  }

  // a menu button's tap box: its words and its ALL tag, padded (menuTap)
  private menuHitBox(i: number): Phaser.Geom.Rectangle {
    const box = this.menuTexts[i].getBounds();
    const tag = this.menuTags[i];
    if (tag?.visible) box.width = tag.getBounds().right - box.x;
    return Phaser.Geom.Rectangle.Inflate(box, 8, this.menuHitPadY);
  }

  // where the pick mark goes under `t`: its words and its ALL tag, a list's
  // cursor in front with them
  private spanOf(t: PixelText, cursor = 0): MarkSpan {
    const tag = this.tagOf(t);
    const left = t.x - cursor;
    return { left, right: tag ? tag.x + tag.width : t.x + t.width, y: t.y };
  }

  // A press that can't be acted on now: the beep, `why` in REFUSE_COLOR in
  // place of the line under what was pressed (the menu's hint line, or the
  // open list's key line) for REFUSE_MS, and `shake` (the button pressed,
  // with a list's cursor, and an ALL tag beside it) shaken. A second press
  // first ends the first one's timer and shake, so nothing piles up.
  private refuse(why: string, ...shake: (PixelText | undefined)[]): void {
    Sfx.error();
    this.endRefusal();
    const { line, back } = this.keysLine();
    // not over a blow's cue, the timed press first: shown at its contact (cueKeys)
    if (this.timedPress === undefined) line.setText(why).setColor(REFUSE_COLOR);
    this.refusal = { line, back, why, timer: this.time.delayedCall(REFUSE_MS, () => this.endRefusal()) };
    // (LIMIT's words are in the hero's window, not on the backdrop)
    if (shake[0] && shake[0] !== this.limitLabel)
      this.pickMark.burst(this.spanOf(shake[0], shake.length > 1 ? ITEM_TEXT_OFFSET : 0), REFUSED_RIM);
    const homes = shake
      .flatMap((t) => (t ? [t, this.tagOf(t)] : []))
      .filter((t): t is PixelText => !!t)
      .map((t): [PixelText, number] => [t, t.x]);
    if (homes.length === 0 || reducedMotion()) return;
    const tween = this.tweens.addCounter({
      from: 0,
      to: REFUSE_SHAKE.length,
      duration: REFUSE_SHAKE.length * REFUSE_STEP_MS,
      onUpdate: (tw) => {
        const dx = REFUSE_SHAKE[Math.min(REFUSE_SHAKE.length - 1, Math.floor(tw.getValue() ?? 0))];
        for (const [t, x] of homes) t.setX(x + dx);
      },
      onComplete: () => {
        for (const [t, x] of homes) t.setX(x);
        if (this.refuseShake?.tween === tween) this.refuseShake = null;
      },
    });
    this.refuseShake = { tween, homes };
  }

  // The line that shows the keys (refuse, cueKeys): the open list's key
  // line, or the menu's hint line, and what it says of itself
  private keysLine(): { line: PixelText; back: () => string } {
    if (this.inItems) return { line: this.itemHintText, back: itemKeysHint };
    if (this.inSkills) return { line: this.skillHintText, back: skillKeysHint };
    return { line: this.hintText, back: () => this.hintWords() };
  }

  // A blow's `cue` (ANY KEY:PARRY, ANY KEY:PERFECT) in place of the keys,
  // or with none the keys back: the open list's own, or the hint line's
  // (renderHint). The keys stay up through a blow but for its cue
  // (enemyLunge, playerAttack); the cue on the list's line with one open,
  // READY or not (a list opens while the gauge fills, for a pick to queue),
  // as the menu's line is under the SKILL list's last row (y 584). A
  // refusal gives way to the cue, its timer running, and what is left of
  // its REFUSE_MS comes back after the blow (refuse waits out a blow on its
  // way): wiped by the cue it was up 50-100ms (QA).
  private cueKeys(cue?: () => string): void {
    const list = !this.menuAway && !this.help.open && (this.inItems || this.inSkills);
    const { line, back } = list ? this.keysLine() : { line: this.hintText, back: helpHint };
    if (cue) bindKeyHint(line, cue).setColor(HINT_COLOR);
    else if (this.refusal?.line === line) line.setText(this.refusal.why).setColor(REFUSE_COLOR);
    else if (list) bindKeyHint(line, back);
    else if (this.decided) this.hintText.setText("");
    else this.renderHint();
  }

  // Ends a refusal: its timer and shake (the shaken back in place), and its
  // line back to HINT_COLOR and, unless something else wrote it meanwhile,
  // its own words (the hint line's in its own colour: a queued pick's gold,
  // renderHint). Run before anything else writes those lines or moves
  // those objects (resolveAction, the renders, layoutMenu; not a redraw as it
  // was, unstowMenu), at a new target and on SHUTDOWN.
  private endRefusal(): void {
    const r = this.refusal;
    this.refusal = null;
    if (r) {
      r.timer.remove();
      if (r.line.active) {
        if (r.line.text !== r.why) r.line.setColor(HINT_COLOR);
        else if (r.line === this.hintText) this.renderHint();
        else bindKeyHint(r.line, r.back).setColor(HINT_COLOR);
      }
    }
    const s = this.refuseShake;
    this.refuseShake = null;
    if (s) {
      s.tween.remove();
      for (const [t, x] of s.homes) if (t.active) t.setX(x);
    }
  }

  // The menu's pick: the menu goes and the pick is queued for the scheduler
  // at the head of the line, taken at once with the stage free, or the moment
  // the companion's action on it is done (gauges that filled before it wait
  // behind it: the press is the player's, and it comes first)
  private resolveAction(action: MenuAction): void {
    const at = this.menuTexts[this.buttonOf({ action, spell: this.pendingSpell ?? undefined })];
    if (at) this.pickMark.burst(this.spanOf(at));
    this.menuOpen = false;
    this.picked = action;
    this.dropReserve();
    this.renderMenu();
    this.atbQueue.unshift("act");
    this.atbWake?.();
  }

  // A pick off the menu or a list (a key, a tap), already found doable now
  // (the refusals before it): acted on at a READY (resolveAction), else
  // queued for the next one (reserve), replacing what was queued. The yard's
  // C and EXIT and the ARENA's leaving spend no gauge (heroAct), so they are
  // taken at once, READY or not: a READY to wait for only held up a way out.
  // The ARENA's first ESC asks here, as heroAct's did, the menu left as it
  // was. Queued all the same while a pick already waits for the stage
  // (`picked` is that one's) or a READY's tips are up.
  private choose(action: MenuAction, spell?: Spell, skill?: Skill): void {
    if (skill) lastSkill = skill.name;
    const pending = this.atbQueue.includes("act");
    if (!pending && (action === "foe" || (action === "run" && (this.practice || this.arena)))) {
      if (action === "run" && this.arena && !this.leaveArmed) {
        this.leaveArmed = true;
        this.dropReserve();
        this.renderMenu();
        this.say("Leave the ARENA? Prize so far is kept. ESC again.");
        return;
      }
      this.resolveAction(action);
      return;
    }
    if (this.waitingAction) {
      if (spell) this.pendingSpell = spell;
      if (skill) this.pendingSkill = skill;
      this.resolveAction(action);
      return;
    }
    Sfx.buy();
    this.reserve = { action, spell, skill };
    this.gauges.setReserved(true);
    this.renderMenu();
  }

  // ESC, or a tap on its line, with a pick queued: dropped, the menu as it
  // was before it
  private cancelReserve(): void {
    Sfx.move();
    this.dropReserve();
    this.renderMenu();
  }

  // the queued pick gone, the HERO gauge's bar back to its own colour; the
  // menu redrawn by the caller
  private dropReserve(): void {
    if (!this.reserve) return;
    this.reserve = null;
    this.gauges.setReserved(false);
  }

  // The hero's READY (heroReady, readyAside): the menu up for a pick, or
  // the queued one acted on at once if it still can be (the MP a SAP took,
  // HEAL with the HP topped up, STEAL on a target already robbed or another
  // target picked since). If not, it goes, refused with its reason as a
  // press would be (refuse), the menu up at the READY.
  private openReady(): void {
    this.menuOpen = true;
    this.menuAway = false;
    const r = this.reserve;
    // (a poison tick that felled the hero: defeat() is next, nothing acts)
    if (!r || GameState.player.hp <= 0) {
      this.unstowMenu();
      return;
    }
    this.targetFocused(() => {
      const refusal = this.reserveRefusal(r);
      if (!refusal) {
        this.choose(r.action, r.spell, r.skill);
        return;
      }
      this.dropReserve();
      this.renderMenu();
      refusal();
    });
  }

  // what refuses a queued pick at its READY, as its key would be refused
  // (menuKey); null when it can go. Its button shakes: a list it was picked
  // from is shut by then.
  private reserveRefusal(r: Reserve): (() => void) | null {
    const slot = ITEM_SLOTS.find((s) => s.action === r.action);
    if (slot) return this.itemUsable(slot) ? null : () => this.refuse(this.itemRefusal(slot), this.menuButton("item"));
    if (r.spell) {
      const spell = r.spell;
      return this.canCast(spell) ? null : () => this.refuse(this.spellRefusal(spell), this.menuButton("magic", spell));
    }
    if (r.skill) {
      const skill = r.skill;
      return this.canUseSkill(skill) ? null : () => this.refuse(this.skillRefusal(skill), this.menuButton("skills"));
    }
    if (r.action === "steal") return this.stealAvailable() ? null : () => this.refuse(this.stealRefusal(), this.menuButton("steal"));
    if (r.action === "limit") return limitFull(this.limit) ? null : () => this.refuseLimit();
    return null;
  }

  // the menu button a queued pick is shown on (renderMenu): its own, a
  // spell's, or ITEM's or SKILL's for one off a list; -1 for LIMIT, whose
  // button is its gauge (the hint line names it)
  private reservedButton(): number {
    return this.reserve ? this.buttonOf(this.reserve) : -1;
  }

  private buttonOf(r: Reserve): number {
    const on = r.action === "skill" ? "skills" : ITEM_SLOTS.some((s) => s.action === r.action) ? "item" : r.action;
    return this.menuButtons.findIndex((b) => b.action === on && (r.action !== "magic" || b.spell === r.spell));
  }

  // what the hint line calls a queued pick: the spell's, the move's or the
  // item's name, LIMIT, or the button's words (RUN, QUIT, EXIT)
  private reserveName(r: Reserve): string {
    if (r.spell) return r.spell.name;
    if (r.skill) return r.skill.name;
    const slot = ITEM_SLOTS.find((s) => s.action === r.action);
    if (slot) return slot.label;
    const btn = this.menuButtons.find((b) => b.action === r.action);
    return btn ? btn.label.replace(/^[^:]+:/, "") : r.action.toUpperCase();
  }

  // A key or tap that may be the PARRY (enemyLunge) or the PERFECT
  // (playerAttack): one just after a blow nothing met (LATE), or the first
  // one while a blow is on its way. The late one first: the next action
  // takes the stage as the freeze on a blow ends (runBattle), and the next
  // blow's window opens inside the last one's PARRY_LATE_MS, where a late
  // PERFECT press taken as that PARRY's first press would have spoiled it
  // (EARLY). True when the press was a blow's, so nothing else takes it
  // (onKey).
  private timedInput(): boolean {
    const now = performance.now();
    if (now < this.timedLate) {
      this.timedLate = 0;
      this.timedNote("LATE", this.timedStrike, this.timedLateX);
      return true;
    }
    if (this.timedPress === null) this.timedPress = now;
    return this.timedPress !== undefined;
  }

  // PARRY! or PERFECT!, or how the press missed. Up and to the far side of
  // whoever was struck: over the hero a PARRY! lay across the blow's damage
  // number (a crit's "516!" is 224px wide about a point 40px right of the
  // hero, popNumber, to x 472; PARRY! is 192px from x 484: from 434 the two
  // shared 41px). FIGHT's is left of the foe, over the hero's head as it
  // strikes: PERFECT! is 256px to x 848, a crit's number on the foe from 888.
  // Off the two's places at rest (homeX): a LATE comes after the contact,
  // the knock-back and the walk home under way.
  private timedNote(label: "PARRY!" | "PERFECT!" | "EARLY" | "LATE", strike = false, x = this.timedX(strike)): void {
    const hit = label.endsWith("!");
    this.flashStatus(label, hit ? "#fde047" : DIM_TEXT, x, this.playerSprite.y - 90, hit ? 8 : 6);
  }

  private timedX(strike: boolean): number {
    return strike ? this.homeX(this.enemySprite) - 240 : HERO_X + 260;
  }

  // PERFECT's cue: the reticle closing on the foe in about `ms`, white till
  // `shut` (the dash's PERFECT_GRACE_MS before contact, strikeIn), gold
  // from then: shut on its own estimate, it turned gold before the frames
  // the run-up's beats end on were in. `end` removes it.
  private strikeCue(ms: number): { shut: () => void; end: () => void } {
    const even = (v: number): number => Math.round(v / ART_PX) * ART_PX;
    // on the foe's place, where the blade will meet it: it may still be
    // walking home from its own blow as FIGHT is picked (runBattle)
    const g = this.add.graphics({ x: even(this.homeX(this.enemySprite)), y: even(this.enemySprite.y) }).setDepth(5);
    const corners = (half: number, color: number, alpha: number): void => {
      g.fillStyle(color, alpha);
      for (const [sx, sy] of [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ]) {
        g.fillRect(sx < 0 ? -half : half - 16, sy < 0 ? -half : half - 4, 16, 4);
        g.fillRect(sx < 0 ? -half : half - 4, sy < 0 ? -half : half - 16, 4, 16);
      }
    };
    const draw = (half: number, shut: boolean): void => {
      g.clear();
      if (!shut) corners(CUE_HALF, 0xffffff, 0.35);
      corners(half, shut ? 0xfde047 : 0xffffff, 1);
    };
    const at = { half: CUE_FROM };
    draw(CUE_FROM, false);
    const tween = this.tweens.add({
      targets: at,
      half: CUE_HALF,
      duration: ms,
      onUpdate: () => draw(even(at.half), false),
    });
    return {
      shut: () => {
        tween.remove();
        draw(CUE_HALF, true);
      },
      end: () => {
        tween.remove();
        g.destroy();
      },
    };
  }

  // Mouse support for the action menu and item list: a global pointerdown
  // hit-tests the visible entries' bounds (like awaitAdvance) rather than
  // setInteractive() per item, so the keyboard flow stays untouched.
  private onPointerDown(pointer: Phaser.Input.Pointer): void {
    // as onKey: a blow's tap is only a PARRY's or a PERFECT's, and the menu's
    // with the target in focus
    if (this.timedInput() || !this.running || !this.takesPress) return;
    this.targetFocused(() => this.menuTap(pointer));
  }

  // a tap on the menu, the list open over it, a pack's foe or the help (onPointerDown)
  private menuTap(pointer: Phaser.Input.Pointer): void {
    if (this.help.open) {
      this.help.hide();
      this.renderMenu();
      return;
    }
    // A pack's foe tapped: that foe the target, the menu or list left open.
    // An open list's own taps go first (below): a foe's box may still reach
    // its first row's padding.
    const foe = this.foeAt(pointer.x, pointer.y);
    if (foe && !this.inSkills && !this.inItems) {
      this.pickTarget(foe);
      return;
    }
    // the hint line's HELP, a finger's box round it (the word is 64 x 16);
    // not a refusal's reason there, whose box would reach the menu's buttons,
    // nor a queued pick's line (its own tap, below)
    if (!this.inSkills && !this.inItems && !this.reserve && this.hintText.text && this.refusal?.line !== this.hintText) {
      const b = this.hintText.getBounds();
      if (Phaser.Geom.Rectangle.Contains(Phaser.Geom.Rectangle.Inflate(b, 24, 14), pointer.x, pointer.y)) {
        this.hideMenu();
        this.help.show();
        return;
      }
    }

    if (this.inSkills) {
      // the page chip, in the message box: its halves turn back and on
      const chip = this.skillPageText;
      if (chip.visible && Phaser.Geom.Rectangle.Inflate(chip.getBounds(), 8, 12).contains(pointer.x, pointer.y)) {
        this.turnSkillPage(pointer.x < chip.getBounds().centerX ? -1 : 1);
        return;
      }
      for (let i = 0; i < this.skillTexts.length; i++) {
        // padded 8px across, 2px down: the rows are 32px apart, the glyphs
        // 28; an ALL move's tag is part of its name's box
        const t = this.skillTexts[i];
        const box = t.getBounds();
        const tag = this.skillTags[i];
        if (tag) box.width = tag.getBounds().right - box.x;
        if (!t.visible || !Phaser.Geom.Rectangle.Inflate(box, 8, 2).contains(pointer.x, pointer.y)) continue;
        // a first tap reads, a second casts, as in the item list
        if (i !== this.skillIndex) {
          this.skillIndex = i;
          Sfx.move();
          this.renderSkills();
          return;
        }
        this.pickSkill();
        return;
      }
      if (foe) {
        this.pickTarget(foe);
        return;
      }
      // off the list (the message box under it too): back to the menu
      this.closeSkills();
      return;
    }

    if (this.inItems) {
      for (let i = 0; i < this.itemTexts.length; i++) {
        const t = this.itemTexts[i];
        // padded as the menu's buttons are, so a near miss doesn't close it
        if (!t.visible || !Phaser.Geom.Rectangle.Inflate(t.getBounds(), 8, 8).contains(pointer.x, pointer.y)) continue;
        // a tap on another item only moves the cursor there, so a touch
        // player can read what it does before a second tap (or Z) spends it
        if (i !== this.itemIndex) {
          this.itemIndex = i;
          Sfx.move();
          this.renderItems();
          return;
        }
        const slot = ITEM_SLOTS[i];
        if (!this.itemUsable(slot)) {
          this.refuseItem();
          return;
        }
        this.inItems = false;
        this.hideItems();
        this.choose(slot.action);
        return;
      }
      if (foe) {
        this.pickTarget(foe);
        return;
      }
      // a tap anywhere off the list goes back to the menu, as ESC does: a
      // touch screen has no ESC in a battle, and an empty or unwanted list
      // otherwise held the fight there
      this.closeItems();
      return;
    }

    // the LIMIT gauge is its own button, the bar and its label: full, it
    // breaks; short of it, the tap is refused as L is
    const limitTop = this.heroRows.limit - LIMIT_TAP_UP;
    if (Phaser.Geom.Rectangle.Contains(new Phaser.Geom.Rectangle(LIMIT_TAP.x, limitTop, LIMIT_TAP.w, LIMIT_TAP.h), pointer.x, pointer.y)) {
      if (limitFull(this.limit)) this.choose("limit");
      else this.refuseLimit();
      return;
    }
    for (let i = 0; i < this.menuButtons.length; i++) {
      const t = this.menuTexts[i];
      // padded past the glyphs so a button is a fair finger target: 8px of
      // the >= 20px gap each side, and menuHitPadY up and down (see layoutMenu())
      // (an empty label, a pad's SKILL, isn't laid out: layoutMenu), an ALL
      // spell's tag with it (menuHitBox)
      if (!t.visible || !t.text || !this.menuHitBox(i).contains(pointer.x, pointer.y)) continue;
      const btn = this.menuButtons[i];
      if (btn.enabled && !btn.enabled()) {
        this.refuse(this.buttonRefusal(btn), t);
        return;
      }
      if (btn.action === "item") {
        this.openItems();
        return;
      }
      if (btn.action === "skills") {
        this.openSkills();
        return;
      }
      this.choose(btn.action, btn.spell);
      return;
    }
    // A queued pick's line, "FIGHT QUEUED  TAP HERE:CANCEL" (y 566..586),
    // drops it: ESC's tap (a touch screen has none). Tried after the buttons,
    // whose boxes it may share 8px of (the lower row's to y 566), and boxed
    // tighter than HELP's 24 x 14: its 596px would reach the lower row's
    // buttons over most of the menu's width.
    if (this.reserve && Phaser.Geom.Rectangle.Inflate(this.hintText.getBounds(), 16, 8).contains(pointer.x, pointer.y)) {
      this.cancelReserve();
    }
  }

  // A stat window, nearly opaque: at 0.85 the backdrop's day sky lifted the
  // fill so far that DIM_TEXT ("WEAK:?", LIMIT's "0%") fell to 4.02:1 on the
  // snow and 4.29:1 in town. At 0.96 it holds 4.59:1 over pure white.
  private window(x: number, y: number, w: number, h: number): void {
    plateFrame(this.add.rectangle(x, y, w, h, 0x0b0b2b, 0.96).setOrigin(0, 0)).setDepth(STAT_DEPTH);
  }

  // At Lv1 the 6 buttons (41 glyphs, 820px + 24) fit one row with 68px
  // gaps, and SKILL (Lv2) keeps it one: 48 glyphs, 988px, 32px gaps. HEAL
  // (Lv5) makes it 54 glyphs (10px gaps, under MENU_MIN_GAP), so from Lv5 the
  // attacks (FIGHT and the spells) take a row of their own above SKILL / ITEM
  // / DEFEND / STEAL / RUN (35 glyphs, 700 + 5 x 4 + 4 x 40 = 880px), each
  // centered with MENU_ROW_GAP between buttons; Lv24's attack row is the
  // widest, 42 glyphs = 840 + 7 x 4 + 6 x 40 = 1108px. (Before SKILL the one
  // row lasted to Lv8, before DEFEND to Lv17.) The rows (y 500..524 /
  // 536..560) clear the companion sprite (to y 488) above and the hint line
  // (566..586) and message box (604) below. With a pad the buttons carry its
  // names (X:FIGHT ... START:DEFEND, SELECT:STEAL, B:RUN): HEAL's row is 56
  // glyphs, two rows from Lv5, the lower one 35 glyphs = 836px, and Lv24's
  // attacks are 48 = 960 + 7 x 4, their gaps closing to 32px to fit the 1184.
  // SKILL has no pad button (AGENTS.md: no pad mappings for new keys), so
  // with a pad its label is empty and the layout leaves it out.
  // NOVA's ALL tag (Lv24) is part of its button, AOE_TAG_GAP + 52px more:
  // that attack row 1168px of the 1184 at 40px gaps, a pad's 1048 at 22px;
  // touch's words, no keys, are shorter.
  private layoutMenu(): void {
    // a refused button shaking back to where it was would undo the new place
    this.endRefusal();
    this.menuButtons.forEach((b, i) => {
      // a touch screen has no keys: the buttons are tapped by their words
      this.menuTexts[i].setText(keyHint(b.label, b.label.replace(/^[^:]+:/, ""), { table: "battle" }));
    });
    const shown = (t: PixelText): boolean => t.width > 0;
    const tagW = (t: PixelText): number => {
      const tag = this.tagOf(t);
      return tag ? AOE_TAG_GAP + tag.width : 0;
    };
    // the button at (x, y), its ALL tag after it
    const place = (t: PixelText, x: number, y: number): void => {
      t.setPosition(x, y);
      this.tagOf(t)?.setPosition(x + t.width + AOE_TAG_GAP, y);
    };
    const texts = this.menuTexts.filter(shown);
    const room = GAME_WIDTH - MENU_MARGIN * 2;
    const total = texts.reduce((n, t) => n + t.width + tagW(t), 0);
    const oneRowGap = (room - total) / (texts.length - 1);
    if (oneRowGap >= MENU_MIN_GAP) {
      let x = MENU_MARGIN;
      for (const t of texts) {
        place(t, x, MENU_Y);
        x += t.width + tagW(t) + oneRowGap;
      }
      this.menuHitPadY = 14;
    } else {
      const isAttack = (i: number) => this.menuButtons[i].action === "fight" || this.menuButtons[i].action === "magic";
      const rows = [this.menuTexts.filter((t, i) => shown(t) && isAttack(i)), this.menuTexts.filter((t, i) => shown(t) && !isAttack(i))];
      rows.forEach((row, r) => {
        const width = row.reduce((n, t) => n + t.width + tagW(t), 0);
        // a spell list longer than today's would close the gaps before overflowing
        const gap = Math.min(MENU_ROW_GAP, (room - width) / Math.max(1, row.length - 1));
        let x = GAME_WIDTH / 2 - (width + gap * (row.length - 1)) / 2;
        for (const t of row) {
          place(t, x, MENU_ROWS_Y[r]);
          x += t.width + tagW(t) + gap;
        }
      });
      // 36px between the rows' centres: 8px of padding each way keeps the
      // two rows' tap boxes from overlapping
      this.menuHitPadY = 8;
    }
  }

  private hideMenu(): void {
    for (const t of this.menuTexts) t.setVisible(false);
    for (const tag of this.menuTags) tag?.setVisible(false);
    this.pickMark.hide();
  }

  // The menu's buttons and the help's line under them, up the whole fight
  // long: between READYs they went, and the keys with them (user,
  // 2026-11-27). Put away only for a list or the help, which show keys of
  // their own, and at the fight's end (stowMenu).
  private renderMenu(): void {
    this.endRefusal();
    for (let i = 0; i < this.menuButtons.length; i++) {
      this.menuTexts[i].setVisible(true);
      this.menuTags[i]?.setVisible(true);
    }
    this.paintMenu();
    // Every action has a button above, so the hint line is free for the one
    // thing that has none: the battle's help (ui/BattleHelp.ts), "?" or a tap
    // on the word. Not a menu button: a sixth on the lower row is 1044px of
    // its 1184, but on the single row of Lv2-4 it closed the gaps under
    // MENU_MIN_GAP and split the menu in two three levels early.
    this.renderHint();
  }

  // The buttons' colours: white what can be picked now, dim what can't (an
  // MP-starved spell, a full-HP heal, a spent STEAL; the target's, as the
  // refusals are), an ALL tag with its button, and a queued pick's button
  // in gold. Picked while the gauge fills is queued (reserve), so the menu
  // is lit then as at a READY: dim from the intro to each READY, it hid
  // which buttons a pick could be queued on. All dim while the hero is
  // frozen (takesPress); the READY itself is the gauge's blink (AtbGauges).
  // Also redone when the HP or MP change (updatePlayerStats), the menu up.
  private paintMenu(): void {
    const live = this.takesPress;
    const mark = this.reservedButton();
    this.targetFocused(() => {
      for (let i = 0; i < this.menuButtons.length; i++) {
        const lit = live && (this.menuButtons[i].enabled?.() ?? true);
        this.menuTexts[i].setColor(i === mark ? RESERVE_COLOR : lit ? "#ffffff" : DIM_TEXT);
        this.menuTags[i]?.setColor(i === mark ? RESERVE_COLOR : lit ? AOE_TAG_COLOR : DIM_TEXT);
      }
    });
    if (mark < 0) this.pickMark.hide();
    else this.pickMark.at(this.spanOf(this.menuTexts[mark]), QUEUED_RIM);
  }

  // The hint line under the menu: a queued pick's, in its gold, or the
  // help's, dim with the menu while the hero is frozen (renderMenu)
  private renderHint(): void {
    if (this.reserve) bindKeyHint(this.hintText, () => this.hintWords()).setColor(RESERVE_COLOR);
    else bindKeyHint(this.hintText, helpHint).setColor(this.takesPress ? HINT_COLOR : DIM_TEXT);
  }

  // what the hint line says of itself (renderHint, keysLine)
  private hintWords(): string {
    return this.reserve ? reserveHint(this.reserveName(this.reserve)) : helpHint();
  }

  private hideItems(): void {
    for (const t of this.itemTexts) t.setVisible(false);
    this.itemCursor.setVisible(false);
    this.pickMark.hide();
    this.itemInfoText.setVisible(false);
    this.itemHintText.setVisible(false);
    this.msgText.setVisible(true);
  }

  // E or ITEM: the list over the menu, a READY's or, the gauge filling, for
  // a pick to queue. A pick already queued goes: the list is where the next
  // one is made, and the menu (its gold button and line) is hidden under it.
  private openItems(): void {
    this.dropReserve();
    this.hideMenu();
    this.renderItems();
    this.inItems = true;
  }

  // back from the item list to the menu, no turn spent
  private closeItems(): void {
    this.inItems = false;
    this.hideItems();
    this.renderMenu();
  }

  private hasItems(): boolean {
    return ITEM_SLOTS.some((s) => GameState.inventory[s.key] > 0);
  }

  // The list, each item white when there is one, else dim; the cursor's
  // in the message box with what it does and the list's keys under it, the
  // battle's line hidden behind them (as renderSkills)
  private renderItems(): void {
    // a reason was about the item the cursor was on (and the cursor is placed
    // by its item, which may be mid-shake)
    this.endRefusal();
    // The list's first row (y 474..502) starts just under the companion's
    // shadow (to y 472, COMPANION_GROUND_Y); its two rows end at y 542.
    for (let i = 0; i < ITEM_SLOTS.length; i++) {
      this.itemTexts[i].setVisible(true);
      const count = GameState.inventory[ITEM_SLOTS[i].key];
      this.itemTexts[i].setText(`${ITEM_SLOTS[i].label} x${count}`);
      this.itemTexts[i].setColor(this.itemUsable(ITEM_SLOTS[i]) ? "#ffffff" : DIM_TEXT);
    }
    this.itemCursor.setVisible(true);
    const target = this.itemTexts[this.itemIndex];
    this.itemCursor.setX(target.x - ITEM_TEXT_OFFSET);
    this.itemCursor.setY(target.y);
    this.pickMark.at(this.spanOf(target, ITEM_TEXT_OFFSET));
    const slot = ITEM_SLOTS[this.itemIndex];
    this.hintText.setText("");
    this.msgText.setVisible(false);
    this.itemInfoText.setText(`${slot.label}: ${ITEM_INFO[slot.key]}`).setVisible(true);
    this.itemHintText.setVisible(true);
    bindKeyHint(this.itemHintText, itemKeysHint);
  }

  // Whether picking it would do anything: one in the bag, and not a cure for
  // what is already full or a CANDY for what can't be caught. Refused at
  // input time, as STEAL and HEAL are, so it can't spend the turn and the combo
  private itemUsable(slot: ItemSlot): boolean {
    if (GameState.inventory[slot.key] <= 0) return false;
    const mpFull = GameState.player.mp >= GameState.player.maxMp;
    if (slot.key === "potion" || slot.key === "hiPotion") return !this.hpFull();
    if (slot.key === "mPotion" || slot.key === "ether") return !mpFull;
    if (slot.key === "elixir") return !(this.hpFull() && mpFull);
    if (slot.key === "candy")
      return !this.enemy.boss && !this.practice && !this.arena && !this.abyss?.guardian && this.foes.filter(standing).length === 1;
    return true;
  }

  private knownSpells(): Spell[] {
    return SPELLS.filter((s) => GameState.player.level >= s.learnLevel);
  }

  // learned at their level as spells are, in the list's order
  private knownSkills(): Skill[] {
    return SKILLS.filter((s) => GameState.player.level >= s.learnLevel);
  }

  // its MP now (a weapon tech's grows with max MP: battleRules skillCost)
  private skillCost(skill: Skill): number {
    return skillCost(skill, GameState.player.maxMp, GameState.player.level);
  }

  // the MP for it, and a foe it can reach (QUAKE never reaches a flier)
  private canUseSkill(skill: Skill): boolean {
    return GameState.player.mp >= this.skillCost(skill) && !(skill.grounded && this.enemy.flying);
  }

  private canUseAnySkill(): boolean {
    return this.knownSkills().some((s) => this.canUseSkill(s));
  }

  // The SKILL list's cursor after a vim key or an arrow. Across a row, and
  // off its end onto the next page's (or back onto the last page's) same row,
  // so H and L also turn the pages; up and down within the column on this
  // page, wrapping from its bottom move to its top (a partial last row has no
  // cell under some columns). null for any other key.
  private skillMove(code: string): number | null {
    const i = this.skillIndex;
    const page = Math.floor(i / SKILLS_PER_PAGE);
    const first = page * SKILLS_PER_PAGE;
    const end = Math.min(first + SKILLS_PER_PAGE, this.skillTexts.length);
    const col = (i - first) % SKILLS_PER_ROW;
    const row = Math.floor((i - first) / SKILLS_PER_ROW);
    if (code === "ArrowRight" || code === "KeyL") {
      return col < SKILLS_PER_ROW - 1 && i + 1 < end ? i + 1 : this.skillAt(page + 1, row, 0);
    }
    if (code === "ArrowLeft" || code === "KeyH") return col > 0 ? i - 1 : this.skillAt(page - 1, row, SKILLS_PER_ROW - 1);
    if (code === "ArrowDown" || code === "KeyJ") return i + SKILLS_PER_ROW < end ? i + SKILLS_PER_ROW : first + col;
    if (code === "ArrowUp" || code === "KeyK") {
      if (row > 0) return i - SKILLS_PER_ROW;
      let last = first + col;
      while (last + SKILLS_PER_ROW < end) last += SKILLS_PER_ROW;
      return last;
    }
    return null;
  }

  // the move at row, col of a page (wrapping round the pages), or that page's
  // last when the cell is empty
  private skillAt(page: number, row: number, col: number): number {
    const pages = Math.ceil(this.skillTexts.length / SKILLS_PER_PAGE);
    const first = (((page % pages) + pages) % pages) * SKILLS_PER_PAGE;
    return Math.min(first + row * SKILLS_PER_ROW + col, this.skillTexts.length - 1);
  }

  // the "< 1/3 >" chip tapped: a page back on its left half, on on its right,
  // the cursor at the same place on it
  private turnSkillPage(by: number): void {
    const i = this.skillIndex;
    const page = Math.floor(i / SKILLS_PER_PAGE);
    const cell = i - page * SKILLS_PER_PAGE;
    this.skillIndex = this.skillAt(page + by, Math.floor(cell / SKILLS_PER_ROW), cell % SKILLS_PER_ROW);
    Sfx.move();
    this.renderSkills();
  }

  // X or SKILL: the list, a pick queued before it gone (as openItems)
  private openSkills(): void {
    this.dropReserve();
    this.hintText.setText("");
    this.hideMenu();
    this.inSkills = true;
    this.renderSkills();
  }

  // The cursor's page, each move white when it can be used now, else dim;
  // the cursor's in the message box with its MP and what it does, the
  // battle's line hidden behind it (SKILL_INFO_Y), and the page chip
  private renderSkills(): void {
    // as renderItems
    this.endRefusal();
    const skills = this.knownSkills();
    const page = Math.floor(this.skillIndex / SKILLS_PER_PAGE);
    const pages = Math.ceil(skills.length / SKILLS_PER_PAGE);
    skills.forEach((s, i) => {
      const onPage = Math.floor(i / SKILLS_PER_PAGE) === page;
      const usable = this.canUseSkill(s);
      this.skillTexts[i].setVisible(onPage).setColor(usable ? "#ffffff" : DIM_TEXT);
      this.skillTags[i]?.setVisible(onPage).setColor(usable ? AOE_TAG_COLOR : DIM_TEXT);
    });
    const target = this.skillTexts[this.skillIndex];
    this.skillCursor.setPosition(target.x - ITEM_TEXT_OFFSET, target.y).setVisible(true);
    this.pickMark.at(this.spanOf(target, ITEM_TEXT_OFFSET));
    const skill = skills[this.skillIndex];
    this.msgText.setVisible(false);
    // what it would set off on the target as it stands, in place of its own
    // note, after an ALL move's "ALL: " (moveNote)
    const reaction = reactionOf(skill.element, { dot: this.foe.dot?.label ?? null, chilled: this.foe.chilled });
    this.skillInfoText.setText(`${skill.name}  ${this.skillCost(skill)} MP  ${moveNote(skill, reaction)}`).setVisible(true);
    this.skillHintText.setVisible(true);
    bindKeyHint(this.skillHintText, skillKeysHint);
    this.skillPageText.setText(`< ${page + 1}/${pages} >`).setVisible(pages > 1);
  }

  private hideSkills(): void {
    for (const t of this.skillTexts) t.setVisible(false);
    for (const tag of this.skillTags) tag?.setVisible(false);
    this.skillCursor.setVisible(false);
    this.pickMark.hide();
    this.skillInfoText.setVisible(false);
    this.skillHintText.setVisible(false);
    this.skillPageText.setVisible(false);
    this.msgText.setVisible(true);
  }

  // back from the SKILL list to the menu, no turn spent
  private closeSkills(): void {
    this.inSkills = false;
    this.hideSkills();
    this.renderMenu();
  }

  // Z or a second tap on the cursor's skill: cast it (or queue it, the
  // gauge filling: choose), or refuse it if it can't be (not the MP, a
  // flier out of QUAKE's reach), the list staying up
  private pickSkill(): void {
    const skill = this.knownSkills()[this.skillIndex];
    if (!this.canUseSkill(skill)) {
      this.refuse(this.skillRefusal(skill), this.skillTexts[this.skillIndex], this.skillCursor);
      return;
    }
    this.inSkills = false;
    this.hideSkills();
    this.choose("skill", undefined, skill);
  }

  // `letGo`: the clock's hold from create, let go as the scheduler first waits
  private async runBattle(letGo: () => void): Promise<void> {
    if (this.enemy.boss || this.enemy.giant) Sfx.boss();
    if (this.opening) {
      // A pack's plates wait out the blow: its word (AMBUSH!, OFF GUARD!, x
      // 480..800 and y 214..264 as it rises, OPENING_WORD_Y) lies where the
      // leader's mark is when the leader stands left of x 808 (FOE_XS, a
      // flier's mark at y 236..258)
      this.plates?.setVisible(false);
      await this.openingBlow(this.opening);
      if (!this.running) return;
      // the blow may fell the one met: a lone foe's fight is won, a pack's
      // goes on without it (settleFoes)
      if (await this.settleFoes()) return this.victory();
      if (GameState.player.hp <= 0) return this.defeat();
      // back once the blow has played out, the word gone by then (its 0.9s
      // against the blow's run-up, ~0.5s, and the sheet after it, 0.45s)
      await this.settleTails();
      if (!this.decided) this.plates?.setVisible(true);
    }
    // The opening line types out with no Z to wait for: nothing has happened
    // yet to read past, and it was one press more in every fight. It stays in
    // the box, the menu coming up under it at the hero's first READY (1s in,
    // atb.ts HERO_START), until the first line said.
    // An elite (elite.ts) is named in the line and says what it does under it,
    // beside the rest's note: "ELITE: much tougher!  Well rested: your WARD
    // is up!" is 51 of a row's 54 glyphs, "STURDY MAGMA SLIME blocks your
    // way!" 35.
    const intro = this.arena
      ? `ROUND ${this.arena.round + 1}: ${this.enemy.name}!`
      : (this.story?.intro ??
        this.packIntro() ??
        `${this.keeperName ?? this.enemy.name} ${this.keeperName ? "rises" : "blocks your way"}!`);
    const elite = this.elite && ELITES[this.elite];
    const notes = [elite && `ELITE: ${elite.note}!`, this.rested && "Well rested: your WARD is up!"].filter(Boolean);
    const opening = [elite && !this.keeperName ? `${elite.tag} ${intro}` : intro, ...(notes.length > 0 ? [notes.join("  ")] : [])].join(
      "\n",
    );
    this.type(opening);
    this.boxLine = opening;

    // each foe's first move, a pack's each its own
    for (const f of this.foes) if (standing(f)) this.withFoe(f, () => this.rollIntent());
    this.leaveArmed = false;
    // The ATB scheduler: wait for the next event (nextAtbEvent), play it out
    // on the stage (busy), then see whether the fight is over, the clock
    // running on all the while (tickAtb). The hero's READY opens its menu
    // (heroReady), a pick acts on it (heroAct), and the companion's and each
    // foe's full gauges act (othersTurn), the menu up or not, each the moment
    // the action before it has played out: its plain lines hold up nothing
    // (say). Gauges that fill in one frame go in the order they filled (atb.ts
    // advanceAtb), a pick ahead of them all (resolveAction). An action hands
    // the stage on as the freeze on its last blow ends (its line's beat,
    // LINE_BEAT_MS), and the next takes it a rest later (settleStage), over
    // what the last one left playing (its hit's sheet, the knock-back, the
    // walk home: tail): only the game is one action at a time (the focus,
    // HP, the statuses), the stage is not. A fighter's own leftovers are
    // hurried to an end as its next move starts (clearTail). A READY only
    // opens the menu and waits for nothing, unless it had a poison tick or a
    // thaw to play.
    letGo();
    while (this.running) {
      const ev = await this.nextAtbEvent();
      if (!this.running) return;
      this.heroStaged = ev === "act";
      this.downs = 0;
      // a READY with a poison tick or a thaw to play is an action on the stage
      const played = ev !== "hero" || this.poisonTurns > 0 || this.frozen;
      if (played) await this.clearTail(this.actorSprite(ev), this.anim(TAIL_HURRY_MS, TAIL_HURRY_MIN_MS));
      if (!this.running) return;
      // the actor holds its idle pose for its action's own tweens to take it
      // from, and breathes out once home after it (poseIdle); a READY is no
      // action of the hero's
      const actor = ev === "hero" ? undefined : this.actorSprite(ev);
      this.staged = actor;
      if (ev === "act") await this.heroAct(this.picked);
      else if (ev === "hero") await this.heroReady();
      else await this.othersTurn(ev);
      this.staged = undefined;
      if (actor) this.breatheOut(actor);
      // the foe ran (enemyMove "flee"), the hero ran or left: end() is under way
      if (!this.running) return;
      // a COUNTER that felled the foe needs the hero standing
      if (GameState.player.hp <= 0) return this.defeat();
      // a foe felled: the fight won, or a pack's one down and on (settleFoes)
      if (await this.settleFoes()) return this.victory();
      if (played) await this.settleStage();
      this.heroStaged = false;
      if (!this.running) return;
    }
  }

  // the fighter an event moves (runBattle): the hero's pick or READY, the
  // companion, a foe's gauge's foe
  private actorSprite(ev: AtbEvent): Phaser.GameObjects.Sprite | undefined {
    if (ev === "act" || ev === "hero") return this.playerSprite;
    if (ev === "companion") return this.companionSprite;
    return this.foes[FOE_ACTORS.indexOf(ev)]?.sprite;
  }

  // What the last actions set playing is done by `ms` from now: a hit's
  // sheet, a knock-back, a fighter walking home (and, for one fighter's,
  // tail). Waited out only by the opening blow (settleTails).
  private holdStage(ms: number): void {
    this.stageUntil = Math.max(this.stageUntil, this.time.now + ms);
  }

  // `tween` on `sprite` plays on after the action that set it off has handed
  // the stage on, `ms` long: the stage's (holdStage) and the fighter's own,
  // which its next move hurries to an end first (clearTail)
  private tail<T extends Phaser.Tweens.BaseTween>(sprite: Phaser.GameObjects.Sprite, tween: T, ms: number): T {
    this.holdStage(ms);
    const done = new Promise<void>((resolve) => {
      tween.once(Phaser.Tweens.Events.TWEEN_COMPLETE, () => resolve());
      tween.once(Phaser.Tweens.Events.TWEEN_STOP, () => resolve());
    });
    this.addTail(sprite, { until: this.time.now + ms, tween, done });
    return tween;
  }

  // ...and an effect on `sprite` whose end isn't known in ms (a weapon tech's
  // sheet on the foe, castSkill), until `done` settles: its next move waits
  // for it, TAIL_WAIT_MAX_MS at the most
  private tailUntil(sprite: Phaser.GameObjects.Sprite, done: Promise<unknown>): void {
    this.addTail(sprite, { until: this.time.now + TAIL_WAIT_MAX_MS, done: done.then(() => undefined) });
  }

  private addTail(sprite: Phaser.GameObjects.Sprite, t: Tail): void {
    // this battle's: one settling after the scene has started over (create)
    // can't touch the next battle's
    const tails = this.tails;
    tails.set(sprite, [...(tails.get(sprite) ?? []), t]);
    void t.done.then(() => {
      const left = (tails.get(sprite) ?? []).filter((o) => o !== t);
      if (left.length > 0) tails.set(sprite, left);
      else tails.delete(sprite);
    });
  }

  // `sprite`'s leftovers (tail) played out before its own next move starts
  // (runBattle, strikeIn's COUNTER, enemyLunge's second blow): each tween
  // hurried to end within `within` ms, or let run as it is with `within`
  // left out (the companion's second bite after its first one's walk home).
  // Resolves once they are done, or as they were due at the latest (a tween
  // destroyed with its scene never says so). Called without its promise
  // awaited, it only hurries them (a dash's target, home by the contact).
  private async clearTail(sprite: Phaser.GameObjects.Sprite | undefined, within?: number): Promise<void> {
    const list = sprite ? this.tails.get(sprite) : undefined;
    if (!list) return;
    const now = this.time.now;
    let due = 0;
    for (const t of list) {
      const left = t.until - now;
      if (left <= 0) continue;
      if (t.tween && within !== undefined && left > within) {
        t.tween.setTimeScale(t.tween.timeScale * (left / Math.max(1, within)));
        t.until = now + within;
      }
      due = Math.max(due, t.tween && within !== undefined ? Math.min(left, within) : left);
    }
    if (due <= 0) return;
    await Promise.race([Promise.all(list.map((t) => t.done)), this.wait(due + 2 * TWEEN_LAG_MS)]);
  }

  // Between two actions (runBattle): ACTION_REST_MS after the last one has
  // handed the stage on (its line's beat, as the freeze on its last blow
  // ends), what it left playing (holdStage, tail) going on under the next.
  // The clock runs on meanwhile, and a gauge that fills or a pick waits in
  // the queue as it does through an action.
  private settleStage(): Promise<void> {
    return this.wait(this.anim(ACTION_REST_MS, ACTION_REST_MIN_MS));
  }

  // ...and before the clock first runs (the opening blow, runBattle): all of
  // it played out (holdStage), then the rest
  private settleTails(): Promise<void> {
    return this.wait(Math.max(0, this.stageUntil - this.time.now) + this.anim(ACTION_REST_MS, ACTION_REST_MIN_MS));
  }

  // The scheduler's wait (runBattle): the next event at once if one is
  // queued, else when update() queues a gauge that filled or the menu a pick
  // (resolveAction); not while the help is up, which holds the stage as it
  // holds the clock (tickAtb wakes it again). `busy` is down from here until
  // an event is taken, and the event starts with the focus on the target (a
  // target picked during the action before took only the target, retarget).
  private nextAtbEvent(): Promise<AtbEvent> {
    return new Promise((resolve) => {
      const take = (): void => {
        if (this.help.open) return;
        const ev = this.atbQueue.shift();
        if (ev === undefined) return;
        this.atbWake = null;
        this.busy = true;
        this.foe = this.foes[this.target];
        resolve(ev);
      };
      this.busy = false;
      this.atbWake = take;
      take();
    });
  }

  // The hero's gauge full (READY): a thaw's no-PARRY over (it lasts to this
  // READY), the poison's tick, REGEN's heal and the first-time tips, then the
  // menu up until a pick, the clock running on meanwhile (Active), or the
  // pick queued before it acted on (openReady); or, frozen, the READY lost
  // (loseTurn). DEFEND holds on through it to the next action (heroAct).
  private async heroReady(): Promise<void> {
    this.thawing = false;
    if (this.poisonTurns > 0) await this.poisonTick();
    this.regenTick();
    await this.readyTips();
    if (this.frozen) return this.loseTurn();
    this.openReady();
  }

  // The hero's READY while a foe's or the companion's action has the stage
  // (tickAtb): the menu up at once, its first-time tips bubbles over the hero
  // as ever; the pick then waits for the stage at the queue's head
  // (resolveAction), as it did. Never over the hero's own action (heroStaged:
  // its gauge refills while it plays, and a move over 2s long would open the
  // menu on it), and a poisoned or frozen hero's READY, or one a freeze or a
  // poison catches while its tips are up, still waits for the stage
  // (heroReady: the tick's sheet and line, the thaw). Why (lead, 2026-11-27):
  // with a strike's beats ~1.1s long (WINDUP_MS and on) a READY that waited
  // in the queue waited out every action queued before it, and the player's
  // pick after that. A model of this scheduler (think 1s, steady state; foe
  // actions per hero action against sim-battle's, which counts no stage time)
  // had a lone foe or boss with the WOLF at 1.50 against 1.00 and five foes
  // with it at 2.72 against 1.67; opened here, 1.00 and 1.44, a lone foe
  // with none 1.00. Only four or five foes with no companion stay over the
  // sim's (2.00 against 1.60, 1.98 against 1.67 in the model, as at the 0.65s
  // actions before: 1.99 and 1.86), the hero's pick waiting out the foe on
  // the stage most of the time; in the game, 100s each, 1.78 and 1.74, which
  // their slower gauges make up for (pack.ts PACK_FILL_MULT). On the 2.4s
  // clock (atb.ts) with the actions overlapped (~0.83s a turn on the stage
  // with its rest) and a 0.3s pick, the model again (2026-11-28): a lone foe
  // with or without the WOLF 1.00 against 1.00, three foes with it 1.33-1.45
  // against 1.53, five with it 1.50 against 1.55, five with none 1.66
  // against 1.54. Beside the WOLF the stage sets the pace, a round of three
  // turns 2.6s where the gauges ask 2.45s, its packs' foes and WOLF waiting
  // 1-1.7s in the queue.
  private async readyAside(): Promise<void> {
    this.thawing = false;
    await this.readyTips();
    if (!this.running || this.decided) return;
    if (this.frozen || this.poisonTurns > 0) {
      this.atbQueue.push("hero");
      this.atbWake?.();
      return;
    }
    // REGEN here, once the READY is sure to open the menu: one a freeze or a
    // poison caught during its tips goes on to heroReady, which heals it
    // (it healed here too, twice a READY: attr-review, 2026-11-28)
    this.regenTick();
    this.openReady();
  }

  // The first-time tips a READY says, in their order (heroReady,
  // readyAside). A pick queued waits them out, a beat each (say), and goes
  // after: they tell of what the READY's menu shows (a full LIMIT, the foe's
  // >MOVE or CHG), once a save.
  private async readyTips(): Promise<void> {
    // what the gauges mean, before anything else the first menu explains
    await this.tip("atb");
    // ...and a pack's target, the first time there is more than one to pick
    await this.tip("target");
    // the full LIMIT gauge explained, the first time the menu comes up
    // with one (a gauge that filled on a fight's last blow is full at the
    // next fight's start: said at a round's end, most fights never did)
    await this.tip("limit");
    await this.tip("intent");
    await this.tip("charge");
    await this.tip("perfect");
  }

  // A frozen hero's READY lost, the turn-based "lose your next turn": the
  // gauge spent with nothing done, filling again through the thaw (no PARRY
  // until the next READY). It counts as the hero's action, as the lost turn
  // counted as one turn-based (and as sim-battle has it): DEFEND ends here as
  // in heroAct, and so does a pick queued for it (freezeHero drops it as the
  // ice takes the hero; here too, should one ever come in between).
  private async loseTurn(): Promise<void> {
    spendAtb(this.atb, "hero");
    this.dropReserve();
    this.defending = false;
    this.updateStatus();
    await this.thaw();
    // thawed, the menu lit again for a pick to queue (paintMenu)
    if (this.running && this.takesPress) this.unstowMenu();
  }

  // The hero's pick off the menu, its gauge spent as it starts (filling again
  // while the action plays, as the foe's does in othersTurn: the gauges
  // measure the time between starts, as sim-battle has them), then played
  // out. The ARENA can be left, not fled: the first ESC:QUIT only asks, back
  // to the menu with the gauge kept; the second ends the run with what it has
  // won (arena.ts), as the yard's C (a new foe) and its ESC end its bout. A
  // RUN that fails ("Can't escape!") has spent the gauge.
  private async heroAct(action: MenuAction): Promise<void> {
    if (action === "run" && this.arena && !this.leaveArmed) {
      this.leaveArmed = true;
      await this.say("Leave the ARENA? Prize so far is kept. ESC again.");
      this.menuOpen = true;
      this.renderMenu();
      return;
    }
    if (action !== "run") this.leaveArmed = false;
    if (action !== "foe" && !(action === "run" && (this.practice || this.arena))) spendAtb(this.atb, "hero");
    // DEFEND holds until here, the next action (or a READY lost frozen,
    // loseTurn; the ARENA's asking above is none), the wait on the menu at
    // the READY before it included. Ended at that READY it held only
    // HERO_FILL_MS (2s then) after the brace, and a boss's wound-up strike
    // that came later went through it: sim-battle, before
    // WARD, a Lv14 hero with the WOLF and its gear beat the GLACIER GOLEM in
    // 91% of fights turn-based; in ATB 17% with DEFEND ended at the READY,
    // 91% with it held to here. Held to the foe's next action instead, a
    // quick hand could DEFEND and FIGHT again before the blow came, braced
    // and striking both.
    this.defending = false;
    this.updateStatus();
    switch (action) {
      case "foe":
        return this.practiceFoe(this.practice!, 1);
      case "run": {
        if (this.practice) return this.exitPractice(this.practice);
        // the second ESC:QUIT, once the first has asked (above)
        if (this.arena) return this.quitArena(this.arena);
        this.resetCombo();
        if (Math.random() < 0.5 + GameState.perk("fleet")) {
          this.endAtb();
          Sfx.run();
          await Promise.all([this.runOff(), this.say("You escaped!")]);
          if (GameState.streak >= STREAK_MIN) {
            await this.say(`Win streak of ${GameState.streak} lost!`);
          }
          GameState.streak = 0;
          // stolen gold (or anything else gained this fight) is otherwise
          // unsaved on this path — victory()/defeat() both save, RUN didn't
          GameState.save();
          return this.end();
        }
        await this.say("Can't escape!");
        break;
      }
      case "fight":
        await this.playerAttack();
        break;
      case "magic":
        await this.castSpell(this.pendingSpell);
        break;
      case "skill":
        await this.castSkill(this.pendingSkill);
        break;
      case "potion":
        await this.usePotion();
        break;
      case "mPotion":
        await this.useMPotion();
        break;
      case "candy":
        await this.throwCandy();
        break;
      case "hiPotion":
        await this.useHiPotion();
        break;
      case "ether":
        await this.useEther();
        break;
      case "elixir":
        await this.useElixir();
        break;
      case "bomb":
        await this.throwBomb();
        break;
      case "steal":
        await this.attemptSteal();
        break;
      case "defend":
        await this.defend();
        break;
      case "limit":
        await this.limitBreak();
        break;
    }
  }

  // The companion's or a foe's gauge full: its action on the stage, a pack's
  // foe in focus for it (asFoe), its gauge spent as it starts (heroAct). The
  // hero's menu, if up, stays up through it, keys shown, taking a pick for
  // the moment it is done (resolveAction); a blow's press is the PARRY's
  // (onKey, timedInput). When a foe's hit the hero, the menu put away for
  // it hid the keys until it was done (user, 2026-11-27). After a foe's,
  // the menu is redrawn (a SAP took MP), or, the hero frozen in it, the
  // READY it was up for is lost (reopenMenu). Once a foe has fallen in it,
  // the menu waits for the scheduler to settle that (settleFoes, which may
  // end the fight).
  private async othersTurn(who: Exclude<AtbActor, "hero">): Promise<void> {
    const foe = who === "companion" ? undefined : this.foes[FOE_ACTORS.indexOf(who)];
    // out of the fight since its gauge filled: dropFoe takes its turn out of
    // the queue as it goes, and this is the guard if anything ever misses it
    if (foe && !standing(foe)) return;
    spendAtb(this.atb, who);
    if (foe) foe.actAt = this.time.now;
    if (!foe) await this.companionAttack();
    else await this.asFoe(foe, () => this.onTop(foe.sprite, () => this.foeTurn()));
    // a pose its action held it in (foePoses.ts) let go by the action, as its
    // body leaves the freeze (letGoOnMove), or here at the latest
    if (foe) this.letGoAfterTail(foe);
    if (!foe || !this.menuOpen || !this.running || GameState.player.hp <= 0) return;
    // none standing (the last one fled, the felled won: settleFoes, victory)
    // or one felled: the scheduler's to settle before any menu comes back
    if (!this.foes.some(standing) || this.foes.some((f) => f.enemy.curHp <= 0 && !f.down)) return;
    await this.reopenMenu();
  }

  // `sprite` drawn over the other fighters while `act` plays, then back in
  // its place in the list: a pack's back row foe lunged under the front row,
  // and any foe's front went under the hero it struck (the hero and its gear
  // are made after the foes). Over the gear, under the companion and all
  // that is made after it (the plates, the sheets, the numbers).
  private async onTop(sprite: Phaser.GameObjects.Sprite, act: () => Promise<void>): Promise<void> {
    const list = this.children;
    const next = list.getAt(list.getIndex(sprite) + 1);
    list.moveAbove(sprite, this.shieldOverlay);
    try {
      await act();
    } finally {
      if (sprite.active && next?.active) list.moveBelow(sprite, next);
    }
  }

  // The foe's action: its turn, a SWIFT elite's second, and one off WARD
  private async foeTurn(): Promise<void> {
    // a SWIFT elite (elite.ts) may act again: not out of a turn it lost
    // (stuck), nor to loose the strike it has just wound up
    const again = !this.foe.stuck && !this.foe.staggered && actsAgain(this.elite);
    await this.enemyTurn();
    if (again && this.running && !this.foe.charging && !this.foe.staggered && GameState.player.hp > 0 && this.enemy.curHp > 0) {
      // no line of its own (it was a key between the two blows): the tag
      // pops as it gathers itself (a row over where a move's ATK+ or DEF+
      // would, and from x 684: at 664 it shared 14px with the second blow's
      // PARRY!, which ends at 676), and its beat before the blow is the pause
      // (off its place: it is on its way back from the first blow, homeX)
      this.flashStatus("AGAIN!", ELITES.swift.color, this.homeX(this.enemySprite) - 180, this.enemySprite.y - 56, 8);
      await this.enemyTurn();
    }
    // the foe ran (enemyMove "flee"), or someone fell (the scheduler's to
    // settle: defeat, or victory to a COUNTER)
    if (!this.running || GameState.player.hp <= 0 || this.enemy.curHp <= 0) return;
    await this.tickWard();
  }

  // The list open over the menu put away, which list and its cursor kept,
  // and the menu dimmed (a freeze), or put away too with the fight decided
  // (endAtb)
  private stowMenu(): void {
    this.endRefusal();
    if (this.inItems) this.hideItems();
    if (this.inSkills) this.hideSkills();
    if (!this.decided) {
      this.renderMenu();
      return;
    }
    this.hideMenu();
    this.hintText.setText("");
  }

  // ...and back after it as it was, its greys redone (MP a SAP took); not
  // over the help, whose closing brings the menu back (onKey). A refusal up
  // stays through it to its REFUSE_MS: a foe's action ending, a READY or a
  // thaw redrew it away in 0-80ms, the reason never read (QA). Its shake ends.
  private unstowMenu(): void {
    if (this.help.open) return;
    const kept = this.refusal;
    this.refusal = null;
    if (this.inSkills) this.renderSkills();
    else if (this.inItems) this.renderItems();
    else this.renderMenu();
    if (kept?.line !== this.keysLine().line) {
      kept?.timer.remove();
      return;
    }
    kept.line.setText(kept.why).setColor(REFUSE_COLOR);
    this.refusal = kept;
  }

  // What stops the ATB clock (tickAtb) until the returned call lets go (once,
  // however often called): the intro and the opening blow (runBattle). The
  // help holds it by being open, the fight's end by `decided`.
  private holdClock(): () => void {
    // this battle's set: a hold let go after the scene has started over
    // (create) can't touch the next battle's
    const holds = this.clockHolds;
    const hold = {};
    holds.add(hold);
    return () => holds.delete(hold);
  }

  // The fight is decided (won, lost, fled, left, caught, the yard's next
  // foe): no menu, and the gauges go. The clock stops here (tickAtb reads
  // `decided`), and the scheduler is done and busy for good. Every line from
  // here waits for a key (decided, say): a plain line holds up nothing only
  // so a fight goes on, and an ARENA's "ARENA CLEARED! 1/1 bouts won!" and
  // "Prize: +45G" went by in 1.4s to the town, a fall's three lines likewise.
  private endAtb(): void {
    this.decided = true;
    this.menuOpen = false;
    // the menu or a list put away for good, the message box back: a pack
    // won as its last one fled (enemyFlee, settleFoes) came here with the
    // menu up, and an open ITEM or SKILL list hid the payout behind it
    this.stowMenu();
    this.inItems = false;
    this.inSkills = false;
    this.gauges.setVisible(false);
    this.plates?.setVisible(false);
  }

  // FIRST STRIKE: the blow before the fight's first turn. The hero's is a
  // FIGHT as any other (its PERFECT too), the foe's its plain blow (a PARRY
  // answers it): no move, no wind-up, nothing rolled for its turn. Its word
  // pops between the fighters (OPENING_WORD_Y); the fight's opening line
  // comes after.
  private async openingBlow(who: "hero" | "foe"): Promise<void> {
    if (who === "hero") {
      this.flashStatus("AMBUSH!", "#fde047", OPENING_AMBUSH_X, OPENING_WORD_Y, 8);
      return this.playerAttack();
    }
    this.flashStatus("OFF GUARD!", "#f87171", GAME_WIDTH / 2, OPENING_WORD_Y, 8);
    const { dmg, crit, note } = await this.enemyBlow();
    await this.say(crit ? `CRITICAL! ${this.enemy.name} strikes for ${dmg}!${note}` : `${this.enemy.name} attacks for ${dmg}!${note}`);
    this.restoreHeroTint();
  }

  // A first-time line, said once a save (GameState.seenTips, where the
  // fields' unlock tips are kept): what a PARRY is, before the first blow a
  // PARRY can meet (enemyLunge), and what a full LIMIT gauge is for, before
  // the first menu that has one; and what the foe's blinking tag is, before
  // the first menu under one. 52, 46 and 49 (">SNATCH", the longest) glyphs of a row's
  // 54 (touch: 42, 45, the same). Not in the yard, whose gauge is always full.
  // The CHG tag's answers, before the first menu under one (any foe's, a
  // pack's on its plate): 50 glyphs, 49 for a breath, which no PARRY meets
  // (bossStrike). PERFECT's FIGHT timing,
  // before the first menu of a later fight than PARRY's, and of one that has
  // said no other yet: the first fight already has PARRY's (and often the
  // foe's tag's), and its own hint, ANY KEY:PERFECT, has been up over
  // every FIGHT since; 51 glyphs (touch 47), in the battle help's words,
  // the MP a PERFECT gives back with them. The ATB gauges, at the first READY
  // (heroReady), before every other: 47 glyphs on either input, a pick
  // queued before the READY (reserve) and the foe's own gauge, why a menu
  // left up gets hit; and right after it, at a
  // pack's first READY, how to pick the target (`target`).
  private async tip(id: "atb" | "target" | "parry" | "limit" | "intent" | "react" | "charge" | "perfect"): Promise<void> {
    const seen = GameState.seenTips;
    if (!seen || seen.includes(id) || this.practice || !this.running || GameState.player.hp <= 0) return;
    // a pack's foe winding up, the target or not: its plate's CHG is the sign
    // the window can't give for one that isn't (chargeTag)
    const charging = this.foes.find((f) => standing(f) && f.charging);
    if (id === "target" && this.foes.filter(standing).length < 2) return;
    if (id === "limit" && !limitFull(this.limit)) return;
    if (id === "intent" && !this.foe.intent) return;
    if (id === "react" && !this.reacted) return;
    if (id === "charge" && !charging) return;
    if (id === "perfect" && (this.tipped || !seen.includes("parry"))) return;
    seen.push(id);
    this.tipped = true;
    if (id === "charge")
      return this.say(
        BREATHS[(charging ?? this.foe).enemy.name]
          ? "TIP: CHG: DEFEND halves the breath and hits back."
          : "TIP: CHG: DEFEND halves it; PARRY it and it reels.",
        true,
      );
    // A pack's first READY: picking another foe has no word on the screen
    // but the help's TARGET row (QA). 40 glyphs, touch 39.
    if (id === "target")
      return this.say(keyHint("TIP: T or a click picks the foe you hit.", "TIP: tap a foe to pick the one you hit."), true);
    if (id === "perfect")
      return this.say(
        keyHint("TIP: any key as the frame shuts gold: PERFECT, +MP.", "TIP: tap as the frame shuts gold: PERFECT, +MP."),
        true,
      );
    // 47 glyphs: a pick may come before the READY (reserve), and the foe's
    // own gauge is why a menu left up gets hit ("Each")
    if (id === "atb") return this.say("TIP: pick any time. Each acts as its bar fills.", true);
    // 52 glyphs
    if (id === "react") return this.say("TIP: BRN+ice, CHL+bolt, PSN+fire: a status reacts!", true);
    if (id === "intent") return this.say(`TIP: the blinking >${this.foe.intentMove?.name} is the foe's next move.`, true);
    await this.say(
      id === "parry"
        ? keyHint("TIP: press any key just as a blow lands to PARRY it.", "TIP: tap just as a blow lands to PARRY it.")
        : keyHint("LIMIT is full! L unleashes it now, or save it.", "LIMIT is full! Tap the gauge now, or save it."),
      true,
    );
  }

  // one foe action spent (foeTurn), whatever it did: WARD's turns are the
  // foe's
  private async tickWard(): Promise<void> {
    if (this.wardTurns === 0) return;
    this.wardTurns -= 1;
    if (this.wardTurns > 0) return;
    this.updateStatus();
    // a hero the last blow just felled goes straight to defeat() instead
    if (GameState.player.hp > 0) await this.say("Your WARD fades.");
  }

  private async playerAttack(): Promise<void> {
    // The blow's own place in the combo, counted in only as it lands (at the
    // contact): an EVADE's miss breaks the combo, as it does a spell's, and
    // a blow that met air no longer raised it (or COMBO MASTER's flag).
    const comboBonus = this.comboBonus(this.combo + 1);
    // a foe that can't move (stunned, webbed) takes it as a crit
    // the worn sword's nature (battleRules WEAPON_NATURE): HEAVY's share of
    // the DEF; the odds the hero's CRIT, KEEN's twice it
    const edge = edgeOf(GameState.equipped.weapon, this.attrs.crit);
    const roll = rollDamage(this.heroAtk(), edgedDef(this.enemy.def, edge), Math.random, edge.crit);
    const crit = roll.crit || this.foe.stuck !== null;
    const dmg = roll.crit || !this.foe.stuck ? roll.dmg : roll.dmg * CRIT_MULT;
    // QUICK: the fight's first FIGHT, whoever it is aimed by (a COUNTER, a first strike)
    const quick = !this.opened && edge.opener > 1;
    this.opened = true;
    let total = Math.max(1, Math.floor(dmg * (1 + comboBonus) * (quick ? edge.opener : 1)));
    // PERFECT: the wind-up held so the blow lands a run-up after FIGHT, the
    // reticle shut just before it; the swing's whoosh waits with it
    const dash = this.anim(WINDUP_MS, WINDUP_MIN_MS) + this.dashMs(this.meleeX() - (HERO_X - WINDUP_PX));
    const hold = Math.max(0, Phaser.Math.Between(...PERFECT_RUN_MS) - dash);
    const cue = this.strikeCue(hold + dash - PERFECT_GRACE_MS);
    // the blade lands this run-up after the pick (performance.now, as the
    // presses are timed), the dash taking up what the wind-up's and the
    // hold's frames let slip
    // (planned half a frame early: it lands on the first frame past it, half
    // a frame late on average, the reticle's shut 76-91ms before it at plan,
    // and a press 60ms before the shut was EARLY once in 5 at BATTLE SPEED 2)
    const contactAt = performance.now() + hold + dash - TWEEN_LAG_MS / 2;
    this.time.delayedCall(hold, () => Sfx.attack());
    this.cueKeys(() => keyHint("ANY KEY:PERFECT", "TAP:PERFECT", { table: "battle", pad: "Z:PERFECT" }));
    // a LATE window still open from the blow before (a COUNTER's, or a pick
    // that took the stage as the foe's blow's freeze ended) is left to run
    // out: a press in it is that blow's (timedInput), not this one's first
    this.timedPress = null;
    // the blow lands at the contact, the hero still out at the foe
    const onContact = (): void => {
      const press = this.timedPress;
      this.timedPress = undefined;
      this.cueKeys();
      cue.end();
      // an EVADE up: the blow meets air, timed or not
      if (this.dodged()) {
        this.resetCombo();
        line = this.say(`${this.enemy.name} slips aside: your blow misses!`);
        return;
      }
      this.addCombo();
      const now = performance.now();
      if (press != null && now - press <= PERFECT_WINDOW_MS) {
        // a crit's freeze (lunge) and the cut in gold (strikeIn, below)
        this.perfectHit = true;
        total = perfectDamage(total);
        if (!this.practice) GameState.feats.perfects += 1;
        Sfx.emit("perfect");
        this.glowBurst.setPosition(this.enemySprite.x, this.enemySprite.y);
        this.glowBurst.explode(12);
        this.timedNote("PERFECT!", true);
        this.mpBack();
      } else if (press != null) this.timedNote("EARLY", true);
      else {
        this.timedLate = now + PARRY_LATE_MS;
        this.timedStrike = true;
        this.timedLateX = this.timedX(true);
      }
      Sfx.strike();
      if (crit) Sfx.critical();
      this.enemy.curHp = Math.max(0, this.enemy.curHp - total);
      this.updateEnemyHp();
      // white through the freeze (lunge), then its own colours as it gives
      this.flashFoe(0xffffff);
      this.blowOn(this.enemySprite, this.perfectHit ? GOLD_CUT : CUT);
      if (crit) this.blowOn(this.enemySprite, CRIT);
      this.lightOn(
        this.enemySprite,
        crit || this.perfectHit ? HEAT_LIGHT : STEEL_LIGHT,
        crit ? 1 : PLAIN_LIGHT,
        crit ? "crack" : undefined,
      );
      shake(this.cameras.main, ...(crit ? SHAKE_CRIT : SHAKE_HIT));
      this.flashDamage(this.enemySprite.x, this.enemySprite.y, total, crit);
      this.recoil(this.enemySprite, 1, crit, this.hitStop(crit));
      this.struck(crit);
      // its line types from the contact on, while the hero walks home: after
      // the walk it was 160ms more of every FIGHT with nothing new to see
      const comboNote = comboBonus > 0 ? ` COMBO x${this.combo}!` : "";
      // The sword's nature says so when it does something, and only then
      // (a sword has one, so one note at most): HEAVY cutting through a
      // HARDEN, CRUST or ARMOR, QUICK's first blow, SEAR's burn as it takes
      // (FIRE's own, label and all). "CRITICAL HIT! You strike for 516!
      // COMBO x99! HEAVY!" is 50 glyphs of a row's 54.
      const sears = edge.burn > 0 && this.enemy.curHp > 0 && this.spellEffectCanLand("burn") && Math.random() < edge.burn;
      const nature = sears
        ? this.landSpellEffect("burn")
        : quick
          ? " QUICK!"
          : edge.defShare < 1 && this.foe.buff === "DEF+"
            ? " HEAVY!"
            : "";
      line = this.say(`${crit ? "CRITICAL HIT! " : ""}You strike for ${total}!${comboNote}${nature}`);
    };
    let line: Promise<void> | undefined;
    await this.lunge(crit, onContact, hold, cue.shut, contactAt);
    await line;
    this.restoreEnemyTint();
  }

  // A PERFECT's MP back (battleRules perfectMp), popped in the MP line's blue
  // under the PERFECT! label, right of its middle: "+5MP" is 96px, x 712..808
  // before a foe at 960, clear of a COUNTER! still fading to its left (to
  // 660) and of the hero out at the foe (from 816, a boss's from 784). The MP
  // figures blink white as they change. Nothing at full MP or in the yard
  // (refillHero keeps it full there).
  private mpBack(): void {
    const p = GameState.player;
    const mp = this.practice ? 0 : Math.min(perfectMp(p.maxMp), p.maxMp - p.mp);
    if (mp <= 0) return;
    p.mp += mp;
    this.updatePlayerStats();
    this.flashStatus(`+${mp}MP`, "#8ecbff", this.enemySprite.x - 200, this.playerSprite.y - 54, 6);
    this.playerMpText.setColor("#ffffff");
    this.time.delayedCall(250, () => this.playerMpText.setColor("#8ecbff"));
  }

  // A dash's ease over `px` of ground in `ms` (DASH_ACCEL, DASH_STEP_PX): as
  // much of a quadratic's gathering speed as keeps its quickest 60fps frame
  // under DASH_STEP_PX, none where even a steady pace is over it (BATTLE
  // SPEED 2's)
  private dashEase(px: number, ms: number): (t: number) => number {
    const k = Phaser.Math.Clamp((DASH_STEP_PX * ms) / ((1000 / 60) * Math.abs(px)) - 1, 0, DASH_ACCEL);
    return (t) => (1 - k) * t + k * t * t;
  }

  // A walk home's ms over `px` of ground at BATTLE SPEED: LUNGE_BACK_MS, or
  // HOME_MS_PER_PX a pixel when that is more (its Sine.easeInOut's quickest
  // frame 1.57x its average: a pack of five's far foe's 752px in 240ms went
  // 83px in one)
  private homeMs(px: number): number {
    return this.anim(Math.max(LUNGE_BACK_MS, Math.abs(px) * HOME_MS_PER_PX), LUNGE_BACK_MIN_MS);
  }

  // a dash's ms over `px` of ground at BATTLE SPEED (DASH_REF_PX, DASH_MAX_MS)
  private dashMs(px: number): number {
    return this.anim(Phaser.Math.Clamp((LUNGE_OUT_MS * Math.abs(px)) / DASH_REF_PX, LUNGE_OUT_MS, DASH_MAX_MS), LUNGE_OUT_MIN_MS);
  }

  // the freeze on contact (lunge, enemyLunge): a crit's longer
  private hitStop(crit: boolean): number {
    return crit ? this.anim(CRIT_STOP_MS, CRIT_STOP_MIN_MS) : this.anim(HIT_STOP_MS, HIT_STOP_MIN_MS);
  }

  // The foe in focus filled with `color` for HIT_FLASH_MS (a blow's flash, at
  // its contact), then back to its own colours (restoreEnemyTint: an enraged
  // one's red, a back row's shade); its own foe's, which a pack's may no
  // longer have in focus by then
  private flashFoe(color: number): void {
    const foe = this.foe;
    this.enemySprite.setTint(color).setTintMode(Phaser.TintModes.FILL);
    this.time.delayedCall(this.anim(HIT_FLASH_MS, HIT_FLASH_MIN_MS), () => this.withFoe(foe, () => this.restoreEnemyTint()));
  }

  // ...and the hero's, red as it is struck, then its own (restoreHeroTint)
  private flashHero(color = 0xff6666): void {
    this.setPlayerTint(color, true);
    this.time.delayedCall(this.anim(HIT_FLASH_MS, HIT_FLASH_MIN_MS), () => this.restoreHeroTint());
  }

  // The hero's body under a blow (enemyBlow, bossStrike, enemyBlast): thrown
  // back and squashed (HERO_FLINCH, a crit's or a heavy hit's
  // HERO_FLINCH_HEAVY) at once, held through the freeze on it (`stop`) and
  // the knock-back out, and upright again as the knock-back comes back;
  // braced (DEFEND, GUARD, BULWARK: blockOn), leaning into the blow instead
  // (HERO_BRACE). Its feet on the ground (posed), its breathing held
  // meanwhile and given back after unless it froze (freezeHero, thaw). The
  // hero stood straight under every blow, only pushed along the ground.
  private heroFlinch(heavy: boolean, braced: boolean, stop: number): void {
    const hero = this.playerSprite;
    this.settleFlinch();
    this.heroIdle?.pause();
    const stand = { y: hero.y, feet: footingOf(this, battleSource(hero.texture.key)).feet };
    const [angle, shape] = this.sheetHero ? REST_SHAPE : braced ? HERO_BRACE : heavy ? HERO_FLINCH_HEAVY : HERO_FLINCH;
    const into = this.anim(FLINCH_IN_MS, FLINCH_IN_MIN_MS);
    const held = Math.max(0, stop + this.anim(RECOIL_OUT_MS, RECOIL_OUT_MIN_MS) - into);
    const back = this.anim(RECOIL_BACK_MS, RECOIL_BACK_MIN_MS);
    // sunk under it and up again braced; knocked down by a heavy blow, getting
    // up as the knock-back comes back; else thrown back and swaying upright
    const out = (into + held) / (into + held + back);
    const cells: HeroCells = braced
      ? [
          [out * 0.6, "coil"],
          [out, HERO_CROUCH],
          [out + (1 - out) * 0.5, "dip2"],
          [1, "dip"],
        ]
      : heavy
        ? [
            [out, HERO_DOWN],
            [out + (1 - out) * 0.5, HERO_RISE],
            [out + (1 - out) * 0.75, "dip2"],
            [1, "dip"],
          ]
        : [
            [out * 0.5, HERO_HURT],
            [out + (1 - out) * 0.2, "flung"],
            [out + (1 - out) * 0.6, "steady"],
            [1, "steady2"],
          ];
    this.heroPlay(cells, into + held + back);
    const tween = this.tweens.chain({
      targets: hero,
      tweens: [
        { ...this.posed(angle, shape, stand, HERO_SCALE), duration: into, ease: "Quad.easeOut" },
        { ...this.posed(0, [1, 1], stand, HERO_SCALE), delay: held, duration: back, ease: "Sine.easeInOut" },
      ],
      onComplete: () => {
        if (this.flinch?.tween === tween) this.flinch = undefined;
        if (GameState.player.hp > 0) this.heroPose(null);
        if (!this.frozen) this.heroIdle?.resume();
      },
    });
    this.flinch = { y: stand.y, tween };
    this.tail(hero, tween, into + held + back);
  }

  // A flinch still playing as the hero's own move starts (a COUNTER right
  // after the blow): ended at once, the hero upright where it stood
  private settleFlinch(): void {
    if (!this.flinch) return;
    this.flinch.tween.stop();
    this.playerSprite.setAngle(0).setScale(HERO_SCALE).setY(this.flinch.y);
    if (GameState.player.hp > 0) this.heroPose(null);
    this.flinch = undefined;
    if (!this.frozen) this.heroIdle?.resume();
  }

  // the hero's own colours: iced over while frozen (freezeHero, thaw), else none
  private restoreHeroTint(): void {
    this.setPlayerTint(this.frozen ? FREEZE_TINT : undefined);
  }

  // A struck fighter's knock-back along the ground (dir 1 pushes it right),
  // `delay` ms on (the freeze on contact first): out RECOIL_OUT_MS, back
  // RECOIL_BACK_MS. Kept on the screen: a pack's far foe (x 1152, 64px to
  // its texture's edge) pushed a crit's 40px still ends 24px inside.
  private recoil(sprite: Phaser.GameObjects.Sprite, dir: 1 | -1, crit: boolean, delay = 0): void {
    const home = this.nudging.get(sprite)?.home ?? sprite.x;
    const half = sprite.displayWidth / 2;
    const to = Phaser.Math.Clamp(home + (crit ? CRIT_RECOIL_PX : RECOIL_PX) * dir, half, GAME_WIDTH - half);
    this.nudge(sprite, to - home, [RECOIL_OUT_MS, RECOIL_OUT_MIN_MS], [RECOIL_BACK_MS, RECOIL_BACK_MIN_MS], delay);
    // under the foot it is driven onto, the back one
    const ground = this.groundOf(sprite);
    if (ground !== null)
      this.time.delayedCall(delay, () => sprite.active && this.dust(home + dir * (sprite.displayWidth / 4), ground, sprite));
  }

  // Dust kicked up off the ground at (x, groundY), drawn behind `under`: as a
  // dash sets off (strikeIn, enemyLunge) and under the foot a knock-back
  // drives (recoil). Not off a flier, nothing to kick. No holdStage: nothing
  // waits for it.
  private dust(x: number, groundY: number, under: Phaser.GameObjects.Sprite): void {
    const puff = playOwn(this, DUST, x, groundY, { scale: BLOW_CELL, left: under !== this.playerSprite }).setTint(this.dustTint);
    puff.anims.timeScale = DUST_MS / this.anim(DUST_MS, DUST_MIN_MS);
    this.children.moveBelow(puff, under);
  }

  // where a fighter's feet are on the ground (dust), or null for a flier's
  private groundOf(sprite: Phaser.GameObjects.Sprite): number | null {
    if (sprite === this.playerSprite) return GROUND_Y;
    const f = this.foes.find((o) => o.sprite === sprite);
    return f && !f.enemy.flying ? f.groundY : null;
  }

  // `dx` along x in `out` ms and back in `back` (each [ms, floor] at BATTLE
  // SPEED), `delay` ms on. x only, so the breathing and a boss's pulse keep
  // their own. A second nudge before the first is home restarts from the
  // same home, so quick hits (a double slash) never leave the sprite
  // displaced. It plays on under the next action (tail).
  private nudge(sprite: Phaser.GameObjects.Sprite, dx: number, out: [number, number], back = out, delay = 0): void {
    const held = this.nudging.get(sprite);
    // stop(), not remove(): a TweenChain's remove(tween) takes one of its own
    // tweens out, and called bare it threw (Phaser 4.2.1)
    held?.tween.stop();
    const home = held?.home ?? sprite.x;
    const [outMs, backMs] = [this.anim(...out), this.anim(...back)];
    const tween = this.tweens.chain({
      targets: sprite,
      tweens: [
        { x: home + dx, duration: outMs, delay, ease: "Quad.easeOut" },
        { x: home, duration: backMs, ease: "Sine.easeInOut" },
      ],
      onComplete: () => {
        sprite.x = home;
        this.nudging.delete(sprite);
      },
    });
    this.nudging.set(sprite, { home, tween });
    this.tail(sprite, tween, delay + outMs + backMs);
  }

  private canCast(spell: Spell): boolean {
    if (GameState.player.mp < grownCost(spell, GameState.player.level)) return false;
    return !(spell.kind === "heal" && this.hpFull());
  }

  // full HP only blocks a heal when there's no poison left to cure with it
  private hpFull(): boolean {
    return GameState.player.hp >= GameState.effMaxHp() && this.poisonTurns === 0;
  }

  // every HP-restoring action (HEAL, POTION, HI-POTION, ELIXIR) also cures
  // poison; returns the suffix for that action's message
  private curePoison(): string {
    if (this.poisonTurns === 0) return "";
    this.poisonTurns = 0;
    this.updateStatus();
    return " Poison cured!";
  }

  private async castSpell(spell: Spell): Promise<void> {
    // an attack spell settles the combo when it lands (CHAIN, below)
    if (spell.kind !== "attack") this.resetCombo();
    if (spell.kind === "ward") Sfx.ward();
    else if (spell.ultimate) Sfx.nova();
    else Sfx.magic();
    GameState.player.mp -= grownCost(spell, GameState.player.level);
    this.updatePlayerStats();
    if (spell.kind === "heal") {
      const healed = Math.min(GameState.effMaxHp() - GameState.player.hp, spell.power);
      GameState.player.hp += healed;
      this.updatePlayerStats();
      // the sheet in place of the glow burst, as long as that burst lived
      this.statusOn(this.playerSprite, "heal", 500);
      if (healed > 0) this.flashHeal(this.playerSprite.x, this.playerSprite.y, healed);
      await this.say(`${spell.name} restores ${healed} HP!${this.curePoison()}`);
      return;
    }
    if (spell.kind === "ward") {
      const refreshed = this.wardTurns > 0;
      this.wardTurns = WARD_TURNS;
      this.updateStatus();
      this.statusOn(this.playerSprite, "ward", 500);
      this.flashStatus("WARD", "#93c5fd");
      await this.say(refreshed ? `WARD renewed for ${WARD_TURNS} turns!` : `A WARD halves damage for ${WARD_TURNS} turns!`);
      return;
    }
    const { dmg: rolled, weak } = spellRoll(spell, this.enemy.weakness, GameState.player.level);
    const effect = this.rollEffect(spell.effect, weak);
    // an ALL spell's rest (NOVA's), struck as the target is, under blasts of
    // their own (castNova) or the spell's burst
    const splash = this.splashFoes(spell);
    // the hero gathers the spell (castPose: drawn back, the hand's glow in its
    // colour) and thrusts as it lets go, then stands back up as it lands:
    // the shot flew out of a hero that never moved
    this.glowBurst.setPosition(this.playerSprite.x + SHOT_START_X, this.playerSprite.y - 20).setParticleTint(spell.color);
    this.glowBurst.explode(10);
    await this.castPose();
    if (spell.ultimate)
      await this.castNova(
        spell,
        splash.map((s) => s.f.sprite),
      );
    else await this.castProjectile(spell);
    this.glowBurst.setParticleTint(0xffffff);
    this.poseRest();
    const burst = spell.ultimate ? undefined : (SPELL_FX[spell.name] ?? SPELL_FX.NOVA)[1];
    // the foes beside the target struck in a wave out from it (splashWave)
    const wave = this.splashWave(splash, (s) =>
      this.splashHit(
        s,
        true,
        spell.color,
        () => ({ dmg: spellRoll(spell, this.enemy.weakness, GameState.player.level).dmg, crit: false }),
        burst,
      ),
    );
    if (this.dodged()) {
      this.resetCombo();
      await wave;
      await this.say(`${spell.name}! ${this.enemy.name} slips aside: a miss!${this.settleSplash(splash)}`);
      return;
    }
    const reaction = this.react(spell.element);
    const dmg = Math.round(rolled * reaction.mult) + reaction.extra;
    this.enemy.curHp = Math.max(0, this.enemy.curHp - dmg);
    this.updateEnemyHp();
    this.flashFoe(spell.color);
    this.flashDamage(this.enemySprite.x, this.enemySprite.y, dmg);
    // knocked back as a blow knocks it, once the burst's first frames are in
    // (a weakness's as far as a crit's)
    this.recoil(this.enemySprite, 1, weak, this.hitStop(weak));
    this.struck(weak);
    // CHAIN (battleRules COMBO_PCT): a weakness hit is one more in the combo
    if (weak) this.addCombo();
    else this.resetCombo();
    // WEAK FINISH (drops.ts): the weakness hit that fells the foe betters the
    // odds of its material
    this.foe.weakFinish = weak && this.enemy.curHp <= 0;
    if (weak) {
      Sfx.critical();
      shake(this.cameras.main, 120, 0.01);
    }
    // worst case "WEAKNESS! BOLT hits for 99! SHATTER! STUN! CHAIN x99!", 53
    // glyphs; NOVA's (no element) "NOVA! 999 damage! 4 more take 1998!" 36
    const tail = reaction.tail + (effect && this.enemy.curHp > 0 ? this.landSpellEffect(effect) : "");
    const chain = weak && this.enemy.curHp > 0 && this.combo >= 2 ? ` CHAIN x${this.combo}!` : "";
    const finish = this.foe.weakFinish ? " WEAK FINISH!" : "";
    await wave;
    const more = this.settleSplash(splash);
    await this.say(`${weak ? `WEAKNESS! ${spell.name} hits for ${dmg}!` : `${spell.name}! ${dmg} damage!`}${more}${tail}${chain}${finish}`);
    this.restoreEnemyTint();
    await this.tip("react");
  }

  // A move off the SKILL list (battleRules SKILLS): its effects (skillFx.ts
  // for a blow, techFx.ts for a tech) call each hit as it lands, and the
  // hit's damage, number and flash go in then; a hit the foe is already down
  // for falls on nothing. A weapon tech dashes the hero up to the foe first
  // (meleeX), plays there and comes back. The side effect is rolled up front
  // from what could take now and lands after the last hit if the foe still
  // stands, as castSpell's does; CHAIN and WEAK FINISH as there, and a weapon
  // tech keeps the combo going as a FIGHT does. An ALL move (battleRules aoe)
  // strikes a pack's rest at each of the target's beats (splashHit), the
  // target down or not, their side effects after (settleSplash). Lines, at
  // most two message rows: "CRITICAL! WEAKNESS! FLAME PILLAR! 999 damage!
  // BURN! CHAIN x99!" is 64 glyphs, "WEAKNESS! CHAIN BOLT! 99+99+99 damage!
  // STUN! CHAIN x99!" 55, "WEAKNESS! FROST NOVA! 999 damage! 4 more take
  // 1998! MELT! ATK DN! CHAIN x99!" 77.
  private async castSkill(skill: Skill): Promise<void> {
    this.moveSfx(skill, "cast");
    // a multi-hit move's numbers run as one a foe (tallyDamage)
    this.tallies = skill.hits > 1 ? new Map() : null;
    GameState.player.mp -= this.skillCost(skill);
    this.updatePlayerStats();
    const weak = skill.element !== undefined && this.enemy.weakness === skill.element;
    const effect = this.rollEffect(skill.effect, weak);
    const splash = this.splashFoes(skill);
    const splashSheet = skill.style === "weapon" ? CUT : SPREADS.includes(skill.name) ? undefined : HIT;
    const dealt: number[] = [];
    let crit = false;
    let healed = 0;
    let blows = 0;
    let landed = 0;
    let over = false;
    let unflash: Phaser.Time.TimerEvent | undefined;
    let reaction: { mult: number; extra: number; tail: string } | undefined;
    let allLanded = (): void => {};
    const landed$ = new Promise<void>((done) => {
      allLanded = done;
    });
    const waves: Promise<void>[] = [];
    const land = (): void => {
      if (over || blows >= skill.hits) return;
      const i = blows++;
      const hit = landOnTarget(i);
      // the foes beside the target in a wave out from it (splashWave), the
      // blow's sound for them once, at the first that takes it, the target
      // down or slipping it
      let sounded = hit;
      waves.push(
        this.splashWave(splash, (s) => {
          const was = s.landed;
          this.splashHit(s, i === 0, skill.color, () => skillHit(skill, this.skillTarget()), splashSheet);
          if (!sounded && s.landed > was) {
            this.moveSfx(skill, "hit", i);
            sounded = true;
          }
        }),
      );
      if (blows >= skill.hits) allLanded();
    };
    // the target's hit i, if it lands
    const landOnTarget = (i: number): boolean => {
      if (this.enemy.curHp <= 0) return false;
      // an EVADE up takes the cast's first hit: "MISSILES! 0+9+9 damage!"
      if (i === 0 && this.dodged()) {
        dealt.push(0);
        return false;
      }
      const rolled = skillHit(skill, this.skillTarget());
      // a reaction goes off as the first hit lands, its multiplier on every
      // hit of the cast and what it adds on that first one
      reaction ??= this.react(skill.element);
      const hit = { ...rolled, dmg: Math.round(rolled.dmg * reaction.mult) + (i === 0 ? reaction.extra : 0) };
      this.enemy.curHp = Math.max(0, this.enemy.curHp - hit.dmg);
      dealt.push(hit.dmg);
      landed += 1;
      crit ||= hit.crit;
      this.moveSfx(skill, "hit", i, hit.crit);
      if (skill.style === "weapon") this.meleeHit(hit.crit);
      // the first hit on a weakness rings and shakes as a weakness spell does
      if (hit.weak && i === 0) {
        Sfx.critical();
        shake(this.cameras.main, 120, 0.01);
      }
      unflash?.remove();
      this.enemySprite.setTint(skill.color).setTintMode(Phaser.TintModes.FILL);
      unflash = this.time.delayedCall(this.anim(HIT_FLASH_MS, HIT_FLASH_MIN_MS), () => this.restoreEnemyTint());
      if (this.tallies) this.tallyDamage(this.foe, this.enemySprite.x, this.enemySprite.y, hit.dmg, hit.crit, 10);
      else this.flashDamage(this.enemySprite.x, this.enemySprite.y, hit.dmg, hit.crit);
      this.updateEnemyHp();
      if (skill.drain) {
        const back = Math.min(GameState.effMaxHp() - GameState.player.hp, Math.ceil(hit.dmg * skill.drain));
        GameState.player.hp += back;
        healed += back;
        if (back > 0) this.flashHeal(this.playerSprite.x, this.playerSprite.y, back);
        this.updatePlayerStats();
      }
      this.struck(hit.crit);
      return true;
    };
    const melee = skill.style === "weapon";
    if (melee) await this.strikeIn();
    else await this.castPose();
    const stage: SkillStage = {
      hero: this.playerSprite,
      foe: this.enemySprite,
      foeScale: this.enemyBaseScale,
      groundY: this.foe.groundY,
      foeFeetY: this.foe.feetY,
      anim: (ms) => this.anim(ms),
      splash: splash.map((s) => ({ sprite: s.f.sprite, groundY: s.f.groundY })),
    };
    const play = Promise.race([
      skill.style === "blow" ? playSkill(this, skill.name, stage, land) : playTech(this, skill.name, stage, land),
      this.wait(this.anim(SKILL_FX_TIMEOUT_MS)),
    ]);
    // A weapon tech's hero walks home TECH_TAIL_MS after its last blow, a
    // cast's hero a blow's freeze after its last hit, and the move hands the
    // stage on then: the sheet's tail plays out on the foe under the next
    // action, the foe's own move waiting it out (tailUntil). Held to the
    // sheet's end, DOUBLE SLASH stood at the foe 20 frames after its second
    // cut (critic, 2026-11-27), and every move held the stage to its last
    // frame.
    const after = melee ? this.anim(TECH_TAIL_MS, TECH_TAIL_MIN_MS) : this.hitStop(false);
    await Promise.race([play, landed$.then(() => this.wait(after))]);
    this.tailUntil(this.enemySprite, play);
    // whatever the effects didn't land, so the damage is always dealt
    while (blows < skill.hits) land();
    over = true;
    this.poseRest();
    unflash?.remove();
    this.restoreEnemyTint();
    const down = this.enemy.curHp <= 0;
    await Promise.all(waves);
    // the target's total popped out large to end it, a crit's at the most
    const tally = this.tallies?.get(this.foe);
    if (tally && this.heldNumbers.has(tally.held))
      this.rePop(tally.held, tally.crit ? `${tally.total}!` : String(tally.total), tally.crit ? "#ff5555" : "#ffdd44", POPUP_CRIT_POP);
    this.tallies = null;
    const more = this.settleSplash(splash);
    // An EVADE that took the cast whole (a one-hit move) is a miss, as a
    // spell's is: no combo, CHAIN or side effect (EMP's STUN went on "EMP! 0
    // damage!"). A multi-hit move loses only its first and goes on as usual.
    // Only a BAT or a FIRE IMP evades: "FIRE TORNADO! FIRE IMP slips aside:
    // a miss!" is 43 glyphs, an ALL move's rest still struck "SPEAR SWEEP! FIRE
    // IMP slips aside: a miss! 4 more take 1998!" 60.
    if (landed === 0) {
      this.resetCombo();
      await this.say(`${skill.name}! ${this.enemy.name} slips aside: a miss!${more}`);
      return;
    }
    if (weak || melee) this.addCombo();
    else this.resetCombo();
    this.foe.weakFinish = weak && down;
    const tail = (reaction?.tail ?? "") + (effect && !down ? this.landSkillEffect(effect) : "");
    const chain = weak && !down && this.combo >= 2 ? ` CHAIN x${this.combo}!` : "";
    const combo = melee && !down && this.combo >= 2 ? ` COMBO x${this.combo}!` : "";
    const finish = this.foe.weakFinish ? " WEAK FINISH!" : "";
    const drained = healed > 0 ? ` +${healed} HP` : "";
    const head = `${crit ? "CRITICAL! " : ""}${weak ? "WEAKNESS! " : ""}${skill.name}!`;
    await this.say(`${head} ${dealt.join("+")} damage!${more}${drained}${tail}${chain}${combo}${finish}`);
    this.restoreEnemyTint();
    this.updateEnemyHp();
    await this.tip("react");
  }

  // A move's sounds, all in this one place: its own (skillSfx.ts) cast as it
  // starts, a weapon tech's as the dash sets off, and hit i as hit i lands;
  // a crit rings FIGHT's on top
  private moveSfx(skill: Skill, at: "cast" | "hit", i = 0, crit = false): void {
    playSkillSfx(skill.name, at, i);
    if (at === "hit" && crit) Sfx.critical();
  }

  // what a move's hit is thrown at (skillHit): the hero's ATK and sword (a
  // weapon tech's crit the hero's CRIT, KEEN's twice it), and the foe in focus
  private skillTarget(): SkillTarget {
    return {
      atk: this.heroAtk(),
      def: this.enemy.def,
      level: GameState.player.level,
      weakness: this.enemy.weakness,
      flying: this.enemy.flying,
      edge: edgeOf(GameState.equipped.weapon, this.attrs.crit),
    };
  }

  // A cast's side effect, rolled up front: one that could take on the foe in
  // focus (spellEffectCanLand), at its odds, x2 on a weakness; or none
  private rollEffect<K extends SkillEffect>(fx: { kind: K; chance: number } | undefined, weak: boolean): K | null {
    return fx && this.spellEffectCanLand(fx.kind) && Math.random() < fx.chance * (weak ? SPELL_EFFECT_WEAK_MULT : 1) ? fx.kind : null;
  }

  // An ALL move's rest (battleRules splashes): every foe but the target
  // still standing, QUAKE's no flier, each with its side effect rolled now
  // on it as the target's is; none for any other move or a lone foe
  private splashFoes(move: Skill | Spell): Splash[] {
    const x = this.enemySprite.x;
    return (
      this.foes
        .filter((f) => f !== this.foe && standing(f) && splashes(move, f.enemy))
        // the wave's order (splashWave): out from the target along the row,
        // whichever row each stands in (front row first, the wave ran x 936,
        // 1152, 828, 1044, back and forth: critic, 2026-11-27)
        .sort((a, b) => Math.abs(a.sprite.x - x) - Math.abs(b.sprite.x - x))
        .map((f) => {
          const weak = move.element !== undefined && f.enemy.weakness === move.element;
          return { f, weak, effect: this.withFoe(f, () => this.rollEffect(move.effect, weak)), dealt: 0, landed: 0 };
        })
    );
  }

  // An ALL move's hits on the foes beside its target (splashFoes' order: out
  // from the target along the row), SPLASH_WAVE_MS apart, the first
  // with the target's: a wave rolling out, where at once the row flashed
  // and gave as one and their sounds piled up (critic, 2026-11-27). Felled
  // so, they go down one by one in that order (struck). Resolves once the
  // last has been struck.
  private splashWave(splash: Splash[], hit: (s: Splash) => void): Promise<void> {
    const step = this.anim(SPLASH_WAVE_MS, SPLASH_WAVE_MIN_MS);
    let last = 0;
    splash.forEach((s, rank) => {
      if (rank === 0) hit(s);
      else this.time.delayedCall(rank * step, () => hit(s));
      last = rank * step;
    });
    return last > 0 ? this.wait(last) : Promise.resolve();
  }

  // One hit of an ALL move on a foe beside its target, as the target's lands
  // (castSkill, castSpell): `roll`, a roll of its own with that foe in focus,
  // at AOE_SPLASH (splashDamage), its EVADE taking the cast's `first` hit
  // ("MISS" over it); a flash in the move's colour, `sheet` (a hit's: none
  // where the move's own plays round it, SPREADS), a crit's sheet, its
  // number (SPLASH_POP_SIZE) and a knock-back, its HP to its plate and the
  // LIMIT gauge (updateEnemyHp). Nothing on one already down.
  private splashHit(s: Splash, first: boolean, color: number, roll: () => { dmg: number; crit: boolean }, sheet?: OwnFx | string): void {
    this.withFoe(s.f, () => {
      if (this.enemy.curHp <= 0 || (first && this.dodged())) return;
      const { dmg: rolled, crit } = roll();
      const dmg = splashDamage(rolled);
      this.enemy.curHp = Math.max(0, this.enemy.curHp - dmg);
      s.dealt += dmg;
      s.landed += 1;
      const sprite = this.enemySprite;
      sprite.setTint(color).setTintMode(Phaser.TintModes.FILL);
      this.time.delayedCall(this.anim(HIT_FLASH_MS, HIT_FLASH_MIN_MS), () => this.withFoe(s.f, () => this.restoreEnemyTint()));
      if (crit) this.blowOn(sprite, CRIT);
      else if (typeof sheet === "string") this.fxOn(sprite, sheet, HIT_FX_MS, HIT_FX_MIN_MS);
      else if (sheet) this.blowOn(sprite, sheet);
      if (this.tallies) this.tallyDamage(s.f, sprite.x, sprite.y, dmg, crit, SPLASH_POP_SIZE);
      else this.flashDamage(sprite.x, sprite.y, dmg, crit, SPLASH_POP_SIZE);
      this.recoil(sprite, 1, crit);
      this.updateEnemyHp();
      this.struck(crit);
    });
  }

  // An ALL move's rest once its hits are in: the side effect each rolled,
  // on one it struck that still stands (its label over it; the line is the
  // target's), and WEAK FINISH on one a weakness hit felled. Returns the
  // line's note, " 2 more take 40!" (all it dealt them), "" with none struck.
  private settleSplash(splash: Splash[]): string {
    const struck = splash.filter((s) => s.landed > 0);
    for (const s of struck)
      this.withFoe(s.f, () => {
        s.f.weakFinish = s.weak && this.enemy.curHp <= 0;
        if (s.effect && this.enemy.curHp > 0) this.landSkillEffect(s.effect);
      });
    return struck.length > 0 ? ` ${struck.length} more take ${struck.reduce((n, s) => n + s.dealt, 0)}!` : "";
  }

  // where the hero stands to strike the foe: a step off its near side (x-80
  // for a 128px foe, as FIGHT always went), a boss's or giant's 192px body
  // too, which the old x-80 put the hero inside of
  private meleeX(): number {
    return this.homeX(this.enemySprite) - this.enemySprite.displayWidth / 2 - 16;
  }

  // Where a fighter stands at rest (create): what a dash aims at and a walk
  // home ends on. The next action takes the stage as the freeze on the last
  // blow ends (runBattle), and a knock-back, a walk home or a reel may still
  // have its target elsewhere as it aims (tail): aimed at the target's x, the
  // hero's FIGHT picked as a foe walked home ran to where it had been.
  private homeX(sprite: Phaser.GameObjects.Sprite): number {
    if (sprite === this.playerSprite) return HERO_X;
    if (sprite === this.companionSprite) return COMPANION_X;
    const f = this.foes.find((o) => o.sprite === sprite);
    return f ? FOE_XS[this.foes.length][f.slot] : sprite.x;
  }

  // A weapon tech's dash is FIGHT's lunge in two halves with the tech's
  // effects between: strikeIn out, poseRest home.
  // draw back into a crouch and raise the weapon, then dash out to the foe
  // stretched and leaning in, the weapon swung down with afterimages, and
  // `onContact` (if given) as it connects
  private async strikeIn(onContact?: () => void, hold = 0, onShut?: () => void, contactAt?: number): Promise<void> {
    const hero = this.playerSprite;
    // its own leftovers hurried to an end first (a COUNTER's: the flinch and
    // the knock-back of the blow it answers; runBattle has done so for a
    // pick), so the wind-up starts at rest and no two tweens drive the hero.
    // The hold (contactAt) takes up the time.
    await this.clearTail(hero, this.anim(TAIL_HURRY_MS, TAIL_HURRY_MIN_MS));
    this.settleFlinch();
    // set by this blow's own contact if it is a PERFECT (playerAttack)
    this.perfectHit = false;
    const hasWeapon = this.armed;
    const trail = this.ghostTrail(hero);
    const weaponTrail = this.ghostTrail(this.weaponOverlay, 0.5);
    const startX = HERO_X;
    if (hasWeapon) {
      // raised from where it is: down at rest (its walk home's tween done
      // above), or lifted a little at the READY (poseIdle). Set to 0 first,
      // as it was, the READY's lift dropped for a frame before the raise.
      this.tweens.add({
        targets: this.weaponOverlay,
        angle: WEAPON_UP,
        duration: this.anim(WINDUP_MS, WINDUP_MIN_MS),
        ease: "Sine.easeOut",
      });
    }
    this.heroPlay(HERO_WIND_UP, this.anim(WINDUP_MS, WINDUP_MIN_MS));
    await this.tweenPromise(
      hero,
      { x: startX - WINDUP_PX, angle: this.lean(LEAN_BACK), ...this.squash(CROUCH) },
      this.anim(WINDUP_MS, WINDUP_MIN_MS),
    );
    const to = this.meleeX();
    const planned = this.dashMs(to - hero.x);
    // `contactAt` (FIGHT's PERFECT): landing then. The frames the wind-up
    // ended on (30-50ms piled up, the reticle shut early by as much) come off
    // the hold, its own frame's lag off the dash: taken off the dash at a
    // floor of half LUNGE_OUT_MIN_MS, at BATTLE SPEED 2 it crossed in 4-5
    // frames, 162px in one (critic, 2026-11-27).
    const held = contactAt === undefined ? hold : Math.max(0, contactAt - performance.now() - planned - 2 * TWEEN_LAG_MS);
    // the foe at its place by the contact, should its walk home or its
    // knock-back (tail) still be on (it is done well before, as a rule)
    void this.clearTail(this.enemySprite, held + planned - 2 * TWEEN_LAG_MS);
    // FIGHT holds the pose here, the blade up (playerAttack's PERFECT)
    if (held >= HERO_COIL_MIN_MS) this.heroPlay(HERO_COIL, HERO_COIL_MS);
    if (held > 0) await this.wait(held);
    const dash = contactAt === undefined ? planned : Math.max(LUNGE_OUT_MIN_MS, contactAt - performance.now() - TWEEN_LAG_MS);
    if (hasWeapon) {
      this.tweens.add({ targets: this.weaponOverlay, angle: WEAPON_DOWN, duration: dash, ease: "Sine.easeIn" });
    }
    // its target keeps the breath's picture it has till the contact (syncPose)
    const struck = this.foe;
    struck.incoming = true;
    // off the back foot
    this.dust(hero.x - DUST_KICK_PX, GROUND_Y, hero);
    // gathering speed into the blow (dashEase): slowest where the eye picks
    // the hero up, quickest as it lands
    await this.tweenPromise(
      hero,
      { x: to, angle: this.lean(LEAN_FWD), ...this.squash(STRETCH), ease: this.dashEase(to - hero.x, dash) },
      dash,
      (tween) => {
        this.heroPose(this.heroDash(tween.elapsed, tween.duration));
        trail();
        if (hasWeapon) weaponTrail();
        // PERFECT's reticle shuts on this dash's clock (strikeCue)
        if (onShut && tween.duration - tween.elapsed <= PERFECT_GRACE_MS) {
          onShut();
          onShut = undefined;
        }
      },
    );
    onShut?.();
    struck.incoming = false;
    this.heroStrikes(HERO_BLOW);
    // the blow first (a PERFECT is told then), then the blade's sweep in its colour
    onContact?.();
    if (hasWeapon) this.slashArc(this.perfectHit ? PERFECT_GOLD : 0xffffff);
  }

  // back to the stance: at home, upright, at scale, the weapon down, on its
  // own under the next action (tail): FIGHT's walk home was 240ms of the
  // stage's 1.16s a FIGHT held it, with nothing new on it
  private poseRest(): void {
    const hero = this.playerSprite;
    // a cast's thrust still going (castPose: a move's hit can land inside
    // its 220ms, the move now handing the stage on a freeze after it) gives
    // way where it is, or its end values snapped over the walk home's
    for (const t of this.thrust.splice(0)) t.stop();
    const back = this.homeMs(HERO_X - hero.x);
    // (its hand thrown back by a cast's shot, with no blow to carry through;
    // at BATTLE SPEED 2 a fifth of the way is a frame)
    const follow = !this.heroBlow ? "recoil" : this.heroBlow === HERO_BLOW ? "follow" : "follow2";
    this.heroPlay([[Math.max(0.2, HERO_FOLLOW_MIN_MS / back), follow], ...HERO_HOME], back);
    this.heroBlow = null;
    if (this.armed) {
      this.tail(hero, this.tweens.add({ targets: this.weaponOverlay, angle: 0, duration: back, ease: "Sine.easeOut" }), back);
    }
    this.tail(
      hero,
      this.tweens.add({
        targets: hero,
        x: HERO_X,
        angle: 0,
        scaleX: HERO_SCALE,
        scaleY: HERO_SCALE,
        duration: back,
        ease: "Sine.easeInOut",
        onComplete: () => this.heroPose(null),
      }),
      back,
    );
  }

  // a blow-style skill's cast: the hero draws back into a crouch with the
  // weapon up, then thrusts forward as the effects begin (rest: poseRest)
  private async castPose(): Promise<void> {
    this.settleFlinch();
    const hero = this.playerSprite;
    const hasWeapon = this.armed;
    if (hasWeapon) {
      // from where it is, as strikeIn's: the READY's lift (poseIdle) too
      this.tweens.add({
        targets: this.weaponOverlay,
        angle: WEAPON_UP,
        duration: this.anim(WINDUP_MS, WINDUP_MIN_MS),
        ease: "Sine.easeOut",
      });
    }
    this.heroPlay(HERO_WIND_UP, this.anim(WINDUP_MS, WINDUP_MIN_MS));
    await this.tweenPromise(
      hero,
      { x: HERO_X - WINDUP_PX / 2, angle: this.lean(LEAN_BACK), ...this.squash(CROUCH) },
      this.anim(WINDUP_MS, WINDUP_MIN_MS),
    );
    this.heroPlay(HERO_CAST, this.anim(LUNGE_OUT_MS, LUNGE_OUT_MIN_MS));
    if (hasWeapon) {
      this.thrust.push(
        this.tweens.add({
          targets: this.weaponOverlay,
          angle: WEAPON_DOWN / 2,
          duration: this.anim(LUNGE_OUT_MS, LUNGE_OUT_MIN_MS),
          ease: "Sine.easeIn",
        }),
      );
    }
    this.thrust.push(
      this.tweens.add({
        targets: hero,
        x: hero.x + WINDUP_PX,
        angle: this.lean(LEAN_FWD),
        ...this.squash(STRETCH),
        duration: this.anim(LUNGE_OUT_MS, LUNGE_OUT_MIN_MS),
        ease: "Quad.easeOut",
      }),
    );
  }

  // the sheet hero's frame `ms` into a dash of `all`: its run, then its blow
  // on its way (HERO_SWING_*), a run's frame that would show for a frame or
  // two before it left out
  private heroDash(ms: number, all: number): string {
    const drawn = (name: string): boolean => this.textures.exists(poseTexture(SHEET_HERO, name));
    const swings = drawn("swing2") ? 2 : drawn("swing") ? 1 : 0;
    const [least, share] = swings > 1 ? [HERO_SWINGS_MIN_MS, HERO_SWINGS_SHARE] : [HERO_SWING_MIN_MS, HERO_SWING_SHARE];
    const run = swings ? all - Math.max(least, all * share) : all;
    if (ms >= run) return swings > 1 && ms >= (run + all) / 2 ? "swing2" : "swing";
    const last = Math.max(0, Math.floor((run - HERO_RUN_LAST_MS) / HERO_RUN_FRAME_MS));
    return `run${Math.min(last, Math.floor(ms / HERO_RUN_FRAME_MS)) % HERO_RUN_FRAMES}`;
  }

  // the sheet hero in a blow as it lands (HERO_BLOW, HERO_BLOW_HARD)
  private heroStrikes(blow: string): void {
    this.heroPose(blow);
    this.heroBlow = blow;
  }

  // one more blow of a weapon tech landing: the blade whips through again
  // and the hero jabs in, the foe knocked back
  private meleeHit(crit: boolean): void {
    this.heroStrikes(this.heroBlow === HERO_BLOW ? HERO_BLOW_HARD : HERO_BLOW);
    if (this.armed) {
      this.weaponOverlay.setAngle(-50);
      this.tweens.add({ targets: this.weaponOverlay, angle: WEAPON_DOWN, duration: this.anim(70), ease: "Sine.easeIn" });
      this.slashArc();
    }
    this.nudge(this.playerSprite, 14, [60, 40]);
    this.recoil(this.enemySprite, 1, crit);
  }

  // the blade's sweep across the foe's near side, white (a PERFECT's gold),
  // gone in 200ms (120 at the least: at 80, BATTLE SPEED 2's half of 160, it
  // was 5 frames)
  private slashArc(color = 0xffffff): void {
    const g = this.add.graphics().setDepth(5);
    const [x, y] = [this.enemySprite.x - this.enemySprite.displayWidth / 2, this.enemySprite.y];
    g.lineStyle(10, color, 0.9);
    g.beginPath();
    g.arc(x - 20, y, 96, -1.1, 0.9, false);
    g.strokePath();
    this.tweens.add({ targets: g, alpha: 0, duration: this.anim(200, 120), onComplete: () => g.destroy() });
  }

  // a skill's side effect landed: THORNS' poison here (VENOM STING's dot, in
  // the purple its ticks fill the foe with, enemyDotTick), the rest as a
  // spell's
  private landSkillEffect(kind: SkillEffect): string {
    if (kind !== "poison") return this.landSpellEffect(kind);
    this.foe.dot = { label: "PSN", turns: COMPANION_DOT_TURNS };
    this.updateEnemyStatus();
    Sfx.poison();
    this.enemySprite.setTint(PSN_TINT).setTintMode(Phaser.TintModes.FILL);
    this.statusOn(this.enemySprite, "poison", STATUS_FX_MS, STATUS_POP_MIN_MS);
    this.flashStatus("PSN", DOT_COLOR.PSN, this.enemySprite.x - 200, this.enemySprite.y);
    return " POISON!";
  }

  // CHL on the foe: its ATK down until the fight ends or a SHATTER spends it
  private chill(): void {
    const before = this.enemy.atk;
    this.foe.chilled = true;
    this.enemy.atk = Math.max(1, Math.round(before * COMPANION_CHILL_MULT));
    this.foe.chillLost = before - this.enemy.atk;
  }

  // The reaction (battleRules REACTIONS) a cast of `element` sets off on the
  // foe as it lands, its status spent here: what the cast's damage is
  // multiplied by, what is added to it, and " MELT!" for its line. Its name
  // pops over the status labels' spot (landSpellEffect), which the cast's own
  // side effect may fill the same moment.
  private react(element: Spell["element"]): { mult: number; extra: number; tail: string } {
    const kind = reactionOf(element, { dot: this.foe.dot?.label ?? null, chilled: this.foe.chilled });
    if (!kind) return { mult: 1, extra: 0, tail: "" };
    const tick = Math.max(1, Math.round(this.enemy.hp * COMPANION_DOT_PCT));
    const { mult, extra } = reactionDamage(kind, tick, this.foe.dot?.turns ?? 0);
    if (kind === "shatter") {
      this.foe.chilled = false;
      this.enemy.atk += this.foe.chillLost;
      this.foe.chillLost = 0;
      Sfx.freeze();
      this.fxOn(this.enemySprite, "fx-ice", HIT_FX_MS, HIT_FX_MIN_MS);
    } else {
      if (kind === "detonate") Sfx.poison();
      else Sfx.spark();
      this.foe.dot = null;
      this.fxOn(this.enemySprite, "fx-fire", HIT_FX_MS, HIT_FX_MIN_MS);
    }
    this.updateEnemyStatus();
    Sfx.critical();
    shake(this.cameras.main, 140, 0.01);
    const { name, color } = REACTIONS[kind];
    // 48px left of the status labels' column: a one-hit blow tech can crit
    // (FLAME PILLAR, ICE SPIKES, METEOR), and its "1032!" is 280px about the
    // foe, from x 860; "DETONATE!" (288px) ended at 904 and now ends at 856
    this.flashStatus(`${name}!`, color, this.enemySprite.x - 248, this.enemySprite.y - 56, 8);
    this.reacted = true;
    if (!this.practice) GameState.feats.reactions += 1;
    return { mult, extra, tail: ` ${name}!` };
  }

  // the companion skills' own "would it do anything" rules (see
  // companionSkillUseful), plus BURN_PROOF / CHILL_PROOF; THORNS' poison is
  // VENOM STING's
  private spellEffectCanLand(kind: SkillEffect): boolean {
    const name = this.enemy.name;
    if (kind === "burn") return this.foe.dot === null && !BURN_PROOF.includes(name);
    if (kind === "poison") return this.foe.dot === null;
    if (kind === "chill") return !this.foe.chilled && !CHILL_PROOF.includes(name);
    return !this.foe.stuck && !this.enemy.boss && !this.enemy.giant;
  }

  // Applies a landed side effect; returns the tail for the spell's message.
  // Its label pops beside the foe, on the hero's side: over the sprite it
  // would vanish into the hit flash (the spell's own colour, which is also
  // the label's), and above it is the damage number's lane. "STUN" is 160px
  // wide, so x-200 ends at 840, clear of even a boss's 192px sprite (864).
  private landSpellEffect(kind: SpellEffect): string {
    const x = this.enemySprite.x - 200;
    const y = this.enemySprite.y;
    if (kind === "burn") {
      this.foe.dot = { label: "BRN", turns: COMPANION_DOT_TURNS };
      this.updateEnemyStatus();
      Sfx.spark();
      this.statusOn(this.enemySprite, "burn", STATUS_FX_MS, STATUS_POP_MIN_MS);
      this.flashStatus("BRN", DOT_COLOR.BRN, x, y);
      return " BURN!";
    }
    if (kind === "chill") {
      this.chill();
      this.updateEnemyStatus();
      Sfx.freeze();
      this.statusOn(this.enemySprite, "chill", STATUS_FX_MS, STATUS_POP_MIN_MS);
      this.flashStatus("CHL", "#67e8f9", x, y);
      return " ATK DN!";
    }
    this.foe.stuck = "shock";
    Sfx.shock();
    this.statusOn(this.enemySprite, "shock", STATUS_FX_MS, STATUS_POP_MIN_MS);
    this.showStun();
    this.flashStatus("STUN", "#fde047", x, y);
    return " STUN!";
  }

  private async usePotion(): Promise<void> {
    this.resetCombo();
    Sfx.buy();
    GameState.inventory.potion -= 1;
    const healed = Math.min(GameState.effMaxHp() - GameState.player.hp, POTION_HP);
    GameState.player.hp += healed;
    this.updatePlayerStats();
    this.ringOn("fx-restore-hp");
    if (healed > 0) this.flashHeal(this.playerSprite.x, this.playerSprite.y, healed);
    await this.say(`Potion heals ${healed} HP!${this.curePoison()}`);
  }

  private async useMPotion(): Promise<void> {
    this.resetCombo();
    Sfx.buy();
    GameState.inventory.mPotion -= 1;
    const restored = Math.min(GameState.player.maxMp - GameState.player.mp, MPOTION_MP);
    GameState.player.mp += restored;
    this.updatePlayerStats();
    this.ringOn("fx-restore-mp");
    await this.say(`Magic restores ${restored} MP!`);
  }

  private async useHiPotion(): Promise<void> {
    this.resetCombo();
    Sfx.buy();
    GameState.inventory.hiPotion -= 1;
    const healed = Math.min(GameState.effMaxHp() - GameState.player.hp, HI_POTION_HP);
    GameState.player.hp += healed;
    this.updatePlayerStats();
    this.ringOn("fx-restore-hp");
    if (healed > 0) this.flashHeal(this.playerSprite.x, this.playerSprite.y, healed);
    await this.say(`Hi-Potion heals ${healed} HP!${this.curePoison()}`);
  }

  private async useEther(): Promise<void> {
    this.resetCombo();
    Sfx.buy();
    GameState.inventory.ether -= 1;
    const restored = Math.min(GameState.player.maxMp - GameState.player.mp, ETHER_MP);
    GameState.player.mp += restored;
    this.updatePlayerStats();
    this.ringOn("fx-restore-mp");
    await this.say(`Ether restores ${restored} MP!`);
  }

  private async useElixir(): Promise<void> {
    this.resetCombo();
    Sfx.buy();
    GameState.inventory.elixir -= 1;
    const hpBefore = GameState.player.hp;
    GameState.player.hp = GameState.effMaxHp();
    GameState.player.mp = GameState.player.maxMp;
    this.updatePlayerStats();
    this.ringOn("fx-restore-all");
    const healed = GameState.effMaxHp() - hpBefore;
    if (healed > 0) this.flashHeal(this.playerSprite.x, this.playerSprite.y, healed);
    await this.say(`Elixir fully restores HP and MP!${this.curePoison()}`);
  }

  private async throwBomb(): Promise<void> {
    this.resetCombo();
    GameState.inventory.bomb -= 1;
    await this.lobBomb();
    Sfx.hit();
    playFx(this, "fx-bomb", this.enemySprite.x, this.foe.groundY, this.anim(BOMB_FX_MS));
    this.holdStage(this.anim(BOMB_FX_MS));
    shake(this.cameras.main, 220, 0.014);
    const dmg = BOMB_DAMAGE;
    this.enemy.curHp = Math.max(0, this.enemy.curHp - dmg);
    this.updateEnemyHp();
    this.flashFoe(0xffa500);
    this.flashDamage(this.enemySprite.x, this.enemySprite.y, dmg);
    this.struck(false);
    await this.say(`BOOM! ${dmg} damage!`);
    this.restoreEnemyTint();
  }

  // The BOMB, its own icon, lobbed from the hero's hand in an arc to the
  // foe's feet, turning over once; it blows where it lands (fx.ts fx-bomb).
  // Its bottom row on the ground line: 14 of the icon's 16 cells, 24px under
  // its middle.
  private async lobBomb(): Promise<void> {
    const [fromX, fromY] = [this.playerSprite.x + SHOT_START_X, this.playerSprite.y - 20];
    // to the foe's place: it may still be walking home (homeX), and is there
    // by the time it lands
    const [toX, toY] = [this.homeX(this.enemySprite), this.foe.groundY - 24];
    void this.clearTail(this.enemySprite, this.anim(BOMB_LOB_MS) - 2 * TWEEN_LAG_MS);
    const bomb = this.add.image(fromX, fromY, "icon-bomb");
    await new Promise<void>((resolve) => {
      this.tweens.addCounter({
        from: 0,
        to: 1,
        duration: this.anim(BOMB_LOB_MS),
        onUpdate: (tw) => {
          const p = tw.getValue() ?? 0;
          const y = Phaser.Math.Linear(fromY, toY, p) - Math.sin(Math.PI * p) * BOMB_HOP;
          bomb.setPosition(Phaser.Math.Linear(fromX, toX, p), y).setRotation(p * Math.PI * 2);
        },
        onComplete: () => resolve(),
      });
    });
    bomb.destroy();
  }

  private async throwCandy(): Promise<void> {
    this.resetCombo();
    Sfx.capture();
    GameState.inventory.candy -= 1;
    // the foe's walk home from its blow, the companion's from its bite, done
    // first (tail): the catch draws the one off from where it stands, the
    // head shake wiggles it there, and the other takes its texture
    const hurry = this.anim(TAIL_HURRY_MS, TAIL_HURRY_MIN_MS);
    await Promise.all([this.clearTail(this.enemySprite, hurry), this.clearTail(this.companionSprite, hurry)]);
    if (Math.random() < captureChance(this.enemy.curHp, this.enemy.hp)) {
      // caught, it is out of the fight: its tags go as it is drawn in, not
      // after the line that says so (victory)
      this.foe.gone = true;
      this.updateEnemyStatus();
      const name = this.enemy.name;
      GameState.caught.push(name);
      // a companion with bond to lose stays (KEEP_COMPANION_BOND). The
      // longest name, "You caught CURSED GOBLIN! It waits in your
      // bestiary.", is 52 of a row's 54 glyphs.
      const old = GameState.companion;
      const joins = !old || old === name || GameState.companionBondBonus(old) < KEEP_COMPANION_BOND;
      if (joins) GameState.companion = name;
      // decided: its line waits for a key (victory follows it)
      this.endAtb();
      await this.catchFx(joins);
      await this.say(joins ? `You caught ${name}! It joins your party!` : `You caught ${name}! It waits in your bestiary.`);
      Sfx.victory();
      return this.victory(true);
    }
    // the shake is awaited too: a Z mashed through the line would otherwise
    // start the foe's lunge from mid-shake, and the lunge returns to its start
    await Promise.all([this.headShake(), this.say("It broke free!")]);
  }

  // A catch: the foe glows candy pink and, shrinking, is drawn into the
  // companion's place, where it lands as the new companion (in place of any
  // old one, as GameState.companion now says) when it `joins`; otherwise it
  // goes out in the burst there and the companion stays as it was (a kept
  // one, KEEP_COMPANION_BOND). Its way (p) starts slow and
  // speeds up while its size shrinks fast and then slowly, and its 140px
  // hop (a flier's FLY_LIFT less, being up that much already) peaks late
  // (p * p), over the hero rather than under the foe's stat window: checked
  // in 0.001 steps for every catchable foe from its rest on the ground line
  // to its rest at COMPANION_SCALE, no opaque top edge rises above y 231 (the
  // TROLL KING's, 96px at 2x shrinking), 31px under the windows, and it
  // clears the hero's head (x 280..360, y 352..408) but for a brush of 12ms
  // at most (the SALAMANDER's), under a frame. BATTLE SPEED applies: 0.88s
  // at 1x.
  private async catchFx(joins: boolean): Promise<void> {
    const sprite = this.enemySprite;
    this.foe.idle?.stop();
    this.settleEnemyScale();
    this.restPose(this.foe);
    sprite.setTint(CANDY_PINK).setTintMode(Phaser.TintModes.FILL);
    this.catchBurst.explode(14, sprite.x, sprite.y);
    // lifted off the ground as it goes, so its shadow goes with the glow
    this.tweens.add({ targets: this.foe.stance, fade: 0, duration: this.anim(200) });
    const flying = !!this.enemy.flying;
    // where the companion it becomes stands: drawn from its field art (as
    // every companion is, petPicture), not the battle's "@hd" and its body
    const caught = this.petPicture(this.enemy.texture);
    const toY = this.restY(caught, COMPANION_SCALE, COMPANION_GROUND_Y, flying);
    const hop = 140 - (flying ? FLY_LIFT : 0);
    const { x: fromX, y: fromY, scale: fromScale } = sprite;
    let last = 0;
    await new Promise<void>((resolve) => {
      this.tweens.addCounter({
        from: 0,
        to: 1,
        duration: this.anim(700),
        onUpdate: (tw) => {
          const t = tw.getValue() ?? 0;
          const p = 1 - Math.cos((t * Math.PI) / 2);
          const x = Phaser.Math.Linear(fromX, COMPANION_X, p);
          const y = Phaser.Math.Linear(fromY, toY, p) - Math.sin(Math.PI * p * p) * hop;
          sprite.setPosition(x, y).setScale(Phaser.Math.Linear(fromScale, 0.5, Math.sin((t * Math.PI) / 2)));
          if (this.time.now - last < this.anim(40)) return;
          last = this.time.now;
          this.catchBurst.emitParticleAt(x, y, 1);
        },
        onComplete: () => resolve(),
      });
    });
    sprite.setVisible(false);
    this.catchBurst.explode(16, COMPANION_X, toY);
    if (!joins) return;
    // an old companion's breathing ran over its own texture's footing
    this.companionIdle?.stop();
    // (nor its blow's pictures: the fight is over)
    this.companionPoses = null;
    if (this.companionSprite) this.companionSprite.setTexture(caught);
    else this.companionSprite = this.add.sprite(COMPANION_X, toY, caught).setFlipX(true);
    this.companionSprite.setScale(COMPANION_SCALE);
    this.companionStance = this.stand(this.companionSprite, COMPANION_GROUND_Y, flying, this.companionStance);
    this.companionIdle = this.idleBob(this.companionSprite, 1200, 0, flying);
    this.companionSprite.setScale(0.5);
    await this.tweenPromise(this.companionSprite, { scale: COMPANION_SCALE, ease: "Back.easeOut" }, this.anim(180));
  }

  // The field picture a species stands in as a companion, facing left as the
  // foes do: its front, three quarters turned, or, where its map sheet draws
  // that square to the camera (monsterWalk.ts "sheet"), its side.
  private petPicture(texture: string): string {
    const side = `${texture}-side`;
    return walkArt(texture) === "sheet" && this.textures.exists(side) ? side : texture;
  }

  // "It broke free!": the foe shakes its head, a dying wiggle on x (the
  // breathing has y) that ends exactly where it stood
  private headShake(): Promise<void> {
    const sprite = this.enemySprite;
    const x = sprite.x;
    return new Promise((resolve) => {
      this.tweens.addCounter({
        from: 0,
        to: 1,
        duration: this.anim(360),
        onUpdate: (tw) => {
          const p = tw.getValue() ?? 0;
          sprite.setX(x + Math.sin(p * Math.PI * 4) * 8 * (1 - p));
        },
        onComplete: () => {
          sprite.setX(x);
          resolve();
        },
      });
    });
  }

  // The turn spent bracing for the enemy's hits until the hero next acts,
  // the wait on the menu included (guardHit, heroAct), which answers a
  // wind-up's CHG before WARD. It holds the combo where it is: a
  // brace is part of the bout's rhythm, FIGHT, FIGHT, brace, COUNTER, and
  // breaking the combo on it made answering a boss's CHG cost every FIGHT
  // after it up to 80% of its damage (alone, the fight ran longer for
  // defending well).
  private async defend(): Promise<void> {
    this.defending = true;
    this.updateStatus();
    Sfx.ward();
    this.flashStatus("DEFEND", "#e2e8f0");
    // no line: "You brace for the blow!" said what the pop does, for a key
    // every DEFEND (eight in a FLAME DRAKE fight). A beat for the pop to read.
    await this.wait(this.anim(DEFEND_MS));
  }

  // one chance per battle to lift bonus gold instead of fighting; costs the
  // turn the same as any other non-fight action (companion still attacks,
  // enemy still counters) whether it succeeds or not
  private async attemptSteal(): Promise<void> {
    this.resetCombo();
    if (this.enemy.boss) {
      Sfx.error();
      await this.say(`You can't steal from the ${this.enemy.name}!`);
      return;
    }
    if (this.foe.stolen) {
      Sfx.error();
      await this.say("There's nothing left to steal!");
      return;
    }
    if (Math.random() < STEAL_CHANCE) {
      const stolenGold = GameState.gainGold(Math.floor(this.enemy.gold * STEAL_GOLD_PCT));
      // only latch the once-per-battle flag if gold actually landed — at the
      // gold cap gainGold() clamps to 0, and the roll shouldn't be spent on
      // nothing (same MAX_GOLD edge the shop sell fix guards against)
      if (stolenGold > 0) this.foe.stolen = true;
      Sfx.pickup();
      this.coinBurst.setPosition(this.enemySprite.x, this.enemySprite.y);
      this.coinBurst.explode(8);
      await this.say(`You lift ${stolenGold} gold from the ${this.enemy.name}!`);
      return;
    }
    Sfx.error();
    await this.say("You failed to steal anything!");
  }

  // the caught monster fights alongside the hero: one strike (or its species
  // skill) each time its ATB gauge fills, scaled by its species attack plus
  // half the hero's level and its bond, times COMPANION_ATK_MULT
  private async companionAttack(): Promise<void> {
    const name = GameState.companion;
    const def = name ? Object.values(ENEMIES).find((e) => e.name === name) : undefined;
    if (!name || !def || !this.companionSprite) return;
    // one more round fought together — grows this companion's permanent
    // bond bonus (see GameState.companionBondBonus); this fires once per
    // action of its, so a long fight builds bond faster than a one-shot kill.
    // TAMER (perks.ts) doubles it: two a round can step over a tenth, but every
    // reading of it (BOND+n, PARTNER, the achievement) is an "at least".
    const wasPartner = GameState.isPartner(name);
    const partnerBonus = GameState.partnerBonus();
    // (not in the yard: its endless rounds would hand out PARTNERs)
    if (!this.practice) GameState.companionBond[name] = (GameState.companionBond[name] ?? 0) + 1 + GameState.perk("tamer");
    const bond = GameState.companionBondBonus(name);
    const atk = Math.round(companionAtk(def, GameState.player.level, bond) * (1 + GameState.perk("pack")));
    const skill = COMPANION_SKILLS[name];
    if (skill && this.companionSkillUseful(skill) && Math.random() < companionSkillChance(bond)) {
      await this.companionSkill(name, skill, atk);
    } else {
      Sfx.attack();
      let dmg = 0;
      let crit = false;
      await this.companionLunge(() => {
        ({ dmg, crit } = rollDamage(atk, this.enemy.def));
        this.companionHit(dmg, crit);
      });
      await this.say(crit ? `CRITICAL! ${name} helps for ${dmg}!` : `${name} attacks for ${dmg}!`);
    }
    if (!wasPartner && GameState.isPartner(name)) await this.announcePartner(name, GameState.partnerBonus() > partnerBonus);
  }

  // This round's strike took the bond to +5: the species is a PARTNER for
  // good (GameState.partnerBonus), said at the end of the companion's turn
  // so the strike plays out first. The second line only when it made an even
  // count, which is what raises the hero's ATK/DEF. "MAGMA SLIME IS NOW A
  // PARTNER!" (the longest catchable name) is 29 glyphs of a row's 36.
  private async announcePartner(name: string, raised: boolean): Promise<void> {
    Sfx.levelup();
    if (this.companionSprite) this.glowBurst.setPosition(this.companionSprite.x, this.companionSprite.y).explode(16);
    const line = `${name} IS NOW A PARTNER!`;
    await this.say(raised ? `${line}\nATK/DEF +1 (${GameState.partnerCount()} PARTNERS)` : line);
  }

  // Dash at the foe along the ground and back, its shadow along (update), in
  // the hero's beats (WINDUP_MS and on): a step back, the dash, onHit once at
  // its far end, the freeze, home. x only, one tween a beat: a yoyo that also
  // moved y (up to the foe, which then stood higher) fired its onYoyo per
  // property and the strike landed twice, two rolls of damage behind a
  // message that reported one. The breathing holds meanwhile, so the dash
  // keeps one height. It ends COMPANION_DASH_GAP short of the foe's middle.
  // At 130ms out, 50 held and 130 back it was over before the eye found it.
  // Resolved as the freeze ends, as FIGHT's lunge is: the walk home plays on
  // under the next action (tail), a DOUBLE BITE's second dash waiting for it.
  // It is in its blow's pictures (petPoses) by the beats a foe's is in its
  // poses (enemyLunge), and home in its own, from where its body leaves the
  // freeze (or, drawn in a recover, part of the way: foePoses blowCells).
  private async companionLunge(onHit: () => void): Promise<void> {
    const sprite = this.companionSprite;
    if (!sprite) return;
    await this.clearTail(sprite);
    this.companionIdle?.pause();
    const home = COMPANION_X;
    const poses = this.companionPoses;
    // not what it wears: a last tail cut short by a slow frame would leave it in a pose
    const stands = poses?.stands ?? sprite.texture.key;
    const wear = (key: string | null | undefined): void => {
      if (key && sprite.texture.key !== key) sprite.setTexture(key);
    };
    const wearAt = (cells: PetCells | undefined, p: number): void => wear(cells && cellAt(cells, p));
    wearAt(poses?.back, 0);
    await this.tweenPromise(sprite, { x: home - COMPANION_WINDUP_PX, ease: "Sine.easeOut" }, this.anim(WINDUP_MS, WINDUP_MIN_MS), (tween) =>
      wearAt(poses?.back, tween.elapsed / tween.duration),
    );
    // at the foe's place, which it may still be walking home to (homeX), and
    // is at by the contact
    const to = this.homeX(this.enemySprite) - COMPANION_DASH_GAP;
    const dash = this.dashMs(to - sprite.x);
    void this.clearTail(this.enemySprite, dash - 2 * TWEEN_LAG_MS);
    // as under the hero's blow (strikeIn), for one whose breath is drawn in
    // four: its next cell or its reel's end came 3 frames before the bite
    const struck = this.foe;
    if (struck.breath) struck.incoming = true;
    wearAt(poses?.dash, 0);
    const trail = this.ghostTrail(sprite);
    await this.tweenPromise(sprite, { x: to, ease: this.dashEase(to - sprite.x, dash) }, dash, (tween) => {
      wearAt(poses?.dash, tween.elapsed / tween.duration);
      trail();
    });
    struck.incoming = false;
    wear(poses?.contact);
    onHit();
    await this.wait(this.hitStop(false));
    const back = this.homeMs(home - sprite.x);
    const recover = poses?.home ?? [];
    const recovered = recover[recover.length - 1]?.[0] ?? 0;
    const left = sprite.x;
    this.tail(
      sprite,
      this.tweens.add({
        targets: sprite,
        x: home,
        duration: back,
        ease: "Sine.easeInOut",
        onUpdate: (tween) => {
          const d = tween.data[0] as Phaser.Tweens.TweenData;
          if (Math.abs(sprite.x - left) < POSE_MOVE_PX) return;
          const p = d.elapsed / d.duration;
          wear(p < recovered ? cellAt(recover, p) : stands);
        },
        onComplete: () => {
          wear(stands);
          this.companionIdle?.resume();
        },
      }),
      back,
    );
  }

  // `skillFx`: a skill's own sheet (skillFxOn) in place of HIT, a crit's
  // star still over it
  private companionHit(dmg: number, crit: boolean, tint?: number, skillFx?: () => void): void {
    Sfx.strike();
    if (crit) Sfx.critical();
    this.enemy.curHp = Math.max(0, this.enemy.curHp - dmg);
    skillFx?.();
    if (crit || !skillFx) this.blowOn(this.enemySprite, crit ? CRIT : HIT);
    this.lightOn(this.enemySprite, tint ?? HEAT_LIGHT, crit ? 0.9 : PLAIN_LIGHT, crit ? "crack" : undefined);
    // its flash, a skill's in its colour
    this.flashFoe(tint ?? 0xffffff);
    this.flashDamage(this.enemySprite.x, this.enemySprite.y, dmg, crit);
    // given back as a blow knocks it, after the freeze (companionLunge)
    this.recoil(this.enemySprite, 1, crit, this.hitStop(false));
    this.updateEnemyHp();
    this.struck(crit);
  }

  // A skill's own sheet on the foe (SKILL_FX), at the foe's scale (4px over
  // a boss: fx.ts COMPANION_SHEETS); `mirrored`, raked the other way
  private skillFxOn(fx: SkillFx, mirrored = false): void {
    const y = fx.ground ? this.foe.groundY : this.foe.feetY;
    const ms = this.anim(fx.ms);
    const drop = (dx: number): void => {
      const x = this.enemySprite.x + dx;
      const sprites = [playFx(this, fx.key, x, y, ms, this.enemyBaseScale, mirrored)];
      if (fx.back) {
        const back = playFx(this, fx.back, x, y, ms, this.enemyBaseScale, mirrored);
        this.children.moveBelow(back, this.enemySprite);
        sprites.push(back);
      }
      if (fx.fade) this.tweens.add({ targets: sprites, alpha: 0, delay: ms * (1 - fx.fade), duration: ms * fx.fade - 1 });
    };
    for (const [dx, delay] of fx.drops ?? [[0, 0]]) {
      if (delay > 0) this.time.delayedCall(this.anim(delay), () => drop(dx));
      else drop(dx);
      this.holdStage(this.anim(delay) + ms);
    }
    if (fx.jolt) shake(this.cameras.main, ...fx.jolt);
  }

  // FIREBALL: the FIRE IMP throws one from where it stands, with a hop
  // toward the foe, in place of a dash: FIRE's own shot at the imp's 2px
  // cell (COMPANION_SCALE). onHit as it lands (its burst, companionSkill).
  private async companionCast(onHit: () => void): Promise<void> {
    const sprite = this.companionSprite;
    if (!sprite) return;
    const foe = this.enemySprite;
    const [x, y] = [sprite.x + COMPANION_SHOT_X, sprite.y];
    // thrown in its blow's picture, worn for the whole hop: half of it is 3
    // frames at BATTLE SPEED 2
    const stands = this.companionPoses?.stands ?? sprite.texture.key;
    if (this.companionPoses) sprite.setTexture(this.companionPoses.contact);
    const hop = { targets: sprite, x: sprite.x + 16, duration: this.anim(90), yoyo: true, onComplete: () => sprite.setTexture(stands) };
    this.tail(sprite, this.tweens.add(hop), 2 * this.anim(90));
    // at the foe's place, which it may still be walking home to (homeX)
    const [toX, toY] = [this.homeX(foe), foe.y];
    const shot = loopFx(this, "fx-fireball", x, y, this.anim(30), COMPANION_SCALE).setRotation(Math.atan2(toY - y, toX - x));
    await this.tweenPromise(shot, { x: toX, y: toY }, this.anim(COMPANION_SHOT_MS));
    shot.destroy();
    shake(this.cameras.main, 100, 0.006);
    onHit();
  }

  // PILFER: three coins (fx.ts fx-coin) spin off the foe in arcs, a beat
  // apart, to the goblin's place as it dashes back, at its 2px cell
  // (COMPANION_SCALE). Each next one hops higher. The highest (PILFER_HOP +
  // 48), off the highest flier (the NIGHT WISP), has its top at y 181 at its
  // peak, between the windows (x 496..784, under the NIGHT/ARENA/ABYSS note
  // to y 116), and no higher than y 202 where it passes over one (their
  // bottom 200), off a coin's opaque texels frame by frame.
  private pilferCoins(): void {
    const goblin = this.companionSprite;
    if (!goblin) return;
    const [fromX, fromY] = [this.enemySprite.x, this.enemySprite.y];
    const [toX, toY] = [COMPANION_X, goblin.y];
    for (let i = 0; i < 3; i++) {
      const coin = loopFx(this, "fx-coin", fromX, fromY, this.anim(30), COMPANION_SCALE).setVisible(false);
      this.tweens.addCounter({
        from: 0,
        to: 1,
        delay: this.anim(i * PILFER_GAP_MS),
        duration: this.anim(PILFER_COIN_MS),
        onStart: () => coin.setVisible(true),
        onUpdate: (tw) => {
          const p = tw.getValue() ?? 0;
          coin.setPosition(
            Phaser.Math.Linear(fromX, toX, p),
            Phaser.Math.Linear(fromY, toY, p) - Math.sin(Math.PI * p) * (PILFER_HOP + i * 24),
          );
        },
        onComplete: () => coin.destroy(),
      });
    }
  }

  // a skill that can't do anything this round isn't rolled at all, so the
  // companion strikes normally instead of wasting its turn
  private companionSkillUseful(skill: CompanionSkill): boolean {
    switch (skill.kind) {
      case "heal":
        return GameState.player.hp < GameState.effMaxHp();
      case "pilfer":
        // no gold out of a repeatable gauntlet but the prize (see arena.ts)
        return !this.foe.pilfered && !this.arena && !this.practice;
      case "dot":
        return this.foe.dot === null;
      case "snare":
        return !this.foe.stuck && !this.enemy.boss && !this.enemy.giant;
      case "guard":
        return !this.guarded && this.wardTurns === 0;
      case "chill":
        return !this.foe.chilled;
      default:
        return true;
    }
  }

  // Messages stay within one 54-glyph line at worst: "SPIDER: WEB SNARE!
  // 999, foe stuck" (33), "FROST MOTH: CHILL! 999 dmg ATK DN" (33).
  private async companionSkill(name: string, skill: CompanionSkill, atk: number): Promise<void> {
    const head = `${name}: ${skill.name}!`;
    if (skill.kind === "heal") {
      const max = GameState.effMaxHp();
      const healed = Math.min(max - GameState.player.hp, Math.max(1, Math.round(max * COMPANION_HEAL_PCT)));
      GameState.player.hp += healed;
      Sfx.magic();
      this.ringOn("fx-restore-hp");
      this.flashHeal(this.playerSprite.x, this.playerSprite.y, healed);
      this.updatePlayerStats();
      await this.say(`${head} +${healed} HP`);
      return;
    }

    Sfx.attack();
    if (skill.kind === "double") {
      const bites: number[] = [];
      await this.companionLunge(() => {
        const { dmg, crit } = rollDamage(atk, this.enemy.def);
        bites.push(Math.max(1, Math.floor(dmg * COMPANION_DOUBLE_MULT)));
        this.companionHit(bites[0], crit, undefined, () => this.skillFxOn(SKILL_FX[skill.name]));
      });
      if (this.enemy.curHp > 0) {
        await this.companionLunge(() => {
          const { dmg, crit } = rollDamage(atk, this.enemy.def);
          bites.push(Math.max(1, Math.floor(dmg * COMPANION_DOUBLE_MULT)));
          // the second raked the other way
          this.companionHit(bites[1], crit, undefined, () => this.skillFxOn(SKILL_FX[skill.name], true));
        });
      }
      await this.say(`${head} ${bites.join("+")} dmg`);
      return;
    }

    const weak = skill.element !== undefined && this.enemy.weakness === skill.element;
    const tint =
      skill.element === "ice"
        ? 0x67e8f9
        : skill.element === "fire" || skill.dot === "BRN"
          ? 0xfb923c
          : skill.dot === "PSN"
            ? 0xc084fc
            : 0xffffff;
    let dmg = 0;
    const cast = skill.name === "FIREBALL";
    const skillFx = SKILL_FX[skill.name];
    // FIREBALL lands in FIRE's own burst, over a status sheet set off with it as a spell's is
    const hitFx = cast
      ? () => this.fxOn(this.enemySprite, "fx-fire", SPELL_BURST_MS, SPELL_BURST_MIN_MS).setDepth(SPELL_BURST_DEPTH)
      : skillFx && (() => this.skillFxOn(skillFx));
    const onHit = (): void => {
      const roll = rollDamage(atk, skill.pierce ? 0 : this.enemy.def);
      dmg = Math.max(1, Math.floor(roll.dmg * (skill.mult ?? 1) * (weak ? WEAKNESS_MULT : 1)));
      this.companionHit(dmg, roll.crit, tint, hitFx);
    };
    await (cast ? this.companionCast(onHit) : this.companionLunge(onHit));

    let tail = `${dmg} dmg`;
    if (skill.kind === "drain") {
      const healed = Math.min(GameState.effMaxHp() - GameState.player.hp, Math.ceil(dmg / 2));
      GameState.player.hp += healed;
      if (healed > 0) this.flashHeal(this.playerSprite.x, this.playerSprite.y, healed);
      this.updatePlayerStats();
      tail = `${dmg} dmg +${healed} HP`;
    } else if (skill.kind === "pilfer") {
      this.foe.pilfered = true;
      const gold = GameState.gainGold(Math.max(1, Math.round(this.enemy.gold * COMPANION_PILFER_PCT)));
      Sfx.pickup();
      this.pilferCoins();
      tail = `${dmg} dmg +${gold}G`;
    } else if (skill.kind === "dot" && skill.dot && this.enemy.curHp > 0) {
      this.foe.dot = { label: skill.dot, turns: COMPANION_DOT_TURNS };
      this.updateEnemyStatus();
      tail = `${dmg} dmg, ${skill.dot}`;
    } else if (skill.kind === "snare" && this.enemy.curHp > 0) {
      this.foe.stuck = "web";
      this.showStun();
      tail = `${dmg}, foe stuck`;
    } else if (skill.kind === "guard") {
      this.guarded = true;
      tail = `${dmg} dmg +GUARD`;
    } else if (skill.kind === "chill" && this.enemy.curHp > 0) {
      this.chill();
      this.updateEnemyStatus();
      // frosted over as ICE's CHL leaves it (landSpellEffect): CHILL never
      // ticks, so this is the one time the frost shows
      this.statusOn(this.enemySprite, "chill", STATUS_FX_MS, STATUS_POP_MIN_MS);
      tail = `${dmg} dmg ATK DN`;
    } else if (weak) {
      tail = `WEAK! ${dmg} dmg`;
    }
    await this.say(`${head} ${tail}`);
  }

  // start of the enemy's turn, the companion-skill twin of poisonTick(): it
  // can't take the last HP either, so a fight is still won by a blow
  private async enemyDotTick(): Promise<void> {
    const dot = this.foe.dot;
    if (!dot) return;
    dot.turns -= 1;
    const dmg = Math.min(Math.max(1, Math.round(this.enemy.hp * COMPANION_DOT_PCT)), this.enemy.curHp - 1);
    const word = dot.label === "PSN" ? "POISON" : "BURN";
    if (dmg > 0) {
      this.enemy.curHp -= dmg;
      if (dot.label === "PSN") Sfx.poison();
      else Sfx.spark();
      this.flashFoe(dot.label === "PSN" ? PSN_TINT : 0xfb923c);
      this.statusOn(this.enemySprite, dot.label === "PSN" ? "poison" : "burn", STATUS_FX_MS, STATUS_POP_MIN_MS);
      this.flashDamage(this.enemySprite.x, this.enemySprite.y, dmg);
      this.updateEnemyHp();
    }
    // The last tick and its wearing off on one line, where they were two and
    // a key each: "GLACIER GOLEM takes 999 poison! The poison wears off." is
    // 53 glyphs. No tick (the foe at 1 HP), only the wearing off.
    const over = dot.turns === 0;
    if (over) {
      this.foe.dot = null;
      this.updateEnemyStatus();
    }
    const tick = dmg > 0 ? `${this.enemy.name} takes ${dmg} ${word.toLowerCase()}!` : "";
    const worn = over ? (dmg > 0 ? ` The ${word.toLowerCase()} wears off.` : `${word} on ${this.enemy.name} wore off.`) : "";
    if (tick || worn) await this.say(tick + worn);
    this.restoreEnemyTint();
  }

  // the foe's turn, then what it will do with its next (the intent tag)
  private async enemyTurn(): Promise<void> {
    // ARMOR lasts so many of its turns, the one it went up in not counted
    const armored = this.foe.armor;
    await this.enemyAct();
    if (armored && this.foe.armor === armored && --armored.turns <= 0) {
      this.enemy.def -= armored.def;
      this.foe.armor = null;
      this.foe.buff = null;
      this.updateEnemyStatus();
    }
    // one a lost turn (web, shock) left unused stays up for the next
    if (this.running && !this.foe.intent && GameState.player.hp > 0 && this.enemy.curHp > 0) this.rollIntent();
  }

  // Whether the foe's next turn is its move, shown from now on. A practice
  // bout has no gold to take.
  private rollIntent(): void {
    const state = {
      moved: this.foe.moved,
      buffed: this.foe.buff !== null,
      snatched: this.foe.snatched > 0,
      gold: this.practice ? 0 : GameState.gold,
      immune: (status: EnemyMove["status"]) => (status === "poison" ? this.poisonTurns > 0 : this.frozen || this.freezeGrace > 0),
      mp: GameState.player.mp,
      field: !this.arena && !this.practice && !this.abyss && !this.keeperName && !nestFightOn(),
    };
    this.foe.moved = false;
    // a boss winding up has its CHG up: one warning at a time, and the mark
    // its HP has passed is announced after the strike
    this.foe.intentMove = this.foe.charging
      ? null
      : nextMove(this.enemy, state, { used: this.foe.movesUsed, curHp: this.enemy.curHp, hp: this.enemy.hp });
    this.foe.intent = this.foe.intentMove !== null;
    if (this.foe.intentMove?.at) this.foe.movesUsed += 1;
    // an announced move leaves the hero a turn to answer it (atb.ts announceAtb)
    if (this.foe.intent) announceAtb(this.atb, foeActor(this.foe.slot));
    this.updateEnemyStatus();
  }

  private async enemyAct(): Promise<void> {
    await this.enemyDotTick();
    // checked here rather than after each hit: whatever brought the boss low
    // (FIGHT, spell, bomb, companion), it snaps right before it next acts
    if ((this.enemy.boss || this.enemy.giant) && !this.foe.enraged && this.enemy.curHp <= this.enemy.hp * ENRAGE_HP_SHARE) {
      await this.enrage();
    }
    // SPIDER's web or BOLT's shock: this whole turn is lost (never on a boss
    // or giant). "CURSED GOBLIN is shocked stiff!" is 31 glyphs.
    if (this.foe.stuck) {
      const line = this.foe.stuck === "web" ? "is stuck in the web!" : "is shocked stiff!";
      this.foe.stuck = null;
      await this.say(`${this.enemy.name} ${line}`);
      // the stars stay round its head for the line that spends the turn
      // (and on, over a foe that is off balance too and loses the next)
      if (!this.foe.staggered) this.hideStun();
      return;
    }
    // ...as does a parried wind-up's strike (bossStrike); an announced move
    // keeps too. "GLACIER GOLEM is off balance!" would be 29 glyphs
    if (this.foe.staggered) {
      this.foe.staggered = false;
      await this.say(`${this.enemy.name} is off balance!`);
      this.hideStun();
      return;
    }
    // its announced move, an ordinary foe's in place of everything below (a
    // turn lost above keeps it for the next)
    const move = this.foe.intentMove;
    if (this.foe.intent && move) {
      this.foe.intent = false;
      this.foe.intentMove = null;
      this.foe.moved = true;
      this.updateEnemyStatus();
      // the turns since a thaw count through a move's turn as any other's
      // (a boss's move rides on its turn, which counts it below: counted here
      // too, GLACIER GOLEM's ARMOR turn spent two of the thaw's turns and its
      // next FROST BREATH froze the hero again)
      if (this.freezeGrace > 0 && !move.at) this.freezeGrace -= 1;
      await this.enemyMove(move);
      // a boss's is on top of its turn, not in place of it: in its place it
      // took the turn's blow or wind-up with it and the fight got easier
      // (KING SLIME Lv6 solo: 83% of max HP lost became 76%)
      if (!move.at || !this.running || GameState.player.hp <= 0 || this.enemy.curHp <= 0) return;
      // ...the turn's own going on from its rest: a blast's stand-up (foeRear,
      // tail) ran 240ms past its hit, and its line now hands on in 100
      // (LINE_BEAT_MS), under a wind-up's throb or a breath's rear-up
      await this.clearTail(this.enemySprite, this.anim(TAIL_HURRY_MS, TAIL_HURRY_MIN_MS));
    }
    // a wound-up strike lands before anything else this turn could; a fresh
    // wind-up only once the cooldown has run out (see BOSS_TELLS)
    const tell = BOSS_TELLS[this.enemy.name];
    if (tell && this.foe.charging) return this.bossStrike(tell);
    if (tell && this.foe.tellCooldown > 0) this.foe.tellCooldown -= 1;
    else if (tell && !this.frozen && Math.random() < (tell.chance ?? BOSS_TELL_CHANCE)) return this.bossTell(tell);
    const special = this.rollSpecial();
    if (this.freezeGrace > 0) this.freezeGrace -= 1;
    if (special === "regen") return this.regenerate();

    const { dmg, crit, parried, note } = await this.enemyBlow();
    await this.say(crit ? `CRITICAL! ${this.enemy.name} strikes for ${dmg}!${note}` : `${this.enemy.name} attacks for ${dmg}!${note}`);
    this.restoreHeroTint();
    // a parried blow carries no poison or freeze
    if (GameState.player.hp <= 0 || parried) return;

    if (special === "poison" || special === "freeze") await this.afflict(special);
  }

  // poison or freeze off a blow that landed
  private async afflict(special: "poison" | "freeze"): Promise<void> {
    // a resist accessory still takes the hit but stops the status, and says
    // so — otherwise the gear would look like it did nothing
    if (GameState.resists(special)) {
      await this.say(special === "poison" ? "ANTIDOTE CHARM blocks the poison!" : "EMBER RING blocks freezing!");
      return;
    }
    // ...and a MOON TEA (cooking.ts) shrugs off a share of what gets past
    if (this.meal && Math.random() < (this.meal.def.effect.resist ?? 0)) {
      await this.say(`The ${this.meal.def.name} wards off ${special === "poison" ? "poison" : "the frost"}!`);
      return;
    }
    if (special === "poison") {
      Sfx.poison();
      this.poisonTurns = POISON_TURNS;
      this.updateStatus();
      this.statusOn(this.playerSprite, "poison", STATUS_FX_MS, STATUS_POP_MIN_MS);
      this.flashStatus("PSN", "#c084fc");
      // what cures it is said the first time in a fight; after that the pop
      // and the tag are the news (a long fight poisons again and again)
      if (!this.poisonTold) await this.say("POISONED! HEAL or POTION cures it.");
      this.poisonTold = true;
    } else await this.freezeHero();
  }

  // One blow of the foe's on the hero, all but its line: the lunge (and its
  // PARRY), the damage at `mult` of the roll through WARD/GUARD/DEFEND, the
  // sparks (`club`: the TROLL KING's burst of dust instead) and the knock-back.
  private async enemyBlow(
    mult = 1,
    club = false,
    cap = Number.POSITIVE_INFINITY,
  ): Promise<{ dmg: number; crit: boolean; parried: boolean; note: string }> {
    const parried = await this.enemyLunge();
    // impact thud lands with the damage, not at the wind-up
    if (!parried) Sfx.hit();
    const hit = rollDamage(this.enemy.atk, this.heroDef());
    const crit = hit.crit;
    const guard = this.guardHit(Math.min(cap, mult === 1 ? hit.dmg : moveDamage(hit.dmg, mult)));
    const { note, braced } = guard;
    const dmg = parried ? parriedDamage(guard.dmg) : guard.dmg;
    if (crit && !parried) Sfx.critical();
    GameState.player.hp = Math.max(0, GameState.player.hp - dmg);
    this.updatePlayerStats();
    if (parried) this.parryClash();
    else {
      this.flashHero();
      if (club && !crit) {
        playFx(this, CLUB_FX, this.playerSprite.x, GROUND_Y, this.anim(450), this.enemyBaseScale, true);
        this.holdStage(this.anim(450));
      } else this.blowOn(this.playerSprite, crit ? CRIT : HIT);
      this.lightOn(this.playerSprite, HEAT_LIGHT, crit ? 1 : PLAIN_LIGHT, crit ? "crack" : undefined);
      if (braced) this.blockOn();
      this.heroFlinch(crit, braced, this.hitStop(false));
      shake(this.cameras.main, ...(crit ? SHAKE_CRIT : SHAKE_HIT));
      // knocked back once the foe's freeze on it is over (enemyLunge)
      this.recoil(this.playerSprite, -1, crit, this.hitStop(false));
    }
    this.flashDamage(this.playerSprite.x, this.playerSprite.y, dmg, crit && !parried);
    return { dmg, crit, parried, note };
  }

  // A blow the hero parried (enemyBlow, bossStrike), as a clash and not a
  // hit: braced into it (HERO_BRACE), gold sparks where the edges met
  // (PARRY) in place of the red flash, the hurt's sparks and the
  // knock-back, and a short shake; the foe is thrown back reeling
  // (enemyLunge). With the hurt's look a PARRY read as a blow taken, its
  // small number the only tell (critic, 2026-11-27).
  private parryClash(): void {
    const hero = this.playerSprite;
    this.heroFlinch(false, true, this.anim(HIT_STOP_MS, HIT_STOP_MIN_MS));
    // not mirrored: what is thrown goes back at the foe
    this.blowAt(hero.x + PARRY_CLASH_DX, hero.y, PARRY, this.anim(PARRY_FX_MS, PARRY_FX_MIN_MS));
    this.lightOn(hero, STEEL_LIGHT, 0.7);
    shake(this.cameras.main, ...SHAKE_PARRY);
  }

  // The foe's move (monsters.ts EnemyMove, battleRules MOVE_*). A blow in it
  // is parried as any other, and a parried one brings nothing with it: no
  // drain, no gold taken. Longest lines (an elite's name carries no prefix):
  // "MAGMA SLIME uses CRUST! DEF up: spells cut through." 51 glyphs, "GOBLIN
  // hits for 999 and snatches 9999G! (DEFEND)" 48.
  private async enemyMove(move: EnemyMove): Promise<void> {
    const name = this.enemy.name;
    if (move.kind === "blast") return this.enemyBlast(move);
    if (move.kind === "flee") return this.enemyFlee();
    if (move.kind === "evade") {
      // No blow: it gets set to slip the next hit (dodged()). Its tag takes
      // the buff's place, and nothing is announced while it is up (nextMove).
      // "FIRE IMP uses BLINK! Your next hit will miss." is 44 glyphs.
      this.foe.buff = "EVADE";
      this.updateEnemyStatus();
      Sfx.run();
      this.pulseEnemy(1.08, 160);
      this.flashStatus("EVADE", "#cbd5e1", this.enemySprite.x - 200, this.enemySprite.y);
      await this.say(`${name} uses ${move.name}! Your next hit will miss.`);
      return;
    }
    if (move.kind === "howl" || move.kind === "harden" || move.kind === "armor") {
      const howl = move.kind === "howl";
      const def = hardenDef(this.enemy.atk);
      if (howl) this.enemy.atk = Math.round(this.enemy.atk * MOVE_HOWL_ATK);
      else this.enemy.def += def;
      if (move.kind === "armor") this.foe.armor = { def, turns: move.turns ?? 2 };
      this.foe.buff = howl ? "ATK+" : "DEF+";
      this.updateEnemyStatus();
      const fx = MOVE_FX[move.name];
      if (fx) {
        Sfx.emit(fx.sfx);
        playFx(this, fx.key, this.enemySprite.x, this.foe.groundY, this.anim(fx.ms), this.enemyBaseScale);
      } else if (howl) Sfx.charge();
      else Sfx.ward();
      this.enemySprite.setTint(howl ? 0xfca5a5 : 0xcbd5e1).setTintMode(Phaser.TintModes.FILL);
      this.pulseEnemy(1.08, 160);
      this.glowBurst.setPosition(this.enemySprite.x, this.enemySprite.y);
      this.glowBurst.explode(12);
      this.flashStatus(this.foe.buff, howl ? "#fca5a5" : "#cbd5e1", this.enemySprite.x - 200, this.enemySprite.y);
      if (!howl) {
        await this.say(`${name} uses ${move.name}! DEF up: spells cut through.`);
        this.restoreEnemyTint();
        return;
      }
      // The howl is no turn spent: its bite follows, the stronger for it, and
      // the two share a line. With one of its own ("lets out a HOWL! Its ATK
      // rises.") the turn took a key more than any other foe's. "CRITICAL!
      // WOLF howls (ATK up), bites for 999! (DEFEND)" is 53 glyphs.
      await this.wait(this.anim(HOWL_MS));
      this.restoreEnemyTint();
      const bite = await this.enemyBlow();
      await this.say(
        bite.crit
          ? `CRITICAL! ${name} howls (ATK up), bites for ${bite.dmg}!${bite.note}`
          : `${name} howls (ATK up) and bites for ${bite.dmg}!${bite.note}`,
      );
      this.restoreHeroTint();
      return;
    }
    if (move.kind === "flurry") {
      const [hits, mult] = [move.hits ?? 2, move.mult ?? MOVE_FLURRY_MULT];
      const dealt: number[] = [];
      let note = "";
      for (let i = 0; i < hits && GameState.player.hp > 0; i++) {
        // home before it comes again (its freeze on the hero and its walk
        // back, enemyLunge): the next lunge starts from where it stands
        // (a parried one's throw and reel the longer)
        if (i > 0) {
          const reel = Math.max(this.hitStop(false), this.anim(RECOIL_OUT_MS, RECOIL_OUT_MIN_MS) + 2 * this.anim(REEL_MS, REEL_MIN_MS));
          await this.wait(reel + this.homeMs(FOE_XS[this.foes.length][this.foe.slot] - this.enemySprite.x) + 20);
        }
        // a boss's blows stop at their share of the move's cap
        const blow = await this.enemyBlow(mult, !!move.at, move.at ? flurryCap(GameState.effMaxHp(), hits) : undefined);
        dealt.push(blow.dmg);
        note = blow.note || note;
      }
      // "TROLL KING strikes 3 times: 99, 99 and 99! (DEFEND)" is 51 glyphs
      const list = dealt.length > 1 ? `${dealt.slice(0, -1).join(", ")} and ${dealt[dealt.length - 1]}` : `${dealt[0]}`;
      const verb = hits === 2 ? (move.name === "STINGS" ? "stings twice:" : "claws twice:") : `strikes ${dealt.length} times:`;
      await this.say(dealt.length > 1 ? `${name} ${verb} ${list}!${note}` : `${name} strikes for ${list}!${note}`);
      this.restoreHeroTint();
      return;
    }
    const { dmg, crit, parried, note } = await this.enemyBlow(move.kind === "snatch" ? MOVE_SNATCH_MULT : 1);
    const landed = !parried && GameState.player.hp > 0;
    if (move.kind === "afflict") {
      // the plain attack's line, then the sting or the frost it carried
      await this.say(crit ? `CRITICAL! ${name} strikes for ${dmg}!${note}` : `${name} attacks for ${dmg}!${note}`);
      this.restoreHeroTint();
      if (landed && move.status) await this.afflict(move.status);
      return;
    }
    if (move.kind === "sap") {
      // "FROST MOTH's SIPHON hits for 999, -99 MP! (DEFEND)" is 50 glyphs
      const p = GameState.player;
      const mp = landed && !this.practice ? sapMp(p.mp, p.maxMp) : 0;
      if (mp > 0) {
        p.mp -= mp;
        this.updatePlayerStats();
        // where SNATCH's "-9G" goes, in the MP line's blue
        this.flashStatus(`-${mp}MP`, "#8ecbff", this.playerSprite.x - 170, this.playerSprite.y - 80, 8);
      }
      await this.say(
        mp > 0 ? `${name}'s ${move.name} hits for ${dmg}, -${mp} MP!${note}` : `${name}'s ${move.name} hits for ${dmg}!${note}`,
      );
      this.restoreHeroTint();
      return;
    }
    if (move.kind === "drain") {
      const healed = landed ? Math.min(dmg, this.enemy.hp - this.enemy.curHp) : 0;
      if (healed > 0) {
        this.enemy.curHp += healed;
        this.flashHeal(this.enemySprite.x, this.enemySprite.y, healed);
        this.updateEnemyHp();
      }
      await this.say(healed > 0 ? `${name} bites for ${dmg} and drains ${healed} HP!${note}` : `${name} bites for ${dmg}!${note}`);
    } else {
      const gold = landed && !this.practice ? snatchGold(GameState.gold, this.enemy.gold) : 0;
      if (gold > 0) {
        GameState.gold -= gold;
        this.foe.snatched = gold;
        Sfx.pickup();
        // left of the hero: over its head the blow's own number is up ("-9999G"
        // is 192px, x 54..246; a crit's number starts at 248)
        this.flashStatus(`-${gold}G`, "#fbbf24", this.playerSprite.x - 170, this.playerSprite.y - 80, 8);
      }
      await this.say(gold > 0 ? `${name} hits for ${dmg} and snatches ${gold}G!${note}` : `${name} hits for ${dmg}!${note}`);
    }
    this.restoreHeroTint();
  }

  // FLEE (the GOBLIN's, once its SNATCH has the gold): it runs off the right
  // edge with it and the fight ends as a RUN does, nothing paid, the streak
  // kept (the hero didn't run). "CURSED GOBLIN flees with your 9999G!" is 36
  // glyphs. One of a pack goes alone: the rest fight on (settleFoes moves the
  // target off it), or, none left standing, the ones felled are won
  // (victory) and only a pack that lost none ends as a lone one does.
  private async enemyFlee(): Promise<void> {
    const gold = this.foe.snatched;
    this.foe.snatched = 0;
    const fled = this.foe;
    const goesOn = this.foes.some((f) => f !== fled && (standing(f) || f.enemy.curHp <= 0));
    if (!goesOn) this.endAtb();
    // off the screen, its tags with it
    this.foe.gone = true;
    this.foe.fled = true;
    this.updateEnemyStatus();
    if (goesOn) this.dropFoe(fled);
    Sfx.run();
    this.tweens.add({ targets: this.enemySprite, x: GAME_WIDTH + 200, alpha: 0, duration: this.anim(420), ease: "Quad.easeIn" });
    await this.say(`${this.enemy.name} flees with your ${gold}G!`, true, this.enemySprite);
    if (goesOn) return;
    GameState.save();
    this.end();
  }

  // Whether the foe slips this hit (EVADE, BLINK): the one hit, then the tag
  // is gone. FIGHT, a spell and a skill's first hit ask; LIMIT and the
  // companion don't.
  private dodged(): boolean {
    if (this.foe.buff !== "EVADE") return false;
    this.foe.buff = null;
    this.updateEnemyStatus();
    Sfx.run();
    this.flashStatus("MISS", "#cbd5e1", this.enemySprite.x, this.enemySprite.y - 90, 8);
    return true;
  }

  // A blast (EnemyMove "blast"): no lunge and so no PARRY. Its sheet (MOVE_FX)
  // plays at the hero's feet from the foe's side and the hit lands as the
  // sheet's does; WARD, BULWARK and DEFEND take their share as of any blow.
  // "FLAME DRAKE's SWEEP hits for 999! (DEFEND)" is 44 glyphs.
  private async enemyBlast(move: EnemyMove): Promise<void> {
    const fx = MOVE_FX[move.name];
    // reared back and thrown forward as the sheet sets off, held to its hit
    const hit = this.anim(fx?.hit ?? 360);
    await this.foeRear(hit);
    if (fx) {
      Sfx.emit(fx.sfx);
      playFx(this, fx.key, this.playerSprite.x, GROUND_Y, this.anim(fx.ms), this.enemyBaseScale, true);
      this.holdStage(this.anim(fx.ms));
    } else Sfx.charge();
    await this.wait(hit);
    Sfx.hit();
    Sfx.critical();
    const { dmg, note, braced, countered } = this.guardHit(
      bossBlastDamage(this.enemy.atk, (move.mult ?? 1) * this.enemy.heavy, this.heroDef(), GameState.effMaxHp()),
      true,
    );
    GameState.player.hp = Math.max(0, GameState.player.hp - dmg);
    this.updatePlayerStats();
    this.flashHero();
    // its own sheet is the hit's picture; without one, a crit's
    if (!fx) this.blowOn(this.playerSprite, CRIT);
    this.lightOn(this.playerSprite, HEAT_LIGHT, 1, "crack");
    if (braced) this.blockOn();
    this.heroFlinch(true, braced, 0);
    shake(this.cameras.main, 240, 0.012);
    this.recoil(this.playerSprite, -1, true);
    this.flashDamage(this.playerSprite.x, this.playerSprite.y, dmg, true);
    await this.say(`${this.enemy.name}'s ${move.name} hits for ${dmg}!${note}`);
    this.restoreHeroTint();
    if (move.poison && GameState.player.hp > 0 && this.poisonTurns === 0) await this.afflict("poison");
    if (countered) await this.counter();
  }

  // the hero's ATK and DEF as this battle's meal (cooking.ts) and blessing
  // (shrine.ts) leave them
  private heroAtk(): number {
    return Math.round(
      GameState.effAtk() * (1 + (this.meal?.def.effect.atk ?? 0)) * (1 + (this.blessing?.def.effect.atk ?? 0)) * relicAtk(this.abyss),
    );
  }

  private heroDef(): number {
    return Math.round(
      GameState.effDef() * (1 + (this.meal?.def.effect.def ?? 0)) * (1 + (this.blessing?.def.effect.def ?? 0)) * relicDef(this.abyss),
    );
  }

  // WARD (while it lasts) or BULWARK (the next blow) halves a hit, never
  // below 1, else DEFEND takes its share; the three never stack, and BULWARK
  // is used up by the blow either way. Worst case "CRITICAL! CURSED GOBLIN
  // strikes for 999! (DEFEND)", 49 glyphs. `braced`: DEFEND or BULWARK took
  // it, which blockOn() shows (WARD has its bubble already). A `heavy` hit (a
  // wind-up's strike, a blast) DEFEND takes at its heavy share and answers:
  // `countered`, for the caller to strike back once its line is read.
  private guardHit(raw: number, heavy = false): { dmg: number; note: string; braced: boolean; countered: boolean } {
    const warded = this.wardTurns > 0;
    const guarded = !warded && this.guarded;
    this.guarded = false;
    const defended = !warded && !guarded && this.defending;
    const dmg = defended ? defendedDamage(raw, heavy) : guardedDamage(raw, warded || guarded);
    const note = warded ? " (WARD)" : guarded ? " (GUARD)" : defended ? " (DEFEND)" : "";
    return { dmg, note, braced: guarded || defended, countered: defended && heavy };
  }

  // COUNTER: the FIGHT a DEFEND strikes back with once a heavy hit is in
  // (battleRules DEFEND_HEAVY_MULT), no turn spent; PERFECT and all, and one
  // more in the combo DEFEND reset. Not from a hero the hit felled or froze.
  // Its label pops between the two at chest height, under the hit's number
  // and a PARRY! still rising over the hero's side and under the PERFECT! to
  // come (all three a row higher): over the hero's head it lay on the number.
  private async counter(): Promise<void> {
    if (!this.running || this.frozen || GameState.player.hp <= 0 || this.enemy.curHp <= 0) return;
    // x 404..660: right of the hero at home (its sword tip at 400), and 52px
    // (two of the popup's glyphs) short of a PERFECT's "+2MP" (mpBack, from 712),
    // which pops on its row while it still fades: from 452, 4px apart, the
    // two read as one phrase, "COUNTER! +2MP"
    this.flashStatus("COUNTER!", "#fde047", this.playerSprite.x + 212, this.playerSprite.y - 20, 8);
    const was = this.heroStaged;
    this.heroStaged = true;
    try {
      await this.playerAttack();
    } finally {
      this.heroStaged = was;
    }
  }

  // the blow caught on a half-dome on the hero's foe side (fx.ts fx-block),
  // standing on the floor; over the hit's sparks, which show through its glass
  private blockOn(): void {
    playFx(this, "fx-block", this.playerSprite.x, GROUND_Y, this.anim(900, STATUS_POP_MIN_MS));
  }

  private async freezeHero(): Promise<void> {
    Sfx.freeze();
    this.frozen = true;
    // a READY up is lost (reopenMenu, once the blow's action is done): the
    // menu goes now, so nothing is picked off it meanwhile. A pick queued
    // for that READY goes with it (to keep it for the READY after the thaw
    // was to act two gauges on, on what the fight had been), and a list open
    // for one while the gauge filled is shut, the menu dim (takesPress)
    // until the thaw (loseTurn).
    this.dropReserve();
    if (this.menuOpen && !this.menuAway) {
      this.menuAway = true;
      this.stowMenu();
    } else if (!this.menuOpen) {
      if (this.inItems) this.hideItems();
      if (this.inSkills) this.hideSkills();
      this.inItems = false;
      this.inSkills = false;
      if (!this.help.open) this.renderMenu();
    }
    this.updateStatus();
    this.setPlayerTint(FREEZE_TINT);
    // iced over, the hero stops breathing until thaw()
    this.heroIdle?.pause();
    this.statusOn(this.playerSprite, "freeze", STATUS_FX_MS, STATUS_POP_MIN_MS);
    this.flashStatus("FRZ", "#67e8f9");
    await this.say("FROZEN! You'll lose your next turn.");
  }

  // the wind-up turn: no attack, a warning, the CHG tag (see BOSS_TELLS)
  private async bossTell(tell: BossTell): Promise<void> {
    if (this.freezeGrace > 0) this.freezeGrace -= 1;
    this.foe.charging = true;
    this.foe.chargeAt = this.time.now;
    // its wind-up's pose (foePoses.ts) with the colour, worn till it strikes
    this.syncPose(this.foe);
    // ...and so does the strike it winds up (atb.ts announceAtb)
    announceAtb(this.atb, foeActor(this.foe.slot));
    this.updateEnemyStatus();
    this.chargeTag();
    Sfx.charge();
    this.enemySprite.setTint(tell.color).setTintMode(Phaser.TintModes.FILL);
    this.pulseEnemy(1.08, 160);
    this.glowBurst.setPosition(this.enemySprite.x, this.enemySprite.y);
    this.glowBurst.explode(16);
    shake(this.cameras.main, 200, 0.004);
    await this.say(tell.warn, true, this.enemySprite);
    this.restoreEnemyTint();
  }

  // A pack's foe's wind-up on its plate (FoePlates tag), up from its CHG to
  // the strike: the foe window shows the target's alone (updateEnemyStatus),
  // and one that isn't the target winding up left nothing on screen once its
  // warning had gone by and its tint had cleared (QA). Its plate goes when
  // it falls or flees (dropFoe), and every plate at the fight's end (endAtb).
  private chargeTag(): void {
    this.plates?.tag(this.foe.slot, this.foe.charging ? "CHG" : null);
  }

  // the strike: ATK x tell.mult before DEF, no crit, capped at
  // BOSS_STRIKE_MAX_HP_SHARE of max HP, then WARD/BULWARK as usual
  private async bossStrike(tell: BossTell): Promise<void> {
    // checked before this turn spends the grace, as rollSpecial() does
    const canFreeze = !!tell.freezes && !this.frozen && this.freezeGrace === 0;
    if (this.freezeGrace > 0) this.freezeGrace -= 1;
    // still wound up (foePoses.ts) through the blow's still beat and
    // draw-back, until its dash (enemyLunge) or its breath (foeRear)
    this.holdPose(this.foe, "charge");
    this.foe.charging = false;
    this.foe.tellCooldown = BOSS_TELL_COOLDOWN;
    this.updateEnemyStatus();
    this.chargeTag();
    // a breath streams out of the mouth where a blow lunges in, the foe reared
    // back for it and thrown forward as long as it streams
    const breath = BREATHS[this.enemy.name];
    if (breath) {
      await this.foeRear(this.anim(BREATH_FX_MS), true);
      this.breathOn(breath);
      await this.wait(this.anim(BREATH_LAND_MS));
    }
    // a breath can't be parried, a blow can
    const parried = !breath && (await this.enemyLunge(true));
    if (!parried) {
      Sfx.hit();
      Sfx.critical();
    }
    const guard = this.guardHit(bossStrikeDamage(this.enemy.atk, tell.mult * this.enemy.heavy, this.heroDef(), GameState.effMaxHp()), true);
    const { note, braced } = guard;
    const dmg = parried ? parriedDamage(guard.dmg) : guard.dmg;
    GameState.player.hp = Math.max(0, GameState.player.hp - dmg);
    this.updatePlayerStats();
    // parried, a clash as any blow's (parryClash), the foe thrown back reeling
    if (parried) this.parryClash();
    else {
      this.flashHero();
      this.blowOn(this.playerSprite, CRIT);
      this.lightOn(this.playerSprite, tell.color, 1.2, "crack");
      if (braced) this.blockOn();
      this.heroFlinch(true, braced, breath ? 0 : this.hitStop(false));
      shake(this.cameras.main, 320, 0.018);
      // knocked back as a crit's blow knocks it (a breath's too: the hero
      // stood still under the fire)
      this.recoil(this.playerSprite, -1, true, breath ? 0 : this.hitStop(false));
    }
    this.flashDamage(this.playerSprite.x, this.playerSprite.y, dmg, !parried);
    // parried, it reels (staggered): "CLUB SMASH! 9999 damage! (DEFEND) It
    // reels!" is 43 glyphs
    this.foe.staggered = parried && GameState.player.hp > 0;
    if (this.foe.staggered) this.showStun();
    await this.say(`${tell.strike}! ${dmg} damage!${note}${this.foe.staggered ? " It reels!" : ""}`);
    this.restoreHeroTint();
    if (GameState.player.hp > 0 && canFreeze && !parried) {
      if (GameState.resists("freeze")) await this.say("EMBER RING blocks freezing!");
      else await this.freezeHero();
    }
    if (guard.countered) await this.counter();
  }

  // the breath's loop over the hero, fading in and out (the sheet is a loop, so
  // its first frame is a full stream); the tilt turns it about the mouth
  private breathOn(breath: { key: string; tilt: number }): void {
    const ms = this.anim(BREATH_FX_MS);
    const sprite = playFx(this, breath.key, this.enemySprite.x, this.enemySprite.y, ms, this.enemyBaseScale, true);
    sprite.setRotation(breath.tilt).setAlpha(0);
    this.tweens.add({ targets: sprite, alpha: 1, duration: ms * 0.2 });
    this.tweens.add({ targets: sprite, alpha: 0, delay: ms * 0.8, duration: ms * 0.2 });
  }

  // A special that couldn't land falls back to a plain attack: no stacking
  // or refreshing poison, no freeze while frozen or inside the grace window,
  // no regen at full HP.
  private rollSpecial(): EnemySpecial["kind"] | undefined {
    const special = this.enemy.special;
    if (!special || Math.random() >= special.chance) return undefined;
    if (special.kind === "poison" && this.poisonTurns > 0) return undefined;
    if (special.kind === "freeze" && (this.frozen || this.freezeGrace > 0)) return undefined;
    if (special.kind === "regen" && this.enemy.curHp >= this.enemy.hp) return undefined;
    return special.kind;
  }

  private async enrage(): Promise<void> {
    this.foe.enraged = true;
    this.enemy.atk = Math.round(this.enemy.atk * ENRAGE_ATK_MULT);
    Sfx.enrage();
    this.restoreEnemyTint();
    this.updateEnemyStatus();
    shake(this.cameras.main, 400, 0.015);
    flash(this.cameras.main, 200, 255, 60, 60);
    this.pulseEnemy(1.15, 120);
    // one heartbeat of rage as it snaps, about the throb's 720ms, its body in
    // the ENRAGE_TINT just put on, roaring in its "rage" pose where it has
    // one (poseForSheet) and back in its plain one after: the tint and the
    // RAGE tag carry it on. Not left in the roar for the rest of the fight:
    // its bigger body would stand over a shadow, a CHG chip and status
    // sheets all set and baked to the plain one.
    const roared = this.time.now + this.anim(ENRAGE_BEAT_MS, STATUS_POP_MIN_MS);
    this.statusOn(this.enemySprite, "rage", ENRAGE_BEAT_MS, STATUS_POP_MIN_MS);
    await this.say(`${this.enemy.name} is ENRAGED! ATK UP!`, true, this.enemySprite);
    // and its turn goes on as the heartbeat ends: its sheet holds the body's
    // picture (syncPose), and a blow taken up at the line's beat dashed in
    // the roar, its club raised and brought down 3 frames at the end (QA).
    // Two frames before it, so a pose the turn starts in (a CHG's charge) is
    // on as the sheet goes: at its end, the plain picture showed a frame
    // first. The clock runs on through it, as through any action: the stage
    // is held that much longer, once a fight.
    await this.wait(Math.max(0, roared - this.time.now - 2 * TWEEN_LAG_MS));
  }

  // A wind-up or enrage throb on the foe, from the size it was made at rather
  // than whatever scale it has now: started over a throb still running (the
  // messages can be skipped faster than it lasts), the new one took that mid
  // value as its rest and yoyoed back to it, leaving the foe a size too big
  // for the rest of the fight.
  private pulseEnemy(by: number, ms: number): void {
    this.settleEnemyScale();
    // its own foe's, which a pack's may no longer have in focus as it ends
    const foe = this.foe;
    foe.pulse = this.tweens.add({
      targets: foe.sprite,
      scale: this.enemyBaseScale * by,
      duration: this.anim(ms),
      yoyo: true,
      repeat: 2,
      onComplete: () => {
        foe.pulse = undefined;
      },
    });
  }

  // ends a throb at once, back at the foe's own size: before the next throb,
  // and before the defeat fade or the catch read the size to tween from
  private settleEnemyScale(): void {
    this.foe.pulse?.stop();
    this.foe.pulse = undefined;
    this.enemySprite.setScale(this.enemyBaseScale);
  }

  private async regenerate(): Promise<void> {
    const healed = regenAmount(this.enemy.hp, this.enemy.curHp);
    this.enemy.curHp += healed;
    Sfx.magic();
    // its moss whirling up round it (statusFx.ts regrow)
    this.statusOn(this.enemySprite, "regrow", REGROW_FX_MS, STATUS_POP_MIN_MS);
    this.flashHeal(this.enemySprite.x, this.enemySprite.y, healed);
    this.updateEnemyHp();
    await this.say(`${this.enemy.name} regrows its moss! +${healed} HP`);
  }

  // at each READY of the hero's (heroReady), POISON_TURNS of them: the tick
  // can't take the last HP (see POISON_PCT)
  private async poisonTick(): Promise<void> {
    const dmg = poisonTickDamage(GameState.effMaxHp(), GameState.player.hp);
    this.poisonTurns -= 1;
    if (dmg > 0) {
      GameState.player.hp -= dmg;
      Sfx.poison();
      this.setPlayerTint(PSN_TINT);
      this.statusOn(this.playerSprite, "poison", STATUS_FX_MS, STATUS_POP_MIN_MS);
      this.flashDamage(this.playerSprite.x, this.playerSprite.y, dmg);
      this.updatePlayerStats();
      // played on under the next action as a hit's sheet is (holdStage):
      // waited out, as it was when its number was up 15 frames as the next
      // foe's blow began (critic, 2026-11-27), it held the stage 0.45s; a
      // foe's blow now draws back no sooner than its still beat after the
      // stage is handed on, 20 frames after the tick at the least
      this.holdStage(this.anim(HIT_FX_MS, HIT_FX_MIN_MS));
    }
    // the last tick and its wearing off on one line (they were two, a key each)
    const over = this.poisonTurns === 0;
    if (over) this.updateStatus();
    if (dmg > 0) await this.say(`The poison deals ${dmg} damage!${over ? " It wears off." : ""}`);
    else if (over) await this.say("The poison wore off.");
    if (dmg > 0) this.setPlayerTint(this.frozen ? FREEZE_TINT : undefined);
  }

  // REGEN (attributes.ts) at each READY of the hero's (heroReady,
  // readyAside), after the poison's tick, a frozen READY's too, as the tick
  // is: its number and no line or wait, so a READY with the stage taken still
  // opens the menu at once (readyAside). The number rises from the hero's
  // feet to its waist (REGEN_POP_*), smaller than a heal's: over the head,
  // where a POTION's goes, it ran into the READY's first-time tip bubble
  // (the playtest's first READY, 2026-11-27). Not in the TRAINING YARD,
  // whose HP is full every frame (refillHero), and not before the clock runs
  // (an AMBUSH or OFF GUARD blow, openingBlow, is no READY). A heal, not
  // damage: the LIMIT gauge counts what is lost, as ever (updatePlayerStats,
  // syncLimit).
  private regenTick(): void {
    if (this.practice || !this.running || this.decided) return;
    const healed = regenHeal(GameState.effMaxHp(), GameState.player.hp, this.attrs.regen);
    if (healed <= 0) return;
    GameState.player.hp += healed;
    const y = this.playerSprite.y + REGEN_POP_DROP;
    this.popNumber(this.playerSprite.x, y, `+${healed}`, REGEN_POP_SIZE, "#4ade80", POPUP_MIN_RISE, REGEN_POP);
    this.updatePlayerStats();
  }

  private async thaw(): Promise<void> {
    this.frozen = false;
    this.thawing = true;
    this.freezeGrace = FREEZE_GRACE_TURNS;
    shake(this.cameras.main, 80, 0.004);
    // no line: the turn before said "FROZEN! You'll lose your next turn."
    // and this one's "Frozen solid! You lose this turn." was its echo, a key
    // more. The pop and a beat mark the turn lost.
    this.flashStatus("FROZEN", "#67e8f9");
    await this.wait(this.anim(THAW_MS));
    this.setPlayerTint(undefined);
    this.heroIdle?.resume();
    this.updateStatus();
  }

  // the hero sprite plus its weapon/shield overlays, so a frozen hero reads
  // as one iced-over figure and a struck one as one red flash (fill: the
  // colour replaces the art instead of shading it); undefined clears it
  private setPlayerTint(color: number | undefined, fill = false): void {
    for (const s of [this.playerSprite, this.weaponOverlay, this.shieldOverlay]) {
      s.clearTint();
      if (color !== undefined) s.setTint(color).setTintMode(fill ? Phaser.TintModes.FILL : Phaser.TintModes.MULTIPLY);
    }
  }

  // status label pops over the hero when it lands, on top of the HP-row tag
  // (a spell's side effect on the foe passes its own spot); like the damage
  // numbers it stops under the stat windows (POPUP_TOP, see popNumber). Over
  // the hero's head (PSN, FRZ, WARD, FROZEN) it is one of the numbers' stack
  // (holdPopup): a blow's number there, 40px right of the hero's middle, is
  // pushed up over it and the two rise in step. Rising on its own from the
  // number's row, it caught up with the number it pushed and the two read
  // "PSN10" (critic, 2026-11-27). Under a news bubble it keeps under it
  // (keepUnder), as a number does, and so does one that would rise into a
  // pack's plate from under it (EVADE, PSN, AGAIN! from a foe's middle). One
  // popped over a plate's top rises away as it did (PERFECT!, PARRY!, MISS:
  // kept under the plate of the foe beside the target, PERFECT! lay on the
  // hero dashing in).
  private flashStatus(label: string, color: string, x = this.playerSprite.x, y = this.playerSprite.y - 80, size = 10): void {
    const t = this.add.pixelText(x, y, label, retroStyle(size, color)).setOrigin(0.5).setStroke("#000000", 2);
    const half = t.width / 2;
    const top = this.popupTop(x - half, x + half, y);
    const [startY, endY] = this.keepUnder(top, t.height, 1, y, y, Math.max(y - 60, POPUP_TOP + t.height / 2));
    t.setY(startY);
    if (x === this.playerSprite.x && y === this.playerSprite.y - 80) {
      this.holdPopup(t, endY, 1);
      return;
    }
    const roof = this.popupTop(x - half, x + half, Number.NEGATIVE_INFINITY);
    const [from, to] = this.underNumbers(x - half, x + half, startY, endY, t.height, roof);
    t.setY(from);
    // one of the risen popups: a number popped on it later shoves it up or
    // out as it does a number (clearPopupRoom), where a pack's DEF+ lay under
    // the crit popped on the foe beside it (2026-11-28)
    const n: HeldPopup = { t, endY: to };
    this.risingNumbers.add(n);
    n.rise = this.tweens.add({
      targets: t,
      y: to,
      alpha: 0,
      duration: this.anim(900, STATUS_POP_MIN_MS),
      onComplete: () => {
        n.rise = undefined;
        this.dropPopup(n);
      },
    });
  }

  // A status pop's start and end y (flashStatus), `start` and `end` as given
  // but kept off the popups up over x `left`..`right` (the hero's stack
  // pushes the number up instead, holdPopup): on one it goes under it and
  // fades there, not past POPUP_FOOT_MAX, else over it, its top not over
  // `roof` (a bubble's foot: a plate's bars it may cross, not a number's
  // glyphs); and it rises no further than the foot of one over it. COUNTER!
  // at the hero's chest took a corner of a heavy blow's crit as it rose, the
  // more so with the crit popped under a tip's bubble, and a pack's EVADE or
  // DEF+ the crit under a plate beside it (2026-11-28). `h`: its height.
  private underNumbers(left: number, right: number, start: number, end: number, h: number, roof: number): [number, number] {
    // each one's box now, its top as high as it will rise (to its endY)
    const numbers = [...this.heldNumbers, ...this.risingNumbers]
      .map((n) => {
        const b = n.t.getBounds();
        return { b, top: Math.min(b.top, n.endY - b.height / 2) };
      })
      .filter(({ b }) => b.left < right && b.right > left)
      .sort((a, b) => a.b.top - b.b.top);
    const meets = (top: number, bottom: number, y: number): boolean => bottom > y - h / 2 && top < y + h / 2;
    let y = start;
    for (const { b } of numbers) if (meets(b.top, b.bottom, y)) y = b.bottom + POPUP_STACK_GAP + h / 2;
    if (y !== start && y + h / 2 <= POPUP_FOOT_MAX) return [y, y];
    if (y !== start) {
      y = start;
      for (const { b, top } of [...numbers].reverse()) if (meets(top, b.bottom, y)) y = top - POPUP_STACK_GAP - h / 2;
      if (y - h / 2 >= roof) return [y, y];
    }
    let stop = end;
    for (const { b } of numbers) if (b.bottom <= start - h / 2) stop = Math.max(stop, Math.min(start, b.bottom + POPUP_STACK_GAP + h / 2));
    return [start, stop];
  }

  // lays the active player tags out right-to-left so a lone one sits flush
  // against the window edge instead of leaving a hole where the other was,
  // wrapping to the second row once one would cross PLAYER_STATUS_MIN_X
  private updateStatus(): void {
    this.layoutTags(
      [
        [this.frozenText, this.frozen],
        [this.poisonText, this.poisonTurns > 0],
        [this.wardText, this.wardTurns > 0],
        // last: it comes and goes with each DEFEND, and the rest keep their places
        [this.defendText, this.defending],
      ],
      PLAYER_STATUS_RIGHT,
      PLAYER_STATUS_MIN_X,
      [this.heroRows.hp + 2, this.heroRows.hp + 26],
    );
    this.wardRing.setVisible(this.wardTurns > 0);
  }

  // The foe's tags, the target's: another foe of a pack acting (othersTurn)
  // leaves them as they are. Once it is out of the fight (felled, caught,
  // fled) only the elite's stays, what it is rather than what it does: a foe
  // felled on the menu turn its >SPLASH was rolled went on blinking it, RAGE
  // beside it, over "HP 0/100" through the whole payout.
  private updateEnemyStatus(): void {
    if (!this.onTarget) return;
    if (this.foe.dot) this.dotText.setText(this.foe.dot.label).setColor(DOT_COLOR[this.foe.dot.label]);
    if (this.foe.buff) this.buffText.setText(this.foe.buff).setColor(this.foe.buff === "ATK+" ? "#fca5a5" : "#cbd5e1");
    if (this.foe.intentMove) this.intentText.setText(`>${this.foe.intentMove.name}`);
    const fighting = !this.foe.gone && this.enemy.curHp > 0;
    // the blinks stop with them, and start again for the next target of a
    // pack (the ARENA and the yard restart the scene for their next)
    for (const t of [this.chargeText, this.intentText])
      for (const tw of this.tweens.getTweensOf(t)) {
        if (fighting) tw.resume();
        else tw.pause();
      }
    this.layoutTags(
      [
        // first, so an incoming strike always holds the top row
        [this.chargeText, fighting && this.foe.charging],
        [this.intentText, fighting && this.foe.intent],
        [this.buffText, fighting && this.foe.buff !== null],
        [this.rageText, fighting && this.foe.enraged],
        [this.dotText, fighting && this.foe.dot !== null],
        [this.chillText, fighting && this.foe.chilled],
        [this.eliteText, this.elite !== null],
      ],
      ENEMY_STATUS_RIGHT,
      ENEMY_STATUS_MIN_X,
      STATUS_ROWS,
    );
  }

  private layoutTags(tags: Array<[PixelText, boolean]>, rightEdge: number, minX: number, rows: readonly number[]): void {
    // each in the first row with room for it (the last, if none has): a
    // short tag fills the hole a long one left on a row above
    const rights = rows.map(() => rightEdge);
    for (const [t, on] of tags) {
      t.setVisible(on);
      if (!on) continue;
      const fits = rights.findIndex((right) => right - t.width >= minX);
      const row = fits < 0 ? rows.length - 1 : fits;
      t.setPosition(rights[row], rows[row]);
      rights[row] -= t.width + 20;
    }
  }

  // throttled afterimage spawner for a tween's onUpdate: faded copies trail
  // the sprite along its dash, selling the sped-up lunges as speed
  private ghostTrail(sprite: Phaser.GameObjects.Sprite, alpha = 0.35): () => void {
    let last = 0;
    return () => {
      if (this.time.now - last < this.anim(40)) return;
      last = this.time.now;
      const ghost = this.add
        .image(sprite.x, sprite.y, sprite.texture.key)
        .setScale(sprite.scaleX, sprite.scaleY)
        .setFlipX(sprite.flipX)
        .setAlpha(alpha)
        .setAngle(sprite.angle)
        .setTint(0x9fd4ff);
      this.tweens.add({ targets: ghost, alpha: 0, duration: this.anim(180), onComplete: () => ghost.destroy() });
    };
  }

  // The foe's blow, resolved as it connects (it walks home on its own): a
  // still beat, the draw-back that cues the PARRY (leaning back, crouched),
  // the dash (stretched, leaning in, gathering speed), the freeze on contact,
  // home. True if the first press since the beat began fell in the window
  // before contact. The draw-back and the dash are real ms (PARRY_BACK_MS,
  // FOE_DASH_MS: the PARRY's cue to blow), the freeze and the walk home
  // BATTLE SPEED's, the walk home playing on under the next action (tail).
  // The PARRY tip comes here, before the first blow a PARRY can meet: said
  // before the foe's turn it went on one with none (a HARDEN, a FLEE, an
  // EVADE, an ERUPT), the seen mark spent, a third of new saves' first fight
  // (the SLIME's move is 35%). Not on a thaw's round, which has no PARRY.
  private async enemyLunge(heavy = false): Promise<boolean> {
    if (!this.thawing) await this.tip("parry");
    const f = this.foe;
    const foe = this.enemySprite;
    const hero = this.playerSprite;
    const scale = this.enemyBaseScale;
    // from its place, not from where a knock-back or a walk home still has
    // it (homeX)
    const startX = this.homeX(foe);
    const trail = this.ghostTrail(foe);
    // a press from here on counts (mashing through the beat is early), but
    // the hint waits for the cue: see PARRY_HOLD_MS. A LATE window still open
    // from the blow before (this action took the stage as its freeze ended)
    // is left to run out: a press in it is that blow's (timedInput).
    if (!this.thawing) this.timedPress = null;
    // The still beat, the foe's own leftovers (a SWIFT's or a flurry's blow
    // before this one walking home: tail) hurried to an end within it, and
    // the hero's (FIGHT's walk home, the last blow's flinch) by the contact
    const hold = Phaser.Math.Between(...PARRY_HOLD_MS);
    this.flashToCue(f, hold);
    void this.clearTail(hero, hold + PARRY_BACK_MS + FOE_DASH_MS - 2 * TWEEN_LAG_MS);
    await Promise.all([this.wait(hold), this.clearTail(foe, hold)]);
    // the cue: the hint, its sound and the rear-up together, the PARRY's
    // 350ms counted from here (whatever the foe, thawed hero or not: a tell)
    if (!this.thawing) this.cueKeys(() => keyHint("ANY KEY:PARRY", "TAP:PARRY", { table: "battle", pad: "Z:PARRY" }));
    Sfx.emit("foe:cue");
    // a throb still running (a HOWL's, a rage's) ends here, at the foe's size
    this.settleEnemyScale();
    const stand = this.holdBreath();
    // its blow's poses (foePoses.ts blowCells): a club raised from the cue
    // (TROLL KING), or the pose it wears kept (KING SLIME: a CHG's wind-up
    // held by bossStrike, a hurt, idle2), so nothing it was wearing runs out
    // in the draw-back for a frame or two of another picture before the
    // dash's (a hurt's end showed idle2 for one, QA)
    const blow = this.blowOf(f);
    const worn = f.poseHeld ?? this.worn(f);
    const cue = blow.cue ? this.drawBack(f, blow.cue) : worn && ([[1, worn]] as const);
    const rears = cue && this.holdCells(f, cue);
    await this.tweenPromise(
      foe,
      { x: startX + PARRY_BACK_PX, ...this.posed(FOE_REAR_LEAN, FOE_REAR_SHAPE, stand), ease: "Sine.easeOut" },
      PARRY_BACK_MS,
      (tween) => rears?.at(tween.elapsed / tween.duration),
    );
    // at the hero's place and size at rest, where it is by the contact
    const targetX = HERO_X + (hero.width * HERO_SCALE + foe.width * scale) / 2 - FOE_REACH;
    if (!this.enemy.flying) this.dust(foe.x + DUST_KICK_PX, this.foe.groundY, foe);
    // then its dash's (KING SLIME: its pounce, the attack pose from here to
    // the end of the freeze on contact)
    const dash = this.holdCells(f, blow.dash);
    let letGo = dash.letGo;
    await this.tweenPromise(
      foe,
      { x: targetX, ...this.posed(FOE_LEAN_FWD, STRETCH, stand), ease: this.dashEase(targetX - foe.x, FOE_DASH_MS) },
      FOE_DASH_MS,
      (tween) => {
        dash.at(tween.elapsed / tween.duration);
        trail();
      },
    );
    const press = this.timedPress;
    this.timedPress = undefined;
    this.cueKeys();
    const now = performance.now();
    const parried = press != null && now - press <= PARRY_WINDOW_MS;
    // a club down longer than a body's (CONTACT_STOP_MS)
    const thrown = POSED_FOES[f.enemy.texture]?.blow !== "contact";
    const stop = thrown
      ? this.hitStop(false)
      : heavy
        ? this.anim(CONTACT_STOP_HEAVY_MS, CONTACT_STOP_HEAVY_MIN_MS)
        : this.anim(CONTACT_STOP_MS, CONTACT_STOP_MIN_MS);
    const back = this.homeMs(startX - foe.x);
    if (parried) {
      // Thrown back off the blade (PARRY_THROW_PX) at once, reeling a beat
      // (leaning back and forth, REEL_MS a sway), then home. Frozen against
      // the hero as a blow that landed, a parried one looked landed too.
      const out = this.anim(RECOIL_OUT_MS, RECOIL_OUT_MIN_MS);
      const sway = this.anim(REEL_MS, REEL_MIN_MS);
      // thrown off the blade hurt, reeling, until it walks home (drawn
      // reeling, from its second sway and half the way there)
      letGo();
      if (f.poses?.has("reel")) this.flashPose(f, "hurt", out + sway, sway + back / 2);
      else this.flashPose(f, "hurt", out + 2 * sway);
      this.syncPose(f);
      const reel = this.tweens.chain({
        targets: foe,
        tweens: [
          { x: foe.x + PARRY_THROW_PX, ...this.posed(FOE_REAR_LEAN, [1, 1], stand), duration: out, ease: "Quad.easeOut" },
          { angle: FOE_LEAN_FWD, duration: sway, ease: "Sine.easeInOut" },
          { angle: FOE_REAR_LEAN / 2, duration: sway, ease: "Sine.easeInOut" },
          { x: startX, ...this.posed(0, [1, 1], stand), duration: back, ease: "Sine.easeInOut" },
        ],
        onComplete: stand.done,
      });
      this.tail(foe, reel, out + 2 * sway + back);
    } else {
      // brought down on contact (TROLL KING: the attack pose for the freeze)
      if (blow.contact !== cellAt(blow.dash, 1)) letGo = this.holdPose(f, blow.contact);
      // its lean and walk, and its shape and feet apart (riseFrom takes the
      // second over as it stands up)
      const rest = { scaleX: scale, scaleY: scale, y: stand.y };
      const shape = this.tweens.add({ targets: foe, ...rest, delay: stop, duration: back, ease: "Sine.easeInOut" });
      // home in its plain picture (or its recover first): the blow is done as
      // the body leaves the freeze, and it stands up out of it
      const way = this.wayBack(f, letGo, (from) => this.riseFrom(f, from, shape, rest, stand.feet, home));
      const home = this.tweens.add({
        targets: foe,
        x: startX,
        angle: 0,
        delay: stop,
        duration: back,
        ease: "Sine.easeInOut",
        onStart: way.onStart,
        onUpdate: way.onUpdate,
        onComplete: () => {
          way.letGo();
          stand.done();
        },
      });
      this.tail(foe, home, stop + back);
      this.tail(foe, shape, stop + back);
    }
    if (press === null) {
      this.timedLate = now + PARRY_LATE_MS;
      this.timedStrike = false;
      this.timedLateX = this.timedX(false);
    }
    if (parried) {
      Sfx.emit("parry");
      this.timedNote("PARRY!");
      this.syncLimit(LIMIT_PARRY);
    } else if (press != null) this.timedNote("EARLY");
    return parried;
  }

  // A breath's or a blast's wind-up, where a blow has its dash: the foe rears
  // back and draws itself up (FOE_REAR_MS, BATTLE SPEED's: no PARRY times
  // it), then throws itself forward as it lets go and holds that for
  // `holdMs` (the breath streaming, the blast's sheet up to its hit), then
  // stands back up. Resolves as it lets go; the rest plays on, under the next
  // action once this one is done (tail). Before, a breath came out of a foe that never moved, a
  // throb the only sign; reared 8 degrees and crouched 5% it still read as
  // still (critic, 2026-11-27).
  // `upright`: thrown only as far as upright, for a breath, whose sheet is
  // aimed from the mouth of the foe at rest (breathOn): leaning in 8 degrees
  // and stretched, the mouth was 9px off where the stream began.
  // Its poses (foePoses.ts): drawn up in its wind-up's, thrown in its
  // blow's for a blast and stood back up in its plain one; a breath's throw
  // in the plain one, the stream aimed from the mouth at rest.
  private async foeRear(holdMs: number, upright = false): Promise<void> {
    const f = this.foe;
    const foe = this.enemySprite;
    this.settleEnemyScale();
    const stand = this.holdBreath();
    const up = this.holdCells(f, this.drawBack(f, this.blowOf(f).cue ?? [[1, "charge"]]));
    await this.tweenPromise(
      foe,
      { ...this.posed(FOE_REAR_LEAN, FOE_REAR_SHAPE, stand), ease: "Sine.easeOut" },
      this.anim(FOE_REAR_MS, FOE_REAR_MIN_MS),
      (tween) => up.at(tween.elapsed / tween.duration),
    );
    // (a breath of four drawn cells would move the mouth: held in the plain one)
    const letGo = this.holdPose(f, upright ? (f.breath ? "idle" : null) : "attack");
    const out = this.anim(LUNGE_OUT_MS, LUNGE_OUT_MIN_MS);
    const back = this.anim(LUNGE_BACK_MS, LUNGE_BACK_MIN_MS);
    if (upright) {
      this.tail(
        foe,
        this.tweens.add({ targets: foe, ...this.posed(0, [1, 1], stand), duration: out, ease: "Back.easeOut", onComplete: stand.done }),
        out,
      );
      this.holdStage(Math.max(out, holdMs));
      return;
    }
    const way = this.wayBack(f, letGo);
    const rear = this.tweens.chain({
      targets: foe,
      tweens: [
        { ...this.posed(FOE_LEAN_FWD, STRETCH, stand), duration: out, ease: "Quad.easeOut" },
        {
          ...this.posed(0, [1, 1], stand),
          delay: Math.max(0, holdMs - out),
          duration: back,
          ease: "Sine.easeInOut",
          onStart: way.onStart,
          onUpdate: way.onUpdate,
        },
      ],
      onComplete: () => {
        way.letGo();
        stand.done();
      },
    });
    this.tail(foe, rear, Math.max(out, holdMs) + back);
  }

  // The foe in focus's breathing held (idleBob) while its body is posed
  // (posed): where it stands now, its feet's depth under its middle at its
  // scale, and what gives the breathing back
  private holdBreath(): { y: number; feet: number; done: () => void } {
    const f = this.foe;
    f.idle?.pause();
    return { y: f.sprite.y, feet: footingOf(this, battleSource(f.sprite.texture.key)).feet, done: () => f.idle?.resume() };
  }

  // A foe's pose as tween props: leaning `angle` (degrees, + back) and
  // shaped `shape` (x, y of its scale), its feet kept on the ground it
  // stands on (a body drawn up 10% about its middle sank them 6px under
  // its shadow)
  private posed(angle: number, shape: readonly [number, number], stand: { y: number; feet: number }, scale = this.enemyBaseScale): object {
    return { angle, scaleX: scale * shape[0], scaleY: scale * shape[1], y: stand.y - stand.feet * scale * (shape[1] - 1) };
  }

  // FIGHT's strike: strikeIn (draw back, dash, `onContact` as it connects),
  // a short freeze, and resolved as it ends: the walk home plays on under
  // the next action (poseRest)
  private async lunge(crit = false, onContact?: () => void, hold = 0, onShut?: () => void, contactAt?: number): Promise<void> {
    this.finisher = false;
    await this.strikeIn(onContact, hold, onShut, contactAt);
    if (crit || this.perfectHit) this.heroStrikes(HERO_BLOW_HARD);
    // a PERFECT's freeze a crit's: at a plain blow's 100ms the timing paid
    // in numbers only (critic, 2026-11-27)
    await this.wait(this.finisher ? this.anim(KILL_STOP_MS, KILL_STOP_MIN_MS) : this.hitStop(crit || this.perfectHit));
    this.poseRest();
  }

  // The yard's infinite HP and MP: topped up every frame, so a blow's damage
  // shows for no more than a frame and nothing can run dry or kill the hero
  private refillHero(): void {
    const p = GameState.player;
    const [maxHp, maxMp] = [GameState.effMaxHp(), p.maxMp];
    if (p.hp >= maxHp && p.mp >= maxMp) return;
    p.hp = maxHp;
    p.mp = maxMp;
    this.updatePlayerStats();
  }

  // The weapon and the shield at the hero's hands (ui/HeroGear.ts's layout
  // facing the camera, at the battle's 2x) wherever the lunge or the
  // breathing has carried it; every frame, from update(), after the tweens
  // have moved the hero for this one.
  private syncGear(): void {
    const { weapon, shield } = GEAR_LAYOUT.down;
    this.weaponOverlay.setPosition(this.playerSprite.x + weapon.x * 2, this.playerSprite.y + weapon.y * 2);
    this.shieldOverlay.setPosition(this.playerSprite.x + shield.x * 2, this.playerSprite.y + shield.y * 2);
  }

  update(_time: number, delta: number): void {
    if (this.practice) this.refillHero();
    // before the gear and the shadows, which follow the bodies it moves
    this.poseIdle(delta);
    for (const f of this.foes) this.syncPose(f);
    this.syncHero();
    this.syncGear();
    this.syncShadow(this.heroStance);
    for (const f of this.foes) this.syncShadow(f.stance);
    if (this.companionStance) this.syncShadow(this.companionStance);
    this.tickAtb(delta);
  }

  // The ATB clock, by the frame's delta (atb.ts caps a step), whatever is on
  // the stage, the hero's menu up or not (Active): stopped only while
  // something holds it (holdClock: a line of news, the intro and opening
  // blow), the help is up, or the fight is decided. Gauges that filled queue
  // in the order they filled (the hero's READY, with the stage taken, opens
  // the menu at once instead: readyAside), and anything queued wakes the scheduler
  // (nextAtbEvent) every frame, so the stage is taken the frame it is free
  // and the help is shut. The gauges drawn every frame, READY on the hero's
  // while its menu waits on a pick, and on the companion's or the foe's
  // while it stands in the queue for the stage. A gauge that fills with the
  // stage free is taken in the same frame and acts with its bar full, spent
  // as it starts: READY takes the bar's place (AtbGauges), and shown for that
  // frame it would only flash (an absent companion's row is none).
  private tickAtb(delta: number): void {
    if (this.running && !this.decided && this.clockHolds.size === 0 && !this.help.open) {
      const filled = advanceAtb(this.atb, delta);
      // the hero's READY with the stage taken: the menu up now, not after
      // every action queued (readyAside), unless it has a tick or a thaw to
      // play
      if (this.busy && !this.heroStaged && filled.includes("hero") && this.poisonTurns === 0 && !this.frozen) {
        this.readyAside();
        this.atbQueue.push(...filled.filter((a) => a !== "hero"));
      } else this.atbQueue.push(...filled);
    }
    if (this.atbQueue.length > 0) this.atbWake?.();
    this.gauges.set("hero", atbShare(this.atb, "hero"), this.menuOpen);
    this.gauges.set("companion", atbShare(this.atb, "companion"), this.atbQueue.includes("companion"));
    // the FOE row is the target's gauge, and each of a pack's on its plate
    const aim = foeActor(this.target);
    this.gauges.set("foe", atbShare(this.atb, aim), this.atbQueue.includes(aim));
    if (this.plates)
      for (const f of this.foes) if (standing(f)) this.plates.set(f.slot, f.enemy.curHp / f.enemy.hp, atbShare(this.atb, foeActor(f.slot)));
  }

  // Puts a fighter, already at its scale, on the ground at groundY (a flier
  // `lift` over it: FLY_LIFT, a pack's back row's less and front row's more,
  // create) with a shadow there, `shade` of its strength (a back row's
  // fainter), in place of the shadow it had (a caught monster's new texture).
  // The shadow spans the feet two cells wider each side, or FLY_SHADOW_W of
  // the body for a flier, 12 to 20px tall (3 to 5 cells of 4px), stepped in
  // 2px as the fighters and the backdrop are, and lies under every fighter
  // (shadowFloor).
  private stand(sprite: Phaser.GameObjects.Sprite, groundY: number, flying = false, old?: Stance, lift = FLY_LIFT, shade = 1): Stance {
    old?.shadow.destroy();
    const scale = sprite.scaleX;
    // read off the art the battle copy (battleHd.ts) was made from: the copy
    // fills concave corners, which could widen the feet, and the shadow, a cell
    const art = battleSource(sprite.texture.key);
    const f = footingOf(this, art);
    const restY = this.restY(art, scale, groundY, flying, lift);
    sprite.setY(restY);
    const w = flying ? f.bodyW * scale * FLY_SHADOW_W : f.footW * scale + PIXEL * 4;
    const half = Math.max(PIXEL * 2, Math.round(w / 2 / PIXEL) * PIXEL);
    const h = Phaser.Math.Clamp(Math.round((half * 2 * 0.16) / PIXEL) * PIXEL, PIXEL * 3, PIXEL * 5);
    const shadow = this.add.graphics({ x: sprite.x, y: groundY }).fillStyle(0x000000, 1);
    // its rows and their ends in the battlers' 2px cells (ART_PX); its width
    // and height stay whole 4px cells as above
    for (let top = -h / 2; top < h / 2; top += ART_PX) {
      const mid = (top + ART_PX / 2) / (h / 2);
      const hw = Math.round((half * Math.sqrt(1 - mid * mid)) / ART_PX) * ART_PX;
      shadow.fillRect(-hw, top, hw * 2, ART_PX);
    }
    this.children.moveBelow(shadow, this.shadowFloor);
    const stance = {
      sprite,
      shadow,
      restY,
      scale,
      alpha: (flying ? FLY_SHADOW_ALPHA : SHADOW_ALPHA) * shade,
      offX: flying ? f.bodyX : f.footX,
      fade: 1,
    };
    this.syncShadow(stance);
    return stance;
  }

  // where a fighter's centre rests for its feet (or a flier's lowest pixel,
  // `lift` up) to be at groundY
  private restY(key: string, scale: number, groundY: number, flying: boolean, lift = FLY_LIFT): number {
    return groundY - (flying ? lift : 0) - footingOf(this, key).feet * scale;
  }

  // A shadow keeps to the ground under its fighter: along with a lunge, a
  // dash, a shake or a run, not with a breath, a hop or a catch's arc, which
  // lift the fighter off it and so pale it. It fades and goes with its
  // fighter (the defeat pop, the catch) and grows back with a new companion.
  private syncShadow(s: Stance): void {
    const { sprite } = s;
    const lift = Math.max(0, s.restY - sprite.y);
    s.shadow
      .setX(sprite.x + (sprite.flipX ? -s.offX : s.offX) * sprite.scaleX)
      .setVisible(sprite.visible)
      .setAlpha(s.alpha * s.fade * sprite.alpha * Math.min(1, sprite.scaleX / s.scale) * Math.max(0, 1 - lift / SHADOW_FADE_LIFT));
  }

  // A slow rise and fall on y, each fighter at its own pace and offset so
  // none breathe in step; a flier hovers, higher and quicker. Only y: a hit
  // tell and a boss's heal tween scale, the death pop scale and alpha, a
  // lunge x, so none of them fights this. Every fighter rises off its rest
  // and back, its feet never under the ground line. Real time, not anim():
  // BATTLE SPEED hurries the fight, not a fighter's breathing (as the WARD
  // ring's pulse). The OS's reduced-motion setting (fx.ts) keeps the
  // fighters still.
  private idleBob(sprite: Phaser.GameObjects.Sprite, ms: number, delay: number, flying = false): Phaser.Tweens.Tween | undefined {
    if (reducedMotion()) return undefined;
    return this.tweens.add({
      targets: sprite,
      y: sprite.y - (flying ? FLY_BOB_PX : IDLE_BOB_PX),
      duration: flying ? FLY_BOB_MS : ms,
      delay,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });
  }

  // A foe's poses (foePoses.ts): each one its species is drawn in whose
  // battle texture and body grid are both baked, swapped onto its sprite in
  // place of its plain "<key>@hd" (the same size, feet and middle). None
  // where the battle draws it on anything else (a copy battleHd.ts made), or
  // with no pose baked: it is drawn as it always was. Each pose body's feet
  // read now (footingOf), as the plain one's are (stand), not on the frame
  // a wind-up first wears it (holdBreath).
  private posesOf(f: Foe): ReadonlyMap<FoePose, string> | null {
    const base = f.enemy.texture;
    if (f.plain !== `${base}@hd`) return null;
    const baked = (pose: FoePose): boolean => this.textures.exists(poseTexture(base, pose)) && this.textures.exists(poseBody(base, pose));
    const poses = new Map<FoePose, string>();
    for (const pose of posesDrawn(base, baked)) {
      // a breath's own cell of the plain picture (foePoses posesDrawn)
      if (pose !== "idle") footingOf(this, poseBody(base, pose));
      poses.set(pose, pose === "idle" ? f.plain : poseTexture(base, pose));
    }
    return poses.size > 0 ? poses : null;
  }

  // The poses `f` is drawn in, and what it does standing there: as it is
  // made, and again once the cuts between them are bent (warmCuts)
  private readPoses(f: Foe): void {
    const kind = f.enemy.texture;
    f.poses = this.posesOf(f);
    const has = (pose: FoePose): boolean => !!f.poses?.has(pose);
    const four = has("idle");
    const pace = PACES[kind];
    f.beatMs = four && beatsOf(kind).length > 0 && pace && "ms" in pace ? pace.ms : 0;
    f.breath = !four
      ? null
      : f.beatMs > 0
        ? beatOf(sheetDraws(kind, "idle1"), has)
        : breathOf((pose) => this.tall(f.poses?.get(pose) ?? f.plain), has);
  }

  // The drawings between `who`'s poses (sheets.ts bakeCuts: up to 33 of
  // 1-3ms, a species), over the opening's frames in the same queue as its
  // sheets and before the rest of it once their picture is here; until they
  // are in it moves in the poses it has. The companion strikes in its
  // species' (petPoses, which keeps its own small copies: baked for it once
  // a session).
  private warmCuts(who: string): void {
    let over = false;
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      over = true;
    });
    const baked = (): void => {
      for (const f of this.foes) if (f.enemy.texture === who) this.readPoses(f);
      const pet = this.companionPoses;
      const kind = this.companionKind();
      if (pet && kind === who) this.companionPoses = petPoses(this, kind, pet.stands) ?? pet;
    };
    void wantCuts(who).then((picture) => {
      if (!over) warmWork(this, bakeCuts(this, who, picture), baked, true);
    });
  }

  // the companion's species, by its texture
  private companionKind(): string | undefined {
    return Object.values(ENEMIES).find((e) => e.name === GameState.companion)?.texture;
  }

  // a battle texture's body from its highest opaque row to its lowest, off
  // the grid read for it
  private tall(key: string): number {
    const body = footingOf(this, battleSource(key));
    return body.feet - body.head;
  }

  // the poses `f`'s blow is held in, by what it is drawn in (foePoses.ts)
  private blowOf(f: Foe): BlowCells {
    return blowCells(f.enemy.texture, (pose) => !!f.poses?.has(pose));
  }

  // ...its draw-back, not drawn back anew out of a wind-up it is in (a CHG's)
  private drawBack(f: Foe, cue: Cells): Cells {
    const at = f.poseHeld ?? this.worn(f);
    return isWound(at) ? woundUp(cue, at) : cue;
  }

  // The foe's breathing (idleBob) in two drawings: its plain picture as the
  // bob rises (from its first start, and again from each turn at the
  // bottom) and idle2 (foePoses.ts), the body at rest drawn otherwise, as it
  // sinks back from the top. Swapped where the bob turns and is slowest, one drawing a
  // breath's 1.7-2.4s each way, under the action's and the moment's poses
  // (poseNow). None under the OS's reduced motion, which has no breathing. One
  // drawn in four (Foe breath) reads the bob itself (restingPose).
  private breathPoses(f: Foe): void {
    const idle = f.idle;
    if (!idle || f.breath || !f.poses?.has("idle2")) return;
    const rise = (): void => {
      f.breathOut = false;
    };
    idle.setCallback("onStart", rise);
    idle.setCallback("onRepeat", rise);
    idle.setCallback("onYoyo", () => {
      f.breathOut = true;
      f.breathTurn = true;
    });
  }

  // A posed foe's texture for this frame (update, and at once wherever its
  // pose is set): the pose poseNow() picks from its action's (holdPose), a
  // moment's (flashPose; a drop in its HP since the last look is a hurt,
  // whatever dealt it), its CHG wind-up's and its breath's, or its plain
  // picture once it is out of the fight (felled, fled, caught) or the fight
  // is decided. A status sheet up on it (statusFx on) was baked off the
  // texture it wears and repaints that body over it, so the texture holds
  // until the sheet is gone: worn under a burn's or a poison's repaint, a
  // pose of another shape showed round the repainted body, and the stars of
  // a stun (a parried CHG's stagger) circle the head they were baked round.
  // setTexture() only: the sprite keeps its scale, angle, place and tint
  // (a hit's white, a wind-up's colour, ENRAGE_TINT, a back row's shade),
  // and the tweens on it theirs.
  private syncPose(f: Foe): void {
    const poses = f.poses;
    if (!poses) return;
    if (f.enemy.curHp < f.poseHp) {
      if (poses.has("reel"))
        this.flashPose(f, "hurt", this.anim(FOE_STRUCK_MS, FOE_STRUCK_MIN_MS), this.anim(FOE_REEL_MS, FOE_REEL_MIN_MS));
      else this.flashPose(f, "hurt", this.anim(FOE_HURT_MS, FOE_HURT_MIN_MS));
    }
    f.poseHp = f.enemy.curHp;
    // the breath's turn to idle2 taken by this look or lost (foePoses
    // breathShows): one under a sheet is gone with it, and the sheet gone
    // mid-fall leaves the picture it held till the next turn (it showed idle2
    // for the 1-2 frames left of a fall, QA); one in its own action (staged)
    // or about to start it too, whose tell or cue may come a frame or two
    // after it (a CHG's charge, a club raised: idle2 between for those, QA)
    const acting = this.staged === f.sprite || this.aboutToAct(f);
    const turn = f.breathTurn && !acting;
    f.breathTurn = false;
    if (this.statusFx.on(f.sprite)) return;
    // a hurt run out goes on into its reel (at once: only the last of the two
    // is kept for the action's pose)
    const struck = f.poseFlash;
    if (struck && struck.reel > 0 && this.time.now >= struck.until)
      f.poseFlash = { pose: "reel", from: struck.until, ms: struck.reel, until: struck.until + struck.reel, reel: 0 };
    if (f.poseFlash && this.time.now >= f.poseFlash.until && !this.flashKept(f, f.poseFlash.until)) f.poseFlash = null;
    const out = !standing(f) || f.down || f.goneAt !== null || this.decided;
    const worn = this.worn(f);
    const rest = f.breath
      ? this.restingPose(f, f.breath, worn)
      : breathShows(f.breathOut, turn, worn, this.toBreathTurn(f))
        ? "idle2"
        : null;
    const has = (p: FoePose): boolean => poses.has(p);
    const flash = f.poseFlash && flashCell(f.poseFlash.pose, (this.time.now - f.poseFlash.from) / f.poseFlash.ms, has);
    let pose = out ? null : poseNow({ held: f.poseHeld, flash, charging: f.charging, rest }, has);
    // a CHG held: drawn back, and rocking on the end of it
    if (pose === "charge" && !f.poseHeld && !reducedMotion()) pose = windUpCell(this.time.now - f.chargeAt, has);
    // and none of the breath's swaps as the hero's blow dashes in on it
    // (incoming), its turn lost: one came a frame or two before the hurt
    // (QA); nor, of a breath in four, in its own action or about to start it
    // (the turn's reason above: a cell a frame or two before its cue)
    // (but for its eyes, which open)
    // (nor one that beats by itself, whose wings do not stop for a blow)
    // With half ways between them drawn (foePoses hasFine) it goes on
    // moving while it waits for the stage and through its still beat: held,
    // it stood in one picture for up to 630ms (measured) as the hero struck.
    const holds = hasFine(has) ? f.incoming && !inStep(pose, worn) : f.incoming || (f.breath && acting);
    if (holds && !f.beatMs && !out && atRest(pose) && atRest(worn)) pose = worn === "blink" ? "idle" : worn;
    this.wear(f, pose);
  }

  // What a foe whose breath is drawn in four cells (Foe breath) wears with
  // nothing else on: itself gathered after an action of its own (gathers), or
  // the cell its bob (idleBob) is at, from whatever it wears now (foePoses
  // breathWorn). The bob held (holdBreath) holds its cell, and with none
  // (reduced motion) it stands in its plain picture.
  private restingPose(f: Foe, breath: Breath, worn: FoePose | null): FoePose {
    // as in toBreathTurn: none once the tween is destroyed
    const bob = f.idle?.data?.[0] as Phaser.Tweens.TweenData | undefined;
    if (!bob) return "idle";
    const has = (pose: FoePose): boolean => !!f.poses?.has(pose);
    // (caught at it by the hero's blow: panting still till that lands)
    const caught = f.incoming && isGathered(worn);
    if (caught || this.gathers(f)) {
      if (!isGathered(worn) && !isUncurling(worn)) f.gatherAt = this.time.now;
      return gatherCell(this.time.now - f.gatherAt, caught ? 0 : this.exhaling(f), has, worn);
    }
    const set = isSet(worn);
    // (set till its own blow's cue, one that beats or bounces through the still beat before it)
    const goesOn = set && this.staged === f.sprite && (f.beatMs > 0 || hasFine(has));
    if (has("ready") && (this.getsSet(f, worn) || goesOn)) {
      if (!set) f.setAt = this.time.now;
      return readyCell(this.time.now - f.setAt, has, f.beatMs > 0 ? 4 * f.beatMs : undefined);
    }
    if (f.beatMs > 0) return breathAt(breath, this.time.now / (4 * f.beatMs));
    const up = bob.isPlayingForward();
    // before its first rise it waits at the bottom
    const at = up || bob.isPlayingBackward() ? (up ? 0 : 0.5) + bob.elapsed / bob.duration / 2 : 0;
    const cell = breathWorn(
      worn === "blink" ? "idle" : worn,
      breathAt(breath, at),
      breathAt(breath, at + BREATH_AHEAD_MS / bob.duration / 2),
    );
    return has("blink") && this.blinks(f, cell) ? "blink" : cell;
  }

  // Whether `f`'s eyes are shut now: a moment every few seconds, and only in
  // the plain stand they are drawn shut in (`cell`). Due in another cell of
  // its breath, it is put off by some of a breath: opened with the stand, a
  // blink would come at its first frame nearly every time.
  private blinks(f: Foe, cell: FoePose): boolean {
    const now = this.time.now;
    if (now < f.blinkAt) return false;
    if (cell === "idle" && now < f.blinkAt + FOE_BLINK_MS) return true;
    f.blinkAt = now + (cell === "idle" ? Phaser.Math.Between(...FOE_BLINK_GAP_MS) : Phaser.Math.Between(300, 1500));
    return false;
  }

  // Whether `f` is about to strike, set on the hero for it (foePoses
  // readyCell): as its tell leans it in (idleFighters, battleIdle foeTell).
  // Off another pose (`worn`: stood up again, a hurt run out) a little sooner,
  // or a breath's cell shows for a frame or two between; and come upright
  // from a hurt with its own blow begun, through that one's still beat.
  private getsSet(f: Foe, worn: FoePose | null): boolean {
    if (f.stuck || f.staggered || this.decided || this.help.open || this.clockHolds.size > 0 || !this.running) return false;
    const reeled = isReeling(worn);
    if (this.staged === f.sprite) return reeled;
    const actor = foeActor(f.slot);
    const early = reeled || isUncurling(worn) || isSet(worn) ? FOE_FLASH_GRACE_MS / this.atb.ms[actor] : 0;
    return this.atbQueue.includes(actor) || atbShare(this.atb, actor) >= TELL_FROM - early;
  }

  // how far `f` is through its breath out after an action (poseIdle), 0 before it
  private exhaling(f: Foe): number {
    const from = this.idleBook(f.sprite).exhaleFrom;
    return from === undefined ? 0 : (this.time.now - from) / EXHALE_MS;
  }

  // `f` drawing itself together after an action of its own (foePoses gather):
  // from its blow's recover, on the way home, through its breath out there
  // (poseIdle, battleIdle EXHALE_MS), whose squash it takes the place of.
  // Only once the action has handed the stage on (staged): between two blows
  // of one (a SWIFT's), a crouch before the next one's still beat would read
  // as its cue.
  private gathers(f: Foe): boolean {
    if (!f.poses?.has("gather") || this.staged === f.sprite) return false;
    const book = this.idleBook(f.sprite);
    return book.exhaleFrom !== undefined || (book.exhaleDue !== undefined && this.time.now - book.exhaleDue <= EXHALE_WAIT_MS);
  }

  // Whether `f`'s moment's pose, run out at `until`, is kept for its own
  // action's (a hold, a CHG's charge), not on yet: while it is about to act
  // (aboutToAct), till FOE_FLASH_WAIT_MS past its time, and the first
  // FOE_FLASH_GRACE_MS of the action (staged); and, a reel (reeling), under
  // the next blow on its way to it (incoming), for the hurt that one brings
  private flashKept(f: Foe, until: number): boolean {
    if (f.poseHeld || f.charging) return false;
    if (f.breath && f.incoming) return true;
    const now = this.time.now;
    if (this.staged === f.sprite) return now < f.actAt + FOE_FLASH_GRACE_MS;
    return now < until + FOE_FLASH_WAIT_MS && this.aboutToAct(f);
  }

  // ...and, of one whose breath is drawn in four, kept through its blow's
  // still beat to the cue (`hold` ms on) where it would run out less than
  // FOE_FLASH_WAIT_MS before it: the beat is known here, and the breath's
  // cell showed for the 3 frames left of one between its reel and its club
  // going up
  private flashToCue(f: Foe, hold: number): void {
    const flash = f.poseFlash;
    if (!f.breath || !flash) return;
    const cue = this.time.now + hold;
    const ends = Math.max(flash.until + flash.reel, f.actAt + FOE_FLASH_GRACE_MS);
    if (ends >= cue + FOE_FLASH_GRACE_MS || cue - ends >= FOE_FLASH_WAIT_MS) return;
    // past the cue by a little: its own pose is over it from there
    if (flash.reel > 0) flash.reel = cue + FOE_FLASH_GRACE_MS - flash.until;
    else flash.until = cue + FOE_FLASH_GRACE_MS;
  }

  // `f` waiting for the stage: queued, or its gauge full (dequeued, its own
  // tail hurried before it is staged) or full within FOE_FLASH_GRACE_MS (a
  // turn starting 2 frames after a hurt ran out showed them plain before its
  // rage, QA)
  private aboutToAct(f: Foe): boolean {
    const actor = foeActor(f.slot);
    return this.atbQueue.includes(actor) || (1 - this.atb.fill[actor]) * this.atb.ms[actor] <= FOE_FLASH_GRACE_MS;
  }

  // ms till `f`'s breath turns to its fall (idle2), null unless it is
  // rising and running: held (holdBreath), the walk home would wear idle2
  private toBreathTurn(f: Foe): number | null {
    // idleBob's one prop (y): a TweenData, none once the tween is destroyed
    // (its fighter fallen)
    const d = f.idle?.data?.[0] as Phaser.Tweens.TweenData | undefined;
    if (!f.idle || f.idle.paused || !d?.isPlayingForward()) return null;
    return d.duration - d.elapsed;
  }

  // the pose `f` wears now (its sprite's texture), null for its plain picture
  private worn(f: Foe): FoePose | null {
    for (const [pose, key] of f.poses ?? []) if (f.sprite.texture.key === key) return pose;
    return null;
  }

  private wear(f: Foe, pose: FoePose | null): void {
    const key = pose ? f.poses?.get(pose) : f.plain;
    if (key && f.sprite.texture.key !== key) f.sprite.setTexture(key);
  }

  // `f` held in `pose` by the action under way (null: let go), worn at once;
  // returns the let-go of this hold alone, which does nothing once another
  // has taken over (a tween's end come late, after the next action's)
  private holdPose(f: Foe, pose: FoePose | null): () => void {
    if (!f.poses) return () => {};
    const hold = ++f.holds;
    f.poseHeld = pose;
    this.syncPose(f);
    return () => {
      if (f.holds !== hold) return;
      f.poseHeld = null;
      this.syncPose(f);
    };
  }

  // `f` held in one of `cells` after another (foePoses Cells) by the action
  // under way: `at` puts on the one of `p` (0..1) of their beat, unless
  // another hold has taken over since; `letGo` as holdPose's
  private holdCells(f: Foe, cells: Cells): { at: (p: number) => void; letGo: () => void } {
    let pose = cellAt(cells, 0);
    let letGo = this.holdPose(f, pose);
    let hold = f.holds;
    return {
      at: (p) => {
        const next = cellAt(cells, p);
        if (next === pose || f.holds !== hold) return;
        pose = next;
        letGo = this.holdPose(f, pose);
        hold = f.holds;
      },
      letGo: () => letGo(),
    };
  }

  // A hold's let-go (holdPose) for the tween that moves `sprite` on from the
  // freeze it was held for: called once the body is POSE_MOVE_* off where
  // the tween found it (x, lean or shape), on the tween's onStart and
  // onUpdate. The tween's onComplete lets go too, should it never get so far.
  private letGoOnMove(sprite: Phaser.GameObjects.Sprite, letGo: () => void): { onStart: () => void; onUpdate: () => void } {
    let at: { x: number; angle: number; sx: number; sy: number } | null = null;
    let gone = false;
    const scale = this.enemyBaseScale;
    return {
      onStart: () => {
        at = { x: sprite.x, angle: sprite.angle, sx: sprite.scaleX, sy: sprite.scaleY };
      },
      onUpdate: () => {
        if (gone || !at) return;
        const shape = Math.max(Math.abs(sprite.scaleX - at.sx), Math.abs(sprite.scaleY - at.sy)) / scale;
        if (Math.abs(sprite.x - at.x) < POSE_MOVE_PX && Math.abs(sprite.angle - at.angle) < POSE_MOVE_DEG && shape < POSE_MOVE_SHAPE)
          return;
        gone = true;
        letGo();
      },
    };
  }

  // A foe's way back from its blow (enemyLunge's walk home, foeRear's stand
  // back up), as its tween's callbacks: the blow's pose (`held`) let go as
  // the body leaves the freeze (letGoOnMove), for its recover where it is
  // drawn in one (foePoses blowCells), that let go where its cells end (the
  // way's the tween's own, which clearTail may hurry). `left` is called as it
  // leaves the freeze, with the texture it left; `letGo`, for the end.
  private wayBack(
    f: Foe,
    held: () => void,
    left: (from: string) => void = () => {},
  ): { onStart: () => void; onUpdate: (tween: Phaser.Tweens.Tween) => void; letGo: () => void } {
    const { home } = this.blowOf(f);
    let letGo = held;
    let run: ReturnType<BattleScene["holdCells"]> | null = null;
    const move = this.letGoOnMove(f.sprite, () => {
      const from = f.sprite.texture.key;
      if (home) {
        run = this.holdCells(f, home);
        letGo = run.letGo;
      } else letGo();
      left(from);
    });
    return {
      onStart: move.onStart,
      onUpdate: (tween) => {
        move.onUpdate();
        const d = tween.data[0] as Phaser.Tweens.TweenData;
        const p = d.elapsed / d.duration;
        if (!run || !home) return;
        if (p < home[home.length - 1][0]) return run.at(p);
        run = null;
        letGo();
      },
      letGo: () => letGo(),
    };
  }

  // The last word on a pose a foe's action held it in (othersTurn, as the
  // action hands the stage on): let go once what the action left playing on
  // it (tail) is done, should the action's own let-go never have come. Let
  // go at once, it cut the freeze short: the action hands on (its line's
  // LINE_BEAT_MS) as the freeze on its blow ends, before the body moves.
  private letGoAfterTail(f: Foe): void {
    if (!f.poses || f.poseHeld === null) return;
    const hold = f.holds;
    void this.clearTail(f.sprite).then(() => {
      if (f.holds !== hold || f.poseHeld === null) return;
      f.poseHeld = null;
      this.syncPose(f);
    });
  }

  // `f` let go of a held pose by `walk` mid-way (enemyLunge's walk home) onto
  // a taller picture than `from`, the one it left: squashed down to that one's
  // height and let rise to `rest` (its size, `feet` kept on the ground) over
  // the rest of the walk, `shape` (the tween that had it) stopped for it. The
  // swap alone threw the TROLL KING's crown 18px up in a frame off its club
  // down (9 of its 96 rows), and read as bounced up off a hit (QA); the KING
  // SLIME's 12px.
  private riseFrom(
    f: Foe,
    from: string,
    shape: Phaser.Tweens.Tween,
    rest: { scaleX: number; scaleY: number; y: number },
    feet: number,
    walk: Phaser.Tweens.Tween,
  ): void {
    const sprite = f.sprite;
    if (sprite.texture.key === from || !sprite.active) return;
    const share = this.tall(from) / this.tall(sprite.texture.key);
    // the walk's x: what is left of it in real ms (clearTail may hurry it)
    const d = walk.data?.[0] as Phaser.Tweens.TweenData | undefined;
    const left = d ? (d.duration - d.elapsed) / Math.max(walk.timeScale, 1e-3) : 0;
    if (share > 1 - RISE_MIN_SHARE || left <= TWEEN_LAG_MS) return;
    shape.stop();
    sprite.scaleY *= share;
    sprite.y = rest.y - feet * (sprite.scaleY - rest.scaleY);
    const rise = this.tweens.add({ targets: sprite, ...rest, duration: left, ease: "Sine.easeOut" });
    this.tail(sprite, rise, left);
  }

  // `f` in `pose` for the next `ms` (scene time), over another moment's
  // that ranks no higher (foePoses flashTakes: a hurt leaves a roar be), and
  // reeling for `reel` ms after it
  private flashPose(f: Foe, pose: FoePose, ms: number, reel = 0): void {
    if (!f.poses?.has(pose)) return;
    const now = this.time.now;
    const on = f.poseFlash && now < f.poseFlash.until ? f.poseFlash.pose : null;
    if (!flashTakes(pose, on)) return;
    f.poseFlash = { pose, from: now, ms, until: now + ms, reel };
  }

  // `f` back in its plain picture for good, what it holds let go: as it
  // falls (fell: a death's sheet is baked off the plain body, warmStatuses)
  // or is drawn off as caught (catchFx)
  private restPose(f: Foe): void {
    if (!f.poses) return;
    f.holds += 1;
    f.poseHeld = null;
    f.poseFlash = null;
    this.wear(f, null);
  }

  // A status sheet about to start on `sprite` (statusOn, showStun): a posed
  // foe put in the texture it is baked off first, its plain one, which
  // warmStatuses baked them all off (a pose's would be baked there and then,
  // 12-36ms), and the rage's own pose for its enrage, held for the heartbeat
  // (`ms`) even should the sheet not come up. Left as it is under a sheet
  // already up, which was baked off what it wears.
  private poseForSheet(sprite: Phaser.GameObjects.Sprite, kind: StatusKind, ms: number): void {
    // the sheet hero as a posed foe: in the frame it stands in, which heroPose then keeps
    if (sprite === this.playerSprite) {
      if (!this.sheetHero || this.statusFx.on(sprite)) return;
      this.heroPose(null);
      this.wearHero(null);
      return;
    }
    const f = this.foes.find((o) => o.sprite === sprite);
    if (!f?.poses || this.statusFx.on(sprite)) return;
    if (kind === "rage" && f.poses.has("rage")) {
      this.flashPose(f, "rage", ms);
      this.wear(f, "rage");
    } else this.wear(f, null);
  }

  // The idle motion (battleIdle.ts), every frame after the tweens have moved
  // the fighters for it: each one eased toward the pose its gauge and state
  // ask for (idleFighters), from wherever it stands, while no tween but its
  // breathing is on it (nor on the hero's weapon). An action's tween (a
  // wind-up, a dash, a flinch, a knock-back, a throb) takes the fighter from
  // the pose, Phaser reading its start values off it, and once that tween is
  // done the pose takes it up again from where the tween left it: the two
  // never write one frame, and the tails (tail, clearTail) never wait on it,
  // having no tween of it to wait for. Every dash still aims at the places
  // at rest (homeX, HERO_X). Not under the OS's reduced motion, as the
  // breathing isn't. Scene time and the tweens' pace (a kill's slow beat,
  // finishBlow), not BATTLE SPEED's anim(): it is the gauges' pace it shows,
  // and they keep theirs at any speed.
  private poseIdle(delta: number): void {
    if (reducedMotion() || !this.atb) return;
    const fighters = this.idleFighters();
    const moving = this.tweened(fighters.flatMap((f) => (f.tool ? [f.sprite, f.tool] : [f.sprite])));
    const now = this.time.now;
    const k = 1 - Math.exp(-(delta * this.tweens.timeScale) / IDLE_EASE_MS);
    for (const f of fighters) {
      const { sprite, tool } = f;
      const book = this.idleBook(sprite);
      if (moving.has(sprite) || (tool && moving.has(tool)) || !sprite.active || !sprite.visible) {
        // a breath out under way is lost to whatever took the fighter
        book.exhaleFrom = undefined;
        continue;
      }
      if (!f.want) continue;
      // the breath out after its action, if it came home free soon enough
      if (book.exhaleDue !== undefined) {
        if (now - book.exhaleDue <= EXHALE_WAIT_MS) book.exhaleFrom = now;
        book.exhaleDue = undefined;
      }
      // (no weapon in hand, nothing to lift)
      let want = tool ? f.want : { ...f.want, tool: 0 };
      if (book.exhaleFrom !== undefined) {
        const p = (now - book.exhaleFrom) / EXHALE_MS;
        if (p >= 1) book.exhaleFrom = undefined;
        else if (!f.gathers) want = exhaled(want, p);
      }
      const at: IdlePose = {
        dx: sprite.x - f.home,
        angle: sprite.angle,
        sx: sprite.scaleX / f.base,
        sy: sprite.scaleY / f.base,
        tool: tool?.angle ?? 0,
      };
      if (!idleReach(at)) continue;
      const to = samePose(at, want) ? want : easePose(at, want, k);
      if (to.dx !== at.dx) sprite.setX(f.home + to.dx);
      if (to.angle !== at.angle) sprite.setAngle(to.angle);
      if (to.sx !== at.sx || to.sy !== at.sy) sprite.setScale(f.base * to.sx, f.base * to.sy);
      if (tool && to.tool !== at.tool) tool.setAngle(to.tool);
    }
  }

  // Each fighter's idle pose now (poseIdle): null holds it as it is. All of
  // them held while the help is up and before the clock first runs (the
  // intro, the opening blow: the clock and the stage stand still), and let
  // go to rest once the fight is decided.
  // - The hero steps in, the blade lifted, at its READY (re-gripping while
  //   it waits) and gets set as its gauge fills (heroStance), let go as its
  //   own action starts (nothing to cue), held frozen (ice keeps it as it
  //   was) and fallen.
  // - The companion dips its head as its gauge fills (petCrouch), held
  //   through its action, whose dash is x only: it pounces head down,
  //   straightening home.
  // - Each standing foe tells as its own gauge fills (foeTell), held through
  //   its action (staged) for its draw-back to take the lean from: let go
  //   then, the lean would come back upright, a step back before the PARRY's
  //   cue. A stuck or reeling foe loses its next action: upright, no tell.
  private idleFighters(): IdleFighter[] {
    const now = this.time.now;
    const hold = this.help.open || this.clockHolds.size > 0 || !this.running;
    const pick = (want: () => IdlePose | null): IdlePose | null => (hold ? null : this.decided ? REST_POSE : want());
    const out: IdleFighter[] = [];
    const hero = this.playerSprite;
    const book = this.idleBook(hero);
    const ready = this.menuOpen || this.atbQueue.includes("act");
    book.readyAt = ready ? (book.readyAt ?? now) : undefined;
    out.push({
      sprite: hero,
      base: HERO_SCALE,
      home: HERO_X,
      tool: this.armed ? this.weaponOverlay : undefined,
      want: pick(() =>
        this.frozen || GameState.player.hp <= 0
          ? null
          : this.staged === hero
            ? REST_POSE
            : heroStance(atbShare(this.atb, "hero"), ready, !!this.reserve, now - (book.readyAt ?? now)),
      ),
    });
    const pet = this.companionSprite;
    if (pet)
      out.push({
        sprite: pet,
        base: COMPANION_SCALE,
        home: COMPANION_X,
        want: pick(() =>
          this.staged === pet ? null : petCrouch(atbShare(this.atb, "companion"), this.atbQueue.includes("companion"), now),
        ),
      });
    for (const f of this.foes) {
      if (!standing(f) || f.down) continue;
      const actor = foeActor(f.slot);
      out.push({
        sprite: f.sprite,
        base: this.enemyBaseScale,
        home: this.homeX(f.sprite),
        gathers: f.poses?.has("gather"),
        want: pick(() =>
          f.stuck || f.staggered
            ? REST_POSE
            : this.staged === f.sprite
              ? null
              : foeTell(atbShare(this.atb, actor), this.atbQueue.includes(actor), now),
        ),
      });
    }
    return out;
  }

  // the sprites among `targets` some tween but the breathing (idleBob) is on
  // now, paused or waiting out its delay too: an action's (poseIdle)
  private tweened(targets: Phaser.GameObjects.Sprite[]): Set<Phaser.GameObjects.Sprite> {
    const breathing = new Set<Phaser.Tweens.BaseTween | undefined>([this.heroIdle, this.companionIdle, ...this.foes.map((f) => f.idle)]);
    const out = new Set<Phaser.GameObjects.Sprite>();
    for (const tw of this.tweens.getTweens()) {
      if (breathing.has(tw) || tw.isDestroyed() || tw.isPendingRemove() || tw.isFinished()) continue;
      for (const t of targets) if (tw.hasTarget(t)) out.add(t);
    }
    return out;
  }

  // an action of `sprite`'s has just ended (runBattle): it breathes out once
  // home and free (poseIdle, battleIdle EXHALE_*)
  private breatheOut(sprite: Phaser.GameObjects.Sprite): void {
    this.idleBook(sprite).exhaleDue = this.time.now;
  }

  private idleBook(sprite: Phaser.GameObjects.Sprite): IdleBook {
    let book = this.idleBooks.get(sprite);
    if (!book) {
      book = {};
      this.idleBooks.set(sprite, book);
    }
    return book;
  }

  // A win: the hero hops twice, the companion a beat behind. On y, so each
  // one's breathing holds meanwhile and takes up again where it left off (as
  // for the companion's dash). Left out under reduced motion, as the
  // breathing is. 0.52s at 1x.
  private victoryHop(): void {
    if (reducedMotion()) return;
    const hop = (sprite: Phaser.GameObjects.Sprite, idle: Phaser.Tweens.Tween | undefined, height: number, delay: number) => {
      idle?.pause();
      this.tweens.add({
        targets: sprite,
        y: sprite.y - height,
        duration: this.anim(130),
        delay,
        ease: "Quad.easeOut",
        yoyo: true,
        repeat: 1,
        onComplete: () => idle?.resume(),
      });
    };
    // once the walk home from the blow that won (tail) is done: hopping on
    // the way back, the companion's breathing came back mid-hop as its walk
    // ended
    const hero = this.playerSprite;
    const homeAgain = this.clearTail(hero);
    void homeAgain.then(() => hero.active && hop(hero, this.heroIdle, 24, 0));
    const pet = this.companionSprite;
    if (pet) void Promise.all([homeAgain, this.clearTail(pet)]).then(() => pet.active && hop(pet, this.companionIdle, 18, this.anim(90)));
  }

  // A RUN that works: the hero darts off the left edge as it would lunge
  // (afterimages and all, the gear along with it), the companion a beat
  // behind, while "You escaped!" types. Still facing the camera, as in a
  // lunge. 0.32s at 1x.
  private runOff(): Promise<void> {
    this.heroIdle?.stop();
    this.companionIdle?.stop();
    if (this.companionSprite) {
      // its walk home from a bite just made (tail) done before it runs too
      void this.clearTail(this.companionSprite, this.anim(60));
      this.tweens.add({ targets: this.companionSprite, x: -120, delay: this.anim(60), duration: this.anim(320), ease: "Sine.easeIn" });
    }
    return this.tweenPromise(this.playerSprite, { x: -120, ease: "Sine.easeIn" }, this.anim(320), this.ghostTrail(this.playerSprite));
  }

  private async castProjectile(spell: Spell): Promise<void> {
    const [shot, burst] = SPELL_FX[spell.name] ?? SPELL_FX.NOVA;
    const x = this.playerSprite.x + (spell.ultimate ? ORB_START_X : SHOT_START_X);
    const y = this.playerSprite.y - 20;
    // the sheets fly rightwards, turned to aim at the foe; 8 frames of 30ms a
    // flight (fx.ts SHOT_SPAN); at its place, which it may still be walking
    // home to (homeX)
    const [toX, toY] = [this.homeX(this.enemySprite), this.enemySprite.y];
    const flight = this.anim(SHOT_MS, SHOT_MIN_MS);
    void this.clearTail(this.enemySprite, flight - 2 * TWEEN_LAG_MS);
    const fb = loopFx(this, shot, x, y, this.anim(30)).setRotation(Math.atan2(toY - y, toX - x));
    await this.tweenPromise(fb, { x: toX, y: toY }, flight);
    fb.destroy();
    this.fxOn(this.enemySprite, burst, SPELL_BURST_MS, SPELL_BURST_MIN_MS).setDepth(SPELL_BURST_DEPTH);
    this.glowBurst.setPosition(this.enemySprite.x, this.enemySprite.y);
    this.glowBurst.explode(12);
    shake(this.cameras.main, 100, 0.008);
  }

  // NOVA: light gathers on the hero, one bright bolt, then three staggered
  // blasts across the target under a long shake and flash — castProjectile,
  // hitBurst and the camera effects reused, just stacked. Sfx.nova() is
  // timed so its low boom lands on the last blast. An ALL spell: the same
  // blasts across each of a pack's `others` with the target's.
  private async castNova(spell: Spell, others: readonly Phaser.GameObjects.Sprite[] = []): Promise<void> {
    this.glowBurst.setPosition(this.playerSprite.x, this.playerSprite.y);
    this.glowBurst.explode(20);
    flash(this.cameras.main, 150, 255, 255, 255);
    await this.wait(this.anim(250));
    await this.castProjectile(spell);
    for (const [dx, dy] of [
      [-44, -32],
      [40, 28],
      [0, 0],
    ]) {
      for (const foe of [this.enemySprite, ...others]) {
        const x = foe.x + dx;
        const y = foe.y + dy;
        // 2x, every battler's scale: at a boss's old 3x the outer blasts
        // reached the enemy window
        playFx(this, "fx-nova", x, y, this.anim(360)).setDepth(SPELL_BURST_DEPTH);
        this.hitBurst.setPosition(x, y);
        this.hitBurst.explode(14);
      }
      this.holdStage(this.anim(360));
      await this.wait(this.anim(110));
    }
    shake(this.cameras.main, 380, 0.02);
    // the last blast's wash as a wound-up strike's: short and half, the
    // numbers readable through it (at 220ms and full it lay over them)
    flash(this.cameras.main, this.anim(STRIKE_FLASH_MS, STRIKE_FLASH_MIN_MS), 245, 208, 254, STRIKE_FLASH);
  }

  // The status sheets this fight can come to show, baked over the opening's
  // frames (statusFx warm) rather than on the turn each first lands, and only
  // those: a sheet nothing here can set off would be a texture and its time
  // for nothing. Each in the tint it will be shown in: an enraged boss's
  // ENRAGE_TINT, the purple a foe's poison tick fills it with (enemyDotTick),
  // the hero's poison untinted where it lands and multiplied purple on its
  // ticks (poisonTick).
  private warmStatuses(): void {
    const hero = this.playerSprite;
    const spells = this.knownSpells();
    const skills = this.knownSkills();
    // a spell's or skill's side effect, where spellEffectCanLand could ever let it
    const casts = (kind: SkillEffect): boolean =>
      spells.some((s) => s.effect?.kind === kind) || skills.some((s) => s.effect?.kind === kind);
    const pal = COMPANION_SKILLS[GameState.companion ?? ""];
    const warm = (target: Phaser.GameObjects.Sprite, kind: StatusKind, tint?: number, mode?: Phaser.TintModes): void =>
      this.statusFx.warm(target, kind, tint, mode);
    // the hero's sheets each once, whichever of a pack's kinds asks first
    // (statusFx only knows one is baked once its bake is in)
    const heroWarmed = new Set<string>();
    const warmHero = (kind: StatusKind, tint?: number): void => {
      if (heroWarmed.has(`${kind}${tint ?? ""}`)) return;
      heroWarmed.add(`${kind}${tint ?? ""}`);
      warm(hero, kind, tint);
    };
    // Each kind of foe's own, a pack's kinds each once (two of a kind are one
    // texture), the one met first
    const kinds = this.foes.filter((f, i) => this.foes.findIndex((o) => o.enemy.name === f.enemy.name) === i);
    for (const [i, kin] of kinds.entries())
      this.withFoe(kin, () => {
        const foe = this.enemySprite;
        const { name, special } = this.enemy;
        // a status the foe's move leaves (monsters.ts "afflict") or its special
        const status = this.enemy.move?.status ?? this.enemy.move2?.status ?? special?.kind;
        const big = this.enemy.boss || this.enemy.giant;
        // How the foe dies, first: a first-turn blow can fell it, played some 0.7s
        // in after a quick FIGHT and Z, before any status can land. Behind a Lv30
        // hero's 34 move sheets (1.2s of the warm) a shatter was baked on the spot
        // there (25ms, headless); baked off the foe's "@hd" picture (statusFx
        // hdBody) a death is the dearest sheet of the battle (a shatter 80ms), and
        // behind the status sheets it was in at 0.77s.
        const death = this.deathOf();
        if (death) warm(foe, death);
        // then what it moves in between its poses, and the hero's
        if (i === 0 && this.sheetHero) this.warmCuts(SHEET_HERO);
        this.warmCuts(this.enemy.texture);
        // a boss's move's sheet (bossSheets.ts): its first HP mark is some rounds off
        const moveFx =
          this.enemy.move && (this.enemy.move.kind === "flurry" ? this.enemy.move.at && CLUB_FX : MOVE_FX[this.enemy.move.name]?.key);
        if (moveFx) warmFx(this, [moveFx]);
        // Off its "rage" pose where it has one, which it roars in (enrage), and
        // off its plain picture as ever: an enrage under a sheet already up
        // keeps the texture it wears (poseForSheet), and one comes as a
        // parried CHG's stun stars still circle it (its turn's enrage is
        // checked before the stagger spends it) or a DOT's tick plays out.
        // Its pose's alone, that one was baked there and then.
        const roar = kin.poses?.get("rage");
        if (big && roar) this.statusFx.warm(foe, "rage", ENRAGE_TINT, undefined, roar);
        if (big) warm(foe, "rage", ENRAGE_TINT);
        // BOLT's shock and WEB SNARE skip bosses and giants; a parried wind-up's
        // strike (staggered) doesn't, but a breath can't be parried
        const reels = !!BOSS_TELLS[name] && !BREATHS[name];
        if (!big && casts("shock")) warm(foe, "shock");
        if (reels || (!big && (casts("shock") || pal?.kind === "snare"))) warm(foe, "stun");
        if ((casts("burn") && !BURN_PROOF.includes(name)) || pal?.dot === "BRN") warm(foe, "burn");
        if ((casts("chill") && !CHILL_PROOF.includes(name)) || pal?.kind === "chill") warm(foe, "chill");
        // VENOM STING's or THORNS' poison, landing (landSkillEffect) and ticking
        // in the same purple
        if (pal?.dot === "PSN" || casts("poison")) warm(foe, "poison", PSN_TINT, Phaser.TintModes.FILL);
        // the hero's own, where they always came: after the first kind's
        if (i === 0 && spells.some((s) => s.kind === "heal")) warmHero("heal");
        if (i === 0 && spells.some((s) => s.kind === "ward")) warmHero("ward");
        // a resist accessory stops the status outright; a MOON TEA only sometimes
        if (status === "poison" && !GameState.resists("poison")) {
          warmHero("poison");
          warmHero("poison", PSN_TINT);
        }
        if ((status === "freeze" || special?.kind === "freeze" || BOSS_TELLS[name]?.freezes) && !GameState.resists("freeze"))
          warmHero("freeze");
        if (special?.kind === "regen") warm(foe, "regrow");
      });
    const pet = this.companionPoses && this.companionKind();
    if (pet && !this.textures.exists(`${pet}@pet-swing`)) this.warmCuts(pet);
    // The hero's fall (soulFx.ts), ahead of the move sheets when it is a blow
    // or two from it, behind them otherwise (below).
    const frail = GameState.player.hp <= GameState.effMaxHp() * SOUL_WARM_HP;
    if (frail && !this.sheetHero) warmSoul(this, hero);
    // The hero's moves' sheets (skillFx.ts, techFx.ts), wanted from the first
    // turn: the last move used, then the companion's (fx.ts COMPANION_SHEETS:
    // its first skill comes after the hero's first turn at the soonest), then
    // the rest the strongest first, as a high-level hero reaches for the late
    // moves. In the order learned, VOID and BLACK HOLE came 1.1-1.2s in, and
    // one cast on the first turn baked its sheet on the spot (26-46ms).
    // lastSkill is the page's own, so a session's first battle, the one whose
    // warm bakes them all for the rest of it, goes by level alone.
    const sheetsOf = (s: Skill): string[] => (s.style === "blow" ? SKILL_SHEET_KEYS[s.name] : TECH_SHEET_KEYS[s.name]);
    const last = skills.find((s) => s.name === lastSkill);
    if (last) warmFx(this, sheetsOf(last));
    const skillFx = pal && SKILL_FX[pal.name];
    if (skillFx) warmFx(this, skillFx.back ? [skillFx.back, skillFx.key] : [skillFx.key]);
    if (pal?.kind === "pilfer") warmFx(this, ["fx-coin"]);
    const rest = new Set(
      skills
        .filter((s) => s !== last)
        .sort((a, b) => b.learnLevel - a.learnLevel)
        .flatMap(sheetsOf),
    );
    if (rest.size > 0) warmFx(this, [...rest]);
    if (!frail && !this.sheetHero) warmSoul(this, hero);
  }

  // How the foe dies, if not in fx-poof: its own kind's way (a creature of
  // ice shatters, one of fire burns away, stone turns to a statue and bursts,
  // an ARENA bout's too), else unmade
  // into motes in the ABYSS
  private deathOf(): StatusKind | null {
    const { name } = this.enemy;
    if (SHATTER_KIN.includes(name)) return "shatter";
    if (BURNAWAY_KIN.includes(name)) return "dissolve";
    if (PETRIFY_KIN.includes(name)) return "petrify";
    return this.abyss ? "disintegrate" : null;
  }

  // The foe going down. A death of its own (deathOf, statusFx.ts) takes its
  // body over and hides the sprite when it breaks up, its shadow with it; in
  // its own colours, so an enraged boss's red goes out of it as it dies.
  // Else a poof on the ground under it (a flier's too), the sprite swelling
  // as it fades. Returns the ms till its body is gone (breakOf).
  // Once a foe: a fall already under way (struck: from the blow that felled
  // it) is left to play, the ms till its body is gone what is left of them.
  private fell(): number {
    const f = this.foe;
    if (f.goneAt !== null) return Math.max(0, f.goneAt - this.time.now);
    this.settleEnemyScale();
    this.restPose(f);
    const death = this.deathOf();
    let ms = 0;
    if (death) {
      this.enemySprite.clearTint();
      this.statusOn(this.enemySprite, death, DEATH_FX_MS);
      ms = Math.round(this.anim(DEATH_FX_MS) * breakOf(death));
    } else {
      this.tweenPromise(this.enemySprite, { scale: this.enemyBaseScale * 1.15, alpha: 0 }, this.anim(350));
      playFx(this, "fx-poof", this.enemySprite.x, this.foe.groundY, this.anim(1200), this.enemyBaseScale);
    }
    f.goneAt = this.time.now + ms;
    return ms;
  }

  // The foe in focus struck by a blow of the hero's side, its HP already
  // down: felled by it, it starts to fall now (fell), not once the action
  // and its line are done (victory, foeFalls), when the poof came 23-26
  // frames after the blow (critic, 2026-11-27); and if it was the last one
  // standing, the blow is marked as the fight's end (finishBlow). `crit`:
  // the blow's, for its shake.
  private struck(crit: boolean): void {
    const f = this.foe;
    if (f.enemy.curHp > 0 || f.goneAt !== null) return;
    f.idle?.stop();
    if (!this.foes.some((o) => o !== f && standing(o))) this.finishBlow(crit);
    this.fell();
    this.downs += 1;
    if (this.downs > 1) this.downWord(this.downs);
  }

  // More than one foe felled by one action (struck): "x2 DOWN!", "x3 ..."
  // as each goes, the last in place of the one before, on FIRST STRIKE's row
  // (OPENING_WORD_Y) at AMBUSH!'s x. "x5 DOWN!" is 8 glyphs at size 6, 192px:
  // x 464..656, right of the hero (to x 384) and left of the plates (from x
  // 682), under the stat windows (y 202).
  private downWord(n: number): void {
    this.downText?.destroy();
    const t = this.add
      .pixelText(OPENING_AMBUSH_X, OPENING_WORD_Y, `x${n} DOWN!`, retroStyle(6, "#fde047"))
      .setOrigin(0.5)
      .setStroke("#1a1028", 4)
      .setDepth(1)
      .setScale(POPUP_POP);
    this.downText = t;
    this.tweens.chain({
      targets: t,
      tweens: [
        { scale: 1, duration: this.anim(POPUP_POP_MS, POPUP_POP_MIN_MS), ease: "Quad.easeOut" },
        {
          alpha: 0,
          y: OPENING_WORD_Y - 24,
          delay: this.anim(LIMIT_WORD_MS, LIMIT_WORD_MIN_MS),
          duration: this.anim(POPUP_FADE_MS, POPUP_FADE_MIN_MS),
        },
      ],
      onComplete: () => {
        if (this.downText === t) this.downText = undefined;
        t.destroy();
      },
    });
  }

  // The blow that ends a fight: its boom (sfxKit finish), its shake half
  // again as strong and long,
  // FIGHT's or LIMIT BREAK's freeze KILL_STOP_MS (lunge, `finisher`), and
  // KILL_SLOW_MS of real time at KILL_SLOW of the scene's pace, its tweens,
  // timers and sparks (not under the OS's reduced motion). The UI's tweens
  // slow with it (the numbers, the plates' mark), but the fight is decided
  // with this blow: the clock's gauges, the PARRY and the PERFECT, which
  // keep real time, have nothing left to time.
  private finishBlow(crit: boolean): void {
    const [ms, k] = crit ? SHAKE_CRIT : SHAKE_HIT;
    // over the blow's own, started a moment before (a shake running keeps
    // going unless forced: this one was lost)
    shake(this.cameras.main, ms * KILL_SHAKE, k * KILL_SHAKE, true);
    Sfx.emit("finish");
    this.finisher = true;
    if (reducedMotion()) return;
    this.timeScale(KILL_SLOW);
    // the scene clock runs at KILL_SLOW meanwhile, so this many of its ms
    // are KILL_SLOW_MS of real time
    this.time.delayedCall(KILL_SLOW_MS * KILL_SLOW, () => this.timeScale(1));
  }

  // the scene's pace: its tweens, timers and particle bursts
  private timeScale(k: number): void {
    this.tweens.timeScale = k;
    this.time.timeScale = k;
    for (const e of [this.hitBurst, this.glowBurst, this.coinBurst, this.catchBurst]) if (e) e.timeScale = k;
  }

  // a status or recovery effect on a battler for ms (at BATTLE SPEED), at the
  // battler's own scale (2x, a boss's or giant's too)
  private statusOn(sprite: Phaser.GameObjects.Sprite, kind: StatusKind, ms: number, min = 0): void {
    const played = this.anim(ms, min);
    this.poseForSheet(sprite, kind, played);
    this.statusFx.play(sprite, kind, played);
  }

  // Stars round the foe's head from the moment `stuck` is set (BOLT's shock,
  // WEB SNARE) until the turn it costs has been said, or the foe falls first
  private showStun(): void {
    if (this.foe.stunStars) return;
    this.poseForSheet(this.enemySprite, "stun", 0);
    this.foe.stunStars = this.statusFx.loop(this.enemySprite, "stun");
  }

  private hideStun(): void {
    this.foe.stunStars?.();
    this.foe.stunStars = undefined;
  }

  // HP or MP back from the bag (or the SLIME's GOO HEAL): a ring rolls out
  // round the hero's feet, in its colour (fx.ts fx-restore-*), as the bag
  // shows it in the field; in place of the green glow burst, which MP had none of
  private ringOn(key: string): void {
    playFx(this, key, this.playerSprite.x, GROUND_Y, this.anim(RESTORE_FX_MS));
  }

  // a sheet played over a battler for ms (at BATTLE SPEED), at the foe's
  // scale as the sprite itself is (2x, a boss's or giant's too); on the hero
  // it turns to face left, the way the foe's blows go
  private fxOn(sprite: Phaser.GameObjects.Sprite, key: string, ms: number, min = 0): Phaser.GameObjects.Sprite {
    const played = this.anim(ms, min);
    // played on under the next action (holdStage), which lands no blow
    // before it is gone (LINE_BEAT_MS)
    this.holdStage(played);
    return playFx(this, key, sprite.x, sprite.y, played, this.enemyBaseScale, sprite === this.playerSprite);
  }

  // One of the game's own blows (blowFx.ts) over a battler, on the stage as
  // long as fxOn's sheets; mirrored on the hero, the way the foe's blows go.
  private blowOn(sprite: Phaser.GameObjects.Sprite, fx: OwnFx): Phaser.GameObjects.Sprite {
    return this.blowAt(sprite.x, sprite.y, fx, this.anim(HIT_FX_MS, HIT_FX_MIN_MS), sprite === this.playerSprite);
  }

  private blowAt(x: number, y: number, fx: OwnFx, ms: number, left = false): Phaser.GameObjects.Sprite {
    this.holdStage(ms);
    const shown = playOwn(this, fx, x, y, { scale: BLOW_CELL, left });
    shown.anims.timeScale = fx.ms / ms;
    return shown;
  }

  // A blow's light on the picture behind `sprite` and on its ground, and the
  // mark it leaves there (blowLight.ts): right over the backdrop's dimmer,
  // under everything that fights.
  private lightOn(sprite: Phaser.GameObjects.Sprite, color: number, power: number, mark?: Mark): void {
    const ms = this.anim(BLOW_LIGHT_MS, BLOW_LIGHT_MIN_MS);
    blowLight(this, { x: sprite.x, y: sprite.y, ground: this.groundOf(sprite), color, power, mark, ms, soft: soft(), over: this.dimmer });
  }

  // an animation's duration at the player's BATTLE SPEED, never below min
  private anim(ms: number, min = 0): number {
    return Math.max(min, Math.round(ms / GameState.battleSpeed));
  }

  private wait(ms: number): Promise<void> {
    return new Promise((resolve) => this.time.delayedCall(ms, resolve));
  }

  // A hit's number, `size` (a crit's 4 more; an ALL move's rest's smaller,
  // SPLASH_POP_SIZE), popped out larger (a crit's the most). An ALL move's
  // rest pop out half as much: five foes 108px apart, a three-digit number
  // of theirs (100px) at 1.5x lay across both its neighbours'.
  private flashDamage(x: number, y: number, amount: number, crit = false, size = 10): HeldPopup {
    const pop = crit ? POPUP_CRIT_POP : POPUP_POP;
    const text = crit ? `${amount}!` : String(amount);
    return this.popNumber(
      x,
      y,
      text,
      crit ? size + 4 : size,
      crit ? "#ff5555" : "#ffdd44",
      crit ? 200 : 160,
      size < 10 ? 1 + (pop - 1) / 2 : pop,
    );
  }

  // A multi-hit move's hit on `f` (castSkill: its target, and each foe an
  // ALL one strikes beside it): one number a foe, its running total, popped
  // again on each hit while it is still up, a crit's "!" and red once any
  // hit has been one (in the plain size: a crit's bigger glyphs would grow
  // it mid-count). A number a hit, 40px apart on the target, ran together
  // ("57" for 5 and 7) and stacked up to the ceiling over the foes beside
  // it, where theirs met (critic, 2026-11-27).
  private tallyDamage(f: Foe, x: number, y: number, dmg: number, crit: boolean, size: number): void {
    const prev = this.tallies?.get(f);
    const total = (prev?.total ?? 0) + dmg;
    const anyCrit = !!prev?.crit || crit;
    const text = anyCrit ? `${total}!` : String(total);
    const color = anyCrit ? "#ff5555" : "#ffdd44";
    if (prev && this.heldNumbers.has(prev.held)) {
      prev.total = total;
      prev.crit = anyCrit;
      this.rePop(prev.held, text, color, size < 10 ? 1 + (POPUP_POP - 1) / 2 : POPUP_POP);
      return;
    }
    const held = this.popNumber(x, y, text, size, color, anyCrit ? 200 : 160, size < 10 ? 1 + (POPUP_POP - 1) / 2 : POPUP_POP);
    this.tallies?.set(f, { held, total, crit: anyCrit });
  }

  // a held number shown again (tallyDamage): `text` in `color`, popped out
  // from `pop` and held anew
  private rePop(held: HeldPopup, text: string, color: string, pop: number): void {
    held.chain?.stop();
    held.t.setText(text).setColor(color).setScale(1);
    this.clearPopupRoom(held.t, pop, held);
    held.chain = this.holdChain(held, pop);
  }

  // Shoves up (risePopup) every number but `self` that `t` at `pop` times its
  // size would lie over, held or rising: one popped later goes on top of the
  // stack. A rising one was left where it was, and the next one popped where
  // it had risen from lay across it (a pack's 18 on the 6 before it, QA
  // 2026-11-28). One a shove before it in the list dropped (risePopup's
  // cascade) is passed by: its text is gone.
  private clearPopupRoom(t: PixelText, pop: number, self?: HeldPopup): void {
    const box = t.getBounds();
    Phaser.Geom.Rectangle.Inflate(box, (box.width * (pop - 1)) / 2, (box.height * (pop - 1)) / 2);
    for (const n of [...this.heldNumbers, ...this.risingNumbers]) {
      if (n === self || !(this.heldNumbers.has(n) || this.risingNumbers.has(n))) continue;
      if (Phaser.Geom.Rectangle.Overlaps(box, n.t.getBounds())) this.risePopup(n, n.t.getBounds().bottom - box.top + POPUP_STACK_GAP);
    }
  }

  // The highest a popup over x `left`..`right` may reach (keepUnder): under
  // the stat windows (POPUP_TOP), or POPUP_STACK_GAP under the lowest news
  // bubble (popBubble) and pack plate (FoePlates.bottomOver) over any of
  // those x; only the plates whose top is over `from`, the popup's start, if
  // given (flashStatus: a pop over a plate rises away from it), and over
  // those x `inset` in from each end (popNumber: a number's settled width, a
  // plate's edge crossed in its 80ms pop rather than a crit on a pack's WASP
  // put under the SPIDER's plate beside it, below the WASP).
  private popupTop(left: number, right: number, from?: number, inset = 0): number {
    let top = POPUP_TOP;
    for (const c of this.bubbles.values())
      if (c.x - c.width / 2 < right && c.x + c.width / 2 > left) top = Math.max(top, c.y + BUBBLE_RIM + POPUP_STACK_GAP);
    const plate = this.plates?.bottomOver(left + inset, right - inset, from);
    if (plate != null) top = Math.max(top, plate + POPUP_STACK_GAP);
    return top;
  }

  // A popup's start and end y (popNumber, flashStatus) kept from `top`
  // (popupTop): one whose rise, from `start` to `end`, would reach over it
  // pops whole just under it (at `pop` times its height `h`), or at `from` if
  // that is lower, and rises only the room that leaves: none for
  // POPUP_MIN_RISE, which under a plate started it on the foe's middle and
  // under the hero's bubble on its face. Under the hero's bubble a tip's
  // second row lay under the first blow's number and DEFEND (QA, 2026-11-28).
  private keepUnder(top: number, h: number, pop: number, from: number, start: number, end: number): [number, number] {
    if (end - h / 2 >= top) return [start, end];
    return [Math.max(from, top + (h * pop) / 2), top + h / 2];
  }

  private flashHeal(x: number, y: number, amount: number): void {
    this.popNumber(x, y, `+${amount}`, 10, "#4ade80", 160);
  }

  // A damage or heal number that pops out of the fighter at (x, y) and rises
  // toward y - rise, but stops with its top edge at POPUP_TOP, under the stat
  // windows (y 24..200) that sit over both fighters' columns: from y - 80
  // they ran up over the COMBO line and HP bar, and a boss's or a crit on the
  // hero over the MP line. A flier's head can be up at y 256 (stand()), so
  // its numbers may start on its body and rise POPUP_MIN_RISE; a foe on the
  // ground's start over its head, as the hero's do. Outlined as text on the
  // art is (AGENTS.md), since it can cross the fighter. Popped out larger and
  // held still before it rises (POPUP_POP and on), kept on the screen at its
  // largest. `pop`: how much larger it starts. Under a news bubble or a pack's
  // plate it keeps under it (keepUnder): a pack foe's number is on its body,
  // the plate and the target's mark over it whole.
  private popNumber(x: number, y: number, text: string, size: number, color: string, rise: number, pop = POPUP_POP): HeldPopup {
    const t = this.add
      .pixelText(x + 40, 0, text, retroStyle(size, color))
      .setOrigin(0.5)
      .setStroke("#1a1028", 4)
      // over an effect sheet, even one started after it
      .setDepth(1);
    // kept on the screen, outline and all: over a pack's far foe (x 1100) a
    // five-glyph crit's ran 2px past its right edge
    const half = (t.getBounds().width * pop) / 2;
    t.setX(Phaser.Math.Clamp(t.x, half, GAME_WIDTH - half));
    const endY = Math.max(y - rise, POPUP_TOP + t.height / 2);
    const top = this.popupTop(t.x - half, t.x + half, undefined, half - half / pop);
    const [startY, stopY] = this.keepUnder(top, t.height, pop, y - 80, Math.max(y - 80, endY + POPUP_MIN_RISE), endY);
    t.setY(startY);
    return this.holdPopup(t, stopY, pop);
  }

  // A popped number or label `t` held where it is (popNumber, flashStatus),
  // from `pop` times its size, then risen to `endY` and faded (risePopup).
  // One still held where this one pops (at its popped size) is pushed up
  // clear of it and goes on up from there: a multi-hit's numbers (a row 40px
  // apart on the target, one spot on each foe beside it an ALL move strikes)
  // came 100-200ms apart, and held they lay on each other ("1143" for 16, 14
  // and 13) where rising at once had parted them.
  private holdPopup(t: PixelText, endY: number, pop: number): HeldPopup {
    this.clearPopupRoom(t, pop);
    t.setScale(pop);
    const held: HeldPopup = { t, endY };
    held.chain = this.holdChain(held, pop);
    this.heldNumbers.add(held);
    return held;
  }

  // a held popup's pop and hold (holdPopup, rePop), then its rise (risePopup)
  private holdChain(held: HeldPopup, pop: number): Phaser.Tweens.TweenChain {
    held.t.setScale(pop);
    return this.tweens.chain({
      targets: held.t,
      tweens: [
        { scale: 1, duration: this.anim(POPUP_POP_MS, POPUP_POP_MIN_MS), ease: "Quad.easeOut" },
        { y: held.t.y, duration: this.anim(POPUP_HOLD_MS, POPUP_HOLD_MIN_MS) },
      ],
      onComplete: () => this.risePopup(held),
    });
  }

  // A held number (popNumber) rising and fading out, gone at the end; its
  // hold over, or cut short by one popping over it (`push`: how far up it is
  // shoved first, and out at once if that is past its top). One already
  // rising is shoved the same way and fades on from there.
  private risePopup(n: HeldPopup, push?: number): void {
    const held = this.heldNumbers.delete(n);
    if (!held && !this.risingNumbers.has(n)) return;
    if (push !== undefined) {
      n.chain?.stop();
      // shoved at once: eased up over 80ms, the two lay on each other 4-5
      // frames as the new one popped
      // past its top (the stat windows' edge, a bubble's or a plate's), it
      // goes at once: faded there, the ones shoved up together met on that
      // row (critic, 2026-11-27)
      const to = n.t.y - push;
      if (to < n.endY) {
        this.dropPopup(n);
        return;
      }
      n.t.setScale(1).setY(to);
      // and so on up the stack: shoved onto a crit still rising over it,
      // the two lay on each other to the end (touch, a pack, 2026-11-28)
      this.clearPopupRoom(n.t, 1, n);
    }
    this.fadePopup(n);
  }

  // `n` rising from where it is to its top and fading out from its alpha now,
  // gone at the end (risePopup); one already rising starts again from there
  // (shoved, or its top lowered under a bubble that came up, popBubble)
  private fadePopup(n: HeldPopup): void {
    n.rise?.stop();
    this.risingNumbers.add(n);
    n.rise = this.tweens.add({
      targets: n.t,
      y: n.endY,
      alpha: 0,
      duration: this.anim(POPUP_FADE_MS, POPUP_FADE_MIN_MS) * n.t.alpha,
      ease: "Sine.easeIn",
      onComplete: () => {
        n.rise = undefined;
        this.dropPopup(n);
      },
    });
  }

  private dropPopup(n: HeldPopup): void {
    this.heldNumbers.delete(n);
    this.risingNumbers.delete(n);
    n.chain?.stop();
    n.rise?.stop();
    n.t.destroy();
  }

  // the foe in focus's HP, in its window when it is the target (a pack's
  // others' on their plates, tickAtb)
  private updateEnemyHp(): void {
    if (this.onTarget) {
      this.enemyHpText.setText(`HP ${this.enemy.curHp}/${this.enemy.hp}`);
      this.enemyHpBar.set(this.enemy.curHp, this.enemy.hp, this.hpBarFoe !== this.foe);
      this.hpBarFoe = this.foe;
    }
    this.syncLimit();
    // its tags go with the blow that fells it, not a line or two later
    if (this.enemy.curHp <= 0) this.updateEnemyStatus();
  }

  // hit flashes clearTint the enemy sprite, which would also strip a boss's
  // enrage glow; re-apply it afterwards
  private restoreEnemyTint(): void {
    this.enemySprite.clearTint();
    // falling (fell) in its own colours
    if (this.foe.goneAt !== null) return;
    if (this.foe.enraged) this.enemySprite.setTint(ENRAGE_TINT);
    else if (this.foe.backRow) this.enemySprite.setTint(BACK_ROW_SHADE);
  }

  private comboBonus(combo = this.combo): number {
    return comboBonus(combo) * (1 + GameState.perk("flow"));
  }

  // "COMBO x8  +70%" in its tier's colour (COMBO_TIERS), blinking at the
  // cap (COMBO_BLINK_ALPHA); nothing under two
  private updateCombo(): void {
    const parts = [this.comboText, this.comboCount, this.comboBonusText];
    this.tweens.killTweensOf(parts);
    for (const t of parts) t.setAlpha(1);
    if (this.combo < 2) {
      for (const t of parts) t.setText("");
      return;
    }
    const color = COMBO_TIERS.find(([from]) => this.combo >= from)?.[1] ?? COMBO_TIERS[COMBO_TIERS.length - 1][1];
    const glyph = 6 * PIXEL;
    this.comboText.setText("COMBO").setColor(color);
    const count = `x${this.combo}`;
    // "COMBO" and a glyph's gap, the count, two glyphs' gap, the bonus
    const countX = this.comboText.x + 6 * glyph + (count.length * glyph) / 2;
    this.comboCount.setText(count).setColor(color).setPosition(countX, COMBO_Y).setScale(1);
    this.comboBonusText
      .setText(`+${Math.round(this.comboBonus() * 100)}%`)
      .setColor(color)
      .setPosition(countX + (count.length * glyph) / 2 + 2 * glyph, COMBO_Y);
    if (this.combo >= COMBO_CAP && !reducedMotion())
      this.tweens.add({ targets: parts, alpha: COMBO_BLINK_ALPHA, duration: COMBO_BLINK_MS, yoyo: true, repeat: -1 });
  }

  // one more hit in the combo: a FIGHT, or a weakness spell's CHAIN; its
  // count pops out at COMBO_POP and settles (from its middle, so even "x99"
  // at 1.4x stays clear of the window's edges and the tags over it)
  private addCombo(): void {
    this.combo += 1;
    if (this.combo >= COMBO_CAP && !this.practice) GameState.quest.comboCapped = true;
    this.updateCombo();
    if (this.combo < 2) return;
    this.comboCount.setScale(COMBO_POP);
    this.tweens.add({ targets: this.comboCount, scale: 1, duration: this.anim(COMBO_POP_MS, COMBO_POP_MIN_MS), ease: "Quad.easeOut" });
  }

  private resetCombo(): void {
    this.combo = 0;
    this.updateCombo();
  }

  private updatePlayerStats(): void {
    this.playerHpText.setText(`HP ${GameState.player.hp}/${GameState.effMaxHp()}`);
    this.playerMpText.setText(`MP ${GameState.player.mp}/${GameState.player.maxMp}`);
    this.playerHpBar.set(GameState.player.hp, GameState.effMaxHp());
    this.playerMpBar.set(GameState.player.mp, GameState.player.maxMp);
    this.syncLimit();
    // the menu's greys follow (a SAP's MP, a HEAL's HP): lit while the gauge
    // fills too, it is no longer redrawn only at a READY (paintMenu)
    if (this.menuTexts[0]?.active && this.menuTexts[0].visible) this.paintMenu();
  }

  // the bar of the figures at (x, y), empty until its first value
  // (update*Stats / updateEnemyHp)
  private statBar(x: number, y: number, look: BarLook): Bar {
    return new Bar(this, x, y + 26, STAT_BAR_W, STAT_BAR_H, look, { depth: STAT_DEPTH });
  }

  // The LIMIT gauge (limit.ts) in the hero's window, on a row of its own
  // between the name and the HP row (HeroRows), at retroStyle(4): "LIMIT" (x
  // 64..144), its bar (152..278, level with the glyphs' middle) and how full
  // it is ("100%" to x 352). The label leads the bar and three notches
  // cut it into quarters, so it reads as a charge of its own: as a bare bar
  // with its label after it, it sat over "HP" as HP's bar would. Full, the
  // row turns gold, the figure becomes the key and what it does ("L:BREAK!",
  // touch "TAP:BREAK!" to x 448, where the row is the button, LIMIT_TAP),
  // bar and figure blink and a light runs along the bar. Inside the window's
  // 476; the status tags start a row lower.
  private addLimitGauge(): void {
    this.limit = this.practice ? LIMIT_MAX : GameState.limit;
    this.limitSeenHero = GameState.player.hp;
    for (const f of this.foes) f.seenHp = f.enemy.curHp;
    const y = this.heroRows.limit;
    this.limitLabel = this.add.pixelText(64, y, "LIMIT", retroStyle(4, "#f9a8d4")).setDepth(STAT_DEPTH);
    this.limitBar = new Bar(this, LIMIT_BAR_X, y + 4, LIMIT_BAR_W, STAT_BAR_H, LIMIT_LOOK, { depth: STAT_DEPTH, parts: 4 });
    this.limitText = this.add.pixelText(LIMIT_NOTE_X, y, "", retroStyle(4, DIM_TEXT)).setDepth(STAT_DEPTH);
    this.tweens.add({
      targets: [this.limitBar.ink, this.limitText],
      alpha: LIMIT_BLINK_ALPHA,
      duration: 420,
      yoyo: true,
      repeat: -1,
      paused: true,
    });
    this.drawLimit();
  }

  private drawLimit(): void {
    const full = limitFull(this.limit);
    this.limitBar.setLook(full ? LIMIT_FULL_LOOK : LIMIT_LOOK).set(this.limit, LIMIT_MAX);
    this.limitBar.gleam(full);
    this.limitLabel.setColor(full ? "#fde047" : "#f9a8d4");
    this.limitText
      .setText(
        full
          ? keyHint("L:BREAK!", "TAP:BREAK!", { table: "battle" }) || "BREAK!"
          : `${Math.min(99, Math.floor((this.limit / LIMIT_MAX) * 100))}%`,
      )
      .setColor(full ? "#fde047" : DIM_TEXT);
    const blink = this.tweens.getTweensOf(this.limitBar.ink)[0];
    if (full && !reducedMotion()) blink?.resume();
    else {
      blink?.pause();
      this.limitBar.ink.setAlpha(1);
      this.limitText.setAlpha(1);
    }
  }

  // Brings the gauge up to what both HP figures have lost since it last
  // looked (limit.ts: dealing fills it, being hit fills it faster), plus
  // `bonus` (a PARRY's). Called wherever either figure is redrawn, so every
  // blow, tick and strike is counted without a line in each. The foe's is
  // the one in focus, each foe's last look its own (Foe seenHp), and what is
  // dealt counts against the pack's HP all told (packHp): a pack felled
  // fills it as one foe does, not two to five times as much. The yard's
  // stays full and leaves the saved one alone.
  private syncLimit(bonus = 0): void {
    const dealt = Math.max(0, this.foe.seenHp - this.enemy.curHp);
    const taken = Math.max(0, this.limitSeenHero - GameState.player.hp);
    this.foe.seenHp = this.enemy.curHp;
    this.limitSeenHero = GameState.player.hp;
    // a PARRY is the one thing that brings a bonus: counted for its trophies
    if (bonus > 0 && !this.practice) GameState.feats.parries += 1;
    const was = limitFull(this.limit);
    const gain = (limitDealt(dealt, this.packHp) + limitTaken(taken, GameState.effMaxHp()) + bonus) * (1 + GameState.perk("surge"));
    this.limit = this.practice ? LIMIT_MAX : chargeLimit(this.limit, gain);
    if (!this.practice) GameState.limit = this.limit;
    this.drawLimit();
    if (!was && limitFull(this.limit)) {
      Sfx.emit("limit");
      this.limitBar.flare();
    }
  }

  // LIMIT (L, or a tap on the full gauge): one blow of ATK x2.5 (limit.ts
  // limitDamage), played as the hero's finisher. The backdrop dims under the
  // fighters (LIMIT_DIM) and the hero gathers itself (LIMIT_CHARGE_MS) in a gold
  // rim under the word LIMIT BREAK! (limitCharge); it dashes in and cuts
  // three times LIMIT_CUT_GAP_MS apart, the first two light (a flash, a
  // slash, a nudge), the third the blow itself, under a kill's freeze and a
  // crit's shake half again as hard (finishBlow's, whether it fells or not).
  // The gauge empties and the damage lands with the third cut, all of it: in
  // the rules it is the one blow it always was, its own damage not counted
  // back into the gauge. As FIGHT's crit, it was 1 frame held and gone.
  private async limitBreak(): Promise<void> {
    const total = Math.round(limitDamage(this.heroAtk(), this.enemy.def) * (1 + GameState.perk("break")));
    await this.limitCharge();
    Sfx.attack();
    await this.strikeIn(() => this.limitCut());
    await this.wait(this.anim(LIMIT_CUT_GAP_MS, LIMIT_CUT_GAP_MIN_MS));
    this.meleeHit(false);
    this.limitCut();
    await this.wait(this.anim(LIMIT_CUT_GAP_MS, LIMIT_CUT_GAP_MIN_MS));
    this.finisher = false;
    if (this.armed) {
      this.weaponOverlay.setAngle(-50);
      this.tweens.add({ targets: this.weaponOverlay, angle: WEAPON_DOWN, duration: this.anim(70), ease: "Sine.easeIn" });
      this.slashArc();
    }
    this.nudge(this.playerSprite, 18, [60, 40]);
    Sfx.strike();
    Sfx.critical();
    this.enemy.curHp = Math.max(0, this.enemy.curHp - total);
    this.foe.seenHp = this.enemy.curHp;
    this.foe.limitKill = this.enemy.curHp <= 0;
    if (this.foe.limitKill && !this.practice) GameState.feats.limitKills += 1;
    this.limit = 0;
    this.updateEnemyHp();
    this.flashFoe(0xffffff);
    this.blowOn(this.enemySprite, CUT);
    this.blowOn(this.enemySprite, CRIT);
    this.lightOn(this.enemySprite, HEAT_LIGHT, 1.2, "crack");
    this.flashDamage(this.enemySprite.x, this.enemySprite.y, total, true);
    this.recoil(this.enemySprite, 1, true, this.anim(KILL_STOP_MS, KILL_STOP_MIN_MS));
    this.struck(true);
    // a kill's shake and freeze whether it fells or not (finishBlow shook if it did)
    if (!this.finisher) shake(this.cameras.main, SHAKE_CRIT[0] * KILL_SHAKE, SHAKE_CRIT[1] * KILL_SHAKE, true);
    await this.wait(this.anim(KILL_STOP_MS, KILL_STOP_MIN_MS));
    this.tweens.add({ targets: this.dimmer, alpha: 0, duration: this.anim(LIMIT_DIM_MS, LIMIT_DIM_MIN_MS) });
    this.poseRest();
    await this.say(`LIMIT BREAK! You strike for ${total}!`);
    this.restoreEnemyTint();
  }

  // LIMIT BREAK's gathering (limitBreak): the backdrop dims, the word pops
  // over the hero, the gauge's power-up sounds, and for LIMIT_CHARGE_MS a
  // gold rim burns round the hero (its silhouette 4px out each way behind it,
  // flickering; steady with FLASHES off or the OS's reduced motion) with gold
  // sparks off it; the hero keeps its own colours. Filled the gauge's pink
  // whole, the hero looked hit (its red, 0xff6666; critic, 2026-11-27). The
  // word, 12 glyphs at size 8 (384px), about the hero's middle: x 128..512
  // at y 230..262, under the stat windows (to y 200).
  private async limitCharge(): Promise<void> {
    const hero = this.playerSprite;
    Sfx.emit("limit");
    this.tweens.add({ targets: this.dimmer, alpha: LIMIT_DIM, duration: this.anim(LIMIT_DIM_MS, LIMIT_DIM_MIN_MS) });
    const word = this.add
      .pixelText(hero.x, OPENING_WORD_Y, "LIMIT BREAK!", retroStyle(8, LIMIT_WORD_COLOR))
      .setOrigin(0.5)
      .setStroke("#1a1028", 4)
      .setDepth(1)
      .setScale(POPUP_POP);
    this.tweens.chain({
      targets: word,
      tweens: [
        { scale: 1, duration: this.anim(POPUP_POP_MS, POPUP_POP_MIN_MS), ease: "Quad.easeOut" },
        {
          alpha: 0,
          y: OPENING_WORD_Y - 24,
          delay: this.anim(LIMIT_WORD_MS, LIMIT_WORD_MIN_MS),
          duration: this.anim(POPUP_FADE_MS, POPUP_FADE_MIN_MS),
        },
      ],
      onComplete: () => word.destroy(),
    });
    const charge = this.anim(LIMIT_CHARGE_MS, LIMIT_CHARGE_MIN_MS);
    const flicker = GameState.flashes && !reducedMotion();
    // still while it gathers, so the rim keeps to it
    this.heroIdle?.pause();
    const rim = [
      [-LIMIT_RIM_PX, 0],
      [LIMIT_RIM_PX, 0],
      [0, -LIMIT_RIM_PX],
      [0, LIMIT_RIM_PX],
    ].map(([dx, dy]) => {
      const r = this.add
        .image(hero.x + dx, hero.y + dy, hero.texture.key)
        .setScale(hero.scaleX, hero.scaleY)
        .setFlipX(hero.flipX)
        .setTint(LIMIT_RIM_COLOR)
        .setTintMode(Phaser.TintModes.FILL)
        .setAlpha(LIMIT_RIM_ALPHA);
      this.children.moveBelow(r, hero);
      return r;
    });
    if (flicker) this.tweens.add({ targets: rim, alpha: LIMIT_RIM_ALPHA / 3, duration: LIMIT_FLICKER_MS, yoyo: true, repeat: -1 });
    this.glowBurst.setPosition(hero.x, hero.y).setParticleTint(LIMIT_RIM_COLOR);
    this.glowBurst.explode(12);
    this.time.delayedCall(charge / 2, () => this.glowBurst.setPosition(hero.x, hero.y).explode(10));
    await this.wait(charge);
    this.glowBurst.setParticleTint(0xffffff);
    this.tweens.killTweensOf(rim);
    for (const r of rim) r.destroy();
    this.heroIdle?.resume();
  }

  // a LIMIT BREAK's light cut (limitBreak): the foe flashed and slashed and
  // nudged, the strike's crack, no damage (that is the third cut's)
  private limitCut(): void {
    Sfx.strike();
    this.flashFoe(0xffffff);
    this.blowOn(this.enemySprite, CUT);
    this.lightOn(this.enemySprite, STEEL_LIGHT, PLAIN_LIGHT);
    shake(this.cameras.main, ...SHAKE_HIT);
    this.recoil(this.enemySprite, 1, false, this.anim(HIT_STOP_MS, HIT_STOP_MIN_MS) / 2);
  }

  private async victory(caught = false): Promise<void> {
    this.running = false;
    this.endAtb();
    // What is paid: every foe felled, a pack's down mid-fight (foeFalls) with
    // the last, never one caught or fled; a lone foe, unless caught. The
    // window on the one that ended it (in focus: settleFoes, throwCandy).
    const felled = this.foes.filter((f) => f.enemy.curHp <= 0);
    if (!this.onTarget) this.retarget(this.foe.slot);
    this.foe.idle?.stop();
    // felled the round it was stunned (the companion's blow after BOLT's)
    this.hideStun();
    // its tags go, whatever ended the fight (a catch has put them away as
    // the foe was drawn in, throwCandy)
    for (const f of this.foes) f.gone = true;
    this.updateEnemyStatus();
    this.victoryHop();
    // before anything below: no quest flag, counter, loot, EXP or ending
    if (this.arena) return this.arenaVictory(this.arena);
    if (this.practice) return this.practiceVictory(this.practice);
    // SNATCH's gold comes back with the foe, felled or caught (one of a pack
    // that fled took its own with it)
    // (one felled mid-fight gave its own back then, foeFalls)
    const held = this.foes.reduce((n, f) => n + (f.fled ? 0 : f.snatched), 0);
    if (held > 0) {
      this.snatchBack(held);
      for (const f of this.foes) if (!f.fled) f.snatched = 0;
    }
    // the TROLL KING's flag (arena.ts: what puts it in the ARENA lineup) for
    // beating it or catching it, which takes beating it down first; never
    // from the ABYSS, where nothing sets a flag
    if (!this.abyss && this.enemy.name === ENEMIES.troll.name) GameState.quest.trollDefeated = true;
    // read before the boss branch below sets the flags: only the first MOSS
    // GOLEM / FLAME DRAKE kill (of each HARD MODE cycle, which clears them)
    // rolls the ending / epilogue, a rematch just ends the battle — and the
    // ABYSS is all rematch, even in a HARD MODE cycle that hasn't yet beaten
    // the boss it meets down there as a GUARDIAN (abyss.ts)
    const firstMoss = !caught && !this.abyss && this.enemy.name === ENEMIES.mossGolem.name && !GameState.quest.forestBoss;
    const firstDrake = !caught && !this.abyss && this.enemy.name === ENEMIES.flameDrake.name && !GameState.quest.volcanoBoss;
    if (felled.length > 0) {
      // the streak, the gold, the tallies, the rest, the loot and the EXP
      // (payout.ts settleWin, which an overrun shares), a pack's foes each
      // paying their own and the fight's share paid once
      const [lead, ...rest] = felled;
      const {
        gold: goldGained,
        streakBonus,
        exp,
        found,
        mealHeal,
        lost,
      } = settleWin({
        enemy: lead.enemy,
        rematch: this.rematch,
        abyss: this.abyss,
        elite: this.elite,
        keeper: this.keeperName !== null,
        meal: this.meal?.def ?? null,
        blessing: this.blessing?.def ?? null,
        weakFinish: lead.weakFinish,
        limitKill: lead.limitKill,
        ...(rest.length > 0 && { pack: rest.map((f) => ({ enemy: f.enemy, weakFinish: f.weakFinish, limitKill: f.limitKill })) }),
      });
      this.updatePlayerStats();
      // the fanfare rang with the catch already (throwCandy)
      if (!caught) Sfx.victory();
      // its gold drops on the ground under it (fx.ts) as it goes: out of a
      // death of its own, the coins' flash and puff over a body still whole
      // hid it. A pack's felled before this fell then (foeFalls).
      for (const f of felled) {
        if (f.down) continue;
        this.time.delayedCall(
          this.withFoe(f, () => this.fell()),
          () => playFx(this, "fx-coins", f.sprite.x, f.groundY, this.anim(2800), this.enemyBaseScale),
        );
      }
      if (streakBonus > 0) {
        this.coinBurst.setPosition(this.playerSprite.x, this.playerSprite.y);
        this.coinBurst.explode(10);
      }
      // the streak's and the find's chime after the fanfare, not over it
      if (streakBonus > 0 || found.length > 0) this.time.delayedCall(360, () => Sfx.pickup());
      // The whole payout on one page, where it took five, a Z each (the foe,
      // the gold, the streak, the find, the EXP, then "Battle won!"). Every
      // figure has four digits at most: the biggest purse is an HARD 3 night
      // FLAME DRAKE's first kill on an 8+ streak with PUMPKIN PIE, 3639G
      // (STREAK +1470), EXP +1890. The longest name with them all at four,
      // "GLACIER GOLEM falls! +2599G (STREAK +1050)  EXP +1260", is 53 of a
      // row's 54 glyphs ("is defeated!" made it 59). The second row at most,
      // "Found a HI-POTION & 9 FROST SCALE!  FISH STEW +150 HP", is 53 (an
      // ABYSS GUARDIAN's x3; the KOI FEAST's 18 takes the meal's place); an
      // elite's loot may be a tonic (drops.ts ELITE_TONIC_CHANCE), "Found a
      // VITAL TONIC & 2 SPIDER SILK!  FISH STEW +99 HP" 54 (an elite is
      // always alone and never in the ABYSS; +100 HP and over needs a max HP
      // of 667, past the game's). Past 54 a lone foe's row drops its NO ROOM
      // tail ("NO ROOM: VITAL TONIC", 20), as ever.
      // A pack's head is its count, "5 foes fall! +9999G (STREAK +9999)  EXP
      // +9999" 45 glyphs; its finds, up to five foes' loot and materials, can
      // run past a row, and then go on in rows of their own (packRows), two to
      // a page after the first.
      const streak = streakBonus > 0 ? ` (STREAK +${streakBonus})` : "";
      const finds = [
        found.length > 0 && `Found ${found.join(" & ")}!`,
        mealHeal > 0 && this.meal && `${this.meal.def.name} +${mealHeal} HP`,
      ];
      // a drop the bag was too full for (itemCaps.ts) is said where the row
      // has the room: "NO ROOM: HI-POTION" is 18 glyphs
      const row = finds.filter(Boolean).join("  ");
      const full = lost ? `${row ? `${row}  ` : ""}NO ROOM: ${lost}` : row;
      const rows =
        felled.length > 1 && full.length > 54
          ? packRows(found, mealHeal > 0 && this.meal ? `${this.meal.def.name} +${mealHeal} HP` : "", lost)
          : [full.length <= 54 ? full : row];
      const head = felled.length > 1 ? `${felled.length} foes fall!` : `${lead.enemy.name} falls!`;
      await this.say(`${head} +${goldGained}G${streak}  EXP +${exp}${rows[0] ? `\n${rows[0]}` : ""}`, true);
      for (let i = 1; i < rows.length; i += 2) await this.say(rows.slice(i, i + 2).join("\n"), true);
      const leveled = settleLevels();
      // a level up keeps a line of its own, the burst and the fanfare with it
      if (leveled) {
        Sfx.levelup();
        this.fxOn(this.playerSprite, "fx-levelup", 1100);
        this.coinBurst.setPosition(this.playerSprite.x, this.playerSprite.y);
        this.coinBurst.explode(12);
        shake(this.cameras.main, 200, 0.01);
        // the stat window takes the new HP/MP with the burst and the line, not
        // only once the hero is back in the field
        this.updatePlayerStats();
        // a perk tier opened (perks.ts): on the level's own row, "LEVEL UP! LV
        // 30  RANK #10!  PERK: see the ELDER!" 48 glyphs of a row's 54 (it had
        // a line and a key of its own)
        const perk = perkOpened(leveled.from, leveled.level) ? "  PERK: see the ELDER!" : "";
        const rank = leveled.rank > 0 ? `  RANK #${leveled.rank}!` : "";
        await this.say(this.levelUpLine(leveled.from, `LEVEL UP! LV ${leveled.level}${rank}${perk}`), true);
      }
      // now and then a TREASURE MAP (treasure.ts), never in the ABYSS, whose
      // pay model has no room for it; its own line, news the payout's page
      // would bury, and where to read it on a second (the bag's last page,
      // which nothing else points a new player at; touch has an I button
      // too), and that Z digs at its X (touch's button is Z as well). 43 and
      // 29 glyphs, inside the 54 a row holds
      if (!this.abyss && rollTreasureMap(GameState.treasureMaps, GameState.quest)) {
        Sfx.pickup();
        this.fxOn(this.playerSprite, "fx-levelup", 1100);
        await this.say("You found a TREASURE MAP! Dig its X with Z.\nRead it in ITEMS (I), page 3.", true);
      }
      // the TROLL KING, a giant, has a line only through its story
      if (this.story) await this.say(this.story.fall, true);
      else if (this.enemy.boss) await this.say(`The ${this.enemy.name} is no more!`, true);
    }
    GameState.save();
    // the forest boss closes the story's first part: the ending's TO BE
    // CONTINUED, then back to the town (EndingScene)
    if (firstMoss) {
      this.cameras.main.fadeOut(1500, 0, 0, 0);
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
        this.scene.start("Ending");
      });
      return;
    }
    // the volcano's boss is the story's real close: same fade, the epilogue
    // (THE TRUE END, then the title)
    if (firstDrake) {
      this.cameras.main.fadeOut(1500, 0, 0, 0);
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
        this.scene.start("Ending", { epilogue: true } satisfies EndingData);
      });
      return;
    }
    this.end();
  }

  // The level up's two rows: `head` (the level, a RANK, a PERK) and what it
  // taught, nothing having announced a spell, and the SKILL button turning up
  // at Lv2 would go unexplained; the attributes it raised (attributes.ts
  // attrGains, "SPD +1%") after the head where they fit, else after the moves.
  // The longest of one level, "New spell: NOVA  New skill: FROST NOVA" (Lv24),
  // is 37 glyphs; a jump over many gates at once, past a row's 54 with the
  // gains, only says there are some ("New spells and skills!", 22, and at
  // most "SPD +4%  CRIT +3%  REGEN +1%", 28, after it: 52). The head with a
  // RANK and a PERK is 48, so a gain goes to the second row then.
  private levelUpLine(from: number, head: string): string {
    const level = GameState.player.level;
    const learned = (list: ReadonlyArray<{ name: string; learnLevel: number }>): string[] =>
      list.filter((s) => s.learnLevel > from && s.learnLevel <= level).map((s) => s.name);
    const spells = learned(SPELLS);
    const skills = learned(SKILLS);
    const row = (...parts: (string | false)[]): string => parts.filter(Boolean).join("  ");
    const named = row(spells.length > 0 && `New spell: ${spells.join(", ")}`, skills.length > 0 && `New skill: ${skills.join(", ")}`);
    const some = spells.length > 0 && skills.length > 0 ? "New spells and skills!" : spells.length > 0 ? "New spells!" : "New skills!";
    const moves = named.length <= 54 ? named : some;
    const gains = attrGains(from, level).join("  ");
    let rows = [row(head, gains), moves];
    if (rows[0].length > 54) rows = [head, row(moves, gains).length <= 54 ? row(moves, gains) : row(named && some, gains)];
    return rows.filter(Boolean).join("\n");
  }

  // Losing used to wipe the save outright, so a death at level 30 meant
  // starting the whole game again. You now wake up in town, down half your
  // gold and your win streak, with everything else intact.
  private async defeat(): Promise<void> {
    this.running = false;
    this.endAtb();
    this.heroIdle?.stop();
    if (this.arena) return this.arenaDefeat(this.arena);
    if (this.practice) return this.exitPractice(this.practice);
    Sfx.gameover();
    this.soulRise();
    await this.say("You have fallen...");
    const lost = Math.floor(GameState.gold * DEATH_GOLD_LOSS);
    GameState.gold -= lost;
    GameState.streak = 0;
    GameState.player.hp = Math.max(1, Math.floor(GameState.effMaxHp() / 2));
    GameState.player.mp = Math.max(0, Math.floor(GameState.player.maxMp / 2));
    // undefined sends TownScene back to PLAYER_SPAWN, the town centre
    GameState.pos = undefined;
    // a fall down in the ABYSS takes its portal with it (abyss.ts), saved
    // here with the rest so a reload can't bring it back
    const portalLost = !!this.abyss && GameState.abyssPortal > 0;
    if (this.abyss) GameState.abyssPortal = 0;
    GameState.save();
    await this.say("A villager drags you home.");
    await this.say(lost > 0 ? `You lost ${lost} gold.` : "You had no gold to lose.");
    // 27 glyphs, inside a row's 36
    if (portalLost) await this.say("The ABYSS portal has faded.");
    this.cameras.main.fadeOut(this.anim(800), 0, 0, 0);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      // {}: with no data Phaser would replay the Town's last { fromDungeon }
      // and the like, waking the hero at that exit instead of the centre
      this.scene.start("Town", {});
    });
  }

  // The hero's soul leaving its body (soulFx.ts), played as the fall's first
  // line comes up and not waited for, so the way home is no later for it.
  // The hit's flash goes out of the body it dims.
  private soulRise(): void {
    this.playerSprite.clearTint();
    if (!this.sheetHero) {
      playSoul(this, this.playerSprite, this.anim(2200));
      return;
    }
    // the sheet's own fall, a frame at a time (soulFx.ts reads the grid hero)
    this.settleFlinch();
    for (const [i, frame] of HERO_FALL.entries())
      this.time.delayedCall(this.anim(i * HERO_FALL_FRAME_MS), () => this.heroPose(frame, true));
  }

  // The sheet hero's frame (sheets.ts): `name` one of its sheet's, null the
  // one it stands in. Nothing for the grid hero, whose poses are tweens. Kept
  // as it is under a status sheet, which repaints the body it started on
  // (StatusFx.on), but for its fall (`force`).
  private heroPose(name: string | null, force = false): void {
    if (!this.sheetHero) return;
    this.heroRun = null;
    this.heroRests = name === null;
    this.heroRestAt = name === null ? this.time.now : null;
    if (name && (force || !this.statusFx.on(this.playerSprite))) this.wearHero(name);
  }

  private wearHero(name: string | null): void {
    const key = name ? heroFrame(this, name) : battleTexture(this, SHEET_HERO);
    if (this.playerSprite.texture.key !== key) this.playerSprite.setTexture(key);
  }

  // The sheet hero through `cells` over `ms` (scene time: syncHero), the last
  // kept till whatever comes next; those not drawn (its cuts not bent yet)
  // left out
  private heroPlay(cells: HeroCells, ms: number): void {
    if (!this.sheetHero) return;
    const drawn = cellsOf(cells, (name) => this.textures.exists(poseTexture(SHEET_HERO, name)));
    this.heroPose(cellAt(drawn, 0));
    this.heroRun = { cells: drawn, from: this.time.now, ms };
  }

  // The sheet hero's frame of its beat now, or of its breath with none on:
  // drawn lower as its bob (idleBob) sinks, as a foe's is (restingPose).
  // Struck down, it stays as the blow left it (soulRise takes it from there).
  private syncHero(): void {
    if (!this.sheetHero || this.statusFx.on(this.playerSprite) || GameState.player.hp <= 0) return;
    const run = this.heroRun;
    if (run) {
      this.wearHero(cellAt(run.cells, (this.time.now - run.from) / run.ms));
      return;
    }
    if (!this.heroRests) return;
    // its cell kept as its own action starts, or is about to (battleIdle
    // heroKeeps): one of its breath a frame or two before its crouch
    if (this.staged === this.playerSprite && this.heroRestAt === null) return;
    const rested = this.heroRestAt === null ? null : this.time.now - this.heroRestAt;
    if (heroKeeps(rested, this.heroNext())) return;
    this.heroRestAt = null;
    this.wearHero(this.heroBreath());
  }

  private heroNext(): HeroNext {
    return {
      taken: this.heroStaged && !this.staged,
      queued: this.atbQueue.includes("act"),
      readyIn: this.reserve ? (1 - this.atb.fill.hero) * this.atb.ms.hero : null,
    };
  }

  // the cell of its breath the hero stands in now; null, its plain frame, with
  // none (reduced motion, or its cuts not bent yet)
  private heroBreath(): string | null {
    const bob = this.heroIdle?.data?.[0] as Phaser.Tweens.TweenData | undefined;
    if (!bob || !this.textures.exists(poseTexture(SHEET_HERO, "breath2"))) return null;
    const up = bob.isPlayingForward();
    const at = up || bob.isPlayingBackward() ? (up ? 0 : 0.5) + bob.elapsed / bob.duration / 2 : 0;
    const worn = this.playerSprite.texture.key;
    const breath = cellsOf(HERO_BREATH, (name) => name === "atk0" || this.textures.exists(poseTexture(SHEET_HERO, name)));
    const [now, soon] = [at, at + BREATH_AHEAD_MS / bob.duration / 2].map((p) => breathAt(breath, p));
    return breathWorn(breath.find(([, name]) => heroFrame(this, name) === worn)?.[1] ?? null, now, soon);
  }

  // a tween's lean and squash, none over the sheet hero: its frames are the pose
  private lean(degrees: number): number {
    return this.sheetHero ? 0 : degrees;
  }
  private squash(shape: readonly [number, number]): { scaleX: number; scaleY: number } {
    const [x, y] = this.sheetHero ? [1, 1] : shape;
    return { scaleX: HERO_SCALE * x, scaleY: HERO_SCALE * y };
  }

  // whether the weapon is drawn in the hero's hand (the overlay): not over a sheet hero
  private get armed(): boolean {
    return !this.sheetHero && !!GameState.equipped.weapon;
  }

  // An ARENA bout won: bank this boss's share of the prize and, unless it was
  // the last, patch the hero up a little and restart straight into the next
  // boss — no trip back through the Town between bouts, one fade instead of two.
  // Messages stay within one line: "Next: GLACIER GOLEM! +999 HP +999 MP" (36).
  private async arenaVictory(run: ArenaRun): Promise<void> {
    Sfx.victory();
    this.fell();
    await this.say(`${this.enemy.name} is defeated!`);
    // This bout's share is paid, the record moved up and the game saved right
    // here, so a run cut off from now on (the tab closed, a reload) keeps
    // them; only a clear's bonus is left for endArena. enemy.gold carries NEW
    // GAME+ loot scaling but no night bonus (see init).
    const purse = run.purse + GameState.gainGold(Math.round(this.enemy.gold * ARENA_GOLD_SHARE));
    const won = run.round + 1;
    const record = !!run.record || won > GameState.arenaBest;
    GameState.arenaBest = Math.max(GameState.arenaBest, won);
    GameState.save();
    if (won >= run.lineup.length) return this.endArena({ ...run, record }, won, purse, true);
    const maxHp = GameState.effMaxHp();
    const hp = Math.min(maxHp - GameState.player.hp, Math.ceil(maxHp * ARENA_RECOVER_PCT));
    const mp = Math.min(GameState.player.maxMp - GameState.player.mp, Math.ceil(GameState.player.maxMp * ARENA_RECOVER_PCT));
    GameState.player.hp += hp;
    GameState.player.mp += mp;
    this.updatePlayerStats();
    if (hp > 0) this.flashHeal(this.playerSprite.x, this.playerSprite.y, hp);
    await this.say(`Next: ${ENEMIES[run.lineup[won]].name}! +${hp} HP +${mp} MP`);
    this.cameras.main.fadeOut(this.anim(400), 0, 0, 0);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.scene.restart({ enemy: run.lineup[won], from: "Town", arena: { ...run, round: won, purse, record } });
    });
  }

  // Falling in the ARENA ends the run in place of the usual defeat: no gold
  // lost, no streak reset, carried back out at 1 HP to where the hero stood
  // by the keeper (GameState.pos, kept from when the Town handed over).
  // The player leaving mid-run: what the bouts won so far paid stays (it was
  // paid bout by bout), the clear's bonus is lost, and the hero walks out as
  // is, no 1 HP as after a fall.
  private async quitArena(run: ArenaRun): Promise<void> {
    this.endAtb();
    this.resetCombo();
    await this.say("You leave the ARENA.");
    return this.endArena(run, run.round, run.purse, false);
  }

  private async arenaDefeat(run: ArenaRun): Promise<void> {
    Sfx.gameover();
    this.soulRise();
    await this.say("You fall in the ARENA...");
    GameState.player.hp = 1;
    this.updatePlayerStats();
    return this.endArena(run, run.round, run.purse, false);
  }

  // `purse` was paid bout by bout (arenaVictory); a clear adds its bonus here,
  // and the closing line reports the run's whole take
  private async endArena(run: ArenaRun, won: number, purse: number, cleared: boolean): Promise<void> {
    const prize = purse + (cleared ? GameState.gainGold(Math.round(purse * ARENA_CLEAR_BONUS)) : 0);
    const record = !!run.record;
    GameState.save();
    if (cleared) Sfx.levelup();
    const total = run.lineup.length;
    await this.say(cleared ? `ARENA CLEARED! ${won}/${total} bouts won!` : `ARENA OVER: ${won}/${total} bouts won.`);
    await this.say(record ? `Prize: +${prize}G  NEW RECORD!` : `Prize: +${prize}G  (best ${GameState.arenaBest})`);
    this.end();
  }

  // A yard foe down: nothing is won, and another comes in behind a short
  // fade, for as long as the player stays
  private async practiceVictory(run: PracticeRun): Promise<void> {
    Sfx.victory();
    this.fell();
    await this.say(`${this.enemy.name} is down! Next foe...`);
    this.practiceFoe(run, randomStep());
  }

  // the yard's next bout, `step` foes along the roster
  private practiceFoe(run: PracticeRun, step: number): void {
    this.running = false;
    this.endAtb();
    this.cameras.main.fadeOut(this.anim(300), 0, 0, 0);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      const foe = run.foe + step;
      this.scene.restart({ enemy: practiceEnemy(foe), from: this.origin, practice: { ...run, foe, round: run.round + 1 } });
    });
  }

  // the player's EXIT: what the yard lent is put back, and nothing is saved
  // of it
  private exitPractice(run: PracticeRun): void {
    endPracticeRun(run);
    // the yard is over, so update() stops topping the hero up past what was put back
    this.practice = null;
    this.end();
  }

  private end(): void {
    this.running = false;
    this.endAtb();
    this.cameras.main.fadeOut(this.anim(400), 0, 0, 0);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      // init() already narrowed origin to a scene key, so it is the target
      this.scene.start(this.origin, {
        fromBattle: true,
      });
    });
  }

  // A line said. A plain one goes into the message box under the last one
  // said and types out while the action that said it goes on (logLine): what
  // it hands back is that action's beat (LINE_BEAT_MS, a blow's freeze), not
  // the line's typing or a reading of it, so the next action takes the stage
  // as the freeze on this one's blow ends, what it left playing going on
  // under it (tail), the ATB clock running all the while. A line of
  // `news` in the fight (a tip, a boss's warning) is a speech bubble over
  // `by` (the hero if none) and holds up no more than a plain one (bubble).
  // Every line once the fight is decided (endAtb: the payout, a level, a
  // map) has the box to itself and goes on at a key or tap (awaitAdvance):
  // it is there to be read, and the clock is stopped. A press while it still types shows
  // the rest of it at once and is not the one that goes on: a late PARRY or
  // PERFECT press lands here, and must not skip the line of the blow it
  // missed. But the line then stays as long as its typing would have taken
  // (LINE_MIN_MS at least) and NEWS_HOLD_MS more before a press can move on:
  // with the wait starting a frame after the rush, two presses were a line
  // gone, and mashed at 130ms a payout was up for 0.22s where its typing had
  // held it 0.5s. A line left to type itself out moves on at the first press
  // after, as it always did, so who reads loses no time to this. While it
  // types or holds the hint line is blank, since no press goes on yet, and
  // it is blank again once the line has gone on.
  private say(text: string, isNews = false, by: Phaser.GameObjects.Sprite = this.playerSprite): Promise<void> {
    if (!this.decided) {
      if (isNews) this.bubble(text, by);
      else this.logLine(text);
      return this.wait(this.anim(LINE_BEAT_MS, LINE_BEAT_MIN_MS));
    }
    this.boxLine = text;
    return new Promise((resolve) => {
      const typed = text.length * this.anim(TYPE_MS, TYPE_MIN_MS);
      const ready = this.time.now + Math.max(LINE_MIN_MS, typed) + this.anim(NEWS_HOLD_MS, NEWS_HOLD_MS / 2);
      const next = (): void =>
        this.awaitAdvance(() => {
          this.hintText.setText("");
          resolve();
        });
      const shown = (rushed = false): void => {
        stop();
        const wait = rushed ? ready - this.time.now : 0;
        if (wait > 1) this.time.delayedCall(wait, next);
        else next();
      };
      const rush = (): void => {
        if (!this.typing) return;
        this.typing.remove();
        this.typing = undefined;
        this.msgText.reveal(text.length);
        shown(true);
      };
      const onKey = (e: KeyboardEvent): void => {
        if (plainKey(e)) rush();
      };
      const stop = (): void => {
        this.input.keyboard?.off("keydown", onKey);
        this.input.off("pointerdown", rush);
      };
      this.input.keyboard?.on("keydown", onKey);
      this.input.on("pointerdown", rush);
      this.hintText.setText("");
      this.type(text, () => shown());
    });
  }

  // A line of news in the fight (say): a speech bubble over `by`'s head, its
  // tail at it, up for a reading of it (BUBBLE_READ_MS and BUBBLE_GLYPH_MS a
  // glyph, not BATTLE SPEED's) and fading out, the fight going on under it.
  // One a speaker: the next said by it waits for this one's reading and
  // takes its place (a pack's first READY said two tips 250ms apart, the
  // first gone unread, QA). Not once the fight is decided (the payout's box).
  private bubble(text: string, by: Phaser.GameObjects.Sprite): void {
    const read = BUBBLE_READ_MS + text.length * BUBBLE_GLYPH_MS;
    const wait = Math.max(0, (this.bubbleReadAt.get(by) ?? 0) - this.time.now);
    this.bubbleReadAt.set(by, this.time.now + wait + read);
    if (wait === 0) {
      this.popBubble(text, by, read);
      return;
    }
    this.time.delayedCall(wait, () => {
      if (!this.decided && by.active) this.popBubble(text, by, read);
    });
  }

  // The bubble up (bubble), in place of the last over `by`, fading out after
  // `read`. Kept on the screen, its white rim 20px in, its top at the stat
  // windows' (BUBBLE_TOP) whoever says it: over the hero it is up from y 208
  // to 284 (touch 310), its tail to 296 (322), the sheet hero's head 16px
  // under it (2: its hair at 312 breathing).
  // There the hero's numbers and pops (a blow's damage, DEFEND, PARRY! to its
  // right) pop under it and rise no further (popupTop, keepUnder): with its
  // bottom over the head, where they pop, the first blow's number and DEFEND
  // lay across a tip's second row, the blow 2.4s into its 3.3s (QA,
  // 2026-11-28). Off the speaker's body (speakerBody): a lone foe whose head
  // is up in the band says it beside its head (BUBBLE_SIDE_GAP): over it, a
  // sheet boss's CHG warning hid the wind-up it told of, the TROLL KING's
  // club and head under "raises its club!" (QA, 2026-12-10). Over its head
  // as it was only where another speaker's bubble is (bubbleMeets), and a
  // pack's foe's, which covers the plates over its head, its neighbour
  // standing where it would go. A tail that would point into
  // the head under a clear box is aimed past it, the nearest it can be (the
  // touch tail into the sheet hero's hair). In the message box's size (touch
  // 33), white on the windows' navy, a white rim as the town's HOME bubble
  // has. At depth 0, after the bodies and the plates: what is drawn after it
  // (a hit's sheet, LIMIT BREAK!) is over it, as a tip's bubble over the hero
  // hid the PARRY! of the blow it told of (QA).
  private popBubble(text: string, by: Phaser.GameObjects.Sprite, read: number): void {
    const old = this.bubbles.get(by);
    if (old) {
      this.tweens.killTweensOf(old);
      old.destroy();
    }
    const even = (v: number): number => Math.round(v / ART_PX) * ART_PX;
    const size = msgLayout().size;
    const t = this.add.pixelText(0, 0, text, bodyStyle(size, "#f5f5f5"));
    // its box wrapped at `glyphs` a row: a glyph's half more, so a row of
    // just that many fits, and a whole 4px either side of the middle, so the
    // clamp's ends are even
    const fit = (glyphs: number): [number, number] => {
      t.setWordWrapWidth((glyphs + 0.5) * BODY_GLYPH_W[size], true);
      return [Math.ceil(t.width / (2 * ART_PX)) * 2 * ART_PX + 24, even(t.height) + 16];
    };
    let [w, h] = fit(BUBBLE_GLYPHS);
    let x = even(Phaser.Math.Clamp(by.x, w / 2 + 24, GAME_WIDTH - w / 2 - 24));
    let y = BUBBLE_TOP + BUBBLE_RIM + h;
    const body = this.speakerBody(by);
    const meets = (left: number, right: number, top: number, bottom: number): boolean => {
      const s = body(top, bottom);
      return !!s && s[0] < right && s[1] > left;
    };
    // beside the head, its tail out of its right side near its foot (its
    // middle 20px up, where a head under the band's top is), not under it
    let side = false;
    const over = y + BUBBLE_TAIL + BUBBLE_HEAD_ROOM;
    if (by !== this.playerSprite && this.foes.length === 1 && meets(x - w / 2 - BUBBLE_RIM, x + w / 2 + BUBBLE_RIM, BUBBLE_TOP, over)) {
      const room = this.speakerBody(by, BUBBLE_GROW, true);
      // the fewest glyphs a row from BUBBLE_SIDE_GLYPHS that keep it to two
      // rows; just those, three, should another speaker's bubble be where
      // that would go; over the head should it still be
      let glyphs = BUBBLE_SIDE_GLYPHS;
      fit(glyphs);
      while (t.height > (2 * size * 13) / 11 && glyphs < BUBBLE_GLYPHS) fit(++glyphs);
      for (const g of new Set([glyphs, BUBBLE_SIDE_GLYPHS])) {
        const [sw, sh] = fit(g);
        const sy = BUBBLE_TOP + BUBBLE_RIM + sh;
        const left = room(BUBBLE_TOP, Math.max(over, sy + BUBBLE_RIM))?.[0] ?? by.x;
        const sx = even(Math.max(sw / 2 + 24, left - BUBBLE_SIDE_GAP - BUBBLE_RIM - sw / 2));
        if (this.bubbleMeets(sx - sw / 2 - BUBBLE_RIM, sx + sw / 2 + BUBBLE_RIM, by)) continue;
        [w, h, x, y, side] = [sw, sh, sx, sy, true];
        break;
      }
      if (!side) fit(BUBBLE_GLYPHS);
    }
    let tail = even(Phaser.Math.Clamp(by.x - x, -w / 2 + 20, w / 2 - 20));
    if (!side && !meets(x - w / 2 - BUBBLE_RIM, x + w / 2 + BUBBLE_RIM, BUBBLE_TOP, y + BUBBLE_RIM)) {
      // each tail row's reach either side of it is 16px less 4 a row down
      const rows = [0, 1, 2, 3].map((r) => body(y + 4 * r, y + 4 * r + 4));
      const clear = (at: number): boolean =>
        rows.every((s, r) => !s || x + at + 16 - 4 * r + BUBBLE_HEAD_ROOM <= s[0] || x + at - 16 + 4 * r - BUBBLE_HEAD_ROOM >= s[1]);
      const [from, lo, hi] = [tail, -w / 2 + 20, w / 2 - 20];
      for (let d = ART_PX; d <= w && !clear(tail); d += ART_PX) {
        const at = [from - d, from + d].filter((a) => a >= lo && a <= hi && clear(a)).sort((a, b) => Math.abs(a) - Math.abs(b));
        if (at.length > 0) tail = at[0];
      }
    }
    t.setPosition(-w / 2 + 12, -h + 8);
    const g = this.add.graphics();
    g.fillStyle(0xffffff).fillRect(-w / 2 - BUBBLE_RIM, -h - BUBBLE_RIM, w + BUBBLE_RIM * 2, h + BUBBLE_RIM * 2);
    g.fillStyle(0x0b0b2b).fillRect(-w / 2, -h, w, h);
    // the tail in 4px steps out of the box's rim, which it opens: down from
    // its foot, or right from its side to the head beside it
    for (let r = 0; r < 4; r++) {
      const half = 12 - 4 * r;
      if (!side) {
        g.fillStyle(0xffffff).fillRect(tail - half - 4, 4 * r, 2 * half + 8, 4);
        if (half > 0) g.fillStyle(0x0b0b2b).fillRect(tail - half, 4 * r, 2 * half, 4);
      } else {
        g.fillStyle(0xffffff).fillRect(w / 2 + 4 * r, -20 - half - 4, 4, 2 * half + 8);
        if (half > 0) g.fillStyle(0x0b0b2b).fillRect(w / 2 + 4 * r, -20 - half, 4, 2 * half);
      }
    }
    // its size the rim's, for what keeps under it (popupTop): its middle x
    // and its foot, y + BUBBLE_RIM; what it says and till when, should it
    // have to go over its speaker's head after all (below)
    const c = this.add
      .container(x, y, [g, t])
      .setSize(w + BUBBLE_RIM * 2, h + BUBBLE_RIM * 2)
      .setData({ text, until: this.time.now + read, beside: side });
    this.bubbles.set(by, c);
    // A foe's beside its head where this one now is is put up again for the
    // rest of its reading, three rows beside it or over its head (above), or
    // goes, its reading done: the hero's full width meets the MOSS GOLEM's
    // two rows at its widest (to x 542, from 540), and on touch (to 664) any.
    for (const [who, o] of [...this.bubbles]) {
      if (who === by || !o.getData("beside") || !this.bubbleMeets(o.x - o.width / 2, o.x + o.width / 2, who)) continue;
      const left = o.getData("until") - this.time.now;
      if (left > 0) this.popBubble(o.getData("text"), who, left);
      else {
        this.tweens.killTweensOf(o);
        o.destroy();
        this.bubbles.delete(who);
      }
    }
    // The popups up as it comes keep under it too: one under its foot rises
    // no further than it, one over it still held moves down under it (held
    // anew there, its hold's tween going back up otherwise), and one over it
    // rising, its hold over, goes. Left where they were, a blow's number
    // rising from just before a READY lay across its tip's first row (touch,
    // a pack, 2026-11-28).
    for (const n of [...this.heldNumbers, ...this.risingNumbers]) {
      if (!(this.heldNumbers.has(n) || this.risingNumbers.has(n))) continue;
      const b = n.t.getBounds();
      const top = this.popupTop(b.left, b.right);
      const settled = b.height / (n.t.scaleY || 1);
      if (b.top >= top) {
        const low = Math.min(top + settled / 2, n.t.y);
        if (n.endY >= low) continue;
        n.endY = low;
        if (this.risingNumbers.has(n)) this.fadePopup(n);
      } else if (this.heldNumbers.has(n)) {
        n.t.setY(top + b.height / 2);
        n.endY = top + settled / 2;
        n.chain?.stop();
        n.chain = this.holdChain(n, n.t.scaleY);
      } else this.dropPopup(n);
    }
    this.tweens.add({
      targets: c,
      alpha: 0,
      delay: read,
      duration: BUBBLE_FADE_MS,
      onComplete: () => {
        if (this.bubbles.get(by) === c) this.bubbles.delete(by);
        c.destroy();
      },
    });
  }

  // Whether another speaker's bubble than `by`'s is up over x left..right
  // (every one is from BUBBLE_TOP down): a foe's beside its head and the
  // hero's meet on touch, which has no room for the two side by side, and on
  // the keyboard only past the longest tip (BUBBLE_SIDE_GAP).
  private bubbleMeets(left: number, right: number, by: Phaser.GameObjects.Sprite): boolean {
    for (const [who, c] of this.bubbles) if (who !== by && c.x - c.width / 2 < right && c.x + c.width / 2 > left) return true;
    return false;
  }

  // What of a speaker's body its bubble keeps off (popBubble): the body's
  // left and right over screen rows y0..y1 (null for none there), off its
  // grids' rows (rowSpansOf) as they stand on the screen at its rest, each as
  // high as its breathing lifts it and, `grow` > 1, as large too as a throb
  // about its middle makes it. In its picture now and, a foe's, the plain one
  // it goes back to (from a CHG's charge, an enrage's roar); `home`, in every
  // pose it may wear where it stands (foePoses.ts: all but a blow's on its
  // way to the hero and back, AWAY_POSES), for a spot beside it that none reaches
  // while the bubble is up (a hit's hurt, an enrage's roar).
  private speakerBody(by: Phaser.GameObjects.Sprite, grow = 1, home = false): (y0: number, y1: number) => [number, number] | null {
    const foe = this.foes.find((f) => f.sprite === by);
    const stance = foe ? foe.stance : by === this.playerSprite ? this.heroStance : undefined;
    const [scale, restY] = [stance?.scale ?? by.scaleY, stance?.restY ?? by.y];
    const lift = foe?.enemy.flying ? FLY_BOB_PX : IDLE_BOB_PX;
    const poses = home && foe?.poses ? [...foe.poses].filter(([pose]) => !AWAY_POSES.has(pose)).map(([, key]) => key) : [];
    const keys = new Set([by.texture.key, ...(foe ? [foe.plain] : []), ...poses].map(battleSource));
    // each opaque row's box: top, bottom, left, right
    const rows: [number, number, number, number][] = [];
    for (const key of keys) {
      const spans = rowSpansOf(this, key);
      const w = this.textures.get(key).getSourceImage().width;
      for (const g of new Set([1, grow])) {
        const s = scale * g;
        spans.forEach((span, i) => {
          if (!span) return;
          const [l, r] = by.flipX ? [w - span[1], w - span[0]] : span;
          const y = restY + (i - spans.length * by.originY) * s;
          rows.push([y - lift, y + s, by.x + (l - w * by.originX) * s, by.x + (r - w * by.originX) * s]);
        });
      }
    }
    return (y0, y1) => {
      let [l, r] = [Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY];
      for (const [t, b, left, right] of rows)
        if (t < y1 && b > y0) {
          l = Math.min(l, left);
          r = Math.max(r, right);
        }
      return r > l ? [l, r] : null;
    };
  }

  // A plain line into the message box (say): under the last line said, that
  // one shown whole, when each fits a row of the box's two; else alone. So a
  // line stays up for its own action and the next (the actions now follow
  // each other without a reading between, ~0.5-1s each), and one still
  // typing as the next comes is shown whole above it, never cut off. A line
  // that takes both rows has the box to itself, as news does (say).
  private logLine(text: string): void {
    const prev = this.boxLine;
    const oneRow = (t: string): boolean => this.msgText.getWrappedText(t).length === 1;
    this.boxLine = text;
    if (prev && oneRow(prev) && oneRow(text)) this.type(`${prev}\n${text}`, undefined, prev.length + 1);
    else this.type(text);
  }

  // types `text` into the message box from its `from`th glyph (those before
  // it shown at once), then `done`; a line still typing is cut off (logLine
  // shows the last one whole above it)
  private type(text: string, done?: () => void, from = 0): void {
    this.typing?.remove();
    this.typing = undefined;
    this.msgText.setText(text).reveal(from);
    let i = from;
    const ev = this.time.addEvent({
      delay: this.anim(TYPE_MS, TYPE_MIN_MS),
      repeat: text.length - from,
      callback: () => {
        // a removed event can still fire once more when several glyphs are due
        // in one frame (BATTLE SPEED 2): `done` twice put ANY KEY:CONTINUE
        // back over the PARRY hint, or over the menu
        if (this.typing !== ev) return;
        i++;
        this.msgText.reveal(i);
        if (i >= text.length) {
          ev.remove();
          this.typing = undefined;
          done?.();
        }
      },
    });
    this.typing = ev;
  }

  // any key advances messages, so mashing your next action never stalls on a
  // textbox; one pressed with CMD/CTRL/ALT/SHIFT is a browser shortcut (CMD+TAB)
  // and would skip a line unread
  private awaitAdvance(resolve: () => void): void {
    // a tap advances too (below), and a touch screen has no keys
    bindKeyHint(this.hintText, () => keyHint("ANY KEY:CONTINUE", "TAP:CONTINUE", { table: "battle", pad: "Z:CONTINUE" })).setColor(
      HINT_COLOR,
    );
    const onKey = (e: KeyboardEvent) => {
      if (plainKey(e)) done();
    };
    const done = () => {
      this.input.keyboard?.off("keydown", onKey);
      this.input.off("pointerdown", done);
      resolve();
    };
    this.input.keyboard?.on("keydown", onKey);
    this.input.once("pointerdown", done);
  }

  private tweenPromise(
    target: Phaser.GameObjects.GameObject,
    props: object,
    duration: number,
    onUpdate?: (tween: Phaser.Tweens.Tween) => void,
  ): Promise<void> {
    return new Promise((resolve) => {
      this.tweens.add({
        targets: target,
        ...props,
        duration,
        onUpdate,
        onComplete: () => resolve(),
      });
    });
  }
}
