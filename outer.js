'use strict';
// V8. Hand-authored continuation in local metres. The two right turns follow
// event access directions. The curves and open-country heights are game art.
const south71=[westRoad.at(-1),[-1605,1141],[-1638,1190],[-1666,1232],[-1690,1286],[-1705,1356],[-1730,1441],[-1741,1493],[-1742,1552]];
const beachWay=[south71[2],[-1650,1181],[-1662,1167],[-1690,1149],[-1724,1136],[-1778,1132],[-1835,1136],[-1882,1127],[-1923,1101],[-1959,1077],[-2004,1064],[-2062,1063],[-2114,1074],[-2175,1079],[-2225,1068],[-2271,1045],[-2345,1024],[-2414,1013],[-2462,989],[-2496,952],[-2539,933],[-2592,924]];
const beachRise=[beachWay[20],[-2535,908],[-2535,866],[-2518,822],[-2487,781],[-2473,733],[-2478,682],[-2470,632],[-2443,598],[-2408,571],[-2375,548],[-2357,515],[-2348,478],[-2320,445],[-2272,426],[-2226,416],[-2196,392],[-2187,367],[-2185,345]];
const outerDrive=[...westRoad.slice(westRoad.findIndex(p=>p[1]===901.6)),...south71.slice(1,3),...beachWay.slice(1,21),...beachRise.slice(1)];
BANTRY.roads.push(['N71',7.8,south71,false],['Beach Road',5.6,beachWay,false],['Airfield Lane',4.6,beachRise,false]);
BANTRY.sea.splice(2,2,[-3100,-1200],[-3100,592],[-2830,521],[-2680,463],[-2600,406],[-2460,352],[-2360,312],[-2205,231],[-2148,154]);
function project8(pts,x,z){
 let d=Infinity,at=0,len=0,index=0,f=0;
 for(let i=1;i<pts.length;i++){
  const [a,b]=pts[i-1],[u,v]=pts[i],dx=u-a,dz=v-b,L=Math.hypot(dx,dz);
  if(!L)continue;
  const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(L*L))),r=Math.hypot(x-a-dx*t,z-b-dz*t);
  if(r<d){d=r;at=len+t*L;index=i;f=t}
  len+=L
 }
 return {d,at,len,index,f}
}
const finish8=outerDrive.at(-1),turn8=[south71[2],beachWay[20]].map(q=>project8(outerDrive,...q).at);
let tour8=false,done8=false;
function outerInfo(p){
 const m=project8(outerDrive,p.x,p.z),remain=m.len-m.at;
 if(!done8&&hypot(p.x-finish8[0],p.z-finish8[1])<16){done8=true;message('Beach   ·   Airfield lookout reached',4)}
 $('label').textContent='SEAFIELD   /   BEACH';
 $('task').textContent=done8?'Airfield lookout':m.d>29?'Return to the gold line':m.at<turn8[0]-6?'Turn right after the hotel':m.at<turn8[1]-5?'Right at Airfield Lane':'Descend to the bay';
 const next=turn8.find(k=>k>m.at+5);
 $('timing').textContent=done8?'Explore on foot   ·   F':Math.round(next?next-m.at:remain)+' m   ·   '+(next?'to turn':'to lookout');
}
function extendLand(){
 const h=BANTRY.ht;
 // Extend to -2880 / +1600, feathering to the original surface.
 for(let j=0;j<=135;j++){
  const old=h[Math.min(j,110)],z=j*16-560;
  if(j>110) h[j]=h[110].slice();
  const row=h[j];
  if(j<=110)row.unshift(...Array(60).fill(0));
  for(let i=0;i<row.length;i++){
   const x=i*16-2880;if(i>=60&&j<=110)continue;
   const mix=Math.min(1,Math.max(0,(-1920-x)/128,(z-1200)/144));
   const base=h[Math.min(j,110)][Math.max(60,i)];
   const coastZ=342-(x+2278)*.42;
   const rise=Math.max(0,Math.min(1,(z-coastZ-70)/515));
   let y=rise*(23+6*Math.sin(x/90)*Math.cos(z/113)+4*Math.cos(x/54+z/98));
   if(x>-1920)y=base+Math.sin((z-1200)/132)*4;
   row[i]=base+(y-base)*mix;
  }
 }
 for(let j=51;j<=135;j++)for(let i=0;i<=89;i++){
  let x=i*16-2880,z=j*16-560;
  const s=project8(outerDrive,x,z);
  if(s.d<68&&s.at>165){
   let target=20+2.6*Math.sin((s.at-275)/130)+3.6*Math.sin((s.at-275)/280);
   target*=Math.min(1,Math.max(0,(s.len-s.at-82)/515));
   let t=Math.min(1,(68-s.d)/44,(s.at-165)/110);
   h[j][i]+=t*(target-h[j][i])
  }
 }
}
extendLand();
function edge8(pts,offset){
 return pts.map(([x,z],i)=>{
  let [a,b]=pts[max(0,i-1)],[u,v]=pts[min(pts.length-1,i+1)],k=offset/hypot(u-a,v-b);
  return [x-(v-b)*k,z+(u-a)*k]
 })
}
function stripes8(c,r){
 const town=r.name==='The Quay';
 c.save();c.lineCap='butt';
 if(!town){
  c.setLineDash([2.6,2.1]);
  for(let s of [-1,1])stroke2(c,edge8(r.pts,s*(r.w/2-.28)),'#e3bf66',.21);
 }
 c.setLineDash([3,5.4]);stroke2(c,r.pts,'#e7e5d6',.18);c.setLineDash([]);
 if(r.pts===westRoad){
  const blind=r.pts.filter(q=>q[1]>540&&q[1]<860);
  stroke2(c,blind,'#55585a',.58);
  for(let s of [-1,1])stroke2(c,edge8(blind,s*.19),'#eeeadd',.15)
 }
 c.setLineDash([.38,11.62]);stroke2(c,r.pts,'#ffffe9',.35);c.restore();
}
function roadArt8(c,x,z){
 if(x>-480)return;
 c.save();
 for(const path of [westRoad,south71,beachWay,beachRise]){
  for(let i=1;i<path.length;i++){
   const [a,b]=path[i-1],[u,v]=path[i],l=hypot(u-a,v-b);
   if(abs(a-x-80)>170||abs(b-z-80)>170)continue;
   c.save();c.translate(a,b);c.rotate(atan2(v-b,u-a));
   let k=i*23+1;const rng=()=>((k=k*16807%2147483647)/2147483647);
   for(let j=0;j<l*.22;j++){
    const X=rng()*l,Y=rng()*3-1.5;
    stroke2(c,[[X,Y],[X+.26,Y+.24],[X+.57,Y+.15],[X+.79,Y+.55]],'#28283288',.075)
   }
   const w=path===beachRise?2.3:path===beachWay?2.8:3.9;
   for(let j=0;j<l*2;j++){c.fillStyle=j%3?'#857765a8':'#cbc19dbb';c.fillRect(rng()*l,(j%2?1:-1)*(w-.18+rng()*.78),.16,.13)}
   c.restore()
  }
 }
 for(const [path,msg] of [[beachWay,'STOP'],[beachRise,'YIELD']]){
  const [a,b]=path[0],[u,v]=path[1];c.save();c.translate(a,b);c.rotate(atan2(a-u,v-b));
  c.fillStyle='#eee9da';c.fillRect(-2,5.2,4,.35);c.font='bold 1.65px Arial';c.textAlign='center';c.fillText(msg,0,8,4);c.restore()
 }
 // Airfield footprint and scale, with a separate roadside gravel pull-in.
 c.save();c.translate(-2278,342);c.rotate(-.391);
 c.fillStyle='#686963';c.fillRect(-195,-7.5,390,15);
 c.fillStyle='#e2e1cd';for(let i=-165;i<165;i+=22)c.fillRect(i,-.23,9,.46);
 for(let i of [-1,1]){c.save();c.rotate(i*PI/2);c.font='bold 9px Arial';c.textAlign='center';c.fillText(i>0?'07':'25',0,181);c.restore()}
 c.restore();c.fillStyle='#aa9e85';c.fillRect(-2198,331,27,19);c.restore()
}
const limits8=[[0,50],[485,60],[765,80],[915,60],[1350,80],[1770,60]];
function limit8(r,x,z){
 if(r.pts===westRoad){const s=coastProgress(x,z).at;return limits8.filter(a=>a[0]<=s).at(-1)[1]}
 if(r.pts===south71)return z>=1286?100:60;
 if(r.pts===beachWay||r.pts===beachRise)return 60;
 return 50
}
function posts8(){
 function face(path,i,side,kind,value){
  let [x,z]=path[i],[u,v]=path[i+1],a=atan2(x-u,z-v)+(side<0?PI:0);
  const gap=path===beachRise?3.05:path===beachWay?3.65:4.64;
  x-=cos(a)*gap;z+=sin(a)*gap;
  const g=group(world,x,height(x,z),z,a);
  prop('post','sign',g,0,0,{h:2.8,r:kind==='dir'?.9:.3,mass:.04});
  cyl(g,0x939996,0,1.22,0,.048,2.44);
  const wide=kind==='dir',yellow=kind==='warn';
  const mat=painted(wide?768:256,256,c=>{
   c.textAlign='center';
   if(wide){
    c.fillStyle=value[2]?'#124d3b':'#f5f1de';c.fillRect(0,0,768,256);
    c.fillStyle=c.strokeStyle=value[2]?'#fffce7':'#192627';c.lineWidth=7;c.strokeRect(8,8,752,240);
    c.font='italic bold 75px Arial';c.fillText(value[0],384,95,717);
    c.font='bold 91px Arial';c.fillText(value[1],384,208,715);return
   }
   if(yellow){
    fill2(c,[[128,0],[256,128],[128,256],[0,128]],'#191d1b');
    fill2(c,[[128,13],[243,128],[128,243],[13,128]],'#ffca24');
    c.strokeStyle=c.fillStyle='#171d21';c.lineWidth=17;
    if(value==='bend'){stroke2(c,[[95,185],[95,130],[152,130],[152,93]],'#171d21',19);fill2(c,[[120,100],[152,57],[184,100]],'#171d21')}
    if(value==='hill'){fill2(c,[[52,161],[191,109],[191,161]],'#171d21');c.font='bold 35px Arial';c.fillText('▲',105,126)}
    if(value==='rough'){c.beginPath();c.moveTo(45,146);c.quadraticCurveTo(89,73,125,146);c.quadraticCurveTo(169,73,209,146);c.stroke()}
    if(value==='cow'){c.fillRect(65,100,106,52);c.fillRect(163,88,36,37);for(let n of [72,90,138,154])c.fillRect(n,145,9,29);stroke2(c,[[68,103],[52,133]],'#171d21',6)}
    return
   }
   c.beginPath();c.arc(128,128,116,0,TAU);c.fillStyle='#fffef5';c.fill();c.strokeStyle=value?'#c62225':'#333';c.lineWidth=value?22:5;c.stroke();c.clip();
   c.fillStyle='#11191d';
   if(value){c.font='bold 111px Arial';c.fillText(value,128,152,175);c.font='bold 36px Arial';c.fillText('km/h',128,195)}
   else for(let j=-2;j<=2;j++)stroke2(c,[[j*23,256],[256+j*23,0]],'#171717',11)
  },true);
  mat.alphaTest=.4;mat.side=T.FrontSide;
  flat(g,mat,0,2.28,.07,wide?3.5:1.04,wide?1.17:1.04).userData.landmark=true;
  endProp();
 }
 for(let i=1;i<limits8.length;i++){
  const k=westRoad.findIndex(q=>coastProgress(...q).at>=limits8[i][0]);
  limits8[i][0]=coastProgress(...westRoad[k]).at;
  face(westRoad,k,1,'limit',limits8[i][1]);face(westRoad,k,-1,'limit',limits8[i-1][1])
 }
 face(south71,4,1,'limit',100);face(south71,4,-1,'limit',60);
 face(beachWay,2,1,'limit',0);face(beachRise,2,1,'limit',0);
 face(westRoad,4,1,'warn','bend');face(beachWay,5,1,'warn','cow');face(beachWay,11,1,'warn','rough');face(beachRise,4,1,'warn','hill');
 face(south71,0,1,'dir',['An Sciobairín','N71   Skibbereen   ↑',1]);
 face(westRoad,3,-1,'dir',['An Gleann Garbh','N71   Glengarriff   ↑',1]);
 face(westRoad,8,-1,'dir',['Béal Átha Leice','N71   Ballylickey   ↑',1]);
 face(south71,1,1,'dir',['Aeradróm','Airfield   →']);
 face(beachWay,19,1,'dir',['Aeradróm','Airfield   →']);
 face(beachRise,15,-1,'dir',['Beanntraí','Bantry   ↑']);
}
function furnish8(){
 posts8();
 let sd=801;const r=()=>((sd=sd*16807%2147483647)/2147483647);
 for(let path of [south71,beachWay,beachRise]){
  for(let side of [-1,1]){
   const edge=edge8(path,side*(path===south71?6.6:path===beachWay?4.7:4));
   for(let i=1;i<edge.length;i++){
    const [x,z]=edge[i-1],[u,v]=edge[i],L=hypot(u-x,v-z),a=atan2(z-v,u-x),N=Math.ceil(L/4);
    for(let j=0;j<N;j++){
     let f=(j+.5)/N,X=x+(u-x)*f,Z=z+(v-z)*f;
     if([south71[2],beachWay[20],finish8].some(([m,n])=>hypot(X-m,Z-n)<16))continue;
     let y=height(X,Z),g=group(world,X,y,Z,a),l=L/N;
     if(path===beachRise&&side===-1&&Z<550)continue;
     if(side===1||i%4){
      box(g,0x746e5f,0,.29,0,l+.09,.94,.61);
      for(let t=-1;t<=1;t++)box(g,r()>.52?0x777960:0x626351,l*t/3,.79+r()*.09,0,l/3,.24,.68).rotation.z=(r()-.5)*.11;
     }
     if(i%3===0&&j%2&&Z>465){
      orb(g,0x3e5629,0,1.05,0,2.4,.86,1.04);
      for(let t=0;t<6;t++)orb(g,0xb22a47,r()*3-1.5,1.23+r()*.35,-side*.82,.089,.115,.092)
     }
     if(j%6===1&&Z>560&&r()>.39){
      let dx=X+side*sin(a)*7,dz=Z+side*cos(a)*7;
      if(roadDist(dx,dz)>5)tree(dx,dz,.97+r()*.47)
     }
    }
   }
  }
 }
 for(let i=0;i<180;i++){
  const x=-2770+r()*1100,z=485+r()*1000;
  if(roadDist(x,z)>30&&height(x,z)>4)tree(x,z,.85+r()*.9)
 }
 for(let i=0;i<8;i++){
  const x=-1820-i*110,z=1300+sin(i*4)*133,g=group(world,x,height(x,z),z,i*.84);
  if(roadDist(x,z)<20)continue;
  box(g,0xe6d9bb,0,1.1,0,12,4,6);
  for(let s of [-1,1])box(g,0x41494b,0,4,s*1.52,12.5,.23,3.8).rotation.x=.54*s;
  box(g,0xb9ad97,4,4.7,0,1,2.3,.96);
  for(let k=-2;k<=2;k++)box(g,0x284247,k*2,1.55,3.05,1.05,1.55,.13);
  block(x,z,11,9)
 }
 const pole=group(world,-2202,height(-2202,331),331);
 cyl(pole,0xb2b1a3,0,3.4,0,.052,6.8);
 for(let i=0;i<6;i++)cyl(pole,i%2?0xfef5dc:0xdf5329,.21+i*.43,6.57-i*.077,0,.39-i*.045,.46).rotation.z=1.39;
 for(let j=-3;j<=3;j++)cyl(world,0x58493c,-2185+j*3,height(-2185+j*3,330)+.5,330,.106,1.03)
}
