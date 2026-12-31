import Phaser from "phaser";
import { sheetLookPicture } from "../art/hero";
import { Sfx, TITLE_THEME } from "../audio";
import { BLOWS } from "../blowFx";
import { warmBlowLight } from "../blowLight";
import { BUILT_AT } from "../buildInfo";
import { GAME_HEIGHT, GAME_WIDTH, VERSION_TAG } from "../config";
import { warmBattleFx, warmEncounterOut } from "../fx";
import {
  damagedCopyKeys,
  deleteDamagedCopies,
  GameState,
  isSaveDamaged,
  onSaveFailed,
  readBackupSummary,
  readSaveSummary,
  SAVE_SLOTS,
} from "../gameState";
import { keyLetter } from "../keyLetter";
import { DIM_TEXT, retroStyle, showToast } from "../pixelart";
import type { PixelText } from "../pixelText";
import { holdCtrlChords } from "../sceneCommon";
import { warmBatchShaders } from "../shaderWarm";
import { SPELL_SHEETS } from "../spellFx";
import { warmBattleWeather } from "../ui/BattleWeather";
import { CRITTER_SHEETS } from "../ui/Critters";
import { dressCards } from "../ui/cardFx";
import { holdsStill } from "../ui/cells";
import { warmOwn } from "../ui/fxKit";
import { bindKeyHint, keyHint, keyNames, onInputChange, usingPad } from "../ui/Gamepad";
import { GEAR_LAYOUT } from "../ui/HeroGear";
import { LookPicker } from "../ui/LookPicker";
import { dressLogo, GOLD, landingDust } from "../ui/logoFx";
import { NameEntry } from "../ui/NameEntry";
import { pickFrame } from "../ui/panelFrame";
import { SettingsUI } from "../ui/SettingsUI";
import { questLabel } from "../ui/StatusHud";
import { pictureOf, wipeInNext, wipeOut } from "../ui/sceneWipe";
import { isTouchDevice } from "../ui/TouchControls";
import { addTitleFx } from "../ui/titleFx";
import { bakeHero, HERO_LOOKS } from "./BootScene";

// One save card per slot, side by side in the band between the subtitle
// (bottom y=432) and the prompt (top y=576). Each has three retroStyle(5)
// lines, 20px each (Press Start 2P measures exactly 1em) with 8px between,
// plus 12px padding: 100px tall at y=454..554, 22px clear of both. A save's
// card shows its hero beside the bottom two lines: the look and the worn
// sword and shield at the art's own 1px a cell (32px), 8px clear of the
// lines, which go left-aligned after it. Those two lines then have 16 x 20 =
// 320px — "LV 30 SLIMES 5/5" (every quest label is at most 10; one space
// after the level, not the two it had) and a name of 12 — so the card is
// 20 + 32 + 8 + 320 + 20 = 400px; three with 20px between span x=20..1260.
// The header, "< SLOT 1 HARD 99 >" at 16, and an empty or damaged slot's lines
// stay centered across the full 360px: an empty slot's free third line says
// when damaged copies of it are kept aside, "DAMAGED COPY KEPT" and "99
// DAMAGED COPIES" both 17 = 340px. The old single card's gold/day/beasts/
// trophies lines don't fit three across, so a card keeps who (name, look),
// how far (level, quest step) and which cycle.
const CARD_Y = 504;
const CARD_LINE_GAP = 8;
const CARD_PAD_X = 20;
const CARD_PAD_Y = 12;
const PREVIEW = 32;
const PREVIEW_GAP = 8;
const CARD_W = CARD_PAD_X + PREVIEW + PREVIEW_GAP + 16 * 5 * 4 + CARD_PAD_X;
// the hero beside the bottom two lines, and where those lines start
const PREVIEW_X = -CARD_W / 2 + CARD_PAD_X + PREVIEW / 2;
const PREVIEW_Y = (20 + CARD_LINE_GAP) / 2;
const SIDE_X = -CARD_W / 2 + CARD_PAD_X + PREVIEW + PREVIEW_GAP;
// The sprite sheet's hero (art/hero.ts sheetLookPicture), where it loaded:
// no gear over it (as on the maps and in battle), and as tall as the bottom
// two lines' band, x -180..-148, y -10..38: 8px under the header (bottom
// -18), the card's 12px padding under it and the 8px gap to the lines.
const PREVIEW_H = 20 * 2 + CARD_LINE_GAP;
// The gear as GEAR_LAYOUT.down holds it, but the sword in close to the body:
// held out in the hand (x 22) its blade ran 8px past the 32px box into the
// "LV" beside it. The blade's art ends 13px right of its grip at half size,
// so a grip at x 6 (3px right of centre) keeps the tip inside the box, the
// full 8px gap to the lines; the shield's art already sits inside it.
const CARD_GEAR = { weapon: { x: 6, y: GEAR_LAYOUT.down.weapon.y }, shield: GEAR_LAYOUT.down.shield };
const CARD_H = 3 * 20 + 2 * CARD_LINE_GAP + CARD_PAD_Y * 2;
const CARD_GAP = 20;
// The cards' navy fill. At 0.7 (0.92 picked) the backdrop's light came
// through: an unpicked SLOT 3's DIM_TEXT "EMPTY" was 4.41:1 (4.26 at its
// worst pixel), under WCAG's 4.5. At 0.96 DIM_TEXT keeps 4.59:1 even over
// pure white. The picked card is told by its gold rim, gold header and
// "< >", not by its fill.
const CARD_FILL_ALPHA = 0.96;
const CARD_PICKED_FILL_ALPHA = 1;
const cardX = (slot: number): number => GAME_WIDTH / 2 + (slot - (SAVE_SLOTS + 1) / 2) * (CARD_W + CARD_GAP);

// Menu row of tappable buttons, retroStyle(6) = 24px a char, +6px stroke
// each, 48px apart. A single row, at MENU_Y, holds no save's or a damaged
// slot's menu: "N: NEW GAME" 270 + "CTRL+O: SETTINGS" 390 = 708px, with
// "U: RESTORE" or "X: DAMAGED" (246) 1002px (x 139..1141), a damaged slot's
// N + "D: DELETE" (222) + O 978px (x 151..1129). The old single hint line
// ran 1248px, 16px off each screen edge.
const MENU_Y = 660;
// A save's menu is two rows: C + N + D + O would be 1296px, past the screen
// less MENU_GAP each side (1184). y=636: "C: CONTINUE" (270), with "P: HARD
// MODE" (294) once HARD MODE is open, 612px (x 334..946); y=684: "N: NEW
// GAME" + "D: DELETE" + "CTRL+O: SETTINGS" = 270 + 222 + 390 + 96 = 978px,
// x=151..1129. Glyphs run 624..648 (16px under the prompt's 608) and 672..699
// (21px off the bottom); the padded hit boxes meet at 660 without
// overlapping. Row two is also why the version tag is up in the top-right
// corner (see create()).
// U: RESTORE joins row one when the slot has a backup: C + P + U = 270 + 294
// + 246 + 2 x 48 = 906px (x 187..1093); without HARD MODE it is C + U =
// 564px. A damaged slot's N + D + U + O is 1272px and an empty slot's N + U +
// X + O 1296px, so setButtons splits each in two: N + D 540px over U + O
// 684px, N + U 564px over X + O 684px (x 298..982).
// X: DAMAGED comes up when the slot has damaged copies kept aside, and goes in
// row one: C + P + U + X = 1200px (x 40..1240); a damaged slot's splits into
// N + D + U 834px over X + O 684px.
// With a pad the buttons name its buttons (Gamepad.ts's TITLE): row two is
// "X: NEW GAME" + "LB: DELETE" + "START: SETTINGS" = 978px as well, and a
// single row wider than the screen less MENU_GAP each side splits in two like
// the rest (setButtons).
const MENU_ROWS_Y = [636, 684];
const MENU_GAP = 48;
const MENU_STROKE = 6;
// taps land on a padded box, not just the glyphs
const BUTTON_PAD = 12;

// The build stamp, top right: the version tag over when the bundle was built,
// so a new deploy shows at a glance (CI's build is the Pages deploy, so a
// re-run of the same commit shows too, where the commit's time would not).
// retroStyle(2) on a keyboard's screen: Press Start 2P at its own 8px grid, a
// glyph pixel a game pixel, crisp at the snapped scales (8 CSS px at 1x, 6 at
// 0.75). A phone's FIT scale (0.5..0.57) left that at 4 CSS px, too small to
// read off, so touch takes 3 (6..7 CSS px; unsnapped, its pixels are uneven
// at any size). The longest lines, "v0.1.0-3a09b68" and "DEV 2026-11-28
// 12:40" (14 and 20 glyphs, a release's time 16), are 112 and 160px at 2
// (x 1104..1264, y 12..20 and 24..32) and 168 and 240px at 3 (x 1024..1264,
// y 12..24 and 30..42): each hash digit past 7 is a glyph further left. Both
// stay inside the corner the backdrop keeps its stars out of, x > 1000 and
// y < 44 (backdrops.ts). Nothing else is drawn up here but the toast, at most
// 604px wide centred (x 338..942). DIM_TEXT, 4.86:1 on this sky; #666688 at
// 3.4:1 was too faint to read the hash off.
const STAMP_X = GAME_WIDTH - 16;
const STAMP_Y = 12;
// a light runs across the logo this often
const LOGO_SHINE_MS: [number, number] = [6500, 11000];
// a new game's and HARD MODE's way out; how long a continued one's town takes
// to open through the title
const LEAVE_MS = 400;
const THROUGH_MS = 620;

// BUILT_AT in the viewer's own time, 24-hour, "2026-11-28 12:40", or "" with
// none (a bundle the plugin didn't build; undefined from a dev server started
// before the plugin baked one). The dev server's is its first bundle's, marked
// DEV.
function builtLabel(): string {
  const t = new Date(BUILT_AT);
  if (Number.isNaN(t.getTime())) return "";
  const two = (n: number) => String(n).padStart(2, "0");
  const when = `${t.getFullYear()}-${two(t.getMonth() + 1)}-${two(t.getDate())} ${two(t.getHours())}:${two(t.getMinutes())}`;
  return process.env.NODE_ENV !== "production" ? `DEV ${when}` : when;
}

type Mode = "menu" | "confirmDelete" | "confirmNew" | "confirmPlus" | "confirmRestore" | "confirmPurge";

// GameState.save() reports a full storage instead of throwing; this tells
// the player in whichever scene is up. Hooked once for the whole game — the
// title is the first scene every session opens — not once per visit here.
let saveFailHooked = false;
type Button = [label: string, run: () => void];
// A button's keys as the pad presses them: A continues (it sends Z), B is the
// pad's way back out of a question (any button but Y is), and X: DAMAGED,
// which no button sends, keeps only its word.
const PAD_KEYS: Record<string, string> = { "C: CONTINUE": "Z: CONTINUE", "N: CANCEL": "ESC: CANCEL" };
const buttonLabel = (label: string): string =>
  keyHint(label, label, { table: "title", pad: PAD_KEYS[label] ?? label }) || label.slice(label.indexOf(" ") + 1);

export class TitleScene extends Phaser.Scene {
  private started = false;
  private settingsUI?: SettingsUI;
  private lookPicker?: LookPicker;
  private nameEntry?: NameEntry;
  private buttons: PixelText[] = [];

  constructor() {
    super("Title");
  }

  create(): void {
    this.started = false;
    this.buttons = [];
    Sfx.playBgm(TITLE_THEME);
    // every game passes through here before its first encounter: the
    // mosaic's shader, the quad batch's programs (a frame each, shaderWarm.ts)
    // and the battle's sheets are made ready here, then the
    // field critters', then the battle weather's noise fields (each in a
    // frame of its own once the sheets are in, and none once a game starts)
    warmEncounterOut(this.cameras.main);
    warmBatchShaders(this);
    warmOwn(this, ...BLOWS, ...SPELL_SHEETS);
    warmBlowLight(this);
    warmBattleFx(this, CRITTER_SHEETS);
    warmBattleWeather(this, () => !this.started);

    this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, "title-bg");
    const fx = addTitleFx(this);

    const title = this.add.pixelText(GAME_WIDTH / 2, 216, "MAGIC WORLD", retroStyle(24, "#ffd166")).setOrigin(0.5);
    title.setShadow(8, 8, "#7c2d12", 1, true, true);
    // dressed two frames later: the first, with the whole scene to make, is long already
    title.setVisible(false);
    this.time.delayedCall(30, () => {
      const logo = dressLogo(this, title, "title-logo", GOLD, LOGO_SHINE_MS);
      title.setVisible(!logo);
      if (!logo) return;
      fx.also(logo.tick);
      logo.enter((x, y) => {
        for (const s of landingDust(x, y)) fx.sparks.fly(s);
      });
    });

    for (const [i, line] of ["A TALE OF MAGIC", "AND ADVENTURE"].entries()) {
      const text = this.add.pixelText(GAME_WIDTH / 2, 368 + i * 48, line, retroStyle(8, "#c4b5fd")).setOrigin(0.5);
      if (holdsStill()) continue;
      // as the logo's last letters land
      this.tweens.add({ targets: text.setAlpha(0).setY(text.y + 8), alpha: 1, y: text.y - 8, delay: 620 + i * 140, duration: 260 });
    }

    // Top right, not bottom right, where the tag ran into the menu's second
    // row (x 211..1069, y 669..699); half a glyph between the lines (STAMP_X)
    const stampSize = isTouchDevice() ? 3 : 2;
    for (const [i, line] of [VERSION_TAG, builtLabel()].filter(Boolean).entries())
      this.add.pixelText(STAMP_X, STAMP_Y + i * 6 * stampSize, line, retroStyle(stampSize, DIM_TEXT)).setOrigin(1, 0);

    // one card per slot; tapping a card picks that slot, tapping the picked
    // one again is ENTER (continue it, or start a new game in it)
    const cards = Array.from({ length: SAVE_SLOTS }, (_, i) => {
      const slot = i + 1;
      const bg = this.add.rectangle(0, 0, CARD_W, CARD_H, 0x0b0b2b, CARD_FILL_ALPHA);
      const lines = [
        this.add.pixelText(0, -(20 + CARD_LINE_GAP), "", retroStyle(5, "#9f9fd0")).setOrigin(0.5),
        this.add.pixelText(0, 0, "", retroStyle(5, "#ffffff")).setOrigin(0.5),
        this.add.pixelText(0, 20 + CARD_LINE_GAP, "", retroStyle(5, "#fb923c")).setOrigin(0.5),
      ];
      // the hero at half its 64px texture: each 2px cell of the 32-cell art
      // lands on one screen pixel, so nothing is resampled unevenly
      const hero = [
        this.add.image(PREVIEW_X, PREVIEW_Y, "hero-look-0").setScale(0.5),
        this.add.image(PREVIEW_X + CARD_GEAR.shield.x / 2, PREVIEW_Y + CARD_GEAR.shield.y / 2, "equip-shield").setScale(0.5),
        this.add.image(PREVIEW_X + CARD_GEAR.weapon.x / 2, PREVIEW_Y + CARD_GEAR.weapon.y / 2, "equip-sword").setScale(0.5),
      ] as const;
      const box = this.add.container(cardX(slot), CARD_Y, [bg, ...lines, ...hero]);
      bg.setInteractive({ useHandCursor: true }).on("pointerdown", () => {
        Sfx.ensure();
        if (settings.isActive() || this.started) return;
        if (mode !== "menu") showMenu();
        else if (slot === GameState.saveSlot) enter();
        else pickSlot(slot);
      });
      return { box, bg, lines, hero };
    });
    const cardFx = dressCards(this, cards, fx.sparks);
    fx.also(cardFx.tick);

    const prompt = this.add.pixelText(GAME_WIDTH / 2, 592, "", retroStyle(8, "#ffffff")).setOrigin(0.5);
    // The line blinks only as the menu's own (PRESS ENTER, TAP TO START); a
    // question, a refusal or the DAMAGED warning put in it holds still.
    // Blinking, it was gone half the time, and "RESTORE QA2 LV25? Y/N" is the
    // one place that says which save comes back.
    let blinking = false;
    const blink = (on: boolean) => {
      if (on === blinking) return;
      blinking = on;
      this.tweens.killTweensOf(prompt);
      prompt.setAlpha(1);
      if (on) this.tweens.add({ targets: prompt, alpha: 0, duration: 500, yoyo: true, repeat: -1 });
    };
    blink(true);

    const settings = new SettingsUI(this);
    this.settingsUI = settings;
    const picker = new LookPicker(this);
    this.lookPicker = picker;
    const nameEntry = new NameEntry(this);
    this.nameEntry = nameEntry;

    // the browser's own CTRL+O (open a file) and CTRL+S kept off the game's
    holdCtrlChords();
    if (!saveFailHooked) {
      saveFailHooked = true;
      const game = this.game;
      // a status line, no "!", so it shows over a panel at once; the longer,
      // "SAVE FAILED: STORAGE BLOCKED", is 28 x 20 = 560px
      onSaveFailed((why) => {
        const up = game.scene.getScenes(true);
        const top = up[up.length - 1];
        if (top) showToast(top, why === "full" ? "SAVE FAILED: STORAGE FULL" : "SAVE FAILED: STORAGE BLOCKED");
      });
    }

    const touch = isTouchDevice();
    let mode: Mode = "menu";

    // Read straight from localStorage: GameState.load() would assign the save
    // into GameState just to draw it. The quest step is the HUD's own label.
    // The picked slot is framed in gold and its header gets the arrows the
    // keyboard moves it with.
    const renderCards = () => {
      cards.forEach(({ bg, lines, hero }, i) => {
        const slot = i + 1;
        const picked = slot === GameState.saveSlot;
        const save = readSaveSummary(slot);
        // a save that won't parse: kept as it is, shown but not loadable
        const damaged = isSaveDamaged(slot);
        const header = `SLOT ${slot}${save && save.ngPlus > 0 ? ` HARD ${save.ngPlus}` : ""}`;
        lines[0].setText(picked ? `< ${header} >` : header).setColor(picked ? "#ffd166" : "#9f9fd0");
        lines[1].setText(damaged ? "DAMAGED" : save ? save.name : "EMPTY").setColor(damaged ? "#ff5555" : save ? "#ffffff" : DIM_TEXT);
        const kept = !damaged && !save ? damagedCopyKeys(slot).length : 0;
        lines[2]
          .setText(
            damaged
              ? "CAN'T LOAD"
              : save
                ? `LV ${save.level} ${questLabel(save.quest, save.caught, null)}`
                : kept > 1
                  ? `${kept} DAMAGED COPIES`
                  : kept
                    ? "DAMAGED COPY KEPT"
                    : "",
          )
          .setColor(kept ? "#ff5555" : "#fb923c");
        // a save's hero beside its two lines, which then start after it; an
        // empty or damaged slot keeps them centered and draws no hero
        const [figure, shield, sword] = hero;
        for (const line of [lines[1], lines[2]]) line.setOrigin(save ? 0 : 0.5, 0.5).setX(save ? SIDE_X : 0);
        const look = save && HERO_LOOKS[save.look] ? save.look : 0;
        const sheet = save ? sheetLookPicture(this, look, PREVIEW, PREVIEW_H) : null;
        figure
          .setVisible(!!save)
          .setTexture(sheet ?? `hero-look-${look}`)
          .setScale(sheet ? 1 : 0.5);
        shield.setVisible(!sheet && !!save?.armor).setTexture(save?.armor ?? "equip-shield");
        sword.setVisible(!sheet && !!save?.weapon).setTexture(save?.weapon ?? "equip-sword");
        // 2px on the screen's grid either way (the picked one was 3px): its gold says it
        pickFrame(bg, picked).setFillStyle(0x0b0b2b, picked ? CARD_PICKED_FILL_ALPHA : CARD_FILL_ALPHA);
      });
      cardFx.pick(GameState.saveSlot - 1);
    };

    const pickSlot = (slot: number) => {
      if (slot === GameState.saveSlot) return;
      GameState.setSaveSlot(slot);
      Sfx.move();
      showMenu();
    };

    // one row at MENU_Y, or two at MENU_ROWS_Y; each row centred on its own.
    // The rows are kept to be made again in the other input's names.
    let shownRows: Button[][] = [];
    const setButtons = (rows: Button[][]) => {
      shownRows = rows;
      for (const b of this.buttons) b.destroy();
      this.buttons = [];
      const made = rows.map((list) =>
        list.map(([label, run]) => {
          // the dark stroke keeps "C: CONTINUE" legible over the pale crystal
          // in the background art's bottom-left corner
          const b = this.add.pixelText(0, 0, buttonLabel(label), retroStyle(6, "#8ecbff")).setOrigin(0.5).setStroke("#0b0b2b", MENU_STROKE);
          b.setInteractive({
            hitArea: new Phaser.Geom.Rectangle(-BUTTON_PAD, -BUTTON_PAD, b.width + BUTTON_PAD * 2, b.height + BUTTON_PAD * 2),
            hitAreaCallback: Phaser.Geom.Rectangle.Contains,
            useHandCursor: true,
          });
          b.on("pointerover", () => b.setColor("#ffd166"));
          b.on("pointerout", () => b.setColor("#8ecbff"));
          b.on("pointerdown", () => {
            Sfx.ensure();
            if (!settings.isActive() && !this.started) run();
          });
          return b;
        }),
      );
      const width = (row: PixelText[]) => row.reduce((w, b) => w + b.width, 0) + MENU_GAP * (row.length - 1);
      const half = Math.ceil(made[0].length / 2);
      const laid = made.length === 1 && width(made[0]) > GAME_WIDTH - MENU_GAP * 2 ? [made[0].slice(0, half), made[0].slice(half)] : made;
      laid.forEach((row, r) => {
        let x = GAME_WIDTH / 2 - width(row) / 2;
        for (const b of row) {
          b.setPosition(x + b.width / 2, laid.length === 1 ? MENU_Y : MENU_ROWS_Y[r]);
          x += b.width + MENU_GAP;
        }
        this.buttons.push(...row);
      });
    };
    const offInput = onInputChange(() => setButtons(shownRows));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, offInput);

    // HARD MODE opens once the save has felled the FLAME DRAKE (the true end)
    const canPlus = () => readSaveSummary()?.quest.volcanoBoss === true;

    const showMenu = () => {
      mode = "menu";
      renderCards();
      const hasSave = GameState.hasSave();
      const damaged = isSaveDamaged();
      blink(!damaged);
      // a pad's A sends Z, which starts as ENTER does
      bindKeyHint(prompt, () => {
        const press = usingPad() ? `PRESS ${keyNames("Z", "title")}` : touch ? "" : "PRESS ENTER";
        if (damaged) return `SLOT ${GameState.saveSlot} IS DAMAGED`;
        return hasSave ? (press ? `${press} TO CONTINUE` : "TAP TO CONTINUE") : press || "TAP TO START";
      }).setColor(damaged ? "#ff5555" : "#ffffff");
      const settingsButton: Button = ["CTRL+O: SETTINGS", () => settings.open()];
      const restore: Button[] = GameState.hasBackup() ? [["U: RESTORE", askRestore]] : [];
      const plus: Button[] = canPlus() ? [["P: HARD MODE", askPlus]] : [];
      const purge: Button[] = damagedCopyKeys().length > 0 ? [["X: DAMAGED", askPurge]] : [];
      if (!hasSave) {
        setButtons([[["N: NEW GAME", newGame], ...restore, ...purge, settingsButton]]);
      } else if (damaged) {
        const slotRow: Button[] = [["N: NEW GAME", newGame], ["D: DELETE", askDelete], ...restore];
        setButtons(purge.length > 0 ? [slotRow, [...purge, settingsButton]] : [[...slotRow, settingsButton]]);
      } else {
        setButtons([
          [["C: CONTINUE", () => start(true)], ...plus, ...restore, ...purge],
          [["N: NEW GAME", newGame], ["D: DELETE", askDelete], settingsButton],
        ]);
      }
    };

    // back to the menu with why nothing happened in the prompt line; the
    // longest, "STORAGE FULL - SLOT 3 KEPT", is 26 x 32 = 832px (x 224..1056)
    const refuse = (why: string) => {
      showMenu();
      Sfx.error();
      prompt.setText(why).setColor("#ff5555");
      blink(false);
    };
    const storageFull = () => refuse(`STORAGE FULL - SLOT ${GameState.saveSlot} KEPT`);

    // ENTER, Z, SPACE and taps off the buttons: continue the slot, or start
    // fresh in an empty one; a damaged slot can only be started over (N)
    const enter = () => {
      if (isSaveDamaged()) {
        Sfx.error();
        return;
      }
      start(GameState.hasSave());
    };

    const confirm = (next: Mode, question: string, yesLabel: string) => {
      mode = next;
      Sfx.error();
      // Y/N, or the pad's Y and B (any button but Y backs out)
      bindKeyHint(prompt, () => `${question}? ${usingPad() ? keyNames("Y/ESC", "title") : "Y/N"}`).setColor("#ff5555");
      blink(false);
      setButtons([
        [
          [yesLabel, yes],
          ["N: CANCEL", showMenu],
        ],
      ]);
    };

    // the questions name the slot they act on, but HARD MODE's says what it
    // does as well, for a first-timer; the longest,
    // "KEEP YOUR HERO, TOUGHER FOES? Y/N", is 33 x 32 = 1056px (x 112..1168)
    const askDelete = () => confirm("confirmDelete", `DELETE SLOT ${GameState.saveSlot}`, "Y: DELETE");
    // the replay rewrites the save (quests, chests, half the gold), so it gets
    // the same Y/N as the other two
    const askPlus = () => confirm("confirmPlus", "KEEP YOUR HERO, TOUGHER FOES", "Y: HARD MODE");
    // names what comes back: "RESTORE TWELVECHARSX LV30? Y/N" is 30 x 32 =
    // 960px (x 160..1120). It swaps, so the save it replaces becomes the
    // backup and U again puts it back.
    const askRestore = () => {
      const prev = readBackupSummary();
      confirm("confirmRestore", `RESTORE ${prev ? `${prev.name} LV${prev.level}` : "BACKUP"}`, "Y: RESTORE");
    };
    // "OLD" so it isn't read as the save in the slot now; "DELETE 12 OLD
    // DAMAGED COPIES? Y/N" is 33 x 32 = 1056px (x 112..1168)
    const askPurge = () => {
      const n = damagedCopyKeys().length;
      confirm("confirmPurge", n > 1 ? `DELETE ${n} OLD DAMAGED COPIES` : "DELETE THE OLD DAMAGED COPY", "Y: DELETE");
    };

    // starting over empties the slot on the spot (start() retires the save to
    // the slot's backup), so it gets the same Y/N as DELETE; with no save
    // there is nothing to lose and it starts straight away
    const newGame = () => {
      if (GameState.hasSave()) confirm("confirmNew", `OVERWRITE SLOT ${GameState.saveSlot}`, "Y: NEW GAME");
      else start(false);
    };

    const yes = () => {
      if (mode === "confirmDelete") {
        // kept as the slot's backup, so a mistaken DELETE is one U away
        if (GameState.retireSave()) showMenu();
        else storageFull();
      } else if (mode === "confirmRestore") {
        if (GameState.restoreSave()) {
          Sfx.buy();
          showMenu();
        } else storageFull();
      } else if (mode === "confirmNew") {
        start(false);
      } else if (mode === "confirmPlus") {
        startPlus();
      } else if (mode === "confirmPurge") {
        deleteDamagedCopies();
        showMenu();
      }
    };

    // the title draws in on the picked card, and the town opens out from the hero
    const leave = () => {
      this.started = true;
      this.cameras.main.fadeOut(LEAVE_MS, 0, 0, 0);
      const card = { x: cardX(GameState.saveSlot), y: CARD_Y };
      cardFx.go();
      wipeOut(this, card, LEAVE_MS, true);
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
        wipeInNext(this);
        this.scene.start("Town", {});
      });
    };

    // Saved straight away, so quitting before the first autosave can't drop
    // the player back into the cleared run with the replay half-applied.
    // The cleared run is kept as the slot's backup first; if that, the load or
    // the save is refused, the slot is left as it was and the title says so.
    const startPlus = () => {
      if (this.started) return;
      if (!GameState.load()) return refuse(`SLOT ${GameState.saveSlot} CAN'T LOAD`);
      GameState.beginNewGamePlus();
      bakeHero(this, GameState.heroLook);
      if (!GameState.backupSave() || !GameState.save()) return storageFull();
      Sfx.buy();
      leave();
    };

    const start = (continueGame: boolean) => {
      if (this.started) return;
      if (continueGame) {
        // a save that parses but still won't load stays put, untouched
        if (!GameState.load()) return refuse(`SLOT ${GameState.saveSlot} CAN'T LOAD`);
        bakeHero(this, GameState.heroLook);
        this.started = true;
        Sfx.buy();
        // resume in the monster-free town center (PLAYER_SPAWN fallback)
        // instead of wherever the save happened, which can be mid-grass
        // next to a roamer and trigger an instant battle
        GameState.pos = undefined;
        // {} rather than nothing: Phaser keeps the last start()'s data when the
        // next passes none, and a stale { fromDungeon } from before the quit
        // would spawn the hero at that exit instead (the other two starts too)
        cardFx.go();
        // no fade before it: the town is there as soon as ever, seen through
        // the title's picture as it opens
        wipeInNext(this, pictureOf(this), THROUGH_MS);
        this.scene.start("Town", {});
        return;
      }
      GameState.reset();
      // the name in the game's own panel (ui/NameEntry.ts), then the look;
      // backing out of either leaves the slot as it was
      nameEntry.open((name) => {
        if (name === null) return showMenu();
        GameState.player.name = name;
        picker.open(GameState.heroLook, (look) => {
          if (look === null) return showMenu();
          GameState.heroLook = look;
          bakeHero(this, look);
          // the old save becomes the slot's backup (U: RESTORE brings it back)
          if (!GameState.retireSave()) return storageFull();
          leave();
        });
      });
    };

    this.input.keyboard!.on("keydown", (e: KeyboardEvent) => {
      // holding :q's q through the world's save-and-quit would land repeat q
      // events here and delete the save that was just written
      if (e.repeat) return;
      // the game is starting (its 400ms fade): U then Y here restored the
      // save just set aside, for the new game's first save to overwrite
      if (this.started) return;
      Sfx.ensure();
      if (settings.isActive() || picker.isActive() || nameEntry.isActive()) return;
      // by keyCode: under a Korean input source e.key is "ㅛ" for Y, and a
      // Y/N's YES backed out
      const key = keyLetter(e);
      // Cmd and Alt chords are the browser's (Cmd+D, its bookmark, asked to
      // delete the save), and CTRL is M's and O's chord alone
      if (e.metaKey || e.altKey || (e.ctrlKey && key !== "m" && key !== "o")) return;
      // as in the field and in battle; before the Y/N check so it doesn't back out
      if (key === "m" && e.ctrlKey) {
        showToast(this, Sfx.toggleMuted() ? "SOUND: OFF" : "SOUND: ON");
        return;
      }
      if (mode !== "menu") {
        // Y confirms; any other key backs out, as DELETE always has
        if (key === "y") yes();
        else showMenu();
        return;
      }
      // the slot picker: LEFT/RIGHT or H/L step through (wrapping), 1-3 jump
      if (key === "arrowleft" || key === "h" || key === "arrowright" || key === "l") {
        const step = key === "arrowleft" || key === "h" ? -1 : 1;
        pickSlot(((GameState.saveSlot - 1 + step + SAVE_SLOTS) % SAVE_SLOTS) + 1);
      } else if (/^[1-9]$/.test(key) && Number(key) <= SAVE_SLOTS) {
        pickSlot(Number(key));
      } else if (e.key === "Enter" || key === "z" || e.key === " ") {
        enter();
      } else if (key === "n") {
        newGame();
      } else if (key === "c" && GameState.hasSave() && !isSaveDamaged()) {
        start(true);
      } else if (key === "d" && GameState.hasSave()) {
        askDelete();
      } else if (key === "u" && GameState.hasBackup()) {
        askRestore();
      } else if (key === "p" && canPlus()) {
        askPlus();
      } else if (key === "x" && damagedCopyKeys().length > 0) {
        askPurge();
      } else if (key === "o" && e.ctrlKey) {
        // the settings are CTRL+O, as in the field; a bare O does nothing
        settings.open();
      }
    });
    // A tap off the buttons is ENTER, as it always was: continue the save, or
    // start fresh when there is none. During a Y/N it backs out instead.
    this.input.on("pointerdown", (_pointer: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => {
      Sfx.ensure();
      if (settings.isActive() || picker.isActive() || nameEntry.isActive() || over.length > 0 || this.started) return;
      if (mode !== "menu") showMenu();
      else enter();
    });

    showMenu();
  }

  // SettingsUI closes via a queued flag processed in update(); without this
  // override the panel would open on CTRL+O and never close again.
  update(): void {
    this.settingsUI?.update();
    this.nameEntry?.update();
    this.lookPicker?.update();
  }
}
