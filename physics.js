'use strict';
// Car handling. Each vehicle has forward speed, sideways slip, turning rate and springs.
// speed is along the nose and slip is to the driver's left, both in metres per second.
const handling = [
  // grip on tarmac, grip on grass, mass, body roll, steering response
  { road: 19, grass: 9.5, mass: 1, roll: 0.0034, quick: 7.5 },
  { road: 13, grass: 12, mass: 2.6, roll: 0.0045, quick: 5 },
  { road: 15.5, grass: 8, mass: 1.7, roll: 0.0052, quick: 6 },
  { road: 19, grass: 9.5, mass: 1.2, roll: 0.0034, quick: 7.5 },
];
function settle(v) {
  v.slip = v.yaw = v.roll = v.rollRate = v.pitch = v.pitchRate = v.vy = v.lift = 0;
  v.ground = null;
  v.skid = v.push = null;
  v.sliding = 0;
}
function fitOut(v) {
  settle(v);
  for (const q of v.tyres) q.y0 = q.holder.position.y;
}
vehicles.forEach(fitOut);
function onGrass(v) {
  return roadDist(v.x, v.z) > 0.4 && !(abs(v.z) < 23 && v.x > -43 && v.x < 109);
}
// One 60th of a second at the wheel. Returns the heading and position the car wants to reach.
function handle(v, forward, side, dt) {
  const h = handling[v.type],
    grass = onGrass(v),
    flying = v.lift > 0.04,
    hand = !!keys.Space && !flying,
    grip = (grass ? h.grass : h.road) * (1 - 0.22 * rain),
    was = v.speed;
  const braking = forward * v.speed < 0;
  // Digital buttons ramp the wheel. It moves more slowly at speed.
  const rate = (side ? h.quick : h.quick * 1.5) / (1 + abs(v.speed) * 0.018);
  v.turn += clamp(side - v.turn, -rate * dt, rate * dt);
  if (!flying) {
    const top = v.top * (rain > 0.5 ? 0.94 : 1);
    if (forward) {
      const pull = braking
        ? min(16, grip * 0.95)
        : v.accel * 1.22 * (forward < 0 ? 0.7 : 1 - 0.78 * (v.speed / top) ** 2);
      v.speed += dt * forward * pull;
    }
    const drag = hand ? 1.05 : grass && v.type !== 1 ? 0.8 : forward ? 0.05 : 0.42;
    v.speed *= Math.exp(-dt * drag);
    // Hills help on the way down and cost speed on the way up.
    const d = 1.2, dx = sin(v.a) * d, dz = cos(v.a) * d,
      slope = clamp((height(v.x - dx, v.z - dz) - height(v.x + dx, v.z + dz)) / (2 * d), -0.35, 0.35);
    if (forward || abs(v.speed) > 0.7) v.speed -= dt * 5.5 * slope;
    if (!forward && abs(v.speed) < 0.2) v.speed = 0;
    v.speed = clamp(v.speed, -7, top);
  }
  const pace = abs(v.speed);
  let want = (v.turn * clamp(v.speed * 0.28, -1.69, 1.69)) / (1 + pace * 0.012);
  // Front tyres can only turn the car as hard as they grip.
  const most = (grip * (hand ? 1.75 : 1.08)) / max(pace, 4);
  want = clamp(want * (hand ? 1.35 : 1), -most, most);
  if (!flying) v.yaw += (want - v.yaw) * min(1, dt * (hand ? 6 : 10));
  const spin = v.yaw * dt, a = v.a + spin, c = cos(spin), s = sin(spin);
  // The nose turns first. The tyres then drag the direction of travel round to follow it.
  const u = v.speed * c + v.slip * s,
    w = v.slip * c - v.speed * s;
  v.speed = u;
  const hold = flying ? 0 : grip * (hand ? 0.36 : 1),
    bite = min(abs(w) * (1 - Math.exp(-dt * 11)), hold * dt);
  v.slip = w - Math.sign(w) * bite;
  // Tyres that pull the car straight carry some of that speed forward, so drifts keep their pace.
  if (abs(w) > 1.2 && u > 2) v.speed += bite * (hand ? 0.5 : 0.3) * min(1, abs(w) / hypot(u, w) * 1.6);
  if (!v.speed && abs(v.slip) < 0.1) v.slip = v.yaw = 0;
  v.sliding = flying ? 0 : clamp((abs(v.slip) - 1.1) / 4, 0, 1);
  if (braking && pace > 9 && !flying) v.sliding = max(v.sliding, 0.35);
  v.grass = grass;
  spring(v, h, v.speed * v.yaw, (v.speed - was) / dt, grass, dt);
  v.lights.color.setHex(braking || hand ? 0xff5842 : 0xb3160c);
  for (const q of v.tyres) {
    q.wheel.rotation.x -= ((hand && q.j > 0 ? 0 : v.speed) * dt) / q.r;
    if (q.j < 0) q.holder.rotation.y = 0.52 * v.turn;
  }
  return { a, x: v.x + (-sin(a) * v.speed - cos(a) * v.slip) * dt, z: v.z + (-cos(a) * v.speed + sin(a) * v.slip) * dt };
}
// The body leans out of bends, squats under power and shakes on grass.
function spring(v, h, across, along, grass, dt) {
  const shake = grass ? min(1, abs(v.speed) / 14) * 0.011 : 0,
    roll = clamp(-across * h.roll, -0.09, 0.09) + shake * sin(t * 31),
    pitch = clamp(along * 0.0034, -0.05, 0.036) + shake * sin(t * 23 + 1);
  v.rollRate += ((roll - v.roll) * 110 - v.rollRate * 12) * dt;
  v.roll += v.rollRate * dt;
  v.pitchRate += ((pitch - v.pitch) * 110 - v.pitchRate * 12) * dt;
  v.pitch += v.pitchRate * dt;
}
// Follow the road, and leave it over a crest taken fast enough.
function ride(v, dt) {
  const g = height(v.x, v.z);
  if (v.ground === null || abs(g - v.ground) > 2) {
    v.ground = g;
    v.lift = v.vy = 0;
  }
  const climb = (g - v.ground) / dt;
  const y = v.ground + v.lift + v.vy * dt - 4.9 * dt * dt;
  if (y > g + 0.012 && abs(v.speed) > 14) {
    v.lift = y - g;
    v.vy -= 9.8 * dt;
  } else {
    if (v.lift > 0.08) {
      // Landing pushes the nose down and squeezes the springs.
      v.pitchRate -= min(1.1, (climb - v.vy) * 0.16);
      if (climb - v.vy > 2.5) thud(climb - v.vy);
    }
    v.lift = 0;
    v.vy = clamp(climb, -6, 3.2) * 0.85;
  }
  v.ground = g;
}
function thud(n) {
  tone(58, 0.2, min(0.4, n * 0.07), 'sine');
}
// Lean the whole model, then put the wheels back on the road.
function pose(v) {
  sync(v);
  v.slope = v.root.rotation.x;
  v.root.position.y += v.lift;
  v.root.rotation.x += v.pitch;
  v.root.rotation.z += v.roll;
  for (const q of v.tyres)
    q.holder.position.y = q.y0 - q.holder.position.x * v.roll + q.holder.position.z * v.pitch - min(0.07, v.lift);
}
function travel(v) {
  return { x: -sin(v.a) * v.speed - cos(v.a) * v.slip, z: -cos(v.a) * v.speed + sin(v.a) * v.slip };
}
function setTravel(v, x, z) {
  v.speed = -x * sin(v.a) - z * cos(v.a);
  v.slip = -x * cos(v.a) + z * sin(v.a);
}
// Shove a parked or passing car. Returns true when the hit was passed on.
function shove(p, x, z, a) {
  const r = p.w + 0.09;
  for (const end of [-1, 1]) {
    const f = end * (p.L - r), X = x - sin(a) * f, Z = z - cos(a) * f;
    for (const v of vehicles) {
      if (v === p || !v.root.visible || v === patrol || v === rival9 || passing.includes(v) || (mode === 'run' && v.ai)) continue;
      const dx = v.x - X, dz = v.z - Z, d = hypot(dx, dz);
      if (d >= r + 1.12 || !d) continue;
      const nx = dx / d, nz = dz / d, me = travel(p), other = v.push || { x: 0, z: 0, spin: 0 },
        rel = (me.x - other.x) * nx + (me.z - other.z) * nz;
      if (rel < 0.8) continue;
      const m1 = handling[p.type].mass, m2 = handling[v.type].mass, j = (1.15 * rel) / (1 / m1 + 1 / m2);
      setTravel(p, me.x - (j / m1) * nx, me.z - (j / m1) * nz);
      v.push = {
        x: other.x + (j / m2) * nx,
        z: other.z + (j / m2) * nz,
        spin: clamp(other.spin + (sin(v.a) * nz - cos(v.a) * nx) * rel * 0.05 * end, -1.6, 1.6),
      };
      if (rel > 2.5) {
        tone(74, 0.26, min(0.45, rel * 0.045), 'sawtooth');
        scrape(rel * 1.6);
      }
      return true;
    }
  }
  return false;
}
function coastPushed(dt) {
  for (const v of vehicles) {
    if (!v.push) continue;
    const q = v.push, n = hypot(q.x, q.z);
    if (n < 0.25 || v === drive) {
      v.push = null;
      continue;
    }
    const x = v.x + q.x * dt, z = v.z + q.z * dt;
    if (hit(x, z, 0.95) || vehicles.some((u) => u !== v && u.root.visible && hypot(u.x - x, u.z - z) < 1.95 && hypot(u.x - x, u.z - z) < dist(u, v))) {
      v.push = null;
      continue;
    }
    v.x = x;
    v.z = z;
    v.a += q.spin * dt;
    const k = max(0, 1 - (8.5 * (1 - 0.25 * rain) * dt) / n);
    q.x *= k;
    q.z *= k;
    q.spin *= Math.exp(-dt * 2.2);
    sync(v);
  }
}
// Slide along whatever was hit. A head-on hit returns false.
function glance(p, a, dt) {
  const car = p === drive,
    go = car ? travel(p) : { x: -sin(a) * p.speed, z: -cos(a) * p.speed },
    pace = hypot(go.x, go.z),
    line = atan2(-go.x, -go.z);
  if (!pace) return false;
  for (const bend of [0.12, 0.3, 0.5, 0.75, 1, 1.2])
    for (const s of [1, -1]) {
      const way = line + s * bend, d = pace * dt * cos(bend),
        x = p.x - sin(way) * d, z = p.z - cos(way) * d;
      if (blocked(x, z, p, p.a)) continue;
      p.x = x;
      p.z = z;
      if (car) {
        const nudge = s * Math.sign(p.speed) * min(bend, dt * 2.6);
        for (const h of [a + nudge, p.a + nudge, a])
          if (!blocked(x, z, p, h)) {
            p.a = h;
            break;
          }
        // Only the speed into the wall is lost, plus a little for the scrape.
        const keep = pace * (bend < 0.2 ? Math.exp(-dt * 0.6) : Math.sqrt(cos(bend)) * Math.exp(-dt * bend));
        setTravel(p, -sin(way) * keep, -cos(way) * keep);
        p.yaw *= 0.7;
        if (pace > 3) scrape(pace);
      }
      return true;
    }
  return false;
}
