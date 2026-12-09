/* ---------- stores: "ME" -> a line you drive by scrolling, zig-zagging through 4 branches ----------
   Branch data and maps are simulated (drawn here as SVG); swap in real ones before launch. */
import { RM, clamp, lerp, esc, scrollY_ } from './main.js';
import { icon, starburst } from './fx.js';

export const STORES = [
  { id: 'ari', en: 'ARI', th: 'สาขาอารีย์', area: 'อารีย์ กรุงเทพฯ', addr: 'ซอยอารีย์ 4 ถนนพหลโยธิน แขวงสามเสนใน เขตพญาไท กรุงเทพฯ 10400', open: [9, 21], tel: '02-000-0001', color: '#FFC23D', tags: ['ส่งด่วนรัศมี 5 กม.', 'สั่งออนไลน์ รับที่ร้าน', 'ที่จอดรถ 3 คัน'], note: 'สาขาแรกของเรา มีมุมชิมขนมให้น้องลองก่อนซื้อ', seed: 3 },
  { id: 'thonglor', en: 'THONGLOR', th: 'สาขาทองหล่อ', area: 'ทองหล่อ กรุงเทพฯ', addr: 'ซอยทองหล่อ 13 ถนนสุขุมวิท 55 แขวงคลองตันเหนือ เขตวัฒนา กรุงเทพฯ 10110', open: [10, 22], tel: '02-000-0002', color: '#FF7A6B', tags: ['พาน้องเข้าร้านได้', 'ชั่งน้ำหนักฟรี', 'สั่งออนไลน์ รับที่ร้าน'], note: 'พาน้องมาชั่งน้ำหนัก แล้วให้พนักงานช่วยคำนวณปริมาณอาหาร', seed: 11 },
  { id: 'bangna', en: 'BANGNA', th: 'สาขาบางนา', area: 'บางนา กรุงเทพฯ', addr: 'ถนนบางนา-ตราด กม. 3 แขวงบางนาใต้ เขตบางนา กรุงเทพฯ 10260', open: [9, 20], tel: '02-000-0003', color: '#5DB7F2', tags: ['คลังสินค้าใหญ่สุด', 'ส่งภายในวัน', 'ที่จอดรถกว้าง'], note: 'สต็อกครบทุกสูตรทุกขนาด สั่งก่อนบ่ายสองส่งถึงภายในวัน', seed: 23 },
  { id: 'nimman', en: 'NIMMAN', th: 'สาขานิมมาน', area: 'นิมมานเหมินท์ เชียงใหม่', addr: 'ถนนนิมมานเหมินท์ ซอย 9 ตำบลสุเทพ อำเภอเมือง เชียงใหม่ 50200', open: [10, 21], tel: '053-000-004', color: '#8FD16F', tags: ['สาขาแรกนอกกรุงเทพฯ', 'พาน้องเข้าร้านได้', 'ส่งทั่วเชียงใหม่'], note: 'ส่งฟรีในตัวเมืองเชียงใหม่เมื่อซื้อครบ ฿990', seed: 37 },
];

const rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

/* a fake city map: blocks, two main roads, a river or park, the shop pin */
function mapSVG(st, i) {
  const r = rnd(st.seed * 977 + 13), W = 600, H = 420, a = (r() - .5) * 30;
  let blocks = '';
  for (let y = -60; y < H + 60; y += 70) for (let x = -60; x < W + 60; x += 90) {
    if (r() < .12) continue;
    const w = 60 + r() * 22, h = 44 + r() * 18;
    blocks += `<rect x="${x + 8}" y="${y + 8}" width="${w.toFixed(0)}" height="${h.toFixed(0)}" fill="${r() < .18 ? '#fff' : 'rgba(0,0,0,.07)'}"/>`;
  }
  const river = i % 2 === 0 ? `<path d="M-40 ${300 + r() * 60} C 160 ${220 + r() * 60}, 380 ${420 + r() * 40}, 660 ${260 + r() * 60}" fill="none" stroke="#7CC6F5" stroke-width="44"/>` : '';
  const park = `<path d="M${380 + r() * 80} ${40 + r() * 30} q60 -20 110 20 q30 50 -20 90 q-70 30 -100 -20 q-20 -50 10 -90z" fill="#9BE07F" stroke="#000" stroke-width="3"/>`;
  const road = (d, w = 26) => `<path d="${d}" fill="none" stroke="#000" stroke-width="${w + 6}"/><path d="${d}" fill="none" stroke="#fff" stroke-width="${w}"/><path d="${d}" fill="none" stroke="#000" stroke-width="2" stroke-dasharray="12 12"/>`;
  const px = 300, py = 210;
  return `<svg class="map__svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="${W}" height="${H}" fill="${st.color}"/>
    <g transform="rotate(${a.toFixed(1)} ${px} ${py})">${blocks}${river}${park}
      ${road(`M-80 ${py} H ${W + 80}`)}${road(`M${px} -80 V ${H + 80}`, 20)}${road(`M-80 ${py + 150} L ${W + 80} ${py - 40}`, 14)}</g>
    <defs><mask id="mk-${st.id}"><path class="map__mask" d="M40 ${H - 20} C 120 ${H - 60}, 160 ${py + 70}, ${px - 40} ${py + 40} S ${px} ${py + 30}, ${px} ${py + 6}" fill="none" stroke="#fff" stroke-width="16" pathLength="1"/></mask></defs>
    <path class="map__route" d="M40 ${H - 20} C 120 ${H - 60}, 160 ${py + 70}, ${px - 40} ${py + 40} S ${px} ${py + 30}, ${px} ${py + 6}" fill="none" stroke="#000" stroke-width="6" stroke-dasharray="2 12" stroke-linecap="round" mask="url(#mk-${st.id})"/>
    <circle cx="40" cy="${H - 20}" r="9" fill="#fff" stroke="#000" stroke-width="4"/>
    <g class="map__pin" transform="translate(${px} ${py})"><circle class="map__pulse" r="22" fill="none" stroke="#000" stroke-width="3"/>
      <g class="map__drop"><path d="M0 0 C -26 -34, -30 -60, 0 -64 C 30 -60, 26 -34, 0 0Z" fill="#000"/><g transform="translate(-11 -51) scale(.55)" fill="${st.color}">${'<ellipse cx="20" cy="27" rx="8" ry="7"/><circle cx="9" cy="17" r="4"/><circle cx="16" cy="9" r="4"/><circle cx="24" cy="9" r="4"/><circle cx="31" cy="17" r="4"/>'}</g></g></g>
  </svg>`;
}

function openNow(st, d = new Date()) {
  const h = d.getHours() + d.getMinutes() / 60, [o, c] = st.open;
  return h >= o && h < c ? { on: true, t: `เปิดอยู่ · ปิด ${c}:00` } : { on: false, t: `ปิดอยู่ · เปิด ${o}:00` };
}

export function mountStores(app) {
  app.innerHTML = `<section class="stores" id="stores">
    <div class="grid-bg" aria-hidden="true"></div>
    <svg class="trail" id="trail" aria-hidden="true"><path class="trail__ghost" id="trG"/><path class="trail__ink" id="trI"/><g class="trail__head" id="trH"><circle r="20"/><g transform="translate(-12 -12) scale(.6)">${'<ellipse cx="20" cy="27" rx="8" ry="7"/><circle cx="9" cy="17" r="4"/><circle cx="16" cy="9" r="4"/><circle cx="24" cy="9" r="4"/><circle cx="31" cy="17" r="4"/>'}</g></g></svg>
    <header class="me">
      <p class="me__k">FIND US · 4 สาขา</p>
      <h1 class="me__w disp" aria-label="ME"><i style="--k:0">M</i><i style="--k:1">E</i></h1>
      <p class="me__t">คุณอยู่ตรงนี้ เลื่อนลงแล้วตามเส้นไปหาเราได้เลย</p>
      <span class="me__dot" id="meDot" aria-hidden="true"></span>
    </header>
    <ol class="brs">${STORES.map((st, i) => { const o = openNow(st); return `
      <li class="br ${i % 2 ? 'l' : 'r'}" style="--c:${st.color}" id="br-${st.id}">
        <div class="br__big" aria-hidden="true"><span class="br__n disp">0${i + 1}</span><span class="br__en disp">${st.en}</span></div>
        <article class="br__card" aria-labelledby="brh-${st.id}">
          <span class="br__in" aria-hidden="true"></span>
          <div class="map">${mapSVG(st, i)}<span class="map__lab">${esc(st.area)}</span><span class="map__sim">แผนที่จำลอง</span></div>
          <div class="br__body">
            <p class="br__k">สาขา 0${i + 1}</p>
            <h2 class="br__h" id="brh-${st.id}">${st.th}</h2>
            <p class="br__open ${o.on ? 'on' : ''}"><span class="dot" aria-hidden="true"></span>${o.t} <span class="muted">(ทุกวัน ${st.open[0]}:00–${st.open[1]}:00)</span></p>
            <p class="br__addr">${esc(st.addr)}</p>
            <ul class="br__tags">${st.tags.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
            <p class="br__note">${esc(st.note)}</p>
            <div class="br__cta"><a class="auth__go" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(st.area)}" target="_blank" rel="noopener">นำทาง <span aria-hidden="true">↗</span></a><a class="auth__ghost" href="tel:${st.tel.replace(/-/g, '')}">โทร ${st.tel}</a></div>
          </div>
          <span class="br__out" aria-hidden="true"></span>
        </article>
      </li>`; }).join('')}
    </ol>
    <footer class="fin"><div class="fin__st" aria-hidden="true">${starburst('ครบ', '4 สาขา!')}</div><p class="fin__w disp">SEE YOU<br>THERE</p><span class="fin__dot" id="finDot" aria-hidden="true"></span>
      <p class="fin__t">ไม่สะดวกมาที่ร้าน? สั่งออนไลน์ ส่งทั่วไทย <a href="#shop">ไปร้านค้า →</a></p>
      <p class="fin__sim">ข้อมูลสาขา เบอร์โทร และแผนที่ในหน้านี้เป็นข้อมูลจำลอง</p></footer>
  </section>`;

  const $ = s => app.querySelector(s), sec = $('#stores'), svg = $('#trail'), ink = $('#trI'), ghost = $('#trG'), head = $('#trH');
  const cards = [...app.querySelectorAll('.br')];
  let samples = [], total = 1, stops = [], cardSpans = [], drawn = 0, built = false;

  // measure the anchors and build one continuous path: ME -> (in, out) per card -> end
  function build() {
    const W = sec.offsetWidth, H = sec.offsetHeight;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.style.height = H + 'px';
    const at = el => { let x = el.offsetWidth / 2, y = el.offsetHeight / 2, e = el; while (e && e !== sec) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; } return [x, y]; }; // layout position, ignores the cards' entrance transforms
    const pts = [at($('#meDot'))];
    cards.forEach(c => { pts.push(at(c.querySelector('.br__in'))); pts.push(at(c.querySelector('.br__out'))); });
    pts.push(at($('#finDot')));
    let d = `M${pts[0][0]} ${pts[0][1]}`;
    for (let k = 1; k < pts.length; k++) {
      const [x0, y0] = pts[k - 1], [x1, y1] = pts[k], dy = y1 - y0;
      d += (k % 2 === 0) ? ` L${x1} ${y1}` : ` C${x0} ${y0 + dy * .55} ${x1} ${y1 - dy * .55} ${x1} ${y1}`; // through a card: straight; between: S-curve
    }
    ink.setAttribute('d', d); ghost.setAttribute('d', d);
    total = ink.getTotalLength(); ink.style.strokeDasharray = total; ink.style.strokeDashoffset = total - drawn * total;
    samples = []; const N = Math.ceil(total / 6);
    for (let j = 0; j <= N; j++) { const p = ink.getPointAtLength(total * j / N); samples.push([total * j / N, p.y, p.x]); }
    const lenAtY = y => { let lo = 0, hi = samples.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (samples[m][1] < y) lo = m + 1; else hi = m; } return samples[lo][0]; };
    stops = cards.map((c, i) => lenAtY(pts[1 + i * 2][1]));
    cardSpans = cards.map((c, i) => [pts[1 + i * 2][1], pts[2 + i * 2][1]]);
    build.lenAtY = lenAtY; built = true;
  }

  const ro = new ResizeObserver(() => build()); ro.observe(sec);
  document.fonts?.ready.then(build);

  function frame() {
    if (!built) return;
    const vh = innerHeight, top = sec.getBoundingClientRect().top;
    const yHead = -top + vh * .62;                    // the line's tip rides 62% down the screen
    const target = clamp(build.lenAtY(yHead) / total, 0, 1);
    drawn = RM ? target : lerp(drawn, target, .14);
    const L = drawn * total;
    ink.style.strokeDashoffset = total - L;
    const p = samples[Math.min(samples.length - 1, Math.round(drawn * (samples.length - 1)))];
    const inside = cardSpans.some(([a, b]) => p[1] > a + 10 && p[1] < b - 10);
    head.setAttribute('transform', `translate(${p[2]} ${p[1]})`); head.style.opacity = inside || drawn < .002 || drawn > .998 ? 0 : 1;
    cards.forEach((c, i) => c.classList.toggle('on', L >= stops[i] - 4));
    $('.fin').classList.toggle('on', drawn > .985);
  }

  return {
    frame,
    enter() { if (RM) return; app.querySelectorAll('.me__w i').forEach(el => el.animate([{ transform: 'translateY(100%) rotate(10deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 900, delay: 200 + +el.style.getPropertyValue('--k') * 120, easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'backwards' })); },
    destroy() { ro.disconnect(); },
  };
}
