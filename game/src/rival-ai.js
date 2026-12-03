import { clamp } from './config.js';
import { CARS } from './cars.js';

export const RIVALS = [
  { name: 'Nia Vale', skill: .96, aggression: .82, nerve: .76, mistake: .035, style: 'late lunger' },
  { name: 'Tomas Quill', skill: .92, aggression: .55, nerve: .91, mistake: .022, style: 'clean line' },
  { name: 'Ari Sol', skill: .89, aggression: .94, nerve: .71, mistake: .046, style: 'bold pass' },
  { name: 'June Mercer', skill: .87, aggression: .43, nerve: .96, mistake: .018, style: 'smooth' },
  { name: 'Bex Rowan', skill: .84, aggression: .75, nerve: .68, mistake: .052, style: 'scrapper' },
  { name: 'Ivo Senn', skill: .81, aggression: .61, nerve: .83, mistake: .031, style: 'patient' },
  { name: 'Mira Solace', skill: .78, aggression: .88, nerve: .73, mistake: .041, style: 'wild card' },
];

export function rivalControls(world, rival, dt) {
  const player = world.player;
  const gap = player.distance - rival.distance;
  const rubberBand = clamp(gap / world.route.length * .72, -.16, .25);
  const curve = world.turnFor(rival.distance);
  const bend = Math.abs(curve);
  if (rival.mistakeTime <= 0 && bend > .001 && world.random() < rival.profile.mistake * bend * 20 * dt) {
    rival.mistakeTime = .42 + world.random() * .6;
    rival.errorSide = Math.sign(curve) * (world.random() < .5 ? -1 : 1);
    world.events.push({ type: 'mistake', carId: rival.id, time: .75 });
  }
  rival.mistakeTime = Math.max(0, rival.mistakeTime - dt);
  const car = CARS[rival.carIndex];
  const safe = Math.sqrt((car.grip * .58) / Math.max(.00018, bend));
  const target = Math.min(car.top, safe + car.top * .08) * (.97 + rival.profile.skill * .055) * (1 + rubberBand);
  const ahead = world.cars.find((other) => other !== rival && other.distance > rival.distance && other.distance - rival.distance < 45);
  const steerToward = ahead ? Math.sign(rival.lane - ahead.lane || (rival.id % 2 ? 1 : -1)) : 0;
  const laneTarget = clamp(rival.preferredLane + steerToward * rival.profile.aggression * 14, -28, 28);
  return {
    throttle: rival.mistakeTime > 0 ? .24 : rival.speed < target ? .8 + rival.profile.skill * .2 : .34,
    brake: rival.mistakeTime > 0 ? .55 : rival.speed > target + 12 ? .74 : 0,
    steer: clamp((laneTarget - rival.lane) * .008 + rival.errorSide * rival.mistakeTime * .12, -.72, .72),
    handbrake: rival.mistakeTime > .5,
  };
}
