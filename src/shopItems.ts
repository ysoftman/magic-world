import { BOOST_MAX, BOOST_STEP } from "./attributes";
import { fieldOpen } from "./fieldGates";
import { type EquipmentKey, GameState, type InventoryState, isTonic, TONIC_ATTR, type TonicKey } from "./gameState";

// The SHOP's stock and its prices, apart from the panel (ui/Shop.ts) so the
// balance sim, which can't load Phaser, reads the same list.
export interface ShopItem {
  name: string;
  price: number;
  // every item maps 1:1 to an inventory count — buy/sell just add/remove one
  // of this field, regardless of whether it's a consumable or equipment
  invKey: keyof InventoryState;
  key?: EquipmentKey;
  // Gated stock: shown as LOCKED until the quest opens it, so late-game gear
  // can't be bought at level 1 and flatten the difficulty curve. lockedMsg
  // names the boss whose defeat opens it.
  unlocked?: () => boolean;
  lockedMsg?: string;
  msg: string;
}

// a tonic's shop entry, open with the elites that drop them (fieldGates.ts),
// so from the start of a HARD MODE cycle, which drinks them anew
// (GameState.boosts)
const tonic = (name: string, invKey: TonicKey, price: number, msg: string): ShopItem => ({
  name,
  price,
  invKey,
  unlocked: () => fieldOpen("elite"),
  lockedMsg: "Defeat the KING SLIME first!",
  msg,
});

export const SHOP_ITEMS: ShopItem[] = [
  { name: "POTION", price: 10, invKey: "potion", msg: "Potion acquired!" },
  { name: "MPOTION", price: 15, invKey: "mPotion", msg: "MPotion acquired!" },
  { name: "CANDY", price: 20, invKey: "candy", msg: "Candy acquired!" },
  { name: "HI-POTION", price: 30, invKey: "hiPotion", msg: "Hi-Potion acquired!" },
  { name: "ETHER", price: 25, invKey: "ether", msg: "Ether acquired!" },
  { name: "ELIXIR", price: 100, invKey: "elixir", msg: "Elixir acquired!" },
  { name: "BOMB", price: 50, invKey: "bomb", msg: "Bomb acquired!" },
  // The tonics (GameState.useTonic) are the purse's last sink, for a hero
  // with nothing left to buy, priced by what one is worth in the sims of the
  // five bosses at their intended levels (attributes.ts): a VITAL TONIC's
  // REGEN +1 is some +5 points of a boss's win rate, half a VITAL RING's; a
  // SWIFT TONIC's SPD +3 about +1.5; a LUCK TONIC's CRIT +2 next to nothing
  // there, though it adds to every FIGHT of a hunt. All of them to every
  // BOOST_MAX (5 + 5 + 2) are tonicSetGold()'s 32,500G, against REFINE's
  // 36,000 for the weapon and the armor (drops.ts); a VITAL TONIC is some 77
  // of the volcano's ~65G kills. The elites drop one now and then (drops.ts
  // ELITE_TONIC_CHANCE). Sold back at half, as everything is.
  tonic("SWIFT TONIC", "swiftTonic", 2500, "Swift Tonic acquired!"),
  tonic("LUCK TONIC", "luckTonic", 2000, "Luck Tonic acquired!"),
  tonic("VITAL TONIC", "vitalTonic", 5000, "Vital Tonic acquired!"),
  { name: "SWORD", price: 80, invKey: "sword", key: "sword", msg: "Sword acquired!" },
  { name: "SHIELD", price: 80, invKey: "shield", key: "shield", msg: "Shield acquired!" },
  { name: "IRON SWORD", price: 180, invKey: "ironSword", key: "ironSword", msg: "Iron Sword acquired!" },
  { name: "IRON SHIELD", price: 180, invKey: "ironShield", key: "ironShield", msg: "Iron Shield acquired!" },
  { name: "AMULET", price: 120, invKey: "amulet", key: "amulet", msg: "Amulet acquired!" },
  {
    name: "MYTHRIL SWORD",
    price: 320,
    invKey: "mythrilSword",
    key: "mythrilSword",
    unlocked: () => GameState.quest.bossDefeated,
    lockedMsg: "Defeat the KING SLIME first!",
    msg: "Mythril Sword acquired!",
  },
  {
    name: "MYTHRIL SHIELD",
    price: 320,
    invKey: "mythrilShield",
    key: "mythrilShield",
    unlocked: () => GameState.quest.bossDefeated,
    lockedMsg: "Defeat the KING SLIME first!",
    msg: "Mythril Shield acquired!",
  },
  // Resist accessories open with the region whose monsters they counter and
  // cost about 8-9 of that region's kills: the forest pays ~23G a fight
  // (WASP 14 / SPIDER 22 / ORC 34), the snow field ~49G (FROST MOTH 38 /
  // YETI 60). The ring costs more since a lost turn hurts more than poison.
  {
    name: "ANTIDOTE CHARM",
    price: 200,
    invKey: "antidoteCharm",
    key: "antidoteCharm",
    unlocked: () => GameState.quest.bossDefeated,
    lockedMsg: "Defeat the KING SLIME first!",
    msg: "Antidote Charm: blocks poison!",
  },
  {
    name: "EMBER RING",
    price: 400,
    invKey: "emberRing",
    key: "emberRing",
    unlocked: () => GameState.quest.forestBoss,
    lockedMsg: "Defeat the MOSS GOLEM first!",
    msg: "Ember Ring: blocks freezing!",
  },
  // The attribute accessories (attributes.ts EQUIP_ATTRS), a trade for the
  // accessory slot like the resist charms: one a region from the forest on,
  // each about ten of that region's kills (forest ~23G, snow ~49G, volcano
  // ~65G a fight).
  {
    name: "LUCKY CHARM",
    price: 250,
    invKey: "luckyCharm",
    key: "luckyCharm",
    unlocked: () => GameState.quest.bossDefeated,
    lockedMsg: "Defeat the KING SLIME first!",
    msg: "Lucky Charm: more critical hits!",
  },
  {
    name: "SWIFT RING",
    price: 450,
    invKey: "swiftRing",
    key: "swiftRing",
    unlocked: () => GameState.quest.forestBoss,
    lockedMsg: "Defeat the MOSS GOLEM first!",
    msg: "Swift Ring: your gauge fills faster!",
  },
  {
    name: "VITAL RING",
    price: 650,
    invKey: "vitalRing",
    key: "vitalRing",
    unlocked: () => GameState.quest.snowBoss,
    lockedMsg: "Defeat the GLACIER GOLEM first!",
    msg: "Vital Ring: mends HP in battle!",
  },
];

/** What every tonic to every attribute's BOOST_MAX costs at the shop's prices. */
export function tonicSetGold(): number {
  return SHOP_ITEMS.reduce((gold, item) => {
    if (!isTonic(item.invKey)) return gold;
    const attr = TONIC_ATTR[item.invKey];
    return gold + Math.ceil(BOOST_MAX[attr] / BOOST_STEP[attr]) * item.price;
  }, 0);
}
