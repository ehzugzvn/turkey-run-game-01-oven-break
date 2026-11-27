// config.js — every tuning number for Oven Break lives here, in one place.
// Nothing else in the game hard-codes a speed, size, timing or score value.
export const CONFIG = {
  // Canvas (logical pixels; the page scales the canvas to the window).
  VIEW_W: 1280,
  VIEW_H: 720,

  // The three running lanes: rows the turkey can stand in. Lane 0 is the
  // top row, lane 2 the bottom row. The turkey's x never changes; the
  // world scrolls toward it.
  TURKEY_X: 300,
  LANE_Y: [392, 492, 592],
  LANE_COUNT: 3,

  // Turkey body (drawn in render.js) and movement.
  TURKEY_W: 66,
  TURKEY_H: 72,
  TURKEY_DUCK_H: 40,
  LANE_SWITCH_MS: 150,
  JUMP_VELOCITY: 880,
  GRAVITY: 2600,
  MAX_JUMP_RISE: 150,

  // World speed in px/s, rising with distance. Distance is measured in
  // metres; 50 px of travel is one metre.
  PX_PER_METRE: 50,
  SPEED_START: 360,
  SPEED_END: 640,
  ESCAPE_DISTANCE_M: 1400,

  // Stages of the escape: farmyard, then the barn, then the kitchen.
  STAGES: [
    { name: 'FARMYARD', untilM: 450, ground: '#b98a4e', sky: '#f7c873' },
    { name: 'BARN', untilM: 900, ground: '#8a5a34', sky: '#e8a04c' },
    { name: 'KITCHEN', untilM: 1400, ground: '#7a6a58', sky: '#d98a3d' },
  ],

  // Spawning: gap in metres between hazard clusters, shrinking per stage.
  SPAWN_GAP_MIN_M: [30, 24, 18],
  SPAWN_GAP_MAX_M: [52, 44, 34],
  FIRST_HAZARD_M: 55,
  OVEN_EVERY_M: 260,

  // Hazard sizes.
  FENCE_W: 46,
  FENCE_H: 56,
  CRATE_W: 62,
  CRATE_H: 148,
  OVEN_W: 110,
  OVEN_DOOR_PERIOD_S: 2.4,
  OVEN_DOOR_OPEN_S: 1.25,
  KNIFE_W: 54,
  KNIFE_CYCLE_S: 2.2,
  KNIFE_TELEGRAPH_S: 0.45,
  KNIFE_SWEEP_S: 0.32,
  CORN_W: 34,
  CORN_H: 44,
  POT_R: 20,
  POT_FLIGHT_S: 0.95,

  // Farmer: stands behind the turkey and throws pots.
  FARMER_X: 150,
  POT_THROW_MIN_S: 3.6,
  POT_THROW_MAX_S: 6.0,
  POT_TARGET_AHEAD_PX: 300,

  // Lives, scoring and combos.
  LIVES_START: 3,
  INVULNERABLE_S: 1.6,
  SCORE_PER_METRE: 1,
  CORN_SCORE: 50,
  NEAR_MISS_SCORE: 25,
  BONK_SCORE: 100,
  COMBO_WINDOW_S: 2.5,
  COMBO_MAX_MULT: 3,

  // Fixed timestep for the update loop.
  STEP_S: 1 / 60,
  MAX_STEPS_PER_FRAME: 5,

  // Palette: burnt orange, brown, gold, deep green.
  PALETTE: {
    skyTop: '#f9cf7d',
    skyBottom: '#f2a65a',
    dirt: '#a9713d',
    dirtDark: '#8a5a30',
    grass: '#4d7a35',
    grassDark: '#3a5c28',
    wood: '#7a4a26',
    woodDark: '#5d3620',
    turkeyBody: '#8a5a2e',
    turkeyBelly: '#e8c88a',
    turkeyHead: '#c96a3b',
    wattle: '#c22f2f',
    beak: '#e8a020',
    farmerShirt: '#3d6e9e',
    farmerHat: '#e8d27a',
    ovenIron: '#4a4a52',
    ovenFire: '#ff7a1a',
    knifeSteel: '#d8dce2',
    cornGold: '#f2c230',
  },
};
