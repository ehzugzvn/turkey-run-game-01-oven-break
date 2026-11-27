// turkey.js — the player: a turkey running down three lanes.
// Lane switches glide, jumps arc with gravity, ducks squash low.
// States: running, jumping, ducking, hurt (brief flash after a hit),
// wiggling (the victory wiggle on escape).
import { CONFIG } from './config.js';

export function createTurkey() {
  const turkey = {
    lane: 1,
    laneFrom: 1,
    laneBlend: 1, // 0..1 progress of the current lane switch
    y: CONFIG.LANE_Y[1], // current row centre (glides between lanes)
    jumpY: 0, // height above the row, 0 = on the ground
    jumpV: 0,
    ducking: false,
    duckTimer: 0,
    hurtTimer: 0,
    invulnerableTimer: 0,
    wiggleTimer: 0,
    stepPhase: 0, // leg-cycle phase for the run animation
    facing: 1,
  };

  function groundY() {
    return CONFIG.LANE_Y[turkey.lane];
  }

  function switchLane(dir) {
    const next = turkey.lane + dir;
    if (next < 0 || next >= CONFIG.LANE_COUNT) return false;
    turkey.laneFrom = turkey.lane;
    turkey.lane = next;
    turkey.laneBlend = 0;
    return true;
  }

  function moveToLane(lane) {
    if (lane === turkey.lane) return false;
    turkey.laneFrom = turkey.lane;
    turkey.lane = lane;
    turkey.laneBlend = 0;
    return true;
  }

  function jump() {
    if (turkey.jumpY !== 0 || turkey.jumpV !== 0) return false;
    turkey.jumpV = CONFIG.JUMP_VELOCITY;
    turkey.ducking = false;
    return true;
  }

  function duck(dt) {
    if (turkey.jumpY !== 0) return;
    turkey.ducking = true;
    turkey.duckTimer = Math.max(turkey.duckTimer, 0.45);
    void dt;
  }

  function update(dt, speed) {
    // Lane glide.
    if (turkey.laneBlend < 1) {
      turkey.laneBlend = Math.min(1, turkey.laneBlend + (dt * 1000) / CONFIG.LANE_SWITCH_MS);
      const t = turkey.laneBlend;
      const eased = t * t * (3 - 2 * t);
      turkey.y =
        CONFIG.LANE_Y[turkey.laneFrom] +
        (CONFIG.LANE_Y[turkey.lane] - CONFIG.LANE_Y[turkey.laneFrom]) * eased;
    } else {
      turkey.y = groundY();
    }
    // Jump physics.
    if (turkey.jumpV !== 0 || turkey.jumpY !== 0) {
      turkey.jumpV -= CONFIG.GRAVITY * dt;
      turkey.jumpY += turkey.jumpV * dt;
      if (turkey.jumpY <= 0) {
        turkey.jumpY = 0;
        turkey.jumpV = 0;
      }
    }
    // Duck timer.
    if (turkey.duckTimer > 0) {
      turkey.duckTimer -= dt;
      if (turkey.duckTimer <= 0) turkey.ducking = false;
    }
    // Timers.
    if (turkey.hurtTimer > 0) turkey.hurtTimer -= dt;
    if (turkey.invulnerableTimer > 0) turkey.invulnerableTimer -= dt;
    if (turkey.wiggleTimer > 0) turkey.wiggleTimer -= dt;
    // Run cycle speeds up with the world.
    turkey.stepPhase += dt * (4 + speed / 90);
  }

  // The turkey's collision box in screen space. Ducking halves the
  // height (good under the knife); jumping lifts the whole box.
  function box() {
    const h = turkey.ducking ? CONFIG.TURKEY_DUCK_H : CONFIG.TURKEY_H;
    const w = CONFIG.TURKEY_W;
    return {
      x: CONFIG.TURKEY_X - w / 2,
      y: turkey.y - h - turkey.jumpY,
      w,
      h,
    };
  }

  // Feet height above the ground (used by the oven door gap test).
  function feetRise() {
    return turkey.jumpY;
  }

  function reset() {
    turkey.lane = 1;
    turkey.laneFrom = 1;
    turkey.laneBlend = 1;
    turkey.y = CONFIG.LANE_Y[1];
    turkey.jumpY = 0;
    turkey.jumpV = 0;
    turkey.ducking = false;
    turkey.duckTimer = 0;
    turkey.hurtTimer = 0;
    turkey.invulnerableTimer = 0;
    turkey.wiggleTimer = 0;
  }

  function hurt() {
    turkey.hurtTimer = 0.35;
    turkey.invulnerableTimer = CONFIG.INVULNERABLE_S;
  }

  function startWiggle() {
    turkey.wiggleTimer = 2.5;
  }

  function isInvulnerable() {
    return turkey.invulnerableTimer > 0;
  }

  function isAirborne() {
    return turkey.jumpY > 0;
  }

  return {
    state: turkey,
    reset,
    switchLane,
    moveToLane,
    jump,
    duck,
    update,
    box,
    feetRise,
    hurt,
    startWiggle,
    isInvulnerable,
    isAirborne,
  };
}
