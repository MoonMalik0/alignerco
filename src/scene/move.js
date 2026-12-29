export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ease = t => { t = clamp(t); return t * t * (3 - 2 * t); };
export class Spring {
  constructor(x, k = 80, c = 16) { this.x = this.to = x; this.v = 0; this.k = k; this.c = c; }
  set(x) { this.x = this.to = x; this.v = 0; }
  step(dt) {
    if (Math.abs(this.v) < 1e-4 && Math.abs(this.to - this.x) < 1e-4) { if (this.x === this.to) return false; this.x = this.to; this.v = 0; return true; }
    for (let left = Math.min(dt, 0.05); left > 0; left -= 0.004) { const h = Math.min(left, 0.004); this.v += ((this.to - this.x) * this.k - this.v * this.c) * h; this.x += this.v * h; }
    return true;
  }
}
