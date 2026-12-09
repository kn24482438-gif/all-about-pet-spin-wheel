/* ---------- back office: 12.12 SPIN & WIN counter (#admin-spin).
   Staff enter the receipt, the customer spins, a gift group opens a picker for the customer, points wait in a queue until
   staff have added them in the member system. Stock per branch, history, Excel / JSON out, JSON back in.
   "จอลูกค้า" blows the wheel up to the whole screen so the customer can watch it turn. ---------- */
import { TIERS, GIFT_TIERS, ids, load, save, canStore, fromFile, items, live, inStock, giftsLeft, slots, pick, usedBill, dayKey, wheelSVG, turn, picHTML, winPop } from './spin.js';
import { RM, esc, toast } from './main.js';
import { sfx } from './sfx.js';
import { xlsx, download } from './xlsx.js';

const fmt = n => Number(n).toLocaleString('th-TH');
const tm = t => new Date(t).toLocaleString('th-TH', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const BK = 'aap-spin1212-branch';

export function mountSpinDesk(root, { who, user, canEdit, log, bar, ic }) {
  let db = load(), br = (() => { try { const b = localStorage.getItem(BK); return ids(db).includes(b) ? b : ids(db).includes('ekkamai') ? 'ekkamai' : ids(db)[0]; } catch { return 'ekkamai'; } })();
  let real = false, busy = false, rot = 0, pane = 'pts', big = false, choice = null, pendingFile = null;
  const form = { bill: '', amount: '', staff: who || '' };
  const persist = () => { if (!save(db)) toast('บันทึกไม่สำเร็จ พื้นที่ในเบราว์เซอร์อาจเต็ม'); };
  const B = () => db.branches[br];

  function paint() {
    if (!db.branches[br]) br = ids(db)[0];
    const today = dayKey(Date.now()), recs = db.records.filter(r => r.real);
    const spunToday = recs.filter(r => r.b === br && dayKey(r.at) === today).length, ptsWait = recs.filter(r => r.st === 'pts');
    root.innerHTML = bar('วงล้อ 12.12', `<div class="adm__tools">
        <button type="button" class="abtn y" data-act="big">${ic('M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5')}จอลูกค้า</button>
        <button type="button" class="abtn" data-act="xlsx">${ic('M12 3v12M7 10l5 5 5-5M4 21h16')}Excel</button>
        <button type="button" class="abtn" data-act="json">${ic('M12 3v12M7 10l5 5 5-5M4 21h16')}สำรอง JSON</button>
        <label class="abtn">${ic('M12 21V9M7 14l5-5 5 5M4 3h16')}นำเข้า<input type="file" accept=".json,application/json" id="spdFile" hidden></label></div>`) + `
      ${pendingFile ? `<div class="spd__ask" role="alert"><p><b>แทนที่ข้อมูลทั้งหมดด้วยไฟล์ "${esc(pendingFile.name)}"?</b> ${pendingFile.d.records.length ? `มีประวัติ ${fmt(pendingFile.d.records.length)} รายการ` : 'ไฟล์นี้ไม่มีประวัติ เริ่มกิจกรรมใหม่'} · ข้อมูลเดิมบนเครื่องนี้จะหายไป</p><button type="button" class="abtn y" data-act="restoreOk">แทนที่</button><button type="button" class="abtn" data-act="restoreNo">ยกเลิก</button></div>` : ''}
      ${canStore() ? '' : '<p class="spd__warn">เบราว์เซอร์นี้บันทึกข้อมูลไม่ได้ (โหมดส่วนตัว?) ห้ามใช้บันทึกสิทธิ์จริง</p>'}
      ${db.pending ? `<div class="spd__ask hot" role="alert"><p><b>มีรางวัลรอลูกค้าเลือก</b> ใบเสร็จ ${esc(db.pending.bill)} · ${TIERS[db.pending.slot].th}</p><button type="button" class="abtn y" data-act="choose">เลือกรางวัล</button></div>` : ''}
      <div class="kpis k6 spd__k">
        <div class="kpi big"><span>หมุนจริงวันนี้ · ${esc(B().name)}</span><b class="disp">${fmt(spunToday)}</b></div>
        <div class="kpi"><span>ของรางวัลเหลือ · ${esc(B().name)}</span><b class="disp">${fmt(giftsLeft(db, br))}</b></div>
        <div class="kpi ${ptsWait.length ? 'warn' : ''}"><span>แต้มรอบันทึก (ทุกสาขา)</span><b class="disp">${fmt(ptsWait.length)}</b></div>
        <div class="kpi"><span>ขั้นต่ำต่อบิล</span><b class="disp">฿${fmt(db.threshold)}</b></div>
      </div>
      <div class="spd">
        <article class="acard spd__stage${big ? ' big' : ''}" id="spdStage">
          <header class="spd__sh"><div class="spd__seg" role="group" aria-label="สาขา">${ids(db).map(b => `<button type="button" data-b="${b}" aria-pressed="${b === br}">${esc(db.branches[b].name)}</button>`).join('')}</div>
            <button type="button" class="spd__x" data-act="big" aria-label="ปิดจอลูกค้า">✕</button></header>
          <p class="spd__bigt disp" aria-hidden="true">12.12 SPIN &amp; WIN</p>
          <div class="spd__w" id="spdW">${wheelSVG(slots(db, br), { id: 'spdRot' })}</div>
          <p class="spd__res" id="spdRes" role="status" aria-live="polite">${real ? 'โหมดจริง: ตรวจใบเสร็จแล้วกดหมุน' : 'โหมดทดลอง: หมุนได้เลย ไม่ตัดสต็อก ไม่บันทึก'}</p>
          <button type="button" class="spd__go" id="spdGo"${db.pending ? ' disabled' : ''}>${real ? 'ตรวจสิทธิ์แล้วหมุน' : 'หมุนทดลอง'}</button>
        </article>
        <article class="acard spd__form">
          <header class="acard__hd"><div><h2>รับสิทธิ์หมุน</h2><p>1 ใบเสร็จ = 1 สิทธิ์ · ไม่ต้องใช้รหัสสมาชิก</p></div></header>
          <div class="spd__mode" role="group" aria-label="โหมด"><button type="button" data-mode="0" aria-pressed="${!real}">ทดลอง</button><button type="button" data-mode="1" aria-pressed="${real}">บันทึกสิทธิ์จริง</button></div>
          <label class="spd__f"><span>เลขที่ใบเสร็จ</span><input id="spdBill" maxlength="60" autocomplete="off" placeholder="เช่น EK-1212-001" value="${esc(form.bill)}"${real ? '' : ' disabled'}></label>
          <label class="spd__f"><span>ยอดซื้อ (บาท)</span><input id="spdAmt" type="number" inputmode="decimal" min="0" step="0.01" placeholder="${db.threshold}" value="${esc(form.amount)}"${real ? '' : ' disabled'}></label>
          <label class="spd__f"><span>พนักงาน</span><input id="spdStaff" maxlength="60" autocomplete="off" value="${esc(form.staff)}"${real ? '' : ' disabled'}></label>
          <p class="spd__err" id="spdErr" role="alert"></p>
          <p class="spd__hint">ตรวจเลขใบเสร็จซ้ำได้เฉพาะบนเครื่องนี้ ใช้เครื่องหลักเครื่องเดียวต่อสาขา และสำรอง JSON ทุกสิ้นวัน</p>
        </article>
      </div>
      <article class="acard spd__tabs">
        <div class="spd__tabbar" role="tablist">${[['pts', `แต้มรอบันทึก (${ptsWait.length})`], ['web', `รับของออนไลน์ (${db.records.filter(r => r.src === 'web' && r.b === br && r.st === 'won').length})`], ['stock', 'ของรางวัลสาขานี้'], ['log', 'ประวัติ'], ['set', 'ตั้งค่า']].map(([k, l]) => `<button type="button" role="tab" data-pane="${k}" aria-selected="${pane === k}">${l}</button>`).join('')}</div>
        <div class="spd__pane">${({ pts: paneP, web: paneW, stock: paneS, log: paneL, set: paneSet })[pane](ptsWait)}</div>
      </article>`;
    document.getElementById('spdRot').style.transform = `rotate(${rot}deg)`;
    document.body.classList.toggle('spd-big', big);
    wire();
  }

  const paneP = l => l.length ? `<ul class="spd__q">${l.map(r => `<li><span class="spd__pt disp" style="--c:${TIERS[r.slot].c}">+${r.pts}</span><div><b>ใบเสร็จ ${esc(r.bill)}</b><small>${esc(db.branches[r.b]?.name || r.b)} · ${tm(r.at)} · ${esc(r.staff)}${r.acct ? ` · โทร ${esc(r.acct)}` : ''}</small></div><button type="button" class="abtn y" data-ok="${r.id}">บันทึกในระบบสมาชิกแล้ว</button></li>`).join('')}</ul>` : '<p class="empty">ไม่มีแต้มค้าง</p>';
  const paneW = () => { const l = db.records.filter(r => r.src === 'web' && r.b === br && r.st === 'won');
    return `<p class="spd__hint">สมาชิกที่หมุนออนไลน์แล้วเลือกรับของที่สาขา${esc(B().name)} ตรวจโค้ดกับมือถือลูกค้า แล้วกดมอบของ</p>` + (l.length ? `<ul class="spd__q">${l.map(r => { const x = B().items.find(y => y.id === r.item) || { id: r.item, emoji: r.emoji }; return `<li>${picHTML(x, 'sm')}<div><b>${esc(r.itemName)}</b><small>โค้ด <b>${esc(r.bill)}</b> · ${esc(r.staff.replace('ออนไลน์ · ', ''))} · โทร ${esc(r.acct)}</small></div><button type="button" class="abtn y" data-give="${r.id}">มอบของแล้ว</button></li>`; }).join('')}</ul>` : '<p class="empty">ไม่มีของรอรับ</p>'); };
  const paneS = () => `<ul class="spd__stock">${items(db, br).map(x => { const T = TIERS[x.tier]; return `<li class="${x.active === false ? 'off' : ''}"><span class="spd__gi" style="--c:${T.c}">${esc(x.emoji)}</span><div><b>${esc(x.name)}</b><small>${T.th} · ตั้งต้น ${fmt(x.original)}</small></div>
      ${canEdit ? `<input type="number" min="0" max="99999" step="1" value="${x.remaining}" data-q="${esc(x.id)}" aria-label="คงเหลือ ${esc(x.name)}"><button type="button" class="spd__mini" data-hide="${esc(x.id)}">ซ่อน</button>` : `<b class="disp spd__n">${fmt(x.remaining)}</b>`}</li>`; }).join('')}</ul>
    ${canEdit ? `<div class="spd__row"><button type="button" class="abtn y" data-act="saveStock">บันทึกจำนวน</button></div>
    <details class="spd__add"><summary>เพิ่มของรางวัลให้สาขา${esc(B().name)}</summary><div class="spd__addg">
      <label class="spd__f"><span>ชื่อ</span><input id="spdNN" maxlength="80"></label><label class="spd__f"><span>ไอคอน</span><input id="spdNE" maxlength="8" value="🎁"></label>
      <label class="spd__f"><span>กลุ่ม</span><select id="spdNT">${(br === 'ekkamai' ? ['basic', 'special', 'grand'] : GIFT_TIERS).map(t => `<option value="${t}">${TIERS[t].th}</option>`).join('')}</select></label>
      <label class="spd__f"><span>จำนวน</span><input id="spdNQ" type="number" min="1" max="99999" value="1"></label></div>
      <button type="button" class="abtn" data-act="addItem">เพิ่มรายการ</button></details>` : '<p class="spd__hint">บัญชีของคุณดูได้อย่างเดียว</p>'}`;
  const paneL = () => { const l = db.records.filter(r => r.real).slice().reverse();
    return l.length ? `<div class="spd__tbl"><table><thead><tr><th>เวลา</th><th>สาขา</th><th>ใบเสร็จ</th><th>ยอด</th><th>ผล</th><th>พนักงาน</th></tr></thead><tbody>${l.slice(0, 200).map(r => `<tr><td>${tm(r.at)}</td><td>${esc(db.branches[r.b]?.name || r.b)}</td><td>${esc(r.bill)}</td><td>${r.amount == null ? 'ออนไลน์' : '฿' + fmt(r.amount)}</td><td>${r.pts ? `+${r.pts} แต้ม${r.st === 'pts' ? ' <i class="spd__tag">รอบันทึก</i>' : ''}` : r.st === 'choose' ? `${TIERS[r.slot].th} <i class="spd__tag">รอเลือก</i>` : `${esc(r.emoji || '')} ${esc(r.itemName || '')}${r.st === 'won' ? ' <i class="spd__tag">รอรับที่สาขา</i>' : ''}`}</td><td>${esc(r.staff)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="empty">ยังไม่มีการใช้สิทธิ์จริง</p>'; };
  const paneSet = () => canEdit ? `<div class="spd__addg"><label class="spd__f"><span>ยอดซื้อขั้นต่ำ (บาท)</span><input id="spdTh" type="number" min="0" step="1" value="${db.threshold}"></label><label class="spd__f"><span>วันที่กิจกรรม</span><input id="spdDate" type="date" value="${esc(db.date)}"></label></div><button type="button" class="abtn y" data-act="saveSet">บันทึกการตั้งค่า</button>` : '<p class="spd__hint">บัญชีของคุณดูได้อย่างเดียว</p>';

  function wire() {
    const $ = s => root.querySelector(s);
    root.querySelectorAll('[data-b]').forEach(b => b.onclick = () => { if (busy || db.pending) return; br = b.dataset.b; try { localStorage.setItem(BK, br); } catch {} sfx('tap'); paint(); });
    root.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { if (busy) return; real = b.dataset.mode === '1'; sfx('toggle'); paint(); });
    root.querySelectorAll('[data-pane]').forEach(b => b.onclick = () => { pane = b.dataset.pane; paint(); });
    [['#spdBill', 'bill'], ['#spdAmt', 'amount'], ['#spdStaff', 'staff']].forEach(([s, k]) => { const i = $(s); if (i) i.oninput = () => { form[k] = i.value; $('#spdErr').textContent = ''; }; });
    $('#spdGo').onclick = go;
    root.querySelectorAll('[data-act]').forEach(b => b.onclick = () => act(b.dataset.act));
    root.querySelectorAll('[data-ok]').forEach(b => b.onclick = () => { const r = db.records.find(x => x.id === b.dataset.ok); if (!r) return; r.st = 'pts-ok'; r.okAt = Date.now(); r.okBy = who; persist(); log('spin', `บันทึกแต้ม +${r.pts} ใบเสร็จ ${r.bill}`, r.bill); sfx('pop'); paint(); });
    root.querySelectorAll('[data-give]').forEach(b => b.onclick = () => { const r = db.records.find(x => x.id === b.dataset.give); if (!r) return; r.st = 'done'; r.givenAt = Date.now(); r.givenBy = who; persist(); log('spin', `มอบ ${r.itemName} ให้สมาชิก โค้ด ${r.bill}`, r.bill); sfx('bell'); toast(`มอบ ${r.itemName} แล้ว`); paint(); });
    root.querySelectorAll('[data-hide]').forEach(b => b.onclick = () => { const x = B().items.find(y => y.id === b.dataset.hide); if (!x) return; x.archived = true; db.adjustments.push({ at: Date.now(), b: br, id: x.id, hide: true, by: who }); persist(); log('spin', `ซ่อนของรางวัล ${x.name} (${B().name})`); paint(); });
    const f = $('#spdFile'); if (f) f.onchange = async () => { const file = f.files[0]; if (!file) return; try { pendingFile = { name: file.name, d: fromFile(JSON.parse(await file.text())) }; } catch (e) { toast(e.message || 'อ่านไฟล์ไม่ได้'); } paint(); };
  }

  function act(a) {
    const $ = s => root.querySelector(s);
    if (a === 'big') { big = !big; sfx('toggle'); paint(); if (big) $('#spdGo').focus(); return; }
    if (a === 'choose') return openChoose();
    if (a === 'json') { download(new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' }), `AAP_12-12_Spin_${dayKey(Date.now())}.json`); log('spin', 'สำรอง JSON'); return; }
    if (a === 'xlsx') return exportX();
    if (a === 'restoreNo') { pendingFile = null; return paint(); }
    if (a === 'restoreOk') { db = pendingFile.d; log('spin', `นำเข้าข้อมูลจาก ${pendingFile.name}`); pendingFile = null; persist(); rot = 0; toast('นำเข้าข้อมูลแล้ว'); return paint(); }
    if (a === 'saveStock') { let n = 0; root.querySelectorAll('[data-q]').forEach(i => { const x = B().items.find(y => y.id === i.dataset.q), v = Math.round(+i.value);
        if (x && Number.isFinite(v) && v >= 0 && v !== x.remaining) { db.adjustments.push({ at: Date.now(), b: br, id: x.id, from: x.remaining, to: v, by: who }); x.remaining = v; n++; } });
      if (n) { persist(); log('spin', `ปรับจำนวนของรางวัล ${n} รายการ (${B().name})`); toast(`บันทึก ${n} รายการแล้ว`); } else toast('ไม่มีอะไรเปลี่ยน'); return paint(); }
    if (a === 'addItem') { const name = $('#spdNN').value.trim(), q = Math.round(+$('#spdNQ').value), t = $('#spdNT').value;
      if (!name) return toast('ใส่ชื่อของรางวัลก่อน'); if (!(q > 0)) return toast('จำนวนต้องมากกว่า 0');
      B().items.push({ id: 'x' + Date.now().toString(36), name, emoji: $('#spdNE').value.trim() || '🎁', tier: t, original: q, remaining: q });
      persist(); log('spin', `เพิ่มของรางวัล ${name} ×${q} (${B().name})`); toast('เพิ่มแล้ว'); return paint(); }
    if (a === 'saveSet') { const th = Math.round(+$('#spdTh').value), d = $('#spdDate').value;
      if (!(th >= 0)) return toast('ยอดขั้นต่ำไม่ถูกต้อง'); if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return toast('เลือกวันที่กิจกรรม');
      db.threshold = th; db.date = d; persist(); log('spin', `ตั้งค่าขั้นต่ำ ฿${th} วันที่ ${d}`); toast('บันทึกการตั้งค่าแล้ว'); return paint(); }
  }

  function check() {
    const bill = form.bill.trim(), amt = +form.amount, staff = form.staff.trim();
    if (!bill) return 'กรอกเลขที่ใบเสร็จ';
    const u = usedBill(db, bill); if (u) return `ใบเสร็จ ${bill} ใช้สิทธิ์แล้วเมื่อ ${tm(u.at)} (${db.branches[u.b]?.name || u.b})`;
    if (!Number.isFinite(amt) || form.amount === '') return 'กรอกยอดซื้อ';
    if (amt < db.threshold) return `ยอดซื้อ ฿${fmt(amt)} ยังไม่ถึงขั้นต่ำ ฿${fmt(db.threshold)}`;
    if (!staff) return 'กรอกชื่อพนักงาน';
    return '';
  }

  async function go() {
    if (busy || db.pending) return;
    const err = real ? check() : ''; if (err) { const e = root.querySelector('#spdErr'); e.textContent = err; sfx('error'); if (big) toast(err); return; }
    busy = true; const btn = root.querySelector('#spdGo'), res = root.querySelector('#spdRes'); btn.disabled = true; res.className = 'spd__res'; res.textContent = 'กำลังหมุน…';
    root.querySelectorAll('[data-b],[data-mode]').forEach(b => b.disabled = true);
    const sl = slots(db, br), i = pick(sl.length), t = sl[i], T = TIERS[t]; sfx('spin');
    rot = await turn(root.querySelector('#spdRot'), i, sl.length, { from: rot, reduce: RM, onTick: () => sfx('tap') });
    sfx(T.gift ? 'bell' : 'pop'); busy = false;
    if (!real) { res.innerHTML = `<b>${T.th}</b> · ทดลอง ไม่บันทึก`; res.classList.add('on'); btn.disabled = false; root.querySelectorAll('[data-b],[data-mode]').forEach(b => b.disabled = false); if (T.gift) openChoose({ demo: true, b: br, slot: t, bill: 'ทดลอง' }); else winPop({ kicker: 'ทดลอง · ไม่บันทึก', title: 'ได้แต้มสะสม!', pts: T.pts, color: T.c }); return; }
    const r = { id: 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), at: Date.now(), b: br, bill: form.bill.trim(), amount: +form.amount, staff: form.staff.trim(), by: user, slot: t, real: true };
    if (T.gift) { r.st = 'choose'; db.pending = r; } else { r.pts = T.pts; r.st = 'pts'; }
    db.records.push(r); persist(); log('spin', `หมุนจริง ใบเสร็จ ${r.bill} ได้ ${T.th}`, r.bill);
    form.bill = ''; form.amount = '';
    paint(); const res2 = root.querySelector('#spdRes'); res2.innerHTML = T.gift ? `<b>${T.th}!</b> ให้ลูกค้าเลือกของ` : `<b>+${T.pts} แต้ม</b> บันทึกในระบบสมาชิกแล้วกดยืนยันในคิวแต้ม`; res2.classList.add('on');
    if (T.gift) openChoose(); else winPop({ kicker: `ใบเสร็จ ${r.bill}`, title: 'ได้แต้มสะสม!', pts: T.pts, color: T.c, sub: 'บันทึกแต้มในระบบสมาชิก แล้วกดยืนยันในคิว "แต้มรอบันทึก"' });
  }

  /* the customer picks one gift from the group they hit. Real spins can't be closed without a pick (the pending banner brings it back) */
  function openChoose(demo) {
    const r = demo || db.pending; if (!r) return;
    const list = inStock(db, r.b, r.slot), T = TIERS[r.slot]; choice = null;
    const el = document.createElement('div'); el.className = 'spd__sheet'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'spdCh');
    el.innerHTML = `<div class="spd__card" style="--c:${T.c};--k:${T.ink}"><p class="spd__ck">${demo ? 'ทดลอง · ' : ''}ใบเสร็จ ${esc(r.bill)}</p><h2 id="spdCh"><span>ได้</span> ${T.th}!</h2><p>เลือกของ 1 ชิ้นจากกลุ่มนี้</p>
      <div class="spd__ch pics">${list.map(x => `<button type="button" data-pick="${esc(x.id)}" aria-pressed="false">${picHTML(x)}<b>${esc(x.name)}</b><small>เหลือ ${fmt(x.remaining)}</small></button>`).join('')}</div>
      <div class="spd__cf"><button type="button" class="spd__go" data-done disabled>ยืนยันรับรางวัล</button>${demo ? '<button type="button" class="abtn" data-close>ปิด</button>' : ''}</div></div>`;
    document.body.append(el); sfx('pop');
    const done = el.querySelector('[data-done]');
    el.querySelectorAll('[data-pick]').forEach(b => b.onclick = () => { choice = b.dataset.pick; sfx('tap'); el.querySelectorAll('[data-pick]').forEach(x => x.setAttribute('aria-pressed', x === b)); done.disabled = false; done.textContent = demo ? 'ทดลอง ไม่ตัดสต็อก' : 'ยืนยันรับรางวัล'; });
    const close = () => { el.remove(); root.querySelector('#spdGo')?.focus(); };
    el.querySelector('[data-close]')?.addEventListener('click', close);
    done.onclick = () => { if (!choice) return; if (demo) { const x = list.find(y => y.id === choice); close(); return winPop({ kicker: 'ทดลอง · ไม่ตัดสต็อก', title: x.name, item: x, color: T.c === '#000' ? '#FFC23D' : T.c }); }
      const x = db.branches[r.b].items.find(y => y.id === choice), rec = db.records.find(y => y.id === r.id);
      if (!x || x.remaining <= 0) { toast('ของชิ้นนี้หมดแล้ว เลือกชิ้นอื่น'); return; }
      x.remaining--; Object.assign(rec, { st: 'done', item: x.id, itemName: x.name, emoji: x.emoji }); db.pending = null; persist();
      log('spin', `ลูกค้าเลือก ${x.name} ใบเสร็จ ${rec.bill}`, rec.bill); sfx('bell'); close(); paint(); winPop({ kicker: `ใบเสร็จ ${rec.bill}`, title: x.name, item: x, color: T.c === '#000' ? '#FFC23D' : T.c, sub: 'ตัดสต็อกแล้ว มอบของให้ลูกค้าได้เลย' }); };
    el.querySelector('[data-pick]')?.focus();
  }

  function exportX() {
    const rs = db.records.filter(r => r.real), res = r => r.pts ? `+${r.pts} แต้ม` : r.itemName || TIERS[r.slot].th;
    const st = r => r.st === 'pts' ? 'แต้มรอบันทึก' : r.st === 'pts-ok' ? 'บันทึกแต้มแล้ว' : r.st === 'choose' ? 'รอเลือกของ' : r.st === 'won' ? 'รอรับที่สาขา' : 'มอบของแล้ว';
    download(xlsx([
      { name: 'ประวัติ', title: `12.12 SPIN & WIN · ประวัติการใช้สิทธิ์ (${rs.length})`, cols: [18, 16, 18, 12, 26, 16, 16], head: ['เวลา', 'สาขา', 'ใบเสร็จ', 'ยอดซื้อ', 'ผล', 'สถานะ', 'พนักงาน'],
        rows: rs.map(r => [{ v: r.at, f: 'date' }, db.branches[r.b]?.name || r.b, r.bill, r.amount == null ? 'ออนไลน์' : { v: r.amount, f: 'money' }, res(r), st(r), r.staff]) },
      { name: 'สต็อก', title: 'ของรางวัลคงเหลือ', cols: [16, 32, 14, 10, 10, 10], head: ['สาขา', 'ของรางวัล', 'กลุ่ม', 'ตั้งต้น', 'คงเหลือ', 'แจกไป'],
        rows: ids(db).flatMap(b => live(db, b).map(x => [db.branches[b].name, x.name, TIERS[x.tier].th, { v: x.original, f: 'int' }, { v: x.remaining, f: 'int' }, { v: rs.filter(r => r.b === b && r.item === x.id).length, f: 'int' }])) },
    ]), `AAP_12-12_Spin_${dayKey(Date.now())}.xlsx`);
    log('spin', 'ดาวน์โหลดรายงาน Excel');
  }

  const onKey = e => { if (e.key === 'Escape' && big && !document.querySelector('.spd__sheet')) { big = false; paint(); } };
  addEventListener('keydown', onKey);
  paint();
  if (db.pending) openChoose();
  return () => { removeEventListener('keydown', onKey); document.body.classList.remove('spd-big'); document.querySelector('.spd__sheet')?.remove(); };
}
