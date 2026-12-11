const fs = require('node:fs');
const path = require('node:path');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');

const run = promisify(execFile);

async function main() {
  const file = path.resolve(process.argv[2] || 'output/xitos-3d-demo.mp4');
  if (!fs.existsSync(file)) throw new Error(`Missing output: ${file}`);
  const { stdout } = await run('ffprobe', [
    '-v', 'error',
    '-select_streams', 'v:0',
    '-show_entries', 'stream=codec_name,width,height,r_frame_rate,duration',
    '-of', 'json',
    file
  ]);
  const video = JSON.parse(stdout).streams[0];
  const format = await run('ffprobe', [
    '-v', 'error',
    '-show_entries', 'format=duration,size',
    '-of', 'json',
    file
  ]).then(result => JSON.parse(result.stdout).format);
  const audio = await run('ffprobe', [
    '-v', 'error',
    '-select_streams', 'a:0',
    '-show_entries', 'stream=codec_name,channels,sample_rate',
    '-of', 'json',
    file
  ]).then(result => JSON.parse(result.stdout).streams[0]).catch(() => null);
  const loudness = await run('ffmpeg', [
    '-hide_banner', '-i', file, '-vn',
    '-af', 'loudnorm=I=-14:LRA=7:TP=-1:print_format=json',
    '-f', 'null', '-'
  ], { maxBuffer: 1024 * 1024 }).then(result => {
    const report = result.stderr.match(/\{\s*"input_i"[\s\S]*?\}/);
    if (!report) throw new Error('FFmpeg did not report loudness statistics');
    return JSON.parse(report[0]);
  });
  if (video.codec_name !== 'h264') throw new Error(`Incorrect video codec: ${video.codec_name}`);
  if (video.width !== 1080 || video.height !== 1920) throw new Error('Incorrect output resolution');
  if (video.r_frame_rate !== '30/1') throw new Error(`Incorrect FPS: ${video.r_frame_rate}`);
  if (!audio) throw new Error('Missing AAC audio stream');
  if (audio.codec_name !== 'aac') throw new Error(`Incorrect audio codec: ${audio.codec_name}`);
  if (Number(format.duration) < 30 || Number(format.duration) > 45) throw new Error(`Duration outside 30-45s: ${format.duration}`);
  if (Math.abs(Number(loudness.input_i) + 14) > 1.5) throw new Error(`Integrated loudness outside target: ${loudness.input_i} LUFS`);
  if (Number(loudness.input_tp) > -0.9) throw new Error(`True peak above target: ${loudness.input_tp} dBTP`);
  console.log(JSON.stringify({ file, video, audio, loudness, format }, null, 2));
}

main().catch(error => {
  console.error(error.stack || error.message);
  process.exit(1);
});
