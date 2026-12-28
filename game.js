'use strict';
const svg = (p) => '<svg viewBox="0 0 24 24"><path d="' + p + '"/></svg>';
$('mapbtn').innerHTML = svg('M3 5L9 3 15 5 21 3V19L15 21 9 19 3 21Z M9 3V19 M15 5V21');
$('full').innerHTML = svg('M3 9V3H9 M15 3H21V9 M3 15V21H9 M21 15V21H15');
$('full').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    $('foot').textContent = 'Use your browser’s full-screen option';
  }
};
$('full').hidden = !document.documentElement.requestFullscreen;
let drive = null,
  foot = { x: 121.4, z: 46.1, a: -2.05, speed: 0 },
  view = 0,
  mode = '',
  stage = 0,
  elapsed = 0,
  raceWet = false,
  running = false,
  finished = false,
  t = 0,
  heat = 0,
  caught = 0,
  lookUp = 0,
  turnCam = 0,
  tilt = 0,
  drag = null,
  muted = false,
  toastTime = 0,
  rain = 0,
  weather = 'Auto',
  blades = false,
  wipe = 0,
  collideTimer = 0,
  keys = {},
  camAngle = PI / 2,
  wetOverride = false;

const raceLine = [
  [63, 15.4],
  [21.9, -6.6],
  [0.5, -18.5],
  [-11, -22.5],
  [-22.4, -22.7],
  [-38.2, -20.6],
  [-50.8, -18.7],
  [-110, -7.5],
  [-145.5, -2],
  [-146, 13.4],
  [-146.8, 39.3],
  [-103, 33.5],
  [-89.2, 27.1],
  [-79.7, 37.1],
  [-55.5, 48.9],
  [-6.7, 67.6],
  [30.5, 92.2],
  [53.6, 102.6],
  [73.4, 116.1],
  [96.2, 137],
  [148.8, 170.9],
  [183, 190],
  [191.8, 172.9],
  [170.3, 146.5],
  [159.4, 126.4],
  [138.3, 62.9],
  [144.7, 53.8],
  [159.4, 59.4],
  [209, 82.7],
  [218.1, 89.2],
  [246, 113.2],
  [301.5, 85.1],
  [281.5, 45.3],
  [266.3, 15],
  [223.2, 15.6],
  [185.8, 15.2],
  [150.5, 0.5],
  [127.1, -8.4],
  [112.1, 5.4],
  [103.9, 17.7],
  [98.9, 24.3],
  [92.6, 27.6],
  [87.7, 28.5],
  [63, 15.4],
];
const start = { x: 63, z: 15.4 },
  route = [
    [5, 'Julie’s Diner'],
    [8, 'The Quay'],
    [10, 'Tom’s Lane'],
    [12, 'Blackrock Road'],
    [17, 'Blackrock Road'],
    [22, 'William Street'],
    [25, 'Anchor Tavern'],
    [28, 'Ma Murphy’s'],
    [30, 'Main Street'],
    [31, 'Barrack Street'],
    [33, 'Marino Street'],
    [38, 'Old Courthouse'],
    [43, 'Wolfe Tone Square'],
  ].map(([i, n]) => ({ x: raceLine[i][0], z: raceLine[i][1], i, n }));
const gate = group(scene),
  glow = new T.MeshBasicMaterial({
    color: 0xffb52c,
    transparent: true,
    opacity: 0.76,
    side: T.DoubleSide,
    depthWrite: false,
  });
for (let i of [-1, 1]) {
  cyl(gate, glow, i * 4.68, 1.9, 0, 0.105, 3.8);
  box(gate, glow, i * 4.68, 3.85, 0, 0.69, 0.36, 0.19);
}
box(gate, glow, 0, 0.105, 0, 9.5, 0.034, 0.56);
const chev = group(gate, 0, 4.7, 0);
for (let i of [-1, 1]) box(chev, glow, i * 0.46, 0, 0, 1.27, 0.291, 0.26).rotation.z = i * 0.59;
function gatePos() {
  gate.visible = mode === 'run' && !finished;
  let target = route[stage],
    prev = route[stage - 1] || start;
  gate.position.set(target.x, height(target.x, target.z), target.z);
  const lastPt = raceLine[target.i - 1];
  gate.rotation.y = atan2(lastPt[0] - target.x, lastPt[1] - target.z);
}
let audio, osc, engine, osc2, mix;
function audioStart() {
  if (!window.AudioContext) return;
  if (!audio) {
    audio = new AudioContext();
    mix = audio.createGain();
    mix.connect(audio.destination);
    engine = audio.createGain();
    engine.gain.value = 0;
    let filter = audio.createBiquadFilter();
    filter.frequency.value = 290;
    filter.connect(engine);
    engine.connect(mix);
    osc = audio.createOscillator();
    osc2 = audio.createOscillator();
    osc.type = 'sawtooth';
    osc2.type = 'triangle';
    osc.connect(filter);
    osc2.connect(filter);
    osc.start();
    osc2.start();
  }
  audio.resume();
  volume();
}
function volume() {
  $('sound').innerHTML = svg(
    'M3 9H7L12 5V19L7 15H3Z ' + (muted ? 'M16 9L22 15M16 15L22 9' : 'M15 8Q20 12 15 16M18 5Q25 12 18 19')
  );
  if (mix) mix.gain.value = muted || !running ? 0 : 0.45;
}
volume();
function tone(f, d = 0.17, g = 0.12, type = 'sine') {
  if (!audio) return;
  let a = audio.createOscillator(),
    b = audio.createGain();
  a.type = type;
  a.frequency.value = f;
  a.connect(b);
  b.connect(mix);
  b.gain.value = g;
  b.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + d);
  a.start();
  a.stop(audio.currentTime + d);
}
function message(s, d = 2.2) {
  $('toast').hidden = false;
  $('toast').textContent = s;
  toastTime = d;
}
function sync(v) {
  v.root.position.set(v.x, height(v.x, v.z) + 0.058, v.z);
  let dx = sin(v.a),
    dz = cos(v.a),
    pitch = Math.atan((height(v.x - dx, v.z - dz) - height(v.x + dx, v.z + dz)) / 2),
    bank = Math.atan((height(v.x + dz, v.z - dx) - height(v.x - dz, v.z + dx)) / 2);
  v.root.rotation.set(pitch, v.a, bank, 'YXZ');
}
function restore(v) {
  [v.x, v.z, v.a] = v.spawn;
  v.speed = v.turn = 0;
  settle(v);
  pose(v);
}
function choose(v) {
  lookUp = 0;
  drive = v;
  if (v) settle(v);
  player.g.visible = !v;
  turnCam = tilt = 0;
  view = 0;
  camAngle = (v || foot).a;
  blades = rain > 0.4;
}
// Wet and dry runs have separate best times. Dry keeps the original key.
function recordKey() {
  return 'wc98.bantry3.' + drive.type + (raceWet ? '.wet' : '');
}
function record() {
  try {
    return localStorage.getItem(recordKey());
  } catch {
    return null;
  }
}
function timeStr(s) {
  s = Math.round(s * 100) / 100;
  return Math.floor(s / 60) + ':' + (s % 60).toFixed(2).padStart(5, '0');
}
let inSquare=false,coastDrive=false,coastStage=0;
const coastSpawn=[-57,-15.65,1.76];
function coastHUD(p){
  const pt=coastProgress(p.x,p.z);
  let stop=coastStops[coastStage];
  if(stop && drive && hypot(p.x-stop[1],p.z-stop[2])<19){
    message(stop[0]+(coastStage===2?'   ·   Coast Drive complete':'   ·   '+(coastStage+1)+' of 3'),3);
    stop=coastStops[++coastStage];
  }
  $('label').textContent='COAST DRIVE   /   '+coastStage+' OF 3';
  $('task').textContent=stop?stop[0]:'Westlodge reached';
  if(stop){
    const target=coastProgress(stop[1],stop[2]).at,remaining=target-pt.at;
    $('timing').textContent=remaining< -20 || pt.best>32?'Return to the marked route':coastStage===2&&remaining<114&&remaining>32?'Turn left at the hotel':Math.round(max(0,remaining))+' m   ·   Follow the gold line';
  }
}
const townStart={x:84,z:4,a:1.13,speed:0}, streetStart={x:121.4,z:46.1,a:-2.05,speed:0};
const streetParking=car.spawn.slice();
const walkStops=[3,5,4];
const visited=new Set();
function begin(m, v = car, market=false) {
  clear92();
  if(wetShift)rain=0;
  night9=lateNight=wetShift=false;rival9.root.visible=false;
  nightFall(false);
  tour8=market==='outer'&&m==='free';done8=false;
  estateMode=market==='estate'&&m==='free';visitStage=0;
  coastDrive=market==='coast' && m==='free';coastStage=0;
  inSquare=m==='free' && market===true;
  visited.clear();
  resetGardai();
  resetProps();
  for (const w of walkers) if (w.fall) {
    w.fall = null;
    w.g.rotation.set(0, 0, 0);
  }
  car.spawn=tour8?[-1510.8,902.2,2.82]:estateMode?[-931.8,321.8,-2.75]:coastDrive ? coastSpawn : inSquare ? [85.2,1.56,-1.45] : streetParking;

  mode = m;
  setAtlas(false);
  destination = null;
  stage = 0;
  elapsed = 0;
  finished = false;
  heat = caught = 0;
  patrol.root.visible = false;
  keys = {};
  $('toast').hidden = true;
  $('title').hidden = true;
  $('hud').hidden = false;
  $('hud').className='';
  for (let a of vehicles) if (!a.ai) restore(a);
  for(const v of [blueHatch,oldFord])v.root.visible=m!=='run';
  for (let a of traffic) a.root.visible = m !== 'run';
  if (m === 'run') {
    // The weather holds for the whole run.
    raceWet = weather === 'Rain' || (weather === 'Auto' && wetNow());
    wetOverride = raceWet;
    rain = raceWet ? 1 : 0;
    if (v !== car) {
      [car.x, car.z, car.a] = v.spawn;
      sync(car);
    }
    v.x = start.x;
    v.z = start.z;
    v.a = 1.08;
    sync(v);
    choose(v);
    message((raceWet ? 'Wet run' : 'Dry run') + ' • Drive through the gold gates • Go!', 2);
  } else {
    Object.assign(foot, inSquare ? townStart : streetStart);
    if(tour8){
      choose(car);if(!mini)toggleMini();message('Westlodge   ·   Follow the gold route to Beach',3);
    }else if(estateMode){
      choose(car);if(!mini)toggleMini();message('Bantry House   ·   Drive up to the house',3);
    }else if(coastDrive){
      choose(car); if(!mini)toggleMini();
      message('The Quay   ·   Keep the bay on your right',3);
    }else{
    choose(null);
    if(inSquare) message('Market day   ·   Explore on foot or '+prompt2('press F','tap Enter')+' to drive',3);
    else message('Your red GT is on the right. The tractor isn’t yours.', 3);
    }
  }
  gatePos();
  raceStart();
  running = true;
  audioStart();
  if ($('panel').open) $('panel').close();
  sharpen(drive || foot, true);
  last = lastFrame = performance.now();
  slow = 16;
}
$('estateStart').onclick=()=>begin('free',car,'estate');
$('outerStart').onclick=()=>begin('free',car,'outer');
$('coastStart').onclick=()=>begin('free',car,'coast');
$('squareStart').onclick = () => begin('free',car,true);
$('run').onclick = () => begin('run');
$('free').onclick = () => begin('free');
$('sound').onclick = () => {
  muted = !muted;
  volume();
  savePrefs();
};
const help =
  '<dl><dt>Last Orders</dt><dd>E or F to meet the group, collect Niamh and board the cab. Follow gold and stop near Bantry House.</dd><dt>E</dt><dd>Go into Julie’s, the Anchor or an ATM</dd><dt>W S / ↑ ↓</dt><dd>Accelerate, brake or reverse</dd><dt>A D / ← →</dt><dd>Steer or turn on foot</dd><dt>F</dt><dd>Enter or exit when stopped</dd><dt>V</dt><dd>Cab, bonnet or chase view</dd><dt>C</dt><dd>Hide or show the HUD</dd><dt>Mouse drag</dt><dd>Look around</dd><dt>Space / Shift</dt><dd>Handbrake / sprint on foot</dd><dt>H / P / B</dt><dd>Horn / wipers / radio</dd><dt>G / L</dt><dd>High beams / day or night</dd><dt>M / N / Esc</dt><dd>Street map / minimap / pause</dd><dt>R</dt><dd>Recover vehicle or return to your starting point</dd></dl>';
function finishLine(before) {
  const got = medalFor(elapsed),
    next = got < 0 ? 2 : got - 1,
    best = !before
      ? 'First ' + (raceWet ? 'wet' : 'dry') + ' time on the board'
      : elapsed < before
        ? 'New personal best, ' + (before - elapsed).toFixed(2) + ' s quicker'
        : 'Personal best ' + timeStr(before);
  return best + (next >= 0 ? ' &nbsp; · &nbsp; ' + medalNames[next] + ' is ' + (elapsed - targets()[next]).toFixed(2) + ' s away' : '');
}
const touchHelp =
  '<dl><dt>Gold button</dt><dd>Tap it to go into Julie’s, the Anchor or an ATM, or to carry on with Last Orders</dd><dt>◀ ▶</dt><dd>Steer, or turn on foot</dd><dt>▲ ▼</dt><dd>Go, or brake and reverse</dd><dt>Hand brake</dt><dd>Slide the back end around</dd><dt>Run</dt><dd>Tap to start or stop running on foot</dd><dt>Enter / Exit</dt><dd>Get in or out of a stopped vehicle</dd><dt>View</dt><dd>Chase, driver’s seat or bonnet</dd><dt>Radio</dt><dd>Next tune on Bay FM, then off</dd><dt>Drag the scene</dt><dd>Look around</dd></dl>';
function pause(page = 'controls', before = null) {
  setAtlas(false);
  running = false;
  keys = {};
  volume();
  drag = null;
  let menu = !mode,
    end = page === 'end',
    s = $('sheet'),
    controls = touchy ? touchHelp : help;
  s.innerHTML = end
    ? '<small>BAY RUN &nbsp; / &nbsp; ' +
      drive.name.toUpperCase() +
      '</small><h2>Finish &nbsp; ' +
      timeStr(elapsed) +
      '</h2><p>' +
      finishLine(before) +
      '</p>' +
      medalRow(elapsed)
    : '<h2>' + (menu ? 'Controls' : 'Paused') + '</h2>' + (menu ? controls : '');
  if (!menu && !end)
    s.innerHTML +=
      '<div class="row"><button id="skyToggle">Weather · ' +
      weather +
      '</button>' + (gl ? '<button id="clockToggle">Time · ' + clock + '</button>' : '') + '<button id="recover">Recover</button></div><p id="skyNote" hidden>The new weather starts with your next run.</p>';
  if (mode === 'run' && !end && !menu)
    s.innerHTML += '<p>' + (raceWet ? 'Wet' : 'Dry') + ' run &nbsp; · &nbsp; Personal best ' + (record() ? timeStr(Number(record())) : 'not set') + '</p>' + medalRow(Number(record()));
  if ((mode === 'run' || end) && !menu)
    s.innerHTML +=
      '<div class="row">' +
      ['Rally GT', 'Tractor', 'Van']
        .map((n, i) => '<button data-trial="' + i + '">Race ' + n + '</button>')
        .join('') +
      '</div>';
  if (!menu && !end)
    s.innerHTML += '<details' + (innerHeight > 700 && !touchy ? ' open' : '') + '><summary>Controls</summary>' + controls + '</details>';
  if (menu)
    s.innerHTML +=
      '<p>In Bantry you can go into Julie’s Diner, the Anchor Tavern and the ATMs on foot. Running tires you out, and food gets your breath back. Night Sprint starts at Bantry House. Airfield Drive starts beside the Westlodge. Follow the gold route and take two right turns to Beach. Rural striped discs mean 60 km/h.</p><p>Bantry House starts inside the estate gates. Follow the drive, stop and '+prompt2('press F','tap Exit')+' to explore the fountain and Hundred Steps. Coast Drive follows The Quay and the N71 via Bantry House and Abbey Beach to the Westlodge Hotel. Follow the gold line, then turn left into the hotel. '+prompt2('Press V','Tap View')+' for the driver’s view. Start at Wolfe Tone Square to find the statue, bus shelter and market on foot. The blue Civic and the battered Escort are parked to your right beyond the GT.'+prompt2(' Press C for a clear view.','')+' Open the map to visit a landmark.</p><p><a href="SOURCES.txt" target="_blank" rel="noopener">Map and elevation credits</a></p>';
  $('back').textContent = menu ? 'Back' : end ? 'Free roam' : 'Resume';
  $('home').hidden = $('reset').hidden = menu;
  $('reset').textContent = mode === 'run' ? 'Restart' : 'Reset';

  if ($('skyToggle'))
    $('skyToggle').onclick = () => {
      weather = weather === 'Auto' ? 'Rain' : weather === 'Rain' ? 'Clear' : 'Auto';
      $('skyToggle').textContent = 'Weather · ' + weather;
      $('skyNote').hidden = mode !== 'run';
      savePrefs();
    };
  if ($('clockToggle'))
    $('clockToggle').onclick = () => {
      const names = Object.keys(looks);
      setClock(names[(names.indexOf(clock) + 1) % names.length]);
      $('clockToggle').textContent = 'Time · ' + clock;
      savePrefs();
    };
  if ($('recover'))
    $('recover').onclick = () => {
      resume();
      recover();
    };
  for (let b of s.querySelectorAll('[data-trial]'))
    b.onclick = () => begin('run', vehicles[Number(b.dataset.trial)]);
  $('panel').showModal();
  $('panel').scrollTop = 0;
}
function resume() {
  if (finished) return begin('free');
  $('panel').close();
  if (mode) {
    running = true;
    last = lastFrame = performance.now();
    audioStart();
  }
}
$('panel').oncancel = (e) => {
  e.preventDefault();
  resume();
};
$('pausebtn').onclick = () => pause();
$('mapbtn').onclick = () => setAtlas(!atlasOpen);
$('guide').onclick = () => pause();
$('back').onclick = resume;
$('home').onclick = () => {
  mode = '';
  running = finished = false;
  $('panel').close();
  $('hud').hidden = true;
  $('title').hidden = false;
  titleProgress();
  volume();
};
$('reset').onclick = () => shift92.stage?start92():night9?start9():lateNight?$('after').onclick():begin(mode, mode === 'run' ? drive : car,tour8?'outer':estateMode?'estate':coastDrive?'coast':inSquare);
function nearest() {
  let best = 3.9,
    res;
  for (let v of vehicles)
    if (!v.ai && v.root.visible) {
      let d = dist(foot, v);
      if (d < best) {
        best = d;
        res = v;
      }
    }
  return res;
}
function enter() {
  if (mode === 'run') {
    message('Switch vehicles from the pause menu');
    return;
  }
  if (drive) {
    if (abs(drive.speed) > 1.5) return message('Stop to get out');
    for (let side of [1, -1, 1.6, -1.6]) {
      let x = drive.x + side * cos(drive.a) * 2.1,
        z = drive.z - side * sin(drive.a) * 2.1;
      if (!hit(x, z, 0.35) && !vehicles.some((v) => v.root.visible && dist(v, { x, z }) < 1.6)) {
        Object.assign(foot, { x, z, a: drive.a, speed: 0 });
        drive.speed = 0;
        settle(drive);
        pose(drive);
        choose(null);
        return;
      }
    }
    message('Move away from the obstruction');
  } else {
    let v = nearest();
    if (!v) return message('Walk closer to a parked vehicle');
    choose(v);
    if (v !== car) {
      message('Vehicle reported stolen • Lose the Gardaí', 3);
      chase(v);
    } else message('Rally GT • Your car');
  }
}
let trail = [];
function chase(v) {
  // Mal’s passengers have enough going on.
  if (shift92.stage) return;
  heat = 18;
  caught = 0;
  trail = [];
  patrol.root.visible = true;
  patrol.a = v.a;
  patrol.speed = 0;
  for (let r of [28, 22, 17, 12, 8, 5]) {
    patrol.x = v.x + sin(v.a) * r;
    patrol.z = v.z + cos(v.a) * r;
    if (!hit(patrol.x, patrol.z, 1)) break;
  }
  sync(patrol);
}
function recover() {
  if(shift92.stage){
    if(shift92.stage<4){Object.assign(foot,club92,{a:1.28});return}
    const k=project8(lane92,drive.x,drive.z).index;
    const [x,z]=lane92[k-1],[u,v]=lane92[k];
    Object.assign(drive,{x,z,a:atan2(x-u,z-v),speed:0,turn:0});
    if(k===1||blocked(x,z,drive,drive.a))restore(drive);
    camAngle=drive.a;shift92.lastSpeed=0;sync(drive);return
  }
  if(night9)return start9();
  if (mode === 'run') {
    let from = route[stage - 1] || start,
      to = route[stage];
    drive.x = from.x;
    drive.z = from.z;
    let next = raceLine[(from.i || 0) + 1];
    drive.a = atan2(from.x - next[0], from.z - next[1]);
    drive.speed = drive.turn = 0;
    camAngle = drive.a;
    elapsed += 3;
    message('Back on course • +3 s');
  } else if (drive) {
    if(tour8&&drive===car){
      const k=project8(outerDrive,drive.x,drive.z).index;
      const [x,z]=outerDrive[k-1],[u,v]=outerDrive[k];Object.assign(drive,{x,z,a:atan2(x-u,z-v),speed:0,turn:0});sync(drive);
    }else if(estateMode&&drive===car){restore(car);visitStage=0;}else if(coastDrive&&drive===car){
      // Nearest clear point on the route. Step back if something is parked there.
      const {at}=coastProgress(drive.x,drive.z);
      let q=null;
      for(let back=0;back<=60&&!q;back+=6){
        const c=coastPoint(max(0,at-back));
        if(!blocked(c.x,c.z,drive,c.a))q=c;
      }
      const [x,z,a]=coastSpawn;
      Object.assign(drive,q||{x,z,a},{turn:0,speed:0});coastStage=min(2,coastStage);sync(drive);
    }else restore(drive);
    camAngle = drive.a;
    message(coastDrive&&drive===car?'Back on the coast road':'Returned to parking spot');
  } else if(tour8||coastDrive||estateMode) {
    choose(car); message('Back in the GT');
  } else {
    Object.assign(foot,inSquare ? townStart : streetStart);
    message(inSquare ? 'Back in Wolfe Tone Square' : 'Back on New Street');
  }
  if (drive) settle(drive);
  turnCam = tilt = 0;
}
function press(k) {
  if (!mode) {
    if (k === 'Enter' && !$('panel').open) begin('free', car, 'estate');
    return;
  }
  if (!running) {
    if (k === 'KeyM' || k === 'Escape') resume();
    return;
  }
  if(shift92.stage&&['KeyF','KeyE'].includes(k))return call92();
  if(k==='KeyE'){door9.onclick();return}
  switch (k) {
    case 'KeyL':
      if(!night9&&!shift92.stage){
        const dark=!look.night;
        if(!dark&&clock==='Night')setClock('Day');
        nightFall(dark);message(dark?'After Hours • G high beams':'Daylight',3);
      }
      break;
    case 'KeyG':
      if(drive&&look.night){afterDark.high=!afterDark.high;message(afterDark.high?'High beams':'Dipped beams',2)}
      break;
    case 'KeyC':
      $('hud').classList.toggle('clean');
      break;
    case 'KeyF':
      enter();
      break;
    case 'KeyV':
      lookUp = 0;
      view = (view + 1) % (drive ? 3 : 2);
      turnCam = tilt = 0;
      message((drive ? ['Chase', 'Cockpit', 'Bonnet'] : ['Follow', 'First person'])[view], 1);
      break;
    case 'KeyP':
      blades = !blades;
      message('Wipers ' + (blades ? 'on' : 'off'));
      break;
    case 'KeyB':
      tuneRadio();
      break;
    case 'KeyH':
      if (drive) honk(drive);
      break;
    case 'KeyR':
      recover();
      break;
    case 'Escape':
      if (atlasOpen) setAtlas(false);
      else pause();
      break;
    case 'KeyM':
      setAtlas(!atlasOpen);
      break;
    case 'KeyN':
      toggleMini();
      break;
  }
}
addEventListener('keydown', (e) => {
  if (e.code === 'Escape' && $('panel').open) return;
  if (e.target.tagName === 'BUTTON' && ['Enter', 'Space'].includes(e.code) && !running) return;
  if (running) e.preventDefault();
  if (!e.repeat) press(e.code);
  keys[e.code] = 1;
});
addEventListener('keyup', (e) => (keys[e.code] = 0));
addEventListener('blur', () => {
  keys = {};
  drag = null;
  if (running) pause();
});
for (let b of document.querySelectorAll('[data-k]')) {
  let k;
  b.onpointerdown = (e) => {
    e.preventDefault();
    b.setPointerCapture(e.pointerId);
    k = b.dataset.k;
    if (k === 'ShiftLeft') return (keys[k] = keys[k] ? 0 : 1);
    keys[k] = 1;
    press(k);
  };
  b.onlostpointercapture = () => {
    if (k !== 'ShiftLeft') keys[k] = 0;
  };
}
renderer.domElement.onpointerdown = (e) => {
  if (running) {
    drag = [e.clientX, e.clientY];
    renderer.domElement.setPointerCapture(e.pointerId);
  }
};
renderer.domElement.onpointermove = (e) => {
  if (!drag) return;
  turnCam -= (e.clientX - drag[0]) * 0.006;
  tilt = clamp(tilt - (e.clientY - drag[1]) * 0.004, -0.51, 0.49);
  drag = [e.clientX, e.clientY];
};
renderer.domElement.onlostpointercapture = () => (drag = null);

// Left-hand circulation around the centre and the southern loop.
const circuit = [
  [-50.8, -18.7],
  [-60.3, -24],
  [-65.9, -30.9],
  [-67.8, -37.4],
  [-58.1, -63.8],
  [-55, -73.8],
  [-48.6, -81],
  [-38.2, -83.1],
  [-29.4, -82.5],
  [2.3, -62.7],
  [23.5, -49.8],
  [37.6, -42.2],
  [65.9, -29.6],
  [103.6, -15],
  [108.2, -10.1],
  [112.1, 5.4],
  [103.9, 17.7],
  [98.9, 24.3],
  [92.6, 27.6],
  [87.7, 28.5],
  [39, 2.6],
  [21.9, -6.6],
  [0.5, -18.5],
  [-11, -22.5],
  [-22.4, -22.7],
  [-38.2, -20.6],
];
function runTraffic(v, dt) {
  let p = circuit[v.i],
    dx = p[0] - v.x,
    dz = p[1] - v.z,
    d = hypot(dx, dz),
    a = atan2(-dx, -dz);
  if (v.push) return;
  if (d < 0.6) {
    v.i = (v.i + 1) % circuit.length;
    return;
  }
  let o = drive || foot,
    wait = dist(v, o) < 5 && (o.x - v.x) * dx + (o.z - v.z) * dz > 0;
  if (!wait) {
    let move = min(d, 6.75 * dt);
    v.x += (move * dx) / d;
    v.z += (move * dz) / d;
    v.a += Math.sin(a - v.a) * dt * 6;
    sync(v);
  }
}
traffic.forEach((v, i) => {
  v.i = [1, 6, 10, 14, 19, 23][i];
  [v.x, v.z] = circuit[v.i - 1];
  let p = circuit[v.i];
  v.a = atan2(v.x - p[0], v.z - p[1]);
  sync(v);
});
// Step out beside a parked car, on whichever side is clear.
function besideCar(v) {
  for (let r of [2.1, 3.4, 5])
    for (let i = 0; i < 8; i++) {
      const a = v.a + (i * PI) / 4,
        q = { x: v.x + r * cos(a), z: v.z - r * sin(a) };
      if (!hit(q.x, q.z, 0.38) && !vehicles.some((u) => u.root.visible && dist(u, q) < 1.6))
        return { ...q, a: v.a, speed: 0 };
    }
  return null;
}
function police(dt, p) {
  if (heat <= 0) return;
  let d = dist(p, patrol);
  if (d > 11) heat -= dt * (d > 31 ? 2 : 1);
  else heat = max(heat, 3);
  caught = (d < 4.4 || officerNear(p)) && abs(p.speed) < 4 ? caught + dt : max(0, caught - dt);
  if (caught > 2.8) {
    heat = 0;
    night9 = false;
    rival9.root.visible = false;
    if (drive) restore(drive);
    const spot = (estateMode || coastDrive || tour8) && besideCar(car);
    if (spot) {
      if (estateMode) visitStage = 0;
      Object.assign(foot, spot);
      message('Caught • Back beside your GT', 3);
    } else {
      // Released outside the Garda station with your car waiting on the road.
      cash9 = max(0, cash9 - 5);
      Object.assign(foot, { x: -120, z: -5, a: PI });
      const q = coastPoint(coastProgress(-131, -4).at);
      if (!blocked(q.x, q.z, car, q.a)) {
        Object.assign(car, { x: q.x, z: q.z, a: q.a, speed: 0, turn: 0 });
        settle(car);
        sync(car);
        Object.assign(foot, besideCar(car) || {});
      }
      message('The Quay • Fined ' + money9(5) + ' and released', 3);
    }
    choose(null);
    camAngle = foot.a;
    sharpen(foot, true);
  } else if (heat <= 0) message('You lost the Gardaí');
  if (heat <= 0) {
    patrol.root.visible = false;
    return;
  }
  if (!trail.length || dist(p, trail[trail.length - 1]) > 2.3) trail.push({ x: p.x, z: p.z });
  while (trail.length > 1 && dist(patrol, trail[0]) < 2) trail.shift();
  let q = trail[0];
  patrol.a = atan2(patrol.x - q.x, patrol.z - q.z);
  // The patrol holds back a little behind slow vehicles, so a tractor can still get away.
  patrol.speed = min(16, (drive ? drive.top : 20) * 0.8, patrol.speed + dt * 3.2);
  let s = d > 3.1 && !onFoot ? min(dt * patrol.speed, dist(patrol, q)) : 0;
  patrol.x -= s * sin(patrol.a);
  patrol.z -= s * cos(patrol.a);
  sync(patrol);
  patrol.flash.forEach((m, i) => m.material.color.setHex((Math.floor(t * 6) + i) % 2 ? 0x1766ff : 0xbcecff));
  if (Math.floor(t * 2) !== Math.floor((t - dt) * 2)) tone(Math.floor(t * 2) % 2 ? 612 : 829, 0.5, 0.096);
}
function blocked(x, z, p, a) {
  let r = drive ? drive.w + 0.09 : 0.34;
  for (let end of drive ? [-1, 1] : [0]) {
    let front = end * (drive ? drive.L - r : 0),
      X = x - sin(a) * front,
      Z = z - cos(a) * front;
    if (
      hit(X, Z, r) ||
      vehicles.some(
        (v) =>
          v !== drive &&
          v.root.visible &&
          v !== patrol &&
          v !== rival9 &&
          !(mode === 'run' && v.ai) &&
          hypot(X - v.x, Z - v.z) < r + 1.12
      )
    )
      return true;
  }
  return false;
}
function step(dt) {
  if (keys.KeyW || keys.KeyS || keys.ArrowUp || keys.ArrowDown || drag) lookUp *= Math.exp(-dt * 5);
  let p = drive || foot,
    forward = +!!(keys.KeyW || keys.ArrowUp) - !!(keys.KeyS || keys.ArrowDown),
    side = +!!(keys.KeyA || keys.ArrowLeft) - !!(keys.KeyD || keys.ArrowRight),
    a = p.a,
    next = null;
  if (drive) {
    next = handle(drive, forward, side, dt);
    a = next.a;
  } else {
    a += side * dt * 2.7;
    p.speed += (forward * (canRun(forward, dt) ? 7 : 4.15) - p.speed) * min(1, dt * 13);
    if (!forward && abs(p.speed) < 0.3) p.speed = 0;
  }
  let nx = next ? next.x : p.x - sin(a) * p.speed * dt,
    nz = next ? next.z : p.z - cos(a) * p.speed * dt;
  if (drive) bowl(drive, nx, nz, a);
  if (blocked(nx, nz, p, a)) {
    if (!drive) p.a = a;
    if (!(drive && shove(drive, nx, nz, a)) && !glance(p, a, dt)) {
      if (drive && abs(p.speed) > 3 && t > collideTimer) {
        tone(65, 0.3, 0.49, 'sawtooth');
        collideTimer = t + 0.55;
      }
      p.speed *= -0.23;
      if (drive) {
        drive.pitchRate -= p.speed * 0.12;
        drive.slip *= -0.23;
        drive.yaw = 0;
      }
    }
  } else {
    p.x = nx;
    p.z = nz;
    p.a = a;
  }
  coastPushed(dt);
  runProps(dt);
  if (drive) {
    ride(drive, dt);
    knock(drive);
    pose(drive);
  } else {
    player.g.position.set(p.x, height(p.x, p.z) + 0.06, p.z);
    player.g.rotation.y = p.a;
    strutting += ((abs(p.speed) > 4.8 ? 1 : 0) - strutting) * min(1, dt * 7);
    if (strutting > 0.02) swagger(player, dt, strutting);
    else {
      relax(player);
      player.step(p.speed ? sin(t * 11) * 0.66 : 0);
    }
  }
  if (mode === 'run' && !finished) {
    if (elapsed > 0 || abs(p.speed) > 0.01) elapsed += dt;
    raceSample();
    if (dist(p, route[stage]) < 6.45) {
      tone(680, 0.29, 0.26);
      racePass(stage);
      if (stage === route.length - 1) {
        finished = true;
        gate.visible = false;
        const before = raceFinish();
        try {
          if (!record() || elapsed < Number(record()))
            localStorage.setItem(recordKey(), String(elapsed));
        } catch {}
        pause('end', before);
        return;
      }
      stage++;
      gatePos();
    }
  }
  if (mode !== 'run') traffic.forEach((v) => runTraffic(v, dt));
  coastTraffic(dt,p);
  update9(dt);
  police(dt, p);
  boost9 = max(0, boost9 - dt);
  drink9 = max(0, drink9 - dt / 900);
  if (drive || !running9) energy9 = min(100, energy9 + dt * (boost9 ? 10 : 6));
}
const rainCount = 1150,
  rainGeo = new T.BufferGeometry(),
  positions = new Float32Array(rainCount * 6);
for (let i = 0; i < positions.length; i += 6) {
  positions[i] = rand() * 40 - 20;
  positions[i + 1] = rand() * 20;
  positions[i + 2] = rand() * 40 - 20;
}
rainGeo.setAttribute('position', new T.BufferAttribute(positions, 3));
const drops = new T.LineSegments(
  rainGeo,
  new T.LineBasicMaterial({ color: 0xc9e6ef, transparent: true, opacity: 0.46 })
);
drops.frustumCulled = false;
scene.add(drops);
function wetNow() {
  return t % 131 > 78;
}
function atmosphere(dt, p) {
  let wet = mode === 'run' ? raceWet : weather === 'Rain' || (weather === 'Auto' && wetNow());
  if (mode === 'free' && wetShift) wet = true;
  if (wet !== wetOverride) {
    wetOverride = wet;
    blades = wet;
    message(wet ? 'Rain coming in from the bay' : 'Clearing skies');
  }
  rain = clamp(rain + (wet ? 1 : -1) * dt * 0.42, 0, 1);
  sky.material.uniforms.rain.value = rain;
  sun.intensity = look.sun * (1 - 0.834 * rain);
  ambient.intensity = look.fill;
  scene.fog.density = 0.00265 + 0.0038 * rain;
  scene.fog.color.setRGB(look.fog[0] * (1 - 0.4 * rain), look.fog[1] * (1 - 0.26 * rain), look.fog[2] * (1 - 0.17 * rain));
  drops.visible = rain > 0.03;
  drops.material.opacity = rain * (look.night ? 0.2 : 0.48);
  drops.position.set(p.x, height(p.x, p.z), p.z);
  if (drops.visible) {
    for (let i = 0; i < positions.length; i += 6) {
      positions[i + 1] = (positions[i + 1] + 20 - dt * 16) % 20;
      positions[i + 3] = positions[i] + 0.084;
      positions[i + 4] = positions[i + 1] + 0.51;
      positions[i + 5] = positions[i + 2];
    }
    rainGeo.attributes.position.needsUpdate = true;
  }
  sun.position.set(p.x + look.at[0], look.at[1] + height(p.x, p.z), p.z + look.at[2]);
  sun.target.position.set(p.x, height(p.x, p.z), p.z);
  sky.position.copy(cam.position);
  jets(t,p);
  runGardai(dt, p);
  walkers.forEach((v, i) => {
    let b = t * (.047+i%4*.006) + i * 2.42;
    let [x, z, X, Z] = [
        [10, -30, 64, -3.4],
        [38, 8, 79, 30],
        [-25, -53, 18, -32],
        [159, 53, 206, 75],
        [162, 66, 201, 84],
        [-104, -3, -56, -13],
        [-1019,314.5,-1080,325.2],
        [-948,304.2,-994,310.6],
        [-1160,339.7,-1189,344.8],
        [-1470,881,-1471,898],
        [-822,332,-822,362],[-819,365,-798,365],[-810,398,-795,398],
        [-764,368,-764,394],[-788,365,-768,365],[-790,398,-766,398],
        [-827,317,-800,317],[-893,368,-867,370]
      ][i<12?i%6:i<18?6+(i-12)%4:i-8],
      f = 0.5 + 0.485 * sin(b),
      a = x + f * (X - x),
      u = z + f * (Z - z);
    if (tumble(v, dt, a, u)) {
      v.g.visible = true;
      return;
    }
    v.g.position.set(a, height(a, u) + 0.05, u);
    v.g.rotation.y = atan2(x - X, z - Z) + (cos(b) > 0 ? 0 : PI);
    v.g.visible=hypot(a-p.x,u-p.z)<(gl?132:80);
    v.step(sin(t * (5.4+.22*(i%5)) + i) * (.31+i%3*.065)*min(1,abs(cos(b))*3));
  });
  chev.position.y = 4.62 + sin(t * 3) * 0.21;
}
function camera(dt, p) {
  if (!drag) {
    turnCam *= Math.exp(-dt * 5);
    tilt *= Math.exp(-dt * 5);
  }
  let cab = drive && view === 1,
    follow = !view;
  camAngle += atan2(sin(p.a - camAngle), cos(p.a - camAngle)) * min(1, dt * 8);
  let a = (follow && drive ? camAngle : p.a) + turnCam;
  player.g.visible = !drive && follow;
  cockpit.visible = !!cab;
  cabin.value = cab ? 1.2 : 0;
  for(const v of [car,blueHatch,oldFord]) v.glazing.visible=!(cab&&v===drive);
  if (follow) {
    let range = drive ? 6.65 + drive.h * 0.61 + abs(p.speed) * 0.043 : 4.6;
    for (let i = 0.9; i < range; i += 0.3)
      if (walls.some((b) => inside(p.x + sin(a) * i, p.z + cos(a) * i, b, 0.13))) {
        range = i - 0.36;
        break;
      }
    let h = drive ? drive.h + 0.28 : 1.55;
    cam.position.set(p.x + sin(a) * range, h + range * (drive ? 0.335 : 0.247), p.z + cos(a) * range);
    cam.rotation.set((drive ? -0.289 : -0.2) + tilt, a, 0, 'YXZ');
  } else if (!drive) {
    cam.position.set(p.x, 1.68, p.z);
    cam.rotation.set(tilt - 0.04 + lookUp, a, 0, 'YXZ');
  } else {
    let v = drive,
      xx = cab ? v.seatX : 0,
      zz = cab ? v.seatZ : -v.L + 0.25;
    cam.position.set(
      v.x + cos(v.a) * xx + sin(v.a) * zz,
      (cab ? v.seatY : v.type === 1 ? 1.93 : v.seatY + 0.17) + 0.055,
      v.z - sin(v.a) * xx + cos(v.a) * zz
    );
    cam.rotation.set(tilt - (cab ? 0.094 : 0.106), a, 0, 'YXZ');
    cockpit.position.copy(cam.position);
    cockpit.rotation.y = v.a;
    steerArms(v.turn);
    trimCab(v);
    needles[0].rotation.z = 2.37 - abs(v.speed) * (4.74*3.6/200);
    needles[1].rotation.z = 2.37 - revs(v) * 0.68 * 4.74;
    if (blades) wipe += dt * 6;
    else wipe = 0;
    wipers.forEach((b) => (b.rotation.z = 0.045 + 0.661 * (1 - cos(wipe))));
  }
  let slope = drive ? (view ? drive.root.rotation.x : drive.slope || 0) : 0;
  cam.position.y += height(p.x, p.z) + (drive ? drive.lift * (view ? 1 : 0.6) : 0);
  if (follow) {
    cam.position.y += height(cam.position.x, cam.position.z) - height(p.x, p.z);
    cam.rotation.x += slope * 0.7;
  } else if (drive) {
    cam.rotation.x += slope;
    cockpit.position.copy(cam.position);
    cockpit.rotation.set(slope, p.a, 0, 'YXZ');
  }
  let f = (cab ? 72 : 65) + max(0, 1.35 - cam.aspect) * 23;
  if (f !== cam.fov) {
    cam.fov = f;
    cam.updateProjectionMatrix();
  }
}

function setText(el, s) {
  if (el.textContent !== s) el.textContent = s;
}
// One button changes job: get in, get out, or recover during a run.
function touchButtons(race, near) {
  const act = $('tAct'), slide = $('tSlide');
  setText(act, race ? 'Reset' : drive ? 'Exit' : 'Enter');
  act.dataset.k = race ? 'KeyR' : 'KeyF';
  act.classList.toggle('dim', !race && !drive && !near);
  setText(slide, drive ? 'Hand brake' : 'Run');
  slide.dataset.k = drive ? 'Space' : 'ShiftLeft';
  slide.classList.toggle('on', !drive && !!keys.ShiftLeft);
  $('tRadio').style.visibility = drive ? '' : 'hidden';
  $('tHorn').classList.toggle('dim', !drive);
  const beams = !!drive && !!look.night && !!gl;
  $('tBeam').hidden = !beams;
  $('tBeam').classList.toggle('on', afterDark.high);
  $('tRadio').classList.toggle('half', beams);
}
function ui(p) {
  let race = mode === 'run',
    v = nearest();
  $('speed').hidden = !drive;
  $('mph').textContent = Math.round(abs(p.speed) * 3.6);
  $('model').textContent = drive ? drive.name : '';
  $('rpm').style.strokeDasharray = (drive ? (252 * abs(p.speed)) / drive.top : 0) + ' 400';
  let location = closest(p.x, p.z);
  $('place').textContent = location.d > 30 ? 'West Cork' : location.s.r.name || 'Bantry';
  if(abs(p.x+793)<40&&p.z>360&&p.z<460)$('place').textContent=p.z>=400?'Hundred Steps':'Bantry Gardens';
  $('label').textContent = race
    ? 'BAY RUN   /   ' + String(stage + 1).padStart(2, '0') + ' OF ' + route.length
    : 'FREE ROAM   /   '+year9;
  $('task').textContent = race ? route[stage].n : drive ? drive.name : 'On foot';
  $('timing').textContent = race ? timeStr(elapsed) : '';
  if(tour8&&drive)outerInfo(p);
  const post=$('posted'),limit=limit8(location.s.r,p.x,p.z);
  post.hidden=!drive||race||location.d>9;
  post.textContent=limit;
  post.classList.toggle('over',abs(p.speed)*3.6>limit+1);
  if(estateMode)tourUI(p);
  if(coastDrive && drive)coastHUD(p);
  if(coastDrive && !drive && dist(foot,car)>15){
    $('task').textContent='Exploring on foot';
    $('timing').textContent=prompt2('R  ·  Return to your car','Pause, then Recover, for your car');
  }
  if(inSquare && !drive && !atlasOpen && dist(foot,townStart)<65){
    for(const i of walkStops){
      if(!visited.has(i) && dist(foot,spots[i]) < (i===5?6:4.7)){
        visited.add(i);
        message(visited.size===3 ? 'Square walk complete  ·  3 of 3' : spots[i].name+'  ·  '+visited.size+' of 3', 2.4);
      }
    }
    const nextStop=walkStops.find(i=>!visited.has(i));
    $('label').textContent='SQUARE WALK   /   '+visited.size+' OF 3';
    $('task').textContent=nextStop===undefined ? 'Square walk complete' : 'Find '+spots[nextStop].name;
  }
  social9();
  if(night9){
   $('label').textContent='NIGHT SPRINT   /   '+clock9.toFixed(1)+' s';
   $('task').textContent='Glanza  •  '+Math.round(abs(s9-r9))+' m '+(s9>=r9?'behind':'ahead');
   $('timing').textContent=Math.round(project8(sprint9,p.x,p.z).len-s9)+' m to Beach';
  }
  $('heat').hidden = heat <= 0;
  $('heat').textContent =
    caught > 0 ? 'Stop imminent • Get moving!' : 'GARDAÍ   •   ' + Math.ceil(heat) + ' s';
  if (heat > 0 && dist(p, patrol) <= 11 && caught === 0) $('heat').textContent = 'GARDAÍ • Pull away';
  touchButtons(race, v);
  $('hint').hidden = touchy && (!!drive || !v);
  $('hint').textContent = touchy
    ? v ? (v === car ? 'Enter ' : 'Steal ') + v.name : ''
    : drive
    ? race
        ? 'V  Camera     ·     M  Map     ·     R  Recover'
        : 'F  Exit     ·     V  Camera     ·     M  Map     ·     B  Radio'
    : v
      ? 'F   ' + (v === car ? 'Enter ' : 'Steal ') + v.name + '   ·   M  Map'
      : 'M  Street map   ·   V  View   ·   Shift  Run';
  $('pin').hidden = !race;
  if (race) {
    let q = route[stage],
      b = atan2(p.x - q.x, p.z - q.z) - p.a,
      angle = atan2(sin(b), cos(b));
    $('pin').textContent =
      (abs(angle) > 2.47 ? '↶  ' : angle > 0.27 ? '◀  ' : angle < -0.27 ? '▶  ' : '▲  ') +
      Math.round(dist(p, q)) +
      ' m';
    $('pin').style.left = clamp(50 - angle * 33, 16, 84) + '%';
  }
  findLandmarks(p);
  if (t > toastTime) $('toast').hidden = true;
  hud92(p);updateAtlas(p);
}
let groundAt = 0,
  slow = 16,
  lastFrame = performance.now(),
  tuneAt = lastFrame + 5000;
let last = performance.now(),
  uiAt = -1;
function frame(now) {
  requestAnimationFrame(frame);
  if (!running) {
    if (gl && !lite && !mode && now > groundAt) {
      groundAt = now + 90;
      sharpen(car);
    }
    return;
  }
  let dt = min(0.23, (now - last) / 1000);
  last = now;
  t += dt;
  for (let n = dt; n > 0 && running; n -= 1 / 60) step(min(1 / 60, n));
  let p = drive || foot;
  camera(dt, p);
  atmosphere(dt, p);
  tick92(dt);
  soundFrame(p);
  moveGhost(p);
  if (t > uiAt) {
    ui(p);
    uiAt = t + 0.05;
  }
  visibleNear(p);
  effects(dt, p);
  if (gl && now > groundAt) {
    groundAt = now + 160;
    sharpen(p);
  }
  // Lower the resolution once or twice if this phone cannot keep up.
  if (lite) {
    slow = slow * 0.98 + (now - lastFrame) * 0.02;
    lastFrame = now;
    if (now > tuneAt && slow > 25 && sharpness > 1) {
      sharpness = max(1, sharpness - 0.3);
      resize();
      tuneAt = now + 4000;
    }
  }
  for(const v of [blueHatch,oldFord]){
    v.root.visible=mode!=='run' && dist(v,p)<(gl?183:74);
  }
  for(const v of [...westCars,...visitors])v.root.visible=drive===v||(mode!=='run'&&dist(v,p)<150);
  updateNight(p);
  renderer.render(scene, cam);
}
requestAnimationFrame(frame);
