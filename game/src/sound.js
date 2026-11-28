export function createSound() {
  let context = null;
  let master = null;
  let muted = false;
  let musicClock = 0;
  let nextMotif = 6.5;

  function unlock() {
    if (!context) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      try {
        context = new Audio();
        master = context.createGain();
        master.gain.value = muted ? 0 : 0.16;
        master.connect(context.destination);
      } catch {
        context = null;
        master = null;
        return;
      }
    }
    if (context.state === 'suspended') context.resume().catch(() => {});
  }

  function tone(frequency, duration, type = 'triangle', volume = 0.7, endFrequency = frequency, delay = 0) {
    if (!context || !master || muted) return;
    const start = context.currentTime + delay;
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, endFrequency), start + duration);
    envelope.gain.setValueAtTime(0.0001, start);
    envelope.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), start + Math.min(0.025, duration / 3));
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(envelope);
    envelope.connect(master);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.01);
  }

  function play(name) {
    if (!context || muted) return;
    if (name === 'jump') tone(245, 0.12, 'triangle', 0.55, 440);
    else if (name === 'decoyDrop') tone(110, 0.16, 'triangle', 0.4, 48);
    else if (name === 'decoyChop') {
      tone(180, 0.09, 'sawtooth', 0.25, 55);
      tone(480, 0.045, 'triangle', 0.18, 160);
    }
    else if (name === 'corn') {
      tone(660, 0.11, 'sine', 0.55, 790);
      tone(880, 0.14, 'sine', 0.38, 990, 0.07);
    } else if (name === 'dash') tone(310, 0.25, 'sawtooth', 0.25, 75);
    else if (name === 'knife') tone(520, 0.22, 'triangle', 0.28, 230);
    else if (name === 'spotted') {
      tone(880, 0.11, 'square', 0.44, 620);
      tone(1180, 0.16, 'triangle', 0.32, 890, 0.045);
    } else if (name === 'poult') {
      tone(1080, 0.09, 'sine', 0.2, 1370);
      tone(1370, 0.13, 'sine', 0.15, 1640, 0.075);
    }
    else if (name === 'hit') {
      tone(145, 0.3, 'sawtooth', 0.6, 55);
      tone(75, 0.21, 'sine', 0.55, 42, 0.06);
    } else if (name === 'catch') {
      tone(220, 0.34, 'triangle', 0.48, 165);
      tone(174, 0.55, 'triangle', 0.45, 110, 0.22);
      tone(130, 0.72, 'sine', 0.34, 82, 0.5);
    } else if (name === 'escape') {
      for (const [i, note] of [523, 659, 784, 1047].entries()) tone(note, 0.31, 'triangle', 0.53, note * 1.04, i * 0.13);
    }
  }

  function toggleMute() {
    muted = !muted;
    if (!muted) unlock();
    if (master && context) master.gain.setTargetAtTime(muted ? 0 : 0.16, context.currentTime, 0.025);
    return muted;
  }

  function update(dt) {
    if (!context || muted) return;
    musicClock += dt;
    if (musicClock < nextMotif) return;
    nextMotif += 6.5;
    // A quiet three-note, turkey-like descending motif; scheduled only after a user gesture.
    tone(392, 0.12, 'sine', 0.12, 350);
    tone(330, 0.1, 'sine', 0.12, 285, 0.15);
    tone(262, 0.19, 'sine', 0.12, 220, 0.3);
  }

  return { unlock, play, toggleMute, update, isMuted: () => muted };
}
