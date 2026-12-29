// Plans. One aligner floats across the line between day and night, and its plastic changes with the light on each side.
import { Group, PerspectiveCamera, Scene } from 'three';
import { Arch } from './dental.js';
import { clear } from './look.js';
import { Spring } from './move.js';

export function plans(env) {
  const scene = new Scene(); scene.environment = env;
  const camera = new PerspectiveCamera(20, 1, 1, 900), all = new Group(), plastic = clear({ face: 0.16, rim: 0.95, power: 1.35 });
  const arch = new Arch('upper', { tray: plastic }); arch.setPose(new Float32Array(84));
  arch.group.position.set(0, 4, -3); all.add(arch.group); scene.add(all);
  const turn = new Spring(0, 30, 11), lean = new Spring(0, 30, 11); let spin = 0;
  return {
    scene, camera, plastic,
    aim(x, y) { turn.to = x; lean.to = y; },
    scroll(p) { if (Math.abs(p - spin) > 1e-4) { spin = p; return true; } return false; },
    split(a, b, c) { plastic.userData.uniforms.uSplit.value.set(a, b, c); },
    fit(w, h, { fill = 0.8, up = 0 } = {}) { camera.aspect = w / h; const t = Math.tan((camera.fov * Math.PI) / 360), z = Math.max(56 / fill / (2 * t * camera.aspect), 56 / fill / (2 * t)); const y = -up * 2 * t * z; camera.position.set(0, y, z); camera.lookAt(0, y, 0); camera.updateProjectionMatrix(); },
    step(dt) { const live = turn.step(dt) | lean.step(dt); all.rotation.set(0.95 + lean.x * 0.2 - spin * 0.35, turn.x * 0.35 + (spin - 0.5) * 1.5, (spin - 0.5) * -0.35); return !!live; },
  };
}
