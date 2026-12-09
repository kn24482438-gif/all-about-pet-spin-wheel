/* ---------- smooth mode for weaker computers ----------
   LITE swaps the heaviest effects for cheaper versions that look alike: the filter map unfolds as one sheet
   instead of six 3D paper panels, WebGL and canvases draw at 1x pixels, smooth-scroll emulation is off and the
   looping decorations stop. It turns on by itself on machines with few CPU cores or little memory, or after a
   heavy scene is measured dropping frames; the menu switch overrides both (remembered). */
const KEY = 'aap-lite';
const saved = (() => { try { return localStorage.getItem(KEY); } catch { return null; } })();
const weak = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) < 4;
let LITE = saved != null ? saved === '1' : weak;
document.documentElement.classList.toggle('lite', LITE);
export const lite = () => LITE;
export function setLite(v, remember = true) {
  if (v === LITE) return; LITE = v; document.documentElement.classList.toggle('lite', v);
  if (remember) try { localStorage.setItem(KEY, v ? '1' : '0'); } catch {}
  dispatchEvent(new CustomEvent('aap-lite', { detail: v }));
}
/* watch the frames of a heavy scene; if a third of them miss ~25fps, use smooth mode from the next scene on
   (only when the person has not chosen a mode in the menu) */
export function watchFrames() {
  if (LITE || saved != null || (() => { try { return localStorage.getItem(KEY) != null; } catch { return true; } })()) return () => {};
  const f = []; let l = performance.now(), on = true;
  const k = t => { f.push(t - l); l = t; if (on) requestAnimationFrame(k); }; requestAnimationFrame(k);
  return () => { on = false; const s = f.slice(3); if (s.length > 12 && s.filter(x => x > 40).length / s.length > .33) { LITE = true; document.documentElement.classList.add('lite'); dispatchEvent(new CustomEvent('aap-lite', { detail: true })); } };
}
export const dpr = (cap = 2) => Math.min(devicePixelRatio || 1, LITE ? 1 : cap);
