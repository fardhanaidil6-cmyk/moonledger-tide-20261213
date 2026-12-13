// Tiny WebAudio blips, synthesised on the spot — no audio files, no network.
'use strict';

const SoundBox = (() => {
  let ctx = null;
  function ensure() {
    if (!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); }
      catch (e) { ctx = null; }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type, gain, slideTo) {
    const ac = ensure(); if (!ac) return;
    const osc = ac.createOscillator(), g = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
    g.gain.setValueAtTime(gain || 0.12, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
    osc.connect(g).connect(ac.destination);
    osc.start(); osc.stop(ac.currentTime + dur + 0.02);
  }
  return {
    unlock() { ensure(); },
    castWhoosh() { tone(900, 0.35, 'sine', 0.05, 220); },
    splash()     { tone(320, 0.18, 'triangle', 0.10, 90); },
    bite()       { tone(1180, 0.09, 'square', 0.06); setTimeout(() => tone(1180, 0.09, 'square', 0.06), 110); },
    reelTick()   { tone(1500 + Math.random() * 500, 0.03, 'square', 0.02); },
    snap()       { tone(1400, 0.25, 'sawtooth', 0.10, 120); },
    catchJingle(legendary) {
      const notes = legendary ? [523, 659, 784, 1047, 1319] : [659, 784, 988];
      notes.forEach((n, i) => setTimeout(() => tone(n, 0.22, 'triangle', 0.11), i * 95));
    },
    coins() { tone(1568, 0.08, 'square', 0.05); setTimeout(() => tone(2093, 0.16, 'square', 0.05), 70); },
  };
})();
