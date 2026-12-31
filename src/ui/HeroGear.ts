import type Phaser from "phaser";
import { GameState } from "../gameState";
import { STAND_STEP } from "./standing";

export type Facing = "down" | "up" | "right" | "left";

interface Place {
  // offset of the gear sprite's centre from the hero's, in screen px at
  // scale 1: the gear art (art/hero.ts EQUIP_*_32, Blacksmith) puts the hand's
  // grip at its centre cell, so this is where the hand is
  x: number;
  y: number;
  flip: boolean;
  // drawn over the hero (true) or behind it (false)
  above: boolean;
}

// Where the hero holds its gear, per facing. A grip lands on a hand cell (x,
// y) of the 32-cell hero at 2 * (x - 16), 2 * (y - 16) px (the hero's texture
// is 64px, its middle px 32, the gear's grip cell px 32-33); a mirrored gear
// sprite's grip is cell 15, so 2 * (x - 15) across. The fists hang at the
// hips, row 21 (art/hero.ts): cells 11 and 20 facing the camera, mirror
// images about the middle, as they must be: the battle draws that frame
// flipped with the gear here unflipped (battle syncGear). The shield (16x20px)
// hangs at the left fist over the arm and the cape and the blade rises from
// the right one up and out, past the head's spikes. From behind the near
// fist shows at the right (cell 23, row 20) with the blade behind the body,
// and the shield is slung on the back over the cape. Side on, the face
// turned three quarters, the fists are held in front, the same in every walk
// frame: the near one at the belly (cell 17) holds the shield over the body
// and the far one at the front (cell 20) the blade, which rises in front of
// the face's far side.
// The 64-cell battle hero (art/hdHero.ts) has the same hands at the same px
// offsets doubled (battle syncGear), so a change here moves it too.
export const GEAR_LAYOUT: Record<Facing, { weapon: Place; shield: Place }> = {
  down: { weapon: { x: 8, y: 10, flip: false, above: true }, shield: { x: -10, y: 10, flip: false, above: true } },
  up: { weapon: { x: 14, y: 8, flip: false, above: false }, shield: { x: 0, y: 8, flip: false, above: true } },
  right: { weapon: { x: 8, y: 10, flip: false, above: true }, shield: { x: 2, y: 10, flip: false, above: true } },
  left: { weapon: { x: -8, y: 10, flip: true, above: true }, shield: { x: -2, y: 10, flip: true, above: true } },
};

type GearSprite = Phaser.GameObjects.Sprite;

/**
 * Puts the worn weapon and shield (or the GLACIER MAIL, which wears in the
 * shield's place) where `hero`, facing `facing`, holds them: texture,
 * visibility, side, flip and depth just over or under the hero's own.
 */
export function placeHeroGear(weapon: GearSprite, shield: GearSprite, hero: { x: number; y: number; depth: number }, facing: Facing): void {
  const layout = GEAR_LAYOUT[facing];
  weapon.setVisible(!!GameState.equipped.weapon).setTexture(GameState.weaponTexture());
  shield.setVisible(!!GameState.equipped.armor).setTexture(GameState.armorTexture());
  for (const [sprite, place] of [
    [weapon, layout.weapon],
    [shield, layout.shield],
  ] as const) {
    sprite
      .setFlipX(place.flip)
      .setPosition(hero.x + place.x, hero.y + place.y)
      // between the hero and whoever is next in the line (ui/standing.ts)
      .setDepth(hero.depth + (place.above ? STAND_STEP : -STAND_STEP) / 2);
  }
}
