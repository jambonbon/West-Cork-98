'use strict';
const year9=Number(new URLSearchParams(location.search).get('year'))===2002?2002:2000;
const shops9={0:'CINEMAX 3',116:'BANTRY BAY SHOPPING PRECINCT',254:'J.J. CROWLEY’S',192:'VICKERY’S INN',191:'VICKERY’S HARDWARE',493:'WHARTON’S',197:'THE BOSTON BAR',193:'BANTRY BOOKSHOP',515:'AN POST',277:'THE BANTRY INN',288:'BURKE’S',519:'BANTRY LIBRARY',301:'AIB',240:'BANK OF IRELAND'};
const banks9=[];
function dress9(id,g,w,h){
 if(!shops9[id])return;
 const y=h/3;
 if(id===301||id===240){
  const pt=g.localToWorld(new T.Vector3(0,0,2));banks9.push([pt.x,pt.z,shops9[id]]);
  box(g,0x26373e,0,1.14,.42,1.18,2.1,.54);box(g,0x91c5ac,0,1.4,.7,.69,.43,.04);
  label(g,'ATM','#142935',0,1.97,.72,1,.25);box(g,0x141819,0,.92,.72,.57,.07,.07)
 }
 if(id===192){box(g,0x332822,-w*.36,1.2,.36,2.8,2.4,.17);cyl(g,0x332822,-w*.36,2.4,.36,1.4,.17).rotation.x=PI/2}
 if(id===254)for(let s of [-1,1]){cyl(g,0x4f3121,s*1.7,.48,1.3,.09,.9);cyl(g,0x94613a,s*1.7,.91,1.3,.55,.09)}
 if(id===515)cyl(g,0x17603c,2,.75,1,.31,1.5);
 if(id===0){label(g,'C I N E M A X   3','#161b32',0,y-.34,.38,w*.91,.72,'#ff5773');for(let s of [-1,1])label(g,year9===2000?(s>0?'GLADIATOR':'CHICKEN RUN'):(s>0?'SPIDER-MAN':'SIGNS'),'#612f34',s*3,1.52,.38,1.8,1.7)}
}
function station9(){
 const g=group(world,-120,height(-120,0),1.5,PI+.13);
 for(let i=0;i<24;i++){
  const a=(i-11.5)*.11,u=group(g,0,0,-4.7,a);
  box(u,0xe2d6b7,0,5,4.7,.55,10,.23);
  for(let y of [1.65,5,8.2])if(y<2||i>11)box(u,0x365364,0,y,4.86,.51,1.24,.12);
  box(u,0xbeb9a8,0,10,5.1,.7,.38,1.55)
 }
 box(g,0xe8dcbe,8,6,-3.6,9,5.6,5);
 for(let x of [5,11])box(g,0xbab5a6,x,1.6,-1.4,.42,3.3,.42);
 box(g,0x213749,-1.6,1.45,.14,2.7,2.9,.25);
 for(let y of [4,7]){box(g,0x3c4650,-2.9,y+1,-.38,1.75,2.67,.2);for(let n=0;n<4;n++)box(g,0xa1a8ac,-2.9,y+n*.22,.01,1.92,.05,.05)}
 afterDark.shops.push([g,3,'GARDA']);
 label(g,'GARDA','#114996',0,3.23,.38,2.56,.81);
 for(let s of [-1,1]){cyl(g,0xf5c227,3*s,.52,1.35,.087,1.04);line3(g,0x878a8b,-1.6+s*1.25,1.15,.42,-1.6+s*1.25,.78,1.74,.043)}
 cyl(g,0xdedbd3,-4.6,5.4,1,.052,10.8);[0x168359,0xfffcf4,0xe98437].forEach((col,i)=>box(g,col,-4.2+i*.73,10,1,.74,1.2,.03))
}
