import { ATTR_KEYS, ATTR_LABEL, BOOST_MAX, BOOST_STEP, EQUIP_ATTRS } from "./attributes";
import { WEAPON_NATURE } from "./battleRules";
import { isRefinable, MATERIAL_KEYS, MATERIALS, type MaterialKey, REFINE_STEP } from "./drops";
import {
  EQUIP_BONUS,
  EQUIP_MAXHP,
  EQUIP_RESIST,
  EQUIP_SLOT,
  type EquipmentKey,
  GameState,
  type InventoryState,
  RESIST_KINDS,
  type ResistKind,
  TONIC_ATTR,
  type TonicKey,
} from "./gameState";

// What each consumable gives. InventoryUI's use() and BattleScene's
// usePotion/useMPotion/useHiPotion/useEther/throwBomb all spend these, so
// the effects and the descriptions below can't drift apart.
export const POTION_HP = 25;
export const HI_POTION_HP = 50;
export const MPOTION_MP = 8;
export const ETHER_MP = 12;
// a flat hit: throwBomb() skips calcDamage, so the target's DEF never applies
export const BOMB_DAMAGE = 12;

const RESIST_NAME: Record<ResistKind, string> = { poison: "POISON", freeze: "FREEZING" };

// Read off the equipment tables rather than written out, so a retuned bonus
// or a new resist shows up here on its own. Only the weapon's bonus feeds
// ATK and only the armor's DEF (GameState.effAtk/effDef); an accessory's
// EQUIP_BONUS is 0 and never applied. A piece blocking every ailment says so
// in one phrase: "TALISMAN: ACCESSORY, BLOCKS ALL AILMENTS" is 40 glyphs,
// where naming both would overrun the info line. `refine`, the BLACKSMITH's
// level on it, goes into the total and after it: "ATK +11 (+3)".
function equipInfo(key: EquipmentKey, refine = 0): string {
  const slot = EQUIP_SLOT[key];
  const parts = [slot.toUpperCase()];
  const bonus = EQUIP_BONUS[key] + refine * REFINE_STEP;
  if (bonus > 0 && slot !== "accessory") parts.push(`${slot === "weapon" ? "ATK" : "DEF"} +${bonus}${refine > 0 ? ` (+${refine})` : ""}`);
  const resists = EQUIP_RESIST[key] ?? [];
  if (resists.length === RESIST_KINDS.length) parts.push("BLOCKS ALL AILMENTS");
  else for (const r of resists) parts.push(`BLOCKS ${RESIST_NAME[r]}`);
  const hp = EQUIP_MAXHP[key];
  if (hp) parts.push(`MAX HP +${hp}`);
  // its attributes (attributes.ts EQUIP_ATTRS): "SPD +10%"
  const attrs = EQUIP_ATTRS[key] ?? {};
  for (const k of ATTR_KEYS) if (attrs[k]) parts.push(`${ATTR_LABEL[k]} +${attrs[k]}%`);
  // a sword's nature (battleRules WEAPON_NATURE). The longest line with it,
  // the bag's "DRAKE BLADE: WEAPON, ATK +13 (+5), SEAR: FIGHT MAY BURN", is
  // 55 glyphs of bodyStyle(22), 770px (x 255..1025), in the bag's and the
  // shop's 1160px panels; the BLACKSMITH's 960 shows the recipe's
  // "DRAKE BLADE: WEAPON, ATK +8, SEAR: FIGHT MAY BURN", 49 glyphs, 686px
  const nature = WEAPON_NATURE[key];
  if (nature) parts.push(`${nature.name}: ${nature.info}`);
  return parts.join(", ");
}

// a tonic's rise and how far the tonics take it: "SPD +3% FOR GOOD, UP TO +15%"
const tonicInfo = (key: TonicKey): string => {
  const k = TONIC_ATTR[key];
  return `${ATTR_LABEL[k]} +${BOOST_STEP[k]}% FOR GOOD, UP TO +${BOOST_MAX[k]}%`;
};

// a material says what it's for and where it comes from (drops.ts)
const materialInfo = Object.fromEntries(MATERIAL_KEYS.map((k) => [k, `SMITHING, FROM ${MATERIALS[k].from}`])) as Record<
  MaterialKey,
  string
>;

// One line per inventory key — a Record, so a new item is a compile error
// here until it has a description. Shop/InventoryUI show it as
// "NAME: INFO"; the longest, CANDY's and ANTIDOTE CHARM's, are 40 glyphs —
// what both panels' info line is sized for. Poison only exists in battle,
// so "CURES POISON" is a battle effect (BattleScene.curePoison).
export const ITEM_INFO: Record<keyof InventoryState, string> = {
  potion: `RESTORES ${POTION_HP} HP, CURES POISON`,
  mPotion: `RESTORES ${MPOTION_MP} MP`,
  // throwCandy(): 15% at half HP or more, 55-70% below it, never a boss
  candy: "THROW TO CATCH A WEAKENED MONSTER",
  hiPotion: `RESTORES ${HI_POTION_HP} HP, CURES POISON`,
  ether: `RESTORES ${ETHER_MP} MP`,
  elixir: "FULL HP AND MP, CURES POISON",
  bomb: `${BOMB_DAMAGE} DAMAGE, IGNORES DEFENSE`,
  sword: equipInfo("sword"),
  shield: equipInfo("shield"),
  ironSword: equipInfo("ironSword"),
  ironShield: equipInfo("ironShield"),
  amulet: equipInfo("amulet"),
  mythrilSword: equipInfo("mythrilSword"),
  mythrilShield: equipInfo("mythrilShield"),
  antidoteCharm: equipInfo("antidoteCharm"),
  emberRing: equipInfo("emberRing"),
  lifeCharm: equipInfo("lifeCharm"),
  talisman: equipInfo("talisman"),
  glacierMail: equipInfo("glacierMail"),
  drakeBlade: equipInfo("drakeBlade"),
  swiftRing: equipInfo("swiftRing"),
  luckyCharm: equipInfo("luckyCharm"),
  vitalRing: equipInfo("vitalRing"),
  swiftTonic: tonicInfo("swiftTonic"),
  luckTonic: tonicInfo("luckTonic"),
  vitalTonic: tonicInfo("vitalTonic"),
  ...materialInfo,
};

/**
 * An item's line as the panels show it ("NAME: INFO"): ITEM_INFO's, but a
 * refined weapon or armor says what it really adds, the BLACKSMITH's share
 * after the total. The name stays bare, since the "(+5)" already says it:
 * "MYTHRIL SHIELD: ARMOR, DEF +11 (+5)" is 35 glyphs at the longest.
 */
export function itemInfo(key: keyof InventoryState): string {
  const refine = isRefinable(key) ? GameState.refineOf(key) : 0;
  return refine > 0 ? equipInfo(key as EquipmentKey, refine) : ITEM_INFO[key];
}
