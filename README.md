# Lumen Grade

Lumen Grade is a browser-first photo grading workspace built with SvelteKit and plain JavaScript. TypeScript is intentionally excluded.

## Run locally

- Node.js 20+
- `npm install`
- `npm run dev`
- `npm run check && npm run build`

The current build includes a live canvas, exposure/contrast/saturation controls, before comparison, procedural looks, RGB histogram, image export, and .cube LUT import/export. The Python reference API is separate from the browser grading path. RAW capture, HDR float pipeline, native sensors, and APK publishing remain future phases and are not represented as completed.
