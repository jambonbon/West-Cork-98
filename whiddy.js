'use strict';
const T=THREE,$=id=>document.getElementById(id),{sin,cos,abs,min,max,PI,hypot}=Math,TAU=2*PI,clamp=(n,a,b)=>max(a,min(b,n)),glass=null,rain=0,lite=matchMedia('(pointer:coarse)').matches;
const canvas=$('view'),gl=canvas.getContext('webgl2',{antialias:true})||canvas.getContext('webgl'),renderer=gl?new T.WebGLRenderer({canvas,context:gl,antialias:true}):software(canvas);
const scene=new T.Scene(),cam=new T.PerspectiveCamera(54,1,.045,1900),panorama=makeSkylight(),sky=skyDome(panorama);
scene.add(sky,new T.HemisphereLight(0xfff5dc,0x948e76,1.63));
const sun=new T.DirectionalLight(0xffe6bd,2.1);sun.position.set(-16,20,10);scene.add(sun);
scene.fog=new T.FogExp2(0xacc7c9,.005);
let seed=711;function rand(){return (seed=seed*16807%2147483647)/2147483647}
const cube=new T.BoxGeometry(),round=new T.SphereGeometry(1,12,9),materials=new Map();
function group(p,x=0,y=0,z=0){let a=new T.Group();p.add(a);a.position.set(x,y,z);return a}
function mesh(p,g,c,x,y,z,w=1,h=1,d=1){
 if(!c.isMaterial){if(!materials.has(c))materials.set(c,new T.MeshLambertMaterial({color:c}));c=materials.get(c)}
 let a=new T.Mesh(g,c);p.add(a);a.position.set(x,y,z);a.scale.set(w,h,d);return a
}
const box=(p,c,...v)=>mesh(p,cube,c,...v),orb=(p,c,...v)=>mesh(p,round,c,...v);
function tube(p,c,x,y,z,r,h,rt=r){return mesh(p,new T.CylinderGeometry(rt,r,h,16),c,x,y,z)}
function paint(w,h,draw){
 let e=document.createElement('canvas');e.width=w;e.height=h;e.painted=true;draw(e.getContext('2d'),w,h);
 let m=new T.CanvasTexture(e);m.colorSpace=T.SRGBColorSpace;m.anisotropy=4;return m
}
function sign(p,str,bg,ink,x,y,z,w,h){
 let map=paint(768,128,c=>{c.fillStyle=bg;c.fillRect(0,0,768,128);c.fillStyle=ink;c.font='bold 92px Arial';c.textAlign='center';c.fillText(str,384,96,731)});
 return mesh(p,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}),x,y,z)
}
const chalk=0xe7e6be,wood=0x5b402c;
const field=paint(1024,1024,(c,w,h)=>{
 c.fillStyle='#74863c';c.fillRect(0,0,w,h);
 for(let i=0;i<60000;i++){c.fillStyle=i%2?'#313d1b25':'#d4bd6930';c.fillRect(rand()*w,rand()*h,rand()*7,rand()*4)}
});
field.wrapS=field.wrapT=T.RepeatWrapping;field.repeat.set(10,12);
box(scene,new T.MeshLambertMaterial({map:field}),0,-.17,40,74,.32,108);
box(scene,0x366678,0,-2.7,0,970,.2,970);
for(let i=0;i<46;i++){
 let x=rand()*334-167,z=-62-rand()*85;
 orb(scene,i%2?0x687d4d:0x788749,x,-12,z,19+rand()*33,10+rand()*12,17);
 if(i%5===0)box(scene,0xe6dcc0,x,0,z,6,3,4)
}
for(let i=0;i<170;i++){
 let x=rand()*66-33,z=-12+rand()*2;
 orb(scene,i%2?0x46562d:0x63653e,x,.1,z,.66+rand(),.28+rand()*.55,.6)
}
for(let i=0;i<65;i++)orb(scene,i%2?0x60462d:0x80613d,rand()*8-4,.001,rand()*3-.6,.12+rand()*.65,.006,.12+rand()*.35);
for(let s of [-1,1]){
 box(scene,chalk,27.5*s,.005,45,.11,.015,90);
 for(let [x,z] of [[20,16],[9,5.5]])box(scene,chalk,s*x,.007,z/2,.095,.013,z);
 tube(scene,0xfffcde,s*3.66,1.22,0,.063,2.44);
 box(scene,0xf6f3dd,s*3.66,1.22,-1.03,.05,2.44,.05);
 for(let j=0;j<15;j++)box(scene,0xb7baa3,s*3.66,j*.173,-.51,.012,.014,1.03)
}
for(let [z,w] of [[0,55],[5.5,18],[16,40],[45,55],[90,55]])box(scene,chalk,0,.006,z,w,.012,.105);
box(scene,0xfffcde,0,2.44,0,7.44,.122,.122);
for(let j=0;j<43;j++)box(scene,0xb8c3ae,-3.66+j*7.32/42,1.22,-1.03,.012,2.44,.012);
for(let j=0;j<15;j++)box(scene,0xb8c3ae,0,j*.173,-1.03,7.32,.012,.012);
tube(scene,chalk,0,.01,11,.12,.015);
const stand=group(scene,-29,0,11);stand.rotation.y=PI/2;
box(stand,wood,0,1.3,-1,8,2.6,.15);box(stand,0x784736,0,.43,.85,8,.86,.19);
for(let s of [-1,1])box(stand,wood,s*3.88,1.43,.88,.15,2.86,.15);
for(let i=0;i<3;i++)box(stand,0x815e3e,0,.44+i*.24,.44-i*.54,7.7,.1,.4);
for(let i=0;i<41;i++)box(stand,i%2?0x814729:0x965538,i*.21-4.2,2.82,0,.216,.12,2.64).rotation.x=.09;
sign(stand,'WHIDDY ISLAND ROVES FC','#5d3828','#ffeac7',0,2.36,1.04,7,.54);
['KERRYGOLD','BARRY’S TEA','MURPHY’S'].forEach((v,i)=>sign(stand,v,['#25633b','#a2381d','#231e18'][i],'#f4d395',(i-1)*2.57,.44,.964,2.5,.74));
const bucket=group(scene,-27.1,0,10.05);
tube(bucket,0x858780,0,.164,0,.128,.32,.172);tube(bucket,0x303731,0,.326,0,.155,.005);
mesh(bucket,new T.TorusGeometry(.166,.009,5,16,PI),0x414342,0,.293,0).rotation.x=.8;
for(let i=0;i<9;i++)orb(bucket,0x79492c,.163*sin(i),.25-rand()*.08,.163*cos(i),.024,.027,.02);
const sheep=[];
for(let i=0;i<9;i++){
 let g=group(scene,i*3.1-12,0,-4-rand()*4);sheep.push(g);
 orb(g,0xe0d5b9,0,.61,0,.6,.39,.33);
 const head=group(g,.51,.68,0);g.userData.head=head;orb(head,0x342f2b,.14,-.07,0,.195,.23,.17);
 for(let s of [-1,1]){orb(head,0x342f2b,.02,.08,s*.18,.1,.053,.12);for(let r of [-1,1])tube(g,0x3c3128,r*.34,.23,s*.16,.045,.46)}
 g.rotation.y=rand()*PI;
}
const pat=group(scene),body=group(pat,0,.92,0),face=group(body,0,.56,0),skin=0xc58b66,wool=0xd7d1c1,knit=0x34383d,green=0x126243;
orb(body,green,0,.176,0,.288,.39,.203);
sign(body,'BARRY’S TEA','#a72b16','#ffefbc',0,.213,.206,.364,.088);
const coat=group(body);
for(let s of [-1,1]){
 box(coat,wood,s*.245,.13,.048,.125,.73,.345).rotation.z=s*.07;
 box(coat,0x76513a,s*.184,.32,.184,.076,.25,.04).rotation.z=-s*.18;
 orb(body,0x513827,s*.14,-.38,0,.134,.39,.146);
 tube(body,0x394b25,s*.14,-.66,0,.106,.445,.13);
 orb(body,0x334422,s*.14,-.84,.073,.126,.091,.224);
 for(let i=0;i<8;i++)orb(body,0x684930,s*.14+rand()*.16-.08,-.77+rand()*.24,.104,.024,.029,.022);
}
orb(face,skin,0,0,0,.192,.238,.186);
orb(face,0xaca99f,0,-.116,.065,.185,.16,.154);
orb(face,0x482b22,0,-.128,.221,.067,.024,.014);
for(let s of [-1,1]){
 orb(face,skin,s*.184,0,0,.037,.067,.04);
 orb(face,0xe9ddc9,s*.078,.017,.167,.041,.022,.021);
 orb(face,0x26241f,s*.078,.018,.184,.018,.018,.012);
 orb(face,wool,s*.086,.054,.178,.076,.021,.022).rotation.z=s*.27;
 orb(face,wool,s*.051,-.091,.213,.075,.028,.03).rotation.z=-s*.24;
 for(let j=0;j<5;j++)orb(face,wool,s*(.021+j*.031),-.186+j*.011,.18-j*.011,.043,.075,.041)
}
orb(face,skin,0,-.028,.197,.049,.059,.054);
orb(face,knit,0,.155,-.008,.204,.171,.2);tube(face,knit,0,.115,0,.211,.09);
for(let i=0;i<30;i++)tube(face,0x41444a,.209*sin(i*TAU/30),.115,.209*cos(i*TAU/30),.007,.085);
const arms=[],hands=[];
for(let s of [-1,1]){
 let a=group(body,s*.235,.353,0);arms.push(a);
 orb(a,green,0,-.23,0,.104,.305,.113);
 let hand=group(a,0,-.55,.03);hands.push(hand);
 orb(hand,0xe2af39,0,0,0,.112,.147,.079);
 orb(hand,0xd39829,-s*.083,.042,.032,.066,.071,.061);
 tube(hand,0xa7472c,0,.112,0,.09,.045)
}
const ball=group(scene);orb(ball,0xf5ebce,0,0,0,.112,.112,.112);
for(let i=0;i<12;i++){
 let n=new T.Vector3().setFromSphericalCoords(.106,Math.acos(1-(2*i+1)/12),i*2.4);
 orb(ball,0x242526,n.x,n.y,n.z,.031,.032,.031)
}
const shade=orb(scene,0x4f5029,0,.02,0,.29,.015,.16),pshadow=orb(scene,0x4b4726,0,.02,0,.57,.02,.28);
let state='bench',age=0,score=0,shots=0,aimX=2.3,aimY=1.42,side=0,power=0,flight=0,result='',clock=0,walkX=-24,walkZ=11,yaw=PI/2;
let keys={},audioCtx;
function sound(freq,dur){
 if(!audioCtx)return;
 const osc=audioCtx.createOscillator(),gain=audioCtx.createGain(),now=audioCtx.currentTime;
 osc.frequency.value=freq;osc.frequency.exponentialRampToValueAtTime(freq*.52,now+dur);gain.gain.setValueAtTime(.14,now);gain.gain.exponentialRampToValueAtTime(.001,now+dur);osc.connect(gain);gain.connect(audioCtx.destination);osc.start();osc.stop(now+dur)
}
function say(s){$('say').textContent=s;$('say').hidden=!s}
function change(next){
 state=next;age=0;keys={};let explore=state==='walk',bench=state==='bench',ready=state==='aim';
 $('pad').hidden=!explore;$('walk').hidden=explore;$('bench').hidden=bench;$('cross').hidden=!ready;
 $('primary').disabled=['flight','result'].includes(state);
 $('primary').textContent=ready?'Shoot':state==='done'?'Play again':$('primary').disabled?'In play':'Take penalties';
 $('instr').textContent=explore?'W/S walk · A/D turn · E interact':bench?'Paddy Pendalan   •   Manager & goalkeeper':ready?'Aim with mouse or arrows · Click, tap or Space to shoot':state==='done'?'Three penalties  •  Two to win':'Whiddy Island  /  Match day';
 $('score').textContent=bench||explore?'PADDY · 70':score+' goals  /  '+shots+' taken';
 ball.visible=shade.visible=!(bench||explore);coat.visible=bench||explore;
 if(bench)say('“Leave that there. That’s the management.”');
 if(explore)say('Walk up to Paddy or his bucket and tap it.');
 if(ready){aimX=2.3;aimY=1.42;side=0;ball.position.set(0,.12,11);say(shots?'“Go on so. Same corner again?”':'Beat Paddy twice in three shots. Watch his feet.')}
}
function start(){score=shots=0;change('aim')}
function shoot(){
 if(state!=='aim')return;
 side=Math.random()<.54?Math.sign(aimX):Math.random()<.5?-1:1;
 if(Math.random()<.12)side=0;
 power=.54+.085*abs(aimX)/4;flight=0;change('flight');say('');sound(145,.14)
}
function pose(){
 const outside=state==='bench'||state==='walk';
 const dive=outside||state==='aim'?0:clamp((flight-.13)/.44,0,1)*(state==='result'?max(0,1-(age-.58)*1.6):state==='done'?0:1);
 pat.position.set(outside?-26.85:side*2.07*dive+(state==='aim'?.25*sin(clock*3):0),0,outside?11.2:.17);
 pat.rotation.y=outside?PI/2:0;body.position.y=.92+.018*sin(clock*4)-.29*dive;body.rotation.z=-side*dive*1.12;
 face.rotation.y=outside?.32*sin(clock*1.7):aimX*.058;
 arms.forEach((a,i)=>{a.rotation.z=(i?1:-1)*(outside?(i?1.38+.48*sin(clock*4):.25):.94+1.52*dive);a.rotation.x=-.17});
 pshadow.position.set(pat.position.x+.15,.02,pat.position.z-.08);
 pat.updateMatrixWorld(true)
}
function outcome(){
 const p=ball.position,v=new T.Vector3();
 let saved=hands.some(h=>h.getWorldPosition(v).distanceTo(p)<.29);
 for(let y of [-.65,-.32,0,.25,.55])if(body.localToWorld(v.set(0,y,0)).distanceTo(p)<.39)saved=true;
 const wide=abs(aimX)>3.54||aimY>2.32;
 result=wide?'Wide':saved?'Saved':'Goal';
 if(result==='Goal')score++;
 shots++;change('result');say(result==='Goal'?'GOAL   •   “That post’s after moving!”':saved?'SAVED   •   “Safe hands, boy.”':'MISS   •   “You’re frightening the sheep!”');sound(saved?110:wide?95:480,.32)
}
function step93(dt){
 clock+=dt;age+=dt;
 if(state==='walk'){
  yaw+=((+!!keys.a)-(+!!keys.d))*dt*2.1;
  let v=((+!!keys.w)-(+!!keys.s))*dt*5.8;
  walkX=clamp(walkX-v*sin(yaw),-27.25,32);walkZ=clamp(walkZ-v*cos(yaw),-8,91);
  cam.position.set(walkX,1.58,walkZ);cam.rotation.set(-.13,yaw,0,'YXZ')
 }else if(state==='bench'){
  cam.position.set(-23.6,1.22,10.05);cam.lookAt(-27,1.31,11)
 }else{
  cam.position.set(0,1.58,innerWidth<innerHeight?max(15,9/cam.aspect):14.6);cam.lookAt(0,1.1,0)
 }
 if(state==='aim'){
  aimX=clamp(aimX+dt*3.8*(!!keys.arrowright-!!keys.arrowleft),-4.25,4.25);
  aimY=clamp(aimY+dt*2.4*(!!keys.arrowup-!!keys.arrowdown),.13,3);
  cam.updateMatrixWorld();let p=new T.Vector3(aimX,aimY,0).project(cam);$('cross').style.left=(p.x+1)*50+'%';$('cross').style.top=(1-p.y)*50+'%'
 }
 if(state==='flight'){
  flight=min(power,flight+dt);const f=flight/power;
  ball.position.set(aimX*f,.12+(aimY-.12)*f+4.905*power*power*f*(1-f),11-10.83*f);ball.rotation.x=-flight*20
 }
 pose();
 if(state==='flight'&&flight>=power)outcome();
 if(state==='result'){
  ball.position.z=result==='Saved'?.17+age*3:-min(.88,age*8);
  ball.position.y=max(.12,aimY-4.9*age*age);
  if(age>1.65){
   if(shots<3)change('aim');
   else{change('done');say(score>=2?'You beat Paddy!  “Right. You’re in goal Sunday.”':'Paddy wins.  “I’m seventy! What’s your excuse?”')}
  }
 }
 shade.position.set(ball.position.x,.018,ball.position.z);
 sheep.forEach((g,i)=>{g.userData.head.rotation.z=-.66+.6*sin(i+clock*.91);g.position.x=i*3.1-12+.7*sin(clock*.33+i)});
 sky.position.copy(cam.position)
}
function interact(){
 if(state!=='walk')return;
 if(hypot(walkX+27.1,walkZ-10.05)<2.95){bucket.rotation.z=.16;sound(850,.25);setTimeout(()=>bucket.rotation.z=0,280);say('“Leave that there. That’s the management.”')}
 else if(hypot(walkX+26.85,walkZ-11.2)<4)change('bench');
 else say('Paddy’s at the wooden stand on the west touchline.')
}
function aim(e){
 if(state!=='aim')return;
 cam.updateMatrixWorld();const v=new T.Vector3(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight,.5).unproject(cam).sub(cam.position);
 const f=-cam.position.z/v.z;
 aimX=clamp(v.x*f,-4.25,4.25);aimY=clamp(cam.position.y+v.y*f,.13,3)
}
$('primary').onclick=()=>state==='aim'?shoot():start();
$('walk').onclick=()=>{walkX=-24;walkZ=11;yaw=PI/2;change('walk')};
$('bench').onclick=()=>change('bench');$('back').href='index.html'+location.search;
if(parent!==window)$('back').onclick=e=>{e.preventDefault();parent.postMessage('leave-whiddy','*')};
canvas.onpointermove=aim;canvas.onpointerdown=e=>{if(state==='aim'){aim(e);shoot()}else interact()};
for(const b of document.querySelectorAll('[data-key]')){
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys[b.dataset.key]=true};b.onlostpointercapture=()=>keys[b.dataset.key]=false
}
addEventListener('keydown',e=>{let k=e.key.toLowerCase();keys[k]=true;
 if(k===' '){e.preventDefault();if(!e.repeat&&!$('primary').disabled)$('primary').click()}
 if(k==='e')interact();if(k==='escape')change('bench')
});
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);addEventListener('blur',()=>keys={});
addEventListener('pointerdown',()=>{if(!audioCtx&&window.AudioContext)audioCtx=new AudioContext()},{once:true});
function resize(){cam.aspect=innerWidth/innerHeight;cam.fov=state==='bench'?54:54;cam.updateProjectionMatrix();renderer.setPixelRatio(min(devicePixelRatio,1.6));renderer.setSize(innerWidth,innerHeight)}
addEventListener('resize',resize);resize();change('bench');
let prev=0;
function frame93(now){step93(min(.08,(now-prev)/1000));prev=now;renderer.render(scene,cam);requestAnimationFrame(frame93)}
requestAnimationFrame(frame93)
