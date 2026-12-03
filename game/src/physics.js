import { BOOST_MULTIPLIER, BOOST_SECONDS, COUNTDOWN_SECONDS, FALSE_START_SECONDS, LAPS_PER_RACE, POINTS, ROAD_HALF_WIDTH, clamp } from './config.js';
import { CARS } from './cars.js';
import { seededRandom } from './random.js';
import { buildTrackRoute, pointAt, turnAt, TRACKS } from './tracks.js';
import { rivalControls, RIVALS } from './rival-ai.js';

const gridLane = [-17, 17, -17, 17, -17, 17, -17, 17];

function makeCar(id, carIndex, rival, player) {
  return {
    id, carIndex, rival, player, name: player ? 'YOU' : rival.name, profile: rival,
    distance: 0, speed: 0, lane: gridLane[id] ?? 0, preferredLane: gridLane[id] ?? 0,
    gridOffset: -id * 26, gridTimer: COUNTDOWN_SECONDS + 1.25, lapStartedAt: 0, lapTimes: [],
    finishTime: null, mistakeTime: 0, errorSide: 0, boostTimer: 0, boostFlash: 0,
    flash: 0, hitCooldown: 0, drift: 0, markTimer: 0, tyreMarks: [],
    lastPadLap: Array(3).fill(-1), speedLines: 0,
  };
}

export function createRace({ trackIndex = 0, playerCarIndex = 0, mode = 'championship', seed = 20261202, championship = null, roundIndex = 0 } = {}) {
  return setupRace(trackIndex, playerCarIndex, mode, seed, championship, roundIndex);
}

function setupRace(trackIndex, playerCarIndex, mode, seed, championship, roundIndex) {
  const track = TRACKS[trackIndex] ?? TRACKS[0];
  const route = buildTrackRoute(track);
  const random = seededRandom(seed);
  const player = makeCar(0, playerCarIndex, null, true);
  const activeRivals = mode === 'practice' || mode === 'time-trial' ? [] : RIVALS;
  const rivals = activeRivals.map((profile, index) => {
    let carIndex = (playerCarIndex + index + 1) % CARS.length;
    return makeCar(index + 1, carIndex, profile, false);
  });
  const cars = [player, ...rivals];
  return {
    screen: 'race', trackIndex, track, route, mode, playerCarIndex, player, cars,
    random, raceTime: 0, countdown: COUNTDOWN_SECONDS, started: false, falseStart: false,
    penalty: 0, finishWait: null, results: null, roundIndex,
    championship: championship ?? { points: Object.fromEntries(['YOU', ...RIVALS.map((rival) => rival.name)].map((name) => [name, 0])), rounds: [] },
    events: [], boostPads: [.13, .48, .78].map((fraction, index) => ({ index, distance: route.length * fraction })),
    particles: [], previousScreen: 'race', lapPulse: 0, ghost: null, ghostClock: 0,
    currentGhostSamples: [], lastCompletedLapSamples: [], autoDrive: false, frame: 0,
    turnFor: (distance) => turnAt(route, distance),
  };
}

export function getCarPose(world, car, includeGrid = true) {
  const distance = car.distance + (includeGrid && car.gridTimer > 0 ? car.gridOffset : 0);
  const base = pointAt(world.route, distance);
  const x = base.x + base.nx * car.lane;
  const y = base.y + base.ny * car.lane;
  return { ...base, x, y, angle: Math.atan2(base.ty, base.tx), distance };
}

function addTyreMark(world, car) {
  const pose = getCarPose(world, car, false);
  car.tyreMarks.push({ x: pose.x - pose.tx * 11, y: pose.y - pose.ty * 11, nx: pose.nx, ny: pose.ny, life: 3.1, hue: car.player ? '#43303a' : '#3a3442' });
  if (car.tyreMarks.length > 38) car.tyreMarks.shift();
}

function startBoost(world, car, pad) {
  car.boostTimer = BOOST_SECONDS;
  car.boostFlash = .55;
  world.events.push({ type: 'boost', carId: car.id, time: .4, pad: pad.index });
}

function testBoostPads(world, car, oldDistance, newDistance) {
  for (const pad of world.boostPads) {
    const startLap = Math.floor(oldDistance / world.route.length);
    const endLap = Math.floor(newDistance / world.route.length);
    for (let lap = startLap; lap <= endLap; lap++) {
      const padAt = lap * world.route.length + pad.distance;
      if (padAt > oldDistance && padAt <= newDistance && car.lastPadLap[pad.index] !== lap) {
        car.lastPadLap[pad.index] = lap;
        startBoost(world, car, pad);
      }
    }
  }
}

function moveVehicle(world, car, controls, dt) {
  const spec = CARS[car.carIndex];
  const oldDistance = car.distance;
  const curvature = world.turnFor(car.distance + 16);
  const bend = Math.abs(curvature);
  const safeSpeed = Math.sqrt((spec.grip * .58) / Math.max(.00018, bend));
  const boost = car.boostTimer > 0;
  const targetLimit = Math.min(spec.top, safeSpeed + spec.top * .08) * (boost ? BOOST_MULTIPLIER : 1);
  const throttle = controls.throttle ? controls.throttle : 0;
  if (throttle > 0) car.speed += spec.accel * 1.18 * throttle * dt;
  if (controls.brake > 0) car.speed -= spec.top * 1.08 * controls.brake * dt;
  car.speed -= car.speed * (car.speed > targetLimit ? .34 : .075) * dt;
  if (car.speed > targetLimit) car.speed -= Math.min(car.speed - targetLimit, (car.speed - targetLimit) * .85 * dt);
  if (car.speed < 0) car.speed = Math.max(-spec.top * .18, car.speed);
  car.speed = clamp(car.speed, -spec.top * .2, spec.top * 1.03);

  const steering = controls.steer || 0;
  const driftInput = controls.handbrake || Math.abs(steering) > .68;
  car.drift = Math.max(0, car.drift - dt * (driftInput ? .12 : .75));
  if (driftInput && car.speed > 100) car.drift = Math.min(1, car.drift + dt * 1.7);
  const steeringGrip = spec.grip / 210;
  car.lane += steering * (58 + car.speed * .21) * steeringGrip * dt;
  car.lane -= car.lane * (driftInput ? .12 : .75) * dt;

  const lateralLoad = car.speed * car.speed * bend;
  const gripLimit = spec.grip * 1.7;
  if (lateralLoad > gripLimit && car.speed > 120) {
    const outside = Math.sign(curvature || 1);
    const slide = Math.min(36, (lateralLoad - gripLimit) / Math.max(60, car.speed) * .14);
    car.lane += outside * slide * dt;
    car.drift = Math.min(1, car.drift + dt * .9);
  }

  const offRoad = Math.abs(car.lane) > ROAD_HALF_WIDTH;
  if (offRoad) {
    car.speed *= Math.max(.88, 1 - dt * .9);
    car.lane = clamp(car.lane, -86, 86);
    car.drift = Math.max(car.drift, .38);
  }
  if (boost) car.speed = Math.min(spec.top * BOOST_MULTIPLIER, car.speed + 60 * dt);
  car.distance += car.speed * dt;
  car.boostTimer = Math.max(0, car.boostTimer - dt);
  car.boostFlash = Math.max(0, car.boostFlash - dt);
  car.flash = Math.max(0, car.flash - dt);
  car.hitCooldown = Math.max(0, car.hitCooldown - dt);
  car.gridTimer = Math.max(0, car.gridTimer - dt);
  if (car.speed > 185) car.speedLines = Math.min(1, car.speedLines + dt * .8);
  else car.speedLines = Math.max(0, car.speedLines - dt * 1.8);

  testBoostPads(world, car, oldDistance, car.distance);
  const oldLap = Math.floor(oldDistance / world.route.length);
  const newLap = Math.floor(car.distance / world.route.length);
  if (newLap > oldLap) {
    const lapTime = Math.max(.01, world.raceTime + world.penalty - car.lapStartedAt);
    car.lapTimes.push(lapTime);
    car.lapStartedAt = world.raceTime + world.penalty;
    if (car.player) {
      world.lapPulse = 1;
      world.events.push({ type: 'lap', carId: car.id, time: .85, lap: newLap });
      if (world.mode === 'time-trial') {
        world.lastCompletedLapSamples = world.currentGhostSamples.slice();
        world.currentGhostSamples = [];
        world.ghostClock = 0;
      }
    }
  }
  if (car.distance >= world.route.length * LAPS_PER_RACE && car.finishTime === null) {
    car.finishTime = world.raceTime + world.penalty;
    car.speed = 0;
  }
  car.markTimer -= dt;
  if ((car.drift > .32 || offRoad) && car.markTimer <= 0) {
    addTyreMark(world, car);
    car.markTimer = .075;
    if (car.player && car.drift > .48 && world.random() < .52) {
      const pose = getCarPose(world, car, false);
      world.particles.push({ x: pose.x - pose.tx * 12, y: pose.y - pose.ty * 12, vx: -pose.nx * steering * 10, vy: -pose.ny * steering * 10, life: .55 + world.random() * .4, maxLife: .9, size: 3 + world.random() * 5, color: world.random() < .5 ? '#f4e7dc' : '#ffc27b' });
    }
  }
}

function resolveContacts(world) {
  const cars = world.cars;
  for (let aIndex = 0; aIndex < cars.length; aIndex++) {
    const a = cars[aIndex];
    const aPose = getCarPose(world, a, false);
    for (let bIndex = aIndex + 1; bIndex < cars.length; bIndex++) {
      const b = cars[bIndex];
      if (a.hitCooldown > 0 || b.hitCooldown > 0 || Math.abs(a.distance - b.distance) > 23 || Math.abs(a.lane - b.lane) > 17) continue;
      const bPose = getCarPose(world, b, false);
      if (Math.hypot(aPose.x - bPose.x, aPose.y - bPose.y) > 25) continue;
      const sign = Math.sign(a.lane - b.lane || (a.id % 2 ? 1 : -1));
      a.speed *= .82; b.speed *= .82;
      a.lane += sign * 11; b.lane -= sign * 11;
      a.flash = .8; b.flash = .8; a.hitCooldown = .36; b.hitCooldown = .36;
      world.events.push({ type: 'collision', carId: a.id, otherId: b.id, x: (aPose.x + bPose.x) * .5, y: (aPose.y + bPose.y) * .5, time: .45 });
      world.particles.push(...Array.from({ length: 7 }, (_, spark) => {
        const angle = spark / 7 * Math.PI * 2 + world.random() * .45;
        return { x: (aPose.x + bPose.x) * .5, y: (aPose.y + bPose.y) * .5, vx: Math.cos(angle) * (25 + world.random() * 65), vy: Math.sin(angle) * (25 + world.random() * 65), life: .23 + world.random() * .24, maxLife: .47, size: 2 + world.random() * 2, color: spark % 2 ? '#ffef99' : '#ff7650' };
      }));
    }
  }
}

function updateChampionship(world) {
  const order = sortedCars(world);
  const round = { circuit: world.track.name, order: order.map((car, index) => ({ name: car.name, place: index + 1, points: POINTS[index] ?? 0, time: car.finishTime })) };
  for (let index = 0; index < order.length; index++) {
    const car = order[index];
    world.championship.points[car.name] = (world.championship.points[car.name] ?? 0) + (POINTS[index] ?? 0);
  }
  world.championship.rounds.push(round);
  return round;
}

function finishRace(world) {
  for (const car of world.cars) {
    if (car.finishTime === null) {
      const remaining = Math.max(0, world.route.length * LAPS_PER_RACE - car.distance);
      car.finishTime = world.raceTime + world.penalty + remaining / Math.max(100, car.speed);
    }
  }
  const round = world.mode === 'championship' ? updateChampionship(world) : null;
  world.results = { order: sortedCars(world), round, champion: world.roundIndex >= 5 };
  world.screen = 'results';
}

export function sortedCars(world) {
  return [...world.cars].sort((a, b) => {
    if (a.finishTime !== null && b.finishTime !== null) return a.finishTime - b.finishTime;
    if (a.finishTime !== null) return -1;
    if (b.finishTime !== null) return 1;
    return b.distance - a.distance;
  });
}

export function tickRace(world, input, dt = 1 / 60) {
  if (world.screen !== 'race') return;
  world.frame++;
  world.events = world.events.filter((event) => (event.time -= dt) > 0);
  world.lapPulse = Math.max(0, world.lapPulse - dt * 1.5);
  for (const car of world.cars) for (const mark of car.tyreMarks) mark.life -= dt;
  for (const car of world.cars) car.tyreMarks = car.tyreMarks.filter((mark) => mark.life > 0);
  for (const particle of world.particles) {
    particle.x += particle.vx * dt; particle.y += particle.vy * dt;
    particle.vx *= .96; particle.vy *= .96; particle.life -= dt;
  }
  world.particles = world.particles.filter((particle) => particle.life > 0);

  if (!world.started) {
    if (input.throttle && !world.falseStart) {
      world.falseStart = true;
      world.penalty = FALSE_START_SECONDS;
      world.events.push({ type: 'false-start', carId: world.player.id, time: 1.3 });
    }
    world.countdown -= dt;
    if (world.countdown <= 0) {
      world.started = true;
      world.raceTime = 0;
      for (const car of world.cars) car.lapStartedAt = world.penalty;
    }
    return;
  }

  world.raceTime += dt;
  world.ghostClock += dt;
  if (world.mode === 'time-trial' && world.frame % 2 === 0) world.currentGhostSamples.push(world.player.distance % world.route.length);
  if (world.mode === 'time-trial' && world.ghost?.samples?.length) {
    world.ghost.distance = world.ghost.samples[Math.min(world.ghost.samples.length - 1, Math.floor(world.ghostClock * 30))] ?? 0;
  }
  if (world.player.finishTime === null) moveVehicle(world, world.player, input, dt);
  for (const rival of world.cars.filter((car) => !car.player && car.finishTime === null)) {
    moveVehicle(world, rival, rivalControls(world, rival, dt), dt);
  }
  resolveContacts(world);
  if (world.player.finishTime !== null && world.finishWait === null) world.finishWait = 0;
  if (world.finishWait !== null) {
    world.finishWait += dt;
    if (world.finishWait > 6.5 || world.cars.every((car) => car.finishTime !== null)) finishRace(world);
  }
}
