const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');

const run = promisify(execFile);

function createCacheKey(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

async function espeakProvider(sentence, options, root) {
  if (sentence.audioFile) {
    const approved = path.resolve(root, sentence.audioFile);
    if (!fs.existsSync(approved)) throw new Error(`Approved audio missing: ${approved}`);
    return approved;
  }
  const provider = options.provider || 'espeak';
  const voice = options.language || 'pt-br';
  const cacheDir = path.join(root, 'public', 'audio', 'cache');
  fs.mkdirSync(cacheDir, { recursive: true });
  const file = path.join(cacheDir, `${createCacheKey(`${provider}:${voice}:${sentence.text}`)}.wav`);
  if (fs.existsSync(file) && fs.statSync(file).size > 44) return file;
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
  throw new Error(`eSpeak TTS failed after 3 attempts: ${lastError?.message || 'unknown error'}`);
}

async function prerecordedProvider(sentence, options, root) {
  if (!sentence.audioFile) throw new Error(`Prerecorded provider requires audioFile for sentence "${sentence.id}"`);
  const file = path.resolve(root, sentence.audioFile);
  if (!fs.existsSync(file)) throw new Error(`Approved prerecorded audio missing: ${file}`);
  return file;
}

const providers = new Map([
  ['espeak', espeakProvider],
  ['prerecorded', prerecordedProvider]
]);

function registerAudioProvider(name, provider) {
  if (!name || typeof provider !== 'function') throw new Error('Invalid audio provider registration');
  providers.set(name, provider);
}

async function synthesizeSentenceAudio(sentence, options, root) {
  if (sentence.audioFile) {
    return prerecordedProvider(sentence, options, root);
  }
  const providerName = options.provider || 'espeak';
  const provider = providers.get(providerName);
  if (!provider) throw new Error(`Unsupported audio provider: ${providerName}`);
  return provider(sentence, options, root);
}

module.exports = { registerAudioProvider, synthesizeSentenceAudio, espeakProvider, prerecordedProvider };
