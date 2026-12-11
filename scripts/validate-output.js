const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');

const run = promisify(execFile);

function argValue(name, fallback) {
  const index = process.argv.indexOf(name);
  if (index >= 0 && process.argv[index + 1]) return process.argv[index + 1];
  const equal = process.argv.find(arg => arg.startsWith(`${name}=`));
  return equal ? equal.split('=')[1] : fallback;
}

async function main() {
  const fileArg = process.argv.find(arg => arg.startsWith('--file='))?.split('=')[1];
  const file = path.resolve(fileArg || process.argv[2] || 'output/xitos-3d-demo.mp4');
  const expectedDuration = Number(argValue('--duration', argValue('--expected-duration', '36')));
  const width = Number(argValue('--width', '1080'));
  const height = Number(argValue('--height', '1920'));
  const fps = argValue('--fps', '30/1');
  const requireAudio = !process.argv.includes('--no-audio');
  const reportArg = process.argv.find(arg => arg.startsWith('--report='))?.split('=')[1];
  const reportFile = reportArg ? path.resolve(reportArg) : null;
  if (!fs.existsSync(file)) throw new Error(`Missing output: ${file}`);

  const ffprobeVideo = await run('ffprobe', [
    '-v', 'error', '-select_streams', 'v:0',
    '-show_entries', 'stream=codec_name,width,height,r_frame_rate,duration',
    '-of', 'json', file
  ]).then(result => JSON.parse(result.stdout).streams[0]);
  const ffprobeFormat = await run('ffprobe', [
    '-v', 'error', '-show_entries', 'format=duration,size,nb_streams',
    '-of', 'json', file
  ]).then(result => JSON.parse(result.stdout).format);
  const ffprobeAudio = await run('ffprobe', [
    '-v', 'error', '-select_streams', 'a:0',
    '-show_entries', 'stream=codec_name,channels,sample_rate,duration',
    '-of', 'json', file
  ]).then(result => JSON.parse(result.stdout).streams?.[0] || null).catch(() => null);

  const failures = [];
  if (ffprobeVideo.codec_name !== 'h264') failures.push(`video codec is ${ffprobeVideo.codec_name}, not h264`);
  if (ffprobeVideo.width !== width || ffprobeVideo.height !== height) {
    failures.push(`resolution is ${ffprobeVideo.width}x${ffprobeVideo.height}, not ${width}x${height}`);
  }
  if (ffprobeVideo.r_frame_rate !== fps) failures.push(`frame rate is ${ffprobeVideo.r_frame_rate}, not ${fps}`);
  const duration = Number(ffprobeFormat.duration);
  if (!Number.isFinite(duration) || Math.abs(duration - expectedDuration) > 1.0) {
    failures.push(`duration is ${duration}s, expected ${expectedDuration}s within 1s`);
  }
  if (requireAudio && (!ffprobeAudio || ffprobeAudio.codec_name !== 'aac')) {
    failures.push(`AAC audio is missing${ffprobeAudio ? ` (${ffprobeAudio.codec_name})` : ''}`);
  }

  let loudness = null;
  if (requireAudio) {
    const loudnessResult = await run('ffmpeg', [
      '-hide_banner', '-nostats', '-i', file, '-vn',
      '-af', 'loudnorm=I=-14:LRA=7:TP=-1:print_format=json',
      '-f', 'null', '-'
    ], { maxBuffer: 1024 * 1024 });
    const report = loudnessResult.stderr.match(/\{\s*"input_i"[\s\S]*?\}/);
    if (!report) failures.push('FFmpeg did not report loudness statistics');
    else {
      loudness = JSON.parse(report[0]);
      if (!Number.isFinite(Number(loudness.input_i)) || Math.abs(Number(loudness.input_i) + 14) > 1.5) {
        failures.push(`integrated loudness outside target: ${loudness.input_i} LUFS`);
      }
      if (!Number.isFinite(Number(loudness.input_tp)) || Number(loudness.input_tp) > -0.9) {
        failures.push(`true peak outside target: ${loudness.input_tp} dBTP`);
      }
    }
  }

  const decode = await run('ffmpeg', [
    '-v', 'error', '-i', file, '-map', '0:v:0',
    ...(requireAudio && ffprobeAudio ? ['-map', '0:a:0'] : []),
    '-f', 'null', '-'
  ], { timeout: 300000, maxBuffer: 1024 * 1024 }).then(() => null).catch(error => error.stderr || error.message);
  if (decode) failures.push(`complete decoding failed: ${decode.slice(0, 1000)}`);

  const report = {
    file,
    expected: { durationSeconds: expectedDuration, width, height, fps, requireAudio },
    video: ffprobeVideo,
    audio: ffprobeAudio,
    format: ffprobeFormat,
    loudness,
    renderer: argValue('--renderer', 'unspecified'),
    platform: { os: process.platform, arch: process.arch, hostname: os.hostname() },
    passed: failures.length === 0,
    failures
  };
  if (reportFile) {
    fs.mkdirSync(path.dirname(reportFile), { recursive: true });
    fs.writeFileSync(reportFile, JSON.stringify(report, null, 2));
  }
  console.log(JSON.stringify(report, null, 2));
  if (!report.passed) process.exitCode = 1;
}

main().catch(error => {
  console.error(error.stack || error.message);
  process.exit(1);
});
