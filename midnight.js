'use strict';
// Neon shopfronts, nearby lamplight and light on wet ground after dark. fx.js draws the sky, bulbs and headlights.
const afterDark={on:false,high:false,shops:[],lights:{value:Array.from({length:6},()=>new THREE.Vector4())}};
function buildNight(){
 const root=group(scene),sources=[],lights=[],canvas=document.createElement('canvas');
 canvas.width=canvas.height=128;
 const ctx=canvas.getContext('2d'),grad=ctx.createRadialGradient(64,64,0,64,64,64);
 for(const [x,a] of [[0,1],[.09,.73],[.25,.25],[.6,.06],[1,0]])grad.addColorStop(x,'rgba(255,255,255,'+a+')');
 ctx.fillStyle=grad;ctx.fillRect(0,0,128,128);
 const tex=new T.CanvasTexture(canvas),glows=new Map();
 function glow(g,x,y,z,c,size){
  if(!glows.has(c))glows.set(c,new T.SpriteMaterial({map:tex,color:c,depthWrite:false,transparent:true,blending:T.AdditiveBlending,opacity:.5}));
  const s=new T.Sprite(glows.get(c));
  s.position.set(x,y,z);s.scale.setScalar(size);g.add(s)
 }
 const paints=new Map();
 function lit(g,c,...args){if(!paints.has(c))paints.set(c,new T.MeshBasicMaterial({color:c}));const m=box(g,paints.get(c),...args);m.castShadow=false;return m}
 function add(g,y,z,c,k){
  let pos=g.localToWorld(new T.Vector3(0,y,z));sources.push({pos,c,k,g})
 }
 for(const [g,w,name] of afterDark.shops){
  const diner=/Julie/.test(name),cin=/CINEMAX/.test(name),pol=name==='GARDA',c=pol?0x408aff:cin?0xff4583:diner?0xcfffee:0xffa148;
  const h=group(root,g.position.x,g.position.y,g.position.z,g.rotation.y);
  if(pol){lit(h,c,0,3.8,.63,.36,.46,.38);glow(h,0,3.8,.9,c,3)}
  else{
   for(let sign of [-1,1]){
    let x=sign*w*.274;
    for(let i=-1;i<=1;i++)lit(h,c,x+i*w*.072,1.52,.38,w*.063,1.16,.025);
    glow(h,x,1.65,.55,c,3.2)
   }
   lit(h,cin?0x4effff:c,0,2.38,.42,w*.91,.06,.09)
  }
  add(h,pol?3.5:2.2,1.65,c,pol?3:diner?2:1)
 }
 // Every street lamp lights the ground too, until someone drives into it.
 for(const lamp of lamps)sources.push({pos:new T.Vector3(lamp[0],lamp[1],lamp[2]),c:0xff972e,k:0,lamp});
 for(let i=0;i<(lite?2:4);i++){let l=new T.PointLight(0xff982d,0,16,1.55);l.visible=false;scene.add(l);lights.push(l)}
 root.visible=false;
 return function(p){
  const n=!!gl&&!!look.night;
  root.visible=n;for(const l of lights)l.visible=n;
  if(!n)return;
  for(const s of sources){s.d=s.lamp&&s.lamp.off?1e9:hypot(s.pos.x-p.x,s.pos.z-p.z);if(s.g)s.g.visible=s.d<155}
  sources.sort((a,b)=>a.d-b.d);
  for(let i=0;i<6;i++){
   let s=sources[i];if(!s)continue;
   if(s.d>1e8){afterDark.lights.value[i].set(1e5,0,1e5,0);continue}
   afterDark.lights.value[i].set(s.pos.x,s.pos.y,s.pos.z,s.k);
   if(lights[i]){let l=lights[i];l.position.copy(s.pos);l.color.set(s.c);l.intensity=(s.k?18:26)*clamp((50-s.d)/22,0,1)}
  }
 }
}
