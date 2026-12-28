'use strict';
// Last Orders. Stage 1 hotel, 2 diner, 3 taxi, 4 fare, 5 receipt.
const shift92={stage:0}, rank92={x:-57,z:-15.65}, club92={x:9,z:-12}, queue92={x:-38,z:-16},
end92={x:-937.6,z:307.5}, lane92=driveLine.slice(0,driveLine.findIndex(q=>q[0]===end92.x)+1);
const cab92=vehicle(2,rank92.x,rank92.z,1.76,0xbfc6ce);
fitOut(cab92);cab92.name='Mal’s Cabs';cab92.root.visible=false;cab92.top=24;
const trim92=group(cab92.root),lit92=c=>new T.MeshBasicMaterial({color:c});
for(let s of [-1,1]){
 for(let i=0;i<3;i++)box(trim92,0x263e48,s*.985,1.6,.26+i*.77,.046,.74,.7);
 box(trim92,0x17242c,s*.985,.88,0,.045,.086,4.7);
 box(trim92,0x213744,s*.45,1.63,2.4,.82,.77,.04);
 let stripe=group(trim92,s*1.013,1.06,0,s*PI/2);
 label(stripe,'MAL’S   CABS','#152c36',0,0,0,1.48,.24,'#ffc549')
}
box(trim92,lit92(0xffc329),0,2.37,-.35,1.1,.29,.26);
for(const s of [-1,1]){
 const face=group(trim92,0,2.38,-.35+s*.14,s<0?PI:0);
 const m=label(face,'T A X I','#ffd23d',0,0,0,1.02,.245,'#101722','bold 114px Arial');
 m.material=new T.MeshBasicMaterial({map:m.material.map})
}
cyl(trim92,0x262524,.75,2.62,1.4,.013,.93);
label(trim92,'MAL’S   CABS','#193537',0,1.1,2.46,1.46,.24);
const spill92=group(scene),porch92=group(spill92,6,height(6,-5.85),-5.85,atan2(10.7,-21.8));
const hatch92=group(porch92,-4,0,0);
box(hatch92,0x141829,0,1.4,.53,3.8,2.8,.24);
const neon92=lit92(0xdd4274);
for(let s of [-1,1]){
 box(hatch92,neon92,1.72*s,1.38,.69,.065,2.74,.07);
 box(hatch92,0x482044,.81*s,1.55,.7,1.44,1.91,.03);
 for(let j=0;j<3;j++)cyl(hatch92,0xd4ac62,1.7*s,.54,1.2+j*1.18,.047,1.08);
 box(hatch92,0xb22045,1.7*s,.91,2.4,.07,.07,2.38)
}
const sign92=label(hatch92,'B A Y    •    C L U B','#251733',0,3,.75,4.6,.69,'#ffb4db');
sign92.material=new T.MeshBasicMaterial({map:sign92.material.map});
const clubLight92=new T.PointLight(0xff367d,0,9,1.5);scene.add(clubLight92);clubLight92.position.set(11,2.6,-9);
const people92=[];
for(let i=0;i<20;i++){
 let x=i<10?5+i*.86:-42+(i-10)*.9,z=i<10?-10+(i-5)*.49-(i%2)*1.1:-14.1-(i%2)*.75;
 if(hit(x,z,.32))z-=2;
 const a=person(x,z,[0x99314b,0x3e5a89,0xb78244,0x27463d,0x74477a][i%5]);
 spill92.add(a.g);a.g.position.y=height(x,z)+.06;a.g.rotation.y=i<10?PI+i*.64:Math.PI-.5+i*.15;
 a.home=a.g.position.clone();people92.push(a)
}
const marker92=group(scene);
for(let i=0;i<2;i++)box(marker92,lit92(0xffd265),i?.23:-.23,0,0,.6,.12,.12).rotation.z=i?.55:-.55;
function clear92(){
 shift92.stage=0;clubLight92.visible=false;spill92.visible=marker92.visible=cab92.root.visible=false;clubLight92.intensity=0;
}
clear92();
function start92(){
 begin('free',car,true);inSquare=false;
 Object.assign(shift92,{stage:1,time:0,count:3,stop:0,sick:false,paid:false,wait:0,park:0});
 Object.assign(foot,{...club92,a:-2.54,speed:0});choose(null);restore(cab92);
 spill92.visible=cab92.root.visible=true;nightFall(wetShift=true);rain=1;
 if(!mini)toggleMini();
 message('02:15   •   '+prompt2('Press E for','Tap the gold button at')+' the club door',4)
}
$('orders').onclick=start92;
function target92(){
 const s=shift92;
 if(s.stage<4)return [null,club92,queue92,rank92][s.stage];
 const q=project8(lane92,cab92.x,cab92.z);
 if(q.d>20||q.len-q.at<38)return q.d>20?{x:lane92[q.index-1][0],z:lane92[q.index-1][1]}:end92;
 let remain=26,x=cab92.x,z=cab92.z;
 for(let i=q.index;i<lane92.length;i++){
  const [u,v]=lane92[i],l=hypot(u-x,v-z);
  if(l>remain)return {x:x+(u-x)*remain/l,z:z+(v-z)*remain/l};
  remain-=l;x=u;z=v
 }
 return end92
}
function call92(){
 const s=shift92;
 if(!running||atlasOpen||!s.stage)return;
 if(s.stage===5){s.stage=0;spill92.visible=false;clubLight92.intensity=0;return enter()}
 if(s.stage===4)return message('Drop off the passengers first');
 if(dist(foot,target92())>5)return message('Follow the gold arrow first');
 const next=n=>{s.stage=n;foot.a=1.47;camAngle=foot.a;turnCam=0;room9.close();uiAt=-1};
 if(s.stage===1)enter9(()=>{
  page9('Last Orders','Mal • “Three outside the Bay. Niamh’s still waiting for her curry chips. Can you get them back to the lodge by Bantry House?”',[
   ['Find Niamh at Julie’s',()=>next(2)],['Take three now',()=>next(3)]]);
  const art=document.createElement('div');art.className='clubArt';
  art.innerHTML='<strong>BAY CLUB</strong><small>FINAL SET　 •　 02:15</small>'+Array.from({length:18},(_,i)=>'<i style="left:'+i*5.7+'%;animation-delay:-'+i*.16+'s"></i>').join('');
  room9.append(art)
 });
 else if(s.stage===2)enter9(()=>page9('Julie’s Diner','“Two curries for the lad in the blue jacket!” Niamh waves from the queue. She’s feeling a little rough.',[
 ['Bring all four',()=>{s.count=4;next(3)}],['She’s got another lift',()=>next(3)]]));
 else if(s.stage===3){
  choose(cab92);s.stage=4;s.riders=[22,14,30,49].slice(0,s.count);s.lastSpeed=0;s.lastAngle=cab92.a;
  blades=true;uiAt=-1;message('Follow gold to Bantry House • stop if asked',4)
 }
}
function tick92(dt){
 const s=shift92;if(!s.stage)return;
 s.time+=dt;
 spill92.visible=dist(drive||foot,club92)<100;
 clubLight92.visible=spill92.visible;clubLight92.intensity=spill92.visible?32+8*sin(t*3):0;
 if(spill92.visible)people92.forEach((a,i)=>{const party=i<3||(i===12&&s.count===4),walk=party&&s.stage===3;
   a.g.visible=!(party&&s.stage>=4);
   if(walk){
    const x=-53.5+(i%2)*1.1,z=-14.4-(i%3)*.65,r=a.g.position;
    let dx=x-r.x,dz=(r.x>2?-16:z)-r.z;
    if(r.x>3&&r.z>-15.5)dx=-1;
    const d=hypot(dx,dz),f=min(1,dt*3.3/max(.001,d));r.x+=dx*f;r.z+=dz*f;
    r.y=.06+height(r.x,r.z);a.g.rotation.y=atan2(dx,dz);a.step(d>.3?.47*sin(t*10+i):0)
   }else{a.g.position.copy(a.home);a.step(.12*sin(t*3+i))}});
 marker92.visible=s.stage<5;
 if(marker92.visible){
  const q=target92();marker92.position.set(q.x,height(q.x,q.z)+2.6+.16*sin(t*3),q.z);marker92.rotation.y=cam.rotation.y
 }
 if(s.stage!==4)return;
 const v=cab92,speed=abs(v.speed),lateral=speed*abs(v.a-s.lastAngle)/dt,braking=(s.lastSpeed-speed)/dt;
 s.lastSpeed=speed;s.lastAngle=v.a;
 const rough=lateral>3.5||braking>4,parked=speed<.55;
 s.riders=s.riders.map((n,i)=>clamp(n+dt*(rough?(lateral>3.5?6:0)+(braking>4?8:0):parked?-3:-.42)*(1+i*.11),0,100));
 let n=max(...s.riders);
 if(n>=75&&!s.wait){s.wait=1;message('“Pull in a minute, will you?”',3)}
 if(s.wait){
  s.stop=parked?s.stop+dt:0;
  if(!parked)s.riders=s.riders.map(v=>min(100,v+dt*2));
  n=max(...s.riders);if(s.stop>=8||n>=100){
   s.wait=0;s.stop=0;s.riders.fill(22);
   if(n>=100){s.sick=true;message('Back seat needs cleaning • tip lost',4)}
   else message('“Grand now. Thanks for stopping.”',3)
  }
 }
 s.park=dist(v,end92)<15&&parked&&!s.wait?s.park+dt:0;
 if(s.park>=1.2&&!s.paid){
  s.paid=true;s.stage=5;marker92.visible=false;
  const rate=year9===2002?1.25:1,base=(3+s.count+.9)*rate,extra=s.sick?-2*rate:.2*base;
  const fare=Math.round(10*(base+extra))/10;cash9=Math.round((cash9+fare)*100)/100;
  s.fare=fare;
  enter9(()=>page9('Fare complete',s.count+' home • '+money9(fare)+(s.sick?' after cleaning.':' including a smooth ride tip.')+'  Mal • “I’ll keep your number.”',[
    ['Another shift',()=>{room9.close();start92()}],['Keep driving',()=>{room9.close();s.stage=0;spill92.visible=false;clubLight92.intensity=0;door9.hidden=true}]]))
 }
}
function hud92(p){
 const s=shift92;if(!s.stage)return;
 const minute=135+Math.floor(s.time/15);
 $('label').textContent='LAST ORDERS   /   '+String(Math.floor(minute/60)%24).padStart(2,'0')+':'+String(minute%60).padStart(2,'0');
 door9.hidden=true;
 if(s.stage===5){$('task').textContent='Fare complete  +'+money9(s.fare);$('timing').textContent=prompt2('Esc','Pause')+' • Menu to replay';return}
 const q=target92(),d=dist(p,q),a=atan2(p.x-q.x,p.z-q.z)-p.a,angle=atan2(sin(a),cos(a));
 $('pin').hidden=false;$('pin').style.left=clamp(50-angle*33,16,84)+'%';
 $('pin').textContent=(abs(angle)>2.47?'↶':angle>.27?'◀':angle<-.27?'▶':'▲')+' '+Math.round(d)+' m';
 if(s.stage<4){
  const task=['','Meet the group','Find Niamh at Julie’s','Board Mal’s silver taxi'][s.stage];
  $('task').textContent=task;$('timing').textContent=d<=5?prompt2('E  •  ','')+task:Math.ceil(d)+' m  •  Follow gold';
  door9.hidden=d>5;door9.textContent=prompt2('E  •  ','')+task;if(!touchy)$('hint').textContent='WASD  Walk    ·    Shift  Run    ·    E  Interact';return
 }
 const n=Math.ceil(max(...s.riders)),near=dist(p,end92)<15;
 $('task').textContent=s.wait?'Pull over • stop '+Math.ceil(8-s.stop)+' s':near?'Stop to let them out':n>=55?'“Take it handy!”':'Bantry House • '+Math.ceil(dist(p,end92))+' m';
 $('timing').textContent=s.count+' aboard  ·  Nausea '+n+'%'+(s.sick?'  ·  Cleaning due':'');
 if(!touchy)$('hint').textContent='WASD   Drive    ·    Space   Brake    ·    G   High beams    ·    R   Recover';
}
