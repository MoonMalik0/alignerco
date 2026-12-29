// The page. Everything reads without this file; it adds the straightening and the 3D.
import { clamp, ease } from '../scene/move.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)'), small = matchMedia('(max-width: 860px)');

// ---- problem words
const words = $$('.word'), cases = $$('.case');
function pick(id) { for (const w of words) w.setAttribute('aria-pressed', w.dataset.id === id); for (const c of cases) c.classList.toggle('on', c.dataset.id === id); }
for (const w of words) { w.addEventListener('click', () => pick(w.dataset.id)); w.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && (e.movementX || e.movementY) && w.getAttribute('aria-pressed') !== 'true') pick(w.dataset.id); }); w.addEventListener('focus', () => { if (w.matches(':focus-visible')) pick(w.dataset.id); }); }

// ---- things that arrive crooked and end straight
const tilts = $$('[data-tilt]').map(el => ({ el, by: +el.dataset.tilt, p: -1 }));
const lines = $$('[data-align]').map(el => {
  const text = el.textContent; el.setAttribute('aria-label', text); el.textContent = '';
  const R = [-13, 9, -7, 15, -10, 6, 12, -15, 8, -6, 11, -9], Y = [0.05, -0.07, 0.09, -0.03, 0.06, -0.09, 0.04]; let n = 0;
  const letters = text.split(' ').flatMap((w, i) => { if (i) el.append(' '); const s = document.createElement('span'); s.className = 'w'; s.setAttribute('aria-hidden', 'true'); el.append(s); return [...w].map(c => { const l = document.createElement('i'); l.textContent = c; s.append(l); return { l, r: R[n % R.length], y: Y[n++ % Y.length] }; }); });
  return { el, letters, p: -1 };
});
function straighten() {
  const H = innerHeight;
  for (const t of tilts) { const r = (t.el.closest('article, figure, a') || t.el).getBoundingClientRect(); const p = calm.matches ? 1 : clamp((H * 1.02 - r.top) / (Math.min(H * 0.62, r.height * 0.5 + H * 0.34))); if (p !== t.p) { t.p = p; t.el.style.transform = p === 1 ? '' : `rotate(${(t.by * (1 - ease(p))).toFixed(3)}deg)`; } }
  for (const t of lines) { const r = t.el.getBoundingClientRect(), p = calm.matches ? 1 : clamp((H * 0.98 - r.top) / (H * 0.62)); if (p !== t.p) { t.p = p; t.letters.forEach((q, i) => { const k = 1 - ease((p * 1.5 - (i / t.letters.length) * 0.5)); q.l.style.transform = k <= 0 ? '' : `translateY(${(q.y * k).toFixed(4)}em) rotate(${(q.r * k).toFixed(3)}deg)`; }); } }
}

// ---- plans: the line between day and night starts crooked
const plansEl = $('.plans'), nightEl = $('.night-bg'), line = { top: 0.5, bottom: 0.5 };
function slant() {
  const r = plansEl.getBoundingClientRect(), H = innerHeight, p = calm.matches ? 1 : ease((H - r.top) / (H * 1.0)), k = 1 - p;
  if (small.matches) { const y = $('.plan.night').offsetTop - 130, d = 90 * k; nightEl.style.clipPath = `polygon(0 ${y + d}px, 100% ${y - d}px, 100% 100%, 0 100%)`; line.y = y; line.d = d; plansEl.style.setProperty('--mid', y + 'px'); }
  else { line.top = 0.5 + 0.01 * k; line.bottom = 0.5 - 0.15 * k; nightEl.style.clipPath = `polygon(${line.top * 100}% 0, 100% 0, 100% 100%, ${line.bottom * 100}% 100%)`; }
}

// ---- treatment steps
const flight = $('.flight'), steps = $$('.flight li'); const WHEN = [[0.05, 0.31], [0.37, 0.63], [0.76, 2]];
function flying() {
  const r = flight.getBoundingClientRect(), p = clamp(-r.top / (r.height - innerHeight));
  if (flight.classList.contains('live')) steps.forEach((s, i) => { const [a, b] = WHEN[i], o = clamp((p - a) / 0.05) * (1 - clamp((p - b) / 0.05)); s.style.opacity = o.toFixed(3); s.style.transform = `scale(${(0.9 + 0.1 * clamp((p - a) / 0.09) + 0.25 * clamp((p - b) / 0.06)).toFixed(4)})`; s.style.visibility = o > 0.01 ? 'visible' : 'hidden'; });
  return p;
}

// ---- mobile order bar
const bar = $('.bar'), heroBtn = $('.hero-foot .btn'), hush = [$('.plans'), $('.last'), $('.foot')]; bar.hidden = false;
function order() { const H = innerHeight, away = heroBtn.getBoundingClientRect().bottom < 0, near = hush.some(e => { const r = e.getBoundingClientRect(); return r.top < H - 40 && r.bottom > 80; }); const on = away && !near; bar.classList.toggle('on', on); bar.inert = !on; }

const burger = $('.burger'); burger.addEventListener('click', () => { const on = burger.getAttribute('aria-expanded') !== 'true'; burger.setAttribute('aria-expanded', on); $('.top').classList.toggle('open', on); });
$('.top nav').addEventListener('click', () => { burger.setAttribute('aria-expanded', 'false'); $('.top').classList.remove('open'); });

let queued = false; const onScroll = () => { queued = false; straighten(); slant(); flying(); order(); };
const ask = () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } };
addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); addEventListener('load', ask); onScroll();

// ---- 3D
// Without 3D, or with motion turned down, the page shows the finished picture: the price already straight.
const finished = () => { $$('.poster.start').forEach(i => { i.src = i.src.replace('hero-start', 'hero-on'); }); };
if (calm.matches) finished();
const OPT = { tunnel: () => ({ count: small.matches ? 11 : 15 }) };
async function three() {
  if (!window.ALIGNERCO3D) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'assets/scene.js'; s.onload = ok; s.onerror = no; document.head.append(s); });
  const engine = await window.ALIGNERCO3D(), acts = {};
  const stages = $$('.stage').map(el => ({ el, name: el.dataset.stage, canvas: $('canvas', el), seen: false, act: null, w: 0, h: 0 }));
  const watch = new IntersectionObserver(es => { for (const e of es) { const s = stages.find(q => q.el === e.target); s.seen = e.isIntersecting; if (s.seen) wake(); } }, { rootMargin: '25% 0px' });
  let last = 0, running = false, hold = false;
  function size(s) { const r = s.el.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt((window.__cap || 3.4e6) / Math.max(1, r.width * r.height))), w = Math.round(r.width * dpr), h = Math.round(r.height * dpr); if (w === s.w && h === s.h) return false; s.w = w; s.h = h; s.act.fit(w, h, FIT[s.name]?.(r)); return true; }
  const FIT = {
    hero: r => { const h1 = $('.hero h1').getBoundingClientRect(), foot = $('.hero-foot').getBoundingClientRect(); return { fill: small.matches ? 0.97 : 0.84, low: (r.bottom - foot.top) / r.height, room: (foot.top - h1.bottom) / r.height }; },
    plans: () => ({ fill: small.matches ? 0.86 : innerWidth < 1181 ? 0.33 : 0.5, up: small.matches ? 0 : 0.07 }),
  };
  const progress = r => clamp((innerHeight - r.top) / (innerHeight + r.height));
  function drive(s) {
    const r = s.el.getBoundingClientRect(), still = calm.matches;
    if (s.name === 'hero') return s.act.scroll(still ? 0 : clamp(-r.top / r.height));
    if (s.name === 'tunnel') return s.act.scroll(still ? 0.97 : flying());
    const moved = s.act.scroll(still ? 0.5 : progress(r)), k = s.w / r.width;
    if (small.matches) { const y = r.height - (line.y - s.el.offsetTop); s.act.split(line.d * 2 / r.width * -1, 1, -(y * k) + line.d * k); }
    else s.act.split(-1, ((line.top - line.bottom) * s.w) / s.h, line.bottom * s.w);
    return moved;
  }
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; let live = false;
    for (const s of stages) { if (!s.seen) continue; if (!s.act) { s.act = acts[s.name] = engine.make(s.name, OPT[s.name]?.()); s.fresh = true; } const a = size(s), b = drive(s), c = s.act.step(dt); if (a || b || c || s.fresh) { engine.draw(s.act, s.canvas, s.w, s.h); if (s.fresh) { s.fresh = false; s.el.classList.add('ready'); if (s.name === 'hero') begin(s.act); } live = true; } }
    if (live && !hold) requestAnimationFrame(frame); else running = false;
  }
  function wake() { if (!running && !hold) { running = true; last = performance.now(); requestAnimationFrame(frame); } }
  for (const s of stages) watch.observe(s.el);
  addEventListener('scroll', wake, { passive: true }); addEventListener('resize', wake);
  addEventListener('pointermove', e => { if (calm.matches || e.pointerType !== 'mouse') return; const x = (e.clientX / innerWidth) * 2 - 1, y = (e.clientY / innerHeight) * 2 - 1; for (const s of stages) if (s.act && s.seen) s.act.aim(x, y); wake(); }, { passive: true });

  // The hero is a toy: pull the aligner off, let go, and it straightens the price again.
  const toy = $('.toy'); let on = false;
  const seat = (act, to) => { on = to === 1; act.seat.to = to; toy.textContent = on ? 'Take the aligner off' : 'Put the aligner on'; wake(); };
  function begin(act) {
    if (calm.matches) act.seat.set(1); else setTimeout(() => seat(act, 1), 750);
    setTimeout(() => { toy.hidden = false; }, 800); toy.addEventListener('click', () => seat(act, on ? 0 : 1));
    const pad = $('.hero .stage'); let from = null;
    pad.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; from = { y: e.clientY, s: act.seat.x }; pad.setPointerCapture(e.pointerId); });
    pad.addEventListener('pointermove', e => { if (!from) return; act.seat.to = clamp(from.s - (from.y - e.clientY) / (pad.clientHeight * 0.42)); wake(); });
    const drop = () => { if (from) { from = null; seat(act, 1); } }; pad.addEventListener('pointerup', drop); pad.addEventListener('pointercancel', drop);
  }
  flight.classList.add('live'); onScroll();
  window.__3d = { acts, stages, engine, hold(v) { hold = v; if (!v) wake(); }, paint(name, set) { const s = stages.find(q => q.name === name); if (!s.act) s.act = acts[name] = engine.make(name, OPT[name]?.()); size(s); drive(s); s.act.step(0); set?.(s.act); s.act.step(0); engine.draw(s.act, s.canvas, s.w, s.h); s.el.classList.add('ready'); } };
}
const go = () => three().catch(e => { console.warn('3D is off:', e?.message); document.documentElement.classList.add('no3d'); finished(); });
if (document.readyState === 'complete') go(); else addEventListener('load', go);
