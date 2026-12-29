import * as esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { FAQ, WORDS } from '../src/page/content.js';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), at = (...p) => path.join(root, ...p), out = at('docs'), assets = at('docs/assets');
fs.mkdirSync(assets, { recursive: true }); fs.mkdirSync(at('src/stills'), { recursive: true });
const common = { bundle: true, minify: true, format: 'iife', target: 'es2022', loader: { '.bin': 'binary' }, outdir: assets, logLevel: 'warning' };
await Promise.all([
  esbuild.build({ ...common, entryPoints: { scene: at('src/scene/index.js'), page: at('src/page/page.js') } }),
  esbuild.build({ entryPoints: [at('src/page/page.css')], minify: true, outdir: assets, logLevel: 'warning' }),
  ...fs.readdirSync(at('src/photos')).map(async f => { const to = path.join(assets, f.replace(/\.\w+$/, '.webp')), from = at('src/photos', f); await sharp(from).resize({ width: 1400, withoutEnlargement: true }).webp({ quality: 82 }).toFile(to); }),
  ...fs.readdirSync(at('src/stills')).filter(f => f.endsWith('.webp')).map(f => fs.promises.copyFile(at('src/stills', f), path.join(assets, f))),
  ...['Medium', 'SemiBold', 'Bold', 'ExtraBold'].map(w => fs.promises.copyFile(at(`src/fonts/Urbanist-${w}.ttf`), path.join(assets, `Urbanist-${w}.ttf`))),
]);
const n = v => +v.toFixed(3);
const word = w => { const L = w.split ? `<span class="bite"><i>${w.word}</i><i>${w.word}</i></span>` : [...w.word].map((c, i) => { const [x, y, r, s] = w.letters[i]; return `<i style="--t:translate(${n(x)}em,${n(y)}em) rotate(${r}deg) scale(${s});--i:${i}">${c}</i>`; }).join(''); return `<li><button type="button" class="word ${w.id}" data-id="${w.id}" aria-pressed="${w.id === 'overbite'}" aria-label="${w.word}"><span aria-hidden="true">${L}</span></button></li>`; };
const pair = w => `<figure class="case${w.id === 'overbite' ? ' on' : ''}" data-id="${w.id}"><div class="shot b"><img src="assets/${w.id}-before.webp" alt="${w.who} before treatment" loading="lazy"><span>Before</span></div><div class="shot a"><img src="assets/${w.id}-after.webp" alt="${w.who} after treatment" loading="lazy"><span>After</span></div><figcaption><b>${w.who}</b> ${w.what}</figcaption></figure>`;
const logo = fs.readFileSync(at('src/page/logo.svg'), 'utf8').replace(/<\?xml[^>]*>|<!--[\s\S]*?-->/g, '').replace(/fill="(white|#fff|#ffffff)"/gi, 'fill="currentColor"').replace('<svg', '<svg aria-hidden="true"');
const fill = { logo, words: WORDS.map(word).join('\n'), cases: WORDS.map(pair).join('\n'), faq: FAQ.map(([q, a], i) => `<details${i ? '' : ' open'}><summary>${q}</summary><p>${a}</p></details>`).join('\n') };
fs.writeFileSync(path.join(out, 'index.html'), fs.readFileSync(at('src/page/page.html'), 'utf8').replace(/\{\{(\w+)\}\}/g, (_, k) => fill[k]));
const kb = f => Math.round(fs.statSync(path.join(assets, f)).size / 1024); console.log(`page.js ${kb('page.js')} KB, scene.js ${kb('scene.js')} KB, page.css ${kb('page.css')} KB`);
