# Installation

## Requirements

- Node.js 22 or newer.
- npm.
- FFmpeg and FFprobe.
- Optional eSpeak/eSpeak-NG for offline temporary narration.
- Optional Chrome/Chromium on supported Linux x64 runners.
- Optional Remotion browser environment for Journey rendering.

## Install

```bash
npm install
npm test
```

On Termux, install the optional Portuguese voice engine with `pkg install espeak`.

On Ubuntu x64, install browser and render dependencies:

```bash
sudo apt-get install ffmpeg espeak espeak-ng chromium-browser
npx puppeteer browsers install chrome
npm ci
```

## Run

```bash
npm run render:demo
npm run serve
```
