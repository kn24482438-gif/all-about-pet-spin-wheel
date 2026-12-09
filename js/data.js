// Sample catalogue (fictional recipes, sample prices)
export const PRODUCTS = [
  { id:'chicken', brand:'aap', en:'CHICKEN & PUMPKIN', th:'ไก่ & ฟักทอง', pet:'dog', kind:'dry', color:'#FFC23D',
    shape:{w:1,h:1.42,d:.2}, sizes:[['1.5 กก.',590],['3 กก.',1090],['7 กก.',2290]],
    bits:['drum','pumpkin','kibble'], nut:{โปรตีน:'28%',ไขมัน:'16%',ไฟเบอร์:'3.5%',ความชื้น:'10%'}, kcal:3720,
    ing:'เนื้อไก่สด 40%, ไก่อบแห้ง 18%, ฟักทอง, ข้าวกล้อง, ข้าวโอ๊ต, น้ำมันปลาแซลมอน, แครอท, วิตามินและแร่ธาตุ',
    blurb:'สูตรประจำบ้าน เนื้อไก่สดเป็นวัตถุดิบอันดับหนึ่ง ฟักทองช่วยเรื่องการย่อย กินได้ทุกวันทุกช่วงวัย' },
  { id:'salmon', brand:'aap', en:'SALMON & SWEET POTATO', th:'แซลมอน & มันหวาน', pet:'dog', kind:'dry', color:'#FF7E6B',
    shape:{w:1,h:1.42,d:.2}, sizes:[['1.5 กก.',690],['3 กก.',1290],['7 กก.',2690]],
    bits:['fish','potato','kibble'], nut:{โปรตีน:'26%',ไขมัน:'15%',ไฟเบอร์:'4%',ความชื้น:'10%'}, kcal:3650,
    ing:'แซลมอนสด 38%, ปลาขาว 16%, มันหวาน, ถั่วลันเตา, น้ำมันปลา, เมล็ดแฟลกซ์, สาหร่ายเคลป์, วิตามินและแร่ธาตุ',
    blurb:'โอเมก้า 3 จากแซลมอนจริง ขนเงานุ่ม ผิวไม่แห้ง เหมาะกับน้องที่แพ้ไก่' },
  { id:'lamb', brand:'aap', en:'LAMB & GREEN PEA', th:'แกะ & ถั่วลันเตา', pet:'dog', kind:'dry', color:'#8FD16F',
    shape:{w:1,h:1.42,d:.2}, sizes:[['1.5 กก.',650],['3 กก.',1190],['7 กก.',2490]],
    bits:['pea','leaf','kibble'], nut:{โปรตีน:'25%',ไขมัน:'14%',ไฟเบอร์:'4.5%',ความชื้น:'10%'}, kcal:3580,
    ing:'เนื้อแกะสด 36%, แกะอบแห้ง 15%, ถั่วลันเตา, ข้าวบาร์เลย์, ผักโขม, น้ำมันมะพร้าว, วิตามินและแร่ธาตุ',
    blurb:'โปรตีนทางเลือกสำหรับท้องบอบบาง ไม่มีข้าวโพด ไม่มีถั่วเหลือง' },
  { id:'tuna', brand:'neko', en:'TUNA & SEAWEED', th:'ทูน่า & สาหร่าย', pet:'cat', kind:'dry', color:'#5DB7F2',
    shape:{w:1,h:1.42,d:.2}, sizes:[['1.2 กก.',520],['2.5 กก.',990]],
    bits:['fish','leaf','kibble'], nut:{โปรตีน:'34%',ไขมัน:'15%',ไฟเบอร์:'3%',ความชื้น:'9%'}, kcal:3900,
    ing:'ทูน่าสด 42%, ไก่อบแห้ง 14%, สาหร่ายทะเล, ข้าวกล้อง, ทอรีน, น้ำมันปลา, แครนเบอร์รี่, วิตามินและแร่ธาตุ',
    blurb:'โปรตีนสูงตามแบบที่แมวต้องการ เติมทอรีนดูแลหัวใจและดวงตา' },
  { id:'duck', brand:'aap', en:'DUCK & BLUEBERRY', th:'เป็ด & บลูเบอร์รี่', pet:'cat', kind:'dry', color:'#B89BF5',
    shape:{w:1,h:1.42,d:.2}, sizes:[['1.2 กก.',560],['2.5 กก.',1050]],
    bits:['berry','drum','kibble'], nut:{โปรตีน:'33%',ไขมัน:'16%',ไฟเบอร์:'3%',ความชื้น:'9%'}, kcal:3880,
    ing:'เนื้อเป็ดสด 40%, เป็ดอบแห้ง 15%, บลูเบอร์รี่, ฟักทอง, ทอรีน, น้ำมันปลา, วิตามินและแร่ธาตุ',
    blurb:'โปรตีนเดียว (single protein) สำหรับแมวช่างเลือก บลูเบอร์รี่ให้สารต้านอนุมูลอิสระ' },
  { id:'jerky', brand:'muncho', en:'CHICKEN JERKY', th:'ไก่อบแห้ง (ขนม)', pet:'dog', kind:'treat', color:'#F7A24A',
    shape:{w:1,h:1.2,d:.16}, sizes:[['100 ก.',189],['250 ก.',420]],
    bits:['drum','bone'], nut:{โปรตีน:'62%',ไขมัน:'6%',ไฟเบอร์:'1%',ความชื้น:'18%'}, kcal:3200,
    ing:'อกไก่ 100% อบช้าที่อุณหภูมิต่ำ ไม่เติมเกลือ ไม่แต่งกลิ่น',
    blurb:'ขนมส่วนผสมเดียว หักแบ่งเป็นรางวัลชิ้นเล็กได้ง่าย' },
  { id:'mousse', brand:'neko', en:'TUNA MOUSSE', th:'มูสทูน่า (อาหารเปียก)', pet:'cat', kind:'wet', color:'#6FD3CB',
    shape:{w:1,h:1.3,d:.1}, sizes:[['ซอง 70 ก.',45],['กล่อง 12 ซอง',499]],
    bits:['fish','leaf'], nut:{โปรตีน:'12%',ไขมัน:'2%',ไฟเบอร์:'0.5%',ความชื้น:'82%'}, kcal:900,
    ing:'ทูน่า 75%, น้ำซุปปลา, สาหร่าย, ทอรีน, วิตามินอี',
    blurb:'เนื้อมูสเนียน ช่วยให้น้องได้น้ำเพิ่มในแต่ละวัน' },
  { id:'crisps', brand:'muncho', en:'SALMON CRISPS', th:'แซลมอนกรอบ (ขนม)', pet:'cat', kind:'treat', color:'#FF9EC7',
    shape:{w:1,h:1.2,d:.16}, sizes:[['60 ก.',159],['150 ก.',349]],
    bits:['fish','kibble'], nut:{โปรตีน:'40%',ไขมัน:'14%',ไฟเบอร์:'2%',ความชื้น:'8%'}, kcal:3600,
    ing:'แซลมอน 70%, ไก่, มันหวาน, ทอรีน',
    blurb:'ด้านนอกกรอบ ด้านในนุ่ม เขย่าซองแล้วน้องจะวิ่งมาเอง' },
  { id:'beef', brand:'kibbo', en:'BEEF & CARROT', th:'เนื้อวัว & แครอท', pet:'dog', kind:'dry', color:'#E8664A',
    shape:{w:1,h:1.42,d:.2}, sizes:[['2 กก.',720],['8 กก.',2490]],
    bits:['kibble','pumpkin','kibble'], nut:{โปรตีน:'30%',ไขมัน:'18%',ไฟเบอร์:'3%',ความชื้น:'10%'}, kcal:3850,
    ing:'เนื้อวัว 35%, ไก่อบแห้ง 15%, แครอท, ข้าวกล้อง, ข้าวโอ๊ต, น้ำมันปลา, กลูโคซามีน, วิตามินและแร่ธาตุ',
    blurb:'พลังงานสูงสำหรับหมาที่วิ่งเล่นทั้งวัน เติมกลูโคซามีนดูแลข้อต่อ' },
  { id:'puppy', brand:'kibbo', en:'PUPPY CHICKEN & RICE', th:'ลูกหมา ไก่ & ข้าว', pet:'dog', kind:'dry', color:'#F5DC4A',
    shape:{w:1,h:1.42,d:.2}, sizes:[['1 กก.',390],['3 กก.',1050]],
    bits:['drum','kibble'], nut:{โปรตีน:'31%',ไขมัน:'19%',ไฟเบอร์:'2.5%',ความชื้น:'10%'}, kcal:3950,
    ing:'เนื้อไก่สด 38%, ข้าวขาว, ไข่, น้ำมันปลา (DHA), แคลเซียม, วิตามินและแร่ธาตุ',
    blurb:'เม็ดเล็กพิเศษสำหรับลูกหมา 2–12 เดือน มี DHA ช่วยพัฒนาการ' },
  { id:'bonito', brand:'neko', en:'BONITO FLAKES', th:'ปลาโอแห้ง (ขนม)', pet:'cat', kind:'treat', color:'#86A9FF',
    shape:{w:1,h:1.2,d:.16}, sizes:[['30 ก.',129],['80 ก.',299]],
    bits:['fish','fish'], nut:{โปรตีน:'75%',ไขมัน:'3%',ไฟเบอร์:'0.5%',ความชื้น:'15%'}, kcal:3300,
    ing:'ปลาโอ 100% รมควันอ่อนๆ ไม่เติมเกลือ',
    blurb:'โรยบนอาหารเม็ดให้แมวช่างเลือกยอมกินง่ายขึ้น' },
  { id:'senior', brand:'pawlab', en:'SENIOR WHITEFISH', th:'ปลาขาว สูตรสูงวัย', pet:'cat', kind:'dry', color:'#D9B48C',
    shape:{w:1,h:1.42,d:.2}, sizes:[['1.2 กก.',590],['2.5 กก.',1090]],
    bits:['fish','leaf','kibble'], nut:{โปรตีน:'32%',ไขมัน:'11%',ไฟเบอร์:'4%',ความชื้น:'9%'}, kcal:3500,
    ing:'ปลาขาว 38%, ไก่อบแห้ง 14%, ข้าวกล้อง, ทอรีน, แอล-คาร์นิทีน, น้ำมันปลา, วิตามินและแร่ธาตุ',
    blurb:'สำหรับแมว 7 ปีขึ้นไป ไขมันต่ำลง เม็ดนิ่มเคี้ยวง่าย' },
  { id:'dental', brand:'pawlab', en:'DENTAL STICKS', th:'ขนมขัดฟัน', pet:'dog', kind:'treat', color:'#8FDCEB',
    shape:{w:1,h:1.2,d:.16}, sizes:[['7 ชิ้น',149],['28 ชิ้น',490]],
    bits:['bone','leaf'], nut:{โปรตีน:'14%',ไขมัน:'5%',ไฟเบอร์:'3%',ความชื้น:'14%'}, kcal:2900,
    ing:'แป้งมันฝรั่ง, เนื้อไก่, ผักชีฝรั่ง, ชาเขียว, สาหร่าย',
    blurb:'ผิวเป็นร่อง ช่วยขัดคราบบนฟันระหว่างเคี้ยว วันละ 1 ชิ้น' },
];
// Brands carried by the shop (fictional, for the demo)
export const BRANDS = [
  { id:'aap', name:'ALLABOUTPET', th:'แบรนด์ของร้าน อบช้า เนื้อแท้', color:'#FFC23D' },
  { id:'kibbo', name:'KIBBO', th:'อาหารหมาพลังงานสูง', color:'#E8664A' },
  { id:'neko', name:'NEKONOMI', th:'อาหารแมว ปลาทะเลเป็นหลัก', color:'#5DB7F2' },
  { id:'muncho', name:'MUNCHO', th:'ขนมส่วนผสมน้อย', color:'#FF9EC7' },
  { id:'pawlab', name:'PAWPAW LAB', th:'สูตรเฉพาะทาง สูงวัย ดูแลฟัน', color:'#B89BF5' },
];
export const brandOf = p => BRANDS.find(b => b.id === p.brand) || BRANDS[0];
export const brandById = id => BRANDS.find(b => b.id === id);
export const HERO = ['chicken','salmon','lamb','tuna','duck'];
/* ---------- catalogue edits from the back office ----------
   localStorage 'aap-catalog' = { edits: { id: {changed fields} }, added: [new products] }.
   ALL holds every product (also ones taken off sale, so old orders still show); PRODUCTS only what is on sale.
   The arrays and product objects are updated in place, so every module that imported them sees the change. */
export const ALL = [];
const BASE = PRODUCTS.map(p => JSON.parse(JSON.stringify(p))), HERO0 = [...HERO], OBJ = {};
export const DEF = { dry: { shape: { w: 1, h: 1.42, d: .2 }, bits: ['kibble', 'leaf', 'drum'] }, wet: { shape: { w: 1, h: 1.3, d: .1 }, bits: ['fish', 'leaf'] }, treat: { shape: { w: 1, h: 1.2, d: .16 }, bits: ['bone', 'drum'] } };
export const catalog = () => { try { const c = JSON.parse(localStorage.getItem('aap-catalog')); return { edits: c?.edits || {}, added: c?.added || [] }; } catch { return { edits: {}, added: [] }; } };
export const isBase = id => BASE.some(p => p.id === id);
export const baseOf = id => BASE.find(p => p.id === id);
export function applyCatalog(c = catalog()) {
  const list = [...BASE.map(b => ({ ...JSON.parse(JSON.stringify(b)), ...(c.edits[b.id] || {}) })), ...c.added.map(a => ({ ...JSON.parse(JSON.stringify(DEF[a.kind] || DEF.dry)), ...a, _new: true }))];
  /* packs saved on Supabase win over this browser's copy, so every device shows the same 3D pack */
  list.forEach(n => { const cp = CLOUD_PACKS[n.id]; if (cp) { n.pack = cp.pack; if (cp.color) n.color = cp.color; } });
  ALL.length = 0; PRODUCTS.length = 0;
  list.forEach(n => { const o = OBJ[n.id] || (OBJ[n.id] = {}); Object.keys(o).forEach(k => delete o[k]); Object.assign(o, n); ALL.push(o); if (!o.hidden) PRODUCTS.push(o); });
  const hv = HERO0.filter(id => !OBJ[id]?.hidden); HERO.length = 0; HERO.push(...(hv.length ? hv : HERO0));
}
export const CLOUD_PACKS = {};
export function setCloudPacks(rows, replace = true) { if (replace) Object.keys(CLOUD_PACKS).forEach(k => delete CLOUD_PACKS[k]); rows.forEach(r => { if (r.pack) CLOUD_PACKS[r.product_id] = { pack: r.pack, color: r.color }; else delete CLOUD_PACKS[r.product_id]; }); applyCatalog(); }
export function saveCatalog(c) { localStorage.setItem('aap-catalog', JSON.stringify(c)); applyCatalog(c); }
export const byId = id => OBJ[id] || ALL.find(p => p.id === id);
export const PET = { dog:'น้องหมา', cat:'น้องแมว' };
export const KIND = { dry:'อาหารเม็ด', wet:'อาหารเปียก', treat:'ขนม' };
export const baht = n => '฿' + n.toLocaleString('th-TH');
export const SHIP_FREE = 990, SHIP = 50;

// Ingredient stickers: flat shapes, thick black outline
const S = (inner) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><g stroke="#000" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${inner}</g></svg>`;
export const BITS = {
  drum: S('<path d="M30 70c-12-12-6-36 12-46s38-4 42 10-8 30-24 36c-8 3-12 6-16 10" fill="#E8A057"/><path d="M44 80l-14 12m4-26l-14 10" fill="none"/><circle cx="22" cy="84" r="7" fill="#fff"/><circle cx="16" cy="76" r="7" fill="#fff"/><path d="M48 34c8-4 18-2 22 4" fill="none" stroke="#fff" stroke-width="4"/>'),
  fish: S('<path d="M10 50c14-20 44-26 64-10l16-12v44l-16-12C54 76 24 70 10 50z" fill="#FF8E7A"/><circle cx="30" cy="46" r="5" fill="#000" stroke="none"/><path d="M46 38c6 6 6 18 0 24m12-22c4 5 4 15 0 20" fill="none"/>'),
  pumpkin: S('<path d="M50 26c-26 0-38 16-38 34s16 30 38 30 38-12 38-30-12-34-38-34z" fill="#FF9F2E"/><path d="M50 28c-10 10-10 52 0 62m0-62c10 10 10 52 0 62M30 34c-8 14-8 38 2 52m38-52c8 14 8 38-2 52" fill="none"/><path d="M48 26c0-10 4-16 12-18" fill="none" stroke-width="7"/>'),
  potato: S('<path d="M18 62c-8-20 10-44 34-46s40 12 36 30-20 38-42 38c-14 0-24-8-28-22z" fill="#C9673F"/><circle cx="40" cy="40" r="3" fill="#000" stroke="none"/><circle cx="62" cy="56" r="3" fill="#000" stroke="none"/><circle cx="44" cy="66" r="3" fill="#000" stroke="none"/>'),
  pea: S('<path d="M10 70C20 40 50 20 88 22c-6 34-36 56-78 48z" fill="#7BC95A"/><circle cx="34" cy="56" r="9" fill="#B8EC8A"/><circle cx="52" cy="46" r="9" fill="#B8EC8A"/><circle cx="70" cy="36" r="9" fill="#B8EC8A"/>'),
  leaf: S('<path d="M50 92C20 74 16 40 50 8c34 32 30 66 0 84z" fill="#3FAF6E"/><path d="M50 84V30m0 26l-14-12m14 26l16-14" fill="none" stroke="#fff" stroke-width="4"/>'),
  berry: S('<circle cx="36" cy="58" r="20" fill="#5B6CFF"/><circle cx="64" cy="62" r="18" fill="#7A86FF"/><circle cx="52" cy="34" r="16" fill="#4A55E0"/><path d="M48 28l4 6 4-6" fill="none" stroke="#fff" stroke-width="4"/>'),
  kibble: S('<path d="M30 30c4-12 18-12 22-4 4-8 18-8 22 4s-4 18-10 20c6 2 14 8 10 20s-18 12-22 4c-4 8-18 8-22-4s4-18 10-20c-6-2-14-8-10-20z" fill="#B87333"/>'),
  bone: S('<g fill="#fff"><circle cx="24" cy="34" r="12"/><circle cx="24" cy="58" r="12"/><circle cx="76" cy="42" r="12"/><circle cx="76" cy="66" r="12"/><path d="M28 40l46 8v12l-46-8z" stroke="none"/></g><path d="M30 40l44 8M30 52l44 8" fill="none"/>'),
};
export const bitURL = k => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(BITS[k]);

applyCatalog();
