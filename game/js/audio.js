// audio.js — all sound is generated in code (WebAudio, no files).
// One job: sound. Everything is guarded: no audio, no crash.

let audioCtx = null;
let chimeT = 0;

function ensureAudio() {
  if (G.muted) return;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
  } catch (e) { audioCtx = null; }
}

function tone(freq, dur, type, vol, when) {
  if (!audioCtx || G.muted) return;
  try {
    const t0 = audioCtx.currentTime + (when || 0);
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = type || 'sine';
    o.frequency.value = freq;
    g.gain.setValueAtTime(vol || 0.12, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g); g.connect(audioCtx.destination);
    o.start(t0); o.stop(t0 + dur + 0.02);
  } catch (e) { /* ignore */ }
}

function playCoin() { tone(1318, 0.09, 'sine', 0.10); tone(1760, 0.14, 'sine', 0.08, 0.06); }
function playBuy() { tone(523, 0.10, 'triangle', 0.12); tone(659, 0.10, 'triangle', 0.12, 0.07); tone(784, 0.16, 'triangle', 0.12, 0.14); }
function playClick() { tone(880, 0.05, 'square', 0.05); }
function playError() { tone(160, 0.18, 'square', 0.08); }
function playDayEnd() { tone(392, 0.15, 'triangle', 0.10); tone(523, 0.15, 'triangle', 0.10, 0.12); tone(659, 0.25, 'triangle', 0.10, 0.24); }

// A soft wind-chime arpeggio every few seconds while playing.
function ambientChime(dt) {
  if (!audioCtx || G.muted || G.screen !== 'game') return;
  chimeT += dt;
  if (chimeT > 9) {
    chimeT = 0;
    const notes = [1046, 1174, 1318, 1568];
    const n = notes[(Math.random() * notes.length) | 0];
    tone(n, 1.2, 'sine', 0.03);
    tone(n * 1.5, 1.0, 'sine', 0.02, 0.4);
  }
}
