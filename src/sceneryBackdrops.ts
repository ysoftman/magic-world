import type Phaser from "phaser";
import { battleBgKey } from "./art/tilesets";
import abyssUrl from "./assets/scenery/bg-abyss.webp";
import dungeonUrl from "./assets/scenery/bg-dungeon.webp";
import epilogueUrl from "./assets/scenery/bg-epilogue.webp";
import forestUrl from "./assets/scenery/bg-forest.webp";
import forestAutumnUrl from "./assets/scenery/bg-forest-autumn.webp";
import forestWinterUrl from "./assets/scenery/bg-forest-winter.webp";
import snowUrl from "./assets/scenery/bg-snow.webp";
import titleUrl from "./assets/scenery/bg-title.webp";
import townUrl from "./assets/scenery/bg-town.webp";
import townAutumnUrl from "./assets/scenery/bg-town-autumn.webp";
import townWinterUrl from "./assets/scenery/bg-town-winter.webp";
import volcanoUrl from "./assets/scenery/bg-volcano.webp";

// Pictures for the backdrops backdrops.ts draws in code: a 1280x720 WebP each,
// cut to the battle's ground line and toned by scripts/pack-backdrops.py. One
// takes the drawn backdrop's place under its own key, so what shows a backdrop
// (and BattleWeather, which finds it by that key) knows nothing of it; a key
// with no picture here, or whose picture did not load, keeps the drawn one.
//
// The title's loads with the sheets (BootScene). A battle's, some 300KB, is
// asked for as its field opens (sceneCommon FieldToasts) and goes in only as a
// battle opens, never under one that is up: a fight that starts before its
// picture is here is fought before the drawn one, and the next has the picture.
//
// A new one: pack it, then its import and its line in PICTURES.

type BackdropKey =
  | "title-bg"
  | "battle-bg-town"
  | "battle-bg-town-autumn"
  | "battle-bg-town-winter"
  | "battle-bg-forest"
  | "battle-bg-forest-autumn"
  | "battle-bg-forest-winter"
  | "battle-bg-dungeon"
  | "battle-bg-abyss"
  | "battle-bg-snow"
  | "battle-bg-volcano"
  // the story's end (ui/endingPicture.ts), which no code draws
  | "epilogue-bg";

const PICTURES: Readonly<Partial<Record<BackdropKey, string>>> = {
  "title-bg": titleUrl,
  "battle-bg-town": townUrl,
  "battle-bg-town-autumn": townAutumnUrl,
  "battle-bg-town-winter": townWinterUrl,
  "battle-bg-forest": forestUrl,
  "battle-bg-forest-autumn": forestAutumnUrl,
  "battle-bg-forest-winter": forestWinterUrl,
  "battle-bg-dungeon": dungeonUrl,
  "battle-bg-abyss": abyssUrl,
  "battle-bg-snow": snowUrl,
  "battle-bg-volcano": volcanoUrl,
  "epilogue-bg": epilogueUrl,
};

const TITLE: BackdropKey = "title-bg";
const urlOf = (key: string): string | undefined => PICTURES[key as BackdropKey];

/** Queue the title's picture on BootScene's loader; loaded, it is "title-bg" and nothing is drawn for it. */
export function preloadTitleBackdrop(scene: Phaser.Scene): void {
  const url = urlOf(TITLE);
  if (url) scene.load.image(TITLE, url);
}

// The battle pictures asked for by key: null on its way, then the picture, and
// "in" once it is the key's texture. One that failed is struck off, to be asked
// for again. Kept for the session, as the drawn ones it replaces were.
const asked = new Map<string, HTMLImageElement | "in" | null>();

/** Ask for the picture of the battles that start in `origin` (a scene's key) in today's season. */
export const askBackdrop = (origin: string): void => ask(battleBgKey(origin));

function ask(key: string): void {
  const url = urlOf(key);
  if (!url || asked.has(key)) return;
  asked.set(key, null);
  const picture = new Image();
  picture.src = url;
  picture.decode().then(
    () => asked.set(key, picture),
    () => asked.delete(key),
  );
}

/**
 * The texture key a battle that starts in `origin` stands before, its picture
 * put in first if that is here. Call it before anything shows the key: the
 * drawn texture is removed.
 */
export function battleBackdrop(scene: Phaser.Scene, origin: string): string {
  const key = battleBgKey(origin);
  if (!putIn(scene, key)) ask(key);
  return key;
}

// The picture of `key` made its texture, if it is here; whether it is now
function putIn(scene: Phaser.Scene, key: string): boolean {
  const picture = asked.get(key);
  if (picture instanceof HTMLImageElement) {
    if (scene.textures.exists(key)) scene.textures.remove(key);
    scene.textures.addImage(key, picture);
    asked.set(key, "in");
  }
  return isPicture(key);
}

/**
 * Calls `show` once `key` is its picture: now if that is here, later if it has
 * to load, never if it does not come or the scene is left first (the ending,
 * which has a sky of its own to stand before without it). As with
 * battleBackdrop, nothing may be showing the key.
 */
export function whenPicture(scene: Phaser.Scene, key: string, show: () => void): void {
  if (putIn(scene, key)) {
    show();
    return;
  }
  ask(key);
  const wait = scene.time.addEvent({
    delay: 50,
    loop: true,
    callback: () => {
      if (asked.has(key) && !putIn(scene, key)) return;
      wait.remove();
      if (isPicture(key)) show();
    },
  });
}

/** Whether the backdrop now under `key` is its picture, not the drawn one. */
export const isPicture = (key: string): boolean => asked.get(key) === "in";
