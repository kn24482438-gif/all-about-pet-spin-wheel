/* ---------- sound: every effect is synthesised with Web Audio (no files to download, starts in sync with each animation).
   Palette: a toy shop. Woody ticks for taps, a marimba tuned to C major pentatonic for steps and confirmations,
   pouch crinkle, wicker thunks, cardboard, packing tape, the shop-door bell and a cash register.
   Browsers only allow audio after the first tap or key press, so the context is created then. The header button mutes it (remembered). */
const KEY = 'aap-sound';
let ctx = null, out = null, comp = null, on = (() => { try { return localStorage.getItem(KEY) !== '0'; } catch { return true; } })(), last = 0, noiseBuf = null;
const lastBy = {};
const PENTA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760, 2093];

function boot() {
  if (ctx || !on) return;
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ctx = new AC({ latencyHint: 'interactive' });
  comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; comp.attack.value = .002; comp.release.value = .12;
  out = ctx.createGain(); out.gain.value = .55; out.connect(comp); comp.connect(ctx.destination);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
const wake = () => { if (!on) return; boot(); if (ctx?.state === 'suspended') ctx.resume(); };
['pointerdown', 'keydown', 'touchstart'].forEach(e => addEventListener(e, wake, { capture: true, passive: true }));
document.addEventListener('visibilitychange', () => { if (!ctx) return; document.hidden ? ctx.suspend() : on && ctx.resume(); });

/* ---------- building blocks ---------- */
function env(g, t, a, peak, dur) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); }
function tone(f0, dur, { type = 'sine', f1 = f0, g = .2, a = .004, t = 0, curve = 'exp', dest = out } = {}) {
  const T = ctx.currentTime + t, o = ctx.createOscillator(), v = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, T); if (f1 !== f0) curve === 'exp' ? o.frequency.exponentialRampToValueAtTime(f1, T + dur) : o.frequency.linearRampToValueAtTime(f1, T + dur);
  env(v, T, a, g, dur); o.connect(v); v.connect(dest); o.start(T); o.stop(T + dur + .02);
}
function noise(dur, { f0 = 2000, f1 = f0, q = 1, type = 'bandpass', g = .15, a = .004, t = 0, am = 0 } = {}) {
  const T = ctx.currentTime + t, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), v = ctx.createGain();
  s.buffer = noiseBuf; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, T); if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, T + dur);
  env(v, T, a, g, dur); s.connect(f); f.connect(v);
  if (am) { const m = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain(); l.type = 'sawtooth'; l.frequency.value = am; lg.gain.value = .5; m.gain.value = .5; l.connect(lg); lg.connect(m.gain); v.connect(m); m.connect(out); l.start(T); l.stop(T + dur + .02); }
  else v.connect(out);
  s.start(T, Math.random() * .5); s.stop(T + dur + .02);
}
/* marimba: soft fundamental plus a quick, bright 4th partial */
const mar = (f, t = 0, g = .2, dur = .42) => { tone(f, dur, { g, t, a: .003 }); tone(f * 3.98, .08, { g: g * .28, t, a: .002 }); tone(f * 2, .16, { g: g * .12, t }); };
const tick = (f = 1500, t = 0, g = .14) => { tone(f, .045, { f1: f * .55, g, t, a: .002 }); noise(.018, { f0: 5000, type: 'highpass', g: g * .35, t }); };
const whoosh = (dur, { up = true, g = .2, t = 0, lo = 350, hi = 2600 } = {}) => noise(dur, { f0: up ? lo : hi, f1: up ? hi : lo, q: .9, g, a: dur * .55, t });
const crinkle = (t = 0, n = 7, g = .1) => { for (let i = 0; i < n; i++) noise(.018 + Math.random() * .02, { f0: 2400 + Math.random() * 3200, q: 3, g: g * (.5 + Math.random() * .7), t: t + i * .022 + Math.random() * .015 }); };
const thunk = (t = 0, g = .4) => { tone(170, .14, { f1: 80, g, t, a: .003 }); noise(.07, { f0: 900, type: 'lowpass', g: g * .45, t }); for (let i = 0; i < 3; i++) noise(.02, { f0: 1700 + i * 300, q: 4, g: g * .18, t: t + .03 + i * .028 }); };
const bell = (f, t = 0, g = .22, dur = 1.5) => { [[1, 1], [2.76, .45], [5.4, .22], [8.93, .1]].forEach(([r, k]) => tone(f * r, dur / (1 + r * .35), { g: g * k, t, a: .002 })); };

/* ---------- the sounds ---------- */
const S = {
  tap: () => tick(1500),
  hover: () => tone(2600, .022, { type: 'triangle', g: .025, a: .002 }),
  toggle: () => { tick(1200); tick(1800, .05, .1); },
  slide: o => tick(700 + (o.v ?? .5) * 1100, 0, .06),
  step: o => mar(PENTA[((o.i ?? 0) % 7 + 7) % 7 + 2], 0, .18),
  pop: () => { tone(380, .1, { f1: 940, g: .26, a: .003 }); tone(1500, .05, { type: 'triangle', g: .05, t: .05 }); },
  popDown: () => tone(820, .12, { f1: 280, g: .22, a: .003 }),
  pick: () => { crinkle(0, 8, .11); tone(420, .12, { f1: 980, g: .16, t: .02 }); }, // pouch lifted off the shelf
  land: () => { thunk(0, .38); mar(1567.98, .06, .09, .3); }, // pouch lands in the basket
  remove: () => { crinkle(0, 5, .08); tone(700, .14, { f1: 240, g: .18, t: .02 }); },
  empty: () => { whoosh(.35, { up: false, g: .16 }); thunk(.22, .25); },
  cover: () => { whoosh(.42, { g: .2, lo: 260, hi: 1800 }); tone(110, .3, { f1: 70, g: .12, t: .3 }); },
  reveal: () => { whoosh(.5, { g: .14, lo: 600, hi: 3200 }); mar(1046.5, .18, .07, .3); },
  menuOpen: () => { whoosh(.3, { g: .16 }); mar(659.25, .1, .12); mar(783.99, .16, .12); mar(1046.5, .22, .14); },
  menuClose: () => { whoosh(.26, { up: false, g: .13 }); mar(783.99, .04, .1); mar(523.25, .1, .1); },
  doorIn: () => whoosh(.32, { g: .1, lo: 300, hi: 900 }),
  bell: () => { bell(1318.5, 0, .2); bell(1760, .03, .1); bell(1318.5, .2, .1, 1.1); bell(1760, .36, .06, .9); },
  creak: o => { // hinge: a buzzy sawtooth through a narrow band, pitch wandering
    const T = ctx.currentTime + (o.t || 0), d = .62, osc = ctx.createOscillator(), f = ctx.createBiquadFilter(), v = ctx.createGain();
    osc.type = 'sawtooth'; osc.frequency.setValueAtTime(92, T); [.12, .25, .4, .52].forEach((k, i) => osc.frequency.linearRampToValueAtTime([128, 104, 146, 118][i], T + k)); osc.frequency.linearRampToValueAtTime(98, T + d);
    f.type = 'bandpass'; f.frequency.value = 1100; f.Q.value = 7; env(v, T, .08, .06, d); osc.connect(f); f.connect(v); v.connect(out); osc.start(T); osc.stop(T + d + .02);
  },
  doorStop: o => { tone(95, .2, { f1: 52, g: .3, t: o.t || 0 }); noise(.05, { f0: 700, type: 'lowpass', g: .12, t: o.t || 0 }); },
  walkIn: () => { whoosh(.72, { g: .16, lo: 220, hi: 2200 }); mar(783.99, .5, .09); mar(1046.5, .6, .1); },
  copy: () => { noise(.12, { f0: 1400, f1: 6500, q: 2, g: .1 }); mar(783.99, .08, .14); mar(1567.98, .16, .14); },
  toast: () => mar(1318.51, 0, .07, .3),
  error: () => { tone(220, .1, { type: 'square', g: .045 }); tone(165, .14, { type: 'square', g: .045, t: .1 }); },
  spin: () => whoosh(.38, { g: .1, lo: 500, hi: 2400 }),
  flap: o => { tone(150, .08, { f1: 85, g: .22, t: o.t || 0 }); noise(.05, { f0: 600, type: 'lowpass', g: .16, t: o.t || 0 }); },
  flapOpen: o => { noise(.09, { f0: 900, f1: 400, type: 'lowpass', g: .12, t: o.t || 0 }); tone(120, .07, { f1: 160, g: .1, t: o.t || 0 }); },
  tape: () => { noise(.36, { f0: 1100, f1: 3800, q: 1.4, g: .22, am: 46 }); noise(.04, { f0: 3000, q: 2, g: .08, t: .34 }); },
  slap: o => { noise(.04, { f0: 1600, type: 'lowpass', g: .32, t: o.t || 0 }); tone(210, .06, { f1: 120, g: .18, t: o.t || 0 }); },
  register: o => { const t = o.t || 0; noise(.16, { f0: 500, type: 'lowpass', g: .22, t }); thunk(t + .14, .3); bell(2637, t + .12, .1, .9); bell(3520, t + .28, .09, 1); for (let i = 0; i < 7; i++) tone(2800 + Math.random() * 2400, .07, { type: 'triangle', g: .035, t: t + .32 + i * .045 }); },
  paid: o => { const t = o.t || 0; [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => mar(f, t + i * .085, .15)); },
  rip: () => { for (let i = 0; i < 14; i++) noise(.03, { f0: 1600 + Math.random() * 2000, q: 1.5, g: .13 * (1 - i / 18), t: i * .026 }); tone(300, .25, { f1: 120, g: .08 }); },
  kibble: o => tick(1800 + Math.random() * 1600, o.t || 0, .045 + Math.random() * .03),
  pour: o => { const n = Math.min(26, o.n ?? 10); for (let i = 0; i < n; i++) S.kibble({ t: i * .028 + Math.random() * .02 }); },
  boing: o => { const k = Math.min(1, (o.v ?? 8) / 16); tone(260 + k * 120, .22, { f1: 520 + k * 200, g: .08 + k * .1, curve: 'lin' }); tone(520, .14, { f1: 300, g: .05, t: .1 }); },
  chime: () => [523.25, 783.99, 1046.5, 1318.51].forEach((f, i) => mar(f, i * .07, .14)),
  bye: () => { mar(783.99, 0, .12); mar(523.25, .1, .12); },
  /* cancel an order */
  peel: () => { noise(.22, { f0: 2600, f1: 900, q: 1.2, g: .16, am: 70 }); noise(.3, { f0: 1800, f1: 600, q: .8, g: .05, t: .2, a: .1 }); }, // sticker label peels off, then flutters
  cutterIn: () => { for (let i = 0; i < 4; i++) tick(2600 + i * 180, i * .045, .07); whoosh(.3, { g: .08, t: .12, lo: 900, hi: 2600 }); tone(3200, .05, { type: 'triangle', g: .05, t: .38 }); }, // blade ratchets out, cutter drops in, touches the tape
  slice: o => { const d = o.d || .7; noise(d, { f0: 3000, f1: 5200, q: 2.4, g: .17, a: .03, am: 90 }); noise(d, { f0: 800, f1: 1100, q: 1, g: .05, a: .03 }); noise(.05, { f0: 2500, q: 2, g: .1, t: d - .02 }); }, // blade scratching along the tape
  cutterOut: () => whoosh(.32, { g: .08, lo: 700, hi: 2400 }),
  snap: () => { noise(.03, { f0: 4000, q: 1.5, g: .2 }); tone(260, .09, { f1: 140, g: .12 }); }, // the cut tape lets go
  fly: o => { crinkle(o.t || 0, 4, .06); whoosh(.4, { g: .05, t: (o.t || 0) + .05, lo: 600, hi: 2000 }); },
  shelf: o => { tone(240, .08, { f1: 150, g: .14, t: o.t || 0 }); noise(.04, { f0: 1200, type: 'lowpass', g: .08, t: o.t || 0 }); }, // pack set down on a metal shelf
  fold: () => { for (let i = 0; i < 5; i++) noise(.04, { f0: 500 + Math.random() * 500, type: 'lowpass', g: .14, t: i * .05 }); whoosh(.35, { up: false, g: .08, t: .1 }); },
  bkdrop: o => { thunk(o.t || 0, .2); crinkle((o.t || 0) - .03, 3, .05); },
  cancelled: () => { mar(783.99, 0, .12); mar(659.25, .1, .12); mar(1046.5, .24, .13, .6); },
  /* pack + misc */
  open: () => whoosh(.5, { g: .07, lo: 300, hi: 1400 }),
  close: () => whoosh(.45, { up: false, g: .06, lo: 300, hi: 1400 }),
  stepTick: o => { tick(1300 + (o.i || 0) * 160, 0, .08); },
  stamp: o => { tone(120, .12, { f1: 60, g: .32, t: o.t || 0 }); noise(.06, { f0: 1800, type: 'lowpass', g: .2, t: o.t || 0 }); },
  codeOk: () => { mar(659.25, 0, .13); mar(987.77, .08, .13); mar(1318.51, .16, .14); },
  soundOn: () => { mar(783.99, 0, .14); mar(1046.5, .07, .14); },
  /* shop map filter */
  mapOpen: () => { crinkle(0, 6, .09); noise(.3, { f0: 600, f1: 1900, q: .8, g: .1, t: .06, a: .12 }); crinkle(.24, 9, .08); noise(.05, { f0: 480, type: 'lowpass', g: .16, t: .2 }); noise(.05, { f0: 420, type: 'lowpass', g: .18, t: .44 }); }, // picked up, folds fall open
  mapFold: () => { crinkle(0, 5, .08); noise(.26, { f0: 1700, f1: 600, q: .8, g: .09, a: .1 }); noise(.05, { f0: 450, type: 'lowpass', g: .16, t: .2 }); noise(.05, { f0: 380, type: 'lowpass', g: .18, t: .4 }); },
  mapFlap: o => { const t = o.t || 0, k = o.i || 0; noise(.16, { f0: 1800 - k * 200, f1: 500, q: .7, g: .12, a: .05, t }); crinkle(t + .02, 4, .06); noise(.05, { f0: 420 - k * 30, type: 'lowpass', g: .2, t: t + .14 }); }, // one panel swings over and lands flat
  coin: o => { const t = o.t || 0, f = 2500 + Math.random() * 600; tone(f, .3, { type: 'triangle', g: .05, t }); tone(f * 1.51, .2, { g: .03, t }); tone(f * 2.2, .1, { g: .02, t: t + .01 }); tick(4400, t, .035); },
  cash: o => { for (let i = 0; i < 3; i++) noise(.06, { f0: 2800 + i * 400, q: 2, g: .07, t: i * .06 }); for (let i = 0; i < (o.n || 2); i++) S.coin({ t: .2 + i * .085 + Math.random() * .02 }); }, // notes flick, coins drop in
  card: () => { noise(.24, { f0: 1400, f1: 4600, q: 1.2, g: .12, a: .09 }); mar(1046.5, .2, .1); mar(1567.98, .3, .12, .6); bell(3135.96, .34, .05, .9); }, // black card slides out, sparkle
  bark: () => { const woof = (t, k) => { const T = ctx.currentTime + t, o = ctx.createOscillator(), f = ctx.createBiquadFilter(), v = ctx.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(320 * k, T); o.frequency.linearRampToValueAtTime(470 * k, T + .03); o.frequency.exponentialRampToValueAtTime(180 * k, T + .14);
      f.type = 'bandpass'; f.frequency.setValueAtTime(1150, T); f.frequency.exponentialRampToValueAtTime(600, T + .14); f.Q.value = 2.4;
      env(v, T, .008, .2, .16); o.connect(f); f.connect(v); v.connect(out); o.start(T); o.stop(T + .18); noise(.05, { f0: 1500, q: 1, g: .05, t }); };
    woof(0, 1); woof(.19, 1.06); },
  meow: () => { const T = ctx.currentTime, d = .52, o = ctx.createOscillator(), f = ctx.createBiquadFilter(), v = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(470, T); o.frequency.linearRampToValueAtTime(780, T + .16); o.frequency.linearRampToValueAtTime(700, T + .3); o.frequency.exponentialRampToValueAtTime(400, T + d);
    l.frequency.value = 7; lg.gain.value = 14; l.connect(lg); lg.connect(o.frequency);
    f.type = 'bandpass'; f.frequency.setValueAtTime(800, T); f.frequency.linearRampToValueAtTime(1900, T + .16); f.frequency.exponentialRampToValueAtTime(900, T + d); f.Q.value = 3;
    env(v, T, .07, .13, d); o.connect(f); f.connect(v); v.connect(out); o.start(T); l.start(T); o.stop(T + d + .02); l.stop(T + d + .02); },
  pin: () => { tone(1100, .07, { f1: 420, g: .1 }); tone(240, .09, { f1: 130, g: .2, t: .08 }); noise(.03, { f0: 2000, q: 2, g: .08, t: .08 }); mar(1318.51, .14, .07, .25); }, // pin drops and sticks
};
/* minimum gap between repeats of the same sound (ms), so fast scrolling or dragging never machine-guns */
const GAP = { mapFlap: 0, coin: 0, cash: 120, bark: 250, meow: 300, bkdrop: 0, shelf: 0, fly: 0, stepTick: 0, flapOpen: 0, hover: 50, slide: 40, kibble: 30, step: 60, boing: 90, error: 300, toast: 150, tap: 40, spin: 200, flap: 0 };

export function sfx(name, o = {}) {
  if (!on || !ctx || ctx.state !== 'running' || !S[name]) return;
  const now = performance.now();
  if (now - (lastBy[name] || 0) < (GAP[name] ?? 25)) return;
  if ((name === 'tap' || name === 'toast') && now - last < (name === 'toast' ? 160 : 70)) return; // a specific sound already covered this action
  lastBy[name] = now; if (name !== 'hover' && name !== 'kibble' && name !== 'slide') last = now;
  try { S[name](o); } catch {}
}
export const soundOn = () => on;
/* a scene was skipped: cut every sound already scheduled for it (they hang off the old output, which is unplugged) */
export function hush() { if (!ctx || !out) return; const old = out; out = ctx.createGain(); out.gain.value = old.gain.value; out.connect(comp); old.gain.setTargetAtTime(0, ctx.currentTime, .015); setTimeout(() => old.disconnect(), 120); }
export function setSound(v) {
  on = v; try { localStorage.setItem(KEY, v ? '1' : '0'); } catch {}
  if (v) { wake(); setTimeout(() => sfx('soundOn'), 30); } else ctx?.suspend();
  document.querySelectorAll('#sndBtn').forEach(b => { b.setAttribute('aria-pressed', v); b.setAttribute('aria-label', v ? 'ปิดเสียงเว็บ' : 'เปิดเสียงเว็บ'); b.classList.toggle('off', !v); });
}

/* ---------- site-wide: every tap gets a tick, mouse hover a faint tick, sliders and switches click, invalid fields buzz ---------- */
const TAPPABLE = 'button,a[href],[role=button],summary,label,select';
document.addEventListener('click', e => { const t = e.target.closest?.(TAPPABLE); if (t && !t.closest('[data-sfx=none]')) sfx('tap'); });
let hov = null;
document.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const t = e.target.closest?.('button,a[href],[role=button]'); if (t === hov) return; hov = t; if (t && !t.disabled) sfx('hover'); });
document.addEventListener('input', e => { const t = e.target; if (t.type === 'range') sfx('slide', { v: (t.value - (t.min || 0)) / ((t.max || 100) - (t.min || 0)) }); });
document.addEventListener('change', e => { const t = e.target; if (t.type === 'checkbox' || t.type === 'radio') sfx('toggle'); });
new MutationObserver(ms => { if (ms.some(m => m.target.getAttribute?.('aria-invalid') === 'true')) sfx('error'); }).observe(document.body, { attributes: true, attributeFilter: ['aria-invalid'], subtree: true });
