// Hero. Four crooked characters, one clear aligner. As it seats, they straighten.
import { DirectionalLight, Group, Mesh, PerspectiveCamera, PlaneGeometry, Scene, ShadowMaterial } from 'three';
import { clear, enamel } from './look.js';
import { meta, priceParts } from './price.js';
import { ease, Spring } from './move.js';

// How each character starts: [x, y, z, lean, turn, tip], in units of its own height and in degrees.
const CROOKED = [
  [-0.05, 0.03, 0.05, 11, 14, 0],
  [0.03, -0.02, 0.2, -13, -20, -5],
  [0.02, 0.07, -0.12, 9, 24, 4],
  [0.05, -0.01, 0.14, -12, -16, -4],
];
const D = Math.PI / 180;

export function hero(env) {
  const scene = new Scene(); scene.environment = env;
  const camera = new PerspectiveCamera(22, 1, 0.1, 60), all = new Group(), parts = priceParts(), white = enamel();
  scene.add(all);
  const teeth = meta.glyphs.map(g => {
    const pivot = new Group(), mesh = new Mesh(parts[g.ch], white);
    mesh.position.x = -g.x; pivot.position.x = g.x; mesh.castShadow = mesh.receiveShadow = true;
    pivot.add(mesh); all.add(pivot);
    return { g, pivot, nudge: new Spring(0, 140, 11) };
  });
  const plastic = clear({ cut: 'gum', face: 0.1, rim: 0.85, power: 1.9, shine: 1, gums: meta.glyphs.map(g => ({ x: g.x, w: g.w, y: 0.2, lift: 0.15 })) });
  const tray = new Mesh(parts.tray, plastic); tray.renderOrder = 2; all.add(tray);

  const floor = new Mesh(new PlaneGeometry(14, 8), new ShadowMaterial({ color: '#04203f', opacity: 0.38 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -0.06; floor.receiveShadow = true; scene.add(floor);
  const sun = new DirectionalLight('#ffffff', 1.5); sun.position.set(-2.6, 5.2, 3.4); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 9; sun.shadow.blurSamples = 20; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
  Object.assign(sun.shadow.camera, { left: -3.4, right: 3.4, top: 3, bottom: -2.4, near: 1, far: 14 }); scene.add(sun);

  const seat = new Spring(0, 46, 10.5), lookX = new Spring(0, 40, 13), lookY = new Spring(0, 40, 13);
  let scroll = 0;
  return {
    scene, camera, seat, lookX, lookY,
    aim(x, y) { lookX.to = x; lookY.to = y; },
    knock(i, way) { teeth[i].nudge.v += way * 5; },
    scroll(p) { if (Math.abs(p - scroll) > 1e-4) { scroll = p; return true; } return false; },
    // The word fills the width it is given; `room` is the share of the height kept free above it for the tray.
    fit(w, h, { fill = 0.86, low = 0.16, room = 0.7 } = {}) {
      camera.aspect = w / h; const t = Math.tan((camera.fov * D) / 2), wide = (meta.width + 0.3) / fill, z = Math.max(wide / (2 * t * camera.aspect), 1.36 / (2 * t * room));
      const tall = 2 * t * z; camera.position.set(0, tall * (0.5 - low) - 0.21 + z * 0.09, z); camera.userData = { y: camera.position.y, z: camera.position.z, mid: tall * (0.5 - low) - 0.21 };
      camera.updateProjectionMatrix();
    },
    step(dt) {
      let live = seat.step(dt) | lookX.step(dt) | lookY.step(dt);
      const s = seat.x, on = ease((s - 0.42) / 0.58), over = Math.max(0, s - 1);
      teeth.forEach((t, i) => {
        live |= t.nudge.step(dt);
        const c = CROOKED[i], k = 1 - on, p = t.pivot;
        p.position.set(t.g.x + c[0] * k, c[1] * k - over * 0.15, c[2] * k);
        p.rotation.set(c[5] * k * D, c[4] * k * D + t.nudge.x * 0.5, c[3] * k * D + t.nudge.x * 0.28);
      });
      const off = 1 - s;
      tray.position.set(off * 0.1, Math.max(-0.02, off * 1.08), off * 0.1);
      tray.rotation.set(off * 0.42, off * -0.12, off * -0.13);
      all.rotation.set(lookY.x * 0.09 + scroll * 0.5, lookX.x * 0.2, 0);
      const u = camera.userData; camera.position.set(lookX.x * 0.12, u.y + scroll * 0.5, u.z); camera.lookAt(0, u.mid, 0);
      return !!live;
    },
  };
}
