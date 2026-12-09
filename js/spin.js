/* ---------- 12.12 SPIN & WIN: shared core for the customer page (#1212) and the staff desk (#admin-spin) ----------
   Rules (from the V6 brief): 12 equal slots per branch. 9 are points (1/2/3), 3 are gift groups. A gift group with no stock
   left turns into a 1-point slot. The customer picks one gift from the group they hit. Points are not sent anywhere:
   staff add them in the member system by hand, then tick them off here.
   Front-end demo: everything lives in this browser's localStorage, one main device per branch. */

export const KEY = 'aap-spin1212';
export const TIERS = {
  p1: { th: '1 แต้ม', short: '1', unit: 'แต้ม', c: '#FFC23D', ink: '#000', pts: 1 },
  p2: { th: '2 แต้ม', short: '2', unit: 'แต้ม', c: '#FF9EC7', ink: '#000', pts: 2 },
  p3: { th: '3 แต้ม', short: '3', unit: 'แต้ม', c: '#B89BF5', ink: '#000', pts: 3 },
  basic: { th: 'ของทั่วไป', short: 'ทั่วไป', unit: 'ของ', c: '#8FD16F', ink: '#000', gift: true },
  special: { th: 'ของพิเศษ', short: 'พิเศษ', unit: 'ของ', c: '#5DB7F2', ink: '#000', gift: true },
  grand: { th: 'รางวัลใหญ่', short: 'ใหญ่', unit: 'รางวัล', c: '#000', ink: '#FFC23D', gift: true },
  duck: { th: 'เป็ดยาง', short: 'เป็ดยาง', unit: 'ของแถม', c: '#8FD16F', ink: '#000', gift: true },
  scoop: { th: 'ที่ตักอาหาร', short: 'ที่ตัก', unit: 'ของแถม', c: '#5DB7F2', ink: '#000', gift: true },
  extras: { th: 'ของรางวัลเพิ่มเติม', short: 'เพิ่ม', unit: 'ของรางวัล', c: '#FF7E6B', ink: '#000', gift: true },
};
export const GIFT_TIERS = ['basic', 'special', 'grand', 'duck', 'scoop'];
const it = (id, name, n, left, tier, emoji) => ({ id, name, original: n, remaining: left, tier, emoji });
const DUCK_SCOOP = n => [it('duck', 'เป็ดยาง', n, n, 'duck', '🦆'), it('scoop', 'ที่ตักอาหาร', n, n, 'scoop', '🥄')];
export const DEFAULTS = {
  v: 1, threshold: 1212, date: '2026-12-12',
  branches: {
    ekkamai: { name: 'เอกมัย', items: [
      it('garfield_tray', 'ถาด Garfield × Nekko', 3, 1, 'special', '🎁'), it('garfield_cup', 'แก้ว Garfield × Nekko', 3, 1, 'special', '🥤'),
      it('toro_bag', 'กระเป๋าผ้า TORO', 4, 2, 'special', '👜'), it('nekko_neck', 'หมอนรองคอ Nekko', 3, 1, 'special', '💗'),
      it('garfield_orange', 'ของพรีเมียมผ้าสีส้ม Garfield', 12, 3, 'basic', '🧡'), it('rc_bucket', 'ถัง Royal Canin', 2, 1, 'grand', '🏆'),
      it('felix_blue', 'ของพรีเมียมผ้า Felix สีน้ำเงิน', 7, 2, 'basic', '💙'), it('felix_pillow', 'หมอนแมว Felix', 3, 1, 'special', '🐱'),
      it('purina_pinkbag', 'กระเป๋าชมพู Purina ONE', 36, 10, 'basic', '🛍️'), it('proplan_bucket', 'ถัง Pro Plan', 15, 4, 'grand', '🏆'),
      it('friskies_cushion', 'เบาะ/หมอน Friskies', 5, 2, 'special', '🛏️'), it('purina_bed', 'เบาะนอน Purina ONE', 5, 2, 'grand', '🛏️')] },
    chula: { name: 'จุฬา', items: DUCK_SCOOP(15) },
    ramintra: { name: 'รามอินทรา กม.9', items: DUCK_SCOOP(10) },
    fashion: { name: 'แฟชั่นไอส์แลนด์', items: DUCK_SCOOP(15) },
  },
  records: [], adjustments: [], pending: null,
};
export const BRANCH_IDS = Object.keys(DEFAULTS.branches);
export const ids = d => Object.keys(d.branches || {});
const clone = x => JSON.parse(JSON.stringify(x));

/* ---------- storage ---------- */
export function load() {
  try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && d.v === 1 && d.branches && Array.isArray(d.records)) return d; } catch {}
  return clone(DEFAULTS);
}
export function save(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); return true; } catch { return false; } }
export const canStore = () => { try { localStorage.setItem(KEY + '?', '1'); localStorage.removeItem(KEY + '?'); return true; } catch { return false; } };

/* accepts our own backup, or a V6 file (version 1, eventDate, records with other fields): V6 brings branches and settings only */
export function fromFile(o) {
  if (!o || typeof o !== 'object' || !o.branches || typeof o.branches !== 'object') throw new Error('ไฟล์นี้ไม่ใช่ข้อมูลวงล้อ 12.12');
  const branches = {};
  for (const [k, b] of Object.entries(o.branches)) {
    if (!b || !Array.isArray(b.items)) throw new Error(`ข้อมูลสาขา ${k} ไม่ครบ`);
    branches[k] = { name: String(b.name || k), items: b.items.map(x => ({ id: String(x.id), name: String(x.name), emoji: String(x.emoji || '🎁'), tier: TIERS[x.tier] ? x.tier : 'basic',
      original: Math.max(0, +x.original || 0), remaining: Math.max(0, +x.remaining || 0), ...(x.archived ? { archived: true } : {}), ...(x.active === false ? { active: false } : {}) })) };
  }
  if (!Object.keys(branches).length) throw new Error('ไฟล์นี้ไม่มีสาขา');
  const own = o.v === 1;
  return { v: 1, threshold: Math.max(0, Math.round(+o.threshold || 1212)), date: String(o.date || o.eventDate || '2026-12-12'), branches,
    records: own && Array.isArray(o.records) ? o.records : [], adjustments: own && Array.isArray(o.adjustments) ? o.adjustments : [], pending: own ? o.pending || null : null };
}

/* ---------- rules ---------- */
export const items = (d, b) => (d.branches[b]?.items || []).filter(x => !x.archived);
export const live = (d, b) => items(d, b).filter(x => x.active !== false);
export const inStock = (d, b, tier) => live(d, b).filter(x => (tier === 'extras' ? ['basic', 'special', 'grand'].includes(x.tier) : x.tier === tier) && x.remaining > 0);
export const giftsLeft = (d, b) => live(d, b).reduce((a, x) => a + x.remaining, 0);
export function slots(d, b) {
  const bonus = b === 'ekkamai' ? ['basic', 'special', 'grand'] : ['duck', 'scoop', inStock(d, b, 'extras').length ? 'extras' : 'p3'];
  return ['p1', 'p2', 'p1', 'p2', 'p1', 'p3', 'p1', 'p2', 'p3', ...bonus].map(v => !v.startsWith('p') && !inStock(d, b, v).length ? 'p1' : v);
}
/* fair pick: every slot has the same chance, from the browser's crypto source */
export function pick(n) { const a = new Uint32Array(1), lim = Math.floor(2 ** 32 / n) * n; do crypto.getRandomValues(a); while (a[0] >= lim); return a[0] % n; }
export const normBill = s => String(s || '').trim().toUpperCase().replace(/\s+/g, '');
export const usedBill = (d, bill) => d.records.find(r => r.real && normBill(r.bill) === normBill(bill));
export const dayKey = t => { const x = new Date(t); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };

/* ---------- the wheel, drawn as SVG at 520 units. Slot i is centred at i*30deg clockwise from the top ---------- */
export function wheelSVG(sl, { id = 'w', hub = true } = {}) {
  const n = sl.length, R = 214, step = 360 / n, rad = a => (a - 90) * Math.PI / 180, P = (a, r) => `${(Math.cos(rad(a)) * r).toFixed(2)} ${(Math.sin(rad(a)) * r).toFixed(2)}`;
  const slices = sl.map((t, i) => { const T = TIERS[t], a0 = i * step - step / 2, a1 = a0 + step;
    const gift = T.gift, lab = gift ? `<text class="sw__s" y="-182" fill="${T.ink}">${T.unit}</text><text class="sw__t${T.short.length > 5 ? ' sm' : ''}" y="-152" fill="${T.ink}">${T.short}</text><g transform="translate(0 -118)">${star(T.c === '#000' ? '#FFC23D' : '#fff', 10)}</g>`
      : `<text class="sw__n" y="-136" fill="${T.ink}">${T.short}</text><text class="sw__u" y="-108" fill="${T.ink}">${T.unit}</text>`;
    return `<path d="M0 0L${P(a0, R)}A${R} ${R} 0 0 1 ${P(a1, R)}Z" fill="${T.c}"/><g transform="rotate(${i * step})">${lab}</g>`; }).join('');
  const XY = (a, r) => P(a, r).split(' ');
  const seps = sl.map((_, i) => { const [x, y] = XY(i * step - step / 2, R); return `<line x2="${x}" y2="${y}" stroke="#000" stroke-width="4"/>`; }).join('');
  const bulbs = Array.from({ length: 24 }, (_, i) => { const [x, y] = XY(i * 15, 238); return `<circle class="sw__b${i % 2}" cx="${x}" cy="${y}" r="6.5"/>`; }).join('');
  return `<svg class="sw" viewBox="-260 -270 520 540" role="img" aria-label="วงล้อ ${n} ช่อง: ${sl.map(t => TIERS[t].th).join(', ')}">
    <circle r="252" fill="#000"/><circle r="252" fill="none" stroke="#000" stroke-width="2"/>${bulbs}
    <g class="sw__rot" id="${id}">${slices}${seps}<circle r="${R}" fill="none" stroke="#000" stroke-width="6"/></g>
    ${hub ? `<circle r="58" fill="#000"/><circle r="50" fill="#FFC23D"/><circle r="44" fill="#000"/><text class="sw__hub" y="4">12.12</text><text class="sw__hs" y="24">SPIN</text>` : ''}
    <g class="sw__ptr" transform="translate(0 -236)"><path d="M-24 -26H24L0 30Z" fill="#000" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><circle cy="-8" r="6" fill="#FFC23D"/></g>
  </svg>`;
}
export function star(fill, r = 10) { const p = []; for (let i = 0; i < 10; i++) { const a = Math.PI / 5 * i - Math.PI / 2, q = i % 2 ? r * .45 : r; p.push(`${(Math.cos(a) * q).toFixed(1)},${(Math.sin(a) * q).toFixed(1)}`); } return `<polygon points="${p.join(' ')}" fill="${fill}" stroke="#000" stroke-width="1.5"/>`; }

/* turn the wheel so slot i stops under the pointer. Returns a promise that resolves after it lands.
   onTick fires each time a slice edge passes the pointer (for the click sound). */
export function turn(g, i, n, { from = 0, dur = 5200, reduce = false, onTick } = {}) {
  const step = 360 / n, jitter = (Math.random() - .5) * step * .6, base = Math.ceil(from / 360) * 360;
  const to = base + 360 * (reduce ? 1 : 6) + (360 - i * step) % 360 + jitter;
  if (reduce) { g.style.transform = `rotate(${to}deg)`; return Promise.resolve(to); }
  return new Promise(res => {
    const t0 = performance.now(), ease = t => 1 - Math.pow(1 - t, 4); let last = Math.floor((from + step / 2) / step);
    const f = now => { const t = Math.min(1, (now - t0) / dur), a = from + (to - from) * ease(t); g.style.transform = `rotate(${a}deg)`;
      const k = Math.floor((a + step / 2) / step); if (k !== last) { last = k; onTick?.(); }
      if (t < 1) requestAnimationFrame(f); else res(to); };
    requestAnimationFrame(f);
  });
}

/* ---------- prize pictures: put a photo at img/prizes/<item id>.jpg (or set item.img). Until then the emoji stands in. ---------- */
const escH = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const prizeImg = x => x.img || `img/prizes/${x.id}.jpg`;
export const picHTML = (x, cls = '') => `<span class="spic ${cls}" data-emoji="${escH(x.emoji || '🎁')}"><img src="${escH(prizeImg(x))}" alt="" loading="lazy" onerror="this.parentNode.classList.add('none');this.remove()"><i aria-hidden="true">${escH(x.emoji || '🎁')}</i><small>รูปสินค้า</small></span>`;
export const webCode = () => { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', a = new Uint32Array(6); crypto.getRandomValues(a); return 'W' + [...a].map(n => A[n % A.length]).join(''); };

/* the "you got it" popup: big picture, name, a line, optional pickup code, buttons. Confetti unless reduced motion.
   o: { kicker, title, item?, pts?, color, ink, sub, code, codeNote, actions: [{ label, href?, primary?, onClick? }] } → close() */
export function winPop(o) {
  const el = document.createElement('div'); el.className = 'spw'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'spwH');
  const cols = ['#FFC23D', '#FF9EC7', '#8FD16F', '#5DB7F2', '#B89BF5', '#FF7E6B', '#fff'];
  const conf = matchMedia('(prefers-reduced-motion: reduce)').matches ? '' : `<div class="spw__conf" aria-hidden="true">${Array.from({ length: 36 }, (_, i) => `<i style="--x:${(i * 37) % 100}%;--d:${(i % 7) * .12}s;--r:${(i * 53) % 360}deg;--c:${cols[i % cols.length]};--s:${.8 + (i % 4) * .2}"></i>`).join('')}</div>`;
  const pic = o.item ? picHTML(o.item, 'big') : o.pts ? `<span class="spic big pts"><b class="disp">+${o.pts}</b><small>แต้ม</small></span>` : '';
  el.innerHTML = `${conf}<div class="spw__card" style="--c:${o.color || '#FFC23D'};--k:${o.ink || '#000'}">
    <p class="spw__k">${escH(o.kicker || 'ยินดีด้วย!')}</p>
    <div class="spw__pic">${pic}</div>
    <h2 id="spwH" class="spw__h">${escH(o.title)}</h2>
    ${o.sub ? `<p class="spw__sub">${escH(o.sub)}</p>` : ''}
    ${o.code ? `<div class="spw__code"><span>โค้ดรับรางวัล</span><b class="disp">${escH(o.code)}</b>${o.codeNote ? `<small>${escH(o.codeNote)}</small>` : ''}</div>` : ''}
    <div class="spw__act">${(o.actions || [{ label: 'ปิด', primary: true }]).map((a, i) => a.href ? `<a class="spw__b${a.primary ? ' p' : ''}" href="${escH(a.href)}" data-i="${i}">${escH(a.label)}</a>` : `<button type="button" class="spw__b${a.primary ? ' p' : ''}" data-i="${i}">${escH(a.label)}</button>`).join('')}</div></div>`;
  document.body.append(el);
  const close = () => { el.remove(); removeEventListener('keydown', key); };
  const key = e => { if (e.key === 'Escape') close(); };
  addEventListener('keydown', key);
  el.addEventListener('click', e => { if (e.target === el) close(); });
  el.querySelectorAll('[data-i]').forEach(b => b.addEventListener('click', () => { const a = (o.actions || [{}])[+b.dataset.i] || {}; a.onClick?.(); close(); }));
  el.querySelector('[data-i]')?.focus();
  return close;
}
