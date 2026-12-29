// One renderer draws every 3D stage and hands each picture to that stage's own canvas, so the 3D scrolls with the page.
import { NeutralToneMapping, VSMShadowMap, WebGLRenderer } from 'three';
import { MeshoptDecoder } from 'meshoptimizer/decoder';
import { studio } from './look.js';
import { hero } from './hero.js';
import { plans } from './plans.js';
import { tunnel } from './tunnel.js';

const MAKE = { hero, plans, tunnel };
export async function start() {
  await MeshoptDecoder.ready;
  const gl = new WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true });
  gl.setClearColor(0, 0); gl.toneMapping = NeutralToneMapping; gl.toneMappingExposure = 1.02; gl.shadowMap.enabled = true; gl.shadowMap.type = VSMShadowMap;
  const env = studio(gl); let W = 0, H = 0;
  return {
    make: (name, options) => MAKE[name](env, options),
    draw(act, canvas, w, h) {
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      if (w > W || h > H) { W = Math.max(W, w); H = Math.max(H, h); gl.setSize(W, H, false); }
      gl.setViewport(0, 0, w, h); gl.setScissor(0, 0, w, h); gl.setScissorTest(true); gl.clear(); gl.render(act.scene, act.camera);
      const g = canvas.getContext('2d'); g.clearRect(0, 0, w, h); g.drawImage(gl.domElement, 0, H - h, w, h, 0, 0, w, h);
    },
  };
}
window.ALIGNERCO3D = start;
