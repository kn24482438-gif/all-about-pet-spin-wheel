/* ---------- discount codes: data, rules and the check used at checkout ----------
   Base promos are samples. The back office can create, edit, switch off or delete codes; the whole
   list is then kept in localStorage (aap-promos) and replaces the base list in place, so every module
   that imported PROMOS sees the change. */
import { byId, brandOf, brandById, ALL } from './data.js';
import { allOrders, statusKey } from './ops.js';

const KEY = 'aap-promos', DAY = 864e5;
const D = (y, m, d) => new Date(y, m - 1, d).getTime();
export const sod = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
export const TYPES = { pct: 'ลดเป็น %', baht: 'ลดเป็นบาท', ship: 'ส่งฟรี', bxgy: 'ซื้อ 3 จ่าย 2', gift: 'ของแถม' };
export const DOW = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];
const DOWL = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสฯ', 'ศุกร์', 'เสาร์'];
export const thd = t => new Date(t).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' });

/* type: pct | baht | ship | bxgy | gift  ·  val: % or baht, or the gift label  ·  min: spend on the brand's items
   mq: minimum pieces of the brand's items  ·  start/end: day timestamps (end is the last valid day, null = no end)
   limit: total uses (0 = no limit)  ·  once: one use per phone number  ·  dow: weekdays it works ([] = every day) */
const S = D(2026, 11, 1);
const BASE = [
  { code: 'AAP2X15', b: 'aap', pid: 'chicken', type: 'pct', val: 15, mq: 2, tag: 'ซื้อคู่', title: 'BUY 2 SAVE 15%', th: 'อาหารเม็ด 2 ถุง ลด 15%', body: 'เลือกสูตรไหนก็ได้ของ ALLABOUTPET คละขนาดได้ ส่วนลดคิดตอนชำระเงิน', start: S, end: D(2026, 12, 31) },
  { code: 'NEWPAW100', b: 'aap', pid: 'salmon', type: 'baht', val: 100, min: 590, once: true, tag: 'สมาชิกใหม่', title: 'NEW PAW ฿100', th: 'คูปองสมาชิกใหม่ ลด ฿100', body: 'สมัครสมาชิกแล้วใช้โค้ดนี้ ลด ฿100 เมื่อซื้อครบ ฿590 ใช้ได้ครั้งเดียว', start: S, end: D(2027, 1, 31) },
  { code: 'FRIFREE', b: 'aap', pid: 'lamb', type: 'ship', tag: 'ทุกวันศุกร์', title: 'FREE SHIP FRIDAY', th: 'ส่งฟรีไม่มีขั้นต่ำ ทุกวันศุกร์', body: 'สั่งวันศุกร์ ส่งฟรีทั่วไทย ไม่ต้องซื้อครบ ฿990', dow: [5], start: S, end: D(2026, 12, 31) },
  { code: 'KIBBO8KG', b: 'kibbo', pid: 'beef', type: 'pct', val: 20, tag: 'ถุงใหญ่', title: 'BIG BAG −20%', th: 'เนื้อวัว & แครอท 8 กก. ลด 20%', body: 'ถุงใหญ่คุ้มสุด สำหรับบ้านหมาหลายตัว หรือหมาพันธุ์ใหญ่', start: S, end: D(2027, 1, 15) },
  { code: 'PUPBOWL', b: 'kibbo', pid: 'puppy', type: 'gift', val: 'ของแถม', limit: 300, tag: 'ลูกหมา', title: 'PUPPY STARTER', th: 'ซื้อสูตรลูกหมา แถมชามกันลื่น', body: 'ซื้อ PUPPY CHICKEN & RICE ขนาด 3 กก. รับชามกันลื่นฟรี 1 ใบ ของมีจำนวนจำกัด', start: S, end: null },
  { code: 'NEKO14', b: 'neko', pid: 'mousse', type: 'gift', val: '+2 ซอง', tag: 'ยกกล่อง', title: 'BOX 12 GET 2', th: 'มูสทูน่า 12 ซอง แถม 2 ซอง', body: 'ซื้อแบบกล่อง 12 ซอง รับเพิ่มอีก 2 ซอง ให้น้องได้น้ำเพิ่มทุกวัน', start: S, end: D(2027, 2, 28) },
  { code: 'BONITO10', b: 'neko', pid: 'bonito', type: 'pct', val: 10, tag: 'ขนมแมว', title: 'BONITO −10%', th: 'ปลาโอแห้ง ลด 10%', body: 'โรยบนอาหารเม็ดให้แมวช่างเลือก ลดทุกขนาด', start: S, end: D(2026, 12, 31) },
  { code: 'MUNCH32', b: 'muncho', pid: 'jerky', type: 'bxgy', tag: 'ขนมรางวัล', title: 'BUY 3 PAY 2', th: 'ขนม MUNCHO ซื้อ 3 จ่าย 2', body: 'คละรสได้ ทั้งไก่อบแห้งและแซลมอนกรอบ ชิ้นที่ถูกที่สุดฟรี', start: S, end: D(2027, 1, 31) },
  { code: 'CRUNCH30', b: 'muncho', pid: 'crisps', type: 'baht', val: 30, once: true, tag: 'ซองแรก', title: 'FIRST CRUNCH ฿30', th: 'แซลมอนกรอบ ซองแรกลด ฿30', body: 'ลองครั้งแรกในราคาพิเศษ จำกัด 1 ซองต่อบัญชี', start: S, end: D(2026, 12, 31) },
  { code: 'SENIOR25', b: 'pawlab', pid: 'senior', type: 'pct', val: 25, once: true, tag: 'ถุงแรก', title: 'SENIOR −25%', th: 'สูตรแมวสูงวัย ถุงแรกลด 25%', body: 'สำหรับแมว 7 ปีขึ้นไป ลองถุงแรกในราคาพิเศษ', start: S, end: D(2027, 3, 31) },
  { code: 'DENTAL35', b: 'pawlab', pid: 'dental', type: 'gift', val: '+7 ชิ้น', tag: 'แพ็กใหญ่', title: 'DENTAL +7', th: 'ขนมขัดฟัน 28 ชิ้น แถม 7 ชิ้น', body: 'ครบหนึ่งเดือนพอดี วันละชิ้น ดูแลฟันต่อเนื่อง', start: S, end: D(2027, 2, 28) },
];
export const DEFAULTS = { code: '', b: 'aap', pid: '', type: 'pct', val: 10, min: 0, mq: 0, limit: 0, once: false, dow: [], start: null, end: null, on: true, tag: '', title: '', th: '', body: '' };

/* labels the storefront shows, worked out from the rules */
export const offOf = p => p.type === 'pct' ? `${p.val}%` : p.type === 'baht' ? `฿${p.val}` : p.type === 'ship' ? 'ส่งฟรี' : p.type === 'bxgy' ? '3 จ่าย 2' : (p.val || 'ของแถม');
export const dowText = d => !d?.length || d.length === 7 ? '' : d.length === 1 ? `ทุกวัน${DOWL[d[0]]}` : `ทุกวัน ${[1, 2, 3, 4, 5, 6, 0].filter(i => d.includes(i)).map(i => DOW[i]).join(' ')}`;
export function untilOf(p) {
  const w = dowText(p.dow);
  if (p.end) return `ใช้ได้${w ? w + ' ' : ''}ถึง ${thd(p.end)}`;
  return w ? `ใช้ได้${w} ไม่มีวันหมดอายุ` : p.limit ? 'ใช้ได้จนกว่าสิทธิ์จะหมด' : 'ไม่มีวันหมดอายุ';
}
export const condText = p => [p.min ? `ซื้อครบ ฿${p.min.toLocaleString('th-TH')}` : '', p.mq ? `${p.mq} ชิ้นขึ้นไป` : '', p.once ? '1 คน 1 ครั้ง' : '', p.limit ? `จำกัด ${p.limit.toLocaleString('th-TH')} สิทธิ์` : ''].filter(Boolean).join(' · ');
const norm = p => { const x = { ...DEFAULTS, ...p, dow: [...(p.dow || [])] }; x.off = offOf(x); x.until = untilOf(x); return x; };
const strip = p => { const { off, until, ...r } = p; return r; };

export const PROMOS = [];
const stored = () => { try { const l = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(l) ? l : null; } catch { return null; } };
export function loadPromos() { PROMOS.splice(0, PROMOS.length, ...(stored() || BASE).map(norm)); }
export function savePromos(list) { try { localStorage.setItem(KEY, JSON.stringify(list.map(strip))); } catch {} loadPromos(); }
export const promosEdited = () => !!stored();
export function resetPromos() { localStorage.removeItem(KEY); loadPromos(); }
export const byCode = c => PROMOS.find(p => p.code === (c || '').trim().toUpperCase());
loadPromos();

/* real uses (cancelled orders give the use back) */
export const usesOf = (code, list = allOrders()) => list.filter(o => o.code === code && statusKey(o) !== 'cancelled');
/* off · soon · end · full · live */
export function stateOf(p, now = Date.now(), used) {
  if (!p.on) return 'off';
  if (p.start && now < p.start) return 'soon';
  if (p.end && now >= p.end + DAY) return 'end';
  if (p.limit && (used ?? usesOf(p.code).length) >= p.limit) return 'full';
  return 'live';
}
export const STATE = { live: 'ใช้งานอยู่', soon: 'ตั้งเวลาไว้', end: 'หมดอายุ', full: 'ใช้ครบแล้ว', off: 'ปิดอยู่' };
/* what the promotions page lists */
export const shown = b => PROMOS.filter(p => stateOf(p) === 'live' && (b === undefined || p.b === b));
export const validCode = c => /^[A-Z0-9]{4,16}$/.test(c);

const lineP = i => byId(i.id).sizes[i.s][1] * i.q;
/* the check at checkout. phone (when known) enforces "once per customer" */
export function applyCode(code, items, phone = '', now = Date.now()) {
  const pr = byCode(code); if (!pr) return { err: 'ไม่พบโค้ดนี้ ลองเช็กตัวสะกดอีกครั้ง' };
  const s = stateOf(pr, now);
  if (s === 'off') return { err: 'โค้ดนี้ปิดใช้งานแล้ว' };
  if (s === 'soon') return { err: `โค้ดนี้เริ่มใช้ได้ ${thd(pr.start)}` };
  if (s === 'end') return { err: `โค้ดนี้หมดอายุแล้ว (ใช้ได้ถึง ${thd(pr.end)})` };
  if (s === 'full') return { err: 'โค้ดนี้มีคนใช้ครบจำนวนแล้ว' };
  if (pr.dow.length && !pr.dow.includes(new Date(now).getDay())) return { err: `โค้ดนี้ใช้ได้${dowText(pr.dow)}เท่านั้น` };
  if (pr.once && phone && usesOf(pr.code).some(o => o.phone === phone || o._who === phone)) return { err: 'เบอร์นี้ใช้โค้ดนี้ไปแล้ว (ใช้ได้คนละครั้ง)' };
  const all = pr.b === 'all', mine = all ? items : items.filter(i => brandOf(byId(i.id)).id === pr.b), bn = all ? 'ในร้าน' : brandById(pr.b)?.name || '';
  if (!mine.length) return { err: `โค้ดนี้ใช้กับสินค้า ${bn} ใส่สินค้าแบรนด์นี้ในตะกร้าก่อน` };
  const sumB = mine.reduce((a, i) => a + lineP(i), 0), pcs = mine.reduce((a, i) => a + i.q, 0);
  if (pr.min && sumB < pr.min) return { err: `ซื้อสินค้า${all ? '' : ' ' + bn} อีก ฿${(pr.min - sumB).toLocaleString('th-TH')} เพื่อใช้โค้ดนี้ (ขั้นต่ำ ฿${pr.min.toLocaleString('th-TH')})` };
  const need = Math.max(pr.mq || 0, pr.type === 'bxgy' ? 3 : 0);
  if (need && pcs < need) return { err: `ใส่สินค้า${all ? '' : ' ' + bn} อีก ${need - pcs} ชิ้นเพื่อใช้โค้ดนี้ (${need} ชิ้นขึ้นไป)` };
  if (pr.type === 'pct') return { pr, disc: Math.round(sumB * pr.val / 100), note: `ลด ${pr.val}%${all ? ' ทั้งตะกร้า' : ' สินค้า ' + bn}` };
  if (pr.type === 'baht') return { pr, disc: Math.min(sumB, pr.val), note: `ลด ฿${pr.val}` };
  if (pr.type === 'ship') return { pr, disc: 0, free: true, note: 'ส่งฟรี' };
  if (pr.type === 'bxgy') { const u = mine.flatMap(i => Array(i.q).fill(byId(i.id).sizes[i.s][1])).sort((a, b) => a - b); return { pr, disc: u.slice(0, Math.floor(u.length / 3)).reduce((a, v) => a + v, 0), note: '3 จ่าย 2 ชิ้นที่ถูกที่สุดฟรี' }; }
  return { pr, disc: 0, note: `ได้ของแถม (${pr.val || 'ของแถม'})` };
}
/* products a promo can point at */
export const productsFor = b => ALL.filter(p => b === 'all' || p.brand === b);
