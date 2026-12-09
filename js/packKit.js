/* ---------- pack templates: one 3D model per kind of packaging, every product is just data ----------
   A product = { shape, name, brand, grams | cm:{w,h,d}, photo (front shot, ideally a cut-out PNG), color? , count? }
   shapes: pouch (dry food bag) · litter (big gusset bag with a handle) · can (wet food, flat or tall by weight)
           stick (lickable treats, a fan of sticks) · tissue (box with a sheet popping out)
   The front label is drawn on a canvas: brand band + the photo in a frame + name + weight. Colour comes from the photo
   unless one is given. Size follows weight (cube root, so 4x the weight = 1.6x the size), or exact cm when given. */
import * as THREE from 'three';

export const SHAPES = {
  pouch: { th: 'ถุงอาหารเม็ด', base: 1000, cm: { w: 20, h: 30, d: 8 } },
  litter: { th: 'ถุงทรายแมว', base: 5000, cm: { w: 30, h: 40, d: 12 } },
  can: { th: 'กระป๋อง', base: 400, cm: { w: 7.3, h: 11, d: 7.3 } },
  stick: { th: 'แมวเลีย (ซอง)', base: 15, cm: { w: 3.2, h: 15, d: .7 } },
  tissue: { th: 'ทิชชู่', base: 300, cm: { w: 22, h: 9, d: 11 } },
};

/* "1.5 กก." → 1500, "70 ก." → 70, "2kg" → 2000; null when the label has no weight (e.g. "7 ชิ้น") */
export function gramsOf(label = '') {
  const m = String(label).replace(/,/g, '').match(/(\d+(?:\.\d+)?)\s*(กก|kg|กิโล|ก\.|g\b|กรัม|ml|มล)/i); if (!m) return null;
  return Math.round(+m[1] * (/กก|kg|กิโล/i.test(m[2]) ? 1000 : 1));
}

/* real-world size in cm */
export function sizeOf(p) {
  const S = SHAPES[p.shape];
  if (p.cm && p.cm.w && p.cm.h) return { w: +p.cm.w, h: +p.cm.h, d: +(p.cm.d || S.cm.d) };
  if (p.shape === 'stick') return { ...S.cm };
  if (p.shape === 'can' && (p.grams || 400) <= 160) { const s = Math.cbrt((p.grams || 85) / 85); return { w: 8.5 * s, h: 3.8 * s, d: 8.5 * s }; }
  const s = Math.cbrt(Math.min(40000, Math.max(20, p.grams || S.base)) / S.base);
  return { w: S.cm.w * s, h: S.cm.h * s, d: S.cm.d * s };
}

/* ---------- colour from the photo: most common saturated hue, kept in a readable range ---------- */
export function photoColor(img) {
  if (!img) return '#B89BF5';
  const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(img, 0, 0, 32, 32); const d = x.getImageData(0, 0, 32, 32).data, bins = new Map();
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 200) continue; const [h, s, l] = hsl(d[i], d[i + 1], d[i + 2]); if (s < .25 || l < .12 || l > .9) continue;
    const k = Math.round(h / 20) % 18, b = bins.get(k) || { n: 0, h: 0, s: 0, l: 0 }; b.n++; b.h += h; b.s += s; b.l += l; bins.set(k, b);
  }
  if (!bins.size) return '#B89BF5';
  const b = [...bins.values()].sort((a, z) => z.n - a.n)[0];
  return hex(b.h / b.n, Math.min(.85, b.s / b.n), Math.min(.62, Math.max(.42, b.l / b.n)));
}
function hsl(r, g, b) { r /= 255; g /= 255; b /= 255; const M = Math.max(r, g, b), m = Math.min(r, g, b), l = (M + m) / 2; if (M === m) return [0, 0, l];
  const d = M - m, s = l > .5 ? d / (2 - M - m) : d / (M + m); const h = M === r ? (g - b) / d + (g < b ? 6 : 0) : M === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h * 60, s, l]; }
function hex(h, s, l) { const f = n => { const k = (n + h / 30) % 12, a = s * Math.min(l, 1 - l), v = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); return Math.round(v * 255).toString(16).padStart(2, '0'); }; return `#${f(0)}${f(8)}${f(4)}`; }
const shade = (c, t) => { const n = parseInt(c.slice(1), 16), r = n >> 16, g = n >> 8 & 255, b = n & 255, m = t < 0 ? 0 : 255, a = Math.abs(t);
  return `rgb(${Math.round(r + (m - r) * a)},${Math.round(g + (m - g) * a)},${Math.round(b + (m - b) * a)})`; };
const ink = c => { const n = parseInt(c.slice(1), 16); return ((n >> 16) * 299 + (n >> 8 & 255) * 587 + (n & 255) * 114) / 1000 > 150 ? '#14112A' : '#fff'; };

/* ---------- label artwork ---------- */
function fit(c, txt, font, size, maxW) { c.font = font.replace('$', size); const w = c.measureText(txt).width; if (w > maxW) c.font = font.replace('$', size * maxW / w); }
function contain(c, img, x, y, w, h) { const r = Math.min(w / img.width, h / img.height), iw = img.width * r, ih = img.height * r; c.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih); }
const wtTxt = p => p.cm && p.shape === 'tissue' ? (p.sheets ? `${p.sheets} แผ่น` : '') : p.shape === 'stick' ? `${p.grams || 15}g × ${p.count || 4}` : (p.grams >= 1000 ? `${+(p.grams / 1000).toFixed(1)} kg` : `${p.grams || ''} g`);

/* one face: W×H px. frame = the coloured border; the photo sits on a white rounded card */
function drawFace(c, x0, W, H, p, col, img, opt = {}) {
  const k = ink(col);
  c.save(); c.translate(x0, 0);
  const g = c.createLinearGradient(0, 0, W, 0); g.addColorStop(0, shade(col, -.12)); g.addColorStop(.5, col); g.addColorStop(1, shade(col, -.12));
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  const top = opt.top ?? H * .06, bandH = Math.max(H * .075, W * .1);
  c.fillStyle = '#14112A'; c.fillRect(0, top, W, bandH);
  c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; fit(c, (p.brand || 'ALLABOUTPET').toUpperCase(), '400 $px Anton', bandH * .72, W * .86); c.fillText((p.brand || 'ALLABOUTPET').toUpperCase(), W / 2, top + bandH / 2 + bandH * .04);
  const pad = W * .08, py = top + bandH + H * .035, ph = H * (opt.photoH ?? .5);
  c.fillStyle = '#fff'; c.beginPath(); c.roundRect(pad, py, W - pad * 2, ph, W * .06); c.fill();
  if (img) { c.save(); c.beginPath(); c.roundRect(pad, py, W - pad * 2, ph, W * .06); c.clip(); contain(c, img, pad + W * .03, py + W * .03, W - pad * 2 - W * .06, ph - W * .06); c.restore(); }
  else { c.fillStyle = shade(col, .7); c.font = `600 ${W * .06}px Anuphan`; c.fillText('รูปสินค้า', W / 2, py + ph / 2); }
  const ny = py + ph + H * .04; c.fillStyle = k; fit(c, p.name || 'ชื่อสินค้า', '800 $px Kanit', H * .06, W * .86); c.fillText(p.name || 'ชื่อสินค้า', W / 2, ny + H * .03);
  const wt = wtTxt(p); if (wt) { c.font = `700 ${H * .036}px Anuphan`; const tw = c.measureText(wt).width + H * .05; c.fillStyle = k === '#fff' ? 'rgba(255,255,255,.92)' : '#14112A';
    c.beginPath(); c.roundRect(W / 2 - tw / 2, ny + H * .075, tw, H * .055, H * .03); c.fill(); c.fillStyle = k === '#fff' ? '#14112A' : '#fff'; c.fillText(wt, W / 2, ny + H * .075 + H * .029); }
  c.restore();
}
/* soft plastic sheen + a few creases, so a flat photo reads as printed film */
function sheen(c, W, H, x0 = 0, w = W) {
  const g = c.createLinearGradient(x0, 0, x0 + w, 0); g.addColorStop(0, 'rgba(0,0,0,.12)'); g.addColorStop(.18, 'rgba(255,255,255,.14)'); g.addColorStop(.32, 'rgba(255,255,255,0)'); g.addColorStop(.8, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.14)');
  c.fillStyle = g; c.fillRect(x0, 0, w, H);
}
function seals(c, W, H, col, holes = true) {
  c.fillStyle = shade(col, -.25); c.fillRect(0, 0, W, H * .045); c.fillRect(0, H * .965, W, H * .035);
  c.strokeStyle = 'rgba(0,0,0,.2)'; c.lineWidth = 2; for (let x = 5; x < W; x += 9) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H * .045); c.moveTo(x, H * .965); c.lineTo(x, H); c.stroke(); }
  if (holes) { c.fillStyle = 'rgba(0,0,0,.5)'; c.beginPath(); c.roundRect(W / 2 - W * .07, H * .012, W * .14, H * .02, H * .01); c.fill(); }
}
const tex = cv => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

/* ---------- geometry ---------- */
function puffed(w, h, d, back, { topSeal = .93, botSeal = .1, pinch = .035 } = {}) {
  const g = new THREE.PlaneGeometry(w, h, 40, 60), pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const u = uv.getX(i), v = uv.getY(i), ex = Math.abs(2 * u - 1);
    const top = THREE.MathUtils.smoothstep((topSeal - v) / .16, 0, 1), bot = THREE.MathUtils.smoothstep((v - (1 - 1) * 0) / botSeal, 0, 1);
    const bulge = Math.sqrt(Math.max(0, 1 - Math.pow(ex, 2.4))) * top * bot;
    pos.setZ(i, (back ? -1 : 1) * d * .5 * bulge); pos.setX(i, pos.getX(i) * (1 - pinch * bulge));
    if (back) uv.setX(i, 1 - u);
  }
  if (back) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 2]] = [ix[i + 2], ix[i]]; }
  g.computeVertexNormals(); return g;
}
const film = map => new THREE.MeshPhysicalMaterial({ map, roughness: .4, clearcoat: .7, clearcoatRoughness: .3, envMapIntensity: .55, side: THREE.FrontSide });

function bagPack(p, sz, col, img, litter) {
  const W = 640, H = Math.round(W * sz.h / sz.w), F = canvas(W, H), c = F.getContext('2d');
  drawFace(c, 0, W, H, p, col, img, { top: H * (litter ? .14 : .08), photoH: litter ? .44 : .5 }); seals(c, W, H, col, !litter);
  if (litter) { c.fillStyle = 'rgba(0,0,0,.55)'; c.beginPath(); c.roundRect(W * .36, H * .055, W * .28, H * .05, H * .025); c.fill(); }
  sheen(c, W, H);
  const B = canvas(W, H), b = B.getContext('2d'); b.fillStyle = shade(col, -.08); b.fillRect(0, 0, W, H); seals(b, W, H, col, !litter);
  b.fillStyle = 'rgba(255,255,255,.9)'; b.beginPath(); b.roundRect(W * .12, H * .3, W * .76, H * .4, 20); b.fill();
  b.fillStyle = '#14112A'; b.textAlign = 'center'; b.font = `800 ${W * .07}px Kanit`; b.fillText(p.name || '', W / 2, H * .4); b.font = `600 ${W * .045}px Anuphan`; b.fillText(wtTxt(p), W / 2, H * .5); sheen(b, W, H);
  const g = new THREE.Group(), o = { topSeal: litter ? .95 : .93, botSeal: litter ? .06 : .1, pinch: litter ? .02 : .035 };
  g.add(new THREE.Mesh(puffed(sz.w, sz.h, sz.d, false, o), film(tex(F))), new THREE.Mesh(puffed(sz.w, sz.h, sz.d, true, o), film(tex(B))));
  if (litter) { // flat gusset base so the big bag stands
    const base = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, 1, 32), new THREE.MeshStandardMaterial({ color: shade(col, -.3), roughness: .6 }));
    base.scale.set(sz.w * .96, sz.h * .02, sz.d * .9); base.position.y = -sz.h * .49; g.add(base);
  }
  return g;
}

function canPack(p, sz, col, img) {
  const r = sz.w / 2, circ = Math.PI * sz.w, W = 1400, H = Math.max(200, Math.round(W * sz.h / circ * .86));
  const L = canvas(W, H), c = L.getContext('2d'); c.fillStyle = col; c.fillRect(0, 0, W, H);
  const fw = Math.min(W * .32, H * 1.05); // front panel width (about a third of the way round)
  const flat = sz.h < sz.w;
  drawFace(c, W * .5 - fw / 2, fw, H, p, col, img, { top: H * (flat ? .02 : .05), photoH: flat ? .38 : .48 }); // u = .5 faces the camera
  c.fillStyle = ink(col); c.textAlign = 'center'; c.textBaseline = 'middle'; fit(c, p.name || '', '800 $px Kanit', H * .14, W * .22);
  for (const u of [.16, .84]) { c.save(); c.translate(W * u, H * .5); c.fillText(p.name || '', 0, 0); c.restore(); }
  for (const y of [0, H - H * .03]) { c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(0, y, W, H * .03); }
  const metal = new THREE.MeshStandardMaterial({ color: 0xd9dbe2, metalness: .9, roughness: .28, envMapIntensity: 1 });
  const g = new THREE.Group(), lh = sz.h * .86;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r, lh, 72, 1, true, -Math.PI, Math.PI * 2), new THREE.MeshPhysicalMaterial({ map: tex(L), roughness: .35, clearcoat: .6, envMapIntensity: .5 }));
  g.add(body);
  for (const s of [1, -1]) {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(r * .985, r, sz.h * .07, 72), metal); band.position.y = s * (lh / 2 + sz.h * .035); g.add(band);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(r * .93, r * .93, sz.h * .01, 72), metal); lid.position.y = s * (sz.h / 2 - sz.h * .005); g.add(lid);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(r * .96, sz.h * .018, 10, 72), metal); rim.rotation.x = Math.PI / 2; rim.position.y = s * sz.h / 2; g.add(rim);
  }
  const tab = new THREE.Mesh(new THREE.TorusGeometry(r * .18, r * .035, 8, 24), metal); tab.rotation.x = Math.PI / 2; tab.position.set(0, sz.h / 2 + sz.h * .005, r * .45); g.add(tab);
  return g;
}

function stickPack(p, sz, col, img) {
  const W = 220, H = Math.round(W * sz.h / sz.w), F = canvas(W, H), c = F.getContext('2d');
  c.fillStyle = col; c.fillRect(0, 0, W, H);
  c.fillStyle = '#fff'; c.beginPath(); c.roundRect(W * .1, H * .14, W * .8, H * .42, W * .1); c.fill();
  if (img) { c.save(); c.beginPath(); c.roundRect(W * .1, H * .14, W * .8, H * .42, W * .1); c.clip(); contain(c, img, W * .14, H * .15, W * .72, H * .4); c.restore(); }
  c.save(); c.translate(W / 2, H * .78); c.rotate(-Math.PI / 2); c.fillStyle = ink(col); c.textAlign = 'center'; c.textBaseline = 'middle'; fit(c, p.name || '', '800 $px Kanit', W * .3, H * .36); c.fillText(p.name || '', 0, 0); c.restore();
  c.fillStyle = '#14112A'; c.fillRect(0, H * .06, W, H * .06); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; fit(c, (p.brand || 'ALLABOUTPET').toUpperCase(), '400 $px Anton', H * .045, W * .9); c.fillText((p.brand || 'ALLABOUTPET').toUpperCase(), W / 2, H * .092);
  // crimped ends
  c.fillStyle = shade(col, -.25); c.fillRect(0, 0, W, H * .045); c.fillRect(0, H * .955, W, H * .045); c.strokeStyle = 'rgba(0,0,0,.25)';
  for (let y = 4; y < H * .045; y += 5) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.moveTo(0, H - y); c.lineTo(W, H - y); c.stroke(); }
  sheen(c, W, H);
  const t = tex(F), n = Math.max(1, Math.min(8, p.count || 4)), g = new THREE.Group(), o = { topSeal: .955, botSeal: .05, pinch: .08 };
  const fg = puffed(sz.w, sz.h, sz.d * 1.4, false, o), bg = puffed(sz.w, sz.h, sz.d * 1.4, true, o), back = film(tex((() => { const B = canvas(W, H), b = B.getContext('2d'); b.fillStyle = shade(col, -.1); b.fillRect(0, 0, W, H); return B; })()));
  for (let i = 0; i < n; i++) {
    const s = new THREE.Group(); s.add(new THREE.Mesh(fg, film(t)), new THREE.Mesh(bg, back));
    const a = (i - (n - 1) / 2); s.position.set(a * sz.w * .62, -Math.abs(a) * sz.h * .015, -Math.abs(a) * sz.d * 1.2); s.rotation.z = -a * .09; g.add(s);
  }
  return g;
}

function tissuePack(p, sz, col, img) {
  const px = 26, mk = (w, h, draw) => { const cv = canvas(Math.round(w * px), Math.round(h * px)); draw(cv.getContext('2d'), cv.width, cv.height); return film(tex(cv)); };
  const side = (w, h) => mk(w, h, (c, W, H) => { c.fillStyle = col; c.fillRect(0, 0, W, H); c.fillStyle = ink(col); c.textAlign = 'center'; c.textBaseline = 'middle'; fit(c, p.name || '', '800 $px Kanit', H * .3, W * .8); c.fillText(p.name || '', W / 2, H / 2); });
  const front = mk(sz.w, sz.h, (c, W, H) => {
    c.fillStyle = col; c.fillRect(0, 0, W, H);
    const ph = W * .34, pw = H * .9; c.fillStyle = '#fff'; c.beginPath(); c.roundRect(W * .04, H * .05, pw, H * .9, H * .1); c.fill();
    if (img) { c.save(); c.beginPath(); c.roundRect(W * .04, H * .05, pw, H * .9, H * .1); c.clip(); contain(c, img, W * .05, H * .08, pw - W * .02, H * .84); c.restore(); }
    const x = W * .04 + pw + (W - W * .04 - pw) / 2, k = ink(col); c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = '#14112A'; c.beginPath(); c.roundRect(x - W * .26, H * .12, W * .52, H * .22, H * .11); c.fill(); c.fillStyle = '#fff'; fit(c, (p.brand || 'ALLABOUTPET').toUpperCase(), '400 $px Anton', H * .16, W * .46); c.fillText((p.brand || 'ALLABOUTPET').toUpperCase(), x, H * .235);
    c.fillStyle = k; fit(c, p.name || '', '800 $px Kanit', H * .2, W * .52); c.fillText(p.name || '', x, H * .52); const wt = wtTxt(p); if (wt) { c.font = `700 ${H * .13}px Anuphan`; c.fillText(wt, x, H * .76); } void ph;
  });
  const top = mk(sz.w, sz.d, (c, W, H) => { c.fillStyle = col; c.fillRect(0, 0, W, H); c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.ellipse(W / 2, H / 2, W * .3, H * .16, 0, 0, Math.PI * 2); c.fill(); c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 3; c.stroke(); });
  const g = new THREE.Group(), box = new THREE.Mesh(new THREE.BoxGeometry(sz.w, sz.h, sz.d), [side(sz.d, sz.h), side(sz.d, sz.h), top, side(sz.w, sz.d), front, side(sz.w, sz.h)]);
  g.add(box);
  // the sheet popping out of the slot: a soft bent plane
  const sg = new THREE.PlaneGeometry(sz.w * .45, sz.h * .7, 20, 14), pos = sg.attributes.position;
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i) / (sz.h * .7) + .5; pos.setZ(i, Math.sin(x / (sz.w * .45) * Math.PI * 2) * sz.d * .05 * y + y * y * sz.d * .12); pos.setX(i, x * (1 - .35 * y)); }
  sg.computeVertexNormals();
  const sheet = new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .9, side: THREE.DoubleSide })); sheet.position.y = sz.h / 2 + sz.h * .32; g.add(sheet);
  return g;
}

/* build: → THREE.Group centred on its middle, units = cm */
export function buildPack(p, img) {
  const sz = sizeOf(p), col = p.color || photoColor(img);
  const g = p.shape === 'can' ? canPack(p, sz, col, img) : p.shape === 'stick' ? stickPack(p, sz, col, img) : p.shape === 'tissue' ? tissuePack(p, sz, col, img) : bagPack(p, sz, col, img, p.shape === 'litter');
  g.userData = { size: sz, color: col }; return g;
}
export function disposePack(g) { g.traverse(o => { if (o.isMesh) { o.geometry.dispose(); (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { m.map?.dispose(); m.dispose(); }); } }); }
