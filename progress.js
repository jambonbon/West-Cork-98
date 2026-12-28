'use strict';
// Saved settings, landmark finds, and the ghost and medals for Bay Run.
// Gold, silver and bronze in seconds, indexed by vehicle type, then dry or wet.
const medalTimes = [
  [[62, 70, 85], [64, 72, 88]],
  [[107, 114, 128], [112, 119, 134]],
  [[73, 81, 96], [75, 83, 99]],
];
const medalNames = ['Gold', 'Silver', 'Bronze'];
const found = new Set();
function readSave(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}
function writeSave(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}
function savePrefs() {
  writeSave('wc98.save1', { found: [...found], muted, weather, clock, radioOn, track });
}
{
  const s = readSave('wc98.save1');
  if (s) {
    if (Array.isArray(s.found)) for (const i of s.found) if (spots[i]) found.add(i);
    muted = !!s.muted;
    if (['Auto', 'Rain', 'Clear'].includes(s.weather)) weather = s.weather;
    if (gl) setClock(s.clock);
    radioOn = s.radioOn !== false;
    if (playlist[s.track]) track = s.track;
    volume();
  }
}
function targets() {
  return medalTimes[drive.type][+raceWet];
}
// 0 gold, 1 silver, 2 bronze, -1 none.
function medalFor(time) {
  return targets().findIndex((v) => time <= v);
}
function medalRow(time) {
  const got = time ? medalFor(time) : -1;
  return (
    '<div class="medals">' +
    targets()
      .map((v, i) => '<span class="' + medalNames[i].toLowerCase() + (got >= 0 && got <= i ? ' won' : '') + '"><b></b>' + medalNames[i] + '<i>' + timeStr(v) + '</i></span>')
      .join('') +
    '</div>'
  );
}
function titleProgress() {
  let best = null;
  try {
    best = Number(localStorage.getItem('wc98.bantry3.0'));
  } catch {}
  $('foot').textContent = found.size || best
    ? found.size + ' of ' + spots.length + ' landmarks' + (best ? '   ·   Bay Run ' + timeStr(best) : '')
    : 'BANTRY   /   WHIDDY ISLAND';
}
titleProgress();
function findLandmarks(p) {
  if (mode === 'run' || t < toastTime) return;
  for (const [i, s] of spots.entries())
    if (!found.has(i) && dist(s, p) < (i >= 9 ? 14 : i >= 6 ? 39 : i < 3 ? 18 : 8)) {
      found.add(i);
      savePrefs();
      message(found.size === spots.length ? 'All ' + spots.length + ' landmarks found' : 'Landmark found   ·   ' + s.name + '   ·   ' + found.size + ' of ' + spots.length, 2.8);
      return;
    }
}

// The ghost is your quickest recorded run: a position every fifth of a second of race time.
const TICK = 0.2,
  ghostMat = new T.MeshBasicMaterial({ color: 0xfff0c4, transparent: true, opacity: 0.3, depthWrite: false }),
  ghostCars = new Map();
let ghost = null,
  ghostCar = null,
  ghostAt = null,
  laps = [],
  splits = [];
function ghostBody(v) {
  if (!gl) return null;
  if (!ghostCars.has(v)) {
    const g = v.root.clone();
    const drop = [];
    g.traverse((m) => {
      if (!m.isMesh) return;
      if (m.userData.shade) drop.push(m);
      m.material = ghostMat;
      m.castShadow = m.receiveShadow = false;
    });
    drop.forEach((m) => m.removeFromParent());
    g.visible = false;
    scene.add(g);
    ghostCars.set(v, g);
  }
  return ghostCars.get(v);
}
function raceStart() {
  for (const g of ghostCars.values()) g.visible = false;
  ghost = ghostCar = ghostAt = null;
  laps = [];
  splits = [];
  if (mode !== 'run') return;
  const g = readSave(recordKey() + '.ghost');
  if (g && Array.isArray(g.path) && g.path.length >= 6 && Array.isArray(g.splits)) {
    ghost = g;
    ghostCar = ghostBody(drive);
  }
}
function raceSample() {
  const n = Math.floor(elapsed / TICK) + 1;
  while (laps.length < n * 3) laps.push(Math.round(drive.x * 20), Math.round(drive.z * 20), Math.round(drive.a * 200));
}
function racePass(i) {
  splits.push(Math.round(elapsed * 100) / 100);
  if (!ghost || ghost.splits[i] === undefined) return;
  const d = splits[i] - ghost.splits[i];
  message(route[i].n + '   ·   ' + (d <= 0 ? '−' : '+') + abs(d).toFixed(2) + ' s', 1.8);
}
// Call before the new best time is stored. Returns the best time that stood until now.
function raceFinish() {
  const before = Number(record()) || null;
  raceSample();
  if (!ghost || elapsed < ghost.time) writeSave(recordKey() + '.ghost', { time: elapsed, splits, path: laps });
  if (ghostCar) ghostCar.visible = false;
  return before;
}
function moveGhost(p) {
  ghostAt = null;
  if (mode !== 'run' || !ghost || finished) return;
  const last = ghost.path.length / 3 - 1,
    f = elapsed / TICK,
    i = min(Math.floor(f), last),
    j = min(i + 1, last),
    u = f - Math.floor(f),
    at = (n, k) => ghost.path[n * 3 + k] / (k === 2 ? 200 : 20);
  const a = at(i, 2), turn = at(j, 2) - a;
  ghostAt = { x: at(i, 0) + (at(j, 0) - at(i, 0)) * u, z: at(i, 1) + (at(j, 1) - at(i, 1)) * u, a: a + atan2(sin(turn), cos(turn)) * u };
  if (!ghostCar) return;
  // Fade out when the two cars overlap, so the ghost never blocks the view.
  const near = clamp((dist(ghostAt, p) - 3) / 7, 0, 1);
  ghostMat.opacity = 0.34 * near;
  ghostCar.visible = near > 0.02 && i < last;
  sync({ root: ghostCar, ...ghostAt });
}
