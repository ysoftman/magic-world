import Phaser from "phaser";

// Phaser 4.2.1's quad batches (Image, Sprite, BitmapText ...) draw with one
// shader program for each number of textures a batch binds, 1 up to the
// renderer's maxTextures (16 on a desktop GPU), and build each the first time
// a batch binds that many: BatchHandlerQuad.run -> finalizeTextureCount ->
// ProgramManager.getCurrentProgramSuite, compiled and linked then and there
// (BatchHandlerQuad.js 362, 619; ProgramManager.js 128), as the game config
// leaves skipUnreadyShaders off. So the maps paid for them as they were first
// seen, on frames that were already their longest: a new game's town 5-6 of
// them (18-23ms), the forest 2, the volcano 1, the cave 0-2, the town's first
// night 1, 2-9ms each and once 106ms (headless, ANGLE Metal). The tile-sprite
// batch's program is left to its first use (2-3ms, the town's first frame):
// its additions follow each tile sprite's frame options (clampFrame,
// wrapFrame), which only a drawn tile sprite sets.
//
// Here the title builds them first, one a frame (one already built costs its
// frame nothing), so a slow link never stalls the title's input either. A
// game started before they're done builds the rest as before. On a Phaser
// upgrade, check that this is still needed and still reaches them: after a
// few seconds on the title, walk the maps and see that
// renderer.shaderProgramFactory.programs gains no STANDARD_..TexCount key.

interface ProgramManager {
  getCurrentProgramSuite(): unknown;
}
interface BatchNode {
  programManager?: ProgramManager;
  maxTexturesPerBatch?: number;
  finalizeTextureCount?(count: number): void;
}
interface RenderNodes {
  getNode(name: string): unknown;
  currentBatchNode?: unknown;
}

let warmed = false;

/**
 * Builds the quad batch's shader programs on `scene` (the title) one a frame,
 * until done or the scene shuts down (the next title picks up where it was).
 * Does nothing on the canvas renderer, once done, or when the node isn't
 * shaped as 4.2.1's.
 */
export function warmBatchShaders(scene: Phaser.Scene): void {
  if (warmed) return;
  const nodes = (scene.game.renderer as unknown as { renderNodes?: RenderNodes }).renderNodes;
  if (!nodes || typeof nodes.getNode !== "function") return;
  const quad = nodes.getNode("BatchHandlerQuad") as BatchNode | null;
  const programs = quad?.programManager;
  if (!quad || !programs || typeof quad.finalizeTextureCount !== "function") return;
  // a batch's run() sets its own count again before each draw (finalizeTextureCount), so the last one here doesn't stay
  const steps: Array<() => void> = [];
  for (let n = 1; n <= (quad.maxTexturesPerBatch ?? 1); n++)
    steps.push(() => {
      quad.finalizeTextureCount?.(n);
      programs.getCurrentProgramSuite();
    });
  const step = (): void => {
    // in update there's no batch open; if one ever is, its state is left alone
    if (nodes.currentBatchNode) return;
    steps.shift()?.();
    if (steps.length > 0) return;
    warmed = true;
    off();
  };
  const off = (): void => {
    scene.events.off(Phaser.Scenes.Events.UPDATE, step);
  };
  scene.events.on(Phaser.Scenes.Events.UPDATE, step);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, off);
}
