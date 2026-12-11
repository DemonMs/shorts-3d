# Rendering

## Coded 3D demo

```bash
npm run render:preview
npm run render:demo
npm run validate
npm run validate:video -- output/journey-preview.mp4 --renderer=remotion-threejs
```

The preview uses a reduced working resolution and writes
`output/preview.mp4`; the full render works at the configured 1080 × 1920
resolution and writes `output/xitos-3d-demo.mp4`.
The renderer writes:

- `output/frames/demo/`
- `output/stills/`
- `output/xitos-3d-demo.mp4`
- `output/demo-contact-sheet.jpg`
- `public/audio/demo-mix.wav` (temporary generated track, ignored by Git)

## Still

```bash
npm run render:still -- 35 output/stills/final.png
```

Render using real Three.js WebGL screenshots through Puppeteer on a supported
host with Chrome/Chromium:

```bash
npm run serve
npm run render:browser
```

In this Android ARM64 environment, Puppeteer cannot obtain Chrome; use
`npm run render:demo` for the deterministic native Canvas projection renderer.

Render the Remotion 3D Journey when a supported Remotion browser is installed:

```bash
npm run remotion:render
```

The full render validates its frames and creates a contact sheet. Run
`npm run validate` after encoding to check the final MP4's codec, duration,
resolution, frame rate, audio codec, integrated loudness, and true peak.

## Output

- 1080 × 1920
- 30 FPS
- H.264
- AAC

The arbitrary-file validator accepts `--file`, `--duration`, `--fps`,
`--renderer`, `--width`, `--height`, `--no-audio`, and `--report=...`.
