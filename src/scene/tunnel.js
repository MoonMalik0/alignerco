// Treatment. The camera flies through a series of aligners, each a little straighter than the last, to a finished smile.
import { DirectionalLight, Group, HemisphereLight, MeshPhysicalMaterial, PerspectiveCamera, Scene } from 'three';
import { Arch } from './dental.js';
import { clear, enamel } from './look.js';
import { clamp, ease, Spring } from './move.js';
import { poses } from './poses.js';

export function tunnel(env, { count = 15 } = {}) {
  const GAP = 30, scene = new Scene(); scene.environment = env;
  const camera = new PerspectiveCamera(46, 1, 1, 2000), plastic = clear({ face: 0.08, rim: 0.8, power: 1.6, rough: 0.2 });
  plastic.userData.uniforms.uDepth.value.set(8, 30, 120, 270);
  plastic.userData.uniforms.uPuff.value = 0.25;
  const pose = new Float32Array(84), gates = [];
  for (let i = 0; i < count; i++) {
    const g = new Group(), a = new Arch('upper', { tray: plastic }), k = 1 - ease(i / (count - 2));
    for (let j = 0; j < 84; j++) pose[j] = poses.crowding.upper[j] * k * 1.15;
    a.setPose(pose);
    a.group.rotation.x = Math.PI / 2; a.group.position.y = 1;         // biting edges face the lens: a U, like a smile
    g.add(a.group); g.position.z = -i * GAP; g.userData.roll = k * (i % 2 ? -0.42 : 0.5); g.rotation.z = g.userData.roll;
    g.position.x = Math.sin(i * 1.9) * 7 * k; g.position.y = Math.cos(i * 1.3) * 5 * k; scene.add(g); gates.push(g);
  }
  const END = -(count - 1) * GAP - 104, smile = new Group(), mats = { teeth: enamel(true), base: new MeshPhysicalMaterial({ color: '#4a8ad6', roughness: 0.66, specularIntensity: 0.6, vertexColors: true, envMapIntensity: 0.9 }), tray: clear({ face: 0.05, rim: 0.7, power: 2.2, shine: 0.85 }) }, tint = { teeth: [0.74, 0.8, 0.88], base: [0.35, 0.5, 0.72] };
  const up = new Arch('upper', mats, tint), low = new Arch('lower', mats, tint), zero = new Float32Array(84); up.setPose(zero); low.setPose(zero);
  up.group.rotation.z = Math.PI; up.group.position.y = -0.8; low.group.position.set(0, 0.2, -2.3);
  const key = new DirectionalLight('#ffffff', 2.1); key.position.set(-30, 40, 90); key.target = smile; smile.add(new HemisphereLight('#ffffff', '#b4d2f3', 0.7)); scene.add(key);
  for (const a of [up, low]) { a.tray.renderOrder = 3; smile.add(a.group); } smile.position.set(0, 0, END); scene.add(smile);
  const aimX = new Spring(0, 30, 12), aimY = new Spring(0, 30, 12); let at = -1, narrow = false;
  const API = {
    scene, camera,
    aim(x, y) { aimX.to = x; aimY.to = y; },
    scroll(p) { if (Math.abs(p - at) > 1e-5) { at = p; return true; } return false; },
    fit(w, h) { camera.aspect = w / h; narrow = w < h; camera.fov = narrow ? 58 : 44; camera.updateProjectionMatrix(); },
    step(dt) {
      const live = aimX.step(dt) | aimY.step(dt), p = clamp(at), far = narrow ? 116 : 80;
      const z = 74 + (END + far - 74) * p; camera.position.set(aimX.x * 3, aimY.x * 2 + (1 - p) * 2, z); camera.lookAt(aimX.x * 1.5, aimY.x + 17 * (1 - ease((p - 0.72) / 0.22)) + 6, z - 100);
      camera.rotation.z += Math.sin(p * Math.PI * 1.5) * 0.12 * (1 - p);
      gates.forEach((g, i) => { g.visible = g.position.z < z - 4 && g.position.z > z - 340; g.rotation.z = g.userData.roll * (1 - ease((p * count - i + 5) / 5) * 0.75); });
      smile.visible = END > z - 360; const near = ease((p - 0.8) / 0.2); smile.rotation.set(0.05 + aimY.x * 0.1, aimX.x * 0.28 + (1 - near) * 0.5, 0); smile.scale.setScalar(0.55 + 0.45 * near); smile.position.y = near * -4; key.intensity = 2.1 * near;
      return !!live;
    },
  };
  return API;
}
