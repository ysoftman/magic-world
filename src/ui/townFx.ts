import Phaser from "phaser";
import { warmWork } from "../fx";
import { Air, TownLayers } from "./townAir";
import { type Building, TownBuildings, TownForge } from "./townBuildings";
import { bakeTownFx } from "./townFxArt";
import { type TownLamp, TownLights } from "./townLights";
import { paneOf, partsOf, stillTexture } from "./townParts";
import type { Rect } from "./Villagers";

// The town's own effects, on top of the air every field has (Ambient.ts): what
// makes it a place people live in. Each part of it is a file: the lights
// (townLights.ts), the buildings and the forge (townBuildings.ts, their moving
// parts cut from their drawings in townParts.ts), over the layers, the wind
// and the motes they share (townAir.ts) and one painted sheet (townFxArt.ts).
//
// They read where things stand as they go, not once, so the map editor moving
// a landmark takes its effects with it.

// how often what is lit, in view and where is looked at again; what moves, moves every frame
const LOOK_MS = 120;
// the day's own (the weather, the season) seldomer still
const DAY_MS = 2000;
// under a signpost's board, right of its post
const SIGN_HOOK = { dx: 20, dy: 14 };

export interface TownFxOptions {
  /** the fixed name tags' boxes, which smoke goes faint behind */
  labels: readonly Rect[];
  buildings: readonly Building[];
  lamps: readonly TownLamp[];
  /** the signposts, each to hang a lantern on */
  signs: ReadonlyArray<{ x: number; y: number }>;
  forge: ConstructorParameters<typeof TownForge>[1];
}

// the towns (their buildings' drawings) whose pictures are baked: those go up at once
const baked = new Set<string>();

export class TownFx {
  private readonly scene: Phaser.Scene;
  private readonly air = new Air();
  private layers!: TownLayers;
  private lights!: TownLights;
  private readonly lamps: TownLamp[];
  private parts: Array<{ look(air: Air): void; step(air: Air): void }> = [];
  private lookIn = 0;
  private dayIn = DAY_MS;

  constructor(scene: Phaser.Scene, o: TownFxOptions) {
    this.scene = scene;
    this.lamps = [...o.lamps, ...o.signs.map((sign): TownLamp => ({ kind: "sign", at: () => sign, ...SIGN_HOOK }))];
    const town = o.buildings.map((b) => b.key()).join();
    if (baked.has(town)) {
      this.build(o);
      return;
    }
    // the first time in the frames after the way in, not in it: 14ms, 77 on a slow phone
    const done = (): void => {
      baked.add(town);
      this.build(o);
    };
    warmWork(scene, this.bake(o), done, true);
  }

  private *bake(o: TownFxOptions): Generator<void, void> {
    yield* bakeTownFx(this.scene);
    for (const { key } of o.buildings) {
      stillTexture(this.scene, key());
      yield;
      partsOf(this.scene, key());
      yield;
    }
    for (const { kind, key, dx, dy } of this.lamps) {
      if (key && (kind === "window" || kind === "lantern")) paneOf(this.scene, key(), { dx, dy }, kind);
      yield;
    }
  }

  private build(o: TownFxOptions): void {
    const { scene, air } = this;
    this.layers = new TownLayers(scene);
    air.look();
    air.step(scene, 0);
    this.lights = new TownLights(scene, this.layers);
    for (const lamp of this.lamps) this.lights.add(lamp, air);
    this.parts = [this.lights, new TownBuildings(scene, this.layers, o.buildings, o.labels), new TownForge(this.layers, o.forge)];
    // its own update, after the scene's: the camera and everyone have moved by then
    const tick = (_time: number, delta: number): void => this.update(delta);
    scene.events.on(Phaser.Scenes.Events.POST_UPDATE, tick);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.events.off(Phaser.Scenes.Events.POST_UPDATE, tick));
    this.update(0);
  }

  /** A lamp put up since (the FEATHER BEDS' dormer). */
  addLamp(lamp: TownLamp): void {
    this.lamps.push(lamp);
    this.lights?.add(lamp, this.air);
  }

  private update(delta: number): void {
    const { air } = this;
    air.step(this.scene, delta);
    this.dayIn -= delta;
    if (this.dayIn <= 0) {
      this.dayIn = DAY_MS;
      air.look();
    }
    this.lookIn -= delta;
    if (this.lookIn <= 0) {
      this.lookIn = LOOK_MS;
      for (const part of this.parts) part.look(air);
    }
    for (const part of this.parts) part.step(air);
  }
}
