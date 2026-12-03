import { hashSeed } from './random.js';
import { createRace, tickRace } from './physics.js';
import { CARS } from './cars.js';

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

function stagePack(world, targetDistance, playerSlot, frame, straight = false) {
  const lineup = world.cars.filter((car) => !car.player);
  lineup.splice(playerSlot, 0, world.player);
  const lanes = straight ? [-26, 22, -5, 8, 2, 27, -15, 15] : [-27, 24, 2, 6, -27, 24, 2, -13];
  const center = world.route.length + targetDistance;
  for (let slot = 0; slot < lineup.length; slot++) {
    const car = lineup[slot];
    car.distance = center + (slot - playerSlot) * 20;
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

function longestStraightMidpoint(world) {
  const step = 8;
  let start = null;
  let best = { length: 0, middle: world.route.length * .25 };
  for (let distance = 0; distance <= world.route.length; distance += step) {
    if (Math.abs(world.turnFor(distance)) < .002) {
      if (start === null) start = distance;
    } else if (start !== null) {
      if (distance - start > best.length) best = { length: distance - start, middle: (start + distance) * .5 };
      start = null;
    }
  }
  return best.middle;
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
    finish: { trackIndex: 0, playerCarIndex: 2, mode: 'championship', seed: hashSeed('ember-finish-six-round-cup') },
    practice: { trackIndex: 1, playerCarIndex: 6, mode: 'practice', seed: hashSeed('ember-practice-glasswing') },
  };
  const preset = presets[name];
  if (!preset) return null;
  const world = createRace({ ...preset, roundIndex: 0 });
  world.autoDrive = true;
  let frame = 0;
  if (name === 'cover') {
    while (frame < 3600 && Math.floor(world.player.distance / world.route.length) < 1) play(world, frame++);
    for (let index = 0; index < 200 && world.screen === 'race'; index++) play(world, frame++);
    stagePack(world, hairpinDistance(world), 3, frame);
  } else if (name === 'straight') {
    while (frame < 1400 && world.player.distance < world.route.length * .075) play(world, frame++);
    for (let index = 0; index < 95 && world.screen === 'race'; index++) play(world, frame++);
    stagePack(world, longestStraightMidpoint(world), 4, frame, true);
  } else if (name === 'practice') {
    while (frame < 950 && world.player.distance < world.route.length * .08) play(world, frame++);
    for (let index = 0; index < 180 && world.screen === 'race'; index++) play(world, frame++);
  } else {
    while (frame < 18000 && world.screen === 'race') play(world, frame++);
  }
  world.frame = frame;
  return world;
}
