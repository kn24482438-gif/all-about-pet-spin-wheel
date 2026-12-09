/* ---------- shop operations shared by the storefront and the back office: order status, stock, sample data.
   Front-end only: everything lives in this browser's localStorage, like the rest of the site. ---------- */
import { ALL, byId } from './data.js';

/* order status: new -> packing -> shipping (home) or ready (pickup) -> done; or cancelled.
   An order without an explicit status moves along by age, so a demo shop still "progresses". */
export const ST = {
  new: { th: 'รับออเดอร์แล้ว', short: 'ใหม่', ic: '●' },
  packing: { th: 'กำลังแพ็ก', short: 'แพ็ก', ic: '▣' },
  shipping: { th: 'กำลังจัดส่ง', short: 'จัดส่ง', ic: '➜' },
  ready: { th: 'พร้อมรับที่ร้าน', short: 'พร้อมรับ', ic: '✓' },
  done: { th: 'สำเร็จ', short: 'สำเร็จ', ic: '✓' },
  cancelled: { th: 'ยกเลิก', short: 'ยกเลิก', ic: '✕' }
};
export const flowOf = o => o.how === 'pick' ? ['new', 'packing', 'ready', 'done'] : ['new', 'packing', 'shipping', 'done'];
export function statusKey(o, now = Date.now()) {
  if (o.st) return o.st;
  const h = (now - o.at) / 36e5;
  if (o.how === 'pick') return h < 1 ? 'new' : h < 2 ? 'packing' : h < 72 ? 'ready' : 'done';
  return h < 1 ? 'new' : h < 24 ? 'packing' : h < 48 ? 'shipping' : 'done';
}
// customer-facing wording on the cart boxes
export const statusTh = o => { const k = statusKey(o); return k === 'new' ? 'รับออเดอร์แล้ว' : k === 'packing' ? 'แพ็กแล้ว รอส่ง' : ST[k].th === 'สำเร็จ' ? (o.how === 'pick' ? 'รับของแล้ว' : 'ส่งถึงแล้ว') : ST[k].th; };

/* all orders in this browser, across every account (keys aap-orders-<phone|guest>) */
export function allOrders() {
  const out = [];
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (!k || !k.startsWith('aap-orders-')) continue;
    try { (JSON.parse(localStorage.getItem(k)) || []).forEach(o => out.push({ ...o, _k: k, _who: k.slice(11) })); } catch {} }
  return out.sort((a, b) => b.at - a.at);
}
export function patchOrder(o, patch) {
  if (o._demo) { const m = demoPatches(); m[o.no] = { ...(m[o.no] || {}), ...patch }; try { sessionStorage.setItem('aap-demo-patch', JSON.stringify(m)); } catch {} return; }
  try { const l = JSON.parse(localStorage.getItem(o._k)) || [], x = l.find(y => y.no === o.no); if (x) { Object.assign(x, patch); localStorage.setItem(o._k, JSON.stringify(l)); } } catch {}
}
const demoPatches = () => { try { return JSON.parse(sessionStorage.getItem('aap-demo-patch')) || {}; } catch { return {}; } };

/* stock per SKU (product + size index). Checkout takes stock, a cancel puts it back on the shelf. */
const SK = 'aap-stock';
export const LOW = 12;
export function stock() {
  let m; try { m = JSON.parse(localStorage.getItem(SK)); } catch {}
  if (!m) { m = {}; let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
    ALL.filter(p => !p._new).forEach(p => p.sizes.forEach((_, s) => { m[p.id + ':' + s] = Math.round(8 + rnd() * 110); }));
    m['senior:1'] = 6; m['bonito:0'] = 4; m['puppy:2'] = 9; try { localStorage.setItem(SK, JSON.stringify(m)); } catch {} }
  return m;
}
/* ---------- lots + expiry ----------
   Each SKU's stock is a list of lots { id, exp (day start), q, at (received) }. The SKU total in 'aap-stock' is always the sum
   of its lots, so the storefront keeps reading one number. Sales take from the lot that expires first (FEFO), skipping lots
   that are already expired while good stock remains. Every change is written to the movement log 'aap-moves'. */
const LK = 'aap-lots', MK = 'aap-moves', DAY = 864e5;
export const EXP_SOON = 30;
const sod = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
const addDays = (t, n) => { const d = new Date(t); d.setDate(d.getDate() + n); return d.getTime(); };
const lotNo = (t, n) => { const d = new Date(t); return `L${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}-${String(n).padStart(2, '0')}`; };
const SHELF = { dry: 15, wet: 24, treat: 12 };
export function lots() {
  let m; try { m = JSON.parse(localStorage.getItem(LK)); } catch {}
  const sk = stock(); let changed = !m; m = m || {};
  /* any SKU whose lots don't add up to its stock (first run, or stock set before lots existed) gets lots made up for it */
  let r = 11; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  Object.keys(sk).forEach(k => { const tot = (m[k] || []).reduce((a, l) => a + l.q, 0); if (tot === sk[k]) return; changed = true;
    const p = byId(k.split(':')[0]); if (!p) return;
    const shelf = SHELF[p.kind] || 15, today = sod(Date.now()), q = sk[k], parts = q > 30 ? 3 : q > 8 ? 2 : 1, out = [];
    let left = q; for (let i = 0; i < parts; i++) { const take = i === parts - 1 ? left : Math.max(1, Math.round(q * (i ? .45 : .2))); left -= take;
      const age = i === 0 ? shelf * 30 - 45 - Math.round(rnd() * 140) : Math.round((parts - 1 - i) * 40 + rnd() * 30), at = addDays(today, -age);
      out.push({ id: lotNo(at, i + 1), exp: addDays(at, shelf * 30), q: take, at }); }
    m[k] = out.filter(l => l.q > 0); });
  if (changed) { /* a couple of realistic problems for the demo: one lot just expired, one about to */
    if (!localStorage.getItem(LK)) { const t = sod(Date.now()); if (m['bonito:0']?.[0]) m['bonito:0'][0].exp = addDays(t, -3); if (m['mousse:0']?.[0]) m['mousse:0'][0].exp = addDays(t, 9); if (m['crisps:1']?.[0]) m['crisps:1'][0].exp = addDays(t, 21); }
    saveLots(m, false); }
  return m;
}
function saveLots(m, sync = true) {
  Object.keys(m).forEach(k => { m[k] = m[k].filter(l => l.q > 0).sort((a, b) => a.exp - b.exp); });
  try { localStorage.setItem(LK, JSON.stringify(m)); } catch {}
  if (sync) { const sk = stock(); Object.keys(m).forEach(k => { sk[k] = m[k].reduce((a, l) => a + l.q, 0); }); try { localStorage.setItem(SK, JSON.stringify(sk)); } catch {} }
}
export const moves = () => { try { return JSON.parse(localStorage.getItem(MK)) || []; } catch { return []; } };
function logMove(k, d, why, lot = '', ref = '', by = '') { if (!d) return; const l = moves(); l.unshift({ at: Date.now(), k, d, why, lot, ref, by }); try { localStorage.setItem(MK, JSON.stringify(l.slice(0, 800))); } catch {} }
/* take q from a SKU: soonest-expiring good lot first, expired lots last */
function take(m, k, q, why, ref, by) {
  const today = sod(Date.now()), list = (m[k] || []).slice().sort((a, b) => ((a.exp < today) - (b.exp < today)) || a.exp - b.exp);
  for (const l of list) { if (q <= 0) break; const n = Math.min(l.q, q); l.q -= n; q -= n; logMove(k, -n, why, l.id, ref, by); }
}
function give(m, k, q, why, ref, by, lot) {
  m[k] = m[k] || []; const today = sod(Date.now());
  let l = lot && m[k].find(x => x.id === lot) || m[k].filter(x => x.exp >= today).sort((a, b) => a.exp - b.exp)[0];
  if (!l) { const p = byId(k.split(':')[0]); l = { id: lotNo(Date.now(), m[k].length + 1), exp: addDays(today, (SHELF[p?.kind] || 12) * 30), q: 0, at: Date.now() }; m[k].push(l); }
  l.q += q; logMove(k, q, why, l.id, ref, by);
}
export function setStock(key, n, by = '') { const m = lots(), cur = (m[key] || []).reduce((a, l) => a + l.q, 0); n = Math.max(0, Math.min(9999, Math.round(n) || 0));
  if (n < cur) take(m, key, cur - n, 'ปรับยอด', '', by); else if (n > cur) give(m, key, n - cur, 'ปรับยอด', '', by); else if (!m[key]) m[key] = [];
  saveLots(m); return n; }
export function moveStock(items, sign, ref = '', by = '') { const m = lots();
  items.forEach(i => { const k = i.id + ':' + i.s; if (sign < 0) take(m, k, i.q, 'ขาย', ref, by || 'ลูกค้า'); else give(m, k, i.q, 'คืน (ยกเลิก)', ref, by); });
  saveLots(m); }
export function receive(k, q, exp, note = '', by = '') { const m = lots(); m[k] = m[k] || []; const at = Date.now(), n = m[k].filter(l => sod(l.at) === sod(at)).length + 1;
  const l = { id: lotNo(at, n), exp: sod(exp), q, at, note }; m[k].push(l); logMove(k, q, 'รับเข้า', l.id, note, by); saveLots(m); return l; }
export function writeOff(k, lotId, q, why, by = '') { const m = lots(), l = (m[k] || []).find(x => x.id === lotId); if (!l) return 0; q = Math.min(q, l.q); l.q -= q; logMove(k, -q, why, lotId, '', by); saveLots(m); return q; }
export const daysLeft = exp => Math.round((sod(exp) - sod(Date.now())) / DAY);
export const expState = exp => { const d = daysLeft(exp); return d < 0 ? 'out' : d <= EXP_SOON ? 'soon' : d <= 90 ? 'mid' : 'ok'; };

/* sample data so the dashboard has a shape before real orders exist. Deterministic, never written to storage,
   and always labelled "ข้อมูลตัวอย่าง" wherever it shows. */
const FN = ['สมชาย', 'สมหญิง', 'วนพล', 'กมลชนก', 'ธนากร', 'พิมพ์ชนก', 'ณัฐวุฒิ', 'อรอุมา', 'ปิยะพงษ์', 'ศิริพร', 'อนันต์', 'จิราพร', 'ภาณุ', 'สุภาวดี', 'กิตติพัฒน์', 'มณีรัตน์', 'ชยพล', 'ปวีณา', 'ธีรเดช', 'นภัสสร', 'วรวุฒิ', 'เบญจมาศ', 'ศุภชัย', 'ลลิตา', 'อภิสิทธิ์', 'ธิดารัตน์'];
const LN = ['ใจดี', 'รักสัตว์', 'มีสุข', 'ทองดี', 'ศรีสวัสดิ์', 'บุญมา', 'แสงทอง', 'วงศ์ไทย', 'พึ่งบุญ', 'สายสุข', 'เจริญผล', 'อินทร์แก้ว'];
const AREAS = [['ซอยอารีย์ 3 พญาไท กรุงเทพฯ', '10400'], ['สุขุมวิท 55 วัฒนา กรุงเทพฯ', '10110'], ['บางนา-ตราด กม. 5 บางนา กรุงเทพฯ', '10260'], ['ลาดพร้าว 71 วังทองหลาง กรุงเทพฯ', '10310'], ['รัตนาธิเบศร์ เมืองนนทบุรี', '11000'], ['พระราม 9 ห้วยขวาง กรุงเทพฯ', '10310'], ['แจ้งวัฒนะ ปากเกร็ด นนทบุรี', '11120'], ['เพชรเกษม 48 ภาษีเจริญ กรุงเทพฯ', '10160']];
const CODES = ['AAP2X15', 'NEWPAW100', 'FRIFREE', 'KIBBO8KG', 'NEKO14', 'BONITO10', 'MUNCH32', 'SENIOR25'];
const WEIGHT = { chicken: 9, salmon: 8, lamb: 5, tuna: 8, duck: 6, jerky: 7, mousse: 6, crisps: 5, beef: 4, puppy: 4, bonito: 3, senior: 3, dental: 4 };
let demoCache = null;
export function demoOrders(stores) {
  if (demoCache) return demoCache.map(o => ({ ...o, ...(demoPatches()[o.no] || {}) }));
  let r = 20251207; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, pick = a => a[Math.floor(rnd() * a.length)];
  const bag = ALL.filter(p => !p._new).flatMap(p => Array(WEIGHT[p.id] || 3).fill(p.id));
  const people = Array.from({ length: 140 }, (_, i) => ({ name: pick(FN) + ' ' + pick(LN), phone: '08' + String(10000000 + Math.floor(rnd() * 89999999)), area: pick(AREAS) }));
  const now = Date.now(), DAY = 864e5, out = [];
  for (let d = 120; d >= 0; d--) {
    const day = new Date(now - d * DAY), dow = day.getDay(), trend = 1 + (120 - d) / 120 * .6, n = Math.round((dow === 0 || dow === 6 ? 7 : 4.5) * trend * (.7 + rnd() * .6));
    for (let k = 0; k < n; k++) {
      const hr = [8, 9, 10, 11, 12, 12, 13, 15, 17, 18, 19, 19, 20, 20, 21, 21, 22][Math.floor(rnd() * 17)];
      const at0 = new Date(day.getFullYear(), day.getMonth(), day.getDate(), hr, Math.floor(rnd() * 60)).getTime(); let at = at0;
      /* today: orders that would land later in the day are moved into the hours already passed, so "วันนี้" is never empty */
      if (at > now) { const s0 = new Date(now).setHours(0, 0, 0, 0); at = now - rnd() * Math.min(now - s0, 6 * 36e5); }
      const lines = 1 + (rnd() < .45 ? 1 : 0) + (rnd() < .18 ? 1 : 0), items = [];
      for (let j = 0; j < lines; j++) { const id = pick(bag), p = byId(id), s = rnd() < .6 ? 0 : rnd() < .7 ? 1 : Math.min(2, p.sizes.length - 1); if (items.some(x => x.id === id)) continue; items.push({ id, s: Math.min(s, p.sizes.length - 1), q: rnd() < .78 ? 1 : 2 }); }
      const sub = items.reduce((a, i) => a + byId(i.id).sizes[i.s][1] * i.q, 0), c = rnd() < .22 ? pick(CODES) : '', disc = c ? Math.round(sub * (c === 'NEWPAW100' ? 0 : .12)) + (c === 'NEWPAW100' ? 100 : 0) : 0;
      const how = rnd() < .72 ? 'home' : 'pick', ship = how === 'home' && sub - disc < 990 && c !== 'FRIFREE' ? 50 : 0, who = pick(people);
      const o = { _demo: true, _k: 'demo', _who: who.phone, no: 'AAP-' + String(100000 + out.length * 37 % 900000).slice(-6), at, items, sub, disc: Math.min(disc, sub), ship, total: sub - Math.min(disc, sub) + ship, code: c, how, store: pick(stores).id, pay: rnd() < .7 ? 'pp' : 'cod', name: who.name, phone: who.phone, addr: how === 'home' ? who.area[0] : '', zip: how === 'home' ? who.area[1] : '' };
      if (rnd() < .045 && d > 0) { o.st = 'cancelled'; o.cancelledAt = at + 20 * 6e4; }
      out.push(o);
    }
  }
  out.forEach((o, i) => o.no = 'AAP-' + String(500000 + i * 7).slice(-6));
  demoCache = out.sort((a, b) => b.at - a.at);
  return demoOrders(stores);
}

/* ---------- delivery tracking ---------- */
export const CARRIERS = { kerry: { th: 'Kerry Express', ph: 'เช่น KEX1234567890' }, flash: { th: 'Flash Express', ph: 'เช่น TH0123456789A' }, thp: { th: 'ไปรษณีย์ไทย EMS', ph: 'เช่น EF123456789TH' }, jt: { th: 'J&T Express', ph: 'เช่น 820012345678' } };
export const cleanTrack = s => (s || '').toUpperCase().replace(/[\s-]/g, '');
export const validTrack = s => /^[A-Z0-9]{8,20}$/.test(cleanTrack(s));
/* real orders carry what staff typed; sample orders already out for delivery get a stable made-up number so the screens look complete */
export function trackOf(o) {
  if (o.track) return { c: o.carrier || 'kerry', no: o.track, at: o.shippedAt };
  if (o._demo && o.how === 'home' && ['shipping', 'done'].includes(statusKey(o))) {
    const n = String(o.no).replace(/\D/g, ''), c = ['kerry', 'flash', 'thp', 'jt'][+n % 4];
    return { c, no: { kerry: 'KEX' + n + String(+n * 7 % 10000).padStart(4, '0'), flash: 'TH' + n.padStart(10, '0') + 'A', thp: 'EF' + n.padStart(9, '0').slice(-9) + 'TH', jt: '82' + n.padStart(10, '0') }[c], at: o.at + 26 * 36e5 };
  }
  return null;
}
/* the lot a packer should pick for one line: the soonest-expiring lot that is still good */
export function pickLot(id, s) { const t = new Date(); t.setHours(0, 0, 0, 0); const l = (lots()[id + ':' + s] || []).filter(x => x.exp >= t.getTime() && x.q > 0).sort((a, b) => a.exp - b.exp)[0]; return l || null; }
