# Audio

The demo uses a clearly identified temporary Brazilian Portuguese voice
synthesized offline by eSpeak because no approved voice recording is configured.
Each sentence is synthesized and cached independently. If a sentence has an
`audioFile` configured, the engine uses that file without regenerating it.
Failed TTS attempts are retried up to three times. Word ranges are validated
against their sentence; shot audio cues can reference a sentence and word so
the renderer resolves their timing from the same timeline data.

The render uses:

- AAC encoding.
- A target integrated loudness of approximately -14 LUFS.
- True peak no higher than -1 dBTP.

Real voice recordings belong in `public/audio/`.
Set `voice.provider` and `voice.language` in the video configuration. The
implemented local TTS provider is `espeak`; cloud TTS providers are extension
points and are not configured in this repository. A cue can use
`{"sentence":"journey","word":"roteiro","sound":"pop"}`.

For approved sentence recordings, set `audioFile` on each sentence and leave
`voice.approved` as `true`. The engine resolves approved files directly and
never invokes TTS or overwrites the recording. New providers can be registered
through `src/audio/providers.js` with `registerAudioProvider(name, provider)`;
providers receive `(sentence, voiceOptions, repositoryRoot)`.
