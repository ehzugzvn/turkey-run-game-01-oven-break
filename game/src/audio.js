// audio.js — every sound is synthesized with the Web Audio API.
// No audio files, no network: plain oscillators and a noise buffer made
// in code. Sounds are short and cheerful; M toggles mute.
export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t0 = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noiseBurst(dur, vol, lowpass) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t0 = ac.currentTime;
    const len = Math.max(1, Math.floor(ac.sampleRate * dur));
    const buffer = ac.createBuffer(1, len, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);
    src.start(t0);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    jump() {
      tone(320, 0.16, 'sine', 0.18, 640);
    },
    land() {
      noiseBurst(0.08, 0.08, 900);
    },
    duck() {
      noiseBurst(0.1, 0.09, 500);
    },
    laneSwitch() {
      tone(520, 0.07, 'triangle', 0.12, 700);
    },
    corn() {
      tone(880, 0.1, 'sine', 0.16);
      setTimeout(() => tone(1320, 0.12, 'sine', 0.14), 60);
    },
    nearMiss() {
      tone(1400, 0.09, 'square', 0.07, 1800);
    },
    hit() {
      noiseBurst(0.22, 0.3, 700);
      tone(140, 0.25, 'sawtooth', 0.2, 60);
    },
    bonk() {
      // The farmer's pot bounces off his own head: a springy boing.
      tone(180, 0.28, 'sine', 0.25, 90);
      setTimeout(() => tone(120, 0.2, 'triangle', 0.18, 240), 90);
    },
    throwPot() {
      tone(500, 0.14, 'sine', 0.1, 260);
    },
    knife() {
      tone(1800, 0.08, 'sawtooth', 0.06, 900);
    },
    caught() {
      tone(392, 0.22, 'triangle', 0.2);
      setTimeout(() => tone(311, 0.22, 'triangle', 0.2), 200);
      setTimeout(() => tone(233, 0.5, 'triangle', 0.2), 400);
    },
    escaped() {
      // A little victory arpeggio: C E G C.
      const notes = [523, 659, 784, 1047];
      notes.forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.2), i * 130));
    },
    click() {
      tone(700, 0.05, 'square', 0.08);
    },
  };
}
