import { createSoundRig } from './audio.js';
import { createInput } from './input.js';
import { CARS } from './cars.js';
import { formatTime } from './config.js';
import { createRace, tickRace } from './physics.js';
import { loadLapRecord, saveLapRecord } from './records.js';
import { renderGame, renderMenu } from './render.js';
import { stageShot } from './shots.js';
import { TRACKS } from './tracks.js';
import { hashSeed } from './random.js';

const canvas = document.querySelector('#race');
const context = canvas.getContext('2d', { alpha: false });
canvas.width = 1280;
canvas.height = 720;
const input = createInput(canvas);
const sound = createSoundRig();
const shotName = new URLSearchParams(location.search).get('shot');
const stagedWorld = shotName ? stageShot(shotName) : null;
const app = {
  screen: stagedWorld ? 'race' : 'track',
  tracks: TRACKS,
  selectedTrack: stagedWorld?.trackIndex ?? 0,
  selectedCar: stagedWorld?.playerCarIndex ?? 0,
  selectedMode: 'championship',
  bestTrial: null,
  world: stagedWorld,
  resultAction: null,
  previousKeys: new Set(),
  championship: null,
  lastCountdown: 4,
  soundedEvents: new WeakSet(),
  shotName,
};

function loadTrial(world) {
  const record = loadLapRecord(world.trackIndex);
  world.ghost = record ? { seconds: record.seconds, samples: record.samples, distance: 0 } : null;
  return record;
}

if (app.world) {
  app.selectedMode = app.world.mode;
  app.bestTrial = app.world.mode === 'time-trial' ? loadTrial(app.world) : null;
}

function startRace({ trackIndex = app.selectedTrack, carIndex = app.selectedCar, mode = app.selectedMode, roundIndex = 0, championship = null, seed = Date.now() } = {}) {
  app.selectedTrack = trackIndex;
  app.selectedCar = carIndex;
  app.selectedMode = mode;
  app.championship = championship;
  app.world = createRace({ trackIndex, playerCarIndex: carIndex, mode, roundIndex, championship, seed: typeof seed === 'number' ? seed >>> 0 : hashSeed(String(seed)) });
  if (mode === 'time-trial') app.bestTrial = loadTrial(app.world);
  app.screen = 'race';
  app.lastCountdown = 4;
  app.soundedEvents = new WeakSet();
}

function restartRace() {
  const world = app.world;
  if (!world) return;
  const retained = world.mode === 'championship' ? world.championship : null;
  startRace({ trackIndex: world.trackIndex, carIndex: world.playerCarIndex, mode: world.mode, roundIndex: world.roundIndex, championship: retained, seed: Date.now() });
}

function advanceChampionship() {
  const world = app.world;
  if (!world) return;
  if (world.roundIndex >= 5) {
    app.world = null;
    app.championship = null;
    app.screen = 'track';
    return;
  }
  const nextRound = world.roundIndex + 1;
  startRace({ trackIndex: nextRound, carIndex: world.playerCarIndex, mode: 'championship', roundIndex: nextRound, championship: world.championship, seed: Date.now() + nextRound });
}

function continueFromResults() {
  const world = app.world;
  if (!world || world.screen !== 'results') return;
  if (world.mode === 'championship') advanceChampionship();
  else restartRace();
}

function pointInBox(point, x, y, width, height) {
  return point.x >= x && point.x <= x + width && point.y >= y && point.y <= y + height;
}

function handleMenuPointer(point) {
  if (app.screen === 'track') {
    for (let index = 0; index < TRACKS.length; index++) {
      const column = index % 3;
      const row = Math.floor(index / 3);
      const x = 45 + column * 398;
      const y = 177 + row * 226;
      if (pointInBox(point, x, y, 374, 206)) {
        app.selectedTrack = index;
        app.bestTrial = loadLapRecord(index);
        app.screen = 'cars';
        return;
      }
    }
  } else if (app.screen === 'cars') {
    for (let index = 0; index < CARS.length; index++) {
      const x = 45 + (index % 4) * 300;
      const y = 184 + Math.floor(index / 4) * 222;
      if (pointInBox(point, x, y, 278, 196)) {
        app.selectedCar = index;
        return;
      }
    }
    if (pointInBox(point, 42, 651, 1196, 44)) app.screen = 'mode';
  } else if (app.screen === 'mode') {
    if (point.y >= 234 && point.y <= 542) {
      const index = Math.max(0, Math.min(2, Math.floor((point.x - 52) / 397)));
      app.selectedMode = ['championship', 'time-trial', 'practice'][index];
      return;
    }
    if (pointInBox(point, 42, 651, 1196, 44)) {
      const firstTrack = app.selectedMode === 'championship' ? 0 : app.selectedTrack;
      startRace({ trackIndex: firstTrack, carIndex: app.selectedCar, mode: app.selectedMode, seed: Date.now() });
    }
  }
}

function storeCompletedTrialLap(world, previousLaps) {
  if (world.mode !== 'time-trial' || world.player.lapTimes.length <= previousLaps) return;
  const seconds = world.player.lapTimes.at(-1);
  const samples = world.lastCompletedLapSamples.length ? world.lastCompletedLapSamples : [0, world.route.length];
  const record = saveLapRecord(world.trackIndex, seconds, samples);
  app.bestTrial = record;
  if (record && !world.ghost) world.ghost = { ...record, distance: 0 };
}

function playRaceSounds(world, wasStarted) {
  if (!wasStarted && world.started) sound.green();
  const countdownNumber = Math.max(0, Math.ceil(world.countdown) - 1);
  if (!world.started && countdownNumber > 0 && countdownNumber < app.lastCountdown) sound.countdown();
  app.lastCountdown = countdownNumber;
  for (const event of world.events) {
    if (app.soundedEvents.has(event)) continue;
    app.soundedEvents.add(event);
    if (event.type === 'boost') sound.boost();
    if (event.type === 'collision') sound.collision();
  }
  sound.update(world.player.speed, world.player.boostTimer > 0);
}

function handleKeyboard() {
  const pressed = (key) => input.pressed(key) && !app.previousKeys.has(key);
  if (pressed('m')) sound.toggleMute();
  if (pressed('r')) {
    if (app.world) restartRace();
    else if (app.screen === 'track') app.selectedTrack = 0;
  }
  if (pressed('escape') && app.screen !== 'race') {
    app.screen = app.screen === 'mode' ? 'cars' : app.screen === 'cars' ? 'track' : 'track';
  }
  app.previousKeys = new Set(['r','m','escape'].filter((key) => input.pressed(key)));
}

function frame(now) {
  const elapsed = Math.min(.05, Math.max(0, (now - (frame.last ?? now)) / 1000));
  frame.last = now;
  handleKeyboard();
  const pointer = input.consumePointer();
  if (pointer) {
    sound.wake();
    if (app.world?.screen === 'results') {
      if (!app.resultAction || pointInBox(pointer, app.resultAction.x, app.resultAction.y, app.resultAction.width, app.resultAction.height) || pointer.y > 590) continueFromResults();
    } else if (app.world?.screen === 'race') {
      // The canvas stays focused on the race; the mute toggle remains available from the keyboard.
    } else {
      handleMenuPointer(pointer);
    }
  }

  if (app.world?.screen === 'race' && !app.shotName) {
    frame.accumulator = (frame.accumulator ?? 0) + elapsed;
    while (frame.accumulator >= 1 / 60) {
      const beforeLaps = app.world.player.lapTimes.length;
      const wasStarted = app.world.started;
      tickRace(app.world, input.controls(), 1 / 60);
      storeCompletedTrialLap(app.world, beforeLaps);
      playRaceSounds(app.world, wasStarted);
      frame.accumulator -= 1 / 60;
    }
  }

  if (app.world) renderGame(context, app.world, app, sound);
  else renderMenu(context, app);
  requestAnimationFrame(frame);
}

Object.defineProperty(window, 'emberGrandPrix', {
  configurable: false,
  value: Object.freeze({ get world() { return app.world; }, get screen() { return app.screen; }, get app() { return app; } }),
});

requestAnimationFrame(frame);
