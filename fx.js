'use strict';
// Time of day, lamps, headlights, tyre marks and tyre smoke. Needs WebGL.
const looks = {
  Day: { sun: 2.65, tint: 0xffe1b5, fill: 1.69, sky: 0xc8e5ff, earth: 0xd6bda8, fog: [0.68, 0.725, 0.75], at: [-67, 45, 30], dusk: 0, night: 0 },
  Evening: { sun: 2.9, tint: 0xff9448, fill: 1.2, sky: 0xd0c3d6, earth: 0xc9a184, fog: [0.62, 0.4, 0.33], at: [-72, 21, 26], dusk: 1, night: 0 },
  Night: { sun: 0.42, tint: 0x9db8ff, fill: 0.66, sky: 0x7c98d2, earth: 0x4b4a5c, fog: [0.018, 0.028, 0.052], at: [-45, 62, 24], dusk: 0, night: 1 },
};
let clock = 'Day',
  look = looks.Day;
// Round soft sprites that share one shader: lamps, car lights and smoke.
function sprites(n, additive) {
  const g = new T.BufferGeometry(),
    at = new T.BufferAttribute(new Float32Array(n * 3), 3),
    tint = new T.BufferAttribute(new Float32Array(n * 4), 4),
    size = new T.BufferAttribute(new Float32Array(n), 1);
  g.setAttribute('position', at);
  g.setAttribute('tint', tint);
  g.setAttribute('size', size);
  const m = new T.Points(
    g,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: additive ? T.AdditiveBlending : T.NormalBlending,
      uniforms: { view: { value: 600 } },
      vertexShader: `attribute vec4 tint;attribute float size;uniform float view;varying vec4 c;
        void main(){c=tint;vec4 p=modelViewMatrix*vec4(position,1.);
          c.a*=1.-smoothstep(170.,330.,-p.z);
          gl_PointSize=size*view/max(.1,-p.z);gl_Position=projectionMatrix*p;}`,
      fragmentShader: `varying vec4 c;void main(){float d=length(gl_PointCoord-.5)*2.;
          float f=max(0.,1.-d);${additive ? 'f=f*f*.75+pow(f,9.);' : 'f=smoothstep(0.,.7,f);'}
          if(f*c.a<.004)discard;gl_FragColor=vec4(c.rgb,c.a*f);}`,
    })
  );
  m.frustumCulled = false;
  scene.add(m);
  return { m, at, tint, size, next: 0, n };
}
function put(s, i, x, y, z, r, g, b, a, size) {
  s.at.setXYZ(i, x, y, z);
  s.tint.setXYZW(i, r, g, b, a);
  s.size.setX(i, size);
}
function upload(s) {
  s.at.needsUpdate = s.tint.needsUpdate = s.size.needsUpdate = true;
}
const bulbs = sprites(lamps.length, true),
  beams = sprites((vehicles.length + 2) * 4, true),
  smoke = sprites(120, false),
  puffs = Array.from({ length: 120 }, () => ({ life: 0 }));
lamps.forEach(([x, y, z, s], i) => put(bulbs, i, x, y, z, 1, 0.74, 0.4, 1, s));
// Warm pools of light under the lamps, tilted to match the ground.
const pools = new T.InstancedMesh(
  new T.PlaneGeometry(2, 2),
  new T.MeshBasicMaterial({
    map: texture(64, 64, (c) => {
      const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, '#fff');
      g.addColorStop(0.35, '#8a8a8a');
      g.addColorStop(1, '#000');
      c.fillStyle = g;
      c.fillRect(0, 0, 64, 64);
    }, 1),
    color: 0xffa94f,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -8,
    fog: false,
  }),
  lamps.length
);
pools.frustumCulled = false;
scene.add(pools);
{
  const o = new T.Object3D(), up = new T.Vector3();
  lamps.forEach(([x, y, z, s], i) => {
    o.position.set(x, height(x, z) + 0.07, z);
    up.set(height(x - 2, z) - height(x + 2, z), 4, height(x, z - 2) - height(x, z + 2)).normalize();
    o.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), up);
    o.scale.setScalar(2.1 * s);
    o.updateMatrix();
    pools.setMatrixAt(i, o.matrix);
  });
}
const headlamp = new T.SpotLight(0xffe7bd, 0, 75, 0.62, 0.8, 0.7);
headlamp.visible = false;
scene.add(headlamp, headlamp.target);

function setClock(name) {
  clock = looks[name] ? name : 'Day';
  nightFall(false);
}
// Liam’s night modes borrow the Night look without changing the saved time of day.
function nightFall(on) {
  afterDark.on = on;
  look = looks[on ? 'Night' : clock];
  sun.color.setHex(look.tint);
  ambient.color.setHex(look.sky);
  ambient.groundColor.setHex(look.earth);
  sky.material.uniforms.dusk.value = look.dusk;
  sky.material.uniforms.night.value = nightLevel.value = look.night;
  skyTint.value.setRGB(...(look.night ? [0.1, 0.13, 0.22] : look.dusk ? [0.95, 0.66, 0.55] : [1, 1, 1]));
  glass.color.setHex(look.night ? 0x141c26 : 0x527487);
  const lit = !!gl && (look.night || look.dusk) > 0;
  bulbs.m.visible = beams.m.visible = pools.visible = lit;
  headlamp.visible = lit;
  pools.material.opacity = look.night ? 0.42 : 0.13;
  surface.style.filter = !gl && look.night ? 'brightness(.46) saturate(.82) hue-rotate(10deg)' : '';
  windowGlow.value = look.night ? 1 : 0.32 * look.dusk;
}
const marksMax = 360,
  marks = {
    at: new T.BufferAttribute(new Float32Array(marksMax * 12), 3),
    tint: new T.BufferAttribute(new Float32Array(marksMax * 16), 4),
    next: 0,
  };
{
  const g = new T.BufferGeometry(), ids = [];
  for (let i = 0; i < marksMax; i++) ids.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3);
  g.setAttribute('position', marks.at);
  g.setAttribute('color', marks.tint);
  g.setIndex(ids);
  const m = new T.Mesh(
    g,
    new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 })
  );
  m.frustumCulled = false;
  marks.mesh = m;
  if (gl) scene.add(m);
}
function wheelPoint(v, q) {
  const X = q.holder.position.x, Z = q.holder.position.z, x = v.x + X * cos(v.a) + Z * sin(v.a), z = v.z - X * sin(v.a) + Z * cos(v.a);
  return [x, height(x, z) + 0.035, z];
}
function puff(x, y, z, vx, vz, r, g, b, a, size, life) {
  const p = puffs[smoke.next];
  smoke.next = (smoke.next + 1) % puffs.length;
  Object.assign(p, { x: x + Math.random() * 0.5 - 0.25, y, z: z + Math.random() * 0.5 - 0.25, vx, vz, r, g, b, a, size, life, full: life });
}
let puffAt = 0;
function tyreEffects(dt) {
  const v = drive, pace = v ? hypot(v.speed, v.slip) : 0;
  const rubber = v && v.lift < 0.04 && pace > 3 && v.sliding > 0.12;
  if (rubber) {
    const back = v.tyres.filter((q) => q.j > 0), now = back.map((q) => wheelPoint(v, q)), old = v.skid;
    if (!old) v.skid = now;
    else if (hypot(now[0][0] - old[0][0], now[0][2] - old[0][2]) > 0.4) {
      const w = v.type === 1 ? 0.2 : 0.1, col = v.grass ? [0.1, 0.07, 0.03] : [0.012, 0.012, 0.014], alpha = v.sliding * (v.grass ? 0.5 : 0.62) * (1 - 0.7 * rain);
      now.forEach((n, i) => {
        const o = old[i], dx = n[0] - o[0], dz = n[2] - o[2], l = hypot(dx, dz) || 1, ux = (-dz / l) * w, uz = (dx / l) * w, k = marks.next * 4;
        if (l > 3) return;
        marks.at.setXYZ(k, o[0] - ux, o[1], o[2] - uz);
        marks.at.setXYZ(k + 1, o[0] + ux, o[1], o[2] + uz);
        marks.at.setXYZ(k + 2, n[0] - ux, n[1], n[2] - uz);
        marks.at.setXYZ(k + 3, n[0] + ux, n[1], n[2] + uz);
        for (let j = 0; j < 4; j++) marks.tint.setXYZW(k + j, ...col, alpha);
        marks.next = (marks.next + 1) % marksMax;
      });
      marks.at.needsUpdate = marks.tint.needsUpdate = true;
      v.skid = now;
    }
  } else if (v) v.skid = null;
  if (v && t > puffAt && v.lift < 0.04) {
    const wet = rain > 0.4 && !v.grass && pace > 7, dust = v.grass && pace > 5;
    if (wet || dust || (rubber && v.sliding > 0.25)) {
      puffAt = t + 0.028;
      const shade = look.night ? 0.16 : look.dusk ? 0.7 : 1, go = travel(v);
      for (const q of v.tyres) {
        if (q.j < 0) continue;
        const [x, y, z] = wheelPoint(v, q), c = dust && !wet ? [0.5, 0.42, 0.28] : wet ? [0.72, 0.78, 0.82] : [0.82, 0.82, 0.82];
        puff(x, y + 0.15, z, go.x * 0.25 + Math.random() - 0.5, go.z * 0.25 + Math.random() - 0.5, c[0] * shade, c[1] * shade, c[2] * shade,
          wet ? 0.1 : dust ? 0.2 : 0.17 * v.sliding + 0.05, wet ? 0.8 : 1, wet ? 0.45 : 1.1);
      }
    }
  }
  puffs.forEach((p, i) => {
    if (p.life > 0) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.z += p.vz * dt;
      p.y += 0.75 * dt;
    }
    const f = max(0, p.life) / (p.full || 1);
    put(smoke, i, p.x || 0, p.y || 0, p.z || 0, p.r || 0, p.g || 0, p.b || 0, f > 0 ? p.a * f : 0, (p.size || 0) * (1 + 2.6 * (1 - f)));
  });
  upload(smoke);
}
function carLights(p) {
  let i = 0;
  const strong = look.night ? 1 : 0.55;
  for (const v of vehicles) {
    const busy = v === drive || v.ai;
    const seen = busy && v.root.visible && dist(v, p) < 200, dx = cam.position.x - v.x, dz = cam.position.z - v.z, d = hypot(dx, dz) || 1;
    // Lamps only show from the side they face.
    const facing = (-sin(v.a) * dx - cos(v.a) * dz) / d;
    for (const end of [-1, 1]) {
      const f = seen ? clamp(end < 0 ? facing * 1.6 : -facing * 1.6, 0, 1) * strong : 0;
      for (const s of [-1, 1]) {
        const X = s * (v.w - 0.24), Z = end * (v.L + 0.12), y = v.type === 1 ? 1.2 : 0.66;
        put(beams, i++, v.x + X * cos(v.a) + Z * sin(v.a), v.root.position.y + y, v.z - X * sin(v.a) + Z * cos(v.a),
          1, end < 0 ? 0.88 : 0.1, end < 0 ? 0.66 : 0.05, f * (end < 0 ? 0.95 : 0.6), end < 0 ? 1.7 : 0.8);
      }
    }
  }
  upload(beams);
  headlamp.intensity = drive ? (look.night ? (afterDark.high ? 60 : 24) : 3) : 0;
  if (drive) {
    const v = drive, y = v.root.position.y, z = v.L + 0.2;
    headlamp.position.set(v.x - sin(v.a) * z, y + 3.4, v.z - cos(v.a) * z);
    const far = look.night && afterDark.high ? 38 : 15, X = v.x - sin(v.a) * far, Z = v.z - cos(v.a) * far;
    headlamp.distance = far > 15 ? 130 : 75;
    headlamp.target.position.set(X, height(X, Z), Z);
  }
}
function effects(dt, p) {
  if (!gl) return;
  seaTime.value = t % 6283;
  tyreEffects(dt);
  const k = renderer.domElement.height * 0.5 * cam.projectionMatrix.elements[5];
  for (const s of [bulbs, beams, smoke]) s.m.material.uniforms.view.value = k;
  if (headlamp.visible) carLights(p);
}
setClock('Day');
