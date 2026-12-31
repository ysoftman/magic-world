import Phaser from "phaser";

type RenderWebGL = (
  renderer: Phaser.Renderer.WebGL.WebGLRenderer,
  src: Phaser.GameObjects.GameObject,
  drawingContext: Phaser.Renderer.WebGL.DrawingContext,
  parentMatrix?: Phaser.GameObjects.Components.TransformMatrix,
) => void;
const imageRender = (Phaser.GameObjects.Image.prototype as unknown as { renderWebGL: RenderWebGL }).renderWebGL;

/**
 * An image drawn through a matrix of the map's own (`lay`), the one way an
 * Image takes a skew: it is drawn as a child of it, so `lay` moves the point
 * the image alone would have drawn there. A shadow laid over the ground and a
 * picture upside down in the water are both a walker's own frame drawn so
 * (ui/shadeFx.ts, ui/waterFx.ts).
 */
export class LaidImage extends Phaser.GameObjects.Image {
  readonly lay = new Phaser.GameObjects.Components.TransformMatrix();

  // a render step, called without `this`: `src` is the image
  renderWebGL(
    renderer: Phaser.Renderer.WebGL.WebGLRenderer,
    src: Phaser.GameObjects.GameObject,
    drawingContext: Phaser.Renderer.WebGL.DrawingContext,
  ): void {
    imageRender(renderer, src, drawingContext, (src as LaidImage).lay);
  }
}
