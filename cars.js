'use strict';
const black = 0x14191e,
  grey = 0x384044,
  silver = 0xbfc6bf,
  red = 0xc42419,
  green = 0x307336;
const glass = new T.MeshBasicMaterial({
    color: 0x527487,
    opacity: 0.46,
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
  }),
  vehicles = [];
function vehicle(type, x, z, a, color, ai = false, model=null) {
  const tractor = type === 1,
    van = type === 2,
    cop = type === 3,
    root = group(scene, x, 0.055, z, a),
    body = group(root),
    h = tractor ? 2.96 : van ? 2.21 : 1.56,
    belt = tractor ? 1.38 : van ? 1.08 : 0.89,
    w = tractor ? 0.79 : van ? 0.97 : 0.875,
    L = van ? 2.38 : 2.02,
    front = tractor ? -0.42 : van ? -1.57 : -0.52,
    rear = tractor ? 1.37 : van ? 2.29 : 1.61,
    seatY = tractor ? 2.31 : van ? 1.67 : 1.19,
    seatZ = tractor ? 0.87 : van ? -0.74 : 0.198,
    seatX = tractor ? 0 : 0.385,
    tyres = [];
  const id = vehicles.length,
    plate = ['98-C-1998', '87-C-160', '94-C-2325'][id] || '96-C-' + (1931 + id * 332);
  let v = {
    id,
    root,
    x,
    z,
    a,
    type,
    tyres,
    seatX,
    seatY,
    seatZ,
    ai,
    plate,
    h,
    w,
    L,
    speed: 0,
    turn: 0,
    top: [39, 13, 28, 40][type],
    name: ['Rally GT', 'Fieldmaster', 'Panel van', 'Garda'][type],
    spawn: [x, z, a],
    accel: [8, 4, 5.3, 9][type],
  };
  vehicles.push(v);
  if(id===0||model){
    if(model)v.name=model==='FordEscort'?'Escort':'Civic';
    return townMotor(v,model||'CivicHatch',model==='FordEscort'?'95-C-6317':model?'93-C-2841':plate,!model);
  }
  if (tractor) {
    box(body, grey, 0, 0.68, 0, 1.02, 0.52, 3.8);
    box(body, color, 0, 1.17, -1.23, 1.19, 0.8, 1.93);
    box(body, black, 0, 1.15, -2.208, 1.04, 0.59, 0.042);
    box(body, color, 0, 1.2, 0.54, 1.52, 0.62, 1.96);
    cyl(body, black, -0.49, 2.13, -1.46, 0.061, 1.47);
    cyl(body, grey, -0.49, 1.86, -1.46, 0.102, 0.69);
    box(body, black, 0, 0.64, -2.29, 1.47, 0.31, 0.32);
    for (let s of [-1, 1]) {
      box(body, color, s * 0.93, 1.74, 1.1, 0.69, 0.14, 1.7);
      box(body, grey, s * 0.98, 0.62, -0.13, 0.53, 0.12, 0.58);
      box(body, 0xe03012, s * 0.92, 1.78, 1.99, 0.29, 0.15, 0.07);
    }
    cyl(body, 0xf88a18, 0.52, h + 0.17, 0.86, 0.101, 0.26);
  } else {
    box(body, color, 0, (belt + 0.22) / 2, 0, w * 2, belt - 0.22, L * 2);
    for (let s of [-1, 1]) {
      box(body, black, 0, 0.42, s * L, 2 * w + 0.064, 0.215, 0.21);
      box(body, grey, 0, 0.5, s * (L + 0.108), w * 2, 0.03, 0.021);
      box(body, black, s * w, 0.58, 0, 0.043, 0.082, L * 2 - 0.12);
      box(body, black, s * w, belt - 0.12, 0.51, 0.058, 0.062, 0.28);
      box(body, black, s * w, 0.257, 0, 0.056, 0.084, 2.36);
      box(body, black, s * w, 0.674, L, 0.011, 0.32, 0.022);
      box(body, 0x861419, s * (w - 0.2), 0.69, L + 0.021, 0.41, 0.29, 0.07);
      box(body, 0xf78a24, s * (w - 0.2), 0.78, L + 0.063, 0.38, 0.081, 0.017);
      box(body, 0xfbe9bd, s * (w - 0.24), belt - 0.17, -L - 0.012, 0.45, 0.2, 0.05);
      if (van) {
        box(body, color, s * (w - 0.036), (h + belt) / 2, 1.14, 0.083, h - belt, 2.31);
        box(body, color, s * 0.47, 1.55, L - 0.03, 0.93, 1.2, 0.1);
      }
      if (cop) {
        box(body, 0x1558ae, s * (w + 0.025), 0.69, 0, 0.021, 0.15, L * 2);
      }
    }
    box(body, black, 0, 0.697, -L - 0.021, 0.78, 0.2, 0.041);
    box(body, black, 0, belt, 0, w * 2 + 0.025, 0.055, L * 2 - 0.035);
    box(body, color, 0, belt + 0.015, -L + 0.43, w * 2, 0.058, 0.83);
    if (!van) {
      box(body, color, 0, belt + 0.021, 1.84, w * 2, 0.07, 0.36);
      box(body, black, 0, h - 0.028, rear + 0.071, 1.64, 0.077, 0.22);
    }
  }
  const baseF = front - (tractor ? 0.05 : van ? 0.47 : 0.58),
    baseR = rear + (tractor ? 0 : van ? 0.04 : 0.36);
  box(body, color, 0, h, (front + rear) / 2, w * 2 + 0.036, 0.123, rear - front + 0.2);
  for (let s of [-1, 1]) {
    for (let [z1, z2] of [
      [baseF, front],
      [baseR, rear],
    ])
      line3(body, tractor ? grey : color, s * (w - 0.022), belt, z1, s * (w - 0.06), h, z2, 0.061);
    box(body, black, s * (w - 0.044), (belt + h) / 2, tractor ? 0.96 : van ? 0 : 0.55, 0.089, h - belt, 0.1);
    box(body, black, s * (w + 0.085), belt + 0.107, baseF + 0.23, 0.24, 0.14, 0.12);
    box(body, silver, s * (w + 0.085), belt + 0.11, baseF + 0.299, 0.191, 0.103, 0.015);
    if (!tractor || s === 1) {
      let xx = tractor ? 0 : s * 0.385;
      box(body, grey, xx, seatY - 0.25, seatZ + 0.23, 0.51, 0.68, 0.138);
      box(body, black, xx, seatY + 0.02, seatZ + 0.26, 0.33, 0.23, 0.14);
    }
    for (let j of [-1, 1]) {
      let r = tractor ? (j === 1 ? 0.817 : 0.54) : van ? 0.39 : 0.331,
        b = tractor ? 0.433 : 0.252;
      let holder = group(root, s * (tractor ? 1 : w - 0.073), r, j * (tractor ? 1.22 : van ? 1.53 : 1.31)),
        wheel = group(holder);
      cyl(wheel, 0x101419, 0, 0, 0, r, b).rotation.z = PI / 2;
      cyl(wheel, tractor ? 0xe9ae2f : silver, 0, 0, 0, r * 0.63, b + 0.024).rotation.z = PI / 2;
      cyl(wheel, grey, s * (b / 2 + 0.021), 0, 0, r * 0.23, 0.064).rotation.z = PI / 2;
      for (let i = 0; i < 8; i++) {
        let k = (i * PI) / 4;
        box(
          wheel,
          tractor ? black : grey,
          s * (b / 2 + 0.018),
          r * 0.457 * sin(k),
          r * 0.457 * cos(k),
          0.028,
          r * 0.153,
          r * 0.177
        ).rotation.x = -k;
      }
      if (tractor)
        for (let i = 0; i < 18; i++) {
          let k = (i * PI) / 9;
          box(wheel, black, 0, r * sin(k), r * cos(k), b + 0.028, 0.123, 0.082).rotation.x = -k;
        }
      bake(wheel);
      tyres.push({ holder, wheel, r, j });
    }
  }
  for (let [b, t] of [
    [baseF, front],
    [baseR, rear],
  ]) {
    let glassPane = flat(body, glass, 0, (h + belt) / 2, (b + t) / 2, w * 1.94, hypot(h - belt, t - b));
    glassPane.rotation.x = atan2(t - b, h - belt);
  }
  for (let s of [-1, 1])
    flat(body, glass, s * (w - 0.04), (h + belt) / 2, (rear + front) / 2, rear - front, h - belt).rotation.y =
      PI / 2;
  box(body, black, 0, tractor ? 1.24 : van ? 0.82 : 0.708, tractor ? 1.556 : L + 0.055, 0.76, 0.223, 0.041);
  label(
    body,
    plate,
    '#fffae9',
    0,
    tractor ? 1.24 : van ? 0.82 : 0.708,
    tractor ? 1.58 : L + 0.078,
    0.702,
    0.171,
    '#16191b',
    'bold 107px Arial'
  );
  if (cop) {
    label(body, 'GARDA', '#174285', 0, 1.126, 1.924, 1.05, 0.26);
    box(body, black, 0, h + 0.1, 0, 1.2, 0.08, 0.28);
    v.flash = [];
    for (let s of [-1, 1])
      v.flash.push(
        box(root, new T.MeshBasicMaterial({ color: 0x188aff }), s * 0.4, h + 0.21, 0, 0.36, 0.15, 0.23)
      );
  }
  let light = new T.MeshBasicMaterial({ color: 0xcc281c });
  v.lights = light;
  for (let s of [-1, 1])
    box(
      root,
      light,
      s * (tractor ? 0.93 : w - 0.21),
      tractor ? 1.77 : 0.64,
      tractor ? 2.04 : L + 0.072,
      0.31,
      0.09,
      0.024
    );
  box(body, 0x232b30, 0, seatY - 0.406, seatZ - 0.679, 2 * w - 0.1, 0.32, 0.49);
  box(body, black, seatX, seatY - 0.303, seatZ - 0.654, 0.555, 0.244, 0.21);
  bake(body);
  let shade = mesh(
    root,
    new T.CircleGeometry(1, 24),
    new T.MeshBasicMaterial({ color: 0x171a1f, transparent: true, opacity: 0.57, depthWrite: false }),
    0,
    0.025,
    0,
    w * 1.36,
    L * 1.12,
    1
  );
  shade.rotation.x = -PI / 2;
  shade.castShadow = false;shade.userData.shade=true;
  return v;
}
const car = vehicle(0, 122, 48.5, -2.015, red),
  farmCar = vehicle(1, 135, 43.5, -2.015, green),
  vanCar = vehicle(2, 89.5, 18.3, 1.1, 0xeee3cc);
vehicle(1, 126, 361, 0, green);
vehicle(0, -174, -7, 1.68, 0x31818d);
vehicle(2, -232, -133, -1.7, 0xf5ebd6);
const blueHatch=vehicle(0,78,-10.7,-.53,0x264f94,false,'CivicHatch');
const oldFord=vehicle(0,83,-8.25,-.53,0x782628,false,'FordEscort');
const traffic = [];
for (let i = 0; i < 6; i++)
  traffic.push(
    vehicle(
      i % 3 === 2 ? 2 : 0,
      0,
      0,
      0,
      [0x394467, 0xe6a13e, 0xd1d4d1, 0x367060, 0x993c25, 0xdbd6b3][i],
      true
    )
  );
const patrol = vehicle(3, 0, 0, 0, 0xf6f5ea, true);
patrol.root.visible = false;
const westCars=[vehicle(0,-1468,873,PI,0x752524),vehicle(2,-1472,873,PI,0xe7dcbf),
  vehicle(0,-1451,875,PI,0x284339),vehicle(0,-1455,875,PI,0x304d71),
  vehicle(0,-921,359,.2,0xbc913b),vehicle(0,-917,359,.2,0x263e5a),
  vehicle(2,-913,359,.2,0xe9e5d6)];
// The dashboard is mounted inside the active vehicle, sharing the driver's viewpoint.
const cockpit = group(scene);
cockpit.visible = false;
const wheel = group(cockpit, 0, -0.216, -0.321);
wheel.rotation.x = -0.26;
mesh(wheel, new T.TorusGeometry(0.158, 0.015, 12, 48), black, 0, 0, 0);
box(wheel, grey, 0, 0, 0, 0.323, 0.016, 0.03);
box(wheel, grey, 0, -0.088, 0, 0.039, 0.144, 0.03);
box(wheel, black, 0, 0, 0.027, 0.137, 0.084, 0.047);
// The hands shuffle on the rim instead of turning with it, and the elbows stay low, so the road stays in view.
const arms = [-1, 1].map((s) => ({
  s,
  hand: orb(cockpit, 0xcd936c, 0, 0, 0, 0.033, 0.043, 0.038),
  sleeve: cyl(cockpit, 0x1b3435, 0, 0, 0, 0.036, 1),
  elbow: new T.Vector3(s * 0.33, -0.62, -0.1),
}));
function steerArms(turn) {
  wheel.rotation.z = turn * 0.9;
  for (const { s, hand, sleeve, elbow } of arms) {
    const a = turn * 0.36 - s * 0.16,
      from = hand.position.set(s * 0.158 * cos(a), s * 0.158 * sin(a), 0.022);
    from.applyAxisAngle(new T.Vector3(1, 0, 0), wheel.rotation.x).add(wheel.position);
    const way = elbow.clone().sub(from);
    sleeve.position.copy(from).addScaledVector(way, 0.54);
    sleeve.scale.y = way.length() * 0.92;
    sleeve.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), way.normalize());
  }
}
// Dark trim hides the painted body shell below the dashboard and overhead.
box(cockpit, 0x11181c, -0.28, -0.655, -0.375, 1.53, 0.82, 0.02);
const headliner = box(cockpit, 0x555a58, 0, 0, 0, 1.5, 0.012, 1);
function trimCab(v) {
  const reach = v.type === 1 ? 1.26 : v.type === 2 ? 0.83 : 0.36;
  headliner.position.set(-v.seatX, v.h - v.seatY - (v.type ? 0.135 : 0.115), 0.3 - reach / 2);
  headliner.scale.z = reach + 0.6;
}
const needles = [];
instruments();
const wipers = [];
for (let i of [-0.65, -0.07]) {
  let arm = group(cockpit, i, -0.319, -0.822);
  box(arm, black, 0.282, 0, 0, 0.56, 0.012, 0.012);
  wipers.push(arm);
}
function person(x,z,col){return localPerson(x,z,col,col===0x1e5255);}
const player = person(66, -12, 0x1e5255),
  walkers = Array.from({ length: 26 }, (_, i) =>
    person(i * 8, (i % 2 ? 1 : -1) * 22.3, [0x87372c, 0x394f68, 0xe9b544, 0x386754][i % 4])
  );

// Estate fleet. All parked vehicles use the standard handling and entry system.
function localMotor(kind,x,z,a,ai=false){
  const bus=kind===0,tractor=kind===2;
  const v=vehicle(bus?2:tractor?1:0,x,z,a,[0xf1dfae,0x23504b,0xb03d25,0xf2e5bb][kind],ai);
  v.name=['Tour minibus','Surf wagon','Grounds tractor','Bantry taxi'][kind];
  const body=group(v.root);
  if(bus){
    for(const s of [-1,1]){
      box(body,0x983327,s*.991,.86,0,.041,.19,4.7);
      for(let j=0;j<3;j++)box(body,0x253a45,s*.994,1.66,.35+j*.73,.04,.73,.68);
      box(body,0x253a45,s*.45,1.68,2.38,.8,.67,.06);
    }
    label(body,'BANTRY   TOURS','#852b22',0,1.14,2.43,1.8,.29);
    v.top=22;
  }else if(kind===1){
    for(const s of [-1,1])box(body,black,0,1.69,.45+s*.68,1.84,.09,.16);
    orb(body,0xecc06f,0,1.87,.2,.39,.11,1.81);
    box(body,0xce5128,0,1.979,.2,.075,.026,2.73);
    for(const s of [-1,1])box(body,black,0,1.96,.45+s*.68,.8,.05,.083);
  }else if(tractor){
    cyl(body,0xe79e25,.67,3.15,.42,.122,.22);
  }else{
    box(body,0xebb535,0,1.74,.5,.98,.32,.32);
    label(body,'TAXI','#ffba32',0,1.74,.67,.93,.29,'#182326');
    for(let j=0;j<16;j++)for(const s of [-1,1])box(body,j%2?black:0xf6edda,s*.893,.8,j*.23-1.74,.03,.13,.23);
  }

  bake(body);return v;
}
const visitors=[localMotor(0,-890,351,3.14),localMotor(1,-883,351,3.14),localMotor(2,-852,353,1.6),localMotor(3,-872,350,3.14)];
const commute=driveLine.slice(3,-3);
const legs=[0];
for(let i=1;i<commute.length;i++)legs.push(legs[i-1]+hypot(commute[i][0]-commute[i-1][0],commute[i][1]-commute[i-1][1]));
const passing=[0,1,3,2,1,0,3,1].map((kind,i)=>Object.assign(localMotor(kind,0,0,0,true),{along:legs.at(-1)*(i+.45)/8,dir:i%2?1:-1,pace:[10,13,12,7][kind]}));
function coastTraffic(dt,p){
  for(const v of passing){
    v.root.visible=mode!=='run'&&dist(v,p)<180;
    if(mode==='run')continue;
    const wait=[p,...passing].some(u=>u!==v && dist(u,v)<10 &&
      abs((u.x-v.x)*cos(v.a)-(u.z-v.z)*sin(v.a))<2.1 &&
      (v.x-u.x)*sin(v.a)+(v.z-u.z)*cos(v.a)>0);
    const speed=wait?0:v.pace;
    v.along+=dt*speed*v.dir;
    if(v.along<0||v.along>legs.at(-1)){
      if(dist(p,v)<95){v.along=clamp(v.along,0,legs.at(-1));continue;}
      v.dir*=-1;v.along=clamp(v.along,0,legs.at(-1));
    }
    let i=1;
    while(legs[i]<v.along)i++;
    const [x,z]=commute[i-1],[u,w]=commute[i],l=legs[i]-legs[i-1],f=(v.along-legs[i-1])/l;
    const a=atan2((x-u)*v.dir,(z-w)*v.dir);
    if(!v.root.visible)v.a=a;
    v.a+=atan2(sin(a-v.a),cos(a-v.a))*min(1,dt*9);
    v.x=x+(u-x)*f-1.77*cos(a);v.z=z+(w-z)*f+1.77*sin(a);
    if(v.root.visible){sync(v);for(const q of v.tyres)q.wheel.rotation.x-=speed*dt/q.r;}
  }
}
