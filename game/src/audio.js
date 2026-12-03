export function createSoundRig() {
  let context = null;
  let engineOscillator = null;
  let engineGain = null;
  let muted = false;

  function wake() {
    if (!context) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      context = new AudioContextClass();
      engineOscillator = context.createOscillator();
      engineGain = context.createGain();
      const filter = context.createBiquadFilter();
      engineOscillator.type = 'sawtooth';
      engineOscillator.frequency.value = 68;
      filter.type = 'lowpass'; filter.frequency.value = 330;
      engineGain.gain.value = 0;
      engineOscillator.connect(filter).connect(engineGain).connect(context.destination);
      engineOscillator.start();
    }
    if (context.state === 'suspended') context.resume();
  }

  function pulse(frequency, duration, volume, wave = 'sine', sweep = .45) {
    if (muted || !context) return;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const now = context.currentTime;
    oscillator.type = wave;
    oscillator.frequency.setValueAtTime(frequency, now);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(25, frequency * sweep), now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(.001, now + duration);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(now);
    oscillator.stop(now + duration + .015);
  }

  return {
    wake,
    update(speed, boost) {
      if (!context || !engineGain || !engineOscillator) return;
      const amount = muted ? 0 : .018 + Math.min(1, Math.abs(speed) / 330) * .043;
      engineGain.gain.setTargetAtTime(amount, context.currentTime, .07);
      engineOscillator.frequency.setTargetAtTime(54 + Math.abs(speed) * .43 + (boost ? 35 : 0), context.currentTime, .06);
    },
    boost() { wake(); pulse(480, .34, .11, 'sawtooth', 2.4); pulse(180, .38, .08, 'triangle', .55); },
    collision() { wake(); pulse(96, .2, .18, 'triangle', .32); pulse(540, .08, .035, 'square', .3); },
    countdown() { wake(); pulse(520, .09, .045, 'sine', .95); },
    green() { wake(); pulse(780, .24, .085, 'triangle', 1.45); },
    toggleMute() { muted = !muted; if (engineGain && context) engineGain.gain.setTargetAtTime(0, context.currentTime, .025); return muted; },
    get muted() { return muted; },
  };
}
