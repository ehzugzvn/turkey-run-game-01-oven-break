// hazards.js — fences, crates, the oven, the carving knife, corn and
// combos. The obstacle field is a pure function of distance: the spawn
// schedule is built once from the seed, so the same seed always deals
// the same run, every gap is fair, and no cluster ever blocks all three
// lanes with something unjumpable.
import { CONFIG } from './config.js';
import { makeRng, range, intIn } from './random.js';

const KINDS = {
  FENCE: 'fence', // low: jump it, or switch lanes
  CRATE: 'crate', // tall: you cannot jump it, switch lanes
  OVEN: 'oven', // a flaming doorway across all lanes: jump the gap
  KNIFE: 'knife', // swings down on a rhythm: duck, or be elsewhere
  CORN: 'corn', // pickup: +score, builds the combo
};

// Build the spawn schedule: a list of clusters { atM, items: [...] }.
// Each item has a kind, a lane and an offset in metres behind the cluster.
export function buildSchedule(seed) {
  const rng = makeRng(seed);
  const clusters = [];
  let cursor = CONFIG.FIRST_HAZARD_M;
  const escapeM = CONFIG.ESCAPE_DISTANCE_M;

  // Ovens arrive on a steady beat: one per OVEN_EVERY_M metres.
  for (let atM = 280; atM < escapeM - 40; atM += CONFIG.OVEN_EVERY_M) {
    clusters.push({ atM, items: [{ kind: KINDS.OVEN, lane: 1, offsetM: 0 }] });
  }

  while (cursor < escapeM - 30) {
    const stage = stageIndex(cursor);
    const gap = range(
      rng,
      CONFIG.SPAWN_GAP_MIN_M[stage],
      CONFIG.SPAWN_GAP_MAX_M[stage],
    );
    cursor += gap;
    if (cursor > escapeM - 30) break;
    // Keep ovens clear: no cluster within 25 m of an oven.
    if (clusters.some((c) => Math.abs(c.atM - cursor) < 25 && c.items[0].kind === KINDS.OVEN)) {
      continue;
    }
    clusters.push({ atM: cursor, items: rollCluster(rng) });
  }

  clusters.sort((a, b) => a.atM - b.atM);
  return clusters;
}

function stageIndex(distanceM) {
  if (distanceM < CONFIG.STAGES[0].untilM) return 0;
  if (distanceM < CONFIG.STAGES[1].untilM) return 1;
  return 2;
}

function rollCluster(rng) {
  const roll = rng();
  const laneA = intIn(rng, 0, 2);
  const otherLanes = [0, 1, 2].filter((l) => l !== laneA);
  const laneB = otherLanes[intIn(rng, 0, 1)];
  if (roll < 0.3) {
    // One fence to jump, corn in another lane as a reward.
    return [
      { kind: KINDS.FENCE, lane: laneA, offsetM: 0 },
      { kind: KINDS.CORN, lane: laneB, offsetM: 2 },
    ];
  }
  if (roll < 0.5) {
    // Two fences: one lane stays open.
    return [
      { kind: KINDS.FENCE, lane: laneA, offsetM: 0 },
      { kind: KINDS.FENCE, lane: laneB, offsetM: 0 },
    ];
  }
  if (roll < 0.65) {
    // A crate (unjumpable) plus a fence elsewhere.
    return [
      { kind: KINDS.CRATE, lane: laneA, offsetM: 0 },
      { kind: KINDS.FENCE, lane: laneB, offsetM: 3 },
    ];
  }
  if (roll < 0.8) {
    // The carving knife swings in one lane; corn in another.
    return [
      { kind: KINDS.KNIFE, lane: laneA, offsetM: 0 },
      { kind: KINDS.CORN, lane: laneB, offsetM: 0 },
      { kind: KINDS.CORN, lane: laneB, offsetM: 4 },
    ];
  }
  if (roll < 0.92) {
    // A corn trail across two lanes.
    return [
      { kind: KINDS.CORN, lane: laneA, offsetM: 0 },
      { kind: KINDS.CORN, lane: laneA, offsetM: 4 },
      { kind: KINDS.CORN, lane: laneB, offsetM: 8 },
    ];
  }
  // Fence plus knife: jump one, duck or dodge the other.
  return [
    { kind: KINDS.FENCE, lane: laneA, offsetM: 0 },
    { kind: KINDS.KNIFE, lane: laneB, offsetM: 6 },
  ];
}

// The live hazard field: materialises clusters as they come into view,
// scrolls them left at world speed, and reports what the turkey touches.
export function createHazardField(schedule) {
  const field = {
    hazards: [],
    nextCluster: 0,
    combo: 0,
    comboTimer: 0,
    nearMissCount: 0,
  };

  const VIEW_AHEAD_M = (CONFIG.VIEW_W - CONFIG.TURKEY_X) / CONFIG.PX_PER_METRE;

  function spawn(item, atM) {
    const y = CONFIG.LANE_Y[item.lane];
    const base = {
      kind: item.kind,
      lane: item.lane,
      x: CONFIG.VIEW_W + 90 + item.offsetM * CONFIG.PX_PER_METRE,
      y,
      passed: false,
      collected: false,
      age: 0,
      hitDone: false,
    };
    if (item.kind === KINDS.FENCE) {
      base.w = CONFIG.FENCE_W;
      base.h = CONFIG.FENCE_H;
    } else if (item.kind === KINDS.CRATE) {
      base.w = CONFIG.CRATE_W;
      base.h = CONFIG.CRATE_H;
    } else if (item.kind === KINDS.OVEN) {
      base.w = CONFIG.OVEN_W;
      base.h = 260;
      base.y = CONFIG.LANE_Y[1];
    } else if (item.kind === KINDS.KNIFE) {
      base.w = CONFIG.KNIFE_W;
      base.h = 120;
    } else {
      base.w = CONFIG.CORN_W;
      base.h = CONFIG.CORN_H;
    }
    void atM;
    field.hazards.push(base);
  }

  function update(dt, distanceM, speed, turkey, events) {
    // Materialise clusters as they enter the view ahead.
    while (
      field.nextCluster < schedule.length &&
      schedule[field.nextCluster].atM - distanceM <= VIEW_AHEAD_M
    ) {
      const cluster = schedule[field.nextCluster];
      for (const item of cluster.items) spawn(item, cluster.atM);
      field.nextCluster++;
    }

    const dx = speed * dt;
    const tbox = turkey.box();
    const feetRise = turkey.feetRise();

    for (const hz of field.hazards) {
      hz.x -= dx;
      hz.age += dt;
      if (hz.kind === KINDS.OVEN || hz.kind === KINDS.KNIFE) {
        // Ovens and knives keep cycling whether or not they are hit.
      }

      // Collision box for this hazard.
      const hbox = hazardBox(hz);
      const overlap =
        tbox.x < hbox.x + hbox.w &&
        tbox.x + tbox.w > hbox.x &&
        tbox.y < hbox.y + hbox.h &&
        tbox.y + tbox.h > hbox.y;

      if (hz.kind === KINDS.CORN) {
        if (!hz.collected && overlap) {
          hz.collected = true;
          events.push({ type: 'corn', hazard: hz });
        }
        continue;
      }

      if (hz.kind === KINDS.OVEN) {
        if (!hz.hitDone && overlap) {
          const doorOpen = ovenDoorOpen(hz);
          const throughGap = doorOpen && feetRise >= 45;
          if (!throughGap) {
            hz.hitDone = true;
            events.push({ type: 'hit', hazard: hz, reason: 'oven' });
          }
        }
      } else if (hz.kind === KINDS.KNIFE) {
        if (!hz.hitDone && overlap && knifeIsSweeping(hz) && !turkey.state.ducking) {
          hz.hitDone = true;
          events.push({ type: 'hit', hazard: hz, reason: 'knife' });
        }
      } else {
        // Fence / crate: a plain AABB hit.
        if (!hz.hitDone && overlap) {
          hz.hitDone = true;
          events.push({ type: 'hit', hazard: hz, reason: hz.kind });
        }
      }

      // Near-miss: the hazard slides past the turkey's x without a hit
      // while the turkey is close (adjacent lane, or just over the fence).
      if (!hz.passed && hz.x + hz.w < CONFIG.TURKEY_X - CONFIG.TURKEY_W / 2) {
        hz.passed = true;
        if (!hz.hitDone && hz.kind !== KINDS.CORN) {
          const laneGap = Math.abs(hz.lane - turkey.state.lane);
          const closeCall = laneGap <= 1 || (hz.kind === KINDS.FENCE && turkey.isAirborne());
          if (closeCall) {
            field.nearMissCount++;
            events.push({ type: 'nearMiss', hazard: hz });
          }
        }
      }
    }

    // Drop hazards that scrolled off the left edge.
    field.hazards = field.hazards.filter((hz) => hz.x + hz.w > -80 && !hz.collected);

    // Combo decays.
    if (field.comboTimer > 0) {
      field.comboTimer -= dt;
      if (field.comboTimer <= 0) field.combo = 0;
    }
  }

  function hazardBox(hz) {
    if (hz.kind === KINDS.OVEN) {
      // The oven spans all three lanes: a wall from the top lane's head
      // height down past the bottom lane.
      return { x: hz.x, y: CONFIG.LANE_Y[0] - 150, w: hz.w, h: 330 };
    }
    if (hz.kind === KINDS.KNIFE) {
      // The blade hangs above the lane; when sweeping it drops to the
      // turkey's head height. Raised, it cannot touch the turkey.
      if (!knifeIsSweeping(hz)) return { x: hz.x, y: hz.y - 190, w: hz.w, h: 60 };
      return { x: hz.x, y: hz.y - 120, w: hz.w, h: 120 };
    }
    // Fence / crate / corn: box sits on the lane's ground line.
    return { x: hz.x, y: hz.y - hz.h, w: hz.w, h: hz.h };
  }

  // The oven door cycles: open for OVEN_DOOR_OPEN_S of each period.
  function ovenDoorOpen(hz) {
    const phase = hz.age % CONFIG.OVEN_DOOR_PERIOD_S;
    return phase < CONFIG.OVEN_DOOR_OPEN_S;
  }

  function ovenDoorPhase(hz) {
    return (hz.age % CONFIG.OVEN_DOOR_PERIOD_S) / CONFIG.OVEN_DOOR_PERIOD_S;
  }

  // Knife cycle: raised, then telegraph (shaking), then the sweep.
  function knifePhase(hz) {
    const t = hz.age % CONFIG.KNIFE_CYCLE_S;
    if (t < CONFIG.KNIFE_CYCLE_S - CONFIG.KNIFE_TELEGRAPH_S - CONFIG.KNIFE_SWEEP_S) return 'raised';
    if (t < CONFIG.KNIFE_CYCLE_S - CONFIG.KNIFE_SWEEP_S) return 'telegraph';
    return 'sweep';
  }

  function knifeIsSweeping(hz) {
    return knifePhase(hz) === 'sweep';
  }

  function registerCombo() {
    field.combo += 1;
    field.comboTimer = CONFIG.COMBO_WINDOW_S;
  }

  function comboMultiplier() {
    return Math.min(CONFIG.COMBO_MAX_MULT, 1 + 0.25 * Math.max(0, field.combo - 1));
  }

  function reset(newSchedule) {
    field.hazards = [];
    field.nextCluster = 0;
    field.combo = 0;
    field.comboTimer = 0;
    field.nearMissCount = 0;
    void newSchedule;
  }

  return {
    field,
    update,
    hazardBox,
    ovenDoorOpen,
    ovenDoorPhase,
    knifePhase,
    knifeIsSweeping,
    registerCombo,
    comboMultiplier,
    reset,
    KINDS,
  };
}
