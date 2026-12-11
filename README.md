# Shorts 3D Production Engine

Reusable engine for producing vertical 3D-coded Shorts and low-poly 3D journeys.

## Commands

```bash
npm install
npm test
npm run render:preview
npm run render:demo
npm run remotion:studio
npm run remotion:render
npm run validate:video -- output/xitos-3d-demo-puppeteer.mp4 --renderer=puppeteer-threejs-webgl
```

The preview renders at reduced working resolution to `output/preview.mp4`.
The full demo produces `output/xitos-3d-demo.mp4` at 1080 × 1920.

## Modes

- Coded 3D: deterministic timestamp-based Canvas/Three.js frame projection.
- Journey 3D: Remotion 4 composition with React and `@remotion/three`.

Puppeteer is included, but Android ARM64 is not an officially downloadable
Puppeteer/Chrome platform. The environment therefore uses the native Canvas
deterministic fallback. Remotion remains available for Linux x64 runners.

The demo speech uses local Brazilian Portuguese eSpeak output (temporary,
not an approved voice recording); sentence-level files are cached by content.

## Rendering environments

- Android ARM64: tests and the deterministic Canvas renderer.
- Ubuntu x64: Puppeteer/Three.js WebGL and Remotion browser rendering.
- GitHub Actions: `.github/workflows/production-render.yml`, manually dispatched
  or triggered for renderer, timeline, audio, and Remotion changes.
