'use strict';
// Bay FM, weather, shoreline and footsteps. Everything is synthesised, so there are no audio files.
const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
// Letters as in tune books: capitals sit an octave below small letters. Digits hold a note, z rests.
function readTune(text, sharps) {
  const out = [];
  for (const [, ch, n] of text.matchAll(/([A-Ga-gz])(\d?)/g)) {
    const up = ch.toUpperCase();
    out.push({
      len: Number(n) || 1,
      note: ch === 'z' ? null : 60 + SEMI[up] + (ch === up ? 0 : 12) + (sharps.includes(up) ? 1 : 0),
    });
  }
  return out;
}
// Original tunes. Chords are [root note, minor?], one for each bar.
const playlist = [
  {
    name: 'The Quay Jig', style: 'trad', beat: 0.158, bar: 6, rounds: 2,
    tune: readTune(
      'dAF DFA dcd efd eAc ecA Bcd efg fdf afd gfe dcB Ace gec edc d3' +
      'afd Adf gbg fed cea gec dfa b2a bgb afa gfg efg Ace gec edc d3', 'FC'),
    chords: [[50], [50], [45], [45], [50], [43], [45], [50], [50], [43], [45], [50], [43], [50], [45], [50]],
  },
  {
    name: 'Whiddy Lights', style: 'pop', beat: 0.127, bar: 16, rounds: 2,
    tune: readTune(
      'z4 e2d2 c3d e4 z4 c2A2 G3A c4 z4 e2g2 a3g e4 d6 e2 d2B2 G4' +
      'a4 g2e2 c3d e4 f4 e2c2 A3c d4 e4 g2e2 c3e g4 g3a g2e2 d6 z2', ''),
    chords: [[45, 1], [41], [48], [43], [45, 1], [41], [48], [43]],
  },
  {
    name: 'Slow Air for Sheep’s Head', style: 'air', beat: 0.36, bar: 6, rounds: 1,
    tune: readTune(
      'D2G2A2 B4AG E2G2E2 D6 D2G2A2 B2d2B2 A6 A4z2 d2e2d2 B4AG E2G2A2 B4z2 A2G2E2 D2E2F2 G6 G4z2', 'F'),
    chords: [[43], [43], [40, 1], [38], [43], [47, 1], [38], [38], [43], [43], [36], [43], [38], [38], [43], [43]],
  },
];
let noiseBuffer = null;
function noiseOf(ctx) {
  if (!noiseBuffer) {
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuffer.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return noiseBuffer;
}
const pitch = (n) => 440 * 2 ** ((n - 69) / 12);
function pluck(ctx, out, type, f, at, len, g, soft = 0.008) {
  const o = ctx.createOscillator(), a = ctx.createGain();
  o.type = type;
  o.frequency.value = f;
  a.gain.setValueAtTime(0.0001, at);
  a.gain.linearRampToValueAtTime(g, at + soft);
  a.gain.setValueAtTime(g * 0.8, max(at + soft, at + len * 0.6));
  a.gain.linearRampToValueAtTime(0.0001, at + len);
  o.connect(a).connect(out);
  o.start(at);
  o.stop(at + len + 0.02);
  return o;
}
function burst(ctx, out, at, len, f, g, type = 'bandpass') {
  const s = ctx.createBufferSource(), q = ctx.createBiquadFilter(), a = ctx.createGain();
  s.buffer = noiseOf(ctx);
  q.type = type;
  q.frequency.value = f;
  a.gain.setValueAtTime(g, at);
  a.gain.exponentialRampToValueAtTime(0.0005, at + len);
  s.connect(q).connect(a).connect(out);
  s.start(at, Math.random() * 1.5, len + 0.05);
}
function thump(ctx, out, at, f, g, len = 0.16) {
  const o = pluck(ctx, out, 'sine', f, at, len, g, 0.003);
  o.frequency.setValueAtTime(f * 1.9, at);
  o.frequency.exponentialRampToValueAtTime(f, at + 0.05);
}
// Schedule one bar of a song and return the bar's length in seconds.
function playBar(ctx, out, song, bar, at) {
  const { beat, style } = song, [root, minor] = song.chords[bar % song.chords.length];
  const from = (bar % song.chords.length) * song.bar, triad = [root, root + (minor ? 3 : 4), root + 7];
  let pos = 0;
  for (const { note, len } of song.tune) {
    if (pos >= from && pos < from + song.bar && note !== null) {
      const when = at + (pos - from) * beat, hold = len * beat;
      if (style === 'trad') {
        pluck(ctx, out, 'sawtooth', pitch(note), when, hold * 0.93, 0.085, 0.014);
        pluck(ctx, out, 'square', pitch(note) * 1.004, when, hold * 0.9, 0.022, 0.02);
      } else if (style === 'pop') {
        pluck(ctx, out, 'square', pitch(note), when, hold * 0.85, 0.058, 0.01);
        pluck(ctx, out, 'square', pitch(note), when + beat * 3, hold * 0.7, 0.017, 0.01);
      } else {
        const o = pluck(ctx, out, 'sine', pitch(note), when, hold * 0.98, 0.2, 0.09);
        const vib = ctx.createOscillator(), depth = ctx.createGain();
        vib.frequency.value = 5;
        depth.gain.setValueAtTime(0, when);
        depth.gain.linearRampToValueAtTime(pitch(note) * 0.008, when + min(0.5, hold));
        vib.connect(depth).connect(o.frequency);
        vib.start(when);
        vib.stop(when + hold);
      }
    }
    pos += len;
  }
  if (style === 'trad') {
    for (let i = 0; i < 6; i++) {
      thump(ctx, out, at + i * beat, i % 3 ? 128 : 84, i % 3 ? (i % 3 === 2 ? 0.09 : 0.045) : 0.3, 0.13);
      if (i % 3 !== 1) for (const n of triad) pluck(ctx, out, 'triangle', pitch(n + 12), at + i * beat, beat * 1.4, i % 3 ? 0.025 : 0.05);
    }
  } else if (style === 'pop') {
    for (let i = 0; i < 16; i++) {
      const when = at + i * beat;
      if (i % 4 === 0) thump(ctx, out, when, 52, 0.42);
      if (i % 8 === 4) burst(ctx, out, when, 0.13, 1700, 0.3);
      if (i % 4 === 2) burst(ctx, out, when, 0.05, 7000, 0.12, 'highpass');
      if (i % 4 !== 0) pluck(ctx, out, 'sawtooth', pitch(root - (i % 4 === 3 ? 0 : 12)), when, beat * 0.9, 0.09);
      pluck(ctx, out, 'triangle', pitch(triad[[0, 1, 2, 1][i % 4]] + 24), when, beat * 1.6, 0.045);
    }
  } else {
    for (const n of [root - 12, root, root + 7]) pluck(ctx, out, 'triangle', pitch(n), at, song.bar * beat * 1.02, 0.06, 0.4);
    pluck(ctx, out, 'triangle', pitch(triad[1] + 12), at + beat * 2, beat * 3.6, 0.03, 0.02);
  }
  return song.bar * beat;
}
function jingle(ctx, out, at) {
  [74, 78, 81, 86].forEach((n, i) => pluck(ctx, out, 'triangle', pitch(n), at + i * 0.13, i === 3 ? 0.9 : 0.24, 0.16));
  return 1.5;
}
function radioChain(ctx, out) {
  const g = ctx.createGain(), low = ctx.createBiquadFilter(), high = ctx.createBiquadFilter();
  g.gain.value = 0;
  high.type = 'highpass';
  high.frequency.value = 190;
  low.frequency.value = 4300;
  high.connect(low).connect(g).connect(out);
  return { in: high, level: g.gain };
}

let radioOn = true,
  track = 0,
  radio = null,
  songBar = -1,
  nextBar = 0,
  beds = null,
  seaNear = 0,
  gullAt = 4,
  slowAt = 0,
  stepCount = 0,
  scrapeAt = 0,
  wasDriving = false;
function setupSound() {
  radio = radioChain(audio, mix);
  const src = audio.createBufferSource();
  src.buffer = noiseOf(audio);
  src.loop = true;
  beds = {};
  for (const [k, type, f, q] of [
    ['rain', 'highpass', 1500, 0.3],
    ['drum', 'bandpass', 420, 0.6],
    ['sea', 'lowpass', 520, 0.2],
    ['road', 'lowpass', 260, 0.4],
    ['skid', 'bandpass', 1150, 3.5],
    ['fountain', 'bandpass', 2700, 0.6],
  ]) {
    const filter = audio.createBiquadFilter(), g = audio.createGain();
    filter.type = type;
    filter.frequency.value = f;
    filter.Q.value = q;
    g.gain.value = 0;
    src.connect(filter).connect(g).connect(mix);
    beds[k] = g.gain;
  }
  src.start();
}
function announce() {
  message(radioOn ? 'Bay FM 98.0   ·   ' + playlist[track].name : 'Radio off', 2.6);
}
// Each press moves to the next tune, then off.
function tuneRadio() {
  if (!drive) return;
  if (!radioOn) {
    radioOn = true;
    track = 0;
  } else if (track < playlist.length - 1) track++;
  else radioOn = false;
  songBar = -1;
  nextBar = 0;
  if (radio) {
    // Let the tune that is already scheduled fade before the next one starts.
    radio.level.cancelScheduledValues(audio.currentTime);
    const old = radio;
    old.level.setTargetAtTime(0, audio.currentTime, 0.03);
    setTimeout(() => old.in.disconnect(), 400);
    radio = radioChain(audio, mix);
  }
  announce();
  savePrefs();
}
function runRadio() {
  const now = audio.currentTime, live = !!drive && radioOn;
  radio.level.setTargetAtTime(live ? (view === 1 ? 0.62 : 0.4) : 0, now, 0.12);
  if (!live) return;
  if (nextBar < now) nextBar = now + 0.08;
  while (nextBar < now + 0.5) {
    const song = playlist[track];
    if (songBar < 0) nextBar += jingle(audio, radio.in, nextBar);
    else nextBar += playBar(audio, radio.in, song, songBar, nextBar);
    if (++songBar >= song.chords.length * song.rounds) {
      track = (track + 1) % playlist.length;
      songBar = -1;
      nextBar += 0.7;
    }
  }
}
function gull() {
  const pan = audio.createStereoPanner ? audio.createStereoPanner() : audio.createGain();
  if (pan.pan) pan.pan.value = Math.random() * 1.6 - 0.8;
  pan.connect(mix);
  const n = 2 + Math.floor(Math.random() * 4), base = 1050 + Math.random() * 350;
  for (let i = 0; i < n; i++) {
    const at = audio.currentTime + 0.05 + i * 0.27, o = pluck(audio, pan, 'triangle', base, at, 0.22, 0.05 * seaNear * (1 - i * 0.12), 0.03);
    o.frequency.setValueAtTime(base * 0.8, at);
    o.frequency.linearRampToValueAtTime(base * 1.25, at + 0.06);
    o.frequency.linearRampToValueAtTime(base * 0.7, at + 0.22);
  }
}
// A cartoon spring and a falling whistle.
function boing(pace) {
  if (!audio) return;
  const at = audio.currentTime, o = pluck(audio, mix, 'triangle', 200, at, 0.42, 0.34, 0.01);
  o.frequency.setValueAtTime(150, at);
  for (let i = 1; i < 9; i++) o.frequency.linearRampToValueAtTime(230 + (i % 2 ? 190 : -40) * (1 - i / 10), at + i * 0.045);
  thump(audio, mix, at, 80, 0.4);
  const fall = 0.35 + pace * 0.02, w = pluck(audio, mix, 'sine', 1500, at + 0.12, fall, 0.1, 0.05);
  w.frequency.setValueAtTime(900, at + 0.12);
  w.frequency.linearRampToValueAtTime(1500, at + 0.12 + fall * 0.4);
  w.frequency.linearRampToValueAtTime(420, at + 0.12 + fall);
}
// A clown's rubber bulb horn, "haw-hee haw-hee". Squeezing the bulb pushes a hoarse, low "haw" through the reed,
// and letting go sucks air back in for a shorter, higher "hee".
function clownHorn(ctx, out, type = 0) {
  const base = [235, 160, 195][type] || 235;
  for (const wait of [0, 0.5]) {
    const at = ctx.currentTime + wait;
    // Start, length, pitch at start, middle and end, the two vowel tones, reed level, breath level.
    breath(ctx, out, at, 0.25, [0.8, 1.08, 0.86], base, [640, 1050], 0.62, 0.5);
    breath(ctx, out, at + 0.27, 0.17, [1.35, 1.62, 1.4], base, [430, 2250], 0.5, 0.75);
  }
}
function breath(ctx, out, at, len, [p1, p2, p3], base, vowel, reedLevel, airLevel) {
  const mouth = ctx.createGain(), flutter = ctx.createOscillator(), depth = ctx.createGain();
  vowel.forEach((f, i) => {
    const tube = ctx.createBiquadFilter(), level = ctx.createGain();
    tube.type = 'bandpass';
    tube.frequency.setValueAtTime(f * 0.7, at);
    tube.frequency.linearRampToValueAtTime(f, at + len * 0.4);
    tube.Q.value = i ? 4 : 2.2;
    level.gain.value = 1.6;
    mouth.connect(tube).connect(level).connect(out);
  });
  // A fast flutter makes the reed rasp.
  flutter.type = 'triangle';
  flutter.frequency.value = 47;
  depth.gain.value = base * 0.09;
  flutter.connect(depth);
  flutter.start(at);
  flutter.stop(at + len + 0.02);
  for (const [kind, detune, g] of [['sawtooth', 1, 0.8], ['square', 1.017, 0.35]]) {
    // The air arrives a moment before the reed speaks.
    const reed = pluck(ctx, mouth, kind, base, at + 0.03, len - 0.03, g * reedLevel, 0.03), f = base * detune;
    reed.frequency.setValueAtTime(f * p1, at + 0.03);
    reed.frequency.linearRampToValueAtTime(f * p2, at + len * 0.45);
    reed.frequency.linearRampToValueAtTime(f * p3, at + len);
    depth.connect(reed.frequency);
  }
  burst(ctx, mouth, at, len + 0.05, vowel[1], airLevel);
  burst(ctx, out, at, len + 0.04, 2600, airLevel * 0.16);
}
let honkAt = 0;
function honk(v) {
  if (!audio || audio.currentTime < honkAt) return;
  honkAt = audio.currentTime + 0.5;
  clownHorn(audio, mix, v.type);
}
function scrape(speed) {
  if (!audio || t < scrapeAt) return;
  scrapeAt = t + 0.1;
  burst(audio, mix, audio.currentTime, 0.16, 700 + Math.random() * 500, min(0.35, abs(speed) * 0.025));
}
// Gears give the engine note its rise and fall. Returns revs from 0 to 1.
function revs(v) {
  const f = min(1, abs(v.speed) / v.top), gears = v.type === 1 ? [0, 0.45, 1] : [0, 0.15, 0.31, 0.52, 0.75, 1];
  let i = 1;
  while (i < gears.length - 1 && f > gears[i]) i++;
  const low = i === 1 ? 0.12 : 0.42;
  return low + ((f - gears[i - 1]) / (gears[i] - gears[i - 1])) * (0.95 - low);
}
function soundFrame(p) {
  if (!audio) return;
  if (!beds) setupSound();
  const now = audio.currentTime, cab = drive && view === 1, fast = abs(p.speed);
  const set = (k, v) => beds[k].setTargetAtTime(v, now, 0.09);
  if (drive) {
    const r = revs(drive), hz = drive.type === 1 ? 24 + r * 34 : 38 + r * 92;
    osc.frequency.setTargetAtTime(hz, now, 0.035);
    osc2.frequency.setTargetAtTime(hz * 1.52, now, 0.035);
  }
  engine.gain.setTargetAtTime(drive ? 0.12 + (keys.KeyW || keys.ArrowUp ? 0.035 : 0) : 0, now, 0.05);
  set('rain', rain * (cab ? 0.035 : 0.11));
  set('drum', rain * (cab ? 0.16 : drive ? 0.04 : 0));
  set('road', drive ? min(0.32, fast * 0.012) : 0);
  set('skid', drive && !drive.grass ? min(0.26, drive.sliding * 0.3) * (1 - 0.6 * rain) : 0);
  set('fountain', max(0, 1 - hypot(p.x + 793, p.z - 381) / 38) * 0.11);
  if (t > slowAt) {
    slowAt = t + 0.6;
    seaNear = [14, 45, 100, 190].reduce((n, r) => n + (polygonTest(p.x, p.z, coast, r) ? 0.25 : 0), 0);
  }
  set('sea', seaNear * (drive ? 0.07 : 0.17) * (0.65 + 0.35 * sin(t * 0.62)));
  if (t > gullAt) {
    gullAt = t + 5 + Math.random() * 11;
    if (seaNear && rain < 0.6) gull();
  }
  const stride = Math.floor((t * 11) / PI);
  if (stride !== stepCount) {
    stepCount = stride;
    if (!drive && fast > 0.5) {
      const hard = roadDist(p.x, p.z) < 2 || polygonTest(p.x, p.z, square);
      burst(audio, mix, now, hard ? 0.07 : 0.11, hard ? 950 + (stride % 2) * 180 : 420, fast > 5 ? 0.3 : 0.2);
    }
  }
  if (drive && !wasDriving && radioOn && t > toastTime) announce();
  wasDriving = !!drive;
  runRadio();
}
