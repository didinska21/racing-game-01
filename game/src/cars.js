export const CARS = [
  { name: 'Flare', color: '#ff593f', trim: '#ffd276', shape: 'wedge', top: 318, accel: 206, grip: 178, blurb: 'Top speed' },
  { name: 'Kestrel', color: '#52d6ba', trim: '#d9fff0', shape: 'dart', top: 292, accel: 250, grip: 174, blurb: 'Launch' },
  { name: 'Morrow', color: '#edbb57', trim: '#fff0b1', shape: 'round', top: 284, accel: 205, grip: 246, blurb: 'Corner grip' },
  { name: 'Rook', color: '#9375ef', trim: '#e5d9ff', shape: 'box', top: 300, accel: 220, grip: 215, blurb: 'Balanced' },
  { name: 'Vanta', color: '#e9e5ee', trim: '#8b7aa3', shape: 'needle', top: 311, accel: 211, grip: 196, blurb: 'Long-run pace' },
  { name: 'Piston', color: '#ed7859', trim: '#ffd5a4', shape: 'muscle', top: 296, accel: 236, grip: 183, blurb: 'Punchy exits' },
  { name: 'Lumen', color: '#78a9ff', trim: '#d9ecff', shape: 'canopy', top: 301, accel: 216, grip: 232, blurb: 'Stable line' },
  { name: 'Thorn', color: '#93c95d', trim: '#efffbd', shape: 'wing', top: 307, accel: 226, grip: 207, blurb: 'Fast response' },
];

export function drawCar(ctx, car, x, y, angle, size = 1, options = {}) {
  const spec = CARS[car.carIndex ?? car.index ?? 0];
  const flash = car.flash > 0 && Math.floor(car.flash * 18) % 2 === 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(size, size);
  ctx.globalAlpha = options.alpha ?? 1;
  ctx.shadowColor = options.shadow ?? 'rgba(14,9,25,.72)';
  ctx.shadowBlur = options.ghost ? 0 : 11;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = flash ? '#fff4bd' : spec.color;
  ctx.strokeStyle = options.ghost ? '#e6d5ff' : '#1d1828';
  ctx.lineWidth = options.ghost ? 1.7 : 2;
  ctx.beginPath();
  if (spec.shape === 'wedge') {
    ctx.moveTo(17,0); ctx.lineTo(8,-8); ctx.lineTo(-10,-7); ctx.lineTo(-15,-3); ctx.lineTo(-15,4); ctx.lineTo(-8,8); ctx.lineTo(9,7); ctx.closePath();
  } else if (spec.shape === 'dart') {
    ctx.moveTo(18,0); ctx.lineTo(4,-8); ctx.lineTo(-7,-6); ctx.lineTo(-13,-8); ctx.lineTo(-11,-2); ctx.lineTo(-16,0); ctx.lineTo(-11,2); ctx.lineTo(-13,8); ctx.lineTo(-6,6); ctx.lineTo(5,8); ctx.closePath();
  } else if (spec.shape === 'round') {
    ctx.moveTo(15,0); ctx.quadraticCurveTo(10,-9,-6,-8); ctx.quadraticCurveTo(-16,-7,-15,0); ctx.quadraticCurveTo(-14,8,-4,8); ctx.quadraticCurveTo(11,8,15,0); ctx.closePath();
  } else if (spec.shape === 'box') {
    ctx.moveTo(14,-7); ctx.lineTo(12,7); ctx.lineTo(-10,7); ctx.lineTo(-15,4); ctx.lineTo(-15,-4); ctx.lineTo(-10,-7); ctx.closePath();
  } else if (spec.shape === 'needle') {
    ctx.moveTo(20,0); ctx.lineTo(7,-5); ctx.lineTo(-12,-4); ctx.lineTo(-15,0); ctx.lineTo(-12,4); ctx.lineTo(7,5); ctx.closePath();
  } else if (spec.shape === 'muscle') {
    ctx.moveTo(14,-8); ctx.lineTo(17,-4); ctx.lineTo(17,4); ctx.lineTo(12,8); ctx.lineTo(-9,8); ctx.lineTo(-15,5); ctx.lineTo(-15,-5); ctx.lineTo(-9,-8); ctx.closePath();
  } else if (spec.shape === 'canopy') {
    ctx.moveTo(16,0); ctx.lineTo(9,-7); ctx.lineTo(-8,-7); ctx.lineTo(-15,-4); ctx.lineTo(-15,4); ctx.lineTo(-8,7); ctx.lineTo(9,7); ctx.closePath();
  } else {
    ctx.moveTo(15,0); ctx.lineTo(7,-7); ctx.lineTo(1,-10); ctx.lineTo(-3,-7); ctx.lineTo(-11,-8); ctx.lineTo(-14,-3); ctx.lineTo(-14,3); ctx.lineTo(-9,8); ctx.lineTo(2,7); ctx.closePath();
  }
  ctx.fill();
  ctx.stroke();
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = '#171421';
  ctx.fillRect(-8,-9,7,3); ctx.fillRect(7,-9,6,3); ctx.fillRect(-8,6,7,3); ctx.fillRect(7,6,6,3);
  ctx.fillStyle = '#29243a';
  ctx.beginPath(); ctx.moveTo(7,-5); ctx.lineTo(1,-4); ctx.lineTo(-5,-3); ctx.lineTo(-5,3); ctx.lineTo(2,4); ctx.lineTo(8,5); ctx.closePath(); ctx.fill();
  ctx.fillStyle = spec.trim;
  ctx.fillRect(-12,-1.5,7,3);
  ctx.fillStyle = '#fff0b3';
  ctx.fillRect(14,-3,2.2,2); ctx.fillRect(14,1,2.2,2);
  if (spec.shape === 'dart' || spec.shape === 'wing') {
    ctx.fillStyle = spec.trim;
    ctx.fillRect(-15,-10,4,20);
  }
  if (options.player) {
    ctx.strokeStyle = '#fff5d5'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.ellipse(0,0,20,12,0,0,Math.PI*2); ctx.stroke();
  }
  if (options.boost) {
    ctx.fillStyle = '#ffe085'; ctx.shadowColor = '#ffac52'; ctx.shadowBlur = 18;
    ctx.beginPath(); ctx.moveTo(-15,-3); ctx.lineTo(-27,-7); ctx.lineTo(-22,0); ctx.lineTo(-27,7); ctx.lineTo(-15,3); ctx.fill();
  }
  ctx.restore();
}
