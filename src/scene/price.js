// Unpacks the sculpted price: one geometry per character, and the tray that fits all of them.
import { BufferAttribute, BufferGeometry } from 'three';
import { MeshoptDecoder } from 'meshoptimizer/decoder';
import meta from './price.json';
import bin from './price.bin';

const read = ([at, len], count, stride, mode) => { const out = new Uint8Array(count * stride); MeshoptDecoder.decodeGltfBuffer(out, count, stride, bin.subarray(at, at + len), mode); return out.buffer; };
export function priceParts() {
  const parts = {};
  for (const p of meta.parts) {
    const P = new Int16Array(read(p.pos, p.count, 8, 'ATTRIBUTES')), N = new Int8Array(read(p.nor, p.count, 4, 'ATTRIBUTES'));
    const pos = new Float32Array(p.count * 3), nor = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) for (let c = 0; c < 3; c++) { pos[i * 3 + c] = (P[i * 4 + c] / 32767) * meta.scale; nor[i * 3 + c] = N[i * 4 + c] / 127; }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(pos, 3)); g.setAttribute('normal', new BufferAttribute(nor, 3));
    g.setIndex(new BufferAttribute(new Uint32Array(read(p.index, p.tris * 3, 4, 'TRIANGLES')), 1));
    parts[p.name] = g;
  }
  return parts;
}
export { meta };
