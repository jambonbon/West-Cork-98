'use strict';
const spots = [
  { name: 'Julie’s Diner', street: '9 Wolfe Tone Square', x: -38.7, z: -12.2, front: [-39.8, -22.6, -3.04] },
  { name: 'Anchor Tavern', street: 'New St / William St', x: 149, z: 66, front: [135.4, 59.7, -2.15] },
  { name: 'Ma Murphy’s', street: '7 New Street', x: 209.8, z: 92.9, front: [212.8, 84.6, 2.77] },
  { name:'Wolfe Tone statue', street:'Wolfe Tone Square',x:75,z:0,front:[78.9,1.8,1.14] },
  { name:'Bus shelter',street:'Wolfe Tone Square',x:67,z:6,front:[70.8,7.8,1.12] },
  { name:'Friday market',street:'Wolfe Tone Square',x:63.1,z:-10.1,front:[61.3,-6.5,-.46] },
  {name:'Bantry House',street:'House & gardens',x:-794,z:336,front:[-802,302,-2.91]},
  {name:'Abbey Beach',street:'Whiddy slip',x:-1226,z:318,front:[-1232,305,-.21]},
  {name:'Westlodge Hotel',street:'N71 · Reception',x:-1446,z:890,front:[-1474,895,-1.43]},
  {name:'Garden fountain',street:'Parterre',x:-793,z:381,front:[-793,393,0]},
  {name:'Hundred Steps',street:'Bay lookout',x:-793,z:448,front:[-793,449.5,0]},
  {name:'Organico',street:'2 Glengarriff Road',x:315.9,z:11.2,front:[310.7,1.8,-2.682]},
  {name:'Airfield lookout',street:'Beach',x:-2185,z:345,front:[-2185,340,1.48]},
];
let atlasOpen = false,
  mini = true,
  destination = null,
  focusX = 117,
  focusZ = 60,
  zoom = 1,
  followMap = false,
  held = null,
  mapAt = 0,
  labels = [],
  sizeX = 0,
  sizeZ = 0;
const chart = $('chart'),
  nav = $('nav'),
  ink = '#253a3a';
function setAtlas(v) {
  atlasOpen = v;
  $('atlas').hidden = !v;
  keys = {};
  drag = null;
  if (v) {
    refresh();
    town();
    if(coastDrive || (drive||foot).x<-375)fitCoast();
    if(estateMode){focusX=-847;focusZ=381;zoom=min(chart.clientWidth/270,chart.clientHeight/196);}
    if(inSquare && dist(drive||foot,townStart)<42){
      const compact=chart.clientWidth<700 || chart.clientHeight<380;
      focusX=compact?74:49;
      focusZ=compact?-2:-6;
      zoom=min(6,chart.clientWidth/(compact?72:174),chart.clientHeight/(compact?45:99));
    }
    refresh();
    mapAt = t;
  }
}
function toggleMini() {
  mini = !mini;
  nav.hidden = !mini;
  $('miniToggle').textContent = mini ? 'Minimap on' : 'Minimap off';
}
$('miniToggle').onclick = toggleMini;
nav.onclick = () => setAtlas(true);
nav.title = 'Street map (M) · Toggle minimap (N)';
function town() {
  focusX = 103;
  focusZ = 61;
  zoom = min(chart.clientWidth / 550, chart.clientHeight / 374);
  followMap = false;
}
function fitCoast(){
  focusX=-1120;focusZ=625;followMap=false;
  zoom=min(chart.clientWidth/2840,chart.clientHeight/1600);
}
$('coastMap').onclick=()=>{fitCoast();paintChart();};
function buttons() {
  $('poiCards').innerHTML = spots
    .map(
      (s, i) =>
        '<button data-spot="' +
        i +
        '" class="' +
        (s === destination ? 'active' : found.has(i) ? 'found' : '') +
        '"><b>' +
        (i + 1) +
        '</b>' +
        s.name +
        '<span>' +
        (found.has(i) ? '✓ Found' : s.street) +
        '</span></button>'
    )
    .join('');
  $('how').textContent = destination
    ? destination.name + ' • ' + Math.round(dist(drive || foot, destination)) + ' m away'
    : 'Drag to pan · Select a landmark to mark it on your minimap.';
  if (destination) {
    let clear = document.createElement('button');
    clear.textContent = 'Clear pin';
    clear.onclick = () => {
      destination = null;
      refresh();
    };
    $('how').after(clear);
    clear.className = 'deletepin';
    if (!shift92.stage && mode === 'free' && heat <= 0) {
      let visit = document.createElement('button');
      visit.className = 'visit';
      visit.textContent = 'Visit on foot';
      visit.onclick = () => {
        let [x, z, a] = destination.front;
        if (drive) drive.speed = 0;
        let pos = null;
        for (let j of [0, 0.9, -0.9, 1.8, -1.8, 3, -3, 4, -4]) {
          let q = { x: x + j * cos(a), z: z - j * sin(a) };
          if (!hit(q.x, q.z, 0.38) && !vehicles.some((v) => v.root.visible && dist(v, q) < 2.6)) {
            pos = q;
            break;
          }
        }
        if (!pos) {
          message('Entrance blocked • Try again in a moment');
          setAtlas(false);
          return;
        }
        Object.assign(foot, pos, { a, speed: 0 });
        choose(null);
        setAtlas(false);
        view = 1;
        lookUp = destination.name==="Organico" ? .245 : spots.indexOf(destination)===10?-.17:spots.indexOf(destination)>=6 ? .135 : destination === spots[1] ? 0.215 : spots.indexOf(destination)>=4 ? -.025 : .14;
        toastTime = 0;
        destination = null;
      };
      $('how').after(visit);
      if(destination===spots[12]){
        const b=document.createElement('button');b.textContent='Airfield Drive';b.className='driveHere';
        b.onclick=()=>begin('free',car,'outer');$('how').after(b)
      }
      if(spots.indexOf(destination)>=6&&spots.indexOf(destination)<9){
        const jump=document.createElement('button');
        jump.className='driveHere';jump.textContent='Drive nearby';
        jump.onclick=()=>{
          const i=spots.indexOf(destination)-6;
          begin('free',car,'coast');
          const [x,z,a]=[[-892,286.4,2.13],[-1155,345.4,1.76],[-1488,832,2.824]][i];
          Object.assign(car,{x,z,a});camAngle=a;coastStage=i;sync(car);
          message(i===2?'Westlodge Hotel   ·   Turn left':coastStops[i][0]+'   ·   N71');
        };
        $('how').after(jump);
      }
    }
  }
  for (let b of $('poiCards').querySelectorAll('button'))
    b.onclick = () => selectSpot(spots[+b.dataset.spot]);
}
function refresh() {
  for (let el of $('atlas').querySelectorAll('.visit,.deletepin,.driveHere')) el.remove();
  buttons();
  paintChart();
}
function selectSpot(s) {
  destination = s;
  focusX = s.x;
  focusZ = s.z;
  followMap = false;
  zoom = max(zoom, spots.indexOf(s)>=3 ? 5 : min(4, chart.clientWidth / 214));
  refresh();
}
function scale(f) {
  zoom = clamp(zoom * f, 0.15, 9);
  paintChart();
}
$('minus').onclick = () => scale(1 / 1.5);
$('plus').onclick = () => scale(1.5);
$('town').onclick = () => {
  town();
  paintChart();
};
$('locate').onclick = () => {
  followMap = !followMap;
  zoom = max(zoom, 2.1);
  paintChart();
};
$('shut').onclick = () => setAtlas(false);
chart.onwheel = (e) => {
  e.preventDefault();
  scale(e.deltaY < 0 ? 1.18 : 1 / 1.18);
};
chart.onpointerdown = (e) => {
  chart.setPointerCapture(e.pointerId);
  held = { x: e.clientX, y: e.clientY, a: focusX, b: focusZ };
  followMap = false;
};
chart.onpointermove = (e) => {
  if (held) {
    focusX = clamp(held.a - (e.clientX - held.x) / zoom, -2860, 722);
    focusZ = clamp(held.b - (e.clientY - held.y) / zoom, -471, 1580);
    paintChart();
  }
};
chart.onpointerup = (e) => {
  if (held && hypot(held.x - e.clientX, held.y - e.clientY) < 7) {
    let q = labels.find(([x, y, s]) => hypot(e.offsetX - x, e.offsetY - y) < 22);
    if (q) selectSpot(q[2]);
  }
  held = null;
};
chart.onlostpointercapture = () => (held = null);
function paintChart() {
  if (!atlasOpen) return;
  let p = drive || foot;
  if (followMap) {
    focusX = p.x;
    focusZ = p.z;
  }
  $('locate').classList.toggle('active', followMap);
  if (destination)
    $('how').textContent = destination.name + ' • ' + Math.round(dist(p, destination)) + ' m away';
  let w = chart.clientWidth,
    h = chart.clientHeight,
    ratio = min(devicePixelRatio, 2);
  if (!w || !h) return;
  if (sizeX !== w || sizeZ !== h) {
    chart.width = Math.round(w * ratio);
    chart.height = Math.round(h * ratio);
    sizeX = w;
    sizeZ = h;
  }
  let c = chart.getContext('2d');
  c.setTransform(ratio, 0, 0, ratio, 0, 0);
  drawRegion(c, w, h, focusX, focusZ, zoom, false);
}
const streetNames = [
  ['Wolfe Tone Square', 32, -24, 0.465],
  ['New Street', 179, 62, 0.43],
  ['The Quay', -208, 5, -0.105],
  ['Marino Street', 202, 15, 0.05],
  ['William Street', 161, 124, 1.15],
  ['Blackrock Road', 65, 111, 0.54],
  ['Harbour View', -238, -129, -0.22],
  ['Glengarriff Road', 380, -75, -1.11],
  ['Bridge Street', 281, 155, 0.9],
  ['Main Street', 307, 82, -0.46],
  ['High Street', 218, 146, -0.84],
  ['Chapel Street', 270, 216, 0.1],
  ['Barrack Street', 282, 46, 1.09],
  ['Market Street', 402, 117, 1.23],
  ['Scart Road', 144, 239, -0.97],
  ['Hospital Road', 220, 365, 0.01],
  ['Marino Terrace', 106, -86, 0.42],
  ['Church Road', 421, -7, -0.85],
  ['School Road', 554, 256, 0.52],
  ['Tom’s Lane', -114, 34, -0.16],
  ['Tower Street', -53, 5, -0.65],
  ['Old Barrack Road', 350, -159, -1.2],
];
const tags = new Set(streetNames.map((v) => v[0]));
for (let r of roads)
  if (r.name && !tags.has(r.name)) {
    let a = r.pts[0],
      b = r.pts.at(-1),
      q = r.pts[Math.floor(r.pts.length / 2)];
    if (hypot(a[0] - b[0], a[1] - b[1]) < 35) continue;
    streetNames.push([r.name, q[0], q[1], atan2(b[1] - a[1], b[0] - a[0])]);
    tags.add(r.name);
  }
function drawRegion(c, w, h, x, z, s, small) {
  let p = drive || foot,
    ang = small ? p.a : 0;
  c.save();
  c.fillStyle = small ? '#384f46' : '#d6deb9';
  c.fillRect(0, 0, w, h);
  c.translate(w / 2, h / 2);
  c.rotate(ang);
  c.scale(s, s);
  c.translate(-x, -z);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  if (!small) {
    c.fillStyle = '#efe4c8';
    c.beginPath();
    c.ellipse(177, 77, 319, 173, 0.38, 0, TAU);
    c.fill();
  }
  fill2(c, coast, small ? '#24566d' : '#7fb4bf');
  c.save();c.translate(-2278,342);c.rotate(-.391);c.fillStyle='#657678';c.fillRect(-195,-7.5,390,15);c.restore();
  for(const [a,b,W,D] of westBlocks){
    c.fillStyle=small?'#718078':'#ac987f';c.fillRect(a-W/2,b-D/2,W,D);
  }
  fill2(c, square, small ? '#6a7563' : '#d5bb94');
  for (let [q] of buildings)
    if (abs(q[0][0] - x) < (w + h) / s + 20 && abs(q[0][1] - z) < (h + w) / s + 20)
      fill2(c, q, small ? '#718078' : '#c3b79f');
  for (let r of roads) stroke2(c, r.pts, small ? '#263c37' : '#a09880', max(3 / s, r.w) + 1.55 / s);
  for (let r of roads)
    stroke2(c, r.pts, small ? '#e4dabe' : r.w > 7.7 ? '#fff5cf' : '#fffdf3', max(3 / s, r.w));
  if(estateMode || (!small&&s>=.78)){
    for(const u of [-1,1])for(const v of [-1,1]){
      c.fillStyle=small?'#64834f':'#729154';c.fillRect(-801+16*u,375.5+8*v,16,11);
    }
    for(const path of [[[-822,398],[-764,398],[-764,365],[-822,365]],[[-822,381],[-764,381]]])stroke2(c,path,small?'#c3c6a9':'#fff4cd',2);
    c.fillStyle='#44829b';c.beginPath();c.arc(-793,381,4,0,TAU);c.fill();
    stroke2(c,estatePath,small?'#a1edd6':'#207666',3/s);
    if(estateMode){
      stroke2(c,drive?approach:[[-822,311],[-822,365],[-793,365],[-793,372]],'#ffbf57',4/s);
      if(!drive)stroke2(c,[[-793,372],[-787,375],[-785,381],[-787,387],[-793,390],[-793,448]],'#ffbf57',4/s);
    }
  }
  if(night9)stroke2(c,sprint9,"#ffbf57",3/s);
  if(!night9 && (tour8 || (!small && s<.79))){
    stroke2(c,outerDrive,'#273d38',5/s);stroke2(c,outerDrive,tour8?'#ffbf57':'#258675',3/s);
  }
  if(coastDrive || (!night9&&!tour8&&!small && s<.79)){
    stroke2(c,driveLine,small?'#152f34':'#854615',4.7/s);
    stroke2(c,driveLine,'#ffbf57',2.8/s);
  }
  if(typeof shift92!=='undefined'&&shift92.stage&&shift92.stage<5){
    const q=target92();
    if(shift92.stage===4)stroke2(c,lane92,'#ffb548',3/s);
    dot(q.x,q.z,5,'#ffcb6b','#16272d')
  }
  if (mode === 'run') {
    stroke2(c, raceLine, '#b45b20', 5 / s);
    stroke2(c, raceLine, '#ffa933', 3.3 / s);
  }
  function dot(X, Z, r, fill, stroke) {
    c.beginPath();
    c.arc(X, Z, r / s, 0, TAU);
    c.fillStyle = fill;
    c.fill();
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = 1.6 / s;
      c.stroke();
    }
  }
  if (mode === 'run')
    route.forEach((v, i) =>
      dot(
        v.x,
        v.z,
        i === stage ? 10 : 4,
        i === stage ? '#ffb229' : i < stage ? '#3e5b54' : '#f1cb85',
        '#704928'
      )
    );
  for (let v of vehicles)
    if (v !== drive && (!v.ai || (v === patrol && heat > 0)))
      dot(v.x, v.z, small ? 6 : 4.5, v.ai ? '#ff3e37' : '#2299cf', small ? '#0c2731' : 'white');
  if (ghostAt) dot(ghostAt.x, ghostAt.z, small ? 7 : 5, '#fff0c4', '#704928');
  c.restore();
  const xy = (X, Z) => [
    w / 2 + s * ((X - x) * cos(ang) - (Z - z) * sin(ang)),
    h / 2 + s * ((X - x) * sin(ang) + (Z - z) * cos(ang)),
  ];
  if (!small) labels = [];
  let occupied = [];
  for (let [i, v] of spots.entries()) {
    if(!small&&s<.78&&i>=9&&i!==12&&destination!==v)continue;
    if(!small&&s<.78&&i<6&&i!==3&&destination!==v)continue;
    let [X, Z] = xy(v.x, v.z);
    if (!small) {
      labels.push([X, Z, v]);
      occupied.push([X - 13, Z - 13, X + 13, Z + 13]);
    }
    if (small && destination !== v) continue;
    if (small) {
      let d = hypot(X - w / 2, Z - h / 2);
      if (d > w * 0.412) {
        X = w / 2 + ((X - w / 2) * w * 0.412) / d;
        Z = h / 2 + ((Z - h / 2) * w * 0.412) / d;
      }
    }
    c.save();
    c.translate(X, Z);
    c.beginPath();
    c.arc(0, 0, small ? 17 : 12, 0, TAU);
    c.fillStyle = destination === v ? '#ef842e' : found.has(i) ? '#186153' : '#ac3b2a';
    c.fill();
    c.strokeStyle = '#fff9dc';
    c.lineWidth = 2;
    c.stroke();
    c.fillStyle = 'white';
    c.font = 'bold ' + (small ? 21 : 14) + 'px Arial';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(String(i + 1), 0, 1);
    if(!small&&((s<.78&&w>440)||(i>=9&&s>1.5))){
      c.font='bold 14px Arial';c.lineWidth=3;c.strokeStyle='#fffae7';c.fillStyle=ink;
      c.textAlign=i===8?'left':'center';
      const u=i===8?18:0,b=i===6?26:i===8?0:-26;
      c.strokeText(v.name,u,b);c.fillText(v.name,u,b);
    }
    c.restore();
  }
  if (!small) {
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    for (let [n, X, Z, a] of [['Bantry Bay', s<.78?-820:-205, s<.78?48:-58, -0.12],['N71',-1370,549,-1.06],['N71',-638,193,-.12], ...streetNames]) {
      let [u, v] = xy(X, Z);
      if(s<.78&&!['N71','Bantry Bay'].includes(n))continue;
      if (n === 'New Street') v -= 9;
      if (u < 15 || v < 14 || u > w - 15 || v > h - 14) continue;
      if (a > PI / 2) a -= PI;
      if (a < -PI / 2) a += PI;
      let water = n === 'Bantry Bay';
      c.font = water ? 'italic bold 19px Georgia' : s < 1.6 ? 'bold 12px Arial' : 'bold 14px Arial';
      let l = c.measureText(n).width / 2 + 3,
        dx = abs(l * cos(a)) + abs(8 * sin(a)),
        dz = abs(l * sin(a)) + abs(8 * cos(a));
      if (
        n !== 'New Street' &&
        occupied.some(([x1, y1, x2, y2]) => x1 < u + dx && x2 > u - dx && y1 < v + dz && y2 > v - dz)
      )
        continue;
      occupied.push([u - dx, v - dz, u + dx, v + dz]);
      c.save();
      c.translate(u, v);
      c.rotate(a);
      c.lineJoin = 'round';
      c.lineWidth = 3.5;
      c.strokeStyle = water ? '#a1cbd2' : '#fff7dd';
      c.strokeText(n, 0, 0);
      c.fillStyle = water ? '#255464' : ink;
      c.fillText(n, 0, 0);
      c.restore();
    }
    let l = [10, 20, 50, 100, 200, 500].find((k) => k * s >= 50) || 500;
    c.fillStyle = ink;
    c.fillRect(18, h - 15, l * s, 3);
    c.font = 'bold 12px Arial';
    c.fillText(l + ' m', 18 + (l * s) / 2, h - 26);
  }
  let [X, Z] = xy(p.x, p.z);
  c.save();
  c.translate(X, Z);
  c.rotate(ang - p.a);
  c.fillStyle = small ? 'white' : '#132d39';
  c.strokeStyle = small ? '#0a1a21' : '#fff';
  c.lineWidth = 2.5;
  c.beginPath();
  c.moveTo(0, -15);
  c.lineTo(10, 11);
  c.lineTo(0, 7);
  c.lineTo(-10, 11);
  c.closePath();
  c.fill();
  c.stroke();
  c.restore();
  if (small) {
    let X = w / 2 + sin(ang) * 156,
      Z = h / 2 - cos(ang) * 156;
    c.beginPath();
    c.arc(X, Z, 17, 0, TAU);
    c.fillStyle = '#152a34';
    c.fill();
    c.font = 'bold 21px Arial';
    c.fillStyle = 'white';
    c.textAlign = 'center';
    c.fillText('N', X, Z + 7);
  }
}
function updateAtlas(p) {
  if (atlasOpen && t >= mapAt) {
    mapAt = t + 0.105;
    paintChart();
  }
  if (mini) drawRegion($('radar').getContext('2d'), 380, 380, p.x, p.z, 1.92, true);
  let close = spots.filter((v,i) => dist(v,p)<(i>=9?14:i>=6?39:i<3?15:7)).sort((a,b)=>dist(a,p)-dist(b,p))[0],
    v = close || destination;
  $('near').hidden = !v || mode === 'run';
  if (v) $('near').textContent = v.name + '  ·  ' + (close ? v.street : Math.round(dist(v, p)) + ' m');
}
