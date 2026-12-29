// Sculpts the hero: the four characters of the price as enamel "teeth", and one clear tray that is a true offset of
// all four, the way a real aligner is formed over a row of teeth. Run with `npm run price`; output src/scene/price.bin.
// Units: 1 = height of a capital. x is centred on the word, y = 0 is the baseline.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MeshoptEncoder } from 'meshoptimizer/encoder';
import { MeshoptSimplifier } from 'meshoptimizer/simplifier';
import { outlines } from './outlines.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORD = process.argv[2] || '$695';

// ---- outlines
const src = outlines(path.join(root, 'src/fonts/Urbanist-Black.ttf'), WORD), K = 1 / (0.7 * src.em), GAP = 0.055;   // capitals are 0.7 em
let pen = 0;
const glyphs = src.glyphs.map(({ ch, loops: raw }) => {
  const loops = raw.map(l => ({ hole: l.hole, pts: l.pts.map(p => ({ x: p[0] * K, y: p[1] * K })) }));
  const xs = loops.flatMap(l => l.pts.map(p => p.x)), ys = loops.flatMap(l => l.pts.map(p => p.y));
  const x0 = Math.min(...xs), x1 = Math.max(...xs), at = pen;
  pen += x1 - x0 + GAP;
  return { ch, loops: loops.map(l => ({ hole: l.hole, pts: l.pts.map(p => [p.x - x0 + at, p.y]) })), x0: at, x1: at + x1 - x0, y0: Math.min(...ys), y1: Math.max(...ys) };
});
const width = pen - GAP;
for (const g of glyphs) { g.loops.forEach(l => l.pts.forEach(p => { p[0] -= width / 2; })); g.x0 -= width / 2; g.x1 -= width / 2; }

// ---- 2D distance
const segs = loops => loops.flatMap(l => l.pts.map((p, i) => { const q = l.pts[(i + 1) % l.pts.length]; return [p[0], p[1], q[0], q[1]]; })).filter(s => s[0] !== s[2] || s[1] !== s[3]);
function dist(S, x, y) {
  let best = 1e9;
  for (const [ax, ay, bx, by] of S) { const dx = bx - ax, dy = by - ay; let t = ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy); t = t < 0 ? 0 : t > 1 ? 1 : t; const ex = x - ax - t * dx, ey = y - ay - t * dy; const d = ex * ex + ey * ey; if (d < best) best = d; }
  return Math.sqrt(best);
}
function winding(S, x, y) { let w = 0; for (const [ax, ay, bx, by] of S) if (ay <= y !== by <= y && x < ax + ((y - ay) / (by - ay)) * (bx - ax)) w += by > ay ? 1 : -1; return w; }
function field(S, bounds, h, inside) {
  const [x0, y0, x1, y1] = bounds, nx = Math.ceil((x1 - x0) / h) + 1, ny = Math.ceil((y1 - y0) / h) + 1, v = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = x0 + i * h, y = y0 + j * h; v[j * nx + i] = dist(S, x, y) * (inside(x, y) ? -1 : 1); }
  return { x0, y0, nx, ny, h, v };
}
// Marching squares: the outline where the field equals `level`.
function outline(f, level) {
  const out = [], at = (i, j) => f.v[j * f.nx + i] - level;
  for (let j = 0; j < f.ny - 1; j++) for (let i = 0; i < f.nx - 1; i++) {
    const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], val = c.map(([a, b]) => at(a, b)), cut = [];
    for (let e = 0; e < 4; e++) { const a = val[e], b = val[(e + 1) % 4]; if (a < 0 !== b < 0) { const t = a / (a - b), p = c[e], q = c[(e + 1) % 4]; cut.push([f.x0 + (p[0] + (q[0] - p[0]) * t) * f.h, f.y0 + (p[1] + (q[1] - p[1]) * t) * f.h]); } }
    for (let e = 0; e + 1 < cut.length; e += 2) out.push([...cut[e], ...cut[e + 1]]);
  }
  return out;
}

// ---- surface nets: a smooth mesh of the zero surface of f(x, y, z)
function nets(f2, half, round, grow, hz) {
  const { nx, ny, h, x0, y0, v } = f2, H = half + grow, nz = Math.ceil((2 * (H + 3 * hz)) / hz) + 1, z0 = -((nz - 1) * hz) / 2;
  const r = round + grow;
  const val = (d2, z) => { const a = d2 - grow + r, b = Math.abs(z) - H + r, m = Math.max(a, b); const ax = Math.max(a, 0), bx = Math.max(b, 0); return Math.sqrt(ax * ax + bx * bx) + Math.min(m, 0) - r; };
  const F = new Float32Array(nx * ny * nz);
  for (let l = 0; l < nz; l++) for (let j = 0; j < ny * nx; j++) F[l * nx * ny + j] = val(v[j], z0 + l * hz);
  const id = new Int32Array(nx * ny * nz).fill(-1), pos = [], nor = [], idx = [], sx = 1, sy = nx, sz = nx * ny;
  const corner = [0, sx, sy, sx + sy, sz, sx + sz, sy + sz, sx + sy + sz];
  const edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let l = 0; l < nz - 1; l++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const at = l * sz + j * sy + i; let mask = 0; const c = corner.map((o, n) => { const q = F[at + o]; if (q < 0) mask |= 1 << n; return q; });
    if (mask === 0 || mask === 255) continue;
    let px = 0, py = 0, pz = 0, n = 0;
    for (const [a, b] of edges) if (c[a] < 0 !== c[b] < 0) { const t = c[a] / (c[a] - c[b]); px += (a & 1) + ((b & 1) - (a & 1)) * t; py += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t; pz += ((a >> 2) & 1) + (((b >> 2) & 1) - ((a >> 2) & 1)) * t; n++; }
    px /= n; py /= n; pz /= n;
    const gx = (c[1] + c[3] + c[5] + c[7] - c[0] - c[2] - c[4] - c[6]) / h, gy = (c[2] + c[3] + c[6] + c[7] - c[0] - c[1] - c[4] - c[5]) / h, gz = (c[4] + c[5] + c[6] + c[7] - c[0] - c[1] - c[2] - c[3]) / hz, len = Math.hypot(gx, gy, gz) || 1;
    id[at] = pos.length / 3; pos.push(x0 + (i + px) * h, y0 + (j + py) * h, z0 + (l + pz) * hz); nor.push(gx / len, gy / len, gz / len);
  }
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; flip ? idx.push(a, c, b, b, c, d) : idx.push(a, b, c, c, b, d); };
  for (let l = 1; l < nz - 1; l++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const at = l * sz + j * sy + i, s = F[at] < 0;
    if (s !== F[at + sx] < 0) quad(id[at - sy - sz], id[at - sz], id[at - sy], id[at], !s);
    if (s !== F[at + sy] < 0) quad(id[at - sx - sz], id[at - sz], id[at - sx], id[at], s);
    if (s !== F[at + sz] < 0) quad(id[at - sx - sy], id[at - sy], id[at - sx], id[at], !s);
  }
  // Average the normals once, so the light runs smoothly over the grid.
  const acc = new Float32Array(nor.length); for (let i = 0; i < idx.length; i += 3) for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) for (let c = 0; c < 3; c++) acc[idx[i + a] * 3 + c] += nor[idx[i + b] * 3 + c];
  for (let i = 0; i < acc.length; i += 3) { const L = Math.hypot(acc[i], acc[i + 1], acc[i + 2]) || 1; acc[i] /= L; acc[i + 1] /= L; acc[i + 2] /= L; }
  return { pos, nor: acc, idx };
}

// ---- build
const HALF = 0.2, ROUND = 0.085, h = 0.0125, hz = 0.0125, meshes = [];
for (const g of glyphs) {
  const S = segs(g.loops), pad = 0.05, f = field(S, [g.x0 - pad, g.y0 - pad, g.x1 + pad, g.y1 + pad], h, (x, y) => winding(S, x, y) !== 0);
  meshes.push({ name: g.ch, ...nets(f, HALF, ROUND, 0, hz) });
}
// The tray: outer outlines only, bridged between and across the characters like a formed sheet, then offset outwards.
const outer = segs(glyphs.flatMap(g => g.loops.filter(l => !l.hole))), P = 0.42, B = [-width / 2 - P, Math.min(...glyphs.map(g => g.y0)) - P, width / 2 + P, Math.max(...glyphs.map(g => g.y1)) + P];
const near = field(outer, B, 0.016, (x, y) => winding(outer, x, y) !== 0), REACH = 0.17;
const wide = outline(near, REACH), inside = (x, y) => { const i = Math.min(near.nx - 1, Math.max(0, Math.round((x - near.x0) / near.h))), j = Math.min(near.ny - 1, Math.max(0, Math.round((y - near.y0) / near.h))); return near.v[j * near.nx + i] < REACH; };
const bridged = field(wide, B, 0.016, inside); for (let i = 0; i < bridged.v.length; i++) bridged.v[i] += REACH;   // closing
meshes.push({ name: 'tray', ...nets(bridged, HALF, ROUND, 0.05, 0.016) });

// ---- write: simplified where flat, kept dense where rounded, then packed
await Promise.all([MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const chunks = [], meta = { word: WORD, width, half: HALF, glyphs: glyphs.map(g => ({ ch: g.ch, x: (g.x0 + g.x1) / 2, w: g.x1 - g.x0, y0: g.y0, y1: g.y1 })), scale: 3, parts: [] };
let at = 0; const push = b => { const o = at; chunks.push(Buffer.from(b)); at += b.length; return [o, b.length]; };
for (const m of meshes) {
  const P = Float32Array.from(m.pos), N = Float32Array.from(m.nor);
  const [low] = MeshoptSimplifier.simplifyWithAttributes(Uint32Array.from(m.idx), P, 3, N, 3, [0.35, 0.35, 0.35], null, Math.floor(m.idx.length * (m.name === 'tray' ? 0.16 : 0.14) / 3) * 3, 0.004);
  const [remap, count] = MeshoptEncoder.reorderMesh(low, true, true), p = new Int16Array(count * 4), n = new Int8Array(count * 4);
  for (let i = 0; i < remap.length; i++) { const to = remap[i]; if (to === 0xffffffff) continue; for (let c = 0; c < 3; c++) { p[to * 4 + c] = Math.round((P[i * 3 + c] / meta.scale) * 32767); n[to * 4 + c] = Math.round(N[i * 3 + c] * 127); } }
  meta.parts.push({ name: m.name, count, tris: low.length / 3, pos: push(MeshoptEncoder.encodeGltfBuffer(new Uint8Array(p.buffer), count, 8, 'ATTRIBUTES')), nor: push(MeshoptEncoder.encodeGltfBuffer(new Uint8Array(n.buffer), count, 4, 'ATTRIBUTES')), index: push(MeshoptEncoder.encodeGltfBuffer(new Uint8Array(low.buffer, low.byteOffset, low.byteLength), low.length, 4, 'TRIANGLES')) });
}
fs.writeFileSync(path.join(root, 'src/scene/price.bin'), Buffer.concat(chunks));
fs.writeFileSync(path.join(root, 'src/scene/price.json'), JSON.stringify(meta));
console.log(JSON.stringify({ width: +width.toFixed(3), bytes: at, parts: meta.parts.map(p => [p.name, p.count, p.tris]) }));
