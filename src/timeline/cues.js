function resolveWordCue(config, cue) {
  if (Number.isFinite(cue.at)) return cue.at;
  const sentence = config.sentences.find(item => item.id === cue.sentence);
  const word = sentence?.words.find(item => item.text.toLocaleLowerCase() === String(cue.word || '').toLocaleLowerCase());
  if (!word) throw new Error(`Cue word not found: ${cue.sentence}:${cue.word}`);
  return word.start;
}

function getVisualEvents(config) {
  return config.sentences.flatMap(sentence =>
    sentence.words.flatMap(word => (word.cues || []).map(cue => ({
      ...cue,
      at: word.start,
      sentence: sentence.id,
      word: word.text
    })))
  );
}

function getAllVisualEvents(config) {
  return [
    ...getVisualEvents(config),
    ...config.shots.flatMap(shot => shot.events || [])
  ];
}

function validateCues(config) {
  const errors = [];
  for (const shot of config.shots) {
    for (const cue of shot.audioCues || []) {
      try {
        const time = resolveWordCue(config, cue);
        if (time < 0 || time > config.duration) errors.push(`Cue outside video duration: ${cue.sound}`);
      } catch (error) {
        errors.push(error.message);
      }
    }
  }
  return errors;
}

module.exports = { resolveWordCue, getVisualEvents, getAllVisualEvents, validateCues };
