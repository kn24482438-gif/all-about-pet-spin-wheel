/* ---------- shop filter as a paper shop map ----------
   Pressing "ตัวกรอง" picks a folded map up from the bottom-right corner and unfolds it.
   1 who is it for (dog / cat faces)  2 which aisle (top-down floor plan)  3 budget (a wallet: more notes and coins
   the bigger the budget, a black card for no limit)  4 favourite brands (rubber stamps). Paw prints walk to the result button. */
import { BRANDS, KIND } from './data.js';
import { RM, fast, lenis, esc } from './main.js';
import { sfx } from './sfx.js';

export const BUDGETS = [200, 500, 1000, 2000, 0]; // 0 = no limit
export const budLabel = v => v ? '฿' + v.toLocaleString('en-US') : 'ไม่จำกัด';

const DOG = `<svg viewBox="0 0 100 100" aria-hidden="true"><g stroke="#000" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
  <path class="ear ear--l" d="M28 28C10 26 4 50 9 66c3 9 15 7 18-5z" fill="#7A4A2A"/>
  <path class="ear ear--r" d="M72 28c18-2 24 22 19 38-3 9-15 7-18-5z" fill="#7A4A2A"/>
  <ellipse cx="50" cy="54" rx="29" ry="31" fill="#E9B472"/>
  <path d="M50 24c-6 8-6 18 0 24 6-6 6-16 0-24z" fill="#fff" stroke-width="3"/>
  <ellipse cx="50" cy="71" rx="16" ry="12" fill="#FFF3DF"/>
  <circle class="eye" cx="38" cy="49" r="4.6" fill="#000" stroke="none"/><circle class="eye" cx="62" cy="49" r="4.6" fill="#000" stroke="none"/>
  <path d="M44 62h12l-6 6z" fill="#000"/><path d="M50 68v4M43 73q7 5 14 0" fill="none"/>
  <path class="tng" d="M47 76q3 9 6 0" fill="#FF7A8A" stroke-width="3"/></g></svg>`;
const CAT = `<svg viewBox="0 0 100 100" aria-hidden="true"><g stroke="#000" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
  <path class="ear ear--l" d="M21 46l4-34 22 18z" fill="#F29A3E"/><path class="ear ear--r" d="M79 46l-4-34-22 18z" fill="#F29A3E"/>
  <path d="M27 36l1-13 9 8zM73 36l-1-13-9 8z" fill="#FFB7C4" stroke="none"/>
  <ellipse cx="50" cy="57" rx="32" ry="28" fill="#F6B25C"/>
  <path d="M42 31q2 5 0 10M50 30v11M58 31q-2 5 0 10" fill="none" stroke-width="3"/>
  <ellipse class="eye" cx="38" cy="54" rx="5" ry="6.5" fill="#000" stroke="none"/><ellipse class="eye" cx="62" cy="54" rx="5" ry="6.5" fill="#000" stroke="none"/>
  <path d="M45 63h10l-5 5z" fill="#FF7A8A" stroke-width="3"/><path d="M50 68q-4 6-9 3M50 68q4 6 9 3" fill="none" stroke-width="3"/>
  <path d="M16 62h14M17 71l13-4M84 62H70M83 71l-13-4" fill="none" stroke-width="2.5"/></g></svg>`;
const PIN = `<svg viewBox="0 0 24 32" aria-hidden="true"><path d="M12 30S3 18 3 11a9 9 0 0118 0c0 7-9 19-9 19z" fill="#E8463A" stroke="#000" stroke-width="2.5"/><circle cx="12" cy="11" r="3.5" fill="#fff" stroke="#000" stroke-width="2"/></svg>`;
const PAW = `<svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="16.5" rx="5.6" ry="4.6"/><circle cx="5.4" cy="10.2" r="2.4"/><circle cx="9.6" cy="6" r="2.4"/><circle cx="14.4" cy="6" r="2.4"/><circle cx="18.6" cy="10.2" r="2.4"/></svg>`;
const PETS = [['dog', 'ให้น้องหมา', DOG], ['cat', 'ให้น้องแมว', CAT], ['all', 'ทั้งคู่', `<span class="duo">${DOG}${CAT}</span>`]];
const AISLE = { dry: ['A', '#E9B472'], wet: ['B', '#5DB7F2'], treat: ['C', '#FF9EC7'] };
/* what sits in the wallet at each budget: Thai notes (100 red, 500 purple, 1000 brown) and coins */
const CASH = { 200: [[100, 100], 2], 500: [[100, 100, 500], 3], 1000: [[100, 500, 1000], 4], 2000: [[100, 500, 1000, 1000], 5] };

export function shopMap({ get, act, countWith }) {
  const el = document.createElement('div');
  el.className = 'smap'; el.hidden = true;
  el.innerHTML = `<div class="smap__bg" data-close></div>
  <section class="smap__sheet" role="dialog" aria-modal="true" aria-labelledby="smapH" data-lenis-prevent>
    <i class="smap__fold" aria-hidden="true"></i>
    <header class="smap__hd"><div><p class="smap__k">ALLABOUTPET · STORE MAP</p><h2 id="smapH" class="disp">แผนที่ร้าน</h2><p class="smap__sub">เลือกเส้นทางช้อปของคุณ จำนวนสินค้าเปลี่ยนตามทุกจุดที่เลือก</p></div>
      <button type="button" class="smap__x" data-close aria-label="ปิดแผนที่">✕</button></header>
    <div class="smap__grid">
      <fieldset class="smap__sec smap__sec--pet"><legend><b>1</b>มาซื้อให้ใคร</legend>
        <div class="pets">${PETS.map(([k, l, svg]) => `<button type="button" class="pet pet--${k}" data-pet="${k}" aria-pressed="false">${svg}<span>${l}</span><small data-n></small></button>`).join('')}</div>
        <p class="smap__hint">แตะหน้าน้องเพื่อทักทาย ร้านจะพาไปเฉพาะของที่น้องกินได้</p></fieldset>
      <fieldset class="smap__sec smap__sec--plan"><legend><b>2</b>เดินไปช่องไหน <small>เลือกได้หลายช่อง</small></legend>
        <div class="plan"><span class="plan__cash" aria-hidden="true">แคชเชียร์</span>
          <div class="plan__row">${Object.entries(AISLE).map(([k, [c, col]]) => `<button type="button" class="ais" data-kind="${k}" style="--ac:${col}" aria-pressed="false">
            <span class="ais__pin">${PIN}</span><span class="ais__racks" aria-hidden="true"><i></i><i></i></span><span class="ais__l"><b>${c}</b>${KIND[k]}</span><small data-n></small></button>`).join('')}</div>
          <span class="plan__door" aria-hidden="true">▲ ทางเข้า</span><span class="plan__you" aria-hidden="true">คุณอยู่ที่นี่</span></div></fieldset>
      <fieldset class="smap__sec smap__sec--bud"><legend><b>3</b>งบในกระเป๋า <small>ราคาเริ่มต้นไม่เกินงบ</small></legend>
        <div class="wal" aria-hidden="true"><div class="wal__cash"></div><div class="wal__body"><span class="wal__k">งบไม่เกิน</span><b class="wal__v disp"></b><i class="wal__clasp"></i></div></div>
        <div class="buds" role="radiogroup" aria-label="งบต่อชิ้น">${BUDGETS.map(v => `<button type="button" role="radio" data-bud="${v}" aria-checked="false">${budLabel(v)}</button>`).join('')}</div></fieldset>
      <fieldset class="smap__sec smap__sec--brand"><legend><b>4</b>แบรนด์ที่ชอบ <small>แตะเพื่อปั๊มตรา</small></legend>
        <div class="stamps">${BRANDS.map((b, i) => `<button type="button" class="stp" data-brand="${b.id}" style="--bc:${b.color};--r:${[-8, 6, -4, 9, -6][i % 5]}deg" aria-pressed="false"><span class="stp__ink"><b>${esc(b.name)}</b><small>APPROVED</small></span><small data-n></small></button>`).join('')}</div></fieldset>
    </div>
    <footer class="smap__ft"><button type="button" class="lnk" data-clear>ล้างแผนที่</button>
      <span class="smap__none" role="status">ยังไม่เจอสินค้า ลองเอาบางจุดออก</span><span class="paws" aria-hidden="true">${Array.from({ length: 6 }, (_, i) => `<i style="--i:${i}">${PAW}</i>`).join('')}</span>
      <button type="button" class="smap__go" data-close data-go>ไปดู <b data-total>0</b> รายการ →</button></footer>
  </section>`;
  document.body.append(el);
  const $ = s => el.querySelector(s), sheet = $('.smap__sheet');
  let isOpen = false, ret = null, lastBud = null, lastTotal = null, anim = null;
  const still = () => RM || fast();

  function drawWallet(bud, animate) {
    const cash = $('.wal__cash');
    $('.wal__v').textContent = budLabel(bud);
    el.querySelector('.wal').classList.toggle('wal--card', !bud);
    if (!bud) cash.innerHTML = `<span class="ccard"><i class="ccard__chip"></i><b>ALLABOUTPET</b><small>BLACK · NO LIMIT</small></span>`;
    else { const [notes, coins] = CASH[bud];
      cash.innerHTML = notes.map((v, i) => `<span class="note note--${v}" style="--i:${i};--n:${notes.length}"><b>${v}</b><i></i></span>`).join('')
        + Array.from({ length: coins }, (_, i) => `<span class="coin" style="--i:${i}"></span>`).join(''); }
    if (!animate || still()) return;
    cash.querySelectorAll('.note,.ccard').forEach((n, i) => n.animate([{ translate: '0 70%', opacity: 0 }, { translate: '0 0', opacity: 1 }], { duration: 420, delay: i * 70, easing: 'cubic-bezier(.3,1.4,.5,1)', fill: 'backwards' }));
    cash.querySelectorAll('.coin').forEach((c, i) => c.animate([{ translate: '0 -90px', opacity: 0 }, { translate: '0 0', opacity: 1, offset: .7 }, { translate: '0 -8px' }, { translate: '0 0' }], { duration: 520, delay: 160 + i * 80, easing: 'ease-in', fill: 'backwards' }));
  }

  function sync() {
    const s = get(), pet = s.f === 'dog' || s.f === 'cat' ? s.f : 'all';
    el.querySelectorAll('[data-pet]').forEach(b => { b.setAttribute('aria-pressed', b.dataset.pet === pet); const n = countWith({ f: b.dataset.pet }); b.querySelector('[data-n]').textContent = n + ' รายการ'; });
    el.querySelectorAll('[data-kind]').forEach(b => { b.setAttribute('aria-pressed', s.kinds.has(b.dataset.kind)); const n = countWith({ kinds: new Set([b.dataset.kind]) }); b.querySelector('[data-n]').textContent = n; b.classList.toggle('zero', !n); });
    el.querySelectorAll('[data-brand]').forEach(b => { b.setAttribute('aria-pressed', s.brands.has(b.dataset.brand)); const n = countWith({ brands: new Set([b.dataset.brand]) }); b.querySelector('[data-n]').textContent = n + ' รายการ'; b.classList.toggle('zero', !n); });
    el.querySelectorAll('[data-bud]').forEach(b => b.setAttribute('aria-checked', +b.dataset.bud === s.budget));
    if (s.budget !== lastBud) { drawWallet(s.budget, lastBud !== null && isOpen); lastBud = s.budget; }
    const total = countWith({});
    $('[data-total]').textContent = total; el.classList.toggle('smap--none', !total);
    if (total !== lastTotal && lastTotal !== null && isOpen && !still()) walk();
    lastTotal = total;
  }
  const walk = () => el.querySelectorAll('.paws i').forEach((p, i) => p.animate([{ opacity: 0, scale: .4 }, { opacity: 1, scale: 1.15, offset: .5 }, { opacity: 1, scale: 1 }], { duration: 300, delay: i * 70, easing: 'ease-out', fill: 'backwards' }));
  const kick = (b, k) => { if (still()) return; b.animate(k, { duration: 480, easing: 'cubic-bezier(.3,1.5,.5,1)' }); };

  el.addEventListener('click', e => {
    const t = e.target.closest('[data-close],[data-clear],[data-pet],[data-kind],[data-bud],[data-brand]'); if (!t) return;
    if (t.dataset.clear != null) { sfx('remove'); act('clear'); return; }
    if (t.dataset.close != null) { open(false); return; }
    if (t.dataset.pet) { const k = t.dataset.pet; sfx(k === 'dog' ? 'bark' : k === 'cat' ? 'meow' : 'pop');
      t.classList.remove('wig'); void t.offsetWidth; if (!still()) t.classList.add('wig'); act('pet', k); return; }
    if (t.dataset.kind) { const on = t.getAttribute('aria-pressed') !== 'true'; sfx(on ? 'pin' : 'popDown'); act('kind', t.dataset.kind); return; }
    if (t.dataset.bud != null) { const v = +t.dataset.bud; if (v === get().budget) return; sfx(v ? 'cash' : 'card', { n: v ? CASH[v][1] : 0 }); act('budget', v); return; }
    if (t.dataset.brand) { const on = t.getAttribute('aria-pressed') !== 'true'; sfx(on ? 'stamp' : 'popDown'); act('brand', t.dataset.brand);
      if (on) kick(t.querySelector('.stp__ink'), [{ scale: 1.6, opacity: 0 }, { scale: .92, opacity: 1, offset: .55 }, { scale: 1 }]); return; }
  });
  el.addEventListener('animationend', e => e.target.closest?.('.wig')?.classList.remove('wig'));
  el.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.stopPropagation(); open(false); return; }
    if (e.key === 'Tab') { const f = [...sheet.querySelectorAll('button:not([disabled])')]; const a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
    if (e.target.matches('[data-bud]') && /Arrow(Left|Right|Up|Down)/.test(e.key)) { e.preventDefault(); const bs = [...el.querySelectorAll('[data-bud]')], i = bs.indexOf(e.target) + (/Right|Down/.test(e.key) ? 1 : -1), n = bs[(i + bs.length) % bs.length]; n.focus(); n.click(); }
  });

  function open(o, from) {
    if (o === isOpen) return; isOpen = o; anim?.cancel();
    const bg = $('.smap__bg');
    if (o) {
      ret = from || document.activeElement; el.hidden = false; lenis?.stop(); document.body.style.overflow = 'hidden'; sync();
      if (RM) {} else if (fast()) sheet.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 140 });
      else {
        sfx('mapOpen');
        anim = sheet.animate([{ transform: 'scale(.14) rotate(-10deg)', opacity: 0 }, { transform: 'scale(.2) rotate(-5deg)', opacity: 1, offset: .2 },
          { transform: 'scale(1,.32) rotate(-1.5deg)', offset: .58 }, { transform: 'none' }], { duration: 760, easing: 'cubic-bezier(.32,.72,.28,1)' });
        $('.smap__fold').animate([{ opacity: 1 }, { opacity: 1, offset: .5 }, { opacity: .14 }], { duration: 900, fill: 'backwards' });
        bg.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400 });
        sheet.querySelectorAll('.smap__sec,.smap__ft').forEach((s, i) => s.animate([{ opacity: 0, translate: '0 14px' }, { opacity: 1, translate: '0 0' }], { duration: 380, delay: 480 + i * 70, easing: 'ease-out', fill: 'backwards' }));
      }
      setTimeout(() => (el.querySelector('[data-pet][aria-pressed=true]') || $('[data-pet]')).focus({ preventScroll: true }), still() ? 0 : 420);
    } else {
      const done = () => { el.hidden = true; lenis?.start(); document.body.style.overflow = ''; };
      if (RM) done(); else if (fast()) { sheet.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120 }).onfinish = done; }
      else {
        sfx('mapFold');
        bg.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, fill: 'forwards' });
        $('.smap__fold').animate([{ opacity: .14 }, { opacity: 1 }], { duration: 300, fill: 'forwards' });
        anim = sheet.animate([{ transform: 'none' }, { transform: 'scale(1,.32) rotate(-1.5deg)', offset: .42 }, { transform: 'scale(.2) rotate(-5deg)', opacity: 1, offset: .8 }, { transform: 'scale(.12) rotate(-10deg)', opacity: 0 }], { duration: 520, easing: 'cubic-bezier(.5,0,.6,1)' });
        anim.onfinish = () => { el.getAnimations({ subtree: true }).forEach(a => a.cancel()); done(); };
      }
      ret?.focus?.({ preventScroll: true });
    }
    act('open', o);
  }
  return { el, open, sync, isOpen: () => isOpen, destroy() { if (isOpen) { lenis?.start(); document.body.style.overflow = ''; } el.remove(); } };
}
