/* ---------- promotions: one pinned scroll story (brand carousel -> brand promos -> manifesto -> lineup)
   followed by a plain list of every promo, filterable by brand. Promos and codes are samples. */
import { BRANDS, byId, baht } from './data.js';
import { Pack, raycast, view, thumb, PHONE } from './gl.js';
import { RM, TOUCH, clamp, lerp, easeIO, esc, scrollY_, scrollTo, toast, setFlav } from './main.js';
import { PROMOS, shown, condText } from './codes.js';
import { sfx } from './sfx.js';

export { PROMOS };
const HEROP = { aap: 'chicken', kibbo: 'beef', neko: 'tuna', muncho: 'jerky', pawlab: 'senior' };
const promosOf = b => shown(b);
const maxOff = b => { const pc = promosOf(b).filter(p => p.off.endsWith('%')).map(p => parseInt(p.off)); return pc.length ? `ลดสูงสุด ${Math.max(...pc)}%` : 'ของแถมและส่วนลดพิเศษ'; };
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mixA = (A, B, t) => A.map((v, i) => lerp(v, B[i], t)), rgb = A => `rgb(${A.map(Math.round).join(',')})`;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mixS = (a, b, t) => { const o = {}; for (const k of ['x', 'y', 'h', 'rz', 'ry', 'rx', 'z', 'op', 'shadow']) o[k] = lerp(a[k] ?? (k === 'op' || k === 'shadow' ? 1 : 0), b[k] ?? (k === 'op' || k === 'shadow' ? 1 : 0), t); return o; };
const GL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789%';

export function copyCode(code) {
  sfx('copy'); const ok = () => toast(`คัดลอกโค้ด ${code} แล้ว ใช้ตอนชำระเงินได้เลย`);
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(code).then(ok, () => toast(`โค้ดคือ ${code}`)); else toast(`โค้ดคือ ${code}`);
}
export const ALLB = { id: 'all', name: 'ทุกแบรนด์', th: 'ใช้ได้ทั้งร้าน', color: '#FFC23D' };
export const coupon = (p, prev) => { const br = p.b === 'all' ? ALLB : BRANDS.find(b => b.id === p.b) || ALLB, c = condText(p), pid = p.pid && byId(p.pid) ? p.pid : ''; return `<article class="cp" style="--bc:${br.color}">
  <div class="cp__stub"><span class="cp__off disp">${esc(p.off)}</span><span class="cp__br">${esc(br.name)}</span></div>
  <div class="cp__body"><p class="cp__tag">${esc(p.tag)}</p><h3 class="cp__h">${esc(p.th)}</h3><p class="cp__p">${esc(p.body)}</p>
    <p class="cp__until">${esc(p.until)}${c ? ' · ' + esc(c) : ''}</p>
    <div class="cp__row"><button type="button" class="cp__code" ${prev ? 'tabindex="-1"' : `data-copy="${esc(p.code)}"`} aria-label="คัดลอกโค้ด ${esc(p.code)}"><span>${esc(p.code)}</span><b>คัดลอก</b></button><a class="cp__go" href="${pid ? '#p-' + pid : '#shop'}"${prev ? ' tabindex="-1"' : ''}>${pid ? 'ดูสินค้า' : 'ไปช้อป'} →</a></div></div>
  ${pid ? `<img class="cp__img" src="${thumb(pid)}" alt="" loading="lazy">` : ''}</article>`; };

export function mountPromos(app) {
  const N = BRANDS.length;
  app.innerHTML = `<section class="pst" id="pst" aria-label="โปรโมชั่นตามแบรนด์">
    <div class="pin pst__pin" id="pPin">
      <div class="grid-bg" aria-hidden="true"></div>
      <div class="pst__man" id="pMan" aria-hidden="true"><span class="disp">SAVE</span><span class="disp">MORE</span></div>
      <div class="pst__ui ph" id="pHero">
        <p class="ph__k">PROMOTIONS · ${shown().length} โปร ${N} แบรนด์</p>
        <h1 class="ph__t disp" id="pTitle" aria-live="polite"><span class="cur">${BRANDS[0].name}</span></h1>
        <p class="ph__s" id="pSub">${maxOff(BRANDS[0].id)} · ${promosOf(BRANDS[0].id).length} โปร</p>
        <div class="ph__chips" role="group" aria-label="เลือกแบรนด์">${BRANDS.map((b, i) => `<button type="button" data-bi="${i}" style="--bc:${b.color}" aria-pressed="${i === 0}">${b.name}</button>`).join('')}</div>
        <div class="ph__nav"><button class="ph__arr" id="pPrev" type="button" aria-label="แบรนด์ก่อนหน้า"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button><button class="ph__arr" id="pNext" type="button" aria-label="แบรนด์ถัดไป"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>
        <button class="ph__skip" id="pSkip" type="button">ดูโปรทั้งหมดแบบรายการ ↓</button>
        <p class="ph__hint" aria-hidden="true">ลากซ้ายขวาเพื่อเปลี่ยนแบรนด์ · เลื่อนลงเพื่อดูโปร</p>
        <span class="ph__strip" aria-hidden="true"></span>
      </div>
      <div class="pst__ui ps2" id="pStory">
        <ol class="ps2__ic" id="pIcons"></ol>
        <div class="ps2__copy">
          <p class="ps2__tag" id="sTag"></p>
          <h2 class="ps2__t disp" id="sTitle"><span class="bars" aria-hidden="true"><i></i><i></i></span></h2>
          <p class="ps2__th" id="sTh"></p>
          <p class="ps2__body" id="sBody"></p>
          <div class="ps2__cp"><button type="button" class="cp__code" id="sCode"><span></span><b>คัดลอก</b></button><a class="cp__go" id="sGo" href="#shop">ดูสินค้า →</a></div>
          <p class="ps2__until" id="sUntil"></p>
        </div>
      </div>
    </div>
  </section>
  <a class="sp-ad" href="#1212"><span class="sp-ad__d disp">12.12</span><span class="sp-ad__t"><b>SPIN &amp; WIN ที่หน้าร้าน</b><small>ช้อปครบ ฿1,212 ต่อบิล หมุนวงล้อ ทุกช่องมีรางวัล</small></span><span class="sp-ad__go" aria-hidden="true">→</span></a>
  <section class="plist" id="plist" aria-labelledby="plistH">
    <div class="plist__head"><h2 class="disp" id="plistH">ALL DEALS</h2><p>โปรทั้งหมด ${shown().length} รายการ แยกตามแบรนด์ กดโค้ดเพื่อคัดลอก</p>
      <div class="plist__chips" role="group" aria-label="กรองตามแบรนด์"><button type="button" data-lb="" aria-pressed="true" style="--bc:#000">ทุกแบรนด์<b>${shown().length}</b></button>${BRANDS.map(b => `<button type="button" data-lb="${b.id}" aria-pressed="false" style="--bc:${b.color}"><i aria-hidden="true"></i>${b.name}<b>${promosOf(b.id).length}</b></button>`).join('')}</div></div>
    <div id="plGroups"></div>
    <p class="plist__note">โปรโมชันและโค้ดในหน้านี้เป็นข้อมูลตัวอย่าง</p>
  </section>`;
  const $ = s => app.querySelector(s), pst = $('#pst'), pin = $('#pPin');

  /* ---------- plain list ---------- */
  let lb = '';
  function drawList() {
    const wide = shown('all');
    $('#plGroups').innerHTML = (!lb && wide.length ? `<section class="plg" style="--bc:${ALLB.color}"><h3 class="plg__h"><span class="disp">ALL BRANDS</span><span>${ALLB.th} · ${wide.length} โปร</span></h3><div class="plg__grid">${wide.map(p => coupon(p)).join('')}</div></section>` : '') + BRANDS.filter(b => !lb || b.id === lb).map(b => `<section class="plg" style="--bc:${b.color}"><h3 class="plg__h"><span class="disp">${b.name}</span><span>${b.th} · ${promosOf(b.id).length} โปร</span></h3><div class="plg__grid">${promosOf(b.id).map(p => coupon(p)).join('')}${promosOf(b.id).length ? '' : '<p class="plg__none">ตอนนี้ยังไม่มีโปรของแบรนด์นี้</p>'}</div></section>`).join('');
    app.querySelectorAll('[data-lb]').forEach(x => x.setAttribute('aria-pressed', x.dataset.lb === lb));
  }
  drawList();
  app.addEventListener('click', e => {
    const c = e.target.closest('[data-copy]'); if (c) { copyCode(c.dataset.copy); c.classList.add('done'); setTimeout(() => c.classList.remove('done'), 1200); return; }
    const l = e.target.closest('[data-lb]'); if (l) { lb = l.dataset.lb; drawList(); }
  });
  const toList = () => scrollTo($('#plist').offsetTop - 70);
  $('#pSkip').onclick = toList;

  /* ---------- 3D packs ---------- */
  const heroPacks = BRANDS.map(b => { const p = new Pack(); p.set(HEROP[b.id]); return p; });
  heroPacks.forEach((p, i) => p.bi = i);

  /* ---------- carousel (critically damped spring, drag + throw) ---------- */
  let car = 0, cv = 0, target = 0, live = 0, drag = null, vel = 0;
  const stepPx = () => innerWidth * (PHONE() ? .42 : .2);
  function setBrand(i) { target = clamp(Math.round(i), 0, N - 1); }
  function onLive(i, dir) {
    const b = BRANDS[i], t = $('#pTitle'), old = t.querySelector('.cur');
    const nw = document.createElement('span'); nw.className = 'cur'; nw.textContent = b.name;
    if (!RM) { old.className = dir > 0 ? 'out up' : 'out dn'; nw.classList.add(dir > 0 ? 'in-up' : 'in-dn'); setTimeout(() => old.remove(), 650); requestAnimationFrame(() => requestAnimationFrame(() => nw.classList.remove('in-up', 'in-dn'))); } else old.remove();
    t.appendChild(nw);
    $('#pSub').textContent = `${maxOff(b.id)} · ${promosOf(b.id).length} โปร`;
    app.querySelectorAll('[data-bi]').forEach(x => x.setAttribute('aria-pressed', +x.dataset.bi === i));
    setFlav(b.color); buildIcons(); step = -1; sfx('step', { i });
    if (!promosOf(b.id).length) { $('#sTag').textContent = b.name; $('#sTitle').textContent = 'COMING SOON'; $('#sTh').textContent = 'ตอนนี้ยังไม่มีโปรของแบรนด์นี้'; $('#sBody').textContent = 'ดูโปรของแบรนด์อื่น หรือกลับมาเช็กใหม่เร็วๆ นี้'; $('#sUntil').textContent = ''; app.querySelector('.ps2__cp').hidden = true; } else app.querySelector('.ps2__cp').hidden = false;
  }
  $('#pPrev').onclick = () => setBrand(target - 1); $('#pNext').onclick = () => setBrand(target + 1);
  app.querySelectorAll('[data-bi]').forEach(x => x.onclick = () => setBrand(+x.dataset.bi));
  const heroOn = () => Y < .3;
  pin.addEventListener('pointerdown', e => { if (!heroOn() || e.button || e.target.closest('button,a')) return; drag = { x: e.clientX, y: e.clientY, c0: car, moved: false, lx: e.clientX, lt: performance.now() }; vel = 0; });
  const onMove = e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!drag.moved && Math.abs(dy) > 8 && Math.abs(dy) > Math.abs(dx)) { drag = null; return; } if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.2) drag.moved = true; if (drag.moved) { car = clamp(drag.c0 - dx / stepPx(), -.4, N - .6); target = car; cv = 0; const now = performance.now(), v = -(e.clientX - drag.lx) / stepPx() / Math.max(1, (now - drag.lt) / 1000); vel = clamp(lerp(vel, v, .35), -14, 14); drag.lx = e.clientX; drag.lt = now; } };
  const onUp = e => { if (!drag) return; const d = drag; drag = null; if (d.moved) { if (performance.now() - d.lt > 90) vel = 0; setBrand(car + vel * .22); } else { const hit = raycast(heroPacks, e.clientX, e.clientY); if (hit) setBrand(hit.bi); } };
  addEventListener('pointermove', onMove, { passive: true }); addEventListener('pointerup', onUp); const onCancel = () => { if (drag?.moved) setBrand(car); drag = null; }; addEventListener('pointercancel', onCancel);
  const onKey = e => { if (!heroOn() || e.target.closest('input,textarea')) return; if (e.key === 'ArrowRight') setBrand(target + 1); if (e.key === 'ArrowLeft') setBrand(target - 1); };
  addEventListener('keydown', onKey);

  /* ---------- story copy with decode reveal ---------- */
  let step = -1, decT = 0;
  function buildIcons() { const ps = promosOf(BRANDS[live].id); $('#pIcons').innerHTML = ps.map((p, i) => `<li><button type="button" data-st="${i}" aria-label="โปร ${i + 1}: ${esc(p.th)}"><span class="disp">0${i + 1}</span></button></li>`).join(''); }
  buildIcons();
  $('#pIcons').addEventListener('click', e => { const b = e.target.closest('[data-st]'); if (!b) return; const n = promosOf(BRANDS[live].id).length; scrollTo(pst.offsetTop + innerHeight * (S0 + (S1 - S0) * ((+b.dataset.st + .5) / n))); });
  function decode(el, text) {
    clearInterval(decT); el.innerHTML = '<span class="bars" aria-hidden="true"><i></i><i></i></span>'; el.setAttribute('aria-label', text);
    if (RM) { el.textContent = text; return; }
    setTimeout(() => { const t0 = performance.now(); decT = setInterval(() => { const k = clamp((performance.now() - t0) / 520), n = Math.floor(k * text.length);
      el.textContent = text.slice(0, n) + [...text.slice(n)].map(c => c === ' ' ? ' ' : GL[Math.floor(Math.random() * GL.length)]).join(''); if (k >= 1) { clearInterval(decT); el.textContent = text; } }, 30); }, 230);
  }
  function setStep(i) {
    const ps = promosOf(BRANDS[live].id), p = ps[i], br = BRANDS[live]; step = i;
    const blur = [$('#sTag'), $('#sTh'), $('#sBody'), $('#sUntil'), app.querySelector('.ps2__cp')];
    blur.forEach(el => el.classList.add('blur'));
    setTimeout(() => { $('#sTag').innerHTML = `<span class="sq" aria-hidden="true"></span>${br.name} · ${esc(p.tag)}`; $('#sTag').classList.remove('blur'); }, RM ? 0 : 200);
    setTimeout(() => { $('#sTh').textContent = p.th; $('#sBody').textContent = p.body; $('#sUntil').textContent = p.until;
      const c = $('#sCode'); c.dataset.copy = p.code; c.setAttribute('aria-label', `คัดลอกโค้ด ${p.code}`); c.querySelector('span').textContent = p.code; $('#sGo').href = '#p-' + p.pid;
      blur.forEach(el => el.classList.remove('blur')); }, RM ? 0 : 360);
    decode($('#sTitle'), p.title);
    app.querySelectorAll('[data-st]').forEach(b => b.classList.toggle('on', +b.dataset.st === i));
    // swap the pack mid-spin
    sfx('spin');
    spin = { t0: performance.now(), id: p.pid, swapped: false };
  }
  let spin = null, spinR = 0;

  /* ---------- timeline (viewport heights inside the pinned stage) ---------- */
  const S0 = .75, S1 = 3.15, END = 4.3;
  let Y = 0;
  const size = () => pst.style.height = `calc(100svh + ${END * 100}svh)`; size();

  function frame(now, dt) {
    const { vw: W, vh: H } = view(), ph = PHONE(), t = now / 1000;
    Y = (scrollY_() - pst.offsetTop) / H;
    // carousel spring
    if (!drag) { const k = 46, d = Math.min(.05, dt / 1000); cv += (k * (target - car) - 2 * Math.sqrt(k) * cv) * d; car += cv * d; }
    const ci = clamp(Math.round(car), 0, N - 1); if (ci !== live) { const dir = ci > live ? 1 : -1; live = ci; onLive(ci, dir); }
    const a = easeIO(clamp((Y - .15) / .6)), s = clamp((Y - S0) / (S1 - S0)), b = easeIO(clamp((Y - S1) / .5)), m = clamp((Y - 3.5) / .8);
    const br = BRANDS[live], ps = promosOf(br.id);
    // background + overlays
    pin.style.background = rgb(mixA(mixA(hex(br.color), hex('#F4ECDD'), .44), hex('#FFF3EC'), b));
    const op = { pHero: (1 - smooth(.05, .35, Y)), pStory: smooth(.55, .8, Y) * (1 - smooth(3.1, 3.3, Y)) };
    for (const [id, o] of Object.entries(op)) { const el = $('#' + id); el.style.opacity = o; el.style.visibility = o < .01 ? 'hidden' : 'visible'; el.style.pointerEvents = o < .5 ? 'none' : ''; }
    const man = $('#pMan'), mo = smooth(3.25, 3.6, Y);
    man.style.opacity = mo; man.style.visibility = mo < .01 ? 'hidden' : 'visible'; if (mo >= .01) { man.style.color = rgb(mixA(hex(br.color), [0, 0, 0], .32)); man.style.filter = `blur(${lerp(22, 2, easeIO(m))}px)`; man.style.transform = `translateX(${(m - .5) * 3}vw) scale(${lerp(1.08, 1, m)})`; }
    // story step
    if (ps.length && Y > S0 - .05 && Y < S1 + .2) { const i = Math.min(ps.length - 1, Math.floor(s * ps.length)); if (i !== step) setStep(i); }
    // hero poses
    const hc = { x: W / 2, y: H * (ph ? .52 : .6), h: Math.min(H * (ph ? .38 : .5), W * (ph ? .55 : .3) * 1.42) };
    const idle = RM ? 0 : 1;
    heroPacks.forEach((pk, i) => {
      const d = i - car, ad = Math.abs(d), sg = Math.sign(d);
      let st = { x: hc.x + sg * (Math.min(ad, 1) * (ph ? .42 : .2) + Math.max(0, ad - 1) * (ph ? .3 : .14)) * W, y: hc.y + Math.min(ad, 1) * H * .04 + Math.sin(t * 1.1 + i * 1.7) * 6 * idle,
        h: hc.h * (1 - .32 * Math.min(ad, 1) - .05 * Math.max(0, ad - 1)), rz: sg * 7 * smooth(0, 1, ad) + Math.sin(t * .8 + i * 2.3) * 1.4 * idle, ry: -d * 14 + Math.sin(t * .5 + i) * 4 * idle, z: -Math.min(ad, 6) * 40, op: ad < 2.6 ? 1 : clamp(1 - (ad - 2.6) / .5), shadow: 1 };
      if (i !== live) { st.x += sg * W * .9 * a; st.h *= 1 - .25 * a; st.op *= 1 - a; pk.place(st); return; }
      // the live brand's pack carries on through story -> manifesto, then scrolls away with the stage
      const story = { x: ph ? W * .5 : W * .29, y: ph ? H * .27 : H * .53, h: ph ? Math.min(H * .3, W * .5 * 1.42) : Math.min(H * .66, W * .3 * 1.42), rz: -5 + Math.sin(t * .7) * 1.5 * idle, ry: (step - 1) * 14, z: 0, shadow: .6 };
      if (spin) { const k = clamp((now - spin.t0) / (RM ? 1 : 700)); spinR = 360 * easeIO(k); if (k > .5 && !spin.swapped) { pk.set(spin.id); spin.swapped = true; } if (k >= 1) { spin = null; spinR = 0; } }
      story.ry += spinR;
      const mani = { x: W / 2, y: H * (ph ? .58 : .56), h: Math.min(H * (ph ? .42 : .56), W * (ph ? .6 : .32) * 1.42), rz: 0, ry: 360 * easeIO(m) * idle, z: 0, shadow: .8 };
      let P = mixS(st, story, a); P = mixS(P, mani, b);
      if (Y < S0 && !spin && pk.id !== HEROP[br.id]) pk.set(HEROP[br.id]);
      // the GL canvas is fixed: once the stage unpins, move the pack up with it, then stop drawing it
      const off = Math.max(0, Y - END) * H; if (off > H) return pk.visible(false);
      P.y -= off; pk.place(P);
    });
  }

  return {
    frame,
    enter() {},
    destroy() { heroPacks.forEach(p => p.dispose()); removeEventListener('pointermove', onMove); removeEventListener('pointerup', onUp); removeEventListener('pointercancel', onCancel); removeEventListener('keydown', onKey); clearInterval(decT); },
  };
}
