# Lumen Grade

A browser-first photo color-grading darkroom built with SvelteKit, pure JavaScript and a deterministic Python reference engine. TypeScript is intentionally excluded.

## Development

- Node.js 20+
- `npm ci`
- `npm run dev`
- `npm run check && npm run build`

The web build is designed for Vercel. The Capacitor target is built by the Android workflow. Native RAW capture and motion controls are capability-gated and report their availability honestly.

## Status

The initial implementation focuses on the live grading canvas, non-destructive controls, curves, computed scopes, `.cube` LUT import/export, local persistence, and a reproducible Android build pipeline. Browser decoding and export support depend on the codecs available in the device browser.
