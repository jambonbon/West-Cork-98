'use strict';
// Trees, lamps, benches and stalls that topple or tumble when a car hits them. world.js registers them with prop().
// A standing prop stays inside its batched scenery tile. Its triangles are cut out only once it is knocked over.
const MOST_DOWN = lite ? 45 : 80,
  downed = [],
  nearProps = new Map(),
  cellOf = (n) => Math.floor(n / 12);
for (const p of props) {
  const key = cellOf(p.x) + '/' + cellOf(p.z);
  if (!nearProps.has(key)) nearProps.set(key, []);
  nearProps.get(key).push(p);
}
// Hide or show the original triangles without uploading the whole tile again.
function setRange(mesh, start, count, from) {
  const at = mesh.geometry.attributes.position;
  if (from) at.array.set(from, start * 3);
  else for (let i = start; i < start + count; i++) at.array.copyWithin(i * 3, start * 3, start * 3 + 3);
  at.addUpdateRange(start * 3, count * 3);
  at.needsUpdate = true;
}
function lift(p, base) {
  const total = p.parts.reduce((n, q) => n + q.count, 0), out = group(scene, p.x, base, p.z);
  if (total) {
    const g = new T.BufferGeometry();
    for (const name of ['position', 'normal', 'color']) {
      const a = p.parts[0].mesh.geometry.attributes[name], all = new a.array.constructor(total * a.itemSize);
      let to = 0;
      for (const q of p.parts) {
        const from = q.mesh.geometry.attributes[name].array.slice(q.start * a.itemSize, (q.start + q.count) * a.itemSize);
        if (name === 'position') q.saved = from;
        all.set(from, to);
        to += from.length;
      }
      if (name === 'position')
        for (let i = 0; i < all.length; i += 3) {
          all[i] -= p.x;
          all[i + 1] -= base;
          all[i + 2] -= p.z;
        }
      g.setAttribute(name, new T.BufferAttribute(all, a.itemSize, a.normalized));
    }
    mesh(out, g, leaves, 0, 0, 0);
    for (const q of p.parts) setRange(q.mesh, q.start, q.count);
  }
  out.updateMatrixWorld();
  for (const s of p.signs) out.attach(s);
  return out;
}
function lampLit(i, on) {
  lamps[i].off = !on;
  if (!gl) return;
  bulbs.tint.setW(i, on ? 1 : 0);
  bulbs.tint.needsUpdate = true;
  const m = new T.Matrix4();
  pools.getMatrixAt(i, m);
  if (!on) {
    lamps[i].pool = m.clone();
    m.makeScale(0, 0, 0);
  } else if (lamps[i].pool) m.copy(lamps[i].pool);
  pools.setMatrixAt(i, m);
  pools.instanceMatrix.needsUpdate = true;
}
function stand(p) {
  const f = p.down;
  if (!f) return;
  p.down = null;
  downed.splice(downed.indexOf(p), 1);
  // Signs go back exactly where they were.
  f.g.position.set(p.x, f.base, p.z);
  f.g.quaternion.identity();
  f.g.scale.set(1, 1, 1);
  f.g.updateMatrixWorld();
  for (const s of p.signs) scene.attach(s);
  for (const q of p.parts) setRange(q.mesh, q.start, q.count, q.saved);
  f.g.traverse((m) => m.isMesh && m.geometry.dispose());
  f.g.removeFromParent();
  for (const w of p.walls) if (!walls.includes(w)) walls.push(w);
  p.lamps.forEach((i) => lampLit(i, true));
}
function resetProps() {
  while (downed.length) stand(downed[0]);
}
let crashAt = 0,
  quipAt = 0;
const quips = {
  tree: ['Timber!', 'That tree was there since the Famine', 'Coillte will be on to you'],
  lamp: ['Lights out', 'The council won’t be pleased'],
  stall: ['Me apples!', 'That was organic!'],
  sheep: ['Baaaaa!'],
};
function crash(p, pace) {
  if (!audio || t < crashAt) return;
  crashAt = t + 0.07;
  const at = audio.currentTime, loud = min(1, 0.35 + pace * 0.035);
  if (p.sort === 'sheep') {
    const o = pluck(audio, mix, 'sawtooth', 420, at, 0.6, 0.12 * loud, 0.03);
    for (let i = 0; i < 12; i++) o.frequency.linearRampToValueAtTime(i % 2 ? 380 : 450, at + i * 0.05);
    return;
  }
  thump(audio, mix, at, p.sort === 'tree' ? 62 : 90, 0.5 * loud);
  if (p.sort === 'lamp' || p.sort === 'sign') {
    for (const f of [523, 1310, 2217]) pluck(audio, mix, 'triangle', f, at, 0.7, 0.09 * loud, 0.002);
    if (p.lamps.length) for (let i = 0; i < 4; i++) burst(audio, mix, at + 0.05 + i * 0.05, 0.07, 4200 + i * 700, 0.16 * loud, 'highpass');
  } else for (let i = 0; i < 4; i++) burst(audio, mix, at + i * 0.035 + Math.random() * 0.02, 0.09, 500 + Math.random() * 1300, 0.4 * loud);
}
// (x, z) is the velocity that the car gives to the prop.
function topple(p, x, z) {
  if (p.down) return;
  if (downed.length >= MOST_DOWN) {
    const old = downed.find((q) => q.down.still && dist(q, drive || foot) > 35);
    if (!old) return;
    stand(old);
  }
  const pace = hypot(x, z) || 0.1, base = p.y;
  for (const w of p.walls) {
    const i = walls.indexOf(w);
    if (i >= 0) walls.splice(i, 1);
  }
  p.lamps.forEach((i) => lampLit(i, false));
  const scatter = p.mates ? 0.35 : p.kind === 'tree' ? 0.6 : 0.08, bend = (Math.random() - 0.5) * 2 * scatter, way = atan2(x, z) + bend,
    // Rooted things fall over where they stand. Loose ones fly.
    go = p.kind === 'tumble' ? pace * (0.75 + Math.random() * 0.3) : p.kind === 'post' && pace > 9 ? pace * 0.4 : pace * 0.1;
  p.down = {
    g: lift(p, base),
    base,
    way,
    x: p.x,
    z: p.z,
    y: base + (p.kind === 'tumble' ? p.h / 2 : 0),
    vx: sin(way) * go,
    vz: cos(way) * go,
    vy: p.kind === 'tumble' ? min(7, 1 + pace * 0.24) : p.kind === 'post' && pace > 9 ? min(4, pace * 0.15) : 0,
    angle: 0,
    spin: p.kind === 'tumble' ? (pace * 0.4) / max(0.6, p.h) + 1 : min(2.6, 0.35 + (pace * 0.55) / max(2, p.h * 0.6)),
    time: 0,
    kickAt: 0,
    still: false,
    landed: false,
  };
  downed.push(p);
  crash(p, pace);
  if (p.sort === 'tree') leafFall(p.x, base + p.h * 0.75, p.z, 9, p.r);
  for (const q of p.mates || []) topple(q, x, z);
}
function leafFall(x, y, z, n, r) {
  if (!gl) return;
  const dim = look.night ? 0.2 : 1;
  for (let i = 0; i < n; i++)
    puff(x + (Math.random() - 0.5) * r * 2, y + (Math.random() - 0.5) * r, z + (Math.random() - 0.5) * r * 2, Math.random() * 3 - 1.5, Math.random() * 3 - 1.5, 0.36 * dim, 0.45 * dim, 0.14 * dim, 0.8, 0.35, 1.1);
}
function touching(p, x, z, r) {
  return p.walls.length ? p.walls.some((w) => inside(x, z, w, r)) : hypot(x - p.x, z - p.z) < r + p.r;
}
// Called before the car moves, so that a fast car goes through instead of stopping dead.
function bowl(v, nx, nz, a) {
  const go = travel(v), pace = hypot(go.x, go.z);
  if (pace < 1.2) return;
  const r = v.w + 0.14;
  for (const p of downed) {
    const f = p.down;
    if (t < f.kickAt || p.kind === 'drop' || v.lift > 0.8) continue;
    const dx = f.x - nx, dz = f.z - nz, X = dx * cos(a) - dz * sin(a), Z = dx * sin(a) + dz * cos(a);
    if (abs(X) > v.w + p.r * 0.6 || abs(Z) > v.L + p.r * 0.6 || dx * go.x + dz * go.z < 0) continue;
    if (f.vx * go.x + f.vz * go.z > 0.8 * pace * pace) continue;
    f.kickAt = t + 0.35;
    f.still = false;
    f.vx = go.x * 0.8;
    f.vz = go.z * 0.8;
    if (p.kind === 'tumble') {
      f.landed = false;
      f.vy = min(4, 0.8 + pace * 0.15);
      f.spin = 1.5 + pace * 0.25;
    }
    crash(p, pace * 0.5);
  }
  const I = cellOf(nx), J = cellOf(nz);
  for (let i = I - 1; i <= I + 1; i++)
    for (let j = J - 1; j <= J + 1; j++)
      for (const p of nearProps.get(i + '/' + j) || []) {
        if (p.down || p.kind === 'drop' || pace < p.tough / Math.sqrt(handling[v.type].mass) || abs(height(nx, nz) + v.lift - p.y) > p.h) continue;
        if (![-1, 0, 1].some((e) => touching(p, nx - sin(a) * e * (v.L - r), nz - cos(a) * e * (v.L - r), r))) continue;
        if ((p.x - v.x) * go.x + (p.z - v.z) * go.z < -pace * 0.8) continue;
        topple(p, go.x, go.z);
        if (!p.down) continue;
        const k = min(0.55, (1.3 * p.mass) / (p.mass + handling[v.type].mass));
        setTravel(v, go.x * (1 - k), go.z * (1 - k));
        const X = (p.x - v.x) * cos(a) - (p.z - v.z) * sin(a);
        v.yaw += clamp(X / v.w, -1, 1) * k * -1.4;
        v.pitchRate -= k * 2;
        if (mode !== 'run' && t > quipAt && quips[p.sort]) {
          quipAt = t + 6;
          const q = quips[p.sort], stall = p.sort === 'stall';
          message('“' + q[Math.floor(Math.random() * q.length)] + '”' + (stall ? '   ·   Lose the Gardaí' : ''), 2.4);
        }
        if (mode === 'free' && p.sort === 'stall') {
          if (heat <= 0) chase(v);
          else heat = max(heat, 18);
        }
        return;
      }
}
const propAxis = new T.Vector3(),
  propMid = new T.Vector3();
function runProps(dt) {
  const me = drive || foot;
  for (const p of [...downed]) {
    const f = p.down;
    if (!f) continue;
    if (f.still) {
      // Out of sight, the council puts it back up.
      if (dist(f, me) > 190 && dist(p, me) > 190) stand(p);
      continue;
    }
    f.time += dt;
    if (p.kind === 'drop') {
      const k = min(1, f.time / 1.1);
      f.g.scale.y = 1 - 0.985 * k * k;
      f.g.position.y = f.base + 0.05;
      f.still = k === 1;
      continue;
    }
    slideProp(p, f, dt);
    if (p.kind === 'tumble') tumbleProp(p, f, dt);
    else fallProp(p, f, dt);
    propAxis.set(cos(f.way), 0, -sin(f.way));
    f.g.quaternion.setFromAxisAngle(propAxis, f.angle);
    propMid.set(0, p.kind === 'tumble' ? p.h / 2 : 0, 0).applyQuaternion(f.g.quaternion);
    f.g.position.set(f.x - propMid.x, f.y - propMid.y, f.z - propMid.z);
  }
}
function slideProp(p, f, dt) {
  if (!f.vx && !f.vz) return;
  const x = f.x + f.vx * dt, z = f.z + f.vz * dt;
  if (x < -2860 || x > 719 || z < -470 || z > 1580 || walls.some((b) => inside(x, z, b, min(0.4, p.r)))) {
    f.vx *= -0.35;
    f.vz *= -0.35;
  } else {
    f.x = x;
    f.z = z;
  }
}
function rub(f, n) {
  const v = hypot(f.vx, f.vz), k = v > n ? 1 - n / v : 0;
  f.vx *= k;
  f.vz *= k;
  return v * k;
}
// Trees, lamps and signs hinge at the foot. A fast hit knocks a post clean off the ground.
function fallProp(p, f, dt) {
  const ground = height(f.x, f.z), sx = sin(f.way), sz = cos(f.way), reach = p.h * 0.75;
  f.vy -= 9.8 * dt;
  f.y += f.vy * dt;
  let moving = 1;
  if (f.y <= ground) {
    f.y = ground;
    f.vy = 0;
    moving = rub(f, 8 * dt);
  }
  // Uphill it lands sooner. Beside a building it leans on the wall.
  let rest = p.rest - atan2(height(f.x + sx * reach, f.z + sz * reach) - ground, reach);
  const out = sin(f.angle) * p.h * 0.85 + 0.25, X = f.x + sx * out, Z = f.z + sz * out;
  if (f.angle > 0.12 && cos(f.angle) * p.h > 1 && buildingAt(X, Z)) rest = min(rest, f.angle);
  f.spin += (14 / max(2.2, p.h)) * sin(max(0.06, f.angle)) * dt;
  f.angle += f.spin * dt;
  if (f.angle >= rest) {
    f.angle = rest;
    if (f.spin > 0.5) {
      if (!f.landed) {
        thud(min(6, f.spin * 2.2));
        if (p.sort === 'tree') leafFall(f.x + sx * reach, ground + 1, f.z + sz * reach, 10, p.r);
      }
      f.landed = true;
      f.spin *= -0.24;
    } else {
      f.spin = 0;
      f.still = moving === 0 && f.y === ground;
    }
  }
}
function buildingAt(x, z) {
  for (let i = 0; i < buildings.length; i++) if (inside(x, z, walls[i], 0)) return true;
  return false;
}
// Benches, tubs, crates, sheep and stallholders bounce and roll.
function tumbleProp(p, f, dt) {
  const ground = height(f.x, f.z), prop = () => abs(cos(f.angle)) * p.h * 0.5 + abs(sin(f.angle)) * p.r;
  if (!f.landed) {
    f.vy -= 13 * dt;
    f.y += f.vy * dt;
    f.angle += f.spin * dt;
    const low = ground + prop();
    if (f.y < low) {
      f.y = low;
      if (f.vy < -1.6) {
        thud(min(4, -f.vy * 0.6));
        f.vy *= -0.38;
        f.vx *= 0.7;
        f.vz *= 0.7;
        f.spin *= 0.72;
      } else {
        f.landed = true;
        f.time = 0;
        f.goal = Math.round((f.angle + f.spin * 0.12) / (PI / 2)) * (PI / 2);
        if (p.rises && abs(cos(f.goal)) > 0.5) f.goal += PI / 2;
      }
    }
    return;
  }
  const pace = rub(f, 7 * dt);
  if (p.rises && f.time > 2) {
    // Sheep and stallholders are grand. They hop back up.
    const up = Math.round(f.goal / TAU) * TAU;
    f.angle += (up - f.angle) * min(1, dt * 8);
    f.y = ground + prop() + max(0, 0.5 * sin(min(PI, (f.time - 2) * 5)));
    f.still = f.time > 3.2;
    if (f.still) f.angle = up;
    return;
  }
  f.angle += (f.goal - f.angle) * min(1, dt * 9);
  f.y = ground + prop();
  f.still = !p.rises && !pace && abs(f.goal - f.angle) < 0.004;
}
