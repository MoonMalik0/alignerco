// Light and materials: enamel for the price and the teeth, clear plastic for every aligner.
import {
  BackSide, Color, DoubleSide, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, PlaneGeometry, PMREMGenerator, Scene, SphereGeometry, Vector3, Vector4,
} from 'three';

// A photographer's light tent baked into a reflection map. The dark flags give clear plastic something to draw its edges with.
export function studio(renderer) {
  const scene = new Scene();
  const add = (g, color, power, at) => { const m = new Mesh(g, new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power), side: at ? DoubleSide : BackSide })); if (at) { m.position.set(...at); m.lookAt(0, 0, 0); } scene.add(m); };
  const panel = (w, h, ...r) => add(new PlaneGeometry(w, h), ...r);
  add(new SphereGeometry(50, 32, 16), '#9cc4ee', 0.55);
  panel(40, 18, '#ffffff', 3.6, [-4, 28, 6]);
  panel(5, 34, '#ffffff', 6, [-27, 8, 14]);
  panel(3, 28, '#ffffff', 5, [26, 10, 12]);
  panel(26, 6, '#eef6ff', 3, [2, 9, -28]);
  panel(16, 5, '#ffffff', 2.2, [-5, 17, 26]);
  panel(10, 34, '#062a55', 0.5, [-17, 0, 25]);
  panel(10, 34, '#062a55', 0.5, [18, 0, 25]);
  panel(80, 80, '#1b67be', 0.8, [0, -26, 0]);
  const pmrem = new PMREMGenerator(renderer), map = pmrem.fromScene(scene, 0.01, 0.1, 100).texture;
  scene.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); });
  pmrem.dispose();
  return map;
}

export const enamel = (vertexColors = false) => new MeshPhysicalMaterial({ color: '#fffdf8', roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.08, envMapIntensity: 0.86, vertexColors });

// Clear aligner plastic, drawn as light on top of whatever is behind it.
//   cut     'edge': the cut line comes baked in the model. 'gum': it is drawn here, one scallop per character of the price.
//   uOver   0 = over a dark ground, rims read white. 1 = over a pale ground, rims read blue.
//   uSplit  a line across the picture, in pixels: a*x + b*y + c. Where it is positive the ground is pale.
//   uDepth  fades trays out close to the lens and far away: near start, near end, far start, far end.
export function clear({ cut = 'edge', face = 0.08, rim = 0.75, power = 2.2, shine = 0.95, rough = 0.09, gums = [] } = {}) {
  const m = new MeshPhysicalMaterial({ color: '#ffffff', roughness: rough, ior: 1.46, envMapIntensity: 1, transparent: true, premultipliedAlpha: true, depthWrite: false, side: DoubleSide });
  const u = m.userData.uniforms = { uFade: { value: 1 }, uOver: { value: 0 }, uPuff: { value: 0 }, uSplit: { value: new Vector3() }, uDepth: { value: new Vector4(-1, 0, 1e5, 2e5) }, uClear: { value: new Vector4(face, rim, power, shine) } };
  const gum = cut === 'gum';
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace('void main() {', `${gum ? '' : 'attribute float edge;\n'}uniform float uPuff;\nvarying float vEdge;\nvarying vec3 vAt;\nvoid main() {\n  vAt = position; vEdge = ${gum ? '0.0' : 'edge'};`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n  transformed += normal * uPuff;');
    const scallops = gums.map(g => `d = min(d, ${g.y.toFixed(3)} + ${g.lift.toFixed(3)} * pow(abs(vAt.x - ${g.x.toFixed(3)}) / ${(g.w / 2).toFixed(3)}, 2.0));`).join('\n          ');
    s.fragmentShader = s.fragmentShader
      .replace('void main() {', `varying float vEdge;\nvarying vec3 vAt;\nuniform float uFade, uOver;\nuniform vec3 uSplit;\nuniform vec4 uClear, uDepth;\nfloat gumLine() { float d = 9.0;\n          ${scallops}\n          return d; }\nvoid main() {\n  float cutAt = ${gum ? 'vAt.y - gumLine()' : 'vEdge'};\n  ${gum ? 'float soft = clamp(cutAt / max(fwidth(cutAt), 1e-5) + 0.5, 0.0, 1.0); if (soft <= 0.0) discard;' : 'float soft = 1.0;'}`)
      .replace('#include <opaque_fragment>', `
        float over = uOver;
        if (abs(uSplit.x) + abs(uSplit.y) > 0.0) over = smoothstep(-1.0, 1.0, dot(uSplit, vec3(gl_FragCoord.xy, 1.0)));
        float facing = abs(dot(normalize(vViewPosition), normal));
        float r = pow(1.0 - facing, uClear.z + 0.5 * over);
        float layer = gl_FrontFacing ? 1.0 : 0.5;
        float lip = 1.0 - smoothstep(${gum ? '0.012, 0.03' : '0.05, 0.14'}, cutAt);
        float cover = mix(mix(uClear.x, uClear.y, r), 0.85, lip) * layer;
        vec3 spec = max(outgoingLight - totalDiffuse, vec3(0.0)) * uClear.w * layer;
        float glint = 1.0 - exp(-1.7 * max(spec.r, max(spec.g, spec.b)));
        vec3 body = mix(vec3(0.84, 0.94, 1.0), vec3(0.07, 0.29, 0.72), over);
        float a = cover + glint * (1.0 - cover);
        float z = vViewPosition.z;
        float seen = smoothstep(uDepth.x, uDepth.y, z) * (1.0 - smoothstep(uDepth.z, uDepth.w, z));
        gl_FragColor = vec4(mix(body, vec3(1.0), glint / max(a, 0.0001)), a * uFade * seen * soft);
      `);
  };
  m.customProgramCacheKey = () => 'clear' + cut + gums.length;
  return m;
}
