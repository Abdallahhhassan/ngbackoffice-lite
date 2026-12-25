# Free hosting for the demo (Cloudflare Pages)

The demo needs no server: data lives in the visitor's browser. Any static host works; Cloudflare Pages
has a free plan with unlimited bandwidth for static sites.

1. `npm run build` (output in `dist/ngbackoffice-lite`). On Cloudflare, set the build's Node version to 22 or 24
   (environment variable `NODE_VERSION=22`).
2. Create a Cloudflare account and a Pages project. Either connect your Git repository (build command
   `npm run build`, output directory `dist/ngbackoffice-lite`) or upload the folder with
   `npx wrangler pages deploy dist/ngbackoffice-lite`.
3. `public/_redirects` sends every path to `index.html`, so deep links like `/orders/12` work.

If your host can't send every path to `index.html`, or shows the app inside a frame, use
`npm run build:hash` instead: it routes with `#/orders` and uses relative paths (output in
`dist/ngbackoffice-lite-hash`).

Netlify and Vercel work the same way (Netlify reads `_redirects`; on Vercel add a rewrite to `/index.html`).

Check each host's current free-plan limits before you rely on them.
