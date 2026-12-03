export const VIEW = Object.freeze({ width: 1280, height: 720, trackWidth: 930, panelX: 948, panelWidth: 332 });
export const ROAD_HALF_WIDTH = 43;
export const LAPS_PER_RACE = 3;
export const BOOST_SECONDS = 1.05;
export const BOOST_MULTIPLIER = 1.42;
export const COUNTDOWN_SECONDS = 3.25;
export const FALSE_START_SECONDS = 2.4;
export const POINTS = [15, 12, 10, 8, 6, 4, 2, 1];
export const PALETTE = Object.freeze({
  ink: '#130f23', panel: '#211a35', cream: '#fff2d5', ember: '#ff7549', gold: '#ffc45e', mint: '#76f0c2', muted: '#b9abc4',
});
export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
export const mix = (a, b, amount) => a + (b - a) * amount;
export const formatTime = (seconds) => {
  const safe = Math.max(0, seconds || 0);
  const minutes = Math.floor(safe / 60);
  const whole = Math.floor(safe % 60);
  const centiseconds = Math.floor((safe % 1) * 100);
  return `${minutes}:${String(whole).padStart(2, '0')}.${String(centiseconds).padStart(2, '0')}`;
};
