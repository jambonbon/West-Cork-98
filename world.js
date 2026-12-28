'use strict';
const T = THREE,
  $ = (s) => document.getElementById(s),
  PI = Math.PI,
  TAU = PI * 2,
  { sin, cos, hypot, atan2, abs, min, max } = Math,
  clamp = (n, a, b) => max(a, min(n, b)),
  dist = (a, b) => hypot(a.x - b.x, a.z - b.z);
// Phones get smaller textures and shadows. Text prompts name the button on screen.
const touchy = matchMedia('(pointer: coarse)').matches,
  prompt2 = (key, tap) => (touchy ? tap : key);
let seed = 1998;
function rand() {
  return (seed = (seed * 16807) % 2147483647) / 2147483647;
}
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(65, 1, 0.075, 2100),
  surface = document.createElement('canvas'),
  gl =
    surface.getContext('webgl2', { antialias: true, powerPreference: 'high-performance' }) ||
    surface.getContext('webgl', { antialias: true }),
  renderer = gl ? new T.WebGLRenderer({ canvas: surface, context: gl, antialias: true }) : software(surface);
const lite = !!gl && touchy;
$('game').append(renderer.domElement);
// Canvas copies are released after upload, so a lost context needs a fresh page.
surface.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  $('lost').hidden = false;
});
$('reload').onclick = () => location.reload();
let sharpness = lite ? 1.8 : 1.4;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
function resize() {
  cam.aspect = innerWidth / innerHeight;
  cam.updateProjectionMatrix();
  renderer.setPixelRatio(min(devicePixelRatio, sharpness, 1700 / innerWidth));
  renderer.setSize(innerWidth, innerHeight);
}
resize();
window.onresize = resize;
const sun = new T.DirectionalLight(0xffe1b5, 2.6),
  ambient = new T.HemisphereLight(0xc8e5ff, 0xd6bda8, 1.69);
sun.castShadow = true;
sun.shadow.mapSize.setScalar(lite ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -56, right: 56, bottom: -56, top: 56, near: 1, far: 240 });
sun.shadow.normalBias = 0.035;
sun.shadow.bias = -0.00015;
scene.add(sun, sun.target, ambient);
scene.fog = new T.FogExp2(0xf1dfca, 0.0033);
// Shared by the ground, car paint and windows. fx.js sets them for the time of day.
const skyTint = { value: new T.Color(1, 1, 1) },
  seaTime = { value: 0 },
  nightLevel = { value: 0 },
  windowGlow = { value: 0 },
  lamps = [];
// Remember where a lamp hangs so that it can glow after dark.
function lampAt(g, x, y, z, size) {
  g.updateWorldMatrix(true, false);
  const p = g.localToWorld(new T.Vector3(x, y, z));
  if (making) making.lamps.push(lamps.length);
  lamps.push([p.x, p.y, p.z, size]);
}
// Light some of the painted windows. The grid matches the one used to paint them.
function glowWindows(m, cols, rows, top, seed, shop) {
  if (!gl) return m;
  m.onBeforeCompile = (shader) => {
    shader.uniforms.glow = windowGlow;
    shader.uniforms.grid = { value: new T.Vector4(cols, rows, top, seed % 97) };
    shader.uniforms.shopfront = { value: new T.Vector2(...(shop || [0, 0])) };
    shader.fragmentShader =
      'uniform float glow;uniform vec4 grid;uniform vec2 shopfront;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `if(glow>0.){
          float down=1.-vMapUv.y,lit=0.;
          if(down<grid.z){
            vec2 g=vec2(vMapUv.x*grid.x,down/grid.z*grid.y),c=floor(g),f=g-c;
            vec2 w=step(vec2(.265,.22),f)*step(f,vec2(.735,.81));
            float r=fract(sin(dot(c,vec2(12.98,78.23))+grid.w*3.7)*43758.54);
            lit=w.x*w.y*step(.52,r)*(.55+.45*r);
          }else{
            float f=(down-grid.z)/(1.-grid.z);
            lit=step(shopfront.x,vMapUv.x)*step(vMapUv.x,shopfront.y)*step(.31,f)*step(f,.82);
          }
          outgoingLight+=vec3(1.,.6,.24)*lit*glow*(.28+1.5*diffuseColor.rgb);
        }
        #include <opaque_fragment>`
      );
  };
  m.customProgramCacheKey = () => 'windows';
  return m;
}
const matCache = new Map(),
  unit = new T.BoxGeometry(),
  round = new T.DodecahedronGeometry(1, 0),
  tube = new T.CylinderGeometry(1, 1, 1, 12),
  planeGeo = new T.PlaneGeometry();
function paint(c) {
  if (c.isMaterial) return c;
  if (!matCache.has(c)) matCache.set(c, new T.MeshLambertMaterial({ color: c }));
  return matCache.get(c);
}
// Things a car can knock over. Everything built between prop() and endProp() belongs to that prop.
// kind: tree and post hinge at the foot, tumble flies and rolls, drop falls flat. h is height and r is half width.
const props = [];
let making = null;
function prop(kind, sort, g, lx, lz, o) {
  g.updateWorldMatrix(true, false);
  const at = g.localToWorld(new T.Vector3(lx, o.up || 0, lz));
  making = { kind, sort, x: at.x, y: at.y, z: at.z, rest: 1.52, tough: 1.5, mass: 0.06, r: 0.3, ...o, parts: [], signs: [], walls: [], lamps: [], down: null };
  props.push(making);
  return making;
}
function endProp() {
  making = null;
}
function treeProp(x, z, s) {
  const y = height(x, z);
  making = { kind: 'tree', sort: 'tree', x, y, z, h: 6.4 * s, r: 0.3, rest: 1.3, tough: 2.5 + 2 * s, mass: 0.15 * s * s, parts: [], signs: [], walls: [], lamps: [], down: null };
  props.push(making);
}
function group(p, x = 0, y = 0, z = 0, a = 0) {
  let m = new T.Group();
  p.add(m);
  m.position.set(x, y, z);
  m.rotation.y = a;
  return m;
}
function mesh(p, g, c, x, y, z, w = 1, h = 1, d = 1) {
  let m = new T.Mesh(g, paint(c));
  if (making) m.userData.prop = making;
  p.add(m);
  m.position.set(x, y, z);
  m.scale.set(w, h, d);
  m.castShadow = m.receiveShadow = true;
  return m;
}
function box(p, c, ...v) {
  return mesh(p, unit, c, ...v);
}
function orb(p, c, ...v) {
  return mesh(p, round, c, ...v);
}
function cyl(p, c, x, y, z, r, h) {
  return mesh(p, tube, c, x, y, z, r, h, r);
}
function flat(p, c, x, y, z, w, h) {
  let m = mesh(p, planeGeo, c, x, y, z, w, h);
  m.castShadow = false;
  return m;
}
function line3(p, c, x, y, z, X, Y, Z, r) {
  let q = new T.Vector3(X - x, Y - y, Z - z),
    o = cyl(p, c, (x + X) / 2, (y + Y) / 2, (z + Z) / 2, r, q.length());
  o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), q.normalize());
  return o;
}
function texture(w, h, draw, k = lite ? (max(w, h) >= 512 ? 0.5 : 0.67) : 1) {
  let a = document.createElement('canvas');
  a.width = Math.round(w * k);
  a.height = Math.round(h * k);
  const c = a.getContext('2d');
  c.scale(a.width / w, a.height / h);
  draw(c, w, h);
  let t = new T.CanvasTexture(a);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  // The graphics card holds its own copy, so drop ours after the upload.
  if (gl) t.onUpdate = () => (a.width = a.height = 0);
  return t;
}
function label(p, txt, c, x, y, z, w, h, ink = '#fff3d4', font = 'bold 80px Georgia') {
  let t = texture(768, 128, (a, W, H) => {
    a.fillStyle = c;
    a.fillRect(0, 0, W, H);
    a.fillStyle = ink;
    a.textAlign = 'center';
    a.textBaseline = 'middle';
    a.font = font;
    a.fillText(txt, W / 2, 67, W - 30);
  });
  return flat(p, new T.MeshLambertMaterial({ map: t }), x, y, z, w, h);
}
// Batch the fixed pieces into vertex-coloured geometry, leaving moving parts separate.
// Foliage colours carry a sway flag in their fourth channel. Compact number formats save phone memory.
function bake(p, foliage = null) {
  p.updateWorldMatrix(true, true);
  let inv = p.matrixWorld.clone().invert(),
    items = [],
    v = [],
    n = [],
    c = [],
    cuts = [],
    pt = new T.Vector3();
  p.traverse((m) => {
    if (!m.isMesh || m.material.map || m.material.transparent || m.material.isMeshBasicMaterial) return;
    const g = m.geometry,
      leafy = m.geometry === round,
      mat = inv.clone().multiply(m.matrixWorld),
      nm = new T.Matrix3().getNormalMatrix(mat),
      co = m.material.color,
      start = v.length / 3;
    for (let i = 0; i < (g.index ? g.index.count : g.attributes.position.count); i++) {
      let j = g.index ? g.index.getX(i) : i;
      pt.fromBufferAttribute(g.attributes.position, j).applyMatrix4(mat);
      v.push(pt.x, pt.y, pt.z);
      pt.fromBufferAttribute(g.attributes.normal, j).applyNormalMatrix(nm);
      n.push(pt.x, pt.y, pt.z);
      c.push(co.r, co.g, co.b);
      if (gl) c.push(leafy && co.g > co.r * 1.14 && co.g > co.b * 1.45 ? 0 : 1);
    }
    items.push(m);
    // Neighbouring pieces of one prop share a single cut.
    const whose = m.userData.prop, prior = cuts[cuts.length - 1];
    if (whose && prior && prior.whose === whose && prior.start + prior.count === start) prior.count = v.length / 3 - prior.start;
    else if (whose) cuts.push({ whose, start, count: v.length / 3 - start });
  });
  items.forEach((m) => m.removeFromParent());
  let g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
  if (gl) {
    const small = new Int8Array((n.length / 3) * 4);
    for (let i = 0; i < n.length; i++) small[Math.floor(i / 3) * 4 + (i % 3)] = Math.round(n[i] * 127);
    g.setAttribute('normal', new T.BufferAttribute(small, 4, true));
    g.setAttribute('color', new T.BufferAttribute(Uint16Array.from(c, (x) => Math.round(clamp(x, 0, 1) * 65535)), 4, true));
  } else {
    g.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  }
  const out = mesh(p, g, foliage || new T.MeshLambertMaterial({ vertexColors: true }), 0, 0, 0);
  for (const { whose, start, count } of cuts) whose.parts.push({ mesh: out, start, count });
  return out;
}
const panorama=makeSkylight(), sky=skyDome(panorama);
scene.add(sky);

const world = group(scene),
  walls = [],
  roads = BANTRY.roads.map(([name, w, pts, oneway]) => ({ name, w, pts, oneway })),
  buildings = BANTRY.houses,
  coast = BANTRY.sea;
const segments = [];
for (let r of roads)
  for (let i = 1; i < r.pts.length; i++) {
    let [x, z] = r.pts[i - 1],
      [X, Z] = r.pts[i],
      dx = X - x,
      dz = Z - z,
      l = dx * dx + dz * dz;
    if (l > 0) segments.push({ x, z, dx, dz, l, r });
  }
function closest(x, z) {
  let best = Infinity,
    out;
  for (let s of segments) {
    let t = clamp(((x - s.x) * s.dx + (z - s.z) * s.dz) / s.l, 0, 1),
      X = s.x + s.dx * t,
      Z = s.z + s.dz * t,
      d = (x - X) ** 2 + (z - Z) ** 2;
    if (d < best) {
      best = d;
      out = { s, X, Z, t };
    }
  }
  out.d = Math.sqrt(best);
  return out;
}
function roadDist(x, z) {
  const q = closest(x, z);
  return q.d - q.s.r.w / 2;
}
function polygonTest(x, z, q, r = 0) {
  let f = false;
  for (let i = 0, j = q.length - 1; i < q.length; j = i++) {
    let a = q[i][0],
      b = q[i][1],
      u = q[j][0] - a,
      v = q[j][1] - b;
    if (b > z != q[j][1] > z && x < a + (u * (z - b)) / v) f = !f;
    if (r) {
      let t = clamp(((x - a) * u + (z - b) * v) / (u * u + v * v || 1), 0, 1);
      if ((x - a - t * u) ** 2 + (z - b - t * v) ** 2 < r * r) return true;
    }
  }
  return f;
}
function block(x, z, w, d) {
  const wall = [x - w / 2, x + w / 2, z - d / 2, z + d / 2];
  walls.push(wall);
  if (making) making.walls.push(wall);
}
for (let [q] of buildings) {
  let X = q.map((p) => p[0]),
    Z = q.map((p) => p[1]);
  walls.push([min(...X), max(...X), min(...Z), max(...Z), q]);
}
function inside(x, z, b, r) {
  return (
    x > b[0] - r && x < b[1] + r && z > b[2] - r && z < b[3] + r && (!b[4] || polygonTest(x, z, b[4], r))
  );
}
function hit(x, z, r) {
  return (
    x < -2860 + r ||
    x > 719 - r ||
    z < -470 + r ||
    z > 1580 - r ||
    (x < -68 && polygonTest(x, z, coast, r)) ||
    walls.some((b) => inside(x, z, b, r))
  );
}
function height(x, z) {
  let X = clamp((x + 2880) / 16, 0, 229.999),
    Z = clamp((z + 560) / 16, 0, 134.999),
    i = Math.floor(X),
    j = Math.floor(Z),
    u = X - i,
    v = Z - j,
    h = BANTRY.ht;
  // Use the same triangle diagonal as the terrain mesh.
  return u + v <= 1
    ? h[j][i] * (1 - u - v) + h[j][i + 1] * u + h[j + 1][i] * v
    : h[j + 1][i + 1] * (u + v - 1) + h[j][i + 1] * (1 - v) + h[j + 1][i] * (1 - u);
}
const square = [
  [-68, -39],
  [-50, -89],
  [-24, -89],
  [111, -24],
  [125, 6],
  [110, 42],
  [84, 36],
  [-11, -14],
  [-58, -12],
];
function path2(c, q) {
  c.beginPath();
  for (let i = 0; i < q.length; i++) c.lineTo(q[i][0], q[i][1]);
}
function fill2(c, q, color) {
  path2(c, q);
  c.closePath();
  c.fillStyle = color;
  c.fill();
}
function stroke2(c, q, color, w) {
  path2(c, q);
  c.strokeStyle = color;
  c.lineWidth = w;
  c.stroke();
}
function painted(w, h, fn, unlit = false, k) {
  let t = texture(w, h, fn, k);
  t.image.painted = true;
  return unlit ? new T.MeshBasicMaterial({ map: t }) : new T.MeshLambertMaterial({ map: t });
}
const tileMeshes = [];
function patch(tx, tz) {
  const side = 160,
    x = tx * side,
    z = tz * side;
  let scale =
    x >= -320 && x < 480 && z >= -160 && z < 320
      ? (x>=-160 && x<=160 && z<160 ? 8 : 6)
      : x >= -480 && x <= 480 && z >= -320 && z < 480
        ? 3
        : 1.6;
  if(x<-320 && driveLine.some(([a,b])=>abs(a-x-80)<133 && abs(b-z-80)<133))scale=gl?6:5;
  if(x>=-960&&x<=-640&&z>=160&&z<=480)scale=7;
  if(x < -1920||z>=1120)scale=localScale8();
  function localScale8(){return (project8(outerDrive,x+80,z+80).d<130 || project8(south71,x+80,z+80).d<130 || hypot(x+2358,z-262)<285)?4:1;}
  const local = roads.filter((r) =>
      r.pts.some(([a, b]) => a > x - 145 && a < x + side + 145 && b > z - 145 && b < z + side + 145)
    );
  // Each tile has its own noise stream, so tiles can be painted in any order.
  const paintAt = (scale) => {
  const keep = seed, width = Math.round(scale * side);
  seed = 7919 + (tx + 20) * 104729 + (tz + 20) * 1299709;
  const surf = painted(width, width, (c, W, H) => {
    c.scale(scale, scale);
    c.translate(-x, -z);
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.fillStyle = '#80964d';
    c.fillRect(x, z, side, side);
    for (let i = 0; i < 26; i++) {
      c.fillStyle = ['#354b1811', '#acb24429', '#a4bc6228'][i % 3];
      c.beginPath();
      c.ellipse(x + rand() * side, z + rand() * side, rand() * 60 + 8, rand() * 32 + 2, -0.33, 0, TAU);
      c.fill();
    }
    for (let r of local) stroke2(c, r.pts, '#687836', r.w + 6.6);
    fill2(c, square, '#a8a398');
    layStone(c,x,z,side,square);
    // Stone paving radiates out from the plinth, across both ground tiles.
    if(x < 84 && x+side > 66 && z < 9 && z+side > -9){
      c.save();
      c.translate(75,0);
      for(let j=0;j<7;j++){
        const count=12+j*4, radius=1.6+j*.76;
        for(let k=0;k<count;k++){
          const a=(k+.5*(j%2))*TAU/count, b=a+TAU/count;
          c.beginPath();
          c.arc(0,0,radius,a,b);
          c.arc(0,0,radius+.76,b,a,true);
          c.closePath();
          c.fillStyle=j===6||j===1?'#8c877f':['#bdb5a8','#c5bbae','#bcb4a6','#b9b1a6'][(j*3+k)%4];
          c.fill();
          c.strokeStyle='#847a6e';
          c.lineWidth=.066;
          c.stroke();
        }
      }
      c.restore();
    }
    for (let r of local)
      if (
        [
          'New Street',
          'Wolfe Tone Square',
          'Main Street',
          'Marino Street',
          'Barrack Street',
          'William Street',
          'High Street',
          'Bridge Street',
        ].includes(r.name)
      )
        stroke2(c, r.pts, '#aaa79b', r.w + 14.2);
    for (let [q, k, st] of buildings)
      if (q[0][0] > -120 && q[0][0] < 340 && q[0][1] > -90 && q[0][1] < 235) stroke2(c, q, '#aaa79b', 7);
    for (let r of local) stroke2(c, r.pts, '#a5a399', r.w + 3.9);
    fill2(c, coast, '#28748a');
    if (x < 0 && z < 400) {
      c.save();
      path2(c, coast);
      c.clip();
      for (let i = 0; i < 1350; i++) {
        c.fillStyle = i % 2 ? '#b8e4de50' : '#11394933';
        c.fillRect(x + rand() * side, z + rand() * side, 1 + rand() * 6, 0.22 + rand() * 0.31);
      }
      c.restore();
      stroke2(c, coast, '#807864', 0.89);
      stroke2(c, coast, '#cec3a8', 0.52);
    }
    for (let [q] of buildings) {
      if (abs(q[0][0] - x - 80) > 125 || abs(q[0][1] - z - 80) > 125) continue;
      fill2(c, q, '#6a685a');
      stroke2(c, q, '#34261544', 2.1);
    }
    for (let r of local) stroke2(c, r.pts, '#ddd1bb', r.w + 0.34);
    for (let r of local) stroke2(c, r.pts, '#55585a', r.w);
    for (let r of local) {
      if(r.pts===westRoad || r.pts===south71 || (r.name==='The Quay' && r.pts.length>5)){
        stripes8(c,r);
        for(let w of [2.78,1.22]) {
          stroke2(c,r.pts,'#18212c1c',w*2);
          stroke2(c,r.pts,'#bdc1c009',w*1.6);
        }
        continue;
      }
      if (r.w < 6.2 || r.name==='Bantry House' || r.name==='Westlodge Hotel') continue;
      c.lineCap = 'butt';
      if (!r.oneway && r.w >= 6.8) {
        c.setLineDash([2.9, 3.8]);
        stroke2(c, r.pts, '#ece8d1', 0.165);
        c.setLineDash([]);
      }
      for (let i = 1; i < r.pts.length; i++) {
        let [ax, az] = r.pts[i - 1],
          [bx, bz] = r.pts[i],
          len = hypot(bx - ax, bz - az),
          ang = atan2(bz - az, bx - ax);
        if (len < 5) continue;
        c.save();
        c.translate(ax, az);
        c.rotate(ang);
        for (let s of [-1, 1]) {
          c.fillStyle = '#34323324';
          c.fillRect(0, s * 1.35 - 0.48, len, 1.14);
          c.fillStyle = r.name === 'Wolfe Tone Square' || r.name === 'New Street' ? '#dca93f' : '#e1decb';
          c.fillRect(
            i === 1 ? 3 : 0.1,
            s * (r.w / 2 - 0.38),
            len - (i === 1 ? 3 : 0) - (i === r.pts.length - 1 ? 3 : 0.12),
            0.137
          );
        }
        if (r.oneway && len > 24) {
          c.translate(len * 0.55, 0);
          fill2(
            c,
            [
              [-1, -0.13],
              [0.15, -0.13],
              [0.15, -0.6],
              [1.5, 0],
              [0.15, 0.6],
              [0.15, 0.13],
              [-1, 0.13],
            ],
            '#f6f0dc'
          );
        }
        c.restore();
      }
    }
    for (let [a, b, ang] of [
      [53, 10, 0.48],
      [114, 40, 0.44],
      [176, 67, 0.44],
      [95, -18, 0.38],
      [-155, -1, -0.11],
      [270, 138, 0.79],
    ]) {
      c.save();
      c.translate(a, b);
      c.rotate(ang);
      c.fillStyle = '#e7e1ca';
      for (let j = -3; j <= 3; j++) c.fillRect(-1.45, j * 0.88 - 0.24, 2.9, 0.45);
      c.restore();
    }
    if (!gl) {
      for (let [q] of buildings) {
        if (abs(q[0][0] - x - 80) > 124 || abs(q[0][1] - z - 80) > 124) continue;
        c.save();
        c.translate(4.5, -3.3);
        fill2(c, q, '#131f3845');
        c.restore();
        for (let j = 0; j < q.length; j++) {
          let [a, b] = q[j],
            [r, s] = q[(j + 1) % q.length];
          if ((r - a) * -3.3 - (s - b) * 4.5 < 0)
            fill2(
              c,
              [
                [a, b],
                [r, s],
                [r + 4.5, s - 3.3],
                [a + 4.5, b - 3.3],
              ],
              '#14223937'
            );
        }
      }
    }
    plazaShadows(c,x,z,side);coastPaint(c,x,z);gardenPaint(c,x,z);roadArt8(c,x,z);
    let im = c.getImageData(0, 0, W, H),
      d = im.data;
    const waves=Float32Array.from({length:W},(_,i)=>sin(.13*i)*2);
    for (let i = 0; i < d.length; i += 4) {
      let n = (rand() - 0.5) * 14;
      // Surface patina and fine aggregate.
      if(scale>=5){
        const u=(i/4)%W, v=Math.floor(i/(4*W));
        n+=waves[u]+waves[v]+2*sin(.091*u+waves[v]);
        if(d[i]<106 && d[i+2]>=d[i])n*=1.44;
      }
      d[i] += n;
      d[i + 1] += n;
      d[i + 2] += n;
    }
    c.putImageData(im, 0, 0);
  }, false, 1);
  seed = keep;
  return surf;
  };
  const surf = paintAt(gl ? (lite ? 0.6 : 1) : scale);
  surf.userData.street=true;
  if(gl)wetSurface(surf);
  let geom = new T.PlaneGeometry(side, side, 10, 10);
  geom.rotateX(-PI / 2);
  let pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setY(i, height(x + 80 + pos.getX(i), z + 80 + pos.getZ(i)));
  geom.computeVertexNormals();
  let m = mesh(scene, geom, surf, x + 80, 0, z + 80);
  m.castShadow = false;
  const base = surf.map;
  m.userData.sharp = !gl;
  m.userData.paint = () => {
    const once = paintAt(lite ? scale * 0.5 : scale);
    surf.map = once.map;
    once.dispose();
    m.userData.sharp = true;
  };
  m.userData.blur = () => {
    surf.map.dispose();
    surf.map = base;
    m.userData.sharp = false;
  };
  tileMeshes.push(m);
}
// Sharpen the ground nearest to the player first. Phones keep only nearby tiles.
function sharpen(p, all = false) {
  const reach = all ? 135 : lite ? 250 : 3000;
  let best = null, far = reach;
  for (const m of tileMeshes) {
    const d = hypot(m.position.x - p.x, m.position.z - p.z);
    if (!m.userData.sharp) {
      if (all && d < reach) m.userData.paint();
      else if (d < far) { far = d; best = m; }
    } else if (lite && d > 420) m.userData.blur();
  }
  if (!all && best) best.userData.paint();
  return !!best;
}
for(let tx=-5;tx<=4;tx++)for(let tz=-3;tz<=6;tz++)patch(tx,tz);
const townSeed=2038898973;
for(let tx=-12;tx<-5;tx++)for(let tz=-3;tz<=6;tz++)patch(tx,tz);
for(let tx=-18;tx<=4;tx++)for(let tz=-3;tz<=9;tz++)if(tx<-12||tz>=7)patch(tx,tz);
seed=townSeed;
const sea = {},
  asphalt = {};
for (let i = 0; i < 54; i++) {
  let a = (TAU * i) / 54,
    r = 985 + rand() * 230;
  // Preserve the deterministic scenery stream. The panorama now draws these ridges.
  rand();rand();rand();
}

// Render the painted Irish shopfronts from separate window, joinery and lettering layers.
const facadeCache = new Map(),
  paintwork = [
    '#eacda9',
    '#f4e3bd',
    '#e88d72',
    '#79b6bc',
    '#c4c985',
    '#ede4d9',
    '#eab952',
    '#afc6c3',
    '#c77965',
    '#e6b7b6',
    '#b7c8dd',
    '#efe5d6',
  ];
const joinery = ['#78372e', '#163c44', '#245641', '#8c251f', '#35314a', '#214772', '#4f3026'];
const trade = [
  'O’DRISCOLL’S',
  'BAY STORES',
  'T. DALY',
  'THE MARINER',
  'SULLIVAN',
  'HARBOUR BAR',
  'P. O’LEARY',
  'HARDWARE',
  'WEST CORK BOOKS',
  'KELLY & SONS',
  'COFFEE HOUSE',
  'THE WOOL SHOP',
  'GROCERY',
  'J. HAYES',
  'RYAN’S',
  'FRESH BREAD',
];
const specials = {
  'Anchor Tavern': ['#29313a', '#f7ede0', '#ab1f1b', 3],
  'Ma Murphy’s': ['#ffedbf', '#632322', '#7f2826', 3],
  'Julie’s Diner': ['#3886ae', '#eae9d9', '#ffffff', 2],
  'The Snug': ['#ebb48b', '#27222a', '#7f332d', 3],
  'The Quays': ['#fff7e6', '#1c2529', '#282225', 3],
  'Bantry Bay Hotel': ['#f3d9ae', '#1a3945', '#2a4350', 3],
  'Stella Cinema': ['#e6d3ac', '#9d3732', '#633326', 2],
  'Old Bantry Courthouse': ['#b2a898', '#777468', '#ded8ca', 2],
  'St Brendan The Navigator': ['#978e7c', '#6e6a5a', '#cbc4a7', 3],
  'St. Finbarrs': ['#9e8b7b', '#766854', '#e5d7c6', 3],
};
function facade(col, trim, frame, floors, shop, name, cols, side = false) {
  const key = [col, trim, frame, floors, shop, name, cols, side].join('|');
  if (facadeCache.has(key)) return facadeCache.get(key);
  let hero = !!specials[name],
    resolution = hero ? 1024 : shop ? 512 : 192;
  let m = painted(resolution, resolution, (c, w, h) => {
    c.scale(w / 600, h / 720);
    let rect = (color, x, y, W, H) => {
        c.fillStyle = color;
        c.fillRect(x, y, W, H);
      },
      text = (s, x, y, sz, color, width, font = 'Georgia') => {
        c.font = 'bold ' + sz + 'px ' + font;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillStyle = color;
        c.fillText(s, x, y, width);
      };
    rect(col, 0, 0, 600, 720);
    let patina=c.createLinearGradient(0,0,0,720);
    for(const [f,v] of [[0,'#24151080'],[.067,'#321a100d'],[.44,'#fff8dd11'],[.83,'#3724131f'],[1,'#23241d60']])patina.addColorStop(f,v);
    rect(patina,0,0,600,720);
    for(let i=0;i<36;i++)rect('#35271d0d',(i*157)%600,0,1+i%4,16+(i*91)%148);
    for(let x of [6,584]){rect('#221a1855',x+5,0,9,720);rect('#4e514a',x,0,8,720);rect('#c4b498',x,0,2,720);}
    if (name.startsWith('St Brendan') || name.includes('Finbarr') || name.includes('Courthouse'))
      for (let j = 0; j < 39; j++)
        for (let k = -1; k < 15; k++) {
          rect(rand() > 0.5 ? '#41341c35' : '#fffad428', k * 44 + 22 * (j % 2), j * 19, 42, 18);
        }
    let top = 720 - 720 / floors,
      fh = top / (floors - 1),
      cw = 600 / cols;
    let win = (x, y, W, H, outline = frame) => {
      rect('#211e1d44', x + 6, y + 5, W + 15, H + 19);
      rect(outline, x - 6, y - 6, W + 12, H + 14);
      let g = c.createLinearGradient(x, y, x + W * 0.2, y + H);
      g.addColorStop(0, '#1d2933');
      g.addColorStop(0.38, '#768c93');
      g.addColorStop(0.4, '#586b71');
      g.addColorStop(0.95, rand() > 0.76 ? '#b48352' : '#17232b');
      rect(g, x, y, W, H);
      rect('#e2d7b744', x + 3, y + 3, W * 0.19, H - 6);
      rect('#15171955', x, y, W, 11);
      rect('#e7dec6', x + W * 0.49, y, 3, H);
      rect('#f4eddd', x, y + H * 0.47, W, 5);
      rect(outline, x - 11, y + H + 6, W + 22, 9);
      rect('#221a1855', x - 11, y + H + 15, W + 22, 4);
    };
    for (let i = 0; i < floors - 1; i++)
      for (let j = 0; j < cols; j++) {
        if ((side && i === 1) || (side && j === 0)) continue;
        let W = cw * 0.47,
          H = fh * 0.59,
          x = cw * (j + 0.5) - W * 0.5,
          y = fh * (i + 0.22);
        if (name === 'The Snug') for (let k of [-0.31, 1.02]) rect(frame, x + k * W, y, W * 0.29, H);
        win(x, y, W, H);
      }
    let sh = c.createLinearGradient(0, 0, 0, 85);
    sh.addColorStop(0, '#2b1f19aa');
    sh.addColorStop(1, '#36211700');
    rect(sh, 0, 0, 600, 85);
    rect('#33271c99', 0, 0, 600, 11);
    rect('#faf1d868', 0, 12, 600, 6);
    rect('#2f271b66', 0, 702, 600, 18);
    if (shop && !side) {
      c.save();
      c.translate(0, top);
      c.scale(1, (720 - top) / 250);
      let ink = trim === '#f7ede0' || name === 'Julie’s Diner' ? '#152b44' : '#f9d99b',
        ma = name === 'Ma Murphy’s',
        anc = name === 'Anchor Tavern',
        diner = name === 'Julie’s Diner';
      rect(trim, 0, 0, 600, 250);
      rect('#140e1840', 0, 0, 600, 9);
      let face = ma ? '#f0d496' : trim;
      rect(face, 16, 10, 568, 48);
      text(name.toUpperCase(), 300, 36, ma ? 34 : 37, ma ? '#4c2117' : ink, ma ? 314 : 513);
      if (ma) {
        text('OFF LICENCE', 80, 35, 13, '#5b3324', 103);
        text('GROCERY', 518, 35, 14, '#5b3324', 97);
      }
      rect('#c59b57', 0, 60, 600, 3);
      rect('#100e1577', 0, 63, 600, 8);
      let door = anc ? 434 : 34,
        wx = anc ? 34 : 180;
      rect(anc ? '#812023' : '#191f23', door, 77, 132, 174);
      rect('#425158', door + 10, 86, 112, 83);
      rect('#15131466', door + 10, 177, 112, 66);
      rect('#d9ae6a', door + 105, 182, 12, 5);
      let gr = c.createLinearGradient(0, 74, 0, 212);
      gr.addColorStop(0, '#19242a');
      gr.addColorStop(0.53, '#34414a');
      gr.addColorStop(1, '#966541');
      rect(gr, wx, 76, 382, 131);
      for (let i = 0; i < 36; i++) {
        let x = wx + rand() * 359,
          y = rand() > 0.54 ? 186 : 151;
        rect(['#b9994a', '#77402b', '#1c3025', '#9d662c'][i % 4], x, y, 9 + rand() * 8, 19);
        rect('#e4cea6', x, y + 6, 10, 6);
      }
      for (let j = 0; j < 5; j++) rect('#ede4bf', wx + 12 + j * 75, 84, 59, 3);
      if (ma || anc) {
        for (let j = 0; j < 6; j++) {
          let x = wx + 11 + j * 57,
            y = 108 + rand() * 33;
          rect(j % 3 ? '#d8caa4' : '#c47b58', x, y, 44, 52);
          for (let l = 0; l < 4; l++) rect('#434040', x + 4, y + 11 + l * 7, 34, 2);
        }
      }
      rect('#bdddec24', wx, 78, 382, 128);
      const glazing=c.createLinearGradient(wx,80,wx+62,182);
      glazing.addColorStop(0,'#a2c6de66');glazing.addColorStop(.4,'#c7e4f61f');glazing.addColorStop(.41,'#15233449');glazing.addColorStop(1,'#36261e08');
      rect(glazing,wx,79,382,126);
      for(let j=0;j<5;j++){
        rect('#f6f7e229',wx+18+j*81,82,26,38);
        rect('#23383e45',wx+30+j*81,82,3,38);
        rect('#23383e45',wx+18+j*81,97,26,3);
      }
      for (let j = 1; j < (diner ? 5 : 3); j++) rect(trim, wx + (382 * j) / (diner ? 5 : 3), 76, 7, 130);
      rect('#f1e4c9', wx - 7, 206, 394, 6);
      for (let x of [6, 569]) {
        rect('#22181055', x, 8, 26, 242);
        rect('#fff5cc66', x + 5, 9, 7, 241);
      }
      if (diner) text('FISH  •  CHIPS  •  BURGERS', wx + 187, 232, 18, '#204681', 342, 'Arial');
      if (ma) text('BEER GARDEN     •     BAR SHOP', wx + 190, 104, 15, '#f3d7ab', 340);
      c.restore();
    } else if (!side) {
      for (let j = 0; j < cols; j++)
        if (j === 0) {
          rect(trim, 39, top + 44, cw * 0.61, 720 - top - 44);
          rect('#dfb56a', 47, top + 54, cw * 0.61 - 16, 27);
        } else win(cw * (j + 0.26), top + 38, cw * 0.47, (720 - top) * 0.57);
    }
    if (side) {
      rect('#a52024', 245, 74, 110, 433);
      let letters = 'ANCHOR TAVERN';
      for (let j = 0; j < letters.length; j++) text(letters[j], 300, 97 + j * 32, 34, '#fff6dc', 88);
      rect('#8c743e', 221, 550, 158, 99);
      rect('#dfd1a2', 227, 556, 146, 87);
      text('BANTRY', 300, 586, 21, '#674931', 128);
    }
    for (let i = 0; i < 3400; i++)
      rect(i % 2 ? '#ffffff0d' : '#120a0b0b', rand() * 600, rand() * 720, rand() * 3, rand() * 4);
  });
  if (!side) glowWindows(m, cols, floors - 1, 1 - 1 / floors, facadeCache.size, shop ? (name === 'Anchor Tavern' ? [0.057, 0.69] : [0.3, 0.935]) : null);
  facadeCache.set(key, m);
  return m;
}
function frontage(a, b, base, h, m) {
  let dx = b[0] - a[0],
    dz = b[1] - a[1],
    w = hypot(dx, dz),
    g = group(world, (a[0] + b[0]) / 2, base, (a[1] + b[1]) / 2, atan2(dz, -dx));
  let face = flat(g, m, 0, h / 2, 0.045, w, h);
  face.userData.facade = true;
  return [g, w];
}
function buildHouse([q, k, street, name, shop, lv], id) {
  if(shops9[id]){name=shops9[id];shop=1;lv=3}
  const organic = street==='Glengarriff Road' && (id===367 || id===369);
  let special = organic ? ['#79a443','#fffdf2','#fffdf2',2] : specials[name],
    anchor = name === 'Anchor Tavern',
    church = name === 'St Brendan The Navigator' || name === 'St. Finbarrs';
  let [col, trim, frame, floors] = special || [
    paintwork[id % 12],
    joinery[id % 7],
    '#f4ecda',
    lv || (shop && id % 4 ? 3 : 2),
  ];
  let h = organic ? 6.6 : church ? 10.4 : name === 'Old Bantry Courthouse' ? 9.6 : floors * 3.09 + (id % 4) * 0.13;
  if (name === 'St Brendan The Navigator') k = 0;
  let f = q[k],
    b = q[(k + 1) % q.length],
    x = (f[0] + b[0]) * 0.5,
    z = (f[1] + b[1]) * 0.5,
    base = height(x, z) - 0.06;
  let top = base + h,
    depth = max(...q.map(([a, b]) => abs(height(a, b) - base))) + 0.42;
  let shape = new T.Shape(q.map(([a, b]) => new T.Vector2(a, -b)));
  let shell = new T.ExtrudeGeometry(shape, { depth: h + depth, bevelEnabled: false });
  shell.rotateX(-PI / 2);
  mesh(world, shell, col, 0, base - depth, 0);
  let width = hypot(f[0] - b[0], f[1] - b[1]),
    cols = clamp(Math.round(width / 3.2), 2, 7);
  if (name === 'Ma Murphy’s') cols = 3;
  let title = name || (shop ? trade[id % trade.length] : '');
  let [g, w] = frontage(
    f,
    b,
    base,
    h,
    organic ? col : facade(col, trim, frame, floors, shop || (!!name && !church), title, cols)
  );
  box(g, 0x35383c, 0, h, 0.02, w + 0.07, 0.16, 0.28);
  let depthRoof = min(
    11,
    max(3, ...q.map(([X, Z]) => -(X - x) * sin(g.rotation.y) - (Z - z) * cos(g.rotation.y)))
  );
  let rH = min(2.35, depthRoof * 0.24),
    slope = atan2(2 * rH, depthRoof),
    len = hypot(depthRoof / 2, rH);
  for (let s of [-1, 1])
    box(
      g,
      id % 2 ? 0x3e4650 : 0x4a4b50,
      0,
      h + rH * 0.5,
      -depthRoof * 0.5 + s * depthRoof * 0.25,
      w + 0.12,
      0.18,
      len + 0.17
    ).rotation.x = s * slope;
  if (w > 4) {
    box(g, col, w * 0.32, h + rH * 0.48, -depthRoof * 0.48, 0.86, rH + 1.53, 0.84);
    for (let i of [-1, 1])
      cyl(g, 0x854431, w * 0.32 + i * 0.19, h + rH + 0.91, -depthRoof * 0.48, 0.134, 0.44);
  }
  if(/Julie|Murphy|CINEMAX|CROWLEY/.test(name))afterDark.shops.push([g,w,name]);
  dress9(id,g,w,h);
  if(organic) return organicoFront(g,w,id===369);
  if((shop||special) && !church && x>-93 && x<256 && z>-115 && z<152){
    const level=h/floors, bay=w/cols;
    for(let i=0;i<cols;i++)for(let j=1;j<floors;j++){
      const u=bay*(i+.5)-w*.5,y=h-(j-.19)*level;
      box(g,frame,u,y-.044,.125,bay*.565,.102,.235);
      box(g,frame,u,y+level*.595,.092,bay*.546,.088,.12);
    }
    for(let s of [-1,1]){
      for(let y of [.24,level*.724,level+.039])
        box(g,trim,s*(w*.5-.16),y,.175,.365,.155,.31);
      box(g,0xb3975a,s*(w*.5-.16),level*.687,.175,.366,.022,.315);
    }
    if(id%4===1 && !special && w<14){
      let edge=w-.61;
      for(let j=-5;j<=5;j++){
        const color=j%2?trim:0xf7eccd;
        box(g,color,j*edge/11,level*.669,.74,edge/11,.046,1.26).rotation.x=.31;
        box(g,color,j*edge/11,level*.578,1.334,edge/11,.177,.04);
      }
    }
  }
  if (shop || special) {
    let hy = h / floors;
    if (street && w > 5 && id % 4 === 0) {
      let bracket = group(g, -w * 0.39, hy + 0.59, 0.28, PI / 2);
      box(bracket, 0x231e21, -0.57, 0.21, 0, 1.64, 0.07, 0.07);
      box(bracket, trim, -0.78, -0.31, 0, 1.02, 0.92, 0.16);
      for (let j of [-1, 1]) {
        let face = group(bracket, -0.78, -0.3, j * 0.09, j > 0 ? 0 : PI);
        let mat = painted(144, 144, (c) => {
          c.fillStyle = trim;
          c.fillRect(0, 0, 144, 144);
          c.fillStyle = '#ffce78';
          c.font = 'bold 34px Georgia';
          c.textAlign = 'center';
          c.fillText(id % 8 ? 'PUB' : 'SHOP', 72, 85);
          c.strokeStyle = '#ffce78';
          c.lineWidth = 3;
          c.strokeRect(7, 7, 130, 130);
        });
        flat(face, mat, 0, 0, 0, 1, 0.91);
      }
    }

    for (let y of [hy, hy * 0.742]) box(g, trim, 0, y, 0.126, w, 0.115, 0.244);
    for (let s of [-1, 1]) {
      box(g, trim, s * (w / 2 - 0.155), hy / 2, 0.15, 0.23, hy, 0.26);
      box(g, 0x353434, s * (w / 2 - 0.05), h * 0.5, 0.135, 0.08, h, 0.094);
    }
    if (id % 3 === 0 || special)
      for (let s of [-1, 1]) {
        let n = s * w * 0.29;
        box(g, 0x553b2a, n, hy + 1, 0.235, 1.23, 0.18, 0.33);
        for (let j = 0; j < 7; j++)
          orb(
            g,
            j % 2 ? 0x506323 : 0xb53f49,
            n + (j - 3) * 0.18,
            hy + 1.13 + rand() * 0.1,
            0.28,
            0.175,
            0.162,
            0.148
          );
      }
  }
  if (!anchor && x > -150 && x < 350 && z < 230 && z > -125)
    for (let j = 0; j < q.length; j++) {
      if (j === k || church) continue;
      let A = q[j],
        B = q[(j + 1) % q.length],
        dx = B[0] - A[0],
        dz = B[1] - A[1],
        L = hypot(dx, dz),
        cx = (A[0] + B[0]) / 2,
        cz = (A[1] + B[1]) / 2;
      if (L < 4.2 || hit(cx + (0.4 * dz) / L, cz - (0.4 * dx) / L, 0.05) || roadDist(cx, cz) > 11) continue;
      frontage(A, B, base, h, facade(col, trim, frame, floors, false, '', clamp(Math.round(L / 3.5), 2, 5)));
    }
  if (anchor) {
    let [e, W] = frontage(q[1], q[2], base, h, facade(col, trim, frame, 3, false, name, 2, true));
    afterDark.shops.push([e,W,name]);
    for (let d of [-1, 1]) {
      let xx = d * W * 0.302;
      box(e, 0xf5ebdf, xx, 4.24, 0.35, 1.58, 2.52, 0.83);
      box(e, 0x446172, xx, 4.49, 0.78, 1.39, 1.77, 0.035);
      for (let i of [-1, 1]) {
        box(e, 0xf6edd5, xx + 0.38 * i, 4.5, 0.822, 0.052, 1.88, 0.05);
        box(e, 0xb63428, xx, 4.27 + 1.28 * i, 0.39, 1.72, 0.13, 0.98);
      }
      box(e, 0xf7edd5, xx, 4.45, 0.82, 1.48, 0.055, 0.046);
      box(e, 0xad2628, xx, 3.28, 0.8, 1.17, 0.37, 0.09);
    }
    box(e, 0x3a3028, 0, 0.49, 0.79, 2.15, 0.135, 0.53);
    box(e, 0x382e27, 0, 0.853, 0.54, 2.15, 0.4, 0.134);
    box(e, col, 0, h + 1.09, -0.46, 2.88, 2.36, 0.98);
    box(e, 0xaa2d22, 0, h + 2.32, -0.46, 3.05, 0.11, 1.06);
  }
  if (name === 'Ma Murphy’s') {
    for (let i of [-1, 1]) {
      box(g, 0x922922, w * 0.13, 0.46, 1.24 + i * 0.55, 2.6, 0.105, 0.27);
      box(g, 0x423129, w * 0.13 + i * 0.91, 0.42, 1.24, 0.14, 0.82, 1.32);
    }
    box(g, 0xa63729, w * 0.13, 0.82, 1.24, 2.6, 0.1, 0.79);
  }
  if (church) {
    let tower = group(g, w / 2 - 2.7, 0, -5);
    box(tower, col, 0, 9, 0, 5.5, 18, 5.5);
    for (let j = 0; j < 4; j++) {
      let side = group(tower, 0, 0, 0, (j * PI) / 2);
      for (let y of [1, 8, 13, 17.8]) box(side, 0xc0ad92, 0, y, 2.77, 5.87, 0.36, 0.33);
      for (let a of [-1, 1]) box(side, 0x303036, a, 15.46, 2.78, 1.23, 3, 0.1);
      for (let i = -2; i <= 2; i++) box(side, col, i, 18.48, 2.54, 0.58, 1, 0.46);
      box(side, 0xb5ab96, 2.59, 10, 2.59, 0.66, 20, 0.66);
      mesh(side, new T.ConeGeometry(0.54, 2, 4), col, 2.59, 21, 2.59);
      cyl(side, 0xf4dc9e, 0, 10.58, 2.82, 1.25, 0.22).rotation.x = PI / 2;
      box(side, 0x313233, 0, 10.9, 3, 0.083, 0.69, 0.08);
      box(side, 0x313233, 0.39, 10.6, 3, 0.81, 0.09, 0.08);
    }
  }
}
buildings.forEach(buildHouse);

const dark = 0x323738,
  stone2 = 0xb6ac94;
for (let [x, z] of [
  [-41.5, -60.6],
]) {
  let g = group(world, x, 0, z, PI / 2);
  block(x, z, 3, 3);
  for (let j of [0, 1, 2]) box(g, stone2, 0, 0.21 + j * 0.38, 0, 3 - j * 0.7, 0.42, 3 - j * 0.7);
  let bronze = 0x36554b;
  cyl(g, bronze, 0, 2.29, 0, 0.54, 2.4);
  orb(g, bronze, 0, 3.7, 0, 0.33, 0.41, 0.36);
  for (let j of [-1, 1]) line3(g, bronze, 0, 3.1, 0, j * 1.72, 3.55, 0.13, 0.15);
}
function tree(x, z, s = 1) {
  treeProp(x, z, s);
  if(s===.94){
    marketTree(x,z,s);
    block(x,z,.56,.56);
    for(let i=0;i<10;i++)rand();
    endProp();
    return;
  }
  cyl(world, 0x584339, x, height(x, z) + 2 * s, z, 0.26 * s, 4 * s);
  for (let i = 0; i < 5; i++)
    orb(
      world,
      [0x556e2b, 0x708036, 0x466635, 0x8c9837, 0x667e2c][i],
      x + sin(i * 4) * s,
      height(x, z) + (4.5 + rand() * 2) * s,
      z + cos(i * 4) * s,
      1.82 * s,
      (1.9 + rand()) * s,
      1.7 * s
    );
  block(x, z, 0.56, 0.56, false);
  endProp();
}
for (let i = 0; i < 14; i++) {
  let g = group(world, -126 - i * 28, 0, -57 + (i % 2 ? 1 : -1) * 15, rand() * 0.52);
  box(g, [0xf4e8cc, 0x9d3226, 0x224960][i % 3], 0, 0.44, 0, 3.1, 1.1, 8);
  box(g, 0xf4eadc, 0, 1, 0, 3.18, 0.19, 8.12);
  box(g, 0xede4d4, 0, 1.9, 1, 2.47, 1.7, 3);
  box(g, 0x304656, 0, 2.24, 1, 2.55, 0.67, 3.1);
  cyl(g, 0xe4dbc0, 0, 5, -0.83, 0.061, 10);
  for (let s of [-1, 1]) line3(g, dark, 0, 9.85, -0.83, 0, 1, s * 3.94, 0.027);
}
// Flocks grazing along the inland circuit.
for (let [cx, cz] of [
  [-218, 338],
  [185, 485],
  [288, 685],
  [-248, 144],
  [-56, 378],
]) {
  for (let n = 0; n < 8; n++) {
    let x = cx + rand() * 35 - 17,
      z = cz + rand() * 23 - 11;
    if (roadDist(x, z) < 4 || hit(x, z, 1)) continue;
    let g = group(world, x, height(x, z), z, rand() * TAU);
    prop('tumble', 'sheep', g, 0, 0, { h: 1.05, r: 0.5, rises: true });
    orb(g, 0xf5ebd7, 0, 0.65, 0, 0.41, 0.42, 0.67);
    orb(g, 0x35312b, 0, 0.782, -0.55, 0.21, 0.24, 0.25);
    for (let s of [-1, 1]) {
      box(g, 0x342f2a, s * 0.2, 0.87, -0.57, 0.18, 0.07, 0.07);
      for (let j of [-1, 1]) box(g, 0x443935, s * 0.2, 0.23, j * 0.29, 0.09, 0.46, 0.115);
    }
    endProp();
  }
}
for (let [x, z] of [
  [-36, -41],
  [-20, -48],
  [-4, -37],
  [15, -29],
  [35, -19],
  [52, -7],
  [90, 5],
  [-42, -71],
  [-56, -49],
])
  tree(x, z, 0.94);
for (let i = 0; i < 515; i++) {
  let x = rand() * 1410 - 708,
    z = rand() * 1535 - 446;
  if (roadDist(x, z) > 6 && !hit(x, z, 3) && !polygonTest(x, z, square)) tree(x, z, 0.67 + rand() * 1.23);
}
for (let i = 1; i < coast.length; i++) {
  let [x, z] = coast[i - 1],
    [X, Z] = coast[i],
    D = hypot(X - x, Z - z);
  if (abs(x) > 765 || abs(z) > 495 || D > 160) continue;
  let a = atan2(X - x, Z - z);
  for (let j = 0; j < D; j += 3.2) {
    let l = min(3.2, D - j),
      xx = x + sin(a) * (j + l / 2),
      zz = z + cos(a) * (j + l / 2);
    let g = group(world, xx, height(xx, zz), zz, a);
    box(g, 0x847e76, 0, 0.24, 0, 0.54, 0.56, l);
    box(g, 0xbbb5a8, 0, 0.56, 0, 0.67, 0.092, l + 0.04);
    if (j % 16 < 3.12) cyl(g, 0x262e30, 0, 0.82, 0, 0.17, 0.48);
  }
}
for (let r of roads) {
  let isTown = [
    'Wolfe Tone Square',
    'The Quay',
    'Marino Street',
    'New Street',
    'Main Street',
    'High Street',
    'William Street',
  ].includes(r.name);
  for (let i = 1; i < r.pts.length; i++) {
    let [x, z] = r.pts[i - 1],
      [X, Z] = r.pts[i],
      D = hypot(X - x, Z - z),
      a = atan2(X - x, Z - z);
    if (x<-498)continue;
    if (isTown) {
      for (let j = 10; j < D - 4; j += 25) {
        let b = r.w / 2 + 1.12,
          xx = x + sin(a) * j + cos(a) * b,
          zz = z + cos(a) * j - sin(a) * b;
        if (
          hypot(xx - 122, zz - 48.5) < 3.7 ||
          hypot(xx - 135, zz - 43.5) < 3.5 ||
          hit(xx, zz, 0.42) ||
          roadDist(xx, zz) < 0.48
        )
          continue;
        let g = group(world, xx, height(xx, zz), zz, a);
        prop('post', 'lamp', g, 0, 0, { h: 5.2, r: 0.16, mass: 0.08 });
        cyl(g, dark, 0, 2.52, 0, 0.061, 5.04);
        cyl(g, dark, 0, 0.55, 0, 0.14, 1.1);
        line3(g, dark, 0, 4.96, 0, -0.55, 5.37, 0, 0.06);
        line3(g, dark, -0.55, 5.37, 0, -1.15, 5.07, 0, 0.062);
        cyl(g, 0xffefb4, -1.15, 4.89, 0, 0.149, 0.27);
        cyl(g, dark, -1.15, 5.04, 0, 0.238, 0.126);
        lampAt(g, -1.15, 4.86, 0, 2.6);
        endProp();
      }
    } else if (z > 270 || z < -215) {
      for (let j = 0; j < D; j += 4.5) {
        let b = r.w / 2 + 2.55,
          xx = x + sin(a) * j + cos(a) * b,
          zz = z + cos(a) * j - sin(a) * b;
        if (roadDist(xx, zz) < 1.9 || hit(xx, zz, 1)) continue;
        orb(
          world,
          rand() > 0.5 ? 0x4f6628 : 0x5d782d,
          xx,
          height(xx, zz) + 0.56,
          zz,
          1.15,
          1.05 + rand() * 0.65,
          2.94
        ).rotation.y = a;
      }
    }
  }
}
for (let [x, z, X, Z] of [
  [117, 25, 109, 47],
  [143, 39, 133, 61],
  [182, 58, 172, 78],
  [66, -35, 57, -12],
  [2, -70, -8, -49],
  [-34, -16, -36, -40],
]) {
  let p = [x, 7.36, z];
  for (let j = 1; j <= 16; j++) {
    let t = j / 16,
      q = [x + (X - x) * t, 7.36 - sin(PI * t) * 1.83, z + (Z - z) * t];
    line3(world, 0x353330, ...p, ...q, 0.019);
    let pennant = mesh(
      world,
      new T.ConeGeometry(0.26, 0.55, 3),
      [0xe9aa32, 0xc8482f, 0xe5eddb, 0x348e73][j % 4],
      q[0],
      q[1] - 0.25,
      q[2]
    );
    pennant.rotation.z = 3.31;
    p = q;
  }
}
for (let [x, z, a, n] of [
  [116, 30, -2, 'New Street'],
  [135, 68, 1.2, 'William Street'],
  [-78, -8, -2, 'The Quay'],
  [99, -9, 1.92, 'Marino Street'],
  [236, 113, 2.34, 'High Street'],
  [266, 26, -0.1, 'Barrack Street'],
]) {
  let g = group(world, x, height(x, z), z, a);
  prop('post', 'sign', g, 0, 0, { h: 2.9, r: 0.2, mass: 0.04 });
  cyl(g, dark, 0, 1.42, 0, 0.049, 2.84);
  box(g, 0xf5ebca, 0, 2.72, 0, 2.67, 0.52, 0.082);
  for(const yaw of [0,PI]){
    const face=group(g,0,2.72,0,yaw);
    label(face,n.toUpperCase(),'#133442',0,0,.049,2.6,.46,'#fff7dd','bold 83px Arial');
  }
  endProp();
}
station9();dressSquare();
promenade();
buildWest();makeGardens();furnish8();
const scenery = [],
  leaves = new T.MeshLambertMaterial({ vertexColors: true });
if (gl) {
  leaves.onBeforeCompile = (shader) => {
    shader.uniforms.breeze = seaTime;
    shader.vertexShader = 'uniform float breeze;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      transformed.xz+=(1.-color.a)*.075*vec2(sin(breeze*1.7+position.x*.35+position.y*.9),cos(breeze*1.3+position.z*.4+position.y*.7));`
    );
  };
  leaves.customProgramCacheKey = () => 'leaves';
}
{
  const tiles = new Map(),
    fixed = [];
  world.updateMatrixWorld();
  world.traverse((m) => {
    if (m.isMesh) fixed.push(m);
  });
  for (let m of fixed) {
    let q = new T.Vector3().setFromMatrixPosition(m.matrixWorld),
      size = Math.max(m.scale.x, m.scale.y, m.scale.z);
    if (m.material.map) {
      scene.attach(m);
      if (m.userData.prop) m.userData.prop.signs.push(m);
      scenery.push([m, q.x, q.z, m.userData.landmark ? 290 : gl ? 215 : 135]);
      continue;
    }
    if (m.geometry.type === 'ExtrudeGeometry') {
      m.geometry.computeBoundingSphere();
      q.copy(m.geometry.boundingSphere.center);
      size = 9;
    }
    let range = size > 75 ? 2100 : size > 2 ? (gl ? 390 : 265) : size > 0.77 ? 186 : 97;
    let key = [Math.floor(q.x / 56), Math.floor(q.z / 56), range].join('/');
    if (!tiles.has(key)) tiles.set(key, [group(scene), range]);
    tiles.get(key)[0].attach(m);
  }
  for (let [g, r] of tiles.values()) {
    let m = bake(g, leaves);
    // Break up flat vegetation with highlights along the canopy.
    const C=m.geometry.attributes.color,P=m.geometry.attributes.position;
    for(let i=0;i<C.count;i++){
      const red=C.getX(i),green=C.getY(i),blue=C.getZ(i);
      if(green>red*1.14 && green>blue*1.45){
        const x=P.getX(i),z=P.getZ(i),h=P.getY(i);
        const f=.95+.26*sin(x*2+z)+.21*cos(z*2.7+h)+.18*sin(h*5);
        C.setXYZ(i,min(1,red*f),min(1,green*f),min(1,blue*f));
      }
    }
    m.geometry.computeBoundingSphere();
    let center = m.geometry.boundingSphere.center;
    m.userData.tile = r * r;
    scenery.push([m, center.x, center.z, r]);
  }
  world.clear();
}

function visibleNear(p) {
  for(const m of tileMeshes)m.visible=hypot(m.position.x-p.x,m.position.z-p.z)<(gl?1060:760);
  for (let [m, x, z, r] of scenery) m.visible = (p.x - x) ** 2 + (p.z - z) ** 2 < r * r;
}
