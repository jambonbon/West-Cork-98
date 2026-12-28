'use strict';
// Slapstick for pedestrians: they fly, bounce, see stars, get up and walk on.
const outbursts = ['Ah here!', 'Mind yourself!', 'Watch the road, ye eejit!', 'Me good coat!', 'I’m grand, I’m grand!', 'Who taught you to drive?', 'Have you no brakes?'];
let flung = 0,
  lastCry = -1;
function knock(v) {
  const go = travel(v),
    pace = hypot(go.x, go.z);
  if (pace < 1.2 || v.lift > 1) return;
  for (const w of [...walkers, ...gardai]) {
    if (w.fall || !w.g.visible) continue;
    const dx = w.g.position.x - v.x, dz = w.g.position.z - v.z,
      X = dx * cos(v.a) - dz * sin(v.a), Z = dx * sin(v.a) + dz * cos(v.a);
    if (abs(X) > v.w + 0.28 || abs(Z) > v.L + 0.3) continue;
    // Only when the car is moving towards them.
    if (dx * go.x + dz * go.z < 0) continue;
    const push = min(15, 1.5 + pace * 0.72) / pace, aside = (X / v.w) * min(3, pace * 0.2);
    w.fall = {
      phase: 'air', x: w.g.position.x, y: w.g.position.y + 0.95, z: w.g.position.z,
      vx: go.x * push + cos(v.a) * aside, vy: min(9.5, 2.4 + pace * 0.36), vz: go.z * push - sin(v.a) * aside,
      way: atan2(go.x, go.z), angle: 0, spin: 3 + pace * 0.35, time: 0,
    };
    v.speed *= 0.95;
    v.pitchRate -= 0.25;
    flung++;
    boing(pace);
    let n = Math.floor(Math.random() * outbursts.length);
    if (n === lastCry) n = (n + 1) % outbursts.length;
    lastCry = n;
    const wanted = mode === 'free' && (pace > 4 || gardai.includes(w));
    if (wanted && heat <= 0) chase(v);
    else if (wanted) heat = max(heat, 18);
    message('“' + (gardai.includes(w) ? 'You’re nicked!' : outbursts[n]) + '”   ·   ' + (wanted ? 'Lose the Gardaí' : flung + ' sent flying'), 2.6);
  }
}
const fallTurn = new T.Quaternion(),
  fallAxis = new T.Vector3(),
  fallUp = new T.Vector3();
// Rotate about the waist, so tumbling looks right.
function lay(w, f, yaw) {
  fallAxis.set(cos(f.way), 0, -sin(f.way));
  w.g.quaternion.setFromAxisAngle(fallAxis, f.angle);
  fallTurn.setFromAxisAngle(fallUp.set(0, 1, 0), yaw);
  w.g.quaternion.multiply(fallTurn);
  fallUp.set(0, 0.95, 0).applyQuaternion(w.g.quaternion);
  w.g.position.set(f.x - fallUp.x, f.y - fallUp.y, f.z - fallUp.z);
}
// Returns true while the fall is in charge. (px, pz) is where the walk has got to.
function tumble(w, dt, px, pz) {
  const f = w.fall;
  if (!f) return false;
  f.time += dt;
  const wet = f.x < -68 && polygonTest(f.x, f.z, coast), ground = wet ? 0 : height(f.x, f.z);
  if (f.phase === 'air') {
    const x = f.x + f.vx * dt, z = f.z + f.vz * dt;
    if (!wet && walls.some((b) => inside(x, z, b, 0.3))) {
      f.vx *= -0.4;
      f.vz *= -0.4;
    } else {
      f.x = x;
      f.z = z;
    }
    f.vy -= 15 * dt;
    f.y += f.vy * dt;
    f.angle += f.spin * dt;
    w.step(sin(t * 24) * 1.15);
    if (f.y < ground + 0.3 && f.vy < 0) {
      f.y = ground + 0.3;
      for (let i = 0; gl && i < 7; i++)
        puff(f.x, f.y, f.z, Math.random() * 4 - 2, Math.random() * 4 - 2, ...(wet ? [0.75, 0.9, 0.95] : [0.7, 0.64, 0.52]), 0.4, 0.6, 0.7);
      f.vy *= -0.42;
      f.vx *= 0.55;
      f.vz *= 0.55;
      f.spin *= 0.6;
      if (f.vy < 1.4 || wet) {
        f.phase = 'down';
        f.time = 0;
        // Settle flat on the nearest side.
        f.rest = (Math.floor(f.angle / PI) + 0.5) * PI;
      }
    }
    lay(w, f, f.way);
    return true;
  }
  if (f.phase === 'down') {
    f.angle += (f.rest - f.angle) * min(1, dt * 12);
    f.y = ground + 0.24 + (wet ? 0.1 * sin(t * 4) : 0);
    w.step(0.12 * sin(t * 5));
    // Stars circle the head.
    if (gl && t > (f.star || 0)) {
      f.star = t + 0.09;
      const h = fallUp.set(0, 0.75, 0).applyQuaternion(w.g.quaternion), a = t * 7;
      puff(f.x + h.x + 0.35 * cos(a), f.y + 0.45, f.z + h.z + 0.35 * sin(a), 0, 0, 1, 0.82, 0.2, 0.95, 0.17, 0.45);
    }
    lay(w, f, f.way);
    if (f.time > 1.9) {
      f.phase = 'up';
      f.time = 0;
      f.home = Math.round(f.angle / TAU) * TAU;
    }
    return true;
  }
  if (f.phase === 'up') {
    const k = min(1, f.time / 0.5);
    f.angle += (f.home - f.angle) * min(1, dt * 11);
    // Two cross little hops.
    f.y = ground + 0.24 + 0.77 * k + (f.time > 0.6 ? 0.16 * abs(sin((f.time - 0.6) * 9)) : 0);
    w.step(f.time > 0.6 ? 0.5 * sin(t * 18) : 0);
    lay(w, f, f.way);
    if (f.time > 1.3) {
      f.phase = 'back';
      f.time = 0;
    }
    return true;
  }
  const dx = px - f.x, dz = pz - f.z, d = hypot(dx, dz);
  if (d < 0.4 || f.time > 14) {
    w.fall = null;
    w.g.rotation.set(0, 0, 0);
    return false;
  }
  const s = min(d, 3.6 * dt);
  f.x += (dx / d) * s;
  f.z += (dz / d) * s;
  w.g.rotation.set(0, atan2(-dx, -dz), 0);
  w.g.position.set(f.x, height(f.x, f.z) + 0.05, f.z);
  w.step(sin(t * 11) * 0.62);
  return true;
}

// The Garda: enormous, and very proud of the walk.
const HUGE = 1.62,
  smooth = (x) => x * x * (3 - 2 * x);
function garda() {
  const w = person(8, 0, 0x16264a), navy = 0x101d3b;
  w.g.scale.set(HUGE * 1.2, HUGE, HUGE * 1.25);
  // A fine belly, belt, radio, cap with a badge, and a moustache.
  orb(w.chest, 0x1b2d57, 0, 0.02, -0.07, 0.235, 0.21, 0.2);
  box(w.chest, 0x0b0f16, 0, -0.13, -0.05, 0.45, 0.05, 0.37);
  box(w.chest, 0xd8c26a, 0, -0.13, -0.24, 0.07, 0.055, 0.02);
  box(w.chest, 0xd7e034, 0, 0.3, -0.005, 0.46, 0.045, 0.3);
  cyl(w.chest, navy, 0, 0.8, -0.02, 0.165, 0.07);
  cyl(w.chest, 0x0a0f1c, 0, 0.752, -0.02, 0.128, 0.05);
  box(w.chest, 0x05070c, 0, 0.735, -0.165, 0.2, 0.014, 0.1);
  box(w.chest, 0xe2c65a, 0, 0.79, -0.182, 0.045, 0.045, 0.012);
  box(w.chest, 0x3a2416, 0, 0.543, -0.155, 0.1, 0.022, 0.03);
  w.beat = Math.random() * 6;
  w.g.visible = false;
  return w;
}
// Knees up to the chest, a flick of the foot, a wiggle, and now and then a twirl.
function strut(w, dt, moving = 1) {
  w.beat += dt * 5.2 * moving;
  const b = w.beat, odd = Math.floor(b / TAU) % 3;
  for (const [leg, shin, arm, s] of w.limbs) {
    const k = sin(b + (s > 0 ? 0 : PI)), lift = max(0, k);
    leg.rotation.x = moving * (lift * (odd === 1 ? 1.75 : 1.25) - max(0, -k) * 0.45);
    leg.rotation.z = moving * s * lift * (odd === 2 ? 0.75 : 0.16);
    shin.rotation.x = -moving * lift * (0.5 + 1.3 * max(0, sin(b * 2 + 1)));
    arm.rotation.x = moving * (odd === 2 ? -2.6 : -k * 0.5);
    arm.rotation.z = s * (0.32 + 0.35 * moving * abs(sin(b)));
  }
  w.chest.rotation.set(-0.2 * moving - 0.13 * sin(b * 2) * moving, 0.42 * sin(b) * moving, 0.2 * sin(b) * moving);
  w.chest.position.y = 1 + 0.07 * abs(sin(b)) * moving;
  w.chest.position.x = 0.07 * sin(b) * moving;
  // One full spin in every ten steps or so.
  const turn = (b / TAU) % 6;
  return turn > 5.3 ? smooth((turn - 5.3) / 0.7) * TAU * moving : 0;
}

// Two walk the beat in town. The third gets out of the patrol car.
const beats = [
  [[93, 8], [58, -21], [20, -34]],
  [[160, 58], [204, 78], [180, 66]],
];
const gardai = [garda(), garda(), garda()],
  officer = gardai[2];
let onFoot = false;
function walkTo(w, x, z, pace, dt) {
  const dx = x - w.x, dz = z - w.z, d = hypot(dx, dz), s = min(d, pace * dt);
  if (d > 0.05) {
    const nx = w.x + (dx / d) * s, nz = w.z + (dz / d) * s;
    // Edge round corners by trying each direction in turn.
    if (!hit(nx, nz, 0.3)) { w.x = nx; w.z = nz; }
    else if (!hit(nx, w.z, 0.3)) w.x = nx;
    else if (!hit(w.x, nz, 0.3)) w.z = nz;
    w.a = (w.a || 0) + atan2(sin(atan2(-dx, -dz) - (w.a || 0)), cos(atan2(-dx, -dz) - (w.a || 0))) * min(1, dt * 7);
  }
  w.g.rotation.set(0, w.a + strut(w, dt, d > 0.05 ? 1 : 0.25), 0);
  w.g.position.set(w.x, height(w.x, w.z) + 0.05, w.z);
  return d;
}
function resetGardai() {
  onFoot = false;
  officer.g.visible = false;
  gardai.forEach((w, i) => {
    w.fall = null;
    w.leg = 1;
    if (beats[i]) [w.x, w.z] = beats[i][0];
  });
}
resetGardai();
function runGardai(dt, p) {
  for (const [i, route] of beats.entries()) {
    const w = gardai[i];
    w.g.visible = mode !== 'run' && hypot(w.x - p.x, w.z - p.z) < 140;
    if (!w.g.visible) continue;
    if (w.fall) {
      if (!tumble(w, dt, w.x, w.z)) w.fall = null;
      continue;
    }
    if (walkTo(w, ...route[w.leg], 1.25, dt) < 0.3) w.leg = (w.leg + 1) % route.length;
  }
  if (heat <= 0 || !patrol.root.visible) {
    onFoot = officer.g.visible = false;
    officer.fall = null;
    return;
  }
  const d = dist(p, patrol);
  if (!onFoot && d < 15 && abs(p.speed) < (drive ? 5 : 8)) {
    onFoot = true;
    officer.fall = null;
    officer.x = patrol.x + cos(patrol.a) * 1.9;
    officer.z = patrol.z - sin(patrol.a) * 1.9;
    officer.a = patrol.a;
    message('“Come here to me, you!”', 1.8);
  }
  if (onFoot && hypot(officer.x - p.x, officer.z - p.z) > 26) onFoot = false;
  officer.g.visible = onFoot;
  if (!onFoot) return;
  if (officer.fall) {
    tumble(officer, dt, officer.x, officer.z);
    if (officer.fall) { officer.x = officer.fall.x; officer.z = officer.fall.z; }
  } else if (hypot(officer.x - p.x, officer.z - p.z) > (drive ? 2.4 : 1.4)) walkTo(officer, p.x, p.z, 3.5, dt);
  else walkTo(officer, officer.x, officer.z, 0, dt);
}
function officerNear(p) {
  return onFoot && !officer.fall && hypot(officer.x - p.x, officer.z - p.z) < (drive ? 3.4 : 2.2);
}

// Your own run is the billionaire strut: chest out, shoulders rolling, arms up high and loose legs.
let strutting = 0,
  swagBeat = 0;
const shoulder = new T.Vector3();
function swagger(w, dt, k) {
  swagBeat += dt * 8.6;
  // The hips drop as the stride opens, so a foot always reaches the ground.
  const b = swagBeat, sway = sin(b), dip = 0.2 * sway * sway * k;
  w.chest.position.set(0.09 * sway * k, 1 + 0.03 * abs(cos(b)) * k - dip, 0);
  w.chest.rotation.set((0.3 + 0.05 * sin(b * 2)) * k, 0.5 * sway * k, -0.2 * sway * k);
  for (const [leg, shin, arm, s] of w.limbs) {
    const swing = sin(b + (s > 0 ? 0 : PI)), lifted = max(0, cos(b + (s > 0 ? 0 : PI)));
    leg.position.y = 0.859 - dip;
    // Each foot flicks out and round before it lands, toes pointing outwards.
    leg.rotation.set((0.72 * swing + 0.35 * lifted) * k, -s * 0.35 * k, s * (0.13 + 0.42 * lifted) * k);
    shin.rotation.x = -(0.12 + 1.25 * lifted * max(0, 0.6 - swing * 0.6)) * k;
    // Hands swing from shoulder height to over the head, one after the other.
    arm.rotation.set(-swing * 0.75 * k, 0, s * (2 - 0.7 * swing) * k);
    arm.position.copy(shoulder.set(s * 0.236, 0.33, 0).applyEuler(w.chest.rotation).add(w.chest.position));
  }
}
function relax(w) {
  if (!w.chest.rotation.x) return;
  w.chest.position.x = 0;
  w.chest.rotation.set(0, 0, 0);
  for (const [leg, , arm, s] of w.limbs) {
    leg.position.y = 0.859;
    leg.rotation.set(0, 0, 0);
    arm.rotation.set(0, 0, 0);
    arm.position.set(s * 0.236, 1.33, 0);
  }
}
