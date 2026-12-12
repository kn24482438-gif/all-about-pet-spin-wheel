const origin = 'https://allaboutpet.co.th';
const hex = bytes => Array.from(bytes, n => n.toString(16).padStart(2, '0')).join('');
const storeKey = 'shop-customer-session';
let staffSession;
let member;
let expiry;
export const currentMember = () => Date.now() < expiry ? member : null;
export function leaveShop() {
  sessionStorage.removeItem(storeKey);
  member = null;
}
export function leaveStaff() { staffSession = null; }

export async function connect(scope) {
  const verifier = hex(crypto.getRandomValues(new Uint8Array(32)));
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  sessionStorage.setItem('shop-pending', JSON.stringify({scope,verifier,until:Date.now()+600000}));
  location.assign(origin + '/shop-link/#' + new URLSearchParams({scope,challenge:hex(new Uint8Array(digest))}));
}

async function read(access) {
  const response = await fetch(origin+'/api/shop-link/', {
    method:'POST', credentials:'omit', cache:'no-store',
    headers:{'Content-Type':'application/json'}, body:JSON.stringify(access),
    signal:AbortSignal.timeout(12000)
  });
  if (!response.ok) throw Error('กรุณาเชื่อมบัญชีอีกครั้ง');
  return response.json();
}

async function resume() {
  const ticket = new URLSearchParams(location.hash.slice(1)).get('shop-ticket');
  if (ticket) {
    const pending = JSON.parse(sessionStorage.getItem('shop-pending') || 'null');
    sessionStorage.removeItem('shop-pending');
    history.replaceState(null,'','#login');
    if (!pending || pending.until <= Date.now()) throw Error('หมดเวลา');
    const access = {ticket, verifier:pending.verifier};
    if (pending.scope === 'staff') {
      staffSession = access;
      history.replaceState(null,'','#admin-customers');
    } else {
      const data = await read(access);
      if (!data.member) throw Error('บัญชีไม่ถูกต้อง');
      sessionStorage.setItem(storeKey, JSON.stringify(access));
      localStorage.removeItem('aap-me');
      member = data.member;
      expiry = data.expires;
      history.replaceState(null,'','#profile');
    }
  }
  if (!member && sessionStorage.getItem(storeKey)) {
    const data = await read(JSON.parse(sessionStorage.getItem(storeKey)));
    member = data.member;
    expiry = data.expires;
  }
}
try { await resume(); } catch {
  leaveShop();
  if (location.hash === '#login') sessionStorage.setItem('shop-error','1');
}

export function memberPanel(root) {
  root.innerHTML = `<div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">
    <h2>สมาชิกเว็บหลัก</h2><button class="abtn" data-connect>ยืนยันสิทธิ์พนักงาน</button>
    <a class="abtn" href="https://allaboutpet.co.th/admin/members/" target="_blank" rel="noopener">จัดการสมาชิกและคะแนน ↗</a>
    </div><p role="status"></p><div data-list hidden>
    <div style="display:flex;flex-wrap:wrap;gap:8px;margin:14px 0" data-counts></div>
    <div class="ofil"><input type="search" placeholder="ค้นหาชื่อหรือเบอร์สมาชิก" aria-label="ค้นหาสมาชิก">
    <button class="abtn" data-refresh>รีเฟรช</button></div><ul class="cul"></ul></div>`;
  const $ = q => root.querySelector(q);
  const login = $('[data-connect]'), status = $('[role=status]'), list = $('[data-list]');
  login.onclick = () => connect('staff');
  if (!staffSession) {
    status.textContent = 'ใช้บัญชีพนักงานเว็บหลักที่มีสิทธิ์ดูสมาชิก';
    return;
  }
  const access = staffSession;
  const labels = {all:'สมาชิกจริง',line:'LINE',google:'Google',form:'กรอกฟอร์ม',other:'อื่น ๆ',test:'สมาชิกทดลอง'};
  const colors = ['#ffce50','#a2efb4','#b0d9ff','#d7bcff','#eee','#ffb4a0'];
  let filter = 'all', data, loading = false;
  function render() {
    const counts = $('[data-counts]');
    counts.replaceChildren();
    Object.keys(labels).forEach((key,i) => {
      const btn = document.createElement('button');
      btn.className = 'abtn';
      btn.style.background = colors[i];
      btn.style.color = 'black';
      btn.setAttribute('aria-pressed',String(filter === key));
      if (filter === key) btn.style.boxShadow = '3px 3px black';
      const count = key === 'all' ? data.rows.length-data.counts.test : data.counts[key];
      btn.textContent = labels[key]+' '+count;
      btn.onclick = () => { filter = key; render(); };
      counts.append(btn);
    });
    const query = $('input').value.trim().toLowerCase();
    const rows = data.rows.filter(r => (filter === 'all' ? r.channel !== 'test' : r.channel === filter)
      && (r.name+' '+r.phone).toLowerCase().includes(query));
    const ul = $('ul');
    ul.replaceChildren();
    if (!rows.length) ul.textContent = 'ไม่พบสมาชิก';
    for (const row of rows) {
      const li = document.createElement('li');
      const name = document.createElement('span');
      name.className = 'cul__n';
      name.textContent = row.name || 'ไม่ระบุชื่อ';
      const info = document.createElement('small');
      info.textContent = [row.phone,labels[row.channel],row.joined,row.points+' คะแนน'].filter(Boolean).join(' · ');
      name.append(info);
      li.append(name);
      ul.append(li);
    }
  }
  async function update() {
    if (!root.isConnected || access !== staffSession) return clearInterval(timer);
    if (loading || document.hidden) return;
    loading = true;
    try {
      data = await read(access);
      if (!root.isConnected || access !== staffSession || !data.rows) return;
      login.hidden = true;
      list.hidden = false;
      status.textContent = 'อัปเดตเมื่อ '+new Date().toLocaleTimeString('th-TH');
      render();
    } catch {
      list.hidden = true;
      $('ul').replaceChildren();
      login.hidden = false;
      status.textContent = 'โหลดสมาชิกไม่ได้ กรุณายืนยันสิทธิ์อีกครั้ง';
      clearInterval(timer);
    } finally { loading = false; }
  }
  const timer = setInterval(update,30000);
  $('input').oninput = render;
  $('[data-refresh]').onclick = update;
  update();
}
