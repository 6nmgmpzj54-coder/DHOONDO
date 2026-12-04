// Dhoondo's voice: cartoon sound effects (made with Web Audio, no sound files)
// and speech (the browser's built-in text-to-speech). Browsers only allow sound
// after the person taps or types, so nothing plays until then.
// While Dhoondo talks, <body> gets the class "dh-talking" and the mouth moves (style.css).
"use strict";

const Voice = (() => {
  const KEY = "dhoondo-sound";
  let muted = false;
  try { muted = localStorage.getItem(KEY) === "off"; } catch (e) { /* storage blocked */ }
  let ctx = null, unlocked = false, spoke = false, talkTimer, bubbleTimer;
  const synth = "speechSynthesis" in window ? window.speechSynthesis : null;

  // Pick a clear English voice. Chrome loads its voice list a moment after the page.
  let voice = null;
  function pickVoice() {
    if (!synth) return;
    const vs = synth.getVoices(); if (!vs.length) return;
    const en = vs.filter(v => /^en/i.test(v.lang));
    // A playful young-boy cartoon voice: a kid's voice where the device has one, otherwise
    // a boy-like voice raised to the highest pitch (see say()), then any voice.
    const cute = [/Junior/i, /Rishi/i, /Guy|Christopher|Eric|Andrew/i, /Google UK English Male/i, /David/i, /Mark/i, /Daniel|Alex|Fred/i, /\bmale\b/i, /\bAna\b/i, /Zira|Samantha|Google US English/i];
    voice = cute.map(r => en.find(v => r.test(v.name))).find(Boolean) || en.find(v => /en-(IN|GB|US)/i.test(v.lang)) || en[0] || vs[0];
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

  // Background music: a soft, original music-box tune made in code, looping gently.
  // It gets quieter while Dhoondo talks, stops when muted and pauses when the tab is hidden.
  const TUNE = [64, 67, 69, 67, 64, 62, 60, 62, 64, 67, 69, 72, 69, 67, 64, 67, 62, 64, 67, 64, 62, 60, 62, 64, 60, 62, 64, 67, 64, 62, 60, 0];
  const BASS = [48, 45, 41, 43];
  const STEP = 0.3, MUSIC_VOL = 0.05;
  let musicGain = null, musicTimer = null, nextAt = 0, stepNo = 0;
  function note(midi, at, len, vol, type) {
    const c = ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.value = 440 * Math.pow(2, (midi - 69) / 12);
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    o.connect(g).connect(musicGain); o.start(at); o.stop(at + len + 0.05);
  }
  function startMusic() {
    if (muted || !unlocked || musicTimer || document.hidden) return;
    const c = audio(); if (!c) return;
    if (!musicGain) { musicGain = c.createGain(); musicGain.connect(c.destination); }
    musicGain.gain.cancelScheduledValues(c.currentTime);
    musicGain.gain.setValueAtTime(0.0001, c.currentTime); musicGain.gain.exponentialRampToValueAtTime(MUSIC_VOL, c.currentTime + 2);
    nextAt = c.currentTime + 0.1;
    musicTimer = setInterval(() => {
      while (nextAt < ctx.currentTime + 0.6) {
        const i = stepNo % TUNE.length;
        if (TUNE[i]) { note(TUNE[i] + 12, nextAt, 0.9, 0.5, "sine"); note(TUNE[i] + 24, nextAt, 0.25, 0.08, "triangle"); }
        if (i % 8 === 0) note(BASS[(i / 8) % 4], nextAt, STEP * 7, 0.35, "triangle");
        if (i % 8 === 4) note(BASS[Math.floor(i / 8) % 4] + 7, nextAt, STEP * 3, 0.2, "sine");
        nextAt += STEP; stepNo++;
      }
    }, 150);
  }
  function stopMusic() {
    clearInterval(musicTimer); musicTimer = null;
    if (musicGain && ctx) { musicGain.gain.cancelScheduledValues(ctx.currentTime); musicGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.2); }
  }
  function duck(on) {
    if (!musicGain || !ctx || !musicTimer) return;
    musicGain.gain.cancelScheduledValues(ctx.currentTime);
    musicGain.gain.setTargetAtTime(on ? MUSIC_VOL * 0.3 : MUSIC_VOL, ctx.currentTime, on ? 0.1 : 0.6);
  }
  document.addEventListener("visibilitychange", () => document.hidden ? stopMusic() : startMusic());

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
    if (!synth) { sfx("babble", Math.min(12, Math.ceil(text.length / 8))); talking(true, Math.min(1400, text.length * 60)); setTimeout(done, 1500); return; }
    if (!opts.queue) synth.cancel();
    // Spell "dhoondo" the way it sounds, so the voice says it right.
    const u = new SpeechSynthesisUtterance(text.replace(/\bdhoondo\b/gi, "dhoon-doe"));
    if (voice) u.voice = voice;
    u.lang = voice ? voice.lang : "en-GB";
    u.pitch = opts.pitch || 2; u.rate = opts.rate || 1.12; u.volume = 1;
    u.onstart = () => talking(true);
    u.onend = u.onerror = () => { talking(false); done(); };
    // Some browsers never fire onend: stop the mouth after a safe guess.
    talking(true, 1500 + text.length * 90);
    setTimeout(done, 2500 + text.length * 110);
    synth.speak(u);
  }

  // Some browsers let a site play sound straight away (for example a site you visit often).
  // Returns true if this one does, so Dhoondo can talk as soon as the app opens.
  function tryAutoplay() {
    if (unlocked) return true;
    try { const c = audio(); if (c && c.state === "running") { unlocked = true; startMusic(); return true; } } catch (e) { /* no audio */ }
    return false;
  }

  function stop() { if (synth) synth.cancel(); talking(false); }

  function setMuted(m) {
    muted = m;
    try { localStorage.setItem(KEY, m ? "off" : "on"); } catch (e) { /* ignore */ }
    if (m) { stop(); stopMusic(); } else startMusic();
    paintButton();
  }
  function paintButton() {
    const btn = document.getElementById("buddy-mute"); if (!btn) return;
    btn.setAttribute("aria-pressed", String(muted));
    btn.setAttribute("aria-label", muted ? "Turn Dhoondo's voice and music on" : "Mute Dhoondo and the music");
    btn.title = muted ? "Sound off: tap to hear Dhoondo and the music" : "Sound on: tap to mute Dhoondo and the music";
    btn.innerHTML = muted
      ? `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 9l5 6M22 9l-5 6"/></svg>`
      : `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>`;
  }

  // The first tap or key press anywhere unlocks sound, and Dhoondo says hello.
  // If that same tap makes Dhoondo say something else (like a sale), Dhoondo says that instead.
  function unlock(e) {
    if (unlocked) return;
    unlocked = true;
    removeEventListener("pointerdown", unlock, true); removeEventListener("keydown", unlock, true);
    audio(); startMusic();
    if (e && e.target && e.target.closest && e.target.closest("#buddy-mute")) return;
    // Wait for the tap to finish, so the hello knows about a profile just made, and stays quiet if the tap already made Dhoondo talk.
    setTimeout(() => { if (!spoke && typeof Voice.onFirstTouch === "function") Voice.onFirstTouch(); }, 350);
  }
  addEventListener("pointerdown", unlock, true);
  addEventListener("keydown", unlock, true);

  document.addEventListener("click", e => {
    if (!e.target.closest || !e.target.closest("#buddy-mute")) return;
    setMuted(!muted);
    if (!muted) { sfx("hello"); say("Yay! I can talk again."); }
    else bubble("Okay, I'll be quiet. Tap the speaker to hear me again.");
  });
  document.addEventListener("DOMContentLoaded", paintButton);

  return { sfx, say, stop, tryAutoplay, get muted() { return muted; }, get musicOn() { return !!musicTimer; }, get voiceName() { return voice ? voice.name : ""; }, onFirstTouch: null };
})();
