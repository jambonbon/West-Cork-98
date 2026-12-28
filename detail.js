// Mesh cache shared by the red GT and the faded cobalt hatch.
const modelCache=new Map();
function readBody(model){
  if(modelCache.has(model))return modelCache.get(model);
  const unpack=s=>new Int16Array(Uint8Array.from(atob(s),x=>x.charCodeAt(0)).buffer);
  const list=garageData[model].map(([part,key,c,p,f])=>{
    let g=new T.BufferGeometry();
    g.setAttribute('position',new T.BufferAttribute(Float32Array.from(unpack(p),x=>x*.0001),3));
    g.setIndex(new T.BufferAttribute(new Uint16Array(unpack(f).buffer),1));
    g=g.toNonIndexed();g.computeVertexNormals();g.computeBoundingSphere();
    return {g,part,key,c};
  });
  modelCache.set(model,list);
  return list;
}
// Seen from the driver's seat, paint closer than this many metres is dark inner trim.
const cabin={value:0};
function bodyFinish(color,windowPane=false){
  const m=new T.MeshPhongMaterial({color,specular:windowPane?0xb6cedd:0x847366,shininess:windowPane?94:60,side:T.DoubleSide});
  m.userData.finish=windowPane?'glass':'paint';
  m.onBeforeCompile=shader=>{
    shader.uniforms.skyTint=skyTint;
    shader.uniforms.cabin=cabin;
    shader.uniforms.hills={value:panorama.texture};
    shader.fragmentShader='uniform sampler2D hills;uniform vec3 skyTint;uniform float cabin;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 direction=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
      vec2 uvSky=vec2(.5+atan(-direction.x,-direction.z)/6.2831853,1.-(direction.y/max(.0001,length(direction.xz))+.18)/1.29);
      vec3 reflected=texture2D(hills,uvSky).rgb*skyTint;
      float edge=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);
      outgoingLight=mix(outgoingLight,reflected*reflected,${windowPane?'0.36+edge*.51':'0.055+edge*.26'});
      ${windowPane?'':'if(length(vViewPosition)<cabin)outgoingLight=vec3(.012,.015,.018)+outgoingLight*.03;'}
      #include <opaque_fragment>
    `);
  };
  m.customProgramCacheKey=()=>m.userData.finish;
  return m;
}
function numberPlate(p,reg,z,y,front){
  const mount=group(p,0,y,z,front?PI:0);
  box(mount,0x15191e,0,0,0,.549,.131,.021);
  const face=painted(512,128,(c,w,h)=>{
    c.fillStyle='#efeede';c.fillRect(0,0,w,h);
    c.fillStyle='#153980';c.fillRect(0,0,46,h);c.fillStyle='#ffd176';
    for(let i=0;i<12;i++)c.fillRect(21+15*cos(i*PI/6),34+17*sin(i*PI/6),4,4);
    c.textAlign='center';c.font='bold 20px Arial';c.fillStyle='white';c.fillText('IRL',23,105);
    c.fillStyle='#11151a';c.font='bold 18px Arial';c.fillText('CORCAIGH',278,21);
    c.font='bold 107px Arial';c.fillText(reg,278,111,439);
  });
  flat(mount,face,0,0,.012,.52,.11);
}
function townMotor(v,model,reg,redGT){
  const escort=model==='FordEscort';
  const car=group(v.root,0,-.045,0), body=group(car),parts=readBody(model);
  v.plate=reg;v.seatZ=.18;v.seatX=.337;v.seatY=1.145;v.h=1.45;v.L=escort?2.19:2.13;
  v.glazing=group(car);v.lights=new T.MeshBasicMaterial({color:0xb91d10,side:T.DoubleSide});
  for(let {part,key,c,g} of parts){
    if(part==='wheel'||part==='cap')continue;
    let col=new T.Color(...c);
    const shine=/Cobalt|Faded|Maroon|Primer|Glass|Alloy|Headlamp/.test(key);
    if(redGT&&/Cobalt|Faded|Charcoal/.test(key))col.setHex(key.includes('Blue')?0xb12520:0xc4291e);
    const m=part==='brake'?v.lights:part==='glass'?bodyFinish(0x1d343c,true):shine?bodyFinish(col):
      new T.MeshLambertMaterial({color:col,side:T.DoubleSide});
    mesh(part==='glass'?v.glazing:car,g,m,0,0,0);
  }
  for(const s of [-1,1]){
    for(const j of [-1,1]){
      const axle=escort?1.29:j<0?1.22:1.23;
      const holder=group(car,.79*s,.30,j*axle), wheel=group(holder);
      for(const {part,g,c} of parts)if(part==='wheel'||(escort&&part==='cap'&&s===-1&&j===1)){
        const partMesh=mesh(wheel,g,new T.MeshLambertMaterial({color:new T.Color(...c)}),0,0,0);
        partMesh.rotation.y=part==='cap'?0:s<0?PI:0;
      }
      bake(wheel);
      v.tyres.push({holder,wheel,r:.3,j});
    }
    const chair=group(body,s*.33,0,.41);
    box(chair,0x243138,0,1.008,0,.49,.43,.115).rotation.x=.12;
    box(chair,0x151e24,0,1.226,.06,.287,.17,.103);
    for(let i=-1;i<=1;i++)box(chair,0x566064,i*.085,1.035,-.061,.014,.225,.013);
    box(body,0x202426,s*.819,.525,0,.015,.066,1.68);
  }
  box(body,0x232b30,0,.881,-.546,1.39,.159,.36);
  box(body,0x151b21,.337,.921,-.43,.492,.14,.191);
  // Rear demister, small rear wiper and tip of a radio aerial.
  for(let i=0;i<7;i++){
    const f=.17+i*.098;
    box(body,0x373534,0,(escort?.95:.92)+f*.48,(escort?1.80:1.76)-f*(escort?.82:.73)+.006,1.31,.004,.004);
  }
  line3(body,0x181b1c,.29,.943,1.79,-.245,1.022,1.653,.013);
  line3(body,0x1c2429,.52,1.426,.81,.52,1.785,1.079,.007);
  bake(body);
  numberPlate(car,reg,escort?2.188:2.094,escort?.595:.67,false);
  numberPlate(car,reg,escort?-2.231:-2.179,.438,true);
  shadowBlob(v.root,0,0,1.135,2.18);
  return v;
}
function shadowBlob(root,x,z,w,d){
  const shade=mesh(root,new T.CircleGeometry(1,18),new T.MeshBasicMaterial({color:0x151821,transparent:true,opacity:.48,depthWrite:false}),x,-.029,z,w,d,1);
  shade.rotation.x=-PI/2; shade.castShadow=false; shade.receiveShadow=false;
  shade.userData.shade=true;
}
// A stepped profile gives shoulders, elbows and knees a curved silhouette.
function cloth(p,col,rows,sides=10){
  const pos=[],faces=[];
  rows.forEach(([y,w,d,z=0,x=0],i)=>{
    for(let j=0;j<sides;j++){
      const a=j*TAU/sides;
      pos.push(x+w*cos(a),y,z+d*sin(a));
      const l=i*sides+j,r=i*sides+(j+1)%sides;
      if(i)faces.push(l-sides,l,r,r,r-sides,l-sides);
    }
  });
  const n=pos.length/3-sides;
  for(let j=1;j<sides-1;j++)faces.push(0,j,j+1,n,n+j+1,n+j);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setIndex(faces);g.computeVertexNormals();return mesh(p,g,col,0,0,0);
}
function localPerson(x,z,col,hero){
  const g=group(scene,x,.06,z),chest=group(g,0,1,0),limbs=[];
  const variant=hero?0:Math.floor(abs(x)/8)%6;
  const navy=0x172b3b,shell=hero?0x17616a:col,skin=[0xc58968,0xe1ad8c,0xa96c53,0xe3aa7a,0xc98d68,0xdcab95][variant],jeans=variant%2?0x48413b:0x2e4157,cream=0xeeddb7;
  const hair=[0x402c23,0xba8a4c,0x211c19,0x883b20,0x827a70,0xbfb5a4][variant];
  if(!hero)g.scale.set(.91+.047*(variant%4),.895+.032*variant,.97);
  cloth(chest,shell,[[-.18,.181,.13],[-.12,.21,.156],[.02,.198,.14],[.24,.239,.159],[.355,.252,.129],[.44,.115,.106]]);
  cloth(chest,navy,[[-.184,.181,.139],[-.134,.212,.158]]);
  cloth(chest,skin,[[.372,.081,.082],[.555,.074,.081]]);
  const head=group(chest,0,.61,-.028);
  cloth(head,skin,[[-.14,.064,.083,-.031],[-.073,.099,.108,-.011],[.035,.112,.115],[.117,.097,.107],[.148,.06,.075]]);
  orb(head,hair,0,.064,.035,.131,.134,.116);
  orb(head,hair,0,-.017,.079,.098,.095,.075);
  orb(head,skin,0,-.041,-.122,.023,.032,.031);
  for(const s of [-1,1]){
    orb(head,skin,.11*s,-.022,0,.022,.039,.028);
    box(head,0x2a2927,.047*s,-.009,-.114,.024,.01,.011);
    box(head,0x432a1f,.047*s,.012,-.11,.042,.009,.009);
  }
  if(hero){
    cloth(head,navy,[[.044,.128,.145],[.095,.133,.145],[.158,.106,.114],[.185,.043,.058]]);
    orb(head,0x263e48,0,.052,-.129,.139,.016,.121);
    box(head,0xb45630,0,.075,.144,.082,.021,.01);
    cloth(chest,navy,[[.235,.243,.168],[.37,.246,.137],[.448,.124,.114]]);
    cloth(chest,cream,[[.211,.242,.164],[.25,.25,.169]]);
    cloth(chest,0xd66a33,[[.186,.235,.163],[.215,.244,.165]]);
    cloth(chest,0x103e45,[[.371,.158,.134,.013],[.454,.154,.13,.021],[.484,.141,.129,.026]]);
    box(chest,0x122934,0,.117,-.159,.013,.475,.015);
    for(const s of [-1,1])line3(chest,navy,s*.13,.039,-.115,s*.168,-.067,-.104,.012);
    const crest=label(chest,'BANTRY   •   98','#172b3b',0,.315,.16,.245,.053,'#ffeabd','bold 92px Arial');
    crest.rotation.x=-.19;
  }
  if(!hero){
    if(variant%3===1)orb(head,hair,0,-.077,.107,.136,.213,.095);
    if(variant===3||variant===5)cloth(head,navy,[[.034,.135,.149],[.106,.133,.146],[.18,.081,.088],[.19,.01,.01]]);
    cloth(chest,variant%2?0xb58948:navy,[[.35,.17,.142],[.453,.133,.12],[.467,.11,.115]]);
    box(chest,navy,0,.079,-.159,.016,.41,.018);
    if(variant%2===0){
      line3(chest,0x6b3b26,-.182,.39,-.07,.204,-.154,-.19,.02);
      box(chest,0x70442c,.209,-.105,-.145,.24,.21,.115);
      box(chest,0xad7542,.209,-.08,-.212,.225,.098,.02);
    }
  }
  bake(chest);
  for(const s of [-1,1]){
    const leg=group(g,s*.101,.859,0),shin=group(leg,0,-.415,-.035),arm=group(g,s*.236,1.33,0);
    cloth(leg,jeans,[[-.443,.08,.091,-.033],[-.366,.089,.092,-.025],[-.16,.101,.121],[.065,.104,.125]]);
    cloth(shin,jeans,[[-.389,.088,.096,.043],[-.35,.098,.121,.038],[-.272,.082,.09,.04],[-.119,.09,.105,.032],[.034,.081,.094]]);
    cloth(shin,0xe6ddc9,[[-.482,.092,.166,-.014],[-.442,.094,.168,-.014],[-.428,.09,.154,-.014]]);
    cloth(shin,0x223337,[[-.434,.094,.164,-.017],[-.396,.091,.156,-.012],[-.348,.078,.099,.048]]);
    box(shin,0xd4c499,0,-.397,.144,.112,.049,.016);
    cloth(arm,shell,[[-.52,.053,.056,-.105,s*.047],[-.411,.071,.074,-.05,s*.057],[-.279,.082,.09,.012,s*.06],[-.201,.076,.085,.014,s*.049],[-.013,.09,.107,0,s*.01],[.064,.057,.086,0,-s*.014]]);
    cloth(arm,navy,[[-.551,.054,.056,-.117,s*.044],[-.489,.065,.067,-.094,s*.05]]);
    orb(arm,skin,s*.044,-.593,-.135,.049,.081,.055);
    if(hero){
      cloth(arm,navy,[[-.086,.092,.111,.008,.027*s],[.004,.095,.111,0,.009*s],[.074,.06,.086,0,-.017*s]]);
      cloth(arm,cream,[[-.124,.092,.1,.012,.029*s],[-.082,.094,.112,.009,.027*s]]);
      cloth(arm,0xd66a33,[[-.142,.085,.101,.013,.035*s],[-.12,.095,.101,.012,.029*s]]);
    }
    bake(shin);bake(arm);limbs.push([leg,shin,arm,s]);
  }
  shadowBlob(g,0,0,.31,.215);
  return {g,chest,limbs,step(stride){
    for(const [leg,shin,arm,s] of limbs){
      leg.rotation.x=s*stride;
      shin.rotation.x=-max(0,-s*stride)*.71;
      arm.rotation.x=-s*stride*.77;
    }
    chest.position.y=1+.032*abs(stride);
    chest.rotation.y=-stride*.18;
  }};
}
// Detail on the promenade is kept separate from the roads and time trial.
function promenade(){
  const iron=0x203330,gold=0xb99454;
  function fixture(x,z,a=1.12){return group(world,x,height(x,z),z,a);}
  function flowers(p,x,y,z,s){
    let h=group(p,x,y,z); h.scale.setScalar(s);
    mesh(h,new T.CylinderGeometry(.42,.27,.39,10),0x6d4931,0,.195,0);
    cyl(h,0x423e33,0,.34,0,.438,.064);
    for(let i=0;i<16;i++){
      const a=i*2.4,r=i%3?.33:.17,Y=.51+sin(i*15)*.102;
      orb(h,i%3?0x395632:0x688034,r*sin(a),Y,r*cos(a),.171,.131,.173);
      orb(h,[0xc63446,0xffddb4,0xe85368,0x9c447f][i%4],(r+.018)*sin(a),Y+.11,(r+.018)*cos(a),.108,.091,.114);
    }
  }
  const poles=new Map();
  for(const [x,z] of [[71,-4.38],[69,3.54],[54,2],[49,-17.5],[21,-16]]){
    const g=fixture(x,z);
    const pole=prop('post','lamp',g,0,0,{h:5.4,r:.28,mass:.14,tough:2.5});
    pole.mates=[];poles.set(x,pole);
    block(x,z,.55,.55);
    cyl(g,iron,0,2.4,0,.073,4.8);
    for(const [y,r,h] of [[.28,.174,.56],[.645,.135,.21],[.81,.099,.21],[3.3,.092,.14],[4.3,.114,.24],[4.48,.21,.08],[5.075,.323,.064]])
      cyl(g,iron,0,y,0,r,h);
    for(let y of [.5,.74,3.36,4.23,5.04])cyl(g,gold,0,y,0,y<.7?.176:.119,.04);
    mesh(g,new T.CylinderGeometry(.30,.18,.535,6),0xffe6ac,0,4.77,0);
    mesh(g,new T.ConeGeometry(.39,.261,6),iron,0,5.235,0);
    orb(g,gold,0,5.41,0,.079,.09,.079);
    lampAt(g,0,4.77,0,2.6);
    for(let i=0;i<6;i++)line3(g,iron,.182*sin(i*PI/3),4.5,.182*cos(i*PI/3),.309*sin(i*PI/3),5.04,.309*cos(i*PI/3),.018);
    for(let s of [-1,1]){
      line3(g,iron,0,3.37,0,.81*s,3.37,0,.022);
      line3(g,iron,0,3.05,0,.49*s,3.37,0,.019);
      for(let j of [-1,1])line3(g,iron,.72*s,3.37,0,.72*s+j*.219,2.92,0,.009);
      flowers(g,.72*s,2.63,0,.65);
    }
    endProp();
  }
  for(const [x,z] of [[70.1,1.92],[70,-2.62],[65,9.43],[65.1,-4.96],[58.5,-8.56]]){
    const g=fixture(x,z);prop('tumble','tub',g,0,0,{h:1,r:.55,mass:.08});flowers(g,0,0,0,1.37);block(x,z,.98,.98);endProp();
  }
  // Two strings of canvas bunting. The flags have a front and a back.
  for(const [x,z,X,Z,y] of [[71,-4.38,69,3.54,4.22],[71,-4.38,49,-17.5,4.12],[69,3.54,54,2,4.11]]){
    const len=hypot(X-x,Z-z),a=atan2(x-X,z-Z),n=Math.floor(len/.52);
    let last=[x,y,z];
    // The string comes down with either pole.
    const string=prop('drop','string',world,(x+X)/2,(z+Z)/2,{h:1,up:height((x+X)/2,(z+Z)/2)});
    poles.get(x).mates.push(string);poles.get(X).mates.push(string);
    for(let i=1;i<=n;i++){
      const f=i/n,p=[x+(X-x)*f,y-.59*sin(f*PI),z+(Z-z)*f];
      line3(world,0x4c4941,...last,...p,.012);
      if(i!==n){
        const flag=mesh(world,new T.ConeGeometry(.203,.435,3),[0xecc067,0x207e83,0xd95134,0xece1c4][i%4],p[0],p[1]-.208,p[2]);
        flag.rotation.set(sin(i)*.27,a+.2,PI-.16*sin(2*i));flag.scale.z=.18;
      }
      last=p;
    }
    endProp();
  }
  for(const [x,z,color] of [[55,-1,0xc94b2c],[48,-4.6,0x2a776d],[41,-8.2,0xd69331]]){
    const g=fixture(x,z),set=[];
    const piece=(p,lx,lz,o)=>{const q=prop('tumble','table',p,lx,lz,o);set.push(q);q.mates=set;return q;};
    const table=piece(g,0,0,{h:2.85,r:.9,mass:.07});
    cyl(g,iron,0,1.16,0,.035,2.34);
    cyl(g,0x91593b,0,.86,0,.86,.081);
    for(let j=0;j<4;j++){
      const p=group(g,0,0,0,j*PI*.5);
      piece(p,0,1.02,{h:.5,r:.28,mass:.02});
      cyl(p,iron,0,.238,1.02,.049,.46);
      cyl(p,0x96673b,0,.46,1.02,.28,.066);
      cyl(p,0xf2e5d6,0,.97,.524,.071,.15);
    }
    making=table;
    for(let j=0;j<12;j++){
      const p=group(g,0,0,0,j*PI/6),r=1.49;
      const fabric=new T.BufferGeometry();
      let vec=[0,2.86,0,-.4,2.284,r,.4,2.284,r,-.4,2.117,r,.4,2.117,r];
      fabric.setAttribute('position',new T.Float32BufferAttribute(vec,3));
      fabric.setIndex([0,1,2,0,2,1,1,3,2,2,3,4,2,3,1,4,3,2]);
      let geo=fabric.toNonIndexed();geo.computeVertexNormals();
      mesh(p,geo,j%2?color:0xf4dfb7,0,0,0);
    }
    block(x,z,2.24,2.24);
    endProp();
  }
}
// Branching crowns with distinct dark undersides and sunlit tips.
function marketTree(x,z,s){
  const tree=group(world,x,height(x,z),z);
  tree.scale.setScalar(s);
  mesh(tree,new T.CylinderGeometry(.127,.267,3.56,9),0x514333,0,1.78,0);
  const low=[0x243f2b,0x314e30,0x39552e,0x415831],high=[0x627b32,0x809844,0x99a03e,0x6b8a3c];
  for(let i=0;i<(gl?14:11);i++){
    const a=2.4*i+x,r=i<9?1.87+.28*cos(i*417):.86, h=4.2+i*.186+.38*sin(i*15);
    let X=sin(a)*r,Z=cos(a)*r;
    line3(tree,0x49392c,0,2.4+i*.072,0,X*.6,h-.87,Z*.6,.08);
    line3(tree,0x57452e,X*.6,h-.87,Z*.6,X,h,Z,.058);
    for(let j=0;j<(gl?7:5);j++){
      const phi=j*2.4+i,spread=j===0?0:.804;
      const u=X+sin(phi)*spread,v=Z+cos(phi)*spread,Y=h+.52*sin(j*13.9+i);
      const m=orb(tree,Y>h?high[(i+j)%4]:low[(j+3*i)%4],u,Y,v,.785+.17*cos(j*151),.72+.149*sin(j*8),.75);
      m.rotation.set(phi,phi*.4,i);
      if(j%2===0 && (gl||i%2===0))orb(tree,high[(i+2*j)%4],u*1.14,Y+.48,v*1.13,.418,.331,.46);
    }
  }
}
// Contact shading baked into the plaza. Software graphics also use projected
// shadows while WebGL receives the moving shadow map directly.
function plazaShadows(c,x,z,side){
  if(x>150||x+side< -90||z>60||z+side< -95)return;
  c.save();
  function ellipse(X,Z,w,d,a=0){
    c.beginPath();c.ellipse(X,Z,w,d,a,0,TAU);c.fill();
  }
  function contact(X,Z,w,d,a=0){
    c.fillStyle='#18203814';
    for(let i=0;i<5;i++)ellipse(X,Z,w*(1+i*.12),d*(1+i*.12),a);
  }
  function cast(X,Z,top,r){
    c.fillStyle='#16253a57';c.strokeStyle='#16253a57';
    c.lineWidth=r;c.beginPath();c.moveTo(X,Z);c.lineTo(X+1.49*top,Z-.667*top);c.stroke();
  }
  for(const [u,v] of [[-36,-41],[-20,-48],[-4,-37],[15,-29],[35,-19],[52,-7],[90,5],[-42,-71],[-56,-49]]){
    contact(u,v,1.39,1.02);
    if(gl)continue;
    cast(u,v,4.7,.39);
    for(let j=0;j<175;j++){
      const a=2.4*j,r=Math.sqrt(j/175);
      c.fillStyle=j%3?'#12253828':'#1f354238';
      ellipse(u+8+4.49*r*cos(a)+.5*sin(j*91),v-3.72+3.12*r*sin(a)-r*cos(a),.76+.27*sin(j),.578+.29*cos(j*71),-.38);
    }
  }
  for(const [u,v] of [[71,-4.38],[69,3.54],[54,2],[49,-17.5],[21,-16]]){
    contact(u,v,.43,.39);
    if(!gl){
      cast(u,v,5.32,.161);
      ellipse(u+7.13,v-3.21,.68,.32,-.41);
      for(const s of [-1,1])ellipse(u+4.41+.34*s,v-2.04-.67*s,.47,.35);
    }
  }
  for(const [u,v] of [[70.1,1.92],[70,-2.62],[65,9.43],[65.1,-4.96],[58.5,-8.56]]){
    contact(u,v,.75,.66);
    if(!gl){cast(u,v,.88,.86);ellipse(u+1.34,v-.63,.92,.61,-.4);}
  }
  contact(75,0,2.26,1.86);
  contact(67,6,1.38,2.43,.45);
  for(let i=0;i<4;i++){
    const u=68-4.9*i,v=-7.65-2.45*i,a=i===0?-1.11:.46;
    contact(u,v,2,1.39,a);
    if(!gl){
      c.save();c.translate(u+3.45,v-1.6);c.rotate(a);c.fillStyle='#11233c5e';
      c.fillRect(-2,-1.2,4,2.4);c.restore();
      cast(u,v,.88,1.6);
    }
  }
  if(!gl){
    cast(75,0,2,1.68);cast(75,0,3.69,.55);
    ellipse(80.46,-2.47,.37,.242,-.42);
    c.fillStyle='#182c425c';c.save();c.translate(70.95,4.29);c.rotate(-1.12);c.fillRect(-2.51,-1.21,5.02,2.42);c.restore();
    for(let i=0;i<3;i++)ellipse(58.5-7*i,-2.55-3.6*i,1.74,1.46,-.43);
  }
  c.restore();
}
function instruments(){
  const shell=group(cockpit,0,-.203,-.55);
  box(shell,0x151d22,-.28,-.297,-.04,1.53,.724,.169);
  box(shell,0x273136,-.26,.051,-.086,1.51,.045,.276);
  box(shell,0x0d1318,0,.029,.035,.43,.193,.112);
  box(shell,0x161e23,0,.119,.016,.445,.023,.163);
  for(let s of [-1,1]){
    let p=group(shell,s*.066,.017,.097);
    const img=painted(384,384,(c,w,h)=>{
      c.fillStyle='#0a1116';c.fillRect(0,0,w,h);
      c.translate(192,192);
      c.strokeStyle='#576164';c.lineWidth=7;c.beginPath();c.arc(0,0,182,0,TAU);c.stroke();
      c.textAlign='center';c.textBaseline='middle';
      for(let j=0;j<=40;j++){
        const a=j/40*4.74-2.37,major=j%4===0;
        c.fillStyle=j>32&&s===1?'#ef5137':'#f3e4c4';
        c.save();c.rotate(a);c.fillRect(major?-3:-1.5,-166,major?6:3,major?23:12);c.restore();
        if(major){c.font='bold 25px Arial';c.fillText(String(j/4*(s<0?20:1)),120*sin(a),-120*cos(a));}
      }
      c.font='bold 18px Arial';c.fillStyle='#e3b985';c.fillText(s<0?'km/h':'x1000',0,62);
      c.fillStyle='#3c3428';c.fillRect(-56,100,112,29);
      c.font='bold 23px monospace';c.fillStyle='#ffcb7d';c.fillText(s<0?'182746':' 98.0 ',0,116);
    },true);
    flat(p,img,0,0,0,.128,.128);
    const needle=group(p,0,0,.002);
    box(needle,0xfe562a,0,.022,0,.0034,.061,.0018);
    cyl(p,0x474849,0,0,.005,.009,.006).rotation.x=PI/2;
    needles.push(needle);
  }
  for(let s of [-1,1]){
    const vent=group(shell,s*.317,.004,.058);
    box(vent,0x090d10,0,0,0,.143,.081,.023);
    for(let i=-2;i<=2;i++)box(vent,0x3c4548,0,i*.012,.013,.126,.005,.01);
    box(vent,0x98a39c,-.015,0,.018,.028,.006,.007);
  }
  label(shell,'BAY   FM   98.0','#101919',-.335,-.057,.085,.15,.036,'#ffa733','bold 86px monospace');
  for(let i=0;i<6;i++)box(shell,0x475358,-.38+i*.026,-.093,.083,.021,.014,.017);
  label(wheel,'GT','#161e22',0,0,.053,.065,.028,'#e6c286','italic bold 102px Arial');
}
