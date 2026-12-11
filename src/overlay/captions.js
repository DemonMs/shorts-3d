const SAFE_VERTICAL = Object.freeze({ top: 0.08, bottom: 0.9 });

function validateWordTimings(sentence) {
  const errors = [];
  if (!Number.isFinite(sentence.start) || !Number.isFinite(sentence.end) || sentence.start >= sentence.end) {
    errors.push(`Sentence ${sentence.id || sentence.text} has invalid time range`);
  }
  for (const word of sentence.words || []) {
    if (!word.text || !Number.isFinite(word.start) || !Number.isFinite(word.end) || word.start >= word.end) {
      errors.push(`Sentence ${sentence.id || sentence.text} has invalid word timing`);
    } else if (word.start < sentence.start || word.end > sentence.end) {
      errors.push(`Word "${word.text}" falls outside sentence timing`);
    }
  }
  return errors;
}

function captionAtTime(config, time) {
  const sentence = config.sentences.find(item => time >= item.start && time <= item.end);
  if (!sentence) return null;
  const visible = (sentence.words || []).filter(word => word.start <= time);
  return {
    text: visible.map(word => word.text).join(' '),
    activeWord: visible.find(word => time >= word.start && time <= word.end)?.text || null,
    safeVertical: SAFE_VERTICAL
  };
}

module.exports = { SAFE_VERTICAL, validateWordTimings, captionAtTime };
