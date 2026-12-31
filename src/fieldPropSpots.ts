// Where the drawn logs, stumps, bushes, ferns and drifts of the open fields
// lie (sceneryField.ts lays them). Without Phaser, so that
// tests/unit/fieldProps holds every spot to the rules below.
//
// What one bumps into takes the place of trees inside the map: a cell already
// blocked, and still a tree to the map file, the minimap and whatever walks.
// The rest lies on open ground and stops nobody: two cells off every point
// (the way in, chests, the shrine, the stall, the seal and its plates, the
// nest, star shards, whoever is talked to) and so off their tags, 24px clear
// of the monster zones and a cell off tall grass, which a tuft beside it
// would seem more of. Tufts and ferns are kept by trees, reeds by water, and
// in the town all of it off the flowers (TownScene.ts MEADOW_DECOR).

export type FieldRegion = "town" | "forest" | "snow";

/** What takes the place of trees, by how many of them side by side. */
export const TREES_FOR = { log: 2, stump: 1, bush: 1, hedge: 1, rock: 1 } as const;
export type SolidKind = keyof typeof TREES_FOR;
export type LooseKind = "mushrooms" | "fern" | "tuft" | "reeds" | "drift";

/** A kind and its cell, the left one for a log. */
export type FieldProp = readonly [SolidKind | LooseKind, number, number];

export const isSolid = (kind: SolidKind | LooseKind): kind is SolidKind => kind in TREES_FOR;

export const FIELD_PROPS: Readonly<Record<FieldRegion, readonly FieldProp[]>> = {
  town: [
    ["bush", 12, 2],
    ["stump", 22, 1],
    ["bush", 24, 5],
    ["stump", 6, 7],
    ["bush", 1, 10],
    ["hedge", 21, 15],
    ["reeds", 4, 12],
    ["reeds", 8, 12],
    ["mushrooms", 7, 7],
    ["tuft", 2, 8],
    ["tuft", 23, 5],
    ["tuft", 21, 7],
    ["tuft", 6, 12],
    ["tuft", 17, 13],
    ["tuft", 21, 14],
  ],
  forest: [
    ["log", 11, 9],
    ["stump", 2, 10],
    ["bush", 15, 11],
    ["log", 9, 14],
    ["bush", 9, 13],
    ["stump", 16, 14],
    ["hedge", 17, 4],
    ["hedge", 7, 4],
    ["bush", 3, 13],
    ["stump", 12, 6],
    ["fern", 10, 11],
    ["fern", 7, 5],
    ["fern", 11, 14],
    ["fern", 18, 2],
    ["fern", 1, 15],
    ["fern", 23, 6],
    ["fern", 15, 3],
    ["mushrooms", 12, 8],
    ["mushrooms", 10, 13],
    ["mushrooms", 14, 16],
    ["mushrooms", 6, 3],
    ["mushrooms", 3, 10],
    ["tuft", 11, 5],
    ["tuft", 18, 4],
    ["tuft", 13, 10],
    ["tuft", 4, 16],
    ["tuft", 18, 7],
    ["reeds", 3, 5],
    ["reeds", 22, 13],
    ["reeds", 18, 14],
  ],
  snow: [
    ["rock", 7, 2],
    ["rock", 21, 8],
    ["bush", 10, 6],
    ["bush", 12, 10],
    ["log", 16, 3],
    ["stump", 14, 14],
    ["hedge", 22, 3],
    ["drift", 6, 1],
    ["drift", 5, 4],
    ["drift", 22, 14],
    ["drift", 15, 5],
    ["drift", 9, 6],
    ["drift", 22, 9],
    ["drift", 1, 12],
    ["drift", 15, 12],
    ["tuft", 9, 1],
    ["tuft", 8, 2],
    ["tuft", 15, 3],
    ["tuft", 1, 5],
    ["tuft", 18, 11],
    ["tuft", 3, 10],
    ["tuft", 22, 13],
    ["tuft", 2, 14],
  ],
};
