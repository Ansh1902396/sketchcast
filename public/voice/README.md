# Voice recordings

Put recordings in `public/voice/<lessonId>/`, named after the scenes (see `voiceover/<lessonId>/SCRIPT.md`):

```
public/voice/Ep1-WhatIsAHarness/01-title.wav
public/voice/Ep1-WhatIsAHarness/02-model-alone.wav
...
```

or a single continuous take as `full.wav`. Then run `npm run align` and render.
Recordings are git-ignored by default.
