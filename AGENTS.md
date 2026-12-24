# popup-anything: notes for AI coding tools

Using the library in an app? Read `llms.txt` (also at `node_modules/popup-anything/llms.txt`).

Working on the library itself:
- `npm test` (vitest + jsdom), `npm run typecheck`, `npm run build` (tsup, ESM, two entries sharing one context chunk), `npm run demo` (Vite demo in `demo/`).
- Source in `src/`: `provider.tsx` (stack + actions), `shell.tsx` (layers, portal, Escape, inert, scroll lock), `behaviour/` (focus, scroll-lock, inert, swipe), `hooks/`, `lightbox/`, `style.css`.
- Popups are headless: never add a header, footer or close button to the shell.
- Everything shares one stack; do not add per-hook stacks.
- After the build, `scripts/copy-css.mjs` re-adds `"use client"` and copies the CSS. Keep it.
- Do not publish to npm; the owner does that.
