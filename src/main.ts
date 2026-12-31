// Press Start 2P from the bundle, not a font CDN: offline, behind a firewall
// or when the CDN's name won't resolve, every layout measured as one glyph =
// 1em (AGENTS.md) fell apart in the fallback font. Latin only: the game draws
// ASCII and the em dash. A ★ is in none of its subsets (it fell back to
// another font), so the panels mark earned and done rows with "*" instead.
// Departure Mono, the long-text font (bodyStyle), is bundled the same way.
import "@fontsource/press-start-2p/latin-400.css";
import "./assets/fonts/departure-mono.css";
import Phaser from "phaser";
import { Sfx } from "./audio";
import { GAME_HEIGHT, GAME_WIDTH } from "./config";
import { GameState } from "./gameState";
import { installKeyboardQueueFix } from "./keyboardQueueFix";
import { loadMapOverride } from "./levels";
import { setToastLook } from "./pixelart";
import { installRenderTextureLeakFix } from "./renderTextureLeakFix";
import { AbyssScene } from "./scenes/AbyssScene";
import { BattleScene } from "./scenes/BattleScene";
import { BootScene } from "./scenes/BootScene";
import { DungeonScene } from "./scenes/DungeonScene";
import { EndingScene } from "./scenes/EndingScene";
import { ForestScene } from "./scenes/ForestScene";
import { SnowScene } from "./scenes/SnowScene";
import { TitleScene } from "./scenes/TitleScene";
import { TownScene } from "./scenes/TownScene";
import { VolcanoScene } from "./scenes/VolcanoScene";
import { startGamepad } from "./ui/Gamepad";
import { isTouchDevice } from "./ui/TouchControls";
import { ToastLook } from "./ui/toastFx";

document.addEventListener("visibilitychange", () => {
  if (document.hidden) Sfx.suspendBgmForHiddenTab();
  else Sfx.resumeBgmFromHiddenTab();
});

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  backgroundColor: "#0b0b2b",
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  pixelArt: true,
  roundPixels: true,
  physics: {
    default: "arcade",
    arcade: {
      gravity: { x: 0, y: 0 },
      debug: false,
    },
  },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    // the display steps down to a multiple of the 320x180 art, so every art
    // pixel is a whole number of CSS pixels: a MacBook (DPR 2) shows the game
    // at exactly 2 device pixels per game pixel rather than 2.19, where the
    // same glyph stroke came out 16, 17 or 18 device pixels wide. It costs at
    // most one step of size (91% of the width there). Not on a touch screen:
    // a phone held sideways is 304..355 CSS px tall under its address bar, so
    // the step below 360 is 180, a quarter of the game, every glyph 0.6..1.1mm
    // (an iPhone's Safari at 844x340 drew 320x180 where it had room for
    // 604x340). Unsnapped, a game pixel is 1.27..1.42 device pixels there, so
    // a 2px dot is 2 or 3 of them by turns: 0.06mm at 416..460ppi, about the
    // angle the MacBook's 2.19 mixed (seen zoomed in), taken for twice the
    // size; a whole-device-pixel snap is smaller still (AGENTS.md). Read once,
    // as every scene reads isTouchDevice() once.
    snap: isTouchDevice() ? undefined : { width: 320, height: 180 },
  },
  // three touches at once (the mouse has its own pointer besides): the d-pad
  // held while Z is tapped, and one to spare (TouchControls). Set here once;
  // each scene used to add two more as it built its buttons, up to the cap
  input: { activePointers: 3 },
  // every sound is Sfx's (audio.ts), synthesized on its own AudioContext;
  // Phaser's SoundManager went unused but still opened a second context and
  // kept it running from the first key on
  audio: { noAudio: true },
  scene: [BootScene, TitleScene, TownScene, DungeonScene, ForestScene, SnowScene, VolcanoScene, AbyssScene, BattleScene, EndingScene],
};

// The glyph atlases (pixelText.ts) are read off the webfonts as Boot runs,
// in whatever font the canvas has by then. The @font-faces above only fetch
// their files when asked, so ask, and wait for both (bounded, so a slow
// first load can't stall the game forever) before booting Phaser, so the
// title screen never shows the fallback font; one that comes in later has
// the atlases drawn again.
const fontReady = Promise.all([document.fonts.load('16px "Press Start 2P"'), document.fonts.load('22px "Departure Mono"')]).catch(
  () => undefined,
);
const timeout = new Promise((resolve) => setTimeout(resolve, 2000));
Promise.race([fontReady, timeout]).finally(() => {
  GameState.loadSettings();
  loadMapOverride();
  installKeyboardQueueFix();
  installRenderTextureLeakFix();
  setToastLook((scene) => new ToastLook(scene));
  const game = new Phaser.Game(config);
  startGamepad(game);
});
