import { PRODUCTS, PET, KIND, BRANDS, brandOf, baht } from './data.js';
import { thumb } from './gl.js';
import { addToCart, esc, RM } from './main.js';

export const card = p => { const b = brandOf(p); return `<a class="pc" href="#p-${p.id}" style="--c:${p.color}">
  <div class="img">${p.kind !== 'dry' ? `<span class="badge">${KIND[p.kind]}</span>` : ''}<img src="${thumb(p.id)}" alt="ถุง ${esc(p.th)} ด้านหน้า" loading="lazy"><img src="${thumb(p.id, true)}" alt="" loading="lazy"></div>
  <div class="body"><span class="pc__brand" style="--bc:${b.color}">${b.name}</span><h3>${p.en}</h3><p class="th">${p.th}</p><p class="meta">${PET[p.pet]} · ${KIND[p.kind]} · ${p.sizes.length} ขนาด</p>
    <div class="foot"><span class="price" style="font-size:30px"><small>เริ่ม</small>${baht(p.sizes[0][1])}</span><button class="add" type="button" data-add="${p.id}" aria-label="ใส่ ${esc(p.th)} ${esc(p.sizes[0][0])} ลงตะกร้า">+</button></div></div></a>`; };
export function bindAdd(root) { root.addEventListener('click', e => { const b = e.target.closest('[data-add]'); if (b) { e.preventDefault(); addToCart(b.dataset.add, 0, 1, b.closest('.pc').querySelector('img')); } }); }

const F = [['all', 'ทั้งหมด'], ['dog', 'หมา'], ['cat', 'แมว'], ['treat', 'ขนม']];
const PRICES = [['', 'ทุกราคา'], ['lo', 'ต่ำกว่า ฿300'], ['mid', '฿300–700'], ['hi', '฿700 ขึ้นไป']];
const inPrice = (p, k) => { const v = p.sizes[0][1]; return !k || (k === 'lo' ? v < 300 : k === 'mid' ? v >= 300 && v <= 700 : v > 700); };
const WORD = f => f === 'dog' ? 'DOGS' : f === 'cat' ? 'CATS' : f === 'treat' ? 'TREATS' : 'SHOP';
const letters = w => [...w].map((c, i) => `<i style="--k:${i}">${c}</i>`).join('');

export function mountShop(app, f0, b0) {
  let f = F.some(x => x[0] === f0) ? f0 : 'all', q = '', price = '', first = true;
  const brands = new Set(b0 && BRANDS.some(b => b.id === b0) ? [b0] : []), kinds = new Set();
  app.innerHTML = `<section class="shead"><h1 class="disp" id="sWord" aria-label="${WORD(f)}">${letters(WORD(f))}</h1>
      <p>อาหารเม็ด อาหารเปียก และขนม ${BRANDS.length} แบรนด์ ทุกสูตรเนื้อแท้มาก่อน</p></section>
    <section class="bbar" aria-labelledby="bbarH"><h2 class="bbar__h" id="bbarH">เลือกตามแบรนด์</h2>
      <div class="bbar__row">${BRANDS.map(b => `<button type="button" class="bt" data-brand="${b.id}" style="--bc:${b.color}" aria-pressed="false"><span class="bt__n disp">${b.name}</span><span class="bt__t">${b.th}</span><span class="bt__c">${PRODUCTS.filter(p => p.brand === b.id).length} สินค้า</span></button>`).join('')}</div></section>
    <div class="tools" id="tools">
      <div class="chips" role="group" aria-label="กรองตามสัตว์">${F.map(([k, l]) => `<button type="button" data-f="${k}" aria-pressed="${k === f}">${l}</button>`).join('')}</div>
      <label class="sr" for="q">ค้นหาสินค้า</label><input id="q" type="search" placeholder="ค้นหา เช่น แซลมอน, ไก่" autocomplete="off">
      <button type="button" class="fbtn" id="fbtn" aria-expanded="false" aria-controls="fpanel"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M6 12h12M10 18h4" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>ตัวกรอง<b id="fN" hidden></b></button>
      <select id="sort" class="sr" tabindex="-1" aria-hidden="true"><option value="pop">แนะนำ</option><option value="lo">ราคาต่ำไปสูง</option><option value="hi">ราคาสูงไปต่ำ</option><option value="pro">โปรตีนสูงสุด</option></select>
      <div class="dd" id="dd"><button type="button" class="dd__btn" id="ddBtn" aria-haspopup="listbox" aria-expanded="false" aria-controls="ddList"><span class="dd__k">เรียงตาม</span><b id="ddVal">แนะนำ</b><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="square"/></svg></button>
        <ul class="dd__list" id="ddList" role="listbox" aria-label="เรียงตาม" tabindex="-1">${[['pop', 'แนะนำ', 'ขายดีและสูตรใหม่ก่อน'], ['lo', 'ราคาต่ำไปสูง', 'เริ่มจากถุงที่ถูกที่สุด'], ['hi', 'ราคาสูงไปต่ำ', 'สูตรพรีเมียมก่อน'], ['pro', 'โปรตีนสูงสุด', 'เนื้อแน่นที่สุดก่อน']].map(([v, l, d], i) => `<li role="option" id="dd-${v}" data-v="${v}" aria-selected="${i === 0}"><b>${l}</b><small>${d}</small></li>`).join('')}</ul></div>
      <span class="cnt" id="cnt" aria-live="polite"></span>
      <div class="fpanel" id="fpanel" inert><div class="fpanel__in">
        <fieldset><legend>ประเภท</legend><div class="fchips">${Object.entries(KIND).map(([k, l]) => `<button type="button" data-kind="${k}" aria-pressed="false">${l}</button>`).join('')}</div></fieldset>
        <fieldset><legend>ราคาเริ่มต้น</legend><div class="fchips">${PRICES.map(([k, l]) => `<button type="button" data-price="${k}" aria-pressed="${k === ''}">${l}</button>`).join('')}</div></fieldset>
        <fieldset><legend>แบรนด์</legend><div class="fchips">${BRANDS.map(b => `<button type="button" data-brand="${b.id}" style="--bc:${b.color}" aria-pressed="false"><span class="sw" aria-hidden="true"></span>${b.name}</button>`).join('')}</div></fieldset>
        <div class="fpanel__f"><button type="button" class="lnk" id="fClr">ล้างตัวกรองทั้งหมด</button><button type="button" class="fdone" id="fDone">ดูสินค้า</button></div>
      </div></div>
      <div class="actf" id="actf" aria-label="ตัวกรองที่เลือก"></div>
    </div>
    <section class="pgrid" id="grid" aria-label="รายการสินค้า"></section>`;
  const $ = s => app.querySelector(s), grid = $('#grid');

  function list() {
    let L = PRODUCTS.filter(p => f === 'all' || (f === 'treat' ? p.kind === 'treat' : p.pet === f));
    if (brands.size) L = L.filter(p => brands.has(p.brand));
    if (kinds.size) L = L.filter(p => kinds.has(p.kind));
    if (price) L = L.filter(p => inPrice(p, price));
    if (q) L = L.filter(p => (p.en + ' ' + p.th + ' ' + p.ing + ' ' + brandOf(p).name).toLowerCase().includes(q.toLowerCase()));
    const s = $('#sort').value;
    if (s === 'lo') L.sort((a, b) => a.sizes[0][1] - b.sizes[0][1]); if (s === 'hi') L.sort((a, b) => b.sizes[0][1] - a.sizes[0][1]);
    if (s === 'pro') L.sort((a, b) => parseFloat(b.nut.โปรตีน) - parseFloat(a.nut.โปรตีน));
    return L;
  }
  function sync() {
    app.querySelectorAll('[data-brand]').forEach(b => b.setAttribute('aria-pressed', brands.has(b.dataset.brand)));
    app.querySelectorAll('[data-kind]').forEach(b => b.setAttribute('aria-pressed', kinds.has(b.dataset.kind)));
    app.querySelectorAll('[data-price]').forEach(b => b.setAttribute('aria-pressed', b.dataset.price === price));
    app.querySelectorAll('[data-f]').forEach(b => b.setAttribute('aria-pressed', b.dataset.f === f));
    const n = brands.size + kinds.size + (price ? 1 : 0); $('#fN').hidden = !n; $('#fN').textContent = n;
    const pills = [...[...brands].map(id => ['brand', id, BRANDS.find(b => b.id === id).name]), ...[...kinds].map(k => ['kind', k, KIND[k]]), ...(price ? [['price', price, PRICES.find(x => x[0] === price)[1]]] : [])];
    $('#actf').innerHTML = pills.map(([t, v, l]) => `<button type="button" class="pill" data-rm="${t}:${v}" aria-label="เอา ${esc(l)} ออก">${esc(l)} <span aria-hidden="true">✕</span></button>`).join('') + (pills.length > 1 ? '<button type="button" class="lnk" data-rm="all">ล้างทั้งหมด</button>' : '');
  }
  function draw() {
    const L = list(); sync();
    $('#cnt').textContent = `${L.length} รายการ`; $('#fDone').textContent = `ดู ${L.length} รายการ`;
    grid.innerHTML = L.length ? L.map(card).join('') : `<div class="empty"><h2>ไม่มีสินค้าตรงกับที่เลือก</h2><p>ลองเอาตัวกรองออกบางอัน <button class="btn" type="button" id="clr" style="margin-top:12px">ล้างตัวกรองและการค้นหา</button></p></div>`;
    $('#clr') && ($('#clr').onclick = clearAll);
    // entrance only on the first paint; filter changes swap instantly (no page animation)
    if (first && !RM) grid.querySelectorAll('.pc').forEach((c, i) => c.animate([{ opacity: 0, transform: 'translateY(30px)' }, { opacity: 1, transform: 'none' }], { duration: 600, delay: i * 50, easing: 'cubic-bezier(.22,.9,.24,1)', fill: 'backwards' }));
    first = false;
  }
  function clearAll() { brands.clear(); kinds.clear(); price = ''; q = ''; $('#q').value = ''; draw(); }
  const toggle = (set, v) => set.has(v) ? set.delete(v) : set.add(v);

  app.addEventListener('click', e => {
    const t = e.target.closest('button'); if (!t || !app.contains(t)) return;
    if (t.dataset.f) { location.hash = t.dataset.f === 'all' ? 'shop' : 'shop-' + t.dataset.f; return; } // router calls setFilter in place
    if (t.dataset.brand) { toggle(brands, t.dataset.brand); draw(); return; }
    if (t.dataset.kind) { toggle(kinds, t.dataset.kind); draw(); return; }
    if (t.dataset.price != null) { price = t.dataset.price; draw(); return; }
    if (t.dataset.rm) { const [k, v] = t.dataset.rm.split(':'); if (k === 'all') clearAll(); else { if (k === 'brand') brands.delete(v); if (k === 'kind') kinds.delete(v); if (k === 'price') price = ''; draw(); } return; }
  });
  const panel = $('#fpanel'), fbtn = $('#fbtn');
  const openPanel = o => { panel.classList.toggle('open', o); panel.toggleAttribute('inert', !o); fbtn.setAttribute('aria-expanded', o); if (o) panel.querySelector('button').focus({ preventScroll: true }); };
  fbtn.onclick = () => openPanel(!panel.classList.contains('open'));
  $('#fDone').onclick = () => { openPanel(false); fbtn.focus(); };
  $('#fClr').onclick = clearAll;
  panel.addEventListener('keydown', e => { if (e.key === 'Escape') { openPanel(false); fbtn.focus(); } });
  $('#q').oninput = e => { q = e.target.value.trim(); draw(); };
  $('#sort').onchange = draw;
  // sort dropdown in the site style (button + listbox), keyboard: arrows, Enter, Esc
  const dd = $('#dd'), ddB = $('#ddBtn'), ddL = $('#ddList'), opts = [...ddL.children];
  let ai = 0;
  const hl = i => { ai = (i + opts.length) % opts.length; opts.forEach((o, k) => o.classList.toggle('hl', k === ai)); ddL.setAttribute('aria-activedescendant', opts[ai].id); };
  const ddOpen = on => { dd.classList.toggle('on', on); ddB.setAttribute('aria-expanded', on); if (on) { hl(opts.findIndex(o => o.getAttribute('aria-selected') === 'true')); ddL.focus({ preventScroll: true }); } };
  const pick = i => { const o = opts[i]; opts.forEach(x => x.setAttribute('aria-selected', x === o)); $('#ddVal').textContent = o.querySelector('b').textContent; $('#sort').value = o.dataset.v; ddOpen(false); ddB.focus({ preventScroll: true }); draw(); };
  ddB.onclick = () => ddOpen(!dd.classList.contains('on'));
  ddL.onclick = e => { const o = e.target.closest('[role=option]'); if (o) pick(opts.indexOf(o)); };
  ddL.onkeydown = e => { if (e.key === 'ArrowDown') { e.preventDefault(); hl(ai + 1); } else if (e.key === 'ArrowUp') { e.preventDefault(); hl(ai - 1); } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(ai); } else if (e.key === 'Escape' || e.key === 'Tab') { ddOpen(false); if (e.key === 'Escape') ddB.focus({ preventScroll: true }); } };
  ddB.onkeydown = e => { if (e.key === 'ArrowDown') { e.preventDefault(); ddOpen(true); } };
  document.addEventListener('pointerdown', e => { if (dd.isConnected && !dd.contains(e.target)) ddOpen(false); });
  bindAdd(grid); draw();

  function setFilter(nf, nb) {
    const word = WORD(nf);
    if (nb) { brands.clear(); kinds.clear(); price = ''; q = ''; $('#q').value = ''; brands.add(nb); } // arriving from a brand link starts clean
    if (nf !== f) { f = nf; const h = $('#sWord'); h.setAttribute('aria-label', word); h.innerHTML = letters(word); if (!RM) h.querySelectorAll('i').forEach((el, i) => el.animate([{ transform: 'translateY(30%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 380, delay: i * 25, easing: 'cubic-bezier(.22,.9,.24,1)', fill: 'backwards' })); }
    draw();
  }

  // kinetic heading: letters stretch with scroll speed
  let ly = scrollY, v = 0;
  return { v: 'shop', setFilter, frame() { if (RM) return; const y = scrollY; v += ((y - ly) - v) * .15; ly = y; const k = Math.min(.5, Math.abs(v) / 60);
      app.querySelectorAll('.shead i').forEach((l, i) => l.style.transform = `scaleY(${1 + k * (0.5 + 0.5 * Math.sin(i * 1.3 + performance.now() / 300))}) skewX(${-v * .25}deg)`); } };
}
