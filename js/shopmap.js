/* ---------- shop filter as a paper shop map ----------
   Pressing "ตัวกรอง" picks a folded map up from the bottom-right corner and unfolds it.
   1 who is it for (dog / cat faces)  2 which aisle (top-down floor plan)  3 budget (a wallet: more notes and coins
   the bigger the budget, a black card for no limit)  4 favourite brands (rubber stamps). Paw prints walk to the result button. */
import { BRANDS, KIND, PRODUCTS } from './data.js';
import { RM, fast, lenis, esc, onSkip } from './main.js';
import { sfx, hush } from './sfx.js';

export const BUDGETS = [200, 500, 1000, 2000, 0]; // 0 = no limit
/* only budget steps that actually narrow the catalogue (below the dearest starting price), then no limit */
const budgets = () => { const max = Math.max(0, ...PRODUCTS.map(p => p.sizes[0][1])); return [...BUDGETS.filter(v => v && v < max), 0]; };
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
const STAMPER = `<svg viewBox="0 0 80 110" aria-hidden="true"><g stroke="#000" stroke-width="3.5" stroke-linejoin="round">
  <path d="M33 30h14l5 36H28z" fill="#A85E2C"/><ellipse cx="40" cy="18" rx="17" ry="15" fill="#C8763A"/>
  <rect x="9" y="64" width="62" height="22" rx="4" fill="#8A4B22"/><path d="M14 75h52" stroke-width="2" opacity=".35"/>
  <rect x="13" y="86" width="54" height="12" rx="2" style="fill:var(--inkc)"/></g><ellipse cx="33" cy="12" rx="6" ry="3.5" fill="#fff" opacity=".45"/></svg>`;
/* the printed outside of the map: cover on the corner panel, the other top panels are seen while it opens */
const OUTSIDE = () => [`<div class="mf__cover"><small>ALLABOUTPET</small><b>FILTER<br>MAP</b><span>แผนที่ตัวกรอง · พับเก็บได้</span></div>`,
  `<div class="mf__out"><b class="disp">วิธีใช้แผนที่</b><ol><li><i>1</i>มาซื้อให้ใคร</li><li><i>2</i>เดินไปช่องไหน</li><li><i>3</i>งบในกระเป๋า</li><li><i>4</i>แบรนด์ที่ชอบ</li></ol></div>`,
  `<div class="mf__out"><b class="disp">แบรนด์ในร้าน</b><ul>${BRANDS.map(b => `<li style="--bc:${b.color}"><i></i>${esc(b.name)}</li>`).join('')}</ul></div>`];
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
    <header class="smap__hd"><div><p class="smap__k">ALLABOUTPET · FILTER MAP</p><h2 id="smapH" class="disp">แผนที่ตัวกรอง</h2><p class="smap__sub">เลือกเส้นทางช้อปของคุณ จำนวนสินค้าเปลี่ยนตามทุกจุดที่เลือก</p></div>
      <button type="button" class="smap__x" data-close aria-label="ปิดแผนที่ตัวกรอง">✕</button></header>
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
        <div class="buds" role="radiogroup" aria-label="งบต่อชิ้น">${budgets().map(v => `<button type="button" role="radio" data-bud="${v}" aria-checked="false">${budLabel(v)}</button>`).join('')}</div></fieldset>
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
      cash.innerHTML = notes.map((v, i) => `<span class="bill bill--${v}" style="--i:${i};--n:${notes.length}"><b>${v}</b><i></i></span>`).join('')
        + Array.from({ length: coins }, (_, i) => `<span class="coin" style="--i:${i}"></span>`).join(''); }
    if (!animate || still()) return;
    cash.querySelectorAll('.bill,.ccard').forEach((n, i) => n.animate([{ translate: '0 70%', opacity: 0 }, { translate: '0 0', opacity: 1 }], { duration: 420, delay: i * 70, easing: 'cubic-bezier(.3,1.4,.5,1)', fill: 'backwards' }));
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
  /* a wooden rubber stamp drops onto the spot, squashes, lifts away; the ink appears at the moment it hits */
  function stampDown(b) {
    if (still()) return;
    b.querySelector('.stamper')?.remove();
    const s = document.createElement('span'); s.className = 'stamper'; s.innerHTML = STAMPER; b.append(s);
    const D = 760, HIT = .4;
    s.animate([{ transform: 'translateY(-80px) rotate(-14deg)', opacity: 0 }, { transform: 'translateY(-34px) rotate(-5deg)', opacity: 1, offset: .22 },
      { transform: 'translateY(0) rotate(0)', offset: HIT, easing: 'ease-out' }, { transform: 'translateY(5px) scale(1.05,.9)', offset: .48 },
      { transform: 'translateY(0) scale(1)', offset: .6 }, { transform: 'translateY(-14px) rotate(3deg)', opacity: 1, offset: .74 }, { transform: 'translateY(-96px) rotate(10deg)', opacity: 0 }],
      { duration: D, easing: 'cubic-bezier(.5,0,.75,0)' }).onfinish = () => s.remove();
    b.querySelector('.stp__ink').animate([{ opacity: 0, scale: 1.12 }, { opacity: 1, scale: .93, offset: .35 }, { opacity: 1, scale: 1 }], { duration: 380, delay: D * HIT, easing: 'ease-out', fill: 'backwards' });
    sfx('stamp', { t: D * HIT / 1000 });
  }

  el.addEventListener('click', e => {
    const t = e.target.closest('[data-close],[data-clear],[data-pet],[data-kind],[data-bud],[data-brand]'); if (!t) return;
    if (t.dataset.clear != null) { sfx('remove'); act('clear'); return; }
    if (t.dataset.close != null) { open(false); return; }
    if (t.dataset.pet) { const k = t.dataset.pet; sfx(k === 'dog' ? 'bark' : k === 'cat' ? 'meow' : 'pop');
      t.classList.remove('wig'); void t.offsetWidth; if (!still()) t.classList.add('wig'); act('pet', k); return; }
    if (t.dataset.kind) { const on = t.getAttribute('aria-pressed') !== 'true'; sfx(on ? 'pin' : 'popDown'); act('kind', t.dataset.kind); return; }
    if (t.dataset.bud != null) { const v = +t.dataset.bud; if (v === get().budget) return; sfx(v ? 'cash' : 'card', { n: v ? CASH[v][1] : 0 }); act('budget', v); return; }
    if (t.dataset.brand) { const on = t.getAttribute('aria-pressed') !== 'true'; if (!on || still()) sfx(on ? 'stamp' : 'popDown'); act('brand', t.dataset.brand);
      if (on) stampDown(t); return; }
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
      ret = from || document.activeElement; el.hidden = false; sheet.scrollTop = 0; lenis?.stop(); document.body.style.overflow = 'hidden'; sync();
      const focus = () => isOpen && (el.querySelector('[data-pet][aria-pressed=true]') || $('[data-pet]')).focus({ preventScroll: true });
      if (RM) focus(); else if (fast()) { sheet.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 140 }); focus(); }
      else { bg.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400 }); fold(true, focus); }
    } else {
      const done = () => { el.hidden = true; lenis?.start(); document.body.style.overflow = ''; };
      if (RM) done(); else if (fast()) { sheet.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120 }).onfinish = done; }
      else {
        bg.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 900, fill: 'forwards' });
        fold(false, () => { bg.getAnimations().forEach(a => a.cancel()); done(); });
      }
      ret?.focus?.({ preventScroll: true });
    }
    act('open', o);
  }
  /* ---------- the fold: the map is cut into 3 columns x 2 rows of paper panels, each showing its part of the sheet.
     Folded: top row folded down, then the columns zig-zagged onto the bottom-right panel, so the outside shows a cover.
     Opening: the packet comes up from the corner, opens left once, left again, then the top half lifts up. Closing runs it backwards. */
  let mf = null, unskip = null;
  function fold(opening, after) {
    mf?.remove(); unskip?.();
    const r = sheet.getBoundingClientRect(), W = r.width, H = r.height;
    const copy = sheet.cloneNode(true); copy.querySelectorAll('[id]').forEach(n => n.removeAttribute('id')); copy.removeAttribute('role'); copy.querySelectorAll('.stamper').forEach(n => n.remove());
    copy.style.cssText = `position:absolute;left:0;top:0;right:auto;bottom:auto;width:${W}px;height:${H}px;max-height:none;overflow:hidden;box-shadow:none;transform:none`;
    const face = (c, row) => `<div class="mf__f"><div class="mf__clip" style="left:${-c * W / 3}px;top:${-row * H / 2}px">${copy.outerHTML}</div><i class="mf__sh"></i></div>`;
    const back = (c, row) => `<div class="mf__b mf__b--${row ? 'y' : 'x'}">${row ? '' : OUTSIDE()[c]}</div>`;
    const col = (c, inner) => `<div class="mf__col mf__col${c}"><div class="mf__p mf__top">${face(c, 0)}${back(c, 0)}</div><div class="mf__p mf__bot">${face(c, 1)}${back(c, 1)}</div>${inner}</div>`;
    mf = document.createElement('div'); mf.className = 'mf'; mf.setAttribute('aria-hidden', 'true');
    mf.style.cssText = `left:${r.left}px;top:${r.top}px;width:${W}px;height:${H}px`;
    mf.innerHTML = col(2, col(1, col(0, '')));
    el.append(mf); sheet.style.visibility = 'hidden'; const me = mf;
    // the first unfold of the visit plays slowly; after that the same folds, quicker
    let seen = false; try { seen = !!sessionStorage.getItem('aap-map'); if (opening) sessionStorage.setItem('aap-map', '1'); } catch {}
    const T = (opening ? 1650 : 1100) * (seen ? .55 : 1), q = (a, k) => a.animate(k, { duration: T, direction: opening ? 'normal' : 'reverse', fill: 'both' });
    const E = 'cubic-bezier(.45,.05,.3,1)', c1 = mf.querySelector('.mf__col1'), c0 = mf.querySelector('.mf__col0');
    // the folded packet sits on the bottom-right panel and flies in from the screen corner
    const anims = [
      q(mf, [{ transform: `translate(${W / 3}px,${H * .7}px) rotate(-16deg) scale(.85)`, opacity: 0 }, { opacity: 1, offset: .05 },
        { transform: `translate(${-W / 12}px,${-H / 14}px) rotate(-3deg) scale(1.04)`, offset: .2, easing: E }, { transform: 'none', offset: .26 }, { transform: 'none' }]),
      q(c1, [{ transform: 'rotateY(179deg)' }, { transform: 'rotateY(179deg)', offset: .28, easing: E }, { transform: 'rotateY(0deg)', offset: .5 }, { transform: 'rotateY(0deg)' }]),
      q(c0, [{ transform: 'rotateY(-178deg)' }, { transform: 'rotateY(-178deg)', offset: .5, easing: E }, { transform: 'rotateY(0deg)', offset: .72 }, { transform: 'rotateY(0deg)' }]),
      ...[...mf.querySelectorAll('.mf__top')].map(t => q(t, [{ transform: 'rotateX(-179deg)' }, { transform: 'rotateX(-179deg)', offset: .72, easing: E }, { transform: 'rotateX(0deg)', offset: .95 }, { transform: 'rotateX(0deg)' }])),
      // fold shadows fade as each panel lies flat
      ...[...c1.querySelectorAll(':scope>.mf__p .mf__sh')].map(n => q(n, [{ opacity: .5 }, { opacity: .5, offset: .3 }, { opacity: 0, offset: .5 }, { opacity: 0 }])),
      ...[...c0.querySelectorAll(':scope>.mf__p .mf__sh')].map(n => q(n, [{ opacity: .5 }, { opacity: .5, offset: .52 }, { opacity: 0, offset: .72 }, { opacity: 0 }])),
      ...[...mf.querySelectorAll('.mf__top>.mf__f .mf__sh')].map(n => q(n, [{ opacity: .55 }, { opacity: .55, offset: .74 }, { opacity: 0, offset: .95 }, { opacity: 0 }])),
    ];
    // paper sounds land on each fold
    const at = k => (opening ? k : 1 - k) * T / 1000;
    sfx(opening ? 'mapOpen' : 'mapFold');
    [[.4, 0], [.62, 1], [.86, 2]].forEach(([k, i]) => sfx('mapFlap', { t: at(k), i }));
    if (!opening) sfx('mapFlap', { t: at(.12), i: 3 });
    let fin = false;
    const end = () => { if (fin || mf !== me) return; fin = true; unskip?.(); unskip = null; anims.forEach(a => a.cancel()); mf.remove(); mf = null; sheet.style.visibility = ''; after?.(); };
    anims[0].onfinish = end;
    unskip = onSkip(() => { hush(); end(); });
  }
  return { el, open, sync, isOpen: () => isOpen, destroy() { unskip?.(); if (isOpen) { lenis?.start(); document.body.style.overflow = ''; } el.remove(); } };
}
