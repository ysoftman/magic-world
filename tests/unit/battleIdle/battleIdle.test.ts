import { describe, expect, test } from "bun:test";
import {
  ANTIC,
  EXHALE_SHAPE,
  easePose,
  exhaled,
  foeTell,
  HERO_KEPT_MS,
  HERO_SOON_MS,
  HERO_STEP_PX,
  HERO_TOOL,
  heroKeeps,
  heroStance,
  idleReach,
  PET_FROM,
  PET_LEAN,
  petCrouch,
  REGRIP_FIRST_MS,
  REGRIP_FLICK_MS,
  REGRIP_LEAN,
  REGRIP_MS,
  REST_POSE,
  regrip,
  samePose,
  TELL_FROM,
  TELL_LEAN,
  TELL_STEP_PX,
} from "../../../src/battleIdle";

// gauge shares and scene times to sweep: every 1% of a gauge, a rock's
// period many times over
const SHARES = Array.from({ length: 101 }, (_, i) => i / 100);
const TIMES = Array.from({ length: 200 }, (_, i) => i * 17);

describe("foeTell", () => {
  test("stands at rest until its gauge passes TELL_FROM", () => {
    for (const s of SHARES.filter((s) => s <= TELL_FROM)) expect(foeTell(s, false, 0)).toEqual(REST_POSE);
  });

  test("is the full lean and step with the gauge full", () => {
    expect(foeTell(1, false, 0)).toEqual({ dx: TELL_STEP_PX, angle: TELL_LEAN, sx: 1, sy: 1, tool: 0 });
  });

  // the PARRY's cue is the foe drawing back (+x, + lean): the tell never goes that way past its rest
  test("never leans or steps back, filling or rocking in the queue", () => {
    for (const s of SHARES)
      for (const t of TIMES)
        for (const queued of [false, true]) {
          const p = foeTell(s, queued, t);
          expect(p.dx).toBeLessThanOrEqual(0);
          expect(p.angle).toBeLessThanOrEqual(0);
        }
  });

  test("leans further the fuller the gauge", () => {
    let last = 0;
    for (const s of SHARES) {
      const a = foeTell(s, false, 0).angle;
      expect(a).toBeLessThanOrEqual(last);
      last = a;
    }
  });

  test("rocks only while it waits full in the queue", () => {
    const angles = new Set(TIMES.map((t) => foeTell(1, true, t).angle));
    expect(angles.size).toBeGreaterThan(1);
    expect(new Set(TIMES.map((t) => foeTell(1, false, t).angle)).size).toBe(1);
  });
});

describe("heroStance", () => {
  test("is the full step and lift at its READY, upright and at its scale between re-grips", () => {
    expect(heroStance(1, true, false, 0)).toEqual({ dx: HERO_STEP_PX, angle: 0, sx: 1, sy: 1, tool: HERO_TOOL });
  });

  // held still for as long as the player thinks: a turned or rescaled body is resampled
  test("holds no lean or shape, only while it re-grips", () => {
    for (const t of TIMES) {
      const ms = t * 10;
      const p = heroStance(1, true, false, ms);
      expect(p.sx).toBe(1);
      expect(p.sy).toBe(1);
      if (regrip(ms) === 0) expect(p.angle).toBe(0);
    }
    expect(heroStance(1, true, false, REGRIP_FIRST_MS + REGRIP_FLICK_MS / 2).angle).toBeCloseTo(REGRIP_LEAN);
  });

  test("builds to ANTIC of it in the gauge's last part with no pick queued", () => {
    expect(heroStance(0.5, false, false, 0)).toEqual(REST_POSE);
    expect(heroStance(1, false, false, 0).dx).toBeCloseTo(HERO_STEP_PX * ANTIC);
  });

  test("builds sooner and fully with a pick queued", () => {
    expect(heroStance(0.6, false, true, 0).dx).toBeGreaterThan(heroStance(0.6, false, false, 0).dx);
    expect(heroStance(1, false, true, 0).dx).toBeCloseTo(HERO_STEP_PX);
  });

  test("steps and leans forward, never back", () => {
    for (const s of SHARES)
      for (const ready of [false, true])
        for (const t of TIMES) {
          const p = heroStance(s, ready, false, t * 10);
          expect(p.angle).toBeGreaterThanOrEqual(0);
          expect(p.dx).toBeGreaterThanOrEqual(0);
        }
  });
});

describe("regrip", () => {
  test("waits REGRIP_FIRST_MS, flicks for REGRIP_FLICK_MS each REGRIP_MS", () => {
    expect(regrip(REGRIP_FIRST_MS - 1)).toBe(0);
    expect(regrip(REGRIP_FIRST_MS + REGRIP_FLICK_MS / 2)).toBeCloseTo(1);
    expect(regrip(REGRIP_FIRST_MS + REGRIP_FLICK_MS + 1)).toBe(0);
    expect(regrip(REGRIP_FIRST_MS + REGRIP_MS + REGRIP_FLICK_MS / 2)).toBeCloseTo(1);
  });
});

describe("petCrouch", () => {
  test("stands at rest until PET_FROM, crouched with the gauge full", () => {
    for (const s of SHARES.filter((s) => s <= PET_FROM)) expect(petCrouch(s, false, 0)).toEqual(REST_POSE);
    const full = petCrouch(1, false, 0);
    expect(full.angle).toBeCloseTo(PET_LEAN);
    expect([full.sx, full.sy]).toEqual([1, 1]);
  });
});

describe("exhaled", () => {
  test("leaves the pose as it is outside its breath, sinks it at the middle", () => {
    const pose = foeTell(1, false, 0);
    expect(exhaled(pose, 0)).toEqual(pose);
    expect(exhaled(pose, 1)).toEqual(pose);
    const mid = exhaled(REST_POSE, 0.5);
    expect(mid.sx).toBeCloseTo(EXHALE_SHAPE[0]);
    expect(mid.sy).toBeCloseTo(EXHALE_SHAPE[1]);
  });
});

describe("heroKeeps", () => {
  const FRAME = 1000 / 60;
  const IDLE = { taken: false, queued: false, readyIn: null };

  // The frames a cell of the breath shows for between the hero's last beat and
  // its own next action, as BattleScene syncHero goes: at rest from 0 with a
  // pick reserved, the gauge full `fills` ms later, the action begun a frame
  // after. Kept or not, a breath begun is what shows from there.
  const breathsBefore = (fills: number): number => {
    let shown = 0;
    for (let t = 0; t < fills + FRAME; t += FRAME) if (shown > 0 || !heroKeeps(t, { ...IDLE, readyIn: Math.max(0, fills - t) })) shown++;
    return shown;
  };

  // measured in the game, 2026-12-30: down from a heavy blow's rise with 36ms
  // of its gauge to go, and swaying back from a hit with 53, its breath showed
  // for one and two frames before the crouch of the FIGHT queued
  test("no breath for a frame or two before the action queued", () => {
    expect(breathsBefore(36)).toBe(0);
    expect(breathsBefore(53)).toBe(0);
    for (let fills = 0; fills <= 600; fills++) {
      const n = breathsBefore(fills);
      expect(n === 0 || n >= 5).toBe(true);
    }
  });

  test("keeps the last cell for its pick at the stage, not for long", () => {
    for (const next of [
      { ...IDLE, queued: true },
      { ...IDLE, taken: true },
    ]) {
      expect(heroKeeps(HERO_KEPT_MS - 1, next)).toBe(true);
      expect(heroKeeps(HERO_KEPT_MS, next)).toBe(false);
    }
  });

  test("breathes on with nothing to do, or a gauge a while from full", () => {
    expect(heroKeeps(60, IDLE)).toBe(false);
    expect(heroKeeps(60, { ...IDLE, readyIn: HERO_SOON_MS + 1 })).toBe(false);
    expect(heroKeeps(null, IDLE)).toBe(false);
  });

  // already breathing: a foe's whole action may be on the stage before its
  // own, and a READY's first-time tips hold up a pick with the gauge full
  test("stops a breath under way only for what is a moment off", () => {
    expect(heroKeeps(null, { ...IDLE, readyIn: HERO_SOON_MS })).toBe(true);
    expect(heroKeeps(null, { ...IDLE, taken: true })).toBe(true);
    expect(heroKeeps(null, { ...IDLE, queued: true })).toBe(false);
    expect(heroKeeps(null, { ...IDLE, readyIn: 0 })).toBe(false);
  });
});

describe("easing and reach", () => {
  test("eases part of the way and lands on the pose", () => {
    const to = foeTell(1, false, 0);
    const half = easePose(REST_POSE, to, 0.5);
    expect(half.dx).toBeCloseTo(TELL_STEP_PX / 2);
    expect(samePose(easePose(REST_POSE, to, 1), to)).toBe(true);
  });

  // a run off the screen or a catch's arc is someone else's to move
  test("an idle pose is in reach, a fighter far off its rest is not", () => {
    for (const s of SHARES) {
      expect(idleReach(foeTell(s, true, s * 1000))).toBe(true);
      expect(idleReach(exhaled(heroStance(s, true, true, s * 3000), 0.5))).toBe(true);
      expect(idleReach(petCrouch(s, true, s * 1000))).toBe(true);
    }
    expect(idleReach({ ...REST_POSE, dx: -440 })).toBe(false);
    expect(idleReach({ ...REST_POSE, angle: 14 })).toBe(false);
  });
});
