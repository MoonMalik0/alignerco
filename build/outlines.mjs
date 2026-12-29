// Reads glyph outlines straight from a TrueType file. Returns closed loops of points in font units, plus units per em.
import fs from 'node:fs';
export function outlines(file, word, steps = 10) {
  const b = fs.readFileSync(file), tab = {};
  for (let i = 0, n = b.readUInt16BE(4); i < n; i++) { const o = 12 + i * 16; tab[b.toString('latin1', o, o + 4)] = b.readUInt32BE(o + 8); }
  const em = b.readUInt16BE(tab.head + 18), long = b.readInt16BE(tab.head + 50), cmap = tab.cmap;
  const loca = g => tab.glyf + (long ? b.readUInt32BE(tab.loca + g * 4) : b.readUInt16BE(tab.loca + g * 2) * 2);
  let sub; for (let i = 0; i < b.readUInt16BE(cmap + 2); i++) { const o = cmap + b.readUInt32BE(cmap + 8 + i * 8); if (b.readUInt16BE(o) === 4) sub = o; }
  const glyphOf = c => { const n = b.readUInt16BE(sub + 6) / 2; for (let i = 0; i < n; i++) if (b.readUInt16BE(sub + 14 + i * 2) >= c) { const s = b.readUInt16BE(sub + 16 + n * 2 + i * 2); if (s > c) return 0; const d = b.readUInt16BE(sub + 16 + n * 4 + i * 2), at = sub + 16 + n * 6 + i * 2, r = b.readUInt16BE(at); return r === 0 ? (c + d) & 65535 : (b.readUInt16BE(at + r + (c - s) * 2) + d) & 65535; } return 0; };
  function read(g) {
    let p = loca(g); if (loca(g + 1) === p) return []; const n = b.readInt16BE(p); p += 10;
    if (n < 0) { const out = []; let f; do { f = b.readUInt16BE(p); const h = b.readUInt16BE(p + 2); p += 4; let dx, dy; if (f & 1) { dx = b.readInt16BE(p); dy = b.readInt16BE(p + 2); p += 4; } else { dx = b.readInt8(p); dy = b.readInt8(p + 1); p += 2; } let m = [1, 0, 0, 1]; const F = () => { const v = b.readInt16BE(p) / 16384; p += 2; return v; }; if (f & 8) { const s = F(); m = [s, 0, 0, s]; } else if (f & 64) m = [F(), 0, 0, F()]; else if (f & 128) m = [F(), F(), F(), F()]; for (const c of read(h)) out.push(c.map(q => ({ x: q.x * m[0] + q.y * m[2] + dx, y: q.x * m[1] + q.y * m[3] + dy, on: q.on }))); } while (f & 32); return out; }
    const ends = []; for (let i = 0; i < n; i++) { ends.push(b.readUInt16BE(p)); p += 2; } p += 2 + b.readUInt16BE(p);
    const total = ends[n - 1] + 1, fl = []; while (fl.length < total) { const f = b[p++]; fl.push(f); if (f & 8) { let r = b[p++]; while (r--) fl.push(f); } }
    const axis = (sh, same) => { let v = 0; return fl.map(f => { if (f & sh) { const d = b[p++]; v += f & same ? d : -d; } else if (!(f & same)) { v += b.readInt16BE(p); p += 2; } return v; }); };
    const xs = axis(2, 16), ys = axis(4, 32); let s = 0; return ends.map(e => { const c = []; for (let i = s; i <= e; i++) c.push({ x: xs[i], y: ys[i], on: !!(fl[i] & 1) }); s = e + 1; return c; });
  }
  const flat = c => { const q = []; c.forEach((a, i) => { const d = c[(i + 1) % c.length]; q.push(a); if (!a.on && !d.on) q.push({ x: (a.x + d.x) / 2, y: (a.y + d.y) / 2, on: true }); }); while (!q[0].on) q.push(q.shift()); const out = []; for (let i = 0; i < q.length;) { const a = q[i], m = q[(i + 1) % q.length]; out.push([a.x, a.y]); if (m.on) { i++; continue; } const z = q[(i + 2) % q.length]; for (let t = 1; t < steps; t++) { const u = t / steps, w = 1 - u; out.push([w * w * a.x + 2 * u * w * m.x + u * u * z.x, w * w * a.y + 2 * u * w * m.y + u * u * z.y]); } i += 2; } return out; };
  const area = l => l.reduce((s, p, i) => { const q = l[(i + 1) % l.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
  return { em, glyphs: [...word].map(ch => { const loops = read(glyphOf(ch.codePointAt(0))).map(flat), big = loops.reduce((a, l) => Math.abs(area(l)) > Math.abs(area(a)) ? l : a); return { ch, loops: loops.map(pts => ({ pts, hole: Math.sign(area(pts)) !== Math.sign(area(big)) })) }; }) };
}
