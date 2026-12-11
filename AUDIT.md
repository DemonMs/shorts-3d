# Environment Audit

## Confirmed

- Linux host reported as Android aarch64.
- Node.js 24.22.3.
- npm 12.2.3.
- Python 3.14.10.
- FFmpeg 9.1.
- FFprobe 9.1.
- Git 2.56.1.
- Three.js 0.187.0.
- Remotion 4.0.549.
- `@remotion/three` 4.0.549.
- Puppeteer 26.1.0.
- Native `@napi-rs/canvas` available.
- eSpeak NG installed locally and available for temporary Brazilian Portuguese narration.
- FFmpeg can encode H.264/AAC.

## Missing

- Chromium/Chrome executable for this Android arm64 environment.
- Puppeteer cannot download Chrome for `android arm64`.
- Dedicated GPU is not assumed.

## Implementation choice

The Coded 3D renderer uses a timestamp-based native Canvas fallback with
Three.js vectors/cameras for deterministic 3D projection and Remotion 4 for
the Journey 3D composition. This preserves actual geometry and animation while
remaining runnable on the audited host.
