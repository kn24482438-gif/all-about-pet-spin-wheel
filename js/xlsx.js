/* ---------- tiny .xlsx writer: real Excel workbook (zip, stored) with styled header rows, money/date formats,
   frozen header and column widths. No library. sheets: [{ name, title?, cols: [width], head: [..], rows: [[cell]], foot? }]
   cell: string | number | { v, f: 'money'|'date'|'int'|'pct'|'bold'|'moneyB' } ---------- */
const enc = new TextEncoder();
const xe = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
const colName = i => { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
const STY = { money: 2, date: 3, title: 4, int: 5, pct: 6, moneyB: 7, bold: 8, sub: 9 };
const serial = t => { const d = new Date(t); return (t - d.getTimezoneOffset() * 6e4) / 864e5 + 25569; };

function cellXml(c, r, i, head) {
  const ref = colName(i) + (r + 1);
  if (c == null || c === '') return '';
  if (head) return `<c r="${ref}" t="inlineStr" s="1"><is><t>${xe(c)}</t></is></c>`;
  let v = c, f = null; if (typeof c === 'object') { v = c.v; f = c.f; }
  const s = f ? ` s="${STY[f]}"` : '';
  if (f === 'date') return `<c r="${ref}"${s}><v>${serial(v)}</v></c>`;
  if (typeof v === 'number' && isFinite(v)) return `<c r="${ref}"${s}><v>${v}</v></c>`;
  return `<c r="${ref}" t="inlineStr"${s}><is><t xml:space="preserve">${xe(v)}</t></is></c>`;
}
function sheetXml(sh) {
  const rows = []; let r = 0;
  if (sh.title) { rows.push(`<row r="1"><c r="A1" t="inlineStr" s="4"><is><t>${xe(sh.title)}</t></is></c></row>`); r = 1;
    if (sh.sub) { rows.push(`<row r="2"><c r="A2" t="inlineStr" s="9"><is><t>${xe(sh.sub)}</t></is></c></row>`); r = 2; } r++; }
  const hr = r; rows.push(`<row r="${r + 1}">${sh.head.map((h, i) => cellXml(h, r, i, true)).join('')}</row>`); r++;
  sh.rows.forEach(row => { rows.push(`<row r="${r + 1}">${row.map((c, i) => cellXml(c, r, i)).join('')}</row>`); r++; });
  if (sh.foot) { rows.push(`<row r="${r + 1}">${sh.foot.map((c, i) => cellXml(c, r, i)).join('')}</row>`); r++; }
  const cols = sh.cols ? `<cols>${sh.cols.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols>` : '';
  const last = colName(sh.head.length - 1);
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheetViews><sheetView workbookViewId="0"><pane ySplit="${hr + 1}" topLeftCell="A${hr + 2}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="18"/>${cols}<sheetData>${rows.join('')}</sheetData>${sh.rows.length ? `<autoFilter ref="A${hr + 1}:${last}${hr + 1 + sh.rows.length}"/>` : ''}</worksheet>`;
}
const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="3"><numFmt numFmtId="164" formatCode="&quot;฿&quot;#,##0"/><numFmt numFmtId="165" formatCode="d/m/yyyy h:mm"/><numFmt numFmtId="166" formatCode="0.0%"/></numFmts><fonts count="4"><font><sz val="11"/><name val="Tahoma"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Tahoma"/></font><font><b/><sz val="15"/><name val="Tahoma"/></font><font><b/><sz val="11"/><name val="Tahoma"/></font></fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF000000"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFC23D"/></patternFill></fill></fills><borders count="2"><border/><border><left style="thin"/><right style="thin"/><top style="thin"/><bottom style="thin"/></border></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="10"><xf/><xf fontId="1" fillId="2" borderId="1" applyFont="1" applyFill="1" applyBorder="1"><alignment vertical="center"/></xf><xf numFmtId="164" applyNumberFormat="1"/><xf numFmtId="165" applyNumberFormat="1"/><xf fontId="2" applyFont="1"/><xf numFmtId="1" applyNumberFormat="1"/><xf numFmtId="166" applyNumberFormat="1"/><xf numFmtId="164" fontId="3" fillId="3" borderId="1" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"/><xf fontId="3" fillId="3" borderId="1" applyFont="1" applyFill="1" applyBorder="1"/><xf/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;

/* zip (store, no compression) */
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
function zip(files) {
  const parts = [], cen = []; let off = 0;
  const u16 = (v, a) => a.push(v & 255, (v >> 8) & 255), u32 = (v, a) => a.push(v & 255, (v >> 8) & 255, (v >> 16) & 255, (v >>> 24) & 255);
  for (const [name, str] of files) {
    const nb = enc.encode(name), data = enc.encode(str), crc = crc32(data), h = [];
    u32(0x04034b50, h); u16(20, h); u16(0x0800, h); u16(0, h); u16(0, h); u16(0x21, h); u32(crc, h); u32(data.length, h); u32(data.length, h); u16(nb.length, h); u16(0, h);
    parts.push(new Uint8Array(h), nb, data);
    const c = []; u32(0x02014b50, c); u16(20, c); u16(20, c); u16(0x0800, c); u16(0, c); u16(0, c); u16(0x21, c); u32(crc, c); u32(data.length, c); u32(data.length, c); u16(nb.length, c); u16(0, c); u16(0, c); u16(0, c); u16(0, c); u32(0, c); u32(off, c);
    cen.push(new Uint8Array(c), nb); off += h.length + nb.length + data.length;
  }
  const cs = cen.reduce((a, b) => a + b.length, 0), e = []; u32(0x06054b50, e); u16(0, e); u16(0, e); u16(files.length, e); u16(files.length, e); u32(cs, e); u32(off, e); u16(0, e);
  return new Blob([...parts, ...cen, new Uint8Array(e)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
export function xlsx(sheets) {
  const names = sheets.map((s, i) => xe(s.name.replace(/[\\/?*[\]:]/g, ' ').slice(0, 31) || 'Sheet' + (i + 1)));
  const files = [
    ['[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${names.map((n, i) => `<sheet name="${n}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', STYLES],
    ...sheets.map((s, i) => [`xl/worksheets/sheet${i + 1}.xml`, sheetXml(s)])
  ];
  return zip(files);
}
export function download(blob, name) {
  const a = document.createElement('a'), url = URL.createObjectURL(blob); a.href = url; a.download = name; a.rel = 'noopener';
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
}
