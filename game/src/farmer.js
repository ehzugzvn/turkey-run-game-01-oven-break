// farmer.js — the farmer chases the turkey from behind and throws pots.
// He runs in the turkey's lane, winds up with a telegraph (arm raised,
// pot glinting), then lobs a pot in an arc at the lane the turkey is in
// (or near). Dodge at the last instant and the pot sails past and bonks
// him on his own head — comic timing, and a bonus.
import { CONFIG } from './config.js';

export function createFarmer(rng) {
  const farmer = {
    x: CONFIG.FARMER_X,
    lane: 1,
    y: CONFIG.LANE_Y[1],
    throwTimer: 3.0, // first pot comes a few seconds into the run
    windup: 0, // >0 while winding up a throw
    windupLane: 1, // lane the throw is aimed at
    bonkTimer: 0, // >0 while the pot is bonking his head
    bonkFlash: 0,
    stepPhase: 0,
    armRaise: 0, // 0..1, how high his throwing arm is
    pots: [], // pots currently in flight
  };

  function reset() {
    farmer.lane = 1;
    farmer.y = CONFIG.LANE_Y[1];
    farmer.throwTimer = 3.0;
    farmer.windup = 0;
    farmer.bonkTimer = 0;
    farmer.bonkFlash = 0;
    farmer.armRaise = 0;
    farmer.pots = [];
  }

  function scheduleNextThrow() {
    farmer.throwTimer =
      CONFIG.POT_THROW_MIN_S + rng() * (CONFIG.POT_THROW_MAX_S - CONFIG.POT_THROW_MIN_S);
  }

  // Begin a windup aimed at the turkey's current lane (half the time the
  // farmer guesses the neighbouring lane instead, so it stays dodgeable).
  function startWindup(turkeyLane) {
    farmer.windup = 0.6;
    const guess = rng();
    if (guess < 0.55) {
      farmer.windupLane = turkeyLane;
    } else {
      const options = [0, 1, 2].filter((l) => l !== turkeyLane);
      farmer.windupLane = options[Math.floor(rng() * options.length)];
    }
  }

  // Release the pot: it arcs from the farmer's hand toward a landing
  // spot ahead, in the aimed lane.
  function releasePot() {
    const targetX = CONFIG.TURKEY_X + CONFIG.POT_TARGET_AHEAD_PX;
    farmer.pots.push({
      x0: farmer.x + 30,
      y0: farmer.y - 60,
      x: farmer.x + 30,
      y: farmer.y - 60,
      targetX,
      targetY: CONFIG.LANE_Y[farmer.windupLane],
      lane: farmer.windupLane,
      t: 0,
      flight: CONFIG.POT_FLIGHT_S,
      landed: false,
      landTimer: 0,
    });
  }

  function update(dt, turkeyLane, speed) {
    // The farmer trails the turkey, drifting into its lane.
    farmer.lane = turkeyLane;
    const targetY = CONFIG.LANE_Y[turkeyLane];
    farmer.y += (targetY - farmer.y) * Math.min(1, dt * 3);
    farmer.stepPhase += dt * (5 + speed / 80);

    if (farmer.bonkTimer > 0) {
      farmer.bonkTimer -= dt;
      farmer.bonkFlash = Math.max(0, farmer.bonkFlash - dt);
      farmer.armRaise = 0;
    } else if (farmer.windup > 0) {
      farmer.windup -= dt;
      farmer.armRaise = Math.min(1, farmer.armRaise + dt * 5);
      if (farmer.windup <= 0) {
        releasePot();
        farmer.armRaise = 0;
        scheduleNextThrow();
      }
    } else {
      farmer.throwTimer -= dt;
      farmer.armRaise = Math.max(0, farmer.armRaise - dt * 3);
      if (farmer.throwTimer <= 0) startWindup(turkeyLane);
    }

    // Fly the pots along their arcs.
    for (const pot of farmer.pots) {
      if (pot.landed) {
        pot.landTimer -= dt;
        continue;
      }
      pot.t += dt / pot.flight;
      const t = Math.min(1, pot.t);
      pot.x = pot.x0 + (pot.targetX - pot.x0) * t;
      // Parabola: up 120px at mid-flight, back down to the lane.
      pot.y = pot.y0 + (pot.targetY - pot.y0) * t - Math.sin(t * Math.PI) * 130;
      if (pot.t >= 1) {
        pot.landed = true;
        pot.landTimer = 0.5;
      }
    }
    // A landed pot stays on the ground and scrolls with the world until
    // it rolls off the left edge; the game removes it there.
    farmer.pots = farmer.pots.filter((p) => p.x > -80);
  }

  // The pot bonks the farmer when the turkey dodged out of the aimed
  // lane at the last instant: the pot sails past the turkey and the
  // farmer, startled, wears it. Called by the game when a pot lands
  // without hitting the turkey after a late lane switch.
  function bonk() {
    farmer.bonkTimer = 1.1;
    farmer.bonkFlash = 1.1;
  }

  function isBonking() {
    return farmer.bonkTimer > 0;
  }

  function isWindingUp() {
    return farmer.windup > 0;
  }

  function aimedLane() {
    return farmer.windupLane;
  }

  return {
    state: farmer,
    reset,
    update,
    bonk,
    isBonking,
    isWindingUp,
    aimedLane,
  };
}
