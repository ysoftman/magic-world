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
// from the cue's foot to the tag's top, and to the hero's head when the cue
// has to stand over it
const CUE_GAP = 6;
// A tag the hero stands under steps back to this, so the hero reads through
// it (the touch buttons' 0.2, TAG_UNDER_BUTTON_ALPHA, is for a tag that has
// to give way to a glyph; this one still names the spot the hero is at)
const TAG_OVER_HERO_ALPHA = 0.35;
// The hero's picture is a 64px frame round its middle (art/hero.ts): its
// head's top 2px under the frame's, its body 44px wide. That box, not the
// frame, is what a tag or the cue must keep off.
const HERO_INSET_X = 10;
const HERO_INSET_TOP = 2;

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
 *
 * Both stand over the hero (10): a step north of any of the four, the tag
 * lay across the hero's body, and by a nest or the PEDDLER (their tags lower)
 * the cue sat on its face too. The tag steps back to TAG_OVER_HERO_ALPHA
 * while its box meets the hero's, and the cue goes up over the hero's head
 * while its own place would meet it. The tag's alpha is set at the frame's
 * UPDATE, before every POST_UPDATE, so whilePanelUp's hiding and dimming
 * (POST_UPDATE, from that alpha) go on top of it whatever order the two
 * were built in. `at` and the tag's place are read each frame: the PEDDLER
 * walks about with his (npcWalk.ts), and the cue goes with it.
 */
export function addReachCue(
  scene: Phaser.Scene,
  tag: PixelText,
  at: { x: number; y: number },
  hero: Phaser.GameObjects.Sprite,
  reach: number,
  blocked: () => boolean = () => false,
): PixelText {
  // where the tag was last seen: the cue's own place is worked out again only
  // when it has moved, so over a stone, or a PEDDLER who stands, a frame costs
  // two comparisons
  let [tagX, tagY] = [tag.x, tag.y];
  let cueY = tag.getBounds().y - CUE_GAP;
  const cue = scene.add
    .pixelText(tagX, cueY, "Z", retroStyle(CUE_SIZE, CUE_COLOR))
    .setOrigin(0.5, 1)
    .setStroke("#1a1028", 4)
    .setDepth(tag.depth)
    .setVisible(false);
  // the cue's own place, where it stands unless the hero is in it
  const home = cue.getBounds();
  const follow = (): void => {
    if (tag.x === tagX && tag.y === tagY) return;
    [tagX, tagY] = [tag.x, tag.y];
    cueY = tag.getBounds(home).y - CUE_GAP;
    cue.setPosition(tagX, cueY).getBounds(home);
  };
  const body = new Phaser.Geom.Rectangle();
  const box = new Phaser.Geom.Rectangle();
  const heroBox = (): Phaser.Geom.Rectangle => {
    hero.getBounds(body);
    return body.setTo(body.x + HERO_INSET_X, body.y + HERO_INSET_TOP, body.width - 2 * HERO_INSET_X, body.height - HERO_INSET_TOP);
  };
  const onFrame = (): void => {
    tag.setAlpha(meets(heroBox(), tag.getBounds(box)) ? TAG_OVER_HERO_ALPHA : 1);
  };
  const onUpdate = (): void => {
    const near = Math.hypot(at.x - hero.x, at.y - hero.y) <= reach;
    cue.setVisible(near && !blocked() && !justBackFromFight(scene));
    follow();
    const head = heroBox();
    cue.setY(meets(head, home) ? head.y - CUE_GAP : cueY);
  };
  scene.events.on(Phaser.Scenes.Events.UPDATE, onFrame);
  scene.events.on(Phaser.Scenes.Events.POST_UPDATE, onUpdate);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    scene.events.off(Phaser.Scenes.Events.UPDATE, onFrame);
    scene.events.off(Phaser.Scenes.Events.POST_UPDATE, onUpdate);
  });
  return cue;
}

// the two boxes share some area (Phaser's RectangleToRectangle counts a
// shared edge, and a tag's stroke edge just touched the hero's beside a stone)
const meets = (a: Phaser.Geom.Rectangle, b: Phaser.Geom.Rectangle): boolean =>
  a.x < b.right && b.x < a.right && a.y < b.bottom && b.y < a.bottom;
