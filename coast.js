'use strict';
// Points run west from the square. A positive offset is on the bay side.
const westRoad = BANTRY.roads.find(r=>r[0]==='N71' && r[2][0][0]===-499.4)[2];
const driveLine = [[-50.8,-18.7],[-110,-7.5],[-145.5,-2],
 ...BANTRY.roads.find(r=>r[0]==='The Quay' && r[2].length>5)[2].slice(0,-1).reverse(),
 ...westRoad.slice(1,westRoad.findIndex(p=>p[0]===-1512.6)+1),[-1502,900.7],[-1477.6,898.7]];
const coastStops=[['Bantry House',-937.6,307.5],['Abbey Beach',-1221.2,357.3],['Westlodge Hotel',-1477.6,898.7]];
const westBlocks=[[-793,348,47,25],[-1431,886,22,82],[-1458,922,34,17],[-1452,864,23,19]];
function coastProgress(x,z) {
  let best=Infinity,at=0,len=0;
  for(let i=1;i<driveLine.length;i++){
    const [a,b]=driveLine[i-1],[u,v]=driveLine[i],dx=u-a,dz=v-b,l=hypot(dx,dz);
    const f=clamp(((x-a)*dx+(z-b)*dz)/l,0,l),d=hypot(x-a-dx*f/l,z-b-dz*f/l);
    if(d<best){best=d;at=len+f;}
    len+=l;
  }
  return {at,len,best};
}
// Position in the left-hand lane, heading west.
function coastPoint(at) {
  for(let i=1;i<driveLine.length;i++){
    const [x,z]=driveLine[i-1],[u,v]=driveLine[i],l=hypot(u-x,v-z);
    if(at<=l||i===driveLine.length-1){
      const f=clamp(at/l,0,1),a=atan2(x-u,z-v);
      return {x:x+(u-x)*f-1.77*cos(a),z:z+(v-z)*f+1.77*sin(a),a};
    }
    at-=l;
  }
}
function coastPaint(c,x,z) {
  if(x>=-320)return;
  if(x<=-640 && x>=-960){
    stroke2(c,[[-801,310],[-795,320],[-794,335]],'#b2a183',5);
    for(let i=0;i<24;i++){
      c.fillStyle=i%2?'#80745a':'#aea084';c.fillRect(-796,311+i*.85,4,.79);
    }
    for(const s of [-1,1]){
      c.fillStyle='#594c2f';c.fillRect(-795+s*12-5,320,12,4.2);
      c.fillStyle='#1c271e70';c.fillRect(-795+s*12-6,326,14,4);
    }
  }
  if(x<=-1120 && z<400){
    stroke2(c,[[-1184,338],[-1210,333],[-1221,316],[-1230,286],[-1254,251]],'#c4b799',5);
    stroke2(c,[[-1184,338],[-1210,333],[-1221,316],[-1230,286],[-1254,251]],'#998e77',1.8);
  }
  // Forecourt, visitor parking and white bays.
  for(const [a,b,w,h] of [[-1470,881,17,29],[-1458,899,37,29],[-1454,882,23,16],[-903,351,61,24],[-502,61,18,8]]){
    c.fillStyle='#777674';c.fillRect(a-w/2,b-h/2,w,h);
    c.fillStyle='#d5cfb8';
    for(let i=0;i<w-1;i+=2.7)c.fillRect(a-w/2+i,b+h/2-5,.13,4.9);
  }
  if(x<=-1280 && z>=640){
    c.fillStyle='#23212a55';c.fillRect(-1449,882,10,16);
    c.fillStyle='#f3e7d0';
    for(let j=0;j<5;j++)c.fillRect(-1452,887+j,4,.55);
    for(let i=0;i<7;i++)c.fillRect(-1474+2.7*i,871,.14,5);
  }
  for(const [a,b] of [[-1505,901],[-933,320]]){
    c.save();c.translate(a,b);c.rotate(a<-1200?1.5:2.74);c.fillStyle='#f4edd4';
    c.font='bold 1.65px Arial';c.textAlign='center';c.fillText('STOP',0,1,4);c.fillRect(-2,-1,4,.2);c.restore();
  }
  if(x<-960 && z<400){
    stroke2(c,[[-1086,318],[-1089,304]],"#8b8578",10);
    stroke2(c,[[-1288,235],[-1263,239],[-1232,215]],'#999387',6);
    stroke2(c,[[-1239,206],[-1226,221]],'#b9afa1',6);
  }
}
function wetSurface(surf){
  surf.onBeforeCompile=shader=>{
    shader.uniforms.nite=nightLevel;shader.uniforms.bulbs=afterDark.lights;shader.uniforms.wetness=sky.material.uniforms.rain;
    shader.uniforms.coastalSky=sky.material.uniforms.pan;
    shader.uniforms.skyTint=skyTint;
    shader.uniforms.seaTime=seaTime;
    shader.vertexShader='varying vec3 groundPos;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n groundPos=(modelMatrix*vec4(transformed,1.)).xyz;');
    shader.fragmentShader='varying vec3 groundPos;uniform float nite,wetness,seaTime;uniform vec4 bulbs[6];uniform vec3 skyTint;uniform sampler2D coastalSky;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 roadCol=diffuseColor.rgb;
      float asphaltMask=(1.-smoothstep(.012,.036,abs(roadCol.r-roadCol.b)))*(1.-smoothstep(.16,.27,roadCol.g));
      float seaMask=smoothstep(.09,.16,roadCol.b-roadCol.r);
      if(asphaltMask*wetness+seaMask>.01){
        vec3 dir=normalize(groundPos-cameraPosition);
        vec2 p=groundPos.xz;
        float rip=sin(p.x*3.1+sin(p.y*8.3))*.014+sin(p.y*12.7+p.x*4.)*.009;
        // Long swells roll in from the bay with small chop across them.
        float swell=sin(p.x*.31+p.y*.19+seaTime*1.1)+sin(p.y*.47-p.x*.13+seaTime*.8)*.7;
        float chop=sin(p.x*1.9+p.y*1.1+seaTime*2.3+swell)+sin(p.y*2.7-p.x*1.3-seaTime*1.9);
        float far=1./(1.+length(groundPos-cameraPosition)*.02);
        if(seaMask>.01)rip=mix(rip,swell*.022+chop*.02*far,seaMask);
        float pool=smoothstep(.086,.145,roadCol.g+rip*.34);
        vec2 skyUV=vec2(.5+atan(-dir.x,-dir.z)/6.2831853,1.-(abs(dir.y)+.18+ rip)/1.29);
        vec3 ref=texture2D(coastalSky,skyUV).rgb;
        float spark=smoothstep(1.45,1.95,chop)*smoothstep(.55,.95,ref.r)*far;
        ref=mix(ref,vec3(.26,.32,.39)+dot(ref,vec3(.17,.24,.14)),wetness);
        ref*=skyTint;
        float glint=pow(1.-abs(dir.y),3.);
        outgoingLight=mix(outgoingLight,outgoingLight*.55+ref*ref*(.075+.145*pool+.17*glint),wetness*asphaltMask);
        outgoingLight=mix(outgoingLight,vec3(.028,.115,.15)*skyTint+ref*ref*(.25+.29*glint+3.*rip)+spark*skyTint*.5,seaMask);
      }
        if(nite>.5){
          vec2 viewRay=normalize(groundPos.xz-cameraPosition.xz+vec2(.0001));
          for(int i=0;i<6;i++){
            vec2 off=bulbs[i].xz-groundPos.xz;
            float along=dot(viewRay,off);
            float across=abs(dot(vec2(viewRay.y,-viewRay.x),off));
            float wave=.7+.3*sin(groundPos.z*15.+sin(groundPos.x*23.)+seaTime*seaMask*3.);
            float strip=exp(-across*2.9-abs(along)*.19)*smoothstep(-2.,1.,along)*wave;
            float kind=bulbs[i].w;
            vec3 tint=kind>2.5?vec3(.08,.27,1.):kind>1.5?vec3(.64,1.,.92):vec3(1.,.38,.06);
            outgoingLight+=tint*(strip*.42*max(seaMask,asphaltMask*wetness)+.13*exp(-dot(off,off)*.045));
          }
        }
      #include <opaque_fragment>`);
  };
}
function buildWest(){
  const place=(x,z,a=0)=>group(world,x,height(x,z),z,a);
  const slate=0x42464a, stone=0x70685a, cream=0xf5ebcf, rail=0x203434;
  const rubble=painted(768,192,(c,w,h)=>{
    c.fillStyle='#413d36';c.fillRect(0,0,w,h);
    for(let j=0;j<12;j++) for(let i=-23;i<w;){
      const size=16+rand()*46;
      c.fillStyle=['#7b7869','#918a77','#6e695e','#797368','#615f51','#86786a'][Math.floor(rand()*6)];
      c.fillRect(i,j*16,size-1,15);c.fillStyle='#dfd0a958';c.fillRect(i,j*16,size-1,2);
      i+=size;
    }
    for(let i=0;i<7200;i++){c.fillStyle=i%2?'#e7d8b526':'#1c1f1b33';c.fillRect(rand()*w,rand()*h,rand()*5,rand()*3);}
  });
  const skins=[0x436137,0x354f2f,0x546928,0x6a7833,0x284935,0x62743e];
  function grove(x,z,s){
    if((abs(x+793)<37&&z>315&&z<453)||roadDist(x,z)<3||polygonTest(x,z,coast))return;
    const g=place(x,z,rand()*6.28);
    treeProp(x,z,s);
    cyl(g,0x504438,0,2.4*s,0,.24*s,5.1*s);
    for(let j=0;j<7;j++){
      const a=j*2.39,b=j%2?1.75:1,dx=cos(a)*s*b,dz=sin(a)*s*b;
      if(j<2)line3(g,0x4c4239,0,2.1*s,0,dx*1.3,4.6*s,dz*1.3,.114*s);
      orb(g,skins[(j+Math.floor(rand()*6))%6],dx,(4.9+rand()*2.2)*s,dz,(1.6+rand())*s,(1.9+rand())*s,2.2*s);
    }
    block(x,z,.48,.48);
    endProp();
  }
  function wall(x,z,X,Z,h,side){
    const l=hypot(X-x,Z-z),a=atan2(z-Z,X-x),y=height(x,z),Y=height(X,Z);
    const g=group(world,(x+X)/2,(y+Y)/2,(z+Z)/2,a);
    g.rotation.order='YXZ';g.rotation.z=atan2(Y-y,l);
    box(g,stone,0,h*.5-.24,0,l+.1,h+.48,.46);
    box(g,0x978f7e,0,h+.033,0,l+.12,.097,.53);
    const f=flat(g,rubble,0,h*.5-.1,-side*.237,l+.06,h+.22);
    if(side===1)f.rotation.y=PI;
    if(side<0 && rand()<.63){
      const offset=rand()*l*.55;
      for(let j=0;j<8;j++){
        const w=.08+.2*rand();
        orb(g,skins[(j+1)%5],offset-j*.23,h+.02+rand()*.16,.23,w*1.6,w,w);
      }
    }
    const poly=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[(x+X)/2+u*l*.5*cos(a)+v*.23*sin(a),(z+Z)/2-u*l*.5*sin(a)+v*.23*cos(a)]);
    walls.push([min(x,X)-.3,max(x,X)+.3,min(z,Z)-.3,max(z,Z)+.3,poly]);
  }
  function lamp(g,side){
    prop('post','lamp',g,0,0,{h:7.9,r:.16,mass:.13});
    cyl(g,0x757b73,0,3.8,0,.075,7.6);
    line3(g,0x808781,0,7.56,0,0,7.96,-side*1.25,.057);
    box(g,slate,0,7.94,-side*1.45,.35,.17,.85);
    box(g,0xffedb5,0,7.82,-side*1.45,.29,.085,.73);
    lampAt(g,0,7.75,-side*1.45,3.6);
    endProp();
  }
  let counter=0;
  for(let k=1;k<westRoad.length;k++){
    const [x,z]=westRoad[k-1],[X,Z]=westRoad[k],dx=X-x,dz=Z-z,l=hypot(dx,dz),a=atan2(-dz,dx),n=Math.ceil(l/7);
    function offset(t,b){return [x+dx*t-dz*b/l,z+dz*t+dx*b/l];}
    for(let i=0;i<n;i++,counter++){
      const f=(i+.5)/n,[xx,zz]=offset(f,0);
      for(const s of [-1,1]){
        const b=s*(s>0?6.0:5.4),[u,v]=offset(f,b);
        const junction=(s<0 && (abs(xx+938)<11||abs(xx+687)<10||abs(zz-901)<14)) ||
          (s>0 && (abs(xx+1084)<8||abs(xx+1221)<10));
        if(!junction){
          if(s<0||zz<490||zz>764)wall(...offset(i/n,b),...offset((i+1)/n,b),s>0?.83:1.55,s);
          if(counter%8===(s>0?3:7))lamp(place(u,v,a),s);
          const woodland=s<0 && !(xx<-729&&xx>-890)&&!(zz>814&&zz<961);
          if(woodland || (s===1 && zz>430 && counter%2===0)){
            const [bx,bz]=offset(f,s*(10+rand()*5));
            grove(bx,bz,1.1+rand()*.95);
            for(let j=0;j<4;j++){
              const [hx,hz]=offset((i+rand())/n,s*(6.7+rand()*2));
              orb(world,skins[(counter+j)%6],hx,height(hx,hz)+1.2,hz,2.2,1.1+rand()*1.4,2.1);
            }
          }
        }
      }
    }
  }
  // Moorings off the N71 and the tree belt at Abbey.
  for(let i=0;i<29;i++){
    const x=-1370-i*4;
    grove(x,315+rand()*65,.8+rand()*.7);
  }
  for(const [x,z] of [[-975,264],[-1020,230],[-1084,250],[-940,198],[-835,162]]){
    const g=group(world,x,0,z,rand()*3);
    box(g,cream,0,.39,0,3.8,1.2,9.5);
    box(g,0x263e5a,0,.46,0,3.84,.32,9.6);
    box(g,cream,0,1.29,.9,2.4,.74,3.79);
    cyl(g,0xedece3,0,7.6,-.62,.085,15.2);
    for(const j of [-1,1])line3(g,rail,0,15,-.62,0,1,j*4.55,.035);
  }
  for(let i=0;i<170;i++){
    const x=-1660+rand()*1035,z=410+rand()*610;
    if(hypot(x+1460,z-890)>110)grove(x,z,1+rand()*1.45);
  }
  function sign(x,z,a,text,w,col='#164337',y=1.94){
    const g=place(x,z,a);
    prop('post','sign',g,0,0,{h:y+.45,r:w*.4,mass:.07});
    for(const s of [-1,1])cyl(g,rail,s*w*.39,y/2,0,.056,y);
    box(g,cream,0,y,0,w+.12,.89,.16);
    label(g,text,col,0,y,.09,w,.78,'#fff0c1','bold 86px Arial');
    endProp();
    return g;
  }
  sign(-564,136,2.27,'N71   •   Abbey   ↑',4.2);
  sign(-917,306,2.15,'←  Bantry House',4.1,'#68382b');
  sign(-1209,345,1.83,'Abbey Beach  →',4.1,'#6e3e2d');
  sign(-1490,862,2.72,'Westlodge Hotel   ←',4.8,'#24364a');
  // Full-height ashlar piers, urn finials, wrought iron and gold estate lettering.
  for(const s of [-1,1]){
    const g=place(-935+s*4.6,314-s*1.8,2.76);
    box(g,0xb7aa8a,0,1.45,0,1.07,3.1,1.07);
    for(const y of [.2,2.65,3.1])box(g,cream,0,y,0,1.2,.17,1.2);
    orb(g,0xd5c8a9,0,3.55,0,.37,.45,.37);
    block(g.position.x,g.position.z,1.1,1.1);
    for(let i=0;i<31;i++)box(g,rail,-s*(.6+i*.25),1.1,0,.042,2.3+.16*cos(i*.4),.045);
    for(let h of [.31,1.84])box(g,rail,-s*4.35,h,0,7.6,.062,.07);
    if(s===1)label(g,'B A N T R Y   H O U S E','#1b322b',-4.25,1.2,.07,6.4,.69,'#efd38f','bold 80px Georgia');
  }
  // Painted sash windows with recessed stone surrounds.
  function wing(x,z,w,d,h,a,hotel,rows,bays){
    const g=place(x,z,a),base=hotel?0xede2c2:0xb98470;
    box(g,base,0,h/2-1.6,0,w,h+3.2,d);
    box(g,stone,0,-.7,0,w+.3,2.7,d+.31);
    box(g,cream,0,h-.19,0,w+.46,.39,d+.48);
    const roof=mesh(g,new T.CylinderGeometry(.66,1,1,4,1,false,PI/4),hotel?0x5b453b:slate,0,h+1.1,0,(w+.76)/Math.SQRT2,2.25,(d+.76)/Math.SQRT2);
    const mat=painted(1024,512,(c,W,H)=>{
      c.fillStyle=hotel?'#eadfc5':'#bd8775';c.fillRect(0,0,W,H);
      for(let j=0;j<64;j++){c.fillStyle='#4b32211a';c.fillRect(0,j*8,W,1);}
      for(let i=0;i<bays;i++)for(let j=0;j<rows;j++){
        const bw=W/bays,bh=H/rows,x=i*bw+bw*.24,y=j*bh+bh*.22;
        c.fillStyle='#452e2944';c.fillRect(x-4,y-8,bw*.55+11,bh*.64+19);
        c.fillStyle=hotel?'#252f38':'#ffedd4';c.fillRect(x-5,y-6,bw*.52+10,bh*.64+10);
        const grad=c.createLinearGradient(x,y,x+12,y+bh*.62);
        grad.addColorStop(0,'#1a2c39');grad.addColorStop(.46,'#738e98');grad.addColorStop(.5,'#405459');grad.addColorStop(1,rand()<.25?'#c79358':'#162828');
        c.fillStyle=grad;c.fillRect(x,y,bw*.52,bh*.62);c.fillStyle=hotel?'#222832':'#f9eacc';
        for(const m of [.33,.66]){c.fillRect(x+bw*.52*m,y,2,bh*.62);c.fillRect(x,y+bh*.62*m,bw*.52,2);}
        c.fillStyle='#fff0ce';c.fillRect(x-8,y+bh*.63,bw*.52+16,6);
      }
    });
    for(const s of [-1,1]){
      const f=flat(g,mat,0,h/2+.24,s*(d/2+.03),w-.2,h-.8);
      glowWindows(mat,bays,rows,1,rows*7+bays,null);
      f.userData.landmark=true;if(s<0)f.rotation.y=PI;
      box(g,cream,s*(w/2-.28),h/2,d/2,.61,h,.43);
      if(!hotel)for(const t of [-1,1]){
        box(g,0xa46e57,s*.33*w,h+1.75,t*.26*d,1.7,3.95,1.35);
        box(g,cream,s*.33*w,h+3.64,t*.26*d,2,.29,1.65);
      }
    }
  }
  for(const [x,z,w,d] of westBlocks)block(x,z,w,d);
  wing(-793,348,45,22,12.7,PI+.06,false,3,14);
  for(const s of [-1,1]){
    wing(-793+s*18.6,339,10,13,14.4,PI+.06,false,3,3);
    block(-793+s*18.6,338,10,12);
    for(let j=0;j<6;j++){
      const x=-793+s*(6+j*3),z=328;
      orb(world,0x2e5230,x,height(x,z)+1.4,z,1.48,2.35,1.45);
    }
    for(let j=0;j<15;j++)grove(-793+s*(38+rand()*43),362+rand()*48,1.4+rand());
  }
  function basket(g,x,y,z,s){
    cyl(g,0x905238,x,y+.31*s,z,.48*s,.64*s);
    cyl(g,0x663827,x,y+.62*s,z,.56*s,.16*s);
    orb(g,0x384f2f,x,y+.83*s,z,.67*s,.46*s,.66*s);
    for(let j=0;j<13;j++)orb(g,[0xf4e4cb,0xdf4b49,0xa42a39,0xd95673][j%4],x+.5*s*sin(j*2.39),y+(.8+rand()*.45)*s,z+.5*s*cos(j*2.39),.18*s,.16*s,.17*s);
  }
  function vestibule(g,w,h,d){
    const glass=painted(768,384,(c,W,H)=>{
      const r=(x,y,w,h,t)=>{c.fillStyle=t;c.fillRect(x,y,w,h);};
      const grad=c.createLinearGradient(0,0,20,H);
      grad.addColorStop(0,'#1c292e');grad.addColorStop(.42,'#879da2');grad.addColorStop(.43,'#465860');grad.addColorStop(.96,'#242b2a');
      r(0,0,W,H,grad);
      for(let j=0;j<8;j++){
        r(j*96,0,9,H,'#19332d');r(j*96+9,0,2,H,'#a8925b');
        r(j*96,292,96,92,'#182c2c');r(j*96+10,302,78,70,'#38453c');
        r(j*96+12,304,74,66,'#1d3632');
        r(j*96+34,38,28,8,'#ffeabe');
      }
      for(const y of [0,78,279])r(0,y,W,12,'#23332e');
      r(365,181,6,56,'#e2b464');r(401,181,6,56,'#e2b464');
    });
    flat(g,glass,0,h*.5,d,w,h);
    for(const s of [-1,1]){
      box(g,cream,s*(w*.5+.1),h*.5,d,.24,h,.27);
      box(g,rail,s*(w*.5+.48),h*.64,d+.17,.33,.79,.42);
      box(g,0xffdb91,s*(w*.5+.48),h*.64,d+.22,.31,.52,.45);
      basket(g,s*(w*.5+.65),0,d+1.55,1.38);
    }
  }
  const porch=place(-794,334,PI);
  box(porch,0x1d3432,0,2.7,-1.7,3.7,5.8,1);
  vestibule(porch,3.75,4.97,-1.17);
  for(const s of [-1,1]){
    for(let j=0;j<12;j++){
      const x=-794+s*(6.3+j),z=322;
      const g=place(x,z);
      box(g,0x43512a,0,.26,0,1.12,.54,1.86);
      for(let k=0;k<8;k++)orb(g,[0x347141,0x6a8038,0xe7d4cb,0xb6425a,0xee8869][k%5],rand()-.5,.56+rand()*.25,rand()*1.7-.85,.29,.26,.28);
    }
    for(let j=0;j<5;j++){
      const g=place(-794+s*(6+j*3),328);
      for(let k=0;k<23;k++){
        const angle=k*2.4,y=rand()*3.32;
        orb(g,skins[k%5],1.06*sin(angle),y+.3,1.06*cos(angle),.47,.53,.49);
      }
    }
  }
  for(const i of [-4,-2,2,4])cyl(porch,cream,i,2.72,1.35,.27,5.8);
  box(porch,cream,0,5.75,.25,10,.63,4.8);
  for(let i=0;i<8;i++)box(porch,0xb6ac98,0,-.18-i*.16,2.5+i*.44,10.5,.4,.6);

  // Abbey hillside, old burial ground and ferry slip.
  for(let j=0;j<10;j++)for(let i=0;i<15;i++){
    const x=-1263-i*4.4-j*4+rand(),z=283+j*9+rand()*2;
    if(polygonTest(x,z,coast)||roadDist(x,z)<4)continue;
    const g=place(x,z,rand()*.54),h=.74+rand()*.75;
    box(g,0x88867a,0,.1,0,1,.28,.66);
    if(i%4===0){
      box(g,0xc3bda7,0,h*.69,0,.22,h*1.45,.24);
      box(g,0xc3bda7,0,h,0,1,.21,.23);
    }else box(g,i%2?0xa9a899:slate,0,h*.5,0,.74,h,.19);
  }
  for(let j=0;j<90;j++){
    const x=-1222-j*.27,z=315-j*.69;
    orb(world,j%3?0x797267:0x9c917b,x+rand()*2,height(x,z)+.1,z,.45+rand(),rand()*.46,.85);
  }
  for(let j=0;j<4;j++){
    const g=group(world,-1190+j*26,0,254-j*13,.35+j*1.03);
    box(g,[0xe9dbc2,0x254557,0xb64435,cream][j],0,.31,0,1.92,.66,5.6);
    box(g,cream,0,.68,0,2,.15,5.65);
    box(g,rail,0,.77,0,1.49,.08,4.79);
    for(let i=-1;i<=1;i++)box(g,0xb28355,0,.87,i*1.6,1.65,.13,.32);
    orb(g,0xc6382a,2.4,.15,2,.27,.39,.27);
  }
  for(let i=0;i<15;i++){
    const x=-1220+rand()*620,z= min(170,70+(-x-705)*.35)-rand()*155;
    if(!polygonTest(x,z,coast))continue;
    const g=group(world,x,0,z,rand()*2);
    box(g,[0xf1dfbf,0x1c4f6a,0x9b3733][i%3],0,.43,0,3.1,1.08,8.7);
    box(g,cream,0,1,0,3.24,.23,8.85);
    box(g,cream,0,1.65,.67,2.56,1.43,3.14);
    box(g,0x284359,0,2,.67,2.64,.58,3.2);
    cyl(g,cream,0,5,-1.2,.072,10);
    for(const s of [-1,1])line3(g,rail,0,9.7,-1.2,0,1,s*4,.039);
    orb(g,0xf68131,5,.3,7,.4,.6,.4);
  }
  const pier=group(world,-1247,.35,227,2.22);
  box(pier,stone,0,0,0,6,.94,45);
  for(let j=-20;j<=20;j+=5)cyl(pier,rail,2.6,.74,j,.2,.6);
  // Hotel and its two flanking wings, coach and globe lamps.
  wing(-1431,886,82,22,10.1,-PI/2,true,3,22);
  wing(-1458,922,34,17,7.8,PI,true,2,9);
  wing(-1452,864,23,19,7.6,0,true,2,6);
  const entry=place(-1443,890,-PI/2);
  box(entry,rail,0,2,.3,10,4,1.8);
  box(entry,0x4c3933,0,4.54,3,14,.91,7);
  for(const i of [-6,-4,4,6])cyl(entry,cream,i,2,5.6,.2,4.2);
  vestibule(entry,10,3.99,1.22);
  for(const s of [-1,1]){
    basket(entry,s*6.9,0,6.1,1.65);
    for(let j=0;j<4;j++){
      const g=place(-1444,890+s*(9+j*3.5));
      prop('tumble','tub',g,0,0,{h:4.2,r:1.1,mass:.2,tough:3});
      cyl(g,0x50443c,0,1.65,0,.12,3.3);
      for(let k=0;k<9;k++)orb(g,skins[k%5],.69*sin(k*2.38),3+rand()*1.4,.73*cos(k*2.38),.88,1.14,.86);
      box(g,stone,0,.24,0,2.13,.53,2.17);
      orb(g,0x385530,0,.72,0,1.28,.6,1.22);
      endProp();
    }
  }
  label(entry,'WESTLODGE   HOTEL','#203338',0,4.55,6.55,12,.87,'#f3d9a1');
  for(const s of [-1,1]){
    const z=900+s*8;
    wall(-1502,z,-1481,z,.78,s);
    for(let j=0;j<4;j++){
      const g=place(-1501+j*6,z);
      cyl(g,rail,0,1.48,0,.084,3);
      orb(g,cream,0,3.13,0,.36,.36,.36);
      orb(g,0x496025,2,1,s*2.7,3.36,1.2,2.3);
      for(let h=0;h<8;h++)orb(g,h%3?0xcb5662:cream,rand()*4,1.77+rand()*.4,s*(1.9+rand()),.2,.21,.22);
    }
  }
  const coach=place(-1461,910,PI/2);
  box(coach,cream,0,1.85,0,2.47,2.94,11);
  box(coach,0xa23129,0,1,0,2.53,.61,11.06);
  box(coach,0x283843,0,2.41,0,2.54,1.23,11.09);
  for(const s of [-1,1]){
    for(let j=-5;j<=5;j++)box(coach,rail,1.29*s,2.4,j,.07,1.26,.072);
    for(const j of [-3.6,3.6])cyl(coach,0x222325,1.16*s,.54,j,.53,.33).rotation.z=PI/2;
  }
  label(group(coach,1.29,1.5,0,PI/2),'WEST   CORK   TOURS','#ece0be',0,0,.04,6,.51,'#923028');
  block(-1461,910,11,2.6);
  for(let i=0;i<3;i++){
    const g=place(-1497+i*4,887,PI*.89);
    cyl(g,0xdddcca,0,4,0,.064,8);
    for(let j=0;j<3;j++)box(g,[0x287454,0xffffff,0xe68c32][j],.38+j*.73,7.15,.09*sin(j*4),.76,1.31,.05);
  }
}
