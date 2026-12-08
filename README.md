# Lumen Grade

Lumen Grade is a browser-first photo grading workspace built with SvelteKit and plain JavaScript. TypeScript is intentionally excluded.

## Run locally

- Node.js 20+
- `npm install`
- `npm run dev`
- `npm run check && npm run build`

## Web deployment

The SvelteKit app is prerendered into the `build/` directory. Vercel serves this static output while the separate Python functions under `api/` remain available.

## Android APK

GitHub Actions builds an Android APK using Capacitor after the web checks pass. The workflow uploads an installable debug-signed APK artifact on each successful run and publishes the APK as a GitHub Release asset for pushes to `main`.

The APK is suitable for direct device testing and installation. It is not a Play Store-signed production release. The download page is available at `/download/apk`.

## Current capabilities

The app includes a live canvas, exposure/contrast/saturation controls, before comparison, procedural looks, RGB waveform/parade scopes, image export, and .cube LUT import/export. RAW capture, native sensors, and hardware-specific camera features still require separately tested native plugins.
