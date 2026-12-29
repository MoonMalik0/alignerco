# ALIGNERCO homepage: the page that straightens itself

A homepage concept for ALIGNERCO with real-time 3D, made with [three.js](https://threejs.org). The $695 price is four crooked "teeth", and a clear aligner drops on and pulls them straight.

The finished page is in `docs/`. Open `docs/index.html` with a double-click, or put it online with GitHub Pages.

## Put it online with GitHub Pages

1. In this repository, open **Settings**, then **Pages**.
2. Under **Branch**, choose `main` and the `/docs` folder, then **Save**.
3. Wait a minute or two and reload. The address appears at the top of that page.

On a free GitHub account, Pages only works for public repositories.

## Change something

You need [Node.js](https://nodejs.org) 20.9 or newer. The first time, run:

    npm install

| To change | Edit | Then run |
|---|---|---|
| Text, prices in the text, links | `src/page/page.html`, `src/page/content.js` | `npm run build` |
| Look and layout | `src/page/page.css` | `npm run build` |
| A photo | replace the file in `src/photos/`, same name | `npm run build` |
| The 3D price | nothing | `npm run price -- '$795'`, `npm run build`, `npm run stills`, `npm run build` |

The price also appears as normal text, so change it there too. `npm run stills` needs Chrome or Edge.

To see your changes, run `npm start` and open http://localhost:4178.

## Folders

- `docs/` the finished page. It is made by `npm run build`, so don't edit it by hand.
- `src/page/` the page: text, layout and behaviour
- `src/scene/` the 3D: `hero.js` (price), `plans.js` (day and night), `tunnel.js` (steps)
- `src/photos/`, `src/fonts/`, `src/stills/` photos, fonts, and pictures shown before the 3D loads
- `build/` the build and check scripts

## Checks

    npm run check widths                 eight screen widths
    npm run check play                   the aligner, the problem words, the questions
    npm run check fallback out.png       without 3D, and with reduced motion
    npm run check speed                  frame rate

## Before it goes live

- Seven links are placeholders. Search `page.html` for `data-link-needed`.
- `page.html` has a `noindex` line that keeps this concept out of search engines. Remove it on the real site.
- Prices and offers are from 29 December 2026. Check them.
- It has not been tested on real phones.

## Credits

- [three.js](https://github.com/mrdoob/three.js), MIT licence
- [Urbanist](https://github.com/coreyhu/Urbanist), Copyright 2021 The Urbanist Project Authors, [SIL Open Font License 1.1](https://scripts.sil.org/OFL)
- The ALIGNERCO name, logo, text and photos belong to ALIGNERCO and are not covered by an open licence. The customer photos show real people: do not reuse them.
- The 3D teeth are an illustration, not a scan or a patient result.
