// shots.js — deterministic screenshot states for ?shot=title|play|caught|
// escaped&seed=1. Each shot describes a frozen game state; game.js
// applies it after a reset, so a screenshot is a real render of the
// game's own code with no input needed.
//   title   — the title screen over the farmyard.
//   play    — mid-dodge in the barn: turkey mid-jump between lanes,
//             a knife, the oven and a pot all on screen, HUD live.
//   caught  — the caught end screen over a late run.
//   escaped — the escaped end screen at the forest gate.
import { CONFIG } from './config.js';
import { buildSchedule } from './hazards.js';

export const SHOT_NAMES = ['title', 'play', 'caught', 'escaped'];

export function shotSetup(name, seed) {
  const schedule = buildSchedule(seed);
  if (name === 'title') {
    return {
      screen: 'title',
      distanceM: 0,
      score: 0,
      lives: CONFIG.LIVES_START,
      combo: 0,
      schedule,
      turkey: { lane: 1, laneFrom: 1, laneBlend: 1, jumpY: 0, ducking: false },
      forcedHazards: [],
      forcedPots: [],
      banner: null,
    };
  }
  if (name === 'play') {
    return {
      screen: 'playing',
      distanceM: 520, // deep in the barn stage
      score: 1250,
      lives: 3,
      combo: 3,
      schedule,
      // Mid-jump, halfway between lane 1 and lane 2, high in the air.
      turkey: { lane: 2, laneFrom: 1, laneBlend: 0.5, jumpY: 115, ducking: false },
      forcedHazards: [
        // The oven, door up, dead ahead.
        { kind: 'oven', lane: 1, x: 980, age: 0.4 },
        // The carving knife mid-telegraph in the top lane.
        { kind: 'knife', lane: 0, x: 700, age: 1.35 },
        // A fence to clear in the bottom lane.
        { kind: 'fence', lane: 2, x: 560, age: 0 },
        // Corn waiting in the middle lane.
        { kind: 'corn', lane: 1, x: 820, age: 0 },
        { kind: 'corn', lane: 1, x: 860, age: 0 },
      ],
      forcedPots: [
        {
          x0: 180,
          y0: 430,
          x: 640,
          y: 470,
          targetX: 880,
          targetY: CONFIG.LANE_Y[2],
          lane: 2,
          t: 0.55,
          flight: CONFIG.POT_FLIGHT_S,
          landed: false,
          landTimer: 0,
        },
      ],
      banner: null,
    };
  }
  if (name === 'caught') {
    return {
      screen: 'caught',
      distanceM: 782,
      score: 2140,
      lives: 0,
      combo: 0,
      bestCombo: 5,
      schedule,
      turkey: { lane: 0, laneFrom: 0, laneBlend: 1, jumpY: 0, ducking: false, hurtTimer: 0.35 },
      forcedHazards: [
        { kind: 'crate', lane: 0, x: 420, age: 0 },
        { kind: 'fence', lane: 1, x: 760, age: 0 },
        { kind: 'knife', lane: 2, x: 1000, age: 1.8 },
      ],
      forcedPots: [],
      banner: null,
    };
  }
  // escaped
  return {
    screen: 'escaped',
    distanceM: CONFIG.ESCAPE_DISTANCE_M,
    score: 4860,
    lives: 2,
    combo: 0,
    bestCombo: 6,
    schedule,
    turkey: { lane: 1, laneFrom: 1, laneBlend: 1, jumpY: 0, ducking: false, wiggleTimer: 2.5 },
    forcedHazards: [
      { kind: 'corn', lane: 0, x: 700, age: 0 },
      { kind: 'corn', lane: 2, x: 900, age: 0 },
    ],
    forcedPots: [],
    banner: null,
  };
}
