const dusk = (sky, grass, road, edge, light) => ({ sky, grass, road, edge, light });

export const TRACKS = [
  {
    name: 'Cinder Loop', lengthKm: 2.42, corner: 'Foundry Hairpin', straight: 'Pit Straight',
    palette: dusk('#301e3e', '#45354b', '#4d3a40', '#f07457', '#ff9c5e'),
    points: [[.11,.28],[.21,.15],[.43,.12],[.66,.14],[.82,.21],[.88,.33],[.84,.43],[.72,.46],[.64,.51],[.76,.62],[.86,.75],[.78,.84],[.59,.86],[.43,.80],[.29,.85],[.15,.82],[.09,.69],[.12,.56],[.25,.50],[.30,.40],[.18,.37]],
  },
  {
    name: 'Glasswing Pass', lengthKm: 3.08, corner: 'Switchback Notch', straight: 'Alpine S',
    palette: dusk('#202d4a', '#284e55', '#35434b', '#65d6bd', '#92f4dc'),
    points: [[.10,.23],[.22,.14],[.37,.19],[.53,.12],[.70,.18],[.84,.15],[.90,.27],[.82,.38],[.67,.33],[.57,.43],[.65,.55],[.84,.49],[.90,.61],[.81,.76],[.65,.82],[.50,.75],[.37,.86],[.22,.78],[.11,.82],[.08,.67],[.23,.56],[.35,.62],[.43,.50],[.32,.39],[.18,.46],[.09,.37]],
  },
  {
    name: 'Solstice Run', lengthKm: 3.61, corner: 'Sunbank Sweep', straight: 'Meridian Straight',
    palette: dusk('#46304b', '#5c5148', '#5a4544', '#ffb06d', '#ffd887'),
    points: [[.10,.22],[.25,.14],[.47,.13],[.70,.14],[.87,.22],[.90,.39],[.84,.57],[.73,.70],[.56,.75],[.37,.72],[.21,.78],[.10,.70],[.08,.52],[.17,.42],[.34,.40],[.50,.44],[.66,.42],[.80,.36],[.76,.27],[.58,.25],[.40,.28],[.24,.29]],
  },
  {
    name: 'Copperhead Vale', lengthKm: 2.76, corner: 'Copper Hook', straight: 'Double Apex',
    palette: dusk('#482a35', '#535040', '#554244', '#e58962', '#ffc273'),
    points: [[.10,.19],[.26,.13],[.43,.18],[.60,.12],[.80,.18],[.90,.29],[.83,.39],[.65,.39],[.58,.49],[.74,.55],[.88,.64],[.84,.78],[.68,.86],[.53,.78],[.38,.84],[.21,.78],[.10,.67],[.17,.55],[.35,.55],[.42,.45],[.28,.38],[.12,.40]],
  },
  {
    name: 'Violet Crown', lengthKm: 3.27, corner: 'Crown Sweep', straight: 'Inner Loop',
    palette: dusk('#29254a', '#3e405e', '#42404f', '#aa83ef', '#cbb4ff'),
    points: [[.08,.28],[.18,.15],[.38,.11],[.61,.14],[.82,.12],[.91,.25],[.87,.42],[.77,.57],[.85,.73],[.76,.85],[.58,.88],[.43,.78],[.28,.84],[.12,.75],[.09,.58],[.21,.49],[.34,.54],[.46,.61],[.61,.59],[.69,.48],[.66,.34],[.53,.27],[.39,.31],[.27,.40],[.15,.39]],
  },
  {
    name: 'Ashen Delta', lengthKm: 2.94, corner: 'River Zig', straight: 'Delta Arc',
    palette: dusk('#333148', '#40534f', '#4a4546', '#e78b71', '#ffbd83'),
    points: [[.10,.17],[.28,.12],[.44,.20],[.58,.13],[.80,.18],[.90,.31],[.84,.44],[.68,.49],[.55,.42],[.42,.49],[.31,.43],[.14,.51],[.09,.64],[.19,.75],[.35,.70],[.50,.79],[.67,.70],[.84,.77],[.90,.65],[.79,.56],[.68,.58],[.60,.68],[.46,.65],[.35,.57],[.24,.61],[.17,.48]],
  },
];

export function buildTrackRoute(track, width = 870, height = 650) {
  const knots = track.points.map(([x, y]) => ({ x: 35 + x * (width - 70), y: 25 + y * (height - 50) }));
  const route = [];
  const steps = 18;
  for (let index = 0; index < knots.length; index++) {
    const a = knots[(index - 1 + knots.length) % knots.length];
    const b = knots[index];
    const c = knots[(index + 1) % knots.length];
    const d = knots[(index + 2) % knots.length];
    for (let step = 0; step < steps; step++) {
      const t = step / steps;
      const t2 = t * t;
      const t3 = t2 * t;
      route.push({
        x: .5 * ((2 * b.x) + (-a.x + c.x) * t + (2*a.x - 5*b.x + 4*c.x - d.x)*t2 + (-a.x+3*b.x-3*c.x+d.x)*t3),
        y: .5 * ((2 * b.y) + (-a.y + c.y) * t + (2*a.y - 5*b.y + 4*c.y - d.y)*t2 + (-a.y+3*b.y-3*c.y+d.y)*t3),
        distance: 0,
      });
    }
  }
  let length = 0;
  for (let index = 0; index < route.length; index++) {
    const current = route[index];
    const next = route[(index + 1) % route.length];
    current.distance = length;
    length += Math.hypot(next.x - current.x, next.y - current.y);
  }
  return { points: route, length, width: 870, height: 650 };
}

export function pointAt(route, distance) {
  const wrapped = ((distance % route.length) + route.length) % route.length;
  let low = 0;
  let high = route.points.length - 1;
  while (low < high) {
    const mid = (low + high + 1) >> 1;
    if (route.points[mid].distance <= wrapped) low = mid;
    else high = mid - 1;
  }
  const current = route.points[low];
  const next = route.points[(low + 1) % route.points.length];
  const span = low + 1 < route.points.length ? next.distance - current.distance : route.length - current.distance;
  const amount = span > 0 ? (wrapped - current.distance) / span : 0;
  const dx = next.x - current.x;
  const dy = next.y - current.y;
  const magnitude = Math.hypot(dx, dy) || 1;
  const tx = dx / magnitude;
  const ty = dy / magnitude;
  return { x: current.x + dx * amount, y: current.y + dy * amount, tx, ty, nx: -ty, ny: tx };
}

export function turnAt(route, distance) {
  const before = pointAt(route, distance - 26);
  const after = pointAt(route, distance + 26);
  const cross = before.tx * after.ty - before.ty * after.tx;
  const dot = before.tx * after.tx + before.ty * after.ty;
  return Math.atan2(cross, dot) / 52;
}
