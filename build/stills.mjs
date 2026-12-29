// Draws the still pictures from the 3D itself: posters for the page (shown before the 3D is ready, or without it), and clear PNGs for Figma.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url'; import sharp from 'sharp'; import { launch } from './browser.mjs';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), png = path.join(root, 'figma'), web = path.join(root, 'src/stills'); for (const d of [png, web]) fs.mkdirSync(d, { recursive: true });
const JOBS = [['hero-on', 'hero', 1], ['hero-start', 'hero', 0], ['hero-mid', 'hero', 0.62], ['plans', 'plans', 0.56], ['tunnel-1', 'tunnel', 0.17], ['tunnel-2', 'tunnel', 0.5], ['tunnel-3', 'tunnel', 1]];
const b = await launch(); try {
  await Promise.all([[1440, 900, ''], [390, 844, '-m']].map(async ([W, H, tag]) => {
    const p = await (await b.createBrowserContext()).newPage(); p.on('pageerror', e => console.log(e.message));
    await p.setViewport({ width: W, height: H, deviceScaleFactor: 2, isMobile: !!tag, hasTouch: !!tag }); await p.evaluateOnNewDocument(() => { window.__cap = 9e6; }); await p.goto(pathToFileURL(path.join(root, 'docs/index.html')).href); await p.waitForFunction(() => window.__3d?.acts.hero, { timeout: 30000 });
    for (const [name, stage, v] of JOBS) {
      const url = await p.evaluate(async ({ stage, v }) => { const T = window.__3d; T.hold(true); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); document.documentElement.style.scrollBehavior = 'auto'; const el = document.querySelector(stage === 'tunnel' ? '.flight' : `[data-stage=${stage}]`); scrollTo(0, stage === 'hero' ? 0 : el.getBoundingClientRect().top + scrollY); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); T.paint(stage, a => stage === 'hero' ? (a.seat.set(v), a.lookX.set(0), a.lookY.set(0)) : a.scroll(v)); return document.querySelector(`[data-stage=${stage}] canvas`).toDataURL('image/png'); }, { stage, v });
      const buf = Buffer.from(url.split(',')[1], 'base64'); await sharp(buf).png({ compressionLevel: 9, palette: false }).toFile(path.join(png, `${name}${tag}.png`));
      if (['hero-start', 'hero-on', 'plans'].includes(name)) await sharp(buf).resize({ width: tag ? 780 : 1800 }).webp({ quality: 80, alphaQuality: 85 }).toFile(path.join(web, `${name}${tag}.webp`));
    }
  }));
} finally { await b.close(); } console.log(fs.readdirSync(png).map(f => `${f} ${Math.round(fs.statSync(path.join(png, f)).size / 1024)}KB`).join(', '));
