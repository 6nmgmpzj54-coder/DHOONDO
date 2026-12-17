# Dhoondu's voice clips

Recorded lines that js/voice.js plays instead of the browser's text-to-speech, so Dhoondu
sounds the same, natural and cute, in every browser and on phones.

- Voice: Kokoro-82M (open source, Apache-2.0), voice `af_heart`, made with kokoro-js in a browser.
- Then `make.sh raw.wav out.mp3`: natural pitch (customers wanted it to sound human), a touch
  slower, lightly warmed with a soft room sound, silence trimmed, loudness evened out, 48 kbps mono MP3.
- To add a line: make the clip, put it here as `<name>.mp3`, add `<name>` to CLIPS in js/voice.js
  and pass `{ clip: "<name>" }` to `Voice.say`. Lines without a clip use the device's own voice.

The speech bubble always shows the exact words; clips for lines with numbers or names say a
general version (for example "found" says "Yay! Look what I found for you!").
