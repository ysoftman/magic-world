import Phaser from "phaser";
import { GAME_WIDTH } from "../config";
import { ART_PX, retroStyle } from "../pixelart";
import type { PixelText } from "../pixelText";
import { calm, soft } from "./fxKit";
import { easeOut, LiveCells } from "./hudFx";

// Virtual gamepad for coarse-pointer (touch) devices. Buttons replay real key
// events into the window so every scene keeps its existing keyboard handling:
// Phaser's keyboard plugin updates Key.isDown from these events exactly as it
// does for physical presses. The KeyboardEvent constructor leaves keyCode
// unset and Phaser matches registered keys by it, so it (and the legacy
// `which`) are redefined on the event before dispatch.
const KEY_CODES: Record<string, number> = {
  ArrowLeft: 37,
  ArrowUp: 38,
  ArrowRight: 39,
  ArrowDown: 40,
  KeyZ: 90,
  Escape: 27,
  KeyI: 73,
  KeyQ: 81,
  KeyB: 66,
  KeyA: 65,
  KeyO: 79,
  KeyM: 77,
  KeyW: 87,
  Slash: 191,
};

// Panel hotkeys for the right-edge column, labeled with the same key letters
// the "?" help popup lists, so that popup doubles as the legend. M toggles the
// minimap, which Minimap.ts lifts above the d-pad on touch. O is the settings'
// CTRL+O (sendKey adds the Ctrl): a touch screen has no Ctrl to name, and
// "CTRL+O" would not fit a disc.
const MENU: Array<[label: string, code: string]> = [
  ["I", "KeyI"],
  ["Q", "KeyQ"],
  ["B", "KeyB"],
  ["A", "KeyA"],
  ["M", "KeyM"],
  ["O", "KeyO"],
  ["W", "KeyW"],
  ["?", "Slash"],
];
// x: 1222..1270, clear of Z (x <= 1180). y: the column ends at 474, above
// the dialogue box (480), and starts under the HUD (88) and the y=100 toasts.
// Seven buttons (the Town's full set, I Q B A M O ?) are r=24 at a 50px pitch,
// 2px apart, from 150. The fields have W as well, eight (the most of any
// scene): r=21 at 46px, 4px apart, centres 131..453, discs y 110..474. The
// map-edited note (y 160..180) ends at x=1210, left of the column, so the two
// never meet.
const MENU_X = 1246;
const MENU_BOTTOM = 474;
const MENU_FULL = 7;
const MENU_PITCH = 50;
const MENU_R = 24;
const MENU_TIGHT_PITCH = 46;
const MENU_TIGHT_R = 21;
// What a tap on the column hits: not its disc but a band from x 1196 to the
// screen's edge, as tall as its pitch. A landscape phone shows the canvas
// at 0.42..0.49 of its size, so the fields' r21 discs were 17.7..20.7 CSS px
// across (the town's r24 20.3..23.7), under the 24px of WCAG 2.5.8; a band
// is 35..41 CSS px wide and 19.4..24.6 tall (2026-11). Bands meet but take no
// tap twice (each holds its top edge, not its bottom), and they keep off
// Z (x <= 1180, y >= 532) and the dialogue box (y >= 480): the column's
// bands end at 476 or 475. The discs are drawn as before, and a map tag
// steps back under the disc, not the band (tagUnderTouchButton).
const MENU_HIT_LEFT = 1196;
const inBand = (band: Phaser.Geom.Rectangle, x: number, y: number): boolean =>
  x >= band.x && x <= band.right && y >= band.y && y < band.bottom;
// The discs' black fill. At 0.25 a map tag under the d-pad (BLACKSMITH, at
// the new game's spawn) showed through near full strength and its letters
// ran into the arrows; at 0.5 it reads as dimmed ground behind them, and the
// map still shows. Pressed, it lightens as before.
const DISC_ALPHA = 0.5;
const DISC_PRESSED_ALPHA = 0.2;
// The disc's rim, one 2px cell of white at the old stroke's alpha, stronger
// over its top and fainter under its foot, and lit all round while pressed.
const RIM_ALPHA = 0.45;
const RIM_TOP_ALPHA = 0.7;
const RIM_FOOT_ALPHA = 0.3;
const RIM_PRESSED_ALPHA = 0.95;
// A press: the disc fills with a pale light, its glyph sinks a cell, and a
// ring runs out from the rim, under the discs (a map tag or a neighbour's
// glyph is never crossed for longer than this).
const PRESSED_GLOW_ALPHA = 0.16;
const PRESS_RING_MS = 280;
const PRESS_RING_REACH = 14;
const PRESS_DEPTH = 249.9;

// A disc of radius `r` round (x, y) drawn into `g` (placed at x, y) in rows of
// ART_PX, each row's ends on whole ART_PX steps, as the art's 2px cells are:
// a black inside at `fill` and a rim a cell thick. A circle with a 2px stroke
// had 1px edges. Its rows sit on even px when x and the disc's top (y - r) are
// even, as every button's are: the d-pad, Z and ESC on even centres and radii,
// the menu column at x 1246 with r 24 from y 150 or r 21 from y 131.
function drawDisc(g: Phaser.GameObjects.Graphics, r: number, pressed: boolean): void {
  g.clear();
  for (let top = -r; top < r; top += ART_PX) {
    const [outer, inner] = [span(r, top), span(r - ART_PX, top)];
    const rim = pressed ? RIM_PRESSED_ALPHA : top < -r * 0.45 ? RIM_TOP_ALPHA : top > r * 0.45 ? RIM_FOOT_ALPHA : RIM_ALPHA;
    g.fillStyle(0xffffff, rim)
      .fillRect(-outer, top, outer - inner, ART_PX)
      .fillRect(inner, top, outer - inner, ART_PX);
    if (inner <= 0) continue;
    g.fillStyle(0x000000, pressed ? DISC_PRESSED_ALPHA : DISC_ALPHA).fillRect(-inner, top, inner * 2, ART_PX);
    if (pressed) g.fillStyle(0xdbeafe, PRESSED_GLOW_ALPHA).fillRect(-inner, top, inner * 2, ART_PX);
  }
}
// half the width of a circle's row at `top`, on the 2px grid
function span(radius: number, top: number): number {
  const mid = (top + ART_PX / 2) / radius;
  return Math.abs(mid) >= 1 ? 0 : Math.round((radius * Math.sqrt(1 - mid * mid)) / ART_PX) * ART_PX;
}
// the ring a press lets go, a cell thick
function drawPressRing(g: Phaser.GameObjects.Graphics, x: number, y: number, r: number, a: number): void {
  g.fillStyle(0xdbeafe, a);
  for (let top = -r; top < r; top += ART_PX) {
    const [outer, inner] = [span(r, top), span(r - ART_PX, top)];
    g.fillRect(x - outer, y + top, outer - inner, ART_PX).fillRect(x + inner, y + top, outer - inner, ART_PX);
  }
}

export function isTouchDevice(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;
}

// "dpad" is the whole pad, "updown" just its ^ and v: a dialogue question
// hides only those, so < and > can move between its choices
export type TouchGroup = "dpad" | "updown" | "z";
const HIDE_EVENT = "touch-hide";

// Panels that fill a bottom corner and take no arrow (or Z) input — the
// dialogue text, the quest journal's lower rows — hide those buttons while
// they're up, and pass [] on close. A scene event rather than a reference to
// the TouchControls, so neither needs the other and the scenes stay
// untouched; on a keyboard device nothing listens. Panels only open after
// create(), and every scene builds its TouchControls inside create().
export function hideTouchButtons(scene: Phaser.Scene, groups: TouchGroup[]): void {
  scene.events.emit(HIDE_EVENT, groups);
}

interface TouchButton {
  ring: Phaser.GameObjects.Graphics;
  text: PixelText;
  groups: TouchGroup[];
  release: () => void;
  r: number;
}

// A map tag under a button steps back to this (sceneCommon's whilePanelUp
// asks tagUnderTouchButton every frame), on every field scene and under
// every button: the d-pad, Z, ESC and the MENU column. The disc's 0.5 black
// alone left it reading into the button's glyphs: the town's SNOW PASS ran
// into the d-pad's < and > as "SNOW<PASS", FOREST into the column's A as
// "FORESTA" and CAVE out of its U as "UCA", each from a keeper's talking
// spot. At 0.2 under the disc it is a shadow of the ground, the arrows
// clear of it. The town had this for SHOP and BLACKSMITH alone (padTags).
export const TAG_UNDER_BUTTON_ALPHA = 0.2;
// each scene's buttons, while its TouchControls stands (a touch device only)
const sceneButtons = new WeakMap<Phaser.Scene, TouchButton[]>();

/** Whether `scene` has touch buttons up: none on a keyboard, so a caller can skip its per-tag work. */
export function hasTouchButtons(scene: Phaser.Scene): boolean {
  return (sceneButtons.get(scene)?.length ?? 0) > 0;
}

/**
 * Whether the screen box (x, y, w, h) reaches into a shown button's disc: its
 * nearest point more than 2px inside the circle, as the playtest audit's
 * touchMap counts it. A hidden button (the d-pad under a talk) doesn't count.
 */
export function tagUnderTouchButton(scene: Phaser.Scene, x: number, y: number, w: number, h: number): boolean {
  for (const b of sceneButtons.get(scene) ?? []) {
    if (!b.ring.visible) continue;
    const nx = Math.max(x, Math.min(b.ring.x, x + w));
    const ny = Math.max(y, Math.min(b.ring.y, y + h));
    if (Math.hypot(nx - b.ring.x, ny - b.ring.y) < b.r - 2) return true;
  }
  return false;
}

// The keys sent with Ctrl held: the settings are CTRL+O (FieldKeys, the
// title, SettingsUI), and neither touch nor a pad has a Ctrl, so the MENU
// column's O and the pad's Start (Gamepad.ts) send the whole chord.
const CTRL_CODES: ReadonlySet<string> = new Set(["KeyO"]);
export const sendsCtrl = (code: string): boolean => CTRL_CODES.has(code);

// Replays one key into the window; the gamepad (Gamepad.ts) sends its
// buttons through here too, so a letter outside KEY_CODES (a battle's E/F/H)
// gets its keyCode from the letter. `key` is set along with `code`: the
// title screen and the look picker read e.key for the keys past A-Z (Enter,
// space, the digits; keyLetter), which a bare code leaves "".
// Slash is sent as "?" (SHIFT+/), the help's key: a bare / opens nothing.
export function sendKey(type: "keydown" | "keyup", code: string): void {
  const letter = code.startsWith("Key") ? code[3] : null;
  const help = code === "Slash";
  const key = letter ? letter.toLowerCase() : help ? "?" : code;
  const ev = new KeyboardEvent(type, { code, key, bubbles: true, ctrlKey: sendsCtrl(code), shiftKey: help });
  const keyCode = KEY_CODES[code] ?? (letter ? letter.charCodeAt(0) : undefined);
  Object.defineProperty(ev, "keyCode", { get: () => keyCode });
  Object.defineProperty(ev, "which", { get: () => keyCode });
  window.dispatchEvent(ev);
}

// D-pad bottom-left replays the arrow keys every roam scene polls for
// movement; Z/ESC bottom-right cover confirm/talk and back/skip; the column
// on the right edge opens the panels (items, quests, bestiary, ...). Battle
// menus and the title screen are already directly tappable.
export class TouchControls {
  private scene: Phaser.Scene;
  private buttons: TouchButton[] = [];
  private live: LiveCells;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.live = new LiveCells(scene, PRESS_DEPTH);
    // the d-pad held with one finger while Z is tapped with another needs
    // more than one touch pointer: main.ts sets input.activePointers
    this.dpad(scene);
    this.button(scene, 1128, 584, 52, "Z", "KeyZ", undefined, ["z"]);
    this.button(scene, 1000, 668, 40, "ESC", "Escape");
    this.menu(scene);
    scene.events.on(HIDE_EVENT, this.hide, this);
    scene.events.on(Phaser.Scenes.Events.UPDATE, this.step, this);
    sceneButtons.set(scene, this.buttons);
  }

  destroy(): void {
    this.scene.events.off(HIDE_EVENT, this.hide, this);
    this.scene.events.off(Phaser.Scenes.Events.UPDATE, this.step, this);
    this.live.destroy();
    sceneButtons.delete(this.scene);
    for (const b of this.buttons) {
      b.ring.destroy();
      b.text.destroy();
    }
    this.buttons = [];
  }

  private step(_time: number, delta: number): void {
    this.live.step(Math.min(50, delta));
  }

  private hide(groups: TouchGroup[]): void {
    for (const b of this.buttons) {
      const hidden = b.groups.some((g) => groups.includes(g));
      // a finger still on an arrow would never send its keyup once the
      // button is gone, and the player would walk off when the panel closes
      if (hidden) b.release();
      b.ring.setVisible(!hidden);
      b.text.setVisible(!hidden);
      if (b.ring.input) b.ring.input.enabled = !hidden;
    }
  }

  // One glyph turned four ways: Press Start 2P's ^ is a small caret and its
  // v a letter, not the chevron of > and <, so the pad read as two kinds of
  // key. Quarter turns keep the pixel font's cells square. The > sits off its
  // cell's middle (one empty column before it, two after, one row under it:
  // x 6..35, y 0..41 of 48), so each turns about its own centre, 7/16 of the
  // cell, and all four land in the middle of their discs.
  private dpad(scene: Phaser.Scene): void {
    const cx = 150;
    const cy = 616;
    const gap = 64;
    const arrow = (x: number, y: number, code: string, angle: number, groups: TouchGroup[]): void => {
      this.button(scene, x, y, 44, ">", code, undefined, groups)
        .text.setOrigin(7 / 16)
        .setAngle(angle);
    };
    arrow(cx, cy - gap, "ArrowUp", -90, ["dpad", "updown"]);
    arrow(cx - gap, cy, "ArrowLeft", 180, ["dpad"]);
    arrow(cx + gap, cy, "ArrowRight", 0, ["dpad"]);
    arrow(cx, cy + gap, "ArrowDown", 90, ["dpad", "updown"]);
  }

  // Only keys the scene actually registered get a button — every scene builds
  // its keys and help popup before its TouchControls — so W shows up in the
  // fields alone, and a panel a scene adds later appears without touching this.
  private menu(scene: Phaser.Scene): void {
    const keys = scene.input.keyboard?.keys ?? [];
    const shown = MENU.filter(([, code]) => keys[KEY_CODES[code]]);
    // past seven, the discs shrink and close up so the column still ends at 474
    const tight = shown.length > MENU_FULL;
    const pitch = tight ? MENU_TIGHT_PITCH : MENU_PITCH;
    const r = tight ? MENU_TIGHT_R : MENU_R;
    const top = MENU_BOTTOM - r - (Math.max(shown.length, MENU_FULL) - 1) * pitch;
    // in the button's own space, centred on its disc
    const band = (): Phaser.Geom.Rectangle =>
      new Phaser.Geom.Rectangle(MENU_HIT_LEFT - MENU_X, -pitch / 2, GAME_WIDTH - MENU_HIT_LEFT, pitch);
    shown.forEach(([label, code], i) => {
      this.button(scene, MENU_X, top + i * pitch, r, label, code, 6, [], band());
    });
  }

  private button(
    scene: Phaser.Scene,
    x: number,
    y: number,
    r: number,
    label: string,
    code: string,
    size = label.length > 1 ? 6 : 12,
    groups: TouchGroup[] = [],
    band?: Phaser.Geom.Rectangle,
  ): TouchButton {
    const ring = scene.add.graphics({ x, y }).setScrollFactor(0).setDepth(250);
    drawDisc(ring, r, false);
    // the drawn disc's radius, for the playtest audit (harness.py), which
    // weighs text against the disc and not against a band's hit area
    ring.setData("discR", r);
    const text = scene.add.pixelText(x, y, label, retroStyle(size, "#ffffff")).setOrigin(0.5).setScrollFactor(0).setDepth(251);
    // the hit area in the graphics' own space, centred on (x, y): the disc,
    // or the menu column's band
    if (band) ring.setInteractive(band, inBand);
    else ring.setInteractive(new Phaser.Geom.Circle(0, 0, r), Phaser.Geom.Circle.Contains);
    let held = false;
    ring.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () => {
      held = true;
      drawDisc(ring, r, true);
      text.setY(y + ART_PX);
      if (!calm()) {
        const strong = soft() ? 0.45 : 0.9;
        this.live.play(PRESS_RING_MS, (g, t) => {
          const at = r + Math.round((PRESS_RING_REACH * easeOut(t)) / ART_PX) * ART_PX;
          drawPressRing(g, x, y, at, strong * (1 - t));
        });
      }
      sendKey("keydown", code);
    });
    // only a press gets a keyup, so hide() can call this on every button
    const release = (): void => {
      if (!held) return;
      held = false;
      drawDisc(ring, r, false);
      text.setY(y);
      sendKey("keyup", code);
    };
    ring.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, release);
    ring.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OUT, release);
    const button = { ring, text, groups, release, r };
    this.buttons.push(button);
    return button;
  }
}
