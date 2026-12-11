# Troubleshooting

## Puppeteer cannot download Chrome

Puppeteer cannot download Chrome for Android arm64 in this environment.
The native Canvas fallback remains available and is used for the demo.

Use a supported Linux x64/aarch64 Chrome environment for Puppeteer rendering.

Remotion CLI rendering also requires a supported Chromium build. On Android
arm64 it reports `Unsupported platform: android`; the JSX can still be bundled
with esbuild, while the native Canvas pipeline remains the runnable renderer.

## FFmpeg missing

Install FFmpeg and FFprobe and verify:

```bash
ffmpeg -version
ffprobe -version
```

Set `CHROME_BIN` to an executable Chrome/Chromium path on Ubuntu.
Puppeteer also detects Chrome downloaded with `npx puppeteer browsers install chrome`.
