// Fixed town details are batched into world.js scenery tiles at load time.
function dressSquare() {
  const brass=0xb99858, stone=0x9c9387, trim=0x153f42, bronze=0x385548, pale=0xefe3c9;
  const place=(x,z,a=0)=>group(world,x,height(x,z),z,a);
  // A static bronze memorial on cut stone. Included by choice in our 1998 setting.
  const g=place(75,0,1.15);
  block(75,0,3.15,3.15);
  for(const [w,y,h,col] of [[3.15,.095,.19,stone],[2.72,.28,.18,0xc0b5a4],[2.18,.45,.16,stone],
      [1.32,.62,.18,0x776f64],[1.13,1.19,.99,0xbfb5a7],[1.36,1.76,.15,stone],[1.08,1.87,.08,bronze]])
    box(g,col,0,y,0,w,h,w);
  box(g,brass,0,1.22,.58,.94,.46,.03);
  label(g,'WOLFE TONE','#253d37',0,1.29,.599,.89,.23,'#ffe9ae','bold 99px Georgia');
  label(g,'1763 – 1798','#253d37',0,1.095,.6,.89,.15,'#edcd88','bold 94px Georgia');
  const coat=0x304b42;
  for(let s of [-1,1]){
    let z=s*.12;
    box(g,coat,.145*s,1.979,z+.04,.17,.13,.34);
    line3(g,bronze,.15*s,2,z,.135*s,2.4,z*.86,.086);
    line3(g,bronze,.135*s,2.4,z*.86,.107*s,2.88,0,.117);
    line3(g,coat,.18*s,3.38,0,.36*s,3.12,z+.08,.087);
    line3(g,bronze,.36*s,3.12,z+.08,.22*s,3.02,.29,.069);
    orb(g,bronze,s*.22,3.025,.29,.069,.083,.073);
    line3(g,0x49695a,.14*s,3.46,.12,0,3.12,.17,.042);
  }
  orb(g,coat,0,3.18,0,.295,.413,.18);
  orb(g,coat,0,2.77,-.085,.31,.392,.177);
  cyl(g,bronze,0,3.55,.025,.085,.2);
  orb(g,bronze,.018,3.727,.05,.145,.187,.158);
  orb(g,coat,.01,3.827,.013,.157,.123,.16);
  orb(g,bronze,.055,3.727,.195,.038,.045,.045);
  line3(g,brass,-.27,3.04,.28,.24,2.96,.29,.037);
  // Open-front timber shelter and stop flag.
  const b=place(67,6,1.12);
  const shelter=prop('tumble','stall',b,0,0,{h:2.7,r:1.1,mass:.3,tough:4});
  box(b,stone,0,.05,0,4.95,.1,1.96);
  for (let s of [-1,1]){
    for (let j of [-1,1]) {
      cyl(b,trim,s*2.15,1.34,j*.74,.067,2.68);
      cyl(b,brass,s*2.15,2.31,j*.74,.087,.09);
    }
    box(b,trim,s*2.15,.57,0,.065,1,1.5);
    box(b,trim,s*2.15,1.64,.08,.08,.09,1.48);
    box(b,trim,s*1.52,.34,0,.082,.57,.45);
  }
  box(b,trim,0,.58,-.74,4.32,.98,.08);
  for(let i=-2;i<=2;i++) box(b,trim,i*.72,1.73,-.74,.043,1.4,.065);
  for(let i=0;i<4;i++) box(b,0x995536,0,.601,.22-i*.139,3.79,.084,.121);
  for(let i=0;i<3;i++) box(b,0xa8673e,0,.78+i*.15,-.29,3.78,.11,.08);
  for(let j of [-1,1]) box(b,0x33595a,0,2.73,j*.51,4.99,.105,1.21).rotation.x=.29*j;
  box(b,trim,0,2.43,.94,4.91,.37,.11);
  label(b,'BEANNTRAÍ   •   BANTRY','#173c42',0,2.43,1,4.59,.316,'#ffe9ba','bold 99px Arial');
  box(b,pale,1.18,1.66,-.68,.64,.94,.05);
  label(b,'CORK','#b33228',1.18,2.0,-.644,.58,.175);
  for(let i=0;i<8;i++)box(b,trim,1.18,1.82-.072*i,-.644,i%2?.34:.53,.014,.01);
  const flag=prop('post','sign',b,-2.86,0,{h:2.95,r:.2,mass:.04});
  cyl(b,trim,-2.86,1.46,0,.062,2.92);
  box(b,0xb43b29,-2.86,2.58,0,.73,.68,.095);
  label(b,'BUS','#af3829',-2.86,2.58,.053,.68,.38,'#fff9e3','bold 105px Arial');
  making=shelter;
  for(let i of [-2,-1,0,1,2])block(67+i*cos(1.12),6-i*sin(1.12),1.83,1.38);
  making=flag;
  block(67-2.86*cos(1.12),6+2.86*sin(1.12),.3,.3);
  endProp();
  // Stalls, timber crates and hand-painted boards.
  const vendors=[['WEST CORK APPLES',0xb23b2d,0xc23c1c],['BANTRY BLOOMS',0x316c72,0xffd351],
    ['FARMHOUSE CHEESE',0xbe7e22,0xf4c357],['FRESH GREENS',0x2d6740,0x719136]];
  vendors.forEach(([name,col,fruit],i)=>{
    let x=68-4.9*i,z=-7.65-2.45*i,m=place(x,z,i===0?1.11:-.46);
    // A stall comes apart into its awning, table, crates and a very surprised stallholder.
    const set=[],piece=(lx,lz,o)=>{const q=prop('tumble','stall',m,lx,lz,{mass:.03,...o});set.push(q);q.mates=set;return q;};
    const awning=piece(0,0,{h:2.6,r:1.1,mass:.08});
    block(x,z,i===0?2.85:4.03,i===0?4.1:2.46);
    for(let side of [-1,1]){
      for(let j of [-1,1])cyl(m,0x69543e,side*1.73,1.18,j*.93,.04,2.36);
      for(let k=-5;k<=5;k++){
        box(m,k%2?col:pale,k*.36,2.49,.56*side,.36,.065,1.27).rotation.x=side*.37;
        box(m,k%2?col:pale,k*.36,2.15,1.14*side,.36,.27,.043);
      }
    }
    piece(0,.6,{h:.95,r:.4,mass:.08});
    box(m,0x725037,0,.49,.59,3.46,.92,.72);
    box(m,col,0,.5,.966,3.5,.9,.047);
    label(m,name,'#253632',0,.56,1,2.74,.39,'#ffdea4','bold 90px Georgia');
    for(let j of [-1,0,1]){
      piece(j*1.11,.59,{up:.93,h:.35,r:.35});
      box(m,0xb78956,j*1.11,1,.59,1.035,.13,.69);
      for(let k=0;k<12;k++){
        const X=j*1.11+(k%4-1.5)*.216,Z=.42+Math.floor(k/4)*.205;
        if(i===2) cyl(m,fruit,X,1.14,Z,.096,.135);
        else {
          if(i===1)cyl(m,0x42633d,X,1.22,Z,.014,.36);
          orb(m,i===1&&k%2?0xf38183:fruit,X,i===1?1.38+.08*sin(k):1.14,Z,.103,.106,.106);
        }
      }
    }
    const vendor=group(m,0,0,-.17);
    piece(0,-.17,{h:1.92,r:.22,rises:true}).walls.push(...awning.walls);
    box(vendor,trim,0,.46,0,.33,.92,.25);
    box(vendor,[0x485d79,0xc96950,0x455b36,0x354c56][i],0,1.21,0,.49,.64,.32);
    orb(vendor,0xca9067,0,1.69,0,.16,.205,.174);
    orb(vendor,0x483027,0,1.814,-.04,.173,.121,.192);
    for(let s of [-1,1])line3(vendor,0x354554,.27*s,1.42,0,.18*s,1.15,.3,.077);
    endProp();
  });
  // Promenade and paving in the centre of the square.
  for(let i=0;i<3;i++){
    const x=47-i*11,z=-8-i*5.45,m=place(x,z,-.46);
    prop('tumble','bench',m,0,0,{h:.95,r:.35,mass:.08});
    for(let s of [-1,1])box(m,trim,s*.82,.23,0,.082,.46,.54);
    for(let j=0;j<4;j++)box(m,0x995939,0,.487,j*.138-.207,2.08,.055,.12);
    for(let s of [-1,1])box(m,trim,s*.82,.711,-.235,.06,.52,.06);
    for(let j=0;j<2;j++)box(m,0xa46b44,0,.733+j*.15,-.23,2.08,.123,.07);
    block(x,z,2,.97);
    endProp();
  }
}
