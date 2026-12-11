# Architecture

- `src/core/renderOut.js`: deterministic timestamp renderer.
- `src/scene`: scene construction.
- `src/characters`: procedural character definitions.
- `src/characters/path.js`: timestamp-driven character waypoints.
- `src/objects`: reusable objects.
- `src/camera`: camera systems.
- `src/animation`: animation helpers.
- `src/effects`: effects.
- `src/overlay`: captions and labels.
- `src/audio`: audio mixing.
- `src/timeline`: JSON shot configuration.
- `src/videos`: compositions.
- `remotion`: Journey 3D React composition.
- `scripts`: rendering and quality automation.
- `.github/workflows/production-render.yml`: Ubuntu x64 browser validation.

Renderer boundaries:

- Android ARM64: Canvas and tests only.
- Ubuntu x64: Puppeteer/WebGL and Remotion.
- GitHub Actions: independent Canvas, Puppeteer, and Remotion stages.
