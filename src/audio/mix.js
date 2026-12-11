const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const { resolveWordCue } = require('../timeline/cues');

const run = promisify(execFile);

function cachePath(root, prefix, key, extension) {
  const digest = crypto.createHash('sha256').update(key).digest('hex');
  const directory = path.join(root, 'public', prefix, 'cache');
  fs.mkdirSync(directory, { recursive: true });
  return path.join(directory, `${digest}.${extension}`);
}

async function synthesizeSentence(sentence, options, root) {
  if (sentence.audioFile) {
    const approvedPath = path.resolve(root, sentence.audioFile);
    if (!fs.existsSync(approvedPath)) throw new Error(`Approved audio missing: ${sentence.audioFile}`);
    return approvedPath;
  }
  const provider = options.provider || 'espeak';
  if (provider !== 'espeak') {
    throw new Error(`TTS provider "${provider}" is not installed; use approved audio or configure espeak`);
  }
  const voice = options.language || 'pt-br';
  const file = cachePath(root, 'audio', `${provider}:${voice}:${sentence.text}`, 'wav');
  if (fs.existsSync(file)) return file;
  let lastError;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      await run('espeak', ['-v', voice, '-s', '150', '-w', file, sentence.text], { timeout: 30000 });
      if (fs.existsSync(file) && fs.statSync(file).size > 44) return file;
      throw new Error('TTS output is empty');
    } catch (error) {
      lastError = error;
      await new Promise(resolve => setTimeout(resolve, 150 * (attempt + 1)));
    }
  }
  throw new Error(`TTS failed after 3 attempts: ${lastError.message}`);
}

async function createSoundEffect(type, root) {
  const definitions = {
    pop: { source: 'sine=frequency=880:duration=0.22', filter: 'afade=t=out:st=0.03:d=0.19,volume=0.55' },
    footstep: { source: 'anoisesrc=color=brown:duration=0.18:sample_rate=48000', filter: 'lowpass=f=180,afade=t=out:st=0.02:d=0.16,volume=0.8' },
    whoosh: { source: 'anoisesrc=color=white:duration=0.45:sample_rate=48000', filter: 'highpass=f=650,afade=t=in:st=0:d=0.12,afade=t=out:st=0.2:d=0.25,volume=0.32' },
    victory: { source: 'sine=frequency=523.25:duration=0.8', filter: 'afade=t=in:st=0:d=0.04,afade=t=out:st=0.6:d=0.2,volume=0.35' }
  };
  const definition = definitions[type];
  if (!definition) throw new Error(`Unknown sound effect: ${type}`);
  const file = cachePath(root, 'sfx', type, 'wav');
  if (fs.existsSync(file)) return file;
  await run('ffmpeg', [
    '-y', '-f', 'lavfi', '-i', definition.source,
    '-af', definition.filter, '-ar', '48000', '-ac', '2', file
  ], { timeout: 30000 });
  return file;
}

async function createTimelineMix(config, root, outputPath) {
  const voices = [];
  for (const sentence of config.sentences) {
    voices.push({
      file: await synthesizeSentence(sentence, config.voice || {}, root),
      start: sentence.start,
      volume: 1
    });
  }

  const effects = [];
  for (const shot of config.shots) {
    for (const cue of shot.audioCues || []) {
      effects.push({
        file: await createSoundEffect(cue.sound, root),
        start: resolveWordCue(config, cue),
        volume: cue.sound === 'victory' ? 0.28 : 0.2
      });
    }
  }

  const inputs = ['-y', '-f', 'lavfi', '-i', `anullsrc=r=48000:cl=stereo:d=${config.duration}`];
  const tracks = [];
  let index = 1;
  for (const track of [...voices, ...effects]) {
    inputs.push('-itsoffset', String(track.start), '-i', track.file);
    tracks.push({ index, volume: track.volume });
    index += 1;
  }
  const filters = ['[0:a]volume=0.04[amb]'];
  tracks.forEach((track, i) => filters.push(`[${track.index}:a]volume=${track.volume}[t${i}]`));
  const names = ['[amb]', ...tracks.map((_, i) => `[t${i}]`)].join('');
  filters.push(`${names}amix=inputs=${tracks.length + 1}:duration=longest:normalize=0,atrim=duration=${config.duration},loudnorm=I=-14:LRA=7:TP=-1[mix]`);
  inputs.push(
    '-filter_complex', filters.join(';'),
    '-map', '[mix]',
    '-ar', '48000',
    '-c:a', 'pcm_s16le',
    outputPath
  );
  await run('ffmpeg', inputs, { timeout: 180000, maxBuffer: 1024 * 1024 });
}

module.exports = {
  synthesizeSentence,
  createSoundEffect,
  createTimelineMix
};
