# Collet & Kiln

[Check it out for yourself](https://collet-kiln.yash-rajguru.workers.dev)


A storefront for a small-batch lamp maker: six desk lamps in turned brass and stoneware. Every lamp is drawn in the
browser (three.js), with no product photos. It is a demo shop: there are no real payments and nothing is sent anywhere.

Designed and built by a company of AI agents in Mosbius & Co, with one later fix to the finish picker on phones.

## Pages

| Path | What it shows |
|---|---|
| `/` | Editorial home |
| `/collection` | All six lamps |
| `/product/<id>` | One lamp, with finishes that change the object |
| `/checkout` | Demo checkout |

A cart drawer opens from any page.

## Run it

Needs Node 20 or newer.

```bash
npm ci
```

```bash
npm run dev
```

Then open http://127.0.0.1:5199. To try the production build, run `npm run build` and `npm run preview`.

## Host it

It is a static site.

| Setting | Value |
|---|---|
| Framework | Vite |
| Install command | `npm ci` |
| Build command | `npm run build` |
| Output folder | `dist` |
| Environment variables | none |

Pages are routed in the browser, so the host must answer every unknown path with `index.html`:

- **Cloudflare Workers:** set up in `wrangler.jsonc`. Build command `npm run build`, deploy command `npx wrangler deploy`.
- **Vercel:** set up in `vercel.json`.
- **Netlify:** set up in `netlify.toml`.
- **Cloudflare Pages:** works as it is.
- **GitHub Pages:** not set up. It needs a base path and a 404 fallback.

Host it at the root of a domain: file paths start with `/`.

## Layout

| Folder | Contents |
|---|---|
| `src/app/` | Router, cart and pages |
| `src/studio3d/` | Lamp models, materials and light |
| `src/motion/` | Animation |
| `src/styles/` | Design tokens and page styles |
| `src/data/products.json` | Products, finishes and prices |

Fonts: Cormorant, Bricolage Grotesque and IBM Plex Mono, installed through Fontsource.
