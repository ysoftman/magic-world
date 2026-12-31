import Phaser from "phaser";
import { warmWork } from "../fx";
import { Air, TownLayers } from "./townAir";
import { TownBirds } from "./townBirds";
import { type Building, TownBuildings, TownForge } from "./townBuildings";
import { type FolkOptions, TownFolk } from "./townFolk";
import { bakeTownFx } from "./townFxArt";
import { type TownLamp, TownLights } from "./townLights";
import { paneOf, partsOf, stillTexture } from "./townParts";
import { leaningTexture, TownPlants } from "./townPlants";
import { TownFeast, TownPuddles, TownSeason } from "./townSeason";
import { type Roads, TownBoard, TownDraughts, TownPond } from "./townStreet";
import type { Rect } from "./Villagers";

// The town's own effects, on top of the air every field has (Ambient.ts): what
// makes it a place people live in. Each part of it is a file: the lights
// (townLights.ts), the buildings and the forge (townBuildings.ts, their moving
// parts cut from their drawings in townParts.ts), the pond, the roads and the
// board (townStreet.ts), the crops and flowers (townPlants.ts), the people
// (townFolk.ts) and the birds (townBirds.ts), over the layers, the wind and the
// motes they share (townAir.ts) and one painted sheet (townFxArt.ts).
//
// They read where things stand as they go, not once, so the map editor moving
// a landmark takes its effects with it.

// how often what is lit, in view and where is looked at again; what moves, moves every frame
const LOOK_MS = 120;
// the day's own (the weather, the season) seldomer still
const DAY_MS = 2000;
// The parts take turns, half of them a frame: nobody tells 30 pictures a second
// of smoke from 60, and together they were 0.5ms of a slow phone's frame. A
// turn comes no sooner than this, in s, so on a slow frame all of them go.
const TURN = 0.024;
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
  /** the map's tiles, painted over by the map editor as it goes */
  level: readonly (readonly number[])[];
  roads: Roads;
  board: () => { x: number; y: number };
  crops: ReadonlyArray<Phaser.GameObjects.Sprite>;
  flowers: ReadonlyArray<Phaser.GameObjects.Image>;
  folk: FolkOptions;
}

// the towns (their buildings' drawings) whose pictures are baked: those go up at once
const baked = new Set<string>();

export class TownFx {
  private readonly scene: Phaser.Scene;
  private readonly air = new Air();
  private layers!: TownLayers;
  private lights!: TownLights;
  private readonly lamps: TownLamp[];
  private parts: Array<{ look?(air: Air): void; step(air: Air): void; each?(): void }> = [];
  /** s since each half's last turn; the second starts a frame ahead */
  private readonly owed = [0, 0.017];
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
    if (o.flowers.length) leaningTexture(this.scene, "flowers");
  }

  private build(o: TownFxOptions): void {
    const { scene, air } = this;
    this.layers = new TownLayers(scene);
    air.look();
    air.step(scene, 0);
    this.lights = new TownLights(scene, this.layers);
    for (const lamp of this.lamps) this.lights.add(lamp, air);
    const { layers } = this;
    // no bird comes down on a building, a sign or whoever stands by one
    const keepOff = (): Array<{ x: number; y: number }> => [
      ...o.buildings.map((b) => b.at()),
      ...o.signs,
      ...[...o.folk.keepers.values()].map((k) => k.sprite),
      ...o.folk.villagers(),
      o.roads.cave(),
    ];
    this.parts = [
      this.lights,
      new TownBuildings(scene, layers, o.buildings, o.labels),
      new TownForge(layers, o.forge),
      new TownPond(layers, o.level, o.labels),
      new TownDraughts(layers, o.roads, o.labels),
      new TownBoard(layers, o.board),
      new TownPlants(scene, layers, o.crops, o.flowers),
      new TownFolk(layers, o.folk, o.labels),
      new TownBirds(layers, { level: o.level, hero: o.folk.hero, keepOff }, o.labels),
      new TownPuddles(scene, layers, o, o.labels),
      new TownFeast(scene, layers, o, o.labels),
      new TownSeason(scene, layers, o, o.labels),
    ];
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
      for (const part of this.parts) part.look?.(air);
    }
    const { dt } = air;
    for (const half of [0, 1]) {
      this.owed[half] += dt;
      if (this.owed[half] < TURN) continue;
      air.dt = this.owed[half];
      this.owed[half] = 0;
      for (let i = half; i < this.parts.length; i += 2) this.parts[i].step(air);
    }
    for (const part of this.parts) part.each?.();
    this.layers.tidy();
  }
}
