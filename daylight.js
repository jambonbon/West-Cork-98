// The two renderers use the same wraparound painting of clouds and headlands.
// Generate the panorama once. V represents slope above the horizon.
function makeSkylight(){
  const W=2048,H=512,table=new Float32Array(512*512);
  let seed=87341;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  for(let i=0;i<table.length;i++)table[i]=random();
  const noise=(x,y)=>{
    const a=Math.floor(x),b=Math.floor(y),p=(b&511)*512,q=((b+1)&511)*512;
    let u=x-a,v=y-b;
    u=u*u*(3-2*u);v=v*v*(3-2*v);
    let i=a&511,j=(a+1)&511;
    return (1-v)*(table[p+i]*(1-u)+table[p+j]*u)+v*(table[q+i]*(1-u)+table[q+j]*u);
  };
  const fractal=(x,y)=>{
    let f=0,amp=.52;
    for(let i=0;i<6;i++){
      f+=noise(x,y)*amp;
      let u=x*1.72+y*1.09;y=y*1.72-x*1.09+13.72;x=u+32.9;amp*=.49;
    }
    return f;
  };
  const sat=x=>Math.min(1,Math.max(0,x)),blend=(a,b,f)=>a+(b-a)*f;
  const bytes=new Uint8ClampedArray(W*H*4);
  const aSun=1.89, elevation=.33;
  for(let x=0;x<W;x++){
    let a=(x/W-.5)*TAU,dx=sin(a),dz=cos(a),ca=cos(a-aSun);
    const far=.086+.095*fractal(dx*6,dz*6)+.025*sin(9*a)+.014*cos(18*a)+.009*noise(dx*173,dz*173);
    const mid=.019+.084*fractal(dx*8+27,dz*8)+.016*sin(11*a)+.009*noise(dx*287,dz*287);
    const low=.008+.041*fractal(dx*10,dz*10+8)+.009*noise(dx*407,dz*407);
    for(let y=0;y<H;y++){
      const t=(H-y)/H*1.29-.18,h=Math.max(t,.003);
      let i=(y*W+x)*4;
      const dsq=(h-elevation)**2+(2-2*ca);
      const sun=1/(1+dsq*12), haze=1/(1+3.1*h);
      let r=blend(44,256,haze)+sun*90,g=blend(115,236,haze)+sun*52,b=blend(167,212,haze)+sun*14;
      let X=dx*1.7/(h+.09),Y=dz*1.7/(h+.09);
      let n=fractal(X+7,Y*.83),f=sat((n-.425)*6.5);
      const shade=sat((n-.54)*3.7+.23+(n-noise(X*.45+5,Y*.42))*.32);
      r=blend(r,269-97*shade+sun*55,f);
      g=blend(g,258-71*shade+sun*35,f);
      b=blend(b,243-43*shade+sun*13,f);
      const halo=1/(1+dsq*98);
      r+=120*halo;g+=93*halo;b+=65*halo;
      if(dsq<.00052){r=255;g=255;b=249;}
      if(t<far){
        const d=fractal(dx*44+14*t,dz*44+33*t)*26+sat((far-t)*9)*29;
        r=111+d+sun*43;g=133+d+sun*25;b=151+d+sun*8;
        if(t<mid){
          let field=noise(64*dx+t*13,91*dz+41*t);
          const k=fractal(dx*101+41*t,dz*101+124*t)*31+(field>.55?20:0)+sat((mid-t)*13)*22;
          r=67+k+sun*43;g=102+k+sun*23;b=102+k*.61+sun*15;
        }
        if(t<low){
          const k=noise(dx*331+52*t,dz*331+270*t)*21+15;
          r=42+k+sun*32;g=73+k+sun*28;b=71+k*.69+sun*9;
        }
      }
      const grain=(random()-.5)*3;
      bytes[i]=r+grain;bytes[i+1]=g+grain;bytes[i+2]=b+grain;bytes[i+3]=255;
    }
  }
  const texture=new T.DataTexture(new Uint8Array(bytes.buffer),W,H,T.RGBAFormat);
  texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearFilter;texture.wrapS=T.RepeatWrapping;
  texture.needsUpdate=true;
  return {W,H,pixels:new Uint32Array(bytes.buffer),texture};
}
function skyDome(pan) {
  return new T.Mesh(new T.SphereGeometry(1600,40,28),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:{rain:{value:0},dusk:{value:0},night:{value:0},pan:{value:pan.texture}},
    vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 v;uniform sampler2D pan;uniform float rain,dusk,night;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      void main(){
        float slope=v.y/max(.0001,length(v.xz));
        vec2 uv=vec2(.5+atan(-v.x,-v.z)/6.2831853,1.-(slope+.18)/1.29);
        vec3 c=texture2D(pan,uv).rgb;
        c=mix(c,vec3(.29,.54,.73),smoothstep(.76,1.11,slope));
        vec3 grey=vec3(.26,.32,.39)+dot(c,vec3(.17,.24,.14));
        c=mix(c,grey,rain);
        float bright=dot(c,vec3(.3,.5,.2));
        // Evening keeps the painted clouds and warms them towards the horizon.
        vec3 warm=mix(vec3(1.12,.63,.4),vec3(.5,.42,.66),smoothstep(.02,.75,slope));
        c=mix(c,c*warm,dusk*(1.-.5*rain));
        vec3 dark=vec3(.012,.02,.045)+bright*bright*vec3(.05,.068,.115);
        vec2 grid=uv*vec2(520.,150.),cell=floor(grid),q=fract(grid)-.5;
        float h=hash(cell);
        float star=step(.975,h)*smoothstep(.34,.0,length(q*vec2(1.,.9)))*smoothstep(.12,.4,slope)*(1.-smoothstep(.45,.8,bright));
        dark+=star*(.8+.6*hash(cell+7.))*(1.-rain)*vec3(.9,.95,1.);
        c=mix(c,dark,night);
        gl_FragColor=vec4(c,1.);
      }`
  }));
}
// Smaller variations in colour break up the repeating paving courses.
function layStone(c,x,z,side,square){
  if(x>=160||x+side<=-80||z>=80||z+side<=-108)return;
  c.save();
  path2(c,square);c.closePath();c.clip();
  c.translate(75,0);c.rotate(.46);
  const tones=['#b4aca0','#b9b1a3','#b2a898','#aaa59b','#b0a89b','#b8afa0','#b4aca2','#b0a79a'];
  c.fillStyle='#827e77';c.fillRect(-191,-65,260,134);
  for(let i=-47;i<=41;i++)for(let j=-114;j<36;j++){
    const u=j*1.68+(i&1)*.84,v=i*.94;
    const px=75+u*.896-v*.444,pz=u*.444+v*.896;
    if(px<x-4||px>x+side+4||pz<z-4||pz>z+side+4)continue;
    c.fillStyle=tones[Math.floor(881*Math.abs(Math.sin(i*15+j*71)))%8];
    c.fillRect(u,v,1.64,.901);
    c.fillStyle='#faf1db52';c.fillRect(u,v,1.61,.055);
  }
  for(const z0 of [-9.4,-8.46,6.58,7.52]){
    c.fillStyle='#756f64';c.fillRect(-190,z0,246,.37);
    c.fillStyle='#ece0cb';c.fillRect(-190,z0+.083,246,.15);
  }
  c.restore();
}
