import { CARS, drawCar } from './cars.js';
import { PALETTE, VIEW, formatTime } from './config.js';
import { getCarPose, sortedCars } from './physics.js';
import { buildTrackRoute, pointAt, turnAt } from './tracks.js';

const font = '"Arial Narrow", "Aptos", system-ui, sans-serif';
const text = (ctx, value, x, y, size = 16, color = PALETTE.cream, weight = 600, align = 'left') => {
  ctx.fillStyle = color; ctx.font = `${weight} ${size}px ${font}`; ctx.textAlign = align; ctx.textBaseline = 'alphabetic'; ctx.fillText(value, x, y);
};

function panel(ctx, x, y, width, height, fill = 'rgba(24,18,38,.94)', stroke = 'rgba(255,210,153,.14)', radius = 15) {
  ctx.beginPath(); ctx.roundRect(x, y, width, height, radius);
  ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke();
}

function drawMenuBackdrop(ctx, subtitle) {
  const sky = ctx.createLinearGradient(0, 0, 0, 720);
  sky.addColorStop(0, '#241932'); sky.addColorStop(.55, '#673d4b'); sky.addColorStop(1, '#ed8c59');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = 'rgba(255,190,115,.82)'; ctx.beginPath(); ctx.arc(1080, 123, 75, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,219,158,.24)'; ctx.beginPath(); ctx.arc(1080, 123, 104, 0, Math.PI * 2); ctx.fill();
  for (let index = 0; index < 34; index++) {
    const x = (index * 191 + 83) % 1280;
    const y = 330 + ((index * 89) % 365);
    ctx.fillStyle = index % 2 ? 'rgba(28,22,42,.28)' : 'rgba(69,37,52,.22)';
    ctx.beginPath(); ctx.ellipse(x, y, 40 + (index % 4) * 13, 18 + (index % 5) * 8, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = 'rgba(21,17,34,.73)'; ctx.fillRect(0, 0, 1280, 96);
  text(ctx, 'EMBER', 46, 52, 20, '#ffc45e', 900);
  text(ctx, 'GRAND PRIX', 46, 82, 30, '#fff3df', 900);
  text(ctx, subtitle, 289, 66, 13, '#d5bfce', 700);
  text(ctx, 'SIX CIRCUITS  ·  EIGHT MACHINES  ·  THREE LAPS', 1234, 67, 12, '#ffe5be', 800, 'right');
}

function drawMiniTrack(ctx, track, x, y, width, height, chosen = false) {
  const path = track.points;
  ctx.save();
  ctx.beginPath();
  path.forEach(([px, py], index) => {
    const sx = x + 10 + px * (width - 20);
    const sy = y + 10 + py * (height - 20);
    if (index === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
  });
  ctx.closePath(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(0,0,0,.4)'; ctx.lineWidth = 18; ctx.stroke();
  ctx.strokeStyle = track.palette.edge; ctx.lineWidth = 14; ctx.stroke();
  ctx.strokeStyle = track.palette.road; ctx.lineWidth = 10; ctx.stroke();
  ctx.setLineDash([3, 6]); ctx.strokeStyle = chosen ? '#fff1d3' : 'rgba(255,241,211,.64)'; ctx.lineWidth = 1; ctx.stroke();
  ctx.restore();
}

function drawMenuFooter(ctx, left, right) {
  panel(ctx, 42, 651, 1196, 44, 'rgba(20,16,30,.78)', 'rgba(255,224,185,.15)', 12);
  text(ctx, left, 62, 679, 13, '#e8d7da', 650);
  text(ctx, right, 1217, 679, 13, '#ffc45e', 900, 'right');
}

function drawCircuitMenu(ctx, app) {
  drawMenuBackdrop(ctx, '01   /   CIRCUIT SELECTION');
  text(ctx, 'Pick your sunset', 50, 137, 29, '#fff4e3', 900);
  text(ctx, 'Every ribbon has a different rhythm. Learn the corner names before the lights.', 52, 160, 13, '#edced0', 600);
  for (let index = 0; index < app.tracks.length; index++) {
    const track = app.tracks[index];
    const column = index % 3;
    const row = Math.floor(index / 3);
    const x = 45 + column * 398;
    const y = 177 + row * 226;
    const selected = app.selectedTrack === index;
    panel(ctx, x, y, 374, 206, selected ? 'rgba(77,46,59,.96)' : 'rgba(27,22,39,.91)', selected ? '#ffc45e' : 'rgba(255,232,204,.15)', 14);
    drawMiniTrack(ctx, track, x + 12, y + 43, 168, 139, selected);
    text(ctx, `0${index + 1}`, x + 22, y + 29, 11, '#ffc45e', 900);
    text(ctx, track.name, x + 194, y + 37, 19, '#fff0da', 900);
    text(ctx, `${track.lengthKm.toFixed(2)} KM`, x + 194, y + 66, 12, '#ffc45e', 850);
    text(ctx, 'SIGNATURE CORNER', x + 194, y + 91, 9, '#bba9bd', 750);
    text(ctx, track.corner, x + 194, y + 109, 13, '#f4d9ce', 800);
    text(ctx, 'FAST SECTION', x + 194, y + 136, 9, '#bba9bd', 750);
    text(ctx, track.straight, x + 194, y + 154, 13, '#f4d9ce', 800);
    text(ctx, '3 BOOST PADS', x + 194, y + 181, 10, track.palette.light, 850);
  }
  drawMenuFooter(ctx, 'Click a circuit card to lock in the route.', 'CHOOSE A CAR  →');
}

function drawCarMenu(ctx, app) {
  drawMenuBackdrop(ctx, '02   /   MACHINE SELECTION');
  const track = app.tracks[app.selectedTrack];
  text(ctx, 'Choose your machine', 50, 137, 29, '#fff4e3', 900);
  text(ctx, `${track.name}  ·  ${track.lengthKm.toFixed(2)} KM  ·  ${track.corner.toUpperCase()}`, 52, 160, 13, '#edced0', 700);
  for (let index = 0; index < CARS.length; index++) {
    const car = CARS[index];
    const column = index % 4;
    const row = Math.floor(index / 4);
    const x = 45 + column * 300;
    const y = 184 + row * 222;
    const selected = app.selectedCar === index;
    panel(ctx, x, y, 278, 196, selected ? 'rgba(77,46,59,.96)' : 'rgba(27,22,39,.91)', selected ? '#ffc45e' : 'rgba(255,232,204,.15)', 14);
    text(ctx, `0${index + 1}`, x + 16, y + 25, 10, '#ffc45e', 900);
    drawCar(ctx, { carIndex: index }, x + 87, y + 77, 0, 1.65, { player: selected, shadow: car.color });
    text(ctx, car.name.toUpperCase(), x + 155, y + 48, 18, '#fff0da', 900);
    text(ctx, car.blurb.toUpperCase(), x + 155, y + 68, 9, car.trim, 850);
    const stats = [['TOP SPEED', car.top, 330], ['LAUNCH', car.accel, 260], ['GRIP', car.grip, 250]];
    for (let statIndex = 0; statIndex < stats.length; statIndex++) {
      const [label, value, ceiling] = stats[statIndex];
      const yy = y + 111 + statIndex * 23;
      text(ctx, label, x + 18, yy, 9, '#bba9bd', 800);
      ctx.fillStyle = 'rgba(255,255,255,.11)'; ctx.fillRect(x + 105, yy - 8, 117, 7);
      ctx.fillStyle = statIndex === 0 ? '#ff9e59' : statIndex === 1 ? '#87e3c5' : '#a89af4';
      ctx.fillRect(x + 105, yy - 8, 117 * value / ceiling, 7);
      text(ctx, String(value), x + 245, yy, 10, '#fff1dd', 800, 'right');
    }
  }
  drawMenuFooter(ctx, 'Top speed · acceleration · grip: each car gives something up.', 'PICK A MODE  →');
}

function drawModeMenu(ctx, app) {
  drawMenuBackdrop(ctx, '03   /   RACE FORMAT');
  text(ctx, 'Choose how to run', 50, 153, 31, '#fff4e3', 900);
  const eventTrack = app.selectedMode === 'championship' ? app.tracks[0] : app.tracks[app.selectedTrack];
  text(ctx, `${eventTrack.name}  ·  ${CARS[app.selectedCar].name}  ·  THREE LAPS`, 52, 180, 13, '#edced0', 700);
  const modes = [
    { id: 'championship', title: 'CHAMPIONSHIP', count: '06 ROUNDS', detail: 'Starts at Cinder Loop; six in order.', note: 'Points after every flag; crown the champion.', color: '#ff9e59' },
    { id: 'time-trial', title: 'TIME TRIAL', count: 'SOLO + GHOST', detail: 'Three clean laps against the clock.', note: 'Save your best lap and chase its translucent ghost.', color: '#8de8d0' },
    { id: 'practice', title: 'PRACTICE', count: 'NO RIVALS', detail: 'Learn the ribbon at your own pace.', note: 'Racing line, braking zones and instant restart.', color: '#b7a2ff' },
  ];
  for (let index = 0; index < modes.length; index++) {
    const mode = modes[index];
    const x = 52 + index * 397;
    const selected = app.selectedMode === mode.id;
    panel(ctx, x, 234, 370, 308, selected ? 'rgba(77,46,59,.96)' : 'rgba(27,22,39,.92)', selected ? mode.color : 'rgba(255,232,204,.16)', 17);
    ctx.fillStyle = mode.color; ctx.fillRect(x + 22, 257, 46, 4);
    text(ctx, mode.count, x + 26, 292, 10, mode.color, 900);
    text(ctx, mode.title, x + 26, 334, 23, '#fff0da', 900);
    text(ctx, mode.detail, x + 26, 380, 14, '#f3d9d6', 700);
    text(ctx, mode.note, x + 26, 409, 12, '#d1becb', 600);
    if (mode.id === 'championship') {
      for (let round = 0; round < 6; round++) {
        ctx.fillStyle = round === (app.selectedMode === 'championship' ? 0 : app.selectedTrack) ? '#ffc45e' : 'rgba(255,239,212,.24)';
        ctx.beginPath(); ctx.arc(x + 31 + round * 22, 481, 6, 0, Math.PI * 2); ctx.fill();
      }
      text(ctx, '6 TRACKS  /  6 TROPHIES', x + 26, 518, 10, '#d8c4cf', 800);
    } else if (mode.id === 'time-trial') {
      text(ctx, 'BEST LAP', x + 27, 478, 10, '#bba9bd', 800);
      text(ctx, app.bestTrial ? formatTime(app.bestTrial.seconds) : 'NO RECORD YET', x + 27, 505, 17, '#fff1d4', 900);
      text(ctx, 'Ghost appears after a saved lap.', x + 27, 527, 10, '#d8c4cf', 600);
    } else {
      text(ctx, 'LINE / BRAKE / REPEAT', x + 27, 485, 13, '#d8c4cf', 850);
      text(ctx, 'R restarts instantly.', x + 27, 511, 11, '#bba9bd', 600);
    }
    if (selected) text(ctx, 'SELECTED', x + 344, 522, 9, mode.color, 900, 'right');
  }
  drawMenuFooter(ctx, 'Every race is three laps. Jump the lights and earn a time penalty.', 'START LIGHTS  →');
}

export function renderMenu(ctx, app) {
  if (app.screen === 'cars') drawCarMenu(ctx, app);
  else if (app.screen === 'mode') drawModeMenu(ctx, app);
  else drawCircuitMenu(ctx, app);
}

function traceTrack(ctx, route, ox, oy) {
  ctx.beginPath();
  route.points.forEach((point, index) => {
    const x = point.x + ox;
    const y = point.y + oy;
    if (index === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  });
  ctx.closePath();
}

function drawTrackBackdrop(ctx, world) {
  const palette = world.track.palette;
  const background = ctx.createLinearGradient(0, 0, 200, 720);
  background.addColorStop(0, palette.sky); background.addColorStop(.55, palette.grass); background.addColorStop(1, '#241a35');
  ctx.fillStyle = background; ctx.fillRect(0, 0, VIEW.trackWidth, VIEW.height);
  for (let index = 0; index < 28; index++) {
    const x = 8 + (index * 157) % 915;
    const y = 12 + (index * 101) % 696;
    ctx.fillStyle = index % 2 ? 'rgba(25,20,38,.18)' : 'rgba(255,194,119,.06)';
    ctx.beginPath(); ctx.ellipse(x, y, 18 + index % 5 * 3, 8 + index % 3 * 3, index, 0, Math.PI * 2); ctx.fill();
  }
  const glow = ctx.createRadialGradient(770, 85, 2, 770, 85, 260);
  glow.addColorStop(0, `${palette.light}33`); glow.addColorStop(1, `${palette.light}00`);
  ctx.fillStyle = glow; ctx.fillRect(450, 0, 480, 350);
  const ox = 22, oy = 28;
  traceTrack(ctx, world.route, ox, oy); ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(9,8,18,.62)'; ctx.lineWidth = 112; ctx.stroke();
  traceTrack(ctx, world.route, ox, oy); ctx.strokeStyle = 'rgba(15,11,23,.58)'; ctx.lineWidth = 100; ctx.stroke();
  traceTrack(ctx, world.route, ox, oy); ctx.strokeStyle = palette.edge; ctx.lineWidth = 93; ctx.stroke();
  traceTrack(ctx, world.route, ox, oy); ctx.strokeStyle = '#f2c5a2'; ctx.lineWidth = 85; ctx.stroke();
  traceTrack(ctx, world.route, ox, oy); ctx.strokeStyle = palette.road; ctx.lineWidth = 77; ctx.stroke();
  traceTrack(ctx, world.route, ox, oy); ctx.setLineDash([2, 17]); ctx.strokeStyle = 'rgba(255,234,205,.43)'; ctx.lineWidth = 1.7; ctx.stroke(); ctx.setLineDash([]);
  traceTrack(ctx, world.route, ox, oy); ctx.strokeStyle = 'rgba(255,199,138,.1)'; ctx.lineWidth = 1; ctx.stroke();
  return { ox, oy };
}

function drawFinishStripe(ctx, world, offset) {
  const pose = pointAt(world.route, 0);
  ctx.save(); ctx.translate(pose.x + offset.ox, pose.y + offset.oy); ctx.rotate(Math.atan2(pose.ty, pose.tx));
  const tile = 8;
  for (let row = -5; row < 6; row++) for (let column = -1; column < 2; column++) {
    ctx.fillStyle = (row + column) % 2 ? '#272132' : '#fff5df';
    ctx.fillRect(column * tile, row * tile, tile, tile);
  }
  ctx.shadowColor = '#ffd689'; ctx.shadowBlur = 12; ctx.fillStyle = 'rgba(255,201,122,.9)'; ctx.fillRect(10, -45, 2, 90);
  ctx.restore();
}

function drawBoostPads(ctx, world, offset) {
  const pulse = .76 + Math.sin(world.raceTime * 5.5) * .16;
  for (const pad of world.boostPads) {
    const pose = pointAt(world.route, pad.distance);
    const x = pose.x + offset.ox, y = pose.y + offset.oy;
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(pose.ty, pose.tx));
    ctx.shadowColor = world.track.palette.light; ctx.shadowBlur = 20 * pulse;
    ctx.fillStyle = `rgba(255,201,104,${.25 * pulse})`; ctx.fillRect(-11, -43, 22, 86);
    for (let stripe = 0; stripe < 4; stripe++) {
      ctx.fillStyle = stripe % 2 ? '#fff3bb' : '#ff9b54';
      ctx.fillRect(-9 + (stripe % 2) * 3, -36 + stripe * 19, 6, 12);
    }
    ctx.strokeStyle = 'rgba(255,242,194,.95)'; ctx.lineWidth = 1.3; ctx.strokeRect(-11, -43, 22, 86);
    ctx.restore();
  }
}

function drawRacingHints(ctx, world, offset) {
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.setLineDash([7, 9]);
  ctx.beginPath();
  for (let step = 0; step <= 120; step++) {
    const distance = world.route.length * step / 120;
    const turn = turnAt(world.route, distance);
    const pose = pointAt(world.route, distance);
    const lane = -Math.sign(turn) * Math.min(14, Math.abs(turn) * 1600);
    const x = pose.x + offset.ox + pose.nx * lane;
    const y = pose.y + offset.oy + pose.ny * lane;
    if (step === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = 'rgba(127,246,203,.72)'; ctx.lineWidth = 3; ctx.shadowColor = '#71efc6'; ctx.shadowBlur = 8; ctx.stroke();
  ctx.setLineDash([]); ctx.shadowBlur = 13;
  const candidates = [];
  for (let distance = 30; distance < world.route.length; distance += 32) {
    const bend = Math.abs(turnAt(world.route, distance));
    if (bend > .004 && candidates.every((spot) => Math.abs(spot.distance - distance) > world.route.length * .085)) candidates.push({ distance, bend });
  }
  for (const spot of candidates.slice(0, 6)) {
    const pose = pointAt(world.route, spot.distance);
    ctx.strokeStyle = `rgba(255,183,89,${Math.min(.9, .35 + spot.bend * 90)})`; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(pose.x + offset.ox - pose.nx * 38, pose.y + offset.oy - pose.ny * 38); ctx.lineTo(pose.x + offset.ox + pose.nx * 38, pose.y + offset.oy + pose.ny * 38); ctx.stroke();
    text(ctx, 'BRAKE', pose.x + offset.ox + 23, pose.y + offset.oy - 21, 8, '#ffe1a1', 900);
  }
  ctx.restore();
}

function drawTyreMarks(ctx, world, offset) {
  for (const car of world.cars) for (const mark of car.tyreMarks) {
    const alpha = Math.min(.55, mark.life / 3.1 * .5);
    ctx.fillStyle = `${mark.hue}${Math.floor(alpha * 255).toString(16).padStart(2, '0')}`;
    ctx.save(); ctx.translate(mark.x + offset.ox, mark.y + offset.oy);
    ctx.rotate(Math.atan2(mark.ny, mark.nx)); ctx.fillRect(-6, -1.3, 12, 2.6); ctx.restore();
  }
}

function drawSmokeAndSparks(ctx, world, offset) {
  for (const particle of world.particles) {
    ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    ctx.fillStyle = particle.color; ctx.shadowColor = particle.color; ctx.shadowBlur = particle.color.includes('ff') ? 9 : 3;
    ctx.beginPath(); ctx.arc(particle.x + offset.ox, particle.y + offset.oy, particle.size * Math.max(.4, particle.life / particle.maxLife), 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1; ctx.shadowBlur = 0;
}

function drawSpeedStreaks(ctx, world, offset) {
  const car = world.player;
  if (car.speedLines < .08) return;
  const pose = getCarPose(world, car, false);
  const alpha = car.speedLines * Math.min(1, car.speed / 240);
  ctx.save(); ctx.globalAlpha = alpha * .63; ctx.strokeStyle = '#fff0ce'; ctx.lineWidth = 1.4;
  for (let index = 0; index < 11; index++) {
    const phase = (world.frame * .031 + index * 2.47) % 17;
    const side = Math.sin(index * 13.71 + world.frame * .037) * (15 + phase * 2.8);
    const back = 22 + phase * 5;
    const x = pose.x + offset.ox - pose.tx * back + pose.nx * side;
    const y = pose.y + offset.oy - pose.ty * back + pose.ny * side;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - pose.tx * (10 + alpha * 17), y - pose.ty * (10 + alpha * 17)); ctx.stroke();
  }
  ctx.restore();
}

function drawTrackLabels(ctx, world) {
  const track = world.track;
  const lines = [{ x: 40, y: 43, title: track.name.toUpperCase(), detail: `${track.lengthKm.toFixed(2)} KM  /  SUNSET GP` }];
  for (const line of lines) {
    panel(ctx, line.x, line.y, 235, 49, 'rgba(21,17,31,.81)', 'rgba(255,226,186,.12)', 10);
    text(ctx, line.title, line.x + 12, line.y + 21, 12, '#fff0da', 900);
    text(ctx, line.detail, line.x + 12, line.y + 38, 9, '#c9b6c7', 750);
  }
}

function drawMap(ctx, world) {
  const x = 967, y = 272, width = 283, height = 146;
  panel(ctx, x, y, width, height, 'rgba(18,15,29,.83)', 'rgba(255,219,175,.13)', 12);
  text(ctx, `CIRCUIT MAP  /  ${world.cars.length} CARS`, x + 14, y + 20, 9, '#c9b6c7', 850);
  const route = world.route.points;
  const mx = (point) => x + 17 + point.x / 870 * (width - 34);
  const my = (point) => y + 35 + point.y / 650 * (height - 46);
  ctx.beginPath(); route.forEach((point, index) => index === 0 ? ctx.moveTo(mx(point), my(point)) : ctx.lineTo(mx(point), my(point)));
  ctx.closePath(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(255,191,135,.28)'; ctx.lineWidth = 10; ctx.stroke();
  ctx.strokeStyle = '#e1c7b9'; ctx.lineWidth = 5; ctx.stroke();
  for (const car of world.cars) {
    const pose = getCarPose(world, car);
    const point = { x: pose.x, y: pose.y };
    ctx.fillStyle = car.player ? '#fff4d6' : CARS[car.carIndex].color;
    ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = car.player ? 9 : 4;
    ctx.beginPath(); ctx.arc(mx(point), my(point), car.player ? 4.2 : 3.2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.shadowBlur = 0;
}

function drawLeaderboard(ctx, world) {
  const order = sortedCars(world);
  const y = 454;
  text(ctx, world.mode === 'practice' || world.mode === 'time-trial' ? 'SESSION' : 'RUNNING ORDER', 970, y, 10, '#d7c3cf', 850);
  for (let index = 0; index < Math.min(order.length, 8); index++) {
    const car = order[index];
    const yy = y + 27 + index * 22;
    if (car.player) {
      ctx.fillStyle = 'rgba(255,188,100,.1)'; ctx.fillRect(964, yy - 15, 292, 19);
    }
    text(ctx, String(index + 1).padStart(2, '0'), 976, yy, 10, car.player ? '#ffc45e' : '#a99aae', 800);
    ctx.fillStyle = CARS[car.carIndex].color; ctx.fillRect(1001, yy - 8, 12, 9);
    text(ctx, car.name, 1021, yy, 10, car.player ? '#fff2d7' : '#d9cad7', car.player ? 850 : 650);
    text(ctx, `${Math.floor(car.speed * .92)} KM/H`, 1244, yy, 9, '#c4b5c9', 700, 'right');
  }
}

function drawRaceHud(ctx, world, sound) {
  const gradient = ctx.createLinearGradient(VIEW.panelX, 0, 1280, 720);
  gradient.addColorStop(0, '#1b162b'); gradient.addColorStop(1, '#120f20');
  ctx.fillStyle = gradient; ctx.fillRect(VIEW.panelX, 0, VIEW.panelWidth, 720);
  ctx.fillStyle = '#ffb256'; ctx.fillRect(VIEW.panelX, 0, 3, 720);
  text(ctx, 'EMBER / GRAND PRIX', 970, 31, 11, '#ffc45e', 900);
  text(ctx, world.mode.replace('-', ' ').toUpperCase(), 1248, 31, 9, '#9e8ca8', 800, 'right');
  text(ctx, world.track.name.toUpperCase(), 970, 54, 15, '#fff1dc', 900);
  text(ctx, `${world.track.corner}  ·  ${world.track.straight}`, 970, 72, 9, '#b7a7ba', 600);
  panel(ctx, 966, 88, 286, 70, 'rgba(255,255,255,.045)', 'rgba(255,224,191,.1)', 11);
  const completed = Math.floor(world.player.distance / world.route.length);
  text(ctx, 'LAP', 980, 111, 9, '#b6a6ba', 800);
  text(ctx, `${Math.min(completed + 1, 3)} / 3`, 980, 143, 29, '#fff0d8', 900);
  const place = sortedCars(world).findIndex((car) => car.player) + 1;
  text(ctx, 'POSITION', 1090, 111, 9, '#b6a6ba', 800);
  text(ctx, `${place} / ${world.cars.length}`, 1090, 143, 25, '#ffc45e', 900);
  const speed = Math.round(Math.abs(world.player.speed) * .92);
  text(ctx, 'KM/H', 1234, 111, 9, '#b6a6ba', 850, 'right');
  text(ctx, String(speed).padStart(3, '0'), 1234, 146, 31, speed > 250 ? '#ffbc65' : '#fff0d8', 900, 'right');
  const elapsed = world.started ? world.raceTime + world.penalty : 0;
  text(ctx, 'CURRENT', 971, 185, 8, '#a897ad', 800);
  text(ctx, formatTime(elapsed), 971, 207, 16, '#f8e6d7', 850);
  text(ctx, 'LAST LAP', 1080, 185, 8, '#a897ad', 800);
  text(ctx, world.player.lapTimes.length ? formatTime(world.player.lapTimes.at(-1)) : '--:--.--', 1080, 207, 14, '#f8e6d7', 800);
  text(ctx, 'BEST LAP', 1180, 185, 8, '#a897ad', 800);
  const bestLap = world.player.lapTimes.length ? Math.min(...world.player.lapTimes) : null;
  text(ctx, bestLap === null ? '--:--.--' : formatTime(bestLap), 1180, 207, 14, '#8fe9ca', 800);
  if (world.penalty) text(ctx, `FALSE START +${world.penalty.toFixed(1)}s`, 970, 231, 9, '#ff9473', 900);
  drawMap(ctx, world);
  let y = 443;
  text(ctx, 'BOOST CELLS', 970, y, 9, '#d8c3ce', 850);
  for (const pad of world.boostPads) {
    const xx = 1054 + pad.index * 42;
    const lap = Math.floor(world.player.distance / world.route.length);
    const lit = world.player.lastPadLap[pad.index] === lap;
    ctx.fillStyle = lit ? '#fff0a6' : '#ff9b56';
    ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 8;
    ctx.beginPath(); ctx.roundRect(xx, y - 9, 29, 7, 3); ctx.fill(); ctx.shadowBlur = 0;
  }
  drawLeaderboard(ctx, world);
  const hint = world.mode === 'practice' ? 'MINT LINE = RACE LINE  ·  AMBER = BRAKE EARLY' : 'W / ↑ THROTTLE   S / ↓ BRAKE   A D / ← → STEER';
  text(ctx, hint, 970, 704, 8, '#aa9bb2', 700);
  text(ctx, sound.muted ? 'MUTED' : 'M SOUND', 1248, 685, 9, sound.muted ? '#ff9473' : '#a99bb1', 800, 'right');
}

function drawCountdown(ctx, world) {
  const isGreen = world.started;
  panel(ctx, 355, 31, 252, 64, 'rgba(19,15,29,.86)', 'rgba(255,225,186,.2)', 13);
  if (!isGreen) {
    const number = Math.max(1, Math.ceil(world.countdown));
    text(ctx, 'LIGHTS OUT IN', 371, 54, 9, '#cdbacb', 850);
    text(ctx, String(number), 371, 84, 29, world.falseStart ? '#ff755c' : '#ffc45e', 900);
    for (let index = 0; index < 5; index++) {
      ctx.fillStyle = index < 3 - Math.max(0, number - 1) ? '#ff755c' : 'rgba(255,239,222,.17)';
      ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = ctx.fillStyle === '#ff755c' ? 11 : 0;
      ctx.beginPath(); ctx.arc(440 + index * 29, 64, 9, 0, Math.PI * 2); ctx.fill();
    }
    ctx.shadowBlur = 0;
    text(ctx, world.falseStart ? 'JUMP START  /  +2.4s' : 'HOLD FOR GREEN', 583, 70, 8, world.falseStart ? '#ff9473' : '#d7c6d2', 850, 'right');
  } else {
    text(ctx, 'GO!', 373, 75, 27, '#8cf0c5', 950);
    text(ctx, 'LIGHTS OUT  ·  THREE LAPS', 454, 68, 10, '#f7e5d7', 850);
    for (let index = 0; index < 5; index++) {
      ctx.fillStyle = '#77eab8'; ctx.shadowColor = '#77eab8'; ctx.shadowBlur = 11;
      ctx.beginPath(); ctx.arc(445 + index * 29, 45, 5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.shadowBlur = 0;
  }
}

function drawRaceEvent(ctx, world) {
  const event = [...world.events].reverse().find((item) => item.type === 'collision' || item.type === 'boost' || item.type === 'lap' || item.type === 'false-start');
  if (!event) return;
  const title = event.type === 'collision' ? 'CONTACT!' : event.type === 'boost' ? 'EMBER BOOST' : event.type === 'lap' ? `LAP ${Math.min(3, event.lap)} COMPLETE` : 'FALSE START  +2.4s';
  const color = event.type === 'collision' || event.type === 'false-start' ? '#ff9473' : event.type === 'boost' ? '#ffc45e' : '#8de8ca';
  ctx.save(); ctx.globalAlpha = Math.min(1, event.time * 2.2);
  panel(ctx, 317, 112, 320, 40, 'rgba(19,15,29,.84)', `${color}55`, 11);
  text(ctx, title, 477, 139, 15, color, 900, 'center');
  ctx.restore();
}

function drawGhost(ctx, world, offset) {
  if (!world.ghost?.distance || world.mode !== 'time-trial') return;
  const ghostCar = { carIndex: world.player.carIndex, lane: -world.player.lane * .25, distance: world.ghost.distance, gridTimer: 0 };
  const pose = getCarPose(world, ghostCar, false);
  drawCar(ctx, ghostCar, pose.x + offset.ox, pose.y + offset.oy, pose.angle, 1.1, { alpha: .3, ghost: true, shadow: 'transparent' });
}

function drawRaceScene(ctx, world, sound) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  const contact = world.events.some((event) => event.type === 'collision' && event.time > .18 && (event.carId === world.player.id || event.otherId === world.player.id));
  const shake = contact ? 2.3 : 0;
  ctx.save(); ctx.translate(Math.sin(world.frame * 1.8) * shake, Math.cos(world.frame * 2.3) * shake);
  const offset = drawTrackBackdrop(ctx, world);
  if (world.mode === 'practice') drawRacingHints(ctx, world, offset);
  drawTyreMarks(ctx, world, offset);
  drawFinishStripe(ctx, world, offset);
  drawBoostPads(ctx, world, offset);
  drawSpeedStreaks(ctx, world, offset);
  drawGhost(ctx, world, offset);
  const cars = [...world.cars].sort((a, b) => a.distance - b.distance);
  for (const car of cars) {
    const pose = getCarPose(world, car);
    drawCar(ctx, car, pose.x + offset.ox, pose.y + offset.oy, pose.angle, car.player ? 1.34 : 1.18, { player: car.player, boost: car.boostTimer > 0, shadow: CARS[car.carIndex].color });
  }
  drawSmokeAndSparks(ctx, world, offset);
  drawTrackLabels(ctx, world);
  drawRaceHud(ctx, world, sound);
  if (!world.started || world.raceTime < .4) drawCountdown(ctx, world);
  drawRaceEvent(ctx, world);
  ctx.restore();
}

function drawResults(ctx, world, app) {
  ctx.fillStyle = 'rgba(14,11,24,.81)'; ctx.fillRect(0, 0, 1280, 720);
  const x = 183, y = 36, width = 914, height = 644;
  panel(ctx, x, y, width, height, 'rgba(26,20,39,.98)', 'rgba(255,220,168,.42)', 20);
  const championship = world.mode === 'championship';
  const roundLabel = championship ? `ROUND ${world.roundIndex + 1} / 6  ·  ${world.track.name.toUpperCase()}` : `${world.track.name.toUpperCase()}  ·  ${world.mode.replace('-', ' ').toUpperCase()}`;
  text(ctx, championship && world.roundIndex === 5 ? 'THE EMBER CHAMPION' : 'PHOTO FINISH', x + 35, y + 47, 13, '#ffc45e', 900);
  text(ctx, championship && world.roundIndex === 5 ? 'CROWNED AT DUSK' : roundLabel, x + 35, y + 82, 27, '#fff1dc', 950);
  if (championship && world.roundIndex === 5) text(ctx, '🏆', x + width - 48, y + 72, 30, '#ffd76b', 900, 'center');
  panel(ctx, x + 30, y + 102, width - 60, 52, 'rgba(255,255,255,.045)', 'rgba(255,221,184,.1)', 10);
  text(ctx, `${world.track.lengthKm.toFixed(2)} KM`, x + 48, y + 133, 11, '#e9d4d5', 850);
  text(ctx, '3 LAPS', x + 175, y + 133, 11, '#e9d4d5', 850);
  text(ctx, `WINNER  ${world.results.order[0]?.name ?? '—'}`, x + 310, y + 133, 12, '#8ceac5', 900);
  text(ctx, `YOUR TIME  ${formatTime(world.player.finishTime ?? world.player.lapTimes.reduce((sum, lap) => sum + lap, 0))}`, x + width - 49, y + 133, 12, '#ffc45e', 900, 'right');
  text(ctx, 'POS', x + 48, y + 188, 9, '#a999ae', 850);
  text(ctx, 'DRIVER', x + 106, y + 188, 9, '#a999ae', 850);
  text(ctx, 'CAR', x + 420, y + 188, 9, '#a999ae', 850);
  text(ctx, 'FINAL TIME', x + 552, y + 188, 9, '#a999ae', 850);
  text(ctx, 'GAP', x + 702, y + 188, 9, '#a999ae', 850);
  text(ctx, 'PTS', x + 833, y + 188, 9, '#a999ae', 850, 'right');
  const order = world.results.order;
  const winnerTime = order[0]?.finishTime ?? 0;
  for (let index = 0; index < order.length; index++) {
    const car = order[index];
    const rowY = y + 204 + index * 40;
    if (car.player) panel(ctx, x + 33, rowY - 24, width - 66, 35, 'rgba(255,175,94,.12)', 'rgba(255,194,112,.22)', 7);
    text(ctx, String(index + 1).padStart(2, '0'), x + 49, rowY, 12, index === 0 ? '#ffc45e' : '#c7b7c8', 900);
    ctx.fillStyle = CARS[car.carIndex].color; ctx.fillRect(x + 95, rowY - 12, 13, 10);
    text(ctx, car.name, x + 119, rowY, 12, car.player ? '#fff2d9' : '#e2d2dc', car.player ? 900 : 700);
    text(ctx, CARS[car.carIndex].name.toUpperCase(), x + 420, rowY, 10, '#b9a9bb', 750);
    text(ctx, formatTime(car.finishTime ?? winnerTime), x + 552, rowY, 12, '#f0e1dc', 850);
    const gap = index === 0 ? 'WINNER' : `+${formatTime(Math.max(0, car.finishTime - winnerTime))}`;
    text(ctx, gap, x + 702, rowY, 11, index === 0 ? '#8ceac5' : '#c2b3c5', 800);
    const awarded = championship ? [15,12,10,8,6,4,2,1][index] : '—';
    text(ctx, String(awarded), x + 833, rowY, 13, championship ? '#ffc45e' : '#87798f', 900, 'right');
  }
  const tableY = y + 548;
  if (championship) {
    const standings = Object.entries(world.championship.points).sort((a, b) => b[1] - a[1]);
    text(ctx, 'CHAMPIONSHIP STANDINGS', x + 40, tableY, 9, '#c8b4c5', 850);
    text(ctx, standings.slice(0, 5).map(([name, score], index) => `${index + 1}. ${name}  ${score}`).join('   /   '), x + 40, tableY + 21, 10, '#e8d7db', 700);
  } else if (world.mode === 'time-trial') {
    text(ctx, `BEST COMPLETED LAP  ${world.player.lapTimes.length ? formatTime(Math.min(...world.player.lapTimes)) : '--:--.--'}   ·   GHOST SAVED PER CIRCUIT`, x + 40, tableY + 7, 11, '#8de8ca', 850);
  } else {
    text(ctx, 'PRACTICE COMPLETE  ·  R RESTARTS THE CIRCUIT INSTANTLY', x + 40, tableY + 7, 11, '#b9a8c7', 800);
  }
  const action = championship && world.roundIndex < 5 ? 'NEXT CIRCUIT  →' : championship ? 'RACE AGAIN  ↻' : 'RUN AGAIN  ↻';
  panel(ctx, x + 637, y + 574, 238, 47, 'rgba(255,177,91,.15)', 'rgba(255,197,112,.48)', 12);
  text(ctx, action, x + 756, y + 604, 12, '#ffc45e', 900, 'center');
  text(ctx, 'ENTER / CLICK TO CONTINUE', x + 40, y + 607, 9, '#9c8ca4', 800);
  app.resultAction = { x: x + 637, y: y + 574, width: 238, height: 47 };
}

export function renderGame(ctx, world, app, sound) {
  drawRaceScene(ctx, world, sound);
  if (world.screen === 'results') drawResults(ctx, world, app);
}

export function trackForMenu(index) {
  return buildTrackRoute(index);
}
