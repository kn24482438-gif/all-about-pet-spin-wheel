/* ---------- date ranges + the styled range calendar (back office) ----------
   A range is { k } for a preset or { k:'custom', a, b } where a/b are local day starts (b inclusive).
   resolve() turns it into a half-open window [a, b) plus the comparison window used for the "vs previous" deltas. */
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const sod = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
export const addD = (t, n) => { const d = new Date(t); d.setDate(d.getDate() + n); return d.getTime(); };
const addM = (t, n) => { const d = new Date(t); d.setDate(1); d.setMonth(d.getMonth() + n); return d.getTime(); };
const som = t => { const d = new Date(sod(t)); d.setDate(1); return d.getTime(); };
export const iso = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const dd = (t, o) => new Date(t).toLocaleDateString('th-TH', o);
const nDays = (a, b) => Math.round((b - a) / 864e5);

export const MAIN = [['today', 'วันนี้'], ['7', '7 วัน'], ['30', '30 วัน'], ['month', 'เดือนนี้']];
export const MORE = [['yest', 'เมื่อวาน'], ['lweek', '7 วันก่อนหน้า'], ['lmonth', 'เดือนที่แล้ว'], ['90', '90 วัน'], ['year', 'ปีนี้'], ['all', 'ทั้งหมด']];
const NAME = Object.fromEntries([...MAIN, ...MORE, ['custom', 'กำหนดเอง']]);

/* "1–7 ธ.ค. 2569", "28 พ.ย. – 4 ธ.ค. 2569", "30 ธ.ค. 2568 – 2 ม.ค. 2569" (b inclusive) */
export function fmtRange(a, b) {
  const A = new Date(a), B = new Date(b);
  if (sod(a) === sod(b)) return dd(a, { day: 'numeric', month: 'short', year: 'numeric' });
  if (A.getFullYear() !== B.getFullYear()) return `${dd(a, { day: 'numeric', month: 'short', year: 'numeric' })} – ${dd(b, { day: 'numeric', month: 'short', year: 'numeric' })}`;
  if (A.getMonth() !== B.getMonth()) return `${dd(a, { day: 'numeric', month: 'short' })} – ${dd(b, { day: 'numeric', month: 'short', year: 'numeric' })}`;
  return `${A.getDate()}–${dd(b, { day: 'numeric', month: 'short', year: 'numeric' })}`;
}

export function resolve(r, oldest = Date.now()) {
  const now = Date.now(), t0 = sod(now), tm = addD(t0, 1);
  let a, b, pa = null;
  switch (r.k) {
    case 'today': a = t0; b = tm; pa = addD(a, -1); break;
    case 'yest': a = addD(t0, -1); b = t0; pa = addD(a, -1); break;
    case '7': a = addD(t0, -6); b = tm; pa = addD(a, -7); break;
    case 'lweek': a = addD(t0, -13); b = addD(t0, -6); pa = addD(a, -7); break;
    case '30': a = addD(t0, -29); b = tm; pa = addD(a, -30); break;
    case '90': a = addD(t0, -89); b = tm; pa = addD(a, -90); break;
    case 'month': a = som(now); b = tm; pa = addM(a, -1); break;
    case 'lmonth': a = addM(som(now), -1); b = som(now); pa = addM(a, -1); break;
    case 'year': { const d = new Date(t0); d.setMonth(0, 1); a = d.getTime(); b = tm; const p = new Date(a); p.setFullYear(p.getFullYear() - 1); pa = p.getTime(); break; }
    case 'custom': a = sod(r.a); b = addD(sod(r.b), 1); pa = addD(a, -nDays(a, b)); break;
    default: a = sod(Math.min(oldest, now)); b = tm;
  }
  const end = Math.min(b, now), days = Math.max(1, nDays(a, b));
  /* compare like with like: the previous period up to the same elapsed point (today vs yesterday so far, this month vs last month so far) */
  const prev = pa == null ? null : { a: pa, b: b <= now ? a : Math.min(pa + (end - a), a) };
  return { k: r.k, a, b, days, end, prev, name: NAME[r.k] || 'ทั้งหมด', text: fmtRange(a, addD(b, -1)), ptext: prev ? fmtRange(prev.a, Math.max(prev.a, prev.b - 1)) : '' };
}

/* ---------- the calendar sheet ---------- */
const WD = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];
let open = null;
/* single: pick one day (e.g. an expiry date) instead of a range; min/max bound the selectable days */
export function openCal({ range = { k: 'all' }, oldest, onApply, title = 'เลือกช่วงวันที่', single = false, min: minT, max: maxT, value }) {
  if (open) open.close(true);
  const opener = document.activeElement, today = sod(Date.now()), max = sod(maxT ?? today), min = sod(minT ?? oldest ?? addD(today, -730));
  const cur = resolve(range, oldest);
  let a = single ? (value != null ? sod(value) : null) : range.k === 'all' ? null : cur.a, b = single ? a : range.k === 'all' ? null : addD(cur.b, -1), hov = null;
  let view = som(b ?? (single ? Math.max(min, Math.min(max, today)) : max)), wide = matchMedia('(min-width: 760px)').matches;
  if (!single) { if (wide && a != null && som(a) === som(b)) view = addM(view, -1);
    if (wide && a == null) view = addM(view, -1);
    if (wide && a != null && som(a) !== som(b)) view = som(a); }
  let focusT = b ?? Math.max(min, Math.min(max, today));

  const el = document.createElement('div');
  el.className = 'cal' + (single ? ' cal--one' : ''); el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'calH');
  el.innerHTML = `<div class="cal__p">
    <header class="cal__hd"><h2 id="calH" class="disp">${title}</h2><button type="button" class="cal__x" aria-label="ปิด">✕</button></header>
    <div class="cal__body">
      ${single ? '' : `<div class="cal__pre" role="group" aria-label="ช่วงสำเร็จรูป">${[...MAIN, ...MORE].map(([k, l]) => `<button type="button" data-k="${k}" aria-pressed="${range.k === k}">${l}</button>`).join('')}</div>`}
      <div class="cal__cal">
        <div class="cal__nav"><button type="button" class="cal__arr" data-m="-1" aria-label="เดือนก่อน">‹</button><p class="cal__hint" aria-live="polite"></p><button type="button" class="cal__arr" data-m="1" aria-label="เดือนถัดไป">›</button></div>
        <div class="cal__months"></div>
      </div>
    </div>
    <footer class="cal__ft"><div class="cal__sum"><small>${single ? 'วันที่เลือก' : 'ช่วงที่เลือก'}</small><b id="calSum">-</b></div>
      <button type="button" class="abtn" id="calClr">ล้าง</button><button type="button" class="abtn y" id="calOk">${single ? 'ใช้วันนี้' : 'ใช้ช่วงนี้'}</button></footer>
  </div>`;
  document.body.appendChild(el);
  const months = el.querySelector('.cal__months'), hint = el.querySelector('.cal__hint'), sum = el.querySelector('#calSum'), ok = el.querySelector('#calOk');

  function month(m) {
    const d = new Date(m), first = d.getDay(), len = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    let cells = '';
    for (let i = 0; i < first; i++) cells += '<span class="cal__e" aria-hidden="true"></span>';
    for (let n = 1; n <= len; n++) {
      const t = new Date(d.getFullYear(), d.getMonth(), n).getTime(), off = t > max || t < min;
      cells += `<button type="button" class="cal__d${t === today ? ' is-today' : ''}" data-t="${t}" ${off ? 'disabled' : ''} tabindex="-1" aria-pressed="false" aria-label="${dd(t, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}${t === today ? ' (วันนี้)' : ''}">${n}</button>`;
    }
    return `<section class="cal__m"><h3>${dd(m, { month: 'long', year: 'numeric' })}</h3><div class="cal__g" role="grid"><div class="cal__wd" aria-hidden="true">${WD.map(w => `<span>${w}</span>`).join('')}</div><div class="cal__days">${cells}</div></div></section>`;
  }
  /* rebuild only when the visible months change; selection and hover just repaint classes, so a tap never lands on a replaced button */
  let built = '';
  function draw(keepFocus) {
    const n = wide ? 2 : 1, key = view + ':' + n;
    if (key !== built) { built = key; months.innerHTML = Array.from({ length: n }, (_, i) => month(addM(view, i))).join(''); }
    el.querySelector('[data-m="-1"]').disabled = view <= som(min);
    el.querySelector('[data-m="1"]').disabled = addM(view, n - 1) >= som(max);
    const lo = a != null && b == null && hov != null ? Math.min(a, hov) : a, hi = a != null && b == null && hov != null ? Math.max(a, hov) : b;
    let anyFocus = false;
    months.querySelectorAll('.cal__d').forEach(d => { const t = +d.dataset.t, end = hi ?? lo;
      d.classList.toggle('in', lo != null && end != null && t > lo && t < end);
      d.classList.toggle('lo', lo != null && t === lo); d.classList.toggle('hi', end != null && t === end);
      d.classList.toggle('is-edge', lo != null && end != null && lo !== end && (t === lo || t === end));
      d.setAttribute('aria-pressed', t === lo || t === end);
      const f = t === focusT && !d.disabled; d.tabIndex = f ? 0 : -1; anyFocus ||= f; });
    if (!anyFocus) { const f = months.querySelector('.cal__d:not([disabled])'); if (f) f.tabIndex = 0; }
    if (single) { const n = a == null ? 0 : nDays(today, a); hint.textContent = a == null ? 'แตะวันที่' : n === 0 ? 'วันนี้' : n > 0 ? `อีก ${n} วัน` : `${-n} วันที่แล้ว`; sum.textContent = a == null ? 'ยังไม่ได้เลือก' : dd(a, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' }); }
    else { hint.textContent = a == null ? 'แตะวันเริ่มต้น' : b == null ? 'แตะวันสิ้นสุด' : `${nDays(a, addD(b, 1))} วัน`;
    sum.textContent = a == null ? 'ยังไม่ได้เลือก' : fmtRange(a, b ?? a) + (b == null ? ' – ?' : ''); }
    ok.disabled = a == null;
    if (keepFocus) months.querySelector(`[data-t="${focusT}"]`)?.focus({ preventScroll: true });
  }
  function pick(t) {
    if (single) { a = b = t; }
    else if (a == null || b != null) { a = t; b = null; }
    else { if (t < a) { b = a; a = t; } else b = t; }
    focusT = t; el.querySelectorAll('[data-k]').forEach(x => x.setAttribute('aria-pressed', 'false')); draw(true);
  }
  months.addEventListener('click', e => { const d = e.target.closest('.cal__d'); if (d && !d.disabled) pick(+d.dataset.t); });
  months.addEventListener('pointerover', e => { const d = e.target.closest('.cal__d'); if (single || !d || a == null || b != null) return; const t = +d.dataset.t; if (t !== hov) { hov = t; draw(); } });
  months.addEventListener('keydown', e => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key]; if (!step) return;
    e.preventDefault(); const t = Math.max(min, Math.min(max, addD(focusT, step))); focusT = t;
    const n = wide ? 2 : 1; if (t < view) view = som(t); else if (t >= addM(view, n)) view = addM(som(t), 1 - n);
    if (!single && a != null && b == null) hov = t; draw(true);
  });
  el.querySelectorAll('.cal__arr').forEach(x => x.onclick = () => { view = addM(view, +x.dataset.m); draw(); });
  el.querySelectorAll('[data-k]').forEach(x => x.onclick = () => { close(); onApply({ k: x.dataset.k }); });
  el.querySelector('#calClr').onclick = () => { a = b = hov = null; draw(); };
  ok.onclick = () => { if (a == null) return; const r = single ? { a } : { k: 'custom', a, b: b ?? a }; close(); onApply(r); };
  el.querySelector('.cal__x').onclick = () => close();
  el.addEventListener('click', e => { if (e.target === el) close(); });
  const onKey = e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } else if (e.key === 'Tab') { const f = [...el.querySelectorAll('button:not([disabled])')].filter(x => x.tabIndex >= 0); const i = f.indexOf(document.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); } } };
  document.addEventListener('keydown', onKey, true);
  const mq = matchMedia('(min-width: 760px)'), onMq = () => { wide = mq.matches; draw(); }; mq.addEventListener('change', onMq);
  draw(); requestAnimationFrame(() => { el.classList.add('on'); months.querySelector('[tabindex="0"]')?.focus({ preventScroll: true }); });
  function close(now) {
    document.removeEventListener('keydown', onKey, true); mq.removeEventListener('change', onMq); open = null;
    if (now || RM) el.remove(); else { el.classList.remove('on'); setTimeout(() => el.remove(), 260); }
    if (!now) opener?.focus?.({ preventScroll: true });
  }
  open = { close };
}
