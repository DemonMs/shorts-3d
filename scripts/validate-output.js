const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');

const run = promisify(execFile);

function option(name, fallback) {
  const equals = process.argv.find(arg => arg.startsWith(`${name}=`));
  if (equals) return equals.slice(name.length + 1);
  const index = process.argv.indexOf(name);
  return index >= 0 && process.argv[index + 1] ? process.argv[index + 1] : fallback;
}

async function main() {
  const positionalFile = process.argv.slice(2).find(arg => !arg.startsWith('--'));
  const file = path.resolve(option('--file', positionalFile || 'output/xitos-3d-demo.mp4'));
  const renderer = option('--renderer', 'unspecified');
  const expectedDuration = Number(option('--duration', option('--expected-duration', '36')));
  const width = Number(option('--width', '1080'));
  const height = Number(option('--height', '1920'));
  const fps = Number(option('--fps', '30'));
  const requireAudio = !process.argv.includes('--no-audio');
  const reportFile = path.resolve(option('--report', `${file}.validation.json`));
  const failures = [];
  let probe = null;
  let loudness = null;
  let decodeError = null;

  if (!fs.existsSync(file)) {
    failures.push(`Missing output file: ${file}`);
  } else if (fs.statSync(file).size <= 0) {
    failures.push(`Output file is empty: ${file}`);
  } else {
    try {
      const { stdout } = await run('ffprobe', [
        '-v', 'error',
        '-count_frames',
        '-show_streams',
        '-show_format',
        '-of', 'json',
        file
      ], { timeout: 60000, maxBuffer: 2 * 1024 * 1024 });
      probe = JSON.parse(stdout);
    } catch (error) {
      failures.push(`FFprobe failed: ${error.stderr || error.message}`);
    }
  }

  const streams = probe?.streams || [];
  const video = streams.find(stream => stream.codec_type === 'video') || null;
  const audio = streams.find(stream => stream.codec_type === 'audio') || null;
  const format = probe?.format || null;
  if (probe && !video) failures.push('No video stream found');
  if (video) {
    if (video.codec_name !== 'h264') failures.push(`Expected H.264 video; got ${video.codec_name}`);
    if (video.width !== width || video.height !== height) {
      failures.push(`Expected ${width}x${height}; got ${video.width}x${video.height}`);
    }
    const nominalFps = Number(video.r_frame_rate?.split('/')[0]) / Number(video.r_frame_rate?.split('/')[1]);
    const averageFps = Number(video.avg_frame_rate?.split('/')[0]) / Number(video.avg_frame_rate?.split('/')[1]);
    if (Math.abs(nominalFps - fps) > 0.001 || Math.abs(averageFps - fps) > 0.001) {
      failures.push(`Expected ${fps} FPS; got avg=${video.avg_frame_rate}, nominal=${video.r_frame_rate}`);
    }
    const frameCount = Number(video.nb_read_frames || video.nb_frames);
    if (!Number.isFinite(frameCount) || Math.abs(frameCount - expectedDuration * fps) > 1) {
      failures.push(`Expected about ${expectedDuration * fps} frames; got ${video.nb_read_frames || video.nb_frames || 'unknown'}`);
    }
  }
  const duration = Number(format?.duration);
  if (!Number.isFinite(duration) || Math.abs(duration - expectedDuration) > 0.1) {
    failures.push(`Expected ${expectedDuration}s duration; got ${format?.duration || 'unknown'}`);
  }
  if (requireAudio && (!audio || audio.codec_name !== 'aac')) {
    failures.push(`Expected a non-empty AAC audio stream; got ${audio?.codec_name || 'no audio stream'}`);
  }
  if (audio) {
    const audioDuration = Number(audio.duration || format?.duration);
    if (!Number.isFinite(audioDuration) || audioDuration <= 0) failures.push('Audio stream is empty');
    if (audio.codec_name !== 'aac' && requireAudio) failures.push(`Expected AAC; got ${audio.codec_name}`);
  }

  if (requireAudio && audio && fs.existsSync(file) && fs.statSync(file).size > 0) {
    try {
      const result = await run('ffmpeg', [
        '-hide_banner', '-nostats', '-i', file, '-vn',
        '-af', 'loudnorm=I=-14:LRA=7:TP=-1:print_format=json',
        '-f', 'null', '-'
      ], { timeout: 300000, maxBuffer: 2 * 1024 * 1024 });
      const match = result.stderr.match(/\{\s*"input_i"[\s\S]*?\}/);
      if (!match) failures.push('FFmpeg did not return loudness measurements');
      else {
        loudness = JSON.parse(match[0]);
        const integrated = Number(loudness.input_i);
        const truePeak = Number(loudness.input_tp);
        if (!Number.isFinite(integrated) || Math.abs(integrated + 14) > 1.5) {
          failures.push(`Integrated loudness outside -14 LUFS target: ${loudness.input_i}`);
        }
        if (!Number.isFinite(truePeak) || truePeak > -1.0) {
          failures.push(`True peak above -1 dBTP: ${loudness.input_tp}`);
        }
      }
    } catch (error) {
      failures.push(`Loudness analysis failed: ${error.stderr || error.message}`);
    }
  }

  if (fs.existsSync(file) && fs.statSync(file).size > 0) {
    try {
      await run('ffmpeg', [
        '-v', 'error', '-i', file, '-map', '0:v:0',
        ...(requireAudio && audio ? ['-map', '0:a:0'] : []),
        '-f', 'null', '-'
      ], { timeout: 300000, maxBuffer: 2 * 1024 * 1024 });
    } catch (error) {
      decodeError = error.stderr || error.message;
      failures.push(`Complete decode failed: ${decodeError}`);
    }
  }

  const report = {
    renderer,
    file,
    fileBytes: fs.existsSync(file) ? fs.statSync(file).size : 0,
    expected: { durationSeconds: expectedDuration, width, height, fps, requireAudio },
    video,
    audio,
    format,
    loudness,
    completeDecode: decodeError === null && Boolean(probe),
    platform: { os: process.platform, arch: process.arch, hostname: os.hostname() },
    passed: failures.length === 0,
    failures
  };
  fs.mkdirSync(path.dirname(reportFile), { recursive: true });
  fs.writeFileSync(reportFile, JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
  if (!report.passed) process.exitCode = 1;
}

main().catch(error => {
  console.error(error.stack || error.message);
  process.exitCode = 1;
});
