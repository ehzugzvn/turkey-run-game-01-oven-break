// game.js — the state machine: title → playing → caught / escaped →
// restart. Fixed-timestep update plus requestAnimationFrame render.
// The world is a pure function of distance (see hazards.js), so the
// obstacle field is always fair; AABB collision decides every hit.
import { CONFIG } from './config.js';
import { createInput } from './input.js';
import { createTurkey } from './turkey.js';
import { createFarmer } from './farmer.js';
import { buildSchedule, createHazardField } from './hazards.js';
import { createAudio } from './audio.js';
import { shotSetup } from './shots.js';
import {
  drawBackground,
  drawTrack,
  drawTurkey,
  drawFarmer,
  drawHazards,
  drawPot,
  drawHUD,
  drawTitle,
  drawCaught,
  drawEscaped,
  drawPaused,
} from './render.js';

export function createGame(canvas) {
  const ctx = canvas.getContext('2d');
  const input = createInput(canvas);
  const audio = createAudio();
  const turkey = createTurkey();
  const farmer = createFarmer(makeSeededRng());
  let rng = makeSeededRng();

  // A small rng just for the farmer's throw timing; the obstacle field
  // uses its own seeded schedule (see hazards.js).
  function makeSeededRng() {
    let a = 123456789;
    return function next() {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const world = {
    screen: 'title',
    paused: false,
    shotMode: false,
    seed: 1,
    distanceM: 0,
    bonusScore: 0,
    lives: CONFIG.LIVES_START,
    bestCombo: 0,
    stageIdx: 0,
    time: 0,
    popups: [],
    banner: null,
    bannerLife: 0,
    bannerSub: '',
    shake: 0,
    lastLaneSwitchAt: -10,
    laneBeforeSwitch: 1,
    schedule: buildSchedule(1),
    field: null,
    escapedAt: 0,
  };
  world.field = createHazardField(world.schedule);

  function speed() {
    const t = Math.min(1, world.distanceM / CONFIG.ESCAPE_DISTANCE_M);
    return CONFIG.SPEED_START + (CONFIG.SPEED_END - CONFIG.SPEED_START) * t;
  }

  function stageIndex(distanceM) {
    if (distanceM < CONFIG.STAGES[0].untilM) return 0;
    if (distanceM < CONFIG.STAGES[1].untilM) return 1;
    return 2;
  }

  function score() {
    return Math.floor(world.distanceM) * CONFIG.SCORE_PER_METRE + world.bonusScore;
  }

  function popup(label, x, y) {
    world.popups.push({ label, x, y, life: 1.1, maxLife: 1.1 });
  }

  function showBanner(title, sub) {
    world.banner = title;
    world.bannerSub = sub;
    world.bannerLife = 2.2;
  }

  function resetRun(seed) {
    world.seed = seed;
    world.distanceM = 0;
    world.bonusScore = 0;
    world.lives = CONFIG.LIVES_START;
    world.bestCombo = 0;
    world.stageIdx = 0;
    world.popups = [];
    world.banner = null;
    world.bannerLife = 0;
    world.shake = 0;
    world.lastLaneSwitchAt = -10;
    world.schedule = buildSchedule(seed);
    world.field = createHazardField(world.schedule);
    turkey.reset();
    farmer.reset();
  }

  function startGame(seed) {
    resetRun(seed === undefined ? Math.floor(Math.random() * 100000) + 1 : seed);
    world.screen = 'playing';
    world.paused = false;
    showBanner('FARMYARD', 'Run! The farmer is right behind you.');
    audio.unlock();
    audio.click();
  }

  function endCaught(reason) {
    if (world.screen !== 'playing') return;
    world.screen = 'caught';
    audio.caught();
    void reason;
  }

  function endEscaped() {
    if (world.screen !== 'playing') return;
    world.screen = 'escaped';
    world.escapedAt = world.time;
    turkey.startWiggle();
    audio.escaped();
  }

  function takeHit(reason) {
    if (turkey.isInvulnerable() || world.screen !== 'playing') return;
    world.lives -= 1;
    turkey.hurt();
    world.shake = 0.4;
    audio.hit();
    popup('OUCH!', CONFIG.TURKEY_X, turkey.state.y - 120);
    if (world.lives <= 0) {
      endCaught(reason);
    }
  }

  function updatePlaying(dt) {
    const spd = speed();
    world.distanceM += (spd * dt) / CONFIG.PX_PER_METRE;
    world.time += dt;

    // Stage changes.
    const si = stageIndex(world.distanceM);
    if (si !== world.stageIdx) {
      world.stageIdx = si;
      if (si === 1) showBanner('THE BARN', 'Hay bales everywhere. Mind the knives.');
      else showBanner('THE KITCHEN', 'The oven! Jump the door when it lifts.');
    }
    if (world.bannerLife > 0) world.bannerLife -= dt;

    // Input: lanes, jump, duck.
    if (input.isJustPressed('left')) {
      if (turkey.switchLane(-1)) {
        world.laneBeforeSwitch = turkey.state.laneFrom;
        world.lastLaneSwitchAt = world.time;
        audio.laneSwitch();
      }
    }
    if (input.isJustPressed('right')) {
      if (turkey.switchLane(1)) {
        world.laneBeforeSwitch = turkey.state.laneFrom;
        world.lastLaneSwitchAt = world.time;
        audio.laneSwitch();
      }
    }
    const clicked = input.clickedLane();
    if (clicked >= 0 && clicked !== turkey.state.lane) {
      if (turkey.moveToLane(clicked)) {
        world.laneBeforeSwitch = turkey.state.laneFrom;
        world.lastLaneSwitchAt = world.time;
        audio.laneSwitch();
      }
    }
    if (input.isJustPressed('jump') || input.clickedTurkey()) {
      if (turkey.jump()) audio.jump();
    }
    if (input.isHeld('duck')) turkey.duck(dt);
    if (input.isJustPressed('duck')) audio.duck();
    if (input.isJustPressed('mute')) audio.toggleMute();
    if (input.isJustPressed('pause')) world.paused = true;

    turkey.update(dt, spd);
    farmer.update(dt, turkey.state.lane, spd);

    // Pots: a landed pot scrolls with the world toward the turkey and
    // is a threat when it arrives; a pot that lands after a last-instant
    // dodge sails past and bonks the farmer instead.
    for (const pot of farmer.state.pots) {
      if (!pot.landed) continue;
      if (!pot.landNoted) {
        pot.landNoted = true;
        if (world.time - world.lastLaneSwitchAt < 0.6 && world.laneBeforeSwitch === pot.lane) {
          farmer.bonk();
          audio.bonk();
          world.bonusScore += CONFIG.BONK_SCORE;
          popup(`BONK! +${CONFIG.BONK_SCORE}`, CONFIG.FARMER_X + 60, 300);
        }
      }
      pot.x -= spd * dt; // the ground scrolls under a landed pot
      const atTurkey = Math.abs(pot.x - CONFIG.TURKEY_X) < 45;
      const sameLane = pot.lane === turkey.state.lane;
      if (!pot.checked && atTurkey && sameLane && turkey.state.jumpY < 40) {
        pot.checked = true;
        takeHit('pot');
      } else if (!pot.passed && pot.x < CONFIG.TURKEY_X - 50) {
        pot.passed = true;
        const dodgedByJump = sameLane && turkey.isAirborne();
        const adjacent = Math.abs(pot.lane - turkey.state.lane) === 1;
        if ((dodgedByJump || adjacent) && !pot.checked) {
          registerNearMiss(pot.x, pot.targetY - 60);
        }
      }
    }
    farmer.state.pots = farmer.state.pots.filter((p) => p.x > -80);

    // Hazards: corn, near-misses and hits.
    const events = [];
    world.field.update(dt, world.distanceM, spd, turkey, events);
    for (const ev of events) {
      if (ev.type === 'corn') {
        world.field.registerCombo();
        const mult = world.field.comboMultiplier();
        const pts = Math.round(CONFIG.CORN_SCORE * mult);
        world.bonusScore += pts;
        popup(`+${pts} CORN`, ev.hazard.x, ev.hazard.y - 60);
        audio.corn();
      } else if (ev.type === 'nearMiss') {
        world.field.registerCombo();
        const mult = world.field.comboMultiplier();
        const pts = Math.round(CONFIG.NEAR_MISS_SCORE * mult);
        world.bonusScore += pts;
        popup(`CLOSE! +${pts}`, CONFIG.TURKEY_X, turkey.state.y - 130);
        audio.nearMiss();
      } else if (ev.type === 'hit') {
        takeHit(ev.reason);
      }
    }
    world.bestCombo = Math.max(world.bestCombo, world.field.field.combo);

    // Popups and shake decay.
    for (const p of world.popups) {
      p.life -= dt;
      p.y -= 30 * dt;
    }
    world.popups = world.popups.filter((p) => p.life > 0);
    if (world.shake > 0) world.shake -= dt;

    // Escape!
    if (world.distanceM >= CONFIG.ESCAPE_DISTANCE_M) {
      world.distanceM = CONFIG.ESCAPE_DISTANCE_M;
      endEscaped();
    }
  }

  function registerNearMiss(x, y) {
    world.field.registerCombo();
    const mult = world.field.comboMultiplier();
    const pts = Math.round(CONFIG.NEAR_MISS_SCORE * mult);
    world.bonusScore += pts;
    popup(`CLOSE! +${pts}`, x, y);
    audio.nearMiss();
  }

  function update(dt) {
    if (world.shotMode) return; // screenshots are frozen renders
    if (world.screen === 'title') {
      world.time += dt;
      if (input.isJustPressed('start') || input.isJustPressed('jump') || input.clickedLane() >= 0) {
        startGame();
      }
      if (input.isJustPressed('mute')) audio.toggleMute();
    } else if (world.screen === 'playing') {
      if (world.paused) {
        if (input.isJustPressed('pause') || input.isJustPressed('start')) world.paused = false;
      } else {
        updatePlaying(dt);
      }
    } else {
      // caught / escaped: any start key or click restarts.
      world.time += dt;
      if (world.time - world.escapedAt > 0.2 || world.screen === 'caught') {
        if (input.isJustPressed('start') || input.isJustPressed('jump') || input.clickedLane() >= 0) {
          startGame();
        }
      }
      if (input.isJustPressed('mute')) audio.toggleMute();
    }
    input.clearJustPressed();
  }

  function render() {
    const W = CONFIG.VIEW_W;
    const H = CONFIG.VIEW_H;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    // Screen shake after a hit.
    if (world.shake > 0) {
      const s = world.shake * 22;
      ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
    }
    drawBackground(ctx, world.stageIdx, world.distanceM, world.time);
    drawTrack(ctx, world.distanceM);

    // Farmer's pots fly behind the turkey visually (drawn first).
    for (const pot of farmer.state.pots) drawPot(ctx, pot, world.time);

    // Hazards, farmer, turkey.
    const helpers = {
      ovenDoorOpen: world.field.ovenDoorOpen,
      ovenDoorPhase: world.field.ovenDoorPhase,
      knifePhase: world.field.knifePhase,
    };
    drawHazards(ctx, world.field.field, helpers, world.time);
    drawFarmer(ctx, farmer);
    drawTurkey(ctx, turkey, world.time);

    if (world.screen === 'playing' || world.screen === 'caught' || world.screen === 'escaped') {
      drawHUD(ctx, {
        score: score(),
        distanceM: world.distanceM,
        stageName: CONFIG.STAGES[world.stageIdx].name,
        lives: Math.max(0, world.lives),
        livesMax: CONFIG.LIVES_START,
        combo: world.field.field.combo,
        multiplier: world.field.comboMultiplier(),
        muted: audio.isMuted(),
        popups: world.popups,
        banner: world.bannerLife > 0 ? world.banner : null,
        bannerSub: world.bannerSub,
        bannerLife: world.bannerLife,
      });
    }
    if (world.screen === 'title') drawTitle(ctx, world.time);
    else if (world.screen === 'caught') drawCaught(ctx, {
      distanceM: world.distanceM,
      score: score(),
      bestCombo: world.bestCombo,
    });
    else if (world.screen === 'escaped') drawEscaped(ctx, {
      distanceM: world.distanceM,
      score: score(),
      lives: Math.max(0, world.lives),
      bestCombo: world.bestCombo,
    });
    if (world.paused && world.screen === 'playing') drawPaused(ctx);
    void W;
    void H;
  }

  // Apply a deterministic screenshot state (?shot=...&seed=...).
  function applyShot(name, seed) {
    const setup = shotSetup(name, seed);
    resetRun(seed);
    world.shotMode = true;
    world.screen = setup.screen;
    world.distanceM = setup.distanceM;
    world.bonusScore = setup.score - Math.floor(setup.distanceM);
    world.lives = setup.lives;
    world.bestCombo = setup.bestCombo || 0;
    world.stageIdx = stageIndex(setup.distanceM);
    world.time = name === 'play' ? 12.4 : 3.0;
    const t = turkey.state;
    t.lane = setup.turkey.lane;
    t.laneFrom = setup.turkey.laneFrom;
    t.laneBlend = setup.turkey.laneBlend;
    t.y =
      CONFIG.LANE_Y[setup.turkey.laneFrom] +
      (CONFIG.LANE_Y[setup.turkey.lane] - CONFIG.LANE_Y[setup.turkey.laneFrom]) * setup.turkey.laneBlend;
    t.jumpY = setup.turkey.jumpY || 0;
    t.ducking = !!setup.turkey.ducking;
    t.hurtTimer = setup.turkey.hurtTimer || 0;
    t.wiggleTimer = setup.turkey.wiggleTimer || 0;
    if (setup.turkey.wiggleTimer) t.wiggleTimer = setup.turkey.wiggleTimer;
    // Forced hazards, placed exactly where the shot needs them.
    for (const fh of setup.forcedHazards) {
      const base = {
        kind: fh.kind,
        lane: fh.lane,
        x: fh.x,
        y: CONFIG.LANE_Y[fh.lane],
        passed: false,
        collected: false,
        age: fh.age || 0,
        hitDone: false,
        w: 50,
        h: 60,
      };
      if (fh.kind === 'fence') {
        base.w = CONFIG.FENCE_W;
        base.h = CONFIG.FENCE_H;
      } else if (fh.kind === 'crate') {
        base.w = CONFIG.CRATE_W;
        base.h = CONFIG.CRATE_H;
      } else if (fh.kind === 'oven') {
        base.w = CONFIG.OVEN_W;
        base.h = 260;
        base.y = CONFIG.LANE_Y[1];
      } else if (fh.kind === 'knife') {
        base.w = CONFIG.KNIFE_W;
        base.h = 120;
      } else {
        base.w = CONFIG.CORN_W;
        base.h = CONFIG.CORN_H;
      }
      world.field.field.hazards.push(base);
    }
    for (const pot of setup.forcedPots) farmer.state.pots.push(pot);
    if (setup.screen === 'escaped') {
      farmer.state.x = CONFIG.FARMER_X - 60; // the farmer lags behind, beaten
    }
  }

  // Fixed-timestep loop.
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const elapsed = Math.min(0.25, (now - last) / 1000);
    last = now;
    acc += elapsed;
    let steps = 0;
    while (acc >= CONFIG.STEP_S && steps < CONFIG.MAX_STEPS_PER_FRAME) {
      update(CONFIG.STEP_S);
      acc -= CONFIG.STEP_S;
      steps++;
    }
    if (steps === CONFIG.MAX_STEPS_PER_FRAME) acc = 0;
    render();
    requestAnimationFrame(frame);
  }

  function resize() {
    const scale = Math.min(window.innerWidth / CONFIG.VIEW_W, window.innerHeight / CONFIG.VIEW_H);
    canvas.width = CONFIG.VIEW_W;
    canvas.height = CONFIG.VIEW_H;
    canvas.style.width = `${Math.floor(CONFIG.VIEW_W * scale)}px`;
    canvas.style.height = `${Math.floor(CONFIG.VIEW_H * scale)}px`;
  }

  window.addEventListener('resize', resize);
  resize();

  return {
    world,
    turkey,
    farmer,
    start: () => requestAnimationFrame(frame),
    startGame,
    applyShot,
    getScreen: () => world.screen,
    getScore: score,
    getDistanceM: () => world.distanceM,
    getLives: () => world.lives,
    getCombo: () => world.field.field.combo,
    forceCaught: () => {
      world.lives = 0;
      endCaught('test');
    },
    forceEscaped: () => endEscaped(),
  };
}
