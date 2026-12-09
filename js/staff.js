/* ---------- staff accounts, roles, permissions and the activity log ----------
   Front-end demo: accounts (PIN stored as a SHA-256 hash) and the log live in this browser's localStorage. */

/* what a person can do. "x.edit" always comes with "x" (you can't change what you can't see) */
export const PERMS = [
  ['dash', 'ภาพรวม', 'ดูยอดขายและกราฟ'],
  ['orders', 'ออเดอร์', 'ดูออเดอร์'], ['orders.edit', 'ออเดอร์', 'อัปเดตสถานะ ใส่เลขพัสดุ ยกเลิก พิมพ์ใบแพ็ก'],
  ['products', 'สินค้า', 'ดูสินค้า'], ['products.edit', 'สินค้า', 'เพิ่ม แก้ไข เปิด/ปิดการขาย'],
  ['stock', 'สต็อก', 'ดูสต็อกและวันหมดอายุ'], ['stock.edit', 'สต็อก', 'รับของเข้า ปรับยอด ตัดทิ้ง'],
  ['customers', 'ลูกค้า', 'ดูรายชื่อและยอดซื้อลูกค้า'],
  ['promos', 'โปรโมชั่น', 'ดูโค้ดและผลการใช้'], ['promos.edit', 'โปรโมชั่น', 'สร้าง แก้ไข เปิด/ปิดโค้ด'],
  ['spin', 'วงล้อ 12.12', 'หมุนวงล้อให้ลูกค้า บันทึกแต้ม ดูประวัติ'], ['spin.edit', 'วงล้อ 12.12', 'แก้จำนวนของรางวัล ตั้งค่ากิจกรรม'],
  ['report', 'รายงาน', 'ดาวน์โหลดรายงาน Excel'],
  ['staff', 'ทีมงาน', 'จัดการพนักงานและดูประวัติการใช้งาน'],
];
const ALLP = PERMS.map(p => p[0]);
export const ROLES = {
  mgr: { th: 'ผู้จัดการ', d: 'ทำได้ทุกอย่าง รวมถึงเพิ่มพนักงานและดูประวัติ', p: ALLP },
  front: { th: 'พนักงานหน้าร้าน', d: 'ดูแลออเดอร์ ตอบลูกค้า ดูสต็อกได้', p: ['dash', 'orders', 'orders.edit', 'products', 'stock', 'customers', 'promos', 'spin'] },
  store: { th: 'พนักงานคลัง', d: 'แพ็กของ ใส่เลขพัสดุ รับของเข้า ดูแลวันหมดอายุ', p: ['orders', 'orders.edit', 'products', 'stock', 'stock.edit'] },
  mkt: { th: 'การตลาด', d: 'ดูยอดขาย จัดการโค้ดส่วนลด ดูแลหน้าสินค้า', p: ['dash', 'products', 'products.edit', 'customers', 'promos', 'promos.edit', 'spin', 'spin.edit', 'report'] },
  acct: { th: 'บัญชี', d: 'ดูอย่างเดียว ดาวน์โหลดรายงานได้', p: ['dash', 'orders', 'products', 'stock', 'customers', 'promos', 'report'] },
};
export const roleTh = s => s.role === 'custom' ? 'กำหนดเอง' : ROLES[s.role]?.th || s.role;
export const permsOf = s => !s ? [] : s.role === 'custom' ? s.perms || [] : ROLES[s.role]?.p || [];
/* the preset that matches a set of permissions, or custom */
export const roleFor = ps => Object.keys(ROLES).find(k => ROLES[k].p.length === ps.length && ROLES[k].p.every(p => ps.includes(p))) || 'custom';

const SK = 'aap-staff';
const SEED = { admin: { name: 'ผู้จัดการร้าน', role: 'mgr', h: '8a958610d5aff60c2874e14d9a07226c6561aa4acb237aa333fca9723e7b0135', on: true, at: 0 } };
export function staffAll() { try { const m = JSON.parse(localStorage.getItem(SK)); if (m && typeof m === 'object' && Object.keys(m).length) return m; } catch {} return structuredClone(SEED); }
export function saveStaff(m) { try { localStorage.setItem(SK, JSON.stringify(m)); } catch {} }
export const sha = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');
export const pinHash = (u, pin) => sha(`aap-staff:${u}:${pin}`);
export const validUser = u => /^[a-z][a-z0-9._-]{2,19}$/.test(u);
/* PINs nobody should use */
export const weakPin = p => /^(\d)\1{5}$/.test(p) || '0123456789'.includes(p) || '9876543210'.includes(p);
/* people who can still manage staff, so the shop never locks itself out */
export const managers = (m = staffAll()) => Object.keys(m).filter(u => m[u].on && permsOf(m[u]).includes('staff'));

/* ---------- activity log ---------- */
const LK = 'aap-audit', MAX = 3000;
export const ACTS = { auth: 'เข้า-ออกระบบ', order: 'ออเดอร์', product: 'สินค้า', stock: 'สต็อก', promo: 'โปรโมชั่น', staff: 'ทีมงาน', report: 'รายงาน', spin: 'วงล้อ 12.12' };
export const audit = () => { try { return JSON.parse(localStorage.getItem(LK)) || []; } catch { return []; } };
export function logAct(e) { const l = audit(); l.unshift({ at: Date.now(), ...e }); try { localStorage.setItem(LK, JSON.stringify(l.slice(0, MAX))); } catch {} }
export const lastSeen = u => audit().find(e => e.u === u && e.t === 'auth' && e.ok)?.at || 0;
