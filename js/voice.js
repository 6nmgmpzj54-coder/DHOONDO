// Dhoondo's voice: cartoon sound effects (made with Web Audio, no sound files),
// recorded voice clips (audio/voice/) and, for anything else, the browser's built-in text-to-speech. Browsers only allow sound
// after the person taps or types, so nothing plays until then.
// While Dhoondo talks, <body> gets the class "dh-talking" and the mouth moves (style.css).
"use strict";

const Voice = (() => {
  const KEY = "dhoondo-sound";
  let muted = false;
  // Sound is always on when the app opens (the person asked for this). Muting lasts only until the
  // app is closed, so it is kept in sessionStorage, not localStorage. Old saved "off" settings are cleared.
  try { localStorage.removeItem(KEY); muted = sessionStorage.getItem(KEY) === "off"; } catch (e) { /* storage blocked */ }
  let ctx = null, unlocked = false, spoke = false, talkTimer, bubbleTimer;
  const synth = "speechSynthesis" in window ? window.speechSynthesis : null;

  // Pick a clear English voice. Chrome loads its voice list a moment after the page.
  let voice = null, natural = false;
  function pickVoice() {
    if (!synth) return;
    const vs = synth.getVoices(); if (!vs.length) return;
    const en = vs.filter(v => /^en/i.test(v.lang));
    // A cute, natural (not robotic) voice. Best is Microsoft Edge's child voice "Ana", then other
    // natural-sounding online voices, then the clearest built-in ones. Robotic voices come last.
    const cute = [/\bAna\b.*(Natural|Online)/i, /\bAna\b/i, /(Aria|Jenny|Emma|Ava|Michelle|Sonia|Libby|Neerja).*(Natural|Online)/i, /(Natural|Online)/i,
      /Google US English/i, /Google UK English Female/i, /Samantha|Karen|Tessa|Moira|Fiona|Veena/i, /Junior/i, /Zira/i, /female/i];
    voice = cute.map(r => en.find(v => r.test(v.name))).find(Boolean) || en.find(v => /en-(IN|GB|US)/i.test(v.lang)) || en[0] || vs[0];
    natural = !!voice && /Natural|Online|Google|Samantha|Karen|Tessa|Moira|Fiona|Veena/i.test(voice.name);
  }
  if (synth) { pickVoice(); synth.addEventListener?.("voiceschanged", pickVoice); }

  function audio() {
    if (!ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; ctx = new AC(); }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }
  // One note: oscillator type, start and end pitch, start time, length, volume.
  function tone(type, f1, f2, at, len, vol = 0.18) {
    const c = audio(); if (!c) return;
    const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f1, t);
    if (f2 !== f1) o.frequency.exponentialRampToValueAtTime(f2, t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + len + 0.05);
  }
  const SOUNDS = {
    boing() { tone("sine", 180, 620, 0, 0.12, 0.22); tone("sine", 620, 300, 0.12, 0.22, 0.18); },
    pop() { tone("sine", 500, 1300, 0, 0.08, 0.2); },
    jingle() { [784, 988, 1175, 1568, 2093].forEach((f, i) => tone("triangle", f, f, i * 0.07, i === 4 ? 0.45 : 0.12, 0.13)); },
    hello() { tone("triangle", 520, 520, 0, 0.1); tone("triangle", 780, 780, 0.11, 0.16); },
    tada() { [523, 659, 784, 1047].forEach((f, i) => tone("triangle", f, f, i * 0.09, i === 3 ? 0.5 : 0.14, 0.16)); },
    found() { [880, 1175, 1568].forEach((f, i) => tone("sine", f, f, i * 0.07, 0.18, 0.12)); },
    cart() { tone("square", 1320, 1320, 0, 0.08, 0.07); tone("square", 1760, 1760, 0.09, 0.3, 0.07); tone("sine", 2640, 2640, 0.09, 0.4, 0.06); },
    sad() { [[392, 370], [370, 349], [349, 262]].forEach(([a, b], i) => tone("sawtooth", a, b, i * 0.32, i === 2 ? 0.7 : 0.3, 0.07)); },
    babble(n = 6) { for (let i = 0; i < n; i++) { const f = 380 + Math.random() * 360; tone("square", f, f * (Math.random() > .5 ? 1.3 : 0.8), i * 0.11, 0.08, 0.05); } },
  };

  // Background music: soft, original tunes made in code (not copied from any show), looping gently.
  // The person can turn music on or off and pick a melody on the Profile page. Music gets quieter
  // while Dhoondo talks, stops when everything is muted and pauses when the tab is hidden.
  // Each melody: notes as MIDI numbers (0 = rest), one per step; a bass note starts every bar.
  const MELODIES = [
    { name: "Music box", step: 0.3, bar: 8, lead: "sine", len: 0.9, up: 12, sparkle: true,
      tune: [64, 67, 69, 67, 64, 62, 60, 62, 64, 67, 69, 72, 69, 67, 64, 67, 62, 64, 67, 64, 62, 60, 62, 64, 60, 62, 64, 67, 64, 62, 60, 0],
      bass: [48, 45, 41, 43] },
    { name: "Happy bounce", step: 0.18, bar: 8, lead: "triangle", len: 0.2, up: 0,
      tune: [72, 0, 76, 79, 76, 0, 72, 74, 76, 0, 74, 72, 67, 0, 69, 72, 72, 0, 76, 79, 81, 79, 76, 0, 74, 0, 72, 69, 72, 0, 0, 0],
      bass: [48, 45, 41, 43] },
    { name: "Sleepy lullaby", step: 0.42, bar: 6, lead: "sine", len: 1.3, up: 12,
      tune: [67, 0, 64, 67, 0, 64, 69, 0, 67, 64, 0, 62, 60, 0, 62, 64, 0, 67, 62, 0, 0, 0, 0, 0],
      bass: [48, 45, 41, 43] },
    { name: "Desi flute", step: 0.32, bar: 8, lead: "sine", len: 0.6, up: 12, vibrato: true, drum: true,
      tune: [60, 61, 64, 65, 67, 0, 65, 64, 61, 64, 65, 67, 68, 67, 65, 0, 67, 68, 71, 72, 71, 68, 67, 0, 65, 64, 61, 60, 0, 0, 0, 0],
      bass: [48, 48, 41, 48] },
  ];
  const MUSIC_VOL = 0.05;
  let musicPref = true, melody = 0;
  try { musicPref = localStorage.getItem("dhoondo-music") !== "off"; melody = Math.min(MELODIES.length - 1, +localStorage.getItem("dhoondo-melody") || 0); } catch (e) { /* storage blocked */ }
  let musicGain = null, musicTimer = null, nextAt = 0, stepNo = 0;
  function note(midi, at, len, vol, type, vib) {
    const c = ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.value = 440 * Math.pow(2, (midi - 69) / 12);
    if (vib) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 5.5; lg.gain.value = o.frequency.value * 0.012; l.connect(lg).connect(o.frequency); l.start(at); l.stop(at + len + 0.05); }
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    o.connect(g).connect(musicGain); o.start(at); o.stop(at + len + 0.05);
  }
  function thump(at) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(150, at); o.frequency.exponentialRampToValueAtTime(60, at + 0.15);
    g.gain.setValueAtTime(0.4, at); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.2);
    o.connect(g).connect(musicGain); o.start(at); o.stop(at + 0.25);
  }
  function startMusic() {
    if (muted || !musicPref || !unlocked || musicTimer || document.hidden) return;
    const c = audio(); if (!c) return;
    musicGain = c.createGain(); musicGain.connect(c.destination);
    musicGain.gain.setValueAtTime(0.0001, c.currentTime); musicGain.gain.exponentialRampToValueAtTime(MUSIC_VOL, c.currentTime + 1.5);
    nextAt = c.currentTime + 0.1; stepNo = 0;
    const m = MELODIES[melody];
    musicTimer = setInterval(() => {
      while (nextAt < ctx.currentTime + 0.6) {
        const i = stepNo % m.tune.length, n = m.tune[i], bar = Math.floor(i / m.bar) % m.bass.length;
        if (n) { note(n + m.up, nextAt, m.len, 0.5, m.lead, m.vibrato); if (m.sparkle) note(n + 24, nextAt, 0.25, 0.08, "triangle"); }
        if (i % m.bar === 0) note(m.bass[bar], nextAt, m.step * (m.bar - 1), 0.35, "triangle");
        if (i % m.bar === m.bar / 2) note(m.bass[bar] + 7, nextAt, m.step * (m.bar / 2 - 1), 0.2, "sine");
        if (m.drum && i % 4 === 0) thump(nextAt);
        if (m.drum && i % 4 === 3) note(84, nextAt, 0.05, 0.05, "triangle");
        nextAt += m.step; stepNo++;
      }
    }, 150);
  }
  function stopMusic() {
    clearInterval(musicTimer); musicTimer = null;
    if (musicGain && ctx) { const g = musicGain; g.gain.cancelScheduledValues(ctx.currentTime); g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.15); setTimeout(() => g.disconnect(), 1500); musicGain = null; }
  }
  function duck(on) {
    if (!musicGain || !ctx || !musicTimer) return;
    musicGain.gain.cancelScheduledValues(ctx.currentTime);
    musicGain.gain.setTargetAtTime(on ? MUSIC_VOL * 0.3 : MUSIC_VOL, ctx.currentTime, on ? 0.1 : 0.6);
  }
  function setMusic(on) {
    musicPref = on;
    try { localStorage.setItem("dhoondo-music", on ? "on" : "off"); } catch (e) { /* ignore */ }
    on ? startMusic() : stopMusic();
  }
  // Picking a melody also turns the music on, so you hear it straight away.
  function setMelody(i) {
    melody = Math.max(0, Math.min(MELODIES.length - 1, i));
    try { localStorage.setItem("dhoondo-melody", String(melody)); } catch (e) { /* ignore */ }
    stopMusic(); setMusic(true);
  }
  document.addEventListener("visibilitychange", () => document.hidden ? stopMusic() : startMusic());

  // Recorded clips for Dhoondu's lines, in audio/voice/<name>.mp3, so Dhoondu sounds the same,
  // natural and cute, in every browser and on phones. Made with Kokoro (a free, open-source voice,
  // Apache-2.0), kept at its natural pitch (warmed up a little). The speech bubble still shows the exact words
  // (with numbers and names); lines without a clip use the device's own voice instead.
  const CLIPS = ["dhoondo", "hi", "talk-again", "cart", "look-cart", "photo", "on-model", "installed", "found", "related", "not-here", "notfound", "look",
    "sale-khaadi", "sale-limelight", "sale-outfitters", "sale-sapphire", "sale-stylo", "sale-breakout",
    ..."abcdefghijklmnopqrstuvwxyz".split("").map(c => "letter-" + c)];
  const PRELOAD = ["dhoondo", "hi", "cart", "found", "related", "notfound"];
  const clipData = {};
  function loadClip(name) {
    if (!clipData[name]) clipData[name] = fetch(`audio/voice/${name}.mp3?v=2`).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
      .then(b => new Promise((ok, no) => audio().decodeAudioData(b, ok, no)));
    return clipData[name];
  }
  function preloadClips() { if (audio()) PRELOAD.forEach(n => loadClip(n).catch(() => {})); }
  let clipQueue = Promise.resolve(), clipSrc = null, clipGen = 0;
  function playClip(name, done, queue, fallback) {
    const gen = queue ? clipGen : ++clipGen;
    if (!queue && clipSrc) { try { clipSrc.stop(); } catch (e) { /* already stopped */ } clipQueue = Promise.resolve(); }
    const run = () => loadClip(name).then(buf => new Promise(finish => {
      if (gen !== clipGen || muted) { finish(); return; }
      const src = ctx.createBufferSource(), g = ctx.createGain();
      src.buffer = buf; g.gain.value = 1; src.connect(g).connect(ctx.destination);
      clipSrc = src; talking(true);
      src.onended = () => { if (clipSrc === src) { clipSrc = null; talking(false); } finish(); };
      src.start();
    })).then(done, () => { if (gen === clipGen && !muted && fallback) fallback(); else done(); });
    clipQueue = clipQueue.then(run);
  }

  function talking(on, ms) {
    duck(on);
    clearTimeout(talkTimer);
    document.body.classList.toggle("dh-talking", on);
    if (on && ms) talkTimer = setTimeout(() => talking(false), ms);
  }
  // Show what Dhoondo says in a speech bubble next to the corner character.
  function bubble(text) {
    const b = document.getElementById("buddy-say"); if (!b) return;
    b.textContent = text; b.hidden = false;
    b.classList.remove("show"); void b.offsetWidth; b.classList.add("show");
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => { b.classList.remove("show"); b.hidden = true; }, Math.max(3500, text.length * 75));
  }

  function sfx(name, arg) { if (muted || !unlocked) return; try { SOUNDS[name] && SOUNDS[name](arg); } catch (e) { /* audio not available */ } }

  // opts.bubble: false when the words are already on screen (e.g. the sale pop-up).
  // opts.onend: called once when Dhoondo has finished saying it (or straight after showing it, when there's no sound).
  function say(text, opts = {}) {
    spoke = true;
    let doneOnce = false;
    const done = () => { if (!doneOnce) { doneOnce = true; if (opts.onend) opts.onend(); } };
    if (opts.bubble !== false) bubble(text);
    if (muted || !unlocked) { setTimeout(done, 600); return; }
    if (opts.clip && audio() && CLIPS.includes(opts.clip)) { if (synth) synth.cancel(); playClip(opts.clip, done, opts.queue, () => speak(text, opts, done)); return; }
    speak(text, opts, done);
  }
  // The device's own voice, for lines without a recording (or if a recording can't load).
  function speak(text, opts, done) {
    if (!opts.queue && clipSrc) { try { clipSrc.stop(); } catch (e) { /* ignore */ } }
    if (!synth) { sfx("babble", Math.min(12, Math.ceil(text.length / 8))); talking(true, Math.min(1400, text.length * 60)); setTimeout(done, 1500); return; }
    if (!opts.queue) synth.cancel();
    // Spell "dhoondo" the way it sounds, so the voice says it right.
    const u = new SpeechSynthesisUtterance(text.replace(/\bdhoondo\b/gi, "dhoon-doe").replace(/\bdhoondu\b/gi, "dhoon-doo"));
    if (voice) u.voice = voice;
    u.lang = voice ? voice.lang : "en-GB";
    // A gentle lift keeps natural voices sweet and childlike without sounding like a chipmunk or a robot.
    u.pitch = natural ? 1.35 : 1.6; u.rate = opts.rate || 1.05; u.volume = 1;
    u.onstart = () => talking(true);
    u.onend = () => { talking(false); done(); };
    u.onerror = ev => { talking(false); if (ev && ev.error === "not-allowed") retry = { text, opts }; done(); };
    // Some browsers never fire onend: stop the mouth after a safe guess.
    talking(true, 1500 + text.length * 90);
    setTimeout(done, 2500 + text.length * 110);
    if (synth.paused) synth.resume();
    synth.speak(u);
  }

  // Some browsers let a site play sound straight away (for example a site you visit often).
  // Returns true if this one does, so Dhoondo can talk as soon as the app opens.
  // Talking (speech) needs a tap on this page in every browser, even where music may autoplay,
  // so this is only true after the person has already tapped or typed on this page.
  function tryAutoplay() {
    if (unlocked) return true;
    const tapped = navigator.userActivation && navigator.userActivation.hasBeenActive;
    try { const c = audio(); if (tapped && c && c.state === "running") { unlocked = true; startMusic(); preloadClips(); return true; } } catch (e) { /* no audio */ }
    return false;
  }

  function stop() { if (synth) synth.cancel(); clipGen++; if (clipSrc) { try { clipSrc.stop(); } catch (e) { /* ignore */ } clipSrc = null; } talking(false); }

  function setMuted(m) {
    muted = m;
    try { sessionStorage.setItem(KEY, m ? "off" : "on"); } catch (e) { /* ignore */ }
    if (m) { stop(); stopMusic(); } else startMusic();
    paintButton();
    if (typeof Voice.onChange === "function") Voice.onChange();
  }
  function paintButton() {
    const btn = document.getElementById("buddy-mute"); if (!btn) return;
    btn.setAttribute("aria-pressed", String(muted));
    btn.setAttribute("aria-label", muted ? "Turn Dhoondu's voice and music on" : "Mute Dhoondu and the music");
    btn.title = muted ? "Sound off: tap to hear Dhoondu and the music" : "Sound on: tap to mute Dhoondu and the music";
    btn.innerHTML = muted
      ? `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 9l5 6M22 9l-5 6"/></svg>`
      : `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>`;
  }

  // The first tap or key press anywhere unlocks sound, and Dhoondo says hello.
  // If that same tap makes Dhoondo say something else (like a sale), Dhoondo says that instead.
  // Phones only count the END of a tap (touchend / click) as permission for sound, so we listen
  // for those, not the start of the touch. Every tap also wakes the sound up again if the phone paused it
  // (for example after switching apps), and retries a line the browser refused to say.
  let retry = null;
  function wake() {
    if (ctx && ctx.state !== "running") ctx.resume().catch(() => {});
    if (synth && synth.paused) synth.resume();
    if (unlocked && !muted && !musicTimer) startMusic();
    if (retry) { const r = retry; retry = null; say(r.text, r.opts); }
  }
  ["click", "touchend", "keydown"].forEach(t => addEventListener(t, wake, true));
  function unlock(e) {
    if (unlocked) return;
    unlocked = true;
    ["click", "touchend", "keydown"].forEach(t => removeEventListener(t, unlock, true));
    audio(); startMusic(); preloadClips();
    if (e && e.target && e.target.closest && e.target.closest("#buddy-mute")) return;
    // Wait for the tap to finish, so the hello knows about a profile just made, and stays quiet if the tap already made Dhoondo talk.
    setTimeout(() => { if (!spoke && typeof Voice.onFirstTouch === "function") Voice.onFirstTouch(); }, 350);
  }
  ["click", "touchend", "keydown"].forEach(t => addEventListener(t, unlock, true));

  document.addEventListener("click", e => {
    if (!e.target.closest || !e.target.closest("#buddy-mute")) return;
    setMuted(!muted);
    if (!muted) { sfx("hello"); say("Yay! I can talk again!", { clip: "talk-again" }); }
    else bubble("Okay, I'll be quiet. Tap the speaker to hear me again.");
  });
  document.addEventListener("DOMContentLoaded", paintButton);

  return { sfx, say, stop, tryAutoplay, setMuted, setMusic, setMelody, melodies: MELODIES.map(m => m.name), get melody() { return melody; }, get musicPref() { return musicPref; }, get muted() { return muted; }, get musicOn() { return !!musicTimer; }, get voiceName() { return voice ? voice.name : ""; }, onFirstTouch: null, onChange: null };
})();
