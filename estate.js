'use strict';
// Local metres. Shape the terrace profile before the ground meshes are built.
const approach=BANTRY.roads.find(r=>r[0]==='Bantry House')[2].slice(0,11);
const estatePath=[[-832,314],[-822,325],[-822,365],[-793,365],[-793,448]];
for(let j=54;j<=67;j++)for(let i=64;i<=77;i++){
  const z=j*16-560,x=i*16-1920,row=BANTRY.ht[j];
  const w=Math.min(1,(j-54)/2,(67-j)/3,(i-64)/3,(77-i)/3);
  row[i]+=w*(11+Math.min(18,Math.max(0,(z-400)*.375))-row[i]);
}
function gardenPaint(c,x,z){
  if(x> -640||x< -1120||z<160||z>480)return;
  stroke2(c,approach,'#efe5c9',6.9);
  stroke2(c,approach,'#a59581',6.42);
  stroke2(c,approach,'#796c5c',4.8);
  stroke2(c,approach,'#a2947e',3.6);
  stroke2(c,approach,'#9b8e77',1.65);
  c.fillStyle='#bead90';c.fillRect(-833,306,45,11);
  c.fillStyle='#506d34';c.fillRect(-822,361,58,40);
  for(let i=0;i<14;i++){
    c.fillStyle=i%2?'#709143':'#809847';c.fillRect(-821+i*4,362,4,38);
  }
  for(const trail of [estatePath,[[-766,319],[-764,381],[-822,381]],[[-822,398],[-764,398],[-764,365],[-793,365]]]){
    stroke2(c,trail,'#524331',3.8);stroke2(c,trail,'#c7ae88',3.45);
  }
  for(const [a,b,r] of [[-793,381,9],[-793,449,6]]){
    c.fillStyle='#c9b596';c.beginPath();c.arc(a,b,r,0,TAU);c.fill();
  }
  if(!gl){
    const shadow=(x,z,w,d)=>{
      c.fillStyle='#19233435';c.beginPath();c.ellipse(x,z,w,d,-.15,0,TAU);c.fill();
    };
    shadow(-792,380,4.4,3.8);
    for(const s of [-1,1])for(const t of [-1,1]){
      c.fillStyle='#171d2155';c.fillRect(-800.5+s*16,375+t*8,16.3,11.4);
      for(let j=0;j<4;j++)shadow(-792+31*s,380+t*(4+j*4),2.6,1.8);
    }
    for(let i=0;i<16;i++){
      const a=i*TAU/16;
      shadow(-792+6*cos(a),380+6*sin(a),1.69,1.23);
    }
  }
  for(const s of [-1,1])for(let i=0;i<17;i++){
    c.beginPath();c.fillStyle='#11271645';c.ellipse(-903+i*4,346+s*8+sin(i*.28)*6,4,2.1,0,0,TAU);c.fill();
  }
}
let spray;
function makeGardens(){
  const ivory=0xe6d5ae,slate=0x5b6258,copper=0x467c72;
  const root=group(world,-793,11,381);
  for(const s of [-1,1]){
    for(let j=0;j<12;j++){
      const x=-793+s*(37+rand()*12),z=304+j*7.9;
      if(roadDist(x,z)>5)tree(x,z,1.14+rand()*.63);
    }
  }
  function hedge(x,z,w,d,h=.76){
    box(root,0x254828,x,h/2,z,w,h,d);
    box(root,0x627d32,x,h,z,w+.05,.115,d+.05);
    block(x-793,z+381,w,d);
  }
  function urn(p,x,z){
    prop('tumble','tub',p,x,z,{h:1.45,r:.6,mass:.15,tough:2.5});
    for(const [r,h,y] of [[.42,.16,.08],[.23,.52,.37],[.54,.34,.77],[.65,.11,.99]])cyl(p,ivory,x,y,z,r,h);
    orb(p,0x49632c,x,1.21,z,.64,.41,.62);
    for(let i=0;i<9;i++)orb(p,i%2?0xc74854:0xfccfb2,x+.48*cos(i*2.4),1.27+rand()*.32,z+.48*sin(i*2.4),.15,.18,.15);
    endProp();
  }
  for(const s of [-1,1])for(const t of [-1,1]){
    const x=16*s,z=8*t;
    for(const k of [-1,1]){
      hedge(x+8*k,z,.62,11);hedge(x,z+5.25*k,16,.6);
    }
    for(let j=0;j<44;j++){
      const a=TAU*j/44,b=x+6*cos(a),d=z+3*sin(a);
      orb(root,0x446427,b,.28,d,.69,.58,.67);
      orb(root,[0xe7bbc9,0xc43958,0xffeee0,0xcb7941][j%4],b,.74,d,.39,.27,.39);
    }
    for(const k of [-1,1])orb(root,0x214730,x+k*4,1,z,1.05,2,1.04);
    urn(root,x,z);
    // Trimmed yew and stone benches.
    for(let j=0;j<4;j++)orb(root,0x254739,s*31,2,t*(4+j*4),1.48,3.8,1.6);
    const seat=group(root,s*25.8,0,t*8,PI/2);
    prop('tumble','bench',seat,0,.2,{h:.6,r:.35,mass:.1});
    for(let j=0;j<4;j++)box(seat,0x94613a,0,.53,j*.15,2.34,.1,.132);
    for(const k of [-1,1])box(seat,slate,k*.88,.26,.23,.17,.51,.51);
    endProp();
  }
  // Reflecting pool and tiered fountain.
  for(const [r,y,h,col] of [[3.5,.23,.48,slate],[3.58,.5,.16,ivory],[3.32,.59,.08,0x438997],[.81,.87,.8,slate],[.42,1.5,1.8,copper],[1.51,1.68,.22,copper],[1.4,1.81,.06,0x75bbc1],[.89,2.58,.21,copper],[.23,2.93,.64,ivory]]){
    mesh(root,new T.CylinderGeometry(r,r,h,40),col,0,y,0);
  }
  block(-793,381,6.6,6.6);
  spray=group(scene,-793,11,381);
  for(let j=0;j<54;j++)orb(spray,0xc1ebed,0,0,0,.046,.09,.046);
  for(let i=0;i<16;i++){
    const a=TAU*(i+.5)/16,x=cos(a)*6,z=sin(a)*6;
    if(i%4===0||i%4===3)continue;
    cyl(root,ivory,x,1.68,z,.18,3.46);
    for(const h of [.21,3.32])cyl(root,ivory,x,h,z,.3,.36);
    const ar=group(root,x,3.66,z,-a);
    box(ar,0x604d37,0,0,0,1.65,.22,2.81);
    for(let j=0;j<14;j++){
      const b=rand()*2.9-1.45,y=rand()*.58;
      orb(ar,0x4c6a30,rand()-.5,.2,b,.74,.46,.61);
      orb(ar,j%2?0x9c77bb:0xc7acde,rand()-.5,-y,b,.2,.39+y*.42,.23);
    }
    block(x-793,z+381,.38,.38);
  }
  // One hundred risers along the walkable slope. Seven landings flank the stair.
  for(let i=0;i<100;i++){
    const z=400+i*.48;
    box(world,i%2?0xa79880:0xb8ab94,-793,11+i*.18,z+.24,4.6,.34,.482);
  }
  for(const s of [-1,1]){
    for(let j=0;j<7;j++){
      const z=400+j*7.2,y=11+(z-400)*.375;
      box(world,slate,-793+s*13,y-.9,z,21,2.48,.67);
      box(world,ivory,-793+s*13,y+.38,z,21,.14,.77);
      for(let k=0;k<8;k++)orb(world,k%2?0x2d5235:0x47632d,-793+s*(4+2.6*k),y+1,z,1.54,1.53,1.44);
      urn(group(world,-793+s*2.85,y+.4,z),0,0);
    }
    for(let j=0;j<16;j++){
      const z=401.5+j*3;
      box(world,0x24432a,-793+s*2.72,11.44+(z-400)*.375,z,.92,1.42,3.25).rotation.x=-.359;
    }
    for(let j=0;j<14;j++){
      const x=-794+s*(5+rand()*22),z=453+rand()*14;
      tree(x,z,1.45+rand()*.83);
    }
  }
  // Garden elevation, pilasters, pediment, terrace doors, and flower tubs.
  const back=group(world,-793,11,361);
  for(let j=-6;j<=6;j++){
    box(back,ivory,j*3.23,5.91,-1.16+j*.19,.28,12.12,.39);
  }
  box(back,0x204241,0,2.22,0,5.3,4.5,.5);
  for(let i=-2;i<=2;i++)box(back,0x799498,i,2.67,.31,.89,2.89,.1);
  for(let i of [-5,-3,3,5])cyl(back,ivory,i,2.5,1.4,.24,5.1);
  box(back,ivory,0,5.2,.72,11.7,.54,3.21);
  for(let s of [-1,1]){
    box(back,ivory,s*2.93,6.11,.75,6.16,.33,3.24).rotation.z=-s*.237;
    for(let i=0;i<4;i++)urn(back,s*(7+i*4),1.42);
  }
  // Avenue, gate lodge and directional signs.
  for(let j=1;j<approach.length;j++){
    const [a,b]=approach[j-1],[u,v]=approach[j],l=hypot(u-a,v-b);
    for(let k=5;k<l;k+=8)for(const s of [-1,1]){
      const x=a+((u-a)*k+(v-b)*s*5.25)/l,z=b+((v-b)*k-(u-a)*s*5.25)/l;
      if(roadDist(x,z)<.85 || z<316 || x>-839 || (z>350&&x<-902))continue;
      const g=group(world,x,height(x,z),z);
      prop('post','lamp',g,0,0,{h:2.8,r:.4,mass:.08});
      cyl(g,0x383e32,0,1.13,0,.074,2.31);
      orb(g,0xffedbe,0,2.45,0,.23,.29,.23);
      lampAt(g,0,2.45,0,1.7);
      cyl(g,slate,0,2.77,0,.27,.11);
      for(let i=0;i<6;i++)orb(g,i%2?0xaa3e46:0x4e692b,rand()-.5,.44,rand()-.5,.34,.48,.35);
      endProp();
      if(k===5&&roadDist(x,z)>1.65)tree(x,z,1.07);
    }
  }
  for(const [x,z,a,name] of [[-920,333,PI,'HOUSE   ↖'],[-899,361,-1.56,'HOUSE   →'],[-823,319,PI,'GARDENS  ↑'],[-821,368,PI,'←  FOUNTAIN'],[-789,397,PI,'HUNDRED STEPS']]){
    const g=group(world,x,height(x,z),z,a);
    prop('post','sign',g,0,0,{h:2.1,r:.5,mass:.05});
    box(g,slate,0,.82,0,.12,1.7,.12);
    box(g,ivory,0,1.72,0,3.4,.72,.16);
    label(g,name,'#173d33',0,1.72,.09,3.31,.64,'#fce4b5');
    endProp();
  }
}
function jets(t,p){
  spray.visible=hypot(p.x+793,p.z-381)<85;
  if(spray.visible)spray.children.forEach((m,i)=>{
    const f=(t*1.1+i/54)%1,r=.14+2.72*f,a=i*TAU/6;
    m.position.set(r*cos(a),3.22+3.1*f-5.7*f*f,r*sin(a));
  });
}
let estateMode=false,visitStage=0;
function tourUI(p){
  if(!drive && p.z>355 && p.z<454 && abs(p.x+793)<35 && visitStage<1)visitStage=1;
  if(visitStage===0&&hypot(p.x+820,p.z-313)<22)visitStage=1;
  if(!drive&&hypot(p.x+793,p.z-381)<14)visitStage=max(visitStage,2);
  if(!drive&&visitStage>=1&&visitStage<3&&p.z>=447&&abs(p.x+793)<6){
    visitStage=3;message('Look back over Bantry Bay',4);
  }
  $('label').textContent='BANTRY HOUSE   /   '+visitStage+' OF 3';
  $('task').textContent=['Follow the estate drive','Find the fountain','Climb the Hundred Steps','Garden walk complete'][visitStage];
  $('timing').textContent=[drive?'Follow the gold line':prompt2('F  ·  Enter the GT','Tap Enter beside the GT'),drive?prompt2('Park here   ·   F to get out','Park here   ·   Tap Exit'):'Follow the path around the house','Head uphill past the fountain','Turn around for the bay view'][visitStage];
}
