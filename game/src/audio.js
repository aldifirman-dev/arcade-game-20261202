export function createAudio() {
  let context = null;
  let master = null;
  let droneGain = null;
  let muted = false;
  let started = false;

  function boot() {
    if (context) {
      if (context.state === 'suspended') context.resume();
      return;
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    context = new AudioContext();
    master = context.createGain();
    master.gain.value = muted ? 0 : 0.34;
    master.connect(context.destination);
    droneGain = context.createGain();
    droneGain.gain.value = 0;
    droneGain.connect(master);
    const low = context.createOscillator();
    low.type = 'sine';
    low.frequency.value = 55;
    const overtone = context.createOscillator();
    overtone.type = 'triangle';
    overtone.frequency.value = 82.4;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 180;
    low.connect(filter);
    overtone.connect(filter);
    filter.connect(droneGain);
    low.start();
    overtone.start();
    droneGain.gain.setTargetAtTime(0.13, context.currentTime, 1.2);
    started = true;
  }

  function tone(frequency, duration, type = 'sine', volume = 0.16, slide = 0) {
    if (!context || muted) return;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, context.currentTime);
    if (slide) oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, frequency + slide), context.currentTime + duration);
    gain.gain.setValueAtTime(0.0001, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(volume, context.currentTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + duration);
    oscillator.connect(gain);
    gain.connect(master);
    oscillator.start();
    oscillator.stop(context.currentTime + duration + 0.03);
  }

  function noise(duration = 0.25, volume = 0.07) {
    if (!context || muted) return;
    const length = Math.floor(context.sampleRate * duration);
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    filter.type = 'lowpass';
    filter.frequency.value = 1400;
    gain.gain.value = volume;
    source.buffer = buffer;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start();
  }

  return {
    unlock() { boot(); },
    pulse() { boot(); noise(0.28, 0.1); tone(180, 0.34, 'sine', 0.12, -115); },
    pickup(gold = false) { boot(); tone(gold ? 880 : 620, 0.16, 'sine', 0.12); tone(gold ? 1320 : 930, 0.22, 'sine', 0.08); },
    hit() { boot(); tone(190, 0.4, 'sawtooth', 0.15, -130); },
    gameOver() { boot(); tone(320, 1.1, 'triangle', 0.17, -230); },
    toggleMute() {
      muted = !muted;
      if (master && context) master.gain.setTargetAtTime(muted ? 0 : 0.34, context.currentTime, 0.03);
      return muted;
    },
    get muted() { return muted; },
    get started() { return started; },
  };
}
