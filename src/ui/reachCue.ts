import Phaser from "phaser";
import { retroStyle } from "../pixelart";
import type { PixelText } from "../pixelText";
import { justBackFromFight } from "../sceneCommon";

// The key's glyph over the tag: retroStyle(6), 24px, an even size (its pixels
// whole, AGENTS.md "글자 대비와 뒷판") and a step over the tags' 5, so it reads
// as the key to press and still reads on a phone, where the game is drawn at
// about half size. The TOWN sign's yellow and the map tags' outline.
const CUE_SIZE = 6;
const CUE_COLOR = "#ffd166";
// from the cue's foot to the tag's top
const CUE_GAP = 6;

/**
 * A "Z" over a field spot's tag (a shrine's, a seal's, a nest's, the
 * PEDDLER's) while a Z would start its talk: the hero within `reach` px
 * (centre to centre, the spot's own radius) of `at`, nothing `blocked()`
 * (a panel, the scene leaving), and not in the grace after a fight's return
 * (sceneCommon justBackFromFight), when the spot's Z does nothing. The four
 * answer Z in every state (a spent shrine or nest, a fallen keeper, a sold-out
 * PEDDLER all say so), so their state never hides it. Nothing on the screen
 * said Z: the stone and the mound are solid, and walking into one does nothing.
 *
 * At the tags' depth (11) and a map tag itself (scrollFactor 1), so the
 * scene's whilePanelUp takes it with the rest: out while a panel or a talk is
 * up, dimmed under a toast's line or a touch button. That sets alpha, so this
 * shows and hides it by `visible` alone. Built with the scene and gone with
 * it; the frame's check stops at SHUTDOWN. Registered after the spot's own
 * POST_UPDATE, so a talk its Z opens this frame hides the cue this frame.
 */
export function addReachCue(
  scene: Phaser.Scene,
  tag: PixelText,
  at: { x: number; y: number },
  hero: { x: number; y: number },
  reach: number,
  blocked: () => boolean = () => false,
): PixelText {
  const cue = scene.add
    .pixelText(tag.x, tag.getBounds().y - CUE_GAP, "Z", retroStyle(CUE_SIZE, CUE_COLOR))
    .setOrigin(0.5, 1)
    .setStroke("#1a1028", 4)
    .setDepth(tag.depth)
    .setVisible(false);
  const onUpdate = (): void => {
    const near = Math.hypot(at.x - hero.x, at.y - hero.y) <= reach;
    cue.setVisible(near && !blocked() && !justBackFromFight(scene));
  };
  scene.events.on(Phaser.Scenes.Events.POST_UPDATE, onUpdate);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.events.off(Phaser.Scenes.Events.POST_UPDATE, onUpdate));
  return cue;
}
