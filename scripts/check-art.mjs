// Guards the pixel grids in src/art/*.ts (baked by BootScene.ts) against the
// two failure modes that are invisible in review but wreck a texture:
//   (a) a ragged row -- makeTexture() sizes on the LONGEST row, so one wrong row
//       widens the whole texture and shifts every row under it (the BAT_TILE bug)
//   (b) a character with no palette entry -- drawRows() silently skips it, so the
//       pixel comes out transparent (the ICE_GOLEM_TILE 'D' bug)
// TRANSPARENT ('.') is exempt from (b) on purpose: sprites and the transition
// overlays rely on it being absent from every palette. Any OTHER unmapped
// character is a bug, so the exemption is one specific character, not a mode.
// Also checks the water A/B frames stay phase-locked, and that each baked
// tileset's geometry matches what the scenes read back. The grids bake through
// Scale2x (pixelart.ts), so the last section repeats the checks that Scale2x
// could break on what it actually bakes, with the game's own scale2x().
import { buildRamp, scale2x } from "../src/pixelart.ts";

// every art file read as one source, so a grid in one file and the bake that
// draws it in another still pair up
const artDir = `${import.meta.dir}/../src/art`;
const artFiles = [...new Bun.Glob("*.ts").scanSync(artDir)].sort().map((f) => `${artDir}/${f}`);
const sources = [`${import.meta.dir}/../src/scenes/BootScene.ts`, ...artFiles];
const src = (await Promise.all(sources.map((f) => Bun.file(f).text()))).join("\n");
const TRANSPARENT = ".";
const paletteColoursSafe = (name) => {
  const m = src.match(new RegExp(`const ${name} = \\{([\\s\\S]*?)\\};`));
  return m ? Object.fromEntries([...m[1].matchAll(/(\w+):\s*(0x[0-9a-fA-F]+)/g)].map(([, k, v]) => [k, parseInt(v, 16)])) : null;
};
let fails = 0;
const fail = (msg) => {
  console.log(`FAIL  ${msg}`);
  fails++;
};

// ---- parse every `const NAME = [ "..." , ... ];` grid and every palette ----
// (exported or not: tiles.ts exports what tilesets.ts bakes)
const grids = new Map();
for (const m of src.matchAll(/^(?:export )?const ([A-Z0-9_]+) = \[([\s\S]*?)\];$/gm)) {
  const body = m[2];
  if (!/^[\s"'.\w,]*$/.test(body) || !body.includes('"')) continue;
  grids.set(
    m[1],
    [...body.matchAll(/"([^"]*)"/g)].map((r) => r[1]),
  );
}
// single-line grids such as HERO_TORSO
for (const m of src.matchAll(/^(?:export )?const ([A-Z0-9_]+) = (\["[^\]]*"\]);$/gm)) {
  grids.set(
    m[1],
    [...m[2].matchAll(/"([^"]*)"/g)].map((r) => r[1]),
  );
}
const palettes = new Map();
for (const m of src.matchAll(/^(?:export )?const ([A-Z0-9_]+_PALETTE) = \{([\s\S]*?)\};$/gm)) {
  palettes.set(m[1], new Set([...m[2].matchAll(/(\w+):\s*0x[0-9a-fA-F]+/g)].map((p) => p[1])));
}
console.log(`parsed ${grids.size} grids, ${palettes.size} palettes`);

// ---- (a) uniform row length ----
for (const [name, rows] of grids) {
  const lens = [...new Set(rows.map((r) => r.length))];
  if (lens.length !== 1) {
    const widest = Math.max(...lens);
    fail(
      `${name}: rows are not all the same length (${lens.sort((a, b) => a - b).join("/")}); ` +
        `texture would be ${widest} wide: ` +
        rows
          .map((r, i) => (r.length === widest && lens.length > 1 ? `row ${i}=${r.length}` : null))
          .filter(Boolean)
          .join(", "),
    );
  }
}

// ---- (b) every character has a palette entry ----
// grid -> palette comes from the actual makeTexture/makeTilesetTexture calls, so
// shared grids get checked against every palette they are drawn with.
const usage = new Map(); // grid name -> Set of palette names
const use = (g, p) => {
  if (!grids.has(g)) return fail(`unknown grid ${g} referenced with ${p}`);
  if (!palettes.has(p)) return fail(`unknown palette ${p} referenced with ${g}`);
  if (!usage.has(g)) usage.set(g, new Set());
  usage.get(g).add(p);
};
// `const front = frontWalk[i]` and the others inside the hero loop
const ALIAS = {
  front: ["HERO_LEGS_32", "HERO_STEP_A_32", "HERO_STEP_B_32"],
  back: ["HERO_BACK_LEGS_32", "HERO_BACK_STEP_A_32", "HERO_BACK_STEP_B_32"],
  side: ["HERO_SIDE_STRIDE_A_32", "HERO_SIDE_PASS_A_32", "HERO_SIDE_STRIDE_B_32", "HERO_SIDE_PASS_B_32"],
  sideTorso: ["HERO_TORSO_SIDE_FLY_32", "HERO_TORSO_SIDE_32", "HERO_TORSO_SIDE_FLY_B_32"],
};
const expand = (expr) => {
  const names = [];
  for (const m of expr.matchAll(/\.\.\.(?:flipRows\()?([A-Za-z_][A-Za-z0-9_]*)/g)) names.push(m[1]);
  if (!names.length) {
    const bare = expr.trim().match(/^(?:flipRows\()?([A-Z][A-Z0-9_]*)\)?$/);
    if (bare) names.push(bare[1]);
    else return fail(`cannot resolve rows expression: ${expr.trim()}`) ?? [];
  }
  return names.flatMap((n) => ALIAS[n] ?? [n]);
};
// (an optional last argument is the cell size of a grid drawn as it stands;
// ART_PX marks a 32- or 48-cell grid, 1 the battle's own grid of a fighter
// at twice the cells, 64 or 96 (battleHd.ts), each checked further down; a
// call the formatter wrapped over several lines ends in a trailing comma)
const artPx = [];
const hdPx = [];
for (const m of src.matchAll(
  /makeTexture\(\s*this,\s*[`"]([^`"]*)[`"],\s*(\[[\s\S]*?\]|[A-Za-z_][\w.]*),\s*([A-Z0-9_]+)\s*(?:,\s*([\w.]+)\s*)?,?\s*\)/g,
)) {
  if (m[2].trim().startsWith("[") && m[2].includes('"') && !m[2].includes("...")) continue; // inline literal, e.g. ["dd","dd"]
  for (const g of expand(m[2])) use(g, m[3]);
  if (m[4] === "ART_PX") artPx.push([m[1], m[2], m[3]]);
  if (m[4] === "1") hdPx.push([m[1], m[2], m[3]]);
}
for (const m of src.matchAll(/\{\s*rows:\s*([A-Z0-9_]+),\s*palette:\s*([A-Z0-9_]+)\s*\}/g)) use(m[1], m[2]);

for (const [name, pals] of usage) {
  for (const pal of pals) {
    const allowed = palettes.get(pal);
    const bad = [...new Set(grids.get(name).join(""))].filter((c) => c !== TRANSPARENT && !allowed.has(c));
    if (bad.length) fail(`${name} drawn with ${pal} uses characters not in the palette: ${bad.map((c) => `'${c}'`).join(", ")}`);
  }
}
for (const name of grids.keys()) if (!usage.has(name)) console.log(`note  ${name} is not drawn by any makeTexture call`);

// ---- water frames must be phase-locked ----
for (const suffix of ["", "_2", "_3", "_4"]) {
  const a = grids.get(`WATER_A${suffix}`);
  const b = grids.get(`WATER_B${suffix}`);
  if (!a || !b) {
    fail(`WATER_A${suffix}/WATER_B${suffix} missing`);
    continue;
  }
  const off = a.findIndex((_, i) => b.every((row, y) => row === a[(y + i) % a.length]));
  if (off <= 0) fail(`WATER_B${suffix} is not WATER_A${suffix} at a different phase -- swapping them would jump, not ripple`);
}

// ---- every baked tileset: geometry, and the index contract it promises ----
const PIXEL = 4;
const ART_PX = 2;
const TILE = 64; // addTilesetImage(key, key, TILE, TILE) / the frame size autotile.ts cuts
// keys may carry a skin suffix ("tiles16-snow"); a last ART_PX argument draws
// the grids as they stand at 2px (the 32-cell terrain), else they are 16-cell
// grids at 4px, through Scale2x or kept blocky
const bakes = [...src.matchAll(/makeTilesetTexture\(\s*this,\s*"([a-z0-9-]+)",\s*\[([\s\S]*?)\],\s*(\d+),\s*(?:(ART_PX),\s*)?\)/g)];
if (!bakes.length) fail("found no makeTilesetTexture calls at all");
const baked = new Map();
// grids a tileset draws as they stand, at ART_PX
const asStands = new Set();
for (const [, key, body, size, px] of bakes) {
  const entries = [...body.matchAll(/\{\s*rows:\s*([A-Z0-9_]+),\s*palette:\s*([A-Z0-9_]+)\s*\}/g)].map((m) => m[1]);
  const tileSize = Number(size);
  const cell = px ? ART_PX : PIXEL;
  if (px) for (const name of entries) asStands.add(name);
  baked.set(key, entries);
  console.log(
    `${key}: ${entries.length} tiles x ${tileSize} cells x${cell}px = ${entries.length * tileSize * cell}px wide, ${tileSize * cell}px tall`,
  );
  if (tileSize * cell !== TILE) fail(`${key}: tile pitch ${tileSize * cell}px does not match the ${TILE}px the scenes read`);
  // 2048 is the GL_MAX_TEXTURE_SIZE floor on mobile GPUs; this game ships touch controls
  const width = entries.length * tileSize * cell;
  if (width > 2048) fail(`${key} is ${width}px wide, past the 2048px GL_MAX_TEXTURE_SIZE floor on mobile -- split it`);
  for (const name of entries) {
    const rows = grids.get(name);
    if (!rows) {
      fail(`${key} bakes unknown grid ${name}`);
      continue;
    }
    if (rows.length !== tileSize || rows[0].length !== tileSize)
      fail(`${name} is ${rows[0].length}x${rows.length}, ${key} wants ${tileSize}x${tileSize}`);
  }
}

// tiles16 indices are baked into saved map data
const tiles = baked.get("tiles16");
if (!tiles) fail('no "tiles16" bake found');
else {
  // read whatever sets TILE_VARIANTS declares rather than a list of names, so a
  // set added later is covered without anyone remembering to update this
  const block = src.match(/export const TILE_VARIANTS = \{([\s\S]*?)\} as const;/);
  if (!block) fail("could not find the TILE_VARIANTS export");
  const sets = [...(block?.[1] ?? "").matchAll(/^\s*(\w+): \[([\d, ]+)\],$/gm)].map((m) => [m[1], m[2].split(",").map(Number)]);
  if (!sets.length) fail("TILE_VARIANTS declares no sets");
  const declared = sets.flatMap(([, ids]) => ids);
  const over = declared.filter((i) => i >= tiles.length);
  if (over.length) fail(`TILE_VARIANTS points at tile ${over.join(", ")} but tiles16 only has ${tiles.length}`);
  const dupes = declared.filter((v, i) => declared.indexOf(v) !== i);
  if (dupes.length) fail(`TILE_VARIANTS lists tile ${dupes.join(", ")} twice`);
  // a variation slot holding the same art as another in its set does nothing.
  // Driven off TILE_VARIANTS (index -> the grid tiles16 bakes there) instead of
  // the calm table below, which only lists the terrains that have a contrast cap
  // and so silently skipped the tree set when it was added.
  for (const [label, ids] of sets) {
    const seen = new Map();
    for (const i of ids) {
      const name = tiles[i];
      const key = (grids.get(name) ?? []).join("|");
      if (!name || !key) {
        fail(`TILE_VARIANTS.${label} index ${i} bakes no grid`);
        continue;
      }
      if (seen.has(key))
        fail(`TILE_VARIANTS.${label}: ${name} (index ${i}) is byte-identical to ${seen.get(key)} -- that variation slot does nothing`);
      else seen.set(key, `${name} (index ${i})`);
    }
    console.log(`TILE_VARIANTS.${label}: ${ids.length} distinct tiles at ${ids.join(",")}`);
  }
}

// ---- skins: a palette-swapped bake ("tiles16-snow") must be its base bake ----
// entry for entry -- same grid at every index, only the palettes differ -- or a
// map drawn with the skin shows the wrong tile (or a variation slot repeats).
const skinBase = (key) => key.replace(/-[a-z]+$/, "");
for (const [key, entries] of baked) {
  const base = skinBase(key);
  if (base === key) continue;
  const want = baked.get(base);
  if (!want) {
    fail(`${key} is a skin of "${base}", which is not baked`);
    continue;
  }
  if (entries.length !== want.length) fail(`${key} has ${entries.length} tiles, ${base} has ${want.length} -- indices would not line up`);
  const off = entries.map((name, i) => (name === want[i] ? null : `${i}: ${name} vs ${want[i]}`)).filter(Boolean);
  if (off.length) fail(`${key} bakes different grids than ${base} at ${off.join(", ")}`);
  else console.log(`${key}: same ${entries.length} grids as ${base}, in order`);
}

// ---- transition overlays: mask order, and that each tile draws a boundary ----
// The old check here demanded both transparent and opaque pixels. That was right
// for the additive design and is wrong now: these tiles cover the whole cell so
// the boundary can cut into the base layer, so all 28 are fully opaque.
// What actually matters is that a tile contains BOTH terrain families -- a tile
// filled entirely with grass, or entirely with water, draws no boundary at all
// and would silently erase the base layer's terrain instead of edging it.
// This holds by construction: mask 1..14 means at least one sampled corner is
// base and at least one is "other", and the bilinear field returns exactly those
// corner values, so the noise cannot flip either side past the midpoint.
// (the 32-cell shore carries the open water's d on, the road the path's h)
const FAMILY = {
  shore16: { key: "SHORE", other: "WBhld", grass: "gq" },
  road16: { key: "ROAD", other: "pPSmh", grass: "gq" },
};
for (const key of new Set([...Object.keys(FAMILY), ...[...baked.keys()].filter((k) => FAMILY[skinBase(k)])])) {
  const cfg = FAMILY[skinBase(key)];
  const entries = baked.get(key);
  if (!entries) {
    console.log(`note  no "${key}" bake yet`);
    continue;
  }
  const want = Array.from({ length: 14 }, (_, i) => `${cfg.key}_TILE_${i + 1}`);
  const ordered = entries.join(",") === want.join(",");
  if (!ordered) fail(`${key} is not in corner-mask 1..14 order: ${entries.join(", ")}`);
  for (const name of entries) {
    const rows = grids.get(name);
    if (!rows) continue;
    const flat = rows.join("");
    const t = [...flat].filter((c) => c === TRANSPARENT).length;
    if (t) {
      fail(`${name} has ${t} transparent px -- a placed overlay tile must cover its cell`);
      clear++;
    }
    const hasOther = [...flat].some((c) => cfg.other.includes(c));
    const hasGrass = [...flat].some((c) => cfg.grass.includes(c));
    if (!hasOther || !hasGrass) {
      fail(`${name} holds only ${hasOther ? "water/path" : "grass"} -- it draws no boundary`);
      missing++;
    }
  }
  const cover = entries.map((n) => {
    const flat = grids.get(n).join("");
    return Math.round(([...flat].filter((c) => cfg.other.includes(c)).length / flat.length) * 100);
  });
  console.log(`${key}: ${ordered ? "mask 1..14 order ok" : "ORDER BROKEN"}, opaque, water/path share ${cover.join("/")}%`);
}

// the overlay's grass tones must equal the terrain's, or its fill seams against
// the base tiles it sits next to
// (each skin has its own grass and its own overlay palettes)
for (const [grass, overlays] of [
  ["GRASS_PALETTE", ["SHORE_PALETTE", "ROAD_PALETTE"]],
  ["SNOW_GRASS_PALETTE", ["SNOW_SHORE_PALETTE", "SNOW_ROAD_PALETTE"]],
  ["FOREST_GRASS_PALETTE", ["FOREST_SHORE_PALETTE", "FOREST_ROAD_PALETTE"]],
  ["CAVE_GRASS_PALETTE", ["CAVE_SHORE_PALETTE", "CAVE_ROAD_PALETTE"]],
  ["AUTUMN_GRASS_PALETTE", ["AUTUMN_SHORE_PALETTE", "AUTUMN_ROAD_PALETTE"]],
  ["FOREST_AUTUMN_GRASS_PALETTE", ["FOREST_AUTUMN_SHORE_PALETTE", "FOREST_AUTUMN_ROAD_PALETTE"]],
]) {
  const g = paletteColoursSafe(grass);
  for (const pname of overlays) {
    const p = paletteColoursSafe(pname);
    if (!p || !g) continue;
    if (p.g !== g.g) fail(`${pname}.g ${p.g?.toString(16)} != ${grass}.g ${g.g.toString(16)} -- overlay grass would seam`);
    if (p.q !== g.h) fail(`${pname}.q ${p.q?.toString(16)} != ${grass}.h ${g.h.toString(16)} -- overlay grass would seam`);
  }
}

// ---- terrain calm limits ----
// A terrain tile is the floor an actor stands on. Too many non-base cells, or
// too much luminance spread between them, and the background competes with the
// sprites on top of it -- the user's words were "grass and path look busy" and
// then "still tiring". Same metric as the lead's density.mjs (Rec.709 luma,
// share of cells that are not the base character, largest |luma - base luma|)
// so the numbers here can be compared with that report directly.
//
// LUMA SPREAD <= 8 is the real guard; the rest is slack. Three prototypes settled
// this: the calm ones carried MORE marked cells than the noisy original and
// still read as calm, because their spread was ~13 instead of 70. So there is
// deliberately no density cap here -- capping density would have blocked the
// fix. Objects are absent from this table on purpose: they SHOULD have
// contrast, and the tree/monsters/chest/coin were signed off as-is.
// Water is reported but not capped -- its foam is a shape, not scatter.
const CALM_LIMITS = {
  grass: {
    base: "g",
    palette: "GRASS_PALETTE",
    tiles: ["GRASS_TILE", "GRASS_TILE_2", "GRASS_TILE_3", "GRASS_TILE_4"],
    maxNonBasePct: 60,
    maxDarkPct: 30,
    maxLumaSpread: 20,
  },
  path: {
    base: "p",
    palette: "PATH_PALETTE",
    tiles: ["PATH_TILE", "PATH_TILE_2", "PATH_TILE_3", "PATH_TILE_4"],
    maxNonBasePct: 60,
    maxDarkPct: 30,
    maxLumaSpread: 20,
  },
  tall: { base: "g", palette: "TALL_PALETTE", tiles: ["TALL_TILE"], maxNonBasePct: 60, maxDarkPct: 30, maxLumaSpread: 20 },
  soil: { base: "s", palette: "SOIL_PALETTE", tiles: ["SOIL_TILE"], maxNonBasePct: 60, maxDarkPct: 30, maxLumaSpread: 20 },
  water: {
    base: "W",
    palette: "WATER_PALETTE",
    tiles: ["WATER_A", "WATER_A_2", "WATER_A_3", "WATER_A_4"],
    maxNonBasePct: null,
    maxDarkPct: null,
    maxLumaSpread: null,
  },
};
// The skins draw the same terrain grids, so the floor under the actors has to
// stay just as calm in their palettes.
// The autumn skins turn only the grass and the scrub; their paths and water
// are the town's and the forest's own palettes, checked above.
for (const [skin, labels] of [
  ["SNOW", ["grass", "path", "tall", "water"]],
  ["FOREST", ["grass", "path", "tall", "water"]],
  ["CAVE", ["grass", "path", "tall", "water"]],
  ["AUTUMN", ["grass", "tall"]],
  ["FOREST_AUTUMN", ["grass", "tall"]],
]) {
  for (const label of labels) {
    CALM_LIMITS[`${skin.toLowerCase()} ${label}`] = { ...CALM_LIMITS[label], palette: `${skin}_${CALM_LIMITS[label].palette}` };
  }
}
const luma = (c) => 0.2126 * ((c >> 16) & 255) + 0.7152 * ((c >> 8) & 255) + 0.0722 * (c & 255);
const paletteColours = (name) => {
  const m = src.match(new RegExp(`const ${name} = \\{([\\s\\S]*?)\\};`));
  return Object.fromEntries([...m[1].matchAll(/(\w+):\s*(0x[0-9a-fA-F]+)/g)].map(([, k, v]) => [k, parseInt(v, 16)]));
};
console.log("\nterrain calm (share of cells that are not the base char; luma spread vs base):");
for (const [label, cfg] of Object.entries(CALM_LIMITS)) {
  const colours = paletteColours(cfg.palette);
  const baseLuma = luma(colours[cfg.base]);
  let total = 0;
  const perChar = {};
  for (const name of cfg.tiles) {
    const rows = grids.get(name);
    if (!rows) {
      fail(`calm check: no grid ${name}`);
      continue;
    }
    for (const row of rows)
      for (const ch of row) {
        total++;
        if (ch !== cfg.base) perChar[ch] = (perChar[ch] ?? 0) + 1;
      }
  }
  if (!total) continue;
  const pct = (n) => (n / total) * 100;
  const nonBase = pct(Object.values(perChar).reduce((a, b) => a + b, 0));
  const spread = Math.max(0, ...Object.keys(perChar).map((ch) => Math.abs(luma(colours[ch]) - baseLuma)));
  // "dark" = every non-base char darker than the base; scattered dark cells read
  // as grit rather than texture, which is why they get their own limit
  const dark = pct(
    Object.entries(perChar)
      .filter(([ch]) => luma(colours[ch]) < baseLuma)
      .reduce((a, [, n]) => a + n, 0),
  );
  const detail = Object.entries(perChar)
    .sort((a, b) => b[1] - a[1])
    .map(
      ([ch, n]) =>
        `${ch}(${luma(colours[ch]) - baseLuma >= 0 ? "+" : ""}${(luma(colours[ch]) - baseLuma).toFixed(0)}) ${pct(n).toFixed(1)}%`,
    )
    .join("  ");
  const limit = (v, cap, what) => {
    if (cap === null) return `${v.toFixed(1)}`;
    if (v > cap) {
      fail(`${label} ${what} is ${v.toFixed(1)}, over the ${cap} limit -- terrain must stay calm under the sprites`);
      return `${v.toFixed(1)}>${cap}`;
    }
    return `${v.toFixed(1)}<=${cap}`;
  };
  console.log(
    `  ${label.padEnd(12)} non-base ${limit(nonBase, cfg.maxNonBasePct, "non-base share")}%  dark ${limit(dark, cfg.maxDarkPct, "dark-cell share")}%  luma spread ${limit(spread, cfg.maxLumaSpread, "luma spread")}`,
  );
  console.log(`         ${detail}`);
}

// ---- the baked result: what Scale2x makes of the grids ----
// A tileset drawn at ART_PX bakes its grids as they stand. Otherwise the art
// files name the grids that stay blocky (keepBlocky), each file beside its own
// grids; every other grid bakes through Scale2x. A tile bakes with its edges
// clamped.
const blocky = new Set(
  [...src.matchAll(/^\s*keepBlocky\(([\s\S]*?)\);/gm)].flatMap((m) => [...m[1].matchAll(/\b([A-Z][A-Z0-9_]+)\b/g)].map((n) => n[1])),
);
for (const n of blocky) if (!grids.has(n)) fail(`${n} is listed for its bake but is no grid`);
for (const n of asStands) if (blocky.has(n)) fail(`${n} is drawn as it stands at ART_PX and also listed for a 4px bake`);
// a blocky grid is shown at the same 2x cell resolution, so both compare cell for cell
const doubled = (rows) =>
  rows.flatMap((r) => {
    const d = [...r].map((c) => c + c).join("");
    return [d, d];
  });
const bakeTile = (name) => {
  const rows = grids.get(name);
  if (asStands.has(name)) return rows;
  return blocky.has(name) ? doubled(rows) : scale2x(rows, "clamp");
};
// The floors, the water and the lava, and the transitions, must not bend:
// drawn as they stand (or a floor kept blocky). Through Scale2x the ripple
// dashes turned into diagonal streaks and a transition's fill bent away from
// the base tile's beside it.
const floors = [
  ...Object.values(CALM_LIMITS).flatMap((c) => c.tiles),
  ...["", "_2", "_3", "_4"].flatMap((s) => [`WATER_A${s}`, `WATER_B${s}`]),
  "LAVA_A",
  "LAVA_B",
  "ASH_TILE",
  "SCORCH_TILE",
];
for (const n of new Set(floors))
  if (grids.has(n) && !asStands.has(n) && !blocky.has(n)) fail(`${n} would bake through Scale2x -- a floor's pattern would bend`);
for (const key of Object.keys(FAMILY))
  for (const n of baked.get(key) ?? []) if (!asStands.has(n)) fail(`${n} would bake through Scale2x -- its fill would bend`);
console.log(`\nbaked: ${asStands.size} tileset grids drawn as they stand at ART_PX, ${blocky.size} kept blocky, the rest through Scale2x`);

// water A/B: B still A at a phase in what is baked
for (const suffix of ["", "_2", "_3", "_4"]) {
  if (!grids.has(`WATER_A${suffix}`)) continue;
  const a = bakeTile(`WATER_A${suffix}`);
  const b = bakeTile(`WATER_B${suffix}`);
  if (a.findIndex((_, i) => b.every((row, y) => row === a[(y + i) % a.length])) <= 0)
    fail(`baked WATER_B${suffix} is not baked WATER_A${suffix} at a phase -- the ripple would jump`);
}

// transitions: still opaque, still both terrains
for (const [key, cfg] of Object.entries(FAMILY)) {
  for (const name of baked.get(key) ?? []) {
    const flat = bakeTile(name).join("");
    if (flat.includes(TRANSPARENT)) fail(`baked ${name} has transparent px -- Scale2x opened a hole in the overlay`);
    if (![...flat].some((c) => cfg.other.includes(c)) || ![...flat].some((c) => cfg.grass.includes(c)))
      fail(`baked ${name} lost one of its terrains`);
  }
}

// Seams. Every pair of tiles that can sit side by side (the corners they
// share agree; mask bit 0 TL, 1 TR, 2 BL, 3 BR, 1 = water/path; 0 and 15 are
// the base tiles, wholly grass and wholly the other terrain). The boundary
// has to carry on across the seam, so the cells either side of it are counted
// where one is grass and the other not. The generator (scripts/gen-terrain.ts)
// cuts a shared edge alike in both tiles; at most SEAM_MAX cells may disagree,
// where the contour meets the seam between two cells.
const SEAM_MAX = 2;
for (const [key, cfg] of Object.entries(FAMILY)) {
  const names = baked.get(key);
  if (!names?.every((n) => asStands.has(n))) continue;
  const base = { 0: "GRASS_TILE", 15: key === "shore16" ? "WATER_A" : "PATH_TILE" };
  const nameOf = (m) => base[m] ?? names[m - 1];
  const bit = (m, i) => (m >> i) & 1;
  const isOther = (m, c) => (m === 0 ? false : m === 15 ? true : cfg.other.includes(c));
  let worst = 0;
  let pairs = 0;
  for (let a = 0; a < 16; a++)
    for (let b = 0; b < 16; b++) {
      if (base[a] && base[b]) continue;
      const [A, B] = [grids.get(nameOf(a)), grids.get(nameOf(b))];
      const n = A.length;
      const sides = [];
      if (bit(a, 1) === bit(b, 0) && bit(a, 3) === bit(b, 2)) sides.push((i) => [A[i][n - 1], B[i][0]]);
      if (bit(a, 2) === bit(b, 0) && bit(a, 3) === bit(b, 1)) sides.push((i) => [A[n - 1][i], B[0][i]]);
      for (const side of sides) {
        pairs++;
        let d = 0;
        for (let i = 0; i < n; i++) {
          const [ca, cb] = side(i);
          if (isOther(a, ca) !== isOther(b, cb)) d++;
        }
        worst = Math.max(worst, d);
        if (d > SEAM_MAX) fail(`${key}: ${nameOf(a)} beside ${nameOf(b)} breaks the boundary at the seam in ${d} cells (> ${SEAM_MAX})`);
      }
    }
  console.log(`${key}: ${pairs} neighbouring pairs, worst seam ${worst} cells off the boundary (<= ${SEAM_MAX})`);
}

// terrain calm, measured on the baked cells
for (const [label, cfg] of Object.entries(CALM_LIMITS)) {
  if (cfg.maxLumaSpread === null) continue;
  const colours = paletteColours(cfg.palette);
  const baseLuma = luma(colours[cfg.base]);
  const cells = cfg.tiles.flatMap((n) => (grids.has(n) ? bakeTile(n).join("") : "").split(""));
  const off = cells.filter((c) => c !== cfg.base);
  const nonBase = (off.length / cells.length) * 100;
  const dark = (off.filter((c) => luma(colours[c]) < baseLuma).length / cells.length) * 100;
  const spread = Math.max(0, ...off.map((c) => Math.abs(luma(colours[c]) - baseLuma)));
  if (nonBase > cfg.maxNonBasePct || dark > cfg.maxDarkPct || spread > cfg.maxLumaSpread)
    fail(`baked ${label}: non-base ${nonBase.toFixed(1)}% dark ${dark.toFixed(1)}% spread ${spread.toFixed(1)} -- over its calm limits`);
}
console.log("baked terrain stays within its calm limits");

// ---- grids drawn as they stand: square, 32 cells or 48 at ART_PX ----
// (32 cells x 2px is the 64px every other sprite bakes to; the bosses and
// the giant are 48 cells, a 96px texture, src/art/monsters.ts), 64 or 96 at
// 1px, the same textures at twice the cells. One particle is smaller than a
// sprite and named here: the spark (32px), src/art/props.ts.
const SMALL_AT_ART_PX = { spark: 16 };
// A landmark at ART_PX (src/art/landmarks.ts) covers whole map tiles instead,
// 32 cells a tile each way, square or not: a 2x2-tile building is 64x64, the
// farm's 3x2 field 96x64. One grid, no stacking.
const TILE_CELLS = TILE / (PIXEL / 2);
const squareSizes = (bakes, sizes, label, tiles = null, small = {}) => {
  const bySize = new Map(sizes.map((n) => [n, 0]));
  const sizeOf = new Map();
  for (const [key, expr] of bakes) {
    const parts = [...expr.matchAll(/\.\.\.(?:flipRows\()?([A-Za-z_][A-Za-z0-9_]*)/g)].map((m) => ALIAS[m[1]]?.[0] ?? m[1]);
    if (!parts.length) parts.push(expr.trim().replace(/^flipRows\(|\)$/g, ""));
    const size = grids.get(parts[0])?.[0]?.length;
    const rows = grids.get(parts[0])?.length;
    if (tiles && !sizes.includes(size) && parts.length === 1 && size % TILE_CELLS === 0 && rows % TILE_CELLS === 0 && rows > 0) {
      tiles.push(`${key} ${size / TILE_CELLS}x${rows / TILE_CELLS}`);
      continue;
    }
    if (!sizes.includes(size) && small[key] !== size) {
      fail(`${key} is drawn at ${label} but ${parts[0]} is ${size} cells wide, not ${sizes.join(" or ")}`);
      continue;
    }
    const odd = parts.filter((n) => grids.get(n)?.[0]?.length !== size);
    if (odd.length) fail(`${key} stacks grids of different widths: ${odd.join(", ")} is not ${size} cells wide like ${parts[0]}`);
    const tall = parts.reduce((n, name) => n + (grids.get(name)?.length ?? 0), 0);
    if (tall !== size) fail(`${key} stacks its ${size}-cell grid to ${tall} rows, not ${size}`);
    bySize.set(size, bySize.get(size) + 1);
    sizeOf.set(key, size);
  }
  console.log(`textures drawn at ${label}: ${sizes.map((n) => `${bySize.get(n)} at ${n}x${n}`).join(", ")}`);
  return sizeOf;
};
const tileBakes = [];
const artSize = squareSizes(artPx, [32, 48], "ART_PX", tileBakes, SMALL_AT_ART_PX);
console.log(`landmarks drawn at ART_PX over whole map tiles: ${tileBakes.length} (${tileBakes.join(", ")})`);
const hdSize = squareSizes(hdPx, [64, 96], "1px (the battle's own)");

// ---- the battle's own grids: "<key>@hd", twice the cells of <key>'s art, its palette ----
// battleTexture() (battleHd.ts) takes "<key>@hd" for <key> where it is baked,
// and the sprite keeps <key>'s size, origin and feet only if the texture is
// the same size: twice the cells at half the cell size. The palette is the
// art's own, so a look or a variant colours both alike. A key made in a loop
// (`hero-down-${i}`) stands for every key it can make.
const keyPattern = (key) =>
  new RegExp(
    `^${key
      .split(/\$\{[^}]*\}/)
      .map((part) => part.replace(/[.*+?^$()|[\]\\{}]/g, "\\$&"))
      .join(".+")}$`,
  );
// A foe's pose (foePoses.ts) is "<key>@hd-<pose>", checked against <key>'s
// art as "<key>@hd" is, and the battle reads its body from "<key>@body-<pose>"
// at ART_PX, so that must be baked too, at half its cells, in its palette.
const artBakes = artPx.map(([key, , palette]) => ({ match: keyPattern(key), key, palette }));
for (const [key, , palette] of hdPx) {
  const hd = key.match(/@hd(?:-([a-z0-9]+))?$/);
  if (!hd) {
    fail(`${key} is drawn at 1px but is not named "<key>@hd" or "<key>@hd-<pose>" -- the battle would never pick it up`);
    continue;
  }
  const base = key.slice(0, hd.index);
  if (hd[1]) {
    const bodyKey = `${base}@body-${hd[1]}`;
    const body = artPx.find(([k]) => k === bodyKey);
    if (!body) fail(`${key} has no ${bodyKey} at ART_PX -- the battle reads the pose's body from it (foePoses.ts)`);
    else {
      if (body[2] !== palette) fail(`${key} is drawn with ${palette}, but ${bodyKey} with ${body[2]} -- use one palette`);
      if (hdSize.has(key) && artSize.has(bodyKey) && hdSize.get(key) !== artSize.get(bodyKey) * 2)
        fail(`${key} is ${hdSize.get(key)} cells, but ${bodyKey} is ${artSize.get(bodyKey)}: it must be twice that`);
    }
  }
  const arts = artBakes.filter((a) => a.match.test(base));
  if (!arts.length) {
    console.log(`note  ${key}: no makeTexture(this, ...) at ART_PX draws ${base}, so its size and palette go unchecked`);
    continue;
  }
  for (const art of arts) {
    const want = (artSize.get(art.key) ?? 0) * 2;
    if (hdSize.has(key) && artSize.has(art.key) && hdSize.get(key) !== want)
      fail(`${key} is ${hdSize.get(key)} cells, but ${art.key} is ${artSize.get(art.key)}: it must be twice that, ${want}`);
  }
  if (!arts.some((a) => a.palette === palette))
    fail(
      `${key} is drawn with ${palette}, but ${base} with ${[...new Set(arts.map((a) => a.palette))].join(", ")} -- use the art's palette`,
    );
}

// The hero's proportions: the sheet's two-head chibi, a head (hair's spikes
// to the chin) 49-55% of the standing height, the feet on the row the
// battle's footing reads (29 of 32 cells, 59 of 64), the back and side views
// as tall as the front, every walk frame ending on the feet row. Stacked head
// + torso + legs as drawHero does, each view with its own torso and legs (the
// side's walk pairs a torso with each legs, in drawHero's order).
{
  const span = (rows) => {
    const ys = rows.map((r, i) => ([...r].some((c) => c !== TRANSPARENT) ? i : -1)).filter((i) => i >= 0);
    return [ys[0], ys[ys.length - 1]];
  };
  const stackOf = (...names) => names.flatMap((n) => grids.get(n) ?? fail(`hero grid ${n} missing`) ?? []);
  const pairs = (torso, legs) => legs.map((l) => [torso, l]);
  // [label, feet row, the front head every head spans like, [head, [torso, legs][]] per view]
  const sets = [
    [
      "32-cell",
      29,
      "HERO_HEAD_32",
      [
        ["HERO_HEAD_32", pairs("HERO_TORSO_32", ALIAS.front)],
        ["HERO_UP_HEAD_32", pairs("HERO_TORSO_BACK_32", ALIAS.back)],
        [
          "HERO_SIDE_HEAD_32",
          [
            ["HERO_TORSO_SIDE_FLY_32", "HERO_SIDE_STRIDE_A_32"],
            ["HERO_TORSO_SIDE_32", "HERO_SIDE_PASS_A_32"],
            ["HERO_TORSO_SIDE_FLY_B_32", "HERO_SIDE_STRIDE_B_32"],
            ["HERO_TORSO_SIDE_32", "HERO_SIDE_PASS_B_32"],
            ["HERO_TORSO_SIDE_32", "HERO_SIDE_STAND_32"],
          ],
        ],
      ],
    ],
    ["64-cell", 59, "HERO_HEAD_64", [["HERO_HEAD_64", [["HERO_TORSO_64", "HERO_LEGS_64"]]]]],
  ];
  for (const [label, feet, front, views] of sets) {
    if (!grids.has(front)) {
      fail(`hero grid ${front} missing`);
      continue;
    }
    const [top, headBottom] = span(grids.get(front));
    for (const [head, stacks] of views) {
      const [t, b] = span(grids.get(head) ?? []);
      if (t !== top || b !== headBottom) fail(`${head} spans rows ${t}-${b}, not ${top}-${headBottom} like ${front}`);
      for (const [torso, legs] of stacks) {
        const rows = stackOf(head, torso, legs);
        const [, bottom] = span(rows);
        if (bottom !== feet) fail(`${legs} ends on row ${bottom} of the ${label} hero, not the feet row ${feet}`);
        const height = bottom - top + 1;
        const share = (headBottom - top + 1) / height;
        if (share < 0.49 || share > 0.55)
          fail(
            `the ${label} hero's head is ${(share * 100).toFixed(1)}% of its height (${headBottom - top + 1} of ${height} rows), not 49-55%`,
          );
      }
    }
  }
}

// BLUE's light and shade in HERO_PALETTE must be what heroShades() derives
// from BLUE's own colours, or picking BLUE again would redraw it differently
// from the hero BootScene bakes
{
  const hero = paletteColours("HERO_PALETTE");
  const [hair, armour, leather, cape] = [buildRamp(hero.h), buildRamp(hero.t), buildRamp(hero.b), buildRamp(hero.c)];
  const want = {
    H: hair[3],
    d: hair[1],
    T: armour[3],
    u: armour[1],
    U: armour[0],
    B: leather[3],
    C: cape[1],
    I: hair[4],
    V: armour[4],
    R: cape[3],
  };
  for (const [k, v] of Object.entries(want))
    if (hero[k] !== v) fail(`HERO_PALETTE.${k} is ${hero[k]?.toString(16)}, but heroShades gives BLUE ${v.toString(16)}`);
}

console.log(fails ? `\n${fails} problem(s)` : "\nall grid checks passed");
process.exit(fails ? 1 : 0);
