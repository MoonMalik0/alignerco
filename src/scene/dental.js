// Loads the generated dental model and exposes one Arch object per jaw.
// Every tooth is a bone, so the base and the clear tray follow the teeth as they move.

import {
  Bone, BufferAttribute, BufferGeometry, Group, Matrix4, Skeleton, SkinnedMesh,
} from 'three';
import { MeshoptDecoder } from 'meshoptimizer/decoder';
import meta from './model.json';
import bin from './model.bin';

const TEETH = 7;
const FIXED = 14;

function read([at, length], count, stride, mode) {
  const out = new Uint8Array(count * stride);
  MeshoptDecoder.decodeGltfBuffer(out, count, stride, bin.subarray(at, at + length), mode);
  return out;
}

function unpack(part) {
  const p = new Int16Array(read(part.pos, part.count, 8, 'ATTRIBUTES').buffer);
  const n = new Int8Array(read(part.nor, part.count, 4, 'ATTRIBUTES').buffer);
  const index = new Uint32Array(read(part.index, part.tris * 3, 4, 'TRIANGLES').buffer);
  const position = new Float32Array(part.count * 3);
  const normal = new Float32Array(part.count * 3);
  const shade = new Float32Array(part.count);
  for (let i = 0; i < part.count; i++) {
    for (let c = 0; c < 3; c++) {
      position[i * 3 + c] = (p[i * 4 + c] / 32767) * meta.scale;
      normal[i * 3 + c] = n[i * 4 + c] / 127;
    }
    shade[i] = p[i * 4 + 3] / 32767;
  }
  return { count: part.count, position, normal, shade, index };
}

// Baked occlusion becomes a vertex colour: open surfaces stay white, creases take the tint.
function colours(shade, tint, power = 1) {
  const out = new Float32Array(shade.length * 3);
  for (let i = 0; i < shade.length; i++) {
    const s = Math.pow(shade[i], power);
    for (let c = 0; c < 3; c++) out[i * 3 + c] = tint[c] + (1 - tint[c]) * s;
  }
  return out;
}

function geometryOf({ position, normal, index, skinIndex, skinWeight, color, edge }) {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(position, 3));
  g.setAttribute('normal', new BufferAttribute(normal, 3));
  if (color) g.setAttribute('color', new BufferAttribute(color, 3));
  if (edge) g.setAttribute('edge', new BufferAttribute(edge, 1));
  g.setAttribute('skinIndex', new BufferAttribute(skinIndex, 4));
  g.setAttribute('skinWeight', new BufferAttribute(skinWeight, 4, true));
  g.setIndex(new BufferAttribute(index, 1));
  return g;
}

function teethGeometry(part, tint) {
  const half = unpack(part);
  const bone = read(part.bone, part.count, 4, 'ATTRIBUTES');
  const n = half.count;
  const position = new Float32Array(n * 6), normal = new Float32Array(n * 6), shade = new Float32Array(n * 2);
  const skinIndex = new Uint8Array(n * 8), skinWeight = new Uint8Array(n * 8);
  for (let i = 0; i < n; i++) {
    for (let c = 0; c < 3; c++) {
      const s = c === 0 ? -1 : 1;
      position[i * 3 + c] = half.position[i * 3 + c];
      normal[i * 3 + c] = half.normal[i * 3 + c];
      position[(n + i) * 3 + c] = s * half.position[i * 3 + c];
      normal[(n + i) * 3 + c] = s * half.normal[i * 3 + c];
    }
    shade[i] = shade[n + i] = half.shade[i];
    skinIndex[i * 4] = bone[i * 4];
    skinIndex[(n + i) * 4] = bone[i * 4] + TEETH;
    skinWeight[i * 4] = skinWeight[(n + i) * 4] = 255;
  }
  const m = half.index.length, index = new Uint32Array(m * 2);
  index.set(half.index);
  for (let i = 0; i < m; i += 3) {
    index[m + i] = half.index[i] + n;
    index[m + i + 1] = half.index[i + 2] + n;
    index[m + i + 2] = half.index[i + 1] + n;
  }
  return geometryOf({ position, normal, index, skinIndex, skinWeight, color: colours(shade, tint) });
}

function softGeometry(part, tint) {
  const mesh = unpack(part);
  return geometryOf({
    ...mesh,
    // The base stores soft shadow per point; the tray stores the distance to its cut edge.
    color: tint ? colours(mesh.shade, tint) : null,
    edge: tint ? null : mesh.shade,
    skinIndex: read(part.si, part.count, 4, 'ATTRIBUTES'),
    skinWeight: read(part.sw, part.count, 4, 'ATTRIBUTES'),
  });
}

const shared = new Map();
const once = (key, make) => { if (!shared.has(key)) shared.set(key, make()); return shared.get(key); };

const PIVOT = -3; // teeth turn around a point just under the gum line, in mm

export class Arch {
  // Builds only the parts that have a material: { teeth, base, tray }.
  constructor(name, materials, tints = {}) {
    const data = meta.arches[name];
    this.name = name;
    this.group = new Group();
    this.rest = [];
    this.bones = [];
    const inverses = [];
    for (let side = 0; side < 2; side++) for (let i = 0; i < TEETH; i++) {
      const { o, b } = data.rest[i];
      const m = new Matrix4();
      if (side === 0) m.set(b[0][0], b[1][0], b[2][0], o[0], b[0][1], b[1][1], b[2][1], o[1], b[0][2], b[1][2], b[2][2], o[2], 0, 0, 0, 1);
      // Mirrored side: reflect the axes, then flip x so the frame stays right-handed.
      else m.set(b[0][0], -b[1][0], -b[2][0], -o[0], -b[0][1], b[1][1], b[2][1], o[1], -b[0][2], b[1][2], b[2][2], o[2], 0, 0, 0, 1);
      this.rest.push(m);
      inverses.push(m.clone().invert());
      this.bones.push(this.#bone(m));
    }
    this.bones.push(this.#bone(new Matrix4()));
    inverses.push(new Matrix4());
    this.skeleton = new Skeleton(this.bones, inverses);

    if (materials.teeth) this.teeth = this.#mesh(once(name + 'teeth', () => teethGeometry(data.teeth, tints.teeth)), materials.teeth);
    if (materials.base) this.base = this.#mesh(once(name + 'base', () => softGeometry(data.base, tints.base)), materials.base);
    if (materials.tray) this.tray = this.#mesh(once(name + 'tray', () => softGeometry(data.tray, null)), materials.tray);
  }

  #bone(matrix) {
    const bone = new Bone();
    bone.matrixAutoUpdate = false;
    bone.matrix.copy(matrix);
    this.group.add(bone);
    return bone;
  }

  #mesh(geometry, material) {
    const mesh = new SkinnedMesh(geometry, material);
    mesh.bind(this.skeleton, new Matrix4());
    mesh.frustumCulled = false;
    this.group.add(mesh);
    return mesh;
  }

  // offsets: 14 teeth x [distal, up, front, spin, tip, torque], in mm and degrees; zeros mean straight.
  // Teeth 0-6 run back from the midline on +x, 7-13 on -x.
  setPose(offsets) {
    const d = Math.PI / 180, m = Arch.#m, r = Arch.#r;
    for (let i = 0; i < TEETH * 2; i++) {
      const o = i * 6, flip = i >= TEETH ? -1 : 1, bone = this.bones[i];
      m.makeTranslation(offsets[o] * flip, offsets[o + 1] + PIVOT, offsets[o + 2]);
      m.multiply(r.makeRotationY(offsets[o + 3] * d * flip));
      m.multiply(r.makeRotationZ(offsets[o + 4] * d * flip));
      m.multiply(r.makeRotationX(offsets[o + 5] * d));
      m.multiply(r.makeTranslation(0, -PIVOT, 0));
      bone.matrix.multiplyMatrices(this.rest[i], m);
      bone.matrixWorldNeedsUpdate = true;
    }
  }

  static #m = new Matrix4();
  static #r = new Matrix4();
}

export const ready = MeshoptDecoder.ready;
