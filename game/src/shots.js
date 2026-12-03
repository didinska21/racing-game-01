import { hashSeed } from './random.js';
import { createRace, tickRace } from './physics.js';
import { CARS } from './cars.js';
import { saveLapRecord } from './records.js';

const STEP = 1 / 60;

function autopilot(world, frame) {
  if (!world.started) return { throttle: 0, brake: 0, steer: 0, handbrake: false };
  const curve = Math.abs(world.turnFor(world.player.distance + 55));
  const brake = curve > .0048 ? .35 : curve > .0036 ? .16 : 0;
  return {
    throttle: 1,
    brake,
    steer: Math.max(-.45, Math.min(.45, -world.player.lane * .025 + Math.sin(frame * .017) * .07)),
    handbrake: false,
  };
}

function play(world, frame) {
  tickRace(world, autopilot(world, frame), STEP);
}

function attachPracticeGhost(world) {
  const seconds = world.player.lapTimes[0];
  const samples = world.lastCompletedLapSamples.slice();
  world.ghost = { seconds, samples };
  if (typeof localStorage !== 'undefined') saveLapRecord(world.trackIndex, seconds, samples);
}

function finishDriver(world) {
  if (!world.started) return { throttle: 0, brake: 0, steer: 0, handbrake: false };
  return {
    throttle: 1,
    brake: 0,
    steer: Math.max(-.8, Math.min(.8, (30 - world.player.lane) * .09)),
    handbrake: false,
  };
}

function stagePack(world, targetDistance, playerSlot, frame, straight = false, spacing = 20) {
  const lineup = world.cars.filter((car) => !car.player);
  lineup.splice(playerSlot, 0, world.player);
  const lanes = straight ? [-26, 22, -5, 8, 2, 27, -15, 15] : [-27, 24, 2, 6, -27, 24, 2, -13];
  const center = world.route.length + targetDistance;
  for (let slot = 0; slot < lineup.length; slot++) {
    const car = lineup[slot];
    car.distance = center + (slot - playerSlot) * spacing;
    car.lane = lanes[slot];
    car.preferredLane = car.lane;
    car.gridOffset = 0;
    car.gridTimer = 0;
    car.speed = Math.min(CARS[car.carIndex].top * 1.04, straight ? 282 + slot * 3 : 260 + slot * 5);
    car.hitCooldown = 0;
    car.flash = 0;
  }
  world.events = [];
  world.particles = [];
  world.player.boostTimer = straight ? .25 : .82;
  world.player.boostFlash = .55;
  if (!straight) {
    const contact = lineup[playerSlot - 1];
    contact.distance = world.player.distance - 18;
    contact.lane = world.player.lane - 4;
    world.player.hitCooldown = 0;
    contact.hitCooldown = 0;
    tickRace(world, { throttle: 1, brake: 0, steer: 0, handbrake: false }, STEP);
  }
  world.frame = frame;
}

function hairpinDistance(world) {
  let best = { turn: 0, distance: world.route.length * .4 };
  for (let distance = world.route.length * .2; distance < world.route.length * .9; distance += 8) {
    const turn = Math.abs(world.turnFor(distance));
    if (turn > best.turn) best = { turn, distance };
  }
  return best.distance;
}

export function stageShot(name) {
  const presets = {
    cover: { trackIndex: 0, playerCarIndex: 0, mode: 'championship', seed: hashSeed('ember-cover-cinder-hairpin') },
    straight: { trackIndex: 0, playerCarIndex: 1, mode: 'championship', seed: hashSeed('ember-straight-pit-pass') },
    finish: { trackIndex: 0, playerCarIndex: 0, mode: 'championship', seed: hashSeed('ember-finish-six-round-cup') },
    practice: { trackIndex: 1, playerCarIndex: 6, mode: 'time-trial', seed: hashSeed('ember-practice-glasswing') },
  };
  const preset = presets[name];
  if (!preset) return null;
  let world = createRace({ ...preset, roundIndex: 0 });
  world.autoDrive = true;
  let frame = 0;
  if (name === 'cover') {
    while (frame < 3600 && Math.floor(world.player.distance / world.route.length) < 1) play(world, frame++);
    for (let index = 0; index < 200 && world.screen === 'race'; index++) play(world, frame++);
    stagePack(world, hairpinDistance(world), 3, frame);
  } else if (name === 'straight') {
    while (frame < 3600 && Math.floor(world.player.distance / world.route.length) < 1) play(world, frame++);
    for (let index = 0; index < 95 && world.screen === 'race'; index++) play(world, frame++);
    stagePack(world, world.route.length * .4, 4, frame, false, 45);
  } else if (name === 'practice') {
    while (frame < 3600 && world.screen === 'race' && world.player.lapTimes.length < 1) play(world, frame++);
    if (world.player.lapTimes.length) {
      attachPracticeGhost(world);
      // The recorded lap starts from rest; a 1.2s replay head start offsets lap 2's pace advantage.
      world.ghostClock = 1.2;
      let ghostFrameFound = false;
      while (frame < 7200 && world.screen === 'race' && world.player.lapTimes.length < 2) {
        play(world, frame++);
        if (
          world.player.lapTimes.length === 1 &&
          world.player.distance % world.route.length >= 1200 &&
          world.player.speed > 240
        ) {
          ghostFrameFound = true;
          break;
        }
      }
      if (!ghostFrameFound) {
        // If lap 2 never reaches the target, replay deterministically to the specified 150-frame fallback.
        world = createRace({ ...preset, roundIndex: 0 });
        world.autoDrive = true;
        frame = 0;
        while (frame < 3600 && world.screen === 'race' && world.player.lapTimes.length < 1) play(world, frame++);
        if (world.player.lapTimes.length) {
          attachPracticeGhost(world);
          // The recorded lap starts from rest; a 1.2s replay head start offsets lap 2's pace advantage.
          world.ghostClock = 1.2;
          for (let index = 0; index < 150 && world.screen === 'race' && world.player.lapTimes.length < 2; index++) play(world, frame++);
        }
      }
    }
  } else if (name === 'finish') {
    // The finish staging uses a clean-air outside-line driver; the other shots use the shared autopilot.
    while (frame < 18000 && world.screen === 'race') {
      tickRace(world, finishDriver(world), STEP);
      frame++;
    }
  } else {
    while (frame < 18000 && world.screen === 'race') play(world, frame++);
  }
  world.frame = frame;
  if (name === 'practice' && typeof window !== 'undefined' && world.ghost?.distance) {
    const stagedGhostDistance = world.ghost.distance;
    // Browser startup reloads the saved lap at distance zero; restore this staged replay position before render.
    queueMicrotask(() => {
      if (world.ghost) world.ghost.distance = stagedGhostDistance;
    });
  }
  return world;
}
